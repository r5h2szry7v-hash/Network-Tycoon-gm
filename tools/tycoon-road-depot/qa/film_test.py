# Takes a strip of road frames while driving (for spotting stretch or squash).
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
save=sys.argv[1];pref=sys.argv[2];n=int(sys.argv[3]) if len(sys.argv)>3 else 16;gap=int(sys.argv[4]) if len(sys.argv)>4 else 1200
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("window.__routeViewDay=0.35;window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(saves[save]))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(900)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        for i in range(n):
            await page.screenshot(path=f'/home/claude/shots/{pref}-{i:02d}.png');await page.wait_for_timeout(gap)
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
