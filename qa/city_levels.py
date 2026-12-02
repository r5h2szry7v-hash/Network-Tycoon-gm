# Explore the City in a phone browser:
#  1. a save that finished all 17 old levels opens with level 18 unlocked and "Next challenge" leading into it;
#  2. level 3 plays through with Classic Coax to the new 240 capacity goal;
#  3. Mack's level 7 tip and Pooch's level 9 tip read cleanly.
# Usage: python3 city_levels.py <base url>
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
base = sys.argv[1]
KEY = 'network-tycoon-challenge-save-v1'

def passed_upto(n, current, phase='passed'):
    return {'schemaVersion': 1, 'phase': phase, 'currentLevel': current, 'unlockedLevel': n, 'cash': 40000, 'month': 2,
            'results': {str(i): {'passed': True, 'stars': 2, 'month': 2, 'cash': 20000} for i in range(1, n + 1)}}

async def open_with(ctx, save):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(json.dumps(save))))
    await page.goto(base + '/rebuild/', wait_until='load'); await page.wait_for_timeout(800)
    await page.click('#landing-resume'); await page.wait_for_timeout(900)
    return page, logs

async def saved(page): return await page.evaluate("k=>JSON.parse(localStorage.getItem(k))", KEY)
async def vis(page, sel): return await page.evaluate("s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();return !e.closest('[hidden]')&&r.width>0&&r.height>0}", sel)

async def next_into(ctx, prev):
    page, logs = await open_with(ctx, passed_upto(prev, prev))
    await page.click('#result-next'); await page.wait_for_timeout(900)
    return page, logs

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        # 1. finished campaign save
        page, logs = await open_with(ctx, {**passed_upto(17, 17), 'campaignComplete': True})
        s = await saved(page)
        print('finished-17 save (stored unlocked 17): Next visible', await vis(page, '#result-next'))
        await page.click('#result-next'); await page.wait_for_timeout(900)
        s = await saved(page)
        print('  after Next: level', s['currentLevel'], 'unlocked', s['unlockedLevel'], '|', (await page.text_content('#briefing-title')).strip(), '|', (await page.text_content('#briefing-pass')).strip()[:90], '| console', logs or 'clean')
        await page.screenshot(path=f'{SHOTS}/city-L18-brief.png'); await page.close()

        # 2. level 3 with coax
        page, logs = await next_into(ctx, 2)
        print('L3 brief:', (await page.text_content('#briefing-pass')).strip())
        await page.click('#begin-button'); await page.wait_for_timeout(700)
        await page.screenshot(path=f'{SHOTS}/city-L3-map.png')
        await page.click('#action-toggle'); await page.wait_for_timeout(600)
        await page.click('.tech-choice[data-tech=coax]'); await page.wait_for_timeout(300)
        await page.click('#build-button'); await page.wait_for_timeout(600)
        for _ in range(4):
            s = await saved(page)
            if s['phase'] != 'active': break
            await page.evaluate("()=>document.getElementById('advance-button').click()"); await page.wait_for_timeout(2600)
        s = await saved(page)
        print(f"  after coax: phase {s['phase']} month {s['month']} capacity {s['capacity']} waiting {s.get('waitingCustomers')} cash {s['cash']} stars {(s['results'].get('3') or {}).get('stars')} | console {logs or 'clean'}")
        await page.screenshot(path=f'{SHOTS}/city-L3-result.png'); await page.close()

        # 3. guide tips
        for lv, btn in ((7, '#mack-coach'), (9, '#pooch-coach')):
            page, logs = await next_into(ctx, lv - 1)
            await page.click('#begin-button'); await page.wait_for_timeout(500)
            await page.click(btn); await page.wait_for_timeout(400)
            print(f'L{lv} {btn[1:]}:', (await page.text_content('#guide-line')).strip(), '| console', logs or 'clean')
            await page.close()
        await b.close()
asyncio.run(main())
