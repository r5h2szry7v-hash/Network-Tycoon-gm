// Twinkle Tangle levels: builds public/tangle/levels.js from the table below.
//
//   node tools/twinkle-tangle/generate-levels.mjs           write public/tangle/levels.js
//   node tools/twinkle-tangle/generate-levels.mjs --check   exit 1 if the file is out of step (CI)
//
// Each level starts from its seed. The generator builds a solved picture first (lanterns spread over the
// board, strands that never cross or brush past another lantern, every lantern on two or more strands,
// all joined up), then shuffles some lanterns into each other's spots until the crossing count lands in
// the level's range. A seed that cannot meet the rules moves on to the next seed; the seed that worked
// is written into the file, and the finished positions are stored in full, so a level never changes
// between versions even if this script does.
import {readFileSync, writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "public", "tangle", "levels.js");
const R = require("../../public/tangle/rules.js");

// n, name, lanterns, strands, crossings [min, max] in the starting tangle, lanterns shuffled, first seed.
// Spring opens gently so the first solve comes inside a minute, then rises in a sawtooth with a
// relief level after each harder stretch.
export const TABLE = [
  {n: 1, name: "Porch Lights", lanterns: 5, strands: 6, cross: [1, 1], shuffle: 2, seed: 101},
  {n: 2, name: "Garden Gate", lanterns: 5, strands: 7, cross: [2, 3], shuffle: 3, seed: 202},
  {n: 3, name: "Tulip Row", lanterns: 6, strands: 8, cross: [2, 4], shuffle: 3, seed: 303},
  {n: 4, name: "Puddle Hop", lanterns: 6, strands: 9, cross: [3, 5], shuffle: 4, seed: 404},
  {n: 5, name: "Kite Tails", lanterns: 7, strands: 10, cross: [4, 6], shuffle: 5, seed: 505},
  {n: 6, name: "Picnic Blanket", lanterns: 5, strands: 7, cross: [2, 3], shuffle: 3, seed: 606},
  {n: 7, name: "Bunny Trail", lanterns: 7, strands: 11, cross: [4, 7], shuffle: 5, seed: 707},
  {n: 8, name: "Blossom Arch", lanterns: 8, strands: 12, cross: [5, 8], shuffle: 6, seed: 808},
  {n: 9, name: "Rainy Day Maze", lanterns: 8, strands: 13, cross: [6, 9], shuffle: 7, seed: 909},
  {n: 10, name: "Bandstand", lanterns: 8, strands: 12, cross: [4, 6], shuffle: 6, seed: 1010},
];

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
  if (!pts) return null;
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
  if (edges.length < spec.strands) return null;
  // Take strands away at random until the count is right, keeping two per lantern and one picture.
  const order = shuffled(rand, edges.map((_, k) => k));
  const removed = new Set();
  for (const k of order) {
    if (edges.length - removed.size <= spec.strands) break;
    const trial = edges.filter((_, m) => m !== k && !removed.has(m));
    if (degrees(pts.length, trial).every(d => d >= 2) && connected(pts.length, trial)) removed.add(k);
  }
  edges = edges.filter((_, m) => !removed.has(m));
  if (edges.length !== spec.strands || !degrees(pts.length, edges).every(d => d >= 2)) return null;
  return {solved: pts, edges};
}

// Fisher-Yates, so the order depends only on the seed (not on how the engine sorts).
function shuffled(rand, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function scramble(rand, solved, edges, spec) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const ids = shuffled(rand, solved.map((_, i) => i)).slice(0, spec.shuffle);
    // A shuffle where every chosen lantern moves (rotate the chosen spots by one or more places).
    const shift = 1 + Math.floor(rand() * (ids.length - 1));
    const start = solved.map(p => p.slice());
    ids.forEach((id, k) => { start[id] = solved[ids[(k + shift) % ids.length]].slice(); });
    const found = R.crossings(start, edges);
    if (found.touches.length || found.count < spec.cross[0] || found.count > spec.cross[1]) continue;
    return start;
  }
  return null;
}

export function buildLevel(spec) {
  for (let seed = spec.seed; seed < spec.seed + 5000; seed++) {
    const rand = R.rng(seed);
    const solvedPicture = buildSolved(rand, spec);
    if (!solvedPicture) continue;
    const {solved, edges} = solvedPicture;
    const start = scramble(rand, solved, edges, spec);
    if (!start) continue;
    const par = R.estimatePar(start, solved, edges);
    return {n: spec.n, name: spec.name, season: "spring", seed, lanterns: spec.lanterns, mechanics: [],
      par, crossings: R.countCrossings(start, edges), edges, solved, start};
  }
  throw new Error(`Level ${spec.n}: no seed from ${spec.seed} met the rules`);
}

export function render(levels) {
  const row = l => `{n:${l.n},name:${JSON.stringify(l.name)},season:"${l.season}",seed:${l.seed},lanterns:${l.lanterns},mechanics:${JSON.stringify(l.mechanics)},par:${l.par},crossings:${l.crossings},\n edges:${JSON.stringify(l.edges)},\n solved:${JSON.stringify(l.solved)},\n start:${JSON.stringify(l.start)}}`;
  return `/* global module */
// Twinkle Tangle level table. Generated by tools/twinkle-tangle/generate-levels.mjs: edit the table there
// and run it, never this file. Positions are on the 360 x 480 board; edges are strands between lanterns.
(function(root){
"use strict";
var levels=[
${levels.map(row).join(",\n")}
];
if(root.TangleRules)root.TangleRules.addLevels(levels);
if(typeof module==="object"&&module.exports)module.exports=levels;
})(typeof window==="undefined"?globalThis:window);
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = render(TABLE.map(buildLevel));
  if (process.argv.includes("--check")) {
    if (readFileSync(OUT, "utf8") !== text) {
      console.error("public/tangle/levels.js is out of step: run node tools/twinkle-tangle/generate-levels.mjs and commit.");
      process.exit(1);
    }
    console.log("Twinkle Tangle levels match their table.");
  } else {
    writeFileSync(OUT, text);
    console.log(`Wrote ${TABLE.length} levels to public/tangle/levels.js`);
  }
}
