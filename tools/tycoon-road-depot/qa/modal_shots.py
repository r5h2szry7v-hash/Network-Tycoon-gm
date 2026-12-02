import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
exec(open('cards_test.py').read().split('async def main')[0].split('from common import *')[1])
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page,logs=await open_raw(ctx,saves['big']);await page.tap('[data-rv-depot]')
        for fn in ['showCashFlowDesk','showRivalPressure','showArcadeHub','showCrewCosts','showSettings','showCareer']:
            await page.evaluate(f"()=>window.__dbg&&0");
        tests=[('money','Full cash flow details'),('people','Full rival details'),('company','Challenges'),('people','Full team details'),('company','Settings')]
        for room,name in tests:
            await page.tap(f'[data-dp-room={room}]')
            await page.evaluate(f"()=>{{const b=[...document.querySelectorAll('.dp-sheet [data-dp-tile]')].find(b=>b.querySelector('strong').textContent==={json.dumps(name)});b.click()}}");await page.wait_for_timeout(600)
            await page.screenshot(path=f'{SHOTS}/mod-{name.split()[-1].lower()}.png')
            await page.evaluate("()=>document.getElementById('modal-close').click()");await page.wait_for_timeout(300);await page.tap('[data-dp-close]')
        # build planner
        await page.tap('[data-dp-room=build]');un=await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).districts.find(d=>d.status==='unserved').id")
        await page.tap(f'[data-dp-district={un}]');await page.tap('.dp-act.primary');await page.wait_for_timeout(700);await page.screenshot(path=f'{SHOTS}/mod-planner.png')
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
