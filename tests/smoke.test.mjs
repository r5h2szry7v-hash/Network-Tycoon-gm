// Portfolio smoke test: every page on a phone in dark mode.
//
//   node --test tests/smoke.test.mjs            (serves dist/, building it if missing)
//   SITE_URL=https://... node --test tests/smoke.test.mjs
//
// For each page: it loads with no script errors, fits the phone width, paints a dark background,
// starts a game and saves it, survives a reload, and opens again offline from the service worker.
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();

async function closeRescueTutorial(page) {
  const dialog = page.locator("#tutorialDialog[open]");
  if (await dialog.isVisible()) await page.keyboard.press("Escape");
}

// start: steps from the page's first screen into play. ready: what must be visible once playing.
// save: the localStorage key the game writes once a game has started (null if it keeps none).
// savesOnLoad: the game writes its save as soon as it opens, so the save only has to exist.
// seed: localStorage entries set before the first load. Match Garden and Critter Rescue predate the
// shared settings and keep their own dark-mode switch.
const PAGES = [
  {route: "/", ready: ".games a[href='/paws/']", save: null},
  {route: "/daily/", ready: "[data-game=match]", save: null},
  {route: "/tycoon/", start: ["#home-new", "#start-game"], ready: "#map, .map, canvas, #board",
    save: "network-tycoon-prototype-v2"},
  {route: "/paws/", start: ["#play-button"], ready: "#maze", save: "pawprintPursuit"},
  {route: "/flow/", start: ["#new-game-button"], ready: "#pipe-grid", save: "greatFlowExpedition"},
  {route: "/match/", start: ["#home .actions .primary"], ready: "#board button", save: "matchGarden",
    seed: {matchGarden: JSON.stringify({darkMode: true})}},
  {route: "/tinker/", start: ["#new-game-button"], ready: "#board .cell", save: "tinkerFactory"},
  // Critter Rescue keeps no game in progress: it saves only when an animal is rescued.
  {route: "/rescue/", start: [closeRescueTutorial, "#board button"], ready: "#board", save: null,
    seed: {"critterRescue.darkMode": "on"}},
  {route: "/starlight/", start: ["#playgroundOpen", "#playSelected"], ready: "#board", save: "starlightTracer",
    savesOnLoad: true},
  {route: "/rebuild/", ready: "body", save: "network-tycoon-challenge-save-v1"},
];

// Average brightness (0-255) of the colours the page background is painted with: body, then html.
function backgroundBrightness() {
  const colours = el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, ...(style.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/g) || [])];
  };
  const brightness = colour => {
    const srgb = colour.startsWith("color(");
    const parts = (colour.match(/[\d.]+/g) || []).map(Number);
    const [r, g, b] = parts.slice(0, 3).map(v => srgb ? v * 255 : v);
    const alpha = srgb ? (colour.includes("/") ? parts[3] : 1) : (parts[3] ?? 1);
    return alpha >= 0.5 ? 0.2126 * r + 0.7152 * g + 0.0722 * b : null;
  };
  for (const el of [document.body, document.documentElement]) {
    const values = colours(el).map(brightness).filter(v => v !== null);
    if (values.length) return Math.round(values.reduce((a, b) => a + b) / values.length);
  }
  return null;
}

async function phoneContext(browser, seed = {}) {
  const context = await browser.newContext({
    viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: "dark",
  });
  // No third-party requests (analytics, fonts CDN, Firebase): the pages must work without them.
  await context.route(/^https:\/\//, route => route.abort());
  await context.addInitScript(seed => {
    sessionStorage.setItem("nt-intro-seen", "1");
    if (!sessionStorage.getItem("smoke-seeded")) {
      sessionStorage.setItem("smoke-seeded", "1");
      for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
    }
    if (!localStorage.getItem("network-tycoon-player-preferences-v1")) {
      localStorage.setItem("network-tycoon-player-preferences-v1", JSON.stringify({darkMode: true}));
    }
    if (!localStorage.getItem("portfolio.settings.v1")) {
      localStorage.setItem("portfolio.settings.v1", JSON.stringify({schemaVersion: 1, appearance: {colorMode: "dark"}}));
    }
  }, seed);
  return context;
}

let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

for (const spec of PAGES) {
  test(`${spec.route} loads, plays, saves and works offline on a dark phone`, {timeout: 60000}, async () => {
    const context = await phoneContext(browser, spec.seed);
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));

      const response = await page.goto(base + spec.route, {waitUntil: "load"});
      assert.equal(response.status(), 200);
      const title = await page.title();
      assert.ok(title, "page has a title");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
        "page is wider than the phone");
      const brightness = await page.evaluate(backgroundBrightness);
      assert.ok(brightness !== null && brightness < 110, `background is not dark (brightness ${brightness})`);

      const before = spec.save && await page.evaluate(key => localStorage.getItem(key), spec.save);
      for (const step of spec.start || []) {
        if (typeof step === "function") await step(page);
        else await page.locator(step).first().click();
      }
      await page.locator(spec.ready).first().waitFor({state: "visible"});
      if (spec.save) {
        await page.waitForFunction(([key, before]) => (localStorage.getItem(key) ?? before) !== before,
          [spec.save, before], {timeout: 8000}).catch(() => {}); // some games save on pagehide; the reload covers those
        await page.reload({waitUntil: "load"});
        const after = await page.evaluate(key => localStorage.getItem(key), spec.save);
        assert.ok(after && (spec.savesOnLoad || after !== before), `starting a game wrote no ${spec.save} save`);
      }

      await page.evaluate(() => navigator.serviceWorker.ready);
      // A page that started loading just before the worker activated stays uncontrolled until the
      // next load (as for a player), so reload once if needed.
      if (!await page.evaluate(() => !!navigator.serviceWorker.controller)) await page.reload({waitUntil: "load"});
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 20000});
      await page.waitForFunction(route => caches.match(route).then(Boolean), spec.route, {timeout: 20000});
      await context.setOffline(true);
      await page.reload({waitUntil: "domcontentloaded"});
      assert.equal(await page.title(), title, "offline reload shows a different page");
      await page.locator("body").waitFor();

      assert.deepEqual(errors, [], "script errors");
    } finally {
      await context.close();
    }
  });
}
