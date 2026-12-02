"""Every Depot room tile (the legacy desks), every neighborhood action, the map bar, Home menu and Settings.
Inside each desk, every enabled button is pressed once (the desk is reopened after anything that changes it).
Reports page errors and console errors per desk.  usage: python3 desks_test.py [save name ...]"""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'
stacks = []
dump = {}
import os
NAMES = sys.argv[1:] or ['big', 'card']
MODAL_OPEN = "()=>!document.getElementById('modal').classList.contains('hidden')"
TITLE = "()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent.trim()"
CLOSE = "()=>{for(let i=0;i<4;i++){const m=document.getElementById('modal');if(m.classList.contains('hidden'))break;document.getElementById('modal-close').click()}}"

async def run(ctx, name):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    page.on('pageerror', lambda e: stacks.append(str(e.stack)[:600]))
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves[name])))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    await page.evaluate(CLOSE)
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-rv-depot]'); await page.wait_for_timeout(600)
    errors = {}; desks = 0; presses = 0; shell_off = []
    def take(where):
        if logs: errors[where] = logs[:3]; logs.clear()
    for room in ['build', 'money', 'people', 'company']:
        await page.evaluate("s=>document.querySelector(s)?.click()", f'[data-dp-room={room}]'); await page.wait_for_timeout(250)
        tiles = await page.evaluate("()=>[...document.querySelectorAll('[data-dp-tile]')].map(t=>({i:t.dataset.dpTile,t:t.textContent.trim().slice(0,28)}))")
        for tile in tiles:
            async def open_desk():
                await page.evaluate(CLOSE)
                if not await page.evaluate("()=>document.querySelector('.dp-sheet-room')&&!document.querySelector('[data-dp-sheet]').classList.contains('hidden')"):
                    await page.evaluate("s=>document.querySelector(s)?.click()", f'[data-dp-room={room}]'); await page.wait_for_timeout(200)
                await page.evaluate("i=>document.querySelector(`[data-dp-tile=\"${i}\"]`)?.click()", tile['i']); await page.wait_for_timeout(350)
                return await page.evaluate(TITLE)
            title = await open_desk(); desks += 1; take(f'{room}/{tile["t"]}')
            if not title: continue
            body = await page.evaluate("()=>{const c=document.getElementById('modal-content');return c?c.innerText.trim().length:0}")
            if os.environ.get('DESK_DUMP'):
                dump[f'{name}/{room}/{tile["t"]}'] = await page.evaluate("()=>({title:document.getElementById('modal-title').textContent.trim(),text:document.getElementById('modal-content').innerText.replace(/\\$[\\d,.]+|\\d+/g,'#').trim(),buttons:[...document.querySelectorAll('#modal-content button')].map(b=>b.textContent.replace(/\\$[\\d,.]+|\\d+/g,'#').trim()+(b.disabled?' [off]':''))})")
            if body < 15: errors[f'{room}/{tile["t"]}'] = ['EMPTY DESK']
            n = await page.evaluate("()=>document.querySelectorAll('#modal button:not(#modal-close)').length")
            for k in range(min(n, 14)):
                label = await page.evaluate("k=>{const bs=[...document.querySelectorAll('#modal button:not(#modal-close)')];const b=bs[k];if(!b||b.disabled||!b.offsetParent)return null;const t=(b.textContent||b.getAttribute('aria-label')||'').trim().slice(0,30);if(/new company|start over|reset|delete|sign out|retire|sell the company|replace|erase/i.test(t))return null;b.click();return t}", k)
                if label is None: continue
                presses += 1; await page.wait_for_timeout(220); take(f'{room}/{tile["t"]} › {label}')
                if not await page.evaluate("()=>document.body.classList.contains('nt-shell-on')") and not shell_off: shell_off.append(f'{room}/{tile["t"]} › {label} -> modal {await page.evaluate(TITLE)}')
                if await page.evaluate(TITLE) != title: title2 = await open_desk()
            await page.evaluate(CLOSE)
        await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.wait_for_timeout(150)
    # neighborhood sheets and their actions
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-dp-room=build]'); ids = await page.evaluate("()=>[...document.querySelectorAll('[data-dp-district]')].map(b=>b.dataset.dpDistrict)")
    for d in ids[:8]:
        await page.evaluate("d=>document.querySelector(`[data-dp-district=\"${d}\"]`)?.click()", d); await page.wait_for_timeout(200)
        acts = await page.evaluate("()=>document.querySelectorAll('[data-dp-dact]').length")
        for k in range(acts):
            await page.evaluate("k=>{const b=document.querySelectorAll('[data-dp-dact]')[k];if(b&&!b.disabled)b.click()}", k); await page.wait_for_timeout(250); presses += 1
            take(f'district {d} action {k}'); await page.evaluate(CLOSE)
        await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.wait_for_timeout(150)
        await page.evaluate("()=>document.querySelector('[data-dp-room=build]')?.click()"); await page.wait_for_timeout(150)
    await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()")
    for l in ['demand', 'capacity', 'network']:
        await page.evaluate("l=>document.querySelector(`[data-dp-layer=${l}]`)?.click()", l); await page.wait_for_timeout(150)
    for d in ['next', 'next', 'prev']:
        await page.evaluate("d=>document.querySelector(`[data-dp-page=${d}]`)?.click()", d); await page.wait_for_timeout(150)
    take('map bar')
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-dp-home]'); await page.evaluate("s=>document.querySelector(s)?.click()", '[data-dp-go=settings]'); await page.wait_for_timeout(400); take('settings'); await page.evaluate(CLOSE)
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-dp-home]'); await page.evaluate("s=>document.querySelector(s)?.click()", '[data-dp-go=tycoon]'); await page.wait_for_timeout(500)
    await page.evaluate("()=>document.getElementById('resume-game')?.click()"); await page.wait_for_timeout(800); take('home and back')
    await page.evaluate(CLOSE)
    back = await page.evaluate("()=>document.querySelector('.rv-frame')?.dataset.screen")
    # new company: Company room → Start a new company → Replace → setup → start → a fresh town on the road
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-rv-depot]'); await page.wait_for_timeout(400)
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-dp-room=company]'); await page.wait_for_timeout(250)
    await page.evaluate("()=>[...document.querySelectorAll('[data-dp-tile]')].find(t=>/new company/i.test(t.textContent))?.click()"); await page.wait_for_timeout(400)
    await page.evaluate("()=>[...document.querySelectorAll('#modal button')].find(b=>/replace saved company/i.test(b.textContent))?.click()"); await page.wait_for_timeout(600)
    setup = await page.evaluate("()=>!!document.querySelector('#start-game')&&!!document.querySelector('#start-game').offsetParent")
    await page.evaluate("()=>{document.querySelector('[data-mode=balanced]')?.click();document.querySelector('[data-scenario=classic]')?.click();document.getElementById('start-game')?.click()}"); await page.wait_for_timeout(1500)
    await page.evaluate(CLOSE)
    fresh = await page.evaluate("()=>({screen:document.querySelector('.rv-frame')?.dataset.screen,shell:document.body.classList.contains('nt-shell-on'),month:JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month})")
    take('new company')
    print(f'  new company: {fresh}')
    if stacks: print('  first error stack:', stacks[0].replace(chr(10),' | ')); stacks.clear()
    await page.close()
    print(f'desks {name}: shell turned off by {shell_off} | {desks} desks, {presses} buttons pressed, back in the game on: {back} | errors: ' + (json.dumps(errors, ensure_ascii=False) if errors else 'none'))

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        for n in NAMES: await run(ctx, n)
        await b.close()
    if os.environ.get('DESK_DUMP'): json.dump(dump, open(os.environ['DESK_DUMP'], 'w'), indent=1, ensure_ascii=False)
asyncio.run(main())
