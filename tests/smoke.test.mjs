// Portfolio smoke test: every page on a phone in dark mode.
//
//   node --test tests/smoke.test.mjs            (serves dist/, building it if missing)
//   SITE_URL=https://... node --test tests/smoke.test.mjs
//
// For each page: it loads with no script errors, fits the phone width, paints a dark background,
// starts a game and saves it, survives a reload, and opens again offline from the service worker.
import assert from "node:assert/strict";
import test from "node:test";
import {backgroundBrightness, launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();

async function closeRescueTutorial(page) {
  const dialog = page.locator("#tutorialDialog[open]");
  if (await dialog.isVisible()) await page.keyboard.press("Escape");
}

// start: steps from the page's first screen into play. ready: what must be visible once playing.
// save: the localStorage key the game writes once a game has started (null if it keeps none).
// savesOnLoad: the game writes its save as soon as it opens, so the save only has to exist.
// Nothing is seeded: with no colour choice saved, every page follows the (dark) phone.
const PAGES = [
  {route: "/", ready: "#road-go[href='/starlight/']", save: null},
  {route: "/daily/", ready: "[data-game=match]", save: null},
  {route: "/tycoon/", start: ["#home-new", "#setup-next", "#setup-next", "#setup-next", "#start-game"], ready: "#map, .map, canvas, #board",
    save: "network-tycoon-prototype-v2"},
  // A first visit to Paws, Flow, Match, Tinker and Starlight opens level 1 straight away (no menu).
  {route: "/paws/", ready: "#maze", save: "pawprintPursuit", savesOnLoad: true},
  {route: "/flow/", ready: "#pipe-grid", save: "greatFlowExpedition", savesOnLoad: true},
  {route: "/match/", ready: "#board button", save: "matchGarden", savesOnLoad: true},
  {route: "/tinker/", ready: "#board .cell", save: "tinkerFactory", savesOnLoad: true},
  // Critter Rescue keeps no game in progress: it saves only when an animal is rescued.
  {route: "/rescue/", start: [closeRescueTutorial, "#board button"], ready: "#board", save: null},
  {route: "/starlight/", ready: "#board", save: "starlightTracer",
    savesOnLoad: true},
  // Twinkle Tangle opens straight onto its first level and saves it.
  {route: "/tangle/", ready: "#board .lantern", save: "twinkleTangle", savesOnLoad: true},
  // Network Tycoon 2 (preview) opens on its first level, deals three cards and saves where the player is.
  {route: "/tycoon2/", ready: "#cards .t2-card", save: "networkTycoon2", savesOnLoad: true},
];

async function phoneContext(browser) {
  const context = await browser.newContext({
    viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: "dark",
  });
  // No third-party requests (analytics, fonts CDN, Firebase): the pages must work without them.
  await context.route(/^https:\/\//, route => route.abort());
  await context.addInitScript(() => sessionStorage.setItem("nt-intro-seen", "1"));
  return context;
}

let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

for (const spec of PAGES) {
  test(`${spec.route} loads, plays, saves and works offline on a dark phone`, {timeout: 60000}, async () => {
    const context = await phoneContext(browser);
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
      // The place name after " · " can change between loads, so compare the game name, not the place name after " · ".
      const game = t => t.split(" · ")[0];
      assert.equal(game(await page.title()), game(title), "offline reload shows a different page");
      await page.locator("body").waitFor();

      assert.deepEqual(errors, [], "script errors");
    } finally {
      await context.close();
    }
  });
}
