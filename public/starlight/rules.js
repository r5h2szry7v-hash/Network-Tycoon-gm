/* global module */
// Starlight Tracer rules (the one-line star puzzle, Dec 2026 rebuild): draw every star line once, in one path, star to
// star. Twists: bright lines must be drawn twice, comet lines only one way, and a wormhole pair lets the path hop once
// between two swirls. Pure logic shared by the page (public/starlight/game.js), the level builder
// (tools/starlight/build-levels.mjs) and the tests (tests/starlight-rules.test.mjs). Boards are 360 x 360 units.
(function(root){
"use strict";
var BOARD=360,LEVEL_BASE=5000,MIN_GAP=48,CLEAR=20;
// A puzzle's lines as the rules see them: {a, b, need (times it must be drawn), dir (true: only a to b), warp (a wormhole
// hop: never needed, usable once)}. Level data writes a line as [a, b] (plain), [a, b, "b"] (bright) or [a, b, "c"] (comet,
// a to b), and wormholes as warps: [[a, b]].
function compile(p){if(p._lines)return p._lines;var out=[];(p.edges||[]).forEach(function(e){out.push({a:e[0],b:e[1],need:e[2]==="b"?2:1,dir:e[2]==="c",warp:false})});(p.warps||[]).forEach(function(w){out.push({a:w[0],b:w[1],need:0,dir:false,warp:true})});
 Object.defineProperty(p,"_lines",{value:out,enumerable:false});return out}
// The most times line k may be drawn.
function cap(l){return l.warp?1:l.need}
// A fresh progress record: no star chosen, nothing drawn.
function fresh(p){return {at:-1,used:compile(p).map(function(){return 0}),path:[]}}
// The legal moves from star `at`: [{k (line), to (star)}].
function moves(p,at,used){var out=[];if(at<0)return out;compile(p).forEach(function(l,k){if(used[k]>=cap(l))return;if(l.a===at)out.push({k:k,to:l.b});else if(l.b===at&&!l.dir)out.push({k:k,to:l.a})});return out}
// The line between stars a and b that the path could use next from a, or -1. Plain and bright lines come before a
// wormhole, so a hop is only taken when no real line joins the two.
function lineFrom(p,a,b,used){var best=-1;compile(p).forEach(function(l,k){if(used[k]>=cap(l))return;var ok=(l.a===a&&l.b===b)||(!l.dir&&l.b===a&&l.a===b);if(ok&&(best<0||compile(p)[best].warp&&!l.warp))best=k});return best}
// Why a line from a to b can't be drawn: "used" (already drawn), "comet" (against the flow), "warp" (the wormhole hop
// is used up), or "" (no such line).
function blocked(p,a,b,used){var why="",hop="";compile(p).forEach(function(l,k){if(!((l.a===a&&l.b===b)||(l.b===a&&l.a===b)))return;if(l.warp){if(used[k])hop="warp";return}if(l.dir&&l.b===a&&used[k]<l.need)why="comet";else if(!why&&used[k]>=l.need)why="used"});return why||hop}
// Lines still to draw (wormholes never count).
function left(p,used){var n=0;compile(p).forEach(function(l,k){if(!l.warp)n+=l.need-used[k]});return n}
function isDone(p,used){return left(p,used)===0}
// Applies one move to a progress record (returns it). Assumes the move is legal.
function apply(p,st,k){var l=compile(p)[k],to=l.a===st.at?l.b:l.a;st.used[k]++;st.path.push({k:k,from:st.at,to:to});st.at=to;return st}
// Undoes the last move (or the starting star when nothing is drawn).
function undo(p,st){var m=st.path.pop();if(m){st.used[m.k]--;st.at=m.from}else st.at=-1;return st}
// True when every star that still has a line to draw is linked to `at` by lines still usable (direction ignored): a fast
// way to rule out paths that can never finish.
function linked(p,at,used){var L=compile(p),n=p.nodes.length,adj=[],need={},i;for(i=0;i<n;i++)adj.push([]);
 L.forEach(function(l,k){if(used[k]>=cap(l))return;adj[l.a].push(l.b);adj[l.b].push(l.a);if(!l.warp&&used[k]<l.need){need[l.a]=1;need[l.b]=1}});
 var seen={},stack=[at];seen[at]=1;while(stack.length){var x=stack.pop();adj[x].forEach(function(y){if(!seen[y]){seen[y]=1;stack.push(y)}})}
 return Object.keys(need).every(function(s){return seen[s]})}
// A quick test that a path from `at` could still finish (for plain puzzles it is exact): every star still to visit is
// linked to `at`, and the lines left (direction ignored, bright lines counted twice) leave every star with an even number
// except `at` and at most one other, either without the wormhole hop or with it.
function eulerOk(p,at,used){if(!linked(p,at,used))return false;var L=compile(p),d=p.nodes.map(function(){return 0}),ws=[];
 L.forEach(function(l,k){if(l.warp){if(used[k]<1)ws.push(l);return}var r=l.need-used[k];d[l.a]+=r;d[l.b]+=r});
 function ok(){var odd=0,has=false;for(var i=0;i<d.length;i++)if(d[i]%2){odd++;if(i===at)has=true}return odd===0||(odd===2&&has)}
 if(ok())return true;for(var i=0;i<ws.length;i++){d[ws[i].a]++;d[ws[i].b]++;var y=ok();d[ws[i].a]--;d[ws[i].b]--;if(y)return true}return false}
// A full solution from a progress record: the line order still to draw [k...], or null if it can't be finished. With no
// star chosen it tries each star. A depth-first search with pruning; boards hold 30 lines at most.
function solve(p,st,limit){st=st||fresh(p);var used=st.used.slice(),fails=new Set(),budget=limit||400000;
 function key(at){return at+":"+used.join("")}
 function dfs(at,out){if(isDone(p,used))return true;if(--budget<0)return false;if(!eulerOk(p,at,used))return false;var kk=key(at);if(fails.has(kk))return false;
  var ms=moves(p,at,used);ms.sort(function(x,y){return compile(p)[x.k].warp-compile(p)[y.k].warp});
  for(var i=0;i<ms.length;i++){used[ms[i].k]++;out.push(ms[i].k);if(dfs(ms[i].to,out))return true;out.pop();used[ms[i].k]--}
  fails.add(kk);return false}
 if(st.at>=0){var o=[];return dfs(st.at,o)?{start:st.at,lines:o}:null}
 for(var s=0;s<p.nodes.length;s++){var o2=[];if(dfs(s,o2))return {start:s,lines:o2}}return null}
// The stars a whole solution can start from.
function starts(p){var out=[];for(var s=0;s<p.nodes.length;s++){var st=fresh(p);st.at=s;if(solve(p,st))out.push(s)}return out}
// The next step of a solution reachable from where the player is: {start} when no star is chosen yet, {k, to} for the
// next line, or {stuck: true} when this path can't be finished any more.
function hint(p,st){if(st.at<0){var s=starts(p);return s.length?{start:s}:{stuck:true}}var sol=solve(p,st);if(!sol)return {stuck:true};if(!sol.lines.length)return {done:true};var l=compile(p)[sol.lines[0]];return {k:sol.lines[0],k2:sol.lines.length>1?sol.lines[1]:-1,to:l.a===st.at?l.b:l.a}}
// True when the path from here can still be finished.
function canFinish(p,st){return !!solve(p,st)}
// A seeded random number generator (Park-Miller), so a seed always gives the same numbers.
function seeded(seed){seed=(Math.floor(Math.abs(seed))%2147483646)+1;return function(){seed=(seed*48271)%2147483647;return (seed-1)/2147483646}}
// How a puzzle plays, for the difficulty curve: lines (to draw), choices (steps along a solution with more than one way
// to go), trap (share of random legal walks from good starts that get stuck), starts (good starting stars).
function difficulty(p,walks,seed){walks=walks||500;var L=compile(p),good=starts(p),rand=seeded(seed||7),traps=0;
 for(var w=0;w<walks&&good.length;w++){var used=L.map(function(){return 0}),at=good[Math.floor(rand()*good.length)];for(;;){var ms=moves(p,at,used);if(!ms.length)break;var m=ms[Math.floor(rand()*ms.length)];used[m.k]++;at=m.to}if(!isDone(p,used))traps++}
 var sol=solve(p),choices=0;if(sol){var st=fresh(p);st.at=sol.start;sol.lines.forEach(function(k){var ms=moves(p,st.at,st.used);if(ms.length>1)choices++;apply(p,st,k)})}
 return {lines:left(p,L.map(function(){return 0})),choices:choices,trap:good.length?Math.round(traps/walks*1000)/1000:1,starts:good.length}}
// True when segments ab and cd cross (sharing an end doesn't count).
function crosses(a,b,c,d){function o(p,q,r){var v=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return v>1e-9?1:v<-1e-9?-1:0}if((a[0]===c[0]&&a[1]===c[1])||(a[0]===d[0]&&a[1]===d[1])||(b[0]===c[0]&&b[1]===c[1])||(b[0]===d[0]&&b[1]===d[1]))return false;return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0}
// Distance from point q to segment ab.
function segGap(q,a,b){var vx=b[0]-a[0],vy=b[1]-a[1],L2=vx*vx+vy*vy,t=L2?Math.max(0,Math.min(1,((q[0]-a[0])*vx+(q[1]-a[1])*vy)/L2)):0;return Math.hypot(a[0]+vx*t-q[0],a[1]+vy*t-q[1])}
// Everything wrong with a puzzle (an empty list means it is fine): unsolvable, crossing lines, stars too close, a line
// passing too near a star it doesn't belong to, stars off the board or without lines.
function check(p){var bad=[],N=p.nodes,E=p.edges||[];
 if(!solve(p))bad.push("not solvable");
 N.forEach(function(a,i){if(a[0]<20||a[1]<20||a[0]>BOARD-20||a[1]>BOARD-20)bad.push("star "+i+" off the board");for(var j=i+1;j<N.length;j++)if(Math.hypot(a[0]-N[j][0],a[1]-N[j][1])<MIN_GAP)bad.push("stars "+i+" and "+j+" closer than "+MIN_GAP)});
 var deg=N.map(function(){return 0});E.forEach(function(e){deg[e[0]]++;deg[e[1]]++});deg.forEach(function(d,i){if(!d)bad.push("star "+i+" has no lines")});
 var seen={};E.forEach(function(e,i){var id=Math.min(e[0],e[1])+"-"+Math.max(e[0],e[1]);if(seen[id])bad.push("line "+i+" repeats a line (use a bright line)");seen[id]=1;
  for(var j=i+1;j<E.length;j++){var f=E[j];if(crosses(N[e[0]],N[e[1]],N[f[0]],N[f[1]]))bad.push("lines "+i+" and "+j+" cross")}
  N.forEach(function(q,s){if(s!==e[0]&&s!==e[1]&&segGap(q,N[e[0]],N[e[1]])<CLEAR)bad.push("line "+i+" passes star "+s)})});
 return bad}
// Stars (1-3) for a solved puzzle: 3 with no undo, restart or hint; 2 with up to 3 undos (a restart counts as one) and no
// more than one hint; otherwise 1.
function gradePuzzle(t){t=t||{};var undos=Math.max(0,Math.floor(Number(t.undos))||0),hints=Math.max(0,Math.floor(Number(t.hints))||0);if(!undos&&!hints)return 3;if(undos<=3&&hints<=1)return 2;return 1}
// The twist a puzzle uses, for analytics kind: plain, bright, comet, wormhole or mixed.
function kindOf(p){var k=[];if((p.edges||[]).some(function(e){return e[2]==="b"}))k.push("bright");if((p.edges||[]).some(function(e){return e[2]==="c"}))k.push("comet");if((p.warps||[]).length)k.push("wormhole");return k.length>1?"mixed":k[0]||"plain"}

/* Saves (localStorage "starlightTracer"). The old tracing game's fields are kept as they are, so the archived game could
   read them again; the puzzle game adds `sky`: {best: {puzzle id: stars 1-3}, seen: {twist or note: 1}}. Sound, music,
   haptics and ignoreDeviceReducedMotion carry over. Old Star Puzzles stars carry over by picture id. */
var OLD_PICTURES=["tent","kite","bow","house","fish","sailboat","star","rocket","envelope","paw"];
function cleanBest(v){var out={};if(v&&typeof v==="object"&&!Array.isArray(v))Object.keys(v).forEach(function(k){var s=Math.floor(Number(v[k]));if(/^[a-z0-9-]{1,32}$/.test(k)&&s>=1&&s<=3)out[k]=s});return out}
// Wild Sky nights: day (local date of the latest Wild Sky solve), count (solved that day), last (latest day a night was
// made), run (nights made on days in a row, up to last) and best (longest run).
function cleanNights(v){var o=v&&typeof v==="object"&&!Array.isArray(v)?v:{},day=function(x){return typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x:""},num=function(x){return Math.max(0,Math.min(99999,Math.floor(Number(x))||0))};return {day:day(o.day),count:num(o.count),last:day(o.last),run:num(o.run),best:num(o.best)}}
// A Wild Sky solve on day today (yesterday = the day before, local dates): the nights after it, and made: true when it
// is the NIGHT_GOAL-th solve of the day (a night made, its run extended when yesterday made one too).
var NIGHT_GOAL=3;
function nightSolve(n,today,yesterday){n=cleanNights(n);if(n.day!==today){n.day=today;n.count=0}n.count++;var made=n.count===NIGHT_GOAL;if(made){n.run=n.last===yesterday?n.run+1:1;n.last=today;n.best=Math.max(n.best,n.run)}return {nights:n,made:made}}
// What the player sees today: solves today, the run still alive (made today or yesterday), and whether today is made.
function nightView(n,today,yesterday){n=cleanNights(n);return {today:n.day===today?n.count:0,run:n.last===today||n.last===yesterday?n.run:0,best:n.best,done:n.last===today}}
function cleanSeen(v){var out={};if(v&&typeof v==="object"&&!Array.isArray(v))Object.keys(v).forEach(function(k){if(/^[a-z0-9-]{1,32}$/.test(k)&&v[k]===1)out[k]=1});return out}
// True when an old save shows the player traced shapes in the old game (for the one-time thank-you).
function tracedBefore(s){s=s&&typeof s==="object"?s:{};var stars=s.stars&&typeof s.stars==="object"?Object.keys(s.stars).length:0;return Number(s.highestLevel)>1||Number(s.level)>1||stars>0}
// The game state from a stored save (any shape at all): the stored object with its known fields repaired.
function loadSave(stored){var s={};if(stored&&typeof stored==="object"&&!Array.isArray(stored))Object.keys(stored).forEach(function(k){s[k]=stored[k]});
 s.sound="sound" in s?s.sound!==false:true;s.music=s.music===true;s.haptics=s.haptics!==false;s.ignoreDeviceReducedMotion=!!s.ignoreDeviceReducedMotion;
 var sky=s.sky&&typeof s.sky==="object"&&!Array.isArray(s.sky)?s.sky:null,best=cleanBest(sky&&sky.best);
 if(!sky){var old=s.puzzles&&typeof s.puzzles==="object"&&s.puzzles.stars&&typeof s.puzzles.stars==="object"?s.puzzles.stars:{};OLD_PICTURES.forEach(function(id,i){var v=Math.floor(Number(old[i+1]));if(v>=1&&v<=3)best[id]=v})}
 s.sky={v:1,best:best,seen:cleanSeen(sky&&sky.seen),nights:cleanNights(sky&&sky.nights)};return s}
// Progress through a list of puzzles (ids in play order): solved count, the furthest playable number (one past the
// furthest solved) and where to open (the first unsolved puzzle up to there). Numbers count from 1.
function progressIn(ids,best){var far=0,solved=0;ids.forEach(function(id,i){if(best[id]){solved++;far=i+1}});var open=Math.min(ids.length,far+1),at=open;for(var n=1;n<=open;n++)if(!best[ids[n-1]]){at=n;break}return {solved:solved,open:open,at:at}}

var api={BOARD:BOARD,LEVEL_BASE:LEVEL_BASE,MIN_GAP:MIN_GAP,CLEAR:CLEAR,compile:compile,cap:cap,fresh:fresh,moves:moves,lineFrom:lineFrom,blocked:blocked,left:left,isDone:isDone,apply:apply,undo:undo,linked:linked,eulerOk:eulerOk,solve:solve,starts:starts,hint:hint,canFinish:canFinish,seeded:seeded,difficulty:difficulty,crosses:crosses,segGap:segGap,check:check,gradePuzzle:gradePuzzle,kindOf:kindOf,OLD_PICTURES:OLD_PICTURES,tracedBefore:tracedBefore,loadSave:loadSave,progressIn:progressIn,NIGHT_GOAL:NIGHT_GOAL,nightSolve:nightSolve,nightView:nightView};
root.StarlightRules=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
