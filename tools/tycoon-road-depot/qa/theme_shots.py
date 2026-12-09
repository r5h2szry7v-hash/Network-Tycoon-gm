"""Dark mode / Reduce Motion / light screenshots of the road and Depot, with contrast and motion audits.
usage: python3 theme_shots.py dark|reduce|light"""
import asyncio, sys, json
from common import *
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
MODE = sys.argv[1] if len(sys.argv) > 1 else 'dark'

# WCAG contrast of visible text against the first solid background behind it. A see-through road card (goal, ribbon, fork
# header, alpha .5-.9) is judged over the worst scenery: black behind a light card, white behind a dark one.
CONTRAST = r"""(scope)=>{const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return {l:.2126*r+.7152*g+.0722*b,a:m[3]===undefined?1:+m[3]}};
const mix=(c,a,w)=>lum(`rgb(${c.match(/[\d.]+/g).slice(0,3).map(v=>v*a+w*(1-a)).join(',')})`).l;
const bgOf=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage&&s.backgroundImage!=='none')return null;const L=lum(s.backgroundColor);if(L&&L.a>.9)return L.l;if(L&&L.a>=.5&&n.matches('.rv-goal,.rv-ribbon,.rv-fork-head'))return mix(s.backgroundColor,L.a,L.l>.18?0:255);}return lum(getComputedStyle(document.body).backgroundColor)?.l??1};
const out=[];const root=document.querySelector(scope)||document.body;
for(const e of root.querySelectorAll('*')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().replace(/[\p{Extended_Pictographic}\s›‹×←→·•]/gu,'')))continue;const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(!r.width||r.bottom<0||r.top>innerHeight||s.visibility==='hidden'||+s.opacity<.3||e.closest('[hidden],.hidden'))continue;
const fg=lum(s.color),bg=bgOf(e);if(!fg||bg===null)continue;const ratio=(Math.max(fg.l,bg)+.05)/(Math.min(fg.l,bg)+.05);const big=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.6&&+s.fontWeight>=700);
if(ratio<(big?3:4.5)&&!(e.disabled||e.closest('[disabled]')))out.push(`${ratio.toFixed(2)} ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0,28)}" ${s.color} ${s.fontSize}`)}
return [...new Set(out)].slice(0,14)}"""
MOTION = "()=>document.getAnimations().filter(a=>a.playState==='running').map(a=>(a.animationName||a.transitionProperty||'anim')+'@'+(a.effect?.target?.className||'').toString().split(' ')[0])"

async def open_save(ctx, name, extra_prefs):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}));localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(saves[name]), json.dumps(PREF), json.dumps(json.dumps(extra_prefs))))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1300)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    return page, logs

async def main():
    prefs = {'darkMode': True} if MODE == 'dark' else {}
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=(MODE == 'reduce'))
        page, logs = await open_save(ctx, 'big', prefs)
        issues = {}
        async def shot(name, scope='#route-view'):
            await page.wait_for_timeout(450); await page.screenshot(path=f'{SHOTS}/{MODE}-{name}.png')
            if MODE != 'reduce':
                bad = await page.evaluate(CONTRAST, scope)
                if bad: issues[name] = bad
            else:
                run = await page.evaluate(MOTION)
                if run: issues[name] = run
        await page.wait_for_timeout(1600); await shot('road')
        if MODE == 'reduce':
            # the truck should not bob and the scene should change only once per week
            same = await page.evaluate("async()=>{const c=document.querySelector('#route-view canvas');const a=c.toDataURL();await new Promise(r=>setTimeout(r,300));return a===c.toDataURL()}")
            print('reduce: canvas still between week steps:', same)
        lots = await page.evaluate("()=>window.__routeView.lots()")
        if lots:
            await page.evaluate("id=>window.__routeView.card(id)", lots[0]['id']); await shot('road-card')
            await page.evaluate("()=>document.querySelector('[data-rv-card-close]')?.click()")
        await page.click('[data-rv-depot]'); await page.wait_for_timeout(800); await shot('depot')
        await page.evaluate("()=>document.querySelector('.dp-main').scrollTop=9999"); await shot('depot-bottom')
        # Phase 4: the three tabs, a neighborhood sheet, the Journal and a dialog it opens (the Garage)
        for t in ['build', 'crew', 'money']:
            await page.click(f'[data-dp-tab={t}]'); await page.evaluate("()=>document.querySelector('.dpj-tabs').scrollIntoView()"); await shot(f'tab-{t}')
        await page.click('[data-dp-tab=build]')
        d = await page.evaluate("()=>document.querySelector('[data-dp-district]')?.dataset.dpDistrict")
        if d: await page.click(f'[data-dp-district="{d}"]'); await shot('district'); await page.click('[data-dp-close]'); await page.wait_for_timeout(250)
        await page.click('[data-dp-journal]'); await shot('journal')
        await page.click('[data-jn=garage]'); await shot('desk-modal', '#modal')
        await page.evaluate("()=>document.getElementById('modal-close').click()")
        await page.close()
        # Story guide bubble
        page2 = await ctx.new_page(); watch(page2, logs)
        story = open('story_save.json').read()
        await page2.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(story), json.dumps(PREF), json.dumps(json.dumps(prefs))))
        await page2.goto(BASE + '/tycoon/', wait_until='load'); await page2.wait_for_timeout(1500)
        await page2.evaluate("()=>document.getElementById('resume-game').click()"); await page2.wait_for_timeout(1800)
        page = page2; await shot('story-coach', '.nt-coach')
        print(MODE, 'issues:', json.dumps(issues, indent=1, ensure_ascii=False) if issues else 'none', '| console', logs or 'clean')
        await b.close()
asyncio.run(main())
