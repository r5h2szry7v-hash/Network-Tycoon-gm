import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
s=json.loads(saves['big']);g=s.get('game',s);g['month']=int(sys.argv[2]) if len(sys.argv)>2 else 6;save=json.dumps(s)
day=float(sys.argv[3]) if len(sys.argv)>3 else 0.3
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script(f"window.__routeViewDay={day};"+"window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}))}"%json.dumps(save))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(900)
        await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()");await page.wait_for_timeout(900)
        for i,name in enumerate(sys.argv[1].split(',')):
            await page.evaluate("()=>document.querySelector('[data-dp-room=build]').click()");await page.wait_for_timeout(400)
            ok=await page.evaluate("(n)=>{const b=[...document.querySelectorAll('[data-dp-district]')].find(x=>x.textContent.includes(n));if(b)b.click();return !!b}",name);await page.wait_for_timeout(500)
            el=await page.query_selector('.dp-lotview')
            if ok and el: await el.screenshot(path=f'/home/claude/shots/lot-{i}.png')
            print(name,ok,bool(el))
            await page.evaluate("()=>document.querySelector('[data-dp-close]')?.click()");await page.wait_for_timeout(300)
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
