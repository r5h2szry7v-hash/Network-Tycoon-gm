// Starlight Tracer's puzzle rules and levels (public/starlight/rules.js and levels.js), the same files the page runs.
// Run with:
//   node --test tests/starlight-rules.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const R = require("../public/starlight/rules.js");
const LV = require("../public/starlight/levels.js");
const SKY = require("../public/starlight/sky.js");
const tri = {nodes: [[60, 60], [300, 60], [180, 300]], edges: [[0, 1], [1, 2], [2, 0]]};

test("every puzzle passes the checks: solvable, no crossings, stars 48 apart, lines clear of other stars", () => {
  assert.ok(LV.puzzles.length >= 15);
  for (const p of LV.puzzles) assert.deepEqual(R.check(p), [], p.id);
  assert.equal(new Set(LV.puzzles.map(p => p.id)).size, LV.puzzles.length, "ids are unique");
  LV.puzzles.forEach((p, i) => assert.equal(p.n, i + 1));
});

test("chapters cover the puzzles in order, and each ends with its finale", () => {
  let next = 1;
  for (const c of LV.chapters) { assert.equal(c.first, next); assert.ok(LV.puzzles[c.last - 1].finale, c.name + " ends on a finale"); next = c.last + 1; }
  assert.equal(next, LV.puzzles.length + 1);
});

test("sawtooth: each run of 5 opens easier than it ends, and chapter 1 opens with no traps", () => {
  const ch1 = LV.puzzles.filter(p => p.chapter === 1);
  assert.equal(ch1[0].d.trap, 0);
  for (let r = 0; r + 4 < ch1.length - 1; r += 5) assert.ok(ch1[r].d.trap < Math.max(...ch1.slice(r + 1, r + 5).map(p => p.d.trap)), "run " + (r / 5 + 1));
});

test("check() catches crossing lines, crowded stars and lines that brush a star", () => {
  assert.match(R.check({nodes: [[50, 50], [300, 300], [50, 300], [300, 50]], edges: [[0, 1], [2, 3]]}).join(), /cross/);
  assert.match(R.check({nodes: [[50, 50], [80, 50], [300, 300]], edges: [[0, 1], [1, 2]]}).join(), /closer than 48/);
  assert.match(R.check({nodes: [[50, 180], [310, 180], [180, 190]], edges: [[0, 1], [1, 2]]}).join(), /passes star 2/);
  assert.match(R.check({nodes: [[50, 50], [300, 50], [50, 300], [300, 300]], edges: [[0, 1], [2, 3]]}).join(), /not solvable/);
});

test("moves, steps and undo follow the rules: a line is drawn once, then it is used up", () => {
  const st = R.fresh(tri); st.at = 0;
  assert.deepEqual(R.moves(tri, 0, st.used).map(m => m.to).sort(), [1, 2]);
  R.apply(tri, st, R.lineFrom(tri, 0, 1, st.used));
  assert.equal(st.at, 1); assert.equal(R.lineFrom(tri, 1, 0, st.used), -1, "the drawn line can't be drawn again");
  assert.equal(R.blocked(tri, 1, 0, st.used), "used");
  R.apply(tri, st, R.lineFrom(tri, 1, 2, st.used)); R.apply(tri, st, R.lineFrom(tri, 2, 0, st.used));
  assert.ok(R.isDone(tri, st.used));
  R.undo(tri, st); assert.equal(st.at, 2); assert.equal(R.left(tri, st.used), 1);
});

test("bright lines are drawn twice, comets only one way, wormholes hop once and are not lines to draw", () => {
  const bright = {nodes: [[60, 180], [300, 180]], edges: [[0, 1, "b"]]};
  const s = R.solve(bright); assert.equal(s.lines.length, 2);
  const comet = {nodes: [[60, 60], [300, 60], [180, 300]], edges: [[0, 1, "c"], [1, 2], [2, 0]]};
  const st = R.fresh(comet); st.at = 1;
  assert.equal(R.lineFrom(comet, 1, 0, st.used), -1); assert.equal(R.blocked(comet, 1, 0, st.used), "comet");
  assert.equal(R.solve(comet).start, 0);
  const worm = {nodes: [[60, 60], [140, 60], [220, 300], [300, 300]], edges: [[0, 1], [2, 3]], warps: [[1, 2]]};
  const w = R.solve(worm); assert.ok(w, "the wormhole joins two separate pieces"); assert.equal(R.left(worm, R.fresh(worm).used), 2);
  assert.deepEqual(R.check(worm), []);
  const st2 = R.fresh(worm); st2.at = 1; R.apply(worm, st2, 2); assert.equal(st2.at, 2);
  assert.equal(R.lineFrom(worm, 2, 1, st2.used), -1, "one hop only"); assert.equal(R.blocked(worm, 2, 1, st2.used), "warp");
  // A bright line flips which stars have an odd count: two odd stars, then a bright line between them makes none.
  const flip = {nodes: [[60, 60], [300, 60], [180, 300]], edges: [[0, 1, "b"], [1, 2], [2, 0]]};
  assert.deepEqual(R.starts(flip), [0, 1]);
});

test("chapters 2 to 6 use their twists, and the first puzzle of each new twist is gentle", () => {
  const want = {1: ["plain"], 2: ["bright"], 3: ["comet"], 4: ["wormhole"], 5: ["mixed"], 6: ["mixed"]};
  assert.deepEqual(LV.chapters.map(c => c.name), ["First Light", "Bright Nebula", "Comet Trail", "Wormhole Way", "Deep Sky", "Starfall"]);
  for (const p of LV.puzzles) assert.ok(want[p.chapter].includes(p.kind), `${p.id} is ${p.kind}`);
  for (const p of LV.puzzles.filter(p => p.chapter === 6)) assert.ok(p.edges.some(e => e[2] === "b") && p.edges.some(e => e[2] === "c") && p.warps, p.id + " has all three twists");
  for (const n of [16, 31, 46]) { const p = LV.puzzles[n - 1]; assert.ok(p.d.trap <= .2 && p.d.lines <= 12, `puzzle ${n}: trap ${p.d.trap}, ${p.d.lines} lines`); assert.ok(p.tip, `puzzle ${n} explains its twist`); }
  for (const p of LV.puzzles.filter(p => p.warps)) { const plain = {nodes: p.nodes, edges: p.edges}; assert.equal(R.solve(plain), null, p.id + " needs its wormhole"); }
});

test("sawtooth in every chapter: each run of 5 opens with a breather, and the breathers rise chapter by chapter", () => {
  let floor = -1;
  for (const c of LV.chapters) {
    const ps = LV.puzzles.filter(p => p.chapter === c.n), runs = [0, 5, 10].map(r => ps.slice(r, r + 5));
    runs.forEach((run, i) => assert.ok(run[0].d.trap < Math.max(...run.slice(1).map(p => p.d.trap)), `${c.name} run ${i + 1}`));
    const breathe = Math.min(...runs.slice(1).map(r => r[0].d.trap)); if (c.n > 1) assert.ok(breathe >= floor - .05, `${c.name} floor ${breathe} vs ${floor}`); floor = Math.max(floor, breathe);
  }
});

test("Wild Sky: puzzle 91 on is made from its number, the same every time, every twist, never past chapter 6's hardest", () => {
  const ch6 = LV.puzzles.filter(p => p.chapter === 6);
  assert.deepEqual(LV.wild, {trap: Math.max(...ch6.map(p => p.d.trap)), lines: Math.max(...ch6.map(p => p.d.lines))});
  for (let n = 91; n <= 150; n++) {
    const p = SKY.wild(n, LV.wild); assert.ok(p, "puzzle " + n);
    assert.deepEqual(R.check(p), [], "puzzle " + n); assert.equal(p.id, "wild-" + n);
    const d = R.difficulty(p, 200, n); assert.ok(d.trap <= LV.wild.trap && d.lines <= LV.wild.lines, `puzzle ${n}: trap ${d.trap}, ${d.lines} lines`);
    assert.notEqual(p.kind, "plain");
  }
  assert.deepEqual(SKY.wild(120, LV.wild).edges, SKY.wild(120, LV.wild).edges);
});

test("hints: a start first, then a line from a solution still reachable, and stuck when there is none", () => {
  const p = LV.puzzles[0], st = R.fresh(p);
  const h = R.hint(p, st); assert.ok(h.start.length >= 1);
  st.at = h.start[0];
  for (;;) { const n = R.hint(p, st); if (n.done || R.isDone(p, st.used)) break; assert.ok(n.k >= 0); R.apply(p, st, n.k); }
  assert.ok(R.isDone(p, st.used));
  // The tent: starting on a bottom corner (2 lines) can never finish.
  const t = R.fresh(p); t.at = 0; assert.equal(R.hint(p, t).stuck, true);
});

test("difficulty: the trap rate is the share of random walks from good starts that get stuck", () => {
  assert.equal(R.difficulty(tri, 200).trap, 0);
  const d = R.difficulty(LV.puzzles.find(p => p.id === "paw"), 500);
  assert.ok(d.trap > .3 && d.trap < .7, String(d.trap)); assert.equal(d.starts, 2);
});

test("grades: 3 stars clean, 2 with up to 3 undos and one hint, otherwise 1", () => {
  assert.equal(R.gradePuzzle({undos: 0, hints: 0}), 3);
  assert.equal(R.gradePuzzle({undos: 3, hints: 1}), 2);
  assert.equal(R.gradePuzzle({undos: 4}), 1);
  assert.equal(R.gradePuzzle({hints: 2}), 1);
  assert.equal(R.kindOf(tri), "plain");
});

test("saves: old tracing saves load, keep every old field, and carry Star Puzzles stars by picture id", () => {
  const old = {theme: "Aurora", level: 40, highestLevel: 52, stars: {3: 2}, sound: false, music: true, haptics: false, ignoreDeviceReducedMotion: true, keepsakes: [{text: "AMY"}], puzzles: {level: 4, stars: {1: 3, 3: 2, 11: 1}}, atlasClaims: {1: 1}};
  const s = R.loadSave(JSON.parse(JSON.stringify(old)));
  for (const key of Object.keys(old)) assert.deepEqual(s[key], old[key], key + " kept");
  assert.deepEqual(s.sky.best, {tent: 3, bow: 2});
  assert.ok(R.tracedBefore(s));
  assert.equal(R.tracedBefore({}), false);
  assert.equal(R.tracedBefore({level: 1, highestLevel: 1}), false);
  // A saved sky wins over the old puzzles field.
  assert.deepEqual(R.loadSave({puzzles: {stars: {1: 3}}, sky: {best: {kite: 1}}}).sky.best, {kite: 1});
});

test("saves: bad values never break the game", () => {
  for (const bad of [null, 7, "x", [], {sky: "x"}, {sky: {best: {"<b>": 3, tent: 9, kite: 2}, seen: [1]}}, {puzzles: {stars: "nope"}}]) {
    const s = R.loadSave(bad); assert.equal(typeof s.sky.best, "object"); assert.equal(s.sound, true);
  }
  assert.deepEqual(R.loadSave({sky: {best: {"<b>": 3, tent: 9, kite: 2}}}).sky.best, {kite: 2});
});

test("progress opens the first unsolved puzzle, up to one past the furthest solved", () => {
  const ids = ["a", "b", "c", "d"];
  assert.deepEqual(R.progressIn(ids, {}), {solved: 0, open: 1, at: 1});
  assert.deepEqual(R.progressIn(ids, {a: 3, c: 1}), {solved: 2, open: 4, at: 2});
  assert.deepEqual(R.progressIn(ids, {a: 1, b: 1, c: 1, d: 1}), {solved: 4, open: 4, at: 4});
});

test("levels.js is up to date with tools/starlight/build-levels.mjs", async () => {
  const {execFileSync} = await import("node:child_process");
  const out = execFileSync(process.execPath, ["tools/starlight/build-levels.mjs", "--stdout"], {encoding: "utf8"});
  const {readFileSync} = await import("node:fs");
  assert.equal(out, readFileSync("public/starlight/levels.js", "utf8"), "run node tools/starlight/build-levels.mjs");
});

test("Wild Sky nights: 3 solves in a day make a night, nights on days in a row make a run, and a bad save is repaired", () => {
  let n = null, r;
  for (let i = 0; i < 2; i++) { r = R.nightSolve(n, "2026-12-19", "2026-12-18"); n = r.nights; assert.equal(r.made, false); }
  r = R.nightSolve(n, "2026-12-19", "2026-12-18"); n = r.nights; assert.equal(r.made, true); assert.equal(n.run, 1);
  r = R.nightSolve(n, "2026-12-19", "2026-12-18"); n = r.nights; assert.equal(r.made, false, "a 4th solve makes no second night");
  assert.deepEqual(R.nightView(n, "2026-12-19", "2026-12-18"), {today: 4, run: 1, best: 1, done: true});
  for (let i = 0; i < 3; i++) n = R.nightSolve(n, "2026-12-20", "2026-12-19").nights;
  assert.equal(n.run, 2); assert.equal(n.best, 2);
  assert.deepEqual(R.nightView(n, "2026-12-22", "2026-12-21"), {today: 0, run: 0, best: 2, done: false}, "a missed day ends the run");
  for (let i = 0; i < 3; i++) n = R.nightSolve(n, "2026-12-22", "2026-12-21").nights;
  assert.equal(n.run, 1); assert.equal(n.best, 2);
  assert.deepEqual(R.loadSave({sky: {nights: {day: "<b>", count: -4, run: "x", best: 3}}}).sky.nights, {day: "", count: 0, last: "", run: 0, best: 3});
  assert.deepEqual(R.loadSave(null).sky.nights, {day: "", count: 0, last: "", run: 0, best: 0});
});

test("Daily Pack skies: one per seed, solvable, the same every time, and harder from Monday to Sunday", () => {
  globalThis.StarlightRules = R;
  const SKY = require("../public/starlight/sky.js"), cap = require("../public/starlight/levels.js").wild;
  const trap = [0, 0, 0, 0, 0, 0, 0];
  for (let week = 0; week < 8; week++) for (let tier = 0; tier < 7; tier++) {
    const seed = Math.imul(week * 7 + tier + 1, 2654435761) >>> 0, p = SKY.daily(seed, tier, cap);
    assert.ok(p, "a sky for every day"); assert.equal(p.id, "daily");
    assert.ok(R.solve(p, R.fresh(p)), "solvable"); assert.ok(p.d.trap <= cap.trap && p.d.lines <= cap.lines, "never past the cap");
    assert.deepEqual(SKY.daily(seed, tier, cap).edges, p.edges, "same seed, same sky");
    trap[tier] += p.d.trap / 8;
  }
  for (let t = 1; t < 7; t++) assert.ok(trap[t] > trap[t - 1] - .02, "tier " + t + " is not easier than tier " + (t - 1));
});
