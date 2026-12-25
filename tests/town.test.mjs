// Mack and Pooch's town (public/town.js): how lit each building is, from this device's visits and cleared levels.
import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {PLACES, townProgress} from "../public/town.js";
import {FAVOR_TREATS, CHAPTERS, creditPack, nearGoal, readRoad, recordFeat, roadState, settleRoad, writeRoad} from "../public/road.js";
import {favorOn, favorToday, recordFavor} from "../public/favors.js";
import {NEIGHBORS, SAYS, neighbors} from "../public/story-lines.js";
import {sameMap} from "../public/story-save.js";
import {SAYS_THREE, TALES_THREE} from "../public/story-three.js";

const store = data => ({getItem: key => key in data ? data[key] : null});
const cleared = (game, n) => Object.fromEntries([...Array(n).keys()].map(i => [game + ":" + (i + 1), 1]));

test("an unplayed game is dark and a first visit turns its porch lamp on", () => {
  const tiers = townProgress(store({"nt-visits-paws": JSON.stringify({first: 100, last: 100})}));
  assert.equal(tiers.flow, 0);
  assert.equal(tiers.paws, 1);
});

test("cleared levels and return days light the windows, then the festival lights", () => {
  const tiers = townProgress(store({
    "nt-treats": JSON.stringify({total: 0, cleared: {...cleared("flow", 3), ...cleared("match", 10)}}),
    "nt-visits-rescue": JSON.stringify({first: 100, last: 102}),
    "nt-visits-tinker": JSON.stringify({first: 100, last: 107})
  }));
  assert.deepEqual([tiers.flow, tiers.match, tiers.rescue, tiers.tinker], [2, 3, 2, 3]);
});

test("players from before visit tracking still count through each game's own save", () => {
  assert.equal(townProgress(store({greatFlowExpedition: "{}"})).flow, 1);
});

test("a broken save never stops the town from drawing", () => {
  assert.equal(townProgress(store({"nt-treats": "{oops", "nt-visits-flow": "nope"})).flow, 0);
});

// Explore the City was retired on Dec 10 2026, and the original Network Tycoon on Dec 17 2026: old links to either go
// to Network Tycoon 2. The original's code stays in the repo and the build, but its files are not uploaded.
test("retired pages redirect to Network Tycoon 2, and the original Network Tycoon is not uploaded", () => {
  const hosting = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url))).hosting;
  for (const source of ["/rebuild", "/rebuild/**", "/tycoon", "/tycoon/**"]) assert.ok(hosting.redirects.some(r => r.source === source && r.destination === "/tycoon2/"), source);
  for (const path of ["tycoon/**", "images/tycoon/**", "images/key-art/tycoon.webp", "og/tycoon.jpg"]) assert.ok(hosting.ignore.includes(path), path);
  // The original Tinker Factory went the same way (Dec 2026): the rebuilt game at /tinker2/ replaces it, Daily Pack included.
  for (const source of ["/tinker", "/tinker/**"]) assert.ok(hosting.redirects.some(r => r.source === source && r.destination === "/tinker2/"), source);
  assert.ok(hosting.ignore.includes("tinker/**"));
});

// Network Tycoon 2 is the town's tower, where every network line meets; its cleared levels light it like any game.
test("Network Tycoon 2's cleared levels light the tower", () => {
  const tiers = townProgress(store({"nt-treats": JSON.stringify({total: 0, cleared: cleared("tycoon2", 3)})}));
  assert.equal(tiers.tycoon2, 2); assert.equal(tiers.tycoon, undefined);
});

// Critter Rescue has eight numbered levels but endless new trails, so its own win tally feeds the road and the lights.
test("Critter Rescue wins in a cleared world, or from before the wallet, count on the road and light the cabin", () => {
  const rescue = data => { const s = store(data); return [roadState(s).chapters[2].stops.find(x => x.game === "rescue").count, townProgress(s).rescue]; };
  const worlds = JSON.stringify({moon: 2, reef: 2, autumn: 2, cloud: 2}), wallet = JSON.stringify({total: 0, cleared: cleared("rescue", 2)});
  assert.deepEqual(rescue({"nt-treats": wallet}), [2, 1]);
  assert.deepEqual(rescue({"nt-treats": wallet, "critterRescue.difficultyWinsBySize": JSON.stringify({6: 3, 8: 7, 10: 1})}), [11, 3]);
  assert.deepEqual(rescue({"nt-treats": wallet, "critterRescue.campaignWins": worlds}), [8, 2]);
  assert.deepEqual(rescue({"nt-treats": wallet, "critterRescue.campaignWins": "{oops", "critterRescue.difficultyWinsBySize": "{\"6\":\"x\"}"}), [2, 1]);
});

// A store that can be written, holding a player who has cleared and been paid for chapters 1 to 3.
const GAMES_ON_ROAD = CHAPTERS[0].stops.map(s => s.game);
const finished3 = (paid = {1: 1, 2: 1, 3: 1}) => {
  const data = {"nt-treats": JSON.stringify({v: 1, total: 500, spent: 0, cleared: Object.assign({}, ...GAMES_ON_ROAD.map(g => cleared(g, 12)))}),
    "nt-road": JSON.stringify({v: 2, paid: {...paid, ...Object.fromEntries([1, 2, 3].flatMap(n => GAMES_ON_ROAD.map(g => [n + "-" + g, 1])))}, at: "3-8"})};
  return {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, data};
};

test("Snow day starts fresh for a player who has finished chapters 1 to 3, however many levels they have cleared", () => {
  const s = roadState(finished3());
  assert.equal(s.current.n, 4); assert.equal(s.current.done, 0);
  assert.equal(new Set(s.current.stops.map(x => x.game)).size, 8);
});

test("chapter 4 stops count only the feat they ask for, on any level, and only once the chapter is open", () => {
  const win = (game, params, event = "level_complete") => ({event, game, params}), s = finished3();
  const hit = {starlight: [{how: "clean"}, {how: "hint"}], paws: [{hearts: 3}, {hearts: 2}], flow: [{hearts: 3}, {hearts: 1}], match: [{run: 3}, {run: 2}], tinker2: [{how: "solo"}, {how: "hint"}], tangle: [{paws: 3}, {paws: 2}], tycoon2: [{kind: "par"}, {kind: "over"}]};
  assert.equal(recordFeat(win("paws", {hearts: 3}), finished3({1: 1, 2: 1})), null, "chapter 3 not yet paid on the map");
  for (const [game, [yes, no]] of Object.entries(hit)) {
    assert.equal(recordFeat(win(game, {level: 1, ...no}), s), null, game + " near miss");
    const stop = roadState(s).chapters[3].stops.find(x => x.game === game.replace("tinker2", "tinker"));
    for (let i = 1; i <= stop.need; i++) { const r = recordFeat(win(game, {level: 1, ...yes}), s); assert.deepEqual([r.count, r.done], [i, i === stop.need], game); }
    assert.equal(recordFeat(win(game, {level: 1, ...yes}), s), null, game + " is done");
  }
  // Critter Rescue's stop is a Daily Pack solve: an ordinary win doesn't count.
  assert.equal(recordFeat(win("rescue", {level: 3}), s), null);
  assert.equal(recordFeat(win("match", {kind: "solve"}, "daily_pack"), s), null);
  assert.equal(recordFeat(win("rescue", {kind: "solve"}, "daily_pack"), s).done, true);
  assert.equal(roadState(s).chapters[3].complete, true);
});

// The tower's stop ids end in a digit ("1-tycoon2"), which the saved-road reader used to drop, so it paid on every visit.
test("the road pays every stop once, the tower's included, and a broken save keeps nothing odd", () => {
  globalThis.window ??= {dispatchEvent() {}}; globalThis.CustomEvent ??= class {};
  const s = finished3(), had = globalThis.localStorage; globalThis.localStorage = s;
  try { assert.equal(settleRoad(s).treats, 0); } finally { globalThis.localStorage = had; }
  const r = readRoad(store({"nt-road": JSON.stringify({v: 2, paid: {"1-tycoon2": 1, "<b>": 1}, feats: {"4-tycoon2": 2, "4-paws": -1, x: 5}, seen: {"4a": 1, zz: 1}})}));
  assert.deepEqual(r, {v: 2, paid: {"1-tycoon2": 1}, at: "", feats: {"4-tycoon2": 2}, seen: {"4a": 1}});
});

// The Garden party (chapter 5): opens fresh once Snow day is paid on the map, with feats of its own.
test("chapter 5 stops count only the feat they ask for, and only after Snow day is paid", () => {
  const win = (game, params, event = "level_complete") => ({event, game, params}), s = finished3(), road = readRoad(s);
  for (const x of CHAPTERS[3].stops) road.feats["4-" + x.game] = x.need;
  writeRoad(road, s); assert.equal(roadState(s).current.n, 5);
  assert.equal(recordFeat(win("paws", {stars: 3}), s), null, "Snow day not yet paid on the map");
  road.paid[4] = 1; writeRoad(road, s); assert.equal(roadState(s).current.done, 0);
  const hit = {starlight: [{moves: 0}, {moves: 1}], paws: [{stars: 3}, {stars: 2}], flow: [{seconds: 59}, {seconds: 60}], tinker2: [{attempts: 1}, {attempts: 2}], rescue: [{seconds: 119}, {seconds: 120}], tangle: [{how: "solo"}, {how: "hint"}], tycoon2: [{kind: "par", how: "solo"}, {kind: "par", how: "hint"}]};
  for (const [game, [yes, no]] of Object.entries(hit)) {
    assert.equal(recordFeat(win(game, no), s), null, game + " near miss"); assert.equal(recordFeat(win(game, {}), s), null, game + " with nothing reported");
    const stop = roadState(s).chapters[4].stops.find(x => x.game === game.replace("tinker2", "tinker"));
    for (let i = 1; i <= stop.need; i++) assert.equal(recordFeat(win(game, yes), s).done, i === stop.need, game);
  }
  assert.equal(recordFeat(win("match", {run: 9}), s), null, "Match Garden's stop is a Daily Pack win");
  assert.equal(recordFeat(win("match", {kind: "solve"}, "daily_pack"), s).done, true);
  assert.equal(roadState(s).chapters[4].complete, true);
});

// The Starry parade (chapter 6): several of its feats ask for two things at once, so half of one must not count.
test("chapter 6 stops count only when every part of the feat is met", () => {
  const win = (game, params, event = "level_complete") => ({event, game, params}), s = finished3(), road = readRoad(s);
  for (const n of [4, 5]) { for (const x of CHAPTERS[n - 1].stops) road.feats[n + "-" + x.game] = x.need; road.paid[n] = 1; }
  writeRoad(road, s); assert.equal(roadState(s).current.n, 6); assert.equal(roadState(s).current.done, 0);
  const hit = {starlight: [{how: "clean", moves: 0}, {how: "clean", moves: 1}, {how: "hint", moves: 0}], flow: [{seconds: 40, hearts: 3}, {seconds: 40, hearts: 2}, {seconds: 70, hearts: 3}], match: [{run: 4}, {run: 3}], tinker2: [{attempts: 1, how: "solo"}, {attempts: 1, how: "hint"}, {attempts: 2, how: "solo"}],
    rescue: [{how: "clean"}, {how: "hint"}, {how: "free"}], tangle: [{paws: 3, how: "solo"}, {paws: 3, how: "hint"}, {paws: 2, how: "solo"}], tycoon2: [{kind: "par", how: "solo"}, {kind: "over", how: "solo"}]};
  for (const [game, [yes, ...no]] of Object.entries(hit)) {
    for (const p of [...no, {}]) assert.equal(recordFeat(win(game, p), s), null, game + " " + JSON.stringify(p));
    const stop = roadState(s).chapters[5].stops.find(x => x.game === game.replace("tinker2", "tinker"));
    for (let i = 1; i <= stop.need; i++) assert.equal(recordFeat(win(game, yes), s).done, i === stop.need, game);
  }
  assert.equal(recordFeat(win("paws", {stars: 3, hearts: 3}), s), null);
  assert.equal(recordFeat(win("paws", {kind: "solve"}, "daily_pack"), s).done, true);
  assert.equal(roadState(s).chapters[5].complete, true);
});

// The Grand Festival (chapter 7): the hardest feats, and one stop that only a whole Daily Pack clears, whichever game finished it.
test("chapter 7 stops count only the full feat, and its pack stop only a finished Daily Pack", () => {
  const win = (game, params, event = "level_complete") => ({event, game, params}), s = finished3(), road = readRoad(s);
  for (const n of [4, 5, 6]) { for (const x of CHAPTERS[n - 1].stops) road.feats[n + "-" + x.game] = x.need; road.paid[n] = 1; }
  writeRoad(road, s); assert.equal(roadState(s).current.n, 7); assert.equal(roadState(s).current.done, 0);
  const hit = {starlight: [{how: "clean", moves: 0}, {how: "clean", moves: 1}], paws: [{stars: 3, hearts: 3}, {stars: 3, hearts: 2}, {stars: 2, hearts: 3}], flow: [{seconds: 44, hearts: 3}, {seconds: 45, hearts: 3}, {seconds: 30, hearts: 2}], match: [{run: 5}, {run: 4}],
    tinker2: [{attempts: 1, how: "solo"}, {attempts: 2, how: "solo"}], rescue: [{how: "clean", seconds: 100}, {how: "clean", seconds: 120}, {how: "hint", seconds: 60}], tycoon2: [{kind: "par", how: "solo"}, {kind: "par", how: "hint"}]};
  for (const [game, [yes, ...no]] of Object.entries(hit)) {
    for (const p of [...no, {}]) assert.equal(recordFeat(win(game, p), s), null, game + " " + JSON.stringify(p));
    const stop = roadState(s).chapters[6].stops.find(x => x.game === game.replace("tinker2", "tinker"));
    for (let i = 1; i <= stop.need; i++) assert.equal(recordFeat(win(game, yes), s).done, i === stop.need, game);
  }
  assert.equal(recordFeat(win("tangle", {paws: 3, how: "solo"}), s), null, "an ordinary win");
  assert.equal(recordFeat(win("tangle", {kind: "solve"}, "daily_pack"), s), null, "one puzzle of the pack");
  const r = recordFeat(win("starlight", {kind: "complete"}, "daily_pack"), s); assert.deepEqual([r.id, r.done], ["7-tangle", true]);
  assert.equal(recordFeat(win("starlight", {kind: "complete"}, "daily_pack"), s), null, "once");
  assert.equal(roadState(s).chapters[6].complete, true);
});

// Daily favors: open only after the last chapter is paid, one a day, one win of the right kind, paid once on the map.
test("a daily favor opens after the festival, counts the right win once and pays once on the map", () => {
  const s = finished3(), road = readRoad(s), day = "2027-01-05"; assert.equal(favorToday(s, day), null);
  for (const n of [4, 5, 6, 7]) { for (const x of CHAPTERS[n - 1].stops) { road.feats[n + "-" + x.game] = x.need; road.paid[n + "-" + x.game] = 1; } road.paid[n] = 1; } writeRoad(road, s);
  const f = favorToday(s, day), good = {how: f.game === "starlight" || f.game === "rescue" ? "clean" : "solo", moves: 0, hearts: 3, stars: 3, seconds: 30, run: 9, attempts: 1, paws: 3, kind: "par"}, win = (g, params) => recordFavor({event: "level_complete", game: g, params}, s, day);
  assert.equal(win(GAMES_ON_ROAD.find(g => g !== f.game), good), null, "another neighbor's game");
  for (let i = 1; i <= f.need; i++) assert.deepEqual([win(f.game, good).count, favorToday(s, day).done], [i, i === f.need]);
  assert.equal(win(f.game, good), null, "once a day"); assert.equal(favorToday(s, "2027-01-06").done, false, "a new one tomorrow"); assert.equal(favorToday(s, "2027-01-06").total, 1);
  globalThis.window ??= {dispatchEvent() {}}; globalThis.CustomEvent ??= class {}; const had = globalThis.localStorage; globalThis.localStorage = s;
  try { assert.equal(settleRoad(s).treats, FAVOR_TREATS); assert.equal(settleRoad(s).treats, 0); } finally { globalThis.localStorage = had; }
});
test("over 24 days every neighbor asks 3 times, never two days running, each time something new", () => {
  const days = Array.from({length: 24}, (_, i) => favorOn(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
  assert.equal(new Set(days.map(f => f.text)).size, 24); for (const g of GAMES_ON_ROAD) assert.equal(days.filter(f => f.game === g).length, 3);
  for (const [i, f] of days.entries()) { assert.ok(f.ask && f.thanks); assert.ok(!f.feat({}) || f.need === 2, f.text); if (i) assert.notEqual(f.game, days[i - 1].game); }
});

test("every neighbor has a name, a portrait and something to say when their stop is cleared, from chapter 4 on", () => {
  for (const g of GAMES_ON_ROAD) { assert.ok(NEIGHBORS[g].name && CHAPTERS.slice(3).every(c => (SAYS[c.n] || SAYS_THREE[c.n])[g]), g); for (const c of CHAPTERS) assert.ok(existsSync(new URL("../public" + neighbors(c)[g].img, import.meta.url)), c.n + g); }
  for (const t of Object.values(TALES_THREE)) for (const p of [...t.open, ...t.end]) for (const src of p.on) assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
});

test("every chapter is in a town the map knows, with its own folder of pictures", () => {
  for (const ch of CHAPTERS) assert.ok(PLACES[ch.place || "town"], ch.title);
  const dirs = Object.values(PLACES).map(p => p.dir); assert.equal(new Set(dirs).size, dirs.length);
  for (const d of dirs) for (const f of ["backdrop-tall-day", "backdrop-wide-night", "flow-off", "tycoon2-on"]) assert.ok(existsSync(new URL("../public" + d + f + ".webp", import.meta.url)), d + f);
});

test("a Daily Pack stop counts a puzzle solved before its chapter opened, in every chapter that has one", () => {
  const live = data => ({getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }});
  const all = Object.fromEntries(CHAPTERS[0].stops.map(s => [s.game, true])), won = Object.fromEntries(CHAPTERS[0].stops.flatMap(s => [...Array(30).keys()].map(i => [s.game + ":" + (i + 1), 1])));
  const at = (n, skip) => { const feats = {}; for (const c of CHAPTERS) if (c.n >= 4 && c.n <= n) for (const s of c.stops) if (c.n < n || !(s.daily || s.pack) && !skip) feats[c.n + "-" + s.game] = s.need; return live({"nt-treats": JSON.stringify({total: 0, cleared: won}), "nt-road": JSON.stringify({v: 2, paid: {}, at: "", feats})}); };
  const stop = n => CHAPTERS[n - 1].stops.find(s => s.daily || s.pack), count = (st, n) => readRoad(st).feats[n + "-" + stop(n).game] || 0;
  for (const n of CHAPTERS.slice(3).map(c => c.n)) {
    let st = at(n, true); assert.equal(creditPack({}, false, st), false); assert.equal(count(st, n), 0);
    assert.equal(creditPack(all, true, st), true); assert.equal(count(st, n), 1); assert.equal(creditPack(all, true, st), false, "once");
    if (n < CHAPTERS.length) { assert.equal(count(st, n + 1), 0, "a chapter not open yet waits"); st = at(n); creditPack(all, true, st); assert.equal(count(st, n), 1); assert.equal(count(st, n + 1), 1, "the stop that ends a chapter opens the next one, on the same pack"); }
  }
  const st = at(7, true); creditPack(all, false, st); assert.equal(count(st, 7), 0, "the whole pack means every puzzle");
});

test("two ways up: a win counts toward both, the first finished clears the stop, and the steep one pays 25", () => {
  const live = data => ({getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }}), won = Object.fromEntries(CHAPTERS[0].stops.flatMap(s => [...Array(30).keys()].map(i => [s.game + ":" + (i + 1), 1]))), feats = {}, paid = {};
  for (const c of CHAPTERS.filter(c => c.n < 15)) { for (const s of c.stops) { if (c.n > 3) feats[c.n + "-" + s.game] = s.need; paid[c.n + "-" + s.game] = 1; } paid[c.n] = 1; }
  const st = live({"nt-treats": JSON.stringify({total: 0, cleared: won}), "nt-road": JSON.stringify({v: 2, paid, at: "", feats})}), win = (game, params) => recordFeat({event: "level_complete", game, params}, st), stop = g => roadState(st).current.stops.find(s => s.game === g);
  assert.equal(roadState(st).current.n, 15);
  let r = win("starlight", {how: "hint", moves: 3}); assert.deepEqual([r.count, r.steep.count, r.up, r.done], [1, 0, false, false]);
  r = win("starlight", {how: "clean", moves: 0}); assert.deepEqual([r.count, r.steep.count, r.up, r.done], [2, 1, true, false]);
  r = win("starlight", {how: "clean", moves: 0}); assert.deepEqual([r.count, r.steep.count, r.done, r.pays], [3, 2, true, 25]); assert.equal(win("starlight", {how: "hint"}), null, "a cleared stop is left alone");
  for (let i = 0; i < 3; i++) r = win("paws", {hearts: 1, stars: 1}); assert.deepEqual([r.done, r.pays, r.how], [true, 15, "Finish any 3 Pawprint Pursuit mazes"]);
  assert.equal(stop("tangle").steep, undefined); assert.equal(win("tangle", {paws: 3}), null, "the Daily Pack stop has one way");
  const two = JSON.stringify(readRoad(st)); assert.equal(JSON.parse(two).feats["15-starlight-s"], 2); assert.equal(sameMap(two, two.replace('"15-starlight-s":2', '"15-starlight-s":1')), false);
  for (const c of CHAPTERS.filter(c => c.n > 14)) for (const s of c.stops) assert.ok(s.daily || s.pack || s.steep.need < s.need && s.steep.text && !s.steep.feat({}) && s.feat({}), c.n + s.game);
});

// Dec 25 2026: a chapter is finished at 6 of its 8 stops; the last two stay open as a bonus and pay whenever they are cleared.
test("a chapter finishes at 6 stops, keeps the last two open as a bonus, and takes nothing from an old save", () => {
  const had = globalThis.localStorage, win = (game, params, event = "level_complete") => ({event, game, params});
  const settle = s => { globalThis.localStorage = s; try { return settleRoad(s); } finally { globalThis.localStorage = had; } };
  const at = done => { const s = finished3(), road = readRoad(s); for (const x of CHAPTERS[3].stops.slice(0, done)) { road.feats["4-" + x.game] = x.need; road.paid["4-" + x.game] = 1; } writeRoad(road, s); return s; };
  // An old save at 5 stops is as it was; one at 6 or 7 finishes the chapter on its next visit home, paid once.
  assert.deepEqual([settle(at(5)).treats, roadState(at(5)).current.n], [0, 4]);
  for (const done of [6, 7, 8]) { const s = at(done), r = settle(s); assert.deepEqual([r.treats, r.chapters.map(c => c.n), r.state.current.n], [100, [4], 5]); assert.equal(settle(s).treats, 0); }
  // The two left over (Tangle's 3 paws and Tycoon 2 in par) still count in chapter 5, alongside chapter 5's own stop, and pay as usual.
  const s = at(6); settle(s);
  assert.equal(recordFeat(win("tangle", {paws: 3, how: "solo"}), s).id, "5-tangle", "the open chapter's stop leads");
  assert.deepEqual([readRoad(s).feats["4-tangle"], readRoad(s).feats["5-tangle"]], [1, 1]);
  assert.equal(recordFeat(win("tangle", {paws: 3, how: "hint"}), s).id, "4-tangle", "a win that only fits the bonus stop");
  const paid = settle(s); assert.equal(roadState(s).chapters[3].done, 7); assert.ok(paid.stops.some(x => x.id === "4-tangle")); assert.deepEqual(paid.chapters, []);
  // Chapters 1 to 3 count all wins, so a player of six games can finish them together; the other two still pay later.
  const six = ["starlight", "paws", "flow", "match", "tinker", "tangle"], data = {}, st = {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }};
  data["nt-treats"] = JSON.stringify({total: 0, cleared: Object.assign({}, ...six.map(g => cleared(g, 12)))});
  const first = settle(st); assert.deepEqual([first.chapters.map(c => c.n), first.state.current.n, first.treats], [[1, 2, 3], 4, 18 * 15 + 300]);
  data["nt-treats"] = JSON.stringify({total: 0, cleared: Object.assign({}, ...six.map(g => cleared(g, 12)), cleared("tycoon2", 4))});
  assert.deepEqual(settle(st).stops.map(x => x.id), ["1-tycoon2", "2-tycoon2"]);
});

// The win card's near goal (Dec 25 2026): what is left for this game's stop, the next stop, or nothing once the story is over.
test("a win card names one near goal from the open chapter", () => {
  const data = {}, store = {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }};
  const cleared = o => { data["nt-treats"] = JSON.stringify({total: 0, cleared: Object.fromEntries(Object.entries(o).flatMap(([g, n]) => Array.from({length: n}, (_, i) => [g + ":" + (i + 1), 1])))}); };
  cleared({flow: 1});
  assert.equal(nearGoal("flow", store), "1 more for your next stop");
  cleared({flow: 2});
  assert.equal(nearGoal("flow", store), "Next stop: Starlight Tracer");
  assert.equal(nearGoal("tinker2", store), "1 more for your next stop", "the new Tinker counts for Tinker's stop");
  const all = n => Object.fromEntries(["starlight", "paws", "flow", "match", "tinker2", "rescue", "tangle", "tycoon2"].map(g => [g, n]));
  cleared(all(12));
  writeRoad({v: 2, paid: {1: 1, 2: 1}, feats: {}, seen: {}}, store);
  assert.equal(nearGoal("flow", store), "Your next chapter is waiting on the map");
  writeRoad({v: 2, paid: {1: 1, 2: 1, 3: 1}, feats: {"4-flow": 1}, seen: {}}, store);
  assert.equal(nearGoal("flow", store), "Next: Clear 3 Great Flow levels with all 3 hearts (1 of 3)");
});

// A chapter finishes at six of its eight stops (PR 350); the openings used to say eight.
test("the story openings say six stops finish a chapter", async () => {
  const {readFile} = await import("node:fs/promises"), {CHAPTER_STOPS} = await import("../public/road.js"), src = (await Promise.all(["story", "story-three"].map(f => readFile(new URL(`../public/${f}.js`, import.meta.url), "utf8")))).join("\n");
  assert.equal(CHAPTER_STOPS, 6);
  for (const n of [4, 5, 6, 7, 8, 11, 12, 14, 16, 18, 21]) {
    const opening = src.split(`\n  ${n}: {tale: `)[1].split("\n    end: [")[0];
    assert.match(opening, /\b[Ss]ix\b/, `chapter ${n} says six`); assert.doesNotMatch(opening, /Eight (last )?stops/, `chapter ${n}`);
  }
});
