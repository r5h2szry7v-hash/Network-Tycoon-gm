// Star Puzzles rules (public/starlight/js/puzzles.js), the same file the page runs.
//
//   node --test tests/starlight-puzzles.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const P = createRequire(import.meta.url)("../public/starlight/js/puzzles.js");

// Plays a solution star by star and checks every line is drawn exactly once.
function check(p, path, where) {
  assert.ok(path, `${where}: has a solution`);
  const used = new Set();
  for (let i = 1; i < path.length; i++) {
    const k = p.edges.findIndex((e, j) => !used.has(j) && ((e[0] === path[i - 1] && e[1] === path[i]) || (e[1] === path[i - 1] && e[0] === path[i])));
    assert.ok(k >= 0, `${where}: step ${i} follows an undrawn line`);
    used.add(k);
  }
  assert.equal(used.size, p.edges.length, `${where}: every line drawn`);
}

test("every hand-made picture can be drawn in one path, fits the board and has art", () => {
  assert.ok(P.pictures.length >= 10);
  assert.equal(new Set(P.pictures.map(p => p.id)).size, P.pictures.length);
  for (const p of P.pictures) {
    assert.ok(P.solvable(p), p.id);
    check(p, P.solve(p), p.id);
    assert.ok(p.nodes.every(([x, y]) => x >= 20 && x <= 340 && y >= 20 && y <= 340), `${p.id} fits`);
    assert.ok(p.art?.length, `${p.id} has art`);
    assert.ok(P.degrees(p).some(d => d >= 3), `${p.id} has a choice to make`);
  }
});

test("Wild sky puzzles 1-400 are solvable, stay on the board, never cross lines, and grow harder", () => {
  let small = 0, big = 0;
  for (let n = 1; n <= 400; n++) {
    const p = P.wildSky(n), where = `wild ${n}`;
    assert.equal(p.title === "The Quiet Kite", false, `${where}: generated, not the fallback`);
    check(p, P.solve(p), where);
    assert.ok(p.nodes.every(([x, y]) => x >= 15 && x <= 345 && y >= 15 && y <= 345), `${where} fits`);
    for (let i = 0; i < p.edges.length; i++) for (let j = i + 1; j < p.edges.length; j++) {
      const [a, b] = p.edges[i], [c, d] = p.edges[j];
      assert.equal(P.crosses(p.nodes[a], p.nodes[b], p.nodes[c], p.nodes[d]), false, `${where}: lines ${i} and ${j} cross`);
    }
    if (n <= 5) small += p.edges.length; else if (n > 100 && n <= 105) big += p.edges.length;
  }
  assert.ok(big > small * 1.8, `later skies have more lines (${small} vs ${big})`);
  assert.deepEqual(P.wildSky(42), P.wildSky(42), "the same number makes the same sky");
});

test("canFinish and nextLine: a dead end is caught, and hints never lead into one", () => {
  const tent = P.pictures[0];  // stars 2 and 3 have three lines
  assert.deepEqual(P.startStars(tent).sort(), [2, 3]);
  assert.equal(P.canFinish(tent, 0, {}), false, "starting on an even star can't work");
  assert.equal(P.canFinish(tent, 2, {}), true);
  for (const p of [...P.pictures, P.wildSky(3), P.wildSky(77)]) {
    let at = P.startStars(p)[0], used = {};
    for (let k = 0; k < p.edges.length; k++) { const i = P.nextLine(p, at, used); assert.ok(i >= 0); used[i] = 1; at = p.edges[i][0] === at ? p.edges[i][1] : p.edges[i][0]; assert.ok(P.canFinish(p, at, used)); }
  }
});

test("grades, puzzle numbers and saved progress", () => {
  assert.equal(P.gradePuzzle({}), 3);
  assert.equal(P.gradePuzzle({undos: 2}), 2);
  assert.equal(P.gradePuzzle({hints: 1}), 2);
  assert.equal(P.gradePuzzle({undos: 4}), 1);
  assert.equal(P.gradePuzzle({hints: 2}), 1);
  assert.equal(P.puzzleAt(1).id, P.pictures[0].id);
  assert.equal(P.puzzleAt(P.pictures.length + 1).id, "wild-1");
  assert.deepEqual(P.cleanProgress(null), {level: 1, stars: {}});
  assert.deepEqual(P.cleanProgress({level: 9, stars: {1: 3, 2: 2, x: 1, 3: 9}}), {level: 3, stars: {1: 3, 2: 2}}, "level never runs past the next unsolved puzzle");
  assert.ok(P.LEVEL_BASE + 4999 < 10000, "puzzle numbers stay inside the Treats level range");
});
