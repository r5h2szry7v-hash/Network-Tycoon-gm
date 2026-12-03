# Measures road scroll speed and week cadence while driving at 1x.
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("window.__routeViewDay=0.3;window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(saves['big']))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(900)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        wk=lambda: page.evaluate("()=>document.querySelector('[data-rv-date]').textContent")
        seen=[];t0=None
        for i in range(140):
            d=await wk()
            if not seen or seen[-1][1]!=d: seen.append((i*0.1,d))
            await page.wait_for_timeout(100)
        await page.screenshot(path='/home/claude/shots/pace.png')
        print('week changes (s, label):',seen[:6]);print('console',logs or 'clean');await b.close()
asyncio.run(main())
