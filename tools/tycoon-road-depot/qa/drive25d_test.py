# 2.5D road: vehicles, seasons, day/night, dog reactions. Phone-size shots into /home/claude/shots/d25-*.png
import asyncio,sys,json,copy
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
def variant(name,vehicle=None,month=None):
    s=json.loads(saves[name]);g=s.get('game',s)
    if vehicle:g['shop']['vehicle']=vehicle;g['shop']['vehicles']=list(set((g['shop'].get('vehicles') or ['bucket'])+[vehicle]))
    if month is not None:g['month']=month
    return json.dumps(s)
async def boot(p,save,day):
    b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
    await page.add_init_script(f"window.__routeViewDay={day};"+"window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(save))
    await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1000)
    await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
    return b,page,logs
async def main():
    what=sys.argv[1] if len(sys.argv)>1 else 'all';allogs=[]
    async with async_playwright() as p:
        if what in('all','vehicles'):
            for v in['bucket','pickup','van','rig','ev','bus']:
                b,page,logs=await boot(p,variant('big',v,6),0.35);await page.wait_for_timeout(1800);await page.screenshot(path=f'/home/claude/shots/d25-veh-{v}.png');allogs+=logs;await b.close()
        if what in('all','seasons'):
            for m,d in[(3,0.3),(6,0.7),(8,0.32),(8,0.9)]:
                b,page,logs=await boot(p,variant('big',None,m),d);await page.wait_for_timeout(1800);await page.screenshot(path=f'/home/claude/shots/d25-season-{m}-{d}.png');allogs+=logs;await b.close()
        if what in('all','dogs'):
            b,page,logs=await boot(p,variant('big','van',6),0.4);await page.wait_for_timeout(1200)
            await page.evaluate("()=>document.querySelector('[data-rv-play]').click()")
            for kind in['hop','duck','tilt','wiggle']:
                await page.evaluate(f"()=>window.__routeView.dog('both','{kind}')")
                for f,ms in enumerate([120,200,250]):
                    await page.wait_for_timeout(ms);await page.screenshot(path=f'/home/claude/shots/d25-dog-{kind}-{f}.png',clip={'x':95,'y':400,'width':200,'height':170})
            allogs+=logs;await b.close()
    print('console',allogs or 'clean')
asyncio.run(main())
