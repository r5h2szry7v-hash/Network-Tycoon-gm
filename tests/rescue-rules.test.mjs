// Critter Rescue's board rules (public/rescue/rules.js), the same file the page runs.
//
//   node --test tests/rescue-rules.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const R = createRequire(import.meta.url)("../public/rescue/rules.js");

const SIZES = [[6, 4], [8, 10], [8, 12], [10, 19]];  // board size and dangers, smallest to the Daily's hardest
const TWISTS = [null, "reef", "moon", "autumn"];
const cellsOf = (n, hazards) => Array.from({length: n * n}, (_, i) => ({hazard: hazards.includes(i), count: 0}));
const corners = n => [0, n - 1, (n - 1) * n, n * n - 1];
const edgeMiddles = n => { const m = Math.floor(n / 2); return [m, m * n, m * n + n - 1, (n - 1) * n + m]; };
const distance = (a, b, n) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n);

// Boards made once and checked by several tests: every size, every twist, a few first steps each.
const boards = [];
for (const twist of TWISTS) for (const [n, hazards] of SIZES) for (let seed = 1; seed <= 3; seed++) {
  const random = R.dailyRandom(`test:${twist}:${n}:${seed}`), firstIndex = Math.floor(random() * n * n);
  boards.push({twist, n, hazards, firstIndex, board: R.generateBoard({n, hazards, firstIndex, twist, random})});
}

test("neighbours: 3 in a corner, 5 on an edge, 8 in the middle", () => {
  assert.deepEqual(R.neighborsFor(0, 6), [1, 6, 7]);
  assert.equal(R.neighborsFor(3, 6).length, 5);
  assert.deepEqual(R.neighborsFor(14, 6), [7, 8, 9, 13, 15, 19, 20, 21]);
});

test("clues count the dangers around each tile", () => {
  const cells = cellsOf(3, [0, 8]);
  R.recalc(cells, 3);
  assert.deepEqual(cells.map(c => c.count), [0, 1, 0, 1, 2, 1, 0, 1, 0]);
  assert.ok(R.clueCountsAreConsistent(cells, 3));
  cells[4].count = 1;
  assert.ok(!R.clueCountsAreConsistent(cells, 3));
});

test("the solver clears a board only when no guess is needed", () => {
  assert.ok(R.solveWithDeductions(cellsOf(3, [0]), 8, 3).solved);
  // Two by two with one danger: the first step says "1" and the other three tiles look the same.
  assert.ok(!R.solveWithDeductions(cellsOf(2, [0]), 3, 2).solved);
});

test("the solver's hint uses pairs of clues when no single clue is enough", () => {
  // Top row hidden, dangers in both top corners: the second row reads 1 1 1 1. No clue alone proves
  // anything, but "1 among {0,1}" inside "1 among {0,1,2}" means tile 2 is safe (and likewise tile 1).
  const cells = cellsOf(4, [0, 3]), opened = cells.map((_, i) => i >= 4);
  const result = R.solveWithDeductions(cells, null, 4, opened, cells.map(() => false));
  assert.deepEqual(cells.slice(4, 8).map(c => c.count), [1, 1, 1, 1]);
  assert.ok([1, 2].includes(result.firstSafe), String(result.firstSafe));
  assert.ok(result.solved);
});

test("a wrong danger mark makes the solver stop instead of trusting it", () => {
  const cells = cellsOf(3, [0]), known = cells.map((_, i) => i === 2);
  assert.ok(!R.solveWithDeductions(cells, 8, 3, null, known).solved);
});

test("every generated board can be won by logic from a safe first step", () => {
  for (const {twist, n, hazards, firstIndex, board} of boards) {
    const where = `${twist ?? "plain"} ${n}x${n} from ${firstIndex}`;
    assert.ok(board, `no board for ${where}`);
    const {cells} = board;
    assert.equal(cells.length, n * n);
    assert.equal(cells.filter(c => c.hazard).length, hazards, where);
    assert.ok(!cells[firstIndex].hazard, `first step is safe: ${where}`);
    assert.ok(R.clueCountsAreConsistent(cells, n), where);
    assert.ok(R.solveWithDeductions(cells.map(c => ({...c})), firstIndex, n).solved, `solvable: ${where}`);
  }
});

test("home is safe, reachable along a safe trail, and as far from the first step as the board allows", () => {
  for (const {twist, n, firstIndex, board: {cells}} of boards) {
    const gates = cells.flatMap((c, i) => (c.gate ? [i] : []));
    assert.equal(gates.length, 1);
    const [gate] = gates, spots = twist === "autumn" ? edgeMiddles(n) : corners(n);
    assert.ok(spots.includes(gate), `${twist} home at ${gate}`);
    assert.equal(distance(gate, firstIndex, n), Math.max(...spots.map(i => distance(i, firstIndex, n))));
    assert.ok(!cells[gate].hazard);
    assert.ok(R.safeTrailCells(cells, firstIndex, n).has(gate));
  }
});

test("three friends wait on blank tiles in three different clearings, reachable from the start", () => {
  for (const {n, firstIndex, board: {cells, animals}} of boards) {
    assert.equal(animals.length, 3);
    const blank = j => cells[j].count === 0 && !cells[j].hazard && !cells[j].gate && j !== firstIndex;
    assert.deepEqual(animals.map(i => cells[i].animal), [0, 1, 2]);
    assert.equal(cells.filter(c => c.animal !== null).length, 3);
    const trail = R.safeTrailCells(cells, firstIndex, n);
    for (const i of animals) {
      assert.ok(!cells[i].hazard && !cells[i].gate && cells[i].count === 0 && i !== firstIndex && trail.has(i));
    }
    // Different clearings: no friend's blank area reaches another friend through blank tiles.
    const reach = new Set([animals[0]]), queue = [animals[0]];
    for (let c = 0; c < queue.length; c++) for (const j of R.neighborsFor(queue[c], n)) {
      if (!reach.has(j) && blank(j)) { reach.add(j); queue.push(j); }
    }
    assert.ok(!reach.has(animals[1]) && !reach.has(animals[2]));
  }
});

test("twists: Reef pools its dangers, Moon lights one firefly tile away from the start", () => {
  const touching = ({n, board: {cells}}) => {
    const hazards = cells.flatMap((c, i) => (c.hazard ? [i] : []));
    return hazards.filter(i => R.neighborsFor(i, n).some(j => cells[j].hazard)).length / hazards.length;
  };
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  const reef = mean(boards.filter(b => b.twist === "reef").map(touching)), plain = mean(boards.filter(b => !b.twist).map(touching));
  assert.ok(reef > plain, `reef ${reef.toFixed(2)} vs plain ${plain.toFixed(2)}`);
  for (const {twist, n, firstIndex, board: {cells, animals}} of boards) {
    const fireflies = cells.flatMap((c, i) => (c.firefly ? [i] : []));
    if (twist !== "moon") { assert.deepEqual(fireflies, []); continue; }
    assert.equal(fireflies.length, 1);
    const [f] = fireflies;
    assert.ok(!cells[f].hazard && !cells[f].gate && !animals.includes(f));
    assert.ok(cells[f].count >= 1 && cells[f].count <= 3);
    assert.ok(distance(f, firstIndex, n) >= Math.ceil(n / 2));
  }
});

test("every danger count a board size can use makes a board, from a new player's first trail on", () => {
  for (const [n, level] of Object.entries(R.levels).map(([n, level]) => [Number(n), level])) {
    const counts = new Set(Array.from({length: 30}, (_, wins) => R.trailHazards(level, wins)));
    assert.equal(R.trailHazards(level, 0), level.introHazards);
    assert.equal(Math.min(...counts), level.introHazards);
    assert.equal(Math.max(...counts), level.maxHazards);
    for (const hazards of counts) for (const twist of TWISTS) {
      const random = R.dailyRandom(`${n}:${hazards}:${twist}`), middle = Math.floor(n / 2) * n + Math.floor(n / 2);
      assert.ok(R.generateBoard({n, hazards, firstIndex: middle, twist, random}), `${n}x${n} with ${hazards} (${twist})`);
    }
  }
});

test("the Daily random repeats for the same day and differs between days", () => {
  const take = (key, k = 5) => { const random = R.dailyRandom(key); return Array.from({length: k}, random); };
  assert.deepEqual(take("2026-12-05"), take("2026-12-05"));
  assert.notDeepEqual(take("2026-12-05"), take("2026-12-06"));
  assert.ok(take("2026-12-05", 1000).every(x => x >= 0 && x < 1));
  // Same seed, same board.
  const make = () => R.generateBoard({n: 8, hazards: 10, firstIndex: 27, random: R.dailyRandom("same")});
  assert.deepEqual(make(), make());
});
