// Side-by-side regression against staged release builds of the base and feature branches.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const {chromium} = createRequire(import.meta.url)("playwright");
const candidate = process.env.DAILY_BASE_URL ?? "http://localhost:3000";
const baseline = process.env.DAILY_BASELINE_URL ?? "http://localhost:3001";
const legacy = [
  ["/tycoon/", "#home-new", "#start-game"],
  ["/paws/", "#play-button", "#maze"],
  ["/flow/", "#new-game-button", "#pipe-grid"],
  ["/match/", "#home .actions .primary", "#board"],
  ["/tinker/", "#new-game-button", "#board"],
  ["/rescue/", null, "#board"],
  ["/starlight/", "#playgroundOpen", "#board"]
];

function launch() {
  return chromium.launch({executablePath: process.env.DAILY_CHROME || "/usr/bin/chromium", args: ["--no-sandbox"]});
}

async function contextFor(browser, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? {width: 390, height: 844} : {width: 1366, height: 900},
    reducedMotion: mobile ? "reduce" : "no-preference",
    colorScheme: mobile ? "dark" : "light",
    isMobile: mobile, hasTouch: mobile
  });
  await context.route(/^https:\/\/(www\.googletagmanager\.com|www\.google-analytics\.com|www\.gstatic\.com)(\/|$)/, route => route.abort());
  await context.addInitScript(() => sessionStorage.setItem("nt-intro-seen", "1"));
  return context;
}

async function stateOfSelector(page) {
  return page.locator(".games .game").evaluateAll(links => links.map(link => [
    link.getAttribute("href"), link.getAttribute("aria-label"), link.textContent.trim()
  ]));
}

async function enterLegacy(page, host, mobile, assertions) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(host + "/", {waitUntil: "domcontentloaded"});
  const menu = await stateOfSelector(page);
  assert.equal(menu.length, 7);
  await page.locator("#theme-switch").click();
  assert.equal(await page.locator("#theme-switch").getAttribute("aria-checked"), "true");
  await page.reload({waitUntil: "domcontentloaded"});
  assert.equal(await page.locator("html").evaluate(html => html.classList.contains("dark-mode")), true);
  if (host === candidate) {
    await page.locator("#daily-open").click();
    assert.equal(await page.locator("#daily-pack").evaluate(pack => getComputedStyle(pack).getPropertyValue("--dp-paper").trim()), "#211b31");
    await page.locator("#daily-open").click();
  }
  assert.equal(await page.locator(".footer-feedback[href='/privacy/']").count(), 1);
  assert.equal(await page.locator("[data-nt-share]").count(), 1);
  assert.equal(await page.locator(".footer-feedback[href^='/feedback/']").count(), 1);
  const states = [];
  for (const [route, action, board] of legacy) {
    const link = page.locator(`.games a[href="${route}"]`);
    await Promise.all([page.waitForURL(host + route), link.click()]);
    await page.waitForLoadState("domcontentloaded");
    if (action) {
      await page.locator(action).click();
      if (route === "/starlight/") await page.locator("#playSelected").click();
    }
    const field = page.locator(board);
    await field.waitFor({state: "visible", timeout: 9000});
    if (route === "/match/") {
      await field.locator("button").first().click();
      assert.equal(await field.locator(".flipped").count(), 1);
    }
    if (route === "/paws/") {
      await page.locator("#pause-button").click();
      assert.match(await page.locator("#pause-button").textContent(), /Resume/);
    }
    if (route === "/rescue/") {
      const dialog = page.locator("#tutorialDialog[open]");
      if (await dialog.isVisible()) await page.keyboard.press("Escape");
      await field.locator("button").first().click();
      assert.ok((await page.locator("#status").textContent()).trim());
    }
    if (route === "/flow/") {
      const tile = field.locator("button").first();
      await tile.click();
      assert.ok(await tile.count());
    }
    if (route === "/tinker/") assert.ok(await field.locator(".cell").count() > 0);
    if (route === "/tycoon/") assert.match(await field.textContent(), /Start building/);
    if (route === "/starlight/") assert.ok(await field.locator("#startRing").count());
    const title = await page.title();
    if (assertions) assert.equal(title, assertions.find(state => state.route === route).title);
    states.push({route, title});
    await page.goto(host + "/", {waitUntil: "domcontentloaded"});
  }
  assert.deepEqual(errors, [], `${host} ${mobile ? "mobile" : "desktop"} page errors: ${errors}`);
  return {menu, states};
}

test("all seven existing routes and selector controls match staged main in desktop and phone Chromium", {timeout: 150000}, async () => {
  const browser = await launch();
  try {
    for (const mobile of [false, true]) {
      const before = await contextFor(browser, mobile);
      const after = await contextFor(browser, mobile);
      try {
        const baselineState = await enterLegacy(await before.newPage(), baseline, mobile);
        const featureState = await enterLegacy(await after.newPage(), candidate, mobile, baselineState.states);
        assert.deepEqual(featureState, baselineState);
      } finally {
        await before.close();
        await after.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("the staged service worker caches the pack and opens it offline", {timeout: 45000}, async () => {
  const browser = await launch();
  try {
    const context = await contextFor(browser, true);
    const page = await context.newPage();
    await page.goto(candidate + "/", {waitUntil: "load"});
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const assets = await page.evaluate(async () => {
      const request = await caches.match("/__precache-meta.json");
      const meta = await request?.json();
      return Object.keys(meta?.hashes ?? {});
    });
    for (const route of ["/daily/app.mjs", "/daily/progress.mjs", "/daily/puzzles.mjs", "/daily/rounds.mjs", "/daily/styles.css"]) {
      assert.ok(assets.includes(route), `${route} is missing from the precache`);
    }
    await context.setOffline(true);
    await page.reload({waitUntil: "domcontentloaded"});
    await page.locator("#daily-open").click();
    await page.locator('[data-game="flow"]').click();
    await page.locator("#daily-round .dp-pipe").first().waitFor();
    assert.equal(await page.locator(".games a.game").count(), 7);
    await page.locator('#daily-round [data-command="check"]').click();
    assert.match(await page.locator("#daily-result h4").textContent(), /another try/);
    await context.close();
  } finally {
    await browser.close();
  }
});
