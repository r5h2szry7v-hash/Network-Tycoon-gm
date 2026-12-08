"""Older-save test. Plays older Network Tycoon pages from git history (new game, a build, ~14 months with
their own Next-month button) to make real saves, then loads each save into the road + Depot build and checks
that it opens on the road, drives a month, opens the Depot and every room, and logs no errors.
usage: python3 oldsave_test.py [sha ...]   (old pages are copied into the build under /oldtycoon/<sha>/)"""
import asyncio, sys, json, os, subprocess
from common import *
# The repo (for git history) and the built site folder the server serves (run_all.sh sets both).
REPO = os.environ.get('QA_REPO', '.'); PUB = os.environ.get('QA_SITE_DIR', 'dist')
KEY = 'network-tycoon-prototype-v2'
# (commit, date, what changed) — oldest available first; 9a3c78d is what main serves today
VERSIONS = [('9c65f90', '11-14', 'oldest in history'), ('2266a00', '11-16', 'loan balances'), ('8b4921e', '11-25', 'Story pacing'),
            ('52b0d24', '12-01', 'late-story unblock'), ('9a3c78d', '12-02', 'Speed Waves, live today')]
PICK = sys.argv[1:] or [v[0] for v in VERSIONS]
MODAL = """()=>{const m=document.getElementById('modal');if(!m||m.classList.contains('hidden'))return null;const t=document.getElementById('modal-title')?.textContent;
const c=document.querySelector('#modal .year-plan-choice,[data-year-plan],#modal-choices .decision-button:not([disabled])');if(c){c.click();return t+' -> choice'}
document.getElementById('modal-close')?.click();return t}"""
OLD_ST = "()=>{const s=JSON.parse(localStorage.getItem('%s')||'null');return s&&{month:s.month,cash:Math.round(s.cash),exp:s.experience,chapter:s.storyCampaign?.chapter,online:s.districts.filter(d=>d.status!=='unserved').length,yrp:s.yearReviewPending,keys:Object.keys(s).length}}" % KEY

async def make_save(ctx, sha, scenario):
    os.makedirs(f'{PUB}/oldtycoon/{sha}', exist_ok=True)
    with open(f'{PUB}/oldtycoon/{sha}/index.html', 'w') as f:
        f.write(subprocess.run(['git', '-C', REPO, 'show', f'{sha}:index.html'], capture_output=True, text=True).stdout)
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.goto(f'{BASE}/oldtycoon/{sha}/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>localStorage.removeItem('%s')" % KEY)
    js = lambda sel: page.evaluate("s=>document.querySelector(s)?.click()", sel)
    await js('#welcome-tour button'); await js('#home-new'); await page.wait_for_timeout(400)
    await js('[data-mode=balanced]')
    if not await page.evaluate("s=>!!document.querySelector(`[data-scenario=${s}]`)", scenario): await page.close(); return None, None
    await js(f'[data-scenario={scenario}]'); await js('#start-game'); await page.wait_for_timeout(1500)
    for _ in range(6):
        if not await page.evaluate(MODAL): break
        await page.wait_for_timeout(300)
    # a build: tap the first open neighborhood, then the old screen's build/plan button and the planner's confirm
    await page.evaluate("()=>{const t=document.querySelector('#city-map .district-tile[data-id]');t?.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); await page.wait_for_timeout(500)
    await page.evaluate("()=>document.querySelector('[data-tech=coax],[data-technology=coax]')?.click()")
    await page.evaluate("()=>{const b=document.getElementById('build-btn');if(b&&!b.disabled)b.click()}"); await page.wait_for_timeout(700)
    for _ in range(5):
        hit = await page.evaluate("()=>{if(document.getElementById('modal').classList.contains('hidden'))return null;const bs=[...document.querySelectorAll('#modal button')].filter(b=>!b.disabled&&b.id!=='modal-close'&&b.offsetParent);const b=bs.find(b=>/Quick Build|Confirm|Use cash|Start|Return|Continue|Back to/i.test(b.textContent));if(b){const t=b.textContent.trim().slice(0,30);b.click();return t}return null}")
        if not hit: break
        await page.wait_for_timeout(600)
    for _ in range(4):
        if not await page.evaluate(MODAL): break
        await page.wait_for_timeout(300)
    for i in range(90):
        st = await page.evaluate(OLD_ST)
        if st and st['month'] >= 14: break
        if await page.evaluate(MODAL): await page.wait_for_timeout(250); continue
        await page.evaluate("()=>{const b=document.getElementById('next-month');if(b&&!b.disabled)b.click()}"); await page.wait_for_timeout(450)
    for _ in range(6):
        if not await page.evaluate(MODAL): break
        await page.wait_for_timeout(250)
    st = await page.evaluate(OLD_ST); save = await page.evaluate("()=>localStorage.getItem('%s')" % KEY)
    await page.close()
    return save, {'old': st, 'old_errors': [l for l in logs if 'PAGEERROR' in l][:2]}

NEW_ST = "()=>{const s=JSON.parse(localStorage.getItem('%s'));const r=document.getElementById('route-view');return {month:s.month,cash:Math.round(s.cash),screen:r?.querySelector('.rv-frame')?.dataset.screen,shell:document.body.classList.contains('nt-shell-on'),date:r?.querySelector('[data-rv-date]')?.textContent,tray:r?[...r.querySelectorAll('.rv-chip strong')].map(e=>e.textContent):[],fork:!!document.querySelector('.rv-fork'),modal:document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent,hist:s.history.length}}" % KEY

async def load_in_new(ctx, sha, save):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.clear();localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(save)))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.getElementById('resume-game')?.click()"); await page.wait_for_timeout(1500)
    await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
    st0 = await page.evaluate(NEW_ST)
    await page.screenshot(path=f'{SHOTS}/old-{sha}-road.png')
    month0 = st0['month']; st = st0
    for i in range(60):
        await page.wait_for_timeout(400); st = await page.evaluate(NEW_ST)
        if st['modal']: await page.evaluate(MODAL); continue
        if st['fork']: await page.evaluate("()=>document.querySelector('[data-rv-road=growth]')?.click()"); continue
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        if st['month'] > month0: break
    drove = st['month'] > month0
    for _ in range(4):
        await page.wait_for_timeout(300); st2 = await page.evaluate(NEW_ST)
        if not st2['modal']: break
        await page.evaluate(MODAL)
    await page.click('[data-rv-depot]'); await page.wait_for_timeout(700)
    rooms = []
    for t in ['build', 'crew', 'money']:
        await page.evaluate("()=>document.querySelector('.nt-coach button')?.click()")
        await page.click(f'[data-dp-tab={t}]'); await page.wait_for_timeout(300)
        rooms.append(await page.evaluate("t=>document.querySelector(`#dpj-panel-${t} h3`)?.textContent?.trim()", t))
    await page.click('[data-dp-journal]'); await page.wait_for_timeout(300)
    rooms.append(await page.evaluate("()=>document.querySelector('#jn-title')?.textContent?.trim()"))
    await page.keyboard.press('Escape')
    await page.screenshot(path=f'{SHOTS}/old-{sha}-depot.png')
    await page.close()
    return {'opened': {k: st0[k] for k in ('month', 'screen', 'shell', 'date', 'tray', 'modal')}, 'drove_a_month': drove, 'month_after': st['month'], 'rooms': rooms, 'errors': logs[:4]}

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        await use_mock_firebase(ctx) if os.path.isdir(MOCK) else None
        ok = True
        for sha, date, note in VERSIONS:
            if sha not in PICK: continue
            for scenario in ['classic', 'chapters']:
                save, info = await make_save(ctx, sha, scenario)
                if save is None: continue
                res = await load_in_new(ctx, sha + '-' + scenario, save)
                good = res['opened']['shell'] and res['opened']['screen'] == 'road' and res['drove_a_month'] and all(res['rooms']) and not res['errors']
                ok &= bool(good)
                print(f"{'PASS' if good else 'FAIL'} {sha} ({date}, {note}) {scenario}: old {info['old']} -> new {res}" + (f" | old page errors {info['old_errors']}" if info['old_errors'] else ''), flush=True)
        print('oldsaves', 'all pass' if ok else 'FAILURES above')
        await b.close()
asyncio.run(main())
