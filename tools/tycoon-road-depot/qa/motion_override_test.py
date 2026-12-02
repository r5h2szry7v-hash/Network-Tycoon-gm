"""Device asks for reduced motion; the player turns on "Ignore device reduced-motion setting" in Settings
(Depot ⌂ Home menu → Settings). Full motion should return on the road and stay on after a reload."""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
# smooth driving = the road moves between frames inside a week; still = it only jumps once per week
MOTION = """async()=>{const c=document.querySelector('#route-view canvas');const a=c.toDataURL();await new Promise(r=>setTimeout(r,250));const b=c.toDataURL();
return {reducedClass:document.documentElement.classList.contains('pref-reduced-motion'),canvasMoving:a!==b,deviceAsks:matchMedia('(prefers-reduced-motion: reduce)').matches,
pref:JSON.parse(localStorage.getItem('%s')||'{}').ignoreSystemReducedMotion??false}}""" % PREF

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True); page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves['big'])))
        async def resume():
            await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
            await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1500)
            await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())"); await page.wait_for_timeout(600)
        await resume()
        print('1 device reduced, default setting :', await page.evaluate(MOTION))
        # Depot → ⌂ Home → Settings → toggle
        await page.click('[data-rv-depot]'); await page.wait_for_timeout(500)
        await page.click('[data-dp-home]'); await page.click('[data-dp-go=settings]'); await page.wait_for_timeout(700)
        toggle = page.locator('#modal input[data-pref=ignoreSystemReducedMotion], #modal [data-preference=ignoreSystemReducedMotion]')
        if not await toggle.count():
            toggle = page.locator('#modal label', has_text='Ignore device reduced-motion setting').locator('input')
        await toggle.scroll_into_view_if_needed(); await page.wait_for_timeout(300)
        await page.screenshot(path=f'{SHOTS}/motion-setting.png')
        await toggle.click(); await page.wait_for_timeout(400)
        await page.screenshot(path=f'{SHOTS}/motion-setting-on.png')
        await page.evaluate("()=>document.getElementById('modal-close').click()"); await page.wait_for_timeout(400)
        await page.click('[data-dp-drive]'); await page.wait_for_timeout(800)
        print('2 after turning the toggle on      :', await page.evaluate(MOTION))
        await resume()
        print('3 after a reload                   :', await page.evaluate(MOTION))
        # and turning it back off restores reduced motion
        await page.evaluate("k=>{const p=JSON.parse(localStorage.getItem(k));p.ignoreSystemReducedMotion=false;localStorage.setItem(k,JSON.stringify(p))}", PREF)
        await resume()
        print('4 toggle off again                 :', await page.evaluate(MOTION))
        print('console', logs or 'clean')
        await b.close()
asyncio.run(main())
