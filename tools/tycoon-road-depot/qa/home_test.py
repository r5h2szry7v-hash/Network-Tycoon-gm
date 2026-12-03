"""Network Tycoon home page (road + Depot look).
- New player: no Keep driving button, "Start your town" leads to setup, the three-step strip shows.
- Returning player: the keep-driving card (company, date, customers, neighborhoods, cash, last drive), Keep driving opens the road,
  and the Home menu on the road brings the card back.
- How to play opens and closes; Settings and Hall of Fame open their cards.
- Contrast (WCAG AA) in light and dark, tap sizes, no sideways overflow, Reduce Motion stops the scene.
usage: python3 home_test.py [--shots]"""
import asyncio, sys, json, re, time
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
CONTRAST = re.search(r'CONTRAST = r"""(.*?)"""', open('/home/claude/work/contrast_sweep.py').read(), re.S).group(1)
VIS = "s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility!=='hidden'}"


async def open_home(ctx, save=None, dark=False, last=None):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    init = "if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);"
    if save: init += "localStorage.setItem(%s,%s);" % (json.dumps(KEY), json.dumps(save))
    if last: init += "localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true,lastSeen:Date.now()-%d}));" % last
    init += "localStorage.setItem(%s,%s)}" % (json.dumps(PREF), json.dumps(json.dumps({'darkMode': dark})))
    await page.add_init_script(init)
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    return page, logs


async def main():
    shots = '--shots' in sys.argv
    async with async_playwright() as p:
        b, ctx = await phone(p); ok = True
        # New player
        page, logs = await open_home(ctx)
        st = await page.evaluate("()=>({resume:!!document.getElementById('resume-game').offsetParent,newText:document.getElementById('home-new').innerText.trim(),how:[...document.querySelectorAll('.nh-how strong')].map(e=>e.textContent),card:!document.getElementById('home-continue').hidden,allGames:!!document.querySelector('#home a[href=\"/\"]')})")
        over = await page.evaluate(OVERFLOW); small = await page.evaluate(TAPS)
        if shots: await page.screenshot(path=f'{SHOTS}/home-new.png', full_page=True)
        await page.click('#home-new'); await page.wait_for_timeout(400)
        setup = await page.evaluate(VIS, '#setup')
        print('home new player:', st, '| setup opens', setup, '| small taps', small, '| overflow', over['over'], '| console', logs or 'clean')
        ok &= not st['resume'] and 'Start your town' in st['newText'] and len(st['how']) == 3 and not st['card'] and setup and not small and not over['over'] and not logs
        await page.close()
        # Returning player
        for dark in (False, True):
            page, logs = await open_home(ctx, saves['big'], dark=dark, last=2 * 3600 * 1000)
            card = await page.evaluate("()=>document.getElementById('home-continue').innerText.replace(/\\n+/g,' | ')")
            st = await page.evaluate("()=>({resume:document.getElementById('resume-game').innerText.trim(),newText:document.getElementById('home-new').innerText.trim(),how:!!document.querySelector('.nh-how').offsetParent})")
            low = await page.evaluate(CONTRAST, '#home')
            small = await page.evaluate(TAPS); over = await page.evaluate(OVERFLOW)
            if shots: await page.screenshot(path=f'{SHOTS}/home-save-{"dark" if dark else "light"}.png', full_page=True)
            # How to play, then its contrast
            await page.click('#home-tutorial-toggle'); await page.wait_for_timeout(300)
            tut = await page.evaluate("()=>({open:!document.getElementById('home-tutorial').classList.contains('hidden'),label:document.getElementById('home-tutorial-toggle').innerText.replace(/\\n/g,' '),exp:document.getElementById('home-tutorial-toggle').getAttribute('aria-expanded')})")
            await page.evaluate("()=>document.getElementById('home-tutorial').scrollIntoView()"); await page.wait_for_timeout(200)
            low += await page.evaluate(CONTRAST, '#home-tutorial')
            if shots: await page.screenshot(path=f'{SHOTS}/home-howto-{"dark" if dark else "light"}.png')
            await page.click('#home-tutorial-toggle'); await page.wait_for_timeout(200)
            closed = await page.evaluate("()=>document.getElementById('home-tutorial').classList.contains('hidden')")
            mode = 'dark' if dark else 'light'
            print(f'home save {mode}: card {card!r} | buttons {st} | how to play {tut} closed again {closed} | low contrast {low} | small taps {small} | overflow {over["over"]} | console', logs or 'clean')
            ok &= 'Beacon' in card or 'customers' in card
            ok &= 'customers' in card and 'neighborhoods' in card and '2 hours ago' in card and 'Keep driving' in st['resume'] and 'new town' in st['newText'] and not st['how']
            ok &= tut['open'] and tut['exp'] == 'true' and 'Close' in tut['label'] and closed and not low and not small and not over['over'] and not logs
            # Settings and Hall of Fame cards
            opened = []
            for bid in ('home-settings', 'home-hall'):
                await page.click('#' + bid); await page.wait_for_timeout(400)
                opened.append(await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent"))
                await page.evaluate("()=>document.getElementById('modal-close').click()"); await page.wait_for_timeout(250)
            print(f'  cards from home: {opened}')
            ok &= all(opened)
            if not dark:
                # Keep driving → road, then the road's Home menu → back home with the card
                await page.click('#resume-game'); await page.wait_for_timeout(1300)
                road = await page.evaluate(VIS, '#route-view')
                await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
                await page.evaluate("()=>document.querySelector('[data-dp-home]')?.click()"); await page.wait_for_timeout(200)
                await page.evaluate("()=>document.querySelector('[data-dp-go=tycoon]')?.click()"); await page.wait_for_timeout(700)
                back = await page.evaluate("()=>({home:!document.getElementById('home').classList.contains('hidden'),card:document.getElementById('home-continue').innerText.split('\\n')[0],last:document.querySelector('.nh-last')?.textContent})")
                print(f'  keep driving -> road {road} | road Home menu -> {back} | console', logs or 'clean')
                ok &= road and back['home'] and bool(back['card']) and not logs
            await page.close()
        # Reduce Motion: the scene holds still
        b2, ctx2 = await phone(p, reduced=True)
        page = await ctx2.new_page(); logs = []; watch(page, logs)
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        running = await page.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.target?.closest?.('#home')).length")
        page2 = await ctx.new_page(); await page2.goto(BASE + '/tycoon/', wait_until='load'); await page2.wait_for_timeout(1500)
        moving = await page2.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.target?.closest?.('#home')).length")
        print(f'reduce motion: running animations on home {running} (full motion: {moving}) | console', logs or 'clean')
        ok &= running == 0 and moving > 0 and not logs
        print('home', 'PASS' if ok else 'FAIL')
        await b2.close(); await b.close()
asyncio.run(main())
