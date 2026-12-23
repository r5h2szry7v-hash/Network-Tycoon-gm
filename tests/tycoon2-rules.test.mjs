// Network Tycoon 2 (preview) rules (public/tycoon2/rules.js) and levels (public/tycoon2/levels.js, built by
// tools/tycoon2/gen-levels.mjs): every level is solvable in par with its stored answer, its doors are reachable, the
// obvious move every time falls short after the warm-up levels, and undo, reach and Zoomly's tiles behave.
//   node --test tests/tycoon2-rules.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";

const req = createRequire(import.meta.url), R = req("../public/tycoon2/rules.js"), LEVELS = req("../public/tycoon2/levels.js");
const play = (L, moves) => { const s = R.start(L); for (const [slot, rot, at] of moves) assert.ok(R.place(s, slot, rot, at), `${L.id}: move ${slot},${rot},${at} fits`); return s; };

test("6 towns of 8 levels, in order, each with a deck, a par and a folk home", () => {
  assert.equal(LEVELS.length, 48);
  LEVELS.forEach((L, k) => { assert.equal(L.id, `${Math.floor(k / 8) + 1}-${k % 8 + 1}`); assert.equal(L.map.split("/").length, L.rows); assert.ok(L.map.split("/").every(r => r.length === L.cols));
    assert.ok(L.deck.length >= Math.max(3, L.par) && L.par >= 2, L.id); const s = R.start(L); assert.ok(R.HOMES.has(s.tiles[L.folk]), `${L.id}: folk lives in a home`); assert.ok(R.FOLKS[L.folkName]); });
});

test("every level's stored answer lights every home in exactly par pieces", () => {
  for (const L of LEVELS) { const s = play(L, L.sol); assert.ok(R.done(s), L.id); assert.equal(s.used, L.par, L.id); assert.equal(R.stars(s), 3, L.id); }
});

test("every landmark can be reached, and every home by its door, a loop, a tower or a stand", () => {
  for (const L of LEVELS) { const s = R.start(L), reach = new Set([s.depot]), q = [s.depot]; let open = i => R.GROUNDS.has(s.tiles[i]);
    const flood = () => { q.push(...reach); while (q.length) { const i = q.shift(); for (const j of R.around(i)) if (!reach.has(j) && open(j)) { reach.add(j); q.push(j); } } }; flood();
    const wheel = s.tiles.indexOf("M"); if (wheel >= 0) { assert.ok(reach.has(R.door(wheel)), `${L.id}: the wheel is on this side of the water`); assert.ok(L.map.includes("V"), L.id); open = i => R.GROUNDS.has(s.tiles[i]) || s.tiles[i] === "V"; flood(); } else assert.ok(!L.map.includes("V"), L.id);
    s.tiles.forEach((k, i) => { if (k === "K") assert.ok(reach.has(R.door(i)), `${L.id}: workshop`); if (R.HOMES.has(k)) assert.ok(reach.has(R.door(i)) || L.map.includes("P") || L.gift === "tower" || s.tiles.some((x, j) => x === "F" && R.row(j) === R.row(i)), `${L.id}: home ${i}`); });
    assert.equal(!!L.gift, L.map.includes("K"), L.id); }
});

test("playing the obvious move every time misses par, except on openers, breathers and the first two levels", () => {
  for (const L of LEVELS) if (L.n >= 3 && !L.say && L.n !== 4 && L.n !== 7) assert.ok(R.greedy(L) > L.par, `${L.id}: greedy ${R.greedy(L)} vs par ${L.par}`);
});

// A relaxed player (anything that lights something, no undo) finishes most of a town's opener, fewer of each level after it, more
// again at the breathers (4 and 7), and fewest at its last level. No level is out of their reach.
test("each town climbs, with a breather at levels 4 and 7, and no town is a cliff", async () => {
  const {casual} = await import("../tools/tycoon2/fast.mjs"), e = Object.fromEntries(LEVELS.map(L => [L.id, casual(L, 300, 3)]));
  for (let t = 1; t <= 6; t++) { const v = n => e[`${t}-${n}`]; assert.ok(v(1) >= .6, `${t}-1 is easy to start: ${v(1)}`); if (t > 1) assert.ok(v(4) > v(3) && v(4) > v(5), `${t}-4 is a breather: ${v(3)}, ${v(4)}, ${v(5)}`); assert.ok(v(7) > v(6) && v(7) > v(8), `${t}-7 is a breather: ${v(6)}, ${v(7)}, ${v(8)}`); assert.ok(v(8) >= .08 && v(8) <= .5, `${t}-8 is the hardest: ${v(8)}`); }
});

test("levels 1-4 and 1-7 are within reach but not a walkover, and no home hides behind the Depot", async () => {
  const {casual} = await import("../tools/tycoon2/fast.mjs"), e = id => casual(LEVELS.find(L => L.id === id), 1000, 11);
  assert.ok(e("1-4") >= .55 && e("1-4") <= .65, `1-4: ${e("1-4")}`); assert.ok(e("1-7") >= .55 && e("1-7") <= .72, `1-7: ${e("1-7")}`);
  for (const L of [...LEVELS, ...DAILY.towns]) { const t = tilesOf(L); assert.ok(!/[HSh]/.test(t[t.indexOf("D") - L.cols] || ""), `${L.id || L.name}: a home behind the Depot`); }
});

// Postcards are saved as moves. A level tuned after players won it keeps its earlier versions (was), where those moves still work.
test("a tuned level keeps its earlier versions, so postcards already won still draw", () => {
  const OLD = {"1-4": [[1, 2, 14], [1, 0, 16], [2, 0, 30], [0, 0, 34]], "1-7": [[0, 0, 36], [0, 1, 17], [1, 1, 8], [0, 1, 38]], "2-3": [[1, 0, 39], [1, 3, 28], [0, 1, 8], [0, 0, 9], [1, 0, 11]], "3-7": [[2, 2, 30], [1, 0, 39], [0, 3, 33], [1, 1, 22], [1, 0, 7]], "5-2": [[1, 1, 23], [2, 1, 8], [1, 0, 39], [1, 1, 28]]};
  for (const [id, moves] of Object.entries(OLD)) { const L = LEVELS.find(l => l.id === id); assert.ok(L.was.some(old => R.done(play({...L, ...old}, moves))), id); }
});

test("undo puts the network, hand and deck back exactly", () => {
  const L = LEVELS[4], s = R.start(L), before = JSON.stringify([s.net, s.hand, s.ptr, s.used]);
  const [slot, rot, at] = L.sol[0]; R.place(s, slot, rot, at); assert.notEqual(JSON.stringify([s.net, s.hand, s.ptr, s.used]), before);
  R.undo(s); assert.equal(JSON.stringify([s.net, s.hand, s.ptr, s.used]), before); assert.equal(R.undo(s), null, "nothing left to undo");
});

test("each town brings its idea, and never more than two landmarks or parks meet in one level", () => {
  const town = n => LEVELS.filter(L => L.town === n), has = (n, k) => town(n).filter(L => L.map.includes(k)).length;
  assert.equal(has(1, "F"), 4, "Maple Hollow: four fireworks towns"); assert.ok(has(2, "M") >= 6 && has(2, "B") >= 1, "Riverbend: wheels, and a plain bridge town"); assert.ok(town(3).every(L => L.deck.includes("tower")), "every Tower Hill deck has a tower");
  assert.equal(has(4, "P"), 8, "every Lantern Ridge town has a park"); assert.ok(town(5).every(L => /[ZR]/.test(L.map)) && has(5, "F") >= 6, "Zoomly's lines everywhere, rockets in most"); assert.ok(has(6, "K") >= 6, "Cogwheel Corner: workshops");
  for (const L of LEVELS) { assert.equal(L.reach, 0); assert.ok(!L.deck.includes("boost")); assert.ok(["F", "M", "K", "P"].filter(k => L.map.includes(k)).length <= 2, L.id); }
  for (const L of town(5)) { const s = R.start(L), z = s.tiles.indexOf("Z"); assert.ok(R.spots(s, "two").every(([at, rot]) => !R.cover(s, "two", rot, at).includes(z)), "nothing goes on Zoomly's tiles"); }
});

test("with a signal reach, a home past it stays dim until a booster is near", () => {
  const L = {id: "t", town: 4, n: 1, cols: 8, rows: 2, map: "HHHHHHHH/D=======", deck: ["four", "two", "boost"], reach: 3, par: 3, folk: 0, folkName: "rosa", sol: []};
  const s = R.start(L); assert.ok(R.place(s, 0, 0, 9)); assert.ok(R.place(s, 1, 0, 13));
  const {lit, dim} = R.light(s); assert.ok(lit.has(1) && lit.has(3) && !lit.has(5), "door 3 poles away lights, 5 away doesn't"); assert.ok(dim.has(5) && dim.has(6));
  assert.ok(R.place(s, 2, 0, 15)); assert.ok(R.lit(s).has(6) && R.lit(s).has(5) && R.lit(s).has(7), "a booster at the end lights the far homes");
});

test("the solver finds a way to finish from part-way through, for hints", () => {
  for (const L of [LEVELS[2], LEVELS[8], LEVELS[20], LEVELS[24], LEVELS[40]]) { const s = play(L, L.sol.slice(0, 1)), m = R.solve(s, 40); assert.ok(m && m.length, L.id); const done = play(L, [...L.sol.slice(0, 1), ...m]); assert.ok(R.done(done), L.id); }
});

const tilesOf = L => L.map.split("/").join("").split(""), DAILY = req("../public/tycoon2/daily.js");
// A wish must always be possible together with three stars, and what it points at must be in plain sight.
const checkWish = (L, name) => { const s = play(L, L.sol), w = L.wish, t = tilesOf(L); assert.ok(R.done(s) && s.used === L.par, `${name}: the answer is in par`); assert.equal(R.wishState(s), "met", `${name}: and grants the wish`); assert.ok(R.wishText(L).short.length <= 32, name);
  for (const i of w.k === "bone" ? [w.at] : w.k === "flowers" ? w.at : []) { assert.equal(t[i], ".", `${name}: on grass`); assert.ok(!/[HShDRTFMK]/.test(t[i + L.cols] || ""), `${name}: nothing stands in front of it`); }
  if (w.k === "first") assert.ok(w.by < L.par, name); };

test("wishes: every level from 1-3 on has one, but for those that bring in something new, and its stored answer grants it in par", () => {
  for (const L of LEVELS) if (L.say || L.town === 1 && L.n < 3) assert.equal(L.wish, undefined); else checkWish(L, L.id);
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

test("Town of the Day: 26 weeks from a Monday, every town solvable in par with its wish", () => {
  assert.equal(new Date(DAILY.from + "T12:00:00Z").getUTCDay(), 1); assert.equal(DAILY.towns.length, 182); assert.equal(new Set(DAILY.towns.map(L => L.name)).size, 182); assert.equal(new Set(DAILY.towns.map(L => L.map + L.deck)).size, 182);
  DAILY.towns.forEach((L, k) => { checkWish(L, `day ${k}`); assert.ok(R.greedy(L) > L.par, `day ${k}: the obvious move every time misses par`); });
});

test("Town of the Day: every week gets steadily harder from Monday to Sunday, and no look comes two days running", async () => {
  const {casual} = await import("../tools/tycoon2/fast.mjs"), T = DAILY.towns, e = T.map(L => casual(L, 2000, 7)), mean = d => e.filter((_, k) => k % 7 === d).reduce((a, x) => a + x, 0) / 26;
  e.forEach((x, k) => { if (k % 7) assert.ok(x < e[k - 1], `day ${k}: ${x} after ${e[k - 1]}`); assert.notEqual(T[k].town, T[(k + 1) % T.length].town, `day ${k}: the same look twice`); });
  for (let d = 1; d < 7; d++) assert.ok(mean(d) < mean(d - 1) - .05, `day ${d} is a clear step down`); assert.ok(mean(0) > .9 && mean(6) > .15, "gentle Mondays, and Sundays within reach");
});

// ---- landmarks and loops ----
const lab = (map, deck, gift) => R.start({id: "t", town: 1, n: 1, cols: map[0].length, rows: map.length, map: map.join("/"), deck, gift, reach: 0, par: 9, folk: -1, sol: []});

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

test("loops only count in a town with a park", () => {
  const s = lab([".....", "..H..", "..T..", "..D..", "....."], ["two"]); s.net = [1, 2, 3, 6, 8, 11, 13, 16, 18]; assert.equal(R.lit(s).size, 0);
});

test("a water wheel drops the bridges for the next piece, not the one that lights it, and Undo raises them", () => {
  const s = lab(["H..", "===", "WVW", "M.D"].concat(["==="]), ["two", "three", "two", "two"]); assert.equal(R.canPlace(s, "two", 1, 7), false);
  assert.ok(R.place(s, 1, 0, 12)); assert.equal(s.bridge, true); assert.ok(R.canPlace(s, "two", 1, 7), "down: lines cross it"); R.undo(s); assert.equal(s.bridge, false); assert.equal(R.open(s, 7), false);
});

test("a workshop puts its bonus piece in a fourth slot; it draws no card, and Undo takes it back", () => {
  const s = lab(["HHH.", "H.HK", "D==="], ["two", "three", "two", "two"], "tower"); assert.deepEqual(s.hand, ["two", "three", "two", null]); assert.ok(R.place(s, 1, 0, 9)); assert.deepEqual(s.hand, ["two", "two", "two", "tower"]);
  const ptr = s.ptr; assert.ok(R.place(s, 3, 0, 5)); assert.equal(s.hand[3], null); assert.equal(s.ptr, ptr); assert.ok(R.done(s), "the tower lights all five"); R.undo(s); assert.equal(s.hand[3], "tower"); R.undo(s); assert.equal(s.hand[3], null);
});

test("the tools' fast solver agrees with the page's rules on every level", async () => {
  const {answers} = await import("../tools/tycoon2/fast.mjs");
  for (const L of LEVELS) { const a = answers(L, 400, L.par); assert.ok(a, L.id); assert.equal(a.par, L.par, L.id); for (const w of a.wins.slice(0, 5)) assert.ok(R.done(play(L, w.moves)), L.id); }
});

test("levels lean on their idea: with it gone, the town takes more pieces or can't be lit", async () => {
  const {answers} = await import("../tools/tycoon2/fast.mjs"); for (const [id, off] of [["1-5", "noFire"], ["2-1", "noWheel"], ["2-8", "noWheel"], ["3-1", "noTower"], ["3-7", "noFire"], ["3-7", "noTower"], ["1-7", "noFire"], ["5-2", "noFire"], ["2-3", "noWheel"], ["4-1", "noLoop"], ["5-1", "noFire"], ["6-1", "noGift"], ["6-8", "noGift"]]) { const L = LEVELS.find(l => l.id === id); assert.equal(answers({...L, [off]: true}, 600, L.par), null, id); }
});
