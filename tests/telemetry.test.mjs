// Site health events from public/analytics.js: js_error and web_vital, pushed to the data layer.
//
//   node --test tests/telemetry.test.mjs   (serves dist/, building it if missing)
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();
let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

async function open(route, storage = {}) {
  const context = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(storage => {
    sessionStorage.setItem("nt-intro-seen", "1");
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }, storage);
  const page = await context.newPage();
  page.on("pageerror", () => {});  // the errors below are thrown on purpose
  await page.goto(base + route, {waitUntil: "load"});
  return {context, page};
}
const events = (page, name) => page.evaluate(name => window.dataLayer.filter(e => e.event === name), name);
const hide = page => page.evaluate(() => {
  Object.defineProperty(document, "visibilityState", {value: "hidden", configurable: true});
  document.dispatchEvent(new Event("visibilitychange"));
});

test("errors from the site's code are reported once each, at most five, without what a player typed", async () => {
  const {context, page} = await open("/tinker/");
  try {
    await page.addScriptTag({content: `
      const fail = text => setTimeout(() => { throw new Error(text); });
      fail('Could not save "Acme Fiber Co" to https://example.com/save?id=42');
      fail('Could not save "Acme Fiber Co" to https://example.com/save?id=42');
      for (let i = 0; i < 6; i++) fail("Broken part " + i);
      Promise.reject(new TypeError("missing piece"));`});
    await page.waitForTimeout(300);
    const errors = await events(page, "js_error");
    assert.equal(errors.length, 5, JSON.stringify(errors.map(e => e.nt_message)));
    assert.deepEqual(
      {kind: errors[0].nt_kind, message: errors[0].nt_message, game: errors[0].nt_game},
      {kind: "error", message: 'Uncaught Error: Could not save "…" to …', game: "tinker"});
    assert.equal(errors[0].nt_source, "/tinker/");  // code added at run time has no file of its own
  } finally { await context.close(); }
});

test("an error in one of the site's files names the file without its hash, and the line", async () => {
  const {context, page} = await open("/paws/");
  try {
    await page.route("**/boom.v-0123456789.js", route => route.fulfill({contentType: "text/javascript", body: "\n\nthrow new Error('boom');"}));
    await page.addScriptTag({url: base + "/boom.v-0123456789.js"}).catch(() => {});
    await page.waitForTimeout(300);
    const errors = await events(page, "js_error");
    assert.deepEqual(errors.map(e => e.nt_source), ["/boom.js:3"]);
  } finally { await context.close(); }
});

test("unhandled rejections are reported, and nothing is sent when analytics is off", async () => {
  let {context, page} = await open("/match/");
  try {
    await page.addScriptTag({content: `Promise.reject(new TypeError("missing piece"));`});
    await page.waitForTimeout(300);
    const [rejection] = await events(page, "js_error");
    assert.equal(rejection.nt_kind, "rejection");
    assert.equal(rejection.nt_message, "missing piece");
  } finally { await context.close(); }
  ({context, page} = await open("/match/", {"nt-analytics-off": "1"}));
  try {
    await page.addScriptTag({content: `setTimeout(() => { throw new Error("quiet"); });`});
    await page.waitForTimeout(300);
    await hide(page);
    assert.deepEqual([...await events(page, "js_error"), ...await events(page, "web_vital")], []);
  } finally { await context.close(); }
});

test("web vitals are sent once, when the page is first hidden", async () => {
  const {context, page} = await open("/flow/");
  try {
    // Browsers stop measuring LCP at the first input, so let the page paint before clicking (a slow
    // CI runner can otherwise click first, and then no LCP exists to report).
    await page.evaluate(() => new Promise(resolve => new PerformanceObserver((list, observer) => {
      observer.disconnect(); resolve();
    }).observe({type: "largest-contentful-paint", buffered: true})));
    await page.mouse.click(200, 400);
    await page.waitForTimeout(300);
    assert.deepEqual(await events(page, "web_vital"), [], "nothing before the page is hidden");
    await hide(page);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    const vitals = await events(page, "web_vital");
    const kinds = vitals.map(v => v.nt_kind);
    assert.ok(kinds.includes("LCP") && kinds.includes("CLS"), kinds.join());
    assert.equal(new Set(kinds).size, kinds.length, "each metric once");
    for (const v of vitals) {
      assert.ok(Number.isInteger(v.nt_metric_value) && v.nt_metric_value >= 0, `${v.nt_kind} ${v.nt_metric_value}`);
      assert.ok(["good", "needs-improvement", "poor"].includes(v.nt_how));
      assert.equal(v.nt_game, "flow");
    }
  } finally { await context.close(); }
});

test("the Daily Puzzle Pack reports opens, game starts, results and a completed pack", async () => {
  const date = new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date());
  const won = {attempts: 1, won: true, score: 950, medal: "Gold", cookies: 3};
  const day = {tinker: won, paws: won, flow: won, rescue: won, tangle: won, match: {attempts: 1, won: false, score: 0, medal: null, cookies: 0}};
  const save = JSON.stringify({avatar: "fox", days: {[date]: day}});

  let {context, page} = await open("/daily/", {"nt-daily-puzzle-pack-v1": save});
  try {
    const [opened] = await events(page, "pack_open");
    assert.deepEqual([opened.nt_game, opened.nt_how, opened.nt_streak], ["daily", "first", 0]);
    assert.match(opened.nt_kind, /^(easy|gentle|steady|tricky|tough|expert|maximum)$/);
    await page.reload({waitUntil: "load"});
    assert.equal((await events(page, "pack_open"))[0].nt_how, "again");
    assert.deepEqual(await events(page, "game_start"), [], "the pack page is not a game");
  } finally { await context.close(); }

  ({context, page} = await open(`/match/?pack=${date}`, {"nt-daily-puzzle-pack-v1": save}));
  try {
    const [start] = await events(page, "pack_game_start");
    assert.deepEqual([start.nt_game, start.nt_how, start.nt_attempts], ["match", "retry", 1]);
    await page.evaluate(() => window.NTDaily.report(true, 0));
    await page.waitForFunction(() => window.dataLayer.some(e => e.event === "pack_complete"), null, {timeout: 5000});
    const [result] = await events(page, "pack_game_result");
    assert.deepEqual([result.nt_kind, result.nt_how, result.nt_attempts], ["solved", "silver", 2]);
    const [complete] = await events(page, "pack_complete");
    assert.deepEqual([complete.nt_game, complete.nt_streak, complete.nt_moves], ["match", 1, 6]);
  } finally { await context.close(); }
});
