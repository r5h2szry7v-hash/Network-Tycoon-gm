"""Regions as seasons (Journey Phase 5), with the Journey on, light and dark, on a phone.
- ready: the "Over the hill: Seaside!" stop shows Kai and the rule; its choice opens the region window (cost, rule, cash
  + loan), and opening adds four Seaside neighborhoods named from the pack.
- storm: Storm Shelf — the crews choice swaps in tap-only place buttons, at most two crews, Escape goes Back, and Send
  shelters the two places (a ribbon says where).
- slide: The Detour — tap squares from ⚡ to 🏠 around rocks; tapping the cable's end takes a piece back; the shortest way
  gets a ribbon note; Lay the cable brings the neighborhood back online.
Every puzzle button is at least 44 px and the note is a polite live region.
usage: python3 regions_test.py [dark]"""
import asyncio, json, sys
from common import *
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'; RV = 'network-tycoon-route-view-v1'
dark = 'dark' in sys.argv; mode = 'dark' if dark else 'light'
SMALL = "()=>[...document.querySelectorAll('.jd-scene button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&(r.width<44||r.height<44)}).map(b=>b.textContent.trim().slice(0,30))"
BFS = """()=>{const cells=[...document.querySelectorAll('[data-jd-cell]')],w=5,lab=i=>cells[i].getAttribute('aria-label');const start=cells.findIndex((c,i)=>/start/.test(lab(i))),end=cells.findIndex(c=>c.textContent==='🏠');const bad=new Set(cells.map((c,i)=>/rock|closed/.test(lab(i))?i:-1));const prev=new Map([[start,-1]]),q=[start];for(const c of q){if(c===end)break;for(const v of [c-w,c+w,c%w?c-1:-1,c%w<w-1?c+1:-1])if(v>=0&&v<cells.length&&!bad.has(v)&&!prev.has(v)){prev.set(v,c);q.push(v);}}const p=[];for(let k=end;k!==start;k=prev.get(k))p.unshift(k);return p;}"""
def ok(cond, msg): print(('PASS ' if cond else 'FAIL ') + msg)
async def open_save(p, name):
    b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',%s);localStorage.setItem('%s',JSON.stringify({darkMode:%s}))}" % (json.dumps(KEY), json.dumps(saves[name]), RV, json.dumps(json.dumps({'speed': 'quick', 'hintSeen': True})), PREF, 'true' if dark else 'false'))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    return b, page, logs
async def scene(page, want, secs=45):
    for _ in range(secs * 4):
        t = await page.evaluate("()=>document.querySelector('.jd-scene')?.innerText||''")
        if want.lower() in t.lower(): return t
        if t: await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")
        await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click();document.querySelectorAll('.nt-coach button').forEach(b=>b.click())}")
        await page.wait_for_timeout(250)
    return ''
async def main():
    async with async_playwright() as p:
        b, page, logs = await open_save(p, 'rgready')
        t = await scene(page, 'Seaside'); ok('Kai says' in t and 'Storms roll in' in t, f'region stop {mode}: Kai asks, rule shown')
        await page.screenshot(path=f'{SHOTS}/regions-{mode}-stop.png')
        await page.click('[data-jd-choice="0"]'); await page.wait_for_timeout(500)
        m = await page.evaluate("()=>document.getElementById('modal').innerText"); ok('Open the road' in m and '$90,000' in m and 'Cash + loan' in m, 'region window: cost, cash + loan')
        await page.screenshot(path=f'{SHOTS}/regions-{mode}-window.png')
        n0 = json.loads(await page.evaluate(f"()=>localStorage.getItem({json.dumps(KEY)})"))
        await page.click('#region-accept'); await page.wait_for_timeout(700)
        g = json.loads(await page.evaluate(f"()=>localStorage.getItem({json.dumps(KEY)})"))
        ok(len(g['districts']) == len(n0['districts']) + 4 and g.get('packs', {}).get('1') == 'seaside', f"Seaside open: {len(g['districts'])} places, packs {g.get('packs')}")
        print('console', logs or 'clean'); await b.close()

        b, page, logs = await open_save(p, 'rgstorm')
        t = await scene(page, 'storm is coming'); ok(bool(t), 'storm stop shows')
        await page.click('[data-jd-choice="0"]'); await page.wait_for_timeout(300)
        ids = await page.evaluate("()=>[...document.querySelectorAll('[data-jd-storm]')].map(b=>b.dataset.jdStorm)")
        for i in ids[:3]: await page.click(f'[data-jd-storm="{i}"]'); await page.wait_for_timeout(120)
        on = await page.evaluate("()=>document.querySelectorAll('[data-jd-storm][aria-pressed=true]').length")
        live = await page.evaluate("()=>document.querySelector('.jd-pz-note')?.getAttribute('aria-live')")
        ok(on == 2 and live == 'polite', f'Storm Shelf: {len(ids)} places, crews on {on}, note {live}')
        small = await page.evaluate(SMALL); ok(not small, f'storm buttons 44px {small}')
        await page.screenshot(path=f'{SHOTS}/regions-{mode}-storm.png')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        back = await page.evaluate("()=>!!document.querySelector('.jd-choices')&&!document.querySelector('.jd-puzzle')"); ok(back, 'Escape goes back to the choices')
        await page.click('[data-jd-choice="0"]'); await page.wait_for_timeout(200)
        for i in ids[:2]: await page.click(f'[data-jd-storm="{i}"]'); await page.wait_for_timeout(120)
        await page.click('[data-jd-pz="go"]'); await page.wait_for_timeout(500)
        g = json.loads(await page.evaluate(f"()=>localStorage.getItem({json.dumps(KEY)})"))
        ok((g.get('seaStorm') or {}).get('how') == 'crews' and len(g['seaStorm']['safe']) == 2, f"crews sent: {g.get('seaStorm', {}).get('safe')}")
        print('console', logs or 'clean'); await b.close()

        b, page, logs = await open_save(p, 'rgslide')
        t = await scene(page, 'Rockslide'); ok(bool(t), 'rockslide stop shows')
        await page.click('[data-jd-choice="0"]'); await page.wait_for_timeout(300)
        path = await page.evaluate(BFS); ok(len(path) >= 5, f'detour needs a way around: {len(path)} pieces')
        for c in path[:2]: await page.click(f'[data-jd-cell="{c}"]'); await page.wait_for_timeout(100)
        await page.click(f'[data-jd-cell="{path[1]}"]'); await page.wait_for_timeout(100)
        n = await page.evaluate("()=>document.querySelectorAll('[data-jd-cell].on').length"); ok(n == 1, 'tapping the cable end takes a piece back')
        for c in path[1:]: await page.click(f'[data-jd-cell="{c}"]'); await page.wait_for_timeout(100)
        note = await page.evaluate("()=>document.querySelector('.jd-pz-note').textContent"); ok('Shortest' in note, f'note: {note}')
        small = await page.evaluate(SMALL); ok(not small, f'detour buttons 44px {small}')
        await page.screenshot(path=f'{SHOTS}/regions-{mode}-detour.png')
        await page.click('[data-jd-pz="go"]'); await page.wait_for_timeout(500)
        g = json.loads(await page.evaluate(f"()=>localStorage.getItem({json.dumps(KEY)})"))
        ok(not g.get('slide'), 'detour laid: the neighborhood is back')
        print('console', logs or 'clean'); await b.close()
asyncio.run(main())
