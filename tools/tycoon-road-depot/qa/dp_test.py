import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
KEY='network-tycoon-prototype-v2'
async def open_save(ctx,name):
    page=await ctx.new_page();logs=[];watch(page,logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}"%(json.dumps(KEY),json.dumps(saves[name])))
    await page.goto(BASE+'/tycoon/',wait_until='load');await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1500)
    return page,logs
SCR="()=>({screen:document.querySelector('.rv-frame')?.dataset.screen,shell:document.body.classList.contains('nt-shell-on'),gameDisplay:getComputedStyle(document.getElementById('game')).display,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,sheet:document.querySelector('[data-dp-sheet]')?.className,sheetTitle:document.querySelector('.dp-sheet-head h2')?.textContent})"
async def shot(page,name): await page.wait_for_timeout(450);await page.screenshot(path=f'{SHOTS}/dp-{name}.png')
async def closemodal(page): await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}");await page.wait_for_timeout(400)
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p)
        page,logs=await open_save(ctx,'route')
        print('open',await page.evaluate(SCR));await shot(page,'road')
        await page.tap('[data-rv-depot]');print('depot',await page.evaluate(SCR));await shot(page,'depot')
        await page.evaluate("()=>document.querySelector('.dp-main').scrollTop=9999");await shot(page,'depot-rooms')
        await page.evaluate("()=>document.querySelector('.dp-main').scrollTop=0")
        # tap a map tile
        await page.evaluate("()=>{const t=[...document.querySelectorAll('#city-map .district-tile[data-id]')].find(t=>t.dataset.id==='ridge'||true);t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}")
        print('tile',await page.evaluate(SCR));await shot(page,'district-from-map')
        await page.tap('[data-dp-close]')
        await page.tap('[data-dp-room=build]');print('build',await page.evaluate(SCR));await shot(page,'room-build')
        unserved=await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return s.districts.find(d=>d.status==='unserved').id}")
        await page.tap(f'[data-dp-district={unserved}]');await shot(page,'district-unserved');print('district',await page.evaluate(SCR))
        await page.tap('.dp-tech >> nth=1');await page.wait_for_timeout(300);await shot(page,'district-tech')
        await page.tap('.dp-act.primary');await page.wait_for_timeout(600);print('build click',await page.evaluate(SCR));await shot(page,'build-modal');await closemodal(page)
        for room in ['build','money','people','company']:
            await page.tap('[data-dp-close]');await page.tap(f'[data-dp-room={room}]');await shot(page,'room-'+room)
            tiles=await page.evaluate("()=>[...document.querySelectorAll('.dp-sheet [data-dp-tile]')].length")
            for i in range(tiles):
                off=await page.evaluate(f"()=>document.querySelectorAll('.dp-sheet [data-dp-tile]')[{i}].classList.contains('off')")
                name=await page.evaluate(f"()=>document.querySelectorAll('.dp-sheet [data-dp-tile]')[{i}].querySelector('strong').textContent")
                if 'new company' in name or 'Settings' in name: 
                    if 'Settings' not in name: continue
                await page.evaluate(f"()=>document.querySelectorAll('.dp-sheet [data-dp-tile]')[{i}].click()");await page.wait_for_timeout(350)
                st=await page.evaluate(SCR);print(f'  {room} / {name}{" (locked)" if off else ""} -> {st["modal"]}')
                await closemodal(page)
        await page.tap('[data-dp-close]');await page.tap('[data-dp-room=money]');await page.tap('[data-dp-price=value]');await page.wait_for_timeout(300)
        print('price',await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).priceTier"));await shot(page,'room-money-value')
        await page.tap('[data-dp-close]');await page.tap('[data-dp-drive]');await page.wait_for_timeout(1500);print('back',await page.evaluate(SCR));await shot(page,'road-again')
        await page.tap('[data-dp-home]') if False else None
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
