// Mack and Pooch's town (public/town.js): how lit each building is, from this device's visits and cleared levels.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {townProgress} from "../public/town.js";
import {CHAPTERS, readRoad, recordFeat, roadState, settleRoad} from "../public/road.js";
import {NEIGHBORS, SAYS} from "../public/story-lines.js";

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
    const stop = roadState(s).current.stops.find(x => x.game === game.replace("tinker2", "tinker"));
    for (let i = 1; i <= stop.need; i++) { const r = recordFeat(win(game, {level: 1, ...yes}), s); assert.deepEqual([r.count, r.done], [i, i === stop.need], game); }
    assert.equal(recordFeat(win(game, {level: 1, ...yes}), s), null, game + " is done");
  }
  // Critter Rescue's stop is a Daily Pack solve: an ordinary win doesn't count.
  assert.equal(recordFeat(win("rescue", {level: 3}), s), null);
  assert.equal(recordFeat(win("match", {kind: "solve"}, "daily_pack"), s), null);
  assert.equal(recordFeat(win("rescue", {kind: "solve"}, "daily_pack"), s).done, true);
  assert.equal(roadState(s).current.complete, true);
});

// The tower's stop ids end in a digit ("1-tycoon2"), which the saved-road reader used to drop, so it paid on every visit.
test("the road pays every stop once, the tower's included, and a broken save keeps nothing odd", () => {
  globalThis.window ??= {dispatchEvent() {}}; globalThis.CustomEvent ??= class {};
  const s = finished3(), had = globalThis.localStorage; globalThis.localStorage = s;
  try { assert.equal(settleRoad(s).treats, 0); } finally { globalThis.localStorage = had; }
  const r = readRoad(store({"nt-road": JSON.stringify({v: 2, paid: {"1-tycoon2": 1, "<b>": 1}, feats: {"4-tycoon2": 2, "4-paws": -1, x: 5}, seen: {"4a": 1, zz: 1}})}));
  assert.deepEqual(r, {v: 2, paid: {"1-tycoon2": 1}, at: "", feats: {"4-tycoon2": 2}, seen: {"4a": 1}});
});

test("every neighbor has a name, a portrait and something to say when their Snow day stop is cleared", () => {
  for (const g of GAMES_ON_ROAD) { assert.ok(NEIGHBORS[g].name && SAYS[4][g], g); assert.ok(readFileSync(new URL("../public" + NEIGHBORS[g].img, import.meta.url)).length, g); }
});
