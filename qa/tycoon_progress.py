# Network Tycoon progress analytics in a phone browser: seed saves made with the real engine
# (qa/analysis/tycoon_saves.mjs), advance a month, and list the dataLayer events that fire.
# Usage: python3 tycoon_progress.py <base url> <saves.json>
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
base, saves = sys.argv[1], json.load(open(sys.argv[2]))
KEY = 'network-tycoon-prototype-v2'
PROGRESS = ('month_reached', 'career_stage', 'goal_reached', 'bankruptcy')

async def run(ctx, name, months=1, optout=False):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    extra = "localStorage.setItem('nt-analytics-off','1');" if optout else ""
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);%s}" % (json.dumps(KEY), json.dumps(saves[name]), extra))
    await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    for _ in range(months):
        await page.evaluate("()=>document.getElementById('next-month').click()"); await page.wait_for_timeout(900)
    await page.wait_for_timeout(600)
    ev = await page.evaluate("p=>(window.dataLayer||[]).filter(e=>p.includes(e.event)).map(e=>{const o={event:e.event};for(const k in e)if(k.startsWith('nt_')&&e[k]!==undefined)o[k.slice(3)]=e[k];return o})", list(PROGRESS))
    month = await page.evaluate("k=>JSON.parse(localStorage.getItem(k)).month", KEY)
    shot = f'{SHOTS}/tycoon-{name}{"-optout" if optout else ""}.png'; await page.screenshot(path=shot)
    print(f'{name}{" (analytics off)" if optout else ""}: month now {month}'); [print('   ', json.dumps(e)) for e in ev] or print('    (no progress events)')
    print('    console', logs or 'clean'); await page.close()

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        await run(ctx, 'story')
        await run(ctx, 'bankrupt')
        await run(ctx, 'story', optout=True)
        await b.close()
asyncio.run(main())
