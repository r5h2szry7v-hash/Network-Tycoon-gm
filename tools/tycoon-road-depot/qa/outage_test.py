# Outage recovery: a crisis-recovery outage (no repair bill) shows a matching line and a Rush action on
# the road card and in the Depot sheet; rushing clears the outage and the road pill. Pending repairs keep Fix it.
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
async def boot(p):
    b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}"%json.dumps(saves['outage']))
    await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1500);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1200)
    await page.evaluate("()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}")
    await page.evaluate("()=>document.querySelector('[data-rv-play]')?.click()")
    return b,page,logs
CARD="()=>({badge:document.querySelector('.rv-card-head b')?.textContent,line:document.querySelector('.rv-card p')?.textContent,acts:[...document.querySelectorAll('.rv-card [data-rv-act]')].map(b=>({t:b.textContent,off:b.disabled}))})"
async def main():
    ok=True
    async with async_playwright() as p:
        b,page,logs=await boot(p)
        await page.evaluate("()=>window.__routeView.card('maple')");await page.wait_for_timeout(300)
        c=await page.evaluate(CARD);print('card:',c)
        await page.screenshot(path='/home/claude/shots/outage-road-card.png')
        ok&=c['badge']=='Outage' and '3 months to fix' in c['line'] and c['acts'][0]['t'].startswith('⚡ Rush the repair') and not c['acts'][0]['off']
        e=await page.evaluate("()=>window.__routeView.card('east')||1");await page.wait_for_timeout(300)
        c2=await page.evaluate(CARD);print('repair card:',c2['line'],'|',[a['t'] for a in c2['acts']][:2])
        ok&=any(a['t']=='🛠 Fix it' for a in c2['acts']) and not any('Rush' in a['t'] for a in c2['acts'])
        await page.evaluate("()=>window.__routeView.card('maple')");await page.wait_for_timeout(300)
        before=await page.evaluate("()=>window.__routeView.state?.()?.cash??null")
        await page.evaluate("()=>[...document.querySelectorAll('.rv-card [data-rv-act]')].find(b=>b.textContent.startsWith('⚡ Rush')).click()");await page.wait_for_timeout(600)
        st=await page.evaluate("()=>{const g=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));const d=(g.game??g).districts.find(x=>x.id==='maple');return {o:d.outageMonths,sat:d.satisfaction}}")
        rib=await page.evaluate("()=>document.querySelector('.rv-ribbon')?.textContent")
        print('after rush ->',st,'| ribbon:',rib)
        ok&=st['o']==0
        await page.evaluate("()=>window.__routeView.card('maple')");await page.wait_for_timeout(300)
        c3=await page.evaluate(CARD);print('card after:',c3['badge'],'|',c3['line'],'|',[a['t'] for a in c3['acts']])
        ok&=c3['badge']=='Online' and 'outage' not in c3['line'] and not any('Rush' in a['t'] for a in c3['acts'])
        await b.close()
        # Depot sheet
        b,page,logs2=await boot(p);logs+=logs2
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()");await page.wait_for_timeout(500)
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id=maple]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}");await page.wait_for_timeout(400)
        acts=await page.evaluate("()=>[...document.querySelectorAll('[data-dp-dact]')].map(b=>b.textContent)");note=await page.evaluate("()=>document.querySelector('.dp-note')?.textContent")
        print('depot:',acts,'| note:',note)
        await page.screenshot(path='/home/claude/shots/outage-depot-sheet.png')
        ok&=acts[0].startswith('⚡ Rush the repair') and note.startswith('⚡ Outage')
        await page.evaluate("()=>[...document.querySelectorAll('[data-dp-dact]')].find(b=>b.textContent.startsWith('⚡ Rush')).click()");await page.wait_for_timeout(500)
        acts2=await page.evaluate("()=>[...document.querySelectorAll('[data-dp-dact]')].map(b=>b.textContent)");note2=await page.evaluate("()=>document.querySelector('.dp-note')?.textContent")
        print('depot after:',acts2,'| note:',note2)
        ok&=not any('Rush' in a for a in acts2) and not note2.startswith('⚡')
        await b.close()
    print('console',logs or 'clean');print('outage:','PASS' if ok and not logs else 'FAIL')
asyncio.run(main())
