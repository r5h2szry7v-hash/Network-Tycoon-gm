// ---------------------------------------------------------------------------------------------
// Rig: draws a layered SVG (Mack and Pooch's rigged art) on a canvas, posed part by part.
// The SVG's groups with class="rig" are the moving parts; data-pivot is each part's pivot in
// viewBox units, and data-closed is a lid's closed transform (design/companions/README.md).
// Loading splits the picture into layers, in painting order: each layer is a run of shapes that move
// together (same part, same clip), turned into a small bitmap once per size. Drawing replays the
// layers with each part's transform, so a pose costs a few dozen drawImage calls and no SVG work.
// Clips (the eyes) stay vector (Path2D) and are applied in the part's frame, so pupils and lids move
// inside the eye instead of dragging the eye's edge with them.
// ---------------------------------------------------------------------------------------------
const SVGNS='http://www.w3.org/2000/svg';
const SKIP=new Set(['defs','clipPath','style','title','desc','metadata']);
const KEEP=['fill','stroke','stroke-width','stroke-linejoin','stroke-linecap','stroke-miterlimit','fill-rule','clip-rule','opacity','fill-opacity','stroke-opacity','style'];
// "translate(x y)" or "translate(x,y)" -> [x,y]; anything else -> [0,0] (the rigged files only translate lids).
function rgTranslate(s){const m=/translate\(\s*([-\d.e]+)[\s,]+([-\d.e]+)?\s*\)/.exec(s||'');return m?[+m[1],+(m[2]??0)]:[0,0];}
// Presentation attributes a group passes down to its shapes, as an attribute string.
function rgAttrs(el){let a='';for(const k of KEEP){const v=el.getAttribute(k);if(v!==null)a+=` ${k}="${v.replace(/"/g,'&quot;')}"`;}return a;}
const rgEsc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');

// Reads the SVG at url and returns the rig: parts (with pivots), layers (markup and bounds) and content bounds.
// Bitmaps are made later, per size, by rigReady().
export async function loadRig(url){
 const text=await(await fetch(url)).text(),doc=new DOMParser().parseFromString(text,'image/svg+xml'),svg=doc.documentElement;
 if(svg.localName!=='svg')throw new Error('Rig: not an SVG: '+url);
 const clips={};for(const cp of svg.querySelectorAll('clipPath'))clips[cp.id]=[...cp.querySelectorAll('path')].map(p=>p.getAttribute('d')).join(' ');
 const parts={},layers=[],root={id:'',parent:null,px:0,py:0,base:[0,0],closed:null,depth:0};
 let cur=null;
 // walk in painting order; owner is the nearest rig part, clips the active clip-paths with the part whose frame they use
 const walk=(el,owner,cl,wrap)=>{for(const ch of el.children){const tag=ch.localName;if(SKIP.has(tag))continue;
  if(tag==='g'){let o=owner;if(ch.classList.contains('rig')&&ch.id){const pv=(ch.getAttribute('data-pivot')||'0 0').trim().split(/[\s,]+/).map(Number);
    o={id:ch.id,parent:owner,px:pv[0]||0,py:pv[1]||0,base:rgTranslate(ch.getAttribute('transform')),closed:ch.hasAttribute('data-closed')?rgTranslate(ch.getAttribute('data-closed')):null,depth:owner.depth+1};parts[ch.id]=o;}
   let c2=cl;const cp=ch.getAttribute('clip-path'),id=cp&&/#([^)'"]+)/.exec(cp)?.[1];if(id&&clips[id])c2=[...cl,{d:clips[id],part:o}];
   const a=rgAttrs(ch);walk(ch,o,c2,a?[...wrap,a]:wrap);continue;}
  const sig=owner.id+'|'+cl.map(x=>x.d.length+x.part.id).join(',');
  if(!cur||cur.sig!==sig){cur={sig,part:owner,clips:cl,markup:''};layers.push(cur);}
  let m=new XMLSerializer().serializeToString(ch).replace(/ xmlns="[^"]*"/g,'');for(let i=wrap.length-1;i>=0;i--)m=`<g${wrap[i]}>${m}</g>`;cur.markup+=m;}};
 walk(svg,root,[],[rgAttrs(svg)].filter(Boolean));
 // bounds of each layer, measured in a hidden live SVG (shapes carry no transforms of their own)
 const vb=(svg.getAttribute('viewBox')||'0 0 100 100').split(/[\s,]+/).map(Number),probe=document.createElementNS(SVGNS,'svg');
 probe.setAttribute('viewBox',vb.join(' '));probe.setAttribute('aria-hidden','true');probe.style.cssText='position:absolute;left:-9999px;top:0;width:100px;height:100px;visibility:hidden';document.body.appendChild(probe);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const L of layers){const g=document.createElementNS(SVGNS,'g');g.innerHTML=L.markup;probe.appendChild(g);const b=g.getBBox();probe.removeChild(g);
  L.b=[b.x-1.5,b.y-1.5,b.width+3,b.height+3];if(b.width*b.height>0){x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);x1=Math.max(x1,b.x+b.width);y1=Math.max(y1,b.y+b.height);}}
 probe.remove();
 // each layer's chain of parts from the root, with the clips that sit in each part's frame
 for(const L of layers){const chain=[];for(let p=L.part;p;p=p.parent)chain.unshift({part:p,clips:[]});for(const cl of L.clips){const e=chain.find(e=>e.part===cl.part)??chain[0];e.clips.push(new Path2D(cl.d));}L.chain=chain;}
 return{url,vb,parts,layers:layers.filter(L=>L.b[2]>1.5*2&&L.b[3]>1.5*2),box:[x0,y0,x1-x0,y1-y0],sizes:{}};
}

// Bitmaps for one size: content width in device pixels, rounded up to a 24 px step so a small change in
// the window does not make new bitmaps. Resolves when ready; drawRig uses the nearest ready size meanwhile.
export function rigReady(rig,px){
 const step=Math.max(48,Math.ceil(px/24)*24);if(rig.sizes[step])return rig.sizes[step].done;
 const s=step/rig.box[2],entry={s,ok:false,bm:[]};rig.sizes[step]=entry;
 entry.done=Promise.all(rig.layers.map(async(L,i)=>{const[bx,by,bw,bh]=L.b,X=Math.floor(bx*s)/s,Y=Math.floor(by*s)/s,w=Math.ceil((bx+bw-X)*s),h=Math.ceil((by+bh-Y)*s);
  const src=`<svg xmlns="${SVGNS}" viewBox="${X} ${Y} ${w/s} ${h/s}" width="${w}" height="${h}">${L.markup}</svg>`,im=new Image();im.decoding='async';
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);await im.decode();
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);entry.bm[i]={cv,x:X,y:Y,w:w/s,h:h/s};}))
  .then(()=>{entry.ok=true;return entry;});
 return entry.done;
}
function rgBest(rig,px){let best=null;for(const k in rig.sizes){const e=rig.sizes[k];if(!e.ok)continue;if(!best||(+k>=px&&(best.k<px||+k<best.k))||(best.k<px&&+k>best.k))best={k:+k,e};}return best?.e??null;}

// Draws the rig with its content's bottom center at (x, y), w CSS px wide (dpr: device pixels per CSS px).
// pose: { partId: {r (radians), x, y (viewBox units), sx, sy, t (lids: 0 open, 1 closed)} }.
// Returns false until bitmaps for some size exist (the caller draws its fallback).
export function drawRig(c,rig,pose,x,y,w,dpr){
 const px=w*dpr;rigReady(rig,px);const e=rgBest(rig,px);if(!e)return false;
 const[bx,by,bw,bh]=rig.box,k=w/bw;c.save();c.translate(x,y);c.scale(k,k);c.translate(-(bx+bw/2),-(by+bh));
 for(let i=0;i<rig.layers.length;i++){const L=rig.layers[i],bm=e.bm[i];if(!bm)continue;c.save();
  for(const{part,clips}of L.chain){if(part.id){const p=pose[part.id];let tx=part.base[0],ty=part.base[1];
    if(part.closed&&p?.t){tx+=(part.closed[0]-tx)*p.t;ty+=(part.closed[1]-ty)*p.t;}
    if(p&&(p.r||p.x||p.y||(p.sx??1)!==1||(p.sy??1)!==1)){c.translate(part.px+(p.x||0),part.py+(p.y||0));if(p.r)c.rotate(p.r);c.scale(p.sx??1,p.sy??1);c.translate(-part.px,-part.py);}
    if(tx||ty)c.translate(tx,ty);}
   for(const cp of clips)c.clip(cp);}
  c.drawImage(bm.cv,bm.x,bm.y,bm.w,bm.h);c.restore();}
 c.restore();return true;
}
