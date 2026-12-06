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

// What makes a level more than plain strands. `rules` (from rulesFor(level)) is optional everywhere:
//   colors     one 0/1 per strand: only strands of the same colour can cross (gold over blue is fine)
//   obstacles  [x, y, r, kind]: a fountain, tree or gazebo. No lantern sits on one, and a strand running
//              through one is snagged
//   stretch    longest a strand may be; a longer one is stretched too far (0 for no limit)
//   fixed      lanterns hung on hooks: they never move
//   knots      [strand, strand] pairs tied with a bow; tapping the bow swaps their far ends (see tieKnots)
var OBSTACLE_GAP=LANTERN_R+6;   // a lantern centre keeps this far outside an obstacle's edge
function rulesFor(level){
 return{colors:level.colors||null,obstacles:level.obstacles||null,stretch:level.stretch||0,fixed:level.fixed||[],knots:level.knots||[]};
}
// Strands with bows tied the other way: for each knot whose state is 1, strands a-b and c-d become a-d and c-b.
function tieKnots(edges,knots,states){
 var out=edges.map(function(e){return e.slice()});
 (knots||[]).forEach(function(k,i){if(states&&states[i]){var e=out[k[0]],f=out[k[1]],b=e[1];e[1]=f[1];f[1]=b}});
 return out;
}
function sameColor(rules,i,j){return!rules||!rules.colors||rules.colors[i]===rules.colors[j]}
function snagged(rules,a,b){
 var hits=[];if(!rules||!rules.obstacles)return hits;
 for(var o=0;o<rules.obstacles.length;o++){var ob=rules.obstacles[o];if(distToSeg(ob,a,b)<ob[2])hits.push(o)}
 return hits;
}
function stretched(rules,a,b){return!!(rules&&rules.stretch&&Math.hypot(b[0]-a[0],b[1]-a[1])>rules.stretch)}

// Everything still tangled on the board: strand pairs that cross, strands that run through a lantern that
// is not one of their ends, strands snagged on an obstacle and strands stretched too far. hot[i] is true
// for each strand involved; count is what the player sees.
function crossings(points,edges,rules){
 var pairs=[],touches=[],snags=[],tight=[],hot=edges.map(function(){return false}),i,j;
 for(i=0;i<edges.length;i++){
  var e=edges[i],a=points[e[0]],b=points[e[1]];
  for(j=i+1;j<edges.length;j++){
   var f=edges[j];
   if(e[0]===f[0]||e[0]===f[1]||e[1]===f[0]||e[1]===f[1]||!sameColor(rules,i,j))continue;
   var c=points[f[0]],d=points[f[1]];
   if(segmentsCross(a,b,c,d)){var at=intersection(a,b,c,d);pairs.push({a:i,b:j,x:at[0],y:at[1]});hot[i]=hot[j]=true}
  }
  for(j=0;j<points.length;j++){
   if(j===e[0]||j===e[1])continue;
   if(distToSeg(points[j],a,b)<TOUCH){touches.push({edge:i,lantern:j,x:points[j][0],y:points[j][1]});hot[i]=true}
  }
  snagged(rules,a,b).forEach(function(o){var ob=rules.obstacles[o];snags.push({edge:i,obstacle:o,x:ob[0],y:ob[1]});hot[i]=true});
  if(stretched(rules,a,b)){tight.push({edge:i,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2});hot[i]=true}
 }
 return{count:pairs.length+touches.length+snags.length+tight.length,pairs:pairs,touches:touches,snags:snags,stretched:tight,hot:hot};
}
function countCrossings(points,edges,rules){return crossings(points,edges,rules).count}

function clampToBoard(p){
 return[Math.max(EDGE_PAD,Math.min(BOARD.w-EDGE_PAD,p[0])),Math.max(EDGE_PAD,Math.min(BOARD.h-EDGE_PAD,p[1]))];
}
function fits(points,index,p,rules){
 for(var j=0;j<points.length;j++){
  if(j===index)continue;var dx=points[j][0]-p[0],dy=points[j][1]-p[1];
  if(dx*dx+dy*dy<MIN_DIST*MIN_DIST-1e-6)return false;
 }
 if(rules&&rules.obstacles)for(var o=0;o<rules.obstacles.length;o++){var ob=rules.obstacles[o];if(Math.hypot(ob[0]-p[0],ob[1]-p[1])<ob[2]+OBSTACLE_GAP-1e-6)return false}
 return p[0]>=EDGE_PAD-1e-6&&p[0]<=BOARD.w-EDGE_PAD+1e-6&&p[1]>=EDGE_PAD-1e-6&&p[1]<=BOARD.h-EDGE_PAD+1e-6;
}
// Where lantern `index` ends up when the player asks for `target`: kept on the board and nudged clear
// of the other lanterns (and obstacles). If it cannot be placed there, it stays where it was (`from`).
// A lantern on a hook never moves.
function placeLantern(points,index,target,from,rules){
 if(rules&&rules.fixed&&rules.fixed.indexOf(index)>=0)return points[index].slice();
 var p=clampToBoard(target),blocks=points.map(function(q,j){return j===index?null:[q[0],q[1],MIN_DIST]});
 if(rules&&rules.obstacles)rules.obstacles.forEach(function(ob){blocks.push([ob[0],ob[1],ob[2]+OBSTACLE_GAP])});
 for(var pass=0;pass<8;pass++){
  var moved=false;
  for(var j=0;j<blocks.length;j++){
   var bl=blocks[j];if(!bl)continue;
   var dx=p[0]-bl[0],dy=p[1]-bl[1],d=Math.sqrt(dx*dx+dy*dy);
   if(d<bl[2]){
    if(d<1e-6){dx=(from?from[0]:p[0]+1)-bl[0];dy=(from?from[1]:p[1])-bl[1];d=Math.sqrt(dx*dx+dy*dy)||1}
    p=clampToBoard([bl[0]+dx/d*(bl[2]+.01),bl[1]+dy/d*(bl[2]+.01)]);moved=true;
   }
  }
  if(!moved)break;
 }
 return fits(points,index,p,rules)?p:(from||points[index]).slice();
}

// Paws for a solve: 3 at or under par, 2 within half again, otherwise 1. A solve always earns a paw.
function pawsFor(moves,par){
 if(moves<=par)return 3;
 if(moves<=par+Math.max(2,Math.ceil(par/2)))return 2;
 return 1;
}
// Tangles that involve lantern i: strand pairs where one strand ends at i, strands of i running through
// another lantern, snagged or stretched, and other strands running through i. Moving only lantern i
// changes only these, so the solvers below score a move as total - involved(before) + involved(after),
// which keeps the 120-level generator fast.
function involved(points,edges,i,rules){
 var n=0,k,j,e,f,a,b;
 for(k=0;k<edges.length;k++){
  e=edges[k];var mine=e[0]===i||e[1]===i;a=points[e[0]];b=points[e[1]];
  if(mine){
   for(j=0;j<edges.length;j++){
    if(j===k)continue;f=edges[j];
    if(f[0]===e[0]||f[0]===e[1]||f[1]===e[0]||f[1]===e[1]||!sameColor(rules,j,k))continue;
    var theirs=f[0]===i||f[1]===i;if(theirs&&j<k)continue;    // a pair of i's own strands counts once
    if(segmentsCross(a,b,points[f[0]],points[f[1]]))n++;
   }
   for(j=0;j<points.length;j++)if(j!==e[0]&&j!==e[1]&&distToSeg(points[j],a,b)<TOUCH)n++;
   if(rules){n+=snagged(rules,a,b).length;if(stretched(rules,a,b))n++}
  }else if(distToSeg(points[i],a,b)<TOUCH)n++;
 }
 return n;
}
function gridSpots(step){var spots=[],x,y;for(x=EDGE_PAD;x<=BOARD.w-EDGE_PAD;x+=step)for(y=EDGE_PAD;y<=BOARD.h-EDGE_PAD;y+=step)spots.push([x,y]);return spots}
// The best single move from `pts` among the lanterns `which`: [lantern, spot, tangles after, distance].
// Ties go to the shorter drag.
function scanMoves(pts,edges,which,spots,total,rules){
 var best=null;
 for(var w=0;w<which.length;w++){
  var i=which[w],keep=pts[i],before=involved(pts,edges,i,rules);
  for(var k=0;k<spots.length;k++){
   var spot=spots[k];if(!fits(pts,i,spot,rules))continue;
   pts[i]=spot;var s=total-before+involved(pts,edges,i,rules);pts[i]=keep;
   var d=Math.hypot(spot[0]-keep[0],spot[1]-keep[1]);
   if(!best||s<best[2]||(s===best[2]&&d<best[3]))best=[i,spot,s,d];
  }
 }
 return best;
}
function movable(rules,i){return!rules||!rules.fixed||rules.fixed.indexOf(i)<0}
function hotLanterns(pts,edges,rules){
 var found=crossings(pts,edges,rules),hot={};
 found.pairs.forEach(function(c){var e=edges[c.a],f=edges[c.b];hot[e[0]]=hot[e[1]]=hot[f[0]]=hot[f[1]]=1});
 found.touches.forEach(function(c){var e=edges[c.edge];hot[e[0]]=hot[e[1]]=hot[c.lantern]=1});
 found.snags.concat(found.stretched).forEach(function(c){var e=edges[c.edge];hot[e[0]]=hot[e[1]]=1});
 return Object.keys(hot).map(Number).filter(function(i){return movable(rules,i)});
}
// The best knot to flip: [knot, tangles after], or null when the level has no bows.
function bestFlip(pts,base,rules,states){
 var best=null;
 for(var k=0;k<rules.knots.length;k++){
  states[k]^=1;var s=countCrossings(pts,tieKnots(base,rules.knots,states),rules);states[k]^=1;
  if(!best||s<best[1])best=[k,s];
 }
 return best;
}
// A rough number of moves a tidy solve takes (a drag or a bow tap is one move), the smaller of two
// simple solvers:
// - "home": put misplaced lanterns back in their spot in the known answer and retie bows the answer's
//   way, one at a time, best first;
// - "tidy": like a player, each move puts one tangled lantern on the free spot (a coarse grid, or its
//   spot in the answer) that leaves the fewest tangles, or taps a bow if that is better; when nothing
//   helps, one lantern goes home (or one bow is retied).
// Players can beat it (any untangled picture wins), so spare moves are added as boards grow (1 from six
// lanterns, 2 from ten, 3 from thirteen), since finding the perfect spot first try gets unlikely.
// level: {start, solved, edges (the answer's strands), knotStart (each bow's starting state), and the
// rule fields rulesFor reads}.
function homeSolve(level,rules){
 var pts=level.start.map(function(p){return p.slice()}),solved=level.solved,states=(level.knotStart||[]).slice(),moves=0;
 var left=[];
 pts.forEach(function(p,i){if(p[0]!==solved[i][0]||p[1]!==solved[i][1])left.push(["lantern",i])});
 states.forEach(function(s,k){if(s)left.push(["knot",k])});
 var edges=function(){return tieKnots(level.edges,rules.knots,states)};
 while(countCrossings(pts,edges(),rules)>0&&left.length){
  var best=-1,bestScore=Infinity,cur=edges(),total=countCrossings(pts,cur,rules);
  for(var k=0;k<left.length;k++){
   var s,act=left[k];
   if(act[0]==="lantern"){var i=act[1],keep=pts[i],before=involved(pts,cur,i,rules);pts[i]=solved[i];s=total-before+involved(pts,cur,i,rules);pts[i]=keep}
   else{states[act[1]]=0;s=countCrossings(pts,edges(),rules);states[act[1]]=1}
   if(s<bestScore){bestScore=s;best=k}
  }
  var pick=left.splice(best,1)[0];
  if(pick[0]==="lantern")pts[pick[1]]=solved[pick[1]].slice();else states[pick[1]]=0;
  moves++;
 }
 return moves;
}
function tidySolve(level,rules,limit){
 var pts=level.start.map(function(p){return p.slice()}),solved=level.solved,states=(level.knotStart||[]).slice();
 var edges=tieKnots(level.edges,rules.knots,states),moves=0,total=countCrossings(pts,edges,rules),spots=gridSpots(pts.length>10?24:20);
 while(total>0&&moves<limit){
  var hot=hotLanterns(pts,edges,rules),best=scanMoves(pts,edges,hot,spots,total,rules),h,i,keep,before,s;
  for(h=0;h<hot.length;h++){
   i=hot[h];if(!fits(pts,i,solved[i],rules))continue;
   keep=pts[i];before=involved(pts,edges,i,rules);pts[i]=solved[i];s=total-before+involved(pts,edges,i,rules);pts[i]=keep;
   if(!best||s<best[2])best=[i,solved[i],s,0];
  }
  var flip=rules.knots.length?bestFlip(pts,level.edges,rules,states):null;
  if(flip&&flip[1]<total&&(!best||flip[1]<best[2])){states[flip[0]]^=1;edges=tieKnots(level.edges,rules.knots,states);total=flip[1];moves++;continue}
  if(!best||best[2]>=total){
   // Stuck: retie a bow the answer's way, or send the tangled lantern whose trip home helps most home.
   var undo=states.indexOf(1);
   if(undo>=0){states[undo]=0;edges=tieKnots(level.edges,rules.knots,states);total=countCrossings(pts,edges,rules);moves++;continue}
   var home=null;
   for(h=0;h<hot.length;h++){
    i=hot[h];if(pts[i][0]===solved[i][0]&&pts[i][1]===solved[i][1])continue;
    keep=pts[i];before=involved(pts,edges,i,rules);pts[i]=solved[i];s=total-before+involved(pts,edges,i,rules);pts[i]=keep;
    if(!home||s<home[2])home=[i,solved[i],s];
   }
   if(!home)return Infinity;
   best=home;
  }
  pts[best[0]]=best[1].slice();total=countCrossings(pts,edges,rules);moves++;
 }
 return total===0?moves:Infinity;
}
function spareMoves(lanterns){return lanterns>=13?3:lanterns>=10?2:lanterns>=6?1:0}
function estimatePar(level){
 var rules=rulesFor(level),home=homeSolve(level,rules),tidy=tidySolve(level,rules,home);
 return Math.max(1,Math.min(home,tidy+spareMoves(level.start.length)));
}
// The single drag that clears the most tangles: [lantern, [x, y], tangles after], or null if no one
// drag helps; among equally good spots, the one nearest the lantern. The first level's "try this one"
// nudge uses it (and Pooch's hint will in Phase 5). Lanterns on hooks are never suggested.
function bestMove(points,edges,rules){
 var pts=points.map(function(p){return p.slice()}),total=countCrossings(pts,edges,rules);
 var best=scanMoves(pts,edges,pts.map(function(_,i){return i}).filter(function(i){return movable(rules,i)}),gridSpots(11),total,rules);
 return best&&best[2]<total?[best[0],best[1].slice(),best[2]]:null;
}

// Seasons, 30 levels each. Each season's levels live in their own file (written out in full here so
// the offline precache finds them) and register themselves with addLevels when loaded.
// Each season's look is a theme file (public/tangle/themes/<id>.js), loaded with its levels.
var SEASONS=[
 {id:"spring",name:"Spring",from:1,to:30,file:"/tangle/levels/spring.js",theme:"/tangle/themes/spring.js"},
 {id:"summer",name:"Summer",from:31,to:60,file:"/tangle/levels/summer.js",theme:"/tangle/themes/summer.js"},
 {id:"autumn",name:"Autumn",from:61,to:90,file:"/tangle/levels/autumn.js",theme:"/tangle/themes/autumn.js"},
 {id:"winter",name:"Winter",from:91,to:120,file:"/tangle/levels/winter.js",theme:"/tangle/themes/winter.js"}
];
var levels=[];
function addLevels(list){if(Array.isArray(list))list.forEach(function(l){if(l&&l.n>=1)levels[l.n-1]=l})}
function getLevel(n){return levels[n-1]||null}
function levelCount(){return SEASONS[SEASONS.length-1].to}
function seasonOf(n){for(var i=0;i<SEASONS.length;i++)if(n>=SEASONS[i].from&&n<=SEASONS[i].to)return SEASONS[i];return SEASONS[0]}

// Saved game, versioned. Older or damaged saves are read back field by field so an update never loses
// progress; unknown fields are kept for later versions.
function freshSave(){return{v:SAVE_VERSION,level:1,unlocked:1,best:{},current:null,ignoreDeviceReducedMotion:false,introSeen:false,ideasSeen:[],seasonsSeen:[],totalPaws:0}}
function readSave(raw){
 var s=raw,out=freshSave();
 if(typeof raw==="string"){try{s=JSON.parse(raw)}catch(e){s=null}}
 if(!s||typeof s!=="object"||Array.isArray(s))return out;
 for(var key in s)if(Object.prototype.hasOwnProperty.call(s,key)&&!(key in out))out[key]=s[key];
 var int=function(v,min,fallback){v=Math.floor(Number(v));return isFinite(v)&&v>=min?v:fallback};
 out.unlocked=Math.min(int(s.unlocked,1,1),levelCount());
 out.level=Math.min(int(s.level,1,1),out.unlocked);
 if(s.best&&typeof s.best==="object")for(var n in s.best){
  var b=s.best[n];if(!/^\d+$/.test(n)||!b||typeof b!=="object")continue;
  var paws=int(b.paws,1,0),moves=int(b.moves,0,0);if(paws>=1&&paws<=3)out.best[n]={paws:paws,moves:moves};
 }
 out.totalPaws=Object.keys(out.best).reduce(function(t,k){return t+out.best[k].paws},0);
 var c=s.current;
 if(c&&typeof c==="object"&&Array.isArray(c.pos)&&c.pos.every(function(p){return Array.isArray(p)&&p.length===2&&p.every(isFinite)}))
  out.current={level:int(c.level,1,1),pos:c.pos.map(function(p){return[+p[0],+p[1]]}),moves:int(c.moves,0,0),
   knots:Array.isArray(c.knots)?c.knots.map(function(k){return k===1?1:0}):[]};
 out.ignoreDeviceReducedMotion=s.ignoreDeviceReducedMotion===true;
 out.introSeen=s.introSeen===true;
 var names=function(v){return Array.isArray(v)?v.filter(function(m,i,all){return typeof m==="string"&&all.indexOf(m)===i}):[]};
 out.ideasSeen=names(s.ideasSeen);
 out.seasonsSeen=names(s.seasonsSeen);
 out.v=SAVE_VERSION;
 return out;
}
// Record a solve: keeps the best paws (fewest moves on a tie) and opens the next level.
function recordWin(save,level,moves,paws){
 var key=String(level),prev=save.best[key];
 if(!prev||paws>prev.paws||(paws===prev.paws&&moves<prev.moves))save.best[key]={paws:paws,moves:moves};
 save.unlocked=Math.max(save.unlocked,Math.min(level+1,levelCount()));
 save.totalPaws=Object.keys(save.best).reduce(function(t,k){return t+save.best[k].paws},0);
 save.current=null;
 return save;
}

var api={BOARD:BOARD,LANTERN_R:LANTERN_R,HIT_R:HIT_R,MIN_DIST:MIN_DIST,EDGE_PAD:EDGE_PAD,TOUCH:TOUCH,SAVE_KEY:SAVE_KEY,SAVE_VERSION:SAVE_VERSION,
 rng:rng,segmentsCross:segmentsCross,crossings:crossings,countCrossings:countCrossings,distToSeg:distToSeg,clampToBoard:clampToBoard,fits:fits,
 placeLantern:placeLantern,pawsFor:pawsFor,estimatePar:estimatePar,bestMove:bestMove,involved:involved,rulesFor:rulesFor,tieKnots:tieKnots,OBSTACLE_GAP:OBSTACLE_GAP,addLevels:addLevels,getLevel:getLevel,levelCount:levelCount,SEASONS:SEASONS,seasonOf:seasonOf,
 freshSave:freshSave,readSave:readSave,recordWin:recordWin};
root.TangleRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
