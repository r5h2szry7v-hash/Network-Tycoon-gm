// ---------------------------------------------------------------------------------------------
// Network Tycoon art pack: the richer layer of the road, loaded with import() after the road's first
// frame (drive.js dvLoadFx), so the first visit downloads nothing extra. Until it arrives, or if it
// fails, the road draws exactly as before. Look and motion rules: docs/NETWORK-TYCOON-ART-DIRECTION.md
// (section 15, the art pack). Everything that loops stops under reduced motion (A.still).
//   - Mack and Pooch from their rigged art: blinks with real lids, ears that twitch and trail in the
//     wind, a panting tongue, eyes that look around, paws, eyebrows and Pooch's swinging tag.
//   - Sky life: sun rays at the low sun, a passing flock of birds, a hot-air balloon on summer days,
//     a shooting star now and then at night.
//   - The world: chimney smoke, trees and palms that sway, a soft shade at the foot of each house and
//     a sunlit roof edge, window glints by day.
//   - The air: petals, leaves, snow or drifting seeds by season, and a warm glow at the golden hours.
// A is drive.js's window into the road (dvFxApi): live getters for the frame and its drawing helpers.
// ---------------------------------------------------------------------------------------------
import{loadRig,rigReady,drawRig}from'./rig.js';

const TAU=Math.PI*2,ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t),clamp=(v,a,b)=>v<a?a:v>b?b:v;
// A small deterministic random number generator, so the scenery is the same on every visit.
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}

export function install(A){
 const rigs={},fx={lite:false};
 // the rigged dogs, fetched after the pack itself (paths written out in full so the offline cache finds them);
 // bitmaps are made per size when first drawn
 for(const[id,url]of[['mack','/images/companions/mack-rig.svg'],['pooch','/images/companions/pooch-rig.svg']])loadRig(url).then(r=>{rigs[id]=r;rigReady(r,96*Math.min(2,devicePixelRatio||1));}).catch(e=>console.warn('Rig did not load',id,e));

 // ----- Frame rate guard: drop the extras (particles, birds, smoke) on a phone that cannot keep up -----
 let slow=0;
 // Called once a frame with the frame time; two seconds under about 40 fps switch to lite until the page reloads.
 fx.frame=dt=>{if(fx.lite||!dt)return;slow=dt>.026?slow+dt:Math.max(0,slow-dt*.5);if(slow>2)fx.lite=true;};

 // ----- Mack and Pooch, part by part ------------------------------------------------------------
 const motion={mack:{pant:7.2,ear:{l:0,r:0},next:1.5,blinks:[],blinkAt:1.2,look:[0,0],lookTo:[0,0],lookAt:2,tap:6},pooch:{pant:8.6,ear:{l:0,r:0},next:2.6,blinks:[],blinkAt:2.4,look:[0,0],lookTo:[0,0],lookAt:3.1,tap:9,tag:0,tagV:0}};
 const off=document.createElement('canvas'),oc=off.getContext('2d');
 // Lid closure 0..1 for a blink that started at b: shut in 60 ms, hold 40 ms, open in 70 ms.
 const lid=(t,b)=>{const u=t-b;return u<0||u>.17?0:u<.06?ease(u/.06):u<.1?1:1-ease((u-.1)/.07);};
 // The pose of every part at time t, from the dog's own idle motion and the road's reaction (dog.react).
 function pose(id,dog,t,dt){
  const m=motion[id],P={},r=dog.react,doze=A.dogMode==='doze',breath=Math.sin((t/(dog.period*(doze?2.4:1))+dog.off)*TAU);
  if(A.still)return P;
  // blinks: lids, every 2.8-6 s, sometimes twice; sleepy half-lids while dozing
  if(t>=m.blinkAt){m.blinks=Math.random()<.22?[t,t+.28]:[t];m.blinkAt=t+2.8+Math.random()*3.2;}
  let shut=Math.max(0,...m.blinks.map(b=>lid(t,b)));if(doze)shut=Math.max(shut,.42+.06*breath);
  P['lid-l']={t:shut};P['lid-r']={t:shut};
  // eyes wander now and then; a "look" reaction sends them toward the event
  if(t>=m.lookAt){m.lookTo=Math.random()<.45?[0,0]:[(Math.random()-.5)*6,(Math.random()-.5)*3];m.lookAt=t+1.6+Math.random()*3.4;}
  let lx=m.lookTo[0],ly=m.lookTo[1];
  // ears: a twitch every few seconds (a quick flick that settles), plus trailing in the wind while driving
  if(t>=m.next){m.ear[Math.random()<.5?'l':'r']=t;m.next=t+2.5+Math.random()*4.5;}
  const flick=s=>{const u=t-s;return u<0||u>.6?0:Math.sin(u*28)*Math.exp(-u*7);},wind=A.moving?Math.sin(t*2.1+dog.off*5)*.035+Math.sin(t*5.3)*.012:0,lean=A.lean*1.6;
  let earL=.16*flick(m.ear.l)+wind-lean,earR=-.16*flick(m.ear.r)-wind-lean,head=Math.sin(t*.9+dog.off*3)*.012,headY=breath*-1.2,brow=0,tongue=Math.sin(t*m.pant)*.05,tongueS=1+.05*Math.sin(t*m.pant+.6),pawL=0,pawR=0;
  // an idle paw tap now and then (Pooch more often)
  if(t>=m.tap){m.tapT=t;m.tap=t+7+Math.random()*7;}if(m.tapT){const u=t-m.tapT;if(u<.7){const h=Math.abs(Math.sin(u*TAU*1.45))*(1-u/.7)*7;if(id==='pooch')pawR=-h;else pawL=-h;}}
  if(r){const p=(t-r.t0)/r.dur,e=p<.2?ease(p/.2):p>.75?ease((1-p)/.25):1;if(p>=0&&p<1){
   if(r.kind==='hop'||r.kind==='bounce'){const j=Math.abs(Math.sin(p*Math.PI*(r.kind==='bounce'?2:1)));brow=-5*e;earL+=.22*j;earR-=.22*j;pawL=pawR=-6*j;tongueS+=.08*j;}
   else if(r.kind==='wiggle'){head+=Math.sin(p*Math.PI*6)*.08*(1-p);earL+=Math.sin(p*Math.PI*6+1)*.14*(1-p);earR+=Math.sin(p*Math.PI*6+2)*.14*(1-p);brow=-3*e;}
   else if(r.kind==='tilt'){head+=.1*e*r.dir;earL+=.12*e*r.dir;earR+=.12*e*r.dir;brow=-4*e;lx=3*r.dir*e;}
   else if(r.kind==='look'){lx=5*r.dir*e;ly=-.5*e;head+=.04*e*r.dir;brow=-2*e;}
   else if(r.kind==='duck'){earL-=.2*e;earR+=.2*e;brow=3*e;ly=-1.6*e;tongueS-=.25*e;}}}
  const k=Math.min(1,dt*7);m.look[0]+=(lx-m.look[0])*k;m.look[1]+=(ly-m.look[1])*k;
  P.head={r:head,y:headY};P['ear-l']={r:clamp(earL,-.24,.24)};P['ear-r']={r:clamp(earR,-.24,.24)};P['pupil-l']={x:m.look[0],y:m.look[1]};P['pupil-r']={x:m.look[0],y:m.look[1]};
  P['eyebrow-l']={y:brow};P['eyebrow-r']={y:brow};P.tongue={r:clamp(tongue,-.12,.12),sy:clamp(tongueS,.7,1.15)};P['paw-l']={y:pawL};P['paw-r']={y:pawR};
  // Pooch's tag: a pendulum pushed by the road's bumps and curves
  if(id==='pooch'){const push=(A.moving?Math.sin(t*13)*.9+Math.sin(t*5.3)*.6:0)+A.lean*14+(r&&r.kind!=='duck'?Math.sin((t-r.t0)*9)*4:0);m.tagV+=(-m.tag*40-m.tagV*3+push)*dt;m.tag+=m.tagV*dt;P.tag={r:clamp(m.tag,-.3,.3)};}
  return P;
 }
 // Draws one dog (drive.js dvDog hands over its whole-body pose P). Returns false while the rig is not ready.
 fx.dog=(id,cx,sill,w,P)=>{const rig=rigs[id];if(!rig)return false;const c=A.c,dog=A.dogs[id],t=performance.now()/1000,m=motion[id],dt=Math.min(.1,t-(m.t||t));m.t=t;
  const s=c.getTransform().a,px=Math.max(24,Math.round(w*s)),h=w*rig.box[3]/rig.box[2],ph=Math.ceil(h*s*1.25)+8,pw=Math.ceil(px*1.3)+8;
  if(off.width<pw||off.height<ph){off.width=Math.max(off.width,pw);off.height=Math.max(off.height,ph);}oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,pw,ph);
  if(!drawRig(oc,rig,pose(id,dog,t,dt),pw/2,ph-4,px,1))return false;
  c.save();if(A.night>.1)c.filter=`brightness(${(1-A.night*.3).toFixed(2)}) saturate(${(1-A.night*.2).toFixed(2)})`;
  c.translate(cx+P.dx,sill+h*.08+P.dy);c.rotate(P.rot);c.scale(P.sx,P.sy);c.drawImage(off,0,0,pw,ph,-pw/2/s,-(ph-4)/s,pw/s,ph/s);c.restore();return true;};

 // ----- Sky life ------------------------------------------------------------------------------------
 const flock={at:6,x:0,y:0,n:0,dir:1,seed:1},star={at:9,t0:-9,x:0,y:0},balloon={x:.7,seed:3};
 // Sun rays, birds, the balloon and shooting stars, drawn right after the sky (behind the hills).
 fx.sky=(tod,weather,look)=>{const c=A.c,W=A.W,HY=A.HY,t=A.now,night=A.night,sun=A.sun;
  // soft rays fanning from a low sun (morning and the golden hour), turning slowly
  if(sun&&!weather.on&&sun[2]>.15){const[sx,sy,warm]=sun,a=.09*warm*(1-night);c.save();c.globalCompositeOperation='lighter';c.translate(sx,sy);c.rotate(A.still?0:t*.02);
   for(let i=0;i<9;i++){c.rotate(TAU/9);const g=c.createLinearGradient(0,0,W*.9,0);g.addColorStop(0,`rgba(255,220,160,${a})`);g.addColorStop(1,'rgba(255,220,160,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(W*.9,-W*.07);c.lineTo(W*.9,W*.07);c.fill();}c.restore();}
  if(A.still||fx.lite)return;
  // a summer-day balloon drifting far away, behind the clouds' haze
  if(look.season==='summer'&&night<.3&&!weather.on){const bx=((balloon.x+t*.0035)%1.3-.15)*W,by=HY*.42+Math.sin(t*.4)*4,s=11,col=A.mix(A.sky[1],[255,255,255],.3);c.save();c.globalAlpha=.85*(1-night/.3);
   const g=c.createRadialGradient(bx-s*.35,by-s*.4,1,bx,by,s);g.addColorStop(0,'#ffd36b');g.addColorStop(1,'#e88f3a');c.fillStyle=g;c.beginPath();c.ellipse(bx,by,s*.82,s,0,0,TAU);c.fill();
   c.fillStyle='rgba(34,203,182,.85)';c.beginPath();c.ellipse(bx,by,s*.3,s*.98,0,0,TAU);c.fill();c.strokeStyle=A.raw(col,.7);c.lineWidth=.6;c.beginPath();c.moveTo(bx-s*.5,by+s*.75);c.lineTo(bx-2.5,by+s*1.5);c.moveTo(bx+s*.5,by+s*.75);c.lineTo(bx+2.5,by+s*1.5);c.stroke();c.fillStyle='#8a5a2b';c.fillRect(bx-2.5,by+s*1.5,5,3.5);c.restore();}
  // a little flock crossing the sky by day, every half minute or so
  if(night<.35&&!weather.on){if(t>flock.at){flock.at=t+24+Math.random()*30;flock.t0=t;flock.dir=Math.random()<.5?-1:1;flock.y=HY*(.18+Math.random()*.32);flock.n=3+(Math.random()*4|0);flock.seed=Math.random()*1e6|0;}
   const u=(t-flock.t0)/14;if(u>=0&&u<1){const r=rng(flock.seed),x0=flock.dir>0?-30+u*(W+60):W+30-u*(W+60),col=A.raw(A.mix(A.sky[0],[30,34,52],.65),.75);c.strokeStyle=col;c.lineWidth=1.3;c.lineCap='round';
    for(let i=0;i<flock.n;i++){const bx=x0-flock.dir*(i*11+r()*6),by=flock.y+Math.abs(i-flock.n/2)*5+r()*4+Math.sin(t*1.3+i)*2,f=Math.sin(t*9+i*1.7),w=4.5+r()*1.5;c.beginPath();c.moveTo(bx-w,by-f*2.6);c.quadraticCurveTo(bx-w*.4,by-1.5-f*1.2,bx,by);c.quadraticCurveTo(bx+w*.4,by-1.5-f*1.2,bx+w,by-f*2.6);c.stroke();}c.lineCap='butt';}}
  // a shooting star now and then on clear nights
  if(night>.75&&!weather.on){if(t>star.at){star.at=t+14+Math.random()*22;star.t0=t;star.x=W*(.15+Math.random()*.7);star.y=HY*(.08+Math.random()*.3);}
   const u=(t-star.t0)/.9;if(u>=0&&u<1){const x=star.x+u*120,y=star.y+u*46,g=c.createLinearGradient(x-60,y-23,x,y);g.addColorStop(0,'rgba(255,255,240,0)');g.addColorStop(1,`rgba(255,255,240,${.85*Math.sin(u*Math.PI)})`);c.strokeStyle=g;c.lineWidth=1.6;c.beginPath();c.moveTo(x-60,y-23);c.lineTo(x,y);c.stroke();}}
 };

 // ----- The world ----------------------------------------------------------------------------------
 // How far a tree's crown leans in the breeze, in world units at the top of the tree (0 under reduced motion).
 fx.sway=s=>A.still?0:Math.sin(A.now*(1.1+s*.5)+s*40)*26+Math.sin(A.now*2.7+s*17)*8;
 // Chimney smoke: a few soft puffs rising and drifting with the wind, from (x, y) at scale k.
 fx.smoke=(x,y,k,s)=>{if(fx.lite||k<.012)return;const c=A.c,t=A.now,base=A.mix([236,236,240],A.sky[1],.25);
  for(let i=0;i<5;i++){const u=A.still?i/5:((t*.22+i/5+s)%1),r=(34+u*110)*k,a=(1-u)*(u<.15?u/.15:1)*.42*(1-A.fog*.8);if(a<.02)continue;c.fillStyle=A.col(A.mix(base,[255,255,255],1-u),a);A.circ(x+(u*u*190+Math.sin(u*6+s*9)*28)*k,y-u*520*k,r);}};
 // A house's extras once it is drawn: a soft shade along its foot, a sunlit edge on the roof's ridge, and glints
 // on the windows by day. L, R, T: the front wall; ay: the roof peak; k: scale.
 fx.house=(x,y,k,L,R,T,ay,mute)=>{if(k<.01)return;const c=A.c,day=1-A.night,w=R-L;
  const g=c.createLinearGradient(0,y-60*k,0,y);g.addColorStop(0,'rgba(40,30,20,0)');g.addColorStop(1,`rgba(40,30,20,${.22*(1-A.fog)})`);c.fillStyle=g;c.fillRect(L,y-60*k,w,60*k);
  if(day>.2&&!mute){c.strokeStyle=A.col([255,244,214],.55*day*(1-A.fog));c.lineWidth=Math.max(.6,9*k);c.lineCap='round';c.beginPath();c.moveTo(L-20*k,T+10*k);c.lineTo(x,ay+6*k);c.stroke();c.lineCap='butt';
   if(w>30){c.fillStyle=`rgba(255,255,255,${.35*day*(1-A.fog)})`;for(const wx of[x-150*k,x+150*k]){c.beginPath();c.moveTo(wx-50*k,y-130*k);c.lineTo(wx-30*k,y-205*k);c.lineTo(wx-10*k,y-205*k);c.lineTo(wx-30*k,y-130*k);c.fill();}}}};

 // Storybook clouds: a shaded base, a lit body lifted a little above it, and a soft highlight on the side
 // toward the sun. pf: the cloud's puffs [dx, dy, r]; wa: lit color, cs: shade color, al: opacity.
 fx.cloud=(pf,x,y,s,wa,cs,al)=>{const c=A.c,t=A.now,lift=A.still?0:Math.sin(t*.35+x*.01)*.04,
  // one path per layer, filled once, so overlapping puffs never stack their transparency into rings
  blob=(f,dx,dy,k)=>{c.beginPath();for(const p of pf){if(!f(p))continue;const px=x+p[0]*s+dx*p[2]*s,py=y+p[1]*s+dy*p[2]*s,r=p[2]*s*k;c.moveTo(px+r,py);c.arc(px,py,r,0,TAU);}c.fill();},all=()=>true;
  c.fillStyle=A.raw(A.mix(cs,[120,130,160],.18),al*.8*(1-A.night*.5));blob(all,0,.16,1);
  c.fillStyle=A.raw(wa,al);blob(all,0,-.06,.9+lift);
  c.fillStyle=A.raw(A.mix(wa,[255,255,255],.6),al*.4*(1-A.night*.85));blob(p=>p[1]<-6,-.28,-.34,.5);};
 // A fuller deciduous tree: a shaded crown behind, the lit crown, small leafy highlights toward the light, and
 // a few leaf clumps that catch the breeze. g: leaf color; kk: scale. Returns true (drawn).
 fx.tree=(x,y,kk,s,g,snow)=>{const c=A.c,sw=fx.sway(s)*kk;A.shadow(x+50*kk,y,210*kk,32*kk);
  const tg=c.createLinearGradient(x-22*kk,0,x+22*kk,0);tg.addColorStop(0,A.col([132,96,64]));tg.addColorStop(1,A.col([92,64,44]));c.fillStyle=tg;c.beginPath();c.moveTo(x-26*kk,y);c.lineTo(x-14*kk,y-300*kk);c.lineTo(x+14*kk,y-300*kk);c.lineTo(x+26*kk,y);c.fill();
  const B=[[0,-500,180],[-130,-380,150],[130,-388,155],[-60,-300,130],[70,-305,135],[0,-400,175]],lean=b=>sw*(-b[1])/480;
  c.fillStyle=A.col(A.dk(g,.62));for(const b of B)A.circ(x+b[0]*kk+lean(b)+14*kk,y+b[1]*kk+22*kk,b[2]*kk);
  for(const b of B){const cx=x+b[0]*kk+lean(b),cy=y+b[1]*kk,r=b[2]*kk;if(r>4){const gr=c.createRadialGradient(cx-r*.4,cy-r*.45,r*.1,cx,cy,r);gr.addColorStop(0,A.col(A.dk(g,1.3)));gr.addColorStop(.7,A.col(g));gr.addColorStop(1,A.col(A.dk(g,.82)));c.fillStyle=gr;}else c.fillStyle=A.col(g);A.circ(cx,cy,r);}
  if(kk*700>18){const r=rng((s*1e6)|0);c.fillStyle=A.col(A.dk(g,1.42),.8);for(let i=0;i<9;i++){const b=B[i%B.length],a=-2.4+r()*1.6,d=b[2]*(.35+r()*.45);A.circ(x+b[0]*kk+lean(b)*1.15+Math.cos(a)*d*kk,y+b[1]*kk+Math.sin(a)*d*kk,(14+r()*16)*kk);}}
  if(snow){c.fillStyle=A.col([250,252,255]);A.ell(x+sw*1.2,y-640*kk,130*kk,42*kk);A.ell(x-130*kk+sw,y-500*kk,80*kk,26*kk);A.ell(x+130*kk+sw,y-505*kk,80*kk,26*kk);}
  return true;};
 // Test hook: which rigged dogs are ready to draw.
 fx.rigs=()=>Object.keys(rigs);

 // ----- The air -------------------------------------------------------------------------------------
 const motes=[];let moteKind='';
 // Petals, leaves, snow or seeds by season, a warm wash at the golden hours and a bloom where the sun meets the
 // horizon. Drawn over the world, under the labels.
 fx.post=(dt,look,weather)=>{const c=A.c,W=A.W,H=A.H,HY=A.HY,night=A.night,sun=A.sun;
  if(sun&&sun[2]>.2&&!weather.on){const[sx,sy,warm]=sun,a=.18*warm*(1-night);c.save();c.globalCompositeOperation='soft-light';const g=c.createLinearGradient(sx<W/2?0:W,0,sx<W/2?W:0,0);g.addColorStop(0,`rgba(255,170,90,${a*2})`);g.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();
   if(sy>HY-HY*.35){c.save();c.globalCompositeOperation='lighter';const b=c.createRadialGradient(sx,HY,0,sx,HY,W*.5);b.addColorStop(0,`rgba(255,190,120,${.22*warm*(1-night)})`);b.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=b;c.fillRect(0,HY-W*.5,W,W);c.restore();}}
  if(A.still||fx.lite||weather.on)return;
  const kind=look.season==='winter'?'snow':look.season==='autumn'?'leaf':look.season==='spring'?'petal':night<.5?'seed':'';
  if(kind!==moteKind){moteKind=kind;motes.length=0;}if(!kind)return;
  const n=kind==='snow'?46:kind==='seed'?14:20;while(motes.length<n)motes.push({x:Math.random()*W,y:Math.random()*H,v:.4+Math.random()*.6,p:Math.random()*TAU,s:.6+Math.random()*.8});
  const wind=-A.lean*120;
  for(const m of motes){m.p+=dt*(1.2+m.v);m.y+=dt*(kind==='snow'?26:kind==='seed'?-6:34)*m.v;m.x+=dt*(Math.sin(m.p)*18+wind+(kind==='seed'?10:0));
   if(m.y>H+10||m.y<HY*.3||m.x<-20||m.x>W+20){m.x=Math.random()*W;m.y=kind==='seed'?HY+Math.random()*(H-HY):-8;}
   const fade=Math.min(1,(m.y-HY*.3)/40);
   if(kind==='snow'){c.fillStyle=`rgba(255,255,255,${.75*fade})`;A.circ(m.x,m.y,1.1+m.s*1.3);}
   else if(kind==='seed'){c.fillStyle=`rgba(255,250,225,${.55*fade*(1-night)})`;A.circ(m.x,m.y,1+m.s*.6);}
   else{c.save();c.translate(m.x,m.y);c.rotate(m.p);c.scale(1,Math.sin(m.p*1.7));c.fillStyle=kind==='petal'?`rgba(246,184,203,${.9*fade})`:`rgba(${m.s>1?224:201},${m.s>1?145:95},${m.s>1?58:50},${.9*fade})`;c.beginPath();c.ellipse(0,0,3.2*m.s,1.7*m.s,0,0,TAU);c.fill();c.restore();}}
 };
 return fx;
}
