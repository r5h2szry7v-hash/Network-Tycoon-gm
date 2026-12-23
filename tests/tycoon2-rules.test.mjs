// Network Tycoon 2 (preview) rules (public/tycoon2/rules.js) and levels (public/tycoon2/levels.js, built by
// tools/tycoon2/gen-levels.mjs): every level is solvable in par with its stored answer, its doors are reachable, the
// obvious move every time falls short after the warm-up levels, and undo, reach and Zoomly's tiles behave.
//   node --test tests/tycoon2-rules.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";

const req = createRequire(import.meta.url), R = req("../public/tycoon2/rules.js"), LEVELS = req("../public/tycoon2/levels.js");
const play = (L, moves) => { const s = R.start(L); for (const [slot, rot, at] of moves) assert.ok(R.place(s, slot, rot, at), `${L.id}: move ${slot},${rot},${at} fits`); return s; };

test("5 towns of 8 levels, in order, each with a deck, a par and a folk home", () => {
  assert.equal(LEVELS.length, 40);
  LEVELS.forEach((L, k) => { assert.equal(L.id, `${Math.floor(k / 8) + 1}-${k % 8 + 1}`); assert.equal(L.map.split("/").length, L.rows); assert.ok(L.map.split("/").every(r => r.length === L.cols));
    assert.ok(L.deck.length >= Math.max(3, L.par) && L.par >= 2, L.id); const s = R.start(L); assert.ok(R.HOMES.has(s.tiles[L.folk]), `${L.id}: folk lives in a home`); assert.ok(R.FOLKS[L.folkName]); });
});

test("every level's stored answer lights every home in exactly par pieces", () => {
  for (const L of LEVELS) { const s = play(L, L.sol); assert.ok(R.done(s), L.id); assert.equal(s.used, L.par, L.id); assert.equal(R.stars(s), 3, L.id); }
});

test("every front door is reachable over open ground from the Depot", () => {
  for (const L of LEVELS) { const s = R.start(L), reach = new Set([s.depot]), q = [s.depot];
    while (q.length) { const i = q.shift(); for (const j of R.around(i)) if (!reach.has(j) && R.GROUNDS.has(s.tiles[j])) { reach.add(j); q.push(j); } }
    s.tiles.forEach((k, h) => { if (R.HOMES.has(k)) assert.ok(reach.has(R.door(h)), `${L.id}: home ${h}`); }); }
});

test("after the first two levels of a town, playing the obvious move every time misses par", () => {
  for (const L of LEVELS) if (L.n >= 3) assert.ok(R.greedy(L) > L.par, `${L.id}: greedy ${R.greedy(L)} vs par ${L.par}`);
});

test("undo puts the network, hand and deck back exactly", () => {
  const L = LEVELS[4], s = R.start(L), before = JSON.stringify([s.net, s.hand, s.ptr, s.used]);
  const [slot, rot, at] = L.sol[0]; R.place(s, slot, rot, at); assert.notEqual(JSON.stringify([s.net, s.hand, s.ptr, s.used]), before);
  R.undo(s); assert.equal(JSON.stringify([s.net, s.hand, s.ptr, s.used]), before); assert.equal(R.undo(s), null, "nothing left to undo");
});

test("each town brings its idea: water, towers, signal reach, Zoomly's tiles", () => {
  const town = n => LEVELS.filter(L => L.town === n);
  assert.ok(town(2).some(L => L.map.includes("W") && L.map.includes("B")), "Riverbend has water and bridges");
  assert.ok(town(3).every(L => L.deck.includes("tower")), "every Tower Hill deck has a tower");
  assert.ok(town(4).some(L => L.reach > 0 && L.deck.includes("boost")), "Lantern Ridge has reach and boosters");
  for (const L of town(5)) { assert.ok(L.map.includes("Z"), `${L.id} has Zoomly's lines`); const s = R.start(L), z = s.tiles.indexOf("Z"); assert.ok(R.spots(s, "two").every(([at, rot]) => !R.cover(s, "two", rot, at).includes(z)), "nothing goes on Zoomly's tiles"); }
});

test("with a signal reach, a home past it stays dim until a booster is near", () => {
  const L = {id: "t", town: 4, n: 1, cols: 8, rows: 2, map: "HHHHHHHH/D=======", deck: ["four", "two", "boost"], reach: 3, par: 3, folk: 0, folkName: "rosa", sol: []};
  const s = R.start(L); assert.ok(R.place(s, 0, 0, 9)); assert.ok(R.place(s, 1, 0, 13));
  const {lit, dim} = R.light(s); assert.ok(lit.has(1) && lit.has(3) && !lit.has(5), "door 3 poles away lights, 5 away doesn't"); assert.ok(dim.has(5) && dim.has(6));
  assert.ok(R.place(s, 2, 0, 15)); assert.ok(R.lit(s).has(6) && R.lit(s).has(5) && R.lit(s).has(7), "a booster at the end lights the far homes");
});

test("the solver finds a way to finish from part-way through, for hints", () => {
  for (const L of [LEVELS[2], LEVELS[10], LEVELS[20]]) { const s = play(L, L.sol.slice(0, 1)), m = R.solve(s, 40); assert.ok(m && m.length, L.id); const done = play(L, [...L.sol.slice(0, 1), ...m]); assert.ok(R.done(done), L.id); }
});

const tilesOf = L => L.map.split("/").join("").split(""), DAILY = req("../public/tycoon2/daily.js");
// A wish must always be possible together with three stars, and what it points at must be in plain sight.
const checkWish = (L, name) => { const s = play(L, L.sol), w = L.wish, t = tilesOf(L); assert.ok(R.done(s) && s.used === L.par, `${name}: the answer is in par`); assert.equal(R.wishState(s), "met", `${name}: and grants the wish`); assert.ok(R.wishText(L).short.length <= 32, name);
  for (const i of w.k === "bone" ? [w.at] : w.k === "flowers" ? w.at : []) { assert.equal(t[i], ".", `${name}: on grass`); assert.ok(!/[HShDRT]/.test(t[i + L.cols] || ""), `${name}: nothing stands in front of it`); }
  if (w.k === "first") assert.ok(w.by < L.par, name); };

test("wishes: every level from 1-3 on has one, and its stored answer grants it in par", () => {
  for (const L of LEVELS) if (L.town === 1 && L.n < 3) assert.equal(L.wish, undefined); else checkWish(L, L.id);
  assert.deepEqual([...new Set(LEVELS.map(L => L.wish?.k).filter(Boolean))].sort(), ["big", "bone", "first", "flowers"]);
});

test("wishes: granted, missed and undone, from the pieces on the board", () => {
  const base = {id: "t", town: 1, n: 3, cols: 5, rows: 3, map: "HHH../===../D....", deck: ["two", "three", "two", "two"], reach: 0, par: 2, folk: 2, folkName: "okafor", sol: []}, on = wish => R.start({...base, wish});
  let s = on({k: "bone", at: 11}); assert.equal(R.wishState(s), "open"); R.place(s, 0, 0, 11); assert.equal(R.wishState(s), "met"); R.undo(s); assert.equal(R.wishState(s), "open");
  s = on({k: "flowers", at: [11, 12]}); R.place(s, 0, 0, 11); assert.equal(R.wishState(s), "lost"); R.undo(s); R.place(s, 1, 0, 5); assert.ok(R.done(s)); assert.equal(R.wishState(s), "met");
  s = on({k: "big", n: 3}); R.place(s, 1, 0, 5); assert.equal(R.wishState(s), "met");
  s = on({k: "first", by: 1}); R.place(s, 0, 0, 5); assert.equal(R.wishState(s), "lost", "piece 1 lit two homes, not the Okafors\u2019"); R.undo(s); R.place(s, 1, 0, 5); assert.equal(R.wishState(s), "met");
  assert.equal(R.wishText({...base, wish: {k: "first", by: 1}}).short, "The Okafors\u2019 home by piece 1"); assert.equal(R.wishState(R.start(base)), null);
});

test("Town of the Day: 26 weeks from a Monday, every town solvable in par with its wish, growing through the week", () => {
  assert.equal(new Date(DAILY.from + "T12:00:00Z").getUTCDay(), 1); assert.equal(DAILY.towns.length, 182); assert.equal(new Set(DAILY.towns.map(L => L.name)).size, 182); assert.equal(new Set(DAILY.towns.map(L => L.map + L.deck)).size, 182);
  DAILY.towns.forEach((L, k) => { checkWish(L, `day ${k}`); assert.ok(R.greedy(L) > L.par, `day ${k}: the obvious move every time misses par`); });
  const par = d => DAILY.towns.filter((_, k) => k % 7 === d).reduce((a, L) => a + L.par, 0) / 26; for (let d = 1; d < 7; d++) assert.ok(par(d) >= par(d - 1), "each day is at least as long as the one before");
});

// ---- the unlisted test towns for fireworks stands and loops (/tycoon2/?lab) ----
const LAB = req("../public/tycoon2/lab.js");
const lab = (map, deck) => R.start({id: "t", town: 1, n: 1, cols: map[0].length, rows: map.length, map: map.join("/"), deck, reach: 0, par: 9, folk: -1, sol: []});

test("a lit fireworks stand lights every home in its row, across water, and Undo takes it back", () => {
  const s = lab(["F.WHH", "==W==", "D=W=="], ["two", "two", "two"]); assert.deepEqual(R.wouldLight(s, "two", 0, 5), [3, 4], "the preview counts the row");
  const res = R.place(s, 0, 0, 5); assert.deepEqual(res.lit, [3, 4]); assert.ok(R.done(s)); assert.equal(R.chain(s).via.get(3).k, "fire"); R.undo(s); assert.equal(R.lit(s).size, 0);
});

test("a closed loop lights what is inside; a gap, or two lines touching only at a corner, does not close it", () => {
  const s = lab([".....", "..H..", "..P..", "..D..", "....."], ["two"]), ring = [1, 2, 3, 6, 8, 11, 13, 16, 18];
  s.net = ring.slice(); assert.deepEqual([...R.enclosed(s)].sort((a, b) => a - b), [7, 12]); assert.ok(R.lit(s).has(7));
  s.net = ring.filter(i => i !== 3); assert.equal(R.enclosed(s).size, 0, "the corner tile is part of the loop"); assert.equal(R.lit(s).size, 0);
});

test("a stand inside a loop goes off when the loop closes: loop first, then the row", () => {
  const s = lab(["....W..", ".F..WHH", ".P..W..", ".D..W..", "====W.."], ["two"]); s.net = [0, 1, 2, 7, 9, 14, 16, 21, 23]; const {via} = R.chain(s);
  assert.deepEqual([via.get(8).k, via.get(12).k, via.get(12).from], ["loop", "fire", 8]); assert.ok(via.get(12).wave > via.get(8).wave); assert.ok(R.done(s));
});

test("ten test towns: the stored answer is in par, and the towns after each idea's first need planning", () => {
  assert.equal(LAB.length, 10); LAB.forEach((L, k) => { const s = play(L, L.sol); assert.ok(R.done(s), L.name); assert.equal(s.used, L.par, L.name); if (k && k !== 4) assert.ok(R.greedy(L) > L.par, `${L.name}: the obvious move every time misses par`); });
});
