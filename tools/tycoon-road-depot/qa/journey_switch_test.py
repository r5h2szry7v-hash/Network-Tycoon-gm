"""The Journey is the only road (Phase 6). The "Classic road (old)" setting is gone: ?journey=0 and a saved
journey:false from before both still give the Journey, Settings has no Classic road row (screenshots in light and
dark, with a contrast check on the Game flow section), and the road shows at most one Next stop chip.
usage: python3 journey_switch_test.py"""
import asyncio, json
from common import *
import re
# The contrast check from theme_shots.py (that file runs when imported, so read its text).
CONTRAST = re.search(r'CONTRAST = r"""(.*?)"""', open('theme_shots.py').read(), re.S).group(1)
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'; RV = 'network-tycoon-route-view-v1'
STATE = "()=>({on:window.__routeView?.journey?.(),html:document.documentElement.dataset.ntJourney??null})"
ROAD = "()=>{const r=document.getElementById('route-view');return {screen:r?.querySelector('.rv-frame')?.dataset.screen,tray:[...(r?.querySelectorAll('.rv-chip strong')??[])].map(e=>e.textContent),journal:!!r?.querySelector('[data-rv-journal]:not([hidden])'),chest:!!r?.querySelector('[data-rv-chest]')}}"

async def main():
    problems = []
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        # An old road preference with the Classic road on.
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',JSON.stringify({speed:'quick',hintSeen:true,journey:false}))}" % (json.dumps(KEY), json.dumps(saves['route']), RV))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1000)
        saved_off = await page.evaluate(STATE)
        await page.goto(BASE + '/tycoon/?journey=0', wait_until='load'); await page.wait_for_timeout(1000)
        query_off = await page.evaluate(STATE)
        print(f'journey: saved journey:false {saved_off} · ?journey=0 {query_off}')
        if saved_off != {'on': True, 'html': '1'} or query_off != {'on': True, 'html': '1'}: problems.append('the Classic road can still come back')
        # Settings from the home page, light then dark: no Classic road row.
        for dark in (False, True):
            await page.evaluate("(d)=>localStorage.setItem('%s',JSON.stringify({...JSON.parse(localStorage.getItem('%s')||'{}'),darkMode:d}))" % (PREF, PREF), dark)
            await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1000)
            await page.click('#home-settings'); await page.wait_for_timeout(500)
            row = await page.evaluate("()=>!!document.querySelector('[data-journey-pref]')||/Classic road/.test(document.getElementById('modal-content').textContent)")
            mode = 'dark' if dark else 'light'
            await page.screenshot(path=f'{SHOTS}/journey-settings-{mode}.png')
            bad = await page.evaluate(CONTRAST, '#modal')
            print(f'settings {mode}: classic row {row} | low contrast {len(bad)}')
            if row: problems.append(f'settings {mode} still has the Classic road row')
            if bad: problems.append(f'{len(bad)} low-contrast lines in Settings ({mode})')
            await page.evaluate("()=>document.getElementById('modal-close').click()")
        # The road: one Next stop chip at most, the Journal button, no old finds chest.
        await page.evaluate("()=>localStorage.setItem(%s,%s)" % (json.dumps(KEY), json.dumps(saves['route'])))
        await page.goto(BASE + '/tycoon/?journey=0', wait_until='load'); await page.wait_for_timeout(1000)
        await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
        road = await page.evaluate(ROAD)
        print(f'road {road}')
        if len(road['tray']) > 1 or any(not t.startswith('Next stop') for t in road['tray']): problems.append(f"tray {road['tray']}")
        if not road['journal'] or road['chest']: problems.append('the road bar is not the Journey one')
        print('  console', logs or 'clean')
        print('FAIL journey switch: ' + '; '.join(problems) if problems or logs else 'journey switch PASS')
        await b.close()
asyncio.run(main())
