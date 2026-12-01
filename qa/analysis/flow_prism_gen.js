// Offline generator for Great Flow's prism chapter (levels 201–250).
// Seeded search for 6x6 routes; scores candidates with the qa/analysis difficulty
// formula on the BASELINE scale (taps 29, tiles 25, special 6) and keeps the one
// closest to each level's target. Output: prism_chapter.json (embedded in the game).
const fs = require('fs');
const N = 6, CELLS = N * N;
const REF = { taps: 29, tiles: 25, special: 6 };
let seed = 20261201;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rc = c => [Math.floor(c / N), c % N];
const nbrs = c => { const [r, k] = rc(c), o = []; if (r > 0) o.push(c - N); if (k < N - 1) o.push(c + 1); if (r < N - 1) o.push(c + N); if (k > 0) o.push(c - 1); return o; };
const border = c => { const [r, k] = rc(c); return r === 0 || k === 0 || r === N - 1 || k === N - 1; };
const isStraight = (route, i) => route[i - 1] - route[i] === route[i] - route[i + 1];

// Random self-avoiding walk of exactly len cells starting at `from`, avoiding `blocked`.
function walk(from, len, blocked, endOk) {
  const path = [from], used = new Set([...blocked, from]);
  let guard = 0;
  const go = () => {
    if (++guard > 4000) return false;
    if (path.length === len) return endOk(path);
    for (const n of shuffle(nbrs(path.at(-1)))) {
      if (used.has(n)) continue;
      path.push(n); used.add(n);
      if (go()) return true;
      path.pop(); used.delete(n);
    }
    return false;
  };
  return go() ? path : null;
}

// One route: source on the border -> L interior pipes -> goal (not touching the source).
function singleRoute(L, blocked = new Set()) {
  for (let t = 0; t < 200; t++) {
    const s = pick([...Array(CELLS).keys()].filter(c => border(c) && !blocked.has(c)));
    const c1 = pick(nbrs(s).filter(c => !blocked.has(c)) || []); if (c1 === undefined) continue;
    let goal = null;
    const body = walk(c1, L, new Set([...blocked, s]), p => {
      const used = new Set([...blocked, s, ...p]);
      const opts = nbrs(p.at(-1)).filter(g => !used.has(g) && !nbrs(g).includes(s) && g !== s);
      if (!opts.length) return false; goal = pick(opts); return true;
    });
    if (body) return [s, ...body, goal];
  }
  return null;
}

// Two routes that cross once, straight and perpendicular, at bridge cell X.
function crossingRoutes(LA, LB) {
  for (let t = 0; t < 400; t++) {
    const A = singleRoute(LA); if (!A) continue;
    const xs = []; for (let i = 2; i < A.length - 2; i++) if (isStraight(A, i)) xs.push(i);
    if (!xs.length) continue;
    const xi = pick(xs), X = A[xi], horiz = Math.abs(A[xi + 1] - X) === 1;
    const [up, down] = horiz ? [X - N, X + N] : [X - 1, X + 1];
    if (!nbrs(X).includes(up) || !nbrs(X).includes(down)) continue;
    const blocked = new Set(A.filter(c => c !== X));
    if (blocked.has(up) || blocked.has(down)) continue;
    const before = Math.max(2, Math.floor(LB / 2) - 1 + Math.floor(rnd() * 3)), after = LB - 1 - before;
    if (after < 2) continue;
    const ends = Object.fromEntries([[0, [up, down]], [1, [down, up]]]);
    const [inC, outC] = ends[Math.floor(rnd() * 2)];
    let src = null, goal = null;
    const back = walk(inC, before, new Set([...blocked, X, outC]), p => {
      const used = new Set([...blocked, X, outC, ...p]);
      const opts = nbrs(p.at(-1)).filter(c => !used.has(c) && border(c)); if (!opts.length) return false; src = pick(opts); return true;
    });
    if (!back) continue;
    const blocked2 = new Set([...blocked, X, src, ...back]);
    const fwd = walk(outC, after, blocked2, p => {
      const used = new Set([...blocked2, ...p]);
      const opts = nbrs(p.at(-1)).filter(g => !used.has(g) && !nbrs(g).includes(src)); if (!opts.length) return false; goal = pick(opts); return true;
    });
    if (!fwd) continue;
    const B = [src, ...back.reverse(), X, ...fwd, goal];
    // A's goal must not touch B's source and vice versa (keeps springs and stars apart).
    if (nbrs(A.at(-1)).includes(src) || nbrs(goal).includes(A[0]) || goal === A[0]) continue;
    return { routes: [A, B], bridge: X };
  }
  return null;
}

// Mirror of buildPuzzle's tap count and the analysis difficulty formula.
function score(cfg, levelIndex) {
  const first = new Map(); let taps = 0, path = 0; const kinds = new Set();
  cfg.routes.forEach(r => r.slice(1, -1).forEach((c, k) => { if (!first.has(c)) first.set(c, k + 1); }));
  for (const [c, p] of first) {
    path++;
    const kind = cfg.b.includes(c) ? 'bridge' : cfg.g.includes(c) ? 'gate' : cfg.v.includes(c) ? 'valve' : cfg.l.includes(c) ? 'leak' : cfg.p.includes(c) ? 'prism' : null;
    const r = cfg.routes.find(r => r.includes(c)), i = r.indexOf(c);
    const k = kind || (isStraight(r, i) ? 'straight' : 'elbow'); kinds.add(k);
    const sc = k === 'bridge' || k === 'gate' ? 0 : ((p + levelIndex) % 2 ? 1 : 3);
    taps += k === 'gate' ? 1 : k === 'bridge' ? 0 : k === 'straight' ? 1 : (4 - sc) % 4;
  }
  const special = ['valve', 'gate', 'leak', 'bridge', 'prism'].filter(k => kinds.has(k)).length + (cfg.routes.length - 1) * 2;
  const tiles = path + cfg.d.length;
  return { taps, path, tiles, diff: 45 * taps / REF.taps + 35 * tiles / REF.tiles + 20 * special / REF.special };
}

function straightCells(route, avoid) {
  const o = []; for (let i = 1; i < route.length - 1; i++) if (isStraight(route, i) && !avoid.has(route[i])) o.push({ c: route[i], i }); return o;
}

// Level plan: [interior pipes per route], valves, gates, leaks, target difficulty.
function plan(i) {
  const ch = Math.min(3, Math.floor(i / 12)), w = ch < 3 ? i % 12 : i - 36, relief = i % 4 === 3;
  const step = w / (ch < 3 ? 11 : 13), r = x => relief ? Math.round(0.74 * x) : x;
  let p;
  if (ch === 0) p = i === 0 ? { L: [8], v: 0, g: 0, lk: 0, target: 44, maxD: 3 }
    : { L: [relief ? 8 : 8 + Math.round(2 * step)], v: relief ? 1 : 1 + Math.round(2 * step), g: 0, lk: 0, target: 54 + 14 * step, maxD: relief ? 5 : 5 + Math.round(6 * step) };
  else if (ch === 1) p = { L: [relief ? 9 : 9 + Math.round(2 * step)], v: relief ? 1 : 1 + Math.round(step), g: relief ? 0 : 1 + Math.round(step), lk: 0, target: 64 + 12 * step, maxD: relief ? 8 : 8 + Math.round(3 * step) };
  else if (ch === 2) p = { L: [relief ? 10 : 10 + Math.round(2 * step)], v: relief ? 1 : 1 + Math.round(step), g: relief ? 0 : Math.round(step), lk: relief ? 0 : 1 + Math.round(step), target: 72 + 13 * step, maxD: relief ? 9 : 10 + Math.round(3 * step) };
  else { const L = relief ? 8 : 8 + Math.round(2 * step);
    p = { L: [L, L], v: relief ? 0 : Math.round(2 * step), g: relief ? 0 : 1 + Math.round(step), lk: relief ? 0 : 1 + Math.round(step), target: 83 + 14 * step, maxD: relief ? 6 : 13 }; }
  p.target = r(p.target); return p;
}

function build(i) {
  const pl = plan(i), compound = pl.L.length === 2, li = 200 + i;
  let best = null;
  for (let t = 0; t < 600; t++) {
    let routes, bridge = [];
    if (compound) { const x = crossingRoutes(pl.L[0], pl.L[1]); if (!x) continue; routes = x.routes; bridge = [x.bridge]; }
    else { const r = singleRoute(pl.L[0]); if (!r) continue; routes = [r]; }
    const elbows = routes.reduce((n, r) => n + r.slice(1, -1).filter((_, k) => !isStraight(r, k + 1)).length, 0);
    const inner = routes.reduce((n, r) => n + r.length - 2, 0);
    if (elbows < inner * 0.35 || elbows > inner * 0.7) continue;
    const used = new Set(bridge), cfg = { routes, b: bridge, p: [], v: [], g: [], l: [], d: [] };
    let ok = true;
    routes.forEach((r, ri) => {
      // Prism sits on a straight pipe in the first two-thirds of the route, so the colour change happens mid-stream.
      const prismOpts = straightCells(r, used).filter(o => o.i >= 2 && o.i <= Math.ceil((r.length - 2) * 2 / 3));
      if (!prismOpts.length) { ok = false; return; }
      const pc = pick(prismOpts).c; cfg.p.push(pc); used.add(pc);
    });
    if (!ok) continue;
    const take = (n, key) => { for (let k = 0; k < n; k++) { const opts = routes.flatMap(r => straightCells(r, used)); if (!opts.length) return false; const c = pick(opts).c; cfg[key].push(c); used.add(c); } return true; };
    if (!take(pl.g, 'g') || !take(pl.lk, 'l') || !take(pl.v, 'v')) continue;
    // Decoys fill free cells until the score reaches the target.
    const occupied = new Set(routes.flat()), free = shuffle([...Array(CELLS).keys()].filter(c => !occupied.has(c)));
    let s = score(cfg, li);
    for (const c of free) { if (s.diff >= pl.target - 1 || cfg.d.length >= pl.maxD) break; cfg.d.push([c, rnd() < 0.55 ? 'elbow' : 'straight', Math.floor(rnd() * 4)]); s = score(cfg, li); }
    if (s.taps > 30) continue;
    const err = Math.abs(s.diff - pl.target) + (cfg.d.length < Math.min(4, pl.maxD) ? 4 : 0);
    if (!best || err < best.err) best = { err, cfg, s };
    if (err < 0.8) break;
  }
  if (!best) throw new Error('no layout for level ' + (201 + i));
  return { ...best, pl };
}

const out = [];
for (let i = 0; i < 50; i++) { const b = build(i); out.push(b.cfg); console.log(201 + i, 'L', b.pl.L.join('+'), 'v', b.cfg.v.length, 'g', b.cfg.g.length, 'l', b.cfg.l.length, 'dec', b.cfg.d.length, 'taps', b.s.taps, 'path', b.s.path, 'target', b.pl.target.toFixed(1), 'diff', b.s.diff.toFixed(1)); }
fs.writeFileSync(process.argv[2] || __dirname + '/prism_chapter.json', JSON.stringify(out));
