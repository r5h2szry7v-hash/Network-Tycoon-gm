/* global module, require */
// Starlight Tracer sky maker: builds one-line star puzzles from a seed. The level builder (tools/starlight/build-levels.mjs)
// uses it for chapters 1-6, and the page uses it for Wild Sky (puzzle 91 on), so a seed always makes the same sky for
// every player. Needs rules.js (window.StarlightRules, or require in Node). Boards are 360 x 360 units.
(function(root){
"use strict";
var R=root.StarlightRules||(typeof require==="function"?require("./rules.js"):null);
// One sky from a seed: stars on a jittered grid (cols x rows) joined to near neighbours without crossings, tidied so a
// one-line path exists, with its twists: bright (lines drawn twice), comet (one-way lines, pointed the way a real
// solution flows) and warp (a wormhole: the sky is left with 4 stars of odd lines, and the hop joins two of them, so the
// hop is what makes it solvable). null when the seed doesn't work.
function generate(seed,o){o=o||{};var cols=o.cols||4,rows=o.rows||4,density=o.density==null?.6:o.density,minLines=o.minLines||8,maxLines=o.maxLines||30,odd=o.warp?4:2;
 var rand=R.seeded(seed),gx=280/(cols-1),gy=280/(rows-1),nodes=[],r,c;
 for(r=0;r<rows;r++)for(c=0;c<cols;c++)nodes.push([Math.round(40+c*gx+(rand()-.5)*Math.min(20,gx-50)),Math.round(40+r*gy+(rand()-.5)*Math.min(20,gy-50))]);
 function id(r,c){return r*cols+c}var cand=[];
 for(r=0;r<rows;r++)for(c=0;c<cols;c++){if(c<cols-1)cand.push([id(r,c),id(r,c+1)]);if(r<rows-1)cand.push([id(r,c),id(r+1,c)]);if(r<rows-1&&c<cols-1)cand.push(rand()<.5?[id(r,c),id(r+1,c+1)]:[id(r,c+1),id(r+1,c)])}
 function ok(e,edges){return !edges.some(function(f){return R.crosses(nodes[e[0]],nodes[e[1]],nodes[f[0]],nodes[f[1]])})&&nodes.every(function(q,s){return s===e[0]||s===e[1]||R.segGap(q,nodes[e[0]],nodes[e[1]])>=R.CLEAR})}
 var edges=[];cand.forEach(function(e){if(rand()<density&&ok(e,edges))edges.push(e)});
 // Bright lines are chosen before tidying: drawn twice, each one flips whether its two stars have an odd count.
 for(var bi=0;bi<(o.bright||0)&&edges.length;bi++){var bk=Math.floor(rand()*edges.length);if(edges[bk][2]){bi--;if(edges.every(function(e){return e[2]}))break;continue}edges[bk]=[edges[bk][0],edges[bk][1],"b"]}
 function deg(){var d=nodes.map(function(){return 0});edges.forEach(function(e){var w=e[2]?2:1;d[e[0]]+=w;d[e[1]]+=w});return d}
 function joined(es){return R.linked({nodes:nodes,edges:es},es.length?es[0][0]:0,es.map(function(){return 0}))}
 for(var fix=0;fix<40;fix++){var odds=[];deg().forEach(function(x,i){if(x%2)odds.push(i)});if(odds.length<=odd)break;var done=false;
  for(var a=0;a<odds.length&&!done;a++)for(var b=a+1;b<odds.length&&!done;b++){var A=odds[a],B=odds[b],at=-1;edges.forEach(function(e,k){if((e[0]===A&&e[1]===B)||(e[0]===B&&e[1]===A))at=k});
   if(at>=0){var trial=edges.filter(function(_,k){return k!==at});if(joined(trial)){edges=trial;done=true}}
   else if(Math.abs(Math.floor(A/cols)-Math.floor(B/cols))<=1&&Math.abs(A%cols-B%cols)<=1&&ok([A,B],edges)){edges.push([A,B]);done=true}}
  if(!done)return null}
 var d=deg(),keep=[],map={};d.forEach(function(x,i){if(x){map[i]=keep.length;keep.push(nodes[i])}});
 var p={nodes:keep,edges:edges.map(function(e){return e[2]?[map[e[0]],map[e[1]],e[2]]:[map[e[0]],map[e[1]]]})};
 if(p.edges.filter(function(e){return e[2]}).length!==(o.bright||0))return null;
 if(p.edges.length<minLines||p.edges.length>maxLines||!joined(p.edges))return null;
 if(o.warp){var od=[];d.forEach(function(x,i){if(x%2)od.push(map[i])});if(od.length!==4)return null;var best=null;
  for(var i=0;i<4;i++)for(var j=i+1;j<4;j++){var P=p.nodes[od[i]],Q=p.nodes[od[j]],far=Math.hypot(P[0]-Q[0],P[1]-Q[1]),near=p.edges.some(function(e){return (e[0]===od[i]&&e[1]===od[j])||(e[1]===od[i]&&e[0]===od[j])});if(!near&&far>=110&&(!best||far>best.far))best={far:far,w:[od[i],od[j]]}}
  if(!best)return null;p.warps=[best.w]}
 var pick=[],n;p.edges.forEach(function(e,k){if(!e[2])pick.push(k)});for(n=pick.length-1;n>0;n--){var s=Math.floor(rand()*(n+1)),t=pick[n];pick[n]=pick[s];pick[s]=t}
  if(o.comet){var sol=R.solve(p);if(!sol)return null;var L=R.compile(p),seen={},at2=sol.start,flow={};sol.lines.forEach(function(k){var l=L[k],to=l.a===at2?l.b:l.a;if(!seen[k]){seen[k]=1;flow[k]=[at2,to]}at2=to});
  var es=p.edges.slice();pick.slice(0,o.comet).forEach(function(k){if(flow[k])es[k]=[flow[k][0],flow[k][1],"c"]});p={nodes:p.nodes,edges:es,warps:p.warps};if(!p.warps)delete p.warps}
 if(R.check(p).length)return null;return p}
// The made-up names for generated skies ("The Silver Crossing"): kinds of path, never a thing the lines don't look like.
var NA=["Wandering","Sleepy","Silver","Hidden","Dancing","Quiet","Bright","Drifting","Lost","Golden","Frosty","Merry","Gentle","Twinkling","Velvet","Moonlit"];
var NB=["Drift","Crossing","Ramble","Tangle","Voyage","Passage","Shimmer","Detour","Glow","Weave","Current","Puzzle","Hush","Journey","Maze","Trail"];
function nameFor(n){return "The "+NA[(n*5)%NA.length]+" "+NB[(n*7+3+Math.floor(n/16))%NB.length]}
// Wild Sky (puzzle 91 on): every twist, mixed, on a sawtooth (each run of 5 opens easy). Never harder than the hardest
// puzzle in chapter 6 (cap: {trap, lines} from levels.js). The first seed that fits is used, so it's the same everywhere.
var WILD=[{bright:1,comet:1,cols:3,rows:3,density:.8,minLines:8,maxLines:14},{comet:2,warp:true,cols:3,rows:4,density:.75,minLines:10,maxLines:18},{bright:2,warp:true,cols:4,rows:3,density:.7,minLines:10,maxLines:18},{bright:1,comet:2,warp:true,cols:4,rows:4,density:.6,minLines:12,maxLines:22},{bright:2,comet:3,cols:4,rows:4,density:.6,minLines:12,maxLines:22}];
var WILD_TRAP=[.45,.65,.74,.8,.85];
function wild(n,cap){cap=cap||{trap:.9,lines:24};var slot=(n-91)%5,o={};Object.keys(WILD[slot]).forEach(function(k){o[k]=WILD[slot][k]});
 var want=Math.min(WILD_TRAP[slot],cap.trap),best=null;
 for(var t=0;t<60;t++){var p=generate(n*7919+t*104729+5,o);if(!p)continue;var d=R.difficulty(p,200,n);if(!d.starts||d.trap>cap.trap||d.lines>cap.lines)continue;var score=Math.abs(d.trap-want);if(!best||score<best.score)best={score:score,p:p,d:d};if(score<.04)break}
 if(!best)return null;var q=best.p;q.n=n;q.chapter=7;q.id="wild-"+n;q.title=nameFor(n);q.kind=R.kindOf(q);q.d={lines:best.d.lines,choices:best.d.choices,trap:best.d.trap};return q}
// The Daily Pack sky (/starlight/?pack=DATE): one sky from the pack's seed, easy on Monday (tier 0) and hardest on
// Sunday (tier 6), every twist mixed in from Wednesday. Same cap as Wild Sky. The first seed that fits is used.
var DAILY_SLOT=[0,0,1,2,3,4,4],DAILY_TRAP=[.4,.5,.62,.7,.78,.84,.9];
function daily(seed,tier,cap){cap=cap||{trap:.9,lines:24};tier=Math.max(0,Math.min(6,tier|0));var o={};Object.keys(WILD[DAILY_SLOT[tier]]).forEach(function(k){o[k]=WILD[DAILY_SLOT[tier]][k]});if(tier===0){delete o.comet}
 var want=Math.min(DAILY_TRAP[tier],cap.trap),best=null;
 for(var t=0;t<60;t++){var p=generate(((seed>>>0)%2147483000)+t*104729+11,o);if(!p)continue;var d=R.difficulty(p,200,t+1);if(!d.starts||d.trap>cap.trap||d.lines>cap.lines)continue;var score=Math.abs(d.trap-want);if(!best||score<best.score)best={score:score,p:p,d:d};if(score<.04)break}
 if(!best)return null;var q=best.p;q.n=0;q.chapter=8;q.id="daily";q.title=nameFor((seed>>>0)%997);q.kind=R.kindOf(q);q.d={lines:best.d.lines,choices:best.d.choices,trap:best.d.trap};return q}
var api={generate:generate,nameFor:nameFor,wild:wild,daily:daily};
root.StarlightSky=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
