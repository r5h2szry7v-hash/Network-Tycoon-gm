"""Pixel-based text contrast: what the player actually sees, whatever paints the background
(solid fills, gradients, ::before/::after layers, images, overlays, backdrop blur).
For every visible text element inside `scope`, it records the text color and box, hides all text for one screenshot,
then compares the text color with the real pixels behind it. A line fails when a quarter or more of the pixels
behind the text are below WCAG AA (4.5:1, or 3:1 for large text).
    from pixel_contrast import pixel_contrast
    lines = await pixel_contrast(page, '#modal')       # ["2.10 [card] span.x "Text" rgb(...) 13px", …]
"""
import io
from PIL import Image

TEXTS = r"""(scope)=>{const root=document.querySelector(scope);if(!root)return [];const out=[];
const parse=c=>{const m=c.match(/[\d.]+/g);return m?{rgb:m.slice(0,3).map(Number),a:m[3]===undefined?1:+m[3]}:null};
for(const e of root.querySelectorAll('*')){
 const own=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim().replace(/[\p{Extended_Pictographic}\s›‹×←→·•✓\u{FE0F}]/gu,''));if(!own.length)continue;
 const s=getComputedStyle(e);if(s.visibility==='hidden'||+s.opacity<.3||e.closest('[hidden],.hidden,[aria-hidden=true]')||e.disabled||e.closest('button:disabled'))continue;
 let op=1;for(let n=e;n;n=n.parentElement)op*=+getComputedStyle(n).opacity;if(op<.3)continue;
 if(e.closest('svg'))continue; // SVG labels use fill/stroke halos; the style check covers them
 const fgc=parse(s.color);if(!fgc||fgc.a<.15||parseFloat(s.fontSize)<6)continue;
 // visually hidden text (screen-reader labels): clipped, or outside an ancestor that hides overflow
 let hidden=false;const clips=[];for(let n=e;n&&n!==document.body;n=n.parentElement){const ns=getComputedStyle(n);if((ns.clip&&ns.clip!=='auto')||(ns.clipPath&&ns.clipPath!=='none'&&n===e))hidden=true;if(ns.overflow!=='visible'||ns.overflowX!=='visible'||ns.overflowY!=='visible')clips.push(n.getBoundingClientRect())}
 if(hidden)continue;
 // fading or moving right now (toasts, ribbons, card entrances): check it once it settles
 let moving=false;for(let n=e;n&&n!==document.body;n=n.parentElement){if(n.getAnimations().some(a=>a.playState==='running'&&a.effect?.getKeyframes?.().some(k=>'opacity' in k||'transform' in k)))moving=true}
 if(moving)continue;
 for(const t of own){const rg=document.createRange();rg.selectNodeContents(t);for(const r0 of rg.getClientRects()){
  let r={left:r0.left,top:r0.top,right:r0.right,bottom:r0.bottom};for(const c of clips){r={left:Math.max(r.left,c.left),top:Math.max(r.top,c.top),right:Math.min(r.right,c.right),bottom:Math.min(r.bottom,c.bottom)}}
  r.width=r.right-r.left;r.height=r.bottom-r.top;
  if(r.width<4||r.height<6||r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)continue;
  // covered by another layer (a sheet or pop-up on top): not what the player is reading
  const ys=(r.top+r.bottom)/2,xs=[r.left+2,(r.left+r.right)/2,r.right-2];if(xs.some(x=>{const hit=document.elementFromPoint(x,ys);return !hit||!(e.contains(hit)||hit.contains(e))}))continue;
  const fs=parseFloat(s.fontSize),big=fs>=24||(fs>=18.6&&+s.fontWeight>=700);
  const card=e.closest('[class*=card],[class*=sheet],[class*=panel],.modal,section,[role=dialog]');
  out.push({x:Math.max(0,r.left),y:Math.max(0,r.top),w:Math.min(innerWidth,r.right)-Math.max(0,r.left),h:Math.min(innerHeight,r.bottom)-Math.max(0,r.top),
   fg:parse(s.color),big,box:[r.left,r.top,r.width,r.height],label:`[${card?String(card.getAttribute('class')||card.tagName).split(' ')[0]:'-'}] ${e.tagName.toLowerCase()}.${String(e.getAttribute('class')||'').split(' ')[0]} "${e.textContent.trim().replace(/\s+/g,' ').slice(0,34)}" ${s.color} ${s.fontSize}`})}}}
return out}"""
HIDE = "()=>{const st=document.createElement('style');st.id='__pxhide';st.textContent='*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}';document.head.appendChild(st)}"
SHOW = "()=>document.getElementById('__pxhide')?.remove()"


def _lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2])


def _ratio(a, b):
    la, lb = _lum(a), _lum(b)
    return (max(la, lb) + .05) / (min(la, lb) + .05)


async def pixel_contrast(page, scope='body', shot=None):
    texts = await page.evaluate(TEXTS, scope)
    if not texts: return []
    await page.evaluate(HIDE); await page.wait_for_timeout(60)
    png = await page.screenshot()
    await page.evaluate(SHOW)
    img = Image.open(io.BytesIO(png)).convert('RGB'); sx = img.width / (await page.evaluate('innerWidth'))
    out = set(); bad = []
    for t in texts:
        if not t['fg']: continue
        box = (int(t['x'] * sx), int(t['y'] * sx), int((t['x'] + t['w']) * sx), int((t['y'] + t['h']) * sx))
        if box[2] - box[0] < 2 or box[3] - box[1] < 2: continue
        crop = img.crop(box); crop.thumbnail((40, 16))
        px = list(crop.getdata())
        fg, a = t['fg']['rgb'], t['fg']['a']
        ratios = sorted(_ratio([fg[i] * a + p[i] * (1 - a) for i in range(3)], p) for p in px)
        q = ratios[len(ratios) // 4]  # a quarter of the background behind the text is at or below this
        if q < (3 if t['big'] else 4.5): out.add(f"{q:.2f} {t['label']}"); bad.append(box)
    if shot and bad:
        from PIL import ImageDraw
        full = Image.open(io.BytesIO(await page.screenshot())).convert('RGB'); d = ImageDraw.Draw(full)
        for b in bad: d.rectangle([b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3], outline=(255, 40, 40), width=4)
        full.save(shot)
    return sorted(out)
