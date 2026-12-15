// Mack and Pooch art: the one place that knows which files draw them and when they may move.
// Pages reference the animated files (/images/companions/mack.svg, pooch.svg). This script swaps any
// <img> or SVG <image> showing them to the still files while the page asks for reduced motion, and back.
// The animated files also stop by themselves under the device's reduced-motion setting.
// Canvas code uses the still and blink files directly (see window.CompanionArt below).
(()=>{
 'use strict';
 // Written out in full so the offline precache finds the animated and still files (blink frames load on use).
 const art={
  mack:{live:'/images/companions/mack.svg',still:'/images/companions/mack-still.svg',blink:'/images/companions/mack-blink'+'.svg'},
  pooch:{live:'/images/companions/pooch.svg',still:'/images/companions/pooch-still.svg',blink:'/images/companions/pooch-blink'+'.svg'}
 };
 const match=/\/images\/companions\/(mack|pooch)(-still)?\.svg(?=$|[?#])/;
 const root=document.documentElement,media=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 function isReduced(){
  const shell=root.dataset.portfolioMotion;
  if(shell==='reduce')return true;
  if(root.classList.contains('pref-reduced-motion')||document.body?.classList.contains('pref-reduced-motion'))return true;
  return !!media?.matches&&shell!=='full';
 }
 const srcOf=el=>el.tagName.toLowerCase()==='img'?el.getAttribute('src'):(el.getAttribute('href')||el.getAttribute('xlink:href'));
 function fix(el){
  const src=srcOf(el),m=src&&src.match(match);if(!m)return;
  const want=isReduced()?art[m[1]].still:art[m[1]].live;
  if(src.replace(/[?#].*$/,'').endsWith(want))return;
  const next=src.replace(match,want);
  if(el.tagName.toLowerCase()==='img')el.setAttribute('src',next);else el.setAttribute('href',next);
 }
 // Mack and Pooch wear their closet piece wherever an <img> shows them. closet.js does the dressing and loads only once
 // a piece is worn. A spot with its own dress-up (Twinkle Tangle's wardrobe) opts out with data-no-dress.
 const worn=()=>{try{const w=JSON.parse(localStorage.getItem('nt-closet')||'null')?.wear;return !!(w&&(w.mack||w.pooch));}catch{return false;}};
 let closet=null;
 function dress(el){
  if(el.tagName.toLowerCase()!=='img'||el.classList.contains('nt-dress-piece')||el.closest('[data-no-dress]'))return;
  if(!worn()&&!el.parentElement?.classList.contains('nt-dress'))return;
  const go=()=>(closet||=import('/closet.js')).then(m=>m.dressUp(el)).catch(()=>{});
  if(el.complete&&el.naturalWidth)go();else el.addEventListener('load',go,{once:true});
 }
 const both=el=>{fix(el);dress(el);};
 const all=()=>document.querySelectorAll('img[src*="/images/companions/"],image[href*="/images/companions/"]').forEach(both);
 let queued=false;const soon=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;all();});};
 function start(){
  all();
  new MutationObserver(list=>{
   for(const r of list){
    if(r.type==='attributes'&&(r.target===root||r.target===document.body))return soon();
    if(r.type==='attributes'){if(r.attributeName==='src'||r.attributeName==='href')both(r.target);continue;}
    for(const n of r.addedNodes)if(n.nodeType===1){if(n.matches?.('img,image'))both(n);if(n.querySelector?.('img,image'))soon();}
   }
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href','class','data-portfolio-motion']});
  media?.addEventListener?.('change',all);
  window.addEventListener('nt:closet',all);
 }
 window.CompanionArt=Object.freeze({art,isReduced,src:(id,frame='live')=>(art[id]||art.mack)[frame]});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
