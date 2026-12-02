# Record one and a half months of weekly ticks on a phone as an animated GIF (map + time dock), plus expanded dock.
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
from PIL import Image
base, saves = sys.argv[1], json.load(open(sys.argv[2]))
async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-pace','standard')}" % json.dumps(saves['midyear']))
        await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1500)
        await page.evaluate("()=>{document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click());document.getElementById('toast').classList.add('hidden');document.querySelector('.map-stage').scrollIntoView({block:'center'})}")
        await page.wait_for_timeout(400)
        await page.evaluate("()=>document.getElementById('time-play').click()")
        frames = []
        for i in range(30):
            await page.wait_for_timeout(180)
            await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
            path = f'/tmp/f{i:02d}.png'; await page.screenshot(path=path); frames.append(path)
        im = [Image.open(f).convert('RGB').resize((390, 844)) for f in frames]
        im[0].save(f'{SHOTS}/clock-weekly-ticks.gif', save_all=True, append_images=im[1:], duration=200, loop=0, optimize=True)
        await page.evaluate("()=>{const m=document.getElementById('modal');if(!m.classList.contains('hidden'))document.getElementById('modal-close').click();document.getElementById('dock-toggle').click()}")
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{SHOTS}/clock-dock-expanded.png')
        print('console', logs or 'clean'); await b.close()
asyncio.run(main())
