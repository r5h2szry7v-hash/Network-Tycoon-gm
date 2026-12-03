"""Late-game release checks (phase 5): analytics and Story guide tips for Speed Waves and The Rival Returns.
- herald save: driving brings the Speed Wave (speed_wave = game-night) and the rival rumor (rival_campaign = herald).
- beaten save: a campaign whose billboards were all answered ends next month with rival_campaign end, how = beaten.
- Story save with a wish or a billboard: Mack's or Pooch's tip for the first Speed Wave or rival billboards shows.
usage: python3 late_game_test.py [--shots]"""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
story = json.load(open('/home/claude/work/story_save.json'))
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
        # C. Story guide tips
        for name, fn, want in [
            ('wave', lambda s: [d.update(speedWish=72) for d in s['districts'] if d['status'] == 'active'][:1], 'Speed Wave'),
            ('rival', lambda s: s.update(rivalReturn={'count': 1, 'nextMonth': s['month'] + 36, 'heralded': False, 'active': {'rivalId': (s.get('rivals') or [{'id': 'value'}])[0]['id'], 'startMonth': s['month'], 'endMonth': s['month'] + 7, 'billboards': [next(d['id'] for d in s['districts'] if d['status'] == 'active')], 'answered': []}}), 'billboards'),
        ]:
            page, logs = await open_save(ctx, story_with(fn), speed='relaxed')
            await page.wait_for_timeout(800)
            tip = await page.evaluate("()=>document.querySelector('.nt-coach p')?.textContent||null")
            if shots: await page.screenshot(path=f'{SHOTS}/late-tip-{name}.png')
            if tip: await page.click('.nt-coach button'); await page.wait_for_timeout(300)
            seen = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).storyCampaign.roadTips.slice(-1)[0]")
            ev = await page.evaluate("()=>(window.dataLayer||[]).filter(e=>e.event==='story_tip').map(e=>e.nt_kind)")
            print(f'story tip {name}: {tip!r} | saved {seen} | analytics {ev} | console', logs or 'clean')
            ok &= bool(tip) and want in tip and seen == f'road-{name}' and f'road-{name}' in ev and not logs
            await page.close()
        print('late game', 'PASS' if ok else 'FAIL')
        await b.close()
asyncio.run(main())
