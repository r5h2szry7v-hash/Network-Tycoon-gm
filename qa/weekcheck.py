# Which on-screen labels change on each week tick vs only at month end (phone).
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
base = sys.argv[1]; saves = {**json.load(open('../saves.json')), **json.load(open('../clocksaves.json'))}
IDS = ['month-label','time-current','time-state','cash-value','subs-value','flow-value','district-subs','territory-summary','world-beat-text','next-month']
SNAP = "ids=>Object.fromEntries(ids.map(i=>[i,(document.getElementById(i)?.textContent||'').trim().slice(0,40)]))"
async def run(ctx, name):
    page = await ctx.new_page()
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-pace','standard')}" % json.dumps(saves[name]))
    await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1500)
    vis = await page.evaluate("()=>['time-play','next-month','time-next-event'].map(i=>{const e=document.getElementById(i);const r=e.getBoundingClientRect();return i+':'+(r.width>0&&getComputedStyle(e).display!=='none'?'shown':'hidden')+':'+e.textContent.trim()})")
    print('==', name, vis)
    prev = await page.evaluate(SNAP, IDS); print('  start', prev)
    await page.evaluate("()=>document.getElementById('time-play').click()")
    for i in range(5):
        await page.wait_for_timeout(1750 if i else 1850)
        now = await page.evaluate(SNAP, IDS)
        print(f'  tick {i+1}', {k: v for k, v in now.items() if v != prev[k]}); prev = now
    await page.close()
async def manual(ctx, name):
    page = await ctx.new_page(); logs=[]; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s)}" % json.dumps(saves[name]))
    await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    await page.evaluate("()=>document.getElementById('next-month').click()")
    for i in range(5):
        await page.wait_for_timeout(300)
        print('  manual', i + 1, await page.evaluate(SNAP, ['month-label','time-current','cash-value','subs-value','district-subs','world-beat-text']))
        await page.screenshot(path=f'{SHOTS}/manual-{name}-{i+1}.png')
    print('  console', logs or 'clean'); await page.close()
async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        await run(ctx, 'midyear'); await manual(ctx, 'story'); await manual(ctx, 'midyear')
        await b.close()
asyncio.run(main())
