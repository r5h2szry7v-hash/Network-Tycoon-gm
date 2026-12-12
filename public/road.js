// The road (new-look roadmap, phase 3): one path through every game on the home page. Each chapter is a row of stops,
// one small goal per game; clearing a stop pays Treats and runs a glowing network line from that building to the Tycoon
// tower, and clearing a chapter pays a bigger prize. Every game stays open: the road only adds rewards on top.
// Progress is read on this device from the shared Treats wallet (levels cleared since Treats began) and visits, so a
// stop counts however the player got there. Sent to analytics as goal_reached (goal road-<chapter>-<stop>), so no new event.
import {readWallet, writeWallet, balance} from "./treats.js";

export const ROAD_KEY = "nt-road", STOP_TREATS = 15, CHAPTER_TREATS = 100, OPEN_STOPS = 3;
export const CHAPTERS = [
  {n: 1, title: "Light up the town", prize: "Festival lanterns for the town square", stops: [
    {game: "match", need: 1, text: "Clear a Match Garden level"},
    {game: "flow", need: 2, text: "Clear 2 Great Flow levels"},
    {game: "paws", need: 1, text: "Finish a Pawprint Pursuit maze"},
    {game: "rescue", need: 1, text: "Bring critters home in Critter Rescue"},
    {game: "tangle", need: 2, text: "Light 2 Twinkle Tangle strings"},
    {game: "starlight", need: 1, text: "Trace a Starlight shape"},
    {game: "tinker", need: 1, text: "Solve a Tinker Factory puzzle"},
    {game: "tycoon", need: 0, text: "Start your town in Network Tycoon"}
  ]}
];
export const GAME_NAMES = {match: "Match Garden", flow: "Great Flow", paws: "Pawprint Pursuit", rescue: "Critter Rescue", tangle: "Twinkle Tangle", starlight: "Starlight Tracer", tinker: "Tinker Factory", tycoon: "Network Tycoon"};
const TYCOON_SAVE = "networkTycoon";

const readJSON = (store, key) => { try { return JSON.parse(store.getItem(key) || "null"); } catch { return null; } };
// The saved road: which stops and chapters have already paid out (so each pays once).
export function readRoad(store = localStorage) { const r = readJSON(store, ROAD_KEY); return {v: 1, paid: r && typeof r.paid === "object" && r.paid ? Object.fromEntries(Object.keys(r.paid).filter(k => /^\d+(-\d+)?$/.test(k)).map(k => [k, 1])) : {}}; }

// Where the player is on the road: every stop with its count and done flag, the open stops (the next few not yet
// done, in road order), and whether each chapter is complete. Pure apart from reading `store`.
export function roadState(store = localStorage) {
  const counts = {};
  for (const k of Object.keys(readJSON(store, "nt-treats")?.cleared || {})) { const g = k.split(":")[0]; counts[g] = (counts[g] || 0) + 1; }
  const tycoonStarted = store.getItem("nt-visits-tycoon") !== null || store.getItem(TYCOON_SAVE) !== null;
  const chapters = CHAPTERS.map(ch => {
    const stops = ch.stops.map((s, i) => { const count = s.game === "tycoon" ? (tycoonStarted ? 1 : 0) : counts[s.game] || 0; return {...s, id: ch.n + "-" + (i + 1), n: i + 1, count, done: s.game === "tycoon" ? tycoonStarted : count >= s.need}; });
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
  for (const ch of state.chapters) {
    for (const s of ch.stops) if (s.done && !road.paid[s.id]) { road.paid[s.id] = 1; fresh.stops.push(s); fresh.treats += STOP_TREATS; }
    if (ch.complete && !road.paid[String(ch.n)]) { road.paid[String(ch.n)] = 1; fresh.chapters.push(ch); fresh.treats += CHAPTER_TREATS; }
  }
  if (!fresh.treats) return {...fresh, state, total: balance(readWallet())};
  try { store.setItem(ROAD_KEY, JSON.stringify(road)); } catch {}
  const w = readWallet(); w.total += fresh.treats; writeWallet(w);
  for (const s of fresh.stops) window.ntTrack?.("goal_reached", {goal: "road-" + s.id});
  for (const c of fresh.chapters) window.ntTrack?.("goal_reached", {goal: "road-" + c.n});
  return {...fresh, state, total: balance(w)};
}
