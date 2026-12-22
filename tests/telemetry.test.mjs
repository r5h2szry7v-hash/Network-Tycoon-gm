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

// Every event analytics.js lets through must also be in Tag Manager's trigger and the README, or GA4 never sees it.
// (Paws sent level_fail for weeks while the allow-list dropped it.)
test("each allowed event is in the Tag Manager trigger and the analytics README", async () => {
  const {readFile} = await import("node:fs/promises");
  const root = new URL("../", import.meta.url);
  const source = await readFile(new URL("public/analytics.js", root), "utf8");
  const events = JSON.parse(source.match(/const EVENTS = (\[[^\]]*\])/)[1]);
  const gtm = await readFile(new URL("docs/analytics/gtm-ga4-network-tycoon.json", root), "utf8");
  const trigger = gtm.match(/\^\(([a-z_|]+)\)\$/)[1].split("|");
  const readme = await readFile(new URL("docs/analytics/README.md", root), "utf8");
  assert.deepEqual(events.filter(e => !trigger.includes(e)), [], "missing from the GTM trigger");
  assert.deepEqual(events.filter(e => !readme.includes("| `" + e + "` |")), [], "missing from the README event table");
});

// GA4 reads event parameters with these names as where the visit came from (js_error's "source" once filled the traffic report).
test("no Tag Manager event parameter uses a GA4 traffic-source name", async () => {
  const {readFile} = await import("node:fs/promises");
  const root = new URL("../", import.meta.url);
  const gtm = JSON.parse(await readFile(new URL("docs/analytics/gtm-ga4-network-tycoon.json", root), "utf8"));
  const reserved = ["source", "medium", "campaign", "campaign_id", "term", "content", "gclid", "dclid", "srsltid"];
  const sent = gtm.containerVersion.tag.flatMap(t => t.parameter.filter(p => p.key === "eventSettingsTable").flatMap(p => p.list.map(row => Object.fromEntries(row.map.map(m => [m.key, m.value])))));
  assert.deepEqual(sent.filter(p => reserved.includes(p.parameter)), []);
  assert.equal(sent.find(p => p.parameterValue === "{{DLV - nt_source}}")?.parameter, "error_source");
});

// The Journey's stops (Tycoon, Phase 1): stop_shown carries lane, stop_choice carries how and choice.
test("Tycoon's stop_shown and stop_choice reach the data layer with lane and choice", async () => {
  const {context, page} = await open("/tycoon/");
  try {
    await page.evaluate(() => { window.ntTrack("stop_shown", {kind: "letter", lane: "story"}); window.ntTrack("stop_choice", {kind: "offer", how: "mack", choice: "wait"}); });
    const [shown] = await events(page, "stop_shown"), [choice] = await events(page, "stop_choice");
    assert.equal(shown?.nt_kind, "letter");
    assert.equal(shown?.nt_lane, "story");
    assert.equal(choice?.nt_how, "mack");
    assert.equal(choice?.nt_choice, "wait");
  } finally { await context.close(); }
});

// The Journey's Phase 6 events: act_complete, region_open and stop_puzzle carry kind (and how); journal_open is bare.
test("Tycoon's Phase 6 events reach the data layer", async () => {
  const {context, page} = await open("/tycoon/");
  try {
    await page.evaluate(() => { window.ntTrack("act_complete", {kind: "act_1"}); window.ntTrack("region_open", {kind: "seaside"}); window.ntTrack("journal_open", {}); window.ntTrack("stop_puzzle", {kind: "detour", how: "solved"}); });
    const [act] = await events(page, "act_complete"), [region] = await events(page, "region_open"), [journal] = await events(page, "journal_open"), [puzzle] = await events(page, "stop_puzzle");
    assert.equal(act?.nt_kind, "act_1");
    assert.equal(region?.nt_kind, "seaside");
    assert.ok(journal);
    assert.equal(puzzle?.nt_kind, "detour");
    assert.equal(puzzle?.nt_how, "solved");
  } finally { await context.close(); }
});

test("Paws' level_fail reaches the data layer", async () => {
  const {context, page} = await open("/paws/");
  try {
    await page.evaluate(() => window.ntTrack("level_fail", {level: 3, seconds: 41, collected: 5}));
    const [sent] = await events(page, "level_fail");
    assert.equal(sent?.nt_level, 3);
    assert.equal(sent?.nt_seconds, 41);
    assert.equal("nt_collected" in sent, false);
  } finally { await context.close(); }
});

// Growth plumbing: a tagged link's utm_* values are kept and sent on game_start and first_win.
test("utm values from a tagged link ride on game_start and first_win, which is sent once per game", async () => {
  const {context, page} = await open("/match/?utm_source=TikTok&utm_medium=social&utm_campaign=match");
  try {
    await page.evaluate(() => { window.ntTrack("game_start", {level: 1}); window.ntTrack("level_complete", {level: 1}); window.ntTrack("level_complete", {level: 2}); });
    const [start] = await events(page, "game_start");
    assert.deepEqual([start.nt_utm_source, start.nt_utm_medium, start.nt_utm_campaign], ["tiktok", "social", "match"]);
    const wins = await events(page, "first_win");
    assert.equal(wins.length, 1);
    assert.deepEqual([wins[0].nt_game, wins[0].nt_level, wins[0].nt_utm_source], ["match", 1, "tiktok"]);
    assert.equal(typeof wins[0].nt_seconds, "number");
    const [complete] = await events(page, "level_complete");
    assert.equal(complete.nt_utm_source, undefined, "only game_start and first_win carry utm values");
    // A later visit without the tags still knows where the player came from; the first win isn't sent again.
    await page.goto(base + "/match/", {waitUntil: "load"});
    await page.evaluate(() => { window.ntTrack("game_start", {level: 2}); window.ntTrack("level_complete", {level: 2}); });
    assert.equal((await events(page, "game_start"))[0].nt_utm_campaign, "match");
    assert.deepEqual(await events(page, "first_win"), []);
  } finally { await context.close(); }
});

test("first_win is not sent for a player who played before it shipped (old saves keep working)", async () => {
  const {context, page} = await open("/flow/", {"nt-visits-flow": JSON.stringify({first: 20000, last: 20000})});
  try {
    await page.evaluate(() => window.ntTrack("level_complete", {level: 7}));
    assert.deepEqual(await events(page, "first_win"), []);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-first-win"))).flow > 0, true, "marked so it never fires later");
  } finally { await context.close(); }
});

test("a Share tap sends share_click, and the shared link is tagged share / player / the game", async () => {
  const {context, page} = await open("/starlight/");
  try {
    await page.evaluate(() => { navigator.share = undefined; window.copied = ""; navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; });
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.ntShare = ""; b.dataset.ntShareKind = "win"; b.id = "t-share"; document.body.append(b); });
    await page.click("#t-share");
    await page.waitForTimeout(200);
    const [click] = await events(page, "share_click");
    assert.deepEqual([click?.nt_game, click?.nt_kind], ["starlight", "win"]);
    assert.equal(await page.evaluate(() => window.copied), "https://networktycoongames.com/starlight/?utm_source=share&utm_medium=player&utm_campaign=starlight");
  } finally { await context.close(); }
});
