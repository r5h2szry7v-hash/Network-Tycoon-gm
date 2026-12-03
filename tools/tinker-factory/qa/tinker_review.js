// Tinker Factory review: run the game's own generators and win check for levels 1..N and measure each puzzle.
// Usage: node tinker_review.js <tinker/index.html> [last level=200] [out.json]
const fs = require('fs'), vm = require('vm');
const [file, last = '200', out = 'review.json'] = process.argv.slice(2);
const s = fs.readFileSync(file, 'utf8');
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const code = [
  cut('const PARTS', 'const HINT_BLUEPRINTS'),
  cut('const HINT_BLUEPRINTS', 'const STORE_OFFERS'),
  cut('const DIRS = ', 'const app = document'),
  'let levelIndex = 0; let placements = [];',
  cut('function gridSizeForLevel', 'function migrateLegacyLayout'),
  cut('function seededRandom', '\nfunction level()'),
  cut('function level()', '\nfunction playTone'),
  cut('function portsFor', '\nfunction iconFor'),
  `function inspect(i){levelIndex=i;const p=level();const n=p.size||gridSizeForLevel(i);placements=Array(n*n).fill(null);
   const sol=p.solution||(i<LEVELS.length?HINT_BLUEPRINTS[i]:[]);for(const part of [...(p.fixedParts||[]),...sol])placements[part.index]={type:part.type,rotation:part.rotation};
   const main=findPath();const sig=findSignalPaths(main.path);return {p,sol,n,win:!!(main.success&&sig.success),route:main.path.length};}`,
].join('\n');
const stub = { querySelectorAll: () => [], getElementById: () => null, querySelector: () => null, addEventListener: () => {} };
const ctx = vm.createContext({ console, document: stub, window: {}, localStorage: { getItem: () => null, setItem: () => {} } });
vm.runInContext(code, ctx);
const HAND = vm.runInContext('LEVELS.length', ctx);
const TYPES = ['belt', 'ramp', 'switch', 'spring', 'gear', 'splitter', 'bridge'];
const rows = [];
for (let i = 0; i < +last; i++) {
  const { p, sol, n, win, route } = ctx.inspect(i);
  const fixed = new Set((p.fixedParts || []).map(x => x.index)), own = sol.filter(x => !fixed.has(x.index));
  const counts = Object.fromEntries(TYPES.map(t => [t, own.filter(x => x.type === t).length]));
  const stockTotal = Object.values(p.stock || {}).reduce((a, b) => a + b, 0);
  const stockOk = TYPES.every(t => ((p.stock || {})[t] || 0) >= counts[t]);
  const g = i - HAND; // generated number used by generatedPuzzle for 4-20
  let template;
  if (p.pattern) template = p.role === 'breather' ? 'breather' : p.pattern;
  else if (i < HAND) template = 'hand-built';
  else if (i < 20) template = g % 8 === 7 ? 'early breather' : (p.targets || []).length && p.switchChallenge ? 'switch + checkpoints' : (p.targets || []).length ? 'checkpoints' : 'open route';
  else template = p.branchChallengeType + (p.signalOrder === 'fuseFirst' ? ' (fuse first)' : '');
  const taps = own.length + own.reduce((a, x) => a + (x.type === 'belt' ? x.rotation % 2 : x.rotation % 4), 0);
  const skeleton = JSON.stringify([n, p.start, p.goal, sol.map(x => x.index + x.type + x.rotation).sort()]);
  rows.push({
    level: i + 1, source: i < HAND ? 'hand-built' : i < 20 ? 'early generator' : 'branch generator', template, win: win && stockOk,
    size: n, parts: own.length, ...counts, walls: (p.walls || []).length, checkpoints: (p.targets || []).length,
    bulbs: (p.signalGoals || []).length, budget: p.partBudget ?? null, stockTotal,
    stockSlack: stockTotal - own.length, bolted: sol.length - own.length, tunnels: (p.tunnels || []).length, gates: (p.gates || []).length, bridges: own.filter(x => x.type === 'bridge').length, budgetSlack: p.partBudget == null ? null : p.partBudget - own.length,
    route, taps, role: p.role || '', attempt: p.attempt ?? null, openCells: n * n - (p.walls || []).length - sol.length, fuseFirst: p.signalOrder === 'fuseFirst',
    skeleton, tray: JSON.stringify(p.stock), bulbCells: JSON.stringify(p.signalGoals || []), ends: [p.start, p.goal].join('-'), chk: (p.targets || []).slice().sort((a,b)=>a-b), wallCells: (p.walls || []).map(w => w[0] * n + w[1]).sort((a,b)=>a-b), cells: sol.map(x => `${x.index}:${x.type}:${x.rotation}`),
  });
}
// Similarity: Jaccard overlap of the solution (same squares, part and turn) with the closest earlier level.
const jac = (a, b) => { const A = new Set(a), B = new Set(b); let k = 0; for (const x of A) if (B.has(x)) k++; return k / (A.size + B.size - k); };
const firstSeen = new Map();
rows.forEach((r, i) => {
  let best = 0, bestLevel = null;
  for (let j = 0; j < i; j++) if (rows[j].size === r.size) { const v = jac(r.cells, rows[j].cells); if (v > best) { best = v; bestLevel = rows[j].level; } }
  r.closest = +best.toFixed(3); r.closestLevel = bestLevel;
  r.sameSolutionAs = firstSeen.has(r.skeleton) ? firstSeen.get(r.skeleton) : null;
  if (!firstSeen.has(r.skeleton)) firstSeen.set(r.skeleton, r.level);
});
// Repeat rules: no solution reused within 50 levels; at most half the solution squares shared with any of the 50 before.
rows.forEach((r, i) => {
  let worst = 0, worstLevel = null;
  for (let j = Math.max(0, i - 50); j < i; j++) if (rows[j].size === r.size) { const v = jac(r.cells, rows[j].cells); if (v > worst) { worst = v; worstLevel = rows[j].level; } }
  r.recentOverlap = +worst.toFixed(3); r.recentOverlapLevel = worstLevel;
});
rows.forEach(r => { if (r.sameSolutionAs) { const o = rows[r.sameSolutionAs - 1]; r.sameTray = o.tray === r.tray; r.sameBulbs = o.bulbCells === r.bulbCells; r.sameEnds = o.ends === r.ends; r.chkOverlap = +jac(r.chk.map(String), o.chk.map(String)).toFixed(2); r.wallOverlap = +jac(r.wallCells.map(String), o.wallCells.map(String)).toFixed(2); } });
rows.forEach(r => delete r.cells);
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
const bad = rows.filter(r => !r.win);
console.log(`${rows.length - bad.length}/${rows.length} levels pass the game's own win check; ${firstSeen.size} distinct solutions`);
// Plain summary by band, for before/after numbers in each phase.
const band = (a, b) => rows.filter(r => r.level >= a && r.level <= b);
const avg = (list, key) => list.length ? (list.reduce((t, r) => t + (r[key] ?? 0), 0) / list.length).toFixed(1) : '-';
const edges = [[1, 20], [21, 60], [61, 100], [101, 150], [151, 200], [201, 300], [301, 400]].filter(([a]) => a <= rows.length);
for (const [a, b] of edges) {
  const all = band(a, Math.min(b, rows.length)), hard = all.filter(r => !/breather/.test(r.template));
  console.log(`levels ${a}-${Math.min(b, rows.length)}: new solutions ${all.filter(r => !r.sameSolutionAs).length}/${all.length}, avg parts ${avg(hard, 'parts')}, walls ${avg(hard, 'walls')}, stars ${avg(hard, 'checkpoints')}, taps ${avg(hard, 'taps')}, spare parts ${avg(hard, 'stockSlack')}, closest earlier match ${(+avg(hard, 'closest') * 100).toFixed(0)}%`);
}
const later = rows.filter(r => r.level > 20), counts = {};
for (const r of later) { const base = r.template.replace(/ \(.*\)$/, ''); counts[base] = (counts[base] || 0) + 1; }
const top = Object.entries(counts).sort((x, y) => y[1] - x[1])[0];
const breaking = rows.filter(r => r.level > 3 && r.recentOverlap > .5);
console.log(`repeat rule (overlap over 50% with one of the previous 50 levels): ${breaking.length} levels${breaking.length ? ': ' + breaking.slice(0, 20).map(r => r.level + '~' + r.recentOverlapLevel + ' ' + Math.round(r.recentOverlap * 100) + '%').join(', ') : ''}`);
const crowded = [];
for (let w = 0; w * 10 < rows.length; w++) { const c = {}; rows.slice(w * 10, w * 10 + 10).forEach(r => { if (r.role !== 'breather') c[r.template] = (c[r.template] || 0) + 1; }); const most = Object.entries(c).sort((x, y) => y[1] - x[1])[0]; if (most && most[1] > 4) crowded.push(`workshop ${w + 1}: ${most[0]} x${most[1]}`); }
console.log(`one pattern in more than 4 slots of a workshop: ${crowded.length ? crowded.join(', ') : 'none'}`);
if (top) console.log(`largest pattern share after level 20: ${top[0]} ${Math.round(100 * top[1] / later.length)}%; levels reusing an earlier solution: ${rows.filter(r => r.sameSolutionAs).length}`);
