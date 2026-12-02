"""Late-game pressure on the road: The Rival Returns billboards and Speed Wave weather.
- pressure save: billboards show on the road, the tray item opens the action card, answering takes the billboard
  down (cash spent, analytics), the Depot sheet and Rivals card show the campaign; storm clouds over unhappy
  neighborhoods; Reduce Motion keeps the canvas still between week steps.
- herald save: driving into the next month brings the rumor ribbon and then the campaign start.
usage: python3 pressure_test.py [--shots]"""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
ST = "()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));const r=document.getElementById('route-view');const rib=r.querySelector('[data-rv-ribbon]');return {month:s.month,cash:Math.round(s.cash),rr:s.rivalReturn,tray:[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent),ribbon:rib.classList.contains('hide')?null:rib.textContent,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent}}"
DL = "()=>(window.dataLayer||[]).filter(e=>e.event==='rival_campaign').map(e=>e.nt_kind)"

async def open_save(ctx, name, prefs=None, speed='quick'):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:%s,hintSeen:true}));localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(saves[name]), json.dumps(speed), json.dumps(PREF), json.dumps(json.dumps(prefs or {}))))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1300)
    await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())}")
    return page, logs

async def main():
    shots = '--shots' in sys.argv
    async with async_playwright() as p:
        b, ctx = await phone(p); ok = True
        page, logs = await open_save(ctx, 'pressure', speed='relaxed')
        await page.evaluate("()=>document.querySelector('[data-rv-play]').click()")  # pause to look
        st = await page.evaluate(ST); boards0 = st['rr']['active']['billboards']
        # find a billboard on the road (drive until one is on screen)
        await page.evaluate("()=>document.querySelector('[data-rv-play]').click()")
        seen = None
        for i in range(40):
            await page.wait_for_timeout(250)
            seen = await page.evaluate("()=>[...document.querySelectorAll('[data-rv-alt] button')].map(b=>b.textContent).find(t=>t.startsWith('Rival billboard'))")
            if seen: break
        await page.evaluate("()=>document.querySelector('[data-rv-play]').click()"); await page.wait_for_timeout(300)
        if shots: await page.screenshot(path=f'{SHOTS}/pr-road.png')
        if shots:
            for i in range(60):
                vis = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));const sad=new Set(s.districts.filter(d=>d.speedWish>=67).map(d=>d.id));return window.__routeView.lots().some(l=>sad.has(l.id)&&l.y>140&&l.y<560)}")
                if vis: break
                await page.evaluate("()=>{if(document.querySelector('[data-rv-play]').getAttribute('aria-label')==='Drive')document.querySelector('[data-rv-play]').click()}"); await page.wait_for_timeout(300)
            await page.evaluate("()=>{if(document.querySelector('[data-rv-play]').getAttribute('aria-label')==='Pause')document.querySelector('[data-rv-play]').click()}"); await page.wait_for_timeout(250)
            await page.screenshot(path=f'{SHOTS}/pr-storm.png')
        storm = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return s.districts.filter(d=>d.status==='active'&&d.speedWish>=34).length}")
        print('road: billboards', boards0, '| billboard on screen:', seen, '| tray', st['tray'], '| neighborhoods with clouds', storm)
        ok &= bool(seen) and any('billboards' in t for t in st['tray'])
        # tray item → action card → answer
        st = await page.evaluate(ST); boards0 = st['rr']['active']['billboards']
        await page.evaluate("()=>[...document.querySelectorAll('[data-rv-item]')].find(b=>/billboards/.test(b.textContent))?.click()"); await page.wait_for_timeout(300)
        card = await page.evaluate("()=>({title:document.querySelector('.rv-card strong')?.textContent,acts:[...document.querySelectorAll('.rv-card [data-rv-act]')].map(b=>b.textContent+(b.disabled?' (off)':''))})")
        if shots: await page.screenshot(path=f'{SHOTS}/pr-card.png')
        await page.evaluate("()=>document.querySelector('.rv-card [data-rv-act=\"0\"]')?.click()"); await page.wait_for_timeout(500)
        st2 = await page.evaluate(ST)
        answered = st2['rr']['active']['answered']; spent = st['cash'] - st2['cash']
        print('answer: card', card, '| answered', answered, '| spent', spent, '| ribbon', st2['ribbon'])
        ok &= len(answered) == 1 and spent > 0 and len(st2['rr']['active']['billboards']) == len(boards0) - 1
        if shots: await page.screenshot(path=f'{SHOTS}/pr-answered.png')
        # Depot: sheet action and Rivals card
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()"); await page.wait_for_timeout(500)
        needs = await page.evaluate("()=>[...document.querySelectorAll('.dp-need strong')].map(e=>e.textContent)")
        await page.evaluate("()=>document.querySelector('[data-dp-room=people]').click()"); await page.wait_for_timeout(300)
        camp = await page.evaluate("()=>document.querySelector('.dp-campaign')?.innerText")
        if shots:
            await page.evaluate("()=>document.querySelector('.dp-campaign')?.closest('.dp-card').scrollIntoView({block:'center'})"); await page.wait_for_timeout(200)
            await page.screenshot(path=f'{SHOTS}/pr-rivals-card.png')
        await page.evaluate("()=>document.querySelector('[data-dp-close]').click()")
        left = st2['rr']['active']['billboards'][0]
        await page.evaluate("d=>{const t=document.querySelector(`#city-map .district-tile[data-id=\"${d}\"]`);t?.dispatchEvent(new MouseEvent('click',{bubbles:true}))}", left); await page.wait_for_timeout(400)
        sheet = await page.evaluate("()=>[...document.querySelectorAll('[data-dp-dact]')].map(b=>b.textContent)")
        print('depot: needs', needs, '| rivals card', (camp or '').replace('\n', ' / '), '| sheet actions', sheet[:2])
        ok &= bool(camp) and any('billboard' in a for a in sheet)
        events = await page.evaluate(DL)
        print('analytics rival_campaign:', events, '| console', logs or 'clean'); ok &= 'answer' in events and not logs
        await page.close()
        # herald → start by driving
        page, logs = await open_save(ctx, 'herald')
        seen = []
        for i in range(160):
            await page.wait_for_timeout(300); st = await page.evaluate(ST)
            if st['modal']: await page.evaluate("()=>{const c=document.querySelector('#modal-choices .decision-button:not([disabled])');if(c)c.click();else document.getElementById('modal-close').click()}")
            await page.evaluate("()=>document.querySelector('[data-rv-road=growth]')?.click()")
            if st['ribbon'] and st['ribbon'] not in seen and '🪧' in st['ribbon']: seen.append(st['ribbon'])
            if st['rr'] and st['rr'].get('active'): break
        if shots: await page.wait_for_timeout(600); await page.screenshot(path=f'{SHOTS}/pr-herald-start.png')
        print('herald → start: month', st['month'], '| ribbons', seen, '| active', bool(st['rr'] and st['rr'].get('active')), '| analytics', await page.evaluate(DL), '| console', logs or 'clean')
        ok &= bool(st['rr'] and st['rr'].get('active')) and any('Rumor' in r for r in seen) and not logs
        await page.close(); await b.close()
        # Reduce Motion: weather and billboards hold still between week steps
        b, ctx = await phone(p, reduced=True); page, logs = await open_save(ctx, 'pressure', speed='relaxed')
        still = await page.evaluate("async()=>{const c=document.querySelector('#route-view canvas');const a=c.toDataURL();await new Promise(r=>setTimeout(r,250));return a===c.toDataURL()}")
        print('reduce motion: canvas still', still); ok &= still
        await b.close()
        print('pressure', 'ok' if ok else 'FAIL')
if __name__=="__main__": asyncio.run(main())
