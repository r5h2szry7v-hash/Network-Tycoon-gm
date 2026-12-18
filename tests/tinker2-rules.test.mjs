// Tinker Factory rebuild prototype: the machine (public/tinker2/rules.js) and workshop 1 (public/tinker2/levels.js,
// built by tools/tinker2/build-levels.mjs). Every level wins with its stored answer in par, nothing wins with no parts,
// par is the true fewest parts, a 3-star answer exists, most placements fail, and a run gives the same result each time.
//   node --test tests/tinker2-rules.test.mjs
import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const req = createRequire(import.meta.url), T = req("../public/tinker2/rules.js"), LEVELS = req("../public/tinker2/levels.js");

test("workshop 1 has 8 levels with unique ids", () => {
  assert.equal(LEVELS.length, 8);
  assert.equal(new Set(LEVELS.map(L => L.id)).size, 8);
});

for (const L of LEVELS) test(`level ${L.id} ${L.name}: answer wins in par with the bolt, empty fails, par is the fewest`, () => {
  const r = T.run(L, L.answer);
  assert.ok(r.win, "stored answer wins");
  assert.equal(r.parts, L.par);
  assert.equal(T.stars(L, r), 3, "the answer earns all three stars");
  assert.equal(T.run(L, []).win, false, "no parts never wins");
  const s = T.solve(L);
  assert.equal(s.par, L.par);
  assert.ok(s.wins.length / s.total <= .5, `at most half the placements win (${s.wins.length}/${s.total})`);
});

test("the same placement gives the same run every time", () => {
  const L = LEVELS[LEVELS.length - 1], a = T.run(L, L.answer), b = T.run(L, L.answer);
  assert.deepEqual(a, b);
});

test("stars: a win without the bolt or over par loses a star each", () => {
  const L = LEVELS.find(v => v.bolt);
  assert.equal(T.stars(L, {win: true, bolt: false, parts: L.par}), 2);
  assert.equal(T.stars(L, {win: true, bolt: true, parts: L.par + 1}), 2);
  assert.equal(T.stars(L, {win: false, bolt: true, parts: 0}), 0);
});
