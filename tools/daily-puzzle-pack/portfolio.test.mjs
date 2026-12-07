// Portfolio checks for the Daily Pack against a served build (dist/, or SITE_URL).
// The side-by-side test compares with a second build, for example main, given in DAILY_BASELINE_URL;
// without one it is skipped.
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "../../tests/helpers/site.mjs";

const candidate = await siteUrl();
const baseline = process.env.DAILY_BASELINE_URL;
const legacy = [
  ["/tycoon/", "#home-new", "#start-game"],
  ["/paws/", "#play-button", "#maze"],
  ["/flow/", "#new-game-button", "#pipe-grid"],
  ["/match/", "#home .actions .primary", "#board"],
  ["/tinker/", "#new-game-button", "#board"],
  ["/rescue/", null, "#board"],
  ["/starlight/", "#playgroundOpen", "#board"]
];

const launch = launchBrowser;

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
  assert.equal(menu.length, 8);
  await page.locator("#theme-switch").click();
  assert.equal(await page.locator("#theme-switch").getAttribute("aria-checked"), "true");
  await page.reload({waitUntil: "domcontentloaded"});
  assert.equal(await page.locator("html").evaluate(html => html.classList.contains("dark-mode")), true);
  if (host === candidate) {
    assert.equal(await page.locator("#daily-open").getAttribute("href"), "/daily/");
    assert.equal(await page.locator("#daily-open").getAttribute("target"), null);
    assert.equal(await page.locator("#daily-panel").count(), 0);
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

test("all seven existing routes and selector controls match staged main in desktop and phone Chromium", {timeout: 150000, skip: !baseline && "set DAILY_BASELINE_URL to compare with another build"}, async () => {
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
    await page.goto(candidate + "/daily/", {waitUntil: "load"});
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.waitForFunction(async () => !!await caches.match("/flow/"));
    const assets = await page.evaluate(async () => {
      const meta = await (await caches.match("/__precache-meta.json"))?.json();
      // Code is cached under content-hashed names (name.v-<hash>.js); compare without the hash.
      return Object.keys(meta?.hashes ?? {}).map(url => url.replace(/\.v-[0-9a-f]{10}(?=\.)/, ""));
    });
    for (const route of ["/daily/", "/daily/app.mjs", "/daily/progress.mjs", "/daily/puzzles.mjs",
      "/daily/native.js", "/daily/flow-config.mjs", "/daily/banner.css", "/daily/styles.css", "/match/", "/paws/", "/flow/", "/rescue/", "/tinker/",
      "/tangle/", "/tangle/rules.js", "/tangle/themes/midnight.js", "/images/game-icons.svg"]) {
      assert.ok(assets.includes(route), `${route} is missing from the precache`);
    }
    await context.setOffline(true);
    await page.reload({waitUntil: "domcontentloaded"});
    await page.locator('[data-game="flow"]').click();
    await page.locator("#pipe-grid .pipe").first().waitFor();
    assert.equal(await page.locator("html").getAttribute("data-daily-game"), "flow");
    await context.close();
  } finally {
    await browser.close();
  }
});
