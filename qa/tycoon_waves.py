# Speed Waves in a phone browser: wave card on arrival, Tune-Up from the card, map meters, the
# "📶 N neighborhoods want more speed" pill, the neighborhood panel meter + Tune-Up, the Next Moves item,
# and the heads-up for a save made before Speed Waves. Saves: analysis/tycoon_clock_saves.mjs (wavesaves.json).
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
base, saves = sys.argv[1], json.load(open(sys.argv[2]))
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (390, 844)
tag = '' if W == 390 else f'-{W}'
KEY = 'network-tycoon-prototype-v2'
async def open_save(ctx, name):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(saves[name])))
    await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1300)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    return page, logs
SAVED = "k=>{const s=JSON.parse(localStorage.getItem(k));return {month:s.month,cash:Math.round(s.cash),wishes:s.districts.filter(d=>d.speedWish>0).map(d=>d.id+':'+d.speedWish)}}"
async def shot(page, name): await page.screenshot(path=f'{SHOTS}/waves{tag}-{name}.png')
async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        if W != 390:
            await ctx.close(); ctx = await b.new_context(viewport={'width': W, 'height': H}, service_workers='block')
            await ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in EXTERNAL) else r.continue_())
        # 1. Wave arrives
        page, logs = await open_save(ctx, 'wavenext')
        await page.evaluate("()=>document.getElementById('next-month').click()"); await page.wait_for_timeout(2600)
        queued = []
        for _ in range(4):
            title = await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent")
            if not title or 'Wave' in title: break
            queued.append(title); await page.evaluate("()=>document.getElementById('modal-close').click()"); await page.wait_for_timeout(700)
        print('popups before the wave card:', queued)
        rows = await page.evaluate("()=>[...document.querySelectorAll('[data-speed-row]')].map(r=>r.innerText.split('\\n')[1]+' | '+r.querySelector('[data-tuneup]').textContent)")
        print('wave card:', title, '| rows', rows); await shot(page, 'card')
        await page.evaluate("()=>document.getElementById('modal-scroll').scrollTop=9999"); await page.wait_for_timeout(300); await shot(page, 'card-bottom')
        before = await page.evaluate(SAVED, KEY)
        await page.evaluate("()=>document.querySelector('[data-tuneup]').click()"); await page.wait_for_timeout(700)
        after = await page.evaluate(SAVED, KEY)
        print('tune-up from card: cash', before['cash'], '->', after['cash'], '| wishes', before['wishes'], '->', after['wishes'], '| desk still open:', await page.evaluate("()=>document.getElementById('modal-title').textContent"))
        await page.evaluate("()=>document.querySelector('[data-speed-wait]').click()"); await page.wait_for_timeout(600)
        pill = await page.evaluate("()=>{const p=document.getElementById('speed-alert');return p&&!p.classList.contains('hidden')?p.innerText.replace(/\\n/g,' '):null}")
        badges = await page.evaluate("()=>[...document.querySelectorAll('#city-map .district-map-badge.speed')].map(b=>b.getAttribute('aria-label'))")
        print('pill:', pill, '| map meters:', badges)
        await page.evaluate("()=>document.getElementById('speed-alert').scrollIntoView({block:'start'})"); await page.wait_for_timeout(300); await shot(page, 'map')
        print('console', logs or 'clean'); await page.close()
        # 2. Wave in progress: meter in the panel, Tune-Up there, Next Moves item
        page, logs = await open_save(ctx, 'midwave')
        await page.evaluate("()=>{const b=document.querySelector('#city-map .district-map-badge.speed');b.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); await page.wait_for_timeout(700)
        panel = await page.evaluate("()=>{const w=document.getElementById('speed-wish');return w&&!w.classList.contains('hidden')?{name:document.getElementById('district-name').textContent,label:w.querySelector('[data-speed-label]').textContent,btn:document.getElementById('tuneup-btn').textContent,big:!document.getElementById('bigupgrade-btn').classList.contains('hidden')}:null}")
        print('panel:', panel)
        await page.evaluate("()=>document.getElementById('speed-wish').scrollIntoView({block:'center'})"); await page.wait_for_timeout(300); await shot(page, 'panel')
        before = await page.evaluate(SAVED, KEY)
        await page.evaluate("()=>document.getElementById('tuneup-btn').click()"); await page.wait_for_timeout(700)
        after = await page.evaluate(SAVED, KEY)
        print('panel tune-up: cash', before['cash'], '->', after['cash'], '| wishes', before['wishes'], '->', after['wishes'], '| meter hidden now:', await page.evaluate("()=>document.getElementById('speed-wish').classList.contains('hidden')"))
        await page.evaluate("()=>{document.getElementById('mobile-district-close')?.click();const b=[...document.querySelectorAll('[data-mobile-view-button]')].find(x=>x.dataset.mobileViewButton==='board');b&&b.click()}"); await page.wait_for_timeout(600)
        q = await page.evaluate("()=>{const b=[...document.querySelectorAll('#action-queue [data-queue-action]')].find(x=>x.dataset.queueAction==='speed');return b?b.innerText.replace(/\\n/g,' · '):null}")
        print('Next Moves item:', q)
        await page.evaluate("()=>[...document.querySelectorAll('#action-queue [data-queue-action]')].find(x=>x.dataset.queueAction==='speed')?.scrollIntoView({block:'center'})"); await page.wait_for_timeout(300); await shot(page, 'queue')
        await page.evaluate("()=>[...document.querySelectorAll('#action-queue [data-queue-action]')].find(x=>x.dataset.queueAction==='speed').click()"); await page.wait_for_timeout(700)
        print('queue opens:', await page.evaluate("()=>document.getElementById('modal-title').textContent")); await shot(page, 'desk')
        print('console', logs or 'clean'); await page.close()
        # 3. A save from before Speed Waves: heads-up a month later, wave 3 months after load
        page, logs = await open_save(ctx, 'oldsave')
        print('old save on load:', await page.evaluate(SAVED, KEY))
        await page.evaluate("()=>document.getElementById('next-month').click()"); await page.wait_for_timeout(2600)
        await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}"); await page.wait_for_timeout(500)
        print('heads-up toast:', await page.evaluate("()=>document.getElementById('toast').textContent")); await shot(page, 'herald')
        for _ in range(2):
            await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden'))document.getElementById('modal-close').click()}"); await page.wait_for_timeout(300)
            await page.evaluate("()=>document.getElementById('next-month').click()"); await page.wait_for_timeout(2600)
        print('3 months after load:', await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent"), await page.evaluate(SAVED, KEY)['month'] if False else '')
        print('console', logs or 'clean'); await page.close()
        await b.close()
asyncio.run(main())
