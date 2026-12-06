/* Your Sky: one night sky where every shape a player has finished stays, drawn small at its own spot.
   Shapes sit on a golden-angle spiral from the middle outwards (shape 1 at the centre), so each one keeps
   its place as the sky grows. Drag to look around, pinch or scroll to zoom, tap a shape to trace it again.
   The page calls StarlightSky.render(host, options); the list view in the same dialog is the keyboard and
   screen-reader way to reach every shape. */
(function(){
 "use strict";
 var NS="http://www.w3.org/2000/svg",SPACING=46,SHAPE_SCALE=.19,GOLDEN=137.50776405003785*Math.PI/180;
 function place(number){var r=SPACING*Math.sqrt(number-.5),a=number*GOLDEN;return {x:r*Math.cos(a),y:r*Math.sin(a)}}
 function el(tag,attrs){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);return e}
 function drawShape(level,number,status,isHere){
  var p=place(number),g=el("g",{"class":"sky-shape sky-"+status+(isHere?" sky-here":"")+(level.stars?" sky-picture":""),"data-number":number,transform:"translate("+p.x.toFixed(1)+" "+p.y.toFixed(1)+") scale("+SHAPE_SCALE+") translate(-180 -180)"});
  g.appendChild(el("circle",{cx:180,cy:180,r:175,"class":"sky-hit"}));
  if(level.stars){
   if(status==="found")(level.art||[]).forEach(function(item){g.appendChild(el("path",item.fill?{d:item.d,fill:item.fill,"class":"sky-art"}:{d:item.d,fill:"none",stroke:item.stroke,"stroke-width":item.width||8,"stroke-linecap":"round","class":"sky-art"}))});
   g.appendChild(el("path",{d:level.d+(level.mirror?" "+level.mirror:""),"class":"sky-line"}));
   level.stars.concat(level.mirrorStars||[]).forEach(function(star){g.appendChild(el("circle",{cx:star.x,cy:star.y,r:9,"class":"sky-dot"}))})
  }else g.appendChild(el("path",{d:level.d,"class":"sky-ribbon"}));
  return g
 }
 function render(host,options){
  var getLevel=options.getLevel,highest=Math.max(1,options.highestLevel),current=options.currentLevel;
  host.innerHTML="";
  var wrap=document.createElement("div");wrap.className="sky-view";
  var svg=el("svg",{"class":"sky-svg","aria-hidden":"true",focusable:"false"});
  var defs=el("defs",{});defs.innerHTML='<filter id="skyGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';svg.appendChild(defs);
  var world=el("g",{});svg.appendChild(world);
  // Background stars, fixed per position so the sky looks the same each visit.
  var keepsakes=options.keepsakes||[],ring=SPACING*Math.sqrt(highest+1)+60,reach=ring+(keepsakes.length?110:70),seed=11;function rand(){seed=(seed*9301+49297)%233280;return seed/233280}
  for(var i=0;i<Math.min(400,60+highest*3);i++)world.appendChild(el("circle",{cx:((rand()*2-1)*reach).toFixed(1),cy:((rand()*2-1)*reach).toFixed(1),r:(.5+rand()*1.1).toFixed(2),"class":"sky-bg-star"}));
  var unlocked=options.unlocked||function(){return false},decor=Object.assign({},options.decor||{});
  if(unlocked("goldLines"))svg.classList.add("sky-gold");
  if(unlocked("comet")){var comet=el("g",{"class":"sky-comet",transform:"translate("+(-reach*.55).toFixed(1)+" "+(-reach*.62).toFixed(1)+") rotate(28)"});comet.appendChild(el("path",{d:"M0 0 C-40 -6 -90 -4 -150 0 C-90 4 -40 6 0 0 Z","class":"sky-comet-tail"}));comet.appendChild(el("circle",{cx:0,cy:0,r:5,"class":"sky-comet-head"}));world.appendChild(comet)}
  for(var n=1;n<=highest;n++)world.appendChild(drawShape(getLevel(n),n,n<highest?"found":"next",n===current));
  // Keepsakes (finished seasonal pictures and star letters) sit in a ring just outside the spiral.
  keepsakes.forEach(function(level,i){var r=ring+(i%2?28:0),a=-Math.PI/2+i*82/ring,g=drawShape(level,0,"found",false);g.setAttribute("transform","translate("+(r*Math.cos(a)).toFixed(1)+" "+(r*Math.sin(a)).toFixed(1)+") scale("+SHAPE_SCALE+") translate(-180 -180)");g.removeAttribute("data-number");g.setAttribute("data-keepsake",i);g.classList.add("sky-keepsake");world.appendChild(g)});
  var decorLayer=el("g",{});world.appendChild(decorLayer);
  function drawDecor(){
   decorLayer.innerHTML="";
   if(decor.moon&&unlocked("moon")){var m=el("g",{transform:"translate("+decor.moon.x+" "+decor.moon.y+")","class":"sky-moon"});m.appendChild(el("circle",{cx:0,cy:0,r:22,"class":"sky-moon-disc"}));m.appendChild(el("circle",{cx:9,cy:-6,r:19,"class":"sky-moon-shadow"}));decorLayer.appendChild(m)}
   if(decor.planet&&unlocked("planet")){var pl=el("g",{transform:"translate("+decor.planet.x+" "+decor.planet.y+") rotate(-18)","class":"sky-planet"});pl.appendChild(el("circle",{cx:0,cy:0,r:17,"class":"sky-planet-ball"}));pl.appendChild(el("ellipse",{cx:0,cy:0,rx:34,ry:8,"class":"sky-planet-ring"}));decorLayer.appendChild(pl)}
  }
  drawDecor();
  if(unlocked("shootingStars")&&!options.reducedMotion)for(var s=0;s<3;s++){var sx=(rand()*1.4-.7)*reach,sy=(rand()*1.4-.9)*reach;world.appendChild(el("line",{x1:sx,y1:sy,x2:sx+70,y2:sy+28,"class":"sky-shooting",style:"animation-delay:"+(s*2.7+rand()*2).toFixed(1)+"s"}))}
  wrap.appendChild(svg);
  var zoomIn=document.createElement("button"),zoomOut=document.createElement("button"),chip=document.createElement("div");
  zoomIn.type=zoomOut.type="button";zoomIn.className=zoomOut.className="sky-zoom";zoomIn.textContent="+";zoomOut.textContent="−";zoomIn.setAttribute("aria-label","Zoom in");zoomOut.setAttribute("aria-label","Zoom out");
  var zooms=document.createElement("div");zooms.className="sky-zooms";zooms.append(zoomIn,zoomOut);wrap.appendChild(zooms);
  chip.className="sky-chip";chip.hidden=true;chip.setAttribute("role","status");wrap.appendChild(chip);
  var placing=null,placeBar=document.createElement("div");placeBar.className="sky-place";
  [["moon","☾","Place your moon"],["planet","🪐","Place your planet"]].forEach(function(item){
   if(!unlocked(item[0]))return;var b=document.createElement("button");b.type="button";b.className="sky-place-btn";b.innerHTML='<span aria-hidden="true">'+item[1]+'</span>';b.setAttribute("aria-label",item[2]);b.title=item[2];
   b.addEventListener("click",function(){placing=placing===item[0]?null:item[0];placeBar.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed","false")});if(placing)b.setAttribute("aria-pressed","true");chip.hidden=!placing;if(placing){chip.innerHTML="";var t=document.createElement("span");t.innerHTML="<b>Tap the sky</b><small>to put your "+item[0]+" there</small>";chip.appendChild(t)}});
   b.setAttribute("aria-pressed","false");placeBar.appendChild(b)});
  if(placeBar.children.length)wrap.appendChild(placeBar);
  host.appendChild(wrap);
  // View: centre and width in sky units; the height follows the element's shape.
  var full=Math.max(260,reach*2),view={x:0,y:0,w:full},here=place(current);
  if(highest>90){view.w=Math.max(480,full*.55);view.x=here.x*.6;view.y=here.y*.6}
  function clamp(){view.w=Math.max(120,Math.min(full*1.3,view.w));var lim=reach;view.x=Math.max(-lim,Math.min(lim,view.x));view.y=Math.max(-lim,Math.min(lim,view.y))}
  function apply(){clamp();var box=svg.getBoundingClientRect(),ratio=box.width?box.height/box.width:1,h=view.w*ratio;svg.setAttribute("viewBox",(view.x-view.w/2).toFixed(1)+" "+(view.y-h/2).toFixed(1)+" "+view.w.toFixed(1)+" "+h.toFixed(1))}
  function unitsPerPixel(){var box=svg.getBoundingClientRect();return view.w/(box.width||1)}
  function zoomAt(factor,clientX,clientY){var box=svg.getBoundingClientRect(),u=unitsPerPixel(),px=clientX==null?box.width/2:clientX-box.left,py=clientY==null?box.height/2:clientY-box.top,wx=view.x+(px-box.width/2)*u,wy=view.y+(py-box.height/2)*u;view.w*=factor;clamp();var u2=view.w/(box.width||1);view.x=wx-(px-box.width/2)*u2;view.y=wy-(py-box.height/2)*u2;apply()}
  zoomIn.addEventListener("click",function(){zoomAt(.7)});zoomOut.addEventListener("click",function(){zoomAt(1/.7)});
  svg.addEventListener("wheel",function(e){e.preventDefault();zoomAt(e.deltaY>0?1.12:1/1.12,e.clientX,e.clientY)},{passive:false});
  var pointers=new Map(),moved=0,pinch=0;
  svg.addEventListener("pointerdown",function(e){pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;try{svg.setPointerCapture(e.pointerId)}catch(err){}if(pointers.size===2){var a=Array.from(pointers.values());pinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}});
  svg.addEventListener("pointermove",function(e){var last=pointers.get(e.pointerId);if(!last)return;var dx=e.clientX-last.x,dy=e.clientY-last.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved+=Math.abs(dx)+Math.abs(dy);
   if(pointers.size===1){var u=unitsPerPixel();view.x-=dx*u;view.y-=dy*u;apply()}
   else if(pointers.size===2){var a=Array.from(pointers.values()),d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch&&d)zoomAt(pinch/d,(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2);pinch=d}});
  function release(e){var wasTap=pointers.size===1&&moved<8;pointers.delete(e.pointerId);if(pointers.size<2)pinch=0;if(wasTap&&e.type==="pointerup")select(e.clientX,e.clientY)}
  svg.addEventListener("pointerup",release);svg.addEventListener("pointercancel",release);
  function select(clientX,clientY){
   if(placing){var box=svg.getBoundingClientRect(),u=unitsPerPixel();decor[placing]={x:Math.round(view.x+(clientX-box.left-box.width/2)*u),y:Math.round(view.y+(clientY-box.top-box.height/2)*u)};if(options.onDecor)options.onDecor(Object.assign({},decor));drawDecor();placeBar.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed","false")});placing=null;chip.hidden=true;return}
   var hit=document.elementFromPoint(clientX,clientY),shape=hit&&hit.closest&&hit.closest(".sky-shape");
   world.querySelectorAll(".sky-selected").forEach(function(s){s.classList.remove("sky-selected")});
   if(!shape){chip.hidden=true;return}
   shape.classList.add("sky-selected");
   if(shape.hasAttribute("data-keepsake")){var kept=keepsakes[Number(shape.getAttribute("data-keepsake"))];var index=Number(shape.getAttribute("data-keepsake"));chip.innerHTML="";var tag=document.createElement("span"),again=document.createElement("button");tag.innerHTML="<b></b><small>A keepsake</small>";tag.querySelector("b").textContent=kept.title;again.type="button";again.textContent="Trace it again";again.addEventListener("click",function(){if(options.onKeepsake)options.onKeepsake(index)});chip.append(tag,again);chip.hidden=false;return}
   var number=Number(shape.getAttribute("data-number")),level=getLevel(number);
   chip.innerHTML="";var label=document.createElement("span"),go=document.createElement("button");
   label.innerHTML="<b></b><small></small>";label.querySelector("b").textContent=level.title;label.querySelector("small").textContent="Shape "+number+(number===current?" · you are here":number<highest?" · found":" · next");
   go.type="button";go.textContent=number===current?"Keep tracing":"Trace it again";if(number===highest&&number!==current)go.textContent="Trace it";
   go.addEventListener("click",function(){options.onChoose(number)});chip.append(label,go);chip.hidden=false
  }
  var resizeObserver=window.ResizeObserver?new ResizeObserver(apply):null;if(resizeObserver)resizeObserver.observe(svg);
  requestAnimationFrame(apply);apply();
  return {destroy:function(){if(resizeObserver)resizeObserver.disconnect()}}
 }
 function summary(getLevel,highest,keepsakeCount){
  var constellations=0,pictures=0;
  for(var n=1;n<highest;n++){var level=getLevel(n);if(level.kind==="constellation")constellations++;else if(level.kind==="picture")pictures++}
  var found=Math.max(0,highest-1),parts=[];
  if(constellations)parts.push(constellations+(constellations===1?" constellation":" constellations"));
  if(pictures)parts.push(pictures+(pictures===1?" picture":" pictures"));
  parts.push(found+(found===1?" shape":" shapes")+" in your sky");if(keepsakeCount)parts.push(keepsakeCount+(keepsakeCount===1?" keepsake":" keepsakes"));
  return parts.join(" · ")
 }
 window.StarlightSky={render:render,summary:summary,place:place};
})();
