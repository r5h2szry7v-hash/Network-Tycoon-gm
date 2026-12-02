# Network Tycoon Phase 0 clock in a phone browser: weekly ticks (4 per month, month result unchanged),
# Standard pace about 6 s a month, season arrival, and the Year in Review card with its plan choice.
# Usage: python3 tycoon_clock.py <base url> <saves.json> [width height]
import asyncio, sys, json, time
sys.path.insert(0, '/home/claude/tools')
from common import *
base, saves = sys.argv[1], json.load(open(sys.argv[2]))
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (390, 844)
KEY = 'network-tycoon-prototype-v2'
tag = '' if W == 390 else f'-{W}'

async def open_save(ctx, name):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-pace','standard')}" % (json.dumps(KEY), json.dumps(saves[name])))
    await page.goto(base + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1500)
    return page, logs

async def hush(page):  # close companion bubbles so the screenshots show the map
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")

STATE = """()=>({month:JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month,
  weeks:[...document.querySelectorAll('#time-weeks i.on')].length, weekLabel:document.getElementById('time-weeks')?.getAttribute('aria-label'),
  cash:document.getElementById('cash-value').textContent, subs:document.getElementById('subs-value').textContent,
  pops:document.querySelectorAll('#city-map .week-pop').length, crews:document.querySelectorAll('#city-map .week-crew').length,
  state:document.getElementById('time-state').textContent, modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent})"""

async def weekly(ctx):
    page, logs = await open_save(ctx, 'midyear'); await hush(page)
    m0 = await page.evaluate(STATE); print('start', m0)
    await page.evaluate("()=>document.getElementById('time-play').click()")
    t0 = time.time(); seen = []
    for i in range(1, 9):
        await page.wait_for_timeout(1750 if i > 1 else 1850)
        await hush(page)
        st = await page.evaluate(STATE); st['t'] = round(time.time() - t0, 1); seen.append(st); print(' ', st)
        await page.screenshot(path=f'{SHOTS}/clock{tag}-week-{i}.png')
    await page.evaluate("()=>document.getElementById('time-play').click()")
    months = [s['month'] for s in seen]
    print('months advanced', months[0], '->', months[-1], 'over', seen[-1]['t'], 's', '| console', logs or 'clean')
    await page.close()

async def same_result(ctx):
    # One month by weekly ticks vs one month by "+1 mo": identical saved state.
    page, logs = await open_save(ctx, 'midyear'); await hush(page)
    await page.evaluate("()=>document.getElementById('next-month').click()"); await page.wait_for_timeout(2400)  # +1 mo plays 4 quick weeks (~1.8 s)
    a = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {month:s.month,cash:s.cash,subs:s.districts.map(d=>d.subscribers),seed:s.seed}}")
    await page.close()
    page, logs2 = await open_save(ctx, 'midyear'); await hush(page)
    await page.evaluate("()=>document.getElementById('time-play').click()")
    for _ in range(40):
        await page.wait_for_timeout(250)
        m = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month")
        if m > 7: break
    await page.evaluate("()=>document.getElementById('time-play').click()")
    b = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {month:s.month,cash:s.cash,subs:s.districts.map(d=>d.subscribers),seed:s.seed}}")
    print('manual month', a['month'], a['cash'], sum(a['subs']), '| weekly month', b['month'], b['cash'], sum(b['subs']), '| identical:', a == b, '| console', (logs + logs2) or 'clean')
    await page.close()

async def year_review(ctx):
    page, logs = await open_save(ctx, 'yearend'); await hush(page)
    await page.evaluate("()=>document.getElementById('time-play').click()")
    title = None; trail = []
    for _ in range(120):
        await page.wait_for_timeout(250)
        st = await page.evaluate(STATE)
        if st['modal']:
            if 'Year' in st['modal']: title = st['modal']; break
            trail.append(st['modal'])
            await page.evaluate("()=>{const c=document.querySelector('#modal-choices .decision-button,#modal-content .decision-button');if(c)c.click();else document.getElementById('modal-close').click()}"); await page.wait_for_timeout(600)
            await page.evaluate("()=>{if(!document.getElementById('modal').classList.contains('hidden')&&!/Year/.test(document.getElementById('modal-title').textContent))document.getElementById('modal-close').click()}"); await page.wait_for_timeout(300)
        elif 'PAUSED' in st['state']:
            await page.evaluate("()=>document.getElementById('time-play').click()")
    print('popups on the way', trail)
    print('debug', await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {pd:s.pendingDecision&&s.pendingDecision.type,rec:!!s.pendingRecruitmentOffer,inf:!!s.pendingInfrastructureUpgradeOffer,fb:document.getElementById('time-feedback').textContent,dis:document.getElementById('time-play').disabled,modal:!document.getElementById('modal').classList.contains('hidden')}}"))
    await page.wait_for_timeout(700)
    await page.screenshot(path=f'{SHOTS}/clock{tag}-year-review.png')
    await page.evaluate("()=>document.getElementById('modal-scroll').scrollTop=9999"); await page.wait_for_timeout(300)
    await page.screenshot(path=f'{SHOTS}/clock{tag}-year-review-plan.png')
    print('review title', title, '| month', st['month'], '| state', st['state'])
    await page.evaluate("()=>document.querySelector('[data-year-plan=growth]').click()"); await page.wait_for_timeout(900)
    saved = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {plan:s.yearPlan,done:s.yearReviewsDone,pending:s.yearReviewPending}}")
    ev = await page.evaluate("()=>(window.dataLayer||[]).filter(e=>e.event==='year_plan').map(e=>({year:e.nt_year,plan:e.nt_plan,month:e.nt_month}))")
    print('after choice', saved, '| events', ev, '| modal open', await page.evaluate("()=>!document.getElementById('modal').classList.contains('hidden')"))
    await page.screenshot(path=f'{SHOTS}/clock{tag}-year-chosen.png')
    # Season banner on the first month of the new year (spring)
    await page.evaluate("()=>document.getElementById('time-play').click()")
    for _ in range(60):
        await page.wait_for_timeout(250)
        if await page.evaluate("()=>!!document.querySelector('.season-arrival')"): break
        if await page.evaluate("()=>!document.getElementById('modal').classList.contains('hidden')"):
            await page.evaluate("()=>document.getElementById('modal-close').click()"); await page.wait_for_timeout(200)
            await page.evaluate("()=>document.getElementById('time-play').click()")
    await page.wait_for_timeout(300); await hush(page)
    await page.screenshot(path=f'{SHOTS}/clock{tag}-spring.png')
    print('season banner', await page.evaluate("()=>document.querySelector('.season-arrival')?.innerText.replace(/\\n/g,' ')"), '| console', logs or 'clean')
    await page.close()

async def old_save(ctx):
    # A save made before this update (month 30, no review fields) loads with no backward review.
    page, logs = await open_save(ctx, 'casual')
    st = await page.evaluate("()=>({toast:document.getElementById('toast').textContent,modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,done:JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).yearReviewsDone})")
    print('old save', st, '| console', logs or 'clean'); await page.close()

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        if W != 390:
            await ctx.close(); ctx = await b.new_context(viewport={'width': W, 'height': H}, service_workers='block')
            await ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in EXTERNAL) else r.continue_())
        await weekly(ctx); await same_result(ctx); await year_review(ctx); await old_save(ctx)
        await b.close()
asyncio.run(main())
