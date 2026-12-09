"""Road pacing: start a brand-new game, build the first neighborhood the way the guide suggests, drive at the
default speed and time the first-session beats (seconds on the road, tips dismissed at once).
usage: python3 pacing_test.py [story|open] [tech] [speed relaxed|quick] [max seconds]"""
import asyncio, sys, json, time
from common import *
KIND = sys.argv[1] if len(sys.argv) > 1 else 'story'
TECH = sys.argv[2] if len(sys.argv) > 2 else 'coax'
SPEED = sys.argv[3] if len(sys.argv) > 3 else 'relaxed'
LIMIT = float(sys.argv[4]) if len(sys.argv) > 4 else 150
KEY = 'network-tycoon-prototype-v2'
ST = """()=>{const s=JSON.parse(localStorage.getItem('%s')||'null');const r=document.getElementById('route-view');const rib=r?.querySelector('[data-rv-ribbon]');
return {month:s?.month,subs:s?s.districts.reduce((t,d)=>t+d.subscribers,0):0,online:s?s.districts.filter(d=>d.status==='active').length:0,chapter:s?.storyCampaign?.chapter,
week:r?.querySelector('[data-rv-date]')?.textContent,ribbon:rib&&!rib.classList.contains('hide')?rib.textContent:null,tray:r?[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent):[],
coach:!!document.querySelector('.nt-coach'),modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,
fork:!!document.querySelector('.rv-fork'),screen:r?.querySelector('.rv-frame')?.dataset.screen,lots:window.__routeView?.lots().length??0}}""" % KEY

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:%s,hintSeen:true}))" % json.dumps(SPEED))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
        await page.click('#home-new'); await page.wait_for_timeout(400)
        if KIND == 'story':
            await page.click('[data-mode=casual]')
            for _ in range(3): await page.click('#setup-next')
            await page.click('#start-game')
        else: await page.evaluate("()=>window.__ntNewGame('balanced','classic')")
        await page.wait_for_timeout(1500)
        for _ in range(4):
            await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click();document.querySelector('.nt-coach button')?.click()}"); await page.wait_for_timeout(300)
        await page.click('[data-rv-depot]'); await page.wait_for_timeout(600)
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.click(f'[data-dp-tech={TECH}]'); await page.wait_for_timeout(200)
        await page.click('.dp-act.primary'); await page.wait_for_timeout(700)
        for _ in range(4):
            r = await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Confirm|Use cash|Return|Continue|Back to/i.test(b.textContent));if(b){b.click();return 1}document.getElementById('modal-close').click();return 1}")
            if not r: break
            await page.wait_for_timeout(600)
        await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.wait_for_timeout(300)
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.click('[data-dp-drive]'); await page.wait_for_timeout(200)
        st = await page.evaluate(ST)
        drive = 0.0; last = time.time(); beats = {}; months = []; mstart = 0.0; m0 = st['month']; ribbons = []; trays = 0; prevtray = set(); lots = []
        def beat(name):
            if name not in beats: beats[name] = round(drive, 1)
        t_end = time.time() + LIMIT * 1.8
        while drive < LIMIT and time.time() < t_end:
            await page.wait_for_timeout(250); now = time.time(); st = await page.evaluate(ST)
            paused = st['coach'] or st['modal'] or st['fork'] or st['screen'] != 'road'
            if not paused: drive += now - last
            last = now; lots.append(st['lots'])
            if st['coach']: await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
            if st['modal']: await page.evaluate("()=>{const c=document.querySelector('#modal-choices .decision-button:not([disabled])');if(c)c.click();else document.getElementById('modal-close').click()}")
            if st['fork']: beat('first fork'); await page.evaluate("()=>document.querySelector('[data-rv-road=growth]')?.click()")
            if st['screen'] != 'road': await page.evaluate("()=>document.querySelector('[data-dp-drive]')?.click()")
            if st['month'] != m0:
                months.append(round(drive - mstart, 1)); mstart = drive; m0 = st['month']
            if st['ribbon'] and (not ribbons or ribbons[-1][1] != st['ribbon']): ribbons.append((round(drive, 1), st['ribbon'][:60]))
            new = set(st['tray']) - prevtray
            if new: trays += len(new)
            prevtray = set(st['tray'])
            if st['online']: beat('first neighborhood online')
            if st['subs']: beat('first customers')
            if st['chapter'] and st['chapter'] > 1: beat('chapter 2')
            if 'Chapter goal reached!' in st['tray']: beat('chapter goal reached')
        print(f'pacing {KIND} {TECH} {SPEED}: {round(drive)} s driving, month {st["month"]}, {st["subs"]} customers')
        print('  seconds per month:', months[:8])
        print('  beats (driving seconds):', beats)
        print('  ribbons:', len(ribbons), 'in', round(drive), 's; tray items appeared:', trays)
        print('  neighborhoods on screen (min/avg):', min(lots), round(sum(lots) / len(lots), 1))
        for r in ribbons[:14]: print('   ', r)
        tips = await page.evaluate("()=>(window.dataLayer||[]).filter(e=>e.event==='story_tip').map(e=>e.nt_kind)")
        if tips: print('  story_tip events:', tips)
        print('  console', logs or 'clean')
        await b.close()
asyncio.run(main())
