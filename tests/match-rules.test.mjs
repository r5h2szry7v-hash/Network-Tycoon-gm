// Match Garden's rules (public/match/rules.js), the same file the page runs.
//
//   node --test tests/match-rules.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const R = createRequire(import.meta.url)("../public/match/rules.js");

// A small seeded random (mulberry32) so shuffles repeat.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const maxPairs = Math.max(...Array.from({length: 200}, (_, i) => R.pairsFor(...R.levelShape(i + 1))));

test("boards grow over the first ten levels, then cycle through bigger ones", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 10].map(R.levelShape),
    [[4, 4], [4, 4], [4, 5], [4, 5], [5, 5], [5, 5], [5, 6], [5, 6]]);
  assert.deepEqual([11, 12, 13, 14, 15, 16].map(R.levelShape), [[5, 6], [6, 6], [5, 5], [6, 6], [5, 6], [5, 6]]);
  assert.equal(maxPairs, 18);
});

test("every deck has enough different faces for the biggest board, and every unlock names a deck", () => {
  const ids = R.categories.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, "deck ids are unique");
  for (const deck of R.categories) {
    assert.ok(new Set(deck.items).size >= maxPairs, `${deck.id} has ${new Set(deck.items).size} different faces`);
  }
  for (const id of [...Object.keys(R.unlockXp), ...Object.keys(R.unlockLevel)]) assert.ok(ids.includes(id), id);
});

test("a level's board holds each face exactly twice, plus a matched wildflower in the middle of an odd board", () => {
  for (let level = 1; level <= 40; level++) {
    const [cols, rows] = R.levelShape(level), pairs = R.pairsFor(cols, rows);
    for (const deckDef of R.categories) {
      const deck = R.layDeck(R.levelFaces(deckDef.items, pairs, seeded(level * 31 + deckDef.id.length)), cols, rows);
      assert.equal(deck.length, cols * rows);
      assert.deepEqual(deck.map(card => card.id).sort((a, b) => a - b), deck.map((_, i) => i), "ids are 0..n-1");
      const counts = {};
      for (const card of deck.filter(card => !card.wildflower)) counts[card.value] = (counts[card.value] ?? 0) + 1;
      assert.equal(Object.keys(counts).length, pairs);
      assert.ok(Object.values(counts).every(n => n === 2));
      const wild = deck.filter(card => card.wildflower);
      assert.equal(wild.length, cols * rows % 2);
      if (wild.length) assert.ok(wild[0].matched && deck.indexOf(wild[0]) === Math.floor((deck.length - 1) / 2));
    }
  }
});

test("the shuffle is fair: every face lands in every position about equally often", () => {
  const items = ["a", "b", "c", "d"], counts = items.map(() => [0, 0, 0, 0]), random = seeded(7), runs = 40000;
  for (let i = 0; i < runs; i++) R.shuffle(items, random).forEach((item, pos) => counts[items.indexOf(item)][pos]++);
  for (const row of counts) for (const n of row) assert.ok(Math.abs(n / runs - 0.25) < 0.01, `${n / runs}`);
});

test("scoring: pairs, stars, rewards and the Daily penalty", () => {
  assert.equal(R.pairScore(1, 1), 30);
  assert.equal(R.pairScore(11, 1), 24);
  assert.equal(R.pairScore(200, 1), 10, "never under 10");
  assert.deepEqual(R.starTargets(8), [40, 80]);
  assert.deepEqual(R.starTargets(18), [63, 110]);
  assert.deepEqual([40, 41, 80, 81].map(s => R.starsFor(s, 8)), [3, 2, 2, 1]);
  assert.equal(R.winReward(60, 1), 40);
  assert.equal(R.winReward(0, 10), 35);
  assert.equal(R.winReward(-5, 1), 20, "no negative time bonus");
  assert.equal(R.loseConsolation(5), 10);
  assert.equal(R.dailyPenalty(8, 8, 40), 0, "a perfect daily costs nothing");
  assert.equal(R.dailyPenalty(10, 8, 45), 2 * 14 + 5 * 2);
});

test("titles every three levels, and helpers cost XP", () => {
  assert.equal(R.rankName(0), "Curious Clicker");
  assert.equal(R.rankName(3), "Pair Scout");
  assert.equal(R.rankName(999), "Match Garden Legend");
  assert.deepEqual(R.HELPER_COSTS, {hint: 12, reveal: 25, time: 18});
});

test("decks unlock by XP and by level, once", () => {
  assert.deepEqual(R.decksUnlockedByXp(249, []), []);
  assert.deepEqual(R.decksUnlockedByXp(500, ["space"]), ["sports"]);
  assert.deepEqual(R.decksUnlockedAtLevel(12, []), []);
  assert.deepEqual(R.decksUnlockedAtLevel(16, ["shapes"]), ["words"]);
});

test("deck rotation never repeats a deck twice in a row, and an introduction level plays its new deck", () => {
  const unlocked = ["garden", "ocean", "critters", "treats", "weather"];
  let last = null;
  for (let level = 1; level <= 60; level++) {
    const deck = R.pickCategory(level, unlocked, last);
    assert.ok(unlocked.includes(deck.id));
    assert.notEqual(deck.id, last, `level ${level}`);
    last = deck.id;
  }
  assert.equal(R.pickCategory(13, [...unlocked, "shapes"], "garden").id, "shapes");
  assert.equal(R.pickCategory(3, ["garden"], "garden").id, "garden", "with one deck it repeats");
});
