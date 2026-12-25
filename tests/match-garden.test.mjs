// "A garden that remembers" (public/match/garden-rules.mjs): Match Garden's small, unlisted test boards.
import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {LEVELS, FLOWERS, TOGETHER, deal, turn, freed, beside, pairsOf, plant, grown, solvable} from "../public/match/garden-rules.mjs";

test("garden test: calm and careful boards take turns, each with one twist, and every picture exists", () => {
  assert.deepEqual(LEVELS.map(l => !!l.petals), [false, false, true, false, true, false, true, false]);
  assert.ok(LEVELS.every(l => l.cols * l.rows % 2 === 0 && pairsOf(l) <= FLOWERS.length && (l.twist !== "together" || pairsOf(l) <= TOGETHER.length)));
  for (const art of [...FLOWERS.map(f => "garden/" + f), ...TOGETHER.flatMap(t => t.slice(0, 2))]) assert.ok(existsSync(new URL(`../public/match/art/${art}.webp`, import.meta.url)), art);
  assert.equal(new Set(TOGETHER.flatMap(t => t.slice(0, 2))).size, TOGETHER.length * 2, "no picture belongs to two pairs");
});

test("garden test: every deal has its pairs and can be finished, vines and all", () => {
  LEVELS.forEach((lv, i) => { for (let k = 0; k < 200; k++) {
    const cards = deal(i + 1), by = {}; cards.forEach(c => { (by[c.pair] ||= []).push(c); });
    assert.equal(cards.length, lv.cols * lv.rows); assert.ok(Object.values(by).every(p => p.length === 2 && p[0].plant === p[1].plant && (lv.twist === "together") === (p[0].art !== p[1].art)));
    assert.equal(cards.filter(c => c.vine).length, lv.vines || 0); assert.ok(solvable(lv, cards));
  } });
  const lv = {cols: 2, rows: 2}; assert.equal(solvable(lv, [{pair: 0, vine: true}, {pair: 0}, {pair: 1}, {pair: 1}]), true); assert.equal(solvable(lv, [{pair: 0, vine: true}, {pair: 1}, {pair: 0}, {pair: 1, vine: true}]), false);
});

test("garden test: a first look is free, a miss with a card already seen costs a petal, and the breeze moves one missed card", () => {
  const careful = LEVELS[4], cards = deal(5), other = i => cards.findIndex((c, j) => j !== i && c.pair !== cards[i].pair && !c.seen), order = cards.slice();
  const b = other(0), first = turn(careful, cards, 0, b); assert.deepEqual([first.hit, first.petal], [false, false]);
  const [from, to] = first.swap; assert.ok(from === 0 || from === b); assert.ok(to !== 0 && to !== b); assert.equal(cards[to], order[from]); assert.equal(cards[from], order[to]); assert.equal(cards.filter((c, i) => c !== order[i]).length, 2);
  const seen = cards.findIndex(c => c.seen); assert.equal(turn(careful, cards, seen, other(seen)).petal, true);
  const calm = deal(4), x = calm.findIndex(c => c.pair !== calm[0].pair); turn(LEVELS[3], calm, 0, x); const s = calm.findIndex(c => c.seen); assert.equal(turn(LEVELS[3], calm, s, calm.findIndex(c => c.pair !== calm[s].pair)).petal, false, "calm boards can't be lost");
});

test("garden test: a match frees the vines right beside it and no others", () => {
  const lv = LEVELS[5]; for (let k = 0; k < 100; k++) {
    const cards = deal(6), open = cards.map((c, i) => i).filter(i => !cards[i].vine), a = open.find(i => open.some(j => j !== i && cards[j].pair === cards[i].pair)), b = open.find(j => j !== a && cards[j].pair === cards[a].pair), near = new Set([...beside(lv, a), ...beside(lv, b)]), want = cards.filter((c, i) => c.vine && near.has(i));
    assert.deepEqual(turn(lv, cards, a, b).freed, want); assert.ok(want.every(c => !c.vine)); assert.equal(freed(lv, cards).length, 0);
  }
});

test("garden test: what is planted stays, keeps its age when a board is played again, and grows for two days", () => {
  const g = {plants: {}, done: {}}; plant(g, 1, 0, "rose", 100); plant(g, 1, 0, "daisy", 105); assert.deepEqual(g.plants, {"1-0": ["daisy", 100]});
  assert.ok(grown(100, 100) < grown(100, 101) && grown(100, 101) < grown(100, 102)); assert.equal(grown(100, 500), 1); assert.equal(grown(100, 90), grown(100, 100), "a clock set back never shrinks a plant");
  const gcd = (a, b) => b ? gcd(b, a % b) : a; assert.equal(gcd(LEVELS.reduce((n, l) => n + pairsOf(l), 0), 34), 1, "garden.mjs gives out the spots in steps of 34, so that must share no factor with their number");
});

test("garden test: it is not linked, not indexed and not in the app", () => {
  const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
  assert.match(read("public/match/garden.html"), /name="robots" content="noindex"/); for (const f of ["public/index.html", "public/match/index.html", "public/sitemap.xml"]) assert.ok(!read(f).includes("match/garden.html"), f); assert.match(read("tools/app/build-app.mjs"), /match\/garden\.html/);
});
