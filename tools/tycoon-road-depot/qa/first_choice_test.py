"""First real choice (Journey plan, Phase 0 baseline; Phase 6 target: under 60 s). A brand-new player taps
"Start your town" and follows the guide straight away (tips dismissed at once, no reading time), at the default speed.
Times, from that first tap:
  network choice   the Wireless / Coax / Fiber buttons are on screen (the first real choice)
  first build      the first neighborhood is planned and the truck is back on the road
  first question   the first thing the game brings to the player while driving: a tray item that waits for a choice
                   (not "cash is low" or "chapter goal reached"), a letter, a pop-up or the yearly fork
Also counts taps and the tips that had to be dismissed on the way.
usage: python3 first_choice_test.py [story|free] [max driving seconds]"""
import asyncio, sys, json, time
from common import *
KIND = sys.argv[1] if len(sys.argv) > 1 else 'story'
LIMIT = float(sys.argv[2]) if len(sys.argv) > 2 else 120
ST = """()=>{const r=document.getElementById('route-view');return {tray:r?[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent):[],
coach:!!document.querySelector('.nt-coach'),modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,
fork:!!document.querySelector('.rv-fork'),scene:document.getElementById('jd-scene-title')?.textContent??null,screen:r?.querySelector('.rv-frame')?.dataset.screen,techs:!!document.querySelector('[data-dp-tech]')}}"""

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({hintSeen:true}))")
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
        taps = 0; tips = 0; t0 = time.time(); beats = {}
        def beat(name):
            if name not in beats: beats[name] = round(time.time() - t0, 1)
        async def tap(sel):
            nonlocal taps; taps += 1; await page.click(sel)
        async def clear_tips():
            nonlocal tips, taps
            n = await page.evaluate("()=>{let n=0;const c=document.querySelector('.nt-coach button');if(c){c.click();n++}return n}")
            tips += n; taps += n
        await tap('#home-new'); await page.wait_for_timeout(300)
        if KIND == 'story':
            await tap('[data-mode=casual]')
            for _ in range(3): await tap('#setup-next')
            await tap('#start-game')
        else: await page.evaluate("()=>window.__ntNewGame('balanced','classic')")
        await page.wait_for_timeout(1200)
        for _ in range(4):
            closed = await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden')){document.getElementById('modal-close').click();return 1}return 0}")
            taps += closed; await clear_tips(); await page.wait_for_timeout(250)
        await tap('[data-rv-depot]'); await page.wait_for_timeout(500); await clear_tips()
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); taps += 1
        await page.wait_for_selector('[data-dp-tech]'); beat('network choice'); await clear_tips()
        await tap('[data-dp-tech=wireless]'); await page.wait_for_timeout(150); await tap('.dp-act.primary'); await page.wait_for_timeout(600)
        for _ in range(4):
            r = await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Confirm|Use cash|Return|Continue|Back to/i.test(b.textContent));if(b){b.click();return 1}document.getElementById('modal-close').click();return 1}")
            if not r: break
            taps += 1; await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await clear_tips()
        await tap('[data-dp-drive]'); beat('first build'); await page.wait_for_timeout(150)
        drive = 0.0; last = time.time(); first = None
        while drive < LIMIT and time.time() - last < 60:
            await page.wait_for_timeout(250); now = time.time(); st = await page.evaluate(ST)
            if not (st['coach'] or st['modal'] or st['fork'] or st['screen'] != 'road'): drive += now - last
            last = now
            asks = [t for t in st['tray'] if t not in ('Cash is low', 'Chapter goal reached!')]
            if st['scene'] or asks or st['modal'] or st['fork']: first = st['scene'] or (asks[:1] or [st['modal'] or 'yearly fork'])[0]; beat('first question'); break
            if st['coach']: await clear_tips()
            if st['screen'] != 'road': await page.evaluate("()=>document.querySelector('[data-dp-drive]')?.click()")
        print(f'first choice {KIND}: network choice after {beats.get("network choice")} s · first build on the road after {beats.get("first build")} s · '
              f'first question after {beats.get("first question", "none within %d s of driving" % LIMIT)} s ({round(drive)} s of that driving: {first}) · {taps} taps, {tips} tips dismissed')
        print('  console', logs or 'clean')
        if beats.get('network choice') is None or beats['network choice'] > 60 or logs: print('FAIL first choice')
        await b.close()
asyncio.run(main())
