// Print what each tile must show to solve given Great Flow levels, from the game's own level code.
// Usage: node flow_level_needs.js <flow/index.html> <level numbers…>
// Output JSON: {level: {cols, rows, tiles (as built), needs: {cell: {kind, ports|inlet|open|sealed}}}}
const fs = require('fs'), vm = require('vm');
const [file, ...levels] = process.argv.slice(2);
const html = fs.readFileSync(file, 'utf8');
const a = html.indexOf('const LEVELS='), e = html.indexOf('\n];', a), setupEnd = html.indexOf('\nfunction buildPuzzle', e);
const puzzleEnd = html.indexOf('\nfunction levelTimeLimit', setupEnd);
const out = vm.runInNewContext(`const LEVELS=${html.slice(a + 13, e + 3)}${html.slice(e + 3, setupEnd)}
const directions=['N','E','S','W'];let rows=5,cols=5,start=10,goal=14,goals=[14],sourcePorts=['E'],goalPorts={14:'S'};
${html.slice(setupEnd, puzzleEnd)}
const result={};
for(const n of ${JSON.stringify(levels.map(Number))}){const cfg=LEVELS[n-1];rows=cfg.rows||5;cols=cfg.cols||5;prisms=cfg.prisms||[];tiles={};buildPuzzle(n-1);
 const dir=(x,y)=>y-x===-cols?'N':y-x===1?'E':y-x===cols?'S':'W',needs={};
 for(const route of cfg.routes||[cfg.path])for(let k=1;k<route.length-1;k++){const c=route[k],t=tiles[c];if(!t||t.kind==='bridge')continue;
  const ports=[dir(c,route[k-1]),dir(c,route[k+1])];
  if(t.kind==='splitter'){const prev=needs[c]?needs[c].ports.split(','):[];needs[c]={kind:'splitter',ports:[...new Set([...prev,...ports])].sort().join()};continue}
  needs[c]=t.kind==='gate'?{kind:'gate',open:true}:t.kind==='valve'?{kind:'valve',inlet:ports[0]}:t.kind==='leak'?{kind:'leak',sealed:true}:{kind:t.kind,ports:ports.sort().join()}}
 result[n]={rows,cols,title:cfg.title,tiles:JSON.parse(JSON.stringify(tiles)),needs}}
result`);
console.log(JSON.stringify(out));
