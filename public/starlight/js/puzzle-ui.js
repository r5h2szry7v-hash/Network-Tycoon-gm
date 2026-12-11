// Star Puzzles screen for Starlight Tracer (rules and puzzles in js/puzzles.js). Loaded the first time Star Puzzles
// opens. The page passes in window.StarlightPuzzleHost: {state, save(), track(event, params)}.
(function(){
"use strict";
var P=window.StarlightPuzzles,host=window.StarlightPuzzleHost,NS="http://www.w3.org/2000/svg";
var screen=null,svg=null,progress=null,puzzle=null,path=[],used={},undos=0,hints=0,dragging=false,solved=false,hintEdge=-1,hintStars=[];
var live=null,finger=null,shown=null,fill=0,fillK=-1,fresh=null,raf=0,lastTime=0;
function el(tag,attrs,parent){var e=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,attrs[k])});if(parent)parent.appendChild(e);return e}
function $(id){return document.getElementById(id)}

/* The screen: header, the board, Undo / Start over / Hint, and the finish card with the picture. */
function build(){
 var css=document.createElement("style");css.textContent=CSS;document.head.appendChild(css);
 screen=document.createElement("section");screen.className="pz-screen";screen.id="puzzleScreen";screen.setAttribute("role","dialog");screen.setAttribute("aria-modal","true");screen.setAttribute("aria-labelledby","pzTitle");
 screen.innerHTML='<header class="pz-head"><button class="pz-btn" id="pzBack" type="button"><span aria-hidden="true">←</span> Tracing</button><b class="pz-brand">Star Puzzles</b><span class="pz-total" id="pzTotal" role="img"></span></header>'+
  '<main class="pz-main"><div class="pz-nav"><button class="pz-arrow" id="pzPrev" type="button" aria-label="Previous puzzle">‹</button><div><div class="pz-eyebrow" id="pzEyebrow"></div><h2 class="pz-title" id="pzTitle"></h2></div><button class="pz-arrow" id="pzNext" type="button" aria-label="Next puzzle">›</button></div>'+
  '<p class="pz-tip" id="pzTip" role="status" aria-live="polite"></p>'+
  '<div class="pz-board" id="pzBoard"><svg viewBox="0 0 360 360" id="pzSvg" role="group" aria-label="Constellation puzzle"><g id="pzDust" aria-hidden="true"></g><g id="pzLines"></g><g id="pzLive" aria-hidden="true"></g><g id="pzStars"></g></svg></div>'+
  '<div class="pz-controls"><button class="pz-btn" id="pzUndo" type="button">↶ Undo</button><button class="pz-btn" id="pzRestart" type="button">↺ Start over</button><button class="pz-btn" id="pzHint" type="button">✦ Hint</button></div>'+
  '<div class="pz-win" id="puzzleWin" aria-live="polite" hidden><div class="pz-art" id="pzArt"></div><div class="grade pz-grade" id="pzGrade" role="img"><i></i><i></i><i></i></div><h3 id="pzWinTitle"></h3><p id="pzWinTip"></p><button class="pz-btn pz-primary" id="pzNextBtn" type="button">Next puzzle <span aria-hidden="true">→</span></button></div>'+
  '<p class="pz-rule">Draw every line in one path, star to star. You can lift your finger, but you can never go over a line twice.</p></main>';
 document.body.appendChild(screen);svg=$("pzSvg");buildLive();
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
 puzzle.edges.forEach(function(e,i){var a=puzzle.nodes[e[0]],b=puzzle.nodes[e[1]],on=!!used[i];if(on&&fresh&&fresh.k===i&&e[0]!==fresh.a){var t=a;a=b;b=t}var ln=el("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:"pz-line"+(on?" lit":"")+(i===hintEdge?" hinted":"")},lines);if(on&&fresh&&fresh.k===i)growLine(ln,a,b,fresh.from)});
 var d=P.degrees(puzzle);
 puzzle.nodes.forEach(function(p,i){var left=0;puzzle.edges.forEach(function(e,k){if(!used[k]&&(e[0]===i||e[1]===i))left++});var g=el("g",{class:"pz-star"+(i===at?" current":"")+(hintStars.indexOf(i)>=0?" hinted":"")+(left?"":" spent"),tabindex:"0",role:"button","aria-label":"Star "+(i+1)+", "+left+" of "+d[i]+" lines left"+(i===at?", you are here":""),"data-star":i},stars);
  el("circle",{cx:p[0],cy:p[1],r:24,class:"pz-hit"},g);if(i===at)el("circle",{cx:p[0],cy:p[1],r:15,class:"pz-ring"},g);el("circle",{cx:p[0],cy:p[1],r:8.5,class:"pz-core"},g);
  g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();tapStar(i,true)}})});
 $("pzUndo").disabled=!path.length||solved;$("pzRestart").disabled=!path.length||solved;$("pzHint").disabled=solved}
/* A pointer's position in board units (the board is 360 x 360). */
function boardPoint(e){var m=svg.getScreenCTM();if(!m)return null;var q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return {x:q.x,y:q.y,reach:Math.max(24,30/Math.hypot(m.a,m.b))}}
/* The star nearest a board point, if it is within reach (24 board units, a little more on small screens). */
function starNear(q){var best=-1,bd=Infinity;puzzle.nodes.forEach(function(p,i){var dd=Math.hypot(p[0]-q.x,p[1]-q.y);if(dd<q.reach&&dd<bd){bd=dd;best=i}});return best}
function starAt(e){var q=boardPoint(e);return q?starNear(q):-1}
function edgeBetween(a,b){for(var i=0;i<puzzle.edges.length;i++){var e=puzzle.edges[i];if(!used[i]&&((e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a)))return i}return -1}
/* The open line from the current star that a point is following: {k, to, t (0-1 along it), d (distance off it)}. */
function guide(q){var at=current();if(at<0||!q)return null;var a=puzzle.nodes[at],best=null;
 puzzle.edges.forEach(function(e,k){if(used[k]||(e[0]!==at&&e[1]!==at))return;var to=e[0]===at?e[1]:e[0],b=puzzle.nodes[to],vx=b[0]-a[0],vy=b[1]-a[1],L2=vx*vx+vy*vy,t=Math.max(0,Math.min(1,((q.x-a[0])*vx+(q.y-a[1])*vy)/L2)),d=Math.hypot(a[0]+vx*t-q.x,a[1]+vy*t-q.y);
  if(t>.02&&d<Math.max(30,q.reach*1.25)&&(!best||d<best.d))best={k:k,to:to,t:t,d:d}});return best}
/* A press: on a star it starts or continues the path; anywhere else it picks the path up again from the glowing star. */
function down(e){if(solved)return;var i=starAt(e);if(i<0&&!path.length)return;e.preventDefault();svg.setPointerCapture&&svg.setPointerCapture(e.pointerId);
 dragging=i<0?true:tapStar(i);if(dragging){finger=boardPoint(e);shown=null;wake()}}
/* A drag: every in-between pointer sample is checked, so a fast swipe can't skip a star, then the line follows the finger. */
function move(e){if(!dragging||solved)return;var list=e.getCoalescedEvents&&e.getCoalescedEvents();if(!list||!list.length)list=[e];
 list.forEach(function(ev){var q=boardPoint(ev);if(!q)return;var from=finger||q,n=Math.max(1,Math.ceil(Math.hypot(q.x-from.x,q.y-from.y)/6));
  for(var s=1;s<=n&&!solved;s++){var p={x:from.x+(q.x-from.x)*s/n,y:from.y+(q.y-from.y)*s/n,reach:q.reach},i=starNear(p),g;
   if(i>=0&&i!==current()&&edgeBetween(current(),i)>=0)step(i);else if((g=guide(p))&&g.t>=.9&&g.d<q.reach)step(g.to)}
  finger=q});wake()}
function up(){dragging=false;wake()}

/* The live line: a glowing line that grows along the line being drawn, a faint tether to the finger and a bright
   head. It eases toward the finger each frame (no easing with reduced motion). */
function buildLive(){var g=$("pzLive");live={fill:el("line",{class:"pz-line lit pz-fill"},g),tether:el("line",{class:"pz-tether"},g),head:el("circle",{r:7,class:"pz-head"},g),halo:el("circle",{r:16,class:"pz-halo"},g)}}
function calm(){return document.documentElement.matches("html.pref-reduced-motion:not(.motion-override),html[data-portfolio-motion=reduce]")}
function wake(){if(!raf)raf=requestAnimationFrame(frame)}
function setLine(l,a,b){l.setAttribute("x1",a[0]);l.setAttribute("y1",a[1]);l.setAttribute("x2",b[0]);l.setAttribute("y2",b[1])}
function frame(now){raf=0;var dt=lastTime?Math.min(64,now-lastTime):16;lastTime=now;var at=current(),on=dragging&&!solved&&at>=0&&finger;
 $("pzLive").classList.toggle("on",!!on);if(!on){fill=0;shown=null;lastTime=0;return}
 var k=calm()?1:1-Math.exp(-dt/34);if(!shown)shown={x:puzzle.nodes[at][0],y:puzzle.nodes[at][1]};shown={x:shown.x+(finger.x-shown.x)*k,y:shown.y+(finger.y-shown.y)*k,reach:finger.reach};
 var a=puzzle.nodes[at],g=guide(shown),end=a;
 if(g){var b=puzzle.nodes[g.to];if(g.k!==fillK){fill=0;fillK=g.k}fill+=(g.t-fill)*(calm()?1:Math.min(1,k*1.6));end=[a[0]+(b[0]-a[0])*fill,a[1]+(b[1]-a[1])*fill];live.fill.style.opacity=1}else{fill=0;live.fill.style.opacity=0}
 setLine(live.fill,a,end);setLine(live.tether,end,[shown.x,shown.y]);live.tether.classList.toggle("loose",!g);
 [live.head,live.halo].forEach(function(c){c.setAttribute("cx",shown.x);c.setAttribute("cy",shown.y)});live.head.classList.toggle("loose",!g);
 if(Math.hypot(finger.x-shown.x,finger.y-shown.y)>.2||(g&&Math.abs(g.t-fill)>.002))wake()}
/* A just-finished line sweeps the rest of the way to its star; the star it reaches flashes. */
function growLine(ln,a,b,from){var len=Math.hypot(b[0]-a[0],b[1]-a[1]);ln.setAttribute("x1",a[0]);ln.setAttribute("y1",a[1]);ln.setAttribute("x2",b[0]);ln.setAttribute("y2",b[1]);if(calm()||!ln.animate)return;
 ln.style.strokeDasharray=len+" "+len;var an=ln.animate([{strokeDashoffset:len*(1-from)},{strokeDashoffset:0}],{duration:Math.max(90,260*(1-from)),easing:"cubic-bezier(.2,.8,.3,1)"});an.onfinish=function(){ln.style.strokeDasharray=""}}
function burst(i){if(calm())return;var p=puzzle.nodes[i],c=el("circle",{cx:p[0],cy:p[1],r:10,class:"pz-burst"},$("pzLive").parentNode);setTimeout(function(){c.remove()},650)}

/* A tap (or Enter) on a star: starts the path there, continues from it, or moves along a line to it. Returns true
   when the finger may keep drawing. */
function tapStar(i,keyboard){if(solved)return false;var at=current();
 if(at<0){path.push({at:i,edge:-1});hintStars=[];afterMove();return true}
 if(i===at){if(keyboard)setTip("Now choose a star joined to this one by a line you haven't drawn.");return true}
 if(edgeBetween(at,i)>=0){step(i);return true}
 setTip("Keep going from the glowing star.");return false}
function step(i){var from=current(),k=edgeBetween(from,i);if(k<0)return;used[k]=1;fresh={k:k,a:from,from:dragging&&fillK===k?Math.min(.95,fill):0};fill=0;fillK=-1;shown=finger&&dragging?shown:null;path.push({at:i,edge:k});burst(i);hintEdge=-1;hintStars=[];if(navigator.vibrate)try{navigator.vibrate(6)}catch(err){}afterMove()}
/* After each move: solved, stuck (no way to finish from here), or keep going. */
function afterMove(){var left=puzzle.edges.length-Object.keys(used).length,at=current(),board=$("pzBoard");board.classList.remove("stuck");draw();fresh=null;wake();
 if(!left){win();return}
 if(!P.canFinish(puzzle,at,used)){board.classList.add("stuck");setTip(P.nextLine(puzzle,at,used)<0&&!puzzle.edges.some(function(e,k){return !used[k]&&(e[0]===at||e[1]===at)})?"Stuck! No lines left from this star. Undo or start over.":"Uh oh, this path can't be finished from here now. Undo and try another way.");return}
 setTip(left+(left===1?" line":" lines")+" to go.")}
function undo(){if(!path.length||solved)return;var last=path.pop();if(last.edge>=0)delete used[last.edge];undos++;hintEdge=-1;afterMoveQuiet()}
function restart(){if(!path.length||solved)return;path=[];used={};undos++;hintEdge=-1;hintStars=[];afterMoveQuiet()}
function afterMoveQuiet(){fresh=null;fill=0;$("pzBoard").classList.remove("stuck");draw();wake();var at=current();if(at>=0&&!P.canFinish(puzzle,at,used)){$("pzBoard").classList.add("stuck");setTip("Still stuck here. Undo again.")}else setTip(path.length?"Pick it up from the glowing star.":"Touch any star to begin.")}
/* A hint: where to start, or the next good line. Each hint lowers the best grade. */
function hint(){if(solved)return;var at=current();
 if(at>=0&&!P.canFinish(puzzle,at,used)){setTip("Undo first: this path can't be finished from here.");return}
 hints++;if(at<0){hintStars=P.startStars(puzzle);setTip(hintStars.length===puzzle.nodes.length?"Every star has an even number of lines: start anywhere!":"Start on a glowing star: it has an odd number of lines.");draw();return}
 hintEdge=P.nextLine(puzzle,at,used);setTip("Try the glowing line next.");draw()}
function win(){solved=true;dragging=false;wake();$("pzBoard").classList.add("solved");var n=puzzle.number,stars=P.gradePuzzle({undos:undos,hints:hints}),best=progress.stars[n]||0,gain=Math.max(0,stars-best);
 if(gain)progress.stars[n]=stars;if(n>=progress.level)progress.level=n+1;host.state.puzzles=progress;host.save();renderTotal();draw();
 var card=$("puzzleWin"),g=$("pzGrade");card.hidden=false;card.classList.add("graded");g.setAttribute("aria-label",stars+" of 3 stars");Array.prototype.forEach.call(g.children,function(i,k){i.classList.remove("on");void i.offsetWidth;i.classList.toggle("on",k<stars)});
 $("pzWinTitle").textContent=puzzle.wild?"You drew "+puzzle.title+"!":puzzle.title+" shines!";
 $("pzWinTip").textContent=stars===3?"All 3 stars: no undos, no hints!":hints?"Solve it without hints for more stars.":"Solve it without undoing for 3 stars.";
 setTip("Solved! Every line is lit.");$("pzNext").disabled=false;paintArt($("pzArt"),puzzle);
 if(host.track)host.track("level_complete",{level:P.LEVEL_BASE+n,mode:"puzzle",how:"stars"+stars,stars:stars,newStars:gain,moves:path.length-1});
 setTimeout(function(){card.scrollIntoView({block:"nearest",behavior:document.documentElement.classList.contains("pref-reduced-motion")?"auto":"smooth"})},400)}

/* The solved picture: painted art (P.PAINTED) as an image, otherwise painted in code by js/star-painter.js. */
function paintArt(box,p){box.innerHTML="";if(P.PAINTED.indexOf(p.id)>=0){var img=new Image();img.alt=p.title;img.src="/images/starlight/constellations/"+p.id+".webp";box.appendChild(img);return}
 box.appendChild(window.StarPainter.scene(p,Math.round(Math.min(420,box.clientWidth||320)),p.number*131+7,p.title+", drawn in stars"))}

var CSS='.pz-screen{position:fixed;inset:0;z-index:60;overflow:auto;background:radial-gradient(ellipse at 50% 0%,var(--bg2,#101b32),var(--bg,#080f20) 70%);color:#eef3ff;font-family:inherit;-webkit-overflow-scrolling:touch}.pz-screen[hidden]{display:none}html.pz-open body{overflow:hidden}'+
 '.pz-head{display:flex;align-items:center;gap:10px;justify-content:space-between;max-width:640px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top,0px)) calc(16px + env(safe-area-inset-right,0px)) 4px calc(16px + env(safe-area-inset-left,0px))}.pz-brand{font-size:17px}.pz-total{color:#ffc45a;font-weight:800;text-shadow:0 0 8px #ffbf5a88;min-width:52px;text-align:right}'+
 '.pz-main{max-width:640px;margin:0 auto;padding:6px calc(16px + env(safe-area-inset-right,0px)) calc(40px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px));text-align:center}.pz-nav{display:flex;align-items:center;justify-content:center;gap:12px}.pz-eyebrow{color:var(--accent);font-size:11px;font-weight:850;letter-spacing:1.6px;text-transform:uppercase}.pz-title{margin:4px 0 0;font-size:clamp(22px,6vw,30px)}'+
 '.pz-arrow{width:38px;height:38px;border-radius:50%;border:1px solid #ffffff24;background:#ffffff0c;color:#eef3ff;font-size:22px;line-height:1}.pz-arrow:disabled{opacity:.25}'+
 '.pz-tip{min-height:38px;margin:8px auto 10px;max-width:420px;color:#c9d6ee;font-size:14px;font-weight:650}'+
 '.pz-board{position:relative;width:min(100%,560px);margin:0 auto;border-radius:22px;border:1px solid color-mix(in srgb,var(--trace) 25%,#ffffff17);background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--trace) 10%,transparent),transparent 55%),linear-gradient(145deg,#0e192b,#0a1222 70%);box-shadow:0 24px 60px #0008,inset 0 1px #ffffff0a;touch-action:none;user-select:none;-webkit-user-select:none;transition:box-shadow .4s}'+
 '.pz-board svg{display:block;width:100%;height:auto;aspect-ratio:1;touch-action:none}.pz-board.stuck{box-shadow:0 0 0 2px #ff9b7a99,0 24px 60px #0008}.pz-board.solved{box-shadow:0 0 0 2px color-mix(in srgb,var(--trace) 60%,transparent),0 0 40px color-mix(in srgb,var(--trace) 35%,transparent)}'+
 '.pz-line{stroke:#c9dcff;stroke-opacity:.22;stroke-width:4;stroke-linecap:round;stroke-dasharray:1 9}.pz-line.lit{stroke:var(--trace);stroke-opacity:1;stroke-width:6;stroke-dasharray:none;filter:drop-shadow(0 0 4px var(--trace)) drop-shadow(0 0 10px var(--accent))}.pz-line.hinted{stroke:#ffd27a;stroke-opacity:.95;stroke-dasharray:none;stroke-width:6;animation:pzPulse 1s ease-in-out infinite}'+
 '.pz-dust{fill:#dfe9ff}.pz-star{cursor:pointer;outline:none}.pz-hit{fill:transparent}.pz-core{fill:#eaf2ff;filter:drop-shadow(0 0 6px var(--trace))}.pz-star.spent .pz-core{fill:var(--trace)}.pz-ring{fill:none;stroke:var(--trace);stroke-width:3;animation:pzPulse 1.4s ease-in-out infinite}'+
 '.pz-star.hinted .pz-core{fill:#ffd27a;filter:drop-shadow(0 0 10px #ffd27a);animation:pzPulse 1s ease-in-out infinite}.pz-star:focus-visible .pz-hit{stroke:#fff;stroke-width:2;fill:#ffffff14}'+
 '#pzLive{opacity:0;transition:opacity .18s}#pzLive.on{opacity:1}.pz-fill{transition:opacity .12s}.pz-tether{stroke:var(--trace);stroke-opacity:.45;stroke-width:3;stroke-linecap:round}.pz-tether.loose{stroke:#c9dcff;stroke-opacity:.35;stroke-dasharray:2 7}'+
 '.pz-head{fill:#fff;filter:drop-shadow(0 0 5px var(--trace)) drop-shadow(0 0 12px var(--accent))}.pz-head.loose{fill:#dfe9ff;opacity:.7}.pz-halo{fill:var(--trace);opacity:.16}'+
 '.pz-burst{fill:none;stroke:var(--trace);stroke-width:3;transform-box:fill-box;transform-origin:center;animation:pzBurst .6s ease-out forwards;pointer-events:none;filter:drop-shadow(0 0 6px var(--trace))}@keyframes pzBurst{from{transform:scale(.6);opacity:1}to{transform:scale(2.6);opacity:0}}'+
 '@keyframes pzPulse{50%{opacity:.45}}html.pref-reduced-motion:not(.motion-override) .pz-screen *,html[data-portfolio-motion=reduce] .pz-screen *{animation:none!important}html.pref-reduced-motion:not(.motion-override) .pz-burst,html[data-portfolio-motion=reduce] .pz-burst{display:none}'+
 '.pz-controls{display:flex;gap:8px;justify-content:center;margin:12px 0 4px;flex-wrap:wrap}.pz-btn{padding:10px 15px;border-radius:999px;border:1px solid #ffffff24;background:#ffffff0d;color:#eef3ff;font:inherit;font-size:13px;font-weight:750;cursor:pointer}.pz-btn:disabled{opacity:.35;cursor:default}'+
 '.pz-primary{border-color:color-mix(in srgb,var(--trace) 45%,transparent);background:linear-gradient(135deg,color-mix(in srgb,var(--trace) 28%,#111a2c),color-mix(in srgb,var(--accent) 15%,#111a2c));box-shadow:0 8px 26px color-mix(in srgb,var(--trace) 30%,transparent);padding:12px 22px}'+
 '.pz-win{margin:16px auto 0;max-width:460px;padding:14px;border-radius:20px;border:1px solid color-mix(in srgb,var(--trace) 30%,#ffffff17);background:color-mix(in srgb,var(--trace) 7%,#0f1829)}.pz-win[hidden]{display:none}.pz-win h3{margin:8px 0 2px;font-size:19px}.pz-win p{margin:0 0 12px;color:#c9d6ee;font-size:13px;font-weight:650}'+
 '.pz-art{display:flex;justify-content:center}.pz-art canvas,.pz-art img{display:block;width:100%;max-width:420px;height:auto;aspect-ratio:1;border-radius:16px;box-shadow:0 14px 40px #0009}.pz-grade{position:static;transform:none;display:flex;margin:12px 0 0}.pz-rule{margin:18px auto 0;max-width:420px;color:var(--muted,#a7b5ca);font-size:12px}';

window.StarlightPuzzleUI={open:open,close:close,show:show};
})();
