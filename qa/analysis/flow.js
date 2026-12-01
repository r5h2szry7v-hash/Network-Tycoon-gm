// Run Great Flow's own campaign + puzzle builder for all 250 levels and measure each one.
// Usage: node flow.js [path/to/flow/index.html] [out.json]
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2]||'/home/claude/network-tycoon-gm/public/flow/index.html','utf8');
const a=html.indexOf('const LEVELS='),e=html.indexOf('\n];',a),setupEnd=html.indexOf('\nfunction buildPuzzle',e);
const campaign='const LEVELS='+html.slice(a+13,e+3)+html.slice(e+3,setupEnd);
const puzzleEnd=html.indexOf('\nfunction levelTimeLimit',setupEnd);
const out=vm.runInNewContext(`${campaign}
const directions=['N','E','S','W'];let rows=5,cols=5,start=10,goal=14,goals=[14],sourcePorts=['E'],goalPorts={14:'S'};
${html.slice(setupEnd,puzzleEnd)}
LEVELS.map((cfg,index)=>{rows=cfg.rows||5;cols=cfg.cols||5;prisms=cfg.prisms||[];tiles={};buildPuzzle(index);
 const sol=cfg.solution||{};let taps=0;const kinds={};let pathTiles=0;
 for(const [cell,t] of Object.entries(tiles)){kinds[t.kind]=(kinds[t.kind]||0)+1;
  if(!(cell in sol))continue;pathTiles++;const s=sol[cell];
  if(t.kind==='gate')taps+=t.open?0:1;else if(t.kind==='bridge')taps+=0;
  else if(t.kind==='straight')taps+=Math.min((s-t.rot+4)%4,(s+2-t.rot+4)%4);
  else taps+=(s-t.rot+4)%4;}
 const routes=cfg.routes||[cfg.path];
 const colors=new Set((cfg.sources||[]).map(x=>x.color)).size||1;
 return {level:index+1,location:cfg.location,title:cfg.title,rows,cols,cells:rows*cols,time:cfg.time,reward:cfg.reward,routes:routes.length,goals:(cfg.goals||[cfg.goal??14]).length,
  pathTiles,decoys:Object.keys(tiles).length-pathTiles,taps,kinds,colors,banner:!!cfg.bannerArt}})`);
fs.writeFileSync(process.argv[3]||'/home/claude/analysis/flow.json',JSON.stringify(out));
console.log(out.length,'levels');
for(const l of out.filter((l,i)=>i<12||i%25===0)) console.log(l.level,l.rows+'x'+l.cols,'t',l.time,'path',l.pathTiles,'decoy',l.decoys,'taps',l.taps,'routes',l.routes,'colors',l.colors,JSON.stringify(l.kinds));
