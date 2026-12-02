import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
V=json.load(open('/home/claude/work/story_variants.json'));KEY='network-tycoon-prototype-v2'
CARD="()=>{const c=document.getElementById('story-campaign-card');return {hidden:c.classList.contains('hidden'),eyebrow:c.querySelector('.eyebrow')?.textContent,title:c.querySelector('h3')?.textContent,buttons:[...c.querySelectorAll('button')].map(b=>b.textContent.trim())}}"
ST="()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));const c=document.querySelector('.nt-coach');return {chapter:s.storyCampaign.chapter,two:s.storyCampaign.storyTwoStarted,complete:s.storyCampaign.complete,exp:s.experience,tray:[...document.querySelectorAll('.rv-chip strong')].map(e=>e.textContent),coach:c?c.querySelector('p').textContent.slice(0,60):null,needs:[...document.querySelectorAll('.dp-need strong')].map(e=>e.textContent)}}"
async def open_v(ctx,name):
    page=await ctx.new_page();logs=[];watch(page,logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}"%(json.dumps(KEY),json.dumps(V[name])))
    await page.goto(BASE+'/tycoon/',wait_until='load');await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1500)
    await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}");await page.wait_for_timeout(300)
    return page,logs
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p)
        page,logs=await open_v(ctx,'s1');print('S1 road',await page.evaluate(ST))
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.tap('[data-rv-depot]');await page.wait_for_timeout(400);print('S1 depot',await page.evaluate(ST));print('   card',await page.evaluate(CARD));await page.screenshot(path=f'{SHOTS}/st2-story-one-done.png')
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.evaluate("()=>document.querySelector('#story-campaign-card [data-story-next]').click()");await page.wait_for_timeout(500)
        print('S1 after next',await page.evaluate(ST));print('   card',await page.evaluate(CARD));print('   console',logs or 'clean');await page.close()
        page,logs=await open_v(ctx,'s2');await page.tap('[data-rv-depot]');await page.wait_for_timeout(400)
        print('S2',await page.evaluate(ST));print('   card',await page.evaluate(CARD));await page.screenshot(path=f'{SHOTS}/st2-chapter9.png');print('   console',logs or 'clean');await page.close()
        page,logs=await open_v(ctx,'s3');await page.tap('[data-rv-depot]');await page.wait_for_timeout(400)
        print('S3',await page.evaluate(ST));print('   card',await page.evaluate(CARD));await page.screenshot(path=f'{SHOTS}/st2-complete.png')
        await page.evaluate("()=>document.querySelector('#story-campaign-card [data-story-open]')?.click()");await page.wait_for_timeout(500)
        print('S3 after free build',await page.evaluate(ST),'| shell screen',await page.evaluate("()=>document.querySelector('.rv-frame').dataset.screen"),'| modal',await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent"));print('   console',logs or 'clean')
        await b.close()
asyncio.run(main())
