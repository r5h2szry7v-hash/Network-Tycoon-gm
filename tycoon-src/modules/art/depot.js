// ---------------------------------------------------------------------------------------------
// Depot art (lazy, with art/pack.js): the garage and yard at the top of the Depot, the isometric map
// and the Garage's top-down vehicle pictures. Same storybook rules as the road: soft light from the
// sun's side, small lived-in details and gentle motion that stops under reduced motion.
// ---------------------------------------------------------------------------------------------
const TAU=Math.PI*2,NS='http://www.w3.org/2000/svg';

export function depotArt(A,fx,lightSide){
 let door=null;
 // The garage: light across the wall, a sheen on the closed door, a workbench under a hanging lamp in the
 // open bay, a flag and a dish on the roof, a gloss on the sign and icicles in winter. o: dyBuilding's layout.
 fx.depot=(x,y,k,o)=>{const c=A.c,{L,R,T,w,h,dw,dh,d1,d2,dy,sx,sy,sw,sh,lit,snow}=o,ls=lightSide(),n=A.night,day=1-n*.7,t=A.now,still=A.still;
  c.save();c.beginPath();c.rect(L,T,w,h);c.clip();const g=c.createLinearGradient(L,0,R,0),hi=`rgba(255,248,230,${.2*day})`,sh0=`rgba(30,36,60,${.14+n*.08})`;g.addColorStop(0,ls<0?hi:sh0);g.addColorStop(.3,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(1,ls<0?sh0:hi);c.fillStyle=g;c.fillRect(L,T,w,h);
   const b=c.createLinearGradient(0,y-60*k,0,y);b.addColorStop(0,'rgba(20,24,36,0)');b.addColorStop(1,'rgba(20,24,36,.2)');c.fillStyle=b;c.fillRect(L,y-60*k,w,60*k);c.fillStyle='rgba(20,24,36,.16)';c.fillRect(L,T,w,10*k);c.restore();
  // closed door: a soft diagonal sheen
  c.save();c.beginPath();c.rect(d1,dy,dw,dh);c.clip();c.fillStyle=`rgba(255,255,255,${.16*day})`;A.poly(d1+dw*.55,dy,d1+dw*.75,dy,d1+dw*.35,y,d1+dw*.15,y);c.restore();
  // open bay: pegboard with tools, a workbench and a hanging lamp with its pool of light
  const bx=d2+170*k,bw=130*k;c.fillStyle=A.col([150,118,82]);c.fillRect(bx,y-270*k,bw,90*k);c.strokeStyle=A.col([60,48,36],.8);c.lineWidth=Math.max(.8,5*k);c.lineCap='round';
  c.beginPath();c.moveTo(bx+20*k,y-255*k);c.lineTo(bx+20*k,y-200*k);c.moveTo(bx+48*k,y-250*k);c.lineTo(bx+60*k,y-205*k);c.stroke();c.beginPath();c.arc(bx+92*k,y-232*k,16*k,0,TAU);c.stroke();c.lineCap='butt';
  c.fillStyle=A.col([120,86,56]);c.fillRect(bx-10*k,y-118*k,bw+20*k,14*k);c.fillStyle=A.col([80,60,40]);c.fillRect(bx,y-104*k,9*k,104*k);c.fillRect(bx+bw-9*k,y-104*k,9*k,104*k);
  c.fillStyle=A.col([66,140,200]);A.rr(bx+14*k,y-150*k,40*k,32*k,5*k);c.fill();c.fillStyle=A.col([240,138,36]);A.circ(bx+92*k,y-134*k,16*k);
  const lx=d2+dw*.5,ly=dy+80*k;c.strokeStyle=A.col([60,64,74]);c.lineWidth=Math.max(.6,3*k);c.beginPath();c.moveTo(lx,dy+40*k);c.lineTo(lx,ly);c.stroke();c.fillStyle=A.col([46,120,110]);A.poly(lx-24*k,ly+18*k,lx+24*k,ly+18*k,lx+12*k,ly,lx-12*k,ly);
  c.save();c.globalCompositeOperation='lighter';const cone=c.createLinearGradient(0,ly+18*k,0,y);const a=(lit?.36:.16)*(1+(still?0:Math.sin(t*1.3)*.04));cone.addColorStop(0,`rgba(255,226,160,${a})`);cone.addColorStop(1,'rgba(255,226,160,0)');c.fillStyle=cone;A.poly(lx-22*k,ly+18*k,lx+22*k,ly+18*k,lx+120*k,y,lx-120*k,y);c.restore();
  door={x:d2+dw*.5,y,k,closed:d1+dw*.5};
  // roof: a teal flag on a short pole and a small dish with a blinking light
  const fx0=L+90*k,top=T-34*k,fh=300*k,wave=still?0:t*3.2;c.fillStyle=A.col([110,116,128]);c.fillRect(fx0-3*k,top-fh,6*k,fh);c.fillStyle=A.col([24,190,172]);c.beginPath();c.moveTo(fx0+3*k,top-fh+6*k);
  for(let i=0;i<=8;i++){const u=i/8;c.lineTo(fx0+3*k+u*200*k,top-fh+6*k+Math.sin(u*4-wave)*16*k*u);}for(let i=8;i>=0;i--){const u=i/8;c.lineTo(fx0+3*k+u*200*k,top-fh+116*k+Math.sin(u*4-wave)*16*k*u-u*12*k);}c.closePath();c.fill();
  c.fillStyle=A.col([255,201,74]);c.beginPath();const fm=top-fh+61*k;c.moveTo(fx0+62*k,fm);c.lineTo(fx0+96*k,fm-24*k+Math.sin(2.4-wave)*5*k);c.lineTo(fx0+96*k,fm+24*k+Math.sin(2.4-wave)*5*k);c.closePath();c.fill();
  const dx=R-170*k;c.fillStyle=A.col([96,104,118]);c.fillRect(dx-4*k,top-70*k,8*k,70*k);c.save();c.translate(dx,top-80*k);c.rotate(-.5);c.fillStyle=A.col([236,240,244]);A.ell(0,0,46*k,20*k);c.fillStyle=A.col([200,206,214]);A.ell(4*k,3*k,34*k,13*k);c.restore();
  const blink=still||(t%1.6)<.5;c.fillStyle=blink?A.col([255,70,70]):A.col([120,40,40]);A.circ(dx+30*k,top-120*k,7*k);if(blink&&n>.2){c.save();c.globalCompositeOperation='lighter';const r=c.createRadialGradient(dx+30*k,top-120*k,0,dx+30*k,top-120*k,40*k);r.addColorStop(0,`rgba(255,80,80,${.5*n})`);r.addColorStop(1,'rgba(255,80,80,0)');c.fillStyle=r;c.fillRect(dx-10*k,top-160*k,80*k,80*k);c.restore();}
  c.strokeStyle=A.col([96,104,118]);c.lineWidth=Math.max(.6,3*k);c.beginPath();c.moveTo(dx+30*k,top-112*k);c.lineTo(dx+30*k,top-70*k);c.stroke();
  // sign gloss and winter icicles
  c.save();A.rr(sx,sy,sw,sh,22*k);c.clip();c.fillStyle=`rgba(255,255,255,${.1+.06*day})`;c.fillRect(sx,sy,sw,sh*.45);c.restore();
  if(snow){c.fillStyle=A.col([236,246,252]);for(let i=0,ix=L+20*k;ix<R-20*k;ix+=46*k,i++){const len=(18+(i*37)%26)*k;A.poly(ix,T+6*k,ix+12*k,T+6*k,ix+6*k,T+6*k+len);}}
 };
 // The yard in front of the garage: a dog bed and water bowl by the open door (the dogs are napping in
 // the truck), a couple of cones and some old oil stains.
 fx.yard=(W,H,gy,look)=>{if(!door)return;const c=A.c,k=door.k,s=k*2.2,bx=door.x-70*s,by=door.y+46*s;
  c.fillStyle='rgba(20,22,30,.12)';A.ell(W*.5,H-34,26,6);A.ell(W*.3,H-18,18,4);
  c.fillStyle='rgba(0,0,0,.18)';A.ell(bx,by+8*s,92*s,22*s);c.fillStyle=A.col([196,74,64]);A.ell(bx,by,90*s,30*s);c.fillStyle=A.col([246,232,206]);A.ell(bx,by-4*s,66*s,18*s);c.fillStyle=A.col([226,206,176]);A.ell(bx+8*s,by-2*s,40*s,9*s);
  const wx=bx+130*s,wy=by+18*s;c.fillStyle=A.col([60,120,190]);A.ell(wx,wy,30*s,12*s);c.fillStyle=A.col([150,206,240]);A.ell(wx,wy-3*s,22*s,7*s);c.fillStyle=A.col([255,255,255],.7);A.ell(wx-6*s,wy-4*s,6*s,2*s);
  for(const[cx,cy,cs]of[[door.closed-24*s,door.y+26*s,1],[door.closed+20*s,door.y+40*s,1.15]]){const r=10*s*cs;c.fillStyle='rgba(0,0,0,.2)';A.ell(cx+2,cy+1,r*1.3,r*.4);c.fillStyle=A.col([240,120,40]);A.poly(cx-r,cy,cx+r,cy,cx+r*.25,cy-r*2.6,cx-r*.25,cy-r*2.6);c.fillStyle=A.col([250,250,250]);A.poly(cx-r*.62,cy-r,cx+r*.62,cy-r,cx+r*.48,cy-r*1.5,cx-r*.48,cy-r*1.5);c.fillStyle=A.col([60,64,72]);c.fillRect(cx-r*1.2,cy-1,r*2.4,2);}
 };

 // ----- The map --------------------------------------------------------------------------------------
 // A style sheet for the map's gentle motion, added once; it stops for reduced motion.
 let styled=false;
 const style=()=>{if(styled)return;styled=true;const st=document.createElement('style');st.textContent=`
#city-map .mt-sway{transform-box:fill-box;transform-origin:50% 100%;animation:mt-sway 5.5s ease-in-out infinite alternate}
@keyframes mt-sway{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}
#city-map .mt-water{stroke-dasharray:14 46;animation:mt-flow 9s linear infinite}
@keyframes mt-flow{to{stroke-dashoffset:-240}}
#city-map .mt-cloud{animation:mt-drift 70s linear infinite}
@keyframes mt-drift{from{transform:translateX(-260px)}to{transform:translateX(1260px)}}
#city-map .mt-birds{animation:mt-birds 32s linear infinite}
@keyframes mt-birds{0%{transform:translate(-120px,0)}38%{transform:translate(1100px,-40px)}100%{transform:translate(1100px,-40px)}}
#city-map .mt-birds path{animation:mt-flap .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes mt-flap{to{transform:scaleY(.45)}}
@media (prefers-reduced-motion:reduce){#city-map .mt-sway,#city-map .mt-water,#city-map .mt-cloud,#city-map .mt-birds,#city-map .mt-birds path{animation:none}#city-map .mt-birds,#city-map .mt-cloud{display:none}}
html[data-portfolio-motion=reduce] #city-map :is(.mt-sway,.mt-water,.mt-cloud,.mt-birds,.mt-birds path){animation:none}
html[data-portfolio-motion=reduce] #city-map :is(.mt-birds,.mt-cloud){display:none}`;document.head.append(st);};
 const el=(tag,at)=>{const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);return e;};
 // Dresses a freshly drawn map (app.js drawMap): light on every tile, trees that sway, water that flows,
 // cloud shadows drifting over and now and then a few birds. Everything added ignores the pointer.
 fx.map=root=>{if(!root||root.querySelector('.mt-defs'))return;style();
  const vb=(root.getAttribute('viewBox')||'0 0 960 600').split(/[\s,]+/).map(Number),[vx,vy,vw,vh]=vb;
  const defs=el('defs',{class:'mt-defs'});defs.innerHTML=`<linearGradient id="mt-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe8" stop-opacity=".55"/><stop offset=".42" stop-color="#fffbe8" stop-opacity="0"/><stop offset=".62" stop-color="#1c2a3a" stop-opacity="0"/><stop offset="1" stop-color="#1c2a3a" stop-opacity=".26"/></linearGradient>
<linearGradient id="mt-soilL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c49a68"/><stop offset="1" stop-color="#a87c50"/></linearGradient><linearGradient id="mt-soilR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c7146"/><stop offset="1" stop-color="#7d5836"/></linearGradient>
<radialGradient id="mt-sun" cx=".1" cy="0" r=".9"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
<radialGradient id="mt-shade"><stop offset="0" stop-color="#1c2a3a" stop-opacity=".16"/><stop offset=".7" stop-color="#1c2a3a" stop-opacity=".06"/><stop offset="1" stop-color="#1c2a3a" stop-opacity="0"/></radialGradient>`;root.prepend(defs);
  const scene=root.querySelector('.theme-scenery');
  if(scene)scene.prepend(el('rect',{x:vx,y:vy,width:vw,height:vh,fill:'url(#mt-sun)','pointer-events':'none'}));
  // each tile becomes a little diorama: two soil faces under the grass, then light across the top
  for(const p of root.querySelectorAll('.tile-ground')){const q=p.getAttribute('points').trim().split(/\s+/).map(v=>v.split(',').map(Number));if(q.length===4){const[,r,b,l]=q,d=14;
    p.before(el('polygon',{points:`${l[0]},${l[1]} ${b[0]},${b[1]} ${b[0]},${b[1]+d} ${l[0]},${l[1]+d}`,fill:'url(#mt-soilL)','pointer-events':'none'}),el('polygon',{points:`${b[0]},${b[1]} ${r[0]},${r[1]} ${r[0]},${r[1]+d} ${b[0]},${b[1]+d}`,fill:'url(#mt-soilR)','pointer-events':'none'}));}
   p.after(el('polygon',{points:p.getAttribute('points'),fill:'url(#mt-tile)','pointer-events':'none'}));}
  // a still, invisible frame in each tile, larger than anything that sways, so a tile's outline never moves
  for(const t of root.querySelectorAll('.district-tile')){const cx=+t.dataset.cx,cy=+t.dataset.cy;if(Number.isFinite(cx)&&Number.isFinite(cy))t.prepend(el('rect',{x:cx-106,y:cy-48,width:212,height:176,fill:'none','pointer-events':'none',class:'mt-frame'}));}
  for(const g of root.querySelectorAll('.world-tree')){const kids=[...g.children].slice(1);if(!kids.length)continue;const s=el('g',{class:'mt-sway'});s.style.animationDelay=`${-((g.transform.baseVal[0]?.matrix.e??0)%5.5)}s`;s.append(...kids);g.append(s);}
  if(scene)for(const p of [...scene.querySelectorAll('path')].filter(p=>/^#(89c8dc|64c5cb)$/i.test(p.getAttribute('stroke')||''))){const w=el('path',{d:p.getAttribute('d'),fill:'none',stroke:'#ffffff','stroke-width':Math.max(2,+p.getAttribute('stroke-width')*.18),'stroke-linecap':'round',opacity:.55,class:'mt-water','pointer-events':'none'});p.after(w);}
  const sky=el('g',{class:'mt-sky','aria-hidden':'true','pointer-events':'none'});
  for(const[cy,rx,ry,delay]of[[vh*.3,170,64,-8],[vh*.72,210,74,-44]]){const e=el('ellipse',{cx:0,cy:vy+cy,rx,ry,fill:'url(#mt-shade)',class:'mt-cloud'});e.style.animationDelay=`${delay}s`;sky.append(e);}
  const birds=el('g',{class:'mt-birds'});birds.style.animationDelay='-6s';for(const[bx,by]of[[0,vy+70],[22,vy+60],[40,vy+76]])birds.append(el('path',{d:`M ${bx-7} ${by} q 4 -5 7 0 q 3 -5 7 0`,fill:'none',stroke:'#3e5160','stroke-width':2,'stroke-linecap':'round'}));sky.append(birds);
  root.append(sky);
 };

 // ----- Top-down vehicles (the Garage) ------------------------------------------------------------
 // Panels and glass of each vehicle seen from above, in art.js's artVehicle space: [x,y,w,h,r].
 const TOP={pickup:{body:[[-14,-44,28,14,7],[-15,-31,30,20,6],[-15,-11,30,40,4]],glass:[[-11,-29,22,6,2]]},van:{body:[[-15,-38,30,72,7]],glass:[[-11,-36,22,7,3]]},
  rig:{body:[[-14,-44,28,26,6]],glass:[[-11,-42,22,7,3]]},ev:{body:[[-14,-36,28,68,13]],glass:[[-11,-26,22,34,9]]},bus:{body:[[-16,-48,32,92,8]],glass:[[-13,-46,26,7,3]]},
  bucket:{body:[[-14,-40,28,22,7],[-15,-17,30,47,4]],glass:[[-11,-38,22,6,3]]}};
 // The finish on a top-down vehicle: sunlight from the upper left across each panel and a glint on the glass.
 fx.top=(c,id)=>{const v=TOP[id];if(!v)return;for(const[x,y,w,h,r]of v.body){c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();const g=c.createLinearGradient(x,y,x+w,y+h*.4);g.addColorStop(0,'rgba(255,252,236,.38)');g.addColorStop(.4,'rgba(255,255,255,0)');g.addColorStop(.75,'rgba(20,28,48,0)');g.addColorStop(1,'rgba(20,28,48,.2)');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();}
  for(const[x,y,w,h,r]of v.glass){c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(x+w*.2,y);c.lineTo(x+w*.42,y);c.lineTo(x+w*.3,y+h);c.lineTo(x+w*.08,y+h);c.closePath();c.fill();c.restore();}};
 // The bucket truck's lift from above: a turntable behind the cab, the folded booms with their elbow and
 // the bucket at the tip, its open top showing the dark inside.
 fx.topBoom=c=>{const ink='#4b3a2f';c.lineWidth=1;c.strokeStyle=ink;
  c.fillStyle='#8a8f97';c.beginPath();c.arc(0,-8,6,0,TAU);c.fill();c.stroke();c.fillStyle='#c9ced6';c.beginPath();c.arc(-1.5,-9.5,2.6,0,TAU);c.fill();
  c.fillStyle='#f2c94c';c.beginPath();c.roundRect(-3.2,-44,6.4,37,3);c.fill();c.stroke();c.fillStyle='#d9a92e';c.fillRect(-3.2,-30,6.4,1.4);c.fillRect(-3.2,-20,6.4,1.4);
  c.fillStyle='#f7f8fa';c.beginPath();c.roundRect(1.2,-40,4.6,30,2.3);c.fill();c.stroke();c.fillStyle='#f08a24';c.fillRect(1.2,-28,4.6,4);
  c.fillStyle='#6a6f78';c.beginPath();c.arc(1,-43,3.4,0,TAU);c.fill();c.stroke();
  c.fillStyle='#f08a24';c.beginPath();c.roundRect(-7.5,-55,15,11,3);c.fill();c.stroke();c.fillStyle='#3a2f2a';c.beginPath();c.roundRect(-5.5,-53,11,7,2);c.fill();c.fillStyle='rgba(255,255,255,.5)';c.fillRect(-6.6,-54.2,13.2,1.1);};
}
