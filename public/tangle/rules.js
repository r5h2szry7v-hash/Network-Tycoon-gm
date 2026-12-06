/* global module */
// Twinkle Tangle's rules: board size, lantern spacing, where strands cross, moving a lantern without
// overlapping another or leaving the board, paws for a solve, a rough "par" estimate, and how a saved
// game is read back. The page, tools/twinkle-tangle/generate-levels.mjs and tests/tangle-rules.test.mjs
// all run this file. Lanterns sit on a 360 x 480 board; strands are straight lines between them.
(function(root){
"use strict";
var BOARD={w:360,h:480};
var LANTERN_R=15;   // drawn lantern body radius
var HIT_R=24;       // touch radius: 48 board units, at least 44 CSS px once the board is 330 px wide
var MIN_DIST=44;    // lanterns never come closer than this (centre to centre)
var EDGE_PAD=26;    // lantern centres stay this far inside the board
var TOUCH=12;       // a strand this close to a lantern it does not belong to counts as a crossing
var SAVE_KEY="twinkleTangle";
var SAVE_VERSION=1;

// Small seeded random numbers (mulberry32): the same seed always gives the same sequence.
function rng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}

function orient(a,b,c){var v=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);return Math.abs(v)<1e-9?0:v>0?1:-1}
function onSeg(a,b,c){return Math.min(a[0],b[0])-1e-9<=c[0]&&c[0]<=Math.max(a[0],b[0])+1e-9&&Math.min(a[1],b[1])-1e-9<=c[1]&&c[1]<=Math.max(a[1],b[1])+1e-9}
// Whether segments ab and cd meet (touching or overlapping counts). Callers skip strands that share a lantern.
function segmentsCross(a,b,c,d){
 var o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
 if(o1!==o2&&o3!==o4)return true;
 return (o1===0&&onSeg(a,b,c))||(o2===0&&onSeg(a,b,d))||(o3===0&&onSeg(c,d,a))||(o4===0&&onSeg(c,d,b));
}
function intersection(a,b,c,d){
 var den=(a[0]-b[0])*(c[1]-d[1])-(a[1]-b[1])*(c[0]-d[0]);
 if(Math.abs(den)<1e-9)return[(a[0]+b[0]+c[0]+d[0])/4,(a[1]+b[1]+c[1]+d[1])/4];
 var t=((a[0]-c[0])*(c[1]-d[1])-(a[1]-c[1])*(c[0]-d[0]))/den;
 return[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
}
function distToSeg(p,a,b){
 var dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy,t=len?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len:0;
 t=Math.max(0,Math.min(1,t));var x=a[0]+t*dx-p[0],y=a[1]+t*dy-p[1];return Math.sqrt(x*x+y*y);
}

// Every crossing on the board: strand pairs that cross, and strands that run through a lantern that is
// not one of their ends. hot[i] is true for each strand involved; count is what the player sees.
function crossings(points,edges){
 var pairs=[],touches=[],hot=edges.map(function(){return false}),i,j;
 for(i=0;i<edges.length;i++){
  var e=edges[i],a=points[e[0]],b=points[e[1]];
  for(j=i+1;j<edges.length;j++){
   var f=edges[j];
   if(e[0]===f[0]||e[0]===f[1]||e[1]===f[0]||e[1]===f[1])continue;
   var c=points[f[0]],d=points[f[1]];
   if(segmentsCross(a,b,c,d)){var at=intersection(a,b,c,d);pairs.push({a:i,b:j,x:at[0],y:at[1]});hot[i]=hot[j]=true}
  }
  for(j=0;j<points.length;j++){
   if(j===e[0]||j===e[1])continue;
   if(distToSeg(points[j],a,b)<TOUCH){touches.push({edge:i,lantern:j,x:points[j][0],y:points[j][1]});hot[i]=true}
  }
 }
 return{count:pairs.length+touches.length,pairs:pairs,touches:touches,hot:hot};
}
function countCrossings(points,edges){return crossings(points,edges).count}

function clampToBoard(p){
 return[Math.max(EDGE_PAD,Math.min(BOARD.w-EDGE_PAD,p[0])),Math.max(EDGE_PAD,Math.min(BOARD.h-EDGE_PAD,p[1]))];
}
function fits(points,index,p){
 for(var j=0;j<points.length;j++){
  if(j===index)continue;var dx=points[j][0]-p[0],dy=points[j][1]-p[1];
  if(dx*dx+dy*dy<MIN_DIST*MIN_DIST-1e-6)return false;
 }
 return p[0]>=EDGE_PAD-1e-6&&p[0]<=BOARD.w-EDGE_PAD+1e-6&&p[1]>=EDGE_PAD-1e-6&&p[1]<=BOARD.h-EDGE_PAD+1e-6;
}
// Where lantern `index` ends up when the player asks for `target`: kept on the board and nudged clear
// of the other lanterns. If it cannot be placed there, it stays where it was (`from`).
function placeLantern(points,index,target,from){
 var p=clampToBoard(target);
 for(var pass=0;pass<8;pass++){
  var moved=false;
  for(var j=0;j<points.length;j++){
   if(j===index)continue;
   var dx=p[0]-points[j][0],dy=p[1]-points[j][1],d=Math.sqrt(dx*dx+dy*dy);
   if(d<MIN_DIST){
    if(d<1e-6){dx=(from?from[0]:p[0]+1)-points[j][0];dy=(from?from[1]:p[1])-points[j][1];d=Math.sqrt(dx*dx+dy*dy)||1}
    p=clampToBoard([points[j][0]+dx/d*(MIN_DIST+.01),points[j][1]+dy/d*(MIN_DIST+.01)]);moved=true;
   }
  }
  if(!moved)break;
 }
 return fits(points,index,p)?p:(from||points[index]).slice();
}

// Paws for a solve: 3 at or under par, 2 within half again, otherwise 1. A solve always earns a paw.
function pawsFor(moves,par){
 if(moves<=par)return 3;
 if(moves<=par+Math.max(2,Math.ceil(par/2)))return 2;
 return 1;
}
// A rough number of moves a tidy solve takes, the smaller of two simple solvers:
// - "home": move misplaced lanterns one at a time to their spot in the known answer, best first;
// - "greedy": each move puts one lantern on the free spot (on a coarse grid) that leaves the fewest
//   crossings, as a player tidying up might; it can stall, and then only "home" counts.
// Players can beat it (any untangled picture wins), which is why it is only an estimate.
function homeSolve(start,solved,edges){
 var pts=start.map(function(p){return p.slice()}),moves=0;
 var left=pts.map(function(_,i){return i}).filter(function(i){return pts[i][0]!==solved[i][0]||pts[i][1]!==solved[i][1]});
 while(countCrossings(pts,edges)>0&&left.length){
  var best=-1,bestScore=Infinity;
  for(var k=0;k<left.length;k++){
   var i=left[k],keep=pts[i];pts[i]=solved[i];var s=countCrossings(pts,edges);pts[i]=keep;
   if(s<bestScore){bestScore=s;best=k}
  }
  var pick=left.splice(best,1)[0];pts[pick]=solved[pick].slice();moves++;
 }
 return moves;
}
function greedySolve(start,edges,limit){
 var pts=start.map(function(p){return p.slice()}),moves=0,now=countCrossings(pts,edges),spots=[],x,y;
 for(x=EDGE_PAD;x<=BOARD.w-EDGE_PAD;x+=22)for(y=EDGE_PAD;y<=BOARD.h-EDGE_PAD;y+=22)spots.push([x,y]);
 while(now>0&&moves<limit){
  var best=null,bestScore=now;
  for(var i=0;i<pts.length;i++){
   var keep=pts[i];
   for(var k=0;k<spots.length;k++){
    if(!fits(pts,i,spots[k]))continue;
    pts[i]=spots[k];var s=countCrossings(pts,edges);pts[i]=keep;
    if(s<bestScore){bestScore=s;best=[i,spots[k]]}
   }
  }
  if(!best)return Infinity;
  pts[best[0]]=best[1].slice();now=bestScore;moves++;
 }
 return now===0?moves:Infinity;
}
// The single move that clears the most crossings: [lantern, [x, y], crossings after], or null if no
// one move helps; among equally good spots, the one nearest the lantern. The first level's "try this one" nudge uses it.
function bestMove(points,edges){
 var pts=points.map(function(p){return p.slice()}),now=countCrossings(pts,edges),best=null,bestScore=now,bestDist=Infinity,x,y;
 for(var i=0;i<pts.length;i++){
  var keep=pts[i];
  for(x=EDGE_PAD;x<=BOARD.w-EDGE_PAD;x+=11)for(y=EDGE_PAD;y<=BOARD.h-EDGE_PAD;y+=11){
   if(!fits(pts,i,[x,y]))continue;
   pts[i]=[x,y];var s=countCrossings(pts,edges);pts[i]=keep;
   var d=Math.hypot(x-keep[0],y-keep[1]);
   if(s<bestScore||(best&&s===bestScore&&d<bestDist)){bestScore=s;bestDist=d;best=[i,[x,y],s]}
  }
 }
 return best;
}
// From six lanterns up, the greedy count gets one spare move: a person rarely finds the perfect spot first.
function estimatePar(start,solved,edges){
 var home=homeSolve(start,solved,edges),greedy=greedySolve(start,edges,home);
 return Math.max(1,Math.min(home,greedy+(start.length>=6?1:0)));
}

// The level table (public/tangle/levels.js) registers itself here.
var levels=[];
function addLevels(list){if(Array.isArray(list))levels=list.slice()}
function getLevel(n){return levels[n-1]||null}
function levelCount(){return levels.length}

// Saved game, versioned. Older or damaged saves are read back field by field so an update never loses
// progress; unknown fields are kept for later versions.
function freshSave(){return{v:SAVE_VERSION,level:1,unlocked:1,best:{},current:null,ignoreDeviceReducedMotion:false,introSeen:false,totalPaws:0}}
function readSave(raw){
 var s=raw,out=freshSave();
 if(typeof raw==="string"){try{s=JSON.parse(raw)}catch(e){s=null}}
 if(!s||typeof s!=="object"||Array.isArray(s))return out;
 for(var key in s)if(Object.prototype.hasOwnProperty.call(s,key)&&!(key in out))out[key]=s[key];
 var int=function(v,min,fallback){v=Math.floor(Number(v));return isFinite(v)&&v>=min?v:fallback};
 out.unlocked=int(s.unlocked,1,1);
 out.level=Math.min(int(s.level,1,1),out.unlocked);
 if(s.best&&typeof s.best==="object")for(var n in s.best){
  var b=s.best[n];if(!/^\d+$/.test(n)||!b||typeof b!=="object")continue;
  var paws=int(b.paws,1,0),moves=int(b.moves,0,0);if(paws>=1&&paws<=3)out.best[n]={paws:paws,moves:moves};
 }
 out.totalPaws=Object.keys(out.best).reduce(function(t,k){return t+out.best[k].paws},0);
 var c=s.current;
 if(c&&typeof c==="object"&&Array.isArray(c.pos)&&c.pos.every(function(p){return Array.isArray(p)&&p.length===2&&p.every(isFinite)}))
  out.current={level:int(c.level,1,1),pos:c.pos.map(function(p){return[+p[0],+p[1]]}),moves:int(c.moves,0,0)};
 out.ignoreDeviceReducedMotion=s.ignoreDeviceReducedMotion===true;
 out.introSeen=s.introSeen===true;
 out.v=SAVE_VERSION;
 return out;
}
// Record a solve: keeps the best paws (fewest moves on a tie) and opens the next level.
function recordWin(save,level,moves,paws){
 var key=String(level),prev=save.best[key];
 if(!prev||paws>prev.paws||(paws===prev.paws&&moves<prev.moves))save.best[key]={paws:paws,moves:moves};
 save.unlocked=Math.max(save.unlocked,Math.min(level+1,Math.max(levels.length,level)));
 save.totalPaws=Object.keys(save.best).reduce(function(t,k){return t+save.best[k].paws},0);
 save.current=null;
 return save;
}

var api={BOARD:BOARD,LANTERN_R:LANTERN_R,HIT_R:HIT_R,MIN_DIST:MIN_DIST,EDGE_PAD:EDGE_PAD,TOUCH:TOUCH,SAVE_KEY:SAVE_KEY,SAVE_VERSION:SAVE_VERSION,
 rng:rng,segmentsCross:segmentsCross,crossings:crossings,countCrossings:countCrossings,distToSeg:distToSeg,clampToBoard:clampToBoard,fits:fits,
 placeLantern:placeLantern,pawsFor:pawsFor,estimatePar:estimatePar,bestMove:bestMove,addLevels:addLevels,getLevel:getLevel,levelCount:levelCount,
 freshSave:freshSave,readSave:readSave,recordWin:recordWin};
root.TangleRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
