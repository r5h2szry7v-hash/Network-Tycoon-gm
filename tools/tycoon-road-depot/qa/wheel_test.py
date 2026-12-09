"""New town setup (steps 2 and 3): every name picker (city first/second word, company first/second word, logo) can reach every choice.
For each wheel at phone size (390x844) and desktop size (1280x900): scroll with the mouse wheel to the very bottom,
then back to the top, then tap a row and use the arrow keys. The highlighted choice, the preview name and the
centered row must agree, and the last choice must be reachable.
usage: python3 wheel_test.py [--shots]"""
import asyncio, sys, json
from common import *
WHEELS = ['first-wheel', 'second-wheel', 'company-first-wheel', 'company-second-wheel', 'company-logo-wheel']
STATE = """id=>{const el=document.getElementById(id),opts=[...el.querySelectorAll('.wheel-option')],act=opts.findIndex(o=>o.classList.contains('active'));
 const r=el.getBoundingClientRect(),mid=r.top+r.height/2;let near=-1,best=1e9;opts.forEach((o,i)=>{const q=o.getBoundingClientRect(),d=Math.abs(q.top+q.height/2-mid);if(d<best){best=d;near=i}});
 return {n:opts.length,active:act,centered:near,off:Math.round(best),label:opts[act]?.textContent.trim(),city:document.getElementById('preview-city').textContent,company:document.getElementById('preview-company').textContent,logo:document.getElementById('preview-company-logo').textContent}}"""


async def scroll_to(page, wid, direction):
    box = await page.evaluate("id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}", wid)
    await page.mouse.move(box['x'], box['y'])
    for _ in range(60):
        await page.mouse.wheel(0, 120 * direction); await page.wait_for_timeout(35)
    await page.wait_for_timeout(500)


async def run(p, size, shots):
    b = await launch(p)
    phone_size = size[0] < 500
    ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, is_mobile=phone_size, has_touch=phone_size, service_workers='block')
    await ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in EXTERNAL) else r.continue_())
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1300)
    await page.click('#home-new'); await page.wait_for_timeout(500)
    ok = True
    for wid in WHEELS:
        # the setup is four steps: press Next until this wheel's step shows
        for _ in range(3):
            if await page.evaluate("id=>!!document.getElementById(id).offsetParent", wid): break
            await page.click('#setup-next'); await page.wait_for_timeout(400)
        await page.evaluate("id=>document.getElementById(id).scrollIntoView({block:'center'})", wid); await page.wait_for_timeout(200)
        await scroll_to(page, wid, 1); bottom = await page.evaluate(STATE, wid)
        if shots and wid == 'first-wheel': await page.screenshot(path=f'{SHOTS}/wheel-{size[0]}-bottom.png')
        await scroll_to(page, wid, -1); top = await page.evaluate(STATE, wid)
        # tap the second visible row below the center, then arrow down twice
        await page.evaluate("id=>{const el=document.getElementById(id),o=[...el.querySelectorAll('.wheel-option')];o[1].click()}", wid); await page.wait_for_timeout(300)
        tapped = await page.evaluate(STATE, wid)
        await page.focus('#' + wid); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.wait_for_timeout(300)
        keys = await page.evaluate(STATE, wid)
        await page.keyboard.press('End'); await page.wait_for_timeout(300); end = await page.evaluate(STATE, wid)
        good = (bottom['active'] == bottom['n'] - 1 and bottom['centered'] == bottom['active'] and top['active'] == 0 and top['centered'] == 0
                and tapped['active'] == 1 and keys['active'] == 3 and keys['centered'] == 3 and end['active'] == end['n'] - 1 and max(bottom['off'], top['off'], keys['off']) <= 3)
        name = {'first-wheel': 'city', 'second-wheel': 'city', 'company-logo-wheel': 'logo'}.get(wid, 'company')
        print(f"{size[0]}px {wid:22s} {bottom['n']} choices | bottom: picked {bottom['active']} centered {bottom['centered']} ({bottom['label']!r}, {name} {bottom[name]!r}) | top: {top['active']} | tap: {tapped['active']} | keys: {keys['active']} | End: {end['active']} | {'ok' if good else 'WRONG'}")
        ok &= good
    if shots: await page.screenshot(path=f'{SHOTS}/wheel-{size[0]}.png')
    print(f'{size[0]}px console', logs or 'clean'); ok &= not logs
    await b.close(); return ok


async def main():
    async with async_playwright() as p:
        ok = True
        for size in [(390, 844), (1280, 900)]: ok &= await run(p, size, '--shots' in sys.argv)
        print('wheels', 'PASS' if ok else 'FAIL')
asyncio.run(main())
