// The road (new-look roadmap, phase 3): one path through every game on the home page. Each chapter is a row of stops,
// one small goal per game; clearing a stop pays Treats and runs a glowing network line from that building to the Tycoon
// tower, and clearing a chapter pays a bigger prize. Every game stays open: the road only adds rewards on top.
// Progress is read on this device from the shared Treats wallet (levels cleared since Treats began) and visits, so a
// stop counts however the player got there. Sent to analytics as goal_reached (goal road-<chapter>-<stop>), so no new event.
import {readWallet, writeWallet, balance} from "./treats.js";

export const ROAD_KEY = "nt-road", STOP_TREATS = 15, CHAPTER_TREATS = 100, OPEN_STOPS = 3;
// Each chapter is one more lap of the storybook trail around town (the same order every lap, ending at the Tycoon
// tower). Needs count levels cleared in all since Treats began, so later chapters ask for a few more of each game.
export const CHAPTERS = [
  {n: 1, title: "Light up the town", prize: "Festival lanterns strung over the town", stops: [
    {game: "starlight", need: 1, text: "Trace a Starlight shape"},
    {game: "paws", need: 1, text: "Finish a Pawprint Pursuit maze"},
    {game: "flow", need: 2, text: "Clear 2 Great Flow levels"},
    {game: "match", need: 1, text: "Clear a Match Garden level"},
    {game: "tinker", need: 1, text: "Solve a Tinker Factory puzzle"},
    {game: "rescue", need: 1, text: "Bring critters home in Critter Rescue"},
    {game: "tangle", need: 2, text: "Light 2 Twinkle Tangle strings"},
    {game: "tycoon", need: 0, text: "Start your town in Network Tycoon"}
  ]},
  {n: 2, title: "Flags over the rooftops", prize: "Bunting flags waving over the town", stops: [
    {game: "starlight", need: 4, text: "Trace 4 Starlight shapes in all"},
    {game: "paws", need: 3, text: "Finish 3 Pawprint Pursuit mazes in all"},
    {game: "flow", need: 6, text: "Clear 6 Great Flow levels in all"},
    {game: "match", need: 3, text: "Clear 3 Match Garden levels in all"},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles in all"},
    {game: "rescue", need: 3, text: "Win 3 Critter Rescue levels in all"},
    {game: "tangle", need: 5, text: "Light 5 Twinkle Tangle strings in all"},
    {game: "tycoon", need: 1, text: "Finish a chapter of a Network Tycoon story"}
  ]},
  {n: 3, title: "Fireworks night", prize: "Fireworks over the town every evening", stops: [
    {game: "starlight", need: 8, text: "Trace 8 Starlight shapes in all"},
    {game: "paws", need: 6, text: "Finish 6 Pawprint Pursuit mazes in all"},
    {game: "flow", need: 12, text: "Clear 12 Great Flow levels in all"},
    {game: "match", need: 6, text: "Clear 6 Match Garden levels in all"},
    {game: "tinker", need: 6, text: "Solve 6 Tinker Factory puzzles in all"},
    {game: "rescue", need: 6, text: "Win 6 Critter Rescue levels in all"},
    {game: "tangle", need: 10, text: "Light 10 Twinkle Tangle strings in all"},
    {game: "tycoon", need: 2, text: "Finish 2 Network Tycoon story chapters"}
  ]}
];
export const GAME_NAMES = {match: "Match Garden", flow: "Great Flow", paws: "Pawprint Pursuit", rescue: "Critter Rescue", tangle: "Twinkle Tangle", starlight: "Starlight Tracer", tinker: "Tinker Factory", tycoon: "Network Tycoon"};
const TYCOON_SAVE = "networkTycoon";

const readJSON = (store, key) => { try { return JSON.parse(store.getItem(key) || "null"); } catch { return null; } };
// Chapter 1's first order (Dec 2026, stop ids were numbers then): saved payouts move over to ids by game.
const V1_ORDER = ["match", "flow", "paws", "rescue", "tangle", "starlight", "tinker", "tycoon"];
// The saved road: which stops and chapters have already paid out (so each pays once), and where Mack and Pooch were
// last shown on the trail (at: "<chapter>-<stop number>", 0 before the first stop), so the page can walk them on.
export function readRoad(store = localStorage) {
  const r = readJSON(store, ROAD_KEY) || {}, paid = {};
  for (const k of Object.keys(r.paid && typeof r.paid === "object" ? r.paid : {})) { const m = /^(\d+)(?:-(\d+|[a-z]+))?$/.exec(k); if (!m) continue; paid[m[2] && /^\d/.test(m[2]) && r.v !== 2 ? m[1] + "-" + V1_ORDER[m[2] - 1] : k] = 1; }
  return {v: 2, paid, at: /^\d+-\d+$/.test(r.at) ? r.at : ""};
}
export function writeRoad(road, store = localStorage) { try { store.setItem(ROAD_KEY, JSON.stringify(road)); } catch {} }

// Where the player is on the road: every stop with its count and done flag, the open stops (the next few not yet
// done, in road order), and whether each chapter is complete. Pure apart from reading `store`.
export function roadState(store = localStorage) {
  const counts = {};
  for (const k of Object.keys(readJSON(store, "nt-treats")?.cleared || {})) { const g = k.split(":")[0]; counts[g] = (counts[g] || 0) + 1; }
  const tycoonStarted = store.getItem("nt-visits-tycoon") !== null || store.getItem(TYCOON_SAVE) !== null;
  const chapters = CHAPTERS.map(ch => {
    const stops = ch.stops.map((s, i) => { const count = s.game === "tycoon" && !s.need ? +tycoonStarted : counts[s.game] || 0; return {...s, id: ch.n + "-" + s.game, n: i + 1, count, done: s.need ? count >= s.need : s.game !== "tycoon" || tycoonStarted}; });
    const done = stops.filter(s => s.done).length;
    return {...ch, stops, done, complete: done === stops.length, open: stops.filter(s => !s.done).slice(0, OPEN_STOPS)};
  });
  const current = chapters.find(c => !c.complete) || chapters[chapters.length - 1];
  return {chapters, current, fresh: chapters.every(c => c.done === 0)};
}

// Pays for stops and chapters cleared since the last visit: Treats into the shared wallet, the stops marked paid, and
// one goal_reached each for analytics. Returns what was new so the page can celebrate it.
export function settleRoad(store = localStorage) {
  const state = roadState(store), road = readRoad(store), fresh = {stops: [], chapters: [], treats: 0};
  for (const ch of state.chapters.slice(0, state.chapters.indexOf(state.current) + 1)) { // later laps wait their turn
    for (const s of ch.stops) if (s.done && !road.paid[s.id]) { road.paid[s.id] = 1; fresh.stops.push(s); fresh.treats += STOP_TREATS; }
    if (ch.complete && !road.paid[String(ch.n)]) { road.paid[String(ch.n)] = 1; fresh.chapters.push(ch); fresh.treats += CHAPTER_TREATS; }
  }
  if (!fresh.treats) return {...fresh, state, total: balance(readWallet())};
  writeRoad(road, store);
  const w = readWallet(); w.total += fresh.treats; writeWallet(w);
  for (const s of fresh.stops) window.ntTrack?.("goal_reached", {goal: "road-" + s.id});
  for (const c of fresh.chapters) window.ntTrack?.("goal_reached", {goal: "road-" + c.n});
  return {...fresh, state, total: balance(w)};
}
