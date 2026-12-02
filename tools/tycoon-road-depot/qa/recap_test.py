"""'While you were away' recap drive.
1. Away 5 hours: the replay drive starts, months appear one by one, the summary shows, Let's roll resumes driving.
2. Away 2 minutes: no recap.
3. Skip jumps straight to the summary. 4. Reduce Motion: summary only, no drive. 5. Home menu replays it.
6. A brand-new town (month < 3) never replays.
usage: python3 recap_test.py [--shots]"""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-route-view-v1'
RC = "()=>{const p=document.querySelector('.rc-panel');return p?{months:[...p.querySelectorAll('.rc-month')].map(m=>m.innerText.replace(/\\n/g,' | ')),summary:p.querySelector('.rc-sum')?.innerText.replace(/\\n/g,' | ')||null,button:p.querySelector('[data-rc-go]').textContent,focus:p.contains(document.activeElement)}:null}"
DL = "()=>(window.dataLayer||[]).filter(e=>e.event==='road_action'&&/^recap/.test(e.nt_kind||'')).map(e=>e.nt_kind)"
MONTH = "()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return s.month*4+(window.__wk||0)}"

async def open_save(ctx, name, away_ms, extra_prefs=None):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    pref = {'speed': 'quick', 'hintSeen': True, **(extra_prefs or {})}
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);const p=%s;if(%s!==null)p.lastSeen=Date.now()-%s;localStorage.setItem(%s,JSON.stringify(p))}" % (json.dumps(KEY), json.dumps(saves[name]), json.dumps(pref), json.dumps(away_ms), json.dumps(away_ms or 0), json.dumps(PREF)))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(900)
    return page, logs

async def main():
    shots = '--shots' in sys.argv; ok = True
    async with async_playwright() as p:
        b, ctx = await phone(p)
        # 1. away five hours
        page, logs = await open_save(ctx, 'recap', 5 * 3600 * 1000)
        seen = []
        for i in range(30):
            await page.wait_for_timeout(300); r = await page.evaluate(RC)
            if r and len(r['months']) not in [len(x['months']) for x in seen]: seen.append(r)
            if shots and r and len(r['months']) == 2 and not any(x.get('shot') for x in seen): await page.screenshot(path=f'{SHOTS}/rc-mid.png'); seen[-1]['shot'] = True
            if r and r['summary']: break
        if shots: await page.screenshot(path=f'{SHOTS}/rc-summary.png')
        print('away 5h: months appeared one by one', [len(x['months']) for x in seen], '| final', r)
        ok &= bool(r) and len(seen) >= 2 and bool(r['summary']) and 'Let’s roll' in r['button'] and r['focus']
        date0 = await page.evaluate("()=>document.querySelector('[data-rv-date]').textContent")
        await page.evaluate("()=>document.querySelector('[data-rc-go]').click()"); await page.wait_for_timeout(3500)
        date1 = await page.evaluate("()=>document.querySelector('[data-rv-date]').textContent")
        gone = await page.evaluate("()=>!document.querySelector('.rc-panel')")
        last = await page.evaluate("()=>Date.now()-JSON.parse(localStorage.getItem('network-tycoon-route-view-v1')).lastSeen")
        print("  Let's roll: panel gone", gone, '| driving', date0, '->', date1, '| lastSeen', last, 'ms ago | analytics', await page.evaluate(DL), '| console', logs or 'clean')
        ok &= gone and date0 != date1 and last < 10000 and not logs
        # 5. replay from the Home menu (Depot)
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()"); await page.wait_for_timeout(400)
        await page.evaluate("()=>{document.querySelector('[data-dp-home]').click();document.querySelector('[data-dp-go=recap]').click()}"); await page.wait_for_timeout(800)
        r = await page.evaluate(RC); print('home menu: recap opens', bool(r), '| analytics', await page.evaluate(DL)); ok &= bool(r)
        await page.close()
        # 2. away two minutes
        page, logs = await open_save(ctx, 'big', 120 * 1000); await page.wait_for_timeout(1200)
        r = await page.evaluate(RC); print('away 2 min: recap', r); ok &= r is None; await page.close()
        # never visited with this feature: no recap either
        page, logs = await open_save(ctx, 'big', None); await page.wait_for_timeout(1200)
        r = await page.evaluate(RC); print('no visit recorded yet: recap', r); ok &= r is None; await page.close()
        # 3. skip
        page, logs = await open_save(ctx, 'big', 5 * 3600 * 1000); await page.wait_for_timeout(700)
        await page.evaluate("()=>document.querySelector('[data-rc-go]').click()"); await page.wait_for_timeout(300)
        r = await page.evaluate(RC); print('skip: summary now', bool(r and r['summary']), '| analytics', await page.evaluate(DL)); ok &= bool(r and r['summary'])
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        ok &= await page.evaluate("()=>!document.querySelector('.rc-panel')"); await page.close()
        await b.close()
        # 4. Reduce Motion
        b, ctx = await phone(p, reduced=True)
        page, logs = await open_save(ctx, 'big', 5 * 3600 * 1000); await page.wait_for_timeout(800)
        r = await page.evaluate(RC); print('reduce motion: summary at once', bool(r and r['summary']), '| months', len(r['months']) if r else None); ok &= bool(r and r['summary'])
        if shots: await page.screenshot(path=f'{SHOTS}/rc-reduce.png')
        await b.close()
        # 6. brand-new town
        b, ctx = await phone(p)
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true,lastSeen:Date.now()-9e7}))")
        await page.goto(BASE + '/tycoon/'); await page.wait_for_timeout(1000)
        await page.evaluate("()=>localStorage.removeItem('network-tycoon-prototype-v2')"); await page.reload(); await page.wait_for_timeout(1000)
        await page.click('#home-new'); await page.wait_for_timeout(300); await page.click('[data-mode=balanced]'); await page.click('[data-scenario=classic]'); await page.click('#start-game'); await page.wait_for_timeout(1500)
        r = await page.evaluate(RC); print('new town: recap', r, '| console', logs or 'clean'); ok &= r is None and not logs
        await b.close()
    print('recap', 'ok' if ok else 'FAIL')
asyncio.run(main())
