# Watches the road canvas: does its drawing buffer keep up with its on-screen size?
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
save=sys.argv[1] if len(sys.argv)>1 else 'tray'
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}"%json.dumps(saves[save]))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(900)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        bad=[];heights=set()
        for i in range(120):
            r=await page.evaluate("()=>{const c=document.querySelector('#route-view canvas');const dpr=Math.min(2,devicePixelRatio);return [c.clientWidth,c.clientHeight,Math.round(c.width/dpr),Math.round(c.height/dpr),document.querySelector('[data-rv-tray]').offsetHeight]}")
            heights.add((r[1],r[4]))
            if abs(r[1]-r[3])>1 or abs(r[0]-r[2])>1: bad.append((round(i*0.25,1),r))
            await page.wait_for_timeout(250)
        print('scene height / tray height seen:',sorted(heights))
        print('mismatched frames:',len(bad),bad[:5]);print('console',logs or 'clean');await b.close()
asyncio.run(main())
