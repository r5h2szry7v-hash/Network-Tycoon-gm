"""A new Story game with the Journey switch on plays its first chapter with stops only (Journey plan, Phase 3).
Start a new Casual Story town -> Rosa's stop (chapter 1 starts) -> "Plan it at the depot" -> build the first
neighborhood -> drive -> when it is online, Rosa's "chapter done" stop -> "On to the next chapter" -> Lena & Theo's
stop for chapter 2. The Depot's story card is never used, no chapter-guide pop-up opens, no console errors.
Screenshot: journey-act1-done.png (Rosa's thanks).
usage: python3 journey_act1_test.py"""
import asyncio, json
from common import *
KEY = 'network-tycoon-prototype-v2'
ST = """()=>{const g=JSON.parse(localStorage.getItem('%s')||'null');const s=window.__routeView?.scene?.();return {scene:s&&{kind:s.kind,key:s.key},title:document.getElementById('jd-scene-title')?.textContent??'',
ch:g?.storyCampaign?.chapter,month:g?.month,screen:document.querySelector('#route-view .rv-frame')?.dataset.screen,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent}}""" % KEY


async def main():
    problems = []; modals = []
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({hintSeen:true,speed:'quick',journey:true}))")
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
        tip = "()=>{const c=document.querySelector('.nt-coach button');if(c){c.click();return 1}return 0}"
        await page.click('#home-new'); await page.wait_for_timeout(300); await page.click('[data-mode=casual]'); [await page.click('#setup-next') for _ in range(3)]; await page.click('#start-game'); await page.wait_for_timeout(1200)
        for _ in range(4):
            await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}"); await page.evaluate(tip); await page.wait_for_timeout(250)
        # Drive until Rosa's stop opens.
        async def until(kind, secs):
            for _ in range(secs * 4):
                await page.wait_for_timeout(250); v = await page.evaluate(ST)
                if v['modal']: modals.append(v['modal']); await page.evaluate("()=>document.getElementById('modal-close').click()")
                if v['scene'] and v['scene']['kind'] == kind: return v
                if v['scene']: await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")
                await page.evaluate(tip)
                if v['screen'] == 'road': await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}")
                else: await page.evaluate("()=>document.querySelector('[data-dp-drive]')?.click()")
            return None
        v = await until('intro', 40)
        print(f"start: {v and v['title']} | chapter {v and v['ch']}", flush=True)
        if not v or 'Rosa' not in v['title']: problems.append('no Rosa stop at the start')
        else:
            await page.evaluate("()=>[...document.querySelectorAll('.jd-choices button')].find(b=>/depot/i.test(b.textContent))?.click()"); await page.wait_for_timeout(600)
            await page.evaluate(tip)
            await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}")
            await page.wait_for_selector('[data-dp-tech]'); await page.evaluate(tip)
            await page.click('[data-dp-tech=wireless]'); await page.wait_for_timeout(150); await page.click('.dp-act.primary'); await page.wait_for_timeout(600)
            for _ in range(4):
                r = await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Confirm|Use cash|Return|Continue|Back to/i.test(b.textContent));if(b){b.click();return 1}document.getElementById('modal-close').click();return 1}")
                if not r: break
                await page.wait_for_timeout(500)
            await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.evaluate(tip)
            await page.evaluate("()=>document.querySelector('[data-dp-drive]')?.click()")
            v = await until('story', 150)
            print(f"chapter 1 done: {v and v['title']} | month {v and v['month']}", flush=True)
            if not v: problems.append('no chapter-done stop')
            else:
                await page.wait_for_timeout(400); await page.screenshot(path=f'{SHOTS}/journey-act1-done.png')
                await page.evaluate("()=>document.querySelector('.jd-choices button').click()"); await page.wait_for_timeout(600)
                v = await until('intro', 40)
                print(f"chapter 2: {v and v['title']} | chapter {v and v['ch']}", flush=True)
                if not v or v['ch'] != 2 or 'Lena' not in v['title']: problems.append('chapter 2 did not start with Lena & Theo')
        guides = [m for m in modals if m and ('chapter' in m.lower() or 'guide' in m.lower())]
        print(f"pop-ups on the way: {modals} | console {logs or 'clean'}")
        if guides: problems.append(f'chapter pop-ups {guides}')
        if logs: problems.append('console')
        await b.close()
    print('journey act1 ' + ('PASS' if not problems else 'FAIL ' + '; '.join(problems)))


asyncio.run(main())
