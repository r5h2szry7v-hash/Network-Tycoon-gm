// Finds REPEAT_SEED_SHIFTS for Tinker Factory: walks levels in order and, where a level would share more than half
// of its solution squares (or repeat a solution) with one of the 50 levels before it, moves it to a later seed.
// Usage: node find_seed_shifts.js <tinker html> [last level=1000]   -> prints the table to paste into the page.
const fs = require('fs'), vm = require('vm');
const [file, last = '1000'] = process.argv.slice(2);
const s = fs.readFileSync(file, 'utf8');
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const code = [cut('const PARTS', 'const HINT_BLUEPRINTS'), cut('const HINT_BLUEPRINTS', 'const STORE_OFFERS'), cut('const DIRS = ', 'const app = document'),
  'let levelIndex = 0; let placements = [];', cut('function gridSizeForLevel', 'function migrateLegacyLayout'), cut('function seededRandom', '\nfunction level()'),
  cut('function level()', '\nfunction playTone'), cut('function portsFor', '\nfunction iconFor'), 'REPEAT_SEED_SHIFTS = {};'].join('\n');
const stub = { querySelectorAll: () => [], getElementById: () => null, querySelector: () => null, addEventListener: () => {} };
const ctx = vm.createContext({ console, document: stub, window: {}, localStorage: { getItem: () => null, setItem: () => {} } });
vm.runInContext(code, ctx);
const HAND = vm.runInContext('LEVELS.length', ctx);
const cellsOf = p => new Set((p.solution || []).map(x => `${x.index}:${x.type}:${x.rotation}`));
const jac = (A, B) => { let k = 0; for (const x of A) if (B.has(x)) k++; return k / (A.size + B.size - k); };
const made = [];
for (let i = 0; i < +last; i++) {
  if (i < HAND) { made.push({ size: 5, cells: new Set() }); continue; }
  let shift = 0, p, cells;
  for (;; shift += 80) {
    ctx.REPEAT_SEED_SHIFTS[i] = shift;
    p = vm.runInContext(`generatedPuzzle(${i})`, ctx); cells = cellsOf(p);
    const clash = made.slice(Math.max(0, i - 50), i).some(m => m.size === p.size && jac(cells, m.cells) > .5);
    if (!clash || shift >= 80 * 20) break;
  }
  if (!shift) delete ctx.REPEAT_SEED_SHIFTS[i];
  made.push({ size: p.size, cells });
}
console.log('var REPEAT_SEED_SHIFTS = ' + JSON.stringify(ctx.REPEAT_SEED_SHIFTS) + ';');
