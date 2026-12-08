"""Every Depot button (Journey plan, Phase 4: the Crew and Money tabs, and the Journal's Garage and Settings), every
neighborhood action, the map bar, Home menu and Settings. Inside each dialog the Journal opens, every enabled button
is pressed once (the dialog is reopened after anything that changes it). Ends with a new company from the Journal.
Reports page errors and console errors per place.  usage: python3 desks_test.py [save name ...]"""
import asyncio, sys, json
from common import *
saves = json.load(open('saves.json'))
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
    # the Crew and Money tabs: every +/− row and price button, once
    for t in ['crew', 'money']:
        await page.evaluate("t=>document.querySelector(`[data-dp-tab=${t}]`)?.click()", t); await page.wait_for_timeout(250)
        n = await page.evaluate("t=>document.querySelectorAll(`#dpj-panel-${t} button`).length", t); desks += 1
        for k in range(n):
            label = await page.evaluate("([t,k])=>{const b=document.querySelectorAll(`#dpj-panel-${t} button`)[k];if(!b||b.disabled)return null;const l=(b.getAttribute('aria-label')||b.textContent).trim().slice(0,30);b.click();return l}", [t, k])
            if label is None: continue
            presses += 1; await page.wait_for_timeout(200); take(f'{t} › {label}'); await page.evaluate(CLOSE)
    # the Journal's dialogs (Garage, Settings)
    for go in ['garage', 'settings']:
        async def open_desk():
            await page.evaluate(CLOSE)
            if not await page.evaluate("()=>Boolean(document.querySelector('.jn'))"): await page.evaluate("()=>document.querySelector('[data-dp-journal]')?.click()"); await page.wait_for_timeout(200)
            await page.evaluate("g=>document.querySelector(`[data-jn=${g}]`)?.click()", go); await page.wait_for_timeout(350)
            return await page.evaluate(TITLE)
        title = await open_desk(); desks += 1; take(f'journal/{go}')
        if not title: errors[f'journal/{go}'] = ['NOTHING OPENED']; continue
        n = await page.evaluate("()=>document.querySelectorAll('#modal button:not(#modal-close)').length")
        for k in range(min(n, 14)):
            label = await page.evaluate("k=>{const bs=[...document.querySelectorAll('#modal button:not(#modal-close)')];const b=bs[k];if(!b||b.disabled||!b.offsetParent)return null;const t=(b.textContent||b.getAttribute('aria-label')||'').trim().slice(0,30);if(/new company|start over|reset|delete|sign out|retire|sell the company|replace|erase/i.test(t))return null;b.click();return t}", k)
            if label is None: continue
            presses += 1; await page.wait_for_timeout(220); take(f'journal/{go} › {label}')
            if not await page.evaluate("()=>document.body.classList.contains('nt-shell-on')") and not shell_off: shell_off.append(f'journal/{go} › {label} -> modal {await page.evaluate(TITLE)}')
            if await page.evaluate(TITLE) != title: await open_desk()
        await page.evaluate(CLOSE)
    # neighborhood sheets and their actions
    await page.evaluate("()=>document.querySelector('[data-dp-tab=build]')?.click()"); ids = await page.evaluate("()=>[...document.querySelectorAll('[data-dp-district]')].map(b=>b.dataset.dpDistrict)")
    for d in ids[:8]:
        await page.evaluate("d=>document.querySelector(`[data-dp-district=\"${d}\"]`)?.click()", d); await page.wait_for_timeout(200)
        acts = await page.evaluate("()=>document.querySelectorAll('[data-dp-dact]').length")
        for k in range(acts):
            await page.evaluate("k=>{const b=document.querySelectorAll('[data-dp-dact]')[k];if(b&&!b.disabled)b.click()}", k); await page.wait_for_timeout(250); presses += 1
            take(f'district {d} action {k}'); await page.evaluate(CLOSE)
        await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()"); await page.wait_for_timeout(150)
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
    # new company: Journal → Start a new company → Replace → setup → start → a fresh town on the road
    await page.evaluate("s=>document.querySelector(s)?.click()", '[data-rv-depot]'); await page.wait_for_timeout(400)
    await page.evaluate("()=>document.querySelector('[data-dp-journal]')?.click()"); await page.wait_for_timeout(250)
    await page.evaluate("()=>document.querySelector('[data-jn=new]')?.click()"); await page.wait_for_timeout(400)
    await page.evaluate("()=>[...document.querySelectorAll('#modal button')].find(b=>/replace saved company/i.test(b.textContent))?.click()"); await page.wait_for_timeout(600)
    setup = await page.evaluate("()=>!!document.querySelector('#start-game')&&!!document.querySelector('#start-game').offsetParent")
    await page.evaluate("()=>{document.querySelector('[data-mode=balanced]')?.click();document.querySelector('[data-scenario=classic]')?.click();document.getElementById('start-game')?.click()}"); await page.wait_for_timeout(1500)
    await page.evaluate(CLOSE)
    fresh = await page.evaluate("()=>({screen:document.querySelector('.rv-frame')?.dataset.screen,shell:document.body.classList.contains('nt-shell-on'),month:JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month})")
    take('new company')
    print(f'  new company: {fresh}')
    if stacks: print('  first error stack:', stacks[0].replace(chr(10),' | ')); stacks.clear()
    await page.close()
    print(f'desks {name}: shell turned off by {shell_off} | {desks} tabs and dialogs, {presses} buttons pressed, back in the game on: {back} | errors: ' + (json.dumps(errors, ensure_ascii=False) if errors else 'none'))

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        for n in NAMES: await run(ctx, n)
        await b.close()
    if os.environ.get('DESK_DUMP'): json.dump(dump, open(os.environ['DESK_DUMP'], 'w'), indent=1, ensure_ascii=False)
asyncio.run(main())
