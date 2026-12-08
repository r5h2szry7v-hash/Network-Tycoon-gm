import asyncio, sys, json
from common import *
saves=json.load(open('saves.json'))
KEY='network-tycoon-prototype-v2'
async def open_save(ctx,name,hint=False):
    page=await ctx.new_page();logs=[];watch(page,logs)
    pref='' if hint else "localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}));"
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);%s}"%(json.dumps(KEY),json.dumps(saves[name]),pref))
    await page.goto(BASE+'/tycoon/',wait_until='load');await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1200)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    return page,logs
ST="""()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));const r=document.getElementById('route-view');return {month:s.month,yrp:s.yearReviewPending,plan:s.yearPlan&&s.yearPlan.focus,finds:s.routeFinds,date:r&&r.querySelector('[data-rv-date]').textContent,tray:r?[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent):[],fork:!!document.querySelector('.rv-fork'),modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,ribbon:r&&!r.querySelector('[data-rv-ribbon]').classList.contains('hide')?r.querySelector('[data-rv-ribbon]').textContent:null,speed:s.pendingSpeedWave}}"""
async def main(which):
    async with async_playwright() as p:
        b,ctx=await phone(p)
        if which in('all','hint'):
            page,logs=await open_save(ctx,'route',hint=True)
            await page.wait_for_timeout(900)
            await page.screenshot(path=f'{SHOTS}/rv-hint.png');print('hint',await page.evaluate(ST),logs);await page.close()
        # Since Journey Phase 6 the road has stops: the scripted driver drives on past them (journey tests answer them).
        if which in('all','drive'):
            page,logs=await open_save(ctx,'route')
            await page.screenshot(path=f'{SHOTS}/rv-depot.png')
            await page.wait_for_timeout(2500)
            await page.screenshot(path=f'{SHOTS}/rv-drive-1.png');print('t1',await page.evaluate(ST))
            for i in range(40):
                await page.wait_for_timeout(500);st=await page.evaluate(ST);await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")
                if st['ribbon'] and i%2==0: print(' ribbon',st['month'],st['ribbon'])
                if st['modal']: print(' MODAL',st['modal']);await page.screenshot(path=f'{SHOTS}/rv-modal.png');break
                if st['fork']: break
            await page.wait_for_timeout(400);await page.screenshot(path=f'{SHOTS}/rv-online-or-fork.png');print('t2',await page.evaluate(ST))
            for i in range(60):
                st=await page.evaluate(ST)
                if st['fork']:break
                await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")
                await page.wait_for_timeout(500)
            await page.wait_for_timeout(500);await page.screenshot(path=f'{SHOTS}/rv-fork.png');print('fork',await page.evaluate(ST))
            await page.evaluate("()=>document.querySelector('[data-rv-road=growth]')?.click()");await page.wait_for_timeout(1300)
            await page.screenshot(path=f'{SHOTS}/rv-fork-chosen.png');print('chosen',await page.evaluate(ST))
            # glint tap
            g=await page.evaluate("()=>new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const c=document.querySelector('#route-view canvas');r&&0;if(n>60){clearInterval(t);r(null)}},100);setTimeout(()=>r(null),50)})")
            await page.wait_for_timeout(6000);await page.screenshot(path=f'{SHOTS}/rv-later.png');print('later',await page.evaluate(ST),'| console',logs or 'clean');await page.close()
        if which in('all','tray'):
            page,logs=await open_save(ctx,'tray')
            print('tray start',await page.evaluate(ST))
            await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}");await page.wait_for_timeout(600)
            await page.wait_for_timeout(1200)
            await page.screenshot(path=f'{SHOTS}/rv-tray.png');print('tray',await page.evaluate(ST))
            seen=set()
            for i in range(80):
                await page.wait_for_timeout(400);await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()");st=await page.evaluate(ST)
                if st['ribbon'] and st['ribbon'] not in seen: seen.add(st['ribbon']);print(' ribbon',st['month'],st['ribbon'],'| tray',st['tray'])
                if st['modal']: print(' MODAL',st['modal']);break
                gl=await page.evaluate("()=>window.__routeView.glints()")
                if gl and not st['finds']:
                    box=await page.evaluate("()=>{const r=document.querySelector('#route-view canvas').getBoundingClientRect();return {x:r.left,y:r.top}}")
                    await page.screenshot(path=f'{SHOTS}/rv-glint.png')
                    await page.mouse.click(box['x']+gl[0]['x'],box['y']+gl[0]['y']);await page.wait_for_timeout(500)
                    await page.screenshot(path=f'{SHOTS}/rv-glint-found.png');print(' glint',gl[0],await page.evaluate(ST))
                if st['month']>=12 and st['tray']: break
            await page.screenshot(path=f'{SHOTS}/rv-tray-later.png');print('end',await page.evaluate(ST),'| console',logs or 'clean')
            await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()");await page.wait_for_timeout(800)
            await page.screenshot(path=f'{SHOTS}/rv-back-depot.png');await page.close()
        await b.close()
asyncio.run(main(sys.argv[1] if len(sys.argv)>1 else 'all'))
