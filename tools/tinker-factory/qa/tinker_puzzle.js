// Prints the game's own generated puzzles as JSON (walls, stars, bulbs, tray, solution) for the given levels.
// Usage: node tinker_puzzle.js <tinker html> <level> [level…]
const fs = require('fs'), vm = require('vm');
const [file, ...levels] = process.argv.slice(2);
const s = fs.readFileSync(file, 'utf8');
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const code = [cut('const PARTS', 'const HINT_BLUEPRINTS'), cut('const HINT_BLUEPRINTS', 'const STORE_OFFERS'), cut('const DIRS = ', 'const app = document'),
  'let levelIndex = 0; let placements = [];', cut('function gridSizeForLevel', 'function migrateLegacyLayout'), cut('function seededRandom', '\nfunction level()'),
  cut('function level()', '\nfunction playTone'), cut('function portsFor', '\nfunction iconFor')].join('\n');
const stub = { querySelectorAll: () => [], getElementById: () => null, querySelector: () => null, addEventListener: () => {} };
const ctx = vm.createContext({ console, document: stub, window: {}, localStorage: { getItem: () => null, setItem: () => {} } });
vm.runInContext(code, ctx);
console.log(JSON.stringify(Object.fromEntries(levels.map(l => [l, vm.runInContext(`puzzleAt(${+l - 1})`, ctx)]))));
