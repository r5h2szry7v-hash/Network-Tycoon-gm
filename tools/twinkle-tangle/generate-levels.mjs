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
// Mechanics by level (rules.js has the rules, the page draws them):
//   fixed: some lanterns hang on hooks and cannot move     colors: only same-colour strands can cross
//   obstacles: a fountain, tree or gazebo snags strands     stretch: a strand pulled too long counts as a tangle
//   knots: tap a bow to swap the far ends of two strands
// Each season brings one new idea. From Summer on, every fourth level (not an intro or relief level) also
// hangs a lantern or two on hooks, so the first idea keeps turning up.
const INTRODUCES = [21, 31, 61, 91, 101];
function mechanicsFor(n) {
  if (n <= 20) return [];
  if (n <= 30) return ["fixed"];
  const main = n <= 60 ? ["colors"] : n <= 90 ? ["obstacles"] : n <= 100 ? ["stretch"] : ["stretch", "knots"];
  const relief = (n - 1) % 10 === 6 || INTRODUCES.includes(n);
  return n > 40 && n % 4 === 0 && !relief ? ["fixed", ...main] : main;
}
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
  const step = (n - 1) % 10, intro = INTRODUCES.includes(n), has = m => mechanics.includes(m);
  return {n, season, name, mechanics, relief, lanterns,
    // Stretched strands count as tangles too, so stretch levels allow a few more.
    strands: has("colors") ? Math.round(strands * 1.2) : strands, cross: [low, high + (has("stretch") && !relief ? 3 : 0)], shuffle, seed: n * 101, nudge: true,
    // How much of each idea: one of anything on an intro level, more as a block climbs.
    fixed: has("fixed") ? (intro ? 1 : Math.min(3, 1 + Math.floor(step / 4))) : 0,
    obstacles: has("obstacles") ? (intro || relief ? 1 : Math.min(3, 1 + (step >= 3) + (n > 75 && step >= 7))) : 0,
    knots: has("knots") ? (intro || relief ? 1 : 1 + (step >= 5)) : 0,
    stretch: has("stretch")};
}
export const TABLE = Array.from({length: LEVEL_COUNT}, (_, i) => specFor(i + 1));

// Why seeds were passed over (for tuning): no room for the lanterns, too few strands, could not trim to
// the count, no shuffle in the crossing range.
export const stats = {points: 0, strands: 0, trim: 0, knots: 0, scramble: 0};

const MARGIN = 40;       // solved lanterns keep clear of the board edge
const CLEAR = 30;        // solved strands keep this far from other lanterns
const MAX_LEN = 270;     // no very long strands

// Obstacles: [x, y, radius, kind], well inside the board and apart from each other.
const OBSTACLE_KINDS = [["fountain", 26], ["tree", 22], ["gazebo", 30]];
function placeObstacles(rand, count) {
  const out = [];
  for (let tries = 0; out.length < count && tries < 500; tries++) {
    const [kind, r] = OBSTACLE_KINDS[Math.floor(rand() * OBSTACLE_KINDS.length)];
    const o = [Math.round(80 + rand() * 200), Math.round(90 + rand() * 300), r, kind];
    if (out.every(q => Math.hypot(q[0] - o[0], q[1] - o[1]) >= 130)) out.push(o);
  }
  return out.length === count ? out : null;
}

function placePoints(rand, count, obstacles) {
  const w = R.BOARD.w - 2 * MARGIN, h = R.BOARD.h - 2 * MARGIN;
  const spacing = Math.min(150, Math.sqrt(w * h / count) * 0.78);
  const clear = p => !obstacles || obstacles.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) >= o[2] + R.OBSTACLE_GAP + 10);
  for (let attempt = 0; attempt < 200; attempt++) {
    const pts = [];
    for (let tries = 0; pts.length < count && tries < 4000; tries++) {
      const p = [Math.round(MARGIN + rand() * w), Math.round(MARGIN + rand() * h)];
      if (clear(p) && pts.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= spacing)) pts.push(p);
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
  const obstacles = spec.obstacles ? placeObstacles(rand, spec.obstacles) : null;
  if (spec.obstacles && !obstacles) return (stats.points++, null);
  const pts = placePoints(rand, spec.lanterns, obstacles);
  if (!pts) return (stats.points++, null);
  const pairs = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
    pairs.push([i, j, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])]);
  pairs.sort((a, b) => a[2] - b[2]);
  // Shortest strands first; a strand never crosses another of its colour, brushes past a lantern or
  // runs near an obstacle. On two-colour levels each strand goes in whichever colour has fewer so far
  // (or the other, if it would cross there), so gold and blue share the board.
  const maxLen = spec.stretch ? 210 : MAX_LEN, two = spec.mechanics.includes("colors");
  let edges = [], colors = [];
  const free = (i, j, color) => !edges.some(([a, b], k) => colors[k] === color && a !== i && a !== j && b !== i && b !== j && R.segmentsCross(pts[i], pts[j], pts[a], pts[b]));
  for (const [i, j, len] of pairs) {
    if (len > maxLen) continue;
    if (pts.some((p, k) => k !== i && k !== j && R.distToSeg(p, pts[i], pts[j]) < CLEAR)) continue;
    if (obstacles && obstacles.some(o => R.distToSeg(o, pts[i], pts[j]) < o[2] + 8)) continue;
    const first = two && colors.filter(Boolean).length * 2 < colors.length ? 1 : 0;
    const color = [first, 1 - first].slice(0, two ? 2 : 1).find(c => free(i, j, c));
    if (color !== undefined) { edges.push([i, j]); colors.push(color); }
  }
  if (edges.length < spec.strands) return (stats.strands++, null);
  // Take strands away at random until the count is right, keeping two per lantern and one picture.
  const order = shuffled(rand, edges.map((_, k) => k));
  const removed = new Set();
  for (const k of order) {
    if (edges.length - removed.size <= spec.strands) break;
    // On two-colour levels only the colour with more strands gives one up.
    if (two) { const kept = colors.filter((c, m) => !removed.has(m)), mine = kept.filter(c => c === colors[k]).length; if (mine * 2 < kept.length) continue; }
    const trial = edges.filter((_, m) => m !== k && !removed.has(m));
    if (degrees(pts.length, trial).every(d => d >= 2) && connected(pts.length, trial)) removed.add(k);
  }
  colors = colors.filter((_, m) => !removed.has(m));
  edges = edges.filter((_, m) => !removed.has(m));
  if (edges.length !== spec.strands || !degrees(pts.length, edges).every(d => d >= 2)) return (stats.trim++, null);
  const level = {solved: pts, edges};
  if (spec.mechanics.includes("colors")) {
    // Both colours well used, and the answer itself has gold crossing blue, so colour matters.
    const blue = colors.filter(Boolean).length, over = R.crossings(pts, edges).pairs.length;
    if (blue < edges.length * 0.35 || blue > edges.length * 0.65 || over < (spec.relief ? 1 : 2)) return (stats.trim++, null);
    level.colors = colors;
  }
  if (obstacles) level.obstacles = obstacles;
  if (spec.stretch) level.stretch = Math.round(Math.max(140, Math.max(...edges.map(([a, b]) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]))) * 1.15));
  if (spec.fixed) {
    // Hooks go on well-connected lanterns, where pinning one down changes the puzzle.
    const degree = degrees(pts.length, edges), busy = shuffled(rand, pts.map((_, i) => i)).sort((a, b) => degree[b] - degree[a]);
    level.fixed = busy.slice(0, spec.fixed).sort((a, b) => a - b);
  }
  if (spec.knots && !tieBows(rand, level, spec.knots)) return (stats.knots++, null);
  return level;
}

// Bows: pairs of nearby strands with no lantern in common, oriented so that tapping the bow (swapping
// their far ends) tangles the answer. A bow never creates a strand that is already there.
function tieBows(rand, level, count) {
  const {solved: pts, edges} = level, mid = ([a, b]) => [(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2];
  const has = (x, y) => edges.some(([a, b]) => (a === x && b === y) || (a === y && b === x));
  const options = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const [a, b] = edges[i];
    for (const [c, d] of [edges[j], [edges[j][1], edges[j][0]]]) {
      if (new Set([a, b, c, d]).size < 4 || has(a, d) || has(c, b)) continue;
      const m = mid(edges[i]), n = mid(edges[j]);
      if (Math.hypot(m[0] - n[0], m[1] - n[1]) > 150) continue;
      const trial = edges.map(e => e.slice());
      trial[i] = [a, d]; trial[j] = [c, b];
      if (R.countCrossings(pts, trial, R.rulesFor(level)) >= 1) options.push([i, j, [c, d]]);
    }
  }
  const knots = [], used = new Set();
  for (const [i, j, second] of shuffled(rand, options)) {
    if (knots.length === count) break;
    if (used.has(i) || used.has(j)) continue;
    used.add(i); used.add(j);
    edges[j] = second.slice();
    knots.push([i, j]);
  }
  if (knots.length !== count) return false;
  level.knots = knots;
  return true;
}

// Fisher-Yates, so the order depends only on the seed (not on how the engine sorts).
function shuffled(rand, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export const scrambleStats = {touch: 0, low: 0, high: 0};
function scramble(rand, level, spec) {
  const {solved} = level, rules = R.rulesFor(level), free = solved.map((_, i) => i).filter(i => !rules.fixed.includes(i));
  for (let attempt = 0; attempt < 400; attempt++) {
    // Bows start tied the wrong way round: all of them on an intro level, otherwise at least one.
    let knotStart = null;
    if (rules.knots.length) {
      knotStart = rules.knots.map(() => (spec.relief || rand() < 0.6 ? 1 : 0));
      if (!knotStart.includes(1)) knotStart[Math.floor(rand() * knotStart.length)] = 1;
    }
    const edges = R.tieKnots(level.edges, rules.knots, knotStart);
    const ids = shuffled(rand, free).slice(0, Math.min(spec.shuffle, free.length));
    // A shuffle where every chosen lantern moves (rotate the chosen spots by one or more places).
    const shift = 1 + Math.floor(rand() * (ids.length - 1));
    const start = solved.map(p => p.slice());
    ids.forEach((id, k) => { start[id] = solved[ids[(k + shift) % ids.length]].slice(); });
    let found = R.crossings(start, edges, rules);
    // Generated levels nudge a lantern that sits on a strand a little to one side, so the tangle reads
    // clearly (the hand-tuned first ten never needed it, and keep their layouts).
    for (let pass = 0; spec.nudge && found.touches.length && pass < (spec.mechanics.length ? 16 : 8); pass++) {
      for (const touch of found.touches) {
        // A lantern on a hook stays put; one end of the strand moves instead.
        const ends = R.tieKnots(level.edges, rules.knots, knotStart)[touch.edge];
        const i = !rules.fixed.includes(touch.lantern) ? touch.lantern : ends.find(e => !rules.fixed.includes(e));
        if (i === undefined) continue;
        const angle = rand() * Math.PI * 2, reach = 14 + rand() * 12;
        start[i] = R.placeLantern(start, i, [start[i][0] + Math.cos(angle) * reach, start[i][1] + Math.sin(angle) * reach], start[i], rules);
      }
      found = R.crossings(start, edges, rules);
    }
    if (found.touches.length) { scrambleStats.touch++; continue; }
    if (found.count < spec.cross[0]) { scrambleStats.low++; continue; }
    if (found.count > spec.cross[1]) { scrambleStats.high++; continue; }
    if (start.some((p, i) => !R.fits(start, i, p, rules))) { scrambleStats.touch++; continue; }
    return {start, knotStart};
  }
  return null;
}

export function buildLevel(spec) {
  for (let seed = spec.seed; seed < spec.seed + 20000; seed++) {
    const rand = R.rng(seed);
    const solvedPicture = buildSolved(rand, spec);
    if (!solvedPicture) continue;
    const scrambled = scramble(rand, solvedPicture, spec);
    if (!scrambled) { stats.scramble++; continue; }
    const level = {...solvedPicture, start: scrambled.start};
    if (scrambled.knotStart) level.knotStart = scrambled.knotStart;
    const rules = R.rulesFor(level);
    return {n: spec.n, name: spec.name, season: spec.season, seed, lanterns: spec.lanterns, mechanics: spec.mechanics,
      par: R.estimatePar(level), crossings: R.countCrossings(level.start, R.tieKnots(level.edges, rules.knots, level.knotStart), rules),
      ...level};
  }
  throw new Error(`Level ${spec.n}: no seed from ${spec.seed} met the rules`);
}

// One file per season (public/tangle/levels/<season>.js), so a phone loads only the season it plays.
export function render(levels) {
  const extra = l => ["fixed", "colors", "obstacles", "stretch", "knots", "knotStart"].filter(k => l[k] !== undefined).map(k => `,${k}:${JSON.stringify(l[k])}`).join("");
  const row = l => `{n:${l.n},name:${JSON.stringify(l.name)},season:"${l.season}",seed:${l.seed},lanterns:${l.lanterns},mechanics:${JSON.stringify(l.mechanics)},par:${l.par},crossings:${l.crossings},\n edges:${JSON.stringify(l.edges)},\n solved:${JSON.stringify(l.solved)},\n start:${JSON.stringify(l.start)}${extra(l) ? ",\n" + extra(l).slice(1) : ""}}`;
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
