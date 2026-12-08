"""Late-game release checks (phase 5): analytics and Story guide tips for Speed Waves and The Rival Returns.
- herald save: driving brings the Speed Wave (speed_wave = game-night) and the rival rumor (rival_campaign = herald).
- beaten save: a campaign whose billboards were all answered ends next month with rival_campaign end, how = beaten.
- Story save with a wish or a billboard: Mack's tip for the first Speed Wave or rival billboard shows inside that stop.
usage: python3 late_game_test.py [--shots]"""
import asyncio, sys, json
from common import *
saves = json.load(open('saves.json'))
story = json.load(open('story_save.json'))
KEY = 'network-tycoon-prototype-v2'
DL = "()=>(window.dataLayer||[]).filter(e=>e.event==='speed_wave'||e.event==='rival_campaign').map(e=>e.event+':'+e.nt_kind+(e.nt_how?':'+e.nt_how:''))"
SEEN_TIPS = ['road-welcome', 'depot-map', 'sheet-tech', 'after-build', 'road-tap', 'road-tray', 'road-online', 'road-letter', 'depot-needs', 'depot-rooms']


async def open_save(ctx, save, speed='quick'):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:%s,hintSeen:true}))}" % (json.dumps(KEY), json.dumps(save), json.dumps(speed)))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1300)
    await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())}")
    return page, logs


async def drive(page, months):
    start = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month")
    for i in range(400):
        await page.wait_for_timeout(250)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelector('.rv-fork [data-rv-road]')?.click();document.querySelector('.nt-coach button')?.click()}")
        await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")  # Journey stops: drive on
        m = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month")
        if m >= start + months: return m
        await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}")
    return None


def story_with(fn):
    s = json.loads(json.dumps(story)); s['storyCampaign']['roadTips'] = list(SEEN_TIPS); fn(s); return json.dumps(s)


async def main():
    shots = '--shots' in sys.argv
    async with async_playwright() as p:
        b, ctx = await phone(p); ok = True
        # A. herald save: the wave arrives and the rumor starts
        page, logs = await open_save(ctx, saves['herald'])
        m = await drive(page, 3)
        ev = await page.evaluate(DL)
        print('analytics herald: month', m, '| events', ev, '| console', logs or 'clean')
        ok &= 'speed_wave:game-night' in ev and 'rival_campaign:herald' in ev and not logs
        await page.close()
        # B. every billboard answered: the rival gives up
        s = json.loads(saves['pressure']); g = s.get('game', s); a = g['rivalReturn']['active']
        a['answered'] = a['billboards'] + [d['id'] for d in g['districts'] if d['status'] == 'active' and d['id'] not in a['billboards']][:3]; a['billboards'] = []
        page, logs = await open_save(ctx, json.dumps(s))
        m = await drive(page, 1)
        ev = await page.evaluate(DL)
        rr = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).rivalReturn.active")
        print('analytics beaten: month', m, '| events', ev, '| campaign over', rr is None, '| console', logs or 'clean')
        ok &= 'rival_campaign:end:beaten' in ev and rr is None and not logs
        await page.close()
        # C. Mack's one-time tip for the first Speed Wave or rival billboard shows inside that stop (Journey).
        # Mid-game saves (no board offers ahead of the wave; Mack's general "drive on" tip already seen): a Speed Wave waiting, or the rival's billboards up.
        def with_save(name, fn):
            x = json.loads(saves[name]); g = x.get('game', x); fn(g); g['journey'] = {'tips': ['any']}; return json.dumps(x)
        for name, save, kind, want in [
            ('wave', with_save('herald', lambda g: g.update(pendingSpeedWave={'count': 1, 'kind': 'game-night', 'month': g['month']}, boardAlerts=[])), 'speed', 'Speed Wave'),
            ('rival', with_save('pressure', lambda g: None), 'rival', 'neighbor deal'),
        ]:
            page, logs = await open_save(ctx, save)
            tip = None; seen = []
            for _ in range(480):
                await page.wait_for_timeout(250)
                sc = await page.evaluate("()=>{const s=window.__routeView.scene?.();return s?{kind:s.kind,tip:document.querySelector('.jd-scene .jd-tip')?.textContent??null}:null}")
                if not sc: await page.evaluate("()=>document.querySelector('.rv-fork [data-rv-road]')?.click()"); continue
                seen.append(sc['kind'])
                if sc['kind'] == kind: tip = sc['tip']; break
                await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")
            if shots: await page.screenshot(path=f'{SHOTS}/late-tip-{name}.png')
            print(f'story tip {name}: {tip!r} | stops on the way {seen} | console', logs or 'clean')
            ok &= bool(tip) and want in tip and not logs
            await page.close()
        print('late game', 'PASS' if ok else 'FAIL')
        await b.close()
asyncio.run(main())
