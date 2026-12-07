"""The Journey with the switch on (Journey plan, Phases 1 and 2).
- Every test save (old saves included) opens on the road and drives 12 months with no page or console error.
- The tray never shows more than one item, and it is the "Next stop"; Depot Needs you never lists more than one.
- Phase 2: the truck pulls over at each stop and a stop scene opens (a dialog with a face, choices and costs). The
  test answers every other stop with its first choice and drives on from the rest. No old pop-up opens during the
  drive unless a choice just asked for it (a loan question, a result, a mini-game). Callbacks come back as ribbons.
- The Journey keeps its own small record in the save and it never grows without limit.
usage: python3 journey_director_test.py [save ...]   (stops: only the stop scene checks and screenshots)"""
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
card:document.querySelector('.rv-card')?.getAttribute('aria-label')??null,
scene:window.__routeView.scene(),focusIn:Boolean(document.querySelector('.jd-scene')?.contains(document.activeElement)),
ribbon:document.querySelector('.rv-ribbon')?.textContent??'',
month:JSON.parse(localStorage.getItem('%s')).month}}""" % KEY
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelector('.rv-card-x')?.click();document.querySelector('.rv-fork [data-rv-road]')?.click();document.querySelector('.nt-coach button')?.click();document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())}"
DRIVE = "()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}"
ANSWER = "()=>{const b=document.querySelector('.jd-choices button:not([disabled])');if(!b)return false;b.click();return true}"
DRIVE_ON = "()=>document.querySelector('[data-jd-drive]')?.click()"
JOURNEY = "()=>{const j=window.__routeView.stops();return j&&{seen:Object.keys(j.seen||{}).length,done:Object.keys(j.done||{}).length,history:(j.history||[]).length,notes:(j.notes||[]).length,callbacks:(j.callbacks||[]).length}}"
DL = "()=>(window.dataLayer||[]).filter(e=>e.event==='stop_shown'||e.event==='stop_choice').map(e=>e.event+':'+e.nt_kind+':'+(e.nt_lane||e.nt_how||'')+(e.nt_choice?':'+e.nt_choice:''))"


async def open_save(ctx, save, dark=False):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',JSON.stringify({speed:'quick',hintSeen:true,journey:true}));localStorage.setItem('%s',JSON.stringify({darkMode:%s}))}" % (json.dumps(KEY), json.dumps(save), RV, PREF, 'true' if dark else 'false'))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
    await page.evaluate(CLOSE)
    return page, logs


async def drive(page, months, seen):
    start = (await page.evaluate(LOOK))['month']; chose = -9
    for i in range(700):
        await page.wait_for_timeout(250)
        v = await page.evaluate(LOOK)
        seen['chips'] = max(seen['chips'], len(v['chips'])); seen['needs'] = max(seen['needs'], v['needs'])
        for c in v['chips']: seen['labels'].add(c.split('·')[0][:40])
        if '💭' in v['ribbon']: seen['callbacks'].add(v['ribbon'][:60])
        if v['modal']:
            # A dialog right after a choice is that choice's follow-up; any other one is an old pop-up.
            (seen['followups'] if i - chose <= 3 else seen['modals']).append(v['modal'])
        if v['scene']:
            s = v['scene']; seen['scenes'].append(s['kind'])
            if not v['focusIn']: seen['nofocus'].append(s['kind'])
            if not s['choices'] and s['kind'] != 'rival': seen['empty'].append(s['kind'])
            if len(seen['scenes']) % 2 and await page.evaluate(ANSWER): chose = i; seen['answered'] += 1
            else: await page.evaluate(DRIVE_ON)
            continue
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
                seen = {'chips': 0, 'needs': 0, 'labels': set(), 'modals': [], 'followups': [], 'scenes': [], 'nofocus': [], 'empty': [], 'answered': 0, 'callbacks': set()}
                m = await drive(page, 12, seen)
                j = await page.evaluate(JOURNEY); ev = await page.evaluate(DL)
                # The Depot's Needs you list, with the switch on: one item at most.
                await page.evaluate("()=>document.querySelector('[data-rv-depot],#rv-depot,[data-nt-go=depot]')?.click()"); await page.wait_for_timeout(500)
                seen['needs'] = max(seen['needs'], (await page.evaluate(LOOK))['needs'])
                logs[:] = [l for l in logs if 'unrecorded' not in l]  # the stuck save is repaired on purpose
                other = sorted(l for l in seen['labels'] if 'Next stop' not in l)
                kinds = {k: seen['scenes'].count(k) for k in sorted(set(seen['scenes']))}
                print(f"journey {name}: month {m} | most tray items {seen['chips']} | most Needs you {seen['needs']} | stop scenes {kinds}, answered {seen['answered']} | pop-ups {len(seen['modals'])} {sorted(set(seen['modals']))[:4]} | after a choice {sorted(set(seen['followups']))[:4]} | callbacks {len(seen['callbacks'])} | record {j} | Mack {sum(':mack' in e for e in ev)} | console {logs or 'clean'}", flush=True)
                if m is None: problems.append(f'{name}: did not drive 12 months')
                if seen['chips'] > 1 or seen['needs'] > 1: problems.append(f"{name}: {seen['chips']} tray items, {seen['needs']} Needs you")
                if other: problems.append(f'{name}: tray items that are not the Next stop {other}')
                if seen['modals']: problems.append(f"{name}: old pop-ups during the drive {sorted(set(seen['modals']))}")
                if seen['nofocus']: problems.append(f"{name}: stop scene without focus {seen['nofocus']}")
                if seen['empty']: problems.append(f"{name}: stop scene with no choices {seen['empty']}")
                if not seen['scenes']: problems.append(f'{name}: no stop scene in 12 months')
                if not j or j['history'] > 40 or j['notes'] > 40 or j['callbacks'] > 12: problems.append(f'{name}: journey record {j}')
                if logs: problems.append(f'{name}: console')
                await c.close()
        await asyncio.gather(*(one(n) for n in PICK))
        # Pull over at the first stop; the scene in light and dark, by day and by night, with contrast and tap sizes.
        for dark in ((False, True) if STOPS else ()):
            for night in (False, True):
                mode = ('dark' if dark else 'light') + ('-night' if night else '')
                page, logs = await open_save(ctx, saves['tray'], dark)
                if night: await page.evaluate("()=>{window.__routeViewDay=.93}")
                await page.evaluate(DRIVE)
                v = None
                for _ in range(120):
                    v = await page.evaluate(LOOK)
                    if v['scene']: break
                    await page.evaluate(CLOSE); await page.evaluate(DRIVE); await page.wait_for_timeout(250)
                await page.wait_for_timeout(500)
                await page.screenshot(path=f'{SHOTS}/journey-scene-{mode}.png')
                small = await page.evaluate("()=>[...document.querySelectorAll('.jd-scene button')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<44||r.width<44).length")
                low = await page.evaluate(CONTRAST, '.jd-scene') if v['scene'] else []
                sign = await page.evaluate("()=>window.__routeView.stopLot()")
                # Escape drives on and gives focus back; the chip opens the same scene again.
                await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
                gone = await page.evaluate("()=>!document.querySelector('.jd-scene')")
                await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')!=='Drive')b.click()}"); await page.wait_for_timeout(200)
                await page.evaluate("()=>document.querySelector('.rv-chip')?.click()"); await page.wait_for_timeout(400)
                again = (await page.evaluate(LOOK))['scene']
                print(f"scene {mode}: {v['scene']['kind'] if v['scene'] else None} {[c['label'] + ' ' + (c['cost'] or 'free') + (' (Mack)' if c['mack'] else '') for c in (v['scene'] or {}).get('choices', [])]} | sign {sign} | focus in scene {v['focusIn']} | small buttons {small} | low contrast {low} | Escape closes {gone} | chip reopens {bool(again)} | console {logs or 'clean'}")
                if not v['scene'] or not v['focusIn']: problems.append(f'{mode}: no stop scene with focus')
                if not sign or not sign.get('sign'): problems.append(f'{mode}: no signpost')
                if small: problems.append(f'{mode}: {small} small buttons in the scene')
                if low: problems.append(f'{len(low)} low-contrast lines in the scene ({mode})')
                if not gone or not again: problems.append(f'{mode}: Escape or the chip did not work')
                if logs: problems.append(f'{mode}: console')
                await page.close()
        await b.close()
    print('FAIL journey director: ' + '; '.join(problems) if problems else 'journey director PASS')
asyncio.run(main())
