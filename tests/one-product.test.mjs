// Every game feels like one product (design/refinement-campaign.md, Phase 1): Match Garden and Critter Rescue fit a phone
// screen with no page scroll, all nine games share one top bar, and Great Flow grades a level by its turns.
//
//   node --test tests/one-product.test.mjs   (serves dist/, building it if missing)
/* global startGame, level:writable, newRound -- Match Garden's page globals, used in page.evaluate */
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();
let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

// The smallest phone the campaign checks: 393 x 659, an iPhone 15 with Safari's bars showing.
async function open(route, storage = {}) {
  const context = await browser.newContext({viewport: {width: 393, height: 659}, isMobile: true, hasTouch: true, serviceWorkers: "block"});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(storage => {
    sessionStorage.setItem("nt-intro-seen", "1");
    for (const [key, value] of Object.entries(storage)) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, storage);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base + route, {waitUntil: "load"});
  await page.locator(".portfolio-shell__toggle").waitFor();
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  return {context, page, errors};
}

// What the player can see without scrolling: the page's overflow, and every wanted piece that isn't fully on screen.
const offScreen = (page, wanted) => page.evaluate(wanted => {
  const doc = document.scrollingElement, out = [];
  if (doc.scrollHeight > innerHeight + 1) out.push(`page scrolls ${doc.scrollHeight - innerHeight}px down`);
  if (doc.scrollWidth > innerWidth + 1 || innerWidth !== 393) out.push(`page is ${doc.scrollWidth}px wide`);
  for (const q of wanted) {
    const found = [...document.querySelectorAll(q)];
    if (!found.length) out.push(q + " missing");
    for (const el of found) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${q} at ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    }
  }
  return out;
}, wanted);

test("Match Garden: every board size and the helpers fit a 393 x 659 phone with no scroll", async () => {
  const {context, page, errors} = await open("/match/");
  try {
    const shapes = new Set();
    for (let n = 1; n <= 20; n++) {
      const cards = await page.evaluate(n => { startGame(false); level = n; newRound(); return level === n ? document.querySelectorAll(".card").length : 0; }, n);
      await page.waitForTimeout(60);
      if (shapes.has(cards)) continue;
      shapes.add(cards);
      assert.deepEqual(await offScreen(page, [".portfolio-shell", ".hud", ".card", ".helper:not([hidden])"]), [], `level ${n}, ${cards} cards`);
    }
    assert.ok(shapes.size >= 4, [...shapes].join());
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Sizes 7 and 9 are only on numbered trails: Moonlight Meadow 4 and 10.
const TRAIL = {7: 4, 9: 10};
for (const size of [6, 7, 8, 9, 10]) test(`Critter Rescue: a ${size} x ${size} trail and its tools fit a 393 x 659 phone with no scroll`, async () => {
  const {context, page, errors} = await open("/rescue/", {"critterRescue.tutorialSeen": "yes", "critterRescue.boardSize": String(size), "critterRescue.play": JSON.stringify(TRAIL[size] ? {mode: "trail", world: "moon", trail: TRAIL[size]} : {mode: "free"}), "critterRescue.trails": JSON.stringify({v: 1, done: {moon: {[TRAIL[size] - 1]: {best: 9, gold: 0}}}, open: ["moon"]})});
  try {
    assert.equal(await page.locator("#board > *").count(), size * size);
    assert.deepEqual(await offScreen(page, [".portfolio-shell", ".rx-row", "#board > *", ".board-actions button"]), []);
    assert.ok((await page.locator("#board > *").first().boundingBox()).width >= 33, "tiles stay big enough to tap");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("one top bar: every game has Home, its name and level, biscuits and Menu, in that order and at one height", async () => {
  const seen = await Promise.all(["tycoon2", "flow", "paws", "match", "rescue", "starlight", "tangle", "tinker2"].map(async game => {
    const {context, page} = await open(`/${game}/`);
    try {
      await page.locator(".portfolio-shell__treats").waitFor();
      return await page.evaluate(game => {
        const at = q => document.querySelector(`.portfolio-shell ${q}`).getBoundingClientRect(), bar = document.querySelector(".portfolio-shell");
        const spots = ["home", "name", "treats", "toggle"].map(part => at(`.portfolio-shell__${part}`));
        return {game, height: Math.round(bar.getBoundingClientRect().height), homeX: Math.round(spots[0].left), menuX: Math.round(spots[3].right), ordered: spots.every((r, i) => !i || r.left >= spots[i - 1].right - 1), sub: !!document.querySelector(".portfolio-shell__sub")?.textContent.trim(), bars: document.querySelectorAll(".portfolio-shell").length};
      }, game);
    } finally { await context.close(); }
  }));
  for (const bar of seen) assert.deepEqual({...bar, game: ""}, {...seen[0], game: ""}, bar.game);
  assert.ok(seen[0].ordered && seen[0].sub && seen[0].bars === 1, JSON.stringify(seen[0]));
});

test("Great Flow: few turns earn three stars, an old clear can be played again for stars, and the best grade is kept", async () => {
  // A save from before stars: levels 1 to 5 cleared, now on level 6.
  const old = {economyVersion: 3, firstClear: true, levelIndex: 5, unlockedLevel: 5, claimedCookieRewards: [0, 1, 2, 3, 4]};
  const {context, page, errors} = await open("/flow/", {"nt-coach-flow": "1", greatFlowExpedition: JSON.stringify(old), "portfolio.settings.v1": JSON.stringify({schemaVersion: 1, accessibility: {motion: "reduce"}})});
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("greatFlowExpedition")));
  const solve = async () => { for (const [cell, turns] of [[11, 1], [12, 2], [23, 1], [24, 3]]) for (let k = 0; k < turns; k++) await page.locator(`.pipe[data-index="${cell}"]`).click(); await page.locator("#test-button").click(); await page.locator("#result-button").waitFor(); };
  try {
    await page.locator(".portfolio-shell__name").click(); await page.locator("#level-list[open]").waitFor();
    assert.equal(await page.locator("#level-list-grid button:enabled").count(), 6);
    assert.match(await page.locator('[data-level="0"]').getAttribute("aria-label"), /cleared, no stars yet/);
    await page.locator('[data-level="0"]').click();
    await solve();
    assert.equal(await page.locator("#result-stars .on").count(), 3);
    assert.equal((await saved()).stars[0], 3);
    // Play again with many spare turns: one star on the card, the three stay in the save, and so does the way to level 6.
    await page.locator("#result-again").click();
    for (let k = 0; k < 16; k++) await page.locator('.pipe[data-index="1"]').click();
    await solve();
    assert.equal(await page.locator("#result-stars .on").count(), 1);
    const after = await saved();
    assert.deepEqual([after.stars[0], after.unlockedLevel, after.claimedCookieRewards.length], [3, 5, 5]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("one top bar: a long place name never hides the level number", async () => {
  const long = [["/flow/", {greatFlowExpedition: JSON.stringify({coins: 0, levelIndex: 253, unlockedLevel: 253, economyVersion: 3, claimedCookieRewards: []})}, /254$/], ["/rescue/", {"critterRescue.tutorialSeen": "yes", "critterRescue.play": JSON.stringify({mode: "trail", world: "moon", trail: 10}), "critterRescue.trails": JSON.stringify({v: 1, done: {moon: {9: {best: 9, gold: 0}}}, open: ["moon"]})}, /10$/]];
  for (const [route, save, want] of long) { const {context, page} = await open(route, {...save, "nt-treats": JSON.stringify({v: 1, total: 1200, spent: 0, cleared: {}})}); try { await page.waitForTimeout(500); const [text, over] = await page.evaluate(() => { const e = document.querySelector(".portfolio-shell__sub"); return [e.textContent.trim(), e.scrollWidth - e.clientWidth]; }); assert.match(text, want, route); assert.ok(over <= 1, `${route}: "${text}" fits`); } finally { await context.close(); } }
});

// Phones held sideways (refinement campaign, Dec 27): the board takes the height the bar leaves, everything else stands
// beside it, and every button can be reached with no scroll. A normal phone and a small one with the browser's bars showing.
const SIDEWAYS = {
  flow: ["#pipe-grid", ["#test-button", ".board-actions button"]], match: ["#board", [".helper:not([hidden])"]], rescue: ["#board", [".board-actions button"]],
  tinker2: ["#stage", [".tk-go", ".tk-tools button"]], tycoon2: ["#stage", [".t2-actions button", ".t2-card"]], tangle: ["#board", ["#restartBtn", "#hintBtn"]], starlight: ["#board", ["#undoBtn", "#restartBtn", "#hintBtn"]], paws: ["#maze", ["#pause-button"]],
};
for (const [width, height] of [[844, 390], [667, 320]]) test(`a phone held sideways (${width} x ${height}): every game's board is tall and every button is in reach`, {timeout: 90000}, async () => {
  const found = await Promise.all(Object.entries(SIDEWAYS).map(async ([game, [board, buttons]]) => {
    const {context, page, errors} = await open(`/${game}/`, {matchGarden: JSON.stringify({roundNumber: 21, completed: 20}), "critterRescue.tutorialSeen": "yes", tinker2: "{}"});
    try {
      await page.setViewportSize({width, height}); await page.reload({waitUntil: "load"}); await page.locator(".portfolio-shell__toggle").waitFor(); await page.locator(board).waitFor(); await page.waitForTimeout(1200);
      const wrong = await page.evaluate(([board, buttons]) => {
        document.querySelectorAll("dialog[open]").forEach(d => d.close());
        const out = [], doc = document.scrollingElement, bar = document.querySelector(".portfolio-shell").getBoundingClientRect(), b = document.querySelector(board).getBoundingClientRect();
        if (doc.scrollHeight > innerHeight + 1 || doc.scrollWidth > innerWidth + 1) out.push(`page is ${doc.scrollWidth} x ${doc.scrollHeight}`);
        if (b.height < (innerHeight - bar.height) * .8) out.push(`board only ${Math.round(b.height)}px tall`);
        if (b.top < bar.bottom - 1 || b.bottom > innerHeight + 1) out.push(`board from ${Math.round(b.top)} to ${Math.round(b.bottom)}`);
        for (const q of buttons) {
          const all = [...document.querySelectorAll(q)].filter(e => e.offsetWidth); if (!all.length) out.push(q + " missing");
          for (const e of all) { const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${q} at ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); else if (!e.contains(top)) out.push(`${q} is under ${top?.id || top?.className}`); }
        }
        return out;
      }, [board, buttons]);
      return [game, ...wrong, ...errors];
    } finally { await context.close(); }
  }));
  assert.deepEqual(found, Object.keys(SIDEWAYS).map(game => [game]));
});
