# Mack & Pooch cards: swipe right to dismiss (real touch events on a phone), short drags spring back,
# vertical drags scroll, the x button still works, the hint bubble swipes away too. Frames -> GIF.
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
from PIL import Image
base, saves = sys.argv[1], json.load(open(sys.argv[2]))
CARD = '.nt-event-reaction.is-visible'
async def touch(cdp, kind, x, y):
    pts = [] if kind == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]
    await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
async def drag(page, cdp, x0, y0, dx, dy, steps=12, ms=16, shots=None):
    await touch(cdp, 'touchStart', x0, y0)
    for i in range(1, steps + 1):
        await touch(cdp, 'touchMove', x0 + dx * i / steps, y0 + dy * i / steps); await page.wait_for_timeout(ms)
        if shots is not None and i % 2 == 0: p = f'/tmp/sw{len(shots):02d}.png'; await page.screenshot(path=p); shots.append(p)
    await touch(cdp, 'touchEnd', 0, 0)
async def wait_card(page):
    for _ in range(60):
        if await page.evaluate(f"()=>!!document.querySelector('{CARD}')"): return True
        await page.wait_for_timeout(200)
    return False
async def box(page, sel):
    return await page.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width*0.3,r.top+r.height/2,r.width]}", sel)
async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        page = await ctx.new_page(); logs = []; watch(page, logs); cdp = await ctx.new_cdp_session(page)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s)}" % json.dumps(saves['midyear']))
        await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        await page.evaluate("()=>document.getElementById('resume-game').click()")
        print('card shown', await wait_card(page)); await page.wait_for_timeout(400)
        # frame timing while dragging
        await page.evaluate("()=>{window.__f=[];let l=performance.now();const t=n=>{window.__f.push(n-l);l=n;if(window.__f.length<400)requestAnimationFrame(t)};requestAnimationFrame(t)}")
        x, y, w = await box(page, CARD)
        await drag(page, cdp, x, y, 0, -90); await page.wait_for_timeout(450)
        print('vertical drag -> still there:', await page.evaluate(f"()=>!!document.querySelector('{CARD}')"), '| scrolled', await page.evaluate("()=>scrollY"))
        x, y, w = await box(page, CARD)
        await page.evaluate("()=>{window.__g=[];let l=performance.now();const t=n=>{window.__g.push(n-l);l=n;if(window.__g.length<60)requestAnimationFrame(t)};requestAnimationFrame(t)}")
        await drag(page, cdp, x, y, 70, 4, steps=30, ms=16); await page.wait_for_timeout(500)
        g = await page.evaluate("()=>window.__g.slice(1)"); print(f'clean drag: {len(g)} frames, median {sorted(g)[len(g)//2]:.1f} ms, over 20 ms: {sum(1 for d in g if d > 20)}')
        print('short drag 70px -> springs back:', await page.evaluate(f"()=>{{const c=document.querySelector('{CARD}');return c?getComputedStyle(c).transform:null}}"))
        x, y, w = await box(page, CARD); shots = []
        await page.screenshot(path='/tmp/sw_start.png'); shots.append('/tmp/sw_start.png')
        await drag(page, cdp, x, y, 170, 8, steps=14, ms=16, shots=shots)
        for i in range(4): await page.wait_for_timeout(70); q = f'/tmp/swe{i}.png'; await page.screenshot(path=q); shots.append(q)
        await page.wait_for_timeout(300)
        print('swipe right 170px -> gone:', not await page.evaluate("()=>!!document.querySelector('.nt-event-reaction')"))
        f = await page.evaluate("()=>window.__f.slice(2)"); 
        print(f'frames during drags: {len(f)}, over 20 ms: {sum(1 for d in f if d > 20)}, worst {max(f):.1f} ms')
        crop = lambda q: Image.open(q).convert('RGB').crop((0, 1200, 780, 1688)).resize((390, 244))
        im = [crop(q) for q in shots]; im[0].save(f'{SHOTS}/swipe-dismiss.gif', save_all=True, append_images=im[1:], duration=[400] + [60] * (len(im) - 2) + [600], loop=0)
        # Hint bubble from "Ask Mack & Pooch"
        await page.evaluate("()=>{document.querySelector('.nt-helper-button')?.scrollIntoView({block:'center'});document.querySelector('.nt-helper-button')?.click()}"); await page.wait_for_timeout(500)
        open1 = await page.evaluate("()=>document.querySelector('.nt-helper-message')?.classList.contains('is-open')")
        await page.screenshot(path=f'{SHOTS}/swipe-hint-open.png')
        x, y, w = await box(page, '.nt-helper-message-content')
        await drag(page, cdp, x, y, 200, 5, steps=10); await page.wait_for_timeout(500)
        print('hint bubble open', open1, '-> after swipe open:', await page.evaluate("()=>document.querySelector('.nt-helper-message')?.classList.contains('is-open')"), '| button label', await page.evaluate("()=>document.querySelector('.nt-helper-button span:last-child').textContent"))
        print('console', logs or 'clean'); await b.close()
asyncio.run(main())
