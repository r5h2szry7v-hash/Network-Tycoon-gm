# Depot revamp shots: python3 depot_shots.py prefix [day] [save]
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
pref=sys.argv[1];day=float(sys.argv[2]) if len(sys.argv)>2 else 0.3;save=sys.argv[3] if len(sys.argv)>3 else 'big'
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script(f"window.__routeViewDay={day};"+"window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(saves[save]))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(900)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()");await page.wait_for_timeout(1500)
        await page.screenshot(path=f'/home/claude/shots/{pref}-top.png')
        await page.evaluate("()=>document.querySelector('.dp-main').scrollTo(0,99999)");await page.wait_for_timeout(500)
        await page.screenshot(path=f'/home/claude/shots/{pref}-bottom.png')
        await page.evaluate("()=>document.querySelector('[data-dp-room=money]').click()");await page.wait_for_timeout(600)
        await page.screenshot(path=f'/home/claude/shots/{pref}-money.png')
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
