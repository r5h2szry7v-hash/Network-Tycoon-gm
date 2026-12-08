// ----- Art helpers: vehicles for the Garage, Mack and Pooch images, day and night timing, -----
// and neighbor portraits. The 2.5D road itself is drawn in drive.js.
const ART_INK='#4b3a2f';
function artRng(seed){let s=(Math.floor(Math.abs(seed)*7919)%2147483646)+1;return()=>{s=s*16807%2147483647;return(s-1)/2147483646;};}
// A filled shape with a slightly wobbly ink outline, like a felt-tip drawing.
function artLine(c,pts,col=ART_INK,lw=1.2){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.stroke();}
function artBlob(c,x,y,rx,ry,fill,o={}){c.beginPath();c.ellipse(x,y,rx,ry,o.rot??0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(o.stroke!==false){c.strokeStyle=o.stroke??ART_INK;c.lineWidth=o.lw??1.2;c.stroke();}}
// Points on a box face: oblique projection, depth runs up and to the right like the depot map.
const ART_OX=.62,ART_OY=-.4;
// A gabled house: (x,y) is the front-left corner on the ground.
// A flat-roofed block (apartments, shops).
// Trees and bushes (also used on the road edge)
// Landmarks, drawn small at the far side of each neighborhood. (x,y) is the ground point.
// ----- Lot sprites ------------------------------------------------------------------------------
// ----- Day and night: each month is a day. Week 1 is morning, week 4 turns to dusk and night. ----
function artPhaseAt(u){
 let dark=0,warm=0;
 if(u<.08)dark=.5*(1-u/.08);else if(u<.6)dark=0;else if(u<.74){dark=.12*(u-.6)/.14;warm=(u-.6)/.14;}else if(u<.86){dark=.12+.6*(u-.74)/.12;warm=1-(u-.74)/.12;}else if(u<.97)dark=.72;else dark=.72-.22*(u-.97)/.03;
 if(u<.1)warm=Math.max(warm,.5*(1-u/.1));return{u,dark,warm};
}
// window.__routeViewDay (0..1) pins the time of day for screenshots and tests.
function artDayPhase(){const o=window.__routeViewDay;return artPhaseAt(typeof o==='number'?o:jdNightPhase(((rvDist/(RV_SEG*WEEKS_PER_MONTH))%1+1)%1));}
function artGlow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col.replace('A',String(a)));g.addColorStop(1,col.replace('A','0'));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
// ----- Vehicles ---------------------------------------------------------------------------------
const artVehicles=[
 {id:'bucket',icon:'🚚',name:'Bucket Truck',desc:'Your trusty first truck. Mack and Pooch ride in the back.',price:0,customers:0},
 {id:'pickup',icon:'🛻',name:'Old Faithful',desc:'A cheerful old pickup. The dogs love the open bed.',price:25000,customers:0},
 {id:'van',icon:'🚐',name:'Fiber Van',desc:'Ladders on the roof and a spool of fiber inside.',price:60000,customers:1000},
 {id:'rig',icon:'🚛',name:'Cable Rig',desc:'Hauls a giant spool of cable from town to town.',price:120000,customers:2500},
 {id:'ev',icon:'⚡',name:'Spark EV',desc:'Quiet, electric, and it glows a little at night.',price:200000,customers:5000},
 {id:'bus',icon:'🚌',name:'Mobile HQ',desc:'A whole office on wheels, satellite dish included.',price:350000,customers:8000},
];
// Mack and Pooch on canvas: the still files, plus an eyes-closed frame for blinking (public/companion-art.js lists them).
const artDogs={};function artDog(n,frame='still'){const k=n+frame;if(!artDogs[k]){const im=new Image();im.src=`/images/companions/${n==='Mack'?'mack':'pooch'}-${frame}.svg`;artDogs[k]=im;}return artDogs[k];}
function artDogPair(c,x,y,s){for(const[n,dx]of[['Mack',-s-1],['Pooch',1]]){const im=artDog(n);if(im.complete&&im.naturalWidth){c.drawImage(im,x+dx,y,s,s*(im.naturalHeight/im.naturalWidth));}else{artBlob(c,x+dx+s/2,y+s/2,s/2,s/2,n==='Mack'?'#2b2420':'#d9b07a',{lw:.8});}}}
function artWheel(c,x,y,w,h){c.fillStyle='#2f2a27';c.beginPath();c.roundRect(x,y,w,h,1.6);c.fill();}
// Draws the vehicle centered at 0,0 pointing up. Returns where its headlights and tail lights are.
function artVehicle(c,id,t,o={}){
 const rng=artRng(3),logo=o.logo??'⚡',R=(x,y,w,h,r,f,lw=1.2)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill();if(lw){c.strokeStyle=ART_INK;c.lineWidth=lw;c.stroke();}};
 c.fillStyle='rgba(40,30,25,.22)';const len={bucket:[-40,32],pickup:[-44,30],van:[-38,34],rig:[-44,46],ev:[-36,32],bus:[-48,44]}[id]??[-40,32];c.beginPath();c.ellipse(3,(len[0]+len[1])/2+4,19,(len[1]-len[0])/2+2,0,0,7);c.fill();
 let lights={head:[[-8,len[0]+2],[8,len[0]+2]],tail:[[-12,len[1]-1],[12,len[1]-1]]};
 if(id==='pickup'){
  for(const[x,y]of[[-17,-34],[13,-34],[-17,10],[13,10]])artWheel(c,x,y,4,11);
  R(-14,-44,28,14,7,'#47a89c');R(-15,-31,30,20,6,'#3f9c94');R(-11,-29,22,6,2,'#bfe3ec',1);R(-12,-21,24,8,3,'#4fb2a6',1);
  R(-15,-11,30,40,4,'#3f9c94');R(-12,-8,24,33,2,'#2f7b74',1);artDogPair(c,0,6,15);R(-15,26,30,5,2,'#d9d4c4');
  c.fillStyle='#fff7c2';for(const x of[-9,9]){c.beginPath();c.arc(x,-42,2.6,0,7);c.fill();c.strokeStyle=ART_INK;c.lineWidth=.8;c.stroke();}
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,-17);lights={head:[[-9,-44],[9,-44]],tail:[[-13,29],[13,29]]};
 }else if(id==='van'){
  for(const[x,y]of[[-17,-30],[13,-30],[-17,14],[13,14]])artWheel(c,x,y,4,11);
  R(-15,-38,30,72,7,'#f7f9fb');c.fillStyle='#2f5f9e';c.fillRect(-15,-12,3,40);c.fillRect(12,-12,3,40);R(-11,-36,22,7,3,'#bfe3ec',1);
  c.strokeStyle='#8a8f97';c.lineWidth=1.6;c.beginPath();c.moveTo(-8,-24);c.lineTo(-8,22);c.moveTo(8,-24);c.lineTo(8,22);for(let i=0;i<8;i++){c.moveTo(-8,-21+i*6);c.lineTo(8,-21+i*6);}c.stroke();
  artBlob(c,0,-6,6,6,'#f08a24',{lw:1});artBlob(c,0,-6,2.4,2.4,'#fff1d6',{lw:.8});R(-13,24,26,9,2,'#dfe6ea',1);R(-11,25,10,6,1.5,'#9cc6d8',.8);R(1,25,10,6,1.5,'#9cc6d8',.8);
  c.save();c.beginPath();c.rect(-11,24,22,7);c.clip();artDogPair(c,0,23,9.5);c.restore();
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,10);lights={head:[[-9,-38],[9,-38]],tail:[[-13,33],[13,33]]};
 }else if(id==='rig'){
  for(const[x,y]of[[-17,-38],[13,-38],[-17,-16],[13,-16],[-18,24],[14,24],[-18,34],[14,34]])artWheel(c,x,y,4,9);
  R(-14,-44,28,26,6,'#f08a24');R(-11,-42,22,7,3,'#bfe3ec',1);R(-12,-32,24,10,3,'#e07a1a',1);c.save();c.beginPath();c.rect(-10,-26,20,6);c.clip();R(-10,-26,20,6,1.5,'#9cc6d8',.8);artDogPair(c,0,-26,8);c.restore();
  R(-4,-18,8,6,1,'#5a5a5a',1);R(-16,-12,32,58,4,'#8a6a45');
  c.fillStyle='rgba(40,30,25,.25)';c.beginPath();c.ellipse(2,20,16,8,0,0,7);c.fill();artBlob(c,0,15,16,16,'#b88a58',{lw:1.3});artBlob(c,0,15,13,13,'#f08a24',{lw:1});c.strokeStyle='rgba(120,60,10,.55)';c.lineWidth=.9;for(const r of[10.5,8,5.5]){c.beginPath();c.arc(0,15,r,0,7);c.stroke();}artBlob(c,0,15,3.4,3.4,'#8a6a45',{lw:1});artBlob(c,0,15,1.2,1.2,'#4b3a2f',{stroke:false});
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,-37);lights={head:[[-9,-44],[9,-44]],tail:[[-14,46],[14,46]]};
 }else if(id==='ev'){
  for(const[x,y]of[[-16,-28],[12,-28],[-16,12],[12,12]])artWheel(c,x,y,4,11);
  if(o.night>0)artGlow(c,0,0,34,'rgba(95,230,200,A)',.35*o.night);
  R(-14,-36,28,68,13,'#f4fbf9');R(-11,-26,22,34,9,'#9fd7e8',1);c.save();c.beginPath();c.roundRect(-11,-26,22,34,9);c.clip();artDogPair(c,0,-12,10);c.restore();
  c.fillStyle='#2fc6a2';c.beginPath();c.moveTo(2,12);c.lineTo(-4,21);c.lineTo(0,21);c.lineTo(-2,28);c.lineTo(5,18);c.lineTo(1,18);c.closePath();c.fill();c.strokeStyle=ART_INK;c.lineWidth=.8;c.stroke();
  R(-14,-36,28,4,2,'#2fc6a2',0);c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,-31);lights={head:[[-9,-36],[9,-36]],tail:[[-12,32],[12,32]]};
 }else if(id==='bus'){
  for(const[x,y]of[[-18,-36],[14,-36],[-18,24],[14,24]])artWheel(c,x,y,4,12);
  R(-16,-48,32,92,8,'#2f4f7a');R(-13,-46,26,7,3,'#bfe3ec',1);c.fillStyle='#ffd36b';c.fillRect(-16,-30,2.5,62);c.fillRect(13.5,-30,2.5,62);
  R(-9,-34,18,12,2,'#d8dee6',1);R(-9,10,18,10,2,'#d8dee6',1);artBlob(c,0,-6,9,9,'#f4f6f8',{lw:1.2});artBlob(c,0,-6,3,3,'#c9d1d8',{lw:.8});artLine(c,[[0,-6],[5,-12]],ART_INK,1);artBlob(c,5,-12,1.4,1.4,'#e24b4a',{lw:.6});
  R(-12,32,24,9,2,'#9cc6d8',1);c.save();c.beginPath();c.rect(-12,32,24,9);c.clip();artDogPair(c,0,31,10);c.restore();
  c.font='9px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,0,24);lights={head:[[-10,-48],[10,-48]],tail:[[-14,43],[14,43]]};
 }else{
  // bucket truck (the starter)
  for(const[x,y]of[[-17,-30],[13,-30],[-17,8],[13,8],[-17,19],[13,19]])artWheel(c,x,y,4,10);
  R(-14,-40,28,22,7,'#ffffff');R(-11,-38,22,6,3,'#bfe3ec',1);R(-8,-30,16,3,1.5,'#f5a623',1);c.fillStyle='#2f2a27';c.fillRect(-17,-33,3,4);c.fillRect(14,-33,3,4);
  R(-15,-17,30,47,4,'#ffffff');c.fillStyle='#1d9e75';c.fillRect(-15,-15,3,43);c.fillRect(12,-15,3,43);
  R(-12,-14,7,24,1.5,'#e8ecef',1);R(5,-14,7,24,1.5,'#e8ecef',1);c.strokeStyle='rgba(75,58,47,.5)';c.lineWidth=.8;c.beginPath();for(const yy of[-6,2]){c.moveTo(-12,yy);c.lineTo(-5,yy);c.moveTo(5,yy);c.lineTo(12,yy);}c.stroke();
  if(dvFx)dvFx.topBoom(c);else{artBlob(c,0,-8,5,5,'#8a8f97',{lw:1});R(-3,-44,6,38,3,'#f2c94c',1);R(-6.5,-52,13,10,2.5,'#f08a24',1.1);c.fillStyle='#ffffff';c.fillRect(-4.5,-50,9,1.6);}
  R(-12,12,24,14,2,'#d7dde2',1);artDogPair(c,0,8,12.5);R(-15,27,30,4,2,'#9aa1a8');
  c.font='8px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(logo,-8.5,-24);lights={head:[[-9,-40],[9,-40]],tail:[[-13,30],[13,30]]};
 }
 dvFx?.top(c,id);
 return lights;
}
// A small picture of a vehicle for the shop.
function artVehiclePreview(id){
 try{const cv=document.createElement('canvas'),s=2;cv.width=72*s;cv.height=110*s;const c=cv.getContext('2d');c.setTransform(s,0,0,s,0,0);c.fillStyle='#8a8d95';c.fillRect(14,0,44,110);c.fillStyle='#f3e7b5';for(let y=4;y<110;y+=16)c.fillRect(35,y,2,8);c.translate(36,58);artVehicle(c,id,0,{logo:game?.companyLogo??'⚡'});return cv.toDataURL();}catch{return '';}
}
// ----- Neighbor portraits (shared by letters, the Neighbors card and the road name tags) ----------
const artInkS='stroke="#4b3a2f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const artFaces={
 rosa:`<circle cx="32" cy="32" r="31" fill="#f9d9c8"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="#e88fae" ${artInkS}/><path d="M26 44l6 6 6-6" fill="#fff" ${artInkS}/><circle cx="32" cy="12" r="7" fill="#d9d4cf" ${artInkS}/><ellipse cx="32" cy="29" rx="13" ry="14" fill="#b97b56" ${artInkS}/><path d="M19 27c0-10 6-14 13-14s13 4 13 14c-3-6-8-8-13-8s-10 2-13 8z" fill="#e4e0db" ${artInkS}/><circle cx="26.5" cy="29" r="4" fill="#fff" fill-opacity=".5" ${artInkS}/><circle cx="37.5" cy="29" r="4" fill="#fff" fill-opacity=".5" ${artInkS}/><path d="M30.5 29h3" ${artInkS}/><circle cx="26.5" cy="29" r="1.2" fill="#4b3a2f"/><circle cx="37.5" cy="29" r="1.2" fill="#4b3a2f"/><path d="M27 36c3 3 7 3 10 0" fill="none" ${artInkS}/><circle cx="22.5" cy="34" r="2.2" fill="#e88a7a" opacity=".6"/><circle cx="41.5" cy="34" r="2.2" fill="#e88a7a" opacity=".6"/>`,
 dev:`<circle cx="32" cy="32" r="31" fill="#cfe3f5"/><path d="M9 62c2-12 11-19 23-19s21 7 23 19z" fill="#2f9d8a" ${artInkS}/><path d="M24 44c2 4 14 4 16 0" fill="none" ${artInkS}/><ellipse cx="32" cy="29" rx="12.5" ry="14" fill="#a86f4c" ${artInkS}/><path d="M19.5 26c-1-9 5-13 12-13 8 0 14 4 12 13-4-5-10-7-15-5-3 1-6 3-9 5z" fill="#2b2420" ${artInkS}/><path d="M17 31c0-12 6-19 15-19s15 7 15 19" fill="none" stroke="#4b3a2f" stroke-width="3"/><rect x="14" y="27" width="6" height="10" rx="3" fill="#e65d5d" ${artInkS}/><rect x="44" y="27" width="6" height="10" rx="3" fill="#e65d5d" ${artInkS}/><path d="M17 36c2 5 6 6 10 6" fill="none" ${artInkS}/><circle cx="27" cy="29" r="1.5" fill="#4b3a2f"/><circle cx="37" cy="29" r="1.5" fill="#4b3a2f"/><path d="M28 36c2 2 6 2 8 0" fill="none" ${artInkS}/>`,
 okafor:`<circle cx="32" cy="32" r="31" fill="#fde7b8"/><path d="M2 60c2-10 8-15 16-15s14 5 16 15z" fill="#5f7ea8" ${artInkS}/><path d="M30 60c2-10 8-15 16-15s14 5 16 15z" fill="#e0913a" ${artInkS}/><ellipse cx="18" cy="31" rx="9.5" ry="11" fill="#5a3a2a" ${artInkS}/><path d="M9 28c0-7 4-10 9-10s9 3 9 10c-3-3-6-4-9-4s-6 1-9 4z" fill="#1f1a18" ${artInkS}/><circle cx="15" cy="31" r="1.2" fill="#fff"/><circle cx="21" cy="31" r="1.2" fill="#fff"/><path d="M15 36c2 1.6 4 1.6 6 0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="46" cy="31" rx="9.5" ry="11" fill="#6b4532" ${artInkS}/><path d="M35 27c0-9 5-13 11-13s11 4 11 13c-3-2-7-3-11-3s-8 1-11 3z" fill="#e65d5d" ${artInkS}/><circle cx="43" cy="31" r="1.2" fill="#fff"/><circle cx="49" cy="31" r="1.2" fill="#fff"/><path d="M43 36c2 1.6 4 1.6 6 0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M20 64c1-8 6-12 12-12s11 4 12 12z" fill="#f6c94c" ${artInkS}/><circle cx="25" cy="38" r="4" fill="#2b211c" ${artInkS}/><circle cx="39" cy="38" r="4" fill="#2b211c" ${artInkS}/><ellipse cx="32" cy="45" rx="8" ry="8.5" fill="#5a3a2a" ${artInkS}/><circle cx="29.5" cy="45" r="1.1" fill="#fff"/><circle cx="34.5" cy="45" r="1.1" fill="#fff"/><path d="M29.5 49c1.6 1.3 3.4 1.3 5 0" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`,
 mei:`<circle cx="32" cy="32" r="31" fill="#ffe1e8"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="#fff8ec" ${artInkS}/><path d="M24 46v16M40 46v16" ${artInkS}/><ellipse cx="32" cy="30" rx="12.5" ry="13.5" fill="#f2cfb0" ${artInkS}/><path d="M19 31c-2-10 4-17 13-17s15 7 13 17c-1-5-4-8-7-9-5 3-12 4-19 9z" fill="#1f1a18" ${artInkS}/><path d="M18 17c3-7 25-7 28 0l-2 5c-6-3-18-3-24 0z" fill="#fff" ${artInkS}/><circle cx="27" cy="31" r="1.5" fill="#4b3a2f"/><circle cx="37" cy="31" r="1.5" fill="#4b3a2f"/><path d="M28 37c2 2.5 6 2.5 8 0" fill="none" ${artInkS}/><circle cx="40" cy="36" r="1.6" fill="#fff" opacity=".9"/><circle cx="23" cy="35" r="2.2" fill="#f28aa8" opacity=".55"/><circle cx="41" cy="35" r="2.2" fill="#f28aa8" opacity=".55"/>`,
 hank:`<circle cx="32" cy="32" r="31" fill="#e3f0d2"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="#c9473a" ${artInkS}/><path d="M18 52l4 10M46 52l-4 10" stroke="#3d6f9f" stroke-width="4"/><path d="M14 48h36" stroke="#f6d8b6" stroke-width="1.5" opacity=".6"/><ellipse cx="32" cy="31" rx="12" ry="13" fill="#e8b991" ${artInkS}/><path d="M21 33c1 9 5 12 11 12s10-3 11-12c-3 3-6 3-11 3s-8 0-11-3z" fill="#cfc8bf" ${artInkS}/><path d="M28 36c2 1.5 6 1.5 8 0" fill="none" ${artInkS}/><circle cx="27.5" cy="29" r="1.4" fill="#4b3a2f"/><circle cx="36.5" cy="29" r="1.4" fill="#4b3a2f"/><ellipse cx="32" cy="21" rx="22" ry="5" fill="#e6c06a" ${artInkS}/><path d="M21 21c0-8 4-12 11-12s11 4 11 12z" fill="#e6c06a" ${artInkS}/><path d="M21 18h22" stroke="#c9473a" stroke-width="2.5"/>`,
 novak:`<circle cx="32" cy="32" r="31" fill="#d8ecf0"/><path d="M2 62c2-11 8-16 16-16s14 5 16 16z" fill="#b996e6" ${artInkS}/><path d="M30 62c2-11 8-16 16-16s14 5 16 16z" fill="#4f9a86" ${artInkS}/><path d="M7 42c-2-14 3-24 12-24s14 10 12 24z" fill="#f2c76a" ${artInkS}/><ellipse cx="19" cy="32" rx="9" ry="10.5" fill="#f1c9a5" ${artInkS}/><path d="M10 30c0-7 4-11 9-11s9 4 9 11c-4-4-9-5-14-2z" fill="#f2c76a" ${artInkS}/><circle cx="16" cy="32" r="1.3" fill="#4b3a2f"/><circle cx="22" cy="32" r="1.3" fill="#4b3a2f"/><path d="M16.5 37c1.6 1.4 3.4 1.4 5 0" fill="none" ${artInkS}/><ellipse cx="45" cy="31" rx="9.5" ry="11" fill="#e0b08a" ${artInkS}/><path d="M36 29c-1-7 3-11 9-11s10 4 9 11c-2-3-5-5-9-5s-7 2-9 5z" fill="#7a4b2f" ${artInkS}/><path d="M37 34c1 6 4 8 8 8s7-2 8-8c-2 2-5 2-8 2s-6 0-8-2z" fill="#7a4b2f" ${artInkS}/><circle cx="42" cy="30.5" r="1.3" fill="#4b3a2f"/><circle cx="48" cy="30.5" r="1.3" fill="#4b3a2f"/>`,
 // The two rivals on the Journey (Phase 3): friendly-smug, never mean.
 penny:`<circle cx="32" cy="32" r="31" fill="#ffe1ec"/><path d="M8 62c2-12 11-18 24-18s22 6 24 18z" fill="#e2786b" ${artInkS}/><path d="M25 44l7 7 7-7" fill="#fff6d6" ${artInkS}/><circle cx="44" cy="54" r="4.5" fill="#ffd36b" ${artInkS}/><path d="M44 52v4" stroke="#4b3a2f" stroke-width="1.4"/><path d="M15 34c-2-14 6-22 17-22s19 8 17 22c-2-4-3-9-6-11-4 3-9 4-14 3-4 2-8 4-11 8z" fill="#c45fa0" ${artInkS}/><ellipse cx="32" cy="31" rx="12" ry="13" fill="#f3c09b" ${artInkS}/><path d="M20 24c4-6 9-8 13-8 6 0 10 3 12 8-5-2-9-2-13 0-4-2-8-2-12 0z" fill="#c45fa0" ${artInkS}/><path d="M22 20h20" stroke="#4b3a2f" stroke-width="2.4"/><rect x="21" y="16" width="9" height="5" rx="2.5" fill="#3b2f63" ${artInkS}/><rect x="34" y="16" width="9" height="5" rx="2.5" fill="#3b2f63" ${artInkS}/><path d="M24.5 30c1.5-1.5 3.5-1.5 5 0M34.5 30c1.5-1.5 3.5-1.5 5 0" fill="none" ${artInkS}/><path d="M26 37c3 3 9 3 12-1" fill="none" ${artInkS}/><circle cx="23" cy="35" r="2.2" fill="#e88a7a" opacity=".6"/><circle cx="41" cy="35" r="2.2" fill="#e88a7a" opacity=".6"/>`,
 baron:`<circle cx="32" cy="32" r="31" fill="#e6e0f5"/><path d="M8 62c2-12 11-18 24-18s22 6 24 18z" fill="#5b4a8f" ${artInkS}/><path d="M26 44l6 9 6-9" fill="#fff" ${artInkS}/><path d="M30 47h4l-1 5h-2z" fill="#e65d5d" ${artInkS}/><ellipse cx="32" cy="32" rx="12" ry="13" fill="#f0c7a4" ${artInkS}/><path d="M19 20h26" stroke="#4b3a2f" stroke-width="2.2"/><rect x="22" y="4" width="20" height="16" rx="2" fill="#2f2a3d" ${artInkS}/><path d="M22 15h20" stroke="#5dcaa5" stroke-width="3"/><ellipse cx="32" cy="20.5" rx="15" ry="2.6" fill="#2f2a3d" ${artInkS}/><circle cx="27" cy="31" r="1.4" fill="#4b3a2f"/><circle cx="37.5" cy="31" r="4.2" fill="#fff" fill-opacity=".45" ${artInkS}/><circle cx="37.5" cy="31" r="1.4" fill="#4b3a2f"/><path d="M41.5 33c1 4 1 7-1 9" fill="none" stroke="#4b3a2f" stroke-width="1.2"/><path d="M24 39c3-3 6-2 8 0 2-2 5-3 8 0-1 3-5 3-8 1-3 2-7 2-8-1z" fill="#8a6a55" ${artInkS}/><path d="M28 43c2 1 6 1 8 0" fill="none" ${artInkS}/>`,
};
// Phase 5 neighbors: one small face recipe (background, skin, hair, shirt and an extra: hat, scarf, glasses).
const artMakeFace=(bg,skin,hair,shirt,extra='')=>`<circle cx="32" cy="32" r="31" fill="${bg}"/><path d="M10 62c2-12 11-18 22-18s20 6 22 18z" fill="${shirt}" ${artInkS}/><ellipse cx="32" cy="30" rx="12.5" ry="13.5" fill="${skin}" ${artInkS}/><path d="M19.5 28c-1-9 5-14 12.5-14s13.5 5 12.5 14c-3-5-8-7-12.5-7s-9.5 2-12.5 7z" fill="${hair}" ${artInkS}/><circle cx="27" cy="31" r="1.5" fill="#4b3a2f"/><circle cx="37" cy="31" r="1.5" fill="#4b3a2f"/><path d="M27.5 37c2.5 2.5 6.5 2.5 9 0" fill="none" ${artInkS}/><circle cx="23" cy="35" r="2.2" fill="#f28aa8" opacity=".5"/><circle cx="41" cy="35" r="2.2" fill="#f28aa8" opacity=".5"/>${extra}`;
Object.assign(artFaces,{
 kai:artMakeFace('#d4f1f4','#b07a52','#3a2a20','#3bb3c3',`<path d="M22 50q10 6 20 0" fill="none" stroke="#f6d36b" stroke-width="3"/><path d="M24 17c4-3 12-3 16 0" stroke="#f2c76a" stroke-width="2.5" fill="none"/>`),
 grace:artMakeFace('#fdebd3','#6b4532','#1f1a18','#2f8f83',`<path d="M18 27c0-10 6-15 14-15s14 5 14 15c-4-3-9-4-14-4s-10 1-14 4z" fill="#f0a830" ${artInkS}/>`),
 nell:artMakeFace('#e3eef7','#f1c9a5','#e4e0db','#f2c94c',`<circle cx="32" cy="12" r="6" fill="#e4e0db" ${artInkS}/><circle cx="27" cy="31" r="4" fill="#fff" fill-opacity=".45" ${artInkS}/><circle cx="37" cy="31" r="4" fill="#fff" fill-opacity=".45" ${artInkS}/>`),
 lucia:artMakeFace('#f3e6fb','#d9a37e','#2b2420','#7b6bd6',`<path d="M19 30c-1 8 0 14 3 18M45 30c1 8 0 14-3 18" stroke="#2b2420" stroke-width="4" fill="none"/><circle cx="44" cy="20" r="3.2" fill="#f28aa8" ${artInkS}/>`),
 ben:artMakeFace('#e6f2fb','#f0c7a4','#8a5a3b','#d94f43',`<path d="M19 23c0-9 6-14 13-14s13 5 13 14z" fill="#e65d5d" ${artInkS}/><circle cx="32" cy="8" r="3.5" fill="#fff" ${artInkS}/>`),
 ollie:artMakeFace('#e5f0dc','#e8b991','#c98b4a','#5f7a4a',`<ellipse cx="32" cy="19" rx="20" ry="4" fill="#8a6a3f" ${artInkS}/><path d="M23 19c0-7 4-10 9-10s9 3 9 10z" fill="#a9824c" ${artInkS}/>`)});
function artFaceSrc(id){const body=artFaces[id];return body?`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><clipPath id="c"><circle cx="32" cy="32" r="31"/></clipPath><g clip-path="url(#c)">${body}</g><circle cx="32" cy="32" r="31" fill="none" stroke="#4b3a2f" stroke-width="2"/></svg>`)}`:'';}
function tfFace(p,size=32){const src=artFaceSrc(p.id);return src?`<img class="tf-face" src="${src}" width="${size}" height="${size}" alt="" aria-hidden="true">`:`<span aria-hidden="true">${p.icon}</span>`;}
const artFaceImgs={};function artFaceImg(id){if(!artFaceImgs[id]){const im=new Image();im.src=artFaceSrc(id);artFaceImgs[id]=im;}return artFaceImgs[id];}
// Test hook: vehicle previews and portraits for screenshots.
setTimeout(()=>{if(window.__routeView)window.__routeView.art={vehicles:artVehicles,preview:artVehiclePreview,face:(id,s)=>tfFace({id,icon:''},s)};},0);

// ----- Garage (Company room and the Tycoon Shop): pick which vehicle drives the road ----------------
function artVehicleName(id){return artVehicles.find(v=>v.id===id)?.name??'Bucket Truck';}
function showGarage(){
 if(!game)return;const own=game.shop.vehicles??['bucket'],cur=game.shop.vehicle??'bucket',cust=totalCustomers(game),gift=game.experience==='story'&&!game.storyCampaign?.complete;
 // Story on the Journey: vehicles are gifts at the end of each act (Gary, Phase 4); free build buys them here.
 const giftAct=id=>JD_ACTS.find(a=>a.reward.includes(id))?.n;
 const cards=artVehicles.map(v=>{const cat=vehicleCatalog.find(x=>x.id===v.id),has=own.includes(v.id),locked=!has&&!gift&&cust<cat.customers;
  const btn=has?(cur===v.id?'<button class="shop-action" disabled>✓ Driving now</button>':`<button class="shop-action" data-garage-drive="${v.id}">Drive it</button>`):gift?`<button class="shop-action" disabled>🎁 A gift at the end of Act ${giftAct(v.id)}</button>`:locked?`<button class="shop-action" disabled>🔒 At ${cat.customers.toLocaleString()} customers</button>`:`<button class="shop-action" data-garage-buy="${v.id}" ${canFundPurchase(cat.price)?'':'disabled'}>Buy · ${money(cat.price)}</button>`;
  return `<article class="garage-car${cur===v.id?' driving':''}${locked?' locked':''}"><img src="${artVehiclePreview(v.id)}" alt="" width="66" height="101"><div><strong>${v.icon} ${escapeHtml(v.name)}</strong><p>${escapeHtml(v.desc)}</p>${btn}</div></article>`;}).join('');
 openModal('🚚 Garage',`<p>Pick what you drive around town. Mack and Pooch come along in every one. Just for looks; it doesn't change the game.${gift?' Finish each act of the story to get a new one.':''}</p><p class="garage-cash">Available: <strong>${money(game.cash)}</strong> · ${cust.toLocaleString()} customers</p><div class="garage-list">${cards}</div>`);
 document.querySelectorAll('[data-garage-drive]').forEach(b=>b.addEventListener('click',()=>{try{game=driveVehicle(game,b.dataset.garageDrive);save();render();ntEvent('garage',{kind:b.dataset.garageDrive,how:'drive'});showGarage();toast(`🚚 Now driving the ${artVehicleName(game.shop.vehicle)}!`);}catch(err){toast(err.message);}}));
 document.querySelectorAll('[data-garage-buy]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.garageBuy,cat=vehicleCatalog.find(x=>x.id===id);confirmPurchaseFunding('Garage',cat.price,()=>{try{game=buyVehicle(game,id);save();render();ntEvent('garage',{kind:id,how:'buy'});showGarage();toast(`🎉 The ${artVehicleName(id)} is yours. Mack and Pooch hop in!`);}catch(err){toast(err.message);}});}));
}
