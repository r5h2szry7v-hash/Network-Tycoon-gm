// Play a round of Match Garden, Critter Rescue and Starlight in the browser, the way a player does, and
// check it ends in a win with no page errors. The rules tests check the rules; this checks the page uses them.
//
//   node --test tests/play.test.mjs   (serves dist/, building it if missing)
/* global startGame, deck, matches, moves, state -- Match Garden's page globals, read in page.evaluate */
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();
let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

async function open(route, storage = {}, options = {}) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block", ...options});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(storage => {
    sessionStorage.setItem("nt-intro-seen", "1");
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }, storage);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base + route, {waitUntil: "load"});
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  return {context, page, errors};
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
    await page.waitForTimeout(1200);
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
    const {context, page, errors} = await open("/rescue/", {"critterRescue.boardSize": size});
    try {
      const result = await solveRescue(page);
      assert.deepEqual(result, {size: Number(size), won: true, hit: false});
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}

async function traceShape(page) {
  const points = await page.evaluate(() => {
    const guide = document.getElementById("guidePath"), m = guide.getScreenCTM(), length = guide.getTotalLength(), out = [];
    for (let i = 0; i <= 120; i++) {
      const p = guide.getPointAtLength(length * i / 120);
      out.push({x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f});
    }
    return out;
  });
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(p.x, p.y, {steps: 2});
  await page.mouse.up();
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById("nextBtn").click());
  await page.waitForTimeout(500);
}

// Shape 142 with every pack from the start is the Crescent Moon, a star picture that ends where it starts.
const allPacks = {highestLevel: 200, picturesFrom: 2, packStarts: {"more-constellations": 42, "ocean-friends": 82, "space-travel": 122}};
for (const [from, unlock, extra] of [[1, ""], [12, "Comet Dust palette and Aurora starfield unlocked"], [140, ""], [142, "", allPacks]]) {
  test(`Starlight: tracing shape ${from} moves on to shape ${from + 1}${unlock ? " and unlocks new looks" : ""}${extra ? " (a picture that ends at its first star)" : ""}`, async () => {
    const save = {level: from, highestLevel: from, ...extra};
    // A sharp phone screen: there a touch on the first star of a closed picture used to land on its last.
    const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify(save)}, extra ? {deviceScaleFactor: 2} : {});
    try {
      await page.evaluate(() => document.getElementById("playSelected").click());
      await page.waitForTimeout(1500);
      assert.equal(await page.locator("#levelText").textContent(), `Shape ${from}`);
      await traceShape(page);
      assert.equal(await page.locator("#levelText").textContent(), `Shape ${from + 1}`);
      assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("starlightTracer"))).highestLevel, Math.max(from + 1, save.highestLevel));
      if (unlock) assert.ok((await page.locator("body").textContent()).includes(unlock));
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}

test("Starlight: the tracing screen, settings and Your Sky have no serious accessibility issues or errors", async () => {
  const {readFileSync} = await import("node:fs");
  const AXE = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  const save = {level: 60, highestLevel: 60, picturesFrom: 2, music: false, unlockSeen: 60, keepsakes: [{text: "AMY"}, {season: "pumpkin", key: "pumpkin:2026"}]};
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify(save)}, {isMobile: true, hasTouch: true});
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
  const serious = async where => {
    await page.addScriptTag({content: AXE});
    const found = await page.evaluate(async () => (await axe.run(document, {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]}}))
      .violations.filter(v => v.impact === "serious" || v.impact === "critical").map(v => `${v.id} at ${v.nodes[0].target.join(" ")}`));
    assert.deepEqual(found, [], `${where}: serious accessibility issues`);
  };
  try {
    await page.click("#traceStart");
    await page.waitForTimeout(400);
    await serious("tracing screen");
    await page.click("#settingsOpen");
    await page.waitForTimeout(400);
    await serious("settings");
    await page.click("#settingsClose");
    await page.click("#mapOpen");
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(".sky-keepsake").count(), 2, "both keepsakes are in Your Sky");
    await serious("Your Sky");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
