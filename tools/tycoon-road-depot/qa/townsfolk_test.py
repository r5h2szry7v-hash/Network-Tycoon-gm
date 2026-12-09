"""Townsfolk: named neighbors, their letters and life stages.
1. New Story game: build the first neighborhood; when it comes online Rosa's thanks comes as a stop on the road.
2. Mid-game town ('tf'): a trouble letter comes as a stop with a Fix-it choice; focus is in the scene, Escape closes
   it; the Neighbors card in the Journal lists who you've met. (Journey Phase 6: letters are stops, not tray items.)
3. A save from before townsfolk ('tfold') stays quiet for the first months after load.
usage: python3 townsfolk_test.py [--shots]"""
import asyncio, sys, json
from common import *
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'
ST = "()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')||'null');const r=document.getElementById('route-view');return {month:s?.month,tf:s?.townsfolk?{letters:s.townsfolk.letters,quiet:s.townsfolk.quietUntil,stages:Object.fromEntries(Object.entries(s.townsfolk.people).map(([k,v])=>[k,v.stage]))}:null,tray:r?[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent):[],letter:document.querySelector('.rv-letter')?{from:document.querySelector('.rv-letter strong').textContent,text:document.querySelector('.rv-letter-text').textContent,acts:[...document.querySelectorAll('.rv-letter .rv-card-acts button')].map(b=>b.textContent)}:null,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,coach:document.querySelector('.nt-coach p')?.textContent}}"
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}"

# The open stop scene (Journey): its title, words and choices.
SCENE = "()=>{const e=document.querySelector('.jd-scene');return e?{title:document.getElementById('jd-scene-title')?.textContent,text:e.innerText,choices:[...e.querySelectorAll('[data-jd-choice]')].map(b=>b.textContent),focus:e.contains(document.activeElement)}:null}"
DRIVE_ON = "()=>document.querySelector('[data-jd-drive]')?.click()"

# Drives until cond(state) holds; a stop scene that pull_over(scene) does not want is driven past.
async def drive_until(page, cond, limit=120, pull_over=None):
    st = None
    for i in range(limit):
        await page.wait_for_timeout(300); st = await page.evaluate(ST); st['scene'] = await page.evaluate(SCENE)
        if st['scene'] and pull_over and pull_over(st['scene']): return st
        if st['scene']: await page.evaluate(DRIVE_ON); continue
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
        await page.click('#home-new'); await page.wait_for_timeout(400); await page.click('[data-mode=casual]'); [await page.click('#setup-next') for _ in range(3)]; await page.click('#start-game'); await page.wait_for_timeout(1500)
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
        rosa = lambda sc: 'Rosa' in sc['text'] and 'It worked' in sc['text']
        st = await drive_until(page, lambda s: False, 200, rosa)
        if shots: await page.screenshot(path=f'{SHOTS}/tf-first-letter.png')
        letter = next((l for l in (st['tf'] or {}).get('letters', []) if l['who'] == 'rosa'), None)
        print('new game: month', st['month'], '| scene', st['scene'] and st['scene']['title'], '| letter', letter and letter['kind'])
        ok &= bool(st['scene']) and rosa(st['scene']) and bool(letter)
        await page.evaluate("()=>document.querySelector('[data-jd-choice]:not([disabled])')?.click()"); await page.wait_for_timeout(600)
        st3 = await page.evaluate(ST); print('  after the choice: scene open', bool(await page.evaluate(SCENE)), '| console', logs or 'clean')
        ok &= not await page.evaluate(SCENE) and not logs
        await page.close()
        # 2. mid-game town
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves['tf'])))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200); await page.evaluate(CLOSE)
        fixit = lambda sc: any('Fix it' in c for c in sc['choices'])
        st = await drive_until(page, lambda s: False, 200, fixit)
        if shots: await page.screenshot(path=f'{SHOTS}/tf-trouble-letter.png')
        print('mid-game: letters', st['tf'] and st['tf']['letters'], '| stop', st['scene'] and st['scene']['title'], '| choices', st['scene'] and st['scene']['choices'], '| focus in scene', st['scene'] and st['scene']['focus'])
        ok &= bool(st['scene']) and fixit(st['scene']) and st['scene']['focus']
        await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
        esc = not await page.evaluate(SCENE)
        print('  Escape closes', esc)
        ok &= esc
        st = await drive_until(page, lambda s: len(s['tf']['letters']) >= 2, 160)
        await page.evaluate("()=>document.querySelector('[data-rv-depot]').click()"); await page.wait_for_timeout(500)
        await page.evaluate("()=>document.querySelector('[data-dp-journal]').click()"); await page.wait_for_timeout(300)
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
