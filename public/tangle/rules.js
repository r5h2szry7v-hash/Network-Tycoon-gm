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
var SAVE_VERSION=2;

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
// The Daily Puzzle Pack's cost for a solve (its score is 1000 less the cost, from 610 up): 3 paws is a
// Gold 1000, 2 paws a Silver (cost 110-300) and 1 paw a Bronze (310-390), each lower for every move over par.
function packCost(moves,par){
 var over=Math.max(0,moves-par),slack=Math.max(2,Math.ceil(par/2));
 if(over===0)return 0;
 if(over<=slack)return Math.min(300,110+30*(over-1));
 return Math.min(390,310+10*(over-slack-1));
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
// nudge and Mack's hints use it. Lanterns on hooks are never suggested.
function bestMove(points,edges,rules){
 var pts=points.map(function(p){return p.slice()}),total=countCrossings(pts,edges,rules);
 var best=scanMoves(pts,edges,pts.map(function(_,i){return i}).filter(function(i){return movable(rules,i)}),gridSpots(11),total,rules);
 return best&&best[2]<total?[best[0],best[1].slice(),best[2]]:null;
}

// A hint from Mack: one step, as {kind:"lantern", i, to} or {kind:"bow", k}, or null when nothing is
// tangled. A step that clears everything comes first. Otherwise every hint is a step towards the level's
// answer: a bow tapped back the way the answer ties it, or a lantern sent to its answer spot, picking the
// one that leaves the fewest tangles (the more tangled lantern on a tie). No later hint undoes one, so
// following hints always ends untangled. If another lantern stands on the spot, that one moves first: to
// its own answer spot, or else to the nearest spot nobody needs. Lanterns on hooks are never suggested.
function hintFor(level,points,states){
 var rules=rulesFor(level),st=(states||[]).slice(),edges=tieKnots(level.edges,rules.knots,st),found=crossings(points,edges,rules),total=found.count;
 if(!total)return null;
 var pts=points.map(function(p){return p.slice()}),solved=level.solved||[],k,i;
 // Within half a unit counts as there (a drag lands a hair off the exact spot).
 var atHome=function(i){var h=solved[i];return!!h&&Math.hypot(pts[i][0]-h[0],pts[i][1]-h[1])<.5};
 var hot=function(i){return edges.reduce(function(t,e,j){return t+((e[0]===i||e[1]===i)&&found.hot[j]?1:0)},0)};
 var best=bestMove(pts,edges,rules);
 if(best&&best[2]===0)return{kind:"lantern",i:best[0],to:best[1]};
 var pickStep=null,after=Infinity,heat=-1;
 for(k=0;k<rules.knots.length;k++){
  if(!st[k])continue;
  var flipped=st.slice();flipped[k]=0;
  var a=countCrossings(pts,tieKnots(level.edges,rules.knots,flipped),rules);
  if(a===0)return{kind:"bow",k:k};
  if(a<after){pickStep={kind:"bow",k:k};after=a;heat=Infinity}
 }
 for(i=0;i<pts.length;i++){
  if(!solved[i]||!movable(rules,i)||atHome(i)||!fits(pts,i,solved[i],rules))continue;
  var keep=pts[i];pts[i]=solved[i];var c=countCrossings(pts,edges,rules);pts[i]=keep;
  var h=hot(i);
  if(c<after||(c===after&&h>heat)){pickStep={kind:"lantern",i:i,to:solved[i].slice()};after=c;heat=h}
 }
 if(pickStep)return pickStep;
 // Every misplaced lantern's spot is taken: clear the way for the most tangled one.
 var order=pts.map(function(_,i){return i}).filter(function(i){return solved[i]&&movable(rules,i)&&!atHome(i)}).sort(function(a,b){return hot(b)-hot(a)});
 for(var n=0;n<order.length;n++){
  i=order[n];
  for(var j=0;j<pts.length;j++){
   if(j===i||!movable(rules,j)||Math.hypot(pts[j][0]-solved[i][0],pts[j][1]-solved[i][1])>=MIN_DIST)continue;
   var spots=gridSpots(20).filter(function(p){return fits(pts,j,p,rules)&&!solved.some(function(s2,m){return m!==j&&!atHome(m)&&Math.hypot(p[0]-s2[0],p[1]-s2[1])<MIN_DIST})});
   spots.sort(function(a,b){return Math.hypot(a[0]-pts[j][0],a[1]-pts[j][1])-Math.hypot(b[0]-pts[j][0],b[1]-pts[j][1])});
   if(spots.length)return{kind:"lantern",i:j,to:spots[0]};
  }
 }
 return best?{kind:"lantern",i:best[0],to:best[1]}:null;
}

// The Midnight Knot: one puzzle a day, the same for everyone on that date, built fresh from the date.
// The date seeds a new picture each night: lanterns spread over the board, joined by short strands that
// never cross (so the answer is always untangled), then a handful swapped into each other's spots. Its
// size follows the week, from a gentle Monday to a big Sunday. Should no seed pass the checks (it has not
// happened), the night falls back to a mirrored Spring answer.
var DAILY={id:"midnight",name:"Midnight Knot",theme:"/tangle/themes/midnight.js",opensAfter:5,version:2};
var DAILY_SIZES=[11,8,8,9,9,10,10];   // by weekday, Sunday first
var DAILY_POOL=[14,15,16,18,19,20,22,23,24,25,26,28,29,30];
function dayKey(date){
 var d=date||new Date(),pad=function(v){return(v<10?"0":"")+v};
 return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
}
function dayNumber(key){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(key||"");return m?Math.round(Date.UTC(+m[1],+m[2]-1,+m[3])/864e5):NaN}
function dailySize(key){return DAILY_SIZES[((dayNumber(key)+4)%7+7)%7]}
// An untangled picture: count lanterns spaced apart, joined shortest-first by strands that cross nothing
// and pass no other lantern, then trimmed to about 1.45 strands a lantern, two or more on every lantern.
function dailyPicture(rand,count){
 var m=40,w=BOARD.w-2*m,h=BOARD.h-2*m,spacing=Math.sqrt(w*h/count)*.78,pts=[],tries,i,j;
 for(tries=0;pts.length<count&&tries<3000;tries++){
  var p=[Math.round(m+rand()*w),Math.round(m+rand()*h)];
  if(pts.every(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])>=spacing}))pts.push(p);
 }
 if(pts.length<count)return null;
 var pairs=[],edges=[];
 for(i=0;i<count;i++)for(j=i+1;j<count;j++)pairs.push([i,j,Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])]);
 pairs.sort(function(a,b){return a[2]-b[2]});
 pairs.forEach(function(e){
  var a=e[0],b=e[1];if(e[2]>270)return;
  if(pts.some(function(q,k){return k!==a&&k!==b&&distToSeg(q,pts[a],pts[b])<30}))return;
  if(edges.some(function(f){return f[0]!==a&&f[0]!==b&&f[1]!==a&&f[1]!==b&&segmentsCross(pts[a],pts[b],pts[f[0]],pts[f[1]])}))return;
  edges.push([a,b]);
 });
 var want=Math.round(count*1.45),degree=function(list){var d=pts.map(function(){return 0});list.forEach(function(e){d[e[0]]++;d[e[1]]++});return d};
 var linked=function(list){var seen=[0],k=0;while(k<seen.length){var at=seen[k++];list.forEach(function(e){var o=e[0]===at?e[1]:e[1]===at?e[0]:-1;if(o>=0&&seen.indexOf(o)<0)seen.push(o)})}return seen.length===count};
 for(i=edges.length-1;i>0;i--){j=Math.floor(rand()*(i+1));var t=edges[i];edges[i]=edges[j];edges[j]=t}
 for(i=edges.length-1;i>=0&&edges.length>want;i--){
  var trial=edges.slice(0,i).concat(edges.slice(i+1));
  if(degree(trial).every(function(d){return d>=2})&&linked(trial))edges=trial;
 }
 if(edges.length!==want||!degree(edges).every(function(d){return d>=2}))return null;
 return{solved:pts,edges:edges};
}
// Swap a handful of lanterns round each other's spots until the tangle is a fair size: no lantern
// sitting on a strand, every lantern in a legal spot.
function dailyScramble(rand,solved,edges){
 var count=solved.length,lo=Math.ceil(count*.6),hi=count+3;
 for(var tries=0;tries<300;tries++){
  var ids=solved.map(function(_,i){return i});
  for(var i=ids.length-1;i>0;i--){var j=Math.floor(rand()*(i+1)),t=ids[i];ids[i]=ids[j];ids[j]=t}
  var moved=ids.slice(0,Math.max(3,Math.ceil(count*(.5+rand()*.3)))),start=solved.map(function(p){return p.slice()});
  moved.forEach(function(id,n){start[id]=solved[moved[(n+1)%moved.length]].slice()});
  var found=crossings(start,edges);
  if(found.touches.length||found.count<lo||found.count>hi)continue;
  if(start.every(function(p,k){return fits(start,k,p)}))return start;
 }
 return null;
}
function dailyLevel(key){
 var day=dayNumber(key);if(!isFinite(day))return null;
 var count=dailySize(key),level=null;
 for(var seed=0;seed<40&&!level;seed++){
  var rand=rng(day*7919+13+seed*104729),pic=dailyPicture(rand,count);
  if(!pic||crossings(pic.solved,pic.edges).count)continue;
  var start=dailyScramble(rand,pic.solved,pic.edges);
  if(start)level={n:0,daily:key,name:"Midnight Knot",season:"midnight",lanterns:count,mechanics:[],edges:pic.edges,solved:pic.solved,start:start};
 }
 if(!level)level=dailyFromSpring(key,day);
 if(!level)return null;
 level.crossings=countCrossings(level.start,level.edges);level.par=estimatePar(level);
 return level;
}
// The fallback: a Spring answer from 8 lanterns up (Spring always comes with the page), mirrored.
function dailyFromSpring(key,day){
 var rand=rng(day*7919+13),base=getLevel(DAILY_POOL[Math.floor(rand()*DAILY_POOL.length)]);if(!base)return null;
 var flipX=rand()<.5,flipY=rand()<.5;
 var solved=base.solved.map(function(p){return[flipX?BOARD.w-p[0]:p[0],flipY?BOARD.h-p[1]:p[1]]});
 var edges=base.edges.map(function(e){return e.slice()}),start=dailyScramble(rand,solved,edges);
 return start?{n:0,daily:key,name:"Midnight Knot",season:"midnight",lanterns:solved.length,mechanics:[],edges:edges,solved:solved,start:start}:null;
}
// The streak as it stands today: nights in a row ending today or yesterday (else it has lapsed).
function dailyStreak(save,key){
 var d=save.daily,today=dayNumber(key||dayKey()),last=dayNumber(d.last);
 return last===today||last===today-1?d.streak:0;
}

// Rewards. Treats (Mack and Pooch's bones) buy outfits. A level pays one treat per paw it adds to your
// best; every tenth level pays a milestone sticker and 10 treats; the Midnight Knot pays 5 plus one per
// night of streak (up to 5 more) once a day, and a sticker at 3, 7, 14 and 30 nights.
var MILESTONE_TREATS=10,DAILY_TREATS=5,STREAK_STICKERS={3:"s3",7:"s7",14:"s14",30:"s30"};
var STICKERS=[
 {id:"m10",name:"Blossom",how:"Light 10 levels"},{id:"m20",name:"Sweetheart",how:"Light 20 levels"},{id:"m30",name:"Spring Glow",how:"Light 30 levels"},
 {id:"m40",name:"Sunshine",how:"Light 40 levels"},{id:"m50",name:"Fair Star",how:"Light 50 levels"},{id:"m60",name:"Summer Bow",how:"Light 60 levels"},
 {id:"m70",name:"Maple",how:"Light 70 levels"},{id:"m80",name:"Harvest Moon",how:"Light 80 levels"},{id:"m90",name:"Muddy Paws",how:"Light 90 levels"},
 {id:"m100",name:"First Snow",how:"Light 100 levels"},{id:"m110",name:"Good Bone",how:"Light 110 levels"},{id:"m120",name:"Festival Crown",how:"Light all 120 levels"},
 {id:"perfect",name:"Neat Paws",how:"Get 3 paws on a level"},{id:"dressup",name:"Dapper",how:"Buy an outfit"},
 {id:"s3",name:"Night Owl",how:"Untie the Midnight Knot 3 nights in a row"},{id:"s7",name:"Moonbeam",how:"7 nights in a row"},
 {id:"s14",name:"Lamplighter",how:"14 nights in a row"},{id:"s30",name:"Midnight Crown",how:"30 nights in a row"}
];
var OUTFITS=[
 {id:"bandana",name:"Red bandana",slot:"neck",price:20},{id:"bowtie",name:"Bow tie",slot:"neck",price:25},
 {id:"bell",name:"Bell collar",slot:"neck",price:30},{id:"scarf",name:"Star scarf",slot:"neck",price:35},
 {id:"specs",name:"Heart specs",slot:"face",price:30},{id:"glasses",name:"Star glasses",slot:"face",price:40},
 {id:"party",name:"Party hat",slot:"head",price:30},
 {id:"lantern",name:"Lantern headband",slot:"head",price:45},{id:"crown",name:"Golden crown",slot:"head",price:60}
];
function knownSticker(id){return STICKERS.some(function(s){return s.id===id})}
function outfitById(id){for(var i=0;i<OUTFITS.length;i++)if(OUTFITS[i].id===id)return OUTFITS[i];return null}
function giveSticker(save,id,got){if(save.stickers.indexOf(id)<0){save.stickers=save.stickers.concat(id);got.push(id)}}
// Call before recordWin. Returns {treats, stickers} earned by this solve, already added to the save.
function levelRewards(save,level,paws){
 var prev=save.best[String(level)],treats=Math.max(0,paws-(prev?prev.paws:0)),got=[];
 if(level%10===0&&!prev&&save.stickers.indexOf("m"+level)<0){giveSticker(save,"m"+level,got);treats+=MILESTONE_TREATS}
 if(paws===3)giveSticker(save,"perfect",got);
 save.treats+=treats;
 return{treats:treats,stickers:got};
}
// A Midnight Knot solved on day `key`. Pays once a day; the streak grows when yesterday's was solved too.
function dailyRewards(save,key){
 var d=save.daily,today=dayNumber(key),got=[];
 if(d.last===key)return{treats:0,stickers:got,streak:d.streak,again:true};
 d.streak=dayNumber(d.last)===today-1?d.streak+1:1;d.last=key;d.best=Math.max(d.best,d.streak);d.today=null;
 var treats=DAILY_TREATS+Math.min(5,d.streak-1);
 if(STREAK_STICKERS[d.streak])giveSticker(save,STREAK_STICKERS[d.streak],got);
 save.treats+=treats;
 return{treats:treats,stickers:got,streak:d.streak,again:false};
}
// Buying an outfit: true if the treats were there (it is then owned and worn by `pup`).
function buyOutfit(save,id,pup){
 var o=outfitById(id);if(!o||save.outfits.owned.indexOf(id)>=0||save.treats<o.price)return false;
 save.treats-=o.price;save.outfits.owned=save.outfits.owned.concat(id);
 wearOutfit(save,pup||"mack",id);
 giveSticker(save,"dressup",[]);
 return true;
}
// Put an owned outfit on a pup (in its slot), or take it off if already worn.
function wearOutfit(save,pup,id){
 var o=outfitById(id),wear=save.outfits.wear[pup];if(!o||!wear||save.outfits.owned.indexOf(id)<0)return false;
 wear[o.slot]=wear[o.slot]===id?null:id;
 return true;
}

// Outfit and sticker art, the festival map's pieces: loaded when first needed.
var FESTIVAL_FILE="/tangle/festival.js";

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
function freshSave(){return{v:SAVE_VERSION,level:1,unlocked:1,best:{},current:null,ignoreDeviceReducedMotion:false,effects:"auto",introSeen:false,ideasSeen:[],seasonsSeen:[],totalPaws:0,
 treats:0,stickers:[],outfits:{owned:[],wear:{mack:{head:null,face:null,neck:null},pooch:{head:null,face:null,neck:null}}},daily:{last:"",streak:0,best:0,today:null},hints:0}}
function readPoints(v){return Array.isArray(v)&&v.every(function(p){return Array.isArray(p)&&p.length===2&&p.every(isFinite)})?v.map(function(p){return[+p[0],+p[1]]}):null}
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
 if(c&&typeof c==="object"&&readPoints(c.pos))
  out.current={level:int(c.level,1,1),pos:readPoints(c.pos),moves:int(c.moves,0,0),
   knots:Array.isArray(c.knots)?c.knots.map(function(k){return k===1?1:0}):[]};
 out.ignoreDeviceReducedMotion=s.ignoreDeviceReducedMotion===true;
 // Effects: "auto" (light on slow phones), "full" or "light".
 out.effects=["auto","full","light"].indexOf(s.effects)>=0?s.effects:"auto";
 out.introSeen=s.introSeen===true;
 var names=function(v){return Array.isArray(v)?v.filter(function(m,i,all){return typeof m==="string"&&all.indexOf(m)===i}):[]};
 out.ideasSeen=names(s.ideasSeen);
 out.seasonsSeen=names(s.seasonsSeen);
 // Version 2: treats, stickers, outfits, the Midnight Knot. A version 1 save is paid what its levels
 // would have earned: a treat per paw, and the milestone stickers and treats it has passed.
 if(int(s.v,1,1)<2){
  out.treats=out.totalPaws;
  for(var m=10;m<=levelCount();m+=10)if(out.best[m]){out.stickers.push("m"+m);out.treats+=MILESTONE_TREATS}
  if(Object.keys(out.best).some(function(k){return out.best[k].paws===3}))out.stickers.push("perfect");
 }else{
  out.treats=int(s.treats,0,0);
  out.stickers=names(s.stickers).filter(knownSticker);
  var o=s.outfits;
  if(o&&typeof o==="object"){
   out.outfits.owned=names(o.owned).filter(outfitById);
   ["mack","pooch"].forEach(function(pup){
    var w=o.wear&&o.wear[pup];if(!w||typeof w!=="object")return;
    ["head","face","neck"].forEach(function(slot){var f=outfitById(w[slot]);if(f&&f.slot===slot&&out.outfits.owned.indexOf(f.id)>=0)out.outfits.wear[pup][slot]=f.id});
   });
  }
  var d=s.daily;
  if(d&&typeof d==="object"){
   out.daily.last=isFinite(dayNumber(d.last))?d.last:"";
   out.daily.streak=out.daily.last?int(d.streak,0,0):0;
   out.daily.best=Math.max(out.daily.streak,int(d.best,0,0));
   var t=d.today;
   if(t&&typeof t==="object"&&isFinite(dayNumber(t.date))&&readPoints(t.pos))out.daily.today={date:t.date,pos:readPoints(t.pos),moves:int(t.moves,0,0),v:int(t.v,1,1)};
  }
  out.hints=int(s.hints,0,0);
 }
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
 placeLantern:placeLantern,pawsFor:pawsFor,packCost:packCost,estimatePar:estimatePar,bestMove:bestMove,involved:involved,rulesFor:rulesFor,tieKnots:tieKnots,OBSTACLE_GAP:OBSTACLE_GAP,addLevels:addLevels,getLevel:getLevel,levelCount:levelCount,SEASONS:SEASONS,seasonOf:seasonOf,
 freshSave:freshSave,readSave:readSave,recordWin:recordWin,hintFor:hintFor,
 DAILY:DAILY,FESTIVAL_FILE:FESTIVAL_FILE,DAILY_POOL:DAILY_POOL,DAILY_SIZES:DAILY_SIZES,dailySize:dailySize,dayKey:dayKey,dayNumber:dayNumber,dailyLevel:dailyLevel,dailyStreak:dailyStreak,
 STICKERS:STICKERS,OUTFITS:OUTFITS,MILESTONE_TREATS:MILESTONE_TREATS,DAILY_TREATS:DAILY_TREATS,outfitById:outfitById,
 levelRewards:levelRewards,dailyRewards:dailyRewards,buyOutfit:buyOutfit,wearOutfit:wearOutfit};
root.TangleRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
