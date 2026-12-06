// Twinkle Tangle levels: builds public/tangle/levels/<season>.js from the table below.
//
//   node tools/twinkle-tangle/generate-levels.mjs           write public/tangle/levels/*.js
//   node tools/twinkle-tangle/generate-levels.mjs --check   exit 1 if a file is out of step (CI)
//
// Each level starts from its seed. The generator builds a solved picture first (lanterns spread over the
// board, strands that never cross or brush past another lantern, every lantern on two or more strands,
// all joined up), then shuffles some lanterns into each other's spots until the crossing count lands in
// the level's range. A seed that cannot meet the rules moves on to the next seed; the seed that worked
// is written into the file, and the finished positions are stored in full, so a level never changes
// between versions even if this script does.
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const R = require("../../public/tangle/rules.js");

// One row per level: n, season, name, lanterns, strands, crossings [min, max] in the starting tangle,
// how many lanterns are shuffled, first seed to try, and the mechanics it uses (see MECHANICS).
//
// Difficulty is a sawtooth on a rising floor. Each block of ten levels starts at the floor, climbs for
// six levels, drops to an easy relief level (the 7th), then climbs to the block's peak. The floor rises
// from 5 lanterns to about 14, so the hardest levels reach 16. The level that first uses a mechanic is a
// relief level too, so new rules arrive on an easy board. Spring's first ten levels were tuned by hand
// for a first solve inside a minute and keep their own rows.
const SEASONS = R.SEASONS.map(season => season.id);
const NAMES = {
  spring: ["Porch Lights", "Garden Gate", "Tulip Row", "Puddle Hop", "Kite Tails", "Picnic Blanket", "Bunny Trail", "Blossom Arch",
    "Rainy Day Maze", "Bandstand", "Daisy Chain", "Robin's Nest", "Muddy Boots", "Sprout Patch", "Bumblebee Lane", "Lilac Corner",
    "Puddle Parade", "Seed Packets", "Clover Field", "Maypole", "Watering Can", "Duckling Pond", "Rainbow Bridge", "Garden Swing",
    "Petal Path", "Ladybug Lane", "Cherry Grove", "Greenhouse", "Mossy Steps", "Spring Fair"],
  summer: ["Lemonade Stand", "Beach Towel", "Ice Cream Cart", "Sandcastle", "Sprinkler Dash", "Firefly Field", "Sunflower Row",
    "Paddling Pool", "Watermelon Slice", "Hammock", "Boardwalk", "Sun Hat", "Pier Lights", "Seashell Path", "Lighthouse",
    "Campfire", "Tent Pegs", "Kayak Dock", "Berry Patch", "Porch Swing", "Splash Pad", "Picnic Table", "Fishing Pier",
    "Beach Ball", "Sailboat", "Starry Camp", "Tide Pools", "Sun Deck", "Ferris Wheel", "Midsummer Night"],
  autumn: ["Leaf Pile", "Apple Orchard", "Pumpkin Patch", "Hay Ride", "Acorn Trail", "Scarecrow", "Cider Stand", "Corn Maze",
    "Maple Lane", "Harvest Moon", "Wool Scarves", "Chestnut Cart", "Owl Hollow", "Bonfire", "Foggy Bridge", "Squirrel Run",
    "Pie Contest", "Lantern Walk", "Gourd Basket", "Windy Hill", "Rake Race", "Mushroom Ring", "Barn Dance", "Cozy Porch",
    "Quilt Fair", "Falling Leaves", "Toffee Apples", "Golden Woods", "Gazebo Glow", "Harvest Festival"],
  winter: ["First Snow", "Mitten Line", "Cocoa Stand", "Sled Hill", "Snowman", "Icicle Eaves", "Frosty Window", "Pine Wreath",
    "Skating Pond", "Snow Fort", "Ginger House", "Sleigh Bells", "Candle Row", "Snowflake Lane", "Cabin Lights", "Fireside",
    "Penguin Parade", "Ice Palace", "Cozy Blanket", "Star Topper", "Ribbon Bows", "Snowy Owl", "Mitten Market", "Frozen Fountain",
    "Northern Lights", "Toy Shop", "Peppermint Path", "Bell Tower", "Hearth Glow", "Festival Night"],
};
// Planned mechanics by level. Phase 3 builds them; until then the game plays these as plain levels, and
// Phase 3 regenerates their layouts with the mechanic's own data from the same seeds.
//   fixed: some lanterns hang on hooks and cannot move     colors: same-colour strands may not cross
//   obstacles: fountain, tree, gazebo block strands         stretch: strands flicker if pulled too long
//   knots: tap a bow to swap the ends of two strands
function mechanicsFor(n) {
  if (n <= 20) return [];
  if (n <= 30) return ["fixed"];
  if (n <= 60) return ["colors"];
  if (n <= 90) return ["obstacles"];
  if (n <= 100) return ["stretch"];
  return ["stretch", "knots"];
}
const INTRODUCES = [21, 31, 61, 91, 101];
const HAND_TUNED = [
  {lanterns: 5, strands: 6, cross: [1, 1], shuffle: 2, seed: 101},
  {lanterns: 5, strands: 7, cross: [2, 3], shuffle: 3, seed: 202},
  {lanterns: 6, strands: 8, cross: [2, 4], shuffle: 3, seed: 303},
  {lanterns: 6, strands: 9, cross: [3, 5], shuffle: 4, seed: 404},
  {lanterns: 7, strands: 10, cross: [4, 6], shuffle: 5, seed: 505},
  {lanterns: 5, strands: 7, cross: [2, 3], shuffle: 3, seed: 606},
  {lanterns: 7, strands: 11, cross: [4, 7], shuffle: 5, seed: 707},
  {lanterns: 8, strands: 12, cross: [5, 8], shuffle: 6, seed: 808},
  {lanterns: 8, strands: 13, cross: [6, 9], shuffle: 7, seed: 909},
  {lanterns: 8, strands: 12, cross: [4, 6], shuffle: 6, seed: 1010},
];
const RAMP = [0, 1, 1, 2, 2, 3, -1, 2, 3, 3];
export const LEVEL_COUNT = 120;
export function specFor(n) {
  const season = SEASONS[Math.floor((n - 1) / 30)], name = NAMES[season][(n - 1) % 30], mechanics = mechanicsFor(n);
  const relief = (n - 1) % 10 === 6 || INTRODUCES.includes(n);
  if (n <= 10) return {n, season, name, mechanics, relief, ...HAND_TUNED[n - 1]};
  const block = Math.floor((n - 1) / 10), floor = 5 + block * 0.8;
  const lanterns = Math.max(5, Math.min(16, Math.round(floor + (INTRODUCES.includes(n) ? -1 : RAMP[(n - 1) % 10]))));
  const progress = n / LEVEL_COUNT;
  const strands = Math.max(lanterns + 1, Math.round(lanterns * (relief ? 1.3 : 1.35 + 0.4 * progress)));
  const low = relief ? Math.max(2, Math.round(lanterns * 0.35)) : Math.round(lanterns * 0.55 + progress * 4);
  const high = low + (relief ? 2 : 3 + Math.floor(lanterns / 4));
  const shuffle = Math.max(3, Math.min(lanterns, Math.round(lanterns * (relief ? 0.4 : 0.5 + 0.3 * progress))));
  return {n, season, name, mechanics, relief, lanterns, strands, cross: [low, high], shuffle, seed: n * 101, nudge: true};
}
export const TABLE = Array.from({length: LEVEL_COUNT}, (_, i) => specFor(i + 1));

// Why seeds were passed over (for tuning): no room for the lanterns, too few strands, could not trim to
// the count, no shuffle in the crossing range.
export const stats = {points: 0, strands: 0, trim: 0, scramble: 0};

const MARGIN = 40;       // solved lanterns keep clear of the board edge
const CLEAR = 30;        // solved strands keep this far from other lanterns
const MAX_LEN = 270;     // no very long strands

function placePoints(rand, count) {
  const w = R.BOARD.w - 2 * MARGIN, h = R.BOARD.h - 2 * MARGIN;
  const spacing = Math.min(150, Math.sqrt(w * h / count) * 0.78);
  for (let attempt = 0; attempt < 200; attempt++) {
    const pts = [];
    for (let tries = 0; pts.length < count && tries < 4000; tries++) {
      const p = [Math.round(MARGIN + rand() * w), Math.round(MARGIN + rand() * h)];
      if (pts.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= spacing)) pts.push(p);
    }
    if (pts.length === count) return pts;
  }
  return null;
}

function connected(count, edges) {
  const adj = Array.from({length: count}, () => []);
  for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  const seen = new Set([0]), stack = [0];
  while (stack.length) for (const n of adj[stack.pop()]) if (!seen.has(n)) { seen.add(n); stack.push(n); }
  return seen.size === count;
}
const degrees = (count, edges) => edges.reduce((d, [a, b]) => (d[a]++, d[b]++, d), Array(count).fill(0));

function buildSolved(rand, spec) {
  const pts = placePoints(rand, spec.lanterns);
  if (!pts) return (stats.points++, null);
  const pairs = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
    pairs.push([i, j, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])]);
  pairs.sort((a, b) => a[2] - b[2]);
  let edges = [];
  for (const [i, j, len] of pairs) {
    if (len > MAX_LEN) continue;
    const crosses = edges.some(([a, b]) => a !== i && a !== j && b !== i && b !== j && R.segmentsCross(pts[i], pts[j], pts[a], pts[b]));
    const brushes = pts.some((p, k) => k !== i && k !== j && R.distToSeg(p, pts[i], pts[j]) < CLEAR);
    if (!crosses && !brushes) edges.push([i, j]);
  }
  if (edges.length < spec.strands) return (stats.strands++, null);
  // Take strands away at random until the count is right, keeping two per lantern and one picture.
  const order = shuffled(rand, edges.map((_, k) => k));
  const removed = new Set();
  for (const k of order) {
    if (edges.length - removed.size <= spec.strands) break;
    const trial = edges.filter((_, m) => m !== k && !removed.has(m));
    if (degrees(pts.length, trial).every(d => d >= 2) && connected(pts.length, trial)) removed.add(k);
  }
  edges = edges.filter((_, m) => !removed.has(m));
  if (edges.length !== spec.strands || !degrees(pts.length, edges).every(d => d >= 2)) return (stats.trim++, null);
  return {solved: pts, edges};
}

// Fisher-Yates, so the order depends only on the seed (not on how the engine sorts).
function shuffled(rand, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export const scrambleStats = {touch: 0, low: 0, high: 0};
function scramble(rand, solved, edges, spec) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const ids = shuffled(rand, solved.map((_, i) => i)).slice(0, spec.shuffle);
    // A shuffle where every chosen lantern moves (rotate the chosen spots by one or more places).
    const shift = 1 + Math.floor(rand() * (ids.length - 1));
    const start = solved.map(p => p.slice());
    ids.forEach((id, k) => { start[id] = solved[ids[(k + shift) % ids.length]].slice(); });
    let found = R.crossings(start, edges);
    // Generated levels nudge a lantern that sits on a strand a little to one side, so the tangle reads
    // clearly (the hand-tuned first ten never needed it, and keep their layouts).
    for (let pass = 0; spec.nudge && found.touches.length && pass < 8; pass++) {
      for (const touch of found.touches) {
        const i = touch.lantern, angle = rand() * Math.PI * 2, reach = 14 + rand() * 12;
        start[i] = R.placeLantern(start, i, [start[i][0] + Math.cos(angle) * reach, start[i][1] + Math.sin(angle) * reach], start[i]);
      }
      found = R.crossings(start, edges);
    }
    if (found.touches.length) { scrambleStats.touch++; continue; }
    if (found.count < spec.cross[0]) { scrambleStats.low++; continue; }
    if (found.count > spec.cross[1]) { scrambleStats.high++; continue; }
    return start;
  }
  return null;
}

export function buildLevel(spec) {
  for (let seed = spec.seed; seed < spec.seed + 20000; seed++) {
    const rand = R.rng(seed);
    const solvedPicture = buildSolved(rand, spec);
    if (!solvedPicture) continue;
    const {solved, edges} = solvedPicture;
    const start = scramble(rand, solved, edges, spec);
    if (!start) { stats.scramble++; continue; }
    const par = R.estimatePar(start, solved, edges);
    return {n: spec.n, name: spec.name, season: spec.season, seed, lanterns: spec.lanterns, mechanics: spec.mechanics,
      par, crossings: R.countCrossings(start, edges), edges, solved, start};
  }
  throw new Error(`Level ${spec.n}: no seed from ${spec.seed} met the rules`);
}

// One file per season (public/tangle/levels/<season>.js), so a phone loads only the season it plays.
export function render(levels) {
  const row = l => `{n:${l.n},name:${JSON.stringify(l.name)},season:"${l.season}",seed:${l.seed},lanterns:${l.lanterns},mechanics:${JSON.stringify(l.mechanics)},par:${l.par},crossings:${l.crossings},\n edges:${JSON.stringify(l.edges)},\n solved:${JSON.stringify(l.solved)},\n start:${JSON.stringify(l.start)}}`;
  const files = {};
  for (const season of SEASONS) {
    const list = levels.filter(l => l.season === season);
    files[`public/tangle/levels/${season}.js`] = `/* global module */
// Twinkle Tangle levels ${list[0].n}-${list[list.length - 1].n} (${season}). Generated by tools/twinkle-tangle/generate-levels.mjs:
// edit the table there and run it, never this file. Positions are on the 360 x 480 board; edges are
// strands between lanterns.
(function(root){
"use strict";
var levels=[
${list.map(row).join(",\n")}
];
if(root.TangleRules)root.TangleRules.addLevels(levels);
if(typeof module==="object"&&module.exports)module.exports=levels;
})(typeof window==="undefined"?globalThis:window);
`;
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = render(TABLE.map(buildLevel));
  const stale = Object.keys(files).filter(file => { try { return readFileSync(join(ROOT, file), "utf8") !== files[file]; } catch { return true; } });
  if (process.argv.includes("--check")) {
    if (stale.length) {
      console.error(stale.join(", ") + " out of step: run node tools/twinkle-tangle/generate-levels.mjs and commit.");
      process.exit(1);
    }
    console.log("Twinkle Tangle levels match their table.");
  } else {
    mkdirSync(join(ROOT, "public", "tangle", "levels"), {recursive: true});
    for (const [file, text] of Object.entries(files)) writeFileSync(join(ROOT, file), text);
    console.log(`Wrote ${TABLE.length} levels to public/tangle/levels/ (${Object.keys(files).length} season files)`);
  }
}
