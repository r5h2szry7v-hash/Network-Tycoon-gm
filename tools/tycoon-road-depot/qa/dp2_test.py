import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
exec(open('dp_test.py').read().split('async def main')[0].split('from common import *')[1])
G="()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {month:s.month,cash:Math.round(s.cash),staff:s.staff,spec:s.specialists,mgr:s.regionManagers,crews:s.regionMaintenanceCrews,rprice:s.regionPrices,price:s.priceTier,alerts:(s.boardAlerts||[]).length}}"
async def main(name):
    async with async_playwright() as p:
        b,ctx=await phone(p);page,logs=await open_save(ctx,name)
        await page.tap('[data-rv-depot]');await shot(page,f'v2-{name}-depot')
        needs=await page.evaluate("()=>[...document.querySelectorAll('.dp-need strong')].map(e=>e.textContent)");print('needs',needs)
        print('plan:',await page.evaluate("()=>document.querySelector('[data-dp-plan]').textContent"))
        print('bar:',await page.evaluate("()=>document.querySelector('[data-dp-mapbar]').textContent"))
        await page.evaluate("()=>document.querySelector('[data-dp-mapbar]').scrollIntoView({block:'center'})");await shot(page,f'v2-{name}-mapbar')
        await page.tap('[data-dp-layer=demand]');await page.wait_for_timeout(200)
        if await page.locator('[data-dp-page=next]').count():
            await page.tap('[data-dp-page=next]');await page.wait_for_timeout(300);print('after next:',await page.evaluate("()=>document.querySelector('.dp-pager span').textContent"))
            await shot(page,f'v2-{name}-region2')
        await page.evaluate("()=>document.querySelector('.dp-main').scrollTop=99999");await shot(page,f'v2-{name}-rooms')
        # people room
        await page.tap('[data-dp-room=people]');await shot(page,f'v2-{name}-people')
        before=await page.evaluate(G)
        await page.tap('[data-dp-staff=hire]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-spec="marketing:hire"]').count(): await page.tap('[data-dp-spec="marketing:hire"]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-rprice="0:premium"]').count(): await page.tap('[data-dp-rprice="0:premium"]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-mgr="0"]').count(): await page.tap('[data-dp-mgr="0"]');await page.wait_for_timeout(300)
        if await page.locator('[data-dp-crew="0"]').count(): await page.tap('[data-dp-crew="0"]');await page.wait_for_timeout(300)
        print('people before',before);print('people after ',await page.evaluate(G))
        await page.evaluate("()=>document.querySelector('.dp-sheet').scrollTop=0");await shot(page,f'v2-{name}-people-after')
        await page.evaluate("()=>document.querySelector('.dp-sheet').scrollTop=600");await shot(page,f'v2-{name}-people-regions')
        if await page.locator('[data-dp-alert]').count():
            await page.tap('[data-dp-alert] >> nth=0');await page.wait_for_timeout(500);print('alert modal:',await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent"));await shot(page,f'v2-{name}-alert');await closemodal(page)
        await page.tap('[data-dp-close]')
        # build something via needs or build room
        await page.tap('[data-dp-room=build]');await shot(page,f'v2-{name}-build')
        un=await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return s.districts.find(d=>d.status==='unserved').id}")
        await page.tap(f'[data-dp-district={un}]');await page.tap('.dp-act.primary');await page.wait_for_timeout(600)
        # confirm build in planner modal
        btn=await page.evaluate("()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>/Authorize|Start|Confirm|Build/i.test(b.textContent)&&!b.disabled&&b.id!=='modal-close');return b?b.textContent.trim():null}")
        print('planner button',btn)
        for step in range(4):
            info=await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const t=document.getElementById('modal-title').textContent;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent).map(b=>b.textContent.trim().slice(0,40));return {t,bs}}")
            print('  step',step,info)
            if not info: break
            clicked=await page.evaluate("()=>{const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Use cash|Pay|Confirm|Authorize|Continue|Return|Done|Back to/i.test(b.textContent));if(b){b.click();return b.textContent.trim().slice(0,30)}return null}")
            print('  clicked',clicked);await page.wait_for_timeout(700)
            if not clicked: await closemodal(page)
        print('district now',await page.evaluate(f"()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).districts.find(d=>d.id==='{un}').status"))
        await page.wait_for_timeout(300);print('plan:',await page.evaluate("()=>document.querySelector('[data-dp-plan]').textContent"));await shot(page,f'v2-{name}-plan')
        await page.tap('[data-dp-drive]');await page.wait_for_timeout(700);print('ribbon:',await page.evaluate("()=>document.querySelector('[data-rv-ribbon]').textContent"));await shot(page,f'v2-{name}-road')
        print('console',logs or 'clean');await b.close()
asyncio.run(main(sys.argv[1]))
