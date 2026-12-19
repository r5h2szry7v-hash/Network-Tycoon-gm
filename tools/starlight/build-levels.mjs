// Builds public/starlight/levels.js: the hand-made pictures and finales (tools/starlight/pictures.mjs) and generated
// skies, placed on a sawtooth difficulty curve (each run of 5 opens with an easy breather and climbs), every puzzle
// checked by rules.js check() (solvable, no crossings, stars 48 apart, lines clear of other stars by 20).
//   node tools/starlight/build-levels.mjs          (write levels.js)
//   node tools/starlight/build-levels.mjs --check  (report only)
//   node tools/starlight/build-levels.mjs --stdout (print levels.js; the tests compare it with the file)
import {createRequire} from "node:module"; import {writeFileSync} from "node:fs";
const R = createRequire(import.meta.url)("../../public/starlight/rules.js");
const {PICTURES, FINALES} = await import("./pictures.mjs");

// Adds a star wherever two lines cross and splits both lines there (for star shapes drawn with crossing lines).
export function planar(p) {
  const nodes = p.nodes.map(n => n.slice()); let edges = p.edges.map(e => e.slice());
  for (let guard = 0; guard < 50; guard++) {
    let hit = null;
    for (let i = 0; i < edges.length && !hit; i++) for (let j = i + 1; j < edges.length && !hit; j++) {
      const [a, b] = edges[i], [c, d] = edges[j];
      if (R.crosses(nodes[a], nodes[b], nodes[c], nodes[d])) hit = [i, j];
    }
    if (!hit) break;
    const [i, j] = hit, [a, b] = edges[i], [c, d] = edges[j], A = nodes[a], B = nodes[b], C = nodes[c], D = nodes[d];
    const den = (A[0] - B[0]) * (C[1] - D[1]) - (A[1] - B[1]) * (C[0] - D[0]), t = ((A[0] - C[0]) * (C[1] - D[1]) - (A[1] - C[1]) * (C[0] - D[0])) / den;
    const x = nodes.length; nodes.push([Math.round(A[0] + t * (B[0] - A[0])), Math.round(A[1] + t * (B[1] - A[1]))]);
    edges = edges.filter((_, k) => k !== i && k !== j).concat([[a, x], [x, b], [c, x], [x, d]]);
  }
  return {...p, nodes, edges};
}

// One generated sky from a seed: stars on a jittered grid (cols x rows), joined to near neighbours without crossings,
// then tidied so a one-line path exists (0 or 2 stars with an odd number of lines). null when the seed doesn't work.
export function generate(seed, {cols = 4, rows = 4, density = .6, minLines = 8, maxLines = 30} = {}) {
  const rand = R.seeded(seed), gx = 280 / (cols - 1), gy = 280 / (rows - 1), nodes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push([Math.round(40 + c * gx + (rand() - .5) * Math.min(20, gx - 50)), Math.round(40 + r * gy + (rand() - .5) * Math.min(20, gy - 50))]);
  const id = (r, c) => r * cols + c, cand = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c < cols - 1) cand.push([id(r, c), id(r, c + 1)]);
    if (r < rows - 1) cand.push([id(r, c), id(r + 1, c)]);
    if (r < rows - 1 && c < cols - 1) cand.push(rand() < .5 ? [id(r, c), id(r + 1, c + 1)] : [id(r, c + 1), id(r + 1, c)]);
  }
  const ok = (e, edges) => !edges.some(f => R.crosses(nodes[e[0]], nodes[e[1]], nodes[f[0]], nodes[f[1]])) && nodes.every((q, s) => s === e[0] || s === e[1] || R.segGap(q, nodes[e[0]], nodes[e[1]]) >= R.CLEAR);
  let edges = [];
  for (const e of cand) if (rand() < density && ok(e, edges)) edges.push(e);
  const deg = () => { const d = nodes.map(() => 0); edges.forEach(e => { d[e[0]]++; d[e[1]]++; }); return d; };
  const joined = es => R.linked({nodes, edges: es}, es.length ? es[0][0] : 0, es.map(() => 0));
  for (let fix = 0; fix < 40; fix++) {
    const odd = deg().map((x, i) => x % 2 ? i : -1).filter(i => i >= 0); if (odd.length <= 2) break;
    let done = false;
    for (let a = 0; a < odd.length && !done; a++) for (let b = a + 1; b < odd.length && !done; b++) {
      const A = odd[a], B = odd[b], at = edges.findIndex(e => (e[0] === A && e[1] === B) || (e[0] === B && e[1] === A));
      if (at >= 0) { const trial = edges.filter((_, k) => k !== at); if (joined(trial)) { edges = trial; done = true; } }
      else if (Math.abs(Math.floor(A / cols) - Math.floor(B / cols)) <= 1 && Math.abs(A % cols - B % cols) <= 1 && ok([A, B], edges)) { edges.push([A, B]); done = true; }
    }
    if (!done) return null;
  }
  const d = deg(), keep = [], map = {};
  d.forEach((x, i) => { if (x) { map[i] = keep.length; keep.push(nodes[i]); } });
  const p = {nodes: keep, edges: edges.map(e => [map[e[0]], map[e[1]]])};
  if (p.edges.length < minLines || p.edges.length > maxLines || !joined(p.edges) || R.check(p).length) return null;
  return p;
}

const A = ["Wandering", "Sleepy", "Silver", "Hidden", "Dancing", "Quiet", "Bright", "Drifting", "Lost", "Golden", "Frosty", "Merry", "Gentle", "Twinkling", "Velvet", "Moonlit"];
const B = ["Heron", "Lantern", "Comet", "Teapot", "Otter", "Harp", "Acorn", "Mitten", "Whale", "Pinecone", "Fox", "Bell", "Owl", "Kettle", "Swan", "Feather"];
const nameFor = n => "The " + A[(n * 5) % A.length] + " " + B[(n * 7 + 3) % B.length];

// The best generated sky for a slot: tries seeds and keeps the one whose trap rate is closest to the target.
function pick(n, target, opts, tries = 160) {
  let best = null;
  for (let t = 0; t < tries; t++) {
    const p = generate(n * 7919 + t * 104729 + 17, opts); if (!p) continue;
    const d = R.difficulty(p, 300, n);
    const score = Math.abs(d.trap - target) + (d.starts ? 0 : 9);
    if (!best || score < best.score) best = {score, p, d};
  }
  if (!best) throw new Error("no sky for puzzle " + n);
  return {id: "sky-" + n, title: nameFor(n), ...best.p};
}

// Chapters: name, twist and the puzzles in play order ("pic:<id>", "finale", or {gen: target trap rate, ...opts}).
export const CHAPTERS = [
  {n: 1, id: "first-light", name: "First Light", twist: "plain", slots: [
    "pic:tent", "pic:kite", "pic:bow", "pic:fish", "pic:house",
    "pic:sailboat", "pic:envelope", {gen: .3, cols: 3, rows: 4, density: .75, minLines: 9, maxLines: 12}, "pic:star", "pic:paw",
    {gen: .08, cols: 3, rows: 3, density: .8, minLines: 8, maxLines: 10}, {gen: .3, cols: 4, rows: 3, density: .7, minLines: 11, maxLines: 14}, "pic:rocket", {gen: .5, cols: 4, rows: 4, density: .6, minLines: 13, maxLines: 16}, "finale"]}
];

const puzzles = [], report = [];
for (const ch of CHAPTERS) ch.slots.forEach((slot, i) => {
  const n = puzzles.length + 1;
  let p;
  if (slot === "finale") p = {...FINALES[ch.n]};
  else if (typeof slot === "string") p = {...PICTURES.find(x => "pic:" + x.id === slot)};
  else { const {gen, ...opts} = slot; p = pick(n, gen, opts); }
  if (p.planar) { p = planar(p); delete p.planar; }
  const bad = R.check(p); if (bad.length) throw new Error(`puzzle ${n} (${p.id}): ${bad.join("; ")}`);
  const d = R.difficulty(p, 500, n);
  puzzles.push({n, chapter: ch.n, ...p, kind: R.kindOf(p), d: {lines: d.lines, choices: d.choices, trap: d.trap}});
  report.push(`${String(n).padStart(3)}  ch${ch.n}  ${p.id.padEnd(10)} lines ${String(d.lines).padStart(2)}  choices ${String(d.choices).padStart(2)}  trap ${d.trap.toFixed(3)}  starts ${d.starts}`);
});
const STDOUT = process.argv.includes("--stdout");
if (!STDOUT) console.log(report.join("\n"));
const chapters = CHAPTERS.map(({slots, ...c}) => ({...c, first: puzzles.find(p => p.chapter === c.n).n, last: puzzles.filter(p => p.chapter === c.n).pop().n}));
const file = `/* global module */
// Starlight Tracer puzzles, written by tools/starlight/build-levels.mjs from tools/starlight/pictures.mjs and its generator.
// Do not edit by hand: change the source and run the tool again. d = difficulty (lines, real choices, trap rate).
(function (root) { const LEVELS = ${JSON.stringify({chapters, puzzles})};
  if (typeof module === "object" && module.exports) module.exports = LEVELS; else root.StarlightLevels = LEVELS; })(typeof window !== "undefined" ? window : globalThis);
`;
if (STDOUT) process.stdout.write(file); else if (!process.argv.includes("--check")) writeFileSync(new URL("../../public/starlight/levels.js", import.meta.url), file);
