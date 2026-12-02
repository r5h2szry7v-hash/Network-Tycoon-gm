"""Contrast sweep (WCAG AA) over everything in the Depot: the main screen, every room, neighborhood sheets,
action cards on the road, and every desk. Each scrollable sheet is scrolled through so off-screen cards are
checked too. Gradient backgrounds are checked against every color stop (worst case).
usage: python3 contrast_sweep.py dark|light [--desks] [--shots]"""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
MODE = sys.argv[1] if len(sys.argv) > 1 else 'dark'; DESKS = '--desks' in sys.argv; SHOTS_ON = '--shots' in sys.argv

CONTRAST = r"""(scope)=>{
const parse=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;return {rgb:m.slice(0,3).map(Number),a:m[3]===undefined?1:+m[3]}};
const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const blend=(top,under)=>top.rgb.map((v,i)=>v*top.a+under[i]*(1-top.a));
// background colors behind an element: solid fills composited, gradients contribute every stop
const bgs=e=>{const layers=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);const img=s.backgroundImage&&s.backgroundImage!=='none'?[...s.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].map(x=>parse(x[0])):[];const c=parse(s.backgroundColor);layers.push({img,c});if((c&&c.a>.95)||(img.length&&img.every(x=>x.a>.95)))break;}
 let base=[[255,255,255]];const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>.5)base=[root.rgb];
 for(const L of layers.reverse()){if(L.c&&L.c.a>0)base=base.map(b=>blend(L.c,b));if(L.img.length){const nb=[];for(const b of base)for(const st of L.img)nb.push(blend(st,b));base=nb;}}
 return base};
const out=[],root=document.querySelector(scope)||document.body,vh=innerHeight;
for(const e of root.querySelectorAll('*')){
 if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().replace(/[\p{Extended_Pictographic}\s›‹×←→·•✓]/gu,'')))continue;
 const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(!r.width||r.bottom<0||r.top>vh||s.visibility==='hidden'||+s.opacity<.3||e.closest('[hidden],.hidden,[aria-hidden=true]'))continue;
 if(e.disabled||e.closest('[disabled],button:disabled'))continue;
 const fg=parse(s.color);if(!fg)continue;const B=bgs(e);
 let worst=99;for(const b of B){const L1=lum(blend(fg,b)),L2=lum(b);worst=Math.min(worst,(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05));}
 const big=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.6&&+s.fontWeight>=700);
 if(worst<(big?3:4.5)&&window.__bgOwners){let n=e;for(;n;n=n.parentElement){const st=getComputedStyle(n);const c=parse(st.backgroundColor);if((c&&c.a>.3)||(st.backgroundImage&&st.backgroundImage!=='none'))break;}if(n){const one=x=>x.tagName.toLowerCase()+(x.id?'#'+x.id:'')+(x.classList.length?'.'+[...x.classList].join('.'):'');let sig=one(n);if(!n.classList.length&&!n.id){let q=n.parentElement;while(q&&!q.classList.length&&!q.id)q=q.parentElement;if(q)sig=one(q)+' '+sig;}window.__bgOwners[sig]=(window.__bgOwners[sig]||0)+1;}}
 if(worst<(big?3:4.5)&&window.__fix&&e.closest('#modal')){const cls=x=>[...x.classList].filter(c=>!/^(hidden|on|active|selected)$/.test(c));let anc=e.parentElement;while(anc&&!cls(anc).length&&!anc.id)anc=anc.parentElement;const es=e.tagName.toLowerCase()+cls(e).map(c=>'.'+c).join('');const as=anc?(anc.id&&anc.id!=='modal-content'?'#'+anc.id:'.'+cls(anc).join('.')):'';const sel=('#modal '+(as&&as!=='.'?as+' ':'')+es).trim();
  if(document.querySelector(sel)){const k=sel+'|'+s.color;window.__fix[k]={sel,fg:fg.rgb,bgs:B.map(x=>x.map(Math.round)),big,btn:!!e.closest('button')};}}
 if(worst<(big?3:4.5)){const card=e.closest('.dp-card,.dp-tile,.dp-need,.dp-room,.dp-row,.dp-tech,.rv-card,.dp-sheet-head,.modal,section,[class*=card]');
  out.push(`${worst.toFixed(2)} [${card?String(card.className).split(' ')[0]:'-'}] ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().replace(/\s+/g,' ').slice(0,34)}" ${s.color} ${s.fontSize}`)}}
return [...new Set(out)]}"""

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); found = {}; owners = {}; fixes = {}
        for save in ['big', 'card', 'pressure', 'tfletter']:
            page = await ctx.new_page(); logs = []; watch(page, logs)
            await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}));localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(saves[save]), json.dumps(PREF), json.dumps(json.dumps({'darkMode': MODE == 'dark'}))))
            await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
            await page.evaluate("()=>{window.__bgOwners={};window.__fix={}}")
            await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
            CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}"
            await page.evaluate(CLOSE); await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
            async def sweep(name, scroller, scope):
                h = await page.evaluate("s=>{const e=document.querySelector(s);return e?e.scrollHeight:0}", scroller)
                y = 0; k = 0
                while True:
                    await page.evaluate("([s,y])=>{const e=document.querySelector(s);if(e)e.scrollTop=y}", [scroller, y]); await page.wait_for_timeout(120)
                    for line in await page.evaluate(CONTRAST, scope): found.setdefault(line, set()).add(name)
                    if SHOTS_ON: await page.screenshot(path=f'{SHOTS}/cs-{MODE}-{save}-{name.replace("/","-")}-{k}.png')
                    y += 600; k += 1
                    if y >= h or k > 12: break
            # road action card
            lots = await page.evaluate("()=>window.__routeView.lots()")
            if lots:
                await page.evaluate("id=>window.__routeView.card(id,'rival')", lots[-1]['id'])
                for line in await page.evaluate(CONTRAST, '.rv-card'): found.setdefault(line, set()).add('road card')
                await page.evaluate("()=>document.querySelector('[data-rv-card-close]')?.click()")
            if await page.evaluate("()=>!![...document.querySelectorAll('[data-rv-item]')].find(b=>/[Ll]etter/.test(b.textContent))"):
                await page.evaluate("()=>[...document.querySelectorAll('[data-rv-item]')].find(b=>/[Ll]etter/.test(b.textContent)).click()"); await page.wait_for_timeout(300)
                for line in await page.evaluate(CONTRAST, '.rv-letter'): found.setdefault(line, set()).add('letter')
                await page.evaluate("()=>document.querySelector('[data-tf-close]')?.click()")
            await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()"); await page.wait_for_timeout(600)
            await sweep('depot', '.dp-main', '#route-view')
            for room in ['build', 'money', 'people', 'company']:
                await page.evaluate("r=>document.querySelector(`[data-dp-room=${r}]`).click()", room); await page.wait_for_timeout(300)
                await sweep(f'room {room}', '[data-dp-sheet]', '[data-dp-sheet]')
                await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.wait_for_timeout(150)
            await page.evaluate("()=>document.querySelector('[data-dp-room=build]').click()")
            ids = await page.evaluate("()=>[...document.querySelectorAll('[data-dp-district]')].map(b=>b.dataset.dpDistrict)")
            for d in ids[:6]:
                await page.evaluate("d=>document.querySelector(`[data-dp-district=\"${d}\"]`)?.click()", d); await page.wait_for_timeout(250)
                await sweep(f'neighborhood {d}', '[data-dp-sheet]', '[data-dp-sheet]')
                await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.wait_for_timeout(150)
                await page.evaluate("()=>document.querySelector('[data-dp-room=build]')?.click()"); await page.wait_for_timeout(150)
            await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()")
            if DESKS:
                for room in ['build', 'money', 'people', 'company']:
                    await page.evaluate("r=>document.querySelector(`[data-dp-room=${r}]`).click()", room); await page.wait_for_timeout(250)
                    tiles = await page.evaluate("()=>[...document.querySelectorAll('[data-dp-tile]')].map(t=>({i:t.dataset.dpTile,t:t.querySelector('strong')?.textContent.trim()||t.textContent.trim().slice(0,20)}))")
                    for t in tiles:
                        if not await page.evaluate("()=>!document.querySelector('[data-dp-sheet]').classList.contains('hidden')"):
                            await page.evaluate("r=>document.querySelector(`[data-dp-room=${r}]`).click()", room); await page.wait_for_timeout(200)
                        await page.evaluate("i=>document.querySelector(`[data-dp-tile=\"${i}\"]`)?.click()", t['i']); await page.wait_for_timeout(350)
                        if await page.evaluate("()=>!document.getElementById('modal').classList.contains('hidden')"):
                            await sweep(f'desk {t["t"]}', '#modal .modal-scroll, #modal-scroll, #modal .modal', '#modal')
                        await page.evaluate(CLOSE)
                    await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()")
            for k, v in (await page.evaluate("()=>window.__bgOwners")).items(): owners[k] = owners.get(k, 0) + v
            fixes.update(await page.evaluate("()=>window.__fix"))
            await page.close()
        if '--fixes' in sys.argv: json.dump(fixes, open(f'/tmp/contrast-fixes-{MODE}.json', 'w'), indent=1)
        if '--owners' in sys.argv:
            print('background owners:'); [print('  ', v, k) for k, v in sorted(owners.items(), key=lambda x: -x[1])]
        print(f'contrast {MODE}: {len(found)} problems' + (':' if found else ''))
        for line, where in sorted(found.items(), key=lambda x: float(x[0].split()[0])):
            print('  ', line, '|', ', '.join(sorted(where))[:120])
        await b.close()
asyncio.run(main())
