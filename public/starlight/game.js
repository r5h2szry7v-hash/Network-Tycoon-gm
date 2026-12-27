// Starlight Tracer: one-line star puzzles (Dec 2026 rebuild). Draw every star line once, in one path. Rules and solver
// are in rules.js, puzzles in levels.js (tools/starlight/build-levels.mjs). Smoothness first: the board is three canvases
// (still starfield, the picture, and the lines and stars, redrawn only when something changes) under one live canvas
// that a single requestAnimationFrame loop draws: the line to the finger (drawn from the latest pointer position in the
// same frame, never eased), springs, pops and sparkles. Glows are sprites made once; nothing blurs per frame; the loop
// sleeps when nothing moves. All motion is timed by the frame clock, so 60 Hz and 120 Hz look the same.
(function(){"use strict";
const R=window.StarlightRules,LV=window.StarlightLevels,SKY=window.StarlightSky,D=document,HTML=D.documentElement,$=id=>D.getElementById(id);
// Played from the Daily Puzzle Pack (/starlight/?pack=DATE, public/daily/native.js): one sky for the day from the pack's
// seed (sky.js daily, easy Monday to hardest Sunday), with its own save so the chapters and Your Sky are left alone.
const DAILY=window.NTDaily&&window.NTDaily.game==="starlight"?window.NTDaily:null,KEY=DAILY?DAILY.storage("starlightTracer"):"starlightTracer";
/* Painted art (brief: design/art/toon-repaint-batch12-starlight.md). Everything is drawn in code until its painting
   lands; then put the file under /images/starlight/ and list it here (nothing else changes):
   pictures: puzzle ids, constellations/<id>.webp (square, 1080 px, the picture lined up with its stars)
   chapters: chapter ids, sky/<chapter id>.webp (square night sky behind the board)
   sky: true for your-sky.webp (the Your Sky backdrop, 1080 x 3240)
   sprites: true for sprites.webp (1536 x 256: star, spent star, glow, swirl, spark, gold glint, 256 px each) */
const ART=Object.assign({pictures:["tent","kite","bow","fish","house","sailboat","envelope","star","paw","rocket","pooch","mack","bone","pooch-kite","doghouse","ball","teapot","fox","lantern","whale","feather","acorn","otter","bell","owl","swan","mitten","harp"],chapters:["first-light","bright-nebula","comet-trail","wormhole-way","deep-sky","starfall","wild-sky"],sky:true,sprites:true},window.StarlightArtTest||{});// StarlightArtTest: tests try paintings
const PUZ=LV.puzzles,IDS=PUZ.map(p=>p.id),CH=LV.chapters,HIT=26,NEAR_NO=18,LAST=PUZ.length;
// The Daily sky wears the chapter sky of its difficulty (Monday First Light to Sunday Starfall).
const TIERS=["Easy","Gentle","Steady","Tricky","Tough","Expert","Maximum"],DAILY_PUZ=DAILY&&(SKY.daily(DAILY.seed("sky"),DAILY.tier,LV.wild)||PUZ[Math.min(LAST-1,DAILY.tier*14)]),DAILY_CH=DAILY&&Object.assign({},CH[Math.min(CH.length-1,DAILY.tier)],{name:"Daily Pack",first:1,last:1});
// The level reported to analytics: 5000 + the puzzle number, or 5000 for the Daily sky.
const levelNo=()=>R.LEVEL_BASE+(DAILY?0:num);
// Wild Sky: puzzle 91 on, made on the device from its number (sky.js), the next one made ahead while the page is idle.
const WILD_CH={n:7,id:"wild-sky",name:"Wild Sky",twist:"all",first:LAST+1,last:Infinity},wildMade={};
function puzzleAt(n){if(DAILY)return DAILY_PUZ;if(n<=LAST)return PUZ[n-1];if(!wildMade[n])wildMade[n]=SKY.wild(n,LV.wild);return wildMade[n]}
function makeAhead(n){if(n>LAST&&!wildMade[n])(window.requestIdleCallback||setTimeout)(()=>puzzleAt(n))}
// Local dates for Wild Sky nights (three Wild Sky puzzles in one day; nights on days in a row make a run).
function dayKey(back){const d=new Date();d.setDate(d.getDate()-(back||0));return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function nightNow(){return R.nightView(state.sky.nights,dayKey(),dayKey(1))}
// The nights line: tonight's count, or the run once tonight is made.
function nightLine(v){const run=v.run>1?v.run+" nights in a row":v.run?"1 night so far":"";return v.done?"Wild night complete"+(run?" · "+run:"")+". Play on for fun, or come back tomorrow":"Tonight's Wild Sky: "+v.today+" of "+R.NIGHT_GOAL+(run?" · "+run:"")}
// The first Wild Sky puzzle not yet solved.
function wildNext(){let n=LAST+1;while(state.sky.best["wild-"+n])n++;return n}
const AUTO=!!navigator.webdriver;
// The game keeps its own sounds, so the shared win and miss cheers (juice.js) skip theirs. The shared win spotlight
// draws blurred rays over the whole screen every frame (too heavy for a phone at 120 Hz); Starlight lights its own win
// on its board canvas instead, and stages its own win burst there (auto off).
if(window.NTJuice){window.NTJuice.autoSound=false;window.NTJuice.auto=false;window.NTJuice.spotlight=()=>{};window.NTJuice.fly=(from,to,o={})=>{setTimeout(()=>o.onDone?.(),1200)}}

/* Save: localStorage "starlightTracer", repaired by rules.js loadSave (old tracing fields are kept as they are). */
let state;try{state=R.loadSave(JSON.parse(localStorage.getItem(KEY)||"null"))}catch(e){state=R.loadSave(null)}
const tracedBefore=R.tracedBefore(state);let firstVisit=false;try{firstVisit=!localStorage.getItem(KEY)}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
// The Daily Pack's own Motion choice wins in a pack game.
if(DAILY)HTML.setAttribute("data-portfolio-motion",DAILY.motion);
const reduced=()=>HTML.getAttribute("data-portfolio-motion")==="reduce";
const track=(e,p)=>{try{window.ntTrack&&window.ntTrack(e,p)}catch(err){}};

/* Puzzle state for the one on the board. */
let puzzle=null,num=1,st=null,undos=0,hints=0,solved=false,dragging=false,finger=null,last=null,noStar=-1,hintK=-1,hintK2=-1,hintStars=null,stuckAt=0,sentFail=false;
const board=$("board"),fxC=$("fx"),baseC=$("base"),artC=$("art"),bgC=$("bg"),fx=fxC.getContext("2d"),base=baseC.getContext("2d"),artX=artC.getContext("2d"),bgX=bgC.getContext("2d");
let S=330,k=1,dpr=1;// board size in CSS px, CSS px per board unit, device pixel ratio

/* Sprites: soft glows painted once per size into small canvases (radial gradients, never blur), then drawn with drawImage. */
const SPR={};
function sprite(r,stops){const px=Math.max(4,Math.ceil(r*k*dpr)),c=D.createElement("canvas");c.width=c.height=px*2;const x=c.getContext("2d"),g=x.createRadialGradient(px,px,0,px,px,px);stops.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,px*2,px*2);c.r=r;return c}
// The painted sprite sheet, when there is one: each 256 px cell is scaled once into the size the code sprite would have.
const SHEET=["core","spent","glow","swirl","spark","gold"];let sheet=null;
// A painting that finishes loading while a finger is on the board waits to be drawn until the finger lifts, so the
// redraw never lands in the middle of a drag.
const waiting=[];function calmly(fn){if(dragging)waiting.push(fn);else fn()}
if(ART.sprites){const img=new Image();img.src="/images/starlight/sprites.webp";(img.decode?img.decode():Promise.reject()).then(()=>calmly(()=>{sheet=img;makeSprites();drawBase();wake()})).catch(()=>{})}
function fromSheet(){if(!sheet)return;SHEET.forEach((name,i)=>{const old=SPR[name];if(!old)return;const c=D.createElement("canvas");c.width=old.width;c.height=old.height;c.getContext("2d").drawImage(sheet,i*256,0,256,256,0,0,c.width,c.height);c.r=old.r;SPR[name]=c})}
function makeSprites(){SPR.glow=sprite(30,[[0,"rgba(190,230,255,.85)"],[.25,"rgba(143,216,255,.45)"],[1,"rgba(143,216,255,0)"]]);SPR.core=sprite(9,[[0,"#ffffff"],[.55,"#f2f7ff"],[.8,"rgba(200,230,255,.9)"],[1,"rgba(200,230,255,0)"]]);
 SPR.spent=sprite(9,[[0,"#e6fbff"],[.5,"#8fd8ff"],[.85,"rgba(110,190,255,.7)"],[1,"rgba(110,190,255,0)"]]);SPR.gold=sprite(34,[[0,"rgba(255,236,170,.95)"],[.3,"rgba(255,210,122,.5)"],[1,"rgba(255,210,122,0)"]]);
 SPR.spark=sprite(7,[[0,"#ffffff"],[.3,"rgba(220,240,255,.9)"],[1,"rgba(143,216,255,0)"]]);SPR.head=sprite(18,[[0,"rgba(255,255,255,.95)"],[.3,"rgba(190,230,255,.6)"],[1,"rgba(143,216,255,0)"]]);SPR.swirl=swirl(28);SPR.dot=sprite(12,[[0,"#ffffff"],[.35,"rgba(255,240,200,.9)"],[1,"rgba(255,210,122,0)"]]);fromSheet()}
// The wormhole swirl: a soft violet disc with three spiral arms, painted once.
function swirl(r){const px=Math.ceil(r*k*dpr),c=D.createElement("canvas");c.width=c.height=px*2;const x=c.getContext("2d"),g=x.createRadialGradient(px,px,0,px,px,px);g.addColorStop(0,"rgba(40,10,80,.9)");g.addColorStop(.55,"rgba(150,100,255,.55)");g.addColorStop(1,"rgba(150,100,255,0)");x.fillStyle=g;x.fillRect(0,0,px*2,px*2);
 x.translate(px,px);x.lineCap="round";for(let a=0;a<3;a++){x.beginPath();for(let t=0;t<=1.001;t+=.05){const ang=a*2.094+t*4.2,rr=px*(.12+.72*t);x.lineTo(Math.cos(ang)*rr,Math.sin(ang)*rr)}x.strokeStyle="rgba(220,200,255,.85)";x.lineWidth=px*.09;x.stroke()}c.r=r;return c}
function blit(c,s,x,y,scale,alpha){const r=s.r*(scale||1);c.globalAlpha=alpha==null?1:alpha;c.drawImage(s,x-r,y-r,r*2,r*2);c.globalAlpha=1}

/* Sizing: each canvas holds S x dpr pixels and draws in board units (360 across). Runs once per resize. Canvases stop at
   2x: on a 3x phone that keeps each frame's pixel work small enough for a slowed CPU (measured in
   tests/starlight-smooth.test.mjs); the soft glow look hides the difference. */
function resize(){const w=board.clientWidth;if(!w)return;S=w;dpr=Math.min(2,window.devicePixelRatio||1);k=S/R.BOARD;[fxC,baseC,artC,bgC].forEach(c=>{const d=dpr;c.width=Math.round(S*d);c.height=Math.round(S*d);c.getContext("2d").setTransform(k*d,0,0,k*d,0,0)});makeSprites();drawBg();drawArt();drawBase();placeKeys();wake()}
new ResizeObserver(resize).observe(board);

/* The still starfield behind the board, different for each puzzle. */
// Each chapter's sky has its own colour (deep blue, nebula violet, comet teal, wormhole purple, deep-space indigo,
// starfall gold), or its painting once it lands.
const TINT={1:"#2a4aa8",2:"#6a3cc0",3:"#147a86",4:"#6b2fb0",5:"#2f3a9e",6:"#a8782a",7:"#5a3aa8"},skyImg={};
function chapterSky(ch){if(ART.chapters.indexOf(ch.id)<0)return null;if(!skyImg[ch.id]){const img=new Image();img.src="/images/starlight/sky/"+ch.id+".webp";skyImg[ch.id]=img;if(img.decode)img.decode().then(()=>calmly(()=>{if(chapterOf(num)===ch)drawBg()})).catch(()=>{})}const i=skyImg[ch.id];return i.complete&&i.naturalWidth?i:null}
// A painted sky fills the whole page behind the board, a different stretch of it for each puzzle; the board itself is clear.
function drawBg(){bgX.clearRect(0,0,360,360);const ch=chapterOf(num),img=chapterSky(ch),page=D.body;page.classList.toggle("painted-sky",!!img);
 if(img){page.style.setProperty("--sky-art",'url("'+img.src+'")');page.style.setProperty("--sky-at",num*37%101+"% 50%");return}
 const g=bgX.createRadialGradient(180,150,10,180,180,260);g.addColorStop(0,TINT[ch.n]+"88");g.addColorStop(1,TINT[ch.n]+"00");bgX.fillStyle=g;bgX.fillRect(0,0,360,360);
 const rand=R.seeded(num*97+13);for(let i=0;i<90;i++){const x=rand()*360,y=rand()*360,r=.35+rand()*1.1;bgX.globalAlpha=.15+rand()*.55;bgX.fillStyle=rand()<.2?"#ffe7a8":"#dfe9ff";bgX.beginPath();bgX.arc(x,y,r,0,7);bgX.fill()}bgX.globalAlpha=1}
/* The solved picture behind the lines: a painted image when one exists (decoded ahead), else the level's soft layers. */
const artImg={};
function loadArt(p){if(!p||ART.pictures.indexOf(p.pic||p.id)<0||artImg[p.id])return;const img=new Image();img.src="/images/starlight/constellations/"+(p.pic||p.id)+".webp";artImg[p.id]=img;if(img.decode)img.decode().then(()=>calmly(()=>{if(p===puzzle)drawArt()})).catch(()=>{})}
function drawArt(){artX.clearRect(0,0,360,360);if(!puzzle)return;const img=artImg[puzzle.id];if(img&&img.complete&&img.naturalWidth){artX.drawImage(img,0,0,360,360);return}
 (puzzle.art||[]).forEach(a=>{const p=new Path2D(a.d);artX.globalAlpha=.55;if(a.fill){artX.fillStyle=a.fill;artX.fill(p)}if(a.stroke){artX.strokeStyle=a.stroke;artX.lineWidth=a.width||4;artX.lineCap="round";artX.stroke(p)}});artX.globalAlpha=1}

/* The lines and stars: dim dotted lines still to draw, glowing lines already drawn, stars with a soft halo. Redrawn
   only when the puzzle changes (a step, undo, hint), never per frame. */
let springK=-1;
// One star line in its state: plain (blue when lit), bright (gold: dotted gold until both passes are drawn), comet
// (teal, with arrows pointing the one way it flows). u = times drawn.
function lineStyle(c,a,b,l,u){const lit=u>=l.need,w=l.need>1?1.45:1;c.lineCap="round";
 if(lit){const mid=l.need>1?"#ffd27a":l.dir?"#5fe3d0":"#8fd8ff";c.strokeStyle=l.need>1?"rgba(255,210,122,.24)":l.dir?"rgba(95,227,208,.22)":"rgba(143,216,255,.22)";c.lineWidth=12*w;seg(c,a,b);c.strokeStyle=mid;c.lineWidth=4.2*w;seg(c,a,b);c.strokeStyle="#ffffff";c.lineWidth=1.5*w;seg(c,a,b)}
 else if(l.need>1){// a bright line still to draw: two gold dotted rails, one left after the first pass
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ox=-(b[1]-a[1])/len*4,oy=(b[0]-a[0])/len*4;c.setLineDash([1,7]);c.strokeStyle="#ffd27a";c.lineWidth=3.4;
  if(u>0){c.setLineDash([]);c.strokeStyle="#8fd8ff";c.lineWidth=3.2;seg(c,[a[0]-ox,a[1]-oy],[b[0]-ox,b[1]-oy]);c.setLineDash([1,7]);c.strokeStyle="#ffd27a";seg(c,[a[0]+ox,a[1]+oy],[b[0]+ox,b[1]+oy])}
  else{seg(c,[a[0]-ox,a[1]-oy],[b[0]-ox,b[1]-oy]);seg(c,[a[0]+ox,a[1]+oy],[b[0]+ox,b[1]+oy])}c.setLineDash([])}
 else{c.setLineDash([1,8.5]);c.strokeStyle=l.dir?"rgba(120,235,215,.8)":"rgba(214,228,255,.62)";c.lineWidth=3.2;seg(c,a,b);c.setLineDash([])}
 if(l.dir)arrows(c,a,b,lit)}
// Small arrowheads along a comet line, pointing from a to b.
function arrows(c,a,b,lit){const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,n=Math.max(1,Math.floor((len-30)/34));c.strokeStyle=lit?"rgba(255,255,255,.75)":"#9ff5e6";c.lineWidth=2.4;c.lineJoin="round";
 for(let i=0;i<n;i++){const t=n===1?.5:(15+(len-30)*(i+.5)/n)/len,x=a[0]+dx*t,y=a[1]+dy*t;c.beginPath();c.moveTo(x-ux*4-uy*5,y-uy*4+ux*5);c.lineTo(x+ux*4,y+uy*4);c.lineTo(x-ux*4+uy*5,y-uy*4-ux*5);c.stroke()}}
function seg(c,a,b){c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
function drawBase(){base.clearRect(0,0,360,360);if(!puzzle)return;const N=puzzle.nodes,L=R.compile(puzzle);
 L.forEach((l,i)=>{if(l.warp){const on=!st.used[i];blit(base,SPR.swirl,N[l.a][0],N[l.a][1],1,on?1:.3);blit(base,SPR.swirl,N[l.b][0],N[l.b][1],1,on?1:.3);return}lineStyle(base,N[l.a],N[l.b],l,i===springK?st.used[i]-1:st.used[i])});
 const left=N.map(()=>0);L.forEach((l,i)=>{if(!l.warp&&st.used[i]<l.need){left[l.a]++;left[l.b]++}});
 N.forEach((n,i)=>{blit(base,SPR.glow,n[0],n[1],left[i]?.8:.6,left[i]?.75:.4);blit(base,left[i]?SPR.core:SPR.spent,n[0],n[1],1.15,1)});makeRoute()}
// The drawn path as segments with running lengths (wormhole hops left out), made when the path changes, for the pulse.
let route=[],routeLen=0;
function makeRoute(){route=[];routeLen=0;if(!st)return;const N=puzzle.nodes,L=R.compile(puzzle);st.path.forEach(m=>{if(L[m.k].warp)return;const a=N[m.from],b=N[m.to],len=Math.hypot(b[0]-a[0],b[1]-a[1]);route.push({ax:a[0],ay:a[1],bx:b[0],by:b[1],len,at:routeLen});routeLen+=len})}

/* Keyboard play: one invisible button per star (pointer input goes to the canvas). */
function placeKeys(){const box=$("keys");if(!puzzle)return;if(box.children.length!==puzzle.nodes.length){box.innerHTML="";puzzle.nodes.forEach((n,i)=>{const b=D.createElement("button");b.type="button";b.addEventListener("click",()=>keyStar(i));box.appendChild(b)})}
 puzzle.nodes.forEach((n,i)=>{const b=box.children[i];b.style.left=(n[0]/3.6)+"%";b.style.top=(n[1]/3.6)+"%";const left=R.moves(puzzle,i,st.used).length;b.setAttribute("aria-label","Star "+(i+1)+(R.compile(puzzle).some(l=>l.warp&&(l.a===i||l.b===i))?", wormhole swirl":"")+(i===st.at?", you are here":"")+(st.at>=0&&i!==st.at&&R.lineFrom(puzzle,st.at,i,st.used)>=0?", joined to your star":"")+(left?"":", no lines left"))})}
function keyStar(i){if(solved)return;if(st.at<0){begin(i);return}if(i===st.at)return;const kk=R.lineFrom(puzzle,st.at,i,st.used);if(kk>=0)step(kk,null);else if(!st.path.length)begin(i);else nope(i)}

/* The frame loop: one requestAnimationFrame, timed by its own clock (dt clamped to 50 ms), asleep when nothing moves. */
let raf=0,lastT=0,clock=0;const anim={spring:null,pops:[],wobble:null,flare:null,pulse:null,glints:[],warp:null,shower:null};let pulseAt=0;
const P_MAX=200,px=new Float32Array(P_MAX),py=new Float32Array(P_MAX),pvx=new Float32Array(P_MAX),pvy=new Float32Array(P_MAX),pl=new Float32Array(P_MAX),pm=new Float32Array(P_MAX);let pAlive=0;
const perf=window.__slPerf||null;// tests: records frame times and the live line's end against the finger
function wake(){if(!raf)raf=requestAnimationFrame(frame)}
function frame(t){raf=0;const dt=lastT?Math.min(50,t-lastT):16;lastT=t;clock+=dt;fx.clearRect(0,0,360,360);let busy=false;
 if(puzzle){busy=drawFx(dt)||busy}
 if(perf){perf.frames.push(t)}
 if(busy||dragging)raf=requestAnimationFrame(frame);else lastT=0}
// Damped spring from 1 to 0 with a small overshoot, over about 140 ms.
const springAt=u=>u>=1?0:Math.exp(-5*u)*Math.cos(9*u);
function drawFx(dt){const N=puzzle.nodes,L=R.compile(puzzle),calm=reduced();let busy=false;
 // The win flare: each line flashes in the order it was drawn.
 if(anim.flare){const f=anim.flare;f.t+=dt;const per=Math.max(45,600/Math.max(1,f.order.length));f.order.forEach((m,i)=>{const u=(f.t-i*per)/360;if(u<0||u>1||L[m.k].warp)return;const a=N[m.from],b=N[m.to];fx.globalAlpha=Math.sin(Math.PI*u);fx.lineCap="round";fx.strokeStyle="#fff6c8";fx.lineWidth=7;seg(fx,a,b);fx.globalAlpha=1;if(u<.2)blit(fx,SPR.gold,b[0],b[1],.8,1-u*4)});
  if(calm){N.forEach(n=>blit(fx,SPR.gold,n[0],n[1],.7,.55))}else if(f.t<f.order.length*per+400)busy=true;else if(!f.burst){f.burst=1;burstAll()}}
 // The line that just reached a star springs onto it.
 if(anim.spring){const s=anim.spring;s.t+=dt;const u=s.t/140,f=calm?0:springAt(u),b=N[s.to],e=[b[0]+(s.fx-b[0])*f,b[1]+(s.fy-b[1])*f];lineStyle(fx,N[s.from],e,L[s.k],st.used[s.k]);if(u>=1||calm){anim.spring=null;springK=-1;drawBase()}else busy=true}
 // Stars that just lit pop.
 for(let i=anim.pops.length-1;i>=0;i--){const p=anim.pops[i];p.t+=dt;const u=p.t/240;if(u>=1||calm){anim.pops.splice(i,1);continue}const n=N[p.i];blit(fx,SPR.glow,n[0],n[1],1+.5*Math.sin(Math.PI*u),.9*(1-u));blit(fx,SPR.core,n[0],n[1],1.15+.6*Math.sin(Math.PI*u),1);busy=true}
 // A wrong move: the line gives a short wobble.
 if(anim.wobble){const w=anim.wobble;w.t+=dt;const u=w.t/320;if(u>=1){anim.wobble=null}else{const a=N[w.a],b=N[w.b],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,ox=-dy/len,oy=dx/len,amp=calm?0:5*(1-u)*Math.sin(u*Math.PI*6);fx.lineCap="round";fx.strokeStyle="rgba(200,190,255,"+(.8*(1-u))+")";fx.lineWidth=4;fx.beginPath();fx.moveTo(a[0],a[1]);fx.quadraticCurveTo((a[0]+b[0])/2+ox*amp*2,(a[1]+b[1])/2+oy*amp*2,b[0],b[1]);fx.stroke();busy=true}}
 // Hints: the next line and its star glow gold.
 const beat=calm?1:.75+.25*Math.sin(clock/260);
 // A hint lights two lines: the next one bright, the one after it faint (it turns bright once the first is drawn).
 if(hintK>=0&&!solved){const l=L[hintK],l2=L[hintK2];fx.lineCap="round";if(l2&&!l2.warp){fx.strokeStyle="rgba(255,210,122,"+(.4*beat)+")";fx.lineWidth=4;seg(fx,N[l2.a],N[l2.b])}fx.strokeStyle="rgba(255,210,122,"+(.85*beat)+")";fx.lineWidth=5;if(l.warp)fx.setLineDash([2,12]);seg(fx,N[l.a],N[l.b]);fx.setLineDash([]);blit(fx,SPR.gold,N[hintTo()][0],N[hintTo()][1],.8,beat);busy=busy||!calm}
 if(hintStars&&!solved){hintStars.forEach(i=>blit(fx,SPR.gold,N[i][0],N[i][1],.85,beat));busy=busy||!calm}
 // The glowing star the path continues from.
 if(st.at>=0&&!solved){const n=N[st.at];fx.strokeStyle="rgba(255,231,168,"+(.9*beat)+")";fx.lineWidth=2.6;fx.beginPath();fx.arc(n[0],n[1],15+(calm?0:2*Math.sin(clock/300)),0,7);fx.stroke();busy=busy||!calm}
 // The live line: from the glowing star to the finger, from the latest pointer position, no easing.
 if(dragging&&finger&&st.at>=0&&!solved){const a=N[st.at];fx.lineCap="round";fx.strokeStyle="rgba(190,230,255,.28)";fx.lineWidth=9;seg(fx,a,[finger.x,finger.y]);fx.strokeStyle="#e8f6ff";fx.lineWidth=3;seg(fx,a,[finger.x,finger.y]);blit(fx,SPR.head,finger.x,finger.y,1,1);
  if(perf)perf.gap.push(Math.hypot(finger.x-perf.px,finger.y-perf.py))}
 // The pulse: a soft light runs along the drawn path, start to end, every few seconds while the player thinks.
 if(anim.pulse){const pu=anim.pulse;pu.t+=dt;const dur=Math.min(1400,300+routeLen*2),d=pu.t/dur*routeLen;if(pu.t>=dur||calm||!routeLen){anim.pulse=null;schedulePulse()}else{for(let j=0;j<4;j++){const q=d-j*9;if(q<0)break;for(let i=0;i<route.length;i++){const r=route[i];if(q<=r.at+r.len){const u=(q-r.at)/r.len;blit(fx,SPR.head,r.ax+(r.bx-r.ax)*u,r.ay+(r.by-r.ay)*u,.7-j*.13,.85-j*.2);break}}}busy=true}}
 // A bright line just finished: a gold glint runs along it.
 for(let i=anim.glints.length-1;i>=0;i--){const g=anim.glints[i];g.t+=dt;const u=g.t/420;if(u>=1||calm){anim.glints.splice(i,1);continue}const l=L[g.k],a=N[g.from],b=N[l.a===g.from?l.b:l.a];blit(fx,SPR.gold,a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,.55,Math.sin(Math.PI*u));busy=true}
 // Wormhole: the swirls turn while the path stands on one with its hop unused; a hop is a quick streak of light between them.
 if(!solved&&!calm&&st.at>=0){for(let i=0;i<L.length;i++){const l=L[i];if(!l.warp||st.used[i]||(l.a!==st.at&&l.b!==st.at))continue;spin(N[l.a],clock/520);spin(N[l.b],-clock/520);busy=true}}
 if(anim.warp){const w=anim.warp;w.t+=dt;const u=w.t/260;if(u>=1||calm)anim.warp=null;else{const a=N[w.a],b=N[w.b],mx=(a[0]+b[0])/2-(b[1]-a[1])*.25,my=(a[1]+b[1])/2+(b[0]-a[0])*.25;for(let j=0;j<5;j++){const v=Math.max(0,u-j*.05),x=(1-v)*(1-v)*a[0]+2*(1-v)*v*mx+v*v*b[0],y=(1-v)*(1-v)*a[1]+2*(1-v)*v*my+v*v*b[1];blit(fx,SPR.dot,x,y,1-j*.15,1-j*.18)}blit(fx,SPR.swirl,a[0],a[1],1+.4*(1-u),1-u);blit(fx,SPR.swirl,b[0],b[1],1+.4*u,u);busy=true}}
 // A chapter finale: a shower of shooting stars across the sky.
 if(anim.shower){const sh=anim.shower;sh.t+=dt;if(sh.t>2200)anim.shower=null;else{fx.lineCap="round";for(let i=0;i<16;i++){const u=(sh.t-i*120)/700;if(u<0||u>1)continue;const sx=-30+((i*97)%300),sy=-20+((i*53)%140),x=sx+u*330,y=sy+u*180;fx.globalAlpha=Math.sin(Math.PI*u);fx.strokeStyle="#fff3c4";fx.lineWidth=2.2;fx.beginPath();fx.moveTo(x-44,y-24);fx.lineTo(x,y);fx.stroke();fx.globalAlpha=1;blit(fx,SPR.dot,x,y,.8,Math.sin(Math.PI*u))}busy=true}}
 // Sparkles: a fixed pool, no allocation per frame.
 if(pAlive){let alive=0;const s=dt/1000;fx.globalCompositeOperation="lighter";for(let i=0;i<P_MAX;i++){if(pl[i]<=0)continue;pl[i]-=dt;if(pl[i]<=0)continue;alive++;pvy[i]+=20*s;px[i]+=pvx[i]*s;py[i]+=pvy[i]*s;const u=pl[i]/pm[i];blit(fx,SPR.spark,px[i],py[i],.6+u*.6,u)}fx.globalCompositeOperation="source-over";pAlive=alive;if(alive)busy=true}
 return busy}
// A wormhole swirl drawn turned by angle r (a transform, no new canvas).
function spin(n,r){const c=Math.cos(r),sn=Math.sin(r),m=k*dpr,sz=SPR.swirl.r;fx.setTransform(m*c,m*sn,-m*sn,m*c,n[0]*m,n[1]*m);fx.globalAlpha=.9;fx.drawImage(SPR.swirl,-sz,-sz,sz*2,sz*2);fx.globalAlpha=1;fx.setTransform(m,0,0,m,0,0)}
// The pulse waits 2.6 s after the last move (never while dragging, never once solved).
function schedulePulse(){clearTimeout(pulseAt);if(solved||reduced())return;pulseAt=setTimeout(()=>{if(!solved&&!dragging&&routeLen&&!anim.pulse){anim.pulse={t:0};wake()}else schedulePulse()},2600)}
function hintTo(){const l=R.compile(puzzle)[hintK];return l.a===st.at?l.b:l.a}
/* Sparkle bursts from the pool. */
function burst(x,y,n,speed){if(reduced())return;for(let i=0,j=0;i<P_MAX&&j<n;i++){if(pl[i]>0)continue;const a=Math.random()*6.283,v=speed*(.4+Math.random()*.8);px[i]=x;py[i]=y;pvx[i]=Math.cos(a)*v;pvy[i]=Math.sin(a)*v-speed*.3;pm[i]=pl[i]=380+Math.random()*420;j++;pAlive++}wake()}
// Sparkles streaming along a comet line the way it flows.
function stream(a,b){if(reduced())return;const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;for(let i=0,j=0;i<P_MAX&&j<12;i++){if(pl[i]>0)continue;const u=j/12,v=70+Math.random()*90;px[i]=a[0]+dx*u+(Math.random()-.5)*6;py[i]=a[1]+dy*u+(Math.random()-.5)*6;pvx[i]=dx/len*v;pvy[i]=dy/len*v-10;pm[i]=pl[i]=300+Math.random()*300;j++;pAlive++}wake()}
function burstAll(){puzzle.nodes.forEach(n=>burst(n[0],n[1],8,90));burst(180,200,24,160)}

/* Sound: short notes rendered once into buffers (no work at the moment of a touch), played through the shared mixer. */
const SFX={};let sfxReady=null;
function renderSfx(){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!O)return Promise.resolve();
 const note=(f,dur,type,gain,over,to)=>{const c=new O(1,Math.ceil(44100*dur),44100),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;if(to)o.frequency.exponentialRampToValueAtTime(to,dur*.8);g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(gain,.008);g.gain.exponentialRampToValueAtTime(.0005,dur);o.connect(g);g.connect(c.destination);o.start(0);if(over){const o2=c.createOscillator(),g2=c.createGain();o2.frequency.value=f*over;g2.gain.setValueAtTime(gain*.25,0);g2.gain.exponentialRampToValueAtTime(.0005,dur*.6);o2.connect(g2);g2.connect(c.destination);o2.start(0)}return c.startRendering()};
 return Promise.all([note(880,.9,"sine",.22,3),note(196,.45,"triangle",.16,0),note(523.25,1.6,"sine",.18,2),note(330,.32,"sine",.16,1.5,990),note(1318.5,.7,"sine",.12,2)]).then(b=>{SFX.ting=b[0];SFX.no=b[1];SFX.win=b[2];SFX.warp=b[3];SFX.shimmer=b[4]}).catch(()=>{})}
sfxReady=renderSfx();
// The shared audio context is made while the page is idle, so the first touch only has to wake it (making it took a frame).
(window.requestIdleCallback||setTimeout)(()=>{try{window.NTJuice&&window.NTJuice.mixer&&window.NTJuice.mixer()}catch(e){}});
const PENTA=[1,9/8,5/4,3/2,5/3,2,9/4,5/2,3,10/3,4];
function play(name,rate,when){if(!state.sound||!SFX[name])return;const J=window.NTJuice;if(J&&J.sound&&J.sound.on()===false)return;const m=J&&J.mixer&&J.mixer();if(!m||m.ctx.state!=="running")return;try{const s=m.ctx.createBufferSource();s.buffer=SFX[name];s.playbackRate.value=rate||1;s.connect(m.out);s.start(m.ctx.currentTime+(when||0))}catch(e){}}
function buzz(kind){if(!state.haptics)return;if(window.NTHaptics){window.NTHaptics.buzz(kind);return}try{navigator.vibrate&&navigator.vibrate(kind==="win"?[20,40,30]:6)}catch(e){}}

/* The pup poses, decoded before play so a new pose never hitches a frame. */
const POSES=["pooch-explain","pooch-cheer","pooch-oops","mack-explain"].map(n=>{const i=new Image();i.src="/images/companions/"+n+".webp";if(i.decode)i.decode().catch(()=>{});return i});
/* Talk: Pooch or Mack say one short line above the board (the shared Mack and Pooch switch hides the pup). */
function say(text,pup,mood){$("say").textContent=text;const img=$("pup"),on=!(window.PortfolioCompanionAssets&&window.PortfolioCompanionAssets.areCompanionsEnabled&&window.PortfolioCompanionAssets.areCompanionsEnabled()===false);img.hidden=!on;const name=(pup||"pooch")+"-"+(mood||"explain"),pose=POSES.find(p=>p.src.endsWith("/"+name+".webp")),src=pose?pose.src:"/images/companions/"+name+".webp";if(img.src!==src)img.src=src}
function linesLeft(){const n=R.left(puzzle,st.used);return n+(n===1?" line":" lines")+" to go."}

/* Showing puzzle n: fresh state, the board redrawn, the talk line set. */
function chapterOf(n){return DAILY?DAILY_CH:n>LAST?WILD_CH:CH.find(c=>n>=c.first&&n<=c.last)||CH[CH.length-1]}
// Mack introduces each chapter once, naming its twist.
const INTRO={1:"Welcome to First Light! Draw every star line once, in one path.",2:"Welcome to Bright Nebula! Gold lines are bright lines: draw each one twice.",3:"Welcome to Comet Trail! Comet lines only flow one way. Follow the arrows.",
 4:"Welcome to Wormhole Way! Two swirls make a wormhole. Standing on one, tap the other to hop across. One hop per puzzle.",5:"Welcome to Deep Sky! Two twists in every puzzle now.",6:"Welcome to Starfall! Bright lines, comets and wormholes, all together.",7:"Welcome to Wild Sky! A new sky every time, with every twist."};
function show(n){flushJobs();leaveCheck();Array.prototype.forEach.call($("grade").children,s=>s.classList.remove("got"));num=Math.max(1,n);puzzle=puzzleAt(num);warpSaid=false;st=R.fresh(puzzle);undos=0;hints=0;solved=false;dragging=false;finger=null;hintK=-1;hintStars=null;sentFail=false;anim.flare=null;anim.spring=null;anim.pops.length=0;anim.wobble=null;anim.pulse=null;anim.glints.length=0;anim.warp=null;anim.shower=null;springK=-1;clearTimeout(stuckAt);clearTimeout(pulseAt);D.querySelectorAll(".sl-float").forEach(e=>e.remove());
 board.classList.remove("solved");$("win").classList.remove("show");D.body.classList.remove("won");board.style.transform="";$("undoBtn").classList.remove("glow");const ch=chapterOf(num);$("where").textContent=ch.name+" · "+(DAILY?TIERS[DAILY.tier]:"Puzzle "+num);if(DAILY)DAILY.begin();
 drawBg();drawArt();drawBase();placeKeys();buttons();loadArt(puzzle);if(!DAILY&&num<LAST)loadArt(PUZ[num]);makeAhead(num+1);
 const intro="ch"+ch.n;
 if(DAILY)say(state.sky.best[puzzle.id]?"Today's sky is solved. Play again for a better grade!":"Today's star puzzle! Draw every line once, in one path. No undos, no hints for Gold.","pooch","explain");
 else if(tracedBefore&&!state.sky.seen.thanks){state.sky.seen.thanks=1;save();say("Starlight has a new look! Here's a thank-you for tracing with us. Now draw every line in one go.","pooch","cheer")}
 else if(num===ch.first&&!state.sky.seen[intro]){state.sky.seen[intro]=1;save();say(INTRO[ch.n],"mack","explain")}
 else if(puzzle.tip)say(puzzle.tip,"pooch","explain");
 else if(num>LAST&&!state.sky.best[puzzle.id])say(nightLine(nightNow())+(nightNow().done?"":". Solve "+R.NIGHT_GOAL+" today for 15 biscuits."),"pooch","explain");
 else say(state.sky.best[puzzle.id]?"Your best here is "+state.sky.best[puzzle.id]+(state.sky.best[puzzle.id]===1?" star":" stars")+". No undos for all 3!":"Draw every line once, in one path. Lift your finger any time.","pooch","explain");
 track("level_start",{level:levelNo(),kind:puzzle.kind});wake()}
function buttons(){$("undoBtn").disabled=solved||st.at<0;$("restartBtn").disabled=solved||!st.path.length;$("hintBtn").disabled=solved}

/* Moves. begin: choose the starting star. step: draw line k from the glowing star. nope: a wrong move (a used line, or
   against a comet) gets a wobble and a soft low note. */
function begin(i){st.at=i;hintStars=null;anim.pops.push({i,t:0});burst(puzzle.nodes[i][0],puzzle.nodes[i][1],6,70);play("ting",PENTA[0]);buzz("tap");say(linesLeft(),"pooch","explain");after()}
function step(kk,from){const l=R.compile(puzzle)[kk],a=st.at,to=l.a===a?l.b:l.a;R.apply(puzzle,st,kk);hintK=kk===hintK?hintK2:-1;hintK2=-1;hintStars=null;
 const b=puzzle.nodes[to];if(l.warp){anim.warp={a,b:to,t:0};play("warp");anim.pops.push({i:a,t:0});burst(puzzle.nodes[a][0],puzzle.nodes[a][1],8,70)}else{if(l.dir)stream(puzzle.nodes[a],b);if(l.need>1&&st.used[kk]===l.need){anim.glints.push({k:kk,from:a,t:0});play("shimmer",1,.05)}}if(!l.warp) if(from&&!reduced()){anim.spring={k:kk,from:a,to,t:0,fx:from.x,fy:from.y};springK=kk}anim.pops.push({i:to,t:0});burst(b[0],b[1],10,80);
 play("ting",PENTA[Math.min(PENTA.length-1,st.path.length)]);buzz("tap");drawBase();
 if(R.isDone(puzzle,st.used)){win();return}say(l.warp?"Whoosh! Through the wormhole. "+linesLeft():onSwirl()?"You're on a swirl! Tap the other swirl to hop, or keep drawing.":linesLeft(),"pooch",l.warp?"cheer":"explain");after()}
// True the first time in a puzzle the path stands on a wormhole swirl with its hop still unused (says so once).
let warpSaid=false;
function onSwirl(){if(warpSaid)return false;const L=R.compile(puzzle);const yes=L.some((l,i)=>l.warp&&!st.used[i]&&(l.a===st.at||l.b===st.at));if(yes)warpSaid=true;return yes}
function nope(i){const why=st.at>=0?R.blocked(puzzle,st.at,i,st.used):"";if(!why||(anim.wobble&&anim.wobble.b===i))return;anim.wobble={a:st.at,b:i,t:0};play("no");say(why==="comet"?"That comet only flows one way. Follow its arrows.":why==="warp"?"The wormhole only works once per puzzle.":"That line is already drawn. Try another way.","pooch","oops");wake()}
// After each move: keyboard labels, buttons, and the stuck check (no legal moves but lines left: Undo glows after 1 s).
function after(){placeKeys();buttons();schedulePulse();clearTimeout(stuckAt);$("undoBtn").classList.remove("glow");
 if(st.at>=0&&!R.moves(puzzle,st.at,st.used).length&&!R.isDone(puzzle,st.used))stuckAt=setTimeout(()=>{if(solved)return;$("undoBtn").classList.add("glow");say("No lines left from this star. Undo a step and try another way.","pooch","oops")},1000);wake()}
function undo(){if(solved||st.at<0)return;if(st.path.length){R.undo(puzzle,st);undos++}else st.at=-1;hintK=-1;hintStars=null;drawBase();say(st.at<0?"Touch any star to begin.":linesLeft(),"pooch","explain");after()}
function restart(){if(solved||!st.path.length)return;st=R.fresh(puzzle);undos++;hintK=-1;hintStars=null;drawBase();say("Fresh start! Touch any star to begin.","pooch","explain");after()}
// A hint: where to start, or the next line of a solution still reachable from here. If the path can't be finished any
// more, it says so kindly, offers Undo and doesn't count as a hint.
function hint(){if(solved)return;const h=R.hint(puzzle,st);
 if(h.stuck){$("undoBtn").classList.add("glow");say("This path can't be finished from here. Undo a few steps and try another way.","mack","explain");return}
 hints++;if(h.start){hintStars=h.start;say(h.start.length===puzzle.nodes.length?"Every star works as a start here. Pick any!":"Start on a glowing star.","mack","explain")}
 else{hintK=h.k;hintK2=h.k2;say(R.compile(puzzle)[h.k].warp?"Hop through the wormhole next: tap the other swirl.":h.k2>=0?"Try the bright glowing line next, then the faint one.":"Try the glowing line next.","mack","explain")}buttons();wake()}

/* Touch and mouse: Pointer Events with capture; every coalesced sample is walked in short steps so a fast swipe can't
   skip a star. A swipe that passes over several stars connects them in order, along real lines only. */
function toBoard(e){const r=fxC.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*360,y:(e.clientY-r.top)/r.height*360}}
function starNear(q,reach){let best=-1,bd=reach;puzzle.nodes.forEach((n,i)=>{const d=Math.hypot(n[0]-q.x,n[1]-q.y);if(d<bd){bd=d;best=i}});return best}
function down(e){if(!puzzle||solved)return;e.preventDefault();try{fxC.setPointerCapture(e.pointerId)}catch(err){}const q=toBoard(e),i=starNear(q,HIT);last=q;finger=q;if(perf){perf.px=q.x;perf.py=q.y}
 if(st.at<0){if(i<0){say("Touch a star to begin.","pooch","explain");return}begin(i)}
 else if(i>=0&&i!==st.at){const kk=R.lineFrom(puzzle,st.at,i,st.used);if(kk>=0)step(kk,q);else if(!st.path.length)begin(i);else nope(i)}
 dragging=true;noStar=starNear(q,HIT);wake()}
function move(e){if(!dragging||solved)return;const list=e.getCoalescedEvents?e.getCoalescedEvents():null,evs=list&&list.length?list:[e];
 for(let j=0;j<evs.length&&!solved;j++){const q=toBoard(evs[j]),from=last||q,n=Math.max(1,Math.ceil(Math.hypot(q.x-from.x,q.y-from.y)/5));
  for(let s=1;s<=n&&!solved;s++){const p={x:from.x+(q.x-from.x)*s/n,y:from.y+(q.y-from.y)*s/n},i=starNear(p,HIT);
   if(i<0||i===st.at){if(i<0)noStar=-1;continue}const kk=R.lineFrom(puzzle,st.at,i,st.used);
   if(kk>=0){step(kk,p);noStar=-1}else if(i!==noStar&&Math.hypot(puzzle.nodes[i][0]-p.x,puzzle.nodes[i][1]-p.y)<NEAR_NO){noStar=i;nope(i)}}
  last=q}
 finger=last;if(perf){perf.px=last.x;perf.py=last.y}wake()}
function up(){dragging=false;finger=null;last=null;while(waiting.length)waiting.shift()();wake()}
fxC.addEventListener("pointerdown",down);fxC.addEventListener("pointermove",move);fxC.addEventListener("pointerup",up);fxC.addEventListener("pointercancel",up);fxC.addEventListener("lostpointercapture",up);

/* Work a win sets off, one job a frame, so the frame that draws the last line has only the flare to do. Leaving the page, or
   opening another puzzle, runs what is left at once. */
const jobs=[];let jobAt=0;
function soon(...fns){jobs.push(...fns);if(!jobAt)jobAt=requestAnimationFrame(nextJob)}
function nextJob(){jobAt=0;setTimeout(()=>{const f=jobs.shift();if(f)f();if(jobs.length&&!jobAt)jobAt=requestAnimationFrame(nextJob)})}
function flushJobs(){while(jobs.length)jobs.shift()()}
addEventListener("pagehide",flushJobs);

/* Winning: grade, save and the flare at once; the report, the talk line and the card's words over the next frames, well before the card shows (transform and opacity only). */
function win(){solved=true;dragging=false;finger=null;clearTimeout(stuckAt);clearTimeout(pulseAt);anim.pulse=null;$("undoBtn").classList.remove("glow");hintK=-1;hintStars=null;
 const stars=R.gradePuzzle({undos,hints}),best=state.sky.best[puzzle.id]||0,gain=Math.max(0,stars-best);let night=null;if(num>LAST&&!best){night=R.nightSolve(state.sky.nights,dayKey(),dayKey(1));state.sky.nights=night.nights}if(gain)state.sky.best[puzzle.id]=stars;save();
 const report={level:levelNo(),moves:undos,how:hints?"hint":"clean",kind:puzzle.kind,newStars:gain},clean=!hints;soon(()=>track("level_complete",report));
 // A chapter's finale, solved for the first time: the chapter reward (paid once by treats.js) and a shooting-star shower.
 const reward=!!puzzle.finale&&!best;if(reward){const goal={goal:"chapter-"+chapterOf(num).n};soon(()=>track("goal_reached",goal));if(!reduced())anim.shower={t:0};for(let i=0;i<6;i++)play("ting",PENTA[i*2],.5+i*.09)}
 // A Wild Sky night made (the third Wild Sky puzzle today): its reward (paid once a day by treats.js) and the same shower.
 const nv=night&&nightNow();if(night&&night.made){soon(()=>track("goal_reached",{goal:"wild-night",streak:nv.run}));if(!reduced())anim.shower={t:0};for(let i=0;i<6;i++)play("ting",PENTA[i*2],.5+i*.09)}
 anim.flare={t:0,order:st.path.slice()};board.classList.add("solved");play("win");buzz("win");if(DAILY)DAILY.report(true,[390,390,200,0][stars]);
 const ch=chapterOf(num);soon(()=>{buttons();placeKeys()},()=>{const g=$("grade");g.setAttribute("aria-label",stars+" of 3 stars");Array.prototype.forEach.call(g.children,(s,i)=>{s.style.setProperty("--d",(.25+i*.18)+"s");s.classList.toggle("got",i<stars)});
 $("winKick").textContent=ch.name+" · "+(DAILY?TIERS[DAILY.tier]:"Puzzle "+num);$("winTitle").textContent=puzzle.finale?puzzle.title+"!":puzzle.title+" shines!";
 $("winText").textContent=(reward?"Chapter complete: 30 bonus biscuits! ":"")+(night&&night.made?"Wild night complete: 15 bonus biscuits!"+(nv.run>1?" "+nv.run+" nights in a row. ":" "):night&&!nv.done?"Tonight's Wild Sky: "+nv.today+" of "+R.NIGHT_GOAL+". ":"")+(stars===3?"No undos, no hints. Perfect!":!clean?"Solve it without hints for more stars.":"Solve it without undoing for 3 stars.");
 $("nextBtn").textContent=DAILY?"Daily Pack":"Next puzzle";$("againBtn").hidden=!!DAILY},()=>say(DAILY?"Today's sky is lit! "+["","Bronze","Silver","Gold"][stars]+" for the Daily Pack.":puzzle.finale?"You finished "+ch.name+"! Next up: "+chapterOf(num+1).name+".":"Every line is lit!","pooch","cheer"));
 setTimeout(()=>{if(solved&&puzzle===puzzleAt(num))showCard()},reduced()?150:750);wake()}
// The card slides up; if it would cover the board, the board glides up and shrinks into the space above it (transform only).
function showCard(){flushJobs();const card=$("win");card.classList.add("show");D.body.classList.add("won");fit();$("nextBtn").focus({preventScroll:true});setTimeout(floatToSky,reduced()?200:1100)}
// Once the grade stars land, a small copy of the constellation floats up into the Your Sky button, which glows.
function floatToSky(){if(!solved||!D.body.classList.contains("won"))return;const btn=$("skyBtn"),to=btn.getBoundingClientRect();
 if(reduced()||!btn.animate){btn.classList.add("got");setTimeout(()=>btn.classList.remove("got"),1200);return}
 const from=board.getBoundingClientRect(),c=D.createElement("canvas"),px=Math.round(Math.min(from.width,240)),x=c.getContext("2d"),N=puzzle.nodes;c.width=c.height=px;c.className="sl-float";
 x.scale(px/360,px/360);x.shadowColor="#ffd27a";x.shadowBlur=14;x.lineCap="round";x.strokeStyle="#ffe7a8";x.lineWidth=7;puzzle.edges.forEach(e=>{x.beginPath();x.moveTo(N[e[0]][0],N[e[0]][1]);x.lineTo(N[e[1]][0],N[e[1]][1]);x.stroke()});x.fillStyle="#ffffff";N.forEach(n=>{x.beginPath();x.arc(n[0],n[1],9,0,7);x.fill()});
 c.style.left=(from.left+from.width/2-px/2)+"px";c.style.top=(from.top+from.height/2-px/2)+"px";c.style.width=c.style.height=px+"px";D.body.appendChild(c);
 const dx=to.left+to.width/2-(from.left+from.width/2),dy=to.top+to.height/2-(from.top+from.height/2),sc=to.width/px;
 c.animate([{translate:"0 0",scale:"1",opacity:0},{translate:"0 0",scale:"1",opacity:1,offset:.2},{translate:dx+"px "+dy+"px",scale:String(sc),opacity:.9}],{duration:900,easing:"cubic-bezier(.5,0,.3,1)",fill:"forwards"}).finished.then(()=>{c.remove();btn.classList.add("got");setTimeout(()=>btn.classList.remove("got"),1200)}).catch(()=>c.remove())}
function fit(){if(!D.body.classList.contains("won"))return;const card=$("win"),b=board.getBoundingClientRect(),h=card.offsetHeight,wide=matchMedia("(min-width:900px) and (min-aspect-ratio:5/4)").matches;board.style.transform="";if(wide)return;
 if(matchMedia("(orientation:landscape) and (max-height:499px)").matches){const over=b.right-(innerWidth-card.offsetWidth-20);if(over>0)board.style.transform="translateX("+-Math.min(over,b.left-6)+"px)";return}
 const top=$("say").parentNode.getBoundingClientRect().top,bottom=innerHeight-h-18,room=bottom-top;if(b.bottom<=bottom||room<120)return;const sc=Math.min(1,room/b.height);board.style.transform="translateY("+(top-b.top+(room-b.height*sc)/2)+"px) scale("+sc+")"}
addEventListener("resize",fit);new ResizeObserver(fit).observe($("win"));
// Leaving a puzzle with lines drawn but not finished reports level_fail once.
function leaveCheck(){if(puzzle&&!solved&&!sentFail&&st&&st.path.length){sentFail=true;track("level_fail",{level:levelNo(),moves:undos,how:"left",kind:puzzle.kind})}}
addEventListener("pagehide",leaveCheck);

// Where play opens: the first unsolved chapter puzzle, or the next Wild Sky once all 90 shine.
function startAt(){if(DAILY)return 1;const pr=R.progressIn(IDS,state.sky.best);return pr.solved>=LAST?wildNext():pr.at}

/* Your Sky: the sky map, then the puzzles by chapter with their stars (tap one to play it), then Wild Sky. */
function openSheet(id){const s=$(id);s.hidden=false;const f=s.querySelector("button,input");if(f)f.focus({preventScroll:true})}
function closeSheets(){D.querySelectorAll(".sl-sheet").forEach(s=>{s.hidden=true})}
D.querySelectorAll(".sl-sheet").forEach(s=>{s.addEventListener("click",e=>{if(e.target===s||e.target.closest("[data-close]"))closeSheets()})});
D.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheets()});
function renderSky(){const pr=R.progressIn(IDS,state.sky.best),box=$("skyList");drawSkyMap(pr);let total=0;IDS.forEach(id=>{total+=state.sky.best[id]||0});$("skySum").textContent=pr.solved+" of "+IDS.length+" constellations shine in your sky · "+total+" stars";box.innerHTML="";
 CH.forEach(c=>{const h=D.createElement("h3");h.className="sl-chapter";h.textContent=c.n+". "+c.name;box.appendChild(h);const grid=D.createElement("div");grid.className="sl-grid";
  for(let n=c.first;n<=c.last;n++){const b=D.createElement("button"),s=state.sky.best[IDS[n-1]]||0;b.type="button";b.disabled=n>pr.open;b.className=n===num?"here":"";b.setAttribute("aria-label","Puzzle "+n+(s?", "+s+" of 3 stars":n>pr.open?", locked":""));b.innerHTML="<b>"+n+"</b><i>"+[0,1,2].map(x=>"<em class='"+(x<s?"got":"")+"'></em>").join("")+"</i>";b.addEventListener("click",()=>{closeSheets();show(n)});grid.appendChild(b)}
  box.appendChild(grid)});
 const h=D.createElement("h3");h.className="sl-chapter";h.textContent="7. Wild Sky";box.appendChild(h);const wn=wildNext()-LAST-1,b=D.createElement("button");b.type="button";b.className="sl-btn nt-candy sl-wild";b.disabled=pr.solved<LAST;b.textContent=pr.solved<LAST?"Opens after Starfall":wn?"Play Wild Sky ("+wn+" solved)":"Play Wild Sky";b.addEventListener("click",()=>{closeSheets();show(wildNext())});box.appendChild(b);
 if(pr.solved>=LAST){const p=D.createElement("p");p.className="sl-night";p.textContent=nightLine(nightNow())+(nightNow().best>1?" · best run "+nightNow().best:"");box.appendChild(p)}}
$("skyBtn").addEventListener("click",()=>{openSheet("skySheet");renderSky()});
/* Your Sky map: one night sky with a band for each chapter; every solved puzzle shines there as its constellation (gold
   with 3 stars), the next to play is ringed, the rest wait as faint stars. Drawn once each time the sheet opens. */
const BANDS=["#17255a","#2b1d5c","#0f3a46","#2a1752","#151b4a","#3d2e17"],mapCells=[];
function drawSkyMap(pr){const c=$("skyMap"),W=c.clientWidth;if(!W)return;const cw=W/5,chh=cw*.8,bandH=24+chh*3,H=Math.ceil(bandH*CH.length),d=Math.min(2,window.devicePixelRatio||1),x=c.getContext("2d");
 c.width=Math.round(W*d);c.height=Math.round(H*d);c.style.height=H+"px";x.setTransform(d,0,0,d,0,0);mapCells.length=0;let lit=0;
 const back=yourSky();if(back)x.drawImage(back,0,0,W,H);
 CH.forEach((ch,bi)=>{const y0=bi*bandH,g=x.createLinearGradient(0,y0,0,y0+bandH);g.addColorStop(0,BANDS[bi]);g.addColorStop(1,BANDS[(bi+1)%BANDS.length]);x.fillStyle=g;x.globalAlpha=back?.55:1;x.fillRect(0,y0,W,bandH);
  const rand=R.seeded(bi*31+7),dim=back?.55:1;for(let i=0;i<40;i++){x.globalAlpha=(.2+rand()*.5)*dim;x.fillStyle="#dfe9ff";x.beginPath();x.arc(rand()*W,y0+rand()*bandH,.4+rand()*.9,0,7);x.fill()}x.globalAlpha=1;
  x.globalAlpha=1;x.fillStyle="#ffe7a8";x.font="600 13px Outfit,system-ui,sans-serif";x.fillText(ch.n+". "+ch.name,10,y0+17);
  for(let n=ch.first;n<=ch.last;n++){const i=n-ch.first,col=i%5,row=Math.floor(i/5),r2=R.seeded(n*13),cx=cw*(col+.5)+(r2()-.5)*cw*.18,cy=y0+24+chh*(row+.5)+(r2()-.5)*chh*.16,p=PUZ[n-1],best=state.sky.best[p.id]||0;mapCells.push({n,cx,cy,open:n<=pr.open});
   if(best){lit++;const sc=Math.min(cw,chh)*.78/360,N=p.nodes;x.lineCap="round";x.strokeStyle=best===3?"#ffe7a8":"#bfe3ff";x.lineWidth=1.6;x.beginPath();p.edges.forEach(e=>{x.moveTo(cx+(N[e[0]][0]-180)*sc,cy+(N[e[0]][1]-180)*sc);x.lineTo(cx+(N[e[1]][0]-180)*sc,cy+(N[e[1]][1]-180)*sc)});x.stroke();x.fillStyle="#ffffff";N.forEach(q=>{x.beginPath();x.arc(cx+(q[0]-180)*sc,cy+(q[1]-180)*sc,1.6,0,7);x.fill()})}
   else{x.globalAlpha=n<=pr.open?.9:.35;x.fillStyle="#dfe9ff";x.beginPath();x.arc(cx,cy,n<=pr.open?2.4:1.5,0,7);x.fill();x.globalAlpha=1}
   if(n===pr.at&&!best){x.strokeStyle="#ffd27a";x.lineWidth=1.8;x.beginPath();x.arc(cx,cy,11,0,7);x.stroke()}}});
 c.setAttribute("aria-label","Your sky: "+lit+" constellations shine. Use the puzzle list below to pick one.")}
// The painted Your Sky backdrop, once it lands (loaded the first time the sheet opens).
let skyBack=null;
function yourSky(){if(!ART.sky)return null;if(!skyBack){skyBack=new Image();skyBack.src="/images/starlight/your-sky.webp";if(skyBack.decode)skyBack.decode().then(()=>{if(!$("skySheet").hidden)renderSky()}).catch(()=>{})}return skyBack.complete&&skyBack.naturalWidth?skyBack:null}
$("skyMap").addEventListener("click",e=>{const r=e.currentTarget.getBoundingClientRect(),qx=e.clientX-r.left,qy=e.clientY-r.top;let best=null,bd=40;mapCells.forEach(m=>{const d=Math.hypot(m.cx-qx,m.cy-qy);if(m.open&&d<bd){bd=d;best=m}});if(best){closeSheets();show(best.n)}});

/* Settings: Sound, Music, Haptics and the shared Reduce motion choice. */
function syncSettings(){$("optSound").checked=!!state.sound;$("optMusic").checked=!!state.music;$("optHaptics").checked=!!state.haptics;$("optMotion").checked=reduced()}
$("settingsBtn").addEventListener("click",()=>{syncSettings();openSheet("settingsSheet")});
$("optSound").addEventListener("change",e=>{state.sound=e.target.checked;save();syncSettings();music()});
$("optMusic").addEventListener("change",e=>{state.music=e.target.checked;save();music()});
$("optHaptics").addEventListener("change",e=>{state.haptics=e.target.checked;save();if(state.haptics)buzz("tap")});
$("optMotion").addEventListener("change",e=>{if(window.NTMotion)window.NTMotion.set(e.target.checked);else HTML.setAttribute("data-portfolio-motion",e.target.checked?"reduce":"full");wake()});

/* Music: a slow pentatonic drift over a soft pad, scheduled on the audio clock a few notes ahead. */
const mus={on:false,timer:0,step:0,pad:null};
function music(){const want=state.music&&state.sound&&!D.hidden,J=window.NTJuice,m=J&&J.mixer&&J.mixer();if(!m)return;
 if(want&&!mus.on){if(m.ctx.state!=="running")return;mus.on=true;const g=m.ctx.createGain();g.gain.value=0;g.connect(m.out);g.gain.setTargetAtTime(.05,m.ctx.currentTime,1.5);const o=m.ctx.createOscillator();o.type="triangle";o.frequency.value=110;o.connect(g);o.start();mus.pad={o,g};tick()}
 else if(!want&&mus.on){mus.on=false;clearTimeout(mus.timer);try{mus.pad.g.gain.setTargetAtTime(0,m.ctx.currentTime,.4);mus.pad.o.stop(m.ctx.currentTime+2)}catch(e){}}
 function tick(){if(!mus.on)return;const c=m.ctx,t=c.currentTime,f=[293.66,329.63,392,440,493.88,587.33][(mus.step*3+(mus.step>>2))%6],o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.03,t+.4);g.gain.exponentialRampToValueAtTime(.0001,t+3.6);o.connect(g);g.connect(m.out);o.start(t);o.stop(t+3.7);mus.step++;mus.timer=setTimeout(tick,2400)}}
D.addEventListener("pointerdown",()=>setTimeout(music,50),{once:true});D.addEventListener("visibilitychange",()=>{music();if(!D.hidden)wake()});

$("undoBtn").addEventListener("click",undo);$("restartBtn").addEventListener("click",restart);$("hintBtn").addEventListener("click",hint);
$("againBtn").addEventListener("click",()=>show(num));
$("nextBtn").addEventListener("click",()=>DAILY?DAILY.back():show(num+1));if(DAILY)$("skyBtn").style.display="none";
D.addEventListener("portfolio:settings",()=>{syncSettings();wake()});

// Opens straight into play: the first unsolved puzzle (a first visit starts at puzzle 1).
// /starlight/?wild (home's Today card) opens the next Wild Sky puzzle, once Wild Sky has been played.
syncSettings();resize();show(!DAILY&&/[?&]wild\b/.test(location.search)&&wildNext()>LAST+1?wildNext():startAt());
// A first-time player gets the shared first-play guide (public/coach.js).
if(firstVisit&&!AUTO&&!DAILY)window.NTCoach&&window.NTCoach.run("starlight",[{at:"#board",text:"Touch a star, then slide along the lines. Draw every line once, in one path!",until:"tap"}]);
save();
// Tests and tools: read-only peeks at the board.
window.StarlightGame={state:()=>({num,at:st.at,path:st.path.length,left:R.left(puzzle,st.used),solved,undos,hints}),puzzle:()=>puzzle,toScreen:i=>{const r=fxC.getBoundingClientRect(),n=puzzle.nodes[i];return {x:r.left+n[0]/360*r.width,y:r.top+n[1]/360*r.height}},solution:()=>R.solve(puzzle,st),hinted:()=>[hintK,hintK2],show,sfx:()=>sfxReady};
})();
