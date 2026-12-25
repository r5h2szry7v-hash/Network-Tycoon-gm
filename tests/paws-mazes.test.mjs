// Paws maze generator: a small phone maze full of treats used to run out of open tiles and drop cats
// (about 1 maze in 3,000). These seeds reproduced it; every cat must now be placed.
import assert from "node:assert/strict";
import test from "node:test";
import * as E from "../public/paws/engine.mjs";

// Small seeded random so a maze can be rebuilt exactly.
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

for (const [level, seed] of [[24, 49708], [40, 3068], [64, 3068]]) {
  test(`Paws: level ${level} on a phone places every cat (seed ${seed})`, () => {
    const cfg = E.levelConfig(level, {phone: true}), m = E.generateMaze(cfg, seeded(seed));
    assert.equal(m.cats.length, cfg.cats.length);
    const taken = new Set([...m.items.keys(), ...m.doghouses.map(d => E.key(d.x, d.y))]);
    for (const c of m.cats) assert.ok(!taken.has(E.key(c.x, c.y)), "a cat never sits on an item or doghouse");
  });
}

// A crowded phone maze with no tile far enough from the start used to drop a cat anywhere, as close as 3 steps away
// (about 1 maze in 7,000). These seeds reproduced it; every cat must now start at least 6 steps from the dog.
for (const [level, seed] of [[40, 2177], [64, 4462]]) {
  test(`Paws: level ${level} on a phone keeps every cat 6+ steps from the start (seed ${seed})`, () => {
    const m = E.generateMaze(E.levelConfig(level, {phone: true}), seeded(seed)), d = E.distancesFrom(m.grid, m.start);
    for (const c of m.cats) assert.ok((d.get(E.key(c.x, c.y)) ?? 0) >= 6, `${c.role} is ${d.get(E.key(c.x, c.y))} steps away`);
  });
}

// Two pups, one maze (Dec 2026): the finales and, from the Kitchen on, maze 4. Every other maze is as it was.
test("Paws: only the finales and each later chapter's maze 4 are for two pups", () => {
  const duo = Array.from({length: 48}, (_, i) => i + 1).filter(l => E.levelConfig(l).duo); assert.deepEqual(duo, [8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48]);
  const m = E.generateMaze(E.levelConfig(7), seeded(1)); assert.deepEqual(m.pads, []); assert.equal(m.mate, null);
});
test("Paws: every yard has treats, is shut until its pad is pressed, and the pads can be reached in turn", () => {
  for (const level of [8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48]) for (const phone of [true, false]) for (let seed = 1; seed <= 12; seed++) {
    const cfg = E.levelConfig(level, {phone}), m = E.generateMaze(cfg, seeded(seed * 97 + level)), k = p => E.key(p.x, p.y), at = `level ${level} seed ${seed}`; assert.equal(m.pads.length, cfg.duo.pens, at);
    const all = E.shutPens(m.pads, []), out = E.distancesFrom(m.grid, m.start, all); assert.equal(all.size, m.pads.length); assert.ok(out.has(k(m.exit)) && out.has(k(m.mate)) && out.has(k(m.pads[0])), at);
    for (const [i, q] of m.pads.entries()) { assert.ok(q.cells.filter(c => E.isGoal(m.items.get(c))).length >= 2, `${at}: treats in yard ${i}`); for (const c of q.cells) assert.ok(!out.has(c) && E.fencedOff(m.pads, all, c), `${at}: yard ${i} is shut`); }
    if (m.pads[1]) assert.equal(E.distancesFrom(m.grid, m.start, E.shutPens(m.pads, [m.pads[0]])).has(k(m.pads[1])), true, `${at}: the second pad`); if (cfg.duo.relay) assert.ok(!out.has(k(m.pads[1])), `${at}: a relay's second pad is in the first yard`);
    assert.equal([...m.items.values()].filter(E.isGoal).length, m.required, at); assert.equal(m.cats.length, cfg.cats.length, at);
  }
});
test("Paws: a waiting pup draws one cat, which watches it for a while, then goes back to the chase", () => {
  const grid = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]], waiting = {x: 2, y: 1}, player = {x: 9, y: 1}, cat = {x: 4, y: 1, lastX: 5, lastY: 1, role: "chaser", home: {x: 9, y: 1}}, other = {};
  const ctx = {grid, player, waiting, facing: "right", phase: "chase", random: seeded(1), others: [other]}; let t = 0; const step = () => { const m = E.chooseDuoMove(cat, {...ctx, now: t}); cat.x = m.x; cat.y = m.y; return m.mode; };
  assert.equal(step(), "decoy"); assert.equal(cat.x, 3); assert.equal(step(), "watch"); t = E.WATCH_MS - 1; assert.equal(step(), "watch"); assert.equal(cat.x, 3, "it never reaches the pup"); t = E.WATCH_MS + 1; assert.equal(step(), "chase"); assert.equal(cat.x, 4); t += E.BORED_MS + 1; cat.x = 4; other.drawn = true; assert.equal(step(), "chase", "one cat at a time"); other.drawn = false; assert.notEqual(step(), "chase");
});
