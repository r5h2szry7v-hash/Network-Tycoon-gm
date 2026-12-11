// Star Puzzles screen for Starlight Tracer (rules and puzzles in js/puzzles.js). Loaded the first time Star Puzzles
// opens. The page passes in window.StarlightPuzzleHost: {state, save(), track(event, params)}.
(function(){
"use strict";
var P=window.StarlightPuzzles,host=window.StarlightPuzzleHost,NS="http://www.w3.org/2000/svg";
var screen=null,svg=null,progress=null,puzzle=null,path=[],used={},undos=0,hints=0,dragging=false,solved=false,hintEdge=-1,hintStars=[];
function el(tag,attrs,parent){var e=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,attrs[k])});if(parent)parent.appendChild(e);return e}
function $(id){return document.getElementById(id)}

/* The screen: header, the board, Undo / Start over / Hint, and the finish card with the picture. */
function build(){
 var css=document.createElement("style");css.textContent=CSS;document.head.appendChild(css);
 screen=document.createElement("section");screen.className="pz-screen";screen.id="puzzleScreen";screen.setAttribute("role","dialog");screen.setAttribute("aria-modal","true");screen.setAttribute("aria-labelledby","pzTitle");
 screen.innerHTML='<header class="pz-head"><button class="pz-btn" id="pzBack" type="button"><span aria-hidden="true">←</span> Tracing</button><b class="pz-brand">Star Puzzles</b><span class="pz-total" id="pzTotal" role="img"></span></header>'+
  '<main class="pz-main"><div class="pz-nav"><button class="pz-arrow" id="pzPrev" type="button" aria-label="Previous puzzle">‹</button><div><div class="pz-eyebrow" id="pzEyebrow"></div><h2 class="pz-title" id="pzTitle"></h2></div><button class="pz-arrow" id="pzNext" type="button" aria-label="Next puzzle">›</button></div>'+
  '<p class="pz-tip" id="pzTip" role="status" aria-live="polite"></p>'+
  '<div class="pz-board" id="pzBoard"><svg viewBox="0 0 360 360" id="pzSvg" role="group" aria-label="Constellation puzzle"><g id="pzDust" aria-hidden="true"></g><g id="pzLines"></g><g id="pzStars"></g></svg></div>'+
  '<div class="pz-controls"><button class="pz-btn" id="pzUndo" type="button">↶ Undo</button><button class="pz-btn" id="pzRestart" type="button">↺ Start over</button><button class="pz-btn" id="pzHint" type="button">✦ Hint</button></div>'+
  '<div class="pz-win" id="puzzleWin" aria-live="polite" hidden><div class="pz-art" id="pzArt"></div><div class="grade pz-grade" id="pzGrade" role="img"><i></i><i></i><i></i></div><h3 id="pzWinTitle"></h3><p id="pzWinTip"></p><button class="pz-btn pz-primary" id="pzNextBtn" type="button">Next puzzle <span aria-hidden="true">→</span></button></div>'+
  '<p class="pz-rule">Draw every line in one path, star to star. You can lift your finger, but you can never go over a line twice.</p></main>';
 document.body.appendChild(screen);svg=$("pzSvg");
 $("pzBack").addEventListener("click",close);$("pzUndo").addEventListener("click",undo);$("pzRestart").addEventListener("click",restart);$("pzHint").addEventListener("click",hint);
 $("pzNextBtn").addEventListener("click",function(){show(puzzle.number+1)});$("pzPrev").addEventListener("click",function(){show(puzzle.number-1)});$("pzNext").addEventListener("click",function(){show(puzzle.number+1)});
 svg.addEventListener("pointerdown",down);svg.addEventListener("pointermove",move);svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
 screen.addEventListener("keydown",function(e){if(e.key==="Escape")close()});
}
/* Opens Star Puzzles at the player's next unsolved puzzle. */
function open(){if(!screen)build();progress=P.cleanProgress(host.state.puzzles);host.state.puzzles=progress;screen.hidden=false;document.documentElement.classList.add("pz-open");show(progress.level);$("pzBack").focus()}
function close(){if(!screen)return;screen.hidden=true;document.documentElement.classList.remove("pz-open");var b=$("puzzlesOpen");if(b)b.focus()}
/* Shows puzzle n (only up to the next unsolved one). */
function show(n){n=Math.max(1,Math.min(progress.level,n));puzzle=P.puzzleAt(n);path=[];used={};undos=0;hints=0;solved=false;hintEdge=-1;hintStars=[];
 $("pzEyebrow").textContent=(puzzle.wild?"Wild sky":"Pictures")+" · Puzzle "+n;$("pzTitle").textContent=puzzle.title;
 $("pzPrev").disabled=n<=1;$("pzNext").disabled=n>=progress.level;$("puzzleWin").hidden=true;$("puzzleWin").classList.remove("graded");$("pzBoard").classList.remove("solved","stuck");
 var best=progress.stars[n];setTip(puzzle.tip||(best?"Your best here is "+best+(best===1?" star":" stars")+". Draw it without undoing for 3.":"Touch any star to begin, then follow the lines."));renderTotal();dust();draw();
 if(host.track)host.track("level_start",{level:P.LEVEL_BASE+n,mode:"puzzle"})}
function setTip(t){$("pzTip").textContent=t}
function renderTotal(){var t=0;Object.keys(progress.stars).forEach(function(k){t+=progress.stars[k]});$("pzTotal").textContent="★ "+t;$("pzTotal").setAttribute("aria-label",t+" puzzle stars")}
function current(){return path.length?path[path.length-1].at:-1}
/* Lines (dim until drawn, then lit) and stars (the current one rings; hints pulse). */
/* A faint dusting of background stars, different for each puzzle. */
function dust(){var g=$("pzDust"),seed=puzzle.number*97+13;g.innerHTML="";function r(){seed=(seed*9301+49297)%233280;return seed/233280}for(var i=0;i<60;i++)el("circle",{cx:(r()*360).toFixed(1),cy:(r()*360).toFixed(1),r:(.4+r()*1.1).toFixed(2),class:"pz-dust",style:"opacity:"+(.15+r()*.5).toFixed(2)},g)}
function draw(){var lines=$("pzLines"),stars=$("pzStars");lines.innerHTML="";stars.innerHTML="";var at=current();
 puzzle.edges.forEach(function(e,i){var a=puzzle.nodes[e[0]],b=puzzle.nodes[e[1]],on=!!used[i];el("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:"pz-line"+(on?" lit":"")+(i===hintEdge?" hinted":"")},lines)});
 var d=P.degrees(puzzle);
 puzzle.nodes.forEach(function(p,i){var left=0;puzzle.edges.forEach(function(e,k){if(!used[k]&&(e[0]===i||e[1]===i))left++});var g=el("g",{class:"pz-star"+(i===at?" current":"")+(hintStars.indexOf(i)>=0?" hinted":"")+(left?"":" spent"),tabindex:"0",role:"button","aria-label":"Star "+(i+1)+", "+left+" of "+d[i]+" lines left"+(i===at?", you are here":""),"data-star":i},stars);
  el("circle",{cx:p[0],cy:p[1],r:24,class:"pz-hit"},g);if(i===at)el("circle",{cx:p[0],cy:p[1],r:15,class:"pz-ring"},g);el("circle",{cx:p[0],cy:p[1],r:8.5,class:"pz-core"},g);
  g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();tapStar(i,true)}})});
 $("pzUndo").disabled=!path.length||solved;$("pzRestart").disabled=!path.length||solved;$("pzHint").disabled=solved}
/* The star nearest a pointer, if it is within reach (24 board units, a little more on small screens). */
function starAt(e){var m=svg.getScreenCTM();if(!m)return -1;var q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()),reach=Math.max(24,30/Math.hypot(m.a,m.b)),best=-1,bd=Infinity;puzzle.nodes.forEach(function(p,i){var dd=Math.hypot(p[0]-q.x,p[1]-q.y);if(dd<reach&&dd<bd){bd=dd;best=i}});return best}
function edgeBetween(a,b){for(var i=0;i<puzzle.edges.length;i++){var e=puzzle.edges[i];if(!used[i]&&((e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a)))return i}return -1}
function down(e){if(solved)return;var i=starAt(e);if(i<0)return;e.preventDefault();svg.setPointerCapture&&svg.setPointerCapture(e.pointerId);dragging=tapStar(i)}
function move(e){if(!dragging||solved)return;var i=starAt(e);if(i>=0&&i!==current())step(i)}
function up(){dragging=false}
/* A tap (or Enter) on a star: starts the path there, continues from it, or moves along a line to it. Returns true
   when the finger may keep drawing. */
function tapStar(i,keyboard){if(solved)return false;var at=current();
 if(at<0){path.push({at:i,edge:-1});hintStars=[];afterMove();return true}
 if(i===at){if(keyboard)setTip("Now choose a star joined to this one by a line you haven't drawn.");return true}
 if(edgeBetween(at,i)>=0){step(i);return true}
 setTip("Keep going from the glowing star.");return false}
function step(i){var k=edgeBetween(current(),i);if(k<0)return;used[k]=1;path.push({at:i,edge:k});hintEdge=-1;hintStars=[];if(navigator.vibrate)try{navigator.vibrate(6)}catch(err){}afterMove()}
/* After each move: solved, stuck (no way to finish from here), or keep going. */
function afterMove(){var left=puzzle.edges.length-Object.keys(used).length,at=current(),board=$("pzBoard");board.classList.remove("stuck");draw();
 if(!left){win();return}
 if(!P.canFinish(puzzle,at,used)){board.classList.add("stuck");setTip(P.nextLine(puzzle,at,used)<0&&!puzzle.edges.some(function(e,k){return !used[k]&&(e[0]===at||e[1]===at)})?"Stuck! No lines left from this star. Undo or start over.":"Uh oh, this path can't be finished from here now. Undo and try another way.");return}
 setTip(left+(left===1?" line":" lines")+" to go.")}
function undo(){if(!path.length||solved)return;var last=path.pop();if(last.edge>=0)delete used[last.edge];undos++;hintEdge=-1;afterMoveQuiet()}
function restart(){if(!path.length||solved)return;path=[];used={};undos++;hintEdge=-1;hintStars=[];afterMoveQuiet()}
function afterMoveQuiet(){$("pzBoard").classList.remove("stuck");draw();var at=current();if(at>=0&&!P.canFinish(puzzle,at,used)){$("pzBoard").classList.add("stuck");setTip("Still stuck here. Undo again.")}else setTip(path.length?"Pick it up from the glowing star.":"Touch any star to begin.")}
/* A hint: where to start, or the next good line. Each hint lowers the best grade. */
function hint(){if(solved)return;var at=current();
 if(at>=0&&!P.canFinish(puzzle,at,used)){setTip("Undo first: this path can't be finished from here.");return}
 hints++;if(at<0){hintStars=P.startStars(puzzle);setTip(hintStars.length===puzzle.nodes.length?"Every star has an even number of lines: start anywhere!":"Start on a glowing star: it has an odd number of lines.");draw();return}
 hintEdge=P.nextLine(puzzle,at,used);setTip("Try the glowing line next.");draw()}
function win(){solved=true;$("pzBoard").classList.add("solved");var n=puzzle.number,stars=P.gradePuzzle({undos:undos,hints:hints}),best=progress.stars[n]||0,gain=Math.max(0,stars-best);
 if(gain)progress.stars[n]=stars;if(n>=progress.level)progress.level=n+1;host.state.puzzles=progress;host.save();renderTotal();draw();
 var card=$("puzzleWin"),g=$("pzGrade");card.hidden=false;card.classList.add("graded");g.setAttribute("aria-label",stars+" of 3 stars");Array.prototype.forEach.call(g.children,function(i,k){i.classList.remove("on");void i.offsetWidth;i.classList.toggle("on",k<stars)});
 $("pzWinTitle").textContent=puzzle.wild?"You drew "+puzzle.title+"!":puzzle.title+" shines!";
 $("pzWinTip").textContent=stars===3?"All 3 stars: no undos, no hints!":hints?"Solve it without hints for more stars.":"Solve it without undoing for 3 stars.";
 setTip("Solved! Every line is lit.");$("pzNext").disabled=false;paintArt($("pzArt"),puzzle);
 if(host.track)host.track("level_complete",{level:P.LEVEL_BASE+n,mode:"puzzle",how:"stars"+stars,stars:stars,newStars:gain,moves:path.length-1});
 setTimeout(function(){card.scrollIntoView({block:"nearest",behavior:document.documentElement.classList.contains("pref-reduced-motion")?"auto":"smooth"})},400)}

/* The solved picture. Painted art (P.PAINTED) shows as an image; otherwise it is painted here on a canvas at up to 3x:
   a nebula in the palette's colours, a dusting of background stars, the picture's soft layers with glow and a rim of
   light, then the constellation's lines and stars with diffraction spikes. */
function paintArt(box,p){box.innerHTML="";if(P.PAINTED.indexOf(p.id)>=0){var img=new Image();img.alt=p.title;img.src="/images/starlight/constellations/"+p.id+".webp";box.appendChild(img);return}
 var c=document.createElement("canvas"),size=Math.round(Math.min(560,box.clientWidth||320)),dpr=Math.min(3,window.devicePixelRatio||1);c.width=size*dpr;c.height=size*dpr;c.style.width=size+"px";c.style.height=size+"px";c.setAttribute("role","img");c.setAttribute("aria-label",p.title+", drawn in stars");box.appendChild(c);
 var x=c.getContext("2d"),k=size*dpr/360,css=getComputedStyle(document.documentElement),trace=(css.getPropertyValue("--trace")||"#72d7f2").trim(),accent=(css.getPropertyValue("--accent")||"#a7bdf7").trim(),bg=(css.getPropertyValue("--bg")||"#080f20").trim(),rand=(function(s){return function(){s=(s*9301+49297)%233280;return s/233280}})(p.number*131+7);
 x.scale(k,k);var sky=x.createLinearGradient(0,0,360,360);sky.addColorStop(0,bg);sky.addColorStop(1,"#03060e");x.fillStyle=sky;x.fillRect(0,0,360,360);
 x.globalCompositeOperation="lighter";[[trace,.2],[accent,.18],["#ff9fc6",.1],[trace,.12]].forEach(function(n){var cx=40+rand()*280,cy=40+rand()*280,r=110+rand()*120,g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,hexA(n[0],n[1]));g.addColorStop(1,hexA(n[0],0));x.fillStyle=g;x.fillRect(0,0,360,360)});
 for(var i=0;i<1400;i++){x.fillStyle="rgba(255,255,255,"+(rand()*.035).toFixed(3)+")";x.fillRect(rand()*360,rand()*360,.6,.6)}
 for(i=0;i<90;i++){var sx=rand()*360,sy=rand()*360,sr=.3+rand()*1.1;x.fillStyle="rgba(220,232,255,"+(.25+rand()*.6).toFixed(2)+")";x.beginPath();x.arc(sx,sy,sr,0,7);x.fill()}
 x.globalCompositeOperation="source-over";
 (p.art||[]).forEach(function(layer){var path2=new Path2D(layer.d);x.save();x.shadowColor=hexA(layer.fill||layer.stroke||trace,.85);x.shadowBlur=26;
  if(layer.fill){var b=bounds(layer.d),g=x.createRadialGradient(b.cx-b.r*.35,b.cy-b.r*.45,b.r*.1,b.cx,b.cy,b.r*1.2);g.addColorStop(0,mix(layer.fill,"#ffffff",.45));g.addColorStop(.55,layer.fill);g.addColorStop(1,mix(layer.fill,"#000000",.45));x.globalAlpha=.62;x.fillStyle=g;x.fill(path2);x.shadowBlur=0;x.globalAlpha=.5;x.lineWidth=1.6;x.strokeStyle=mix(layer.fill,"#ffffff",.6);x.stroke(path2)}
  else{x.globalAlpha=.7;x.lineCap="round";x.lineJoin="round";x.lineWidth=layer.width||6;x.strokeStyle=layer.stroke;x.stroke(path2)}x.restore()});
 x.lineCap="round";[[10,.18],[5,.35],[2,1]].forEach(function(w,j){x.save();x.shadowColor=trace;x.shadowBlur=j<2?18:6;x.lineWidth=w[0];x.strokeStyle=j<2?hexA(trace,w[1]):"#f4f8ff";p.edges.forEach(function(e){var a=p.nodes[e[0]],b=p.nodes[e[1]];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()});x.restore()});
 p.nodes.forEach(function(n){var g=x.createRadialGradient(n[0],n[1],0,n[0],n[1],16);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.25,hexA(trace,.9));g.addColorStop(1,hexA(trace,0));x.fillStyle=g;x.beginPath();x.arc(n[0],n[1],16,0,7);x.fill();
  x.strokeStyle="rgba(255,255,255,.75)";x.lineWidth=.8;x.beginPath();x.moveTo(n[0]-13,n[1]);x.lineTo(n[0]+13,n[1]);x.moveTo(n[0],n[1]-13);x.lineTo(n[0],n[1]+13);x.stroke();x.fillStyle="#fff";x.beginPath();x.arc(n[0],n[1],2.6,0,7);x.fill()});
 var v=x.createRadialGradient(180,180,140,180,180,260);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.55)");x.fillStyle=v;x.fillRect(0,0,360,360)}
// Colour helpers for the painter: #rrggbb with alpha, a blend of two colours, and the rough box of an art path.
function rgb(h){h=(h||"#ffffff").replace("#","");if(h.length===3)h=h.replace(/./g,"$&$&");var n=parseInt(h.slice(0,6),16);return [n>>16&255,n>>8&255,n&255]}
function hexA(h,a){var c=rgb(h);return "rgba("+c[0]+","+c[1]+","+c[2]+","+a+")"}
function mix(a,b,t){var p=rgb(a),q=rgb(b);return "rgb("+p.map(function(v,i){return Math.round(v+(q[i]-v)*t)}).join(",")+")"}
function bounds(d){var xs=[],ys=[];d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g,function(m,a,b){xs.push(+a);ys.push(+b);return m});var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys);return {cx:(x0+x1)/2,cy:(y0+y1)/2,r:Math.max(20,Math.max(x1-x0,y1-y0)/2)}}

var CSS='.pz-screen{position:fixed;inset:0;z-index:60;overflow:auto;background:radial-gradient(ellipse at 50% 0%,var(--bg2,#101b32),var(--bg,#080f20) 70%);color:#eef3ff;font-family:inherit;-webkit-overflow-scrolling:touch}.pz-screen[hidden]{display:none}html.pz-open body{overflow:hidden}'+
 '.pz-head{display:flex;align-items:center;gap:10px;justify-content:space-between;max-width:640px;margin:0 auto;padding:14px 16px 4px}.pz-brand{font-size:17px}.pz-total{color:#ffc45a;font-weight:800;text-shadow:0 0 8px #ffbf5a88;min-width:52px;text-align:right}'+
 '.pz-main{max-width:640px;margin:0 auto;padding:6px 16px 40px;text-align:center}.pz-nav{display:flex;align-items:center;justify-content:center;gap:12px}.pz-eyebrow{color:var(--accent);font-size:11px;font-weight:850;letter-spacing:1.6px;text-transform:uppercase}.pz-title{margin:4px 0 0;font-size:clamp(22px,6vw,30px)}'+
 '.pz-arrow{width:38px;height:38px;border-radius:50%;border:1px solid #ffffff24;background:#ffffff0c;color:#eef3ff;font-size:22px;line-height:1}.pz-arrow:disabled{opacity:.25}'+
 '.pz-tip{min-height:38px;margin:8px auto 10px;max-width:420px;color:#c9d6ee;font-size:14px;font-weight:650}'+
 '.pz-board{position:relative;width:min(100%,560px);margin:0 auto;border-radius:22px;border:1px solid color-mix(in srgb,var(--trace) 25%,#ffffff17);background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--trace) 10%,transparent),transparent 55%),linear-gradient(145deg,#0e192b,#0a1222 70%);box-shadow:0 24px 60px #0008,inset 0 1px #ffffff0a;touch-action:none;user-select:none;-webkit-user-select:none;transition:box-shadow .4s}'+
 '.pz-board svg{display:block;width:100%;height:auto;aspect-ratio:1;touch-action:none}.pz-board.stuck{box-shadow:0 0 0 2px #ff9b7a99,0 24px 60px #0008}.pz-board.solved{box-shadow:0 0 0 2px color-mix(in srgb,var(--trace) 60%,transparent),0 0 40px color-mix(in srgb,var(--trace) 35%,transparent)}'+
 '.pz-line{stroke:#c9dcff;stroke-opacity:.22;stroke-width:4;stroke-linecap:round;stroke-dasharray:1 9}.pz-line.lit{stroke:var(--trace);stroke-opacity:1;stroke-width:6;stroke-dasharray:none;filter:drop-shadow(0 0 4px var(--trace)) drop-shadow(0 0 10px var(--accent))}.pz-line.hinted{stroke:#ffd27a;stroke-opacity:.95;stroke-dasharray:none;stroke-width:6;animation:pzPulse 1s ease-in-out infinite}'+
 '.pz-dust{fill:#dfe9ff}.pz-star{cursor:pointer;outline:none}.pz-hit{fill:transparent}.pz-core{fill:#eaf2ff;filter:drop-shadow(0 0 6px var(--trace))}.pz-star.spent .pz-core{fill:var(--trace)}.pz-ring{fill:none;stroke:var(--trace);stroke-width:3;animation:pzPulse 1.4s ease-in-out infinite}'+
 '.pz-star.hinted .pz-core{fill:#ffd27a;filter:drop-shadow(0 0 10px #ffd27a);animation:pzPulse 1s ease-in-out infinite}.pz-star:focus-visible .pz-hit{stroke:#fff;stroke-width:2;fill:#ffffff14}'+
 '@keyframes pzPulse{50%{opacity:.45}}html.pref-reduced-motion:not(.motion-override) .pz-screen *,html[data-portfolio-motion=reduce] .pz-screen *{animation:none!important}'+
 '.pz-controls{display:flex;gap:8px;justify-content:center;margin:12px 0 4px;flex-wrap:wrap}.pz-btn{padding:10px 15px;border-radius:999px;border:1px solid #ffffff24;background:#ffffff0d;color:#eef3ff;font:inherit;font-size:13px;font-weight:750;cursor:pointer}.pz-btn:disabled{opacity:.35;cursor:default}'+
 '.pz-primary{border-color:color-mix(in srgb,var(--trace) 45%,transparent);background:linear-gradient(135deg,color-mix(in srgb,var(--trace) 28%,#111a2c),color-mix(in srgb,var(--accent) 15%,#111a2c));box-shadow:0 8px 26px color-mix(in srgb,var(--trace) 30%,transparent);padding:12px 22px}'+
 '.pz-win{margin:16px auto 0;max-width:460px;padding:14px;border-radius:20px;border:1px solid color-mix(in srgb,var(--trace) 30%,#ffffff17);background:color-mix(in srgb,var(--trace) 7%,#0f1829)}.pz-win[hidden]{display:none}.pz-win h3{margin:8px 0 2px;font-size:19px}.pz-win p{margin:0 0 12px;color:#c9d6ee;font-size:13px;font-weight:650}'+
 '.pz-art{display:flex;justify-content:center}.pz-art canvas,.pz-art img{display:block;width:100%;max-width:420px;height:auto;aspect-ratio:1;border-radius:16px;box-shadow:0 14px 40px #0009}.pz-grade{position:static;transform:none;display:flex;margin:12px 0 0}.pz-rule{margin:18px auto 0;max-width:420px;color:var(--muted,#a7b5ca);font-size:12px}';

window.StarlightPuzzleUI={open:open,close:close,show:show};
})();
