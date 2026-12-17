// Network Tycoon 2 (preview) rules (public/tycoon2/rules.js): every town builds with every front door reachable, the
// placing rules hold, and a careful player and a careless one both get through every town, and care scores more.
//   node --test tests/tycoon2-rules.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";

const R = createRequire(import.meta.url)("../public/tycoon2/rules.js");

// Plays a whole town. careful: picks the card and spot that light the most homes; careless: any spot at random.
function play(n, seed, careful, run) {
  const s = R.newSeason(n, seed), rand = R.rng((seed || 1) * 31 + run);
  while (!s.done) {
    while (s.pick < R.picksToday(s) && !s.done) {
      R.deal(s); if (s.hand.every(k => !R.spots(s, k).length)) R.reroll(s);
      let best = null;
      const base = R.score(s);
      for (const k of s.hand) for (const [at, rot] of R.spots(s, k)) {
        // Careful: how many more homes are bright after this piece; careless: anything.
        let v = rand(); if (careful) { const c = JSON.parse(JSON.stringify(s)); R.place(c, k, rot, at); v = R.score(c) - base + rand() * .1; }
        if (!best || v > best.v) best = {k, at, rot, v}; }
      if (!best) break; R.place(s, best.k, best.rot, best.at);
    }
    R.endDay(s);
  }
  return s;
}

test("every town builds, with each front door on open ground the Depot can reach", () => {
  const seeds = [...R.SEASONS.map(d => [d.id, undefined]), ...Array.from({length: 60}, (_, k) => [0, 5000 + (k + 1) * 37])];
  for (const [n, seed] of seeds) {
    const s = R.newSeason(n, seed), reach = new Set([s.depot]), q = [s.depot];
    while (q.length) { const i = q.shift(); for (const j of R.around(i)) if (!reach.has(j) && R.GROUNDS.has(s.tiles[j])) { reach.add(j); q.push(j); } }
    const homes = s.tiles.map((k, i) => R.HOMES.has(k) ? i : -1).filter(i => i >= 0);
    assert.equal(homes.length, R.seasonDef(n).homes, `town ${n}/${seed} home count`);
    for (const h of homes) assert.ok(reach.has(R.door(h)), `town ${n}/${seed}: home ${h} has no reachable door`);
    assert.equal(Object.keys(s.folks).length, 2, "two townsfolk");
    assert.ok(Object.keys(R.PIECES).some(k => R.spots(s, k).length), "something fits on day one");
  }
});

test("pieces go on open ground touching your lines, and light homes whose door they pass", () => {
  const s = R.newSeason(1), depot = s.depot;
  assert.equal(R.canPlace(s, "two", 0, depot), false, "not on the Depot");
  assert.equal(R.canPlace(s, "two", 0, 0), false, "not away from your lines");
  const [at, rot] = R.spots(s, "three")[0], lights = R.wouldLight(s, "three", rot, at), res = R.place(s, "three", rot, at);
  assert.deepEqual(res.lit.sort(), lights.sort());
  for (const h of res.lit) assert.ok(s.net.includes(R.door(h)) || s.towers.some(t => R.covers(t, h)));
  assert.equal(R.canPlace(s, "two", 0, at), false, "not on top of a line");
});

test("Zoomly claims homes at night only in towns with a rival, and never a home you lit", () => {
  const quiet = R.newSeason(1); R.endDay(quiet); assert.equal(quiet.claimed.length, 0);
  const first = R.newSeason(2); assert.equal(R.night(first).cells.length, 0, "Zoomly waits out the first night");
  const s = R.newSeason(2); s.day = 2; for (let d = 0; d < 4; d++) { const owned = new Set(s.owned), out = R.night(s); for (const h of out.claimed) assert.ok(!owned.has(h)); }
  assert.ok(s.claimed.length > 0, "Zoomly gets somewhere in four nights");
});

test("a Speed Wave slows far homes, and a booster near them makes them fast again", () => {
  const s = R.newSeason(3); let guard = 0;
  // Run one long line up the board from the Depot, then switch on the wave.
  while (guard++ < 30) { const opts = R.spots(s, "two").sort((a, b) => R.row(a[0]) - R.row(b[0])); if (!opts.length) break; R.place(s, "two", opts[0][1], opts[0][0]); if (Math.max(...R.lineDistance(s).values()) > R.SLOW_DIST + 2 && R.slowHomes({...s, day: 3}).length) break; }
  s.day = 3; const slow = R.slowHomes(s); assert.ok(slow.length > 0, "some far homes go slow");
  const far = [...R.lineDistance(s)].filter(([, d]) => d > R.SLOW_DIST).map(([i]) => i), spot = R.spots(s, "boost").find(([at]) => far.some(f => R.dist(f, at) === 1));
  assert.ok(spot, "room for a booster next to the far lines"); R.place(s, "boost", 0, spot[0]);
  assert.ok(R.slowHomes(s).length < slow.length, "the booster speeds some up");
});

test("you see the next hand, it becomes your hand, and wrenches buy one more piece today", () => {
  const s = R.newSeason(1); R.deal(s); const next = s.next.slice(); assert.equal(next.length, 3);
  const [at, rot] = R.spots(s, s.hand[0])[0]; R.place(s, s.hand[0], rot, at); R.deal(s); assert.deepEqual(s.hand, next);
  assert.deepEqual(s.next, [], "no next hand after the day's last piece");
  assert.equal(R.buyExtra(s), false, "not without wrenches"); s.wrenches = R.EXTRA_COST; assert.equal(R.buyExtra(s), true);
  assert.equal(R.picksToday(s), R.PICKS_PER_DAY + 1); assert.equal(s.wrenches, 0); assert.equal(s.next.length, 3, "the bought piece comes with a next hand");
});

test("a hint names a card and a spot that fit, and lights homes when it can", () => {
  for (const def of R.SEASONS) { const s = R.newSeason(def.id); R.deal(s); const m = R.bestMove(s);
    assert.ok(m && R.canPlace(s, s.hand[m.card], m.rot, m.at), def.name); assert.equal(m.kind, s.hand[m.card]);
    const most = Math.max(...s.hand.flatMap(k => R.spots(s, k).map(([at, rot]) => R.wouldLight(s, k, rot, at).length)));
    if (most > 0) assert.ok(m.lit > 0, `${def.name}: the hint lights something`); assert.equal(s.hints, R.HINTS); }
});

test("every town can be finished, and care earns more stars than chance", () => {
  for (const def of [...R.SEASONS, R.ENDLESS]) {
    const seeds = def.id ? [undefined] : [5037, 5074, 5111, 5148, 5185];
    for (const seed of seeds) {
      let careful = 0, careless = 0, runs = 12;
      for (let k = 0; k < runs; k++) { const a = play(def.id, seed, true, k), b = play(def.id, seed, false, k); assert.ok(a.done && b.done); careful += R.score(a); careless += R.score(b); }
      assert.ok(careful / runs >= def.stars[0] + 1, `${def.name}: careful play clears the first star with room (${careful / runs})`);
      assert.ok(careful > careless, `${def.name} (${seed}): care beats chance (${careful / runs} vs ${careless / runs})`);
    }
  }
});
