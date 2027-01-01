// Play a round of Match Garden, Critter Rescue, Starlight, Twinkle Tangle, Tinker Factory and others in the browser, the way a player does, and
// check it ends in a win with no page errors. The rules tests check the rules; this checks the page uses them.
//
//   node --test tests/play.test.mjs   (serves dist/, building it if missing)
/* global startGame, deck, matches, moves, state, endRound, useHelper, closeModal, level:writable, newRound, goHome, setScreen, petalsLeft, locked, scene -- Match Garden's page globals, read in page.evaluate */
/* global TwinkleTangle, TangleRules, dataLayer -- Twinkle Tangle's page globals */
/* global NT2, NT2Rules -- Network Tycoon 2's test hooks and rules */
/* global Tinker2 -- the new Tinker Factory prototype's test hooks */
import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";
import {solutionPoints, touchpad} from "./helpers/starlight.mjs";

const Rules = createRequire(import.meta.url)("../public/tangle/rules.js");

const base = await siteUrl();
let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

// The shared Motion setting with Reduce motion picked (the device's reduced-motion setting is not read since Dec 2026).
const REDUCE = {"portfolio.settings.v1": JSON.stringify({schemaVersion: 1, accessibility: {motion: "reduce"}})};

async function open(route, storage = {}, {insets, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block", ...options});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(storage => {
    sessionStorage.setItem("nt-intro-seen", "1");
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }, storage);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  // insets: emulate an iPhone's safe areas (notch / Dynamic Island), which env(safe-area-inset-*) reads
  if (insets) await (await context.newCDPSession(page)).send("Emulation.setSafeAreaInsetsOverride", {insets});
  await page.goto(base + route, {waitUntil: "load"});
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  return {context, page, errors};
}

const gameHome = `.portfolio-shell__tiles button:text-is("Game home")`;
// A control that lives in the top bar's menu: open the menu, then tap it.
async function fromMenu(page, control) {
  await page.locator(".portfolio-shell__toggle").click();
  await page.locator(control).click();
}

test("Match Garden: matching every pair wins the level with three stars", async () => {
  const {context, page, errors} = await open("/match/");
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(500);
    const pairs = await page.evaluate(() => {
      const byFace = {};
      for (const card of deck.filter(c => !c.matched)) (byFace[card.value] ??= []).push(card.id);
      return Object.values(byFace);
    });
    assert.ok(pairs.length >= 8 && pairs.every(p => p.length === 2), JSON.stringify(pairs));
    for (const pair of pairs) {
      for (const id of pair) await page.evaluate(id => document.querySelector(`.card[data-id="${id}"]`).click(), id);
      await page.waitForTimeout(80);
    }
    await page.locator(".success-stars").waitFor({timeout: 8000});
    const result = await page.evaluate(() => ({matches, moves, completed: state.completed,
      stars: document.querySelector(".success-stars")?.getAttribute("aria-label")}));
    assert.deepEqual(result, {matches: pairs.length, moves: pairs.length, completed: 1, stars: "3 out of 3 stars"});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Reads the clues on the board and opens a tile only when the clues prove it safe (single clues and
// pairs of clues, the same logic the generator promises is enough).
async function solveRescue(page) {
  return page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const board = document.getElementById("board"), tiles = () => [...board.children], n = Math.round(Math.sqrt(tiles().length));
    const around = i => {
      const r = Math.floor(i / n), c = i % n, out = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const rr = r + a, cc = c + b;
        if ((a || b) && rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
      }
      return out;
    };
    const clue = el => Number([...el.classList].find(k => k.startsWith("num-"))?.slice(4) ?? 0);
    tiles()[Math.floor(n / 2) * n + Math.floor(n / 2)].click();
    await wait(100);
    const dangers = new Set();
    for (let step = 0; step < 500 && !document.getElementById("winDialog").open; step++) {
      const els = tiles(), open = els.map(e => e.classList.contains("open")), rules = [];
      els.forEach((el, i) => {
        if (!open[i] || !clue(el)) return;
        const unknown = around(i).filter(j => !open[j] && !dangers.has(j));
        if (unknown.length) rules.push({unknown, need: clue(el) - around(i).filter(j => dangers.has(j)).length});
      });
      const safe = new Set(), before = dangers.size;
      for (const r of rules) {
        if (r.need === 0) r.unknown.forEach(i => safe.add(i));
        else if (r.need === r.unknown.length) r.unknown.forEach(i => dangers.add(i));
      }
      for (const a of rules) for (const b of rules) {
        if (a === b || a.unknown.length > b.unknown.length || !a.unknown.every(i => b.unknown.includes(i))) continue;
        const rest = b.unknown.filter(i => !a.unknown.includes(i));
        if (!rest.length) continue;
        if (b.need === a.need) rest.forEach(i => safe.add(i));
        else if (b.need - a.need === rest.length) rest.forEach(i => dangers.add(i));
      }
      const next = [...safe].find(i => !open[i] && !dangers.has(i));
      if (next === undefined) { if (dangers.size === before) break; continue; }
      els[next].click();
      await wait(30);
    }
    // The win dialog opens after the walk-home animation, which is longer on some trails.
    for (let t = 0; t < 100 && !document.getElementById("winDialog").open && !document.getElementById("hazardDialog").open; t++) await wait(100);
    return {size: n, won: document.getElementById("winDialog").open, hit: document.getElementById("hazardDialog").open};
  });
}

for (const size of ["6", "8", "10"]) {
  test(`Critter Rescue ${size}x${size}: a first trail can be won by reading the clues`, {timeout: 60000}, async () => {
    const {context, page, errors} = await open("/rescue/", {"critterRescue.boardSize": size, "critterRescue.play": JSON.stringify({mode: "free"})}); // a free trail: the numbered ones set their own size
    try {
      const result = await solveRescue(page);
      assert.deepEqual(result, {size: Number(size), won: true, hit: false});
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}

// Twinkle Tangle: drag lanterns with real pointer input. boardPoint turns a board position (360 x 480) into
// page pixels.
// Each season's page colour in light mode (public/tangle/themes/<season>.js).
const TangleThemesColors = {spring: "#fff6ec", summer: "#fff8e6"};
const boardPoint = (page, p) => page.evaluate(([x, y]) => {
  const svg = document.getElementById("board"), pt = svg.createSVGPoint();
  pt.x = x; pt.y = y;
  const q = pt.matrixTransform(svg.getScreenCTM());
  return [q.x, q.y];
}, p);
async function dragLantern(page, from, to) {
  const [a, b] = [await boardPoint(page, from), await boardPoint(page, to)];
  await page.mouse.move(...a);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10);
  await page.mouse.up();
}

test("Twinkle Tangle: one drag untangles level 1, lights it up and earns three paws", async () => {
  const {context, page, errors} = await open("/tangle/");
  try {
    const start = await page.evaluate(() => TwinkleTangle.state());
    assert.deepEqual([start.level, start.moves, start.crossings, start.won], [1, 0, 1, false]);
    assert.equal(await page.locator("#board .lantern").count(), 5);
    assert.equal(await page.locator("#board .strand.hot").count(), 2, "both crossing strands glow");
    // The first-visit hint shows which lantern to move and where.
    assert.equal(await page.locator("#hint .hint-ring").count(), 1);
    const move = await page.evaluate(() => { const s = TwinkleTangle.state(), b = TangleRules.bestMove(s.pos, TangleRules.getLevel(1).edges); return [s.pos[b[0]], b[1]]; });
    await dragLantern(page, ...move);
    await page.locator("#win").waitFor({state: "visible", timeout: 5000});
    assert.deepEqual(await page.evaluate(() => TwinkleTangle.state()).then(s => [s.moves, s.crossings, s.won]), [1, 0, true]);
    assert.equal(await page.locator("#winPaws").getAttribute("aria-label"), "3 out of 3 paws");
    assert.equal(await page.locator("#winPaws .tt-paw.on").count(), 3, "three paws stamp in");
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#winPaws .tt-paw .paw-on")].map(p => getComputedStyle(p).animationDelay.split(",")[0])), ["0.4s", "0.82s", "1.24s"], "one after another");
    assert.ok(await page.locator("#board.lit").count(), "the lights come on");
    const save = JSON.parse(await page.evaluate(() => localStorage.getItem("twinkleTangle")));
    assert.deepEqual([save.v, save.level, save.unlocked, save.best[1], save.treats, save.stickers], [2, 2, 2, {paws: 3, moves: 1}, 3, ["perfect"]]);
    assert.match(await page.textContent("#winRewards"), /New sticker: Neat Paws!/); // the biscuits show in the shared win strip
    const events = await page.evaluate(() => dataLayer.filter(e => /^(game_start|level_start|level_complete)$/.test(e.event))
      .map(e => [e.event, e.nt_game, e.nt_level, e.nt_moves, e.nt_paws, e.nt_par]));
    assert.deepEqual(events, [["game_start", "tangle", 1, undefined, undefined, undefined], ["level_start", "tangle", 1, undefined, undefined, 1],
      ["level_complete", "tangle", 1, 1, 3, 1]]);
    assert.equal(await page.evaluate(() => dataLayer.find(e => e.event === "level_complete").nt_how), "solo", "a win without a hint says so (the Garden party counts them)");
    await page.click("#nextBtn");
    assert.equal((await page.evaluate(() => TwinkleTangle.state())).level, 2);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: a level in progress comes back after a reload, and lanterns stay on the board", async () => {
  // Nothing seeded (the helper would seed it again on reload): play from a first visit.
  const {context, page, errors} = await open("/tangle/");
  try {
    const before = await page.evaluate(() => TwinkleTangle.state());
    // Drag a lantern that does not fix the tangle far past the board's corner: it stops inside the edge.
    const other = await page.evaluate(() => { const s = TwinkleTangle.state(); return (TangleRules.bestMove(s.pos, TangleRules.getLevel(1).edges)[0] + 1) % s.pos.length; });
    await dragLantern(page, before.pos[other], [-200, -200]);
    const moved = await page.evaluate(() => TwinkleTangle.state());
    assert.equal(moved.moves, 1);
    assert.equal(moved.won, false);
    // Screen readers hear the count once the move ends.
    await page.waitForFunction(() => /crossings? left, 1 move$/.test(document.getElementById("announce").textContent));
    assert.ok(await page.evaluate(() => { const s = TwinkleTangle.state(); return s.pos.every((p, i) => TangleRules.fits(s.pos, i, p)); }));
    const pad = await page.evaluate(() => TangleRules.EDGE_PAD);
    assert.deepEqual(moved.pos[other], [pad, pad], "stopped at the corner");
    await page.reload({waitUntil: "load"});
    const after = await page.evaluate(() => TwinkleTangle.state());
    assert.deepEqual([after.level, after.moves, after.pos], [1, 1, moved.pos]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: a later season's levels load when needed, and the picker groups levels by season", async () => {
  const save = JSON.stringify({v: 1, level: 45, unlocked: 45, best: {1: {paws: 3, moves: 1}}, introSeen: true, seasonsSeen: ["spring", "summer"]});
  const {context, page, errors} = await open("/tangle/", {twinkleTangle: save});
  try {
    await page.waitForFunction(() => window.TwinkleTangle && TwinkleTangle.state()?.level === 45, null, {timeout: 5000});
    assert.match(await page.textContent("#levelLabel"), /^Summer · Level 45 · /);
    const loaded = await page.evaluate(() => [...document.scripts].map(s => s.src).filter(src => /\/tangle\/levels\//.test(src)).map(src => src.replace(/^.*\/levels\/|\.v-[0-9a-f]+/g, "")));
    assert.deepEqual(loaded.sort(), ["spring.js", "summer.js"], "only the seasons in play are fetched");
    const themes = await page.evaluate(() => [...document.scripts].map(s => s.src).filter(src => /\/tangle\/themes\//.test(src)).map(src => src.replace(/^.*\/themes\/|\.v-[0-9a-f]+/g, "")));
    assert.deepEqual(themes.sort(), ["spring.js", "summer.js"], "and only their themes");
    await page.click("#levelsBtn");
    await page.locator("#mapDialog[open] .tt-node").first().waitFor();
    assert.deepEqual(await page.$$eval("#levelGrid h3", hs => hs.map(h => h.firstChild.textContent)), ["Spring", "Summer", "Autumn", "Winter"]);
    assert.equal(await page.locator("#levelGrid .tt-level-btn").count(), 120);
    assert.equal(await page.locator("#levelGrid .tt-level-btn:not([disabled])").count(), 45);
    // Picking level 1 goes back to Spring.
    await page.click('#levelGrid [data-n="1"]');
    assert.match(await page.textContent("#levelLabel"), /^Spring · Level 1 · /);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: hooked lanterns stay put, bows swap strands, and each new idea is explained once", async () => {
  const save = JSON.stringify({v: 1, level: 21, unlocked: 101, best: {}, introSeen: true, seasonsSeen: ["spring", "winter"]});
  const {context, page, errors} = await open("/tangle/", {twinkleTangle: save});
  try {
    // Level 21 brings in hooks: its card was shown (and remembered), and the ? button shows it again.
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")).ideasSeen), ["fixed"]);
    await page.click("#ideaBtn");
    assert.equal(await page.textContent("#ideaList h3"), "Lanterns on hooks");
    await page.keyboard.press("Escape");
    // Dragging the hooked lantern leaves it where it is, and is not a move.
    const hook = await page.evaluate(() => TangleRules.getLevel(21).fixed[0]);
    const before = await page.evaluate(() => TwinkleTangle.state());
    await dragLantern(page, before.pos[hook], [before.pos[hook][0] + 60, before.pos[hook][1] + 60]);
    const after = await page.evaluate(() => TwinkleTangle.state());
    assert.deepEqual(after.pos[hook], before.pos[hook]);
    assert.equal(after.moves, 0);
    assert.match(await page.textContent("#bubble"), /hook/);
    // Level 101 brings in stretch and bows: tapping a bow swaps its strands and counts one move.
    await page.click("#levelsBtn");
    await page.click('#levelGrid [data-n="101"]');
    await page.locator("#ideaDialog[open]").waitFor({timeout: 5000});
    assert.deepEqual(await page.$$eval("#ideaList h3", hs => hs.map(h => h.textContent)), ["Don't stretch too far", "Bow knots"]);
    await page.click("#ideaDialog .tt-btn.primary");
    const tied = await page.evaluate(() => TwinkleTangle.state());
    assert.equal(tied.level, 101);
    await page.locator("#knots .knot").first().click();
    const untied = await page.evaluate(() => TwinkleTangle.state());
    assert.equal(untied.knots[0], 1 - tied.knots[0]);
    assert.equal(untied.moves, 1);
    assert.notEqual(untied.crossings, tied.crossings);
    // The bow's new state is saved with the level in progress (reloading restores it from there).
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")));
    assert.deepEqual(stored.current.knots, untied.knots);
    assert.deepEqual(stored.ideasSeen, ["fixed", "stretch", "knots"]);
    // A card already seen is not shown again.
    await page.click("#levelsBtn");
    await page.click('#levelGrid [data-n="21"]');
    assert.equal(await page.locator("#ideaDialog[open]").count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: a new season opens with its welcome and its own look, remembered for next time", async () => {
  const save = JSON.stringify({v: 1, level: 30, unlocked: 31, best: {}, introSeen: true, ideasSeen: ["fixed"], seasonsSeen: ["spring"]});
  const {context, page, errors} = await open("/tangle/", {twinkleTangle: save});
  try {
    const page0 = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--tt-page").trim());
    assert.equal(page0, TangleThemesColors.spring);
    assert.match(await page.innerHTML("#gearMack"), /<g/, "Mack wears Spring's daisies");
    await page.click("#levelsBtn");
    await page.click('#levelGrid [data-n="31"]');
    await page.locator("#sceneDialog[open]").waitFor({timeout: 5000});
    assert.equal(await page.textContent("#sceneTitle"), "Summer!");
    // Closing the welcome shows the season's new idea.
    await page.click("#sceneDialog .tt-btn");
    await page.locator("#ideaDialog[open]").waitFor({timeout: 2000});
    assert.equal(await page.textContent("#ideaList h3"), "Two colours of lights");
    await page.click("#ideaDialog .tt-btn.primary");
    const look = await page.evaluate(() => ({page: getComputedStyle(document.documentElement).getPropertyValue("--tt-page").trim(),
      scene: document.querySelector("#backdrop").style.getPropertyValue("--art").match(/\/tangle[^")]+/)?.[0], paint: JSON.parse(localStorage.getItem("twinkleTangle.paint")).id}));
    assert.deepEqual(look, {page: TangleThemesColors.summer, scene: "/tangle/art/summer-backdrop.webp", paint: "summer"});
    for (const [size, art] of [[{width: 390, height: 844}, "summer-backdrop"], [{width: 820, height: 1000}, "summer-backdrop"], [{width: 1280, height: 800}, "summer-wide"]]) { // the painting reaches every edge of the page, tall or wide
      await page.setViewportSize(size); await page.waitForTimeout(150); const r = await page.evaluate(() => { const r = document.querySelector("#backdrop .art").getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom]; }); assert.ok(r.every(gap => gap <= 0), JSON.stringify([size, r])); assert.ok((await page.evaluate(() => document.querySelector("#backdrop").style.getPropertyValue("--art"))).includes(art), JSON.stringify(size));
    }
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")));
    assert.deepEqual(stored.seasonsSeen, ["spring", "summer"]);
    // Back to Spring and on to Summer again: no second welcome.
    await page.click("#levelsBtn");
    await page.click('#levelGrid [data-n="30"]');
    await page.click("#levelsBtn");
    await page.click('#levelGrid [data-n="31"]');
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#sceneDialog[open]").count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: Mack's hints, the festival map, the wardrobe and the Midnight Knot", async () => {
  const best = {};
  for (let n = 1; n <= 9; n++) best[n] = {paws: 3, moves: 3};
  const save = JSON.stringify({v: 1, level: 10, unlocked: 10, best, introSeen: true, seasonsSeen: ["spring"]});
  const {context, page, errors} = await open("/tangle/", {twinkleTangle: save});
  const events = name => page.evaluate(name => dataLayer.filter(e => e.event === name).map(e => ({kind: e.nt_kind, how: e.nt_how, level: e.nt_level, streak: e.nt_streak})), name);
  try {
    // A version 1 save is paid a treat for each paw it had won (9 levels at 3 paws).
    assert.equal((await page.evaluate(() => TwinkleTangle.state())).treats, 27);
    // Follow Mack's hints to the end of level 10, a milestone.
    for (let i = 0; i < 20 && !(await page.evaluate(() => TwinkleTangle.state().won)); i++) {
      await page.click("#hintBtn");
      const h = await page.evaluate(() => { const s = TwinkleTangle.state(); return TangleRules.hintFor(TangleRules.getLevel(s.level), s.pos, s.knots); });
      assert.match(await page.textContent("#bubble"), new RegExp("Mack: .*lantern " + (h.i + 1)));
      assert.equal(await page.locator("#hint .hint-ring").count(), 1);
      await dragLantern(page, (await page.evaluate(() => TwinkleTangle.state())).pos[h.i], h.to);
    }
    await page.locator("#win").waitFor({state: "visible", timeout: 5000});
    assert.match(await page.textContent("#winTitle"), /Milestone! 10 levels lit/);
    assert.match(await page.textContent("#winRewards"), /New sticker: Blossom!/);
    await page.locator("#winRewards .sticker").waitFor();
    // Every tenth level opens an attraction, on the win card first and on the map for good.
    await page.locator("#winMap.big .tt-show.open").waitFor(); assert.equal(await page.textContent("#winText"), "The tulip carousel is open!");
    assert.ok((await events("hint_used")).every(e => e.kind === "lantern" && e.how === "level" && e.level === 10) && (await events("hint_used")).length >= 1);
    const won = await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")));
    assert.ok(won.stickers.includes("m10"));
    assert.ok(won.treats >= 27 + 1 + 10);
    // The map: level 10 is a gift showing its sticker; the Midnight Knot is ready (a dot on the map button).
    await page.click("#nextBtn");
    assert.equal(await page.locator("#mapBadge:not([hidden])").count(), 1);
    await page.click("#levelsBtn");
    await page.locator('#mapDialog[open] [data-n="10"] .sticker').waitFor();
    // The festival map keeps what was solved: ten lanterns lit, their attraction open, the rest dark, all of it wide enough to tap.
    assert.deepEqual(await page.evaluate(() => { const g = document.querySelector("#levelGrid"), s = g.querySelector(".spring"), imgs = [...s.querySelectorAll("img")]; return {lit: g.querySelectorAll(".tt-node.lit").length, open: g.querySelectorAll(".tt-show.open").length, shows: g.querySelectorAll(".tt-show").length, words: s.querySelector("small").textContent.trim(), broken: imgs.filter(i => i.complete && !i.naturalWidth).length, side: g.scrollWidth > g.clientWidth, tap: Math.min(...[...g.querySelectorAll("button")].map(b => b.getBoundingClientRect().width)) >= 44, slid: [...g.children].some(r => r.scrollTop), light: s.querySelector(".day").style.maskImage.split("radial-gradient").length - 1}; }),
      {lit: 10, open: 1, shows: 12, words: "10 of 30 lit 30", broken: 0, side: false, tap: true, slid: false, light: 12});
    assert.match(await page.textContent("#dailyNote"), /Ready/);
    // The wardrobe: buy the bandana for Pooch.
    await page.click("#wardrobeBtn");
    await page.click('[data-who="pooch"]');
    await page.click('[data-outfit="bandana"]');
    assert.equal(await page.textContent('[data-outfit="bandana"]'), "Take off");
    assert.match(await page.innerHTML("#gearPooch"), /outfit-bandana/, "Pooch wears it");
    assert.deepEqual(await events("outfit_bought"), [{kind: "bandana", how: "pooch", level: undefined, streak: undefined}]);
    await page.keyboard.press("Escape");
    // Tonight's Midnight Knot: its own look, solved with hints, a one-night streak.
    await page.click("#dailyBtn");
    await page.waitForFunction(() => TwinkleTangle.state()?.mode === "daily", null, {timeout: 5000});
    const daily = await page.evaluate(() => TwinkleTangle.state());
    assert.equal(daily.daily, await page.evaluate(() => TangleRules.dayKey()));
    assert.match(await page.textContent("#levelLabel"), /^Midnight Knot · /);
    assert.equal(await page.evaluate(() => document.querySelector("#backdrop").style.getPropertyValue("--art").match(/\/tangle[^")]+/)?.[0]), "/tangle/art/midnight-backdrop.webp"); // Gary's painted Midnight Knot scene
    for (let i = 0; i < 40 && !(await page.evaluate(() => TwinkleTangle.state().won)); i++) {
      const s = await page.evaluate(() => TwinkleTangle.state());
      const h = await page.evaluate(() => { const s = TwinkleTangle.state(); return TangleRules.hintFor(TangleRules.dailyLevel(s.daily), s.pos, []); });
      await dragLantern(page, s.pos[h.i], h.to);
    }
    await page.locator("#win").waitFor({state: "visible", timeout: 5000});
    assert.equal(await page.textContent("#winTitle"), "Midnight Knot untied!");
    assert.equal(await page.textContent("#nextBtn"), "Back to the festival");
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")));
    assert.deepEqual([after.daily.last, after.daily.streak, after.level], [daily.daily, 1, 11], "the daily does not move the season's place");
    assert.deepEqual((await events("daily_played")).map(e => [e.kind, e.streak]), [["start", 0], ["complete", 1]]);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle.paint")).id), "spring", "the next visit opens in the season's colours");
    await page.click("#nextBtn");
    await page.waitForFunction(() => TwinkleTangle.state()?.level === 11);
    assert.equal(await page.locator("#mapBadge:not([hidden])").count(), 0, "tonight's is done");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: tonight's knot picks up where it was left, but a night saved from the old kind of knot starts fresh", async () => {
  const best = {};
  for (let n = 1; n <= 9; n++) best[n] = {paws: 3, moves: 3};
  for (const [v, resumed] of [[undefined, false], [2, true]]) {
    // Tonight's lantern spots, as a save from earlier tonight would hold them.
    const key = Rules.dayKey(), pos = Rules.dailyLevel(key).start;
    const today = {date: key, pos, moves: 4, ...(v ? {v} : {})};
    const save = JSON.stringify({v: 2, level: 10, unlocked: 10, best, introSeen: true, seasonsSeen: ["spring"], daily: {last: "", streak: 0, best: 0, today}});
    const {context, page, errors} = await open("/tangle/", {twinkleTangle: save});
    try {
      await page.click("#levelsBtn");
      await page.click("#dailyBtn");
      await page.waitForFunction(() => TwinkleTangle.state()?.mode === "daily", null, {timeout: 5000});
      const s = await page.evaluate(() => TwinkleTangle.state());
      assert.equal(s.moves, resumed ? 4 : 0, v ? "the same kind of knot resumes" : "an old knot's positions are not reused");
      assert.equal(s.pos.length, (await page.evaluate(k => TangleRules.dailyLevel(k).lanterns, key)));
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test("Twinkle Tangle: Reduce motion stills everything; without it the light show plays, whatever the device asks", async () => {
  for (const ignore of [false, true]) {
    const save = JSON.stringify({v: 2, level: 1, unlocked: 1, best: {}, introSeen: true, seasonsSeen: ["spring"]});
    const {context, page, errors} = await open("/tangle/", {twinkleTangle: save, ...(ignore ? {} : REDUCE)}, {reducedMotion: "reduce"});
    try {
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains("pref-reduced-motion")), !ignore);
      const move = await page.evaluate(() => { const s = TwinkleTangle.state(), b = TangleRules.bestMove(s.pos, TangleRules.getLevel(1).edges); return [s.pos[b[0]], b[1]]; });
      // Mid-drag: the background does not lean.
      const [a, b] = [await boardPoint(page, move[0]), await boardPoint(page, move[1])];
      await page.mouse.move(...a);
      await page.mouse.down();
      await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, {steps: 4});
      const leaning = await page.evaluate(() => !!document.querySelector("#backdrop .art").style.transform);
      await page.mouse.move(...b, {steps: 4});
      await page.mouse.up();
      await page.locator("#win").waitFor({state: "visible", timeout: 5000});
      await page.waitForTimeout(300);
      const moving = await page.evaluate(() => ({
        animations: document.getAnimations().filter(x => x.playState === "running").length,
        confetti: document.querySelectorAll(".tt-confetti").length,
        pup: document.querySelector(".pup.mack img").getAttribute("src")
      }));
      if (ignore) {
        assert.ok(leaning, "with the switch on, the background leans while dragging");
        assert.ok(moving.animations > 0 && moving.confetti === 1, "and the light show plays " + JSON.stringify(moving));
      } else {
        assert.equal(leaning, false, "no lean");
        assert.deepEqual([moving.animations, moving.confetti], [0, 0], "nothing animates, no confetti");
        assert.match(moving.pup, /mack-still/, "the pups' still art");
        assert.ok(await page.locator("#board.lit").count(), "the lights still come on");
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#winPaws .paw-on")].map(p => getComputedStyle(p).opacity)), ["1", "1", "1"], "the earned paws are simply there");
      }
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test("Twinkle Tangle: Light effects for slower phones, chosen in Settings or automatically", async () => {
  const {context, page, errors} = await open("/tangle/");
  try {
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("tt-lite")), false);
    await fromMenu(page, "#settingsBtn");
    await page.selectOption("#effectsSelect", "light");
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("tt-lite")), true);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("particles")).display), "none");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")).effects), "light");
    await page.selectOption("#effectsSelect", "auto");
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("tt-lite")), false);
    // A phone that says it has little memory starts light.
    await page.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", {value: 1}));
    await page.reload({waitUntil: "load"});
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("tt-lite")), true);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Twinkle Tangle: the win card, festival map, wardrobe, stickers and settings have no serious accessibility issues", async () => {
  const {readFileSync} = await import("node:fs");
  const AXE = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  for (const colorScheme of ["light", "dark"]) {
    const {context, page, errors} = await open("/tangle/", REDUCE, {isMobile: true, hasTouch: true, colorScheme});
    const serious = async where => {
      await page.addScriptTag({content: AXE});
      const found = await page.evaluate(async () => (await axe.run(document, {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]}}))
        .violations.filter(v => v.impact === "serious" || v.impact === "critical").map(v => `${v.id} at ${v.nodes[0].target.join(" ")}`));
      assert.deepEqual(found, [], `${colorScheme} ${where}: serious accessibility issues`);
    };
    try {
      const move = await page.evaluate(() => { const s = TwinkleTangle.state(), b = TangleRules.bestMove(s.pos, TangleRules.getLevel(1).edges); return [s.pos[b[0]], b[1]]; });
      await dragLantern(page, ...move);
      await page.locator("#win").waitFor({state: "visible", timeout: 5000});
      await serious("win card");
      await page.click("#nextBtn");
      await page.click("#levelsBtn");
      await page.locator("#mapDialog[open] .tt-node").first().waitFor();
      await serious("festival map");
      await page.click("#wardrobeBtn");
      await page.locator("#wardrobeDialog[open]").waitFor();
      await serious("wardrobe");
      await page.keyboard.press("Escape");
      await page.click("#stickersBtn");
      await page.locator("#stickersDialog[open]").waitFor();
      await serious("sticker album");
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await fromMenu(page, "#settingsBtn");
      await serious("settings");
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// Stand-ins for the Firebase SDK, so the shared cloud-save code runs offline as a signed-in player.
const FIREBASE_STUBS = {
  "firebase-app.js": `const a={name:"[DEFAULT]",options:{}};export function initializeApp(){return a}export function getApp(){return a}`,
  "firebase-auth.js": `const user={uid:"u1",isAnonymous:false,displayName:"Pat",providerData:[{providerId:"google.com"}]};const auth={currentUser:user};
export class GoogleAuthProvider{}export function getAuth(){return auth}export async function getRedirectResult(){return null}export function isSignInWithEmailLink(){return false}
export async function linkWithRedirect(){}export function onAuthStateChanged(a,cb){setTimeout(()=>cb(user),0);return()=>{}}export async function sendSignInLinkToEmail(){}export async function signInAnonymously(){return{user}}
export async function signInWithCredential(){return{user}}export async function signInWithEmailLink(){return{user}}export async function signInWithRedirect(){}export async function signOut(){}`,
  "firebase-firestore.js": `const snap={exists:()=>false,data:()=>undefined};export function doc(...p){return{path:p.slice(1).join("/")}}export async function getDoc(){return snap}export function getFirestore(){return{}}
export async function runTransaction(db,fn){return fn({get:async()=>snap,set(){},update(){}})}export function serverTimestamp(){return Date.now()}export async function setDoc(){}`
};

// A player signed in on two devices: the town, the biscuits and the closet follow them. The account is a Map here, read and written
// through the same stand-ins, so the real merge runs in the real pages.
test("Home story: stops, biscuits and outfits follow the account to another device, and a win on one reaches the other", async () => {
  const cloud = new Map(), stubs = {...FIREBASE_STUBS, "firebase-firestore.js": `const snap=t=>({exists:()=>!!t,data:()=>t?JSON.parse(t):undefined});export function doc(...p){return{path:p.slice(1).join("/")}}export async function getDoc(r){return snap(await window.cloudGet(r.path))}export function getFirestore(){return{}}
export async function runTransaction(db,fn){const w=[];const out=await fn({get:async r=>snap(await window.cloudGet(r.path)),set(r,d){w.push([r.path,JSON.stringify(d)])},update(){}});for(const x of w)await window.cloudSet(...x);return out}export function serverTimestamp(){return Date.now()}export async function setDoc(r,d){await window.cloudSet(r.path,JSON.stringify(d))}`};
  const device = async seed => {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
    await context.route(/^https:\/\//, r => { const file = Object.keys(stubs).find(name => r.request().url().includes("/firebasejs/") && r.request().url().endsWith(name)); return file ? r.fulfill({contentType: "text/javascript", body: stubs[file]}) : r.abort(); });
    await context.exposeFunction("cloudGet", path => cloud.get(path) || ""); await context.exposeFunction("cloudSet", (path, text) => { cloud.set(path, text); });
    await context.addInitScript(saved => { sessionStorage.setItem("nt-intro-seen", "1"); if (!localStorage.getItem("test-seeded")) { localStorage.setItem("test-seeded", "1"); for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, JSON.stringify(v)); } }, seed);
    const page = await context.newPage(), errors = []; page.on("pageerror", e => errors.push(e.message)); return {context, page, errors};
  };
  const story = () => JSON.parse(JSON.parse(cloud.get("users/u1/saves/homeStory") || "{}").payload?.story || "null");
  const until = async (what, ok) => { for (let i = 0; i < 100; i++) { if (ok()) return; await new Promise(r => setTimeout(r, 100)); } assert.fail(what + ": " + JSON.stringify(story())); };
  const chapter1 = {v: 2, paid: {1: 1, "1-flow": 1, "1-match": 1, "1-paws": 1}, at: "2-1", seen: {"1a": 1, "1b": 1, "2a": 1}};
  const a = await device({"nt-road": chapter1, "nt-treats": {v: 1, total: 300, spent: 60, cleared: {"flow:1": 1}}, "nt-closet": {v: 1, owned: {"bandana-cherry": 1}, wear: {mack: "bandana-cherry", pooch: ""}}});
  const b = await device({"nt-treats": {v: 1, total: 40, spent: 0, cleared: {"tangle:1": 1}}});
  const held = page => page.evaluate(() => ({road: JSON.parse(localStorage.getItem("nt-road") || "{}"), w: JSON.parse(localStorage.getItem("nt-treats") || "{}"), closet: JSON.parse(localStorage.getItem("nt-closet") || "{}")}));
  try {
    await a.page.goto(base + "/", {waitUntil: "load"});
    await until("the first device writes its town to the account", () => story()?.road.paid["1"]);
    await b.page.goto(base + "/", {waitUntil: "load"});
    await b.page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-road") || "{}").paid?.["1"] && sessionStorage.getItem("nt-story-reload"));
    await b.page.waitForFunction(() => document.getElementById("road-treats-n")?.textContent === "280" || document.querySelector(".nt-treats b,.nt-treats span")?.textContent === "280", null, {timeout: 15000}).catch(() => {});
    const here = await held(b.page);
    assert.equal(here.w.total - here.w.spent, 280, "300 - 60 + 40"); assert.equal(here.closet.wear.mack, "bandana-cherry");
    assert.match(await b.page.textContent("body"), /280/, "the new balance shows");
    // A win inside a game on the second device: both the biscuits and the game's own save go up.
    await b.page.goto(base + "/flow/", {waitUntil: "load"});
    await b.page.waitForFunction(() => document.querySelector("canvas,button") && localStorage.getItem("nt-story-link")); await b.page.waitForTimeout(1500);
    await b.page.evaluate(() => { const w = JSON.parse(localStorage.getItem("nt-treats")); w.total += 15; localStorage.setItem("nt-treats", JSON.stringify(w)); });
    await until("the win reaches the account", () => story()?.wallet.total === 355);
    await a.page.goto(base + "/", {waitUntil: "load"});
    await a.page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats")).total === 355);
    await a.page.waitForTimeout(1500); assert.equal((await held(a.page)).w.total, 355); assert.equal(story().wallet.total, 355, "nothing counts twice");
    assert.deepEqual([...a.errors, ...b.errors], []);
  } finally { await a.context.close(); await b.context.close(); }
});

test("Twinkle Tangle: the sync control sits in Settings, not floating over the pups and buttons", async () => {
  const context = await browser.newContext({viewport: {width: 393, height: 852}, serviceWorkers: "block"});
  await context.route(/^https:\/\//, r => {
    const file = Object.keys(FIREBASE_STUBS).find(name => r.request().url().includes("/firebasejs/") && r.request().url().endsWith(name));
    return file ? r.fulfill({contentType: "text/javascript", body: FIREBASE_STUBS[file]}) : r.abort();
  });
  await context.addInitScript(() => sessionStorage.setItem("nt-intro-seen", "1"));
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  try {
    await page.goto(base + "/tangle/", {waitUntil: "load"});
    await page.waitForFunction(() => /Synced/.test(document.querySelector("#settingsDialog [data-cloud-slot]")?.textContent || ""));
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    assert.equal(await page.locator(".cloud-account-button").count(), 0, "no floating sync button over the board");
    await fromMenu(page, "#settingsBtn");
    await page.click("#settingsDialog .nt-sync");
    await page.waitForSelector(".cloud-overlay");
    assert.equal(await page.evaluate(() => document.getElementById("settingsDialog").open), false, "Settings closes so the sign-in sheet is on top");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon, Story mode: the "paused decision" coach belongs on decisions only. Planning a build and funding it are
// not decisions, and Pooch must not repeat the old quick-tour lines there.
test("Network Tycoon: no story coach on the build and funding dialogs of a new Story game", async () => {
  const {context, page, errors} = await open("/tycoon/");
  const press = async name => { await page.getByRole("button", {name}).filter({visible: true}).first().click(); await page.waitForTimeout(700); };
  const coaches = () => page.evaluate(() => ({inModal: document.querySelectorAll("#modal:not(.hidden) .story-coach").length,
    tourLine: /quick tour|find your way around|important parts of the map/.test(document.body.innerText)}));
  try {
    await page.click("#home-new");
    await press(/^☀ Easy/);
    await page.click("#quick-start");
    await page.waitForTimeout(900);
    const gotIt = async () => { if (await page.getByRole("button", {name: /^Got it/}).filter({visible: true}).first().isVisible()) await press(/^Got it/); };
    await gotIt();
    // The Journey road: Rosa's first stop offers to plan the build at the Depot.
    await page.getByRole("button", {name: /Plan it at the depot/}).filter({visible: true}).first().waitFor({timeout: 20000});
    await press(/Plan it at the depot/);
    await gotIt();
    await press(/^North Oaks/);
    await gotIt();
    await press(/^Plan Wide Wireless/);
    assert.equal(await page.isVisible("#modal"), true);
    assert.deepEqual(await coaches(), {inModal: 0, tourLine: false});
    await press(/Quick Build/);
    assert.match(await page.textContent("#modal"), /fund this purchase/);
    assert.deepEqual(await coaches(), {inModal: 0, tourLine: false});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon, road clarity: a new town always shows its goal and where to start. The goal chip names the first
// neighborhood and opens it; a neighborhood that can't be built yet names the neighbor to connect first and goes there;
// Mack's pick sits inside the choice it belongs to.
test("Network Tycoon: the road shows the goal, where to start, and which neighbor to connect first", async () => {
  const {context, page, errors} = await open("/tycoon/");
  const press = async name => { await page.getByRole("button", {name}).filter({visible: true}).first().click(); await page.waitForTimeout(700); };
  try {
    await page.click("#home-new");
    await press(/^☀ Easy/);
    await page.click("#quick-start");
    await page.waitForTimeout(900);
    if (await page.getByRole("button", {name: /^Got it/}).filter({visible: true}).first().isVisible()) await press(/^Got it/);
    // Rosa's first stop: every Mack's pick chip is inside a highlighted choice.
    await page.locator(".jd-scene").waitFor({timeout: 20000});
    assert.equal(await page.evaluate(() => [...document.querySelectorAll(".jd-mack")].every(m => m.closest("button")?.classList.contains("jd-picked"))), true);
    await page.click(".jd-scene [data-jd-drive]");
    await page.waitForTimeout(600);
    const goal = await page.evaluate(() => window.__routeView.goal());
    assert.equal(goal.text, "Connect 1 neighborhood");
    assert.equal(goal.hint, "Tap here to start with North Oaks");
    await page.evaluate(() => { document.querySelector(".jd-scene [data-jd-drive]")?.click(); document.querySelector(".rv-goal").click(); });
    await page.waitForTimeout(500);
    assert.match(await page.textContent(".rv-card"), /^North Oaks\s*Open to build/);
    await page.evaluate(() => window.__routeView.card("harbor"));
    await page.waitForTimeout(400);
    assert.equal(await page.textContent(".rv-card .rv-callout"), "🔗 Connect Cedar Flats first. It’s next door.");
    assert.match(await page.textContent(".rv-card"), /Not reachable yet/);
    await page.click(".rv-card button.primary");
    await page.waitForTimeout(400);
    assert.match(await page.textContent(".rv-card"), /^Cedar Flats\s*Open to build/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon, new town on one screen (Phase 2.2): pick a difficulty and press Let's roll; the names are picked at
// random and shown on the card.
test("Network Tycoon: a new town starts in one tap with names picked for you", async () => {
  const {context, page, errors} = await open("/tycoon/");
  try {
    await page.click("#home-new");
    assert.equal(await page.textContent("#setup-progress"), "Ready in one tap");
    const city = await page.textContent("#quick-city"), company = await page.textContent("#quick-company");
    assert.ok(city.trim().includes(" ") && company.trim().includes(" "), city + " / " + company);
    assert.match(await page.textContent("#setup-next"), /^Pick names/);
    await page.click("#quick-start");
    await page.waitForTimeout(800);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("network-tycoon-prototype-v2") || "{}"));
    assert.equal(saved.mode ?? saved.game?.mode, "casual");
    assert.equal(saved.scenario ?? saved.game?.scenario, "chapters");
    assert.match(JSON.stringify(saved), new RegExp(city.trim()));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon, new town with "Pick names": the old guided steps (town, company, Let's roll). Back keeps the
// choices, the last step sums them up, and every new town is a Story town.
test("Network Tycoon: Pick names walks the guided steps and always starts in Story mode", async () => {
  const {context, page, errors} = await open("/tycoon/");
  const press = async name => { await page.getByRole("button", {name}).filter({visible: true}).first().click(); await page.waitForTimeout(400); };
  const step = () => page.evaluate(() => [document.getElementById("setup-progress").textContent, [...document.querySelectorAll("#setup .setup-step")].filter(e => !e.classList.contains("hidden")).map(e => e.querySelector("h2").textContent).join()]);
  try {
    await page.click("#home-new");
    assert.deepEqual(await step(), ["Ready in one tap", "How tricky should it be?"]);
    assert.equal(await page.locator("[data-scenario]").count(), 0);
    await press(/^⚖ Harder/);
    await press(/^Pick names/);
    assert.deepEqual(await step(), ["Step 2 of 4", "Name your town"]);
    const town = await page.textContent("#preview-city");
    await press(/^Next/);
    assert.deepEqual(await step(), ["Step 3 of 4", "Name your company"]);
    await press(/^← Back/);
    assert.equal(await page.textContent("#preview-city"), town);
    await press(/^Next/); await press(/^Next/);
    assert.deepEqual(await step(), ["Step 4 of 4", "Ready to roll!"]);
    assert.equal(await page.isVisible("#setup-next"), false);
    assert.equal(await page.textContent("#summary-city"), town);
    assert.equal(await page.textContent("#summary-mode"), "⚖ Harder");
    await press(/^Let’s roll/);
    await page.waitForTimeout(800);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("network-tycoon-prototype-v2") || "{}"));
    assert.equal(saved.scenario ?? saved.game?.scenario, "chapters");
    assert.equal(saved.mode ?? saved.game?.mode, "balanced");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon, road: a new season shows as a small tag under the date, not a floating banner over the goal chip
// and the news ribbon.
test("Network Tycoon: on the road a new season is a small header tag, not a banner", async () => {
  const {context, page, errors} = await open("/tycoon/");
  try {
    await page.evaluate(() => localStorage.setItem("network-tycoon-route-view-v1", JSON.stringify({speed: "quick", hintSeen: true})));
    await page.reload();
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__ntNewGame("casual", "chapters"));
    await page.waitForTimeout(1200);
    // a town one month before spring turns to summer
    await page.evaluate(() => { const k = "network-tycoon-prototype-v2", s = JSON.parse(localStorage.getItem(k)); s.month = 3; localStorage.setItem(k, JSON.stringify(s)); });
    await page.reload();
    await page.waitForTimeout(800);
    await page.click("#resume-game");
    let seen = null, banner = false;
    for (let i = 0; i < 240 && !seen; i++) {
      await page.evaluate(() => { document.querySelector(".jd-scene [data-jd-drive]")?.click(); document.querySelector(".rv-hint button")?.click(); for (const b of document.querySelectorAll("button")) if (/^(Got it|Close|Continue)/.test(b.textContent.trim()) && b.offsetParent) b.click(); });
      await page.waitForTimeout(250);
      const st = await page.evaluate(() => ({tag: document.querySelector(".rv-date small.rv-season")?.textContent ?? null, banner: !!document.querySelector(".season-arrival")}));
      banner ||= st.banner; seen = st.tag;
    }
    assert.equal(seen, "☀️ Summer is here!");
    assert.equal(banner, false);
    assert.match(await page.textContent("[data-rv-sr]"), /^Summer is here!/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Story stops and pop-ups offer "Ask Mack" for 3 biscuits (the shared wallet): it marks his pick with a reason, and asking
// again is free. Nothing marks his pick before you ask.
// Biscuits are also road prizes: tapping a sparkle can add one to the wallet, with a +1 splash.
// The "Biscuit! Into your biscuit jar" message shows only on the first find of each kind; later finds just splash.
test("Network Tycoon: Ask Mack costs 3 biscuits and marks his pick; biscuits are road prizes", async () => {
  const {context, page, errors} = await open("/tycoon/", {"nt-treats": JSON.stringify({total: 10, cleared: {}})});
  const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")));
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem("network-tycoon-prototype-v2")));
  const drivePast = () => page.evaluate(() => { document.querySelector(".rv-hint button")?.click(); for (const b of document.querySelectorAll("button")) if (/^(Got it|Close|Continue)/.test(b.textContent.trim()) && b.offsetParent) b.click(); });
  try {
    await page.evaluate(() => localStorage.setItem("network-tycoon-route-view-v1", JSON.stringify({speed: "quick", hintSeen: true})));
    await page.reload();
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__ntNewGame("casual", "chapters"));
    await page.waitForTimeout(1200);
    // a storm hits a connected neighborhood
    const url = page.url();
    await page.goto(new URL("/robots.txt", url).href);
    await page.evaluate(() => { const k = "network-tycoon-prototype-v2", s = JSON.parse(localStorage.getItem(k)), d = s.districts.find(x => x.id === "north");
      Object.assign(d, {status: "active", technology: "wireless", capacity: 400, subscribers: 150, satisfaction: 80});
      s.pendingDecision = {type: "storm", districtId: "north", title: "Storm damage!", description: "Heavy winds damaged network equipment in North Oaks.", cost: 9000}; s.cash = 120000; localStorage.setItem(k, JSON.stringify(s)); });
    await page.goto(url);
    await page.waitForTimeout(800);
    await page.click("#resume-game");
    let scene = null;
    for (let i = 0; i < 160 && !scene; i++) {
      const sc = await page.evaluate(() => window.__routeView.scene());
      if (sc?.kind === "decision") { scene = sc; break; }
      const sl = await page.evaluate(() => window.__routeView.stopLot());
      if (sl?.sign) await page.mouse.click(sl.sign.x, sl.sign.y + 5);
      await drivePast();
      await page.waitForTimeout(300);
    }
    assert.ok(scene, "the storm became a stop");
    assert.equal(await page.locator(".jd-scene .jd-mack, .jd-scene .jd-picked").count(), 0, "nothing gives Mack's pick away before you ask");
    assert.match(await page.textContent(".jd-scene [data-mk-ask]"), /Ask Mack · 3 biscuits/);
    await page.click(".jd-scene [data-mk-ask]");
    await page.waitForTimeout(400);
    assert.equal((await wallet()).spent, 3);
    assert.match(await page.textContent(".jd-scene .jd-picked"), /Mack says.*Fix it for good/s);
    assert.match(await page.textContent(".jd-scene .mk-why"), /Mack: Fix it for good/);
    assert.equal(await page.locator(".jd-scene [data-mk-ask]").count(), 0, "asking again is free: the advice stays");
    // drive on and pick up a sparkle
    await page.click(".jd-scene [data-jd-drive]");
    const before = (await save()).routeFinds?.count ?? 0;
    let found = false, splash = null;
    for (let i = 0; i < 600 && !found; i++) {
      await page.evaluate(() => document.querySelector(".jd-scene [data-jd-drive]")?.click());
      await drivePast();
      const g = (await page.evaluate(() => window.__routeView.glints())).find(x => x.x > 20 && x.x < 370);
      if (g) {
        const box = await page.locator('canvas[aria-label^="Your service truck"]').boundingBox();
        await page.click("[data-rv-play]");
        const now = (await page.evaluate(() => window.__routeView.glints())).find(x => Math.abs(x.x - g.x) < 60);
        if (now) { await page.mouse.click(box.x + now.x, box.y + now.y); await page.waitForTimeout(300); found = ((await save()).routeFinds?.count ?? 0) > before; if (found) splash = await page.evaluate(() => document.querySelector(".rv-splash .rv-splash-plus")?.textContent ?? null); }
        await page.click("[data-rv-play]");
      }
      await page.waitForTimeout(120);
    }
    assert.ok(found, "a road prize was picked up");
    assert.match(splash ?? "", /^\+(1|\$1,000)$/, "the find splashes up with a +1");
    const kinds = (await save()).routeFinds.byKind;
    assert.ok(Object.values(kinds).every(n => n >= 1), "finds are counted by kind, so the message knows it has been shown");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The cards at the top of the road stack: a message never covers the goal card, even when the goal wraps to many lines
// (large text on a phone).
test("Network Tycoon: road messages sit below the goal card, however tall it is", async () => {
  const {context, page, errors} = await open("/tycoon/");
  try {
    await page.evaluate(() => localStorage.setItem("network-tycoon-route-view-v1", JSON.stringify({speed: "quick", hintSeen: true})));
    await page.reload();
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__ntNewGame("casual", "chapters"));
    await page.waitForTimeout(1200);
    await page.addStyleTag({content: ".rv-goal-t{font-size:19px!important}.rv-goal small{font-size:17px!important}"});
    await page.evaluate(() => window.__routeView.ribbon("✅ Hold steady: done! No cost, but some neighbors may switch."));
    await page.waitForTimeout(500);
    const box = await page.evaluate(() => { const g = document.querySelector(".rv-goal").getBoundingClientRect(), r = document.querySelector("[data-rv-ribbon]").getBoundingClientRect(); return {goalBottom: g.bottom, goalHeight: g.height, ribbonTop: r.top}; });
    assert.ok(box.goalHeight > 70, "the goal wraps to several lines");
    assert.ok(box.ribbonTop >= box.goalBottom, `ribbon top ${box.ribbonTop} is below goal bottom ${box.goalBottom}`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Great Flow: level 1 teaches the controls with no clock, and a Flow! press before the path is connected shows how far
// the water got, marks where it stops and says so, instead of a silent shake while the timer runs.
async function openFlowLevel(levelIndex) {
  const save = levelIndex ? {greatFlowExpedition: JSON.stringify({coins: 0, levelIndex, unlockedLevel: levelIndex, economyVersion: 3, claimedCookieRewards: [...Array(levelIndex).keys()]})} : {};
  const opened = await open("/flow/", save);
  // Every visit lands in play: a first visit on level 1, a returning player on their saved level.
  await opened.page.waitForTimeout(800);
  return opened;
}
const flowCheck = page => page.evaluate(() => ({coach: document.getElementById("flow-coach").hidden ? "" : document.getElementById("flow-coach").textContent,
  stop: document.querySelectorAll("#pipe-grid .flow-stop").length, timer: document.getElementById("timer-count").textContent}));

test("Great Flow: level 1 has no timer and a how-to line until the first turn", async () => {
  const {context, page, errors} = await openFlowLevel(0);
  try {
    assert.deepEqual(await flowCheck(page), {coach: "Tap pipes to turn them. Then press Flow!", stop: 0, timer: "No timer"});
    // The how-to line sits under the board, never over the Moves, Shop and Level chips above it or the helpers below.
    const overlaps = await page.evaluate(() => { const c = document.getElementById("flow-coach").getBoundingClientRect(), hit = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; };
      return [...document.querySelectorAll("#pipe-grid, #flow-hud > *, .hud > *, .hint-tray > *, .powerups > *, button")].filter(e => !e.contains(document.getElementById("flow-coach")) && hit(e)).map(e => e.id || e.className); });
    assert.deepEqual(overlaps, []);
    await page.click("#test-button");
    await page.waitForTimeout(1500);
    assert.deepEqual(await flowCheck(page), {coach: "Water stops here. Keep turning pipes!", stop: 1, timer: "No timer"});
    await page.click("#pipe-grid .pipe >> nth=0");
    await page.waitForTimeout(300);
    assert.deepEqual(await flowCheck(page), {coach: "", stop: 0, timer: "No timer"});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Great Flow: a failed Flow! on a timed level marks where water stops and holds the clock while it plays", async () => {
  const {context, page, errors} = await openFlowLevel(1);
  try {
    assert.equal((await flowCheck(page)).coach, "");
    await page.click("#test-button");
    const start = (await flowCheck(page)).timer;
    await page.waitForTimeout(1500);
    const shown = await flowCheck(page);
    assert.deepEqual(shown, {coach: "Water stops here. Keep turning pipes!", stop: 1, timer: start});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The turns that point a pipe along a route, read from the board's own saved run (an elbow starts as north and east).
const routeTurns = (page, route) => page.evaluate(route => {
  const tiles = JSON.parse(localStorage.getItem("greatFlowExpedition")).run.tiles, way = d => ({"-7": 0, 1: 1, 7: 2, "-1": 3})[d];
  return route.slice(1, -1).map((cell, i) => {
    const want = [way(route[i] - cell), way(route[i + 2] - cell)].sort().join(), base = tiles[cell].kind === "elbow" ? [0, 1] : [0, 2];
    for (let n = 0; n < 4; n++) if (base.map(d => (d + tiles[cell].rot + n) % 4).sort().join() === want) return [cell, n];
    throw new Error("No turn fits cell " + cell);
  });
}, route);

test("Great Flow: a wheel turns its four pipes in one move, and a bolted pipe costs nothing", async () => {
  const {context, page, errors} = await openFlowLevel(251);
  const rots = () => page.evaluate(() => JSON.parse(localStorage.getItem("greatFlowExpedition")).run.tiles);
  try {
    assert.equal((await flowCheck(page)).coach, "Tap the red wheel. It turns all four pipes around it!");
    const bolted = await page.$$eval(".tile.bolted", all => all.map(tile => tile.dataset.index)), before = await rots();
    assert.equal(bolted.length, 4);
    await page.click(`.pipe[data-index="${bolted[0]}"]`, {position: {x: 8, y: 8}});
    assert.equal((await flowCheck(page)).coach, "This pipe is bolted on. Tap its red wheel!");
    assert.equal(await page.textContent("#move-count"), "00");
    await page.click(".turn-wheel");
    const after = await rots();
    assert.equal(await page.textContent("#move-count"), "01");
    for (const cell of Object.keys(before)) assert.equal(after[cell].rot, (before[cell].rot + (bolted.includes(cell) ? 1 : 0)) % 4, "pipe " + cell);
    // The lightbulb finishes the wheel, and leaves it right.
    await page.click("#bulb-hint");
    assert.ok(await page.locator(".turn-wheel.hint-lit").count());
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Great Flow: a short cut past a numbered pot is not a win, and the way past both pots in order is", async () => {
  const {context, page, errors} = await openFlowLevel(253);
  const turn = async route => { for (const [cell, n] of await routeTurns(page, route)) for (let i = 0; i < n; i++) await page.click(`.pipe[data-index="${cell}"]`) };
  try {
    await turn([15, 16, 23, 24, 31, 32, 39, 38, 45]);
    await page.click("#test-button");
    await page.waitForTimeout(1800);
    assert.equal((await flowCheck(page)).coach, "Pot 1 is still dry. Water the pots in order: 1, 2!");
    assert.equal(await page.locator(".pot-tile.watered").count(), 0);
    await turn([15, 16, 9, 8, 7, 14, 21, 22, 29, 30, 37, 38, 45]);
    assert.equal(await page.locator(".pot-tile.watered").count(), 2);
    await page.click("#test-button");
    await page.waitForSelector("#result-modal:not([hidden])", {timeout: 15000});
    assert.equal(await page.textContent("#result-title"), "Beautiful flow!");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Paws: on a phone, where the goal line is hidden, level 1 says how to play until the pup takes its first step.
test("Paws: level 1 shows how to play on a phone until the first step", async () => {
  const {context, page, errors} = await open("/paws/");
  const shown = () => page.evaluate(() => document.getElementById("first-move-hint").getClientRects().length > 0);
  try {
    await page.waitForTimeout(1500);
    assert.equal(await shown(), true);
    assert.match(await page.textContent("#first-move-hint"), /grab every 🦴, then find the exit/);
    for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) { await page.keyboard.press(key); await page.waitForTimeout(400); }
    assert.equal(await shown(), false);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory: a fuse that reaches its bulb lights it, whatever parts carry it. Level 22's fuse used to demand a switch;
// here a player builds it with the spare ramp making the same turn, and the machine must work.
const TinkerQA = createRequire(import.meta.url)("../tools/tinker-factory/qa/tinker_alternates.js");
async function openTinker(save) {
  const opened = await open("/tinker/", save ? {tinkerFactory: JSON.stringify(save)} : {});
  // Every visit lands in play: a first visit on puzzle 1, a returning player on their saved puzzle.
  await opened.page.waitForTimeout(800);
  for (let i = 0; i < 3; i++) await opened.page.evaluate(() => document.querySelectorAll(".home-modal:not([hidden]) [data-close-modal]").forEach(b => b.click()));
  await opened.page.waitForTimeout(300);
  return opened;
}

test("Tinker Factory: a fuse built with a ramp where the level's switch was still lights the bulb", {timeout: 60000}, async () => {
  const alt = TinkerQA.fuseSwitchAsRamp(22);
  assert.ok(alt, "level 22 has a switch on its fuse");
  const {[alt.at]: swapped, ...rest} = alt.layout;
  const save = {schemaVersion: 9, puzzleGenerationVersion: 8, levelIndex: alt.levelIndex, solved: [...Array(alt.levelIndex).keys()], layouts: {[alt.levelIndex]: rest},
    hintCredits: 0, bolts: 0, seenMechanics: ["star", "splitter", "twoBulbs", "gear", "fuseFirst"]};
  const {context, page, errors} = await openTinker(save);
  try {
    await page.click(`.part[data-part="${swapped.type}"]`);
    await page.click(`.cell[data-index="${alt.at}"]`);
    for (let turn = 0; turn < swapped.rotation; turn++) { await page.click(`.cell[data-index="${alt.at}"]`); await page.waitForTimeout(80); }
    await page.click("#run-button");
    await page.waitForSelector("#win-modal:not([hidden])", {timeout: 25000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Tinker Factory: a placed spring doesn't turn, and says why", async () => {
  const {context, page, errors} = await openTinker();
  try {
    await page.click('.part[data-part="spring"]');
    await page.click('.cell[data-index="12"]');
    await page.click('.cell[data-index="12"]');
    const shown = await page.evaluate(() => ({status: document.getElementById("status").textContent,
      turn: document.querySelector('.cell[data-index="12"] .part-orientation').style.transform}));
    assert.deepEqual(shown, {status: "Springs always jump left or right, so they don't turn. Point the route at it from the side.", turn: "rotate(0deg)"});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Tinker Factory: a flip switch needs its loop, then the machine works", {timeout: 60000}, async () => {
  const flip = TinkerQA.flipLoopParts(101);
  assert.ok(flip && flip.loop.length === 2, "level 101 has a flip switch and a two-ramp loop");
  const layout = {...flip.layout};
  for (const part of flip.loop) delete layout[part.index];
  const save = {schemaVersion: 9, puzzleGenerationVersion: 8, levelIndex: flip.levelIndex, solved: [...Array(flip.levelIndex).keys()], layouts: {[flip.levelIndex]: layout},
    hintCredits: 0, bolts: 0, workshopRewardsClaimed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], seenMechanics: ["star", "splitter", "twoBulbs", "gear", "fuseFirst", "bolted", "tunnel", "bridge", "gate"]};
  const {context, page, errors} = await openTinker(save);
  try {
    const shown = await page.evaluate(i => ({seen: JSON.parse(localStorage.getItem("tinkerFactory")).seenMechanics.includes("flip"),
      label: document.querySelector(`.cell[data-index="${i}"]`).getAttribute("aria-label")}), flip.flip);
    assert.ok(shown.seen, "the flip switch intro card was shown");
    assert.match(shown.label, /Flip switch, arrow points (up|down|left|right), bolted down/);
    await page.click("#run-button");
    await page.waitForFunction(() => !document.querySelector(".machine-running"), null, {timeout: 25000});
    assert.equal(await page.isVisible("#win-modal:not([hidden])"), false, "without the loop the marble can't reach the bell");
    for (const part of flip.loop) {
      if (await page.locator(`.part[data-part="ramp"][aria-pressed="false"]`).count()) await page.click(`.part[data-part="ramp"]`); // stays picked after the first ramp
      await page.click(`.cell[data-index="${part.index}"]`);
      for (let turn = 0; turn < part.rotation; turn++) { await page.click(`.cell[data-index="${part.index}"]`); await page.waitForTimeout(80); }
    }
    await page.click("#run-button");
    await page.waitForSelector("#win-modal:not([hidden])", {timeout: 25000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Tinker Factory: a magnet stays off without its fuse, then pulls the marble round", {timeout: 60000}, async () => {
  const mag = TinkerQA.magnetFuseParts(111);
  assert.ok(mag && mag.fuse.length >= 1, "level 111 has a magnet and a fuse to it");
  const layout = {...mag.layout};
  for (const part of mag.fuse) delete layout[part.index];
  const save = {schemaVersion: 9, puzzleGenerationVersion: 8, levelIndex: mag.levelIndex, solved: [...Array(mag.levelIndex).keys()], layouts: {[mag.levelIndex]: layout},
    hintCredits: 0, bolts: 0, workshopRewardsClaimed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], seenMechanics: ["star", "splitter", "twoBulbs", "gear", "fuseFirst", "bolted", "tunnel", "bridge", "gate", "flip"]};
  const {context, page, errors} = await openTinker(save);
  try {
    const shown = await page.evaluate(i => ({seen: JSON.parse(localStorage.getItem("tinkerFactory")).seenMechanics.includes("magnet"),
      label: document.querySelector(`.cell[data-index="${i}"]`).getAttribute("aria-label")}), mag.magnet);
    assert.ok(shown.seen, "the magnet intro card was shown");
    assert.match(shown.label, /Magnet, pulls (up|down|left|right) when a fuse switches it on, bolted down/);
    await page.click("#run-button");
    await page.waitForFunction(() => !document.querySelector(".machine-running"), null, {timeout: 25000});
    assert.equal(await page.isVisible("#win-modal:not([hidden])"), false, "with the magnet off the marble can't turn the corner");
    assert.match(await page.textContent("#status"), /The magnet was off/);
    for (const part of mag.fuse) {
      if (await page.locator(`.part[data-part="${part.type}"][aria-pressed="false"]`).count()) await page.click(`.part[data-part="${part.type}"]`);
      await page.click(`.cell[data-index="${part.index}"]`);
      for (let turn = 0; turn < part.rotation; turn++) { await page.click(`.cell[data-index="${part.index}"]`); await page.waitForTimeout(80); }
    }
    await page.click("#run-button");
    await page.waitForSelector("#win-modal:not([hidden])", {timeout: 25000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Tinker Factory: a new part's card plays a little demo of it, or a still picture with reduced motion", {timeout: 60000}, async () => {
  const others = ["ramp", "switch", "star", "splitter", "twoBulbs", "gear", "fuseFirst", "bolted", "tunnel", "bridge", "gate", "magnet"];
  const save = {schemaVersion: 9, puzzleGenerationVersion: 8, levelIndex: 100, solved: [...Array(100).keys()], layouts: {}, hintCredits: 0, bolts: 0,
    workshopRewardsClaimed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], seenMechanics: others};
  for (const reduced of [false, true]) {
    const {context, page, errors} = await open("/tinker/", {tinkerFactory: JSON.stringify(save), ...(reduced ? REDUCE : {})});
    try {
      await page.waitForSelector("#intro-modal:not([hidden]) #intro-demo .demo-grid", {timeout: 5000});
      assert.equal(await page.locator("#intro-demo .demo-cell").count(), 9);
      assert.equal(await page.isVisible("#intro-part"), false, "the demo replaces the still icon");
      const where = () => page.evaluate(() => document.querySelector("#intro-demo .demo-marble").style.transform);
      const before = await where(); await page.waitForTimeout(1600); const after = await where();
      if (reduced) {
        assert.equal(before, after, "a still picture");
        assert.ok(await page.locator("#intro-demo .demo-cell.lit").count() >= 5, "the finished route is shown");
      } else assert.notEqual(before, after, "the marble rolls");
      await page.click("#intro-modal .button.primary");
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test("Tinker Factory: level 1 shows the spring card first, then the walkthrough", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/tinker/");
  try {
    await page.waitForSelector("#intro-modal:not([hidden]) #intro-demo .demo-grid", {timeout: 5000});
    assert.equal(await page.textContent("#intro-title"), "New part: the spring");
    await page.waitForTimeout(1800);
    assert.equal(await page.isVisible("#first-run-demo"), false, "the walkthrough waits for the card");
    await page.click("#intro-modal .button.primary");
    await page.waitForSelector("#first-run-demo:not([hidden])", {timeout: 4000});
    assert.equal(await page.textContent("#demo-step-copy"), "Choose a part from the tray.");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Tinker Factory: the parts guide plays a part's demo on Watch it work, one at a time", {timeout: 60000}, async () => {
  const {context, page, errors} = await openTinker();
  try {
    await page.click("#help-button");
    await page.click('.guide-watch[aria-label="Watch the flip switch work"]');
    await page.waitForSelector(".guide-demo:not([hidden]) .demo-grid");
    const where = () => page.evaluate(() => document.querySelector(".guide-demo:not([hidden]) .demo-marble").style.transform);
    const before = await where(); await page.waitForTimeout(1500);
    assert.notEqual(before, await where(), "the marble rolls");
    await page.click('.guide-watch[aria-label="Watch the magnet work"]');
    assert.equal(await page.locator(".guide-demo:not([hidden])").count(), 1, "only one demo open");
    assert.equal(await page.getAttribute('.guide-watch[aria-label="Watch the magnet work"]', "aria-expanded"), "true");
    await page.click('.guide-watch[aria-label="Watch the magnet work"]');
    assert.equal(await page.locator(".guide-demo:not([hidden])").count(), 0, "Stop closes it");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Match Garden: in dark mode the level card above the board is dark too, so its light "Level 1" title can be read.
test("Match Garden: the counters are readable in dark mode", async () => {
  const {context, page, errors} = await open("/match/", {}, {colorScheme: "dark"});
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(500);
    const look = await page.evaluate(() => {
      const card = document.querySelector(".hudbox"), title = card.querySelector("b, strong") || card;
      const first = /rgba?\(([^)]*)\)/.exec(getComputedStyle(card).backgroundImage)[1].split(",").slice(0, 3).map(Number);
      return {dark: document.documentElement.classList.contains("dark-mode"), cardLight: Math.max(...first), titleLight: Math.min(...getComputedStyle(title).color.match(/\d+/g).slice(0, 3).map(Number))};
    });
    assert.equal(look.dark, true);
    assert.ok(look.cardLight < 100 && look.titleLight > 200, JSON.stringify(look));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Home: the top buttons wear their names and the Play button stands alone, centred (Gary, Dec 13: the Continue medallion
// is gone). The intro still plays once per fresh launch of the site or app (30+ minutes since it last played), even for
// returning players and with Reduce Motion.
test("Home: named top buttons, a centred Play button, and the intro for returning players", async () => {
  const {context, page, errors} = await open("/tangle/");
  try {
    await page.goto(base + "/", {waitUntil: "load"});
    await page.locator("#road-go").waitFor({timeout: 8000});
    assert.deepEqual(await page.locator(".hud-left .hud-btn:not([hidden]) .hud-label").allTextContents(), ["Games", "Daily"]);
    assert.equal(await page.isVisible(".hud-left .hud-label >> nth=0"), true, "the names show on a phone");
    assert.equal(await page.getAttribute("#hud-cal", "data-d"), String(new Date().getDate()));
    assert.equal(await page.locator("#welcome-back").count(), 0);
    const go = await page.locator("#road-go").boundingBox();
    assert.ok(Math.abs(go.x + go.width / 2 - 195) <= 2, "Play is centred: " + JSON.stringify(go));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  // A fresh launch (new session) of a returning player still gets the intro, once.
  const fresh = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
  try {
    await fresh.route(/^https:\/\//, r => r.abort());
    await fresh.addInitScript(() => localStorage.setItem("nt-last-game", JSON.stringify({game: "tangle", t: Date.now()})));
    const page = await fresh.newPage();
    await page.goto(base + "/", {waitUntil: "load"});
    assert.equal(await page.isVisible("#portfolio-splash"), true, "the intro plays on every fresh launch, returning players too (Gary, Dec 12)");
    await page.reload({waitUntil: "load"});
    assert.equal(await page.isHidden("#portfolio-splash"), true, "but not again within 30 minutes");
    // Back from 30+ minutes in the background (an iPhone home-screen app resuming), it plays again.
    await page.evaluate(() => { let hidden = true; Object.defineProperty(document, "hidden", {configurable: true, get: () => hidden}); document.dispatchEvent(new Event("visibilitychange"));
      const now = Date.now; Date.now = () => now() + 31 * 60000; hidden = false; document.dispatchEvent(new Event("visibilitychange")); });
    assert.equal(await page.isVisible("#portfolio-splash"), true, "it plays again when the app comes back after a long break");
  } finally { await fresh.close(); }
  // With Reduce Motion the intro still shows, as a still picture, and clears itself.
  const calm = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
  try {
    await calm.route(/^https:\/\//, r => r.abort());
    await calm.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, REDUCE);
    const page = await calm.newPage();
    await page.goto(base + "/", {waitUntil: "load"});
    assert.equal(await page.getAttribute("#portfolio-splash", "class"), "splash-overlay bi bi-calm");
    await page.waitForSelector("#portfolio-splash", {state: "hidden", timeout: 5000});
  } finally { await calm.close(); }
});

// Brand intro: ?intro replays the Network biscuit intro (Dec 2026). A glowing fuse burns along the biscuit's network lines (SMIL started from the intro
// script), and the intro gets out of the way on its own.
test("Home: the biscuit intro burns a fuse along the network, takes a bite and then clears", async () => {
  const {context, page, errors} = await open("/");
  try {
    await page.goto(base + "/?intro", {waitUntil: "load"});
    assert.equal(await page.isVisible("#portfolio-splash .bi-mark"), true);
    await page.waitForFunction(() => { try { return document.getElementById("bi-fm").getStartTime() >= 0; } catch (_) { return false; } }, null, {timeout: 4000});
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".bi-bitten")).opacity === "1", null, {timeout: 4000});
    await page.waitForSelector("#portfolio-splash", {state: "hidden", timeout: 9000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Home buttons (Gary, Dec 12): every top corner button is the same size and sits on one centre line, and sound and dark
// mode sit with the trail status at the bottom, matching that size.
test("Home: the corner buttons are one size and line up", async () => {
  const {context, page, errors} = await open("/", {}, {viewport: {width: 390, height: 844}});
  try {
    await page.locator("#road-go").waitFor({timeout: 8000});
    const boxes = await page.evaluate(() => ["#all-games summary", "#daily-open", "#town-closet", "#town-sound", "#theme-switch"].map(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return {sel, w: Math.round(r.width), h: Math.round(r.height), mid: Math.round(r.top + r.height / 2)}; }));
    const top = boxes.slice(0, 3), bottom = boxes.slice(3);
    for (const b of boxes) assert.ok(b.w === top[0].w && b.h === top[0].w && b.w >= 48, `${b.sel} is ${b.w}x${b.h}`);
    assert.ok(top.every(b => Math.abs(b.mid - top[0].mid) <= 1), JSON.stringify(top));
    assert.ok(Math.abs(bottom[0].mid - bottom[1].mid) <= 1 && bottom[0].mid > 600, JSON.stringify(bottom));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Daily Pack in the home look (Dec 12): every puzzle is its town house (lit once solved), and the big green button
// opens the next unsolved puzzle.
test("Daily Pack: puzzles are town houses and the big Play button opens the next one", async () => {
  const today = new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date());
  const save = {avatar: "fox", days: {[today]: {match: {attempts: 1, won: true, score: 950, medal: "Gold", cookies: 3}}}};
  const {context, page, errors} = await open("/daily/", {"nt-daily-puzzle-pack-v1": JSON.stringify(save)});
  try {
    await page.locator(".dp-game[data-game=tinker]").waitFor();
    assert.match(await page.getAttribute(".dp-game[data-game=match] .dp-house img", "src"), /thumb\/match-on\.webp$/);
    assert.match(await page.getAttribute(".dp-game[data-game=tinker] .dp-house img", "src"), /thumb\/tinker-off\.webp$/);
    assert.equal(await page.getAttribute("#daily-go", "href"), `/tinker2/?pack=${today}`);
    assert.equal(await page.textContent("#daily-go-text"), "Play Tinker Factory");
    assert.equal(await page.isVisible("#daily-go"), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Storybook arrival (Dec 12): opening a game plays a short arrival with the game's lit house and its name ribbon, then
// clears itself. Tests skip it unless ?entry is set; it plays once per game per visit.
test("Games: the storybook arrival shows the game's house and name, then gets out of the way", async () => {
  const {context, page, errors} = await open("/paws/?entry");
  try {
    await page.locator(".nt-entry").waitFor({timeout: 8000});
    assert.match(await page.getAttribute(".nt-entry-house img", "src"), /thumb\/paws-on\.webp$/);
    assert.equal(await page.textContent(".nt-entry-ribbon b"), "Pawprint Pursuit");
    await page.locator(".nt-entry").waitFor({state: "detached", timeout: 4000});
    await page.goto(base + "/paws/", {waitUntil: "load"});
    await page.waitForTimeout(600);
    assert.equal(await page.locator(".nt-entry").count(), 0, "not again in the same visit, and never under automation without ?entry");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The arrival's house picture loads for every game (Tinker Factory's /tinker2/ showed a broken picture: there is no
// tinker2 house, it lives in the tinker one).
test("Games: every game's storybook arrival shows its house picture", {timeout: 90000}, async () => {
  for (const route of ["/tycoon2/", "/paws/", "/flow/", "/match/", "/tinker2/", "/rescue/", "/starlight/", "/tangle/"]) {
    const {context, page, errors} = await open(route + "?entry");
    try {
      await page.locator(".nt-entry-house img").waitFor({timeout: 8000});
      await page.waitForFunction(() => document.querySelector(".nt-entry-house img")?.complete, null, {timeout: 5000});
      assert.ok(await page.evaluate(() => document.querySelector(".nt-entry-house img").naturalWidth > 0), `${route}: the house picture loads`);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// Daily Pack: once a puzzle is played, Share copies an emoji grid of today's medals (the share sheet is off here).
test("Daily Pack: Share today's result copies a medal grid", async () => {
  const today = new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date());
  const save = {avatar: "fox", days: {[today]: {match: {attempts: 1, won: true, score: 950, medal: "Gold", cookies: 3}, tinker: {attempts: 2, won: false, score: 0, medal: null, cookies: 0}}}};
  const {context, page, errors} = await open("/daily/", {"nt-daily-puzzle-pack-v1": JSON.stringify(save)});
  try {
    await page.evaluate(() => { window.copied = ""; Object.defineProperty(navigator, "share", {value: undefined}); navigator.clipboard.writeText = text => { window.copied = text; return Promise.resolve(); }; });
    assert.equal(await page.isVisible("#daily-share"), true);
    await page.click("#daily-share");
    await page.waitForTimeout(200);
    const text = await page.evaluate(() => window.copied);
    assert.match(text, /^Daily Puzzle Pack · /);
    assert.match(text, /\n🥇🟨⬜⬜⬜⬜⬜ 1\/7\n/);
    assert.match(text, /\nCan you match it\? 🐾\n/);
    assert.match(text, /\/daily\/\?utm_source=share&utm_medium=player&utm_campaign=daily$/);
    assert.equal(await page.textContent("#daily-share-status"), "Copied! Paste it to a friend.");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Growth landing pages: each /play/<slug>/ page has its pitch, a big Play button to the game, links to the other
// three, and no errors; utm values from the link are kept for the game's own events.
test("Landing pages: Play goes to the game and the other games are linked", async () => {
  const pages = {"great-flow-expedition": "/flow/", "match-garden": "/match/", "pawprint-pursuit": "/paws/", "daily-puzzle-pack": "/daily/"};
  const {context, page, errors} = await open("/play/match-garden/?utm_source=reddit&utm_medium=social&utm_campaign=match");
  try {
    for (const [slug, route] of Object.entries(pages)) {
      await page.goto(base + "/play/" + slug + "/", {waitUntil: "load"});
      assert.equal(await page.getAttribute("a.play", "href"), route);
      const box = await page.locator("a.play").boundingBox();
      assert.ok(box.height >= 60 && box.y + box.height <= 844, "the Play button is big and on the first screen of a phone");
      assert.deepEqual((await page.$$eval(".more a", as => as.map(a => a.getAttribute("href")))).sort(), Object.keys(pages).filter(s => s !== slug).map(s => "/play/" + s + "/").sort());
      assert.equal(JSON.parse(await page.textContent('script[type="application/ld+json"]'))["@type"], "VideoGame");
    }
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-utm"))).utm_source, "reddit");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Clip factory demo mode (?demo=1): the game plays itself to a win on a throwaway in-memory save. The player's real
// save, and every other key, is exactly as it was afterwards, nothing reaches analytics, and without ?demo the game is normal.
test("Demo mode: Match plays itself to a win without touching the real save or analytics", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/privacy/");
  const snapshot = () => page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())));
  try {
    await page.evaluate(() => { localStorage.setItem("matchGarden", JSON.stringify({roundNumber: 7, score: 1234, completed: 6})); localStorage.setItem("nt-treats", JSON.stringify({total: 42, cleared: {"match:1": 1}})); });
    await page.goto(base + "/match/", {waitUntil: "load"});
    assert.equal(await page.evaluate(() => window.NTDemo), undefined, "players never get demo mode");
    await page.goto(base + "/privacy/", {waitUntil: "load"});
    const before = await snapshot();
    await page.goto(base + "/match/?demo=1&level=2&theme=ocean", {waitUntil: "load"});
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("matchGarden") || "{}").score || 0), 0, "the demo plays on its own empty save, not the real one");
    assert.equal(await page.evaluate(() => typeof Object.getOwnPropertyDescriptor(window, "localStorage")?.value?.getItem), "function", "in-memory storage");
    await page.locator(".nt-win-strip").waitFor({timeout: 30000});
    assert.equal(await page.evaluate(() => matches), await page.evaluate(() => deck.length / 2));
    assert.deepEqual(await page.evaluate(() => window.dataLayer.filter(e => /^(game_start|level_complete|first_win)$/.test(e.event))), []);
    await page.goto(base + "/privacy/", {waitUntil: "load"});
    assert.equal(await snapshot(), before);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-treats"))).total, 42);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Demo mode: Great Flow and Pawprint Pursuit play themselves to a win", {timeout: 90000}, async () => {
  const {context, page, errors} = await open("/flow/?demo=1&level=3");
  try {
    await page.locator(".nt-win-strip").waitFor({timeout: 30000});
    await page.goto(base + "/paws/?demo=1&level=2", {waitUntil: "load"});
    await page.locator(".nt-win-strip").waitFor({timeout: 40000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Treats: a win reported by a game pays Treats once per level (then the repeat rate), the bar shows the total and a
// note announces it, with analytics turned off too.
test("Treats: a first win pays 10, a repeat pays 3, and the top bar shows the total", async () => {
  const {context, page, errors} = await open("/match/", {"nt-analytics-off": "1"});
  try {
    await page.evaluate(() => window.ntTrack("level_complete", {level: 1}));
    await page.waitForFunction(() => document.querySelector(".portfolio-shell__treats b")?.textContent === "10");
    assert.match(await page.locator("#nt-treats-note").textContent(), /\+10 biscuits/);
    await page.evaluate(() => window.ntTrack("level_complete", {level: 1}));
    await page.waitForFunction(() => document.querySelector(".portfolio-shell__treats b")?.textContent === "13");
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-treats"))).total, 13);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The shared win strip: a real Match win shows a painted pup and the Treats just earned at the top of the win card.
// Plays every pair of the Match board on screen.
async function matchAllPairs(page) {
  const pairs = await page.evaluate(() => {
    const byFace = {};
    for (const card of deck.filter(c => !c.matched)) (byFace[card.value] ??= []).push(card.id);
    return Object.values(byFace);
  });
  for (const pair of pairs) {
    for (const id of pair) await page.evaluate(id => document.querySelector(`.card[data-id="${id}"]`).click(), id);
    await page.waitForTimeout(80);
  }
}

test("Win card: a Match win uses the shared card, with the biscuits just above Play again and Next level", async () => {
  const {context, page, errors} = await open("/match/");
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(500);
    await matchAllPairs(page);
    await page.locator("#modal.nt-wc .nt-win-strip").waitFor({state: "visible", timeout: 8000});
    assert.match(await page.locator(".nt-win-strip").textContent(), /^\+10 biscuits/);
    assert.equal(await page.locator(".nt-win-strip + .nt-wc-actions").count(), 1, "the biscuits sit just above the buttons");
    assert.deepEqual(await page.locator("#modal .nt-wc-actions button").allTextContents(), ["Play again", "Next level"]);
    assert.equal(await page.locator("#modal .portfolio-companion:visible, #modal .stat-grid, #modal .close").count(), 0, "no extra copy, stats or close button");
    assert.equal(await page.locator("#nt-treats-note.show").count(), 0, "the biscuits show once, on the card");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Win card: a Daily Pack win has one way back, the Daily Pack button", async () => {
  const {context, page, errors} = await open("/match/?pack=2026-12-21");
  try {
    await page.waitForFunction(() => typeof deck !== "undefined" && deck.length > 0, null, {timeout: 8000});
    await matchAllPairs(page);
    await page.locator("#modal.nt-wc .nt-wc-actions").waitFor({state: "visible", timeout: 8000});
    assert.deepEqual(await page.locator("#modal .nt-wc-actions button:visible").allTextContents(), ["Daily Pack"]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Shared try-again strip: a missed level shows Mack or Pooch's painted "oops" pose in the game's own try-again card,
// in place of the card's own emoji, and a later win clears it.
test("Try-again strip: a lost Match round shows a painted oops pup in the try-again card", async () => {
  const {context, page, errors} = await open("/match/");
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(500);
    await page.evaluate(() => endRound(false));
    await page.locator("#modal.nt-wc.oops .nt-oops-strip").waitFor({state: "visible", timeout: 8000});
    assert.match(await page.locator(".nt-oops-pup").getAttribute("src"), /\/images\/companions\/(mack|pooch)-oops\.webp$/);
    assert.deepEqual(await page.locator("#modal .nt-wc-actions button").allTextContents(), ["Home", "Try again"]);
    assert.doesNotMatch(await page.locator("#modal").textContent(), /\+0/);
    await page.evaluate(() => window.ntTrack("level_complete", {level: 1}));
    assert.equal(await page.locator(".nt-oops-strip").count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The closet piece shows on Mack and Pooch wherever the page draws them, here on Great Flow's game home, without moving them.
test("Closet: a worn piece shows on the pups on Great Flow's game home and they stay put", async () => {
  const where = async worn => {
    const {context, page, errors} = await open("/flow/", {"nt-closet": JSON.stringify({owned: {"bandana-cherry": 1}, wear: {mack: worn ? "bandana-cherry" : "", pooch: ""}})});
    try {
      await fromMenu(page, gameHome);
      await page.waitForTimeout(1200);
      const out = await page.evaluate(() => ({boxes: [...document.querySelectorAll(".home-pets img:not(.nt-dress-piece)")].map(i => { const r = i.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width)]; }), pieces: [...document.querySelectorAll(".home-pets .nt-dress-piece")].map(i => i.getAttribute("src"))}));
      assert.deepEqual(errors, []);
      return out;
    } finally { await context.close(); }
  };
  const plain = await where(false), dressed = await where(true);
  assert.deepEqual(plain.pieces, []);
  assert.deepEqual(dressed.pieces, ["/images/closet/bandana-cherry.webp"]);
  for (const [i, [x, w]] of plain.boxes.entries()) { assert.ok(Math.abs(dressed.boxes[i][0] - x) <= 3 && Math.abs(dressed.boxes[i][1] - w) <= 3, "pup " + i + " stays the same place and size"); }
});

// Holiday closet pieces: in their month they come first and cost nothing, and the player keeps them after.
test("Closet: the December jingle bell collar is free in December and comes first", async () => {
  const {context, page, errors} = await open("/match/?closet=1", {"nt-treats": JSON.stringify({total: 10, cleared: {}})});
  try {
    await page.clock.setFixedTime(new Date(2026, 11, 15, 12));
    await page.locator("button.portfolio-shell__treats").click();
    await page.locator("dialog.nt-closet[open]").waitFor();
    const first = page.locator(".ntc-grid li:first-child button");
    assert.equal(await first.getAttribute("data-id"), "collar-jingle");
    assert.match(await first.textContent(), /Free this month/);
    assert.match(await page.locator('button[data-id="collar-pumpkin"]').textContent(), /Free in October/);
    await first.click();
    assert.match(await page.textContent(".ntc-status"), /Free this month! Mack is wearing the jingle bell collar/);
    assert.equal(await page.textContent("#ntc-balance"), "10", "nothing spent");
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-closet"))).owned, {"collar-jingle": 1});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Mack and Pooch's closet (Phase 3c): the Treats pill opens it, a buy spends Treats, and the painted pups then wear
// the piece in the game's own cards.
test("Closet: buying a bandana spends Treats and the try-again pup wears it", async () => {
  const {context, page, errors} = await open("/match/?closet=1", {"nt-treats": JSON.stringify({total: 100, cleared: {}})});
  try {
    const pill = page.locator("button.portfolio-shell__treats");
    await pill.click();
    await page.locator("dialog.nt-closet[open]").waitFor();
    await page.click('button[data-id="bandana-cherry"]');
    await page.click('.ntc-pup[data-pup="pooch"]');
    await page.click('button[data-id="bandana-cherry"]');
    assert.equal(await page.textContent("#ntc-balance"), "40");
    assert.match(await page.textContent(".ntc-status"), /Pooch put on the cherry bandana/);
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-closet"))).wear, {mack: "bandana-cherry", pooch: "bandana-cherry"});
    assert.match(await pill.getAttribute("aria-label"), /^40 biscuits/);
    await page.keyboard.press("Escape");
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(500);
    await page.evaluate(() => endRound(false));
    await page.locator(".nt-oops-strip .nt-dress-piece").waitFor({state: "visible", timeout: 8000});
    assert.match(await page.locator(".nt-oops-strip .nt-dress-piece").getAttribute("src"), /\/images\/closet\/bandana-cherry\.webp$/);
    assert.match(await page.locator(".nt-oops-strip .nt-dress img:not(.nt-dress-piece)").getAttribute("alt"), /^(Mack|Pooch) in the cherry bandana/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Closet launch: Twinkle Tangle's banked treats are added to the shared Treats once, with a short note.
test("Closet: Twinkle Tangle's banked treats come over once", async () => {
  const {context, page, errors} = await open("/match/", {"nt-treats": JSON.stringify({total: 5, cleared: {}}), "twinkleTangle": JSON.stringify({v: 2, treats: 40})});
  try {
    await page.waitForFunction(() => document.querySelector(".portfolio-shell__treats b")?.textContent === "45", null, {timeout: 6000});
    assert.match(await page.textContent("#nt-treats-note"), /\+40 biscuits from Twinkle Tangle/);
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-treats"))).imported, {tangle: 1, flow: 1, paws: 1, tinker: 1}, "marked so it happens only once");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Shared win card (Phase 3.3): the win strip offers a Share line for the level just cleared, and a copied link
// is counted as share with kind "win".
test("Win strip: Share offers the cleared level and counts a win share", async () => {
  const {context, page, errors} = await open("/match/");
  try {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {origin: base});
    await page.evaluate(() => { window.__events = []; const t = window.ntTrack; window.ntTrack = (e, p) => { window.__events.push([e, p]); return t?.(e, p); }; navigator.share = undefined; });
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(400);
    await page.evaluate(() => { endRound(true); window.ntTrack("level_complete", {level: 1}); });
    const share = page.locator(".nt-win-strip .nt-win-share");
    await share.waitFor({state: "visible", timeout: 8000});
    assert.equal(await share.getAttribute("data-nt-share-text"), "I just cleared level 1 in Match Garden! Mack and Pooch say it's your turn.");
    await share.click();
    await page.locator("#nt-share-toast.show").waitFor({timeout: 4000});
    assert.deepEqual(await page.evaluate(() => window.__events.find(([e]) => e === "share")), ["share", {method: "copy", kind: "win"}]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Mack and Pooch's town (Phase 5): the home page draws the town and gives each building a real, labelled link,
// lit to match what this device has played.
test("Town: the home page town links all eight games and lights the ones played", async () => {
  const {context, page, errors} = await open("/", {"nt-visits-flow": JSON.stringify({first: 100, last: 100}), "nt-treats": JSON.stringify({total: 30, cleared: {"flow:1": 1, "flow:2": 1, "flow:3": 1}})});
  try {
    await page.locator("#town").scrollIntoViewIfNeeded();
    await page.locator("#town.is-ready .town-door").first().waitFor({timeout: 8000});
    const doors = await page.$$eval(".town-door", els => els.map(a => [a.getAttribute("href"), a.getAttribute("aria-label")]));
    assert.equal(doors.length, 8);
    assert.match(doors.find(d => d[0] === "/flow/")[1], /^Great Flow, lit up\. Trail stop 3: Clear 2 Great Flow levels\. Done\./);
    assert.match(doors.find(d => d[0] === "/tinker2/")[1], /^Tinker Factory, new to you\. Trail stop 5/);
    assert.match(await page.textContent(".town-note"), /1 of 8 buildings lit/);
    assert.ok(await page.$eval("#town canvas", c => c.width > 300 && c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 255));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// iPhone notch / Dynamic Island: with viewport-fit=cover the top 59px of an iPhone 15 belongs to the status bar, so the
// Home button and every other top-bar control must sit below it. Chromium can emulate the inset through CDP.
test("Every page keeps its top bar clear of the iPhone Dynamic Island", async () => {
  const bad = [];
  for (const route of ["/", "/tycoon2/", "/flow/", "/paws/", "/match/", "/rescue/", "/starlight/", "/tangle/", "/tinker/", "/daily/", "/feedback/", "/privacy/"]) {
    const {context, page} = await open(route, {}, {isMobile: true, hasTouch: true, insets: {top: 59, bottom: 34}});
    try {
      await page.waitForTimeout(800);
      const under = await page.evaluate(() => [...document.querySelectorAll("a,button,select,h1,.portfolio-shell__title")].filter(el => {
        const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return b.width && b.height && cs.visibility !== "hidden" && b.bottom > 0 && b.top < 58;
      }).map(el => (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 30)));
      if (under.length) bad.push(`${route}: ${under.join(", ")}`);
    } finally { await context.close(); }
  }
  assert.deepEqual(bad, []);
});

// The same check for screens that open over a page: Starlight's Your Sky and settings dialogs, and Mack and Pooch's closet from the home page.
test("Pop-up screens stay clear of the iPhone Dynamic Island", async () => {
  const bad = [];
  for (const [route, ...clicks] of [["/starlight/", "#skyBtn"], ["/starlight/", ".portfolio-shell__toggle", "#settingsBtn"], ["/", "#town-closet"]]) {
    const {context, page} = await open(route, {}, {isMobile: true, hasTouch: true, insets: {top: 59, bottom: 34}});
    try {
      for (const sel of clicks) { await page.locator(sel).filter({visible: true}).first().click(); await page.waitForTimeout(900); }
      const under = await page.evaluate(() => [...document.querySelectorAll("a,button,h1,h2")].filter(el => {
        const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return b.width && b.height && cs.visibility !== "hidden" && +cs.opacity > 0 && b.bottom > 0 && b.top < 58;
      }).map(el => (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 30)));
      if (under.length) bad.push(`${route} ${clicks.join(" ")}: ${under.join(", ")}`);
    } finally { await context.close(); }
  }
  assert.deepEqual(bad, []);
});

// New look, phase 1: the shared feel kit (public/juice.js). Pairs in a row in Match Garden pop praise and a burst,
// tapping a town building bounces it before the game opens, and the sound switch is saved for the whole site.
test("Juice: Match praise for pairs in a row, a bouncy town tap and one sound switch", async () => {
  const {context, page, errors} = await open("/match/", {matchGarden: JSON.stringify({completed: 0})});
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForFunction(() => window.NTJuice && document.querySelector("#board .card"), null, {timeout: 8000});
    const pairs = await page.evaluate(() => { const m = {}; for (const d of deck) if (!d.wildflower) (m[d.value] ||= []).push(d.id); return Object.values(m).filter(a => a.length === 2).slice(0, 2); });
    for (const pair of pairs) { for (const id of pair) await page.click(`#board .card[data-id="${id}"]`); await page.waitForTimeout(120); }
    await page.waitForSelector(".nt-juice-praise", {timeout: 2000});
    assert.equal(await page.textContent(".nt-juice-praise"), "Nice!");
    await page.click(".portfolio-shell__toggle");
    await page.selectOption("select[aria-label='Sound effects']", "off");
    assert.equal(await page.evaluate(() => localStorage.getItem("nt-sound")), "off");
    await page.goto(base + "/");
    await page.locator("#town").scrollIntoViewIfNeeded();
    await page.locator("#town.is-ready .town-door").first().waitFor({timeout: 8000});
    assert.equal(await page.getAttribute("#town-sound", "aria-pressed"), "false");
    await page.click("#town-sound");
    assert.equal(await page.evaluate(() => localStorage.getItem("nt-sound")), "on");
    await Promise.all([page.waitForURL(/\/tinker2\/$/, {timeout: 5000}), page.click('.town-door[data-game="tinker"]')]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// New look, phase 2: every game loads the feel kit. A reported win bursts on screen, games with their own sounds keep
// them (no shared fanfare on top), and the main Next or Play button is a candy button.
test("Juice: every game cheers a win, keeps its own sounds, and has a candy button", async () => {
  const bad = [];
  for (const [route, own, candy] of [["/flow/", false, "#test-button"], ["/paws/", true, "#play-button"], ["/rescue/", true, "#winNext"], ["/starlight/", true, "#nextBtn"], ["/tangle/", false, "#nextBtn"], ["/tinker/", true, "#win-next"], ["/tycoon/", false, null]]) {
    const {context, page, errors} = await open(route);
    try {
      const got = await page.evaluate(sel => ({kit: !!window.NTJuice, own: window.NTJuice?.autoSound === false, candy: sel ? !!document.querySelector(sel + ".nt-candy") : true}), candy);
      if (!got.kit || got.own !== own || !got.candy) bad.push(route + " " + JSON.stringify(got));
      await page.evaluate(() => window.ntTrack("level_complete", {level: 1}));
      if (!["/starlight/", "/rescue/"].includes(route)) await page.waitForSelector(".nt-juice-canvas", {state: "attached", timeout: 3000}).catch(() => bad.push(route + " no burst")); // Starlight and Rescue stage their own wins on their boards
      if (errors.length) bad.push(route + " " + errors.join("; "));
    } finally { await context.close(); }
  }
  assert.deepEqual(bad, []);
});

// The road on the town map (new look, phase 3, storybook trail Dec 2026). A new player gets one clear first stop;
// cleared stops pay Treats once (payouts saved under the first chapter order still count), Mack and Pooch walk the
// trail to the first stop not yet done, each house wears its stop badge, and every house links to its game.
test("Road: chapter stops on the town map pay once, walk the pups on and badge every house", async () => {
  const wallet = JSON.stringify({v: 1, total: 40, spent: 0, cleared: {"starlight:1": 1, "paws:1": 1, "flow:1": 1, "flow:2": 1, "match:1": 1}, day: {date: "", repeat: 0}, imported: {tangle: 1}});
  // Saved by the first version of the road, when stop 1 was Match Garden: it stays paid.
  const {context, page, errors} = await open("/", {"nt-treats": wallet, "nt-road": JSON.stringify({paid: {"1-1": 1}})});
  try {
    await page.waitForSelector("#road:not([hidden])");
    assert.equal(await page.getAttribute("#road-go", "href"), "/tinker2/");
    assert.match(await page.textContent("#road-status"), /^4 of 6 stops done\. Next: Solve a Tinker Factory puzzle/);
    const paid = await page.evaluate(() => [JSON.parse(localStorage.getItem("nt-treats")).total, JSON.parse(localStorage.getItem("nt-road")).paid]);
    assert.deepEqual(paid, [85, {"1-match": 1, "1-starlight": 1, "1-paws": 1, "1-flow": 1}]);
    await page.locator("#town").scrollIntoViewIfNeeded();
    await page.locator("#town.is-ready .town-door").first().waitFor({timeout: 8000});
    // The pups walk past the four cleared houses; once there, the badges show it and the walk is saved.
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-road")).at === "1-4", null, {timeout: 15000});
    const badges = await page.$$eval(".town-door", els => Object.fromEntries(els.map(a => [a.dataset.game, a.dataset.stop])));
    assert.deepEqual(badges, {starlight: "done", paws: "done", flow: "done", match: "done", tinker: "next", rescue: "open", tangle: "open", tycoon2: "later"});
    assert.match(await page.getAttribute('.town-door[data-game="tinker"]', "aria-label"), /Trail stop 5: Solve a Tinker Factory puzzle\. Up next/);
    await page.waitForFunction(() => document.getElementById("road-treats-n").textContent === "85", null, {timeout: 5000}); // rolled up when they arrive
    // Settling again pays nothing: each stop pays once.
    assert.equal(await page.evaluate(() => import("/road.js").then(m => m.settleRoad().treats)), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  const fresh = await open("/");
  try {
    await fresh.page.waitForSelector("#road:not([hidden])");
    assert.match(await fresh.page.textContent("#road-status"), /First stop: Solve a Starlight puzzle/);
    assert.equal(await fresh.page.getAttribute("#road-go", "href"), "/starlight/");
    assert.equal(await fresh.page.isVisible(".road-stop"), false, "the old chapter tile is gone");
  } finally { await fresh.context.close(); }
});

// Critter Rescue's trails are new every time, but its four worlds only report two numbered levels each: a third win in one
// world, or any win by a player who had cleared the worlds before the wallet existed, used to count for nothing on the road.
test("Road: every Critter Rescue win counts toward its stop, also in a world already cleared", {timeout: 60000}, async () => {
  const first = Object.fromEntries(["starlight:1", "paws:1", "flow:1", "flow:2", "match:1", "tinker2:1", "rescue:1", "rescue:2", "tangle:1", "tangle:2", "tycoon2:1", ...[2, 3, 4].map(n => "starlight:" + n), "paws:2", "paws:3", ...[3, 4, 5, 6].map(n => "flow:" + n), "match:2", "match:3", "tinker2:2", "tinker2:3"].map(k => [k, 1]));
  const {context, page, errors} = await open("/rescue/?road"), saves = {"nt-treats": JSON.stringify({v: 1, total: 40, spent: 0, cleared: first}), "critterRescue.boardSize": "6", "critterRescue.campaignWins": JSON.stringify({moon: 2}), "critterRescue.difficultyWinsBySize": JSON.stringify({6: 2, 8: 0, 10: 0})};
  try {
    // Set once, not on every page load, so the win below is still there when home reads it.
    await page.evaluate(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, saves);
    await page.reload({waitUntil: "load"});
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    const home = await context.newPage();
    await home.goto(new URL("/", page.url()).href);
    await home.waitForSelector("#road:not([hidden])");
    assert.match(await home.textContent("#road-status"), /Next: Win 3 Critter Rescue levels in all \(2 of 3\)\./);
    assert.equal((await solveRescue(page)).won, true);
    await page.waitForSelector(".nt-stop", {timeout: 8000});
    assert.ok(await page.evaluate(() => { const r = document.querySelector(".nt-stop-card").getBoundingClientRect(); return r.left >= 0 && Math.abs(r.left + r.right - innerWidth) < 3; }), "the card sits in the middle of the screen");
    assert.equal(await page.textContent(".nt-stop-goal"), "Win 3 Critter Rescue levels in all");
    // Home brought back by the Back button is the old page, kept as it was: it reloads itself when wins came in meanwhile.
    await Promise.all([home.waitForNavigation(), home.evaluate(() => { dispatchEvent(new PageTransitionEvent("pageshow", {persisted: true})); })]);
    await home.waitForSelector("#road:not([hidden])");
    // That win was the chapter's sixth stop, so chapter 2 is finished and chapter 3 is up next.
    assert.match(await home.textContent("#road-status"), /^0 of 6 stops done\. Next: Solve 8 Starlight puzzles in all \(4 of 8\)\./);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Match Garden: a tapped card must turn face up. A hover lift once overrode the flip, and on phones the tapped card
// keeps :hover, so it stayed face down and the game felt frozen.
test("Match Garden: a tapped card turns face up on a phone", async () => {
  const {context, page, errors} = await open("/match/", {}, {isMobile: true, hasTouch: true});
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(600);
    const card = page.locator(".card").first();
    await card.tap();
    await page.waitForTimeout(800);
    const turn = await card.evaluate(c => new DOMMatrix(getComputedStyle(c.querySelector(".card-inner")).transform).m11);
    assert.ok(turn < -0.9, `card turned face up (m11 ${turn})`);
    // The back must not show through a turned card (iPhone Safari ignores backface-visibility on the back's own layers).
    const faces = await page.evaluate(() => [...document.querySelectorAll(".card")].slice(0, 2).map(c => [getComputedStyle(c.querySelector(".face.back")).visibility, getComputedStyle(c.querySelector(".face.front")).visibility]));
    assert.deepEqual(faces, [["hidden", "visible"], ["visible", "hidden"]], "turned card shows only its front; a face-down card only its back");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Juice: the glow kit lights a card without errors, and stays still with reduced motion", async () => {
  const {context, page, errors} = await open("/match/");
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(600);
    const lit = await page.evaluate(async () => { const J = window.NTJuice, card = document.querySelector(".card"); for (const k of ["sparkle", "ring", "glint", "glow", "spotlight", "soothe"]) J[k](card); await new Promise(r => setTimeout(r, 300)); const cv = document.querySelector(".nt-juice-canvas"); return !!cv && cv.width > 0; });
    assert.ok(lit, "the light canvas drew");
    await page.evaluate(() => document.documentElement.dataset.portfolioMotion = "reduce");
    await page.evaluate(() => { const J = window.NTJuice, card = document.querySelectorAll(".card")[1]; J.sparkle(card); J.ring(card); J.glint(card); J.glow(card); J.spotlight(card); J.soothe(card); });
    await page.waitForTimeout(300);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Tinker Factory: every Daily Pack workbench comes with free hints that point at its own machine and place parts turned right", async () => {
  for (const day of ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]) {
    const {context, page, errors} = await open("/tinker/?pack=" + day);
    try {
      const hint = page.locator("#hint-button");
      await hint.waitFor();
      assert.equal(await hint.isDisabled(), false, day + ": hint is ready");
      await page.waitForTimeout(400);
      await page.evaluate(() => document.querySelectorAll("[data-close-modal]").forEach(b => b.offsetParent && b.click())); // a new-part card may open first
      await hint.click();
      const target = page.locator(".cell.hint-target");
      await target.first().waitFor({timeout: 3000});
      assert.equal(await target.first().evaluate(c => c.classList.contains("wall")), false, day + ": hint is not on a wall");
      assert.match(await page.locator("#status").textContent(), /^(Place|Turn|Replace) the /, day + ": hint names a step");
      if (/^Place /.test(await page.locator("#status").textContent())) { // placing on the hinted square turns the part the right way
        await target.first().click();
        assert.match(await page.locator("#status").textContent(), /turned to match the hint/, day + ": hinted part goes in turned");
      }
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test("Tinker Factory: a failed run marks where the marble really stopped, not an early corner near the bell", async () => {
  // Dec 12 2026 Daily Pack: the route winds down and away from the bell, through a tunnel, before it runs out of parts.
  const {context, page, errors} = await open("/tinker/?pack=2026-12-12");
  try {
    await page.locator("#hint-button").waitFor();
    await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelectorAll("[data-close-modal]").forEach(b => b.offsetParent && b.click()));
    const place = async (index, type, turns) => {
      const part = page.locator(`.part[data-part="${type}"]`);
      if (await part.getAttribute("aria-pressed") !== "true") await part.click();
      const cell = page.locator(`.cell[data-index="${index}"]`);
      await cell.click();
      for (let i = 0; i < turns; i++) await cell.click();
    };
    await place(0, "belt", 0); await place(1, "ramp", 3); await place(8, "ramp", 1); await place(9, "ramp", 3);
    assert.equal(await page.locator(".cell.tunnel-out").count(), 0, "no exit arrow before the route reaches the tunnel");
    await place(16, "belt", 1);
    // A tunnel keeps the marble's direction: the far mouth (row 6, column 1) shows it coming out heading down.
    assert.equal(await page.locator(".cell.tunnel-out").getAttribute("data-index"), "35");
    assert.equal(await page.locator(".cell.tunnel-out").getAttribute("data-out"), "S");
    await page.evaluate(() => { document.documentElement.dataset.portfolioMotion = "reduce"; });
    await page.click("#run-button");
    await page.locator(".cell.failure-stop").waitFor({timeout: 15000});
    assert.equal(await page.locator(".cell.failure-stop").getAttribute("data-index"), "42", "marked below the tunnel exit (row 7, column 1)");
    assert.match(await page.locator("#status").textContent(), /row 7, column 1/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// One way in for every game (new look, Dec 2026): a returning player lands in play, not on a menu card, and a new player
// is taught on the board by the shared first-play guide (public/coach.js), once.
test("Games: a returning player lands in play in every game", {timeout: 90000}, async () => {
  const saves = {"/flow/": ["greatFlowExpedition", {coins: 0, levelIndex: 3, unlockedLevel: 3, economyVersion: 3, claimedCookieRewards: [0, 1, 2]}, "#flow-app", "#game-home"],
    "/paws/": ["pawprintPursuit", {level: 2}, "#play-screen", "#home-screen"], "/match/": ["matchGarden", {roundNumber: 2}, "#game.active", "#home.active"],
    "/starlight/": ["starlightTracer", {level: 3, highestLevel: 3}, "#fx", null], "/tinker/": ["tinkerFactory", {schemaVersion: 9, puzzleGenerationVersion: 8, levelIndex: 2, solved: [0, 1], layouts: {}, seenMechanics: ["spring", "ramp", "switch"]}, "#game-screen", "#home-screen"]};
  for (const [route, [key, save, play, menu]] of Object.entries(saves)) {
    const {context, page, errors} = await open(route, {[key]: JSON.stringify(save)});
    try {
      await page.waitForTimeout(700);
      assert.equal(await page.isVisible(play), true, route + " opens in play");
      if (menu) assert.equal(await page.isVisible(menu), false, route + " skips the menu card");
      assert.deepEqual(errors, [], route);
    } finally { await context.close(); }
  }
});

test("Games: a new player gets the first-play guide once, and it moves on when they do the step", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/flow/?coach");
  try {
    await page.waitForSelector(".ntc-card", {timeout: 5000});
    assert.equal(await page.textContent(".ntc-text"), "Tap a pipe to turn it.");
    assert.equal(await page.isVisible("#flow-coach"), false, "the older how-to line steps aside");
    await page.click("#pipe-grid button:not(:disabled) >> nth=0");
    await page.waitForFunction(() => document.querySelector(".ntc-text")?.textContent.startsWith("Turn the pipes"));
    await page.click(".ntc-ok");
    await page.waitForFunction(() => document.querySelector(".ntc-text")?.textContent.startsWith("Then press Flow!"));
    await page.click(".ntc-ok");
    await page.waitForSelector(".ntc", {state: "detached", timeout: 5000});
    assert.ok(await page.evaluate(() => localStorage.getItem("nt-coach-flow")), "remembered");
    await page.reload({waitUntil: "load"}); await page.waitForTimeout(1200);
    assert.equal(await page.locator(".ntc").count(), 0, "shown once");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
// Critter Rescue teaches by doing: the first tap always leaves a number that gives one danger away, and the player marks it themselves.
test("Critter Rescue: a new player works out and marks a danger on the board", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/rescue/?coach", {}, {isMobile: true, hasTouch: true, viewport: {width: 390, height: 844}});
  const says = start => page.waitForFunction(s => document.querySelector(".ntc-text")?.textContent.startsWith(s), start, {timeout: 9000}), ring = () => page.evaluate(() => { const r = document.querySelector(".ntc-spot").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const settled = async () => { for (let last = "", now, same = 0; same < 3; last = now) { await page.waitForTimeout(120); now = String(await ring()); same = now === last && await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("#board .cell"), now.split(",").map(Number)) ? same + 1 : 0; } }; // the ring glides from the button to the tile, slowly on a busy machine
  try {
    await says("Tap any tile"); await page.locator("#board .cell").nth(7).tap(); await says("This 1 touches just one covered tile"); await page.locator(".ntc-ok").tap();
    await says("Switch to Mark danger"); await page.locator("#markMode").tap(); await says("Now tap that tile"); await settled(); await page.touchscreen.tap(...await ring());
    await says("Well spotted"); assert.equal(await page.locator("#board .marked").count(), 1); await page.locator("#revealMode").tap(); await says("Find all three friends"); await page.locator(".ntc-ok").tap();
    await page.waitForSelector(".ntc", {state: "detached", timeout: 6000}); assert.equal(await page.evaluate(() => localStorage.getItem("critterRescue.tutorialSeen")), "yes"); assert.equal(await page.locator("dialog[open]").count(), 0); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
// Home on an iPhone with a Dynamic Island (Gary, Dec 13): the named top buttons never overlap the chapter banner.
test("Home: the top buttons and the chapter banner don't overlap on phones", async () => {
  for (const viewport of [{width: 320, height: 568}, {width: 393, height: 852}, {width: 430, height: 932}]) {
    const {context, page, errors} = await open("/", {}, {viewport, insets: {top: 59, bottom: 34}});
    try {
      await page.locator(".story-banner").waitFor({timeout: 8000});
      const clash = await page.evaluate(() => { const b = document.querySelector(".story-banner").getBoundingClientRect();
        return [...document.querySelectorAll(".hud .hud-btn, .hud .hud-label")].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()).filter(r => r.bottom > b.top + .5 && r.right > b.left && r.left < b.right).length; });
      assert.equal(clash, 0, JSON.stringify(viewport));
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// Game menus in the storybook look (Dec 2026): each game's own menu has the painted town behind, its lit house on the
// card, and Resume as the green candy button.
test("Games: every game menu wears the storybook look", {timeout: 90000}, async () => {
  const menus = {"/flow/": [{greatFlowExpedition: JSON.stringify({coins: 0, levelIndex: 3, unlockedLevel: 3, economyVersion: 3, claimedCookieRewards: [0, 1, 2]})}, p => fromMenu(p, gameHome), "#game-home .home-shell", "#resume-game-button"],
    "/match/": [{matchGarden: JSON.stringify({roundNumber: 2})}, p => fromMenu(p, `.portfolio-shell__tiles button:text-is("Match Garden menu")`), "#home .hero", "#resumeBtn"]};
  for (const [route, [save, open_, card, resume]] of Object.entries(menus)) {
    const {context, page, errors} = await open(route, save);
    try {
      await page.waitForTimeout(600); await open_(page); await page.waitForTimeout(700);
      const look = await page.evaluate(([card, resume]) => ({house: getComputedStyle(document.querySelector(card), "::before").backgroundImage.includes("/images/town/thumb/"), green: document.querySelector(resume).classList.contains("green")}), [card, resume]);
      assert.deepEqual(look, {house: true, green: true}, route);
      assert.deepEqual(errors, [], route);
    } finally { await context.close(); }
  }
});

// Chapter goals (Gary, Dec 13): the win that clears a game's stop on the storybook road celebrates in the game, once,
// with Back to the map and Keep playing.
test("Games: clearing a map stop celebrates in the game, once, and Keep playing returns to it", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/flow/?road", {"nt-treats": JSON.stringify({v: 1, total: 30, spent: 0, cleared: {"starlight:1": 1, "paws:1": 1, "flow:1": 1}}), "nt-road": JSON.stringify({v: 2, paid: {"1-starlight": 1, "1-paws": 1}, at: "1-2"})});
  try {
    await page.evaluate(() => { const w = JSON.parse(localStorage.getItem("nt-treats")); w.cleared["flow:2"] = 1; localStorage.setItem("nt-treats", JSON.stringify(w)); window.ntTrack("level_complete", {level: 2}); });
    await page.waitForSelector(".nt-stop", {timeout: 6000});
    assert.equal(await page.textContent("#nt-stop-title"), "Stop 3 cleared!");
    assert.equal(await page.getAttribute("#nt-stop-map", "href"), "/");
    await page.waitForTimeout(1500);
    await page.click("#nt-stop-stay");
    await page.waitForSelector(".nt-stop", {state: "detached", timeout: 3000});
    await page.evaluate(() => window.ntTrack("level_complete", {level: 3}));
    await page.waitForTimeout(2500);
    assert.equal(await page.locator(".nt-stop").count(), 0, "once per stop");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker (Gary, Dec 13): bigger parts on the workbench and a bold part count in the tray.
test("Tinker Factory: placed parts fill their square and the tray counts are easy to read", async () => {
  const {context, page, errors} = await openTinker();
  try {
    await page.click(".part:not(:disabled)");
    await page.click('.cell[aria-label$="empty"]');
    await page.waitForTimeout(500);
    const size = await page.evaluate(() => ({part: document.querySelector(".cell .part-orientation svg").getBoundingClientRect().width / document.querySelector(".cell .part-orientation").closest(".cell").getBoundingClientRect().width,
      count: parseFloat(getComputedStyle(document.querySelector("#parts .part-count")).fontSize)}));
    assert.ok(size.part >= .7, "part fills " + size.part);
    assert.ok(size.count >= 15, "count is " + size.count + "px");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Network Tycoon: finished Story chapters pay Treats and count on the home road, older ones too", async () => {
  const {context, page, errors} = await open("/tycoon/");
  const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats") || "null"));
  try {
    await page.evaluate(() => window.__ntNewGame("casual", "chapters"));
    await page.waitForTimeout(1200);
    // a save from before the fix: chapters 1 and 2 done, but the wallet never heard about them
    const url = page.url();
    await page.goto(new URL("/robots.txt", url).href);
    await page.evaluate(() => { const k = "network-tycoon-prototype-v2", s = JSON.parse(localStorage.getItem(k)); s.storyCampaign = {...s.storyCampaign, chapter: 3, goalsTracked: [1, 2]}; localStorage.setItem(k, JSON.stringify(s)); localStorage.removeItem("nt-treats"); });
    await page.goto(url);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats") || "null")?.cleared?.["tycoon:2"], null, {timeout: 8000});
    let w = await wallet();
    assert.ok(w.cleared["tycoon:1"] && w.cleared["tycoon:2"], "both finished chapters count");
    assert.equal(w.total, 40);
    // loading again pays nothing more
    await page.reload();
    await page.waitForTimeout(1500);
    assert.equal((await wallet()).total, 40);
    // a chapter finished live pays and clears through the page's own goal event
    await page.evaluate(() => window.ntTrack("goal_reached", {goal: "chapter_3"}));
    await page.waitForTimeout(300);
    w = await wallet();
    assert.ok(w.cleared["tycoon:3"]);
    assert.equal(w.total, 60);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Critter Rescue: painted critters, dangers and homes replace every emoji, and old emoji avatars carry over", async () => {
  const {context, page, errors} = await open("/rescue/", {"critterRescue.avatar": JSON.stringify("🐙"), "critterRescue.boardSize": "6"});
  try {
    const result = await solveRescue(page);
    assert.equal(result.won, true);
    const check = await page.evaluate(() => {
      const text = [...document.querySelectorAll("#board, #creatureList, .board-legend, .board-actions, #winDialog, #journalButton")].map(e => e.textContent).join(" ");
      const imgs = [...document.querySelectorAll("img.rx")].filter(i => i.offsetParent);
      return {emoji: (text.match(/\p{Extended_Pictographic}/gu) || []).filter(c => !"★✦✧⚙".includes(c)), avatar: document.querySelector("#winAvatar img")?.getAttribute("src"), rescued: document.querySelectorAll("#rescuedAnimals img").length, broken: imgs.filter(i => i.complete && !i.naturalWidth).map(i => i.src), shown: imgs.length, tile: getComputedStyle(document.documentElement).getPropertyValue("--rx-tile")};
    });
    assert.deepEqual(check.emoji, [], "no emoji left on the board, its buttons or the win card");
    assert.equal(check.avatar, "/images/rescue/critter-octopus.webp", "the old octopus avatar became the painted octopus");
    assert.equal(check.rescued, 3);
    assert.deepEqual(check.broken, []);
    assert.ok(check.shown >= 5);
    assert.match(check.tile, /tile-moon\.webp/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Critter Rescue: each found critter springs up big and flies to the friends row, and home is a tagged, glowing tile", async () => {
  const {context, page, errors} = await open("/rescue/", {"critterRescue.boardSize": "6"});
  try {
    await page.evaluate(() => { window.__heroes = 0; new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => { if (n.classList?.contains("rx-hero")) window.__heroes++; }))).observe(document.body, {childList: true}); });
    await page.locator("#board .cell").nth(14).click();
    await page.waitForTimeout(300);
    const home = await page.evaluate(() => { const g = document.querySelector("#board .gate-target, #board .gate-open"); return g && {tag: getComputedStyle(g, "::after").content, label: g.getAttribute("aria-label"), fill: g.querySelector(".gate-marker img")?.getBoundingClientRect().width / g.getBoundingClientRect().width}; });
    assert.equal(home.tag, '"HOME"');
    assert.match(home.label, /^Home, /);
    assert.ok(home.fill > .7, "the home painting fills most of its tile");
    const result = await solveRescue(page);
    assert.equal(result.won, true);
    assert.equal(await page.evaluate(() => window.__heroes), 3, "one big pop per critter");
    await page.waitForTimeout(2300);
    assert.equal(await page.locator("img.rx-hero").count(), 0, "the big critters clean up after landing");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Home: the soundtrack starts after the first tap, stops with the Sound button and comes back with it", async () => {
  const {context, page, errors} = await open("/?music");
  try {
    await page.evaluate(() => { window.__notes = 0; const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.__notes++; return s.apply(this, a); }; });
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.__notes), 0, "silent until the player taps");
    await page.keyboard.press("Shift");
    await page.waitForTimeout(1500);
    const playing = await page.evaluate(() => window.__notes);
    assert.ok(playing > 8, `the tune is playing (${playing} notes)`);
    await page.click("#town-sound");
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.__notes);
    await page.waitForTimeout(1200);
    assert.ok(await page.evaluate(() => window.__notes) - after < 3, "Sound off stops the tune");
    await page.click("#town-sound");
    await page.waitForTimeout(1200);
    assert.ok(await page.evaluate(() => window.__notes) - after > 8, "Sound on brings it back");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The cleared trail (rescue/trail.js): paw prints walk from camp to home, the three critters walk it on a win, and both clear away.
test("Critter Rescue: paw prints walk the cleared trail and the critters walk home on a win; Reduce motion shows the prints still", async () => {
  for (const calm of [false, true]) {
    const {context, page, errors} = await open("/rescue/", {"critterRescue.boardSize": "6", ...(calm ? REDUCE : {})});
    try {
      await page.evaluate(() => {
        const play = window.RescueTrail.play, runs = window.__runs = [], board = document.getElementById("board");
        window.RescueTrail.play = o => {
          const run = {route: o.route, time: o.plan.home, walkers: o.walkers.length, steps: 0, prints: 0, arrived: 0, home: 0}; runs.push(run);
          const count = (key, fn) => (...a) => { run[key]++; fn?.(...a); };
          // As it lands: something solid is painted on every tile between camp and home, and taps pass through it.
          const look = () => {
            const c = board.querySelector(".trail-walk"), b = c.getBoundingClientRect(), k = c.width / b.width;
            run.painted = o.route.slice(1, -1).map(i => { const t = board.children[i].getBoundingClientRect(), d = c.getContext("2d").getImageData((t.left - b.left) * k, (t.top - b.top) * k, t.width * k, t.height * k).data; let n = 0; for (let j = 3; j < d.length; j += 4) if (d[j] > 240) n++; return n / (d.length / 4); });
            run.gone = [...board.querySelectorAll(".animal-emoji")].filter(e => getComputedStyle(e).visibility === "hidden").length;
            run.onTop = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === c;
          };
          play({...o, onPrint: count("prints", o.onPrint), onStep: count("steps", o.onStep), onArrive: count("arrived", o.onArrive), onHome: () => { run.home++; setTimeout(look, 60); o.onHome(); }});
        };
      });
      const {won} = await solveRescue(page);
      await page.waitForTimeout(900);
      const got = await page.evaluate(() => ({runs: window.__runs, left: document.querySelectorAll(".trail-walk,.on-route").length, tiles: document.getElementById("board").children.length}));
      assert.equal(won, true);
      assert.ok(got.runs.length >= 1, "the trail played");
      got.runs.forEach((run, i) => {
        const walkers = !calm && i === got.runs.length - 1 ? 3 : 0;
        assert.equal(run.home, 1, "it lands once");
        assert.deepEqual([run.walkers, run.arrived, run.gone], [walkers, walkers, walkers], "all three critters walk home on the win, and leave their tiles");
        assert.equal(run.steps, calm ? 0 : run.route.length, "each tile reacts as the prints reach it");
        assert.ok(calm ? run.time === 0 && run.prints === 0 : run.prints >= run.route.length - 1, `prints land one by one, or stand still with Reduce motion (${run.prints})`);
        assert.ok(run.painted.every(a => a > .03), `prints on every tile of the trail (${run.painted})`);
        assert.equal(run.onTop, false, "taps pass through");
      });
      assert.deepEqual({left: got.left, tiles: got.tiles}, {left: 0, tiles: 36}, "nothing is left behind");
      await page.evaluate(() => document.getElementById("winNext").click());
      assert.equal(await page.evaluate(() => document.getElementById("board").classList.contains("critters-home")), false, "the next trail shows its critters again");
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test("Critter Rescue: a flagged tile slams its paw badge down, darkens its painted tile and shows the badge big", async () => {
  const {context, page, errors} = await open("/rescue/", {"critterRescue.boardSize": "6"});
  try {
    // Some boards open all the way home on the first tap (the walk home then locks the board): deal a new trail until one leaves tiles to mark.
    for (let tries = 0; tries < 10; tries++) {
      await page.locator("#board .cell").nth(14).click();
      await page.waitForTimeout(400);
      if (await page.evaluate(() => !document.querySelector("#board .cell").disabled && !document.getElementById("winDialog").open)) break;
      await page.waitForTimeout(3000);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.getElementById("newGameTop").click(); });
      await page.waitForTimeout(300);
    }
    await page.click("#markMode");
    await page.evaluate(() => [...document.querySelectorAll("#board .cell")].find(c => !c.classList.contains("open") && !c.classList.contains("gate-target")).click());
    await page.waitForSelector("#board .cell.marked", {timeout: 3000});
    const slam = await page.evaluate(() => { const m = document.querySelector("#board .cell.marked"); return {plant: m.classList.contains("flag-plant"), anim: getComputedStyle(m.querySelector(".danger-flag img")).animationName}; });
    assert.ok(slam.plant, "a freshly marked tile plays the slam");
    assert.equal(slam.anim, "badgeSlam", "the badge itself slams down onto the tile");
    await page.waitForTimeout(600);
    const look = await page.evaluate(() => { const m = document.querySelector("#board .cell.marked"), s = getComputedStyle(m); return {veil: s.backgroundImage.startsWith("linear-gradient(rgba(42, 18, 56"), blend: s.backgroundBlendMode, size: m.querySelector(".danger-flag img").getBoundingClientRect().width / m.getBoundingClientRect().width}; });
    assert.ok(look.veil, "the tile art sits under a dark veil");
    assert.equal(look.blend.split(",")[0].trim(), "normal", "the veil is not blended away");
    assert.ok(look.size > .6, `the badge is big on its tile (${look.size.toFixed(2)})`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Biscuits are the one currency (Dec 2026): Match helpers cost biscuits from the shared wallet, not XP, and a short
// balance shows how many more are needed.
test("Biscuits: a Match hint spends 4 biscuits, and a short wallet says how many more are needed", async () => {
  const {context, page, errors} = await open("/match/", {"nt-treats": JSON.stringify({total: 6, cleared: {}})});
  try {
    await page.evaluate(() => startGame(false));
    await page.waitForTimeout(400);
    const xp = await page.evaluate(() => state.xp);
    await page.evaluate(() => useHelper("hint"));
    assert.equal(await page.locator(".card.hint-glow").count() > 0, true, "a pair glows");
    const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")));
    assert.equal((await wallet()).spent, 4);
    assert.equal(await page.evaluate(() => state.xp), xp, "XP is not spent");
    assert.equal(await page.locator(".portfolio-shell__treats b").textContent(), "2");
    await page.evaluate(() => useHelper("reveal"));
    assert.equal((await wallet()).spent, 4, "a peek (8) is refused with 2 left");
    await page.locator("#nt-treats-note").waitFor({state: "visible"});
    assert.match(await page.textContent("#nt-treats-note"), /6 more biscuits needed/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Critter Rescue: each trail's first hint is free; an extra one costs 5 biscuits instead of being locked.
test("Biscuits: Rescue's second hint on a trail costs 5 biscuits", async () => {
  const {context, page, errors} = await open("/rescue/", {"nt-treats": JSON.stringify({total: 20, cleared: {}})});
  try {
    await page.evaluate(() => { const b = document.getElementById("board"), n = Math.round(Math.sqrt(b.children.length)); b.children[Math.floor(n / 2) * n + Math.floor(n / 2)].click(); });
    await page.waitForTimeout(600);
    await page.click("#hintButton");
    const spent = () => page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).spent || 0);
    assert.equal(await spent(), 0, "the first hint is free");
    assert.match(await page.getAttribute("#hintButton", "aria-label"), /Extra hint, 5 biscuits/);
    await page.click("#hintButton");
    assert.equal(await spent(), 5);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Biscuits became the one currency: Flow's old cookies come over once (50 to 1), and the Garden shop then sells in biscuits.
test("Biscuits: old Flow cookies come over once and the Garden shop sells a hint for 5 biscuits", async () => {
  const {context, page, errors} = await open("/flow/", {greatFlowExpedition: JSON.stringify({coins: 5000, levelIndex: 3, unlockedLevel: 3, economyVersion: 3, claimedCookieRewards: [0, 1, 2], bulbHints: 1})});
  try {
    await page.waitForFunction(() => document.querySelector(".portfolio-shell__treats b")?.textContent === "100", null, {timeout: 6000});
    assert.match(await page.textContent("#nt-treats-note"), /\+100 biscuits from your old game coins/);
    await page.reload();
    await page.waitForTimeout(1200);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-treats"))).total, 100, "only once");
    await page.evaluate(() => document.getElementById("cookie-wallet").click());
    await page.locator("#cookie-shop-modal[open]").waitFor();
    assert.equal(await page.textContent("#shop-cookie-balance"), "100");
    await page.click('[data-shop-item="bulb-refill"]');
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-treats"))).spent, 5);
    assert.equal(await page.textContent("#shop-cookie-balance"), "95");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Great Flow on an iPhone 15 Pro (Gary, Dec 14): the tall 7x8 boards of the last levels spilled over the timer. Every
// board shape fits above the timer, and the timer above the hearts and Flow! button, on phones with and without safe areas.
test("Great Flow: the board never covers the timer on phones", {timeout: 90000}, async () => {
  for (const [viewport, insets] of [[{width: 393, height: 852}, {top: 59, bottom: 34}], [{width: 393, height: 659}, null], [{width: 320, height: 568}, null], [{width: 430, height: 932}, {top: 59, bottom: 34}]]) {
    for (const level of [4, 300, 500]) {
      const {context, page, errors} = await open("/flow/", {greatFlowExpedition: JSON.stringify({coins: 0, levelIndex: level - 1, unlockedLevel: level, economyVersion: 3, claimedCookieRewards: [0, 1, 2]})}, {viewport, isMobile: true, hasTouch: true, insets});
      try {
        await page.waitForTimeout(800);
        const box = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), tiles = [...document.querySelectorAll("#pipe-grid .tile")].map(r), timer = r(document.getElementById("timer-bottom")), actions = r(document.querySelector(".board-actions")), counters = [...document.querySelectorAll("#move-counter, #level-counter")].map(r);
          return {tiles: tiles.length, boardOverTimer: Math.max(...tiles.map(t => t.bottom)) > timer.top + .5, boardUnderCounters: Math.min(...tiles.map(t => t.top)) < Math.max(...counters.map(c => c.bottom)) - .5, timerOverActions: timer.bottom > actions.top + .5, actionsOffScreen: actions.bottom > innerHeight + .5}; });
        assert.deepEqual(box, {tiles: box.tiles, boardOverTimer: false, boardUnderCounters: false, timerOverActions: false, actionsOffScreen: false}, JSON.stringify({viewport, level}));
        assert.deepEqual(errors, []);
      } finally { await context.close(); }
    }
  }
});

// Great Flow new look (Dec 2026): chunky outlined pipes, the middle chip is a Shop button (the biscuit count already
// sits in the top bar), and the Garden shop heading shows no focus box when the dialog opens.
test("Great Flow: chunky toy pipes, a Shop button and a clean Garden shop heading", async () => {
  const {context, page, errors} = await openFlowLevel(3);
  try {
    // Region 1's painted pipes take over once they load; the drawn ones stand in until then.
    await page.locator("#pipe-grid.painted").waitFor();
    assert.deepEqual(await page.evaluate(() => [".pipe-art", ".pipe-base"].map(e => getComputedStyle(document.querySelector("#pipe-grid " + e)).display)), ["inline", "none"]);
    assert.match(await page.locator("#pipe-grid .pipe-art").first().getAttribute("href"), /pipe-01-[set]\.webp$/);
    await page.evaluate(() => document.getElementById("pipe-grid").classList.remove("painted"));
    const look = await page.evaluate(() => { const w = e => parseFloat(getComputedStyle(document.querySelector("#pipe-grid " + e)).strokeWidth);
      return {base: w(".pipe-base"), outline: w(".pipe-shadow"), shade: !!document.querySelector("#pipe-grid .pipe-shade"), shop: document.querySelector("#cookie-wallet .shop-label").textContent, count: getComputedStyle(document.getElementById("coin-count")).display}; });
    assert.deepEqual(look, {base: 34, outline: 41, shade: true, shop: "Shop", count: "none"});
    await page.evaluate(() => document.getElementById("cookie-wallet").click());
    await page.locator("#cookie-shop-modal[open]").waitFor();
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("cookie-shop-title")).outlineStyle), "none");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Great Flow juice (Dec 2026): when the winning water runs, each pipe it reaches bounces and the goal gushes up.
test("Great Flow: winning water bounces each pipe and the goal gushes", async () => {
  const {context, page, errors} = await openFlowLevel(0);
  try {
    for (const [cell, turns] of [[11, 1], [12, 2], [23, 1], [24, 3]]) for (let i = 0; i < turns; i++) { await page.evaluate(c => document.querySelector(`.pipe[data-index="${c}"]`).click(), cell); await page.waitForTimeout(350); }
    await page.evaluate(() => document.getElementById("test-button").click());
    await page.waitForFunction(() => document.querySelector("#pipe-grid .tile.goal.goal-gush"), null, {timeout: 6000});
    assert.ok(await page.evaluate(() => document.querySelectorAll("#pipe-grid .tile.pipe.water-pop").length >= 5), "the pipes on the path bounced");
    // The flower pot stays in front of the water ribbon, so the last stream never paints over it (Gary, Dec 18).
    const layers = await page.evaluate(() => ({goal: +getComputedStyle(document.querySelector("#pipe-grid .tile.goal")).zIndex, ribbon: +getComputedStyle(document.getElementById("flow-ribbon")).zIndex, gridStacks: getComputedStyle(document.getElementById("pipe-grid")).zIndex !== "auto"}));
    assert.ok(layers.goal > layers.ribbon && !layers.gridStacks, JSON.stringify(layers));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Great Flow art batch 6 (Gary, Dec 2026): a painted region backdrop every 50 levels in place of the 500 level banners,
// painted ground on empty squares, a stone spring start, a flower-pot goal that blooms, and painted helper icons.
test("Great Flow: each 50 levels has its own painted region, and the old banners are gone", async () => {
  for (const [level, region] of [[1, "01-gardens"], [120, "03-marsh"], [500, "10-crown"]]) {
    const {context, page, errors} = await openFlowLevel(level - 1);
    try {
      const seen = await page.evaluate(() => ({region: document.documentElement.dataset.flowRegion, backdrop: getComputedStyle(document.getElementById("flow-app"), "::before").backgroundImage,
        spring: !!document.querySelector("#pipe-grid .tile.source img.source-paint"), bud: !!document.querySelector("#pipe-grid .tile.goal img.goal-bud"), helpers: document.querySelectorAll(".board-actions img.helper-paint").length,
        banner: performance.getEntriesByType("resource").some(e => e.name.includes("/banners/"))}));
      assert.equal(seen.region, region);
      assert.match(seen.backdrop, new RegExp("region-" + region + "\\.webp"));
      assert.deepEqual({spring: seen.spring, bud: seen.bud, helpers: seen.helpers, banner: seen.banner}, {spring: true, bud: true, helpers: 4, banner: false});
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// Gary (Dec 14): the Mack and Pooch strip above Great Flow's board took too much room; it is gone and the board fills
// the width of a phone.
test("Great Flow: no pup strip above the board, and the board spans a phone's width", async () => {
  const {context, page, errors} = await openFlowLevel(3);
  try {
    const seen = await page.evaluate(() => ({hero: getComputedStyle(document.getElementById("hero-scene")).display, pets: getComputedStyle(document.querySelector(".pet-overlays")).display,
      width: Math.round(document.getElementById("pipe-grid").getBoundingClientRect().width)}));
    assert.deepEqual({hero: seen.hero, pets: seen.pets}, {hero: "none", pets: "none"});
    assert.ok(seen.width >= 350, `board is ${seen.width}px wide on a 390px phone`);
    // The four helper tiles are big enough to read, and the bottom row still fits the phone's width.
    const row = await page.evaluate(() => ({tile: document.querySelector(".board-actions .hint-tile").getBoundingClientRect().width, right: document.getElementById("test-button").getBoundingClientRect().right, helpers: document.querySelector(".helper-actions").getBoundingClientRect(), lives: document.getElementById("lives").getBoundingClientRect().right}));
    assert.ok(row.tile >= 46, `helper tiles are ${row.tile}px`);
    assert.ok(row.right <= 390 && row.helpers.left >= row.lives, "hearts, helpers and Flow! fit side by side");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Critter Rescue: more danger marks than dangers says a mark is on a safe tile, and lifting it clears the note", async () => {
  const {context, page, errors} = await open("/rescue/", {"critterRescue.boardSize": "6"});
  try {
    // Deal until the first tap leaves enough closed tiles to over-mark.
    let total = 0;
    for (let tries = 0; tries < 10; tries++) {
      await page.locator("#board .cell").nth(14).click();
      await page.waitForTimeout(400);
      total = Number((await page.textContent("#dangerCount")).split("/")[1]);
      const closed = await page.evaluate(() => [...document.querySelectorAll("#board .cell")].filter(c => !c.classList.contains("open") && !c.classList.contains("gate-target")).length);
      if (closed > total && await page.evaluate(() => !document.getElementById("winDialog").open)) break;
      await page.waitForTimeout(3000);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.getElementById("newGameTop").click(); });
      await page.waitForTimeout(300);
    }
    await page.click("#markMode");
    // A critter reaching home on the first tap plays a trail animation that ignores marks, so retry until the mark lands.
    const markNext = () => page.waitForFunction(() => { const cells = () => [...document.querySelectorAll("#board .cell")], before = cells().filter(c => c.classList.contains("marked")).length; cells().find(c => !c.classList.contains("open") && !c.classList.contains("marked") && !c.classList.contains("gate-target")).click(); return cells().filter(c => c.classList.contains("marked")).length > before; }, null, {polling: 200, timeout: 10000});
    for (let i = 0; i < total; i++) await markNext();
    assert.doesNotMatch(await page.textContent("#status"), /safe tile/, "exactly as many marks as dangers says nothing");
    await markNext();
    const status = await page.textContent("#status");
    assert.match(status, new RegExp(`${total + 1} marks, but only ${total} dangers\\. One of your marks is on a safe tile\\.`));
    assert.equal(await page.getAttribute("#status", "role"), "status");
    await page.locator("#board .cell.marked").first().click();
    assert.doesNotMatch(await page.textContent("#status"), /safe tile/, "lifting a mark clears the note");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2 (preview): a picked card waits until the player puts it on the town; a hint marks the stored
// answer's first move; undo takes a piece back; playing the answer lights every home in par, with three stars.
test("Network Tycoon 2: hint, undo, and level 1 solved in par for three stars", async () => {
  const {context, page, errors} = await open("/tycoon2/", REDUCE);
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick" && NT2.state().L.id === "1-1", null, {timeout: 8000});
    const sol = await page.evaluate(() => NT2.state().L.sol);
    await page.click("#btn-hint");
    assert.deepEqual(await page.evaluate(() => ({kind: NT2.ghost()?.kind, at: NT2.ghost()?.at, hints: NT2.state().hints})), {kind: await page.evaluate(s => NT2.state().hand[s], sol[0][0]), at: -1, hints: 2});
    // Place the first move, then undo it: the town and the hand go back.
    assert.ok(await page.evaluate(([slot, rot, at]) => { NT2.pick(slot); return NT2.put(at, rot); }, sol[0])); await page.click("#btn-place");
    await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().used === 1, null, {timeout: 8000});
    await page.click("#btn-undo"); assert.equal(await page.evaluate(() => NT2.state().used), 0);
    for (const [k, move] of sol.entries()) {
      assert.equal(await page.evaluate(() => NT2.ghost()), null); assert.ok(await page.locator("#btn-place").isDisabled(), "Place is off until a piece is on the town");
      assert.ok(await page.evaluate(([slot, rot, at]) => { NT2.pick(slot); return NT2.put(at, rot); }, move)); await page.click("#btn-place");
      await page.waitForFunction(k => ["pick", "win", "results"].includes(NT2.phase()) && NT2.state().used === k + 1, k, {timeout: 8000});
    }
    await page.waitForFunction(() => NT2.phase() === "results", null, {timeout: 15000});
    assert.equal(await page.locator(".t2-bigstars .got").count(), 3);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("networkTycoon2"))).stars["1-1"], 3);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2: Turn skips the ways a piece won't fit where it sits, so a piece on a spot that some way fits always
// turns into a fit; and newly lit homes wait dark until the signal pulse reaches them.
test("Network Tycoon 2: Turn finds a fit, and homes light when their pulse arrives", async () => {
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars: {}, last: null, tips: {guide: 1, more: 1, drag: 1}})});
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick", null, {timeout: 8000});
    await page.evaluate(() => NT2.start("1-3")); await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().L.id === "1-3", null, {timeout: 8000});
    const [slot, rot, at] = await page.evaluate(() => NT2.state().L.sol[0]);
    // Put the answer's piece on its spot turned the wrong way, then press Turn until it fits (at most three presses).
    const fits = await page.evaluate(([slot, rot, at]) => { NT2.pick(slot); NT2.put(at, rot); const ok = NT2.ghost().valid; NT2.rotate(); NT2.rotate(); NT2.rotate(); NT2.rotate(); return [ok, NT2.ghost().valid]; }, [slot, rot, at]);
    assert.deepEqual(fits, [true, true], "after a full set of turns the piece still fits where it sits");
    await page.evaluate(([slot, rot, at]) => { NT2.pick(slot); NT2.put(at, rot); }, [slot, rot, at]);
    const lit0 = await page.evaluate(() => NT2.D().owned.size); await page.click("#btn-place");
    await page.waitForFunction(() => NT2.phase() === "pick", null, {timeout: 8000});
    assert.ok(await page.evaluate(n => NT2.D().owned.size > n, lit0), "the first answer move lights a home");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2: a wish is granted and taken back by Undo, the Town of the Day opens from the Towns screen, is saved
// under its date without touching the level the player was on, and a save from before wishes still loads.
test("Network Tycoon 2: a wish, then the Town of the Day from the Towns screen", {timeout: 90000}, async () => {
  const old = {v: 2, stars: {"1-1": 3, "1-2": 2, "1-3": 1, "1-4": 1}, last: "1-3", tips: {guide: 1, more: 1, drag: 1, loopdemo: 1}}; // some days' towns have a loop, and its demo plays first until seen
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify(old)}, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("networkTycoon2")));
  const solve = () => page.evaluate(async () => { for (const [slot, rot, at] of NT2.state().L.sol) { NT2.pick(slot); NT2.put(at, rot); await NT2.place(); } });
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick" && NT2.state().L.id === "1-3", null, {timeout: 8000});
    assert.equal(await page.textContent("#wish span"), "Dig up the biscuit"); assert.match(await page.getAttribute("#btn-towns", "title"), /waiting/);
    await solve(); await page.waitForFunction(() => NT2.phase() === "results", null, {timeout: 15000});
    assert.equal(await page.textContent(".t2-wishrow"), "Wish granted!"); assert.equal((await saved()).wishes["1-3"], 1); assert.equal((await saved()).stars["1-4"], 1, "older stars stay");
    await page.click("#r-next"); await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().L.id === "1-4", null, {timeout: 8000});
    await page.click("#btn-towns"); await page.click("#d-play", {timeout: 8000}); await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().L.day, null, {timeout: 8000});
    await solve(); await page.waitForFunction(() => NT2.phase() === "results", null, {timeout: 20000});
    const after = await saved(), key = await page.evaluate(() => NT2.today()); assert.deepEqual(after.days[key], {s: 3, w: 1, t: 1}); assert.equal(after.last, "1-4", "Play goes on from the level, not the daily town"); assert.equal(await page.evaluate(() => NT2.run()), 1);
    assert.match(await page.textContent(".nt-wc-extra"), /1 of 5 this week/); await page.click("#r-next"); await page.waitForSelector(".t2-dt.lit"); assert.equal(await page.locator(".t2-week .got").count(), 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2's landmarks: a stand's rockets light the row, a wheel drops the bridge, a workshop deals a fourth card, a loop
// blooms. The piece in hand shows it first, the count is right after, and an old save keeps its stars and opened towns.
test("Network Tycoon 2: landmarks and loops play, and an old save keeps its stars", {timeout: 120000}, async () => {
  const stars = Object.fromEntries([1, 2, 3, 4, 5].flatMap(t => [1, 2, 3, 4, 5, 6, 7, 8].map(n => [`${t}-${n}`, 2])));
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars, last: "5-8", tips: {guide: 1, more: 1, drag: 1, wish: 1, loopdemo: 1}})}, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const win = id => page.evaluate(async id => { NT2.start(id); const seen = {stands: 0, ins: 0, cards: 0}; for (const [slot, rot, at] of NT2.state().L.sol) { NT2.pick(slot); NT2.put(at, rot); const pre = NT2.ghost().pre; seen.stands += pre.stands.length; seen.ins += pre.ins.length; await NT2.place(); seen.cards = Math.max(seen.cards, document.querySelectorAll("#cards .t2-card.bonus:not(.empty):not(.t2-giftslot)").length); } return {...seen, bridge: NT2.state().bridge, count: document.getElementById("lit").textContent, total: String(NT2.D().total)}; }, id);
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick" && NT2.state().L.id === "5-8", null, {timeout: 8000}); assert.match(await page.textContent("#say"), /stars are all safe/);
    await page.click("#btn-towns"); assert.equal(await page.locator('.t2-lv [data-id="6-1"]:not([disabled])').count(), 1, "all of town 5 lit opens town 6"); await page.click("#t-keep");
    for (const [id, want] of [["1-5", "stands"], ["2-1", "bridge"], ["4-1", "ins"], ["6-1", "cards"]]) { const r = await win(id); assert.ok(r[want], `${id}: ${want}`); assert.equal(r.count, r.total, `${id}: every home counted`); await page.waitForFunction(() => NT2.phase() === "results", null, {timeout: 20000}); await page.evaluate(() => { document.getElementById("sheet").hidden = true; }); }
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("networkTycoon2")).stars); assert.equal(after["5-8"], 2); assert.equal(after["1-5"], 3); assert.equal(after["6-1"], 3);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2's rewards: lighting a town's last level shows its big picture once, over the win card; a level lit in par keeps
// a postcard of the town as the player built it, which opens big from the win card and waits in the album under Towns.
test("Network Tycoon 2: a whole town lit shows its picture, and a perfect level keeps a postcard", {timeout: 120000}, async () => {
  const stars = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(n => [`1-${n}`, 2]));
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars, last: "1-8", tips: {guide: 1, more: 1, drag: 1, wish: 1, rebuilt: 1}})}, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("networkTycoon2"))), drawn = sel => page.waitForFunction(q => { const c = document.querySelector(q); return c && c.width > 0 && [...c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data][3] === 255; }, sel, {timeout: 15000});
  const solve = async () => { await page.evaluate(async () => { const sol = NT2.state().L.sol; for (const [n, [slot, rot, at]] of sol.entries()) { NT2.pick(slot); NT2.put(at, rot); const placed = NT2.place(); if (n < sol.length - 1) await placed; } }); await page.waitForFunction(() => NT2.party(), null, {timeout: 15000}); await page.locator("#scene").tap(); await page.waitForFunction(() => NT2.phase() === "results", null, {timeout: 8000}); };
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick" && NT2.state().L.id === "1-8", null, {timeout: 8000}); await solve();
    // The picture covers the win card. A tap brings all the lights on, then Continue goes to the card under it.
    await page.waitForSelector(".t2-scene"); await drawn(".t2-scene canvas");
    // The win card under it must not shine through: its light rays dim the whole screen, so the effects canvas stays clear at the edge.
    await page.waitForSelector(".nt-win-strip", {state: "attached"}); for (let k = 0; k < 5; k++) { await page.waitForTimeout(200); assert.equal(await page.evaluate(() => { const c = document.querySelector(".nt-juice-canvas"); return c ? c.getContext("2d").getImageData(1, Math.round(c.height * .7), 1, 1).data[3] : 0; }), 0, "no win card rays over the picture"); }
    await page.locator(".t2-scene canvas").tap(); await page.waitForSelector(".t2-scene-foot.show", {timeout: 8000}); assert.match(await page.textContent(".t2-scene-name"), /Maple Hollow\s*is all lit!/);
    await page.click(".t2-scene .go"); assert.equal(await page.locator(".t2-over").count(), 0); assert.equal(await page.textContent(".nt-wc-extra"), "Maple Hollow is all lit!");
    const after = await saved(); assert.equal(after.pics["1"], 1); assert.equal(after.cards["1-8"].m.length, await page.evaluate(() => NT2.state().L.par)); assert.deepEqual(Object.keys(after.cards), ["1-8"]);
    // The postcard on the win card opens big; the board under it is just as it was.
    await drawn(".t2-wincard canvas"); await page.click(".t2-wincard"); await drawn(".t2-bigcard canvas"); await page.click(".t2-cardview .go"); assert.equal(await page.evaluate(() => NT2.D().owned.size === NT2.D().total && NT2.state().L.id === "1-8"), true);
    // Lighting it again doesn't play the picture again.
    await page.click("#r-again"); await page.waitForFunction(() => NT2.phase() === "pick", null, {timeout: 8000}); await solve(); assert.equal(await page.locator(".t2-scene").count(), 0);
    // The album: one postcard, the town's picture to watch again, and empty frames that start their level.
    await page.click("#r-next"); await page.waitForFunction(() => NT2.phase() === "pick", null, {timeout: 8000}); await page.click("#btn-towns"); assert.match(await page.textContent("#t-album"), /1 of 48/); await page.click("#t-album"); await drawn('[data-card="1-8"] canvas'); await drawn('[data-pic="1"] canvas');
    await page.click('[data-pic="1"]'); await page.waitForSelector(".t2-scene"); await page.keyboard.press("Escape"); assert.equal(await page.locator(".t2-over").count(), 0); assert.ok(await page.isVisible("#al-back"), "Escape closes the picture, not the album");
    await page.click('[data-play="1-2"]'); await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().L.id === "1-2", null, {timeout: 8000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2's street party: lighting the last home starts it, with a guest for each home beside Mack, Pooch and the cake. A tap
// on the town skips to the results, and the next level starts without it.
test("Network Tycoon 2: the last home starts a street party that a tap can skip", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars: {"1-1": 3, "1-2": 3, "1-3": 3, "1-4": 3}, last: "1-5", tips: {guide: 1, more: 1, drag: 1, wish: 1, rebuilt: 1}})}, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick", null, {timeout: 8000}); assert.equal(await page.evaluate(() => NT2.party()), null);
    await page.evaluate(async () => { const sol = NT2.state().L.sol; for (const [n, [slot, rot, at]] of sol.entries()) { NT2.pick(slot); NT2.put(at, rot); const placed = NT2.place(); if (n < sol.length - 1) await placed; } }); // the last place() only ends with the results
    await page.waitForFunction(() => NT2.party(), null, {timeout: 15000}); assert.equal(await page.evaluate(() => NT2.phase()), "win");
    const guests = await page.evaluate(() => NT2.party().guests); assert.equal(guests.length, Math.min(6, await page.evaluate(() => NT2.D().total)) + 3); for (const u of guests) assert.equal((await page.request.get(new URL(u, page.url()).href)).status(), 200, u);
    const t0 = Date.now(); await page.locator("#scene").tap(); await page.waitForFunction(() => NT2.phase() === "results", null, {timeout: 5000}); assert.ok(Date.now() - t0 < 2000, "the tap skips the wait");
    await page.click("#r-next"); await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().L.id === "1-6", null, {timeout: 8000}); assert.equal(await page.evaluate(() => NT2.party()), null);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2's loop demo: it plays by itself before the first loop town, nothing lights until the gap closes, then Your
// turn opens the town. It shows once, can be skipped, and a replay gives back the town the player had going.
test("Network Tycoon 2: the loop demo plays once, can be skipped, and a replay keeps the town in play", {timeout: 90000}, async () => {
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars: {"3-8": 1, "4-1": 1, "4-2": 1, "4-3": 1}, last: "1-1", tips: {guide: 1, more: 1, drag: 1, rebuilt: 1}})}, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const at = id => page.waitForFunction(id => NT2.phase() === "pick" && NT2.state().L.id === id, id, {timeout: 8000}), lit = () => page.evaluate(() => [NT2.state().used, NT2.D().score]);
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick", null, {timeout: 8000}); await page.evaluate(() => NT2.start("4-1"));
    assert.equal(await page.evaluate(() => NT2.phase()), "demo"); assert.ok(await page.locator("#actions").isHidden(), "the game's own buttons wait");
    await page.waitForFunction(() => /One gap left/.test(document.getElementById("say").textContent), null, {timeout: 20000}); assert.deepEqual(await lit(), [3, 0], "an open loop lights nothing");
    await page.waitForSelector("#demo-go", {timeout: 20000}); assert.deepEqual(await lit(), [4, 2], "the closed loop lights both homes");
    await page.click("#demo-go"); await at("4-1"); assert.ok(await page.locator("#btn-place").isVisible()); await page.evaluate(() => NT2.start("4-2")); await at("4-2");
    const net = await page.evaluate(async () => { const [slot, rot, at] = NT2.state().L.sol[0]; NT2.pick(slot); NT2.put(at, rot); await NT2.place(); return NT2.state().net.slice(); });
    await fromMenu(page, "#btn-help"); await page.click("#h-demo"); await page.click("#demo-skip"); await at("4-2"); assert.deepEqual(await page.evaluate(() => NT2.state().net), net, "the town comes back as it was");
    await page.click("#btn-towns"); await page.click("#t-demo"); await page.click("#btn-towns"); await page.click('.t2-lv [data-id="4-4"]'); await at("4-4");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2 on an iPhone 15 Pro: the shared "Save across devices" control has a slot, so it never pins itself
// over the Place button; the slot shows in the Towns sheet, which scrolls down to Keep playing.
test("Network Tycoon 2: the save control sits in the Towns sheet, which scrolls to Keep playing", async () => {
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars: {"1-1": 3}, last: "1-2", tips: {guide: 1, more: 1, drag: 1}})}, {viewport: {width: 393, height: 852}, isMobile: true, hasTouch: true});
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick", null, {timeout: 8000});
    assert.equal(await page.evaluate(() => document.querySelector("[data-cloud-slot]")?.closest("#t2-sync-park") !== null), true, "the slot waits, hidden, off the board");
    await page.click("#btn-towns");
    assert.ok(await page.evaluate(() => !!document.querySelector("#panel [data-cloud-slot]")), "the Towns sheet shows the save control");
    await page.evaluate(() => document.getElementById("panel").scrollTo(0, 1e5)); await page.waitForTimeout(200);
    await page.click("#t-keep"); assert.ok(await page.locator("#sheet").isHidden(), "Keep playing is reachable and closes the sheet");
    assert.ok(await page.evaluate(() => !!document.querySelector("#t2-sync-park [data-cloud-slot]")), "the slot goes back when the sheet closes");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Network Tycoon 2: tapping the picked card again turns its piece (and the card picture), and a card can be dragged
// straight onto the town, landing where it is let go.
test("Network Tycoon 2: tap a picked card to turn it; drag a card onto the town", async () => {
  const {context, page, errors} = await open("/tycoon2/", {networkTycoon2: JSON.stringify({v: 2, stars: {}, last: null, tips: {guide: 1, more: 1, drag: 1}})}, {viewport: {width: 393, height: 852}});
  try {
    await page.waitForFunction(() => window.NT2?.phase() === "pick", null, {timeout: 8000});
    await page.evaluate(() => NT2.start("1-3")); await page.waitForFunction(() => NT2.phase() === "pick" && NT2.state().L.id === "1-3", null, {timeout: 8000});
    const [slot, rot, at] = await page.evaluate(() => NT2.state().L.sol[0]); await page.waitForTimeout(700); // the cards finish dealing in
    const card = page.locator("#cards .t2-card").nth(slot), box = await card.boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.click(cx, cy); await page.mouse.click(cx, cy);
    assert.deepEqual(await page.evaluate(() => [NT2.ghost()?.rot, /rotate\(90deg\)/.test(document.querySelectorAll("#cards .t2-card canvas")[NT2.ghost().slot].style.transform)]), [1, true], "the second tap turned the piece and its card");
    await page.evaluate(r => { NT2.ghost().rot = r; }, rot);
    const [tx, ty] = await page.evaluate(([at, rot]) => { const s = NT2.state(), cells = NT2Rules.cover(s, NT2.ghost().kind, rot, at), m = cells[Math.floor(cells.length / 2)], [x, y] = NT2.P(m % s.cols, Math.floor(m / s.cols)), r = document.getElementById("scene").getBoundingClientRect(); return [r.left + x, r.top + y]; }, [at, rot]);
    await page.mouse.move(cx, cy); await page.mouse.down();
    for (let k = 1; k <= 12; k++) await page.mouse.move(cx + (tx - cx) * k / 12, cy + (ty - cy) * k / 12);
    await page.mouse.up();
    assert.deepEqual(await page.evaluate(() => [NT2.ghost()?.at, NT2.ghost()?.valid]), [at, true], "the dragged piece lands where it was let go");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory rebuild prototype (/tinker2/): drag the ramp onto its spot, tap it to turn it the wrong way and press
// Go: the run breaks and Mack says where. Turn it back and Go: the ball lands in Pooch's bowl and the win card opens.
test("Tinker Factory (new): drag, turn, a broken run explains itself, then the machine wins", async () => {
  const {context, page, errors} = await open("/tinker2/", {"nt-coach-tinker2": "1"});
  try {
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build", null, {timeout: 8000});
    const card = await page.locator(".tk-card").first().boundingBox(), slot = await page.locator(".tk-slot").first().boundingBox();
    await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2); await page.mouse.down();
    for (let k = 1; k <= 10; k++) await page.mouse.move(card.x + card.width / 2 + (slot.x - card.x) * k / 10, card.y + card.height / 2 + (slot.y + slot.height / 2 - card.y - card.height / 2) * k / 10);
    await page.mouse.up();
    assert.deepEqual(await page.evaluate(() => Tinker2.state().place), [{type: "ramp", flip: false}], "the ramp snaps onto the spot");
    await page.locator(".tk-slot").first().click();
    await page.click("#btn-go", {force: true});
    await page.waitForFunction(() => Tinker2.state().phase === "fail", null, {timeout: 10000});
    assert.match(await page.textContent("#say"), /fell off here/);
    await page.locator(".tk-slot").first().click();
    await page.click("#btn-go", {force: true});
    await page.waitForFunction(() => Tinker2.state().phase === "win", null, {timeout: 10000});
    await page.waitForSelector("#sheet:not([hidden]) #w-next", {timeout: 5000});
    assert.equal(await page.locator(".tk-stars svg.got").count(), 3);
    assert.equal(await page.evaluate(() => dataLayer.find(e => e.event === "level_complete").nt_attempts), 2, "the win says how many tries it took");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory (new), workshop 2: a seesaw only flings its sleepy ball when the high end faces the falling ball.
test("Tinker Factory (new): the Toy Shelf seesaw flings the sleepy ball to Pooch only when it tips the right way", async () => {
  const {context, page, errors} = await open("/tinker2/?all", {"nt-coach-tinker2": "1"});
  try {
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build", null, {timeout: 8000});
    const li = await page.evaluate(() => { const i = Tinker2.levels.findIndex(L => L.id === "2-2"); Tinker2.load(i); return i; });
    assert.match(await page.textContent("#room-name"), /Toy Shelf/);
    await page.evaluate(() => { Tinker2.put(0, "seesaw", true); Tinker2.go(); });
    await page.waitForFunction(() => Tinker2.state().phase === "fail", null, {timeout: 12000});
    await page.evaluate(i => { Tinker2.load(i); Tinker2.put(0, "seesaw", false); Tinker2.go(); }, li);
    await page.waitForFunction(() => Tinker2.state().phase === "win", null, {timeout: 12000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory (new), workshop 4: a balloon floats off with its ball until a pin pops it over the bowl.
test("Tinker Factory (new): the Attic balloon floats away without a pin and drops its ball to Pooch with one", async () => {
  const {context, page, errors} = await open("/tinker2/?all", {"nt-coach-tinker2": "1"});
  try {
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build", null, {timeout: 8000});
    const li = await page.evaluate(() => { const i = Tinker2.levels.findIndex(L => L.id === "4-1"); Tinker2.load(i); Tinker2.go(); return i; });
    await page.waitForFunction(() => Tinker2.state().phase === "fail", null, {timeout: 20000});
    assert.match(await page.textContent("#say"), /floated away/);
    await page.evaluate(i => { Tinker2.load(i); Tinker2.put(0, "pin", false); Tinker2.go(); }, li);
    await page.waitForFunction(() => Tinker2.state().phase === "win", null, {timeout: 20000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory (new), workshop 5: the lid only slides open once a placed gear passes the motor's turn along.
test("Tinker Factory (new): the Workshop lid stays shut until a gear links the motor to the lid's gear", async () => {
  const {context, page, errors} = await open("/tinker2/?all", {"nt-coach-tinker2": "1"});
  try {
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build", null, {timeout: 8000});
    const li = await page.evaluate(() => { const i = Tinker2.levels.findIndex(L => L.id === "5-1"); Tinker2.load(i); Tinker2.go(); return i; });
    await page.waitForFunction(() => Tinker2.state().phase === "fail", null, {timeout: 12000});
    await page.evaluate(i => { Tinker2.load(i); Tinker2.put(0, "gear", false); Tinker2.go(); }, li);
    await page.waitForFunction(() => Tinker2.state().phase === "win", null, {timeout: 12000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory swap (Dec 2026): a player of the first Tinker gets a one-time thank-you gift on the new page, and a
// win on the new page stays counted in the wallet after a reload (clears from ids with a digit were once dropped).
test("Tinker Factory (new): old players get the thank-you biscuits once and wins stay counted", async () => {
  const {context, page, errors} = await open("/tinker2/", {"nt-coach-tinker2": "1", tinkerFactory: JSON.stringify({schemaVersion: 9, levelIndex: 2, solved: [0, 1]})});
  try {
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats") || "{}").imported?.tinkerthanks === 1, null, {timeout: 8000});
    assert.equal(await page.evaluate(() => window.NTBiscuits.balance()), 50);
    await page.evaluate(() => { Tinker2.load(0); Tinker2.put(0, "ramp", false); Tinker2.go(); });
    await page.waitForFunction(() => Tinker2.state().phase === "win", null, {timeout: 10000});
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats") || "{}").cleared?.["tinker2:1"] === 1, null, {timeout: 5000});
    await page.reload(); await page.waitForTimeout(1200);
    const w = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")));
    assert.equal(w.cleared["tinker2:1"], 1, "the clear survives the reload");
    assert.ok(w.total - w.spent >= 50 && w.total - w.spent < 100, "the gift is not paid twice");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The ball drops into Pooch's bowl, not in front of it (Dec 2026): once a win has settled, the front of the bowl looks the
// same as it did before the run.
test("Tinker Factory (new): the caught ball is behind the front of the bowl", async () => {
  const {context, page, errors} = await open("/tinker2/", {"nt-coach-tinker2": "1"});
  try {
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build", null, {timeout: 8000}); await page.waitForLoadState("networkidle");
    // The average color of the bowl's face, 28 x 28 machine units (an average, since a longer line of text can move the machine a pixel or two).
    const face = () => page.evaluate(() => { const g = Tinker2.level().goal, a = Tinker2.at(g.x - 14, g.y - 12), b = Tinker2.at(g.x + 14, g.y + 16), cv = document.elementsFromPoint(a.x, a.y).find(e => e.tagName === "CANVAS") || document.querySelector("canvas"), r = cv.getBoundingClientRect(), k = cv.width / r.width;
      const d = cv.getContext("2d").getImageData(Math.round((a.x - r.left) * k), Math.round((a.y - r.top) * k), Math.round((b.x - a.x) * k), Math.round((b.y - a.y) * k)).data, sum = [0, 0, 0]; d.forEach((v, i) => { if (i % 4 < 3) sum[i % 4] += v * 4 / d.length; }); return sum.map(Math.round); });
    const before = await face(); await page.evaluate(() => { Tinker2.put(0, "ramp"); Tinker2.go(); });
    await page.waitForFunction(() => Tinker2.state().phase === "win", null, {timeout: 10000}); await page.waitForTimeout(4000);
    const after = await face(), off = Math.max(...before.map((v, i) => Math.abs(v - after[i])));
    assert.ok(off < 12, `the bowl's face is unchanged (${before} before, ${after} after)`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Tinker Factory level workbench (/tinker2/editor.html): load a level, Check it with the real solver, Play it in the game
// (?try), win, and come back to the workbench. A test play pays no biscuits and leaves the workshop save alone.
test("Tinker Factory (new): the level workbench checks a machine and plays it in the game", async () => {
  const {context, page, errors} = await open("/tinker2/editor.html");
  try {
    await page.selectOption("#from", {label: "1-2 " + await page.evaluate(() => window.TinkerLevels[1].name)});
    await page.click("#check");
    assert.match(await page.textContent("#out"), /placements win\. Fewest parts: 1/);
    assert.match(await page.inputValue("#json"), /^\{"id":"1-2-edit"/);
    await Promise.all([page.waitForURL(/\/tinker2\/\?try$/), page.click("#play")]);
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build", null, {timeout: 8000});
    assert.equal(await page.textContent("#level-n"), "Your machine");
    await page.evaluate(() => { const L = Tinker2.level(); L.answer.forEach((a, i) => a && Tinker2.put(i, a.type, a.flip)); Tinker2.go(); });
    await page.waitForSelector("#w-bench", {timeout: 20000});
    const w = await page.evaluate(() => [localStorage.getItem("nt-treats"), localStorage.getItem("tinkerFactory2")]);
    assert.ok(!w[0] || !JSON.parse(w[0]).cleared?.["tinker2:1"], "a test play clears no level");
    assert.equal(w[1], null, "the workshop save is untouched");
    await Promise.all([page.waitForURL(/editor\.html$/), page.click("#w-bench")]);
    assert.equal(await page.inputValue("#name"), await page.evaluate(() => window.TinkerLevels[1].name));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Scroll hint (public/scroll-hint.js): on a phone the Daily Pack hides two games and the leaderboard below its pinned Play
// button. A quiet "More" pill waits just above that button, lets taps through, and goes once the player scrolls.
test("Scroll hint: Daily Pack shows a More pill above the Play button and drops it after a scroll", async () => {
  const {context, page, errors} = await open("/daily/");
  try {
    await page.waitForSelector(".nt-scroll-hint.on", {timeout: 6000});
    const [hint, play] = await page.evaluate(() => [document.querySelector(".nt-scroll-hint"), [...document.querySelectorAll("button,a")].find(b => /^Play /.test(b.textContent.trim()) && b.getBoundingClientRect().bottom > innerHeight - 140)].map(e => e && e.getBoundingClientRect().toJSON()));
    assert.ok(play, "the pinned Play button is there");
    assert.ok(hint.bottom <= play.top, "the pill rests above the Play button, not over it");
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".nt-scroll-hint")).pointerEvents), "none", "taps pass through");
    await page.mouse.wheel(0, 400);
    await page.waitForSelector(".nt-scroll-hint:not(.on)", {state: "attached", timeout: 3000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Motion (Dec 2026): games play with full motion even when the device asks for reduced motion, like most games.
// Reduce motion is the player's own choice, in a game's menu or switch, and it holds on every page.
test("Motion: full motion despite the device's setting; a game's Reduce motion switch stills every game", async () => {
  const {context, page, errors} = await open("/match/", {}, {reducedMotion: "reduce"});
  try {
    const state = () => page.evaluate(() => [document.documentElement.dataset.portfolioMotion, document.documentElement.classList.contains("pref-reduced-motion")]);
    assert.deepEqual(await state(), ["full", false], "the device's setting is not followed");
    for (const route of ["/", "/tangle/", "/starlight/", "/tycoon2/", "/tinker2/", "/daily/"]) {
      await page.goto(base + route, {waitUntil: "load"});
      assert.deepEqual(await state(), ["full", false], route + " starts in full motion");
    }
    await page.goto(base + "/rescue/", {waitUntil: "load"});
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), "on", "Rescue animates");
    await page.evaluate(() => document.querySelector("#settingsButton").click());
    await page.locator("#motionToggle").check();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), "off", "Rescue's switch stills it");
    await page.goto(base + "/tangle/", {waitUntil: "load"});
    assert.deepEqual(await state(), ["reduce", true], "and the choice holds in another game");
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("portfolio.settings.v1")).accessibility.motion), "reduce");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Home leads with who is visiting (Dec 19, for repeat visits): a first visit gets the trail and a one-time welcome guide
// that ends on the Play button; a player first seen on an earlier day gets today's Daily Pack card and button first, with
// the trail as a smaller "continue your road" button; once today's pack is done, the trail leads again with a countdown.
test("Home: first visit welcome guide, Daily Pack first on return visits, trail again once it's done", async () => {
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5);
  const today = new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York"}).format(now), visits = {"nt-visits-flow": JSON.stringify({first: day - 3, last: day - 1})};
  const ids = ["match", "tinker", "paws", "flow", "rescue", "tangle", "starlight"], pack = won => JSON.stringify({avatar: "fox", days: {[today]: Object.fromEntries(ids.slice(0, won).map(g => [g, {won: true, score: 1}]))}});
  const first = await open("/?coach");
  try {
    const {page, errors} = first;
    assert.equal(await page.getAttribute("#town", "data-lead"), "road");
    assert.equal(await page.isVisible("#day-card"), false);
    await page.waitForSelector(".ntc-card", {timeout: 15000});
    assert.match(await page.textContent(".ntc-text"), /Welcome to Mack and Pooch’s town! Every house is a game/);
    await page.click(".ntc-ok"); await page.waitForFunction(() => /New puzzles land here/.test(document.querySelector(".ntc-text").textContent));
    await page.click(".ntc-ok"); await page.waitForFunction(() => /Start here! Tap Play/.test(document.querySelector(".ntc-text").textContent));
    assert.ok(await page.evaluate(() => localStorage.getItem("nt-coach-home")), "seen once, even if Play leaves the page");
    assert.deepEqual(errors, []);
  } finally { await first.context.close(); }
  const back = await open("/", {...visits, "nt-daily-puzzle-pack-v1": pack(2)});
  try {
    const {page, errors} = back;
    assert.equal(await page.getAttribute("#town", "data-lead"), "daily");
    assert.equal(await page.isVisible("#day-card"), true);
    const [, pick] = /^\/(\w+)\/\?pack=([\d-]+)&from=home$/.exec(await page.getAttribute("#day-go", "href"));
    assert.ok(["paws", "flow", "rescue", "tangle", "starlight"].includes(pick), "one tap opens a puzzle that isn't solved yet: " + pick);
    assert.match(await page.textContent("#day-go-text"), /^Play (Pawprint|Great Flow|Critter|Twinkle|Starlight)/);
    assert.equal(await page.getAttribute("#day-pack", "href"), "/daily/?from=home");
    assert.equal(await page.textContent("#day-streak"), "🔥 1-day streak", "two solved today already count");
    assert.equal(await page.isVisible("#day-fresh"), false, "nothing the player hasn't unlocked");
    assert.equal(await page.locator("#day-houses img.is-won").count(), 2);
    assert.match(await page.textContent("#road-go-text"), /^Continue your road: Starlight Tracer$/);
    const card = await page.locator("#day-card").boundingBox(), go = await page.locator("#day-go").boundingBox(), road = await page.locator("#road-go").boundingBox();
    assert.ok(card.y + card.height <= go.y && go.y + go.height <= road.y && road.y + road.height <= 844, "card, then Play the pack, then the road: " + JSON.stringify([card, go, road]));
    assert.equal(await page.locator(".ntc-card").count(), 0, "no welcome guide for a returning player");
    assert.deepEqual(errors, []);
  } finally { await back.context.close(); }
  const done = await open("/", {...visits, "nt-daily-puzzle-pack-v1": pack(7)});
  try {
    const {page, errors} = done;
    assert.equal(await page.getAttribute("#town", "data-lead"), "done");
    assert.equal(await page.isVisible("#day-card"), false);
    assert.match(await page.textContent("#daily-open .hud-label"), /^In \d+[hm]$/, "the Daily button counts down");
    assert.match(await page.getAttribute("#daily-open", "aria-label"), /All 7 solved today!.*New puzzles in \d/);
    assert.equal(await page.textContent("#road-go-text"), "Play Starlight Tracer");
    assert.deepEqual(errors, []);
  } finally { await done.context.close(); }
});

// The Today card's other new things (Dec 25 2026): only what the player has unlocked, each opened straight from home.
test("Home: the Today card opens the Town of the Day and Wild Sky once they are unlocked, and one puzzle keeps the streak", async () => {
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5), eastern = n => new Date(Date.parse(new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York"}).format(now)) - n * 864e5).toISOString().slice(0, 10);
  const best = Object.fromEntries(Array.from({length: 91}, (_, i) => [i < 90 ? "s" + i : "wild-91", 3]));
  const {context, page, errors} = await open("/", {
    "nt-visits-flow": JSON.stringify({first: day - 3, last: day - 1}), networkTycoon2: JSON.stringify({v: 2, stars: {"1-1": 3, "1-2": 3, "1-3": 3, "1-4": 3}, tips: {loopdemo: 1}}), starlightTracer: JSON.stringify({sky: {best}}), // some days' towns have a loop, and its demo plays first until seen
    "nt-daily-puzzle-pack-v1": JSON.stringify({avatar: "fox", days: Object.fromEntries([1, 2].map(n => [eastern(n), {rescue: {won: true, score: 900}}]))})
  });
  try {
    assert.equal(await page.textContent("#day-streak"), "🔥 2-day streak");
    assert.equal(await page.textContent("#day-sub"), "One puzzle keeps your streak");
    assert.equal(await page.textContent("#day-go-text"), "Play Critter Rescue", "a game the player knows");
    assert.equal(await page.isVisible("#fresh-town"), true); assert.equal(await page.isVisible("#fresh-sky"), true);
    await page.goto(new URL(await page.getAttribute("#fresh-town", "href"), page.url()).href);
    await page.waitForFunction(() => window.NT2?.state()?.L.day);
    await page.goto(new URL("/starlight/?wild", page.url()).href);
    await page.waitForFunction(() => window.StarlightGame?.state().num === 92);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The Daily Pack's stamp page (Dec 25 2026): saved days show as stamps, and 20 in a month put a holiday piece in the closet, once.
test("Daily Pack: last month's 20 stamps give one closet piece, once, and the arrows turn the page", async () => {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York"}).format(new Date()).split("-").map(Number), last = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 8);
  const days = Object.fromEntries(Array.from({length: 20}, (_, i) => [last + String(i + 1).padStart(2, "0"), {flow: {won: true, attempts: 1, score: 900, medal: "Gold"}}]));
  const {context, page, errors} = await open("/daily/", {"nt-daily-puzzle-pack-v1": JSON.stringify({avatar: "fox", days})});
  try {
    await page.waitForSelector("#daily-month:not([hidden])");
    assert.equal(await page.locator(".dp-month-grid .is-stamped").count(), 20);
    assert.match(await page.textContent(".dp-month-prize"), /^20 of 20 stamps.+ filled! The .+ is in your closet\.$/);
    const owned = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("nt-closet")).owned));
    assert.equal((await owned()).length, 1);
    assert.equal(await page.evaluate(() => dataLayer.filter(e => e.event === "goal_reached" && /^stamps-\d+$/.test(e.nt_goal)).length), 1);
    await page.click('#daily-month [data-turn="1"]');
    await page.waitForFunction(() => /^0 of 20 stamps20 more for the/.test(document.querySelector(".dp-month-prize").textContent));
    const box = await page.locator("#daily-month").boundingBox(), grid = await page.locator(".dp-month-grid").boundingBox();
    assert.ok(grid.x >= box.x && grid.x + grid.width <= box.x + box.width, "the calendar fits its card");
    await page.evaluate(() => dispatchEvent(new Event("daily:cloud-restore"))); await page.waitForTimeout(400); // drawn again
    assert.equal((await owned()).length, 1, "given once");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Gary, Dec 22: chapter 4 asked for Critter Rescue in the Daily Pack after today's pack was already solved, and nothing could move it.
test("Home story: a Daily Pack puzzle solved earlier today counts when its chapter asks for it", async () => {
  const today = new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York"}).format(new Date()), ids = ["match", "tinker", "paws", "flow", "rescue", "tangle", "starlight"];
  const cleared = Object.fromEntries(["starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"].flatMap(g => Array.from({length: 20}, (_, i) => [g + ":" + (i + 1), 1])));
  const paid = Object.fromEntries([1, 2, 3].flatMap(n => [[n, 1], ...["starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"].map(g => [n + "-" + g, 1])]).concat(["starlight", "paws", "flow", "match", "tinker"].map(g => ["4-" + g, 1])));
  const save = won => ({"nt-visits-flow": JSON.stringify({first: 1, last: 2}), "nt-treats": JSON.stringify({v: 1, total: 100, spent: 0, cleared}), "nt-daily-puzzle-pack-v1": JSON.stringify({avatar: "mack", days: {[today]: Object.fromEntries(ids.map(g => [g, {won: g !== "rescue" || won, score: 900, attempts: 1}]))}}),
    "nt-road": JSON.stringify({v: 2, paid, at: "4-5", seen: {"4a": 1}, feats: {"4-starlight": 3, "4-paws": 2, "4-flow": 3, "4-match": 2, "4-tinker": 2}})});
  for (const won of [true, false]) {
    const {context, page, errors} = await open("/", save(won));
    try {
      await page.waitForFunction(() => document.getElementById("road-status").textContent);
      assert.match(await page.textContent("#road-status"), won ? /^1 of 6 stops done\. Next: Solve 3 Starlight puzzles without an undo/ : /^5 of 6 stops done\. Next: Solve Critter Rescue in the Daily Pack/);
      assert.match(await page.textContent("#road-go-text"), won ? /Starlight Tracer$/ : /today’s Daily Pack$/);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-road")).paid["4-rescue"] || 0), won ? 1 : 0);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// Starlight Tracer (one-line star puzzles since Dec 19 2026): play it by touch the way a player does.
const PHONE = {isMobile: true, hasTouch: true};
const slState = page => page.evaluate(() => window.StarlightGame.state());
const slSave = page => page.evaluate(() => JSON.parse(localStorage.getItem("starlightTracer")));

test("Starlight: a first visit opens on puzzle 1; drawing every line by touch solves it for 3 stars and biscuits", async () => {
  const {context, page, errors} = await open("/starlight/", {}, PHONE);
  try {
    assert.equal(await page.isVisible("#landingScreen"), false, "no menu: straight into a puzzle");
    assert.match(await page.textContent("#where"), /First Light · Puzzle 1/);
    const t = await touchpad(context, page);
    await t.drag(await solutionPoints(page));
    assert.deepEqual(await slState(page).then(s => [s.num, s.path, s.left, s.solved]), [1, 5, 0, true]);
    await page.waitForSelector("#win.show", {timeout: 3000});
    assert.equal(await page.getAttribute("#grade", "aria-label"), "3 of 3 stars");
    assert.deepEqual((await slSave(page)).sky.best, {tent: 3});
    await page.waitForSelector("#win .nt-win-strip", {timeout: 4000}); // the shared biscuit strip lands on the card
    // The board glides up so the card never covers it.
    const [board, card] = await page.evaluate(() => [document.getElementById("board"), document.getElementById("win")].map(e => e.getBoundingClientRect().toJSON()));
    await page.waitForTimeout(700);
    const moved = await page.evaluate(() => document.getElementById("board").getBoundingClientRect().bottom);
    assert.ok(moved <= card.top + 2, `board bottom ${moved} vs card top ${card.top} (was ${board.bottom})`);
    await page.click("#nextBtn");
    assert.match(await page.textContent("#where"), /Puzzle 2/);
    assert.equal((await slState(page)).solved, false);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight: a used line wobbles, Undo and Start over count, a hint shows the way, and a dead end glows Undo", async () => {
  const {context, page, errors} = await open("/starlight/", {}, PHONE);
  try {
    const t = await touchpad(context, page), star = i => page.evaluate(i => window.StarlightGame.toScreen(i), i);
    // The tent: start on the top star (3 lines), go down the middle, then try the middle line again.
    await t.drag([await star(2), await star(3), await star(2)]);
    assert.equal((await slState(page)).path, 1, "the drawn line can't be drawn twice");
    assert.match(await page.textContent("#say"), /already drawn/);
    await page.click("#undoBtn");
    assert.deepEqual(await slState(page).then(s => [s.at, s.path, s.undos]), [2, 0, 1]);
    // A hint from here is the next line of a real solution.
    await page.click("#hintBtn");
    assert.equal((await slState(page)).hints, 1);
    // A dead end: start on a corner with 2 lines and walk into the corner with nothing left.
    await page.evaluate(() => window.StarlightGame.show(1));
    await t.drag([await star(0), await star(3), await star(1), await star(2), await star(0)]);
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(() => document.getElementById("undoBtn").classList.contains("glow")), true);
    assert.match(await page.textContent("#say"), /Undo/);
    await page.click("#restartBtn");
    assert.deepEqual(await slState(page).then(s => [s.path, s.undos]), [0, 1]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight: a fast swipe across several stars connects each of them, along real lines only", async () => {
  const {context, page, errors} = await open("/starlight/", {}, PHONE);
  try {
    const t = await touchpad(context, page), pts = await solutionPoints(page);
    await t.drag(pts, {steps: 1, wait: 0}); // one big jump per line
    assert.equal((await slState(page)).solved, true);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight: an old tracing save loads, keeps its fields, carries Star Puzzles stars by picture and thanks the player once", async () => {
  const old = {theme: "Aurora", level: 40, highestLevel: 52, stars: {3: 2}, sound: true, music: false, haptics: false, keepsakes: [{text: "AMY"}], puzzles: {level: 3, stars: {1: 3, 2: 2}}};
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify(old)}, PHONE);
  try {
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats") || "{}").imported?.starlightthanks === 1, null, {timeout: 5000});
    const saved = await slSave(page);
    for (const key of Object.keys(old)) assert.deepEqual(saved[key], old[key], key + " kept for the archived game");
    assert.deepEqual(saved.sky.best, {tent: 3, kite: 2});
    assert.match(await page.textContent("#where"), /Puzzle 3/, "opens on the first unsolved puzzle");
    assert.match(await page.textContent("#say"), /new look/);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("nt-treats"))).total, 50);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  // A second visit (the save now has its sky): no second gift and no second note.
  const again = await open("/starlight/", {starlightTracer: JSON.stringify({...old, sky: {best: {tent: 3}, seen: {thanks: 1}}}), "nt-treats": JSON.stringify({v: 1, total: 50, spent: 0, cleared: {}, imported: {starlightthanks: 1}})}, PHONE);
  try {
    await again.page.waitForTimeout(1200);
    assert.equal(JSON.parse(await again.page.evaluate(() => localStorage.getItem("nt-treats"))).total, 50, "the thank-you is paid once");
    assert.doesNotMatch(await again.page.textContent("#say"), /new look/);
    assert.deepEqual(again.errors, []);
  } finally { await again.context.close(); }
  for (const bad of ["{oops", JSON.stringify([1, 2]), JSON.stringify({sky: {best: "x"}, sound: "loud"})]) {
    const b = await open("/starlight/", {starlightTracer: bad}, PHONE);
    try { assert.equal((await slState(b.page)).num, 1); assert.deepEqual(b.errors, [], bad); } finally { await b.context.close(); }
  }
});

test("Starlight: the board, settings and Your Sky have no serious accessibility issues; keys play it too", async () => {
  const {readFileSync} = await import("node:fs");
  const AXE = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify({sky: {best: {tent: 3, kite: 1}}})}, PHONE);
  const serious = async where => {
    await page.addScriptTag({content: AXE});
    const found = await page.evaluate(async () => (await axe.run(document, {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]}}))
      .violations.filter(v => v.impact === "serious" || v.impact === "critical").map(v => `${v.id} at ${v.nodes[0].target.join(" ")}`));
    assert.deepEqual(found, [], `${where}: serious accessibility issues`);
  };
  try {
    await serious("board");
    // Keyboard: Tab to a star button and press Enter to start there.
    await page.focus("#keys button:nth-child(1)"); await page.keyboard.press("Enter");
    assert.equal((await slState(page)).at, 0);
    await fromMenu(page, "#settingsBtn"); await serious("settings");
    await page.keyboard.press("Escape");
    await page.click("#skyBtn"); await serious("Your Sky");
    assert.equal(await page.locator("#skyList .sl-grid button:not([disabled])").count(), 3, "two solved and the next one open");
    await page.click("#skyList .sl-grid button:nth-child(2)");
    assert.match(await page.textContent("#where"), /Puzzle 2/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Taps through a solution star by star (a wormhole hop is a tap on the other swirl).
async function slTapSolve(context, page, upto) {
  const t = await touchpad(context, page), pts = await solutionPoints(page);
  for (const p of pts.slice(0, upto == null ? pts.length : upto)) { await t.tap(p.x, p.y); await page.waitForTimeout(60); }
  return t;
}

test("Starlight twists: bright lines take two passes, comets refuse the wrong way, and a wormhole hops once by tap", async () => {
  const seen = {thanks: 1, ch1: 1, ch2: 1, ch3: 1, ch4: 1};
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify({sky: {v: 1, best: {}, seen}})}, PHONE);
  try {
    // Bright Nebula: the gold line must be drawn twice before the puzzle is done.
    await page.evaluate(() => window.StarlightGame.show(16));
    assert.match(await page.textContent("#say"), /bright lines/i, "the first bright puzzle explains its twist");
    const bright = await page.evaluate(() => window.StarlightRules.left(window.StarlightGame.puzzle(), window.StarlightRules.fresh(window.StarlightGame.puzzle()).used));
    assert.ok(bright > (await page.evaluate(() => window.StarlightGame.puzzle().edges.length)), "bright lines count twice");
    await slTapSolve(context, page);
    assert.equal((await slState(page)).solved, true);
    // Comet Trail: from the end of a comet, its start refuses with a wobble and says why.
    await page.evaluate(() => window.StarlightGame.show(31));
    const comet = await page.evaluate(() => window.StarlightGame.puzzle().edges.find(e => e[2] === "c"));
    const tap = async i => { const p = await page.evaluate(i => window.StarlightGame.toScreen(i), i); const t = await touchpad(context, page); await t.tap(p.x, p.y); await page.waitForTimeout(80); };
    const into = await page.evaluate(c => window.StarlightGame.puzzle().edges.find(e => e !== c && (e[2] === "c" ? e[1] === c[1] : e.includes(c[1])) && !(e.includes(c[0]) && e.includes(c[1]))), comet);
    await tap(into[0] === comet[1] ? into[1] : into[0]); await tap(comet[1]); await tap(comet[0]);
    assert.match(await page.textContent("#say"), /comet only flows one way/i);
    // Wormhole Way: the hop takes the path to the other swirl, says so, and can't be used twice.
    await page.evaluate(() => window.StarlightGame.show(46));
    assert.match(await page.textContent("#say"), /swirl/i, "the first wormhole puzzle explains the hop");
    const hopAt = await page.evaluate(() => { const G = window.StarlightGame, P = G.puzzle(), R = window.StarlightRules, L = R.compile(P), s = G.solution(); return s.lines.findIndex(k => L[k].warp); });
    assert.ok(hopAt >= 0, "the solution uses the wormhole");
    await slTapSolve(context, page, hopAt + 2);
    assert.match(await page.textContent("#say"), /Whoosh/);
    const back = await page.evaluate(() => { const P = window.StarlightGame.puzzle(); return P.warps[0]; });
    const at = (await slState(page)).at; await tap(at === back[0] ? back[1] : back[0]);
    if ((await slState(page)).at === at) assert.match(await page.textContent("#say"), /only works once|already drawn/i);
    await page.evaluate(() => window.StarlightGame.show(46)); await slTapSolve(context, page);
    assert.equal((await slState(page)).solved, true);
    assert.equal(await page.locator("#keys button[aria-label*='wormhole swirl']").count(), 2);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight: with all 90 chapter puzzles solved, play opens on Wild Sky and Your Sky offers it", async () => {
  const best = {}; (await import("../public/starlight/levels.js")).default.puzzles.forEach(p => { best[p.id] = 2; }); best["wild-91"] = 3;
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify({sky: {v: 1, best, seen: {thanks: 1, ch7: 1}}})}, PHONE);
  try {
    assert.match(await page.textContent("#where"), /Wild Sky · Puzzle 92/);
    assert.notEqual(await page.evaluate(() => window.StarlightGame.puzzle().kind), "plain");
    await slTapSolve(context, page);
    await page.waitForSelector("#win.show", {timeout: 3000});
    assert.equal((await slSave(page)).sky.best["wild-92"], 3);
    await page.click("#nextBtn");
    assert.match(await page.textContent("#where"), /Wild Sky · Puzzle 93/);
    await page.click("#skyBtn");
    assert.match(await page.textContent(".sl-wild"), /Play Wild Sky \(2 solved\)/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight: a chapter finale pays its reward once, and Your Sky draws solved puzzles in one sky you can tap", async () => {
  const best = {}; (await import("../public/starlight/levels.js")).default.puzzles.slice(0, 14).forEach(p => { best[p.id] = 3; });
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify({sky: {v: 1, best, seen: {thanks: 1, ch1: 1}}})}, PHONE);
  try {
    assert.match(await page.textContent("#where"), /First Light · Puzzle 15/);
    await slTapSolve(context, page);
    await page.waitForSelector("#win.show", {timeout: 3000});
    assert.match(await page.textContent("#winText"), /Chapter complete: 30 bonus biscuits/);
    const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats") || "{}").cleared?.["starlightch:1"] === 1, null, {timeout: 3000});
    const paid = (await wallet()).total;
    assert.equal(paid, 10 + 3 * 2 + 30, "first clear, 3 new stars and the chapter reward");
    await page.waitForSelector(".sl-float", {state: "detached", timeout: 4000}).catch(() => {});
    await page.click("#againBtn"); await page.waitForTimeout(800); await slTapSolve(context, page); await page.waitForSelector("#win.show", {timeout: 3000});
    assert.doesNotMatch(await page.textContent("#winText"), /Chapter complete/, "the reward is paid once");
    await page.waitForTimeout(400);
    assert.ok((await wallet()).total - paid <= 3, "a replay pays a repeat win at most");
    // Your Sky: the map shows the solved constellations; a tap on one plays it.
    await page.click("#skyBtn");
    assert.match(await page.getAttribute("#skyMap", "aria-label"), /15 constellations shine/);
    const box = await page.locator("#skyMap").boundingBox();
    const lit = await page.evaluate(() => { const c = document.getElementById("skyMap"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 230 && d[i + 1] > 210) n++; return n; });
    assert.ok(lit > 500, "solved constellations are drawn: " + lit);
    const t = await touchpad(context, page); await t.tap(box.x + box.width * .3, box.y + 24 + box.width / 5 * .8 * .5);
    await page.waitForTimeout(300);
    assert.equal(await page.isVisible("#skySheet"), false);
    assert.match(await page.textContent("#where"), /Puzzle 2$/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight: painted art drops in by name: a chapter sky behind the board and a picture behind the solved lines", async () => {
  const {chromium} = await import("playwright");
  const shot = await (async () => { const b = await chromium.launch(), p = await b.newPage({viewport: {width: 64, height: 64}}); await p.setContent("<body style='margin:0;background:#ff00ff'></body>"); const png = await p.screenshot({type: "png"}); await b.close(); return png; })();
  const {context, page, errors} = await open("/starlight/", {}, PHONE);
  try {
    await context.route(/\/images\/starlight\/.*\.webp$/, r => r.fulfill({status: 200, contentType: "image/png", body: shot}));
    await context.addInitScript(() => { window.StarlightArtTest = {pictures: ["tent"], chapters: ["first-light"]}; });
    await page.reload(); await page.waitForSelector("#keys button"); await page.waitForTimeout(600);
    const magenta = id => page.evaluate(id => { const c = document.getElementById(id), d = c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[0] > 200 && d[1] < 80 && d[2] > 200; }, id);
    assert.match(await page.evaluate(() => getComputedStyle(document.body, "::before").backgroundImage), /sky\/first-light\.webp/, "the chapter painting fills the page behind the board");
    await slTapSolve(context, page); await page.waitForSelector("#win.show", {timeout: 3000});
    assert.ok(await magenta("art"), "the painted picture is behind the solved lines");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

const slDay = back => { const d = new Date(); d.setDate(d.getDate() - back); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

test("Starlight Wild Sky: the third Wild Sky solve of the day makes a night, pays 15 biscuits once and extends the run", async () => {
  const best = {}; (await import("../public/starlight/levels.js")).default.puzzles.forEach(p => { best[p.id] = 2; }); best["wild-91"] = 3; best["wild-92"] = 3;
  const nights = {day: slDay(0), count: 2, last: slDay(1), run: 1, best: 1};
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify({sky: {v: 1, best, seen: {thanks: 1, ch7: 1}, nights}})}, PHONE);
  try {
    assert.match(await page.textContent("#say"), /Tonight's Wild Sky: 2 of 3 · 1 night so far/);
    await slTapSolve(context, page);
    await page.waitForSelector("#win.show", {timeout: 3000});
    assert.match(await page.textContent("#winText"), /Wild night complete: 15 bonus biscuits! 2 nights in a row\./);
    assert.deepEqual((await slSave(page)).sky.nights, {day: slDay(0), count: 3, last: slDay(0), run: 2, best: 2});
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("nt-treats") || "{}").day?.night === 1, null, {timeout: 3000});
    await page.click("#skyBtn");
    assert.match(await page.textContent(".sl-night"), /Wild night complete · 2 nights in a row.*best run 2/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight hints light the next two lines, and the faint one turns bright once the first is drawn", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify({sky: {v: 1, best: {}, seen: {thanks: 1, ch1: 1}}})}, PHONE);
  try {
    await slTapSolve(context, page, 1);
    await page.click("#hintBtn");
    const [k, k2] = await page.evaluate(() => window.StarlightGame.hinted());
    assert.ok(k >= 0 && k2 >= 0 && k !== k2);
    assert.match(await page.textContent("#say"), /bright glowing line next, then the faint one/);
    const pts = await page.evaluate(k => { const G = window.StarlightGame, l = G.puzzle().edges[k], at = G.state().at; return G.toScreen(l[0] === at ? l[1] : l[0]); }, k);
    const t = await touchpad(context, page); await t.tap(pts.x, pts.y); await page.waitForTimeout(60);
    assert.deepEqual(await page.evaluate(() => window.StarlightGame.hinted()), [k2, -1]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight in the Daily Pack: one sky for the day, its own save, a Gold medal for a clean solve and a way back", async () => {
  const date = "2026-12-21";
  const {context, page, errors} = await open("/starlight/?pack=" + date, {}, PHONE);
  try {
    assert.match(await page.textContent("#where"), /Daily Pack · Easy/);
    assert.equal(await page.isVisible("#skyBtn"), false);
    const edges = JSON.stringify(await page.evaluate(() => window.StarlightGame.puzzle().edges));
    await slTapSolve(context, page);
    await page.waitForSelector("#win.show", {timeout: 3000});
    assert.equal((await page.textContent("#nextBtn")).trim(), "Daily Pack");
    assert.equal(await page.isVisible("#againBtn"), false, "one way back, no Play again");
    await page.waitForFunction(day => JSON.parse(localStorage.getItem("nt-daily-puzzle-pack-v1") || "{}").days?.[day]?.starlight?.won === true, date, {timeout: 3000});
    assert.equal((await page.evaluate(day => JSON.parse(localStorage.getItem("nt-daily-puzzle-pack-v1")).days[day].starlight.medal, date)), "Gold");
    assert.equal(await page.evaluate(() => localStorage.getItem("starlightTracer")), null, "the chapters' save is left alone");
    await page.reload(); await page.waitForSelector("#keys button");
    assert.equal(JSON.stringify(await page.evaluate(() => window.StarlightGame.puzzle().edges)), edges, "the same sky all day");
    await page.click("#nextBtn").catch(() => {});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The home story's chapter 4, Snow day (Dec 22 2026): a player who has finished chapters 1 to 3 gets the opening scene, the
// snowy town and eight fresh stops; a feat in a game counts on the spot, and the chapter book lists every goal.
const FINISHED_3 = (() => {
  const games = ["starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"], cleared = {}, paid = {1: 1, 2: 1, 3: 1};
  for (const g of games) { for (let i = 1; i <= 12; i++) cleared[g + ":" + i] = 1; for (const n of [1, 2, 3]) paid[n + "-" + g] = 1; }
  return {"nt-treats": JSON.stringify({v: 1, total: 500, spent: 0, cleared, day: {date: "", repeat: 0}, imported: {tangle: 1}}), "nt-road": JSON.stringify({v: 2, paid, at: "3-8"})};
})();
test("Road: Snow day opens with its story, dresses the town and lists its goals in the chapter book", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/?story", FINISHED_3);
  try {
    await page.waitForSelector(".sb-scene", {timeout: 20000});
    assert.equal(await page.textContent(".sb-scene h2"), "Snow day!");
    for (let i = 0; i < 3; i++) await page.click("#sb-next");
    await page.waitForSelector(".sb", {state: "detached"});
    assert.equal(await page.textContent("#road-title"), "Snow day");
    assert.match(await page.textContent("#road-status"), /^0 of 6 stops done\. Next: Solve 3 Starlight puzzles without a hint \(0 of 3\)\./);
    assert.ok(await page.evaluate(() => performance.getEntriesByType("resource").some(r => r.name.includes("/images/town/snow/backdrop-tall"))), "snowy pictures load");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total), 500, "nothing is paid twice");
    await page.click("#road-book");
    await page.waitForSelector(".sb-book");
    assert.equal(await page.locator(".sb-list li").count(), 8);
    assert.equal(await page.getAttribute(".sb-list li:nth-child(6) a", "href"), "/daily/?from=road");
    await page.click("#sb-prev");
    assert.equal(await page.textContent(".sb-book h2"), "Fireworks night");
    await page.keyboard.press("Escape");
    await page.waitForSelector(".sb", {state: "detached"});
    await page.reload(); await page.waitForTimeout(3500);
    assert.equal(await page.locator(".sb").count(), 0, "the scene plays once");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Road: a Snow day feat counts in the game, then clears its stop with a word from the neighbor", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/match/?road", FINISHED_3);
  const count = () => page.evaluate(() => JSON.parse(localStorage.getItem("nt-road")).feats?.["4-match"] || 0);
  const round = async () => {
    await page.evaluate(() => { document.querySelectorAll(".nt-stop").forEach(e => e.remove()); startGame(false); }); await page.waitForTimeout(500);
    for (const pair of await page.evaluate(() => { const f = {}; for (const c of deck.filter(c => !c.matched)) (f[c.value] ??= []).push(c.id); return Object.values(f); })) { for (const id of pair) await page.evaluate(id => document.querySelector(`.card[data-id="${id}"]`).click(), id); await page.waitForTimeout(60); }
  };
  try {
    await round();
    await page.waitForSelector(".nt-tally", {timeout: 6000});
    assert.match(await page.textContent(".nt-tally b"), /^1 of 2$/); assert.equal(await count(), 1);
    await round();
    await page.waitForSelector(".nt-stop", {timeout: 6000});
    assert.equal(await page.textContent("#nt-stop-title"), "Stop 4 cleared!");
    assert.match(await page.textContent(".nt-stop-say"), /Bea the bunny/); assert.equal(await count(), 2);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The home story's chapter 5, the Garden party (Dec 22 2026): Snow day's ending is followed by the new opening, the town turns
// to spring, and Tinker and Tangle report the tries and hints their stops ask about.
const FINISHED_4 = (() => {
  const road = JSON.parse(FINISHED_3["nt-road"]), need = {starlight: 3, paws: 2, flow: 3, match: 2, tinker: 2, rescue: 1, tangle: 2, tycoon2: 3};
  for (const [g, n] of Object.entries(need)) { road.paid["4-" + g] = 1; (road.feats ??= {})["4-" + g] = n; }
  return {...FINISHED_3, "nt-road": JSON.stringify({...road, paid: {...road.paid, 4: 1}, at: "4-8", seen: {"4a": 1, "4b": 1}})};
})();
test("Road: the Garden party opens with its story, turns the town to spring and lists fresh goals", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/?story", FINISHED_4);
  try {
    await page.waitForSelector(".sb-scene", {timeout: 30000});
    assert.equal(await page.textContent(".sb-scene h2"), "Something green");
    for (let i = 0; i < 3; i++) await page.click("#sb-next");
    await page.waitForSelector(".sb", {state: "detached"});
    assert.equal(await page.textContent("#road-title"), "Garden party");
    assert.match(await page.textContent("#road-status"), /^0 of 6 stops done\. Next: Solve 3 Starlight puzzles without an undo \(0 of 3\)\./);
    assert.ok(await page.evaluate(() => performance.getEntriesByType("resource").some(r => r.name.includes("/images/town/spring/backdrop-tall"))), "spring pictures load");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total), 500, "nothing is paid twice");
    await page.click("#road-book"); await page.waitForSelector(".sb-book");
    assert.equal(await page.getAttribute(".sb-list li:nth-child(4) a", "href"), "/daily/?from=road");
    await page.click("#sb-prev"); assert.equal(await page.textContent(".sb-book h2"), "Snow day");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Critter Rescue's trail map (Dec 2026): twelve numbered trails in each world. An old save (two wins a world) keeps its
// open worlds and starts at trail 3; a win is saved, paid and reported once, opens the next trail, and shows on the map.
test("Critter Rescue: an old save carries over to the trail map, and a win clears the trail and opens the next", {timeout: 60000}, async () => {
  const {context, page, errors} = await open("/rescue/", {"critterRescue.tutorialSeen": "yes", "critterRescue.campaignWins": JSON.stringify({moon: 2, reef: 2, autumn: 2, cloud: 2}), "nt-treats": JSON.stringify({total: 0, cleared: {"rescue:1": 1, "rescue:2": 1}})});
  try {
    assert.equal(await page.textContent("#trailChipTrail"), "Trail 3 of 12");
    assert.equal((await solveRescue(page)).won, true);
    assert.match(await page.textContent("#winWorld"), /Moonlight Meadow · Trail 3/);
    assert.match(await page.textContent("#winGold"), /Gold paw!/); assert.ok(!/gold paw/.test(await page.textContent("#winTime")));
    // The gold paw is a moment of its own: the medal stamps onto its plaque, and its burst is drawn above the win card, not behind it.
    await page.waitForSelector("#winGold.in", {timeout: 4000}); await page.waitForFunction(() => document.querySelector(".nt-juice-canvas")?.matches(":popover-open"), null, {timeout: 3000});
    assert.ok(await page.evaluate(() => document.querySelector("#winGold img").naturalWidth > 100), "the medal picture loads"); assert.equal(await page.getAttribute("#winStars", "aria-label"), "3 of 3 stars");
    const saved = await page.evaluate(() => ({trails: JSON.parse(localStorage.getItem("critterRescue.trails")), wins: JSON.parse(localStorage.getItem("critterRescue.campaignWins")), paid: Object.keys(JSON.parse(localStorage.getItem("nt-treats")).cleared), sent: dataLayer.filter(e => e.event === "level_complete").map(e => [e.nt_level, e.nt_how])}));
    assert.deepEqual([1, 2, 3].map(t => [saved.trails.done.moon[t].gold, saved.trails.done.moon[t].stars]), [[0, 2], [0, 2], [1, 3]]);
    assert.deepEqual(saved.wins, {moon: 3, reef: 2, autumn: 2, cloud: 2});
    assert.deepEqual(saved.paid, ["rescue:1", "rescue:2", "rescue:103"]);
    assert.deepEqual(saved.sent, [[103, "clean"]]);
    await page.click("#winNext");
    // The bar drops "of 12" once the biscuit count beside it needs the room; the trail number always stays.
    assert.match(await page.textContent("#trailChipTrail"), /^Trail 4( of 12)?$/);
    await page.reload();
    await page.waitForTimeout(600);
    assert.match(await page.textContent("#trailChipTrail"), /^Trail 4( of 12)?$/, "the next visit starts where this one stopped");
    await page.click("#trailButton");
    const map = () => page.evaluate(() => ({done: document.querySelectorAll(".map-stone.done").length, gold: document.querySelectorAll(".map-stone.gold").length, open: document.querySelectorAll(".map-stone:enabled").length, all: document.querySelectorAll(".map-stone").length, side: document.querySelector("#mapDialog").scrollWidth > document.querySelector("#mapDialog").clientWidth}));
    assert.deepEqual(await map(), {done: 3, gold: 1, open: 4, all: 12, side: false}); assert.equal((await page.textContent(".map-stars")).trim(), "★ 7/36"); assert.equal(await page.locator(".map-stone.gold .map-paw").count(), 1, "a gold stone wears its gold paw"); assert.equal(await page.locator(".map-paw").count(), 1);
    for (let i = 0; i < 3; i++) await page.click('[data-turn="1"]');
    assert.equal(await page.textContent("#mapTitle"), "Cloudtop Grove");
    await page.click('.map-stone[data-trail="3"]');
    assert.equal(await page.getAttribute("#board", "data-world"), "cloud");
    assert.equal(await page.locator("#board .cell").count(), 64);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// The four worlds added Dec 2026: each shows its special clues and its own painted art, and is won by following hints (the
// solver's proven-safe tiles), which clears the trail without a gold paw.
test("Critter Rescue: the new worlds' clues and paintings show, and hints solve them", {timeout: 120000}, async () => {
  for (const [world, trail, kind] of [["snow", 6, ".snowy"], ["cave", 6, ".crystal"], ["dune", 6, ".open"], ["star", 12, ".twinkle"]]) {
    const {context, page, errors} = await open("/rescue/", {"critterRescue.trails": JSON.stringify({v: 1, done: {[world]: {[trail - 1]: {best: 9, gold: 0}}}, open: [world]}), "critterRescue.play": JSON.stringify({mode: "trail", world, trail})});
    try {
      const got = await page.evaluate(async kind => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), board = $("board"), n = Math.sqrt(board.children.length);
        window.NTBiscuits = {can: () => true, spend: () => true, balance: () => 0};
        board.children[Math.floor(n / 2) * n + Math.floor(n / 2)].click();
        let seen = 0;
        for (let i = 0; i < 900 && !$("winDialog").open && !$("hazardDialog").open; i++) {
          seen = Math.max(seen, board.querySelectorAll(kind).length);
          if (!$("hintButton").disabled) { $("hintButton").click(); board.querySelector(".hinted")?.click(); }
          await wait(30);
        }
        return {seen, won: $("winDialog").open};
      }, kind);
      assert.ok(got.won, `${world} ${trail} is won by its clues`);
      assert.ok(got.seen > 0, `${world} shows its special clue`);
      const after = await page.evaluate(([world, trail]) => ({gold: JSON.parse(localStorage["critterRescue.trails"]).done[world][trail]?.gold, sent: dataLayer.filter(e => e.event === "level_complete").map(e => [e.nt_level, e.nt_how]), tile: getComputedStyle(document.documentElement).getPropertyValue("--rx-tile"), broken: [...document.querySelectorAll("img.rx")].filter(i => i.complete && !i.naturalWidth).map(i => i.src)}), [world, trail]);
      assert.deepEqual({...after, tile: after.tile.includes(`tile-${world}.webp`)}, {gold: 0, sent: [[({snow: 5, cave: 6, dune: 7, star: 8})[world] * 100 + trail, "hint"]], tile: true, broken: []});
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// The home story's chapter 6, the Starry parade (Dec 22 2026): it opens after the Garden party, and once it is finished the ending
// plays and the float rolls out of the square and along the trail.
const onRoad = (done, at, seen) => {
  const road = JSON.parse(FINISHED_4["nt-road"]), need = {5: {starlight: 3, paws: 2, flow: 3, match: 1, tinker: 2, rescue: 3, tangle: 3, tycoon2: 3}, 6: {starlight: 3, paws: 1, flow: 3, match: 2, tinker: 3, rescue: 3, tangle: 3, tycoon2: 4}, 7: {starlight: 5, paws: 3, flow: 3, match: 2, tinker: 4, rescue: 3, tangle: 1, tycoon2: 5}};
  for (const n of done) { for (const [g, k] of Object.entries(need[n])) { road.paid[n + "-" + g] = 1; road.feats[n + "-" + g] = k; } road.paid[n] = 1; }
  return {...FINISHED_4, "nt-road": JSON.stringify({...road, at, seen: Object.fromEntries(["4a", "4b", ...seen].map(k => [k, 1]))})};
};
test("Road: the Starry parade opens with Bruno's drawing and ends with the float rolling along the trail", {timeout: 90000}, async () => {
  const loaded = page => page.evaluate(() => performance.getEntriesByType("resource").map(r => r.name).filter(n => n.includes("/images/town/parade/")).map(n => n.split("/").pop().replace(/\?.*/, "")));
  const start = await open("/?story", onRoad([5], "5-8", ["5a", "5b"]));
  try {
    const {page} = start; await page.waitForSelector(".sb-scene", {timeout: 30000});
    assert.equal(await page.textContent(".sb-scene h2"), "Bruno’s float");
    for (let i = 0; i < 3; i++) await page.click("#sb-next");
    await page.waitForSelector(".sb", {state: "detached"});
    assert.equal(await page.textContent("#road-title"), "Starry parade");
    assert.match(await page.textContent("#road-status"), /^0 of 6 stops done\. Next: Solve 3 Starlight puzzles with no hint and no undo \(0 of 3\)\./);
    assert.ok((await loaded(page)).some(n => n.startsWith("backdrop-tall")), "the starry town loads");
    assert.deepEqual(start.errors, []);
  } finally { await start.context.close(); }
  const end = await open("/?story", onRoad([5, 6], "6-8", ["5a", "5b", "6a"]));
  try {
    const {page} = end; await page.waitForSelector(".sb-scene", {timeout: 30000});
    assert.equal(await page.textContent(".sb-scene h2"), "It rolls!");
    for (let i = 0; i < 3; i++) await page.click("#sb-next");
    // The Grand Festival opens straight after, and the float is on the move with Pip on board.
    await page.waitForFunction(() => document.querySelector(".sb-scene h2")?.textContent === "Today’s the day", null, {timeout: 15000});
    assert.match(await page.textContent("#road-kicker"), /Chapter 7/);
    await page.waitForFunction(() => ["/parade/float-8", "/festival/pip-cheer"].every(f => performance.getEntriesByType("resource").some(r => r.name.includes(f))), null, {timeout: 15000});
    assert.deepEqual(end.errors, []);
  } finally { await end.context.close(); }
});

// The home story's chapter 7, the Grand Festival (Dec 22 2026), the town's finale: the ending plays, the marshal collars are given once and
// worn, dressed pups keep their size on the story pages, and the harbor train takes the player on to chapter 8. The train button goes back.
const saved = async save => { const o = await open("/"); await o.page.evaluate(save => { for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v); }, save); return o; }; // saved by hand: open() would put the save back on every page
test("Road: the Grand Festival ends with the marshal collars and a train ride to the harbor, and the train goes back", {timeout: 90000}, async () => {
  const {context, page, errors} = await saved(onRoad([5, 6, 7], "7-7", ["5a", "5b", "6a", "6b", "7a"])), place = p => page.waitForFunction(p => document.getElementById("town")?.dataset.place === p, p, {timeout: 20000});
  try {
    await page.goto(new URL("/?story", page.url()).href); await page.waitForSelector(".sb-scene", {timeout: 30000});
    assert.equal(await page.textContent(".sb-scene h2"), "The Grand Festival");
    const closet = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-closet")));
    assert.deepEqual(closet.wear, {mack: "collar-marshal", pooch: "collar-marshal-ruby"});
    await page.waitForSelector(".sb-cast .nt-dress-piece"); await page.waitForTimeout(900);
    for (const b of await page.locator(".sb-cast .nt-dress").all()) { const r = await b.boundingBox(); assert.ok(r.width > 120 && r.height > 120, "a dressed pup keeps its size"); }
    for (const title of ["Town Hero", "Marshals of the festival", "A whistle in the night", "Two empty seats"]) { await page.click("#sb-next"); assert.equal(await page.textContent(".sb-scene h2"), title); }
    await page.click("#sb-next"); await page.waitForSelector(".nt-ride"); await place("harbor");
    for (const title of ["Next stop, the harbor", "Home, somewhere", "The harbor master", "One house at a time"]) { await page.waitForFunction(t => document.querySelector(".sb-scene h2")?.textContent === t, title, {timeout: 15000}); await page.click("#sb-next"); }
    await page.waitForSelector(".sb", {state: "detached"}); assert.match(await page.textContent("#road-status"), /^0 of 6 stops done/); assert.equal(await page.textContent("#road-title"), "Fog on the water");
    // Back to the home town: its festival, the medal's page in the book, and the neighbor who asks for today's favor.
    await page.click("#town-train"); await page.waitForURL(/visit=town/); await place("town");
    assert.match(await page.textContent("#road-kicker"), /Chapter 7 · complete/);
    assert.equal(await page.locator(".town-door.is-asking .town-ask img").count(), 1); assert.match(await page.textContent("#road-status"), /^\w+ the \w+: “.+” /); assert.equal(await page.isVisible("#road-go"), true);
    await page.click("#road-book"); await page.waitForSelector(".sb-book"); await page.click("#sb-prev"); await page.waitForSelector(".sb-book .sb-medal"); await page.keyboard.press("Escape");
    // Taken off, a collar stays off on the next visit: the prize is given once. The train goes on to the harbor again.
    await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("nt-closet")); c.wear.mack = ""; localStorage.setItem("nt-closet", JSON.stringify(c)); });
    await page.waitForSelector(".sb", {state: "detached"}); await page.click("#town-train"); await page.waitForURL(u => !u.search); await place("harbor"); await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-closet")).wear.mack), "");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Pip's harbor (Dec 22 2026): the last stop of each chapter plays its ending and opens the next; after the last one the book says more is coming. The harbor's own neighbors live in its houses.
test("Road: the harbor's fog lifts, its lighthouse shines, its market opens, its whale, ship and regatta follow, and its book page names its own neighbors", {timeout: 240000}, async () => {
  const {CHAPTERS} = await import("../public/road.js"), base = onRoad([5, 6, 7], "7-8", ["5a", "5b", "6a", "6b", "7a", "7b", "8a"]);
  const harbor = (n, seen) => { const road = JSON.parse(base["nt-road"]); for (const c of CHAPTERS.filter(c => c.n > 7 && c.n <= n)) for (const [i, s] of c.stops.entries()) { road.feats[c.n + "-" + s.game] = s.need; if (c.n < n || i < 7) road.paid[c.n + "-" + s.game] = 1; } for (let c = 8; c < n; c++) road.paid[c] = 1; road.at = n + "-7"; for (const k of seen) road.seen[k] = 1; return {...base, "nt-road": JSON.stringify(road)}; };
  for (const [n, seen, titles] of [[8, [], ["There’s the sea!", "An empty bay", "Put a light on", "Lanterns on the pier", "Everybody helps", "Eight boats to bring home"]], [9, ["8b", "9a"], ["All eight home", "What the captain saw", "Nobody says anything", "Behind the last fog", "Somebody’s home", "The night it went out", "Nobody’s cross"]],
    [10, ["8b", "9a", "9b", "10a"], ["Ready when you are", "Click", "Somebody saw it", "Open for business", "And chips?", "Eight stalls to open"]], [11, ["8b", "9a", "9b", "10a", "10b", "11a"], ["Ring it!", "The last of the chips", "Under the pier", "The humming", "What Tilda knows", "Plant a garden"]],
    [12, ["8b", "9a", "9b", "10a", "10b", "11a", "11b", "12a"], ["Oh. Hello.", "Melody’s song", "It helped", "In the shed", "What’s she called?", "All paws on deck"]], [13, ["8b", "9a", "9b", "10a", "10b", "11a", "11b", "12a", "12b", "13a"], ["Nobody eat the front", "Down to the water", "One more thing", "The Lantern Regatta", "A light for every boat", "Build the finish line"]],
    [14, ["8b", "9a", "9b", "10a", "10b", "11a", "11b", "12a", "12b", "13a", "13b", "14a"], ["And they’re off!", "Harbor Hero", "Captains", "Wait. Look up there.", "Somebody’s home", "End of the line", "Oh! Visitors!", "Eleven winters", "Somebody came", "Two ways up"]]]) {
    const last = n === 14; // the harbor's last: the train goes on to the mountain
    const {context, page, errors} = await saved(harbor(n, seen));
    try {
      await page.goto(new URL("/?story", page.url()).href);
      for (const title of titles) { await page.waitForFunction(t => document.querySelector(".sb:not(.is-out) h2")?.textContent === t, title, {timeout: 25000}); await page.click(".sb:not(.is-out) #sb-next"); }
      await page.waitForSelector(".sb", {state: "detached"}); assert.equal(await page.getAttribute("#town", "data-place"), last ? "mountain" : "harbor"); assert.equal(await page.evaluate(n => JSON.parse(localStorage.getItem("nt-road")).paid[n], n), 1);
      assert.match(await page.textContent("#road-kicker"), new RegExp("Chapter " + (n + 1) + "$")); assert.match(await page.textContent("#road-status"), /^0 of 6 stops done/);
      await page.click("#road-book"); await page.waitForSelector(".sb-book"); if (last) await page.click("#sb-prev"); const book = await page.textContent(".sb-book"); assert.match(book, last ? /It’s much easier to explain with a harbor/ : /Nell the seal/); if (last) assert.equal(await page.locator('.sb-book .sb-medal[alt="Your Harbor Hero medal"]').count(), 1); assert.equal(await page.locator('.sb-book img[src*="/harbor/pals/"]').count(), 8);
      assert.ok(await page.evaluate(d => performance.getEntriesByType("resource").some(r => r.name.includes(d + "/backdrop-tall")), last ? "/mountain" : "/harbor"), "the place is drawn");
      // The captain's hats are given once, sit on both pups in the story, and one that is taken off stays off.
      if (last) {
        const closet = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-closet"))); assert.equal(closet.wear["mack-hat"], "hat-captain"); assert.equal(closet.wear["pooch-hat"], "hat-captain-ruby"); assert.equal(await page.locator(".sb-cast .nt-dress-hat").count(), 2);
        await page.keyboard.press("Escape"); await page.waitForSelector(".sb", {state: "detached"}); await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("nt-closet")); delete c.wear["mack-hat"]; localStorage.setItem("nt-closet", JSON.stringify(c)); });
        await page.reload(); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-closet")).wear["mack-hat"]), undefined);
      }
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// Daily favors (Dec 2026): with the story done, one neighbor a day looks out over their house and asks; one good win in their game
// brings a thank you there, and the map pays 25 biscuits once.
test("Road: a daily favor is asked on the map, thanked in the game and paid once", {timeout: 60000}, async () => {
  // The harbor and the mountain are finished here too, so each win can only move the favor.
  const {CHAPTERS} = await import("../public/road.js"), save = onRoad([5, 6, 7], CHAPTERS.length + "-8", ["5a", "5b", "6a", "6b", "7a", "7b", ...CHAPTERS.slice(7).map(c => c.n).flatMap(n => [n + "a", n + "b"])]), road = JSON.parse(save["nt-road"]);
  for (const c of CHAPTERS.slice(7)) { for (const x of c.stops) { road.feats[c.n + "-" + x.game] = x.need; road.paid[c.n + "-" + x.game] = 1; } road.paid[c.n] = 1; }
  const {context, page, errors} = await saved({...save, "nt-road": JSON.stringify(road)});
  try {
    await page.goto(new URL("/?visit=town", page.url()).href);
    await page.waitForSelector(".town-door.is-asking", {timeout: 20000}); const game = await page.getAttribute(".town-door.is-asking", "data-game"), href = await page.getAttribute("#road-go", "href");
    assert.equal(href, "/" + (game === "tinker" ? "tinker2" : game) + "/");
    await page.goto(new URL(href + "?road", page.url()).href); await page.waitForTimeout(1500);
    await page.evaluate(clean => { for (let i = 0; i < 2; i++) window.ntTrack("level_complete", {level: 1, how: clean ? "clean" : "solo", moves: 0, hearts: 3, stars: 3, seconds: 20, run: 9, attempts: 1, paws: 3, kind: "par"}); }, ["starlight", "rescue"].includes(game));
    await page.waitForSelector(".nt-tally img.who", {timeout: 8000}); const before = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total);
    await page.goto(new URL("/?visit=town", page.url()).href); await page.waitForFunction(() => /^Favor done, Town Hero! That makes 1\./.test(document.querySelector("#road-status").textContent), null, {timeout: 10000});
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total), before + 25);
    await page.reload(); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total), before + 25, "paid once");
    assert.equal(await page.locator(".town-door.is-asking").count(), 0); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Kettle Peak (Dec 2026): every stop but the Daily Pack's has a gentle and a steep way. A win counts toward both; the steep one pays 25. Each chapter's ending opens the next, and the train now has three stops.
const onPeak = async (n, done, extra = {}) => { const {CHAPTERS} = await import("../public/road.js"), base = onRoad([5, 6, 7], n + "-" + done, ["5a", "5b", "6a", "6b", "7a", "7b", ...CHAPTERS.slice(7).map(c => c.n).filter(c => c <= n).flatMap(c => c < n ? [c + "a", c + "b"] : [c + "a"])]), road = JSON.parse(base["nt-road"]);
  for (const c of CHAPTERS.filter(c => c.n > 7 && c.n <= n)) for (const [i, s] of c.stops.entries()) if (c.n < n || i < done + (extra.ready || 0)) { road.feats[c.n + "-" + s.game] = s.need; if (c.n < n || i < done) road.paid[c.n + "-" + s.game] = 1; } for (let c = 8; c < n; c++) road.paid[c] = 1; return {...base, "nt-road": JSON.stringify(road)}; };
test("Road: the steep path is counted beside the gentle one, clears the stop first and pays 25", {timeout: 60000}, async () => {
  // Today's favor is already done here: on the days it is a Starlight one, the first win would show its thank-you instead.
  const {favorDay} = await import("../public/favors.js"), save = await onPeak(15, 0); save["nt-road"] = JSON.stringify({...JSON.parse(save["nt-road"]), favor: {day: favorDay(), count: 1, done: 1, owed: 0}});
  const {context, page, errors} = await saved(save);
  try {
    await page.goto(new URL("/", page.url()).href); await page.waitForFunction(() => document.getElementById("town")?.dataset.place === "mountain", null, {timeout: 20000});
    assert.match(await page.textContent("#road-status"), /^0 of 6 stops done\. Next: Solve any 4 Starlight puzzles \(0 of 4\), or the steep path: solve 2 with no hint and no undo \(0 of 2\)\.$/);
    await page.waitForSelector('.town-door[data-game="starlight"][aria-label*="steep path"]'); const before = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total);
    await page.goto(new URL("/starlight/?road", page.url()).href); await page.waitForTimeout(1500); const win = how => page.evaluate(how => window.ntTrack("level_complete", {level: 1, how, moves: 0, seconds: 20}), how);
    await win("clean"); await page.waitForSelector(".nt-tally", {timeout: 8000}); assert.match(await page.textContent(".nt-tally span"), /^Steep path: 1 of 2.*Gentle path: 1 of 4$/); await page.waitForSelector(".nt-tally", {state: "detached"});
    await win("hint"); await page.waitForSelector(".nt-tally", {timeout: 8000}); assert.match(await page.textContent(".nt-tally span"), /^2 of 4.*Steep path: 1 of 2$/);
    await win("clean"); await page.waitForSelector(".nt-stop-steep", {timeout: 8000}); assert.match(await page.textContent(".nt-stop-note"), /^\+25 biscuits/); assert.match(await page.textContent(".nt-stop-say"), /Suki the snow leopard/);
    const treats = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total); await page.goto(new URL("/", page.url()).href); await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total), treats + 25); assert.ok(treats >= before);
    await page.click("#road-book"); await page.waitForSelector(".sb-book"); assert.equal(await page.locator(".sb-book .sb-steep").count(), 6, "the cleared stop and the Daily Pack stop show one way"); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
test("Road: the mountain village wakes, its cable car runs, Ember wakes up too, the sleds race, the summit is lit, and the train has three stops", {timeout: 300000}, async () => {
  for (const [n, titles] of [[15, ["Good morning, everybody", "Eleven years of tea", "What happened up there?", "A bit eaten", "The bolts", "Going up"]], [16, ["It’s turning!", "All aboard", "What the car can see", "Did you hear that?", "Skates on!", "It needs something", "Eight pieces of ice"]],
    [17, ["Round and round", "Shh. Listen.", "Down there", "Who’s this?", "Achoo", "Kiki’s idea", "One patch at a time"]], [18, ["One eye opens", "So that’s why", "Up, up, up", "The key", "First prize", "Visitors!", "Eight sleds"]],
    [19, ["Ready, steady", "Downhill all the way", "And the winner is", "The top of the mountain", "Click", "Oh dear", "Everybody carry something"]], [20, ["It’s ready", "Then we’ll light it again", "Whoosh", "Look! Down there!", "One more thing to do", "The great tree", "Everybody’s here", "The last stops"]],
    [21, ["The star", "A very long table", "Mountain Hero", "Kiki has been busy", "Three lights"]]]) {
    const {CHAPTERS} = await import("../public/road.js"), last = n === CHAPTERS.length, {context, page, errors} = await saved(await onPeak(n, 7, {ready: 1}));
    try {
      await page.goto(new URL("/?story", page.url()).href);
      for (const title of titles) { await page.waitForFunction(t => document.querySelector(".sb:not(.is-out) h2")?.textContent === t, title, {timeout: 25000}); await page.click(".sb:not(.is-out) #sb-next"); }
      await page.waitForSelector(".sb", {state: "detached"}); assert.match(await page.textContent("#road-kicker"), last ? new RegExp("Chapter " + n + " · complete") : new RegExp("Chapter " + (n + 1) + "$"));
      await page.click("#road-book"); await page.waitForSelector(".sb-book"); assert.match(await page.textContent(".sb-book"), last ? /Mountain Hero|The end, for now/ : /Rolf the mountain goat/); await page.keyboard.press("Escape"); await page.waitForSelector(".sb", {state: "detached"});
      if (last) {
        assert.deepEqual(await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("nt-closet")); return [c.wear["mack-hat"], c.wear["pooch-hat"]]; }), ["hat-bobble", "hat-bobble-ruby"]);
        await page.click("#town-train"); await page.waitForSelector(".nt-stops[open]"); assert.deepEqual(await page.locator(".nt-stops a span").allTextContents(), ["The home town", "The harbor"]);
        await page.click('.nt-stops a[data-place="harbor"]'); await page.waitForURL(/visit=harbor/); await page.waitForFunction(() => document.getElementById("town")?.dataset.place === "harbor"); assert.match(await page.textContent("#road-kicker"), /Chapter 14 · complete/);
        await page.click("#town-train"); await page.waitForSelector(".nt-stops[open]"); await page.click('.nt-stops a[data-place="mountain"]'); await page.waitForURL(u => !u.search); await page.waitForFunction(() => document.getElementById("town")?.dataset.place === "mountain");
      }
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

// The garden that remembers: pairs plant flowers that are still there on the next visit, petals run out, vines hold, pictures that belong together match and
// the breeze swaps two cards. An older player finds a flower for every pair they had already found.
test("Match Garden: pairs plant a garden that stays, and each twist plays by its rules", {timeout: 90000}, async () => {
  const {context, page, errors} = await open("/match/", {"nt-coach-match": "1"}, {isMobile: true, hasTouch: true, viewport: {width: 393, height: 659}});
  const go = async n => { await page.evaluate(n => { closeModal(); setScreen("game"); level = n; newRound(); return level; }, n); await page.waitForTimeout(900); }, tap = id => page.locator(`.card[data-id="${id}"]`).tap(), free = () => page.waitForFunction(() => !locked);
  const two = match => page.evaluate(match => { const o = deck.filter(c => !c.matched && !c.vine); for (const c of o) { const m = o.find(d => d !== c && (d.pair === c.pair) === match); if (m) return [c.id, m.id]; } }, match);
  const flowers = () => page.evaluate(() => JSON.parse(localStorage.getItem("matchGarden")).garden.f.length), order = () => page.evaluate(() => deck.map(c => c.id));
  try {
    await page.waitForFunction(() => scene); await go(1); assert.equal(await page.locator("#helperMore").isVisible(), false, "a calm level sells no petals");
    for (let k = 0; k < 8; k++) for (const id of await two(true)) await tap(id);
    await page.locator("#modal.nt-wc").waitFor({timeout: 8000}); assert.match(await page.textContent(".nt-wc-line"), /^8 new flowers/); assert.equal(await flowers(), 8);
    await page.reload({waitUntil: "load"}); await page.evaluate(() => goHome()); assert.match(await page.textContent("#gardenLine"), /^8 of 77/); assert.equal(await flowers(), 8);
    await go(2); const pair = await two(true); for (const id of pair) await tap(id); assert.equal(await page.evaluate(() => matches), 1); assert.match(await page.textContent("#toast"), /^The .+ and .+!$/);
    await go(4); const was = await order(), astray = await two(false); for (let k = 0; k < 3; k++) { assert.deepEqual(await order(), was, "calm air until the third miss"); for (const id of astray) await tap(id); await free(); } const now = await order(); assert.equal(now.filter((id, i) => id !== was[i]).length, 2); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#board .card")].map(e => Number(e.dataset.id))), now, "the cards on screen are where the rules say");
    await go(6); const held = await page.evaluate(() => deck.find(c => c.vine).id); await tap(held); assert.match(await page.textContent("#toast"), /vines hold/); assert.equal(await page.locator(".card.flipped:not(.wildflower)").count(), 0);
    await go(3); const miss = await two(false), petals = await page.evaluate(() => petalsLeft()); for (const id of miss) await tap(id); await free(); assert.equal(await page.evaluate(() => petalsLeft()), petals, "a first look is free");
    for (let k = 0; k < petals; k++) { for (const id of miss) await tap(id); if (k < petals - 1) await free(); }
    // The last petal: Pooch brings more, free once, and the same board goes on; the next time they cost biscuits, and with none the level is missed.
    const more = page.locator("#modal.nt-wc .nt-candy.green"), board = await order(); await more.waitFor({timeout: 8000}); assert.match(await page.textContent("#winTitle"), /last petal/); assert.equal((await more.textContent()).trim(), "Keep going"); await page.locator("#modalCover").tap({position: {x: 5, y: 100}}); assert.ok(await more.isVisible(), "a tap beside the card doesn't answer it");
    await more.tap(); await free(); const extra = await page.evaluate(() => petalsLeft()); assert.equal(extra, Math.round(petals / 2)); assert.deepEqual(await order(), board); await page.evaluate(() => { const w = JSON.parse(localStorage.getItem("nt-treats") || "{\"total\":0}"); w.spent = w.total; localStorage.setItem("nt-treats", JSON.stringify(w)); });
    for (let k = 0; k < extra; k++) { for (const id of miss) await tap(id); if (k < extra - 1) await free(); }
    await page.locator("#modal.nt-wc.oops").waitFor({timeout: 8000}); assert.match(await page.textContent("#winTitle"), /last petal/); assert.equal(await flowers(), 9, "a lost level keeps its flowers");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  const old = await open("/match/", {matchGarden: JSON.stringify({completed: 3, roundNumber: 4})}); try { await old.page.evaluate(() => goHome()); assert.match(await old.page.textContent("#gardenLine"), /^26 of 77/); } finally { await old.context.close(); }
});

// Tinker Factory's Build your own: pieces come out of the box and move by finger and by key, a machine that works makes a link, and the friend who opens it
// gets the parts back in the box. Nothing is paid or counted, and a broken link opens the game with a word about it.
test("Tinker Factory: build a machine, share it by link and solve it as a friend", {timeout: 90000}, async () => {
  const {context, page, errors} = await open("/tinker2/", {}, {isMobile: true, hasTouch: true, viewport: {width: 393, height: 659}});
  const machine = () => page.evaluate(() => window.TinkerBuild.machine()), at = (x, y) => page.evaluate(([x, y]) => window.Tinker2.at(x, y), [x, y]);
  const drag = async (from, to) => { const a = await at(...from), b = await at(...to); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, {steps: 4}); await page.mouse.move(b.x, b.y, {steps: 3}); await page.mouse.up(); };
  try {
    await page.evaluate(() => document.querySelector("#btn-levels").click()); await page.locator("#lv-build").tap(); await page.waitForFunction(() => window.TinkerBuild);
    await page.locator('.mk-card[data-kind="ramp"]').tap(); let m = await machine(); assert.equal(m.parts.length, 1); await drag([m.parts[0].x, m.parts[0].y], [310, 470]); m = await machine(); assert.ok(Math.hypot(m.parts[0].x - 310, m.parts[0].y - 470) < 15, JSON.stringify(m.parts));
    const grip = page.locator('.mk-grip[aria-label^="Ramp"]'); await grip.focus(); await page.keyboard.press("ArrowRight"); assert.equal((await machine()).parts[0].x, m.parts[0].x + 10); await page.locator("#btn-hint").tap(); assert.deepEqual(await machine(), m, "Undo");
    await grip.tap(); assert.equal((await machine()).parts[0].flip, true, "a tap turns it"); await grip.tap();
    await page.locator('.mk-card[data-kind="seg"]').tap(); assert.equal((await machine()).segs.length, 2); const s = (await machine()).segs[1]; await drag([(s[0] + s[2]) / 2, (s[1] + s[3]) / 2], [300, 960]); assert.equal((await machine()).segs.length, 1, "dropped on the box, it is put away");
    await page.evaluate(() => { const m = window.TinkerBuild.machine(); m.goal = {x: 520, y: 790}; m.segs.push([570, 520, 570, 800]); m.parts[0] = {type: "ramp", flip: false, x: 310, y: 470}; window.TinkerBuild.set(m); });
    await page.locator("#btn-go").tap(); await page.locator("#w-share").waitFor({timeout: 25000}); const extra = await page.locator("#w-share").getAttribute("data-nt-share-extra"); assert.match(extra, /^m=1_[\d._-]+$/);
    await page.evaluate(() => { window.shared = null; Object.defineProperty(navigator, "share", {value: async d => { window.shared = d; }, configurable: true}); }); await page.locator("#w-share").tap(); await page.waitForFunction(() => window.shared); assert.ok((await page.evaluate(() => window.shared.url)).includes("/tinker2/?") && (await page.evaluate(() => window.shared.url)).includes(extra));
    await page.reload({waitUntil: "load"}); await page.waitForFunction(() => window.TinkerBuild); assert.equal((await machine()).parts.length, 1, "the wall is kept for next time");
    await page.goto(base + "/tinker2/?" + extra, {waitUntil: "load"}); assert.equal(await page.textContent("#level-name"), "Put the parts back"); assert.deepEqual((await page.evaluate(() => window.Tinker2.state())).place, [null]);
    await page.evaluate(() => { window.Tinker2.put(0, "ramp"); window.Tinker2.go(); }); await page.locator("#w-build").waitFor({timeout: 25000}); assert.equal(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("nt-treats") || "{}").cleared || {}).length), 0, "a friend's machine pays nothing");
    await page.goto(base + "/tinker2/?m=1_9", {waitUntil: "load"}); assert.match(await page.textContent("#say"), /link is broken/); assert.equal(await page.evaluate(() => window.Tinker2.levels.length), 48);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Two pups, one maze (Dec 2026): the fence stays shut until a pup waits on its pad, Swap (button, E or a tap on the pup) changes who runs, and the maze is won as a pair.
test("Pawprint Pursuit: one pup holds the pad, the other runs through the fence and wins", {timeout: 60000}, async () => {
  const width = 13, height = 15, grid = Array.from({length: height}, (_, y) => Array.from({length: width}, (_, x) => (y === 1 && x > 0 && x < 12) || (x === 11 && y < 4 && y > 0) || (y === 13 && x === 1) ? 0 : 1));
  const savedRun = {version: 2, level: 8, width, height, start: {x: 1, y: 1}, grid, player: {x: 1, y: 1}, exit: {x: 11, y: 3}, cats: [{x: 1, y: 13, id: 0, role: "chaser", name: "Kitty", home: {x: 1, y: 13}, lastX: 1, lastY: 13, stunnedRemaining: 6e5, nextMoveDelay: 6e5}], items: [["10,1", "treat"], ["7,1", "treat"]], objective: "treats", required: 2, collected: 0, lives: 3, parMs: 60000, gates: [], houses: [], hasKey: true, duo: {mate: {x: 2, y: 1}, pads: [{x: 4, y: 1, gate: {x: 9, y: 1}, cells: ["10,1"]}], lead: true, held: []}};
  const {context, page, errors} = await open("/paws/", {pawprintPursuit: JSON.stringify({level: 8, best: 7, dog: "tan", savedRun})}, {viewport: {width: 393, height: 659}, isMobile: true, hasTouch: true});
  const run = async (key, n) => { for (let i = 0; i < n; i++) { await page.keyboard.press(key); await page.waitForTimeout(170); } }, at = () => page.evaluate(() => ["dog", "waiting"].map(k => { const m = document.querySelector("#maze"), a = [...m.querySelectorAll(".actor.dog")].find(n => n.classList.contains("waiting") === (k === "waiting")), t = m.querySelector(".tile"); return Math.round(new DOMMatrix(a.style.transform).m41 / t.offsetWidth); }));
  try {
    const go = page.locator("#continue-button"); if (await go.isVisible()) await go.click(); await page.locator("#swap-button").waitFor(); assert.deepEqual(await at(), [1, 2]);
    await run("ArrowRight", 9); assert.equal((await at())[0], 8, "the fence is shut"); assert.match(await page.textContent("#status-message"), /paw pad/);
    await run("ArrowLeft", 4); assert.equal(await page.locator(".tile.pen.open").count(), 1); assert.match(await page.textContent("#status-message"), /Pooch holds the fence open/);
    await page.locator("#swap-button").tap(); assert.deepEqual(await at(), [2, 4]); assert.match(await page.textContent("#status-message"), /Mack/);
    await page.keyboard.press("e"); assert.deepEqual(await at(), [4, 2]); const pup = await page.locator(".actor.dog.waiting").boundingBox(); await page.touchscreen.tap(pup.x + pup.width / 2, pup.y + pup.height / 2); assert.deepEqual(await at(), [2, 4], "a tap on the waiting pup swaps too");
    await run("ArrowRight", 9); await run("ArrowDown", 2); await page.locator("#result-dialog.won").waitFor({timeout: 20000}); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Refinement campaign, Phase 4: in dark mode Network Tycoon 2 is played at dusk, under the evening painting, and a home
// with its lights off looks much darker than one that is lit.
test("Network Tycoon 2 is played at dusk in dark mode, and lit homes stand out", {timeout: 90000}, async () => {
  const look = async mode => {
    const {context, page, errors} = await open("/tycoon2/", {"networkTycoon2": JSON.stringify({v: 2, stars: {"1-1": 3, "1-2": 3}, last: "1-3", tips: {guide: 1, more: 1, drag: 1, wish: 1}})}, {colorScheme: mode});
    await page.waitForFunction(() => window.NT2?.state()?.L.id === "1-3");
    const backdrops = () => page.evaluate(() => performance.getEntriesByType("resource").map(r => r.name).filter(n => /bg-maple-hollow/.test(n)).map(n => /dusk/.test(n) ? "dusk" : "day"));
    await page.waitForFunction(() => performance.getEntriesByType("resource").some(r => /bg-maple-hollow/.test(r.name))); await page.waitForTimeout(1200);
    // How bright the front of each home is: before any light is on, then for the homes the first piece lights.
    const walls = () => page.evaluate(() => { const N = window.NT2, w = N.state().cols, c = document.getElementById("scene"), r = c.width / c.getBoundingClientRect().width; return N.state().tiles.map((t, i) => { if (!/[HSh]/.test(t)) return null; const [x, y, k] = N.P(i % w, Math.floor(i / w)), d = c.getContext("2d").getImageData((x - k * .25) * r, (y - k * .2) * r, k * .5 * r, k * .45 * r).data; let sum = 0; for (let j = 0; j < d.length; j += 4) sum += d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11; return sum / (d.length / 4); }); });
    const before = await walls(), lit = await page.evaluate(async () => { const N = window.NT2; for (const [slot, rot, at] of N.state().L.sol) { if (N.D().score) break; N.pick(slot); N.put(at, rot); N.place(); await new Promise(r => setTimeout(r, 2600)); } return [...N.D().owned.keys()]; });
    const after = await walls(), mean = a => lit.reduce((n, i) => n + a[i], 0) / lit.length, off = mean(before), on = mean(after); assert.ok(lit.length, "a home is lit");
    const seen = await backdrops(); assert.deepEqual(errors, []); await context.close(); return {off, on, seen};
  };
  const [day, dusk] = [await look("light"), await look("dark")];
  assert.ok(day.seen.includes("day") && !day.seen.includes("dusk"), "light mode keeps the day"); assert.ok(dusk.seen.includes("dusk"), "dark mode loads the evening painting");
  assert.ok(dusk.off < day.off * .85, `a dark home is darker at dusk: ${dusk.off} and ${day.off}`);
  for (const [n, v] of [["day", day], ["dusk", dusk]]) assert.ok(v.on > v.off * 1.25, `${n}: a lit home stands out: ${v.on} and ${v.off}`);
});

// Refinement campaign, Phase 4: the games that were silent have a soft loop each. It waits for the first tap, follows its
// own Music switch and the Sound switch, and stops when the page is hidden.
test("the silent games have music after the first tap, with a switch of its own", {timeout: 110000}, async () => {
  const {SONGS} = await import("../public/game-music.js");
  for (const [name, s] of Object.entries(SONGS)) { assert.equal(s.tune.length, 8, name); assert.equal(s.chords.split(" ").length, 8, name); assert.equal(s.pick.length, s.per, name); s.tune.forEach((b, i) => assert.equal(b.split(" ").length, s.per, `${name} bar ${i + 1}`)); }
  await Promise.all(Object.keys(SONGS).map(async name => {
    const {context, page, errors} = await open(`/${name}/?music`); await page.waitForSelector(".portfolio-shell select[aria-label=Music]", {state: "attached"});
    const loaded = () => page.evaluate(() => performance.getEntriesByType("resource").find(r => /game-music/.test(r.name))?.name), playing = () => page.evaluate(async url => (await import(url)).playing(), url);
    assert.ok(!(await loaded()), `${name}: nothing plays before a tap`); await page.evaluate(() => document.body.click());
    await page.waitForFunction(() => performance.getEntriesByType("resource").some(r => /game-music/.test(r.name))); const url = await loaded(); await page.waitForTimeout(300); assert.equal(await playing(), true, `${name} plays`);
    const pick = v => page.evaluate(v => { const s = document.querySelector(".portfolio-shell select[aria-label=Music]"); s.value = v; s.dispatchEvent(new Event("change")); }, v);
    await pick("off"); await page.waitForTimeout(100); assert.equal(await playing(), false, `${name}: Music off`); assert.equal(await page.evaluate(() => window.NTJuice.sound.on()), true, "sound effects stay on"); await pick("on"); await page.waitForTimeout(300); assert.equal(await playing(), true, `${name}: Music on`);
    await page.evaluate(() => window.NTJuice.sound.set(false)); await page.waitForTimeout(100); assert.equal(await playing(), false, `${name}: Sound off quiets it`); assert.deepEqual(errors, []); await context.close();
  }));
});

// Great Flow's expedition map (Dec 26 2026): every cleared level is a flower in bloom on its land's painting, with the water and the
// color reaching as far as the wins have. Old saves count, a first clear opens its flower on the win card, and the map stays.
test("Great Flow: wins bring the land back to life on the map, old wins count, and a new win opens its flower", {timeout: 60000}, async () => {
  const old = {economyVersion: 3, firstClear: true, levelIndex: 0, unlockedLevel: 60, claimedCookieRewards: Array.from({length: 60}, (_, i) => i).filter(i => i), stars: {59: 3}};
  const {context, page, errors} = await open("/flow/", {"nt-coach-flow": "1", greatFlowExpedition: JSON.stringify(old)});
  const land = () => page.evaluate(() => ({name: document.querySelector("#level-list-page").textContent, count: document.querySelector("#level-list-count").textContent, bloom: document.querySelectorAll("#level-list-grid .done").length, open: document.querySelectorAll("#level-list-grid button:enabled").length, water: 1 - Number(document.querySelector("#level-list-grid .run").style.strokeDashoffset), art: document.querySelector("#level-list-grid").style.getPropertyValue("--art").match(/region-\d\d/)[0]}));
  try {
    await page.click(".portfolio-shell__name"); await page.click("#level-list-back"); await page.click('[data-level="0"]'); // the game opens at level 61; back a land, to the one level left dry
    for (const [cell, turns] of [[11, 1], [12, 2], [23, 1], [24, 3]]) for (let k = 0; k < turns; k++) await page.locator(`.pipe[data-index="${cell}"]`).click();
    await page.click("#test-button"); await page.waitForSelector("#result-map:not([hidden])", {timeout: 15000});
    await page.waitForSelector("#result-map .fm-spot.here.pop", {timeout: 5000});
    assert.equal(await page.locator("#result-map .fm-spot.done").count(), 5, "the row of the map this level is on, all in bloom");
    assert.equal(await page.textContent("#result-copy"), "Every flower in The Gardens is in bloom!");
    assert.doesNotMatch(await page.textContent("#result-map"), /\d/, "the strip is one button: screen readers and voice control get its label, not loose numbers");
    await page.click("#result-map"); await page.waitForSelector("#level-list[open]");
    const first = await land(); assert.deepEqual({...first, water: first.water === 1}, {name: "The Gardens", count: "All 50 flowers are in bloom!", bloom: 50, open: 50, water: true, art: "region-01"});
    await page.click("#level-list-on"); await page.waitForFunction(() => document.querySelector("#level-list-page").textContent === "The Harbor");
    const next = await land(); assert.deepEqual({...next, water: next.water > .15 && next.water < .25}, {name: "The Harbor", count: "10 of 50 flowers in bloom", bloom: 10, open: 11, water: true, art: "region-02"});
    assert.equal(await page.getAttribute('[data-level="59"]', "aria-label"), "Level 60, 3 of 3 stars");
    assert.ok(await page.evaluate(() => { const g = document.querySelector("#level-list-grid"); return g.scrollWidth <= g.clientWidth && Math.min(...[...g.querySelectorAll("button")].map(b => b.getBoundingClientRect().width)) >= 44; }), "every flower is big enough to tap");
    await page.click('[data-level="59"]'); await page.waitForFunction(() => /Level 60$/.test(document.querySelector("#flow-where").textContent));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Welcome back (Dec 27 2026): three or more days away, home first shows what the player built and one button to carry on. Once per
// return, never for someone new, with nothing built, or back within a day or two, and no save is touched.
test("Home: after a few days away a welcome shows what was built and one game to go on with, once", {timeout: 90000}, async () => {
  const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5), seen = (first, last) => JSON.stringify({first: day - first, last: day - last});
  const built = {matchGarden: JSON.stringify({roundNumber: 5, garden: {f: "abca", d: [[0, 1]]}}), twinkleTangle: JSON.stringify({v: 1, level: 12, unlocked: 12, best: Object.fromEntries(Array.from({length: 11}, (_, i) => [i + 1, {paws: 3, moves: 1}]))}), greatFlowExpedition: JSON.stringify({economyVersion: 3, claimedCookieRewards: [1, 2], firstClear: true, levelIndex: 3, unlockedLevel: 3})};
  const away = {...built, "nt-visits-match": seen(20, 9), "nt-visits-tangle": seen(20, 5), "nt-visits-flow": seen(20, 7), "nt-last-game": JSON.stringify({game: "tangle", at: 1}), "nt-home-last": String(day - 9)};
  const {context, page, errors} = await open("/", away); // open() closes any dialog, so look at the page as it loads again
  try {
    await page.reload(); await page.waitForSelector("#wb[open]", {timeout: 15000});
    assert.deepEqual(await page.evaluate(() => ({line: document.querySelector("#wb .nt-wc-line").textContent, more: [...document.querySelectorAll("#wb .wb-more li")].map(l => l.textContent), go: document.querySelector("#wb a").textContent, href: document.querySelector("#wb a").getAttribute("href")})),
      {line: "11 lanterns are glowing at your festival.", more: ["3blooms opened", "4flowers grown"], go: "Play Twinkle Tangle", href: "/tangle/"});
    const card = await page.locator("#wb .nt-wc").boundingBox(); assert.ok(card.x >= 0 && card.y >= 0 && card.x + card.width <= 390 && card.y + card.height <= 844, "the card fits: " + JSON.stringify(card));
    await page.setViewportSize({width: 844, height: 390}); const side = await page.locator("#wb .nt-wc").boundingBox(); assert.ok(side.y >= 0 && side.y + side.height <= 390, "and on a phone held sideways: " + JSON.stringify(side)); await page.setViewportSize({width: 390, height: 844});
    await page.click("#wb button"); await page.waitForSelector("#wb", {state: "detached"});
    assert.equal(await page.evaluate(() => localStorage.getItem("nt-home-last")), String(day));
    assert.deepEqual(await page.evaluate(ks => Object.fromEntries(ks.map(k => [k, localStorage.getItem(k)])), Object.keys(built)), built, "the saves are only read");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  const asked = await open("/", {...away, "nt-home-last": String(day)}); try { await asked.page.goto(asked.page.url() + "?welcome"); await asked.page.waitForSelector("#wb[open]", {timeout: 15000}); } finally { await asked.context.close(); } // to look at it any time
  for (const [why, save] of [["shown already today", {...away, "nt-home-last": String(day)}], ["back after two days", {...away, "nt-visits-paws": seen(20, 2)}], ["nothing built yet", {"nt-visits-flow": seen(20, 9), "nt-home-last": String(day - 9)}], ["someone new", {}]]) {
    const other = await open("/", save); try { await other.page.reload(); await other.page.waitForFunction(d => localStorage.getItem("nt-home-last") === d, String(day)); await other.page.waitForTimeout(300); assert.equal(await other.page.locator("#wb").count(), 0, why); assert.deepEqual(other.errors, []); } finally { await other.context.close(); }
  }
});

// The clip factory films demo mode (?demo=1). Two-pup mazes (a chapter's finale, and maze 4 from the Kitchen on) fence off a few goal items until
// a pup steps on the pad, and the demo's autopilot used to stand still there about 4 times in 10: that stopped the Dec 27 2026 clip run. Mazes are
// new each time, so each level plays three at once.
test("Pawprint Pursuit: the demo finishes two-pup mazes by opening the fence", {timeout: 120000}, async () => {
  await Promise.all([8, 8, 8, 12, 12, 12].map(async level => {
    const {context, page, errors} = await open(`/paws/?demo=1&level=${level}`);
    try {
      await page.waitForSelector(".nt-win-strip", {state: "attached", timeout: 60000});
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }));
});
