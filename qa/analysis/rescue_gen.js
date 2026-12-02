// Critter Rescue: run the game's own board generator for every world twist, board size and hazard count,
// and report how often a fair (deduction-solvable) board is found within the game's 1,800 attempts, and how fast.
// Usage: node rescue_gen.js <rescue/index.html> [boards per case]
const fs = require('fs'), vm = require('vm');
const [file, perCase = '40'] = process.argv.slice(2);
const s = fs.readFileSync(file, 'utf8');
const a = s.indexOf('function neighborsFor'), b = s.indexOf('function chooseTrailHazards');
const rf = s.slice(s.indexOf('function randomFloat'), s.indexOf('\n', s.indexOf('function randomFloat')));
const twistsAt = s.indexOf('const worldTwists='), twists = s.slice(twistsAt, s.indexOf('\n', twistsAt));
const at = s.indexOf('function activeTwist'), active = at > 0 ? s.slice(at, s.indexOf('\n', at)) : 'function activeTwist(){return null}';
const ctx = vm.createContext({ console });
vm.runInContext(`var size=8,hazardTotal=11,dailyMode=false,rngState=1,worldKey='moon',grid=[],animals=[],rescued=new Set();
${rf}\n${twistsAt > 0 ? twists : ''}\n${active}\n${s.slice(a, b)}
function trial(world,n,h){worldKey=world;size=n;hazardTotal=h;const first=Math.floor(Math.random()*n*n);const t=Date.now();const ok=generateSolvableBoard(first);return{ok,ms:Date.now()-t,firefly:grid.some(c=>c.firefly),gate:grid.findIndex(c=>c.gate),hazards:grid.filter(c=>c.hazard).length}}`, ctx);
const levels = { 6: [5, 7], 8: [11, 14], 10: [18, 22] };
for (const world of (process.env.WORLDS||"moon,reef,autumn,cloud").split(",")) {
  const row = [];
  for (const [n, [base, peak]] of Object.entries(levels)) for (const h of [base, peak]) {
    let ok = 0, ms = [], ff = 0;
    for (let k = 0; k < +perCase; k++) { const r = ctx.trial(world, +n, h); if (r.ok) { ok++; ms.push(r.ms); if (r.firefly) ff++; } }
    ms.sort((x, y) => x - y);
    row.push(`${n}x${n} h${h}: ${Math.round(100 * ok / +perCase)}% ok, median ${ms[ms.length >> 1] ?? '-'} ms, p90 ${ms[Math.floor(ms.length * .9)] ?? '-'} ms${world === 'moon' ? `, firefly ${ff}/${ok}` : ''}`);
  }
  console.log(world.padEnd(7), '\n  ' + row.join('\n  '));
}
