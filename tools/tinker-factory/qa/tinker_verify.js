// Tinker Factory: build every generated puzzle with the game's own generators, place its own solution, and run
// the game's own win checks (findPath + findSignalPaths, as runMachine does). Also reports per-level metrics.
// Usage: node tinker_verify.js <tinker/index.html> [first level] [last level] [out.json]
const fs = require('fs'), vm = require('vm');
const [file, from = '1', to = '80', out] = process.argv.slice(2);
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
  `function check(i){levelIndex=i;const p=level();const n=p.size||gridSizeForLevel(i);placements=Array(n*n).fill(null);
   const sol=p.solution||(i<LEVELS.length?HINT_BLUEPRINTS[i]:[]);const fixed=new Set((p.fixedParts||[]).map(x=>x.index));for(const part of [...(p.fixedParts||[]),...sol])placements[part.index]={type:part.type,rotation:part.rotation};
   const need={};for(const part of sol)if(!fixed.has(part.index))need[part.type]=(need[part.type]||0)+1;const stockOk=Object.entries(need).every(([t,c])=>(p.stock||{})[t]>=c);
   const main=findPath();const sig=findSignalPaths(main.path);
   const used=sol.filter(x=>!fixed.has(x.index)).length,stock=Object.values(p.stock||{}).reduce((a,b)=>a+b,0);
   return {level:i+1,ok:!!(main.success&&sig.success&&stockOk),hand:i<LEVELS.length,size:n,type:p.branchChallengeType||p.pattern||'',title:p.title,parts:used,stock,budget:p.partBudget??null,
     walls:(p.walls||[]).length,checkpoints:(p.targets||[]).length,bulbs:(p.signalGoals||[]).length,mainLength:main.path.length,
     layout:Object.fromEntries(sol.filter(x=>!fixed.has(x.index)).map(x=>[x.index,{type:x.type,rotation:x.rotation}])),gears:sol.filter(x=>x.type==='gear').map(x=>x.index).join(','),
     sig:JSON.stringify([p.start,p.goal,(p.walls||[]).map(w=>w.join('.')).sort(),sol.map(x=>x.index+x.type+x.rotation)])}}`,
].join('\n');
const stub = { querySelectorAll: () => [], getElementById: () => null, querySelector: () => null, addEventListener: () => {} };
const ctx = vm.createContext({ console, document: stub, window: {}, localStorage: { getItem: () => null, setItem: () => {} } });
vm.runInContext(code, ctx);
const rows = [];
for (let i = +from - 1; i < +to; i++) {
  rows.push(ctx.check(i));
}
const bad = rows.filter(r => !r.ok);
for (const r of rows) console.log(`${r.level} ${r.ok ? 'ok ' : 'FAIL'} ${r.type.padEnd(12)} parts ${r.parts} budget ${r.budget} walls ${r.walls} chk ${r.checkpoints} bulbs ${r.bulbs} route ${r.mainLength} gears ${r.gears}`);
const sigs = new Set(rows.map(r => r.sig));
console.log(`${rows.length - bad.length}/${rows.length} generated levels solvable with their own solution; ${sigs.size} distinct puzzles`);
if (out) fs.writeFileSync(out, JSON.stringify(rows));
process.exitCode = bad.length ? 1 : 0;
