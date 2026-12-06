// Twinkle Tangle confetti: a full-screen burst for a solved level. Two cannons fire up from the bottom
// corners, then a shower falls from the top. Colours and shapes come from the season's theme
// (theme.win.confetti). One canvas, removed when the last piece has fallen; nothing runs in between.
// The page only calls it when motion is allowed.
(function(root){
"use strict";
var canvas=null,frame=0;
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;if(canvas){canvas.remove();canvas=null}}
function piece(x,y,angle,speed,colors,shapes,rand){
 return{x:x,y:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,rot:rand()*6.28,vr:(rand()-.5)*.3,tilt:rand()*6.28,vt:.08+rand()*.12,
  size:8+rand()*9,color:colors[Math.floor(rand()*colors.length)],shape:shapes[Math.floor(rand()*shapes.length)],delay:0};
}
function draw(ctx,p){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.scale(1,Math.cos(p.tilt));ctx.fillStyle=p.color;
 var s=p.size;
 if(p.shape==="circle"){ctx.beginPath();ctx.arc(0,0,s*.42,0,6.28);ctx.fill()}
 else if(p.shape==="petal"){ctx.beginPath();ctx.moveTo(0,-s*.6);ctx.quadraticCurveTo(s*.55,0,0,s*.6);ctx.quadraticCurveTo(-s*.55,0,0,-s*.6);ctx.fill()}
 else if(p.shape==="leaf"){ctx.beginPath();ctx.moveTo(0,-s*.6);ctx.bezierCurveTo(s*.5,-s*.4,s*.5,s*.3,0,s*.6);ctx.bezierCurveTo(-s*.5,s*.3,-s*.5,-s*.4,0,-s*.6);ctx.fill();ctx.strokeStyle="#00000030";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-s*.5);ctx.lineTo(0,s*.5);ctx.stroke()}
 else if(p.shape==="snow"){ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(1.4,s*.14);ctx.lineCap="round";ctx.beginPath();for(var k=0;k<3;k++){var t=k*1.047;ctx.moveTo(Math.cos(t)*s*.55,Math.sin(t)*s*.55);ctx.lineTo(-Math.cos(t)*s*.55,-Math.sin(t)*s*.55)}ctx.stroke()}
 else if(p.shape==="star"){ctx.beginPath();for(var i=0;i<10;i++){var r=i%2?s*.25:s*.6,a=i*.628-1.571;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill()}
 else ctx.fillRect(-s*.5,-s*.3,s,s*.6);
 ctx.restore();
}
// options: colors, shapes ("rect", "circle", "petal", "star", "leaf", "snow"), count (default 150), seed.
// About 30% fire from each bottom corner; the rest fall from the top a moment later.
function burst(options){
 stop();
 var o=options||{},colors=o.colors&&o.colors.length?o.colors:["#ff8fab","#ffd166","#8fd3ff","#b8f2a6"],shapes=o.shapes&&o.shapes.length?o.shapes:["rect","circle"];
 var a=(o.seed||Date.now())>>>0,rand=function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 var dpr=Math.min(2,root.devicePixelRatio||1),W=root.innerWidth,H=root.innerHeight;
 canvas=document.createElement("canvas");canvas.className="tt-confetti";canvas.setAttribute("aria-hidden","true");
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 canvas.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:15";
 document.body.appendChild(canvas);
 var ctx=canvas.getContext("2d");if(!ctx){stop();return}
 ctx.scale(dpr,dpr);
 var list=[],count=o.count||150,cannon=Math.round(count*.3),speed=Math.max(15,H/38);
 for(var i=0;i<cannon;i++){
  list.push(piece(W*.04,H*.92,-Math.PI/2+.25+rand()*.45,speed*(.65+rand()*.55),colors,shapes,rand));
  list.push(piece(W*.96,H*.92,-Math.PI/2-.25-rand()*.45,speed*(.65+rand()*.55),colors,shapes,rand));
 }
 for(i=list.length;i<count;i++){var p=piece(rand()*W,-20-rand()*H*.4,Math.PI/2,1+rand()*2,colors,shapes,rand);p.delay=350+rand()*500;p.vx=(rand()-.5)*2;list.push(p)}
 var start=performance.now(),last=start;
 frame=requestAnimationFrame(function step(now){
  var dt=Math.min(3,(now-last)/16.67),age=now-start,alive=0;last=now;
  ctx.clearRect(0,0,W,H);
  for(var k=0;k<list.length;k++){
   var q=list[k];if(age<q.delay||q.y>H+40)continue;alive++;
   q.vy+=.32*dt;q.vx*=Math.pow(.985,dt);q.vy*=Math.pow(.985,dt);
   if(q.vy>4.2)q.vy=4.2;   // a fluttering piece of paper falls gently
   q.x+=(q.vx+Math.sin(q.tilt)*.6)*dt;q.y+=q.vy*dt;q.rot+=q.vr*dt;q.tilt+=q.vt*dt;
   ctx.globalAlpha=age>4200?Math.max(0,1-(age-4200)/800):1;draw(ctx,q);
  }
  if(alive&&age<5000)frame=requestAnimationFrame(step);else stop();
 });
}
root.TangleConfetti={burst:burst,stop:stop};
})(window);
