"""The Journey's acts (Journey plan, Phase 3), with the switch on, on Story saves made by acts_saves.mjs.
- Old Story saves map to the right act and chapter: chapter 1, 3, 3 after the old "Story One complete" screen, 4, 9
  and 18. A finished campaign goes to free build with Act 4 done. Each old save (past chapter 1) shows the one-time
  "new look" ribbon, and only once.
- A chapter starts with a neighbor's stop (intro: their face, their words, the goal and its bar) and ends with their
  thanks (story). The chapter moves on from the road, without the Depot's story card.
- The act end (act1end save): the night drive, a postcard in the Journal, Old Faithful in the garage, Act 2 begins and
  the first rival is set to come about 3 months later (rumor first).
- No console errors. Screenshots: journey-act-intro-{light,dark}.png, journey-act-end-{light,dark}.png.
usage: python3 journey_acts_test.py"""
import asyncio, json
from common import *
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'; RV = 'network-tycoon-route-view-v1'
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}document.querySelector('.rv-card-x')?.click();document.querySelector('.rv-fork [data-rv-road]')?.click();document.querySelector('.nt-coach button')?.click()}"
DRIVE = "()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}"
STATE = """()=>{const g=JSON.parse(localStorage.getItem('%s'));const s=window.__routeView.scene();const el=document.querySelector('.jd-scene');
return {exp:g.experience,ch:g.storyCampaign?.chapter,two:g.storyCampaign?.storyTwoStarted,complete:g.storyCampaign?.complete,act:g.journey?.act,look:g.journey?.actLook,
stop:window.__routeView.stops()?.active,scene:s&&{kind:s.kind,key:s.key,choices:s.choices.map(c=>c.label)},eyebrow:el?.querySelector('.jd-scene-head small')?.textContent??'',
title:el?.querySelector('#jd-scene-title')?.textContent??'',goal:el?.querySelector('.jd-goal')?.textContent??'',face:Boolean(el?.querySelector('.jd-face img')),tip:el?.querySelector('.jd-tip')?.textContent??'',
ribbon:document.querySelector('.rv-ribbon')?.textContent??'',vehicles:g.shop?.vehicles,vehicle:g.shop?.vehicle,notes:(g.journey?.notes??[]).map(n=>n.t).slice(-3),
rival:g.rivalReturn&&{next:g.rivalReturn.nextMonth,count:g.rivalReturn.count},month:g.month,card:document.querySelector('#story-campaign-card .eyebrow')?.textContent??''}}""" % KEY


async def open_save(ctx, save, dark=False):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('%s',JSON.stringify({speed:'quick',hintSeen:true,journey:true}));localStorage.setItem('%s',JSON.stringify({darkMode:%s}))}" % (json.dumps(KEY), json.dumps(save), RV, PREF, 'true' if dark else 'false'))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1500)
    return page, logs


async def until_scene(page, kinds, secs=60):
    """Drives until a stop scene of one of these kinds opens (driving on from any other). Returns the state or None."""
    ribbons = set()
    for _ in range(secs * 4):
        await page.wait_for_timeout(250); v = await page.evaluate(STATE)
        if v['ribbon']: ribbons.add(v['ribbon'][:70])
        if v['scene']:
            if v['scene']['kind'] in kinds: v['ribbons'] = ribbons; return v
            await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()"); continue
        await page.evaluate(CLOSE); await page.evaluate(DRIVE)
    return None


async def main():
    problems = []
    async with async_playwright() as p:
        b, ctx = await phone(p)
        # Old saves map to acts. Expected: (save, chapter after load, act, stop kind waiting)
        for name, ch, act, kind in (('ch1', 1, 1, 'intro'), ('ch3', 3, 1, 'story'), ('ch3done', 3, 1, 'story'), ('ch4', 4, 1, 'intro'), ('ch9', 9, 2, 'intro'), ('ch18', 18, 4, 'intro')):
            page, logs = await open_save(ctx, saves[name])
            v = await until_scene(page, ('intro', 'story'), 40)
            if not v: problems.append(f'{name}: no story stop'); print(f'oldsaves {name}: no story stop | console {logs or "clean"}'); await page.close(); continue
            look = any('new look' in r for r in v['ribbons'])
            print(f"oldsaves {name}: chapter {v['ch']} act {v['act']} | {v['scene']['kind']} '{v['title']}' | {v['eyebrow']} | goal '{v['goal']}' | face {v['face']} | new-look ribbon {look} | card '{v['card']}' | console {logs or 'clean'}", flush=True)
            if v['ch'] != ch or v['act'] != act or v['scene']['kind'] != kind: problems.append(f'{name}: chapter/act/kind {v["ch"]}/{v["act"]}/{v["scene"]["kind"]}')
            if not v['face']: problems.append(f'{name}: no face')
            if kind == 'intro' and 'of' not in v['goal']: problems.append(f'{name}: no goal bar')
            if look != (name != 'ch1'): problems.append(f'{name}: new-look ribbon {look}')
            if f'Act {act}' not in v['eyebrow'] or f'ACT {act}' not in v['card']: problems.append(f'{name}: act label')
            if logs: problems.append(f'{name}: console')
            if name == 'ch3done':
                # The old "Story One complete" screen's save: finishing goes straight to chapter 4 (no choice screen).
                await page.evaluate("()=>document.querySelector('.jd-choices button').click()"); await page.wait_for_timeout(600)
                w = await page.evaluate(STATE); print(f"   after: chapter {w['ch']} story two {w['two']} act {w['act']}")
                if w['ch'] != 4 or not w['two']: problems.append('ch3done: did not reach chapter 4')
            if name == 'ch1':
                # Intro: answer it; the stop is done and the chapter goal stays on the card.
                await page.screenshot(path=f'{SHOTS}/journey-act-intro-light.png')
                await page.evaluate("()=>document.querySelector('.jd-choices button').click()"); await page.wait_for_timeout(600)
                w = await page.evaluate(STATE); print(f"   after Let's do it: active {w['stop']} scene {w['scene']}")
                if w['scene'] or (w['stop'] or '').startswith('intro-1'): problems.append('ch1: intro did not close')
            # Reload: the new-look ribbon does not come back.
            await page.reload(); await page.wait_for_timeout(1500); await page.evaluate("()=>document.getElementById('resume-game')?.click()"); await page.wait_for_timeout(2500)
            again = await page.evaluate(STATE)
            if 'new look' in again['ribbon']: problems.append(f'{name}: new-look ribbon twice')
            await page.close()
        # Finished campaign: free build, Act 4 done, no story stops.
        page, logs = await open_save(ctx, saves['finished']); await page.wait_for_timeout(1500); v = await page.evaluate(STATE)
        print(f"oldsaves finished: experience {v['exp']} act {v['act']} stop {v['stop']} ribbon '{v['ribbon'][:60]}' | console {logs or 'clean'}")
        if v['exp'] != 'open' or v['act'] != 4 or (v['stop'] or '').startswith(('intro', 'story')): problems.append('finished: not free build with act 4')
        await page.close()
        # Act end, light and dark.
        for dark in (False, True):
            mode = 'dark' if dark else 'light'
            page, logs = await open_save(ctx, saves['act1end'], dark)
            v = await until_scene(page, ('story',), 40)
            if not v: problems.append(f'act end {mode}: no story stop'); await page.close(); continue
            await page.screenshot(path=f'{SHOTS}/journey-act-end-{mode}.png')
            print(f"act end {mode}: '{v['title']}' | {v['eyebrow']} | choices {v['scene']['choices']}")
            before = v['month']
            await page.evaluate("()=>document.querySelector('.jd-choices button').click()"); await page.wait_for_timeout(800)
            w = await page.evaluate(STATE)
            print(f"   after: chapter {w['ch']} act {w['act']} vehicles {w['vehicles']} driving {w['vehicle']} | rival next month {w['rival']} (now {w['month']}) | journal {w['notes']} | ribbon '{w['ribbon'][:80]}' | console {logs or 'clean'}", flush=True)
            if w['ch'] != 5 or w['act'] != 2: problems.append(f'act end {mode}: chapter/act {w["ch"]}/{w["act"]}')
            if 'pickup' not in (w['vehicles'] or []): problems.append(f'act end {mode}: no Old Faithful')
            if not any('Postcard' in n for n in w['notes']): problems.append(f'act end {mode}: no postcard')
            if not w['rival'] or w['rival']['next'] > before + 4: problems.append(f'act end {mode}: rival not early')
            if logs: problems.append(f'act end {mode}: console')
            if not dark:
                # Next comes Act 2's first chapter: the Okafors.
                n = await until_scene(page, ('intro',), 40)
                print(f"   next: {n and n['title']} | {n and n['eyebrow']}")
                if not n or 'Okafors' not in n['title']: problems.append('act 2 did not start with the Okafors')
                else: await page.screenshot(path=f'{SHOTS}/journey-act2-intro-{mode}.png')
            await page.close()
        await b.close()
    print('journey acts ' + ('PASS' if not problems else 'FAIL ' + '; '.join(problems)))


asyncio.run(main())
