/* global module */
// Star Puzzles for Starlight Tracer: draw every line of a constellation in one path, star to star, never going over a
// line twice. The first puzzles are hand-made pictures (art layers drawn when solved, like the star pictures in
// rules.js); after them come endless "Wild sky" puzzles made from a seed, each checked to be solvable. Boards are
// 360 x 360. The page and tests/starlight-puzzles.test.mjs both run this file.
(function(root){
"use strict";
// Hand-made pictures. nodes: [x, y]; edges: pairs of node indexes; art: soft layers shown with the solved picture.
var pictures=[
 {id:"tent",title:"The Little Tent",nodes:[[80,280],[280,280],[180,90],[180,280]],edges:[[0,3],[3,1],[1,2],[2,0],[2,3]],
  art:[{d:"M80 280 L180 90 L280 280 Z",fill:"#f2b880"},{d:"M180 120 L150 280 L210 280 Z",fill:"#6b3f2a"}],
  tip:"Some stars have an odd number of lines. Start on one of those!"},
 {id:"kite",title:"The Kite",nodes:[[180,50],[275,150],[180,250],[85,150],[230,325]],edges:[[0,1],[1,2],[2,3],[3,0],[0,2],[2,4]],
  art:[{d:"M180 50 L275 150 L180 250 L85 150 Z",fill:"#ff9fb4"},{d:"M180 250 C200 280 190 300 230 325",stroke:"#ffd37a",width:6}]},
 {id:"bow",title:"The Bow",nodes:[[180,180],[70,100],[70,260],[290,100],[290,260]],edges:[[0,1],[1,2],[2,0],[0,3],[3,4],[4,0]],
  art:[{d:"M180 180 L70 100 L70 260 Z M180 180 L290 100 L290 260 Z",fill:"#ff8fb8"},{d:"M180 180 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0",fill:"#ffd1e3"}]},
 {id:"house",title:"Home Sweet Home",nodes:[[90,300],[270,300],[270,160],[90,160],[180,70]],edges:[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3],[3,4],[4,2]],
  art:[{d:"M90 160 L270 160 L270 300 L90 300 Z",fill:"#f5d29a"},{d:"M90 160 L180 70 L270 160 Z",fill:"#d9654b"},{d:"M160 230 L200 230 L200 300 L160 300 Z",fill:"#7a4a2a"}],
  tip:"Two corners have three lines. Start on one and you will finish on the other."},
 {id:"fish",title:"The Little Fish",nodes:[[70,180],[170,110],[170,250],[250,180],[310,110],[310,250]],edges:[[0,1],[1,3],[3,2],[2,0],[1,2],[3,4],[4,5],[5,3]],
  art:[{d:"M70 180 C110 110 210 110 250 180 C210 250 110 250 70 180 Z",fill:"#7fd3ff"},{d:"M250 180 L310 110 L310 250 Z",fill:"#ffc46b"},{d:"M112 172 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0",fill:"#16324d"}]},
 {id:"sailboat",title:"The Sailboat",nodes:[[180,60],[265,230],[180,250],[80,250],[290,250],[245,305],[125,305],[105,230]],edges:[[0,1],[1,2],[2,0],[3,2],[2,4],[4,5],[5,6],[6,3],[0,7],[7,2]],
  art:[{d:"M180 60 L265 230 L180 250 Z",fill:"#f4f1e6"},{d:"M180 60 L105 230 L180 250 Z",fill:"#dfe9ff"},{d:"M80 250 L290 250 L245 305 L125 305 Z",fill:"#b8754a"}]},
 {id:"star",title:"Star of the Night",nodes:[[180,52],[302,140],[255,284],[105,284],[58,140]],edges:[[0,1],[1,2],[2,3],[3,4],[4,0],[0,2],[2,4],[4,1],[1,3],[3,0]],
  art:[{d:"M180 52 L302 140 L255 284 L105 284 L58 140 Z",fill:"#7d8cff"},{d:"M180 52 L255 284 L58 140 L302 140 L105 284 Z",fill:"#ffe08a"}],
  tip:"Every star here has four lines, so you can start anywhere. Don't get trapped!"},
 {id:"rocket",title:"The Rocket",nodes:[[180,40],[230,110],[230,240],[130,240],[130,110],[280,290],[80,290],[180,170]],edges:[[0,1],[1,2],[2,3],[3,4],[4,0],[1,4],[2,5],[5,3],[3,6],[6,2],[4,7],[7,1]],
  art:[{d:"M180 40 L230 110 L230 240 L130 240 L130 110 Z",fill:"#e8ecf7"},{d:"M180 40 L230 110 L130 110 Z",fill:"#ff6b6b"},{d:"M230 240 L280 290 L180 270 L80 290 L130 240 Z",fill:"#ffb74a"},{d:"M180 170 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0",fill:"#7fd3ff"}]},
 {id:"envelope",title:"A Letter Home",nodes:[[70,100],[290,100],[290,270],[70,270],[180,190],[180,40]],edges:[[0,1],[1,2],[2,3],[3,0],[0,4],[4,1],[3,4],[4,2],[0,5],[5,1]],
  art:[{d:"M70 100 L290 100 L290 270 L70 270 Z",fill:"#f7efe0"},{d:"M70 100 L180 190 L290 100 Z",fill:"#e6d3b3"},{d:"M180 40 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0",fill:"#ff7a8a"}]},
 {id:"paw",title:"Pooch's Paw",nodes:[[180,190],[120,250],[180,300],[240,250],[95,140],[150,95],[210,95],[265,140]],edges:[[0,1],[1,2],[2,3],[3,0],[0,4],[4,5],[5,0],[0,6],[6,7],[7,0],[1,3]],
  art:[{d:"M180 190 C120 200 110 250 120 250 C130 300 230 300 240 250 C250 250 240 200 180 190 Z",fill:"#d9a36b"},{d:"M95 140 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M150 95 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M210 95 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M265 140 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0",fill:"#c48b55"}],
  tip:"Mack says: save the long way round for last."}
];
// A seeded random number generator (Park-Miller), so a puzzle number always makes the same sky.
function seeded(seed){seed=(Math.floor(Math.abs(seed))%2147483646)+1;return function(){seed=(seed*48271)%2147483647;return (seed-1)/2147483646}}
// True when segments ab and cd cross (sharing an end doesn't count).
function crosses(a,b,c,d){if(a===c||a===d||b===c||b===d)return false;function o(p,q,r){var v=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return v>0?1:v<0?-1:0}return o(a,b,c)!==o(a,b,d)&&o(c,d,a)!==o(c,d,b)}
// How many lines meet at each star.
function degrees(p){var d=p.nodes.map(function(){return 0});p.edges.forEach(function(e){d[e[0]]++;d[e[1]]++});return d}
// True when every star with a line can reach every other along lines (ignoring the lines in `used`).
function connected(p,used){used=used||{};var adj=p.nodes.map(function(){return []}),seen={},stack=[],start=-1,count=0,want=0;p.edges.forEach(function(e,i){if(used[i])return;adj[e[0]].push(e[1]);adj[e[1]].push(e[0])});adj.forEach(function(a,i){if(a.length){want++;if(start<0)start=i}});if(start<0)return true;stack.push(start);seen[start]=1;while(stack.length){var n=stack.pop();count++;adj[n].forEach(function(m){if(!seen[m]){seen[m]=1;stack.push(m)}})}return count===want}
// The stars a whole path may start from: the two with an odd number of lines, or any star when none is odd.
function startStars(p){var d=degrees(p),odd=[];d.forEach(function(x,i){if(x%2)odd.push(i)});return odd.length?odd:d.map(function(x,i){return x?i:-1}).filter(function(i){return i>=0})}
// True when the puzzle can be drawn in one path (connected, and 0 or 2 stars with an odd number of lines).
function solvable(p){var odd=degrees(p).filter(function(x){return x%2}).length;return p.edges.length>0&&connected(p)&&(odd===0||odd===2)}
// True when, from star `at` with the lines in `used` drawn, the rest can still be finished in one path.
function canFinish(p,at,used){var left=0,d=p.nodes.map(function(){return 0});p.edges.forEach(function(e,i){if(used[i])return;left++;d[e[0]]++;d[e[1]]++});if(!left)return true;if(!d[at])return false;if(!connected(p,used))return false;var odd=[];d.forEach(function(x,i){if(x%2)odd.push(i)});return odd.length===0||(odd.length===2&&odd.indexOf(at)>=0)}
// A good next line from star `at` (Fleury's rule: never burn a bridge you still need), or -1. Used for hints.
function nextLine(p,at,used){var choices=[];p.edges.forEach(function(e,i){if(!used[i]&&(e[0]===at||e[1]===at))choices.push(i)});for(var k=0;k<choices.length;k++){var i=choices[k],e=p.edges[i],to=e[0]===at?e[1]:e[0],u=Object.assign({},used);u[i]=1;if(canFinish(p,to,u))return i}return -1}
// A whole solution: the stars in order. Used by tests and the "show me" hint.
function solve(p){var starts=startStars(p);for(var s=0;s<starts.length;s++){var at=starts[s],used={},path=[at];for(var step=0;step<p.edges.length;step++){var i=nextLine(p,at,used);if(i<0)break;used[i]=1;at=p.edges[i][0]===at?p.edges[i][1]:p.edges[i][0];path.push(at)}if(path.length===p.edges.length+1)return path}return null}
// Wild sky puzzle n (counted from 1): stars on a jittered grid that grows with n, joined to near neighbours without
// crossings, then tidied so exactly 0 or 2 stars have an odd number of lines. Tries seeds until one is solvable.
var NAMES_A=["Wandering","Sleepy","Silver","Hidden","Dancing","Quiet","Bright","Drifting","Lost","Golden","Frosty","Merry"],NAMES_B=["Heron","Lantern","Comet","Teapot","Otter","Harp","Acorn","Mitten","Whale","Pinecone","Fox","Bell"];
function wildSky(n){n=Math.max(1,Math.floor(n));var cols=n<6?3:n<16?4:n<36?4:5,rows=n<6?3:n<16?3:n<36?4:4,density=Math.min(.78,.5+n*.01);
 for(var attempt=0;attempt<80;attempt++){var rand=seeded(n*7919+attempt*104729+17),nodes=[],edges=[],gx=280/(cols-1),gy=260/(rows-1);
  for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)nodes.push([Math.round(Math.max(30,Math.min(330,40+c*gx+(rand()-.5)*gx*.5))),Math.round(Math.max(30,Math.min(330,50+r*gy+(rand()-.5)*gy*.5)))]);
  var id=function(r,c){return r*cols+c},cand=[];
  for(r=0;r<rows;r++)for(c=0;c<cols;c++){if(c<cols-1)cand.push([id(r,c),id(r,c+1)]);if(r<rows-1)cand.push([id(r,c),id(r+1,c)]);if(r<rows-1&&c<cols-1)cand.push(rand()<.5?[id(r,c),id(r+1,c+1)]:[id(r,c+1),id(r+1,c)])}
  cand.forEach(function(e){if(rand()<density&&!edges.some(function(f){return crosses(nodes[e[0]],nodes[e[1]],nodes[f[0]],nodes[f[1]])}))edges.push(e)});
  var p={nodes:nodes,edges:edges};
  // Pair up odd stars: join two odd stars that are grid neighbours, or drop a line between them while it stays connected.
  for(var fix=0;fix<40;fix++){var d=degrees(p),odd=[];d.forEach(function(x,i){if(x%2)odd.push(i)});if(odd.length<=2)break;var done=false;
   for(var a=0;a<odd.length&&!done;a++)for(var b=a+1;b<odd.length&&!done;b++){var A=odd[a],B=odd[b],ar=Math.floor(A/cols),ac=A%cols,br=Math.floor(B/cols),bc=B%cols;if(Math.abs(ar-br)>1||Math.abs(ac-bc)>1)continue;
    var at=-1;p.edges.forEach(function(e,i){if((e[0]===A&&e[1]===B)||(e[0]===B&&e[1]===A))at=i});
    if(at>=0){var u={};u[at]=1;var trial={nodes:nodes,edges:p.edges.filter(function(e,i){return i!==at})};if(connected(trial)){p.edges=trial.edges;done=true}}
    else if(!p.edges.some(function(f){return crosses(nodes[A],nodes[B],nodes[f[0]],nodes[f[1]])})){p.edges.push([A,B]);done=true}}
   if(!done)break}
  // Drop stars left without lines and renumber.
  var deg=degrees(p),keep=[],map={};deg.forEach(function(x,i){if(x){map[i]=keep.length;keep.push(nodes[i])}});
  var out={id:"wild-"+n,wild:true,title:"The "+NAMES_A[(n*5+attempt)%NAMES_A.length]+" "+NAMES_B[(n*7+attempt*3)%NAMES_B.length],nodes:keep,edges:p.edges.map(function(e){return [map[e[0]],map[e[1]]]})};
  var minEdges=Math.min(22,7+Math.floor(n*.6));
  if(solvable(out)&&out.edges.length>=minEdges&&degrees(out).some(function(x){return x>=3}))return out}
 return {id:"wild-"+n,wild:true,title:"The Quiet Kite",nodes:pictures[1].nodes,edges:pictures[1].edges}}
// Puzzle n (from 1): the hand-made pictures first, then Wild sky puzzles.
function puzzleAt(n){n=Math.max(1,Math.floor(Number(n))||1);var p=n<=pictures.length?pictures[n-1]:wildSky(n-pictures.length);return Object.assign({number:n},p)}
// Stars (1-3) for a solved puzzle: 3 with no undo, restart or hint; 2 with up to 3 undos (a restart counts as one) and
// no more than one hint; otherwise 1.
function gradePuzzle(t){t=t||{};var undos=Math.max(0,Math.floor(Number(t.undos))||0),hints=Math.max(0,Math.floor(Number(t.hints))||0);if(!undos&&!hints)return 3;if(undos<=3&&hints<=1)return 2;return 1}
// The saved puzzle progress {level, stars: {n: 1-3}}, repaired so a bad save never breaks the game.
function cleanProgress(v){v=v&&typeof v==="object"?v:{};var stars={};if(v.stars&&typeof v.stars==="object"&&!Array.isArray(v.stars))Object.keys(v.stars).forEach(function(k){var n=Number(k),s=Math.floor(Number(v.stars[k]));if(n>=1&&n<5000&&Math.floor(n)===n&&s>=1&&s<=3)stars[n]=s});var best=Object.keys(stars).reduce(function(m,k){return Math.max(m,Number(k))},0);return {level:Math.max(1,Math.min(best+1,Math.floor(Number(v.level))||1)),stars:stars}}
// Painted art that replaces the code-drawn picture: add a puzzle id here and put the image at
// /images/starlight/constellations/<id>.webp (square, 1080 px or more).
var PAINTED=[];
// Puzzle numbers are reported to analytics and Treats as LEVEL_BASE + n, so they never mix with journey shapes.
var LEVEL_BASE=5000;
var api={pictures:pictures,wildSky:wildSky,puzzleAt:puzzleAt,degrees:degrees,startStars:startStars,solvable:solvable,canFinish:canFinish,nextLine:nextLine,solve:solve,crosses:crosses,gradePuzzle:gradePuzzle,cleanProgress:cleanProgress,PAINTED:PAINTED,LEVEL_BASE:LEVEL_BASE};
root.StarlightPuzzles=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
