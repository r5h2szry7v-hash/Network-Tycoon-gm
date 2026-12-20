// Shared colour mode (public/color-mode.js): one dark-mode setting for every page.
//
//   node --test tests/color-mode.test.mjs   (serves dist/, building it if missing)
//
// With nothing saved, pages follow the phone; a choice made in any game carries to every other page.
import assert from "node:assert/strict";
import test from "node:test";
import {backgroundBrightness, launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();
// Starlight Tracer is always a night sky, so it is left out of the light checks.
const PAGES = ["/", "/daily/", "/tycoon/", "/paws/", "/flow/", "/match/", "/tinker/", "/rescue/", "/tangle/", "/tycoon2/"];

let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

async function phone(colorScheme, storage = {}) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme});
  await context.route(/^https:\/\//, route => route.abort());
  await context.addInitScript(storage => {
    sessionStorage.setItem("nt-intro-seen", "1");
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
    }
  }, storage);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  return {context, page, errors};
}

async function look(page, route) {
  await page.goto(base + route, {waitUntil: "load"});
  await page.waitForTimeout(150);
  const dark = await page.evaluate(() => document.documentElement.classList.contains("dark-mode"));
  return {dark, brightness: await page.evaluate(backgroundBrightness)};
}

async function expectAll(page, dark, label) {
  for (const route of PAGES) {
    const state = await look(page, route);
    assert.equal(state.dark, dark, `${route} ${label}: dark-mode class`);
    assert.ok(dark ? state.brightness < 110 : state.brightness > 150, `${route} ${label}: brightness ${state.brightness}`);
  }
}

test("with nothing saved, every page follows the phone", {timeout: 90000}, async () => {
  for (const scheme of ["light", "dark"]) {
    const {context, page, errors} = await phone(scheme);
    try {
      await expectAll(page, scheme === "dark", `on a ${scheme} phone`);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test("dark mode turned on in Match Garden carries to every page, and off on the home page clears it", {timeout: 90000}, async () => {
  // Light and dark live in the shared ⚙ menu; Match's own settings sheet keeps companion, card backs and colors.
  const {context, page, errors} = await phone("light", {matchGarden: "{}"});
  try {
    await page.goto(base + "/match/", {waitUntil: "load"});
    await page.locator(".portfolio-shell__toggle").click();
    assert.equal(await page.locator('select[aria-label="Game theme"]').count(), 0, "no empty Theme picker");
    await page.locator('select[aria-label="Color mode"]:visible').selectOption("dark");
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains("dark-mode")));
    await expectAll(page, true, "after Match's switch");
    await page.goto(base + "/", {waitUntil: "load"});
    assert.equal(await page.locator("#theme-switch").getAttribute("aria-checked"), "true");
    await page.locator("#theme-switch").click();
    await expectAll(page, false, "after the home switch");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("the shell's Color setting in Great Flow reaches pages outside the shell", {timeout: 60000}, async () => {
  const {context, page, errors} = await phone("dark", {greatFlowExpedition: "{}"});
  try {
    await page.goto(base + "/flow/", {waitUntil: "load"});
    await page.locator(".portfolio-shell__toggle").click(); // the game opens in play; settings are in the top bar
    await page.locator('select[aria-label="Color mode"]:visible').selectOption("light");
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark-mode")), false);
    await expectAll(page, false, "after Flow chose Light on a dark phone");
    await page.goto(base + "/flow/", {waitUntil: "load"});
    await page.locator(".portfolio-shell__toggle").click(); // the game opens in play; settings are in the top bar
    await page.locator('select[aria-label="Color mode"]:visible').selectOption("system");
    await expectAll(page, true, "after Flow chose Device on a dark phone");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("a dark mode chosen in Match or Rescue before it was shared is kept, once", {timeout: 60000}, async () => {
  for (const [route, storage] of [["/match/", {matchGarden: JSON.stringify({darkMode: true})}],
                                  ["/rescue/", {"critterRescue.darkMode": "on"}]]) {
    const {context, page, errors} = await phone("light", storage);
    try {
      assert.equal((await look(page, route)).dark, true, `${route} keeps its dark mode`);
      assert.equal((await look(page, "/")).dark, true, `${route}'s dark mode reaches the home page`);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
  // A choice already made elsewhere wins over the old per-game switch.
  const {context, page} = await phone("light", {
    matchGarden: JSON.stringify({darkMode: true}),
    "network-tycoon-player-preferences-v1": JSON.stringify({darkMode: false}),
  });
  try {
    assert.equal((await look(page, "/match/")).dark, false);
  } finally { await context.close(); }
});
