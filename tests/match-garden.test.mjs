// Match Garden's garden (public/match/rules.js): the levels' twists and petals, and a garden that stays.
import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {existsSync} from "node:fs";
const R = createRequire(import.meta.url)("../public/match/rules.js"), items = R.categories[0].items, deal = n => R.gardenDeck(R.levelPlan(n), items, Math.random);

test("garden: calm and careful levels take turns, each with at most one twist, and every picture exists", () => {
  for (let n = 1; n <= 60; n++) {
    const p = R.levelPlan(n); assert.equal(p.petals > 0, n > 2 && n % 2 === 1, `level ${n}`); assert.deepEqual([p.cols, p.rows], R.levelShape(n)); assert.ok(p.slips[0] >= 1 && p.slips[0] < p.slips[1] + 1, `level ${n} stars`);
    if (p.petals) assert.ok(p.slips[1] < p.petals && p.petals >= 3, `level ${n}`); if (p.twist === "together") assert.ok(p.pairs <= R.TOGETHER.length, `level ${n}`);
  }
  for (const n of Object.values(R.unlockLevel)) assert.equal(R.levelPlan(n).twist, null, "a new deck gets a level of its own");
  for (const art of [...R.FLOWERS.map(f => "garden/" + f), ...R.TOGETHER.flatMap(t => t.slice(0, 2))]) assert.ok(existsSync(new URL(`../public/match/art/${art}.webp`, import.meta.url)), art);
  assert.equal(new Set(R.TOGETHER.flatMap(t => t.slice(0, 2))).size, R.TOGETHER.length * 2, "no picture belongs to two pairs");
});

test("garden: every deal has its pairs and can be finished, vines and all", () => {
  for (let n = 1; n <= 24; n++) for (let k = 0; k < 60; k++) {
    const p = R.levelPlan(n), cards = deal(n), by = {}; cards.filter(c => !c.wildflower).forEach(c => { (by[c.pair] ||= []).push(c); });
    assert.equal(cards.length, p.cols * p.rows); assert.equal(Object.keys(by).length, p.pairs); assert.ok(Object.values(by).every(q => q.length === 2 && (p.twist === "together") === (q[0].value !== q[1].value)));
    assert.equal(new Set(cards.map(c => c.id)).size, cards.length); assert.equal(cards.filter(c => c.vine).length, p.vines); assert.ok(R.solvable(p, cards));
  }
  const p = {cols: 2, rows: 2}; assert.equal(R.solvable(p, [{pair: 0, vine: true}, {pair: 0}, {pair: 1}, {pair: 1}]), true); assert.equal(R.solvable(p, [{pair: 0, vine: true}, {pair: 1}, {pair: 0}, {pair: 1, vine: true}]), false);
});

test("garden: a first look is free, a miss with a card already seen is a slip, and the breeze moves one missed card", () => {
  const p = R.levelPlan(5), cards = deal(5), start = cards.findIndex(c => !c.wildflower), other = i => cards.findIndex((c, j) => j !== i && !c.matched && c.pair !== cards[i].pair && !c.seen), order = cards.slice();
  const b = other(start), first = R.turn(p, cards, start, b, Math.random); assert.deepEqual([first.hit, first.slip], [false, false]);
  const [from, to] = first.swap; assert.ok(from === start || from === b); assert.ok(to !== start && to !== b && !cards[from].matched); assert.equal(cards[to], order[from]); assert.equal(cards[from], order[to]); assert.equal(cards.filter((c, i) => c !== order[i]).length, 2);
  const seen = cards.findIndex(c => c.seen); assert.equal(R.turn(p, cards, seen, other(seen), Math.random).slip, true);
});

test("garden: a match frees the vines right beside it and no others", () => {
  const p = R.levelPlan(7); for (let k = 0; k < 100; k++) {
    const cards = deal(7), open = cards.map((c, i) => i).filter(i => !cards[i].vine), a = open.find(i => open.some(j => j !== i && cards[j].pair === cards[i].pair)), b = open.find(j => j !== a && cards[j].pair === cards[a].pair), near = new Set([...R.beside(p, a), ...R.beside(p, b)]), want = cards.filter((c, i) => c.vine && near.has(i));
    assert.deepEqual(R.turn(p, cards, a, b, Math.random).freed, want); assert.ok(want.every(c => !c.vine)); assert.equal(R.freed(p, cards).length, 0);
  }
});

test("garden: what is planted stays and grows for two days, and an older player starts with the pairs they found", () => {
  const g = R.firstGarden(3); assert.equal(g.f.length, 8 + 8 + 10); assert.equal(R.grown(g, 0, 100), 1); assert.equal(R.firstGarden(0).f, ""); assert.equal(R.firstGarden(500).f.length, R.GARDEN_SIZE * 3);
  const i = R.plantFlower(g, 3, 100); assert.equal(i, 26); assert.equal(g.f[26], "d"); R.plantFlower(g, 0, 101); assert.ok(R.grown(g, 26, 100) < R.grown(g, 26, 101) && R.grown(g, 26, 101) < R.grown(g, 26, 102)); assert.equal(R.grown(g, 26, 500), 1); assert.ok(R.grown(g, 27, 101) < R.grown(g, 26, 101)); assert.equal(R.grown(g, 26, 90), R.grown(g, 26, 100), "a clock set back never shrinks a plant");
  for (let d = 102; d < 120; d++) R.plantFlower(g, 1, d); assert.equal(g.d.length, 3, "the save keeps only the days that still matter"); assert.equal(R.grown(g, 26, 119), 1); assert.equal(g.f.length, 46);
});
