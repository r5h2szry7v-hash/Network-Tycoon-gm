// ---------------------------------------------------------------------------------------------
// Home scene (lazy, with art/pack.js): once the art pack is in, the picture at the top of the Network
// Tycoon home screen becomes a live little drive: the sky at your own time of day, your vehicle with
// Mack and Pooch, trees and houses gliding past. The plain picture stays underneath until the first
// frame is ready. Under reduced motion it draws one still frame. Tap the scene and the dogs hop.
// ---------------------------------------------------------------------------------------------
export function homeArt(A,fx){
 let cv=null,raf=0,opt=null,last=0,props=null;
 const clockTod=()=>{const d=new Date();return(d.getHours()+d.getMinutes()/60)/24;};
 const stop=()=>{cancelAnimationFrame(raf);clearTimeout(raf);raf=0;};
 // Trees, houses and poles along both sides, z = distance (1 is the bottom of the picture).
 const seed=()=>{props=[];let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<14;i++){const side=i%2?1:-1,kind=i%5===1||i%5===4?'house':i%7===3?'pole':'tree';props.push({z:1.4+i*.62,side,kind,s:rnd(),off:kind==='house'?.42+rnd()*.2:.12+rnd()*.4});}};
 // Starts (or stops, with no box) the scene in the hero box. o: season, vehicle, theme, logo from the save.
 fx.home=(box,o)=>{if(!box||!o){stop();cv?.classList.remove('on');return;}opt=o;if(!props)seed();
  if(!cv||!box.contains(cv)){cv=document.createElement('canvas');cv.className='nh-live';cv.setAttribute('aria-hidden','true');cv.addEventListener('click',()=>{A.react('pooch','hop',{amp:1.1});A.react('mack','tilt',{delay:.25,dir:1});if(A.reduce())draw(performance.now());});box.append(cv);}
  stop();last=performance.now();let drew=false;
  // Draws while home shows (one still frame under reduced motion, then a slow check), and takes the canvas away once home hides.
  const loop=t=>{if(!cv?.isConnected||document.getElementById('home')?.classList.contains('hidden')){raf=0;cv?.remove();cv=null;return;}if(!A.reduce()){draw(t);drew=true;raf=requestAnimationFrame(loop);}else{if(!drew){draw(t);drew=true;}raf=setTimeout(()=>loop(performance.now()),1000);}};raf=requestAnimationFrame(loop);};
 const draw=t=>{const still=A.reduce(),dt=Math.min(.1,Math.max(0,(t-last)/1000));last=t;
  const ok=A.paint(cv,()=>{const c=A.c,W=A.W,H=A.H,HY=Math.round(H*.5);A.set({hy:HY,s:H,bg:'hills',now:t/1000,moving:!still,cz:9000});A.initBG();
   const look={season:opt.season,theme:opt.theme,tree:opt.theme==='tropical'?'palm':opt.theme==='mountain'?'pine':'round'};
   const tod=A.light(clockTod());A.drawSky(tod,{due:false,on:false});fx.frame(dt);fx.sky(tod,{on:false},look);A.drawBG(look);
   // ground, then the road running to the horizon
   const g=A.ground[look.season]??A.ground.summer,gy=HY+4,gg=c.createLinearGradient(0,gy,0,H);gg.addColorStop(0,A.col(g[1]));gg.addColorStop(1,A.col(A.dk(g[0],.92)));c.fillStyle=gg;c.fillRect(0,gy,W,H-gy);
   const half=p=>W*.46*p,Y=p=>gy+(H+8-gy)*p;
   c.fillStyle=A.col([216,212,200]);A.poly(W/2-3,gy,W/2+3,gy,W/2+half(1.18),Y(1.12),W/2-half(1.18),Y(1.12));
   c.fillStyle=A.col([92,96,108]);A.poly(W/2-2,gy,W/2+2,gy,W/2+half(1.1),Y(1.12),W/2-half(1.1),Y(1.12));
   c.strokeStyle=A.col([238,238,232]);c.lineWidth=2;for(const s of[-1,1]){c.beginPath();c.moveTo(W/2+s*1.5,gy);c.lineTo(W/2+s*half(1.02),Y(1.12));c.stroke();}
   const roll=still?0:(t/1000*1.1)%1.2;c.fillStyle=A.col([247,206,88]);for(let i=0;i<14;i++){const z1=1+i*1.2-roll,z2=z1+.55;if(z1<.9)continue;const p1=1/z1,p2=1/z2;A.poly(W/2-1.6*p1*3,Y(p1),W/2+1.6*p1*3,Y(p1),W/2+1.6*p2*3,Y(p2),W/2-1.6*p2*3,Y(p2));}
   // the roadside, far to near, gliding toward us
   if(!still)for(const q of props){q.z-=dt*1.1;if(q.z<1.05){q.z+=props.length*.62;q.s=(q.s*7.31+.17)%1;}}
   for(const q of[...props].sort((a,b)=>b.z-a.z)){const p=1/q.z,x=W/2+q.side*(half(p)+q.off*W*p),y=Y(p);
    if(q.kind==='tree')A.tree(x,y,p*H/1300,q.s,look);
    else if(q.kind==='house'){if(q.z>1.7){A.set({hy:HY,s:H,bg:'hills',now:t/1000,moving:!still,cz:q.z*4000});A.house(x,y,p*H/1900,{s:q.s,chimney:q.s>.4},{share:.75,snow:look.season==='winter',conn:true});}}
    else{c.fillStyle=A.col([120,92,64]);c.fillRect(x-1.5*p*3,y-120*p,3*p*3,120*p);c.fillRect(x-14*p*3,y-112*p,28*p*3,2*p*3);}}
   // your vehicle with Mack and Pooch
   const u=Math.min(W*.0019,H*.0046),bob=still?0:Math.sin(t/1000*13)*.6+Math.sin(t/1000*5.3)*.4,vx=W/2,vy=H-10+bob;
   if(A.night>.05){c.save();c.globalCompositeOperation='lighter';const lg=c.createLinearGradient(0,vy,0,gy);lg.addColorStop(0,`rgba(255,232,180,${.38*A.night})`);lg.addColorStop(1,'rgba(255,232,180,0)');c.fillStyle=lg;A.poly(vx-40*u,vy-28*u,vx+40*u,vy-28*u,W/2+20,gy,W/2-20,gy);c.restore();}
   c.save();c.translate(vx,vy);c.scale(u,u);const tl=A.rear(opt.vehicle,0);c.restore();for(const[lx,ly]of tl)A.glow(vx+lx*u,vy+ly*u,(20+36*A.night)*u,[255,40,50],.28+.5*A.night);
   A.lights();fx.post(dt,look,{on:false});
   const vg=c.createRadialGradient(W/2,H*.5,H*.35,W/2,H*.5,W*.8);vg.addColorStop(0,'rgba(0,0,10,0)');vg.addColorStop(1,`rgba(0,0,20,${.1+A.night*.25})`);c.fillStyle=vg;c.fillRect(0,0,W,H);
  },still);
  if(ok&&!cv.classList.contains('on'))cv.classList.add('on');};
}
