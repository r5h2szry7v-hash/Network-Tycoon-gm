"""Townsfolk: named neighbors, their letters and life stages.
1. New Story game: build the first neighborhood; when it comes online Rosa's thank-you letter lands in the tray.
2. Mid-game town ('tf'): a trouble letter with a Fix-it button arrives; the card reads aloud as a dialog,
   Escape closes it; Thanks marks it read; the Neighbors card in People lists who you've met.
3. A save from before townsfolk ('tfold') stays quiet for the first months after load.
usage: python3 townsfolk_test.py [--shots]"""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'
ST = "()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')||'null');const r=document.getElementById('route-view');return {month:s?.month,tf:s?.townsfolk?{letters:s.townsfolk.letters,quiet:s.townsfolk.quietUntil,stages:Object.fromEntries(Object.entries(s.townsfolk.people).map(([k,v])=>[k,v.stage]))}:null,tray:r?[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent):[],letter:document.querySelector('.rv-letter')?{from:document.querySelector('.rv-letter strong').textContent,text:document.querySelector('.rv-letter-text').textContent,acts:[...document.querySelectorAll('.rv-letter .rv-card-acts button')].map(b=>b.textContent)}:null,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,coach:document.querySelector('.nt-coach p')?.textContent}}"
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}"

async def drive_until(page, cond, limit=120):
    st = None
    for i in range(limit):
        await page.wait_for_timeout(300); st = await page.evaluate(ST)
        if st['modal']: await page.evaluate("()=>{const c=document.querySelector('#modal-choices .decision-button:not([disabled])');if(c)c.click();else document.getElementById('modal-close').click()}")
        await page.evaluate("()=>{document.querySelector('[data-rv-road=growth]')?.click()}")
        if st['coach'] and 'neighbor wrote' not in (st['coach'] or ''): await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        if cond(st): return st
    return st

async def main():
    shots = '--shots' in sys.argv; ok = True
    async with async_playwright() as p:
        b, ctx = await phone(p)
        # 1. a brand-new Story game
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))")
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1200)
        await page.evaluate("()=>localStorage.removeItem('network-tycoon-prototype-v2')"); await page.reload(); await page.wait_for_timeout(1200)
        await page.click('#home-new'); await page.wait_for_timeout(400); await page.click('[data-mode=casual]'); await page.click('[data-scenario=chapters]'); await page.click('#start-game'); await page.wait_for_timeout(1500)
        for _ in range(3): await page.evaluate(CLOSE); await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()"); await page.wait_for_timeout(250)
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()"); await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id=north]');t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); await page.wait_for_timeout(400)
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.click('[data-dp-tech=wireless]'); await page.click('.dp-act.primary'); await page.wait_for_timeout(700)
        for _ in range(4):
            r = await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const b=[...document.querySelectorAll('#modal button')].find(b=>!b.disabled&&b.offsetParent&&/Quick Build|Confirm|Use cash|Return|Continue|Back to/i.test(b.textContent));if(b){b.click();return 1}document.getElementById('modal-close').click();return 1}")
            if not r: break
            await page.wait_for_timeout(500)
        await page.evaluate("()=>{document.querySelector('[data-dp-close]')?.click();document.querySelector('.nt-coach button')?.click()}")
        await page.evaluate("()=>document.querySelector('[data-dp-drive]').click()")
        st = await drive_until(page, lambda s: any('Letter' in t for t in s['tray']))
        coach = st['coach']
        if shots: await page.screenshot(path=f'{SHOTS}/tf-first-letter-tray.png')
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.evaluate("()=>[...document.querySelectorAll('[data-rv-item]')].find(b=>/Letter/.test(b.textContent))?.click()"); await page.wait_for_timeout(300)
        st2 = await page.evaluate(ST)
        if shots: await page.screenshot(path=f'{SHOTS}/tf-first-letter.png')
        print('new game: month', st['month'], '| tray', st['tray'], '| letter', st2['letter'], '| guide', coach)
        ok &= bool(st2['letter']) and 'Rosa' in st2['letter']['from'] and st2['letter']['text'].startswith('It worked')
        await page.evaluate("()=>document.querySelector('[data-tf-thanks]').click()"); await page.wait_for_timeout(300)
        st3 = await page.evaluate(ST); print('  after thanks: tray', st3['tray'], '| letter open', bool(st3['letter']), '| console', logs or 'clean')
        ok &= not st3['letter'] and not any('Letter' in t for t in st3['tray']) and not logs
        await page.close()
        # 2. mid-game town
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves['tf'])))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200); await page.evaluate(CLOSE)
        st = await drive_until(page, lambda s: bool(s['tf'] and s['tf']['letters']))
        await page.evaluate("()=>document.querySelector('[data-rv-play]').click()")
        await page.evaluate("()=>[...document.querySelectorAll('[data-rv-item]')].find(b=>/[Ll]etter/.test(b.textContent))?.click()"); await page.wait_for_timeout(300)
        st2 = await page.evaluate(ST); focus = await page.evaluate("()=>!!document.activeElement?.closest('.rv-letter')")
        if shots: await page.screenshot(path=f'{SHOTS}/tf-trouble-letter.png')
        print('mid-game: first letter', st['tf']['letters'], '| card', st2['letter'], '| focus in card', focus)
        ok &= bool(st2['letter']) and any('Fix it' in a for a in st2['letter']['acts']) and focus
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        esc = await page.evaluate("()=>!document.querySelector('.rv-letter')")
        await page.evaluate("()=>[...document.querySelectorAll('[data-rv-item]')].find(b=>/[Ll]etter/.test(b.textContent))?.click()"); await page.wait_for_timeout(200)
        await page.evaluate("()=>document.querySelector('[data-tf-act]')?.click()"); await page.wait_for_timeout(500)
        fix = await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent")
        await page.evaluate(CLOSE)
        print('  Escape closes', esc, '| Fix it opens', fix)
        ok &= esc and bool(fix)
        await page.evaluate("()=>document.querySelector('[data-rv-play]').click()")
        st = await drive_until(page, lambda s: len(s['tf']['letters']) >= 2, 160)
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()"); await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('[data-dp-room=people]').click()"); await page.wait_for_timeout(300)
        card = await page.evaluate("()=>document.querySelector('.tf-card')?.innerText")
        if shots:
            await page.evaluate("()=>document.querySelector('.tf-card').scrollIntoView({block:'center'})"); await page.wait_for_timeout(200)
            await page.screenshot(path=f'{SHOTS}/tf-neighbors-card.png')
        print('  letters so far', [(l['who'], l['kind']) for l in st['tf']['letters']], '| Neighbors card:', (card or '').replace('\n', ' / ')[:300], '| console', logs or 'clean')
        ok &= bool(card) and 'Neighbors' in card and not logs
        await page.close()
        # 3. older save: quiet for three months
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves['tfold'])))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200); await page.evaluate(CLOSE)
        m0 = (await page.evaluate(ST))['month']
        st = await drive_until(page, lambda s: s['month'] >= m0 + 2, 120)
        early = len(st['tf']['letters']) if st['tf'] else None
        st = await drive_until(page, lambda s: bool(s['tf'] and s['tf']['letters']), 160)
        print('older save: loaded at month', m0, '| quiet until', st['tf']['quiet'], '| letters 2 months later', early, '| first letter at month', st['month'], st['tf']['letters'][:1], '| console', logs or 'clean')
        ok &= early == 0 and st['tf']['letters'] and st['month'] >= st['tf']['quiet'] and not logs
        await b.close()
    print('townsfolk', 'ok' if ok else 'FAIL')
asyncio.run(main())
