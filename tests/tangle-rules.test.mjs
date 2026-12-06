// Twinkle Tangle's rules (public/tangle/rules.js) and level files (public/tangle/levels/<season>.js), the
// same files the page runs.
//
//   node --test tests/tangle-rules.test.mjs
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";
import {TABLE, buildLevel, render} from "../tools/twinkle-tangle/generate-levels.mjs";

const require = createRequire(import.meta.url);
const R = require("../public/tangle/rules.js");
const BY_SEASON = Object.fromEntries(R.SEASONS.map(season => [season.id, require("../public" + season.file)]));
const LEVELS = Object.values(BY_SEASON).flat();

test("crossings: strands that cross count once; strands sharing a lantern never do", () => {
  // An X: 0-1 crosses 2-3.
  const x = [[40, 40], [200, 200], [200, 40], [40, 200]];
  assert.equal(R.countCrossings(x, [[0, 1], [2, 3]]), 1);
  // A triangle: every pair of strands shares a lantern.
  assert.equal(R.countCrossings([[40, 40], [200, 40], [120, 200]], [[0, 1], [1, 2], [2, 0]]), 0);
  // A strand running through a lantern that is not one of its ends counts too.
  const through = R.crossings([[40, 100], [300, 100], [170, 104], [170, 300]], [[0, 1], [2, 3]]);
  assert.equal(through.count, 1);
  assert.equal(through.touches.length, 1);
  assert.deepEqual(through.hot, [true, false]);
  // Strands lying on top of each other: the overlap, plus each strand running through the other's lantern.
  assert.equal(R.countCrossings([[40, 40], [200, 40], [100, 40], [300, 40]], [[0, 1], [2, 3]]), 3);
});

test("moving a lantern keeps it on the board and clear of the others", () => {
  const rand = R.rng(42);
  for (const level of LEVELS) {
    const pts = level.start.map(p => p.slice());
    for (let step = 0; step < 150; step++) {
      const i = Math.floor(rand() * pts.length);
      const target = [rand() * 520 - 80, rand() * 640 - 80];
      pts[i] = R.placeLantern(pts, i, target, pts[i]);
      pts.forEach((p, k) => assert.ok(R.fits(pts, k, p), `level ${level.n}: lantern ${k} at ${p} overlaps or left the board`));
    }
  }
});

test("120 levels in four seasons of 30, built from the generator table and unchanged by it", () => {
  assert.equal(LEVELS.length, 120);
  assert.equal(R.levelCount(), 120);
  assert.deepEqual(LEVELS.map(l => l.n), TABLE.map(t => t.n));
  for (const season of R.SEASONS) {
    assert.equal(season.to - season.from + 1, 30);
    assert.deepEqual(BY_SEASON[season.id].map(l => l.n)[0], season.from, season.id + " starts in the wrong place");
    assert.ok(BY_SEASON[season.id].every(l => l.season === season.id && R.seasonOf(l.n) === season));
    assert.match(season.file, new RegExp(`^/tangle/levels/${season.id}\\.js$`));
  }
  // Rebuilding every level from its seed gives the files byte for byte (so par is the stored estimate too).
  for (const [file, text] of Object.entries(render(TABLE.map(buildLevel)))) {
    assert.equal(readFileSync(new URL("../" + file, import.meta.url), "utf8"), text,
      file + " is out of step: run node tools/twinkle-tangle/generate-levels.mjs");
  }
});

for (const level of LEVELS) {
  test(`level ${level.n} (${level.name}) is a fair, solvable tangle`, () => {
    const spec = TABLE[level.n - 1], {edges, solved, start} = level;
    assert.equal(solved.length, level.lanterns);
    assert.equal(start.length, level.lanterns);
    assert.equal(edges.length, spec.strands);
    assert.equal(level.season, R.seasonOf(level.n).id);
    assert.deepEqual(level.mechanics, spec.mechanics);
    // The answer: nothing crosses, and every lantern sits legally on the board.
    assert.equal(R.countCrossings(solved, edges), 0, "solved picture has crossings");
    solved.forEach((p, i) => assert.ok(R.fits(solved, i, p), `solved lantern ${i} misplaced`));
    start.forEach((p, i) => assert.ok(R.fits(start, i, p), `starting lantern ${i} misplaced`));
    // Every lantern has two or more strands, no strand is repeated, and the picture is all one piece.
    const degree = Array(level.lanterns).fill(0), seen = new Set();
    for (const [a, b] of edges) {
      assert.ok(a !== b && a < level.lanterns && b < level.lanterns);
      const key = Math.min(a, b) + "-" + Math.max(a, b);
      assert.ok(!seen.has(key), "repeated strand " + key);
      seen.add(key);
      degree[a]++; degree[b]++;
    }
    assert.ok(degree.every(d => d >= 2), "a lantern has fewer than two strands");
    const reach = new Set([0]), queue = [0];
    while (queue.length) {
      const n = queue.shift();
      for (const [a, b] of edges) {
        const m = a === n ? b : b === n ? a : -1;
        if (m >= 0 && !reach.has(m)) { reach.add(m); queue.push(m); }
      }
    }
    assert.equal(reach.size, level.lanterns, "picture is in more than one piece");
    // The starting tangle: crossings within the level's range, none of them a strand through a lantern.
    const found = R.crossings(start, edges);
    assert.equal(found.count, level.crossings);
    assert.equal(found.touches.length, 0);
    assert.ok(found.count >= spec.cross[0] && found.count <= spec.cross[1], `${found.count} crossings, wanted ${spec.cross}`);
    // Par (checked against the estimate above, when the files are rebuilt) is never more than one move per lantern.
    assert.ok(level.par >= 1 && level.par <= level.lanterns);
  });
}

test("difficulty: a one-move warm-up, then a sawtooth with a rising floor and relief levels", () => {
  assert.equal(LEVELS[0].lanterns, 5);
  assert.equal(LEVELS[0].par, 1);
  assert.equal(LEVELS[0].crossings, 1);
  // The hint on the first level finds a single move that clears every crossing.
  assert.equal(R.bestMove(LEVELS[0].start, LEVELS[0].edges)[2], 0);
  for (const level of LEVELS) assert.ok(level.lanterns >= 5 && level.lanterns <= 16);
  assert.equal(Math.max(...LEVELS.map(l => l.lanterns)), 16, "the last season reaches the biggest boards");
  // Each block of ten: its easiest level and its average never fall below the block before.
  const blocks = [];
  for (let i = 0; i < LEVELS.length; i += 10) blocks.push(LEVELS.slice(i, i + 10));
  const avg = block => block.reduce((sum, l) => sum + l.lanterns, 0) / block.length;
  blocks.slice(1).forEach((block, b) => {
    assert.ok(Math.min(...block.map(l => l.lanterns)) >= Math.min(...blocks[b].map(l => l.lanterns)), `floor drops in block ${b + 2}`);
    assert.ok(avg(block) >= avg(blocks[b]), `average drops in block ${b + 2}`);
  });
  // Every block has a relief level: fewer lanterns and crossings than the level before it.
  blocks.forEach((block, b) => assert.ok(block.some((l, i) => i > 0 && l.lanterns < block[i - 1].lanterns && l.crossings < block[i - 1].crossings),
    `no relief level in block ${b + 1}`));
  // A level that brings in a new mechanic is smaller than the one before it, so the new idea has room.
  for (const n of [21, 31, 61, 91, 101]) assert.ok(LEVELS[n - 1].lanterns < LEVELS[n - 2].lanterns, `level ${n} is not a gentle intro`);
});

test("paws: 3 at par, 2 a little over, 1 for any solve", () => {
  assert.equal(R.pawsFor(1, 1), 3);
  assert.equal(R.pawsFor(3, 1), 2);
  assert.equal(R.pawsFor(4, 1), 1);
  assert.equal(R.pawsFor(6, 6), 3);
  assert.equal(R.pawsFor(9, 6), 2);
  assert.equal(R.pawsFor(10, 6), 1);
  assert.equal(R.pawsFor(99, 3), 1);
});

test("saves: versioned, damaged saves read back safely, and progress only grows", () => {
  assert.deepEqual(R.readSave(null), R.freshSave());
  assert.deepEqual(R.readSave("{not json"), R.freshSave());
  assert.deepEqual(R.readSave("[1,2]"), R.freshSave());
  // A save from before versioning (no v) and with junk in it.
  const old = R.readSave({level: 7, unlocked: 4, best: {1: {paws: 3, moves: 1}, 2: {paws: 9}, x: {paws: 2}}, current: {level: 4, pos: [[1, "a"]]}});
  assert.equal(old.v, R.SAVE_VERSION);
  assert.equal(old.unlocked, 4);
  assert.equal(old.level, 4, "level is capped at what is unlocked");
  assert.deepEqual(old.best, {1: {paws: 3, moves: 1}});
  assert.equal(old.totalPaws, 3);
  assert.equal(old.current, null);
  // Fields from a later version are kept.
  assert.deepEqual(R.readSave({v: 2, outfits: ["scarf"]}).outfits, ["scarf"]);
  // A round trip through JSON changes nothing.
  const save = R.readSave({});
  R.recordWin(save, 1, 4, 1);
  R.recordWin(save, 1, 1, 3);
  R.recordWin(save, 1, 2, 2);
  assert.deepEqual(save.best[1], {paws: 3, moves: 1}, "a worse replay never lowers the best");
  assert.equal(save.unlocked, 2);
  R.recordWin(save, 120, 9, 1);
  assert.equal(save.unlocked, 120, "the last level opens nothing past the table");
  assert.equal(R.readSave({unlocked: 500}).unlocked, 120);
  assert.deepEqual(R.readSave(JSON.stringify(save)), save);
});
