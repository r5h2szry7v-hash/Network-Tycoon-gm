"""The Depot (Journey plan, Phase 4): the Next stop card, the three tabs (Build, Crew, Money) and the Journal, on the
Journey (default) and the Classic road. A map tile and a Build row open the neighborhood sheet; picking a network and
planning a build opens the planner; prices change from Money; the Journal's Garage and Settings open; Back on the road.
usage: python3 dp_test.py [classic]"""
import asyncio,sys,json
from common import *
saves=json.load(open('saves.json'))
KEY='network-tycoon-prototype-v2'
CLASSIC='classic' in sys.argv
async def open_save(ctx,name,classic=CLASSIC):
    page=await ctx.new_page();logs=[];watch(page,logs)
    rv=json.dumps({'speed':'quick','hintSeen':True,**({'journey':False} if classic else {})})
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',%s)}"%(json.dumps(KEY),json.dumps(saves[name]),json.dumps(rv)))
    await page.goto(BASE+'/tycoon/',wait_until='load');await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1500)
    await page.evaluate("()=>{document.querySelector('[data-jd-drive]')?.click();document.querySelector('.nt-coach button')?.click()}")
    return page,logs
SCR="()=>({screen:document.querySelector('.rv-frame')?.dataset.screen,shell:document.body.classList.contains('nt-shell-on'),modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,sheet:document.querySelector('[data-dp-sheet]')?.className,sheetTitle:document.querySelector('.dp-sheet-head h2')?.textContent,tab:document.querySelector('[data-dp-tab][aria-selected=true]')?.dataset.dpTab,journal:Boolean(document.querySelector('.jn'))})"
async def shot(page,name): await page.wait_for_timeout(450);await page.screenshot(path=f'{SHOTS}/dp-{name}{"-classic" if CLASSIC else ""}.png')
async def closemodal(page): await page.evaluate("()=>{for(let i=0;i<3;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}");await page.wait_for_timeout(400)
async def tab(page,t): await page.evaluate("t=>document.querySelector(`[data-dp-tab=${t}]`).click()",t);await page.wait_for_timeout(250)
async def main():
    problems=[]
    async with async_playwright() as p:
        b,ctx=await phone(p)
        page,logs=await open_save(ctx,'route')
        print('open',await page.evaluate(SCR));await shot(page,'road')
        await page.tap('[data-rv-depot]');st=await page.evaluate(SCR);print('depot',st);await shot(page,'depot')
        head=await page.evaluate("()=>({next:document.querySelector('.dp-needs .dp-sec')?.textContent??null,rooms:document.querySelectorAll('[data-dp-room]').length,tabs:[...document.querySelectorAll('[data-dp-tab]')].map(b=>b.textContent.trim())})")
        print('depot head',head)
        if head['rooms'] or len(head['tabs'])!=3: problems.append(f'tabs {head}')
        if st['tab']!='build': problems.append('Build is not the first tab')
        # tap a map tile
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}")
        st=await page.evaluate(SCR);print('tile',st);await shot(page,'district-from-map')
        if 'district' not in (st['sheet'] or ''): problems.append('map tile opened no sheet')
        await page.tap('[data-dp-close]')
        for t in ('build','crew','money'):
            await tab(page,t);await page.evaluate("()=>document.querySelector('.dpj-tabs').scrollIntoView()");await shot(page,f'tab-{t}')
            body=await page.evaluate("t=>document.querySelector(`#dpj-panel-${t}`).innerText.replace(/\\s+/g,' ').slice(0,90)",t);print(f'tab {t}:',body)
            if not body.strip(): problems.append(f'{t} tab empty')
        # keyboard: arrow keys move between tabs
        await page.focus('[data-dp-tab=money]');await page.keyboard.press('ArrowRight');kb=await page.evaluate(SCR);print('arrow right from Money ->',kb['tab'])
        if kb['tab']!='build': problems.append('arrow keys')
        unserved=await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return s.districts.find(d=>d.status==='unserved').id}")
        await page.tap(f'[data-dp-district={unserved}]');await shot(page,'district-unserved');print('district',await page.evaluate(SCR))
        await page.tap('.dp-tech >> nth=1');await page.wait_for_timeout(300);await shot(page,'district-tech')
        await page.tap('.dp-act.primary');await page.wait_for_timeout(600);st=await page.evaluate(SCR);print('build click',st);await shot(page,'build-modal');await closemodal(page)
        if not st['modal']: problems.append('plan a build opened nothing')
        await page.tap('[data-dp-close]');await tab(page,'money');await page.tap('[data-dp-price=value]');await page.wait_for_timeout(300)
        price=await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).priceTier");print('price',price);await shot(page,'money-value')
        if price!='value': problems.append('price')
        # Journal: from the Depot header, then its Garage and Settings, and from the road
        await page.tap('[data-dp-journal]');await page.wait_for_timeout(300);st=await page.evaluate(SCR)
        secs=await page.evaluate("()=>[...document.querySelectorAll('.jn h3')].map(h=>h.textContent.trim())");print('journal',st['journal'],'|',secs)
        await shot(page,'journal')
        for go in ('garage','settings'):
            if not await page.evaluate("()=>Boolean(document.querySelector('.jn'))"): await page.tap('[data-dp-journal]');await page.wait_for_timeout(250)
            await page.evaluate("g=>document.querySelector(`[data-jn=${g}]`).click()",go);await page.wait_for_timeout(400)
            m=(await page.evaluate(SCR))['modal'];print(f'journal {go} ->',m)
            if not m: problems.append(f'journal {go}')
            await closemodal(page)
        await page.tap('[data-dp-journal]');await page.keyboard.press('Escape');await page.wait_for_timeout(200)
        esc=await page.evaluate("()=>({open:Boolean(document.querySelector('.jn')),focus:document.activeElement?.dataset?.dpJournal!==undefined})");print('journal escape',esc)
        if esc['open'] or not esc['focus']: problems.append(f'journal escape {esc}')
        await page.tap('[data-dp-drive]');await page.wait_for_timeout(1500);st=await page.evaluate(SCR);print('back',st);await shot(page,'road-again')
        if not CLASSIC:
            await page.tap('[data-rv-journal]');await page.wait_for_timeout(300);jr=await page.evaluate(SCR);print('journal from the road',jr['journal']);await page.keyboard.press('Escape')
            if not jr['journal']: problems.append('journal from road')
        print('console',logs or 'clean');await b.close()
    print('FAIL: '+'; '.join(problems) if problems else 'PASS depot tabs and journal')
asyncio.run(main())
