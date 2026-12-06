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
      const rules = R.rulesFor(level), was = pts[i].slice();
      pts[i] = R.placeLantern(pts, i, target, pts[i], rules);
      pts.forEach((p, k) => assert.ok(R.fits(pts, k, p, rules), `level ${level.n}: lantern ${k} at ${p} overlaps, sits on an obstacle or left the board`));
      if (rules.fixed.includes(i)) assert.deepEqual(pts[i], was, `level ${level.n}: lantern ${i} on a hook moved`);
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
    const spec = TABLE[level.n - 1], {edges, solved, start} = level, rules = R.rulesFor(level);
    assert.equal(solved.length, level.lanterns);
    assert.equal(start.length, level.lanterns);
    assert.equal(edges.length, spec.strands);
    assert.equal(level.season, R.seasonOf(level.n).id);
    assert.deepEqual(level.mechanics, spec.mechanics);
    // Each mechanic the table asks for is there, in the amount it asks for, and nothing else.
    assert.equal(rules.fixed.length, spec.fixed || 0, "lanterns on hooks");
    assert.equal(rules.knots.length, spec.knots || 0, "bows");
    assert.equal((rules.obstacles || []).length, spec.obstacles || 0, "obstacles");
    assert.equal(!!rules.stretch, !!spec.stretch, "stretch limit");
    assert.equal(!!rules.colors, spec.mechanics.includes("colors"), "two colours");
    // The answer: nothing tangled, and every lantern sits legally on the board.
    assert.equal(R.countCrossings(solved, edges, rules), 0, "solved picture is tangled");
    solved.forEach((p, i) => assert.ok(R.fits(solved, i, p, rules), `solved lantern ${i} misplaced`));
    start.forEach((p, i) => assert.ok(R.fits(start, i, p, rules), `starting lantern ${i} misplaced`));
    // Lanterns on hooks start where the answer has them (they can never move).
    for (const i of rules.fixed) assert.deepEqual(start[i], solved[i], `lantern ${i} on a hook is out of place`);
    if (rules.colors) {
      // Both colours share the board, and the answer has gold crossing blue (so colour matters).
      assert.equal(rules.colors.length, edges.length);
      const blue = rules.colors.filter(Boolean).length;
      assert.ok(blue >= edges.length * 0.35 && blue <= edges.length * 0.65, "colours lopsided");
      assert.ok(R.countCrossings(solved, edges) > 0, "no gold strand crosses a blue one in the answer");
    }
    if (rules.stretch) assert.ok(edges.every(([a, b]) => Math.hypot(solved[a][0] - solved[b][0], solved[a][1] - solved[b][1]) <= rules.stretch), "the answer stretches a strand");
    if (rules.knots.length) {
      // Bows tie two strands with no lantern in common, each strand in one bow at most; each bow matters
      // (tying it the other way tangles the answer), and at least one starts tied the other way.
      const used = rules.knots.flat();
      assert.equal(new Set(used).size, used.length);
      rules.knots.forEach(([k1, k2], k) => {
        assert.equal(new Set([...edges[k1], ...edges[k2]]).size, 4);
        const flipped = rules.knots.map((_, j) => (j === k ? 1 : 0));
        assert.ok(R.countCrossings(solved, R.tieKnots(edges, rules.knots, flipped), rules) > 0, `bow ${k} changes nothing`);
      });
      assert.equal(level.knotStart.length, rules.knots.length);
      assert.ok(level.knotStart.includes(1), "every bow starts tied the answer's way");
    }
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
    // The starting tangle: tangles within the level's range, none of them a strand through a lantern.
    const found = R.crossings(start, R.tieKnots(edges, rules.knots, level.knotStart), rules);
    assert.equal(found.count, level.crossings);
    assert.equal(found.touches.length, 0);
    assert.ok(found.count >= spec.cross[0] && found.count <= spec.cross[1], `${found.count} crossings, wanted ${spec.cross}`);
    // Par (checked against the estimate above, when the files are rebuilt) is never more than one move per
    // lantern and bow.
    assert.ok(level.par >= 1 && level.par <= level.lanterns + rules.knots.length);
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
  // What the player has been shown, and bows in a level in progress.
  const seen = R.readSave({ideasSeen: ["fixed", "fixed", 7, "colors"], current: {level: 3, pos: [[60, 60]], moves: 2, knots: [1, "x", 0]}});
  assert.deepEqual(seen.ideasSeen, ["fixed", "colors"]);
  assert.deepEqual(seen.current.knots, [1, 0, 0]);
  assert.deepEqual(R.readSave({current: {level: 3, pos: [[60, 60]], moves: 2}}).current.knots, []);
  R.recordWin(save, 120, 9, 1);
  assert.equal(save.unlocked, 120, "the last level opens nothing past the table");
  assert.equal(R.readSave({unlocked: 500}).unlocked, 120);
  assert.deepEqual(R.readSave(JSON.stringify(save)), save);
});

test("mechanics: colours, obstacles, stretch, hooks and bows follow their rules", () => {
  const x = [[40, 40], [200, 200], [200, 40], [40, 200]], cross = [[0, 1], [2, 3]];
  // Two colours: gold crosses blue freely; same colours still tangle.
  assert.equal(R.countCrossings(x, cross, {colors: [0, 1]}), 0);
  assert.equal(R.countCrossings(x, cross, {colors: [1, 1]}), 1);
  // Obstacles: a strand through one is snagged, and no lantern may stand on one.
  const fountain = {obstacles: [[120, 40, 26, "fountain"]]};
  const snag = R.crossings([[40, 40], [200, 40], [120, 200], [200, 200]], [[0, 1], [2, 3]], fountain);
  assert.equal(snag.snags.length, 1);
  assert.equal(snag.count, 1);
  assert.ok(!R.fits([[120, 50]], 0, [120, 50], fountain));
  const placed = R.placeLantern([[300, 300]], 0, [120, 40], [300, 300], fountain);
  assert.ok(R.fits([placed], 0, placed, fountain) && Math.hypot(placed[0] - 120, placed[1] - 40) >= 26 + R.OBSTACLE_GAP - 1e-6, "dragged onto a fountain: nudged off it");
  // Stretch: a strand longer than the limit counts, a shorter one does not.
  assert.equal(R.countCrossings([[40, 40], [240, 40], [40, 300]], [[0, 1], [0, 2]], {stretch: 220}), 1);
  // Hooks: a fixed lantern never moves.
  assert.deepEqual(R.placeLantern([[60, 60], [200, 200]], 0, [120, 120], [60, 60], {fixed: [0]}), [60, 60]);
  // Bows: flipping swaps the far ends of the two strands; flipping back restores them.
  const edges = [[0, 1], [2, 3], [0, 2]];
  assert.deepEqual(R.tieKnots(edges, [[0, 1]], [1]), [[0, 3], [2, 1], [0, 2]]);
  assert.deepEqual(R.tieKnots(edges, [[0, 1]], [0]), edges);
  // Delta scoring stays exact with every rule in play (the solvers rely on it).
  const rand = R.rng(9), rules = {colors: [0, 1, 0, 1, 1, 0], obstacles: [[180, 240, 26, "tree"]], stretch: 200};
  const e6 = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  for (let t = 0; t < 300; t++) {
    const pts = Array.from({length: 4}, () => [30 + rand() * 300, 30 + rand() * 420]), i = Math.floor(rand() * 4), total = R.countCrossings(pts, e6, rules);
    const before = R.involved(pts, e6, i, rules);
    pts[i] = [30 + rand() * 300, 30 + rand() * 420];
    assert.equal(total - before + R.involved(pts, e6, i, rules), R.countCrossings(pts, e6, rules));
  }
});
