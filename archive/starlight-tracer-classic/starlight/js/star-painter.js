// Starlight's canvas painter, shared by Star Puzzles (solved pictures) and the Sky Atlas (regions and the Mack and
// Pooch constellations). Everything is painted in code at up to 3x: a nebula in the palette's colours, star dust, soft
// picture layers with glow, gradient shading and a rim of light, glowing lines, and stars with diffraction spikes.
// Painted art can replace any of it by file (see design/art/art-replacements.md).
(function(){
"use strict";
// Colour helpers: #rrggbb to rgba with alpha, a blend of two colours, and the rough box of an art path.
function rgb(h){h=String(h||"#ffffff").trim().replace("#","");if(h.length===3)h=h.replace(/./g,"$&$&");var n=parseInt(h.slice(0,6),16);if(isNaN(n))n=0xffffff;return [n>>16&255,n>>8&255,n&255]}
function hexA(h,a){var c=rgb(h);return "rgba("+c[0]+","+c[1]+","+c[2]+","+a+")"}
function mix(a,b,t){var p=rgb(a),q=rgb(b);return "rgb("+p.map(function(v,i){return Math.round(v+(q[i]-v)*t)}).join(",")+")"}
function bounds(d){var xs=[],ys=[];String(d).replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g,function(m,a,b){xs.push(+a);ys.push(+b);return m});var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys);return {cx:(x0+x1)/2,cy:(y0+y1)/2,r:Math.max(20,Math.max(x1-x0,y1-y0)/2)}}
function seeded(s){s=Math.floor(Math.abs(s))%233280;return function(){s=(s*9301+49297)%233280;return s/233280}}
// The page palette (CSS variables), with the Deep Orbit colours as a fallback.
function palette(){var css=getComputedStyle(document.documentElement),v=function(n,f){return (css.getPropertyValue(n)||"").trim()||f};return {trace:v("--trace","#72d7f2"),accent:v("--accent","#a7bdf7"),bg:v("--bg","#080f20")}}
// A canvas sized to `w` x `h` CSS pixels at up to `maxScale` device pixels each; returns its 2D context, already scaled.
function canvas(w,h,maxScale){var c=document.createElement("canvas"),dpr=Math.min(maxScale||3,window.devicePixelRatio||1);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+"px";c.style.height=h+"px";var x=c.getContext("2d");x.scale(dpr,dpr);return {canvas:c,ctx:x}}
// The night sky: a deep gradient, nebula clouds in the given colours, fine grain and a dusting of stars.
function sky(x,w,h,seed,colors){var r=seeded(seed),pal=palette(),g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,pal.bg);g.addColorStop(1,"#03060e");x.fillStyle=g;x.fillRect(0,0,w,h);
 x.save();x.globalCompositeOperation="lighter";(colors||[[pal.trace,.2],[pal.accent,.18],["#ff9fc6",.1],[pal.trace,.12]]).forEach(function(n){var cx=w*(.1+r()*.8),cy=h*(.1+r()*.8),rad=Math.max(w,h)*(.3+r()*.35),q=x.createRadialGradient(cx,cy,0,cx,cy,rad);q.addColorStop(0,hexA(n[0],n[1]));q.addColorStop(.6,hexA(n[0],n[1]*.35));q.addColorStop(1,hexA(n[0],0));x.fillStyle=q;x.fillRect(0,0,w,h)});
 var grains=Math.round(w*h/90);for(var i=0;i<grains;i++){x.fillStyle="rgba(255,255,255,"+(r()*.035).toFixed(3)+")";x.fillRect(r()*w,r()*h,.6,.6)}
 var dots=Math.round(w*h/1400);for(i=0;i<dots;i++){x.fillStyle="rgba(220,232,255,"+(.2+r()*.6).toFixed(2)+")";x.beginPath();x.arc(r()*w,r()*h,.3+r()*1.1,0,7);x.fill()}x.restore()}
// A darker edge, so the middle of a scene glows.
function vignette(x,w,h){var v=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.38,w/2,h/2,Math.max(w,h)*.75);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.55)");x.fillStyle=v;x.fillRect(0,0,w,h)}
// One star: a soft glow, a bright core and thin diffraction spikes.
function star(x,px,py,size,color,alpha){alpha=alpha==null?1:alpha;var g=x.createRadialGradient(px,py,0,px,py,size*2);g.addColorStop(0,"rgba(255,255,255,"+alpha+")");g.addColorStop(.25,hexA(color,.9*alpha));g.addColorStop(1,hexA(color,0));x.fillStyle=g;x.beginPath();x.arc(px,py,size*2,0,7);x.fill();
 x.strokeStyle="rgba(255,255,255,"+(.75*alpha)+")";x.lineWidth=Math.max(.5,size*.1);x.beginPath();x.moveTo(px-size*1.6,py);x.lineTo(px+size*1.6,py);x.moveTo(px,py-size*1.6);x.lineTo(px,py+size*1.6);x.stroke();x.fillStyle="rgba(255,255,255,"+alpha+")";x.beginPath();x.arc(px,py,size*.33,0,7);x.fill()}
/* A figure (nodes [x,y], edges [a,b], optional art layers, all in a 360 board) drawn into the box at ox, oy of size
   `box`. opts: lit (true, or a count of stars lit in node order), alpha, color, gold (gold lines and stars), ghost
   (a faint dotted outline for a figure still to be found). */
function figure(x,fig,ox,oy,box,opts){opts=opts||{};var pal=palette(),k=box/360,color=opts.gold?"#ffcf6d":opts.color||pal.trace,alpha=opts.alpha==null?1:opts.alpha,lit=opts.lit===true||opts.lit==null?fig.nodes.length:opts.lit;
 x.save();x.translate(ox,oy);x.scale(k,k);
 if(opts.ghost){x.setLineDash([2,10]);x.lineCap="round";x.lineWidth=3;x.strokeStyle=hexA("#c9dcff",.28*alpha);fig.edges.forEach(function(e){var a=fig.nodes[e[0]],b=fig.nodes[e[1]];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()});x.setLineDash([]);fig.nodes.forEach(function(n){x.fillStyle=hexA("#dfe9ff",.35*alpha);x.beginPath();x.arc(n[0],n[1],4,0,7);x.fill()});x.restore();return}
 if(lit>=fig.nodes.length)(fig.art||[]).forEach(function(layer){var p=new Path2D(layer.d);x.save();x.shadowColor=hexA(layer.fill||layer.stroke||color,.85);x.shadowBlur=26;
  if(layer.fill){var b=bounds(layer.d),g=x.createRadialGradient(b.cx-b.r*.35,b.cy-b.r*.45,b.r*.1,b.cx,b.cy,b.r*1.2);g.addColorStop(0,mix(layer.fill,"#ffffff",.45));g.addColorStop(.55,layer.fill);g.addColorStop(1,mix(layer.fill,"#000000",.45));x.globalAlpha=.62*alpha;x.fillStyle=g;x.fill(p);x.shadowBlur=0;x.globalAlpha=.5*alpha;x.lineWidth=1.6;x.strokeStyle=mix(layer.fill,"#ffffff",.6);x.stroke(p)}
  else{x.globalAlpha=.7*alpha;x.lineCap="round";x.lineJoin="round";x.lineWidth=layer.width||6;x.strokeStyle=layer.stroke;x.stroke(p)}x.restore()});
 x.lineCap="round";var on=function(e){return e[0]<lit&&e[1]<lit};
 [[10,.18],[5,.35],[2.2,1]].forEach(function(w,j){x.save();x.shadowColor=color;x.shadowBlur=j<2?18:6;x.lineWidth=w[0];x.strokeStyle=j<2?hexA(color,w[1]*alpha):"rgba(244,248,255,"+alpha+")";fig.edges.forEach(function(e){if(!on(e))return;var a=fig.nodes[e[0]],b=fig.nodes[e[1]];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()});x.restore()});
 x.setLineDash([2,10]);x.lineWidth=3;x.strokeStyle=hexA("#c9dcff",.22*alpha);fig.edges.forEach(function(e){if(on(e))return;var a=fig.nodes[e[0]],b=fig.nodes[e[1]];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()});x.setLineDash([]);
 fig.nodes.forEach(function(n,i){if(i<lit)star(x,n[0],n[1],8,color,alpha);else{x.fillStyle=hexA("#dfe9ff",.3*alpha);x.beginPath();x.arc(n[0],n[1],4.5,0,7);x.fill()}});x.restore()}
// A whole square picture for one figure: sky, the figure and a vignette. Returns the canvas.
function scene(fig,size,seed,title){var c=canvas(size,size,3),x=c.ctx;sky(x,size,size,seed);figure(x,fig,0,0,size,{});vignette(x,size,size);c.canvas.setAttribute("role","img");c.canvas.setAttribute("aria-label",title||"A constellation");return c.canvas}
window.StarPainter={rgb:rgb,hexA:hexA,mix:mix,palette:palette,canvas:canvas,sky:sky,vignette:vignette,star:star,figure:figure,scene:scene};
})();
