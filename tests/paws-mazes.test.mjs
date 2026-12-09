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
