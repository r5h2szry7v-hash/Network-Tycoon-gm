import asyncio,sys,json,time
sys.path.insert(0,'/home/claude/tools')
from common import *
ST="()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')||'null');const c=document.querySelector('.nt-coach');return {month:s&&s.month,exp:s&&s.experience,chapter:s&&s.storyCampaign&&s.storyCampaign.chapter,tips:s&&s.storyCampaign&&s.storyCampaign.roadTips,screen:document.querySelector('.rv-frame')?.dataset.screen,coach:c?c.querySelector('p').textContent.slice(0,70):null,target:document.querySelector('.nt-coach-target')?.className.split(' ')[0]||null,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,statuses:s&&s.districts.filter(d=>d.status!=='unserved').map(d=>d.id+':'+d.status)}}"
async def shot(page,n): await page.wait_for_timeout(350);await page.screenshot(path=f'{SHOTS}/st-{n}.png')
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:false}))")
        await page.goto(BASE+'/tycoon/',wait_until='load');await page.wait_for_timeout(1200)
        await page.click('#home-new');await page.wait_for_timeout(500)
        await page.click('[data-mode=casual]');await page.click('[data-scenario=chapters]');await page.click('#start-game');await page.wait_for_timeout(1500)
        st=await page.evaluate(ST);print('start',st);await shot(page,'1-road')
        for i in range(4):
            if st['modal']: print(' modal at start:',st['modal']);await page.evaluate("()=>document.getElementById('modal-close').click()");await page.wait_for_timeout(400);st=await page.evaluate(ST)
        print('road',st)
        await page.click('.nt-coach button');await page.wait_for_timeout(300)
        await page.tap('[data-rv-depot]');st=await page.evaluate(ST);print('depot',st);await shot(page,'2-depot')
        await page.click('.nt-coach button');await page.wait_for_timeout(300)
        # tap a map tile that can be built (first in list)
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}");await page.wait_for_timeout(500)
        st=await page.evaluate(ST);print('sheet',st);await shot(page,'3-sheet')
        await page.click('.nt-coach button');await page.wait_for_timeout(200)
        await page.click('[data-dp-tech=coax]');await page.wait_for_timeout(200)
        await page.click('.dp-act.primary');await page.wait_for_timeout(700)
        for step in range(4):
            r=await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Confirm|Use cash|Return|Continue|Back to/i.test(b.textContent));if(b){const t=b.textContent.trim().slice(0,40);b.click();return t}document.getElementById('modal-close').click();return 'closed'}")
            print('  planner',r);await page.wait_for_timeout(700)
            if not r: break
        await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()");await page.wait_for_timeout(400)
        st=await page.evaluate(ST);print('after build',st);await shot(page,'4-after-build')
        if st['coach']: await page.click('.nt-coach button')
        await page.tap('[data-dp-drive]');await page.wait_for_timeout(600);st=await page.evaluate(ST);print('back on road',st);await shot(page,'5-road-tap')
        seen=[];t0=time.time();chapter=st['chapter'];shots=0
        while time.time()-t0<150:
            await page.wait_for_timeout(500);st=await page.evaluate(ST)
            if st['modal']:
                print('  modal',st['month'],st['modal'])
                await page.evaluate("()=>{const c=document.querySelector('#modal-choices .decision-button:not([disabled]),#modal .year-plan-choice');if(c)c.click();else document.getElementById('modal-close').click()}");await page.wait_for_timeout(500);continue
            if st['coach'] and st['coach'] not in seen:
                seen.append(st['coach']);print('  coach m',st['month'],st['screen'],'|',st['coach'],'| target',st['target'])
                if shots<3: await shot(page,f'6-coach-{shots}');shots+=1
                if 'next chapter' in st['coach'].lower() and st['screen']=='road':
                    await page.click('.nt-coach button');await page.tap('[data-rv-depot]');await page.wait_for_timeout(600);st=await page.evaluate(ST);print('  depot for chapter',st['coach']);await shot(page,'7-chapter-depot')
                    btn=await page.evaluate("()=>{const b=document.querySelector('#story-campaign-card [data-story-continue]');if(b){b.click();return true}return false}");await page.wait_for_timeout(600)
                    st=await page.evaluate(ST);print('  continued',btn,'chapter',st['chapter']);await shot(page,'8-chapter-2')
                    if st['coach']: await page.click('.nt-coach button')
                    break
                await page.click('.nt-coach button')
            if st['screen']=='road' and await page.locator('.rv-fork').count():
                await page.evaluate("()=>document.querySelector('[data-rv-road=growth]')?.click()")
        open('/home/claude/work/story_save.json','w').write(await page.evaluate("()=>localStorage.getItem('network-tycoon-prototype-v2')"))
        print('final',await page.evaluate(ST));print('console',logs or 'clean');await b.close()
asyncio.run(main())
