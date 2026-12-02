// Offline tuner for Great Flow levels 13–200: sawtooth curve with a rising floor.
// Loads the game's own campaign + buildPuzzle, then per level searches small edits —
// route detours (+2 cells on a plain straight run), added/removed valves, decoys added/removed —
// to hit a per-chapter target on the analysis difficulty index (fixed launch-build scale).
// Writes the edits as FLOW_TUNING data to embed in public/flow/index.html.
// Usage: node flow_tune.js <flow/index.html> <out.json>
const fs = require('fs'), vm = require('vm');
const [file, outFile] = process.argv.slice(2);
const html = fs.readFileSync(file, 'utf8');
const a = html.indexOf('const LEVELS='), e = html.indexOf('\n];', a);
let setupEnd = html.indexOf('\nfunction buildPuzzle', e);
const tuneAt = html.indexOf('\nconst FLOW_TUNING=', e);
const campaignEnd = tuneAt > 0 && tuneAt < setupEnd ? tuneAt : setupEnd; // tune from the untuned campaign
const puzzleEnd = html.indexOf('\nfunction levelTimeLimit', setupEnd);
const ctx = vm.createContext({});
vm.runInContext(`const LEVELS=${html.slice(a + 13, e + 3)}${html.slice(e + 3, campaignEnd)}
${html.slice(campaignEnd, setupEnd).replace(/\nconst FLOW_TUNING=[\s\S]*?\nfor\(const \[n,t\] of Object\.entries\(FLOW_TUNING\)\)[^\n]*/, '')}
const directions=['N','E','S','W'];let rows=5,cols=5,start=10,goal=14,goals=[14],sourcePorts=['E'],goalPorts={14:'S'};
${html.slice(setupEnd, puzzleEnd)}
var ORIGINAL=JSON.parse(JSON.stringify(LEVELS));
function measure(i,cfg){LEVELS[i]=cfg;rows=cfg.rows||5;cols=cfg.cols||5;prisms=cfg.prisms||[];tiles={};buildPuzzle(i);
 const sol=cfg.solution;let taps=0,path=0;const kinds={};
 for(const [cell,t] of Object.entries(tiles)){kinds[t.kind]=1;if(!(cell in sol))continue;path++;const s=sol[cell];
  if(t.kind==='gate')taps+=t.open?0:1;else if(t.kind==='bridge'){}else if(t.kind==='straight')taps+=Math.min((s-t.rot+4)%4,(s+2-t.rot+4)%4);else taps+=(s-t.rot+4)%4}
 const routes=cfg.routes||[cfg.path],colors=new Set((cfg.sources||[]).map(x=>x.color)).size||1;
 const special=['valve','gate','leak','splitter','bridge','prism'].filter(k=>kinds[k]).length+(colors-1)+(routes.length-1);
 const tiles_=Object.keys(tiles).length;LEVELS[i]=ORIGINAL[i];
 return {taps,path,tiles:tiles_,special,diff:45*taps/29+35*tiles_/25+20*special/6}}`, ctx);
const ORIG = vm.runInContext('ORIGINAL', ctx), measure = vm.runInContext('measure', ctx);
const clone = o => JSON.parse(JSON.stringify(o));

let seed = 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// Chapters 13–200 (first, last). Sawtooth: start rises 42 -> 64 by level 201, peak 60 -> 88 by level 200.
// 13–51 are hand-authored 6-level cycles (calm, 2 valves, calm, 3, 4, 5 valves): each cycle is one tooth.
const CH = [[13, 15], [16, 21], [22, 27], [28, 33], [34, 39], [40, 45], [46, 51], [52, 63], [64, 72], [73, 81], [82, 90], [91, 100], [101, 112], [113, 124], [125, 136], [137, 148], [149, 161], [162, 174], [175, 187], [188, 200]];
const startOf = lv => 46 + 18 * (lv - 13) / (201 - 13), peakOf = lv => Math.min(88, 58 + 30 * (lv - 21) / (200 - 21));

function plainCells(cfg) {
  const special = new Set([...(cfg.valves || []), ...(cfg.gates || []), ...(cfg.leaks || []), ...(cfg.splitters || []), ...(cfg.bridges || []), ...(cfg.prisms || []).map(p => p.cell)]);
  const routes = cfg.routes || [cfg.path], count = new Map();
  routes.forEach(r => new Set(r).forEach(c => count.set(c, (count.get(c) || 0) + 1)));
  return { special, routes, count };
}
function detourOptions(cfg) {
  const N = cfg.cols || 5, R = cfg.rows || 5, { special, routes, count } = plainCells(cfg);
  const used = new Set(routes.flat()), opts = [];
  routes.forEach((r, ri) => {
    for (let k = 1; k < r.length - 2; k++) {
      const p = r[k], q = r[k + 1];
      if (special.has(p) || special.has(q) || count.get(p) > 1 || count.get(q) > 1) continue;
      const horiz = Math.abs(q - p) === 1;
      for (const off of horiz ? [-N, N] : [-1, 1]) {
        const c = p + off, d = q + off;
        const ok = x => x >= 0 && x < R * N && !used.has(x);
        if (!ok(c) || !ok(d)) continue;
        if (!horiz && (Math.floor(c / N) !== Math.floor(p / N) || Math.floor(d / N) !== Math.floor(q / N))) continue;
        opts.push({ ri, k, c, d });
      }
    }
  });
  return opts;
}
function applyDetour(cfg, o) {
  const routes = (cfg.routes || [cfg.path]).map(r => r.slice());
  routes[o.ri].splice(o.k + 1, 0, o.c, o.d);
  if (cfg.routes) cfg.routes = routes; else cfg.path = routes[0];
  cfg.decoys = (cfg.decoys || []).filter(([cell]) => cell !== o.c && cell !== o.d);
}
function straightPlain(cfg) {
  const { special, routes, count } = plainCells(cfg), out = [];
  for (const r of routes) for (let k = 1; k < r.length - 1; k++) {
    const c = r[k]; if (special.has(c) || count.get(c) > 1) continue;
    if (r[k - 1] - c === c - r[k + 1]) out.push(c);
  }
  return [...new Set(out)];
}

const result = {}, report = [];
for (const [s, eLv] of CH) {
  const n = eLv - s + 1, lv = Array.from({ length: n }, (_, k) => s + k);
  const base = lv.map(l => measure(l - 1, clone(ORIG[l - 1])));
  const majority6 = lv.filter(l => (ORIG[l - 1].rows || 5) === 6).length > n / 2;
  // Relief: small boards inside a 6x6 chapter, then the easiest remaining levels (never the first, never adjacent).
  const relief = new Set(lv.filter(l => majority6 && (ORIG[l - 1].rows || 5) === 5 && l !== s));
  const want = n >= 9 ? Math.round(n / 4) : 0; // short hand-authored cycles already carry their calm 5x5 levels
  for (const l of lv.slice(2).sort((x, y) => base[x - s].diff - base[y - s].diff)) {
    if (relief.size >= want) break;
    if (relief.has(l - 1) || relief.has(l + 1)) continue;
    relief.add(l);
  }
  const st = startOf(s), pk = peakOf(eLv);
  for (const l of lv) {
    const i = l - 1, k = l - s, line = st + (pk - st) * k / (n - 1), isRelief = relief.has(l);
    const target = isRelief ? 0.74 * line : line;
    seed = 7919 * l;
    const orig = clone(ORIG[i]);
    if (l <= 14) orig.decoys = []; // valves alone at 13–14; decoys arrive at 15
    let best = null;
    for (let nd = 0; nd <= (isRelief ? 0 : 3); nd++) {
      const cfg = clone(orig); let ok = true;
      for (let t = 0; t < nd; t++) { const opts = detourOptions(cfg); if (!opts.length) { ok = false; break; } applyDetour(cfg, opts[Math.floor(rnd() * opts.length)]); }
      if (!ok) continue;
      const pathLen = (cfg.routes || [cfg.path]).reduce((m, r) => m + r.length - 2, 0);
      if (pathLen > 17) continue;
      // Template-built levels (64+) may also lose valves; hand-authored 13–63 keep theirs.
      // A hint that talks about valves fixes the valve count ("Five valves guard…").
      const valveHint = /valve/i.test((orig.opening || '') + ' ' + (orig.fail || ''));
      for (let dv = (l >= 64 && !valveHint ? -3 : 0); dv <= (l >= 15 && !isRelief && !valveHint ? 2 : 0); dv++) {
        const c2 = clone(cfg);
        if (dv < 0) { if ((c2.valves || []).length < -dv) continue; c2.valves = c2.valves.slice(0, dv); }
        if (dv > 0) { const opts = straightPlain(c2); if (opts.length < dv) continue; c2.valves = [...(c2.valves || []), ...opts.filter((_, j) => j % 2 === 0).slice(0, dv)]; if (c2.valves.length - (cfg.valves || []).length < dv) continue; }
        const N = c2.cols || 5, R = c2.rows || 5;
        const occ = new Set([c2.start ?? 10, ...(c2.goals || [c2.goal ?? 14]), ...(c2.sources || []).map(x => x.cell), ...(c2.routes || [c2.path]).flat()]);
        const kept = (c2.decoys || []).filter(([cell]) => !occ.has(cell));
        const free = [...Array(R * N).keys()].filter(x => !occ.has(x) && !kept.some(([cell]) => cell === x));
        for (let j = free.length - 1; j > 0; j--) { const r = Math.floor(rnd() * (j + 1)); [free[j], free[r]] = [free[r], free[j]]; }
        const pool = [...kept, ...free.map((x, j) => [x, (x + j) % 3 === 0 ? 'straight' : 'elbow', (x * 3 + j) % 4])];
        const maxD = l <= 14 ? 0 : Math.min(pool.length, 13);
        // Once decoys arrive (level 15) a board keeps a few, rising slowly.
        const minD = l <= 14 ? 0 : Math.min(maxD, (R === 5 ? 2 : 3) + Math.floor((l - 15) / 50));
        for (let nDec = minD; nDec <= maxD; nDec++) {
          const c3 = clone(c2); c3.decoys = pool.slice(0, nDec);
          const m = measure(i, c3);
          if (m.taps > 30) continue;
          const change = nd * 0.45 + Math.abs(dv) * 0.9 + Math.abs(nDec - kept.length) * 0.3 + ((orig.decoys || []).length - kept.length) * 0.3;
          const err = Math.abs(m.diff - target) + change;
          if (!best || err < best.err) best = { err, cfg: c3, m, nd, dv, nDec };
        }
      }
    }
    const o = ORIG[i], c = best.cfg, t = {};
    const r0 = JSON.stringify(o.routes || [o.path]), r1 = JSON.stringify(c.routes || [c.path]);
    if (r0 !== r1) t.r = c.routes || [c.path];
    if (JSON.stringify(o.valves || []) !== JSON.stringify(c.valves || [])) t.v = c.valves || [];
    if (JSON.stringify(o.decoys || []) !== JSON.stringify(c.decoys || [])) t.d = c.decoys;
    if (Object.keys(t).length) result[l] = t;
    report.push(`${l}${isRelief ? 'r' : ' '} ${base[k].diff.toFixed(1)}->${best.m.diff.toFixed(1)} (target ${target.toFixed(1)}) det${best.nd} val${best.dv >= 0 ? '+' : ''}${best.dv} dec${(o.decoys || []).length}->${best.nDec} taps${best.m.taps}`);
  }
}
fs.writeFileSync(outFile, JSON.stringify(result));
console.log(report.join('\n'));
console.log(Object.keys(result).length, 'levels changed');
