// Builds public/starlight/levels.js: the hand-made pictures and finales (tools/starlight/pictures.mjs) and generated
// skies, placed on a sawtooth difficulty curve (each run of 5 opens with an easy breather and climbs), every puzzle
// checked by rules.js check() (solvable, no crossings, stars 48 apart, lines clear of other stars by 20).
//   node tools/starlight/build-levels.mjs          (write levels.js)
//   node tools/starlight/build-levels.mjs --check  (report only)
//   node tools/starlight/build-levels.mjs --stdout (print levels.js; the tests compare it with the file)
import {createRequire} from "node:module"; import {writeFileSync} from "node:fs";
const R = createRequire(import.meta.url)("../../public/starlight/rules.js");
const S = createRequire(import.meta.url)("../../public/starlight/sky.js");
const {PICTURES, FINALES, SHAPES} = await import("./pictures.mjs");
export const generate = S.generate;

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

// The best generated sky for a slot: tries seeds and keeps the one whose trap rate is closest to the target (at most 30
// lines to draw).
function pick(n, target, opts, tries = 160) {
  let best = null;
  for (let t = 0; t < tries; t++) {
    const p = generate(n * 7919 + t * 104729 + 17, opts); if (!p) continue;
    const d = R.difficulty(p, 300, n); if (d.lines > 30) continue;
    const score = Math.abs(d.trap - target) + (d.starts ? 0 : 9);
    if (!best || score < best.score) best = {score, p, d};
    if (opts.fast && score < .02) break;
  }
  if (!best) throw new Error("no sky for puzzle " + n);
  return {id: "sky-" + n, title: S.nameFor(n), ...best.p};
}

// A picture slot between the generated ones: the shape's outline, with inner lines and the slot's twists tried from a seed
// until it is as hard as the slot asks. It keeps the slot's old id ("sky-23"), so a star earned there stays; pic names
// the painting.
function shape(n, name, target, opts, tries = 9000) {
  const {title, ring, nodes} = SHAPES[name], rand = R.seeded(n * 7919 + 5), any = list => list.splice(Math.floor(rand() * list.length), 1)[0];
  const fits = (edges, [a, b]) => !edges.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a) || R.crosses(nodes[a], nodes[b], nodes[e[0]], nodes[e[1]])) && !nodes.some((q, s) => s !== a && s !== b && R.segGap(q, nodes[a], nodes[b]) < R.CLEAR);
  const pairs = []; nodes.forEach((_, a) => nodes.forEach((_, b) => { if (b > a) pairs.push([a, b]) }));
  let best = null;
  for (let t = 0; t < tries && !(best && best.score < .03); t++) {
    let edges = Array.from({length: ring}, (_, i) => [i, (i + 1) % ring]);
    const left = pairs.slice(), inner = 2 + Math.floor(rand() * 7);
    while (left.length && edges.length < ring + inner) { const e = any(left); if (fits(edges, e)) edges.push(e) }
    const free = edges.map((_, i) => i);
    for (let i = 0; i < (opts.bright || 0) && free.length; i++) { const k = any(free); edges[k] = [edges[k][0], edges[k][1], "b"] }
    let p = {nodes, edges};
    if (opts.warp) { const far = pairs.filter(([a, b]) => Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]) > 130 && !edges.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))); if (!far.length) continue; p.warps = [far[Math.floor(rand() * far.length)]] }
    if (!R.solve(p)) continue;
    if (opts.comet) { const comets = []; for (let i = 0; i < opts.comet && free.length; i++) { const e = edges[any(free)]; comets.push([e[0], e[1]]) } p = orient({...p, comets}) }
    if (R.check(p).length || (p.warps && R.solve({nodes, edges: p.edges}))) continue; // a wormhole has to be needed
    const d = R.difficulty(p, 150, n), score = Math.abs(d.trap - target) + (d.starts ? 0 : 9);
    if (d.lines <= 30 && (!best || score < best.score)) best = {score, p};
  }
  if (!best) throw new Error("no lines fit " + name);
  return {id: "sky-" + n, title, pic: name, ...best.p};
}

// Points a hand-made picture's comet lines (comets: [[a, b]...]) the way a real solution flows through them.
function orient(p) {
  if (!p.comets) return p;
  const {comets, ...q} = p, sol = R.solve(q), L = R.compile(q), flow = {}; let at = sol.start;
  sol.lines.forEach(k => { const l = L[k], to = l.a === at ? l.b : l.a; if (!flow[k]) flow[k] = [at, to]; at = to; });
  return {...q, edges: q.edges.map((e, k) => comets.some(c => (c[0] === e[0] && c[1] === e[1]) || (c[1] === e[0] && c[0] === e[1])) ? [...flow[k], "c"] : e)};
}

// Generated slots: gen = target trap rate, a grid size and the twists (tip: a line Pooch says on it). Sizes: s 3x3, m 3x4, w 4x3, l 4x4, x 5x4.
const SZ = {s: {cols: 3, rows: 3, density: .8}, m: {cols: 3, rows: 4, density: .75}, w: {cols: 4, rows: 3, density: .7}, l: {cols: 4, rows: 4, density: .6}, x: {cols: 5, rows: 4, density: .5}};
const LN = {s: [8, 14], m: [10, 18], w: [10, 18], l: [12, 22], x: [14, 24]};
const G = (gen, size, tw = {}) => ({gen, ...SZ[size], minLines: LN[size][0], maxLines: LN[size][1], fast: true, ...tw});
const b1 = {bright: 1}, b2 = {bright: 2}, b3 = {bright: 3}, c1 = {comet: 1}, c2 = {comet: 2}, c3 = {comet: 3}, c4 = {comet: 4}, w = {warp: true};
const bw = {bright: 1, warp: true}, bc = {bright: 1, comet: 2}, cw = {comet: 2, warp: true}, all = {bright: 1, comet: 2, warp: true}, all2 = {bright: 2, comet: 3, warp: true};

// Chapters: name, twist and the puzzles in play order ("pic:<id>", "finale", or {gen: target trap rate, ...opts}).
export const CHAPTERS = [
  {n: 1, id: "first-light", name: "First Light", twist: "plain", slots: [
    "pic:tent", "pic:kite", "pic:bow", "pic:fish", "pic:house",
    "pic:sailboat", "pic:envelope", {gen: .3, cols: 3, rows: 4, density: .75, minLines: 9, maxLines: 12}, "pic:star", "pic:paw",
    {gen: .08, cols: 3, rows: 3, density: .8, minLines: 8, maxLines: 10}, {gen: .3, cols: 4, rows: 3, density: .7, minLines: 11, maxLines: 14}, "pic:rocket", {gen: .5, cols: 4, rows: 4, density: .6, minLines: 13, maxLines: 16}, "finale"]},
  {n: 2, id: "bright-nebula", name: "Bright Nebula", twist: "bright", slots: [
    {...G(.12, "s", b1), maxLines: 10, tip: "Gold lines are bright lines. Draw each one twice!"}, G(.4, "s", b1), G(.5, "m", b1), G(.58, "m", b2), G(.65, "l", b2),
    G(.3, "s", b2), G(.45, "m", b1), G(.55, "w", b2), G(.62, "l", b2), G(.7, "l", b3),
    G(.35, "m", b1), G(.5, "w", b2), G(.6, "l", b2), G(.68, "l", b3), "finale"]},
  {n: 3, id: "comet-trail", name: "Comet Trail", twist: "comet", slots: [
    {...G(.1, "s", c1), density: .7, minLines: 7, maxLines: 10, fast: false, tip: "Comet lines flow one way. Follow the arrows!"}, G(.45, "s", c2), G(.6, "m", c2), G(.7, "m", c3), G(.78, "l", c3),
    G(.35, "s", c2), G(.55, "m", c2), G(.68, "w", c3), G(.75, "l", c3), G(.82, "l", c4),
    G(.4, "m", c2), G(.6, "w", c3), G(.72, "l", c3), G(.8, "l", c4), "finale"]},
  {n: 4, id: "wormhole-way", name: "Wormhole Way", twist: "wormhole", slots: [
    {...G(.1, "s", w), maxLines: 11, tip: "Stand on a swirl, then tap the other swirl to hop across. One hop per puzzle."}, G(.35, "s", w), G(.45, "m", w), G(.55, "m", w), G(.62, "l", w),
    G(.3, "s", w), G(.45, "m", w), G(.55, "w", w), G(.62, "l", w), G(.7, "l", w),
    G(.38, "m", w), G(.52, "w", w), G(.62, "l", w), G(.7, "x", w), "finale"]},
  {n: 5, id: "deep-sky", name: "Deep Sky", twist: "mixed", slots: [
    G(.4, "s", bw), G(.6, "m", bc), G(.7, "m", cw), G(.76, "l", bw), G(.82, "l", bc),
    G(.45, "s", cw), G(.62, "m", bw), G(.72, "w", bc), G(.8, "l", cw), G(.85, "l", bw),
    G(.5, "m", bc), G(.68, "w", cw), G(.76, "l", bw), G(.84, "l", bc), "finale"]},
  {n: 6, id: "starfall", name: "Starfall", twist: "all", slots: [
    G(.5, "s", all), G(.7, "m", all), G(.78, "m", all), G(.84, "l", all), G(.88, "l", all2),
    G(.55, "s", all), G(.72, "m", all), G(.8, "w", all), G(.86, "l", all), G(.9, "l", all2),
    G(.6, "m", all), G(.76, "w", all), G(.84, "l", all), G(.9, "x", all2), "finale"]}
];

// Where the paintings of batch 28 go: two or three in each of chapters 2 to 6, on a slot that was a generated sky.
const PAINTED = {18: "teapot", 23: "fox", 27: "lantern", 33: "whale", 38: "feather", 42: "acorn", 48: "otter", 54: "bell", 63: "owl", 69: "swan", 78: "mitten", 84: "harp"};
const puzzles = [], report = [];
for (const ch of CHAPTERS) ch.slots.forEach((slot, i) => {
  const n = puzzles.length + 1;
  let p;
  if (slot === "finale") p = orient({...FINALES[ch.n]});
  else if (typeof slot === "string") p = orient({...PICTURES.find(x => "pic:" + x.id === slot)});
  else { const {gen, tip, ...opts} = slot; p = PAINTED[n] ? shape(n, PAINTED[n], gen, opts) : pick(n, gen, opts); if (tip) p.tip = tip; }
  if (p.planar) { p = planar(p); delete p.planar; }
  const bad = R.check(p); if (bad.length) throw new Error(`puzzle ${n} (${p.id}): ${bad.join("; ")}`);
  const d = R.difficulty(p, 500, n);
  puzzles.push({n, chapter: ch.n, ...p, kind: R.kindOf(p), d: {lines: d.lines, choices: d.choices, trap: d.trap}});
  report.push(`${String(n).padStart(3)}  ch${ch.n}  ${p.id.padEnd(10)} lines ${String(d.lines).padStart(2)}  choices ${String(d.choices).padStart(2)}  trap ${d.trap.toFixed(3)}  starts ${d.starts}`);
});
// Wild Sky (puzzle 91 on, made on the phone by sky.js wild()) never goes past chapter 6's hardest puzzle.
const ch6 = puzzles.filter(p => p.chapter === 6), wild = {trap: Math.max(...ch6.map(p => p.d.trap)), lines: Math.max(...ch6.map(p => p.d.lines))};
const STDOUT = process.argv.includes("--stdout");
if (!STDOUT) console.log(report.join("\n") + `\nWild Sky cap: trap ${wild.trap}, lines ${wild.lines}`);
if (process.argv.includes("--chart")) chart();
const chapters = CHAPTERS.map(({slots, ...c}) => ({...c, first: puzzles.find(p => p.chapter === c.n).n, last: puzzles.filter(p => p.chapter === c.n).pop().n}));
const file = `/* global module */
// Starlight Tracer puzzles, written by tools/starlight/build-levels.mjs from tools/starlight/pictures.mjs and its generator.
// Do not edit by hand: change the source and run the tool again. d = difficulty (lines, real choices, trap rate).
(function (root) { const LEVELS = ${JSON.stringify({chapters, puzzles, wild})};
  if (typeof module === "object" && module.exports) module.exports = LEVELS; else root.StarlightLevels = LEVELS; })(typeof window !== "undefined" ? window : globalThis);
`;
if (STDOUT) process.stdout.write(file); else if (!process.argv.includes("--check")) writeFileSync(new URL("../../public/starlight/levels.js", import.meta.url), file);

// --chart: design/starlight/difficulty-chart.svg, the trap rate of puzzles 1-150 (Wild Sky from 91), one dot per puzzle
// coloured by chapter, finales ringed.
function chart() {
  const rows = puzzles.map(p => ({n: p.n, ch: p.chapter, trap: p.d.trap, fin: !!p.finale}));
  for (let n = 91; n <= 150; n++) { const q = S.wild(n, wild); rows.push({n, ch: 7, trap: R.difficulty(q, 500, n).trap, fin: false}); }
  const W = 900, H = 360, L = 56, T = 48, PW = W - L - 24, PH = H - T - 60, x = n => L + (n - 1) / 149 * PW, y = t => T + (1 - t) * PH;
  const col = ["", "#5fa8ff", "#c6a0f5", "#3fc6b8", "#9a7bff", "#6f7de8", "#e8b54a", "#ff8fb8"], names = ["", "First Light", "Bright Nebula", "Comet Trail", "Wormhole Way", "Deep Sky", "Starfall", "Wild Sky"];
  let g = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="system-ui,sans-serif" font-size="12"><rect width="${W}" height="${H}" fill="#0f1630"/>`;
  g += `<text x="${L}" y="26" fill="#eef3ff" font-size="16" font-weight="600">Starlight Tracer: trap rate by puzzle (share of 500 random walks that get stuck)</text>`;
  for (let t = 0; t <= 1.001; t += .25) g += `<line x1="${L}" x2="${L + PW}" y1="${y(t)}" y2="${y(t)}" stroke="#2a3560"/><text x="${L - 8}" y="${y(t) + 4}" fill="#aab4d6" text-anchor="end">${t.toFixed(2)}</text>`;
  [1, 15, 30, 45, 60, 75, 90, 120, 150].forEach(n => { g += `<text x="${x(n)}" y="${T + PH + 18}" fill="#aab4d6" text-anchor="middle">${n}</text>`; });
  g += `<line x1="${x(90.5)}" x2="${x(90.5)}" y1="${T}" y2="${T + PH}" stroke="#56618f" stroke-dasharray="4 4"/><line x1="${L}" x2="${L + PW}" y1="${y(wild.trap)}" y2="${y(wild.trap)}" stroke="#e8b54a" stroke-dasharray="2 4"/>`;
  g += `<polyline fill="none" stroke="#56618f" stroke-width="1" points="${rows.map(r => x(r.n).toFixed(1) + "," + y(r.trap).toFixed(1)).join(" ")}"/>`;
  rows.forEach(r => { g += `<circle cx="${x(r.n).toFixed(1)}" cy="${y(r.trap).toFixed(1)}" r="${r.fin ? 5 : 3.2}" fill="${col[r.ch]}"${r.fin ? ' stroke="#ffffff" stroke-width="1.5"' : ""}/>`; });
  names.slice(1).forEach((nm, i) => { const lx = L + i * 122; g += `<circle cx="${lx + 5}" cy="${H - 18}" r="5" fill="${col[i + 1]}"/><text x="${lx + 14}" y="${H - 14}" fill="#dfe6ff">${nm}</text>`; });
  g += `</svg>\n`;
  writeFileSync(new URL("../../design/starlight/difficulty-chart.svg", import.meta.url), g);
}
