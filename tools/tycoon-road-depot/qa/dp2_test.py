"""The Depot on a bigger town (Journey plan, Phase 4): the Next stop card, map views and regions, the Crew tab's +/−
rows (engineers, specialists, region managers and service crews), region prices in Money, and a build from the Build
tab that shows in this month's plan and on the road. usage: python3 dp2_test.py <save> [classic]"""
import asyncio,sys,json
from common import *
exec(open('dp_test.py').read().split('async def main')[0].split('from common import *')[1])
G="()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {month:s.month,cash:Math.round(s.cash),staff:s.staff,spec:s.specialists,mgr:s.regionManagers,crews:s.regionMaintenanceCrews,rprice:s.regionPrices,price:s.priceTier}}"
async def main(name):
    problems=[]
    async with async_playwright() as p:
        b,ctx=await phone(p);page,logs=await open_save(ctx,name)
        await page.tap('[data-rv-depot]');await shot(page,f'v2-{name}-depot')
        needs=await page.evaluate("()=>[document.querySelector('.dp-needs .dp-sec')?.textContent,...[...document.querySelectorAll('.dp-need strong')].map(e=>e.textContent)]");print('needs',needs)
        if not CLASSIC and len(needs)>2: problems.append('more than one Next stop')
        print('plan:',await page.evaluate("()=>document.querySelector('[data-dp-plan]').textContent"))
        print('bar:',await page.evaluate("()=>document.querySelector('[data-dp-mapbar]').textContent"))
        await page.evaluate("()=>document.querySelector('[data-dp-mapbar]').scrollIntoView({block:'center'})");await shot(page,f'v2-{name}-mapbar')
        await page.tap('[data-dp-layer=demand]');await page.wait_for_timeout(200)
        if await page.locator('[data-dp-page=next]').count():
            await page.tap('[data-dp-page=next]');await page.wait_for_timeout(300);print('after next:',await page.evaluate("()=>document.querySelector('.dp-pager span').textContent"))
            await shot(page,f'v2-{name}-region2')
        # Crew tab
        await tab(page,'crew');await page.evaluate("()=>document.querySelector('.dpj-tabs').scrollIntoView()");await shot(page,f'v2-{name}-crew')
        before=await page.evaluate(G)
        await page.tap('[data-dp-staff=hire]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-spec="marketing:hire"]').count(): await page.tap('[data-dp-spec="marketing:hire"]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-mgr="0"]').count(): await page.tap('[data-dp-mgr="0"]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-crew="0"]').count(): await page.tap('[data-dp-crew="0"]');await page.wait_for_timeout(300)
        if await page.locator('#dpj-panel-crew [data-dp-rprice]').count(): problems.append('region prices still in Crew')
        after=await page.evaluate(G);print('crew before',before);print('crew after ',after)
        if after['staff']!=before['staff']+1: problems.append('hire')
        await shot(page,f'v2-{name}-crew-after')
        # Money tab: region prices once two regions are online, loans
        await tab(page,'money');await page.evaluate("()=>document.querySelector('.dpj-tabs').scrollIntoView()")
        if await page.locator('[data-dp-rprice="0:premium"]').count(): await page.tap('[data-dp-rprice="0:premium"]');await page.wait_for_timeout(300);print('region 1 price',(await page.evaluate(G))['rprice'])
        print('money:',await page.evaluate("()=>[...document.querySelectorAll('#dpj-panel-money h3')].map(h=>h.textContent).join(' | ')"));await shot(page,f'v2-{name}-money')
        # build from the Build tab
        await tab(page,'build')
        un=await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return s.districts.find(d=>d.status==='unserved').id}")
        await page.tap(f'[data-dp-district={un}]');await page.tap('.dp-act.primary');await page.wait_for_timeout(600)
        for step in range(4):
            info=await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const t=document.getElementById('modal-title').textContent;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent).map(b=>b.textContent.trim().slice(0,40));return {t,bs}}")
            print('  step',step,info)
            if not info: break
            clicked=await page.evaluate("()=>{const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Use cash|Pay|Confirm|Authorize|Continue|Return|Done|Back to/i.test(b.textContent));if(b){b.click();return b.textContent.trim().slice(0,30)}return null}")
            print('  clicked',clicked);await page.wait_for_timeout(700)
            if not clicked: await closemodal(page)
        now=await page.evaluate(f"()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).districts.find(d=>d.id==='{un}').status");print('district now',now)
        if now!='building': problems.append('build')
        await page.wait_for_timeout(300);plan=await page.evaluate("()=>document.querySelector('[data-dp-plan]').textContent");print('plan:',plan);await shot(page,f'v2-{name}-plan')
        await page.tap('[data-dp-drive]');await page.wait_for_timeout(700);print('ribbon:',await page.evaluate("()=>document.querySelector('[data-rv-ribbon]').textContent"));await shot(page,f'v2-{name}-road')
        print('console',logs or 'clean');await b.close()
    print('FAIL: '+'; '.join(problems) if problems else f'PASS depot {name}')
asyncio.run(main(sys.argv[1]))
