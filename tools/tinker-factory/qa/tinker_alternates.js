// Tinker Factory: the win check accepts every build that physically works, not just the generator's own solution.
// For each generated level, swaps parts for others that do the same job (a switch for the ramp or belt making the same
// turn, a ramp for a switch), builds other fuse routes of the same length, checks two-bulb boards don't depend on bulb
// order, checks hints treat an equivalent part as already done, checks a flip switch's loop can't be left out, and checks a magnet's fuse can't be left out. Exit 1 if any working build is rejected.
// Usage: node tinker_alternates.js <tinker/game.mjs> [first level] [last level]
const fs = require('fs'), vm = require('vm');
const fromCli = require.main === module, [file = require('path').join(__dirname, '../../../public/tinker/game.mjs'), from = '1', to = '1000'] = fromCli ? process.argv.slice(2) : [];
const s = fs.readFileSync(file, 'utf8');
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const code = [
  cut('const PARTS', 'const HINT_BLUEPRINTS'), cut('const HINT_BLUEPRINTS', 'const STORE_OFFERS'), cut('const PART_DEMOS', '// End of part demos.'), cut('const DIRS = ', 'const app = document'),
  'let levelIndex = 0; let placements = [];',
  cut('function gridSizeForLevel', 'function migrateLegacyLayout'), cut('function seededRandom', '\nfunction level()'),
  cut('function level()', '\nfunction playTone'), cut('function portsFor', '\nfunction iconFor'),
  cut('// Which sides of each square', 'function applyHint'),
  `function setup(i, q) { if (q) { puzzleUnderTest = q; levelIndex = i; return { p: q, n: q.size }; } puzzleUnderTest = null; levelIndex = i; const p = level(); return { p, n: p.size || gridSizeForLevel(i) }; }
   function place(p, n, parts) { placements = Array(n * n).fill(null); for (const x of [...(p.fixedParts || []), ...parts]) placements[x.index] = { type: x.type, rotation: x.rotation, fixed: x.fixed }; }
   function run() { const m = findPath(); const sg = findSignalPaths(m.path); return { ok: m.success && sg.success, mainPath: m.path, sigs: sg.paths || [] }; }
   this.api = { setup, place, run, portsFor, opposite, DIRS, VECTORS, blueprintSides, coversHintStep, demoRun, PART_DEMOS };`
].join('\n');
const stub = { querySelectorAll: () => [], getElementById: () => null, querySelector: () => null, addEventListener: () => {} };
const ctx = vm.createContext({ console, document: stub, window: {}, localStorage: { getItem: () => null, setItem: () => {} } });
vm.runInContext(code, ctx);
const A = ctx.api;
const rotCovering = (type, need) => [0, 1, 2, 3].find(r => need.every(d => A.portsFor({ type, rotation: r }).includes(d)));
// For tests: a level's own build with the switch on its fuse swapped for the ramp or belt that makes the same turn.
function fuseSwitchAsRamp(levelNumber) {
  const { p, n } = A.setup(levelNumber - 1), fixed = new Set((p.fixedParts || []).map(x => x.index)), own = p.solution.filter(x => !fixed.has(x.index));
  A.place(p, n, own); const base = A.run(), dirTo = (a, b) => A.DIRS.find(d => a.row + A.VECTORS[d][0] === b.row && a.col + A.VECTORS[d][1] === b.col);
  for (const r of base.sigs) {
    const path = [{ row: Math.floor(r.splitterIndex / n), col: r.splitterIndex % n }, ...r.path];
    for (let k = 1; k < path.length - 1; k++) {
      const part = own.find(x => x.index === path[k].row * n + path[k].col); if (part?.type !== 'switch') continue;
      const need = [A.opposite(dirTo(path[k - 1], path[k])), dirTo(path[k], path[k + 1])], type = need[0] === A.opposite(need[1]) ? 'belt' : 'ramp';
      return { levelIndex: levelNumber - 1, at: part.index, type, layout: Object.fromEntries(own.map(x => [x.index, x === part ? { type, rotation: rotCovering(type, need) } : { type: x.type, rotation: x.rotation }])) };
    }
  }
  return null;
}
// For tests: a flip-switch level's own build, and the loop ramps the marble needs to come back round.
function flipLoopParts(levelNumber) {
  const { p, n } = A.setup(levelNumber - 1), fixed = new Set((p.fixedParts || []).map(x => x.index)), own = p.solution.filter(x => !fixed.has(x.index));
  const flip = (p.fixedParts || []).find(x => x.type === 'flip'); if (!flip) return null;
  A.place(p, n, own); const path = A.run().mainPath, visits = path.map((q, k) => q.row * n + q.col === flip.index ? k : -1).filter(k => k >= 0);
  const loop = path.slice(visits[0] + 1, visits[0] + 3).map(q => q.row * n + q.col);
  return { levelIndex: levelNumber - 1, flip: flip.index, layout: Object.fromEntries(own.map(x => [x.index, { type: x.type, rotation: x.rotation }])), loop: own.filter(x => loop.includes(x.index)) };
}
// For tests: a magnet level's own build, and the parts of the fuse that switches its magnet on.
function magnetFuseParts(levelNumber) {
  const { p, n } = A.setup(levelNumber - 1), fixed = new Set((p.fixedParts || []).map(x => x.index)), own = p.solution.filter(x => !fixed.has(x.index));
  const magnet = (p.magnets || [])[0]; if (magnet == null) return null;
  A.place(p, n, own); const fuse = A.run().sigs.find(r => r.magnet); if (!fuse) return null;
  const cells = fuse.path.map(q => q.row * n + q.col).filter(k => k !== magnet);
  return { levelIndex: levelNumber - 1, magnet, layout: Object.fromEntries(own.map(x => [x.index, { type: x.type, rotation: x.rotation }])), fuse: own.filter(x => cells.includes(x.index)) };
}
if (!fromCli) { module.exports = { fuseSwitchAsRamp, flipLoopParts, magnetFuseParts }; return; }
const failures = [], tally = {};
const note = (kind, ok, level) => { tally[kind] ??= { tried: 0, rejected: 0 }; tally[kind].tried++; if (!ok) { tally[kind].rejected++; if (failures.length < 20) failures.push(kind + ' level ' + level); } };
for (let i = +from - 1; i < +to; i++) {
  const { p, n } = A.setup(i); if (!p.solution) continue;
  const fixed = new Set((p.fixedParts || []).map(x => x.index)), own = p.solution.filter(x => !fixed.has(x.index));
  A.place(p, n, own); const base = A.run(); if (!base.ok) { failures.push('own solution fails, level ' + (i + 1)); continue; }
  const dirTo = (a, b) => A.DIRS.find(d => a.row + A.VECTORS[d][0] === b.row && a.col + A.VECTORS[d][1] === b.col);
  const sidesOn = (path, key) => { const k = path.findIndex(q => q.row * n + q.col === key); if (k < 0) return null; const a = path[k - 1], b = path[k + 1];
    return [a ? (dirTo(a, path[k]) && A.opposite(dirTo(a, path[k]))) : 'W', b ? dirTo(path[k], b) : 'E'].filter(Boolean); };
  const routes = [base.mainPath, ...base.sigs.map(r => [{ row: Math.floor(r.splitterIndex / n), col: r.splitterIndex % n }, ...r.path])];
  const sides = A.blueprintSides(p.solution);
  for (const part of own.filter(x => ['belt', 'ramp', 'switch'].includes(x.type))) {
    const path = routes.find(r => r.some(q => q.row * n + q.col === part.index)); if (!path || path.filter(q => q.row * n + q.col === part.index).length > 1) continue; // squares passed twice need more sides
    const need = sidesOn(path, part.index); if (!need || need.length < 2) continue;
    for (const type of part.type === 'switch' ? ['ramp', 'belt'] : ['switch']) {
      const r = rotCovering(type, need); if (r == null) continue;
      const swapped = { ...part, type, rotation: r };
      A.place(p, n, own.map(x => x === part ? swapped : x));
      note((path === base.mainPath ? 'marble ' : 'fuse ') + part.type + ' -> ' + type, A.run().ok, i + 1);
      note('hint accepts ' + type + ' for ' + part.type, A.coversHintStep(swapped, part, sides), i + 1);
    }
  }
  // A flip switch: the marble passes it twice, and without the loop between those passes the machine must fail.
  const flip = (p.fixedParts || []).find(x => x.type === 'flip');
  if (flip) {
    const visits = base.mainPath.map((q, k) => q.row * n + q.col === flip.index ? k : -1).filter(k => k >= 0);
    note('flip switch passed twice', visits.length === 2, i + 1);
    const before = base.mainPath[visits[0] - 1], loop = base.mainPath.slice(visits[0] + 1, visits[1]).map(q => q.row * n + q.col).filter(k => k !== before.row * n + before.col);
    A.place(p, n, own.filter(x => !loop.includes(x.index)));
    note('flip level fails without its loop', !A.run().ok, i + 1);
  }
  // A magnet: its fuse must reach it, and without that fuse the marble rolls straight on and the machine fails.
  for (const magnet of p.magnets || []) {
    const fuse = base.sigs.find(r => r.magnet && r.path.some(q => q.row * n + q.col === magnet));
    note('magnet switched on by its fuse', !!fuse, i + 1);
    if (!fuse) continue;
    const cells = fuse.path.map(q => q.row * n + q.col).filter(k => k !== magnet);
    A.place(p, n, own.filter(x => !cells.includes(x.index)));
    note('magnet level fails without its fuse', !A.run().ok, i + 1);
  }
  // Another fuse route of the same length, built from belts and ramps only (single-bulb levels without tunnels or bridges).
  if (p.splitterChallenge && (p.signalGoals || []).length === 1 && !(p.gates || []).length && !(p.tunnels || []).length) {
    const fuse = base.sigs[0].path, bulb = p.signalGoal, cells = fuse.slice(0, -1).map(q => q.row * n + q.col);
    if (!fuse.some(q => q.tunnel) && !cells.some(k => ['spring', 'bridge'].includes(p.solution.find(x => x.index === k)?.type))) {
      A.place(p, n, own);
      const taken = new Set(ctx.api && [...Array(n * n).keys()].filter(k => !cells.includes(k) && vm.runInContext('placements', ctx)[k]));
      const walls = new Set(p.walls.map(w => w[0] * n + w[1])), free = k => k === bulb || (!walls.has(k) && !taken.has(k));
      let found = null, steps = 0; const seen = new Set([cells[0]]);
      (function dfs(path) { if (found || ++steps > 20000) return; const cur = path[path.length - 1];
        if (cur === bulb) { if (path.length === cells.length + 1 && path.slice(0, -1).join() !== cells.join()) found = path.slice(); return; }
        if (path.length > cells.length) return;
        for (const d of A.DIRS) { const r = Math.floor(cur / n) + A.VECTORS[d][0], c = cur % n + A.VECTORS[d][1]; if (r < 0 || c < 0 || r >= n || c >= n) continue; const k = r * n + c;
          if (seen.has(k) || !free(k)) continue; seen.add(k); path.push(k); dfs(path); path.pop(); seen.delete(k); } })([cells[0]]);
      if (found) {
        const sk = base.sigs[0].splitterIndex; // the bulb's own splitter (a magnet's fuse may come from another)
        const d = (a, b) => A.DIRS.find(x => Math.floor(a / n) + A.VECTORS[x][0] === Math.floor(b / n) && a % n + A.VECTORS[x][1] === b % n);
        const parts = found.slice(0, -1).map((k, j) => { const inD = d(j ? found[j - 1] : sk, k), outD = d(k, found[j + 1]), type = inD === outD ? 'belt' : 'ramp'; return { index: k, type, rotation: rotCovering(type, [A.opposite(inD), outD]) }; });
        A.place(p, n, [...own.filter(x => !cells.includes(x.index)), ...parts]);
        note('other fuse route, belts and ramps only', A.run().ok, i + 1);
      }
    }
  }
}
// The "New in the workshop" demo machines must really work, and show their idea.
for (const [name, spec] of Object.entries(A.PART_DEMOS)) {
  const r = A.demoRun(spec), at = q => q.row * spec.size + q.col, cells = r.main.map(at);
  const shows = { flip: () => cells.filter(k => k === 4).length === 2, magnet: () => r.signals.some(f => f.magnet), tunnel: () => r.main.some(q => q.tunnel), twoBulbs: () => r.signals.length === 2,
    star: () => cells.includes(spec.targets[0]), gate: () => cells.includes(spec.gates[0].button), bridge: () => cells.filter(k => k === 4).length === 2, switch: () => cells.includes(3), spring: () => !cells.includes(6) && cells.includes(7) }[name];
  note('demo works: ' + name, r.ok && (!shows || shows()), 'demo');
}
// Two bulbs: splitter A's fuse reaches both bulbs through a switch, splitter B's only the near one. Either listing order must pass.
{
  const rc = (r, c) => r * 5 + c, parts = [{ index: rc(2, 0), type: 'splitter', rotation: 0 }, { index: rc(2, 1), type: 'belt', rotation: 0 }, { index: rc(2, 2), type: 'belt', rotation: 0 },
    { index: rc(2, 3), type: 'splitter', rotation: 0 }, { index: rc(2, 4), type: 'belt', rotation: 0 }, { index: rc(1, 0), type: 'switch', rotation: 1 }, { index: rc(1, 1), type: 'belt', rotation: 0 }, { index: rc(1, 2), type: 'belt', rotation: 0 }];
  for (const goals of [[rc(1, 3), rc(0, 0)], [rc(0, 0), rc(1, 3)]]) {
    const q = { size: 5, start: 2, goal: 2, walls: [], targets: [], stock: {}, gates: [], tunnels: [], fixedParts: [], splitterChallenge: true, signalGoals: goals, signalGoal: goals[0] };
    A.setup(900, q); A.place(q, 5, parts); note('two bulbs in either order', A.run().ok, 'synthetic');
  }
}
for (const [kind, t] of Object.entries(tally)) console.log(`${kind.padEnd(40)} ${t.tried - t.rejected}/${t.tried} accepted`);
if (failures.length) { console.log('Rejected working builds:\n  ' + failures.join('\n  ')); process.exitCode = 1; }
else console.log('Every working build tried was accepted.');
