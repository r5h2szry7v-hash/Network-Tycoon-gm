
// ---------------------------------------------------------------------------------------------
// Depot look: the depot yard scene at the top of the Depot (same sky and time of day as the road,
// the truck parked at the garage, Mack and Pooch dozing in the back) and the Depot's card styles,
// following docs/NETWORK-TYCOON-ART-DIRECTION.md. Uses the 2.5D drawing helpers in drive.js.
let dyCanvas=null,dyCtx=null,dyFrame=0,dyW=0,dyH=0,dyWake=0,dyZ=[],dyLast=0;
function dyStyle(){
 if($('depot-look-style'))return;const st=document.createElement('style');st.id='depot-look-style';st.textContent=`
#route-view .rv-frame[data-screen="depot"]{background:linear-gradient(180deg,#e9f2f0 0,#f4f2eb 420px)}
#route-view .dp-main{padding-top:0}
.dp-yard{position:relative;height:200px;margin:0 -10px 4px;overflow:hidden;cursor:pointer;border-radius:0 0 22px 22px;box-shadow:0 8px 22px rgba(23,49,67,.16)}
.dp-yard canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.dp-yard .dp-paused{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 20px);margin:0;padding:6px 12px;border-radius:999px;background:rgba(12,18,34,.66);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.18);color:#fff;font:700 12px system-ui,-apple-system,sans-serif;white-space:nowrap;pointer-events:none}
#route-view .dp-sec{margin:18px 2px 8px;font:800 16px system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;color:#173143}
#route-view .dp-needs .dp-sec{margin-top:12px}
#route-view :is(.dp-card,.dp-room,.dp-tile,.dp-row,.dp-need,.dp-tech){border:1px solid #e1e8e6;border-radius:16px;background:#fff;box-shadow:0 1px 0 rgba(23,49,67,.05),0 6px 16px rgba(23,49,67,.06)}
#route-view .dp-need{--tone:#c98a0e;--tone-bg:#fff3d6;grid-template-columns:44px 1fr auto;gap:12px;padding:10px 12px 10px 10px;margin:0 0 8px;min-height:60px}
#route-view .dp-need.tone-bad{--tone:#d13f3e;--tone-bg:#fde6e3}#route-view .dp-need.tone-good{--tone:#16896a;--tone-bg:#ddf4ec}
#route-view .dp-need>span:first-child{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:var(--tone-bg);font-size:22px}
#route-view .dp-need strong{font:800 14px system-ui,-apple-system,sans-serif}#route-view .dp-need b{color:var(--tone);font-size:22px}
#route-view .dp-need{position:relative;overflow:hidden}#route-view .dp-need::before{content:'';position:absolute;left:0;top:12px;bottom:12px;width:4px;border-radius:0 4px 4px 0;background:var(--tone)}
#route-view .dp-allclear{border-radius:16px;background:#ddf4ec;color:#0f6e56}
#route-view .dp-map .map-card{padding:6px;border-radius:20px;border:1px solid #e1e8e6;box-shadow:0 1px 0 rgba(23,49,67,.05),0 8px 20px rgba(23,49,67,.08)}
#route-view .dp-map .map-stage{border-radius:15px}
#route-view .dp-rooms{gap:10px}
#route-view .dp-room{grid-template-columns:48px 1fr;gap:2px 12px;min-height:90px;padding:12px}
#route-view .dp-room>span{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;font-size:26px;background:#fff3d6}
#route-view .dp-room:nth-child(2)>span{background:#ddf4ec}#route-view .dp-room:nth-child(3)>span{background:#e3eeff}#route-view .dp-room:nth-child(4)>span{background:#f3e8fb}
#route-view .dp-room strong{font-size:15px}
#route-view .dp-tile>span{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:#f1f5f4;font-size:22px}
#route-view .dp-plan{position:relative;padding:9px 12px 9px 28px;border-radius:14px;background:#fff;border:1px solid #e1e8e6}
#route-view .dp-plan::before{content:'';position:absolute;left:12px;top:15px;width:8px;height:8px;border-radius:50%;background:#22cbb6;box-shadow:0 0 0 4px #ddf4ec}
#route-view .dp-plan strong{font:800 12px system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;color:#173143}
#route-view .dp-drive{border-radius:16px;background:#127a5a;box-shadow:0 4px 0 #0b5a45,0 10px 20px rgba(19,128,94,.25)}
#route-view .dp-back,#route-view .dp-pager button,#route-view .dp-act,#route-view .dp-card-links button,#route-view .dp-step button,#route-view .dp-toggle{border-color:#d7e0de}
#route-view .dp-seg{background:#eef3f2}#route-view .dp-stats div{background:#f1f5f4}
#route-view .dp-bars{position:relative;height:64px;align-items:stretch;border-bottom:0}
#route-view .dp-bars::after{content:'';position:absolute;left:0;right:0;top:50%;border-top:1px solid #cfd9d6}
#route-view .dp-bars i{position:relative;background:none!important;border-radius:0}
#route-view .dp-bars i b{position:absolute;left:0;right:0}#route-view .dp-bars i.up b{bottom:50%;border-radius:4px 4px 0 0;background:#1d9e75}#route-view .dp-bars i.down b{top:50%;border-radius:0 0 4px 4px;background:#e5605d}
#route-view .dp-sheet{background:linear-gradient(180deg,#e9f2f0 0,#f4f2eb 360px)}#route-view .dp-sheet-district{background:#f7f8f5}
.dp-lotview{position:relative;height:150px;margin:0 0 12px;border-radius:16px;overflow:hidden;box-shadow:0 6px 16px rgba(23,49,67,.12)}.dp-lotview canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#route-view .dp-h{margin:14px 2px 8px;font:800 14px system-ui,-apple-system,sans-serif;color:#173143}
html.dark-mode #route-view .dp-sheet{background:#15232b}html.dark-mode #route-view .dp-sheet-district{background:#18272f}html.dark-mode #route-view .dp-h{color:#eef4f5}
html.dark-mode #route-view .rv-frame[data-screen="depot"]{background:linear-gradient(180deg,#12232b 0,#15232b 420px)}
html.dark-mode #route-view :is(.dp-card,.dp-room,.dp-tile,.dp-row,.dp-need,.dp-tech,.dp-plan,.dp-map .map-card){background:#1f3039;border-color:#34505c;box-shadow:0 6px 16px rgba(0,0,0,.25)}
html.dark-mode #route-view .dp-sec,html.dark-mode #route-view .dp-plan strong{color:#eef4f5}
html.dark-mode #route-view .dp-need{--tone-bg:#3a2f18}html.dark-mode #route-view .dp-need.tone-bad{--tone-bg:#43221f;--tone:#ff8f86}html.dark-mode #route-view .dp-need.tone-good{--tone-bg:#163a31;--tone:#5fd3a6}html.dark-mode #route-view .dp-need{--tone:#f0c674}
html.dark-mode #route-view .dp-room>span{background:#3a2f18}html.dark-mode #route-view .dp-room:nth-child(2)>span{background:#163a31}html.dark-mode #route-view .dp-room:nth-child(3)>span{background:#1e2f4a}html.dark-mode #route-view .dp-room:nth-child(4)>span{background:#33244a}
html.dark-mode #route-view .dp-tile>span,html.dark-mode #route-view .dp-stats div,html.dark-mode #route-view .dp-seg{background:#263a44}html.dark-mode #route-view .dp-allclear{background:#163a31;color:#9fe6c8}html.dark-mode #route-view .dp-bars::after{border-color:#3a515c}
`;document.head.append(st);
}
// The yard is drawn with the road's helpers: point them at the yard canvas for one frame.
function dyMount(){
 dyStyle();const main=rvRoot?.querySelector('.dp-main');if(!main)return;let yard=main.querySelector('.dp-yard');
 if(!yard){yard=document.createElement('div');yard.className='dp-yard';yard.setAttribute('role','img');yard.setAttribute('aria-label','Your truck parked at the depot. Mack and Pooch are taking a nap.');
  const paused=main.querySelector('.dp-paused');yard.innerHTML='<canvas></canvas>';if(paused)yard.append(paused);main.prepend(yard);
  dyCanvas=yard.querySelector('canvas');dyCtx=dyCanvas.getContext('2d');
  yard.addEventListener('click',()=>{dyWake=performance.now()+6000;dvDogReact('pooch','hop',{amp:1.1});dvDogReact('mack','tilt',{delay:.25,dir:1});if(shouldReduceMotion())dyDraw(performance.now());});}
}
function dyResize(){if(!dyCanvas)return false;const r=dyCanvas.getBoundingClientRect();if(!r.width)return false;const dpr=Math.min(2,window.devicePixelRatio||1);if(r.width!==dyW||r.height!==dyH){dyW=r.width;dyH=r.height;dyCanvas.width=Math.round(dyW*dpr);dyCanvas.height=Math.round(dyH*dpr);}return true;}
function dyStart(){dyMount();cancelAnimationFrame(dyFrame);const loop=t=>{if(ntScreen!=='depot'||!rvRoot||rvRoot.classList.contains('hidden'))return;dyDraw(t);if(!shouldReduceMotion())dyFrame=requestAnimationFrame(loop);};dyFrame=requestAnimationFrame(loop);}
function dyStop(){cancelAnimationFrame(dyFrame);dyFrame=0;}
function dyDraw(t){
 if(!game||!dyResize())return;
 const saved={ctx:rvCtx,w:rvW,h:rvH,dpr:rvDpr,hy:dvHY,s:dvS,bg:dvBgTheme,blend:dvBgBlend,still:rvStill,now:dvNow,cz:dvCZ},dpr=Math.min(2,window.devicePixelRatio||1);
 rvCtx=dyCtx;rvW=dyW;rvH=dyH;rvDpr=dpr;rvStill=shouldReduceMotion();dvNow=t/1000;dvBgTheme='hills';dvBgBlend=1;
 try{dyScene(t);if(!dvFxAsked)dvLoadFx();}finally{rvCtx=saved.ctx;rvW=saved.w;rvH=saved.h;rvDpr=saved.dpr;dvHY=saved.hy;dvS=saved.s;dvBgTheme=saved.bg;dvBgBlend=saved.blend;rvStill=saved.still;dvNow=saved.now;dvCZ=saved.cz;}
}
function dyScene(t){
 const c=rvCtx,W=rvW,H=rvH;c.setTransform(rvDpr,0,0,rvDpr,0,0);dvHY=Math.round(H*.52);dvS=H;dvInitBG();
 const look=dvLook(),ph=artDayPhase(),tod=dvTod(ph.u);dvSky=dvSkyAt(tod);const e=Math.sin((tod-.25)*6.2832),dayF=dvEase(dvClamp((e+.1)/.38,0,1));dvNight=1-dayF;const warm=Math.exp(-Math.pow(e/.22,2))*.75,tint=dvMixA([.42,.46,.66],[1,1,1],dayF);
 dvTint=[tint[0],tint[1]*dvLerp(1,.86,warm),tint[2]*dvLerp(1,.72,warm)];dvFogC=dvMixA(dvSky[1],dvSky[0],.12);
 const dt=dvClamp((t-dyLast)/1000,0,.1);dyLast=t;dvDrawSky(tod,{due:false,on:false});if(dvFx){dvFx.frame(dt);dvFx.sky(tod,{on:false},look);}dvDrawBG(look);
 // ground and the paved yard
 dvFog=.08;const g=dvGround[look.season]??dvGround.summer,gy=dvHY+6;const gg=c.createLinearGradient(0,gy,0,H);gg.addColorStop(0,dvCol(g[1]));gg.addColorStop(1,dvCol(dvDk(g[0],.92)));c.fillStyle=gg;c.fillRect(0,gy,W,H-gy);
 dvFog=0;c.fillStyle=dvCol([118,122,132]);dvPoly(W*.06,H,W*.94,H,W*.8,gy+16,W*.16,gy+16);c.fillStyle=dvCol([238,238,232],.7);for(let i=0;i<4;i++){const x0=W*(.26+i*.15);dvPoly(x0,H,x0+3,H,x0+W*.05+2,gy+18,x0+W*.05,gy+18);}
 // trees behind and beside the depot
 const k=H/1500;dvCZ=9000;dvFog=.22;for(const[x,s,sc]of[[W*.04,.2,.75],[W*.95,.7,.85],[W*.86,.45,.6]])dvTree(x,gy+10,k*sc,s,look);dvFog=0;
 dyBuilding(W*.36,gy+14,k*.92,look);
 dvPole(W*.9,gy+44,k*.95,'yard',false);dvLast={};
 // cable reels by the wall
 for(const[x,y,r]of[[W*.07,gy+40,13],[W*.13,gy+44,10]]){c.fillStyle=dvCol([150,112,72]);dvCirc(x,y-r,r);c.fillStyle=dvCol([240,138,36]);dvCirc(x,y-r,r*.78);c.strokeStyle=dvCol([180,90,20],.6);c.lineWidth=1;for(const q of[.6,.42]){c.beginPath();c.arc(x,y-r,r*q,0,6.28);c.stroke();}c.fillStyle=dvCol([120,90,60]);dvCirc(x,y-r,r*.2);}
 dvFx?.yard(W,H,gy,look);
 // the truck, parked in front of the open door, with the dogs dozing
 const awake=performance.now()<dyWake,u=Math.min(W*.0023,H*.0058),vx=W*.72,vy=H-16;
 c.fillStyle='rgba(0,0,0,.18)';dvEll(vx,vy+2,62*u,8*u);
 dvDogMode=awake?null:'doze';c.save();c.translate(vx,vy);c.scale(u,u);const tl=dvRear(game.shop?.vehicle??'bucket',0);c.restore();dvDogMode=null;
 for(const[lx,ly]of tl)dvLight(vx+lx*u,vy+ly*u,(18+30*dvNight)*u,[255,40,50],.25+.4*dvNight);
 // Zz while they nap
 if(!awake&&!rvStill){const now=t/1000;if(!dyZ.length||now-dyZ.at(-1).t0>1.1)dyZ.push({t0:now,x:vx+(dyZ.length%2?16:-16)*u,y:vy-128*u});dyZ=dyZ.filter(z=>now-z.t0<3);
  c.font='800 12px system-ui,-apple-system,sans-serif';c.textAlign='center';for(const z of dyZ){const a=(now-z.t0)/3;c.fillStyle=`rgba(255,255,255,${(1-a)*.9})`;c.strokeStyle=`rgba(23,49,67,${(1-a)*.5})`;c.lineWidth=2.5;const x=z.x+Math.sin(a*6)*5,y=z.y-a*30,s=12+a*8;c.font=`800 ${s}px system-ui,-apple-system,sans-serif`;c.strokeText('z',x,y);c.fillText('z',x,y);}}
 else if(rvStill&&!awake){c.font='800 13px system-ui,-apple-system,sans-serif';c.textAlign='center';c.fillStyle='rgba(255,255,255,.9)';c.fillText('z z',vx,vy-108*u);}
 dvDrawLights();if(dvFx)dvFx.post(dt,look,{on:false});
 const vg=c.createRadialGradient(W/2,H*.5,H*.4,W/2,H*.5,W*.75);vg.addColorStop(0,'rgba(0,0,10,0)');vg.addColorStop(1,`rgba(0,0,20,${.16+dvNight*.28})`);c.fillStyle=vg;c.fillRect(0,0,W,H);
}
// The depot garage: two roll-up doors (one open and lit inside), a teal stripe and a rooftop sign.
function dyBuilding(x,y,k,look){
 const c=rvCtx,w=1500*k,h=640*k,L=x-w/2,R=x+w/2,T=y-h,wall=[240,232,216],snow=look.season==='winter';
 dvShadow(x+w*.08,y,w*.62,w*.05);dvSide(L,R,T,y,1800,dvDk(wall,.7));
 const g=c.createLinearGradient(0,T,0,y);g.addColorStop(0,dvCol(dvDk(wall,1.05)));g.addColorStop(1,dvCol(dvDk(wall,.88)));c.fillStyle=g;c.fillRect(L,T,w,h);
 c.fillStyle=dvCol(snow?[250,252,255]:[86,96,110]);c.fillRect(L-8*k,T-34*k,w+16*k,40*k);
 c.fillStyle=dvCol([24,190,172]);c.fillRect(L,T+70*k,w,34*k);c.fillStyle=dvCol([255,201,74]);c.fillRect(L,T+104*k,w,9*k);
 const dw=440*k,dh=400*k,d1=L+120*k,d2=R-120*k-dw,dy=y-dh;
 c.fillStyle=dvCol([196,202,210]);c.fillRect(d1,dy,dw,dh);c.fillStyle=dvCol([170,176,186]);for(let i=1;i<10;i++)c.fillRect(d1,dy+i*dh/10,dw,Math.max(.6,5*k));
 const lit=dvNight>.15;const ig=c.createLinearGradient(0,dy,0,y);ig.addColorStop(0,lit?dvGlowC([255,214,150]):dvCol([70,78,92]));ig.addColorStop(1,lit?dvGlowC([214,160,96]):dvCol([44,50,62]));c.fillStyle=ig;c.fillRect(d2,dy,dw,dh);
 c.fillStyle=dvCol([150,156,168]);c.fillRect(d2,dy,dw,40*k);c.fillStyle=lit?dvGlowC([140,100,60]):dvCol([36,40,50]);c.fillRect(d2+30*k,y-160*k,120*k,160*k);c.fillStyle=dvCol([240,138,36]);dvCirc(d2+dw-90*k,y-70*k,60*k);
 if(lit){dvLight(d2+dw/2,y-dh*.4,dw*.8,[255,200,120],.4*dvNight);dvLight(d2+dw/2,y+20*k,dw*.9,[255,196,120],.3*dvNight,.25);}
 for(const lx of[d1+dw/2,d2+dw/2]){c.fillStyle=dvCol([60,66,78]);c.fillRect(lx-34*k,dy-50*k,68*k,16*k);c.fillStyle=lit?dvGlowC([255,240,200]):dvCol([220,220,214]);c.fillRect(lx-24*k,dy-36*k,48*k,7*k);if(lit)dvLight(lx,dy-30*k,140*k,[255,220,150],.6*dvNight);}
 // rooftop sign
 const sw=640*k,sh=150*k,sx=x-sw/2,sy=T-34*k-sh-30*k;c.fillStyle=dvCol([86,96,110]);c.fillRect(sx+60*k,sy+sh,14*k,30*k);c.fillRect(sx+sw-74*k,sy+sh,14*k,30*k);
 dvRR(sx,sy,sw,sh,22*k);c.fillStyle=dvCol([23,49,67]);c.fill();const fs=Math.max(8,96*k);c.font=`800 ${fs}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=lit?dvGlowC([255,236,180]):dvGlowC([255,255,255]);c.fillText(`${game.companyLogo??'⚡'} DEPOT`,x,sy+sh/2+2*k);c.textBaseline='alphabetic';if(lit)dvLight(x,sy+sh/2,sw*.7,[255,220,150],.35*dvNight,.4);
 dvFx?.depot(x,y,k,{L,R,T,w,h,dw,dh,d1,d2,dy,sx,sy,sw,sh,lit,snow});
}
// ----- Neighborhood portrait: the same buildings you drive past, at the top of its sheet ----------
function dyLight(t){
 const tod=t??dvTod(artDayPhase().u);dvSky=dvSkyAt(tod);const e=Math.sin((tod-.25)*6.2832),dayF=dvEase(dvClamp((e+.1)/.38,0,1));dvNight=1-dayF;const warm=Math.exp(-Math.pow(e/.22,2))*.75,tint=dvMixA([.42,.46,.66],[1,1,1],dayF);
 dvTint=[tint[0],tint[1]*dvLerp(1,.86,warm),tint[2]*dvLerp(1,.72,warm)];dvFogC=dvMixA(dvSky[1],dvSky[0],.12);return tod;
}
// Paints into another canvas with the road's helpers: points them at cv for one call of fn (the Depot's
// neighborhood portrait, the stop scene's picture, the home scene). still: draw without motion.
function dyPaint(cv,fn,still=true){
 const r=cv?.getBoundingClientRect();if(!r?.width)return false;const dpr=Math.min(2,window.devicePixelRatio||1),pw=Math.round(r.width*dpr),ph=Math.round(r.height*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}
 const saved={ctx:rvCtx,w:rvW,h:rvH,dpr:rvDpr,hy:dvHY,s:dvS,bg:dvBgTheme,blend:dvBgBlend,still:rvStill,cz:dvCZ,cn:dvCN,now:dvNow,fog:dvFog};
 rvCtx=cv.getContext('2d');rvW=r.width;rvH=r.height;rvDpr=dpr;rvStill=still;
 try{fn();}finally{rvCtx=saved.ctx;rvW=saved.w;rvH=saved.h;rvDpr=saved.dpr;dvHY=saved.hy;dvS=saved.s;dvBgTheme=saved.bg;dvBgBlend=saved.blend;rvStill=saved.still;dvCZ=saved.cz;dvCN=saved.cn;dvNow=saved.now;dvFog=saved.fog;}return true;
}
// A still picture of a neighborhood in a canvas (marked data-lotpic so the art pack can repaint it).
function dyPaintLot(cv,id){if(!cv||!game||!byId(id))return;cv.dataset.lotpic=id;dyPaint(cv,()=>dyLotScene(id));}
function dyLotView(id){
 const sheet=rvRoot?.querySelector('[data-dp-sheet]'),head=sheet?.querySelector('.dp-sheet-head');if(!head||!game)return;
 let box=sheet.querySelector('.dp-lotview');if(!box){box=document.createElement('div');box.className='dp-lotview';box.setAttribute('aria-hidden','true');box.innerHTML='<canvas></canvas>';head.after(box);}
 dyPaintLot(box.querySelector('canvas'),id);
}
// The road's globals for the art pack's own scenes (the home scene), set inside a dyPaint call.
function dySet(o){rvCtx.setTransform(rvDpr,0,0,rvDpr,0,0);dvHY=o.hy;dvS=o.s;dvBgTheme=o.bg??'hills';dvBgBlend=1;dvNow=o.now??dvNow;dvFog=o.fog??0;dvCZ=o.cz??dvCZ;if('moving'in o)dvMoving=o.moving;}
function dyLotScene(id){
 const c=rvCtx,W=rvW,H=rvH,tp=byId(id);if(!tp)return;c.setTransform(rvDpr,0,0,rvDpr,0,0);dvHY=Math.round(H*.42);dvS=H;dvInitBG();
 const look=dvLook(id),tod=dyLight(),type=tp.type,lot={id,k:0,side:1},st=dvLotState(lot,look);if(!st)return;
 dvBgTheme=type==='mdu'||type==='business'?'town':type==='rural'?'farm':'hills';dvBgBlend=1;dvDrawSky(tod,{due:false,on:false});dvDrawBG(look);
 const gy=dvHY+6,roadY=H-24,g=dvGround[look.season]??dvGround.summer;dvFog=.06;
 const pad=type==='mdu'||type==='business'?dvPads.town:type==='rural'?(dvPads.farm[look.season]??dvPads.farm.summer):g;
 const gg=c.createLinearGradient(0,gy,0,roadY);gg.addColorStop(0,dvCol(pad[1]));gg.addColorStop(1,dvCol(pad[0]));c.fillStyle=gg;c.fillRect(0,gy,W,roadY-gy);
 dvFog=0;c.fillStyle=dvCol([216,214,206]);c.fillRect(0,roadY-5,W,5);c.fillStyle=dvCol([96,100,112]);c.fillRect(0,roadY,W,H-roadY);c.fillStyle=dvCol([247,206,88]);for(let x=8;x<W;x+=34)c.fillRect(x,roadY+10,18,3);
 // lay the neighborhood's parts out left to right by their place along the road, far ones higher and smaller
 const kBase=type==="mdu"?H/2300:type==="business"?H/1500:H/1080,parts=dvLotParts(lot,type).filter(p=>p.k!=='sign'&&!(p.k==='crane'&&!st.mute)),dzs=parts.map(p=>p.dz),lo=Math.min(...dzs),hi=Math.max(...dzs);
 const items=parts.map(p=>{const f=dvClamp((p.off-450)/2200,0,1);return{p,f,x:W*(.1+.8*((p.dz-lo)/Math.max(1,hi-lo))),y:roadY-6-f*(roadY-6-gy-4)*.55,k:kBase*(1-.42*f)};}).sort((a,b)=>b.f-a.f);
 for(const it of items){dvCZ=5200+it.f*6000;dvFog=it.f*.18;dvCN=40;dvDrawPart({p:it.p,lot,st},it.x,it.y,it.k,look);}
 dvFog=0;if(st.building)for(let i=0;i<4;i++)dvCone(W*(.22+i*.18),roadY-2,kBase*.9);
 dvDrawLights();
 const vg=c.createRadialGradient(W/2,H*.5,H*.35,W/2,H*.5,W*.7);vg.addColorStop(0,'rgba(0,0,10,0)');vg.addColorStop(1,`rgba(0,0,20,${.14+dvNight*.26})`);c.fillStyle=vg;c.fillRect(0,0,W,H);
}
