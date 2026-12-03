import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
pref=sys.argv[1];save=sys.argv[2] if len(sys.argv)>2 else 'big';month=int(sys.argv[3]) if len(sys.argv)>3 else None
if month is not None:
    _s=json.loads(saves[save]);_g=_s.get('game',_s);_g['month']=month;saves[save]=json.dumps(_s)
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("window.__routeViewDay=0.3;window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(saves[save]))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(900)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()");await page.wait_for_timeout(1200)
        el=await page.query_selector('.dp-map .map-stage');await el.scroll_into_view_if_needed();await page.wait_for_timeout(400)
        await el.screenshot(path=f'/home/claude/shots/{pref}-map.png')
        await page.evaluate("()=>{const b=document.querySelector('[data-dp-room=build]');b.click()}");await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('[data-dp-district]')?.click()");await page.wait_for_timeout(700)
        await page.screenshot(path=f'/home/claude/shots/{pref}-district.png')
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
