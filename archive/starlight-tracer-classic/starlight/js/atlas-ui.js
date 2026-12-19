// Sky Atlas tab in Your Sky (data in js/atlas.js, painting in js/star-painter.js). Each region is a painted card: four
// small constellations light a star for every shape found (gold once all five have 3 stars), and the region's Mack
// and Pooch constellation waits as a faint outline until all 20 shapes are found. Tapping a constellation lists its
// shapes so any found one can be traced again. The page calls StarlightAtlasUI.render(host, api) with
// api = {rules, highestLevel, stars, claims, title(n), choose(n)}.
(function(){
"use strict";
var A=window.StarlightAtlas,SP=window.StarPainter,styled=false;
function render(host,api){
 if(!styled){styled=true;var css=document.createElement("style");css.textContent=CSS;document.head.appendChild(css)}
 host.innerHTML="";var regions=A.progress(api.rules,api.highestLevel,api.stars),wrap=document.createElement("div");wrap.className="at-wrap";host.appendChild(wrap);
 var total=regions.reduce(function(t,r){return t+r.found},0),all=api.rules.ATLAS.length*api.rules.ATLAS_REGION,lead=document.createElement("p");lead.className="at-lead";lead.textContent=total+" of "+all+" Atlas shapes found. Finish a region to reveal a Mack and Pooch constellation.";wrap.appendChild(lead);
 regions.forEach(function(r){wrap.appendChild(card(r,api,wrap))})}
/* One region card: header, the painted stage with a button over each constellation, the reward line and the list. */
function card(r,api,wrap){var art=document.createElement("article");art.className="at-region"+(r.done?" done":"")+(r.open?"":" locked");art.dataset.region=r.region;
 var item=r.item?(" and the "+itemName(r.item)):"",claimed=api.claims[r.region];
 art.innerHTML='<header><b>'+r.name+'</b><small>'+(r.open?r.found+" of 20 shapes"+(r.gold?" · ★ "+r.gold+" gold":""):"Opens at shape "+r.first)+'</small></header><div class="at-stage"></div><p class="at-reward"></p><div class="at-detail" hidden></div>';
 art.querySelector(".at-reward").textContent=r.done?r.figure+" shines here!"+(claimed?" Reward collected: 30 biscuits"+item+".":""):r.open?"Find all 20 to reveal "+r.figure+": 30 biscuits"+item+".":"Keep tracing to open this part of the sky.";
 var stage=art.querySelector(".at-stage");wrap.appendChild(art);var w=Math.max(260,Math.min(560,stage.clientWidth||320)),h=Math.round(w*2/3);wrap.removeChild(art);
 stage.appendChild(paint(r,w,h));
 r.groups.forEach(function(g,i){var b=document.createElement("button"),s=A.SLOTS[i];b.type="button";b.className="at-slot";b.style.left=(s[0]*100)+"%";b.style.top=(s[1]*100)+"%";b.disabled=!r.open;b.setAttribute("aria-label",r.name+", constellation "+(i+1)+": "+g.found+" of 5 shapes found"+(g.gold?", all gold":""));b.setAttribute("aria-expanded","false");
  b.addEventListener("click",function(){var d=art.querySelector(".at-detail"),same=!d.hidden&&d.dataset.group===String(i);art.querySelectorAll(".at-slot").forEach(function(x){x.setAttribute("aria-expanded","false")});if(same){d.hidden=true;return}b.setAttribute("aria-expanded","true");d.dataset.group=String(i);d.hidden=false;detail(d,g,api)});stage.appendChild(b)});
 return art}
/* The shapes of one constellation: found ones (and the next shape) can be traced from here. */
function detail(d,g,api){d.innerHTML="";g.shapes.forEach(function(s){var b=document.createElement("button"),reach=s.found||s.number===api.highestLevel;b.type="button";b.className="at-chip"+(s.found?" found":"");b.disabled=!reach;
 var marks=s.stars?"★★★".slice(0,s.stars)+"☆☆☆".slice(s.stars):s.found?"Found":reach?"Next":"Not yet";b.innerHTML='<span>'+s.number+'</span><b></b><i>'+marks+'</i>';b.querySelector("b").textContent=reach?api.title(s.number):"Hidden shape";
 b.setAttribute("aria-label","Shape "+s.number+(reach?", "+api.title(s.number):"")+", "+(s.stars?s.stars+" of 3 stars":marks));if(reach)b.addEventListener("click",function(){api.choose(s.number)});d.appendChild(b)})}
/* The painted card: the region's nebula, four constellations lit by progress, and its big figure. */
function paint(r,w,h){var c=SP.canvas(w,h,2.5),x=c.ctx,fig=A.figures[r.id],box=A.FIGURE[2]*w;
 SP.sky(x,w,h,r.region*313+5,A.colors[r.id]);if(!r.open){x.fillStyle="rgba(4,7,16,.62)";x.fillRect(0,0,w,h)}
 r.groups.forEach(function(g,i){var s=A.SLOTS[i],size=w*.26;SP.figure(x,A.group(r.region,i),s[0]*w,s[1]*h,size,{lit:g.found,gold:g.gold,alpha:r.open?1:.4})});
 if(r.done&&A.PAINTED.indexOf(r.id)>=0){var img=new Image();img.onload=function(){x.drawImage(img,A.FIGURE[0]*w,A.FIGURE[1]*h,box,box)};img.src="/images/starlight/atlas/"+r.id+".webp"}
 else SP.figure(x,fig,A.FIGURE[0]*w,A.FIGURE[1]*h,box,r.done?{}:{ghost:true,alpha:r.open?1:.5});
 SP.vignette(x,w,h);c.canvas.className="at-canvas";c.canvas.setAttribute("role","img");c.canvas.setAttribute("aria-label",r.name+(r.done?": "+r.figure+" shines in the stars":": "+r.found+" of 20 shapes found"));return c.canvas}
function itemName(id){return {"bandana-starry":"Starry night bandana","scarf-cozy":"Cozy striped scarf","medal-star":"Gold star medal"}[id]||"closet piece"}
var CSS='.at-wrap{display:grid;gap:14px}.at-lead{margin:0;color:var(--muted);font-size:13px}.at-region{border:1px solid color-mix(in srgb,var(--trace) 22%,var(--line));border-radius:18px;background:#ffffff05;overflow:hidden}'+
 '.at-region header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:11px 14px 9px}.at-region header b{font-size:16px}.at-region header small{color:var(--muted);font-size:12px;font-weight:700}'+
 '.at-region.done{border-color:#ffd27a88;box-shadow:0 0 24px #ffd27a22}.at-region.done header small{color:#ffd27a}.at-region.locked{opacity:.7}'+
 '.at-stage{position:relative;line-height:0}.at-canvas{display:block;width:100%;height:auto}.at-slot{position:absolute;width:26%;aspect-ratio:1/1;max-height:62%;border:0;border-radius:14px;background:transparent;cursor:pointer}.at-slot:focus-visible,.at-slot[aria-expanded=true]{outline:2px solid var(--trace);outline-offset:-2px;background:#ffffff0c}.at-slot:disabled{cursor:default}'+
 '.at-reward{margin:0;padding:9px 14px 11px;color:#dfe7ff;font-size:13px;font-weight:650}.at-region.done .at-reward{color:#ffe6ad}'+
 '.at-detail{display:grid;gap:6px;padding:0 12px 12px}.at-detail[hidden]{display:none}.at-chip{display:flex;align-items:center;gap:10px;min-height:42px;padding:7px 12px;border:1px solid var(--line);border-radius:12px;background:#ffffff08;color:#eef3ff;font:inherit;text-align:left;cursor:pointer}'+
 '.at-chip span{color:var(--muted);font-size:12px;min-width:2.4em}.at-chip b{flex:1;font-size:13px}.at-chip i{font-style:normal;color:#ffc45a;font-size:13px;letter-spacing:1px}.at-chip:disabled{opacity:.45;cursor:default}';
window.StarlightAtlasUI={render:render};
})();
