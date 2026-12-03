# Phone-size shots of the road for the 2.5D work. usage: python3 shot25d.py prefix [save] [days...]
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
pref=sys.argv[1];save=sys.argv[2] if len(sys.argv)>2 else 'big';days=[float(x) for x in sys.argv[3:]] or [0.3]
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(saves[save]))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1500);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1200)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        for i,d in enumerate(days):
            await page.evaluate(f"()=>{{window.__routeViewDay={d}}}");await page.wait_for_timeout(2500)
            await page.screenshot(path=f'/home/claude/shots/{pref}-{i}.png')
        logs=[l for l in logs if 'willReadFrequently' not in l];print('console',logs or 'clean')
        await b.close()
asyncio.run(main())
