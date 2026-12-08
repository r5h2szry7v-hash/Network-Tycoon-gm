"""The Journey switch. Since Phase 4 the Journey is the default: ?journey=0 turns it off (Classic road), it stays off after
a reload, Settings shows it as "Classic road (old)" (ticked = classic) and turns the Journey back on, and ?journey=1 turns
it on. With the Journey on the tray shows one Next stop (Phase 1); the rest of the road is the same. Settings screenshots
in light and dark, with contrast and tap sizes.
usage: python3 journey_switch_test.py"""
import asyncio, json
from common import *
import re
# The contrast check from theme_shots.py (that file runs when imported, so read its text).
CONTRAST = re.search(r'CONTRAST = r"""(.*?)"""', open('theme_shots.py').read(), re.S).group(1)
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'; RV = 'network-tycoon-route-view-v1'
STATE = "()=>({on:window.__routeView?.journey?.(),pref:JSON.parse(localStorage.getItem('%s')||'{}').journey??null})" % RV
ROAD = "()=>{const r=document.getElementById('route-view');return {screen:r?.querySelector('.rv-frame')?.dataset.screen,date:r?.querySelector('[data-rv-date]')?.textContent,tray:[...(r?.querySelectorAll('.rv-chip strong')??[])].map(e=>e.textContent),needs:[...(r?.querySelectorAll('.dp-need strong')??[])].map(e=>e.textContent),modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent}}"
ROW = "()=>{const i=document.querySelector('[data-journey-pref]');const l=i?.closest('label');if(!l)return null;l.scrollIntoView({block:'center'});const r=l.getBoundingClientRect();return {checked:i.checked,text:l.textContent.trim().replace(/\\s+/g,' '),w:Math.round(r.width),h:Math.round(r.height)}}"

async def main():
    problems = []
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves['route']), RV))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1000)
        dflt = await page.evaluate(STATE)
        await page.goto(BASE + '/tycoon/?journey=0', wait_until='load'); await page.wait_for_timeout(1000)
        off = await page.evaluate(STATE)
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1000)
        kept = await page.evaluate(STATE)
        print(f'journey switch: default {dflt} · ?journey=0 {off} · after reload {kept}')
        if dflt['on'] is not True or off['on'] is not False or kept['on'] is not False: problems.append('the Journey is not the default, or classic does not stick')
        # Settings from the home page, light then dark.
        for dark in (False, True):
            await page.evaluate("(d)=>localStorage.setItem('%s',JSON.stringify({...JSON.parse(localStorage.getItem('%s')||'{}'),darkMode:d}))" % (PREF, PREF), dark)
            await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1000)
            await page.click('#home-settings'); await page.wait_for_timeout(500)
            row = await page.evaluate(ROW); await page.wait_for_timeout(200)
            mode = 'dark' if dark else 'light'
            await page.screenshot(path=f'{SHOTS}/journey-settings-{mode}.png')
            bad = [x for x in await page.evaluate(CONTRAST, '#modal') if 'Classic road' in x or 'before the Journey' in x]
            print(f'settings {mode}: {row} | low contrast {bad}')
            if not row or not row['checked'] or 'Classic road' not in row['text'] or row['h'] < 44: problems.append(f'settings row {mode}: {row}')
            if bad: problems.append(f'{len(bad)} low-contrast lines in the switch row')
            await page.evaluate("()=>document.getElementById('modal-close').click()")
        # Untick "Classic road" in Settings: the Journey is back on after a reload.
        await page.click('#home-settings'); await page.wait_for_timeout(400)
        await page.evaluate("()=>document.querySelector('[data-journey-pref]').click()"); await page.wait_for_timeout(200)
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1000)
        unticked = await page.evaluate(STATE)
        await page.goto(BASE + '/tycoon/?journey=0', wait_until='load'); await page.wait_for_timeout(800)
        await page.goto(BASE + '/tycoon/?journey=1', wait_until='load'); await page.wait_for_timeout(800)
        one = await page.evaluate(STATE)
        print(f'classic unticked -> {unticked} · ?journey=1 -> {one}')
        if unticked['on'] is not True or one['on'] is not True: problems.append('the Journey does not come back on')
        # Same road with the switch on and off.
        views = {}
        for q in ('0', '1'):
            await page.evaluate("()=>localStorage.setItem(%s,%s)" % (json.dumps(KEY), json.dumps(saves['route'])))
            await page.goto(BASE + f'/tycoon/?journey={q}', wait_until='load'); await page.wait_for_timeout(1000)
            await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
            await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
            views[q] = await page.evaluate(ROAD)
        print(f'road with the switch off {views["0"]}')
        print(f'road with the switch on  {views["1"]}')
        # Phase 1: with the switch on the tray shows one Next stop at most; the rest of the road is the same.
        on, off = views['1'], views['0']
        if len(on['tray']) > 1 or any(not t.startswith('Next stop') for t in on['tray']): problems.append(f"switch on: tray {on['tray']}")
        if (on['screen'], on['date']) != (off['screen'], off['date']): problems.append('the road differs with the switch on')
        print('  console', logs or 'clean')
        print('FAIL journey switch: ' + '; '.join(problems) if problems or logs else 'journey switch PASS')
        await b.close()
asyncio.run(main())
