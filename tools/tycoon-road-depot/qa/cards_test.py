import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'));waves=json.load(open('/home/claude/wavesaves.json'))
KEY='network-tycoon-prototype-v2'
MODAL="()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent"
async def open_raw(ctx,raw):
    page=await ctx.new_page();logs=[];watch(page,logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}"%(json.dumps(KEY),json.dumps(raw)))
    await page.goto(BASE+'/tycoon/',wait_until='load');await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1500)
    await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}");await page.wait_for_timeout(300)
    return page,logs
async def shot(page,n): await page.wait_for_timeout(350);await page.screenshot(path=f'{SHOTS}/nc-{n}.png')
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p)
        page,logs=await open_raw(ctx,saves['upg']);await page.tap('[data-rv-depot]')
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id=maple]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}");await page.wait_for_timeout(400)
        acts=await page.evaluate("()=>[...document.querySelectorAll('[data-dp-dact]')].map(b=>b.textContent+(b.disabled?' (off)':''))");print('maple acts',acts)
        await page.click('[data-dp-dact="0"]');await page.wait_for_timeout(500);print(' add room ->',await page.evaluate(MODAL));await shot(page,'addroom-confirm')
        await page.evaluate("()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>/Confirm/.test(b.textContent));b&&b.click()}");await page.wait_for_timeout(700);m_after=await page.evaluate(MODAL);cap=await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).districts.find(d=>d.id==='maple')");print(' after ->',m_after,cap.get('capacity'));print('add room:', 'ok' if (m_after and 'UPGRADE' in m_after.upper()) or cap.get('status')=='upgrading' else 'FAIL (no upgrade started)')
        await page.close();page,logs=await open_raw(ctx,saves['big']);await page.tap('[data-rv-depot]')
        for room in ['money','people','company']:
            await page.tap(f'[data-dp-room={room}]');await shot(page,room);await page.tap('[data-dp-close]')
        # add room on an active district (north)
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id=north]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}");await page.wait_for_timeout(400)
        acts=await page.evaluate("()=>[...document.querySelectorAll('[data-dp-dact]')].map(b=>b.textContent+(b.disabled?' (off)':''))");print('north acts',acts)
        i=[k for k,a in enumerate(acts) if 'Add room' in a]
        if i: await page.click(f'[data-dp-dact="{i[0]}"]');await page.wait_for_timeout(500);print(' add room ->',await page.evaluate(MODAL))
        await page.evaluate("()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>/Confirm/.test(b.textContent));b&&b.click()}");await page.wait_for_timeout(600);print(' after confirm ->',await page.evaluate(MODAL),await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).districts.find(d=>d.id==='north').capacity"))
        print('console',logs or 'clean');await page.close()
        page,logs=await open_raw(ctx,waves['midwave']);await page.tap('[data-rv-depot]');await page.tap('[data-dp-room=build]')
        await page.evaluate("()=>document.querySelector('.dp-sheet').scrollTop=9999");await shot(page,'build-speed')
        tunes=await page.evaluate("()=>[...document.querySelectorAll('[data-dp-tune]')].map(b=>b.dataset.dpTune+':'+b.textContent+(b.disabled?'(off)':''))");print('tune buttons',tunes)
        if tunes:
            cash0=await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).cash")
            await page.click('[data-dp-tune] >> nth=0');await page.wait_for_timeout(500)
            print(' after tune: cash',cash0,'->',await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).cash"),'| buttons now',await page.evaluate("()=>document.querySelectorAll('[data-dp-tune]').length"))
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
