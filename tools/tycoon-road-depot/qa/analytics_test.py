"""Road + Depot analytics: drive a save and check the events that reach window.dataLayer."""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools'); sys.path.insert(0, '/home/claude/work')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'
async def open_save(ctx, name):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}));}" % (json.dumps(KEY), json.dumps(saves[name])))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    return page, logs
NEW = ['depot_visit', 'depot_room', 'road_choice', 'road_action', 'road_find', 'story_tip', 'year_plan', 'month_reached']
DL = "()=>(window.dataLayer||[]).filter(e=>%s.includes(e.event)).map(e=>Object.fromEntries(Object.entries(e).filter(([k,v])=>v!==undefined&&k!=='gtm.uniqueEventId')))" % json.dumps(NEW)

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        page, logs = await open_save(ctx, 'tray')
        await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}")
        await page.wait_for_timeout(500)
        # 1. player opens a tray choice, then closes it
        if await page.evaluate("()=>!!document.querySelector('[data-rv-item]')"):
            await page.click('[data-rv-item]'); await page.wait_for_timeout(500)
            await page.evaluate("()=>document.getElementById('modal-close').click()"); await page.wait_for_timeout(400)
        # sparkle: tap it where it is right now (it moves with the road)
        TAPGLINT = "()=>{const g=window.__routeView.glints()[0];if(!g)return false;const c=document.querySelector('#route-view canvas'),r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointerup',{clientX:r.left+g.x,clientY:r.top+g.y,bubbles:true}));return !!JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).routeFinds}"
        found = False
        for i in range(40):
            found = await page.evaluate(TAPGLINT)
            if found: break
            await page.wait_for_timeout(250)
        # 2. Depot, a room, back to the road
        await page.click('[data-rv-depot]'); await page.wait_for_timeout(1200)
        await page.click('[data-dp-room=money]'); await page.wait_for_timeout(400)
        await page.click('[data-dp-close]'); await page.wait_for_timeout(300)
        await page.click('[data-dp-drive]'); await page.wait_for_timeout(900)
        # 3. tap a neighborhood and use "More options at the depot", then drive again
        lots = await page.evaluate("()=>window.__routeView.lots()")
        if lots:
            box = await page.evaluate("()=>{const r=document.querySelector('#route-view canvas').getBoundingClientRect();return {x:r.left,y:r.top}}")
            await page.mouse.click(box['x'] + lots[0]['x'], box['y'] + lots[0]['y']); await page.wait_for_timeout(300)
            last = await page.evaluate("()=>[...document.querySelectorAll('.rv-card [data-rv-act]')].pop()?.dataset.rvAct")
            if last is not None:
                await page.click(f'.rv-card [data-rv-act="{last}"]'); await page.wait_for_timeout(700)
                await page.click('[data-dp-drive]'); await page.wait_for_timeout(500)
        # 4. drive to month end, tapping the first sparkle
        for i in range(70):
            await page.wait_for_timeout(400)
            if await page.evaluate("()=>!document.getElementById('modal').classList.contains('hidden')"):
                await page.evaluate("()=>document.getElementById('modal-close').click()")
            if not found: found = await page.evaluate(TAPGLINT)
            ev = await page.evaluate(DL)
            if found and any(e['event'] == 'road_choice' and e.get('nt_how') == 'mack' for e in ev): break
        ev = await page.evaluate(DL)
        for e in ev: print(' ', e)
        got = {e['event'] for e in ev}
        missing = [x for x in ['depot_visit', 'depot_room', 'road_choice', 'road_action', 'road_find'] if x not in got]
        bad = [e for e in ev if e['event'] in NEW[:6] and (e.get('nt_game') != 'tycoon' or e.get('nt_month') is None)]
        print('analytics', 'missing ' + str(missing) if missing else 'all road/Depot events seen', '| malformed', bad or 'none', '| console', logs or 'clean')
        await b.close()
asyncio.run(main())
