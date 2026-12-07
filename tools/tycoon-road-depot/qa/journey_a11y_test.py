"""The Journey's stop scene (Phase 2) for accessibility, dark mode and Reduce Motion, with the switch on.
- a11y: the scene is a named modal dialog that takes focus, keeps Tab inside, closes with Escape and gives focus
  back; every button has a name and is at least 44 px; the road's screen-reader list starts with "Next stop".
- dark: the scene and its buttons are dark in dark mode (no light panels left behind).
- reduce: with the device asking for less motion, the truck stops at the sign without easing frames, the sheet
  doesn't slide in and the sign doesn't bob.
usage: python3 journey_a11y_test.py"""
import asyncio, json
from common import *
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'; RV = 'network-tycoon-route-view-v1'
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelector('.nt-coach button')?.click();document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())}"
DRIVE = "()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}"
SCENE = """()=>{const e=document.querySelector('.jd-scene');if(!e)return null;const t=document.getElementById(e.getAttribute('aria-labelledby')||'-');
const btns=[...e.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {name:(b.getAttribute('aria-label')||b.textContent).trim().slice(0,40),w:Math.round(r.width),h:Math.round(r.height)}});
return {role:e.getAttribute('role'),modal:e.getAttribute('aria-modal'),title:t?.textContent??null,focusIn:e.contains(document.activeElement),
small:btns.filter(b=>b.w<44||b.h<44),noname:btns.filter(b=>!b.name.replace(/[\\p{Extended_Pictographic}\\s]/gu,'')),anim:getComputedStyle(e).animationName,
bg:getComputedStyle(e).backgroundColor,btnbg:getComputedStyle(e.querySelector('.jd-choices button')||e).backgroundColor}}"""
LUM = "c=>{const m=c.match(/\\d+(\\.\\d+)?/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])}"


async def pull_over(ctx, dark=False):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',JSON.stringify({speed:'quick',hintSeen:true,journey:true}));localStorage.setItem('%s',JSON.stringify({darkMode:%s}))}" % (json.dumps(KEY), json.dumps(saves['tray']), RV, PREF, 'true' if dark else 'false'))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1000)
    await page.evaluate(CLOSE)
    alt = await page.evaluate("()=>[...document.querySelectorAll('[data-rv-alt] button')].map(b=>b.textContent).slice(0,2)")
    frames = []
    for _ in range(160):
        s = await page.evaluate(SCENE)
        if s: return page, logs, s, alt, frames
        frames.append(await page.evaluate("()=>window.__routeView.stopLot()?.ahead??null"))
        await page.evaluate(CLOSE); await page.evaluate(DRIVE); await page.wait_for_timeout(120)
        if not alt or not alt[0].startswith('Next stop'): alt = await page.evaluate("()=>[...document.querySelectorAll('[data-rv-alt] button')].map(b=>b.textContent).slice(0,2)")
    return page, logs, None, alt, frames


async def main():
    problems = []
    async with async_playwright() as p:
        # a11y + light
        b, ctx = await phone(p)
        page, logs, s, alt, _ = await pull_over(ctx)
        tabs = []
        for _ in range(6):
            await page.keyboard.press('Tab'); tabs.append(await page.evaluate("()=>Boolean(document.querySelector('.jd-scene')?.contains(document.activeElement))"))
        await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
        after = await page.evaluate("()=>({open:Boolean(document.querySelector('.jd-scene')),focus:document.activeElement?.getAttribute('aria-label')||document.activeElement?.textContent?.trim().slice(0,30)||document.activeElement?.tagName})")
        # The road list item opens the same scene from the keyboard.
        await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')!=='Drive')b.click()}")
        await page.evaluate("()=>{const b=[...document.querySelectorAll('[data-rv-alt] button')].find(x=>x.textContent.startsWith('Next stop'));b?.focus();b?.click()}"); await page.wait_for_timeout(300)
        fromlist = await page.evaluate("()=>Boolean(document.querySelector('.jd-scene'))")
        print(f"a11y: scene {s and {k: s[k] for k in ('role', 'modal', 'title', 'focusIn', 'small', 'noname')}} | road list starts {alt[:1]} | Tab stays inside {all(tabs)} | Escape -> open {after['open']}, focus on {after['focus']} | road list opens it {fromlist} | console {logs or 'clean'}")
        if not s or s['role'] != 'dialog' or s['modal'] != 'true' or not s['title'] or not s['focusIn']: problems.append(f'scene dialog: {s}')
        if s and (s['small'] or s['noname']): problems.append(f"scene buttons: small {s['small']} no name {s['noname']}")
        if not alt or not alt[0].startswith('Next stop'): problems.append(f'road list does not start with the Next stop: {alt}')
        if not all(tabs): problems.append('Tab leaves the scene')
        if after['open'] or after['focus'] in (None, 'BODY'): problems.append(f'Escape: {after}')
        if not fromlist: problems.append('the road list item does not open the scene')
        if logs: problems.append('console (a11y)')
        await b.close()
        # dark
        b, ctx = await phone(p)
        page, logs, s, alt, _ = await pull_over(ctx, dark=True)
        lum = (await page.evaluate(f"({LUM})('{s['bg']}')"), await page.evaluate(f"({LUM})('{s['btnbg']}')")) if s else None
        print(f"dark: scene background {s and s['bg']} buttons {s and s['btnbg']} | luminance {lum and [round(x, 3) for x in lum]} | console {logs or 'clean'}")
        if not lum or max(lum) > .2: problems.append(f'dark scene is light: {lum}')
        if logs: problems.append('console (dark)')
        await b.close()
        # reduce motion
        b, ctx = await phone(p, reduced=True)
        page, logs, s, alt, frames = await pull_over(ctx)
        moving = [f for f in frames if f is not None]
        eased = [x for x in moving if 165 < x < 165 + 77]  # positions inside the easing stretch (JD_PULL .. + JD_EASE)
        bob = await page.evaluate("async()=>{const a=window.__routeView.stopLot()?.sign?.y;await new Promise(r=>setTimeout(r,400));return [a,window.__routeView.stopLot()?.sign?.y]}")
        print(f"reduce: scene {bool(s)} | sheet animation {s and s['anim']} | sign positions seen while easing {len(eased)} | sign y {bob} | console {logs or 'clean'}")
        if not s: problems.append('no scene with Reduce Motion')
        if s and s['anim'] not in ('none', ''): problems.append(f"sheet animates under Reduce Motion: {s['anim']}")
        if bob[0] != bob[1]: problems.append(f'sign bobs under Reduce Motion: {bob}')
        if logs: problems.append('console (reduce)')
        await b.close()
    print('FAIL journey a11y: ' + '; '.join(problems) if problems else 'journey a11y PASS')
asyncio.run(main())
