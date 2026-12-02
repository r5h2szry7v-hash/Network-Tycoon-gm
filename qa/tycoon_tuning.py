# Network Tycoon tuning in a phone browser: Bootstrap's first build shows the 25% discount, and a build that
# leaves too little cash shows the runway warning on Balanced. Usage: python3 tycoon_tuning.py <base url> <saves.json>
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
base, saves = sys.argv[1], json.load(open(sys.argv[2]))
async def planner(ctx, name, tech):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s)}" % json.dumps(saves[name]))
    await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    await page.evaluate("t=>{const b=[...document.querySelectorAll('[data-tech]')].find(x=>x.dataset.tech===t);b&&b.click()}", tech); await page.wait_for_timeout(300)
    await page.evaluate("()=>document.getElementById('build-btn').click()"); await page.wait_for_timeout(800)
    text = await page.evaluate("()=>document.getElementById('modal-content')?.innerText||''")
    await page.screenshot(path=f'{SHOTS}/tycoon-planner-{name}.png')
    quick = [l for l in text.split('\n') if 'Quick Build' in l or 'QUICK BUILD' in l][:2]
    warn = [l for l in text.split('\n') if '⚠️' in l]
    print(f"{name} {tech}: {quick} | warning: {warn[0] if warn else 'none'} | console {logs or 'clean'}")
    await page.close()
async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        await planner(ctx, 'bootstrap', 'coax')
        await planner(ctx, 'lowcash', 'coax')
        await planner(ctx, 'stronghold', 'coax')
        await b.close()
asyncio.run(main())
