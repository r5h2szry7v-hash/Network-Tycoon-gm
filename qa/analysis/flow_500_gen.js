// Generator for Great Flow levels 251–500: 7x7 boards (251–375, 75 s) then 7 wide x 8 tall (376–500, 90 s).
// 20 chapters, sawtooth with a rising floor (starts 70 -> 92, peaks 90 -> 125 on the launch-build scale).
// Candidates are scored with the game's own buildPuzzle (loaded from the page) so taps match play.
// Usage: node flow_500_gen.js <flow/index.html> <out.json>
const fs = require('fs'), vm = require('vm');
const [file, outFile] = process.argv.slice(2);
const html = fs.readFileSync(file, 'utf8');
const pStart = html.indexOf('\nlet levelIndex=0,unlockedLevel=0,tiles={}'), pEnd = html.indexOf('\nfunction migrateSavedRunTiles');
const ctx = vm.createContext({});
vm.runInContext(`var LEVELS=[];const directions=['N','E','S','W'];let rows=5,cols=5;
${html.slice(pStart, pEnd).replace('let levelIndex=0,unlockedLevel=0,tiles={},sources=[],goalColors={},prisms=[];', 'var levelIndex=0,unlockedLevel=0,tiles={},sources=[],goalColors={},prisms=[];')}
function measure(i,cfg){LEVELS[i]=cfg;rows=cfg.rows;cols=cfg.cols;prisms=cfg.prisms||[];tiles={};buildPuzzle(i);
 const sol=cfg.solution;let taps=0,path=0;const kinds={};
 for(const [cell,t] of Object.entries(tiles)){kinds[t.kind]=1;if(!(cell in sol))continue;path++;const s=sol[cell];
  if(t.kind==='gate')taps+=t.open?0:1;else if(t.kind==='bridge'){}else if(t.kind==='straight')taps+=Math.min((s-t.rot+4)%4,(s+2-t.rot+4)%4);else taps+=(s-t.rot+4)%4}
 const colors=new Set((cfg.sources||[]).map(x=>x.color)).size||1;
 const special=['valve','gate','leak','splitter','bridge','prism'].filter(k=>kinds[k]).length+(colors-1)+(cfg.routes.length-1);
 const n=Object.keys(tiles).length;return {taps,path,tiles:n,special,diff:45*taps/29+35*n/25+20*special/6}}`, ctx);
const measure = vm.runInContext('measure', ctx);

let seed = 500500;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let R = 7, C = 7;
const nbrs = c => { const r = Math.floor(c / C), k = c % C, o = []; if (r > 0) o.push(c - C); if (k < C - 1) o.push(c + 1); if (r < R - 1) o.push(c + C); if (k > 0) o.push(c - 1); return o; };
const border = c => { const r = Math.floor(c / C), k = c % C; return r === 0 || k === 0 || r === R - 1 || k === C - 1; };
const straightAt = (route, i) => route[i - 1] - route[i] === route[i] - route[i + 1];
const dirIdx = (from, to) => to === from - C ? 0 : to === from + 1 ? 1 : to === from + C ? 2 : 3;
const step = (c, d) => { const r = Math.floor(c / C), k = c % C; if (d === 0) return r > 0 ? c - C : -1; if (d === 1) return k < C - 1 ? c + 1 : -1; if (d === 2) return r < R - 1 ? c + C : -1; return k > 0 ? c - 1 : -1; };

function walk(from, len, blocked, endOk) {
  const path = [from], used = new Set([...blocked, from]); let guard = 0;
  const go = () => { if (++guard > 3000) return false; if (path.length === len) return endOk(path);
    for (const n of shuffle(nbrs(path.at(-1)))) { if (used.has(n)) continue; path.push(n); used.add(n); if (go()) return true; path.pop(); used.delete(n); } return false; };
  return go() ? path : null;
}
function goalFrom(path, blocked, avoidNear) {
  const used = new Set([...blocked, ...path]);
  const opts = nbrs(path.at(-1)).filter(g => !used.has(g) && !avoidNear.some(s => nbrs(g).includes(s) || g === s));
  return opts.length ? pick(opts) : null;
}
function single(L, blocked = new Set()) {
  for (let t = 0; t < 200; t++) {
    const s = pick([...Array(R * C).keys()].filter(c => border(c) && !blocked.has(c)));
    const c1 = pick(nbrs(s).filter(c => !blocked.has(c))); if (c1 === undefined) continue;
    let goal = null;
    const body = walk(c1, L, new Set([...blocked, s]), p => (goal = goalFrom(p, new Set([...blocked, s]), [s])) !== null);
    if (body) return [s, ...body, goal];
  }
  return null;
}
// One spring, a splitter, two pools. Splitter inlet d -> outlets straight (d+2) and side (d+3).
function split(Lp, La, Lb) {
  for (let t = 0; t < 300; t++) {
    const pre = single(Lp); if (!pre) continue; pre.pop();
    const S = pre.at(-1), P = pre.at(-2), inlet = dirIdx(S, P);
    const a0 = step(S, (inlet + 2) % 4), b0 = step(S, (inlet + 3) % 4);
    const used = new Set(pre);
    if (a0 < 0 || b0 < 0 || used.has(a0) || used.has(b0)) continue;
    let ga = null, gb = null;
    const A = walk(a0, La, new Set([...used, b0]), p => (ga = goalFrom(p, new Set([...used, b0]), [pre[0]])) !== null); if (!A) continue;
    const used2 = new Set([...used, ...A, ga]);
    const B = walk(b0, Lb, used2, p => (gb = goalFrom(p, used2, [pre[0]])) !== null); if (!B) continue;
    return { routes: [[...pre, ...A, ga], [...pre, ...B, gb]], splitter: S };
  }
  return null;
}
function separate(La, Lb) {
  for (let t = 0; t < 200; t++) { const A = single(La); if (!A) continue; const B = single(Lb, new Set(A.flatMap(c => [c, ...nbrs(c).filter(n => n === A[0] || n === A.at(-1))]))); if (B && !B.some(c => A.includes(c))) return { routes: [A, B] }; }
  return null;
}
function crossing(LA, LB) {
  for (let t = 0; t < 400; t++) {
    const A = single(LA); if (!A) continue;
    const xs = []; for (let i = 2; i < A.length - 2; i++) if (straightAt(A, i)) xs.push(i);
    if (!xs.length) continue;
    const xi = pick(xs), X = A[xi], horiz = Math.abs(A[xi + 1] - X) === 1;
    const [up, down] = horiz ? [step(X, 0), step(X, 2)] : [step(X, 3), step(X, 1)];
    if (up < 0 || down < 0) continue;
    const blocked = new Set(A.filter(c => c !== X)); if (blocked.has(up) || blocked.has(down)) continue;
    const before = Math.max(2, Math.floor(LB / 2) - 1 + Math.floor(rnd() * 3)), after = LB - 1 - before; if (after < 2) continue;
    const [inC, outC] = rnd() < 0.5 ? [up, down] : [down, up];
    let src = null, goal = null;
    const back = walk(inC, before, new Set([...blocked, X, outC]), p => { const used = new Set([...blocked, X, outC, ...p]); const o = nbrs(p.at(-1)).filter(c => !used.has(c) && border(c)); if (!o.length) return false; src = pick(o); return true; });
    if (!back) continue;
    const b2 = new Set([...blocked, X, src, ...back]);
    const fwd = walk(outC, after, b2, p => (goal = goalFrom(p, b2, [src])) !== null); if (!fwd) continue;
    if (nbrs(A.at(-1)).includes(src) || nbrs(goal).includes(A[0])) continue;
    return { routes: [A, [src, ...back.reverse(), X, ...fwd, goal]], bridge: X };
  }
  return null;
}

// Chapter recipes (repeat for 7x7 and 7x8). fam: families cycled per level; mech(stepFraction) -> counts.
const RECIPES = [
  { key: 'valves', fam: ['single'], mech: s => ({ v: 2 + Math.round(3 * s), g: 0, l: 0 }) },
  { key: 'branches', fam: ['split'], mech: s => ({ v: 1 + Math.round(2 * s), g: 0, l: 0 }) },
  { key: 'colors', fam: ['separate', 'cross'], mech: s => ({ v: Math.round(2 * s), g: 0, l: 0 }) },
  { key: 'gates', fam: ['single', 'split'], mech: s => ({ v: 1 + Math.round(s), g: 1 + Math.round(2 * s), l: 0 }) },
  { key: 'leaks', fam: ['single', 'split'], mech: s => ({ v: 1 + Math.round(s), g: Math.round(s), l: 1 + Math.round(2 * s) }) },
  { key: 'colorlocks', fam: ['cross', 'separate'], mech: s => ({ v: Math.round(s), g: 1 + Math.round(s), l: 1 + Math.round(s) }) },
  { key: 'prisms', fam: ['prism'], mech: s => ({ v: 1 + Math.round(2 * s), g: Math.round(2 * s), l: Math.round(s) }) },
  { key: 'waterworks', fam: ['split', 'single'], mech: s => ({ v: 1 + Math.round(s), g: 1 + Math.round(s), l: 1 + Math.round(s) }) },
  { key: 'twinprisms', fam: ['prism2'], mech: s => ({ v: Math.round(2 * s), g: 1 + Math.round(s), l: 1 + Math.round(s) }) },
  { key: 'grand', fam: ['split', 'cross', 'prism', 'prism2', 'single'], mech: s => ({ v: 1 + Math.round(2 * s), g: 1 + Math.round(s), l: 1 + Math.round(s) }) },
];
const SIZES = [12, 13, 12, 13, 12, 13, 12, 13, 12, 13];

function placeOn(cfg, used, n, key) {
  for (let k = 0; k < n; k++) {
    const opts = []; cfg.r.forEach(r => { for (let i = 1; i < r.length - 1; i++) if (straightAt(r, i) && !used.has(r[i])) opts.push(r[i]); });
    if (!opts.length) return false; const c = pick(opts); (cfg[key] = cfg[key] || []).push(c); used.add(c);
  }
  return true;
}
function toLevel(cfg, fam, index) {
  const colors = ['azure', 'rose'], swap = { azure: 'rose', rose: 'azure' };
  const side = (a, b) => ['N', 'E', 'S', 'W'][dirIdx(a, b)];
  const starts = [...new Set(cfg.r.map(r => r[0]))];
  const colored = fam === 'separate' || fam === 'cross' || fam === 'prism' || fam === 'prism2';
  const sources = starts.map((s, k) => { const r = cfg.r.find(x => x[0] === s), port = side(s, r[1]); return { cell: s, port, ports: [port], color: colored ? colors[k] : 'aqua' }; });
  const goalColors = {};
  cfg.r.forEach((r, k) => { if (fam === 'separate' || fam === 'cross') goalColors[r.at(-1)] = colors[k]; if (fam === 'prism' || fam === 'prism2') goalColors[r.at(-1)] = swap[colors[k]]; });
  return { rows: R, cols: C, start: starts[0], goals: cfg.r.map(r => r.at(-1)), goalPorts: Object.fromEntries(cfg.r.map(r => [r.at(-1), side(r.at(-1), r.at(-2))])),
    sourcePorts: sources.map(s => s.port), routes: cfg.r, sources, goalColors,
    prisms: (cfg.p || []).map((c, k) => ({ cell: c, from: colors[k], to: swap[colors[k]] })),
    valves: cfg.v || [], gates: cfg.g || [], leaks: cfg.l || [], splitters: cfg.s || [], bridges: cfg.b || [], decoys: cfg.d || [] };
}

const out = [], report = [];
let level = 251;
for (let ch = 0; ch < 20; ch++) {
  const tall = ch >= 10; R = tall ? 8 : 7; C = 7;
  const recipe = RECIPES[ch % 10], n = SIZES[ch % 10];
  const startT = 70 + 22 * ch / 19, peakT = 90 + 35 * ch / 19, tapCap = tall ? 45 : 37;
  for (let w = 0; w < n; w++, level++) {
    const relief = w % 4 === 2, s = w / (n - 1);
    const line = startT + (peakT - startT) * s, target = relief ? 0.7 * line : line;
    let fam = relief ? (recipe.fam.includes('separate') || recipe.fam.includes('cross') ? 'separate' : recipe.fam.includes('prism') ? 'prism' : recipe.fam.includes('prism2') ? 'prism' : 'single') : recipe.fam[w % recipe.fam.length];
    const m = relief ? { v: 1, g: 0, l: 0 } : recipe.mech(s);
    const base = (tall ? 12 : 10) + Math.round((tall ? 8 : 6) * s) - (relief ? 3 : 0);
    let best = null;
    for (let t = 0; t < 500; t++) {
      const jitter = Math.floor(rnd() * 3) - 1;
      let made;
      if (fam === 'single' || fam === 'prism') { const r = single(base + jitter); made = r && { r: [r] }; }
      else if (fam === 'split') { const Lp = 3 + Math.floor(rnd() * 3), rest = Math.max(8, base + jitter + 2 - Lp); const x = split(Lp, Math.ceil(rest / 2), Math.floor(rest / 2)); made = x && { r: x.routes, s: [x.splitter] }; }
      else if (fam === 'separate') { const L = Math.max(5, Math.round((base + jitter) * 0.6)); const x = separate(L, L + (rnd() < 0.5 ? 0 : 1)); made = x && { r: x.routes }; }
      else { const L = Math.max(6, Math.round((base + jitter) * 0.62)); const x = crossing(L, L); made = x && { r: x.routes, b: [x.bridge] }; }
      if (!made) continue;
      const inner = made.r.reduce((a, r) => a + r.length - 2, 0), elbows = made.r.reduce((a, r) => a + r.slice(1, -1).filter((_, k) => !straightAt(r, k + 1)).length, 0);
      if (elbows < inner * 0.35 || elbows > inner * 0.72) continue;
      const used = new Set([...(made.s || []), ...(made.b || [])]);
      if (fam === 'prism' || fam === 'prism2') {
        let ok = true; made.p = [];
        for (const r of made.r) { const o = []; for (let i = 2; i < r.length - 2; i++) if (straightAt(r, i) && !used.has(r[i])) o.push(r[i]); if (!o.length) { ok = false; break; } const c = pick(o); made.p.push(c); used.add(c); }
        if (!ok) continue;
      }
      if (!placeOn(made, used, m.g, 'g') || !placeOn(made, used, m.l, 'l') || !placeOn(made, used, m.v, 'v')) continue;
      const occ = new Set(made.r.flat()), free = shuffle([...Array(R * C).keys()].filter(c => !occ.has(c)));
      let cfgL = toLevel(made, fam, level - 1), sc = measure(level - 1, cfgL);
      made.d = [];
      for (const c of free) { if (sc.diff >= target - 1 || made.d.length >= (tall ? 18 : 15)) break; made.d.push([c, rnd() < 0.55 ? 'elbow' : 'straight', Math.floor(rnd() * 4)]); cfgL = toLevel(made, fam, level - 1); sc = measure(level - 1, cfgL); }
      if (sc.taps > tapCap) continue;
      const err = Math.abs(sc.diff - target) + (made.d.length < 3 ? 3 : 0);
      if (!best || err < best.err) best = { err, made: JSON.parse(JSON.stringify(made)), sc, fam };
      if (err < 1) break;
    }
    if (!best) throw new Error('no layout for level ' + level);
    const d = best.made; out.push({ c: ch, f: best.fam, r: d.r, ...(d.s ? { s: d.s } : {}), ...(d.b ? { b: d.b } : {}), ...(d.p ? { p: d.p } : {}), ...(d.v ? { v: d.v } : {}), ...(d.g ? { g: d.g } : {}), ...(d.l ? { l: d.l } : {}), d: d.d });
    report.push(`${level}${relief ? 'r' : ' '} ${R}x${C} ${best.fam.padEnd(8)} T${target.toFixed(0)} D${best.sc.diff.toFixed(1)} taps${best.sc.taps} path${best.sc.path} dec${d.d.length}`);
  }
}
fs.writeFileSync(outFile, JSON.stringify(out));
console.log(report.join('\n'));
