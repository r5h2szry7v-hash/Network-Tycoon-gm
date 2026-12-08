"""The Journey director (Journey plan, Phase 1), with the switch on.
- Every test save (old saves included) opens on the road and drives 12 months with no page or console error.
- The tray never shows more than one item, and it is the "Next stop"; Depot Needs you never lists more than one.
- Tapping the Next stop opens it; answering it gives stop_choice how=player; driving past gives how=mack.
- The Journey keeps its own small record in the save (seen, done, history) and it never grows without limit.
- Road screenshots with a Next stop in light and dark, with tap sizes.
usage: python3 journey_director_test.py [save ...]   (stops: only the Next stop tap and screenshots)"""
import asyncio, sys, json, re
from common import *
CONTRAST = re.search(r'CONTRAST = r"""(.*?)"""', open('theme_shots.py').read(), re.S).group(1)
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'; RV = 'network-tycoon-route-view-v1'
STOPS = 'stops' in sys.argv or not sys.argv[1:]
PICK = [a for a in sys.argv[1:] if a != 'stops'] if sys.argv[1:] else [k for k in ('route', 'tray', 'stuck', 'wallet', 'big', 'card', 'upg', 'pressure', 'herald', 'tf', 'tfold', 'tfletter', 'recap', 'outage') if k in saves]
LOOK = """()=>{const r=document.getElementById('route-view');const m=document.getElementById('modal');
return {chips:[...(r?.querySelectorAll('.rv-chip')??[])].filter(e=>e.offsetParent).map(e=>e.textContent.trim().replace(/\\s+/g,' ').slice(0,60)),
needs:[...(r?.querySelectorAll('.dp-need')??[])].filter(e=>e.offsetParent).length,
modal:m.classList.contains('hidden')?null:document.getElementById('modal-title').textContent,
card:document.querySelector('.rv-card')?.getAttribute('aria-label')??document.querySelector('.rv-card strong')?.textContent??null,
month:JSON.parse(localStorage.getItem('%s')).month}}""" % KEY
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelector('.rv-fork [data-rv-road]')?.click();document.querySelector('.nt-coach button')?.click();document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())}"
DRIVE = "()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}"
JOURNEY = "()=>{const j=JSON.parse(localStorage.getItem('%s')).journey;return j&&{seen:Object.keys(j.seen||{}).length,done:Object.keys(j.done||{}).length,history:(j.history||[]).length,notes:(j.notes||[]).length,active:j.active}}" % KEY
DL = "()=>(window.dataLayer||[]).filter(e=>e.event==='stop_shown'||e.event==='stop_choice').map(e=>e.event+':'+e.nt_kind+':'+(e.nt_lane||e.nt_how||''))"


async def open_save(ctx, save, dark=False):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',JSON.stringify({speed:'quick',hintSeen:true,journey:true}));localStorage.setItem('%s',JSON.stringify({darkMode:%s}))}" % (json.dumps(KEY), json.dumps(save), RV, PREF, 'true' if dark else 'false'))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    await page.evaluate(CLOSE)
    return page, logs


async def drive(page, months, seen):
    start = (await page.evaluate(LOOK))['month']
    for i in range(500):
        await page.wait_for_timeout(300)
        v = await page.evaluate(LOOK)
        seen['chips'] = max(seen['chips'], len(v['chips'])); seen['needs'] = max(seen['needs'], v['needs'])
        for c in v['chips']: seen['labels'].add(c.split('·')[0][:40])
        if v['modal']: seen['modals'].append(v['modal'])
        if v['month'] >= start + months: return v['month']
        await page.evaluate(CLOSE); await page.evaluate(DRIVE)
    return None


async def main():
    problems = []
    async with async_playwright() as p:
        b, ctx = await phone(p)
        # Three saves at a time, each in its own browser context (so their saves don't mix).
        gate = asyncio.Semaphore(3)
        async def one(name):
            async with gate:
                c = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
                await c.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in EXTERNAL) else r.continue_())
                page, logs = await open_save(c, saves[name])
                logs[:] = [l for l in logs if 'unrecorded' not in l]  # the stuck save is repaired on purpose
                seen = {'chips': 0, 'needs': 0, 'labels': set(), 'modals': []}
                m = await drive(page, 12, seen)
                j = await page.evaluate(JOURNEY); ev = await page.evaluate(DL)
                # The Depot's Needs you list, with the switch on: one item at most.
                await page.evaluate("()=>document.querySelector('[data-rv-depot],#rv-depot,[data-nt-go=depot]')?.click()"); await page.wait_for_timeout(500)
                seen['needs'] = max(seen['needs'], (await page.evaluate(LOOK))['needs'])
                logs[:] = [l for l in logs if 'unrecorded' not in l]
                other = sorted(l for l in seen['labels'] if 'Next stop' not in l)
                print(f"journey {name}: month {m} | most tray items {seen['chips']} | most Needs you {seen['needs']} | pop-ups {len(seen['modals'])} {sorted(set(seen['modals']))[:5]} | record {j} | stops shown {sum(e.startswith('stop_shown') for e in ev)}, Mack {sum(':mack' in e for e in ev)} | console {logs or 'clean'}", flush=True)
                if m is None: problems.append(f'{name}: did not drive 12 months')
                if seen['chips'] > 1 or seen['needs'] > 1: problems.append(f"{name}: {seen['chips']} tray items, {seen['needs']} Needs you")
                if other: problems.append(f'{name}: tray items that are not the Next stop {other}')
                if not j or j['history'] > 40 or j['notes'] > 40: problems.append(f'{name}: journey record {j}')
                if logs: problems.append(f'{name}: console')
                await c.close()
        await asyncio.gather(*(one(n) for n in PICK))
        # Tap the Next stop and answer it: stop_choice how=player. Screenshots in light and dark.
        for dark in ((False, True) if STOPS else ()):
            mode = 'dark' if dark else 'light'
            page, logs = await open_save(ctx, saves['tfletter' if 'tfletter' in saves else 'route'], dark)
            for _ in range(60):
                v = await page.evaluate(LOOK)
                if v['chips']: break
                await page.evaluate(CLOSE); await page.evaluate(DRIVE); await page.wait_for_timeout(250)
            await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')!=='Drive')b.click()}"); await page.wait_for_timeout(300)
            await page.screenshot(path=f'{SHOTS}/journey-stop-{mode}.png')
            small = [t for t in await page.evaluate(TAPS) if 'stop' in t['t'].lower()]
            low = [x for x in await page.evaluate(CONTRAST, '#route-view') if 'stop' in x.lower()]
            await page.evaluate("()=>document.querySelector('.rv-chip')?.click()"); await page.wait_for_timeout(500)
            v = await page.evaluate(LOOK)
            await page.screenshot(path=f'{SHOTS}/journey-stop-open-{mode}.png')
            await page.evaluate("()=>{const c=document.querySelector('.rv-card .rv-card-acts button')??document.querySelector('#modal-choices .decision-button:not([disabled])');c?.click()}"); await page.wait_for_timeout(500)
            await page.evaluate(CLOSE); await page.evaluate(DRIVE); await page.wait_for_timeout(1500)  # the road picks up the answer as it drives on
            after = await page.evaluate(LOOK); ev = await page.evaluate(DL)
            print(f"stop {mode}: tray {v['chips']} | opened {v['modal'] or v['card']} | small taps {small} | low contrast {low} | after answering {after['card'] or after['modal'] or 'road'} | events {ev[-3:]} | console {logs or 'clean'}")
            if not (v['modal'] or v['card']): problems.append(f'{mode}: the Next stop did not open')
            if not any(e.startswith('stop_choice') and e.endswith(':player') for e in ev): problems.append(f'{mode}: no stop_choice how=player')
            if after['card'] or after['modal']: problems.append(f"{mode}: something else opened after the stop: {after['card'] or after['modal']}")
            if small: problems.append(f'{mode}: small Next stop chip {small}')
            if low: problems.append(f'{len(low)} low-contrast lines on the Next stop')
            if logs: problems.append(f'{mode}: console')
            await page.close()
        await b.close()
    print('FAIL journey director: ' + '; '.join(problems) if problems else 'journey director PASS')
asyncio.run(main())
