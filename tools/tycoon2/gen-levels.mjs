// Builds Network Tycoon 2's levels into public/tycoon2/levels.js.
//   node tools/tycoon2/gen-levels.mjs            (all towns)
//   node tools/tycoon2/gen-levels.mjs 3          (one town, saved to tools/tycoon2/out/town-3.json; towns can run side by side)
//   node tools/tycoon2/gen-levels.mjs merge      (joins the five town files into levels.js)
//   node tools/tycoon2/gen-levels.mjs wishes     (keeps the towns as they are and picks every level's wish again)
// Each level: a town laid out street-first (streets across, joined by short streets up the board; homes sit just above
// the streets across, so every front door opens onto one), then a deck dealt from the town's pool. The solver finds
// par; the deck is trimmed to what the answer uses plus a spare or two. A level is kept only if its par is in the
// planned range and, after the first few levels, the greedy player (most homes now, every time) needs more pieces or
// gets stuck. Seeds are fixed, so the same levels come out every run.
import {createRequire} from "node:module";
import {writeFileSync, readFileSync, mkdirSync} from "node:fs";
import {town} from "./town-maker.mjs";
import {SCHEDULE, withWish} from "./wishes.mjs";
const R = createRequire(import.meta.url)("../../public/tycoon2/rules.js");

const FOLK_KEYS = Object.keys(R.FOLKS);
const LINES = ["two", "three", "three", "corner", "corner", "ell", "tee"];
// The plan: board size, homes and target par for each of the 8 levels, plus what each town adds.
const PLAN = [
  {town: 1, dims: [[5, 5], [5, 5], [5, 6], [6, 6], [6, 7], [7, 7], [7, 8], [7, 9]], homes: [3, 4, 5, 6, 7, 8, 9, 10], par: [[2, 2], [2, 3], [2, 3], [3, 4], [3, 4], [4, 5], [4, 6], [5, 6]], pool: LINES, trees: [0, 1]},
  {town: 2, dims: [[6, 6], [6, 7], [7, 7], [7, 8], [7, 8], [7, 9], [7, 9], [7, 9]], homes: [5, 6, 6, 7, 8, 9, 10, 11], par: [[3, 3], [3, 4], [3, 4], [4, 5], [4, 5], [5, 6], [5, 6], [5, 7]], pool: [...LINES, "zig", "four"], trees: [2, 4], river: true},
  {town: 3, dims: [[6, 6], [6, 7], [7, 7], [7, 8], [7, 8], [7, 9], [7, 9], [7, 9]], homes: [6, 7, 8, 8, 9, 10, 11, 12], par: [[2, 3], [3, 4], [3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [5, 7]], pool: [...LINES, "zig", "tower", "tower"], trees: [1, 3], river: [0, 0, 0, 1, 0, 1, 1, 1]},
  {town: 4, dims: [[6, 7], [7, 7], [7, 8], [7, 8], [7, 9], [7, 9], [7, 9], [7, 9]], homes: [5, 6, 7, 8, 9, 10, 11, 12], par: [[3, 4], [3, 4], [4, 5], [4, 5], [4, 6], [4, 6], [5, 7], [5, 7]], pool: [...LINES, "four", "tower", "boost", "boost"], trees: [1, 3], reach: [4, 4, 4, 4, 4, 4, 4, 4], river: [0, 0, 1, 0, 0, 0, 1, 0]},
  {town: 5, dims: [[6, 7], [7, 7], [7, 8], [7, 8], [7, 9], [7, 9], [7, 9], [7, 9]], homes: [5, 6, 7, 8, 9, 10, 10, 11], par: [[3, 4], [3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [5, 7], [5, 7]], pool: [...LINES, "zig", "four", "tower", "boost"], trees: [1, 3], reach: [0, 0, 0, 0, 4, 0, 4, 3], river: [0, 1, 0, 1, 0, 1, 1, 1], zoomly: true}
];

// Plays a list of moves and returns the state (for checking an answer and trimming the deck).
function play(level, moves) { const s = R.start(level); for (const [slot, rot, at] of moves) if (!R.place(s, slot, rot, at)) return null; return s; }

function makeLevel(spec, n) {
  const [pMin, pMax] = spec.par[n], reach = spec.reach ? spec.reach[n] : 0;
  for (let attempt = 0; attempt < 400; attempt++) {
    const seed = spec.town * 100003 + n * 7919 + attempt * 104729, tw = town(spec, n, seed); if (!tw) continue;
    const rand = R.rng(seed ^ 0x5bd1e995), deck = Array.from({length: pMax + 6}, () => spec.pool[Math.floor(rand() * spec.pool.length)]);
    // Boosters only matter with a signal reach; towers need homes to stand among.
    if (!reach && deck.includes("boost")) continue;
    // Never open with three of the same card: swap the third for the first different one further down.
    if (deck[0] === deck[1] && deck[1] === deck[2]) { const j = deck.findIndex((k, x) => x > 2 && k !== deck[0]); if (j > 0) [deck[2], deck[j]] = [deck[j], deck[2]]; }
    const folkKey = FOLK_KEYS[(spec.town * 8 + n) % FOLK_KEYS.length];
    let level = {id: `${spec.town}-${n + 1}`, town: spec.town, n: n + 1, cols: tw.cols, rows: tw.rows, map: tw.map, deck, reach, par: 99, folk: tw.folk, folkName: folkKey};
    const sol = R.solve(R.start(level), level.reach ? 45 : 70); if (!sol || sol.length < pMin || sol.length > pMax) continue;
    // Trim the deck to the cards the answer reaches, plus one or two spares.
    const end = play(level, sol).ptr, spare = 1 + (n >= 4 ? 1 : 0); level.deck = deck.slice(0, Math.max(3, Math.min(deck.length, end + spare)));
    const best = R.solve(R.start(level), 220); if (!best || best.length > pMax) continue;
    level.par = Math.min(sol.length, best.length); level.sol = best.length <= sol.length ? best : sol;
    if (!play(level, level.sol) || !R.done(play(level, level.sol))) continue;
    const g = R.greedy(level);
    // After the warm-up levels, the obvious move every time must fall short of par.
    if (n >= 2 && g <= level.par) continue;
    level.greedy = g === Infinity ? -1 : g;
    if (spec.town === 3 && !level.deck.includes("tower")) continue;
    if (spec.town === 4 && level.reach && !level.deck.includes("boost") && n >= 2) continue;
    if (spec.town === 5 && !tw.map.includes("Z")) continue;
    return level;
  }
  throw new Error(`no level for town ${spec.town} level ${n + 1}`);
}

const arg = process.argv[2] || "", out = [], dir = new URL("./out/", import.meta.url), only = +arg || 0;
const write = plain => { const levels = plain.map((L, k) => { const w = withWish(L, SCHEDULE[L.town][L.n - 1], k + 1); if (w.wish) console.log(`${L.id}  wish ${JSON.stringify(w.wish)}  granted by ${Math.round(w.share * 100)}% of in-par answers`); return w; });
  const body = levels.map(L => "  " + JSON.stringify({id: L.id, town: L.town, n: L.n, cols: L.cols, rows: L.rows, map: L.map, deck: L.deck, reach: L.reach, par: L.par, folk: L.folk, folkName: L.folkName, wish: L.wish, sol: L.sol})).join(",\n");
  writeFileSync(new URL("../../public/tycoon2/levels.js", import.meta.url), `/* global module */\n// Network Tycoon 2's levels, built by tools/tycoon2/gen-levels.mjs (do not edit by hand). sol is the solver's answer in par.\n(function (root) {\n  const LEVELS = [\n${body}\n  ];\n  if (typeof module === "object" && module.exports) module.exports = LEVELS; else root.NT2Levels = LEVELS;\n})(typeof self !== "undefined" ? self : this);\n`);
  console.log(`wrote ${levels.length} levels`); };
// A town made in two halves (NT2_PART a and b, with NT2_FROM and NT2_LIMIT) is joined back in order.
const townFile = t => { try { return JSON.parse(readFileSync(new URL(`town-${t}.json`, dir))); } catch { return ["a", "b", "c"].flatMap(h => { try { return JSON.parse(readFileSync(new URL(`town-${t}-${h}.json`, dir))); } catch { return []; } }); } };
if (arg === "wishes") write(createRequire(import.meta.url)("../../public/tycoon2/levels.js"));
else if (arg === "merge") write(PLAN.flatMap(p => townFile(p.town)));
else {
  for (const spec of PLAN) { if (only && spec.town !== only) continue;
    for (let n = +process.env.NT2_FROM || 0; n < Math.min(8, +process.env.NT2_LIMIT || 8); n++) { const t0 = Date.now(), L = makeLevel(spec, n); out.push(L); console.log(`${L.id}  ${L.cols}x${L.rows}  homes ${L.map.split("").filter(k => k === "H" || k === "S").length}  deck ${L.deck.length}  par ${L.par}  greedy ${L.greedy === -1 ? "stuck" : L.greedy}  ${Date.now() - t0}ms`); }
    if (only) { mkdirSync(dir, {recursive: true}); writeFileSync(new URL(`town-${spec.town}${process.env.NT2_PART ? "-" + process.env.NT2_PART : ""}.json`, dir), JSON.stringify(out)); } }
  if (!only) write(out);
}
