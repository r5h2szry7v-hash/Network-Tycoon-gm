# Art pass: day and night (each month is a day), the Garage (buy, drive, locks, old saves), portraits.
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
async def boot(p,day=None):
    b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
    pre=f"window.__routeViewDay={day};" if day is not None else ""
    await page.add_init_script(pre+"window.dataLayer=[];if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}"%json.dumps(saves['big']))
    await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1500);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1200)
    await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
    return b,page,logs
SAVED="()=>{const g=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return (g.game??g).shop}"
async def main():
    ok=True
    async with async_playwright() as p:
        b,page,logs=await boot(p,0.3)
        await page.evaluate("()=>document.querySelector('[data-rv-play]')?.click()");await page.wait_for_timeout(400)
        lum="()=>{const c=document.querySelector('.rv-frame canvas, canvas');const x=c.getContext('2d');const d=x.getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=64)s+=d[i]+d[i+1]+d[i+2];return Math.round(s/(d.length/64)/3)}"
        day=await page.evaluate(lum);await page.evaluate("()=>{window.__routeViewDay=0.9}");await page.wait_for_timeout(400);night=await page.evaluate(lum)
        await page.evaluate("()=>{window.__routeViewDay=0.72}");await page.wait_for_timeout(300);dusk=await page.evaluate(lum)
        print('day/night: brightness day',day,'dusk',dusk,'night',night);ok&=night<day*.7 and night<dusk<=day+5
        await page.evaluate("()=>{window.__routeViewDay=undefined}")
        # portrait on the road card
        await page.evaluate("()=>window.__routeView.card('north')");await page.wait_for_timeout(300)
        face=await page.evaluate("()=>!!document.querySelector('.rv-card-who img.tf-face')");print('portrait on road card:',face);ok&=face
        await page.evaluate("()=>document.querySelector('[data-rv-card-close]')?.click()")
        # garage
        print('old save shop ->',{k:v for k,v in (await page.evaluate(SAVED)).items() if k in('vehicle','vehicles')})
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()");await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('[data-dp-room=company]').click()");await page.wait_for_timeout(400)
        tile=await page.evaluate("()=>[...document.querySelectorAll('[data-dp-tile]')].map(b=>b.textContent).find(t=>t.includes('Garage'))");print('company tile:',tile)
        await page.evaluate("()=>[...document.querySelectorAll('[data-dp-tile]')].find(b=>b.textContent.includes('Garage')).click()");await page.wait_for_timeout(500)
        cards=await page.evaluate("()=>[...document.querySelectorAll('.garage-car')].map(a=>a.querySelector('strong').textContent+' | '+a.querySelector('button').textContent+(a.querySelector('button').disabled?' (off)':''))")
        print('garage:',cards);await page.screenshot(path='/home/claude/shots/art-garage.png')
        ok&=len(cards)==6 and 'Driving now' in cards[0] and 'Buy' in cards[1] and '🔒' in cards[3]
        await page.evaluate("()=>document.querySelector('[data-garage-buy=pickup]').click()");await page.wait_for_timeout(300)
        await page.evaluate("()=>document.getElementById('purchase-funding-confirm').click()");await page.wait_for_timeout(500)
        sh=await page.evaluate(SAVED);print('after buy ->',sh['vehicle'],sh['vehicles'],'| cash',await page.evaluate("()=>{const g=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return (g.game??g).cash}"))
        ok&=sh['vehicle']=='pickup' and 'pickup' in sh['vehicles']
        await page.evaluate("()=>document.querySelector('[data-garage-drive=bucket]').click()");await page.wait_for_timeout(300)
        sh=await page.evaluate(SAVED);print('drive bucket ->',sh['vehicle']);ok&=sh['vehicle']=='bucket'
        ev=await page.evaluate("()=>window.dataLayer.filter(e=>e.event==='garage').map(e=>e.nt_kind+':'+e.nt_how)");print('analytics garage:',ev);ok&=ev==['pickup:buy','bucket:drive']
        # frame pacing while driving
        await page.evaluate("()=>{document.getElementById('modal-close')?.click()}");await page.evaluate("()=>document.querySelector('[data-dp-go=road],[data-dp-back-road],.dp-go-road')?.click()")
        await b.close()
        b,page,l2=await boot(p);logs+=l2
        await page.evaluate("()=>document.querySelector('[data-rv-play]')?.click()")
        fps=await page.evaluate("()=>new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r(Math.round(n/((performance.now()-t0)/1000)))};requestAnimationFrame(f)})")
        print('frames per second while driving (headless):',fps)
        await b.close()
    logs=[l for l in logs if 'willReadFrequently' not in l]
    print('console',logs or 'clean');print('art:','PASS' if ok and not logs else 'FAIL')
asyncio.run(main())
