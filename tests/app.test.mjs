// The Android app's web files (www/, from npm run build:app) on a phone with the internet cut off.
//
//   npm run build:app && npm run test:app        (APP_SHOTS=<folder> also saves a 390x844 screenshot of each page)
//
// The app's scripts are switched on as if inside the app (window.NTAppTest), with a stand-in for Capacitor Preferences
// kept in sessionStorage, so these run in plain Chromium. Every request that leaves the local server is blocked.
// Checks: each game opens from the home page and takes a first move with no script errors; nothing the games need
// comes from the internet; saves survive a wiped localStorage; links that leave the app open the browser; the
// offline worker never registers; the home page lists only app/games.json's games.
import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from "node:http";
import {existsSync, mkdirSync, readFileSync, statSync} from "node:fs";
import {extname, join, normalize} from "node:path";
import {ROOT, launchBrowser} from "./helpers/site.mjs";

const WWW = join(ROOT, "www"), SHOTS = process.env.APP_SHOTS;
if (!existsSync(join(WWW, "app", "app-mode.js"))) throw new Error("Run npm run build:app first");
const {games} = JSON.parse(readFileSync(join(ROOT, "app", "games.json"), "utf8"));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ico": "image/x-icon"};

// Serves www/ the way the app does: a folder answers with its index.html (MainActivity.FolderIndexClient).
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(WWW, path));
  if (!file.startsWith(WWW) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[extname(file)] || "application/octet-stream"});
  res.end(readFileSync(file));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// How each game is played from the home page: ready is what shows once it's playing, move takes a first move.
const PLAY = {
  tycoon2: {ready: "#cards .t2-card", move: p => p.locator("#cards .t2-card").first().click()},
  paws: {ready: "#maze", move: p => p.keyboard.press("ArrowRight")},
  flow: {ready: "#pipe-grid", move: p => p.locator("#pipe-grid button, #pipe-grid [role=button], #pipe-grid > *").first().click({force: true})},
  match: {ready: "#board button", move: p => p.locator("#board button").first().click()},
  tinker2: {ready: ".tk-card", move: p => p.locator(".tk-slot").first().click({force: true})},
  rescue: {ready: "#board", move: async p => { if (await p.locator("#tutorialDialog[open]").isVisible()) await p.keyboard.press("Escape"); await p.locator("#board button").first().click({force: true}); }},
  starlight: {ready: "#keys button", move: p => p.locator("#keys button").first().dispatchEvent("click")},
  tangle: {ready: "#board .lantern", move: p => p.locator("#board .lantern").first().click({force: true})},
  daily: {ready: "[data-game=match]", move: p => p.locator("[data-game=match]").first().click()},
};

let browser;
test.before(async () => { browser = await launchBrowser(); if (SHOTS) mkdirSync(SHOTS, {recursive: true}); });
test.after(async () => { await browser?.close(); server.close(); });

async function phone() {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1});
  const outside = [];
  await context.route(url => !url.href.startsWith(base), route => { outside.push(route.request().url()); return route.abort("internetdisconnected"); });
  await context.addInitScript(() => {
    window.NTAppTest = true;
    sessionStorage.setItem("nt-intro-seen", "1");
    const P = "prefs:", S = sessionStorage, own = () => Object.keys(S).filter(k => k.startsWith(P)).map(k => k.slice(P.length));
    window.NTAppPrefs = {
      set: async ({key, value}) => S.setItem(P + key, value), get: async ({key}) => ({value: S.getItem(P + key)}),
      remove: async ({key}) => S.removeItem(P + key), keys: async () => ({keys: own()}), clear: async () => own().forEach(k => S.removeItem(P + k)),
    };
  });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  return {context, page, errors, outside};
}

// Only requests the site makes on purpose may try the internet: analytics (Tag Manager) and the Google sign-in
// library, which the app never uses. Anything else would be game content missing offline.
const unexpected = urls => urls.filter(u => !/^https:\/\/(www\.googletagmanager\.com|www\.gstatic\.com\/firebasejs)\//.test(u));

async function home(page) {
  await page.goto(base + "/", {waitUntil: "load"});
  await page.waitForFunction(() => document.documentElement.dataset.ntApp === "android" && localStorage.getItem("nt-app-storage-ready") === "1");
  await page.waitForSelector("#all-games");
}

test("the home page lists exactly the app's games and has no cloud or install bits", async () => {
  const {context, page, errors, outside} = await phone();
  try {
    await home(page);
    const rows = await page.$$eval(".gl-row", as => as.map(a => a.getAttribute("href")));
    assert.deepEqual(rows, games.filter(g => g.id !== "daily").map(g => `/${g.dir}/`));
    assert.equal(await page.locator("button.nt-sync").count(), 0, "no Save across devices button");
    assert.equal(await page.locator('link[rel=manifest]').count(), 0);
    assert.equal(await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r || null)), null);
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null, "no offline worker");
    if (SHOTS) await page.screenshot({path: join(SHOTS, "00-home.png")});
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected(outside), []);
  } finally { await context.close(); }
});

for (const [i, g] of games.entries()) {
  const how = PLAY[g.dir];
  test(`${g.name} opens from the home page and plays offline`, {timeout: 60000}, async () => {
    const {context, page, errors, outside} = await phone();
    try {
      await home(page);
      if (g.dir === "daily") await Promise.all([page.waitForURL(/\/daily\/(\?[^/]*)?$/), page.click("#daily-open")]);
      else {
        await page.click("#all-games > summary");
        await Promise.all([page.waitForURL(new RegExp(`/${g.dir}/$`)), page.click(`.gl-row[href="/${g.dir}/"]`)]);
      }
      await page.waitForSelector(how.ready, {state: "attached", timeout: 15000});
      await page.waitForTimeout(800);
      await how.move(page);
      await page.waitForTimeout(1200);
      if (SHOTS) await page.screenshot({path: join(SHOTS, `${String(i + 1).padStart(2, "0")}-${g.dir}.png`)});
      assert.deepEqual(errors, [], "no script errors");
      assert.deepEqual(unexpected(outside), [], "nothing the game needs comes from the internet");
    } finally { await context.close(); }
  });
}

test("saves survive a wiped localStorage, in the same format", async () => {
  const {context, page, errors} = await phone();
  try {
    await home(page);
    await page.goto(base + "/match/", {waitUntil: "load"});
    await page.waitForSelector("#board button");
    await page.evaluate(() => localStorage.setItem("nt-test-save", JSON.stringify({level: 7, stars: [3, 2]})));
    const before = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k !== "nt-app-storage-ready").map(k => [k, localStorage.getItem(k)])));
    assert.equal(await page.evaluate(() => sessionStorage.getItem("prefs:nt-test-save")), '{"level":7,"stars":[3,2]}', "mirrored as the same string");
    await page.evaluate(() => window.NTAppStorage.wipe());
    await page.goto(base + "/", {waitUntil: "load"});
    await page.waitForFunction(() => localStorage.getItem("nt-app-storage-ready") === "1" && !window.NTAppRestoring);
    const after = await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(before));
    assert.deepEqual(after, before, "every key restored as it was");
    await page.evaluate(() => localStorage.removeItem("nt-test-save"));
    assert.equal(await page.evaluate(() => sessionStorage.getItem("prefs:nt-test-save")), null, "removes are mirrored");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("links that leave the app's games open the phone's browser", async () => {
  const {context, page} = await phone();
  try {
    await home(page);
    const route = href => page.evaluate(h => window.NTApp.route(h), href);
    assert.equal(await route("/flow/"), "app");
    assert.equal(await route("/flow/?pack=2026-12-18"), "app");
    assert.equal(await route("/feedback/?game=flow"), "https://networktycoongames.com/feedback/?game=flow");
    assert.equal(await route("/privacy/"), "app", "the privacy page ships in the app, so its analytics switch works there");
    assert.equal(await route("/tycoon/"), "https://networktycoongames.com/tycoon/");
    assert.equal(await route("https://networktycoongames.com/tangle/"), "/tangle/");
    assert.equal(await route("https://docs.google.com/forms/x"), "https://docs.google.com/forms/x");
    await page.goto(base + "/flow/", {waitUntil: "load"});
    const feedback = page.locator("a.nt-feedback-link").first();
    if (await feedback.count()) {
      await feedback.evaluate(a => a.click());
      assert.match((await page.evaluate(() => window.NTAppOpened || []))[0] || "", /^https:\/\/networktycoongames\.com\/feedback\/\?game=flow$/);
      assert.match(page.url(), /\/flow\/$/, "the game stays open");
    }
  } finally { await context.close(); }
});

test("app feel: haptics on taps and wins, a Vibration switch, bar colours, no text selection", async () => {
  const {context, page, errors} = await phone();
  try {
    await home(page);
    await page.waitForSelector("#town-buzz");
    await page.locator("#town-sound").click();
    assert.ok((await page.evaluate(() => window.NTAppFeel.haptics)).includes("tap"), "a button press buzzes");
    await page.evaluate(() => { window.NTAppFeel.haptics.length = 0; dispatchEvent(new CustomEvent("nt:progress", {detail: {event: "level_complete"}})); });
    assert.deepEqual(await page.evaluate(() => window.NTAppFeel.haptics), ["win"], "a win gets the happy buzz");
    await page.locator("#town-buzz").click();
    assert.equal(await page.getAttribute("#town-buzz", "aria-pressed"), "false");
    assert.equal(await page.evaluate(() => localStorage.getItem("nt-haptics")), "off");
    await page.evaluate(() => { window.NTAppFeel.haptics.length = 0; window.NTJuice.play("tap"); dispatchEvent(new CustomEvent("nt:progress", {detail: {event: "level_fail"}})); });
    assert.deepEqual(await page.evaluate(() => window.NTAppFeel.haptics), [], "switched off: no buzz at all");
    const bars = await page.evaluate(() => window.NTAppFeel.bars.at(-1));
    assert.match(bars.color, /^#[0-9a-f]{6}$/);
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).userSelect), "none");
    if (SHOTS) await page.screenshot({path: join(SHOTS, "10-home-vibration-switch.png")});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("app feel: music and sounds pause in the background and carry on after", async () => {
  const {context, page, errors} = await phone();
  try {
    await home(page);
    const states = await page.evaluate(async () => {
      const ac = new AudioContext(); await ac.resume(); const osc = ac.createOscillator(); osc.connect(ac.destination); osc.start();
      const before = ac.state; window.NTAppFeel.sleep(); await new Promise(r => setTimeout(r, 200)); const away = ac.state;
      window.NTAppFeel.wake(); await new Promise(r => setTimeout(r, 200)); const back = ac.state; osc.stop(); return [before, away, back];
    });
    assert.deepEqual(states, ["running", "suspended", "running"]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("back button: closes what's open first, then goes home, then closes the app", async () => {
  const {context, page, errors} = await phone();
  try {
    await home(page);
    await page.evaluate(() => {
      const d = document.createElement("dialog"); d.id = "t-dialog"; d.textContent = "Hi"; document.body.append(d); d.showModal();
      const p = document.createElement("div"); p.id = "t-panel"; p.setAttribute("role", "dialog"); p.innerHTML = '<button type="button" aria-label="Close">×</button>';
      p.querySelector("button").onclick = () => p.remove(); document.body.append(p);
    });
    const back = () => page.evaluate(() => window.NTApp.back());
    assert.equal(await back(), "closed");
    assert.equal(await page.locator("#t-panel").count(), 0, "the panel's own close button was used");
    assert.equal(await back(), "closed");
    assert.equal(await page.evaluate(() => document.getElementById("t-dialog").open), false);
    assert.equal(await back(), "exit", "nothing open on home: the app closes");
    await page.goto(base + "/paws/?pack=2026-12-18", {waitUntil: "load"});
    let to = "";
    for (let i = 0; i < 6 && to !== "home"; i++) to = await back();
    assert.equal(to, "home");
    await page.waitForURL(/\/daily\/(\?[^/]*)?$/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("share: shared links point at the website", async () => {
  const {context, page, errors} = await phone();
  try {
    await context.addInitScript(() => { window.NTShared = []; navigator.share = async data => { window.NTShared.push(data); }; });
    await home(page);
    await page.evaluate(() => navigator.share({title: "Flow", text: `Play ${location.origin}/flow/`, url: location.origin + "/flow/"}));
    const [shared] = await page.evaluate(() => window.NTShared);
    assert.equal(shared.url, "https://networktycoongames.com/flow/");
    assert.equal(shared.text, "Play https://networktycoongames.com/flow/");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("the brand intro plays at most once a day", async () => {
  const {context, page} = await phone();
  try {
    await home(page);
    const day = await page.evaluate(() => localStorage.getItem("nt-app-intro-day"));
    assert.equal(day, await page.evaluate(() => new Date().toDateString()), "the first launch of the day is noted");
    await page.evaluate(() => localStorage.setItem("nt-intro-at", "0"));
    await page.reload({waitUntil: "load"});
    const at = await page.evaluate(() => +localStorage.getItem("nt-intro-at"));
    assert.ok(Date.now() - at < 60000, "a later launch the same day skips the intro");
  } finally { await context.close(); }
});

test("the privacy page is in the app and its analytics switch works offline", async () => {
  const {context, page, errors, outside} = await phone();
  try {
    await home(page);
    await page.goto(base + "/privacy/", {waitUntil: "load"});
    await page.waitForSelector("#android-app");
    await page.locator("#analytics-switch").click();
    assert.equal(await page.getAttribute("#analytics-switch", "aria-checked"), "false");
    assert.equal(await page.evaluate(() => localStorage.getItem("nt-analytics-off")), "1");
    assert.equal(await page.evaluate(() => sessionStorage.getItem("prefs:nt-analytics-off")), "1", "kept in the app's own storage too");
    if (SHOTS) await page.screenshot({path: join(SHOTS, "12-privacy-in-app.png")});
    assert.deepEqual(unexpected(outside), []);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
