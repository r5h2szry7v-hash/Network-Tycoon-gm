"""Plays Network Tycoon in dark (or light) mode and checks text contrast in every overlay that appears:
road cards, tray items, letters, tips, toasts, the Home menu, Depot rooms and sheets, the recap, the pop-up window.
An overlay is any visible element with fixed, sticky or absolute position, a z-index of 5 or more (or role=dialog)
and some text; nested overlays are checked inside their outermost one.
For each save it drives a few months (polling as it goes), opens every tray item, every Depot room, a few
neighborhood sheets, the Home menu, letters and the recap.
usage: python3 live_popup_sweep.py dark|light [--shots] [--months N] [--only big,pressure,herald,outage,story]
Prints each failing line once, grouped by overlay, and a "live pop-up contrast" summary."""
import asyncio, sys, json, re
from common import *
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from pixel_contrast import pixel_contrast
saves = json.load(open('saves.json'))
story = open('story_save.json').read()
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
MODE = sys.argv[1] if len(sys.argv) > 1 else 'dark'; SHOT = '--shots' in sys.argv
MONTHS = int(sys.argv[sys.argv.index('--months') + 1]) if '--months' in sys.argv else 2
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
CONTRAST = re.search(r'CONTRAST = r"""(.*?)"""', open('contrast_sweep.py').read(), re.S).group(1)
OVERLAYS = r"""()=>{const roots=[];
for(const e of document.querySelectorAll('body *')){const s=getComputedStyle(e);
 if(!(/fixed|sticky|absolute/.test(s.position)&&(+s.zIndex>=5||e.getAttribute('role')==='dialog'))&&e.getAttribute('role')!=='dialog')continue;
 const r=e.getBoundingClientRect();if(r.width*r.height<2500||r.bottom<0||r.top>innerHeight||s.visibility==='hidden'||s.display==='none'||+s.opacity<.3||e.closest('.hidden,[hidden]'))continue;
 if(!e.innerText||!e.innerText.trim())continue;
 if(roots.some(x=>x.contains(e)))continue;for(let i=roots.length-1;i>=0;i--)if(e.contains(roots[i]))roots.splice(i,1);roots.push(e)}
return roots.map((e,i)=>{e.setAttribute('data-sweep',i);return {k:i,name:e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.classList.length?'.'+[...e.classList].slice(0,2).join('.'):'')}})}"""
CLOSE = "()=>{for(let i=0;i<4;i++){if(document.getElementById('modal').classList.contains('hidden'))break;document.getElementById('modal-close').click()}}"
found = {}; shots_taken = set(); seen = {}


async def check(page, where):
    roots = await page.evaluate(OVERLAYS)
    for r in roots:
        seen.setdefault(r['name'], where)
        lines = await page.evaluate(CONTRAST, f'[data-sweep="{r["k"]}"]')
        shot = f'{SHOTS}/live-{MODE}-{re.sub(r"[^a-z0-9]+", "-", where)}.png' if SHOT else None
        lines += ['px ' + x for x in await pixel_contrast(page, f'[data-sweep="{r["k"]}"]', shot)]
        for l in lines:
            key = (r['name'], re.sub(r'^[\d.]+ ', '', l))
            if key not in found:
                found[key] = (l, where)
    await page.evaluate("()=>document.querySelectorAll('[data-sweep]').forEach(e=>e.removeAttribute('data-sweep'))")


async def tap_all(page, sel, where, after=CLOSE, limit=8):
    n = await page.evaluate("s=>document.querySelectorAll(s).length", sel)
    for i in range(min(n, limit)):
        ok = await page.evaluate("([s,i])=>{const e=document.querySelectorAll(s)[i];if(!e||!e.offsetParent)return false;e.click();return true}", [sel, i])
        if not ok: continue
        await page.wait_for_timeout(450); await check(page, f'{where} {i}')
        if after: await page.evaluate(after); await page.wait_for_timeout(200)


async def play(ctx, name, save):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}));localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(save), json.dumps(PREF), json.dumps(json.dumps({'darkMode': MODE == 'dark'}))))
    await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1300)
    await check(page, f'{name} home')
    await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1300)
    await check(page, f'{name} resume'); await page.evaluate(CLOSE)
    start = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month")
    for t in range(400):
        await page.wait_for_timeout(300)
        if t % 5 == 0: await check(page, f'{name} drive')
        await page.evaluate(CLOSE)
        await page.evaluate("()=>{document.querySelector('.rv-fork [data-rv-road]')?.click();document.querySelector('.nt-coach button')?.click()}")
        if await page.evaluate("()=>!!document.querySelector('[data-jd-drive]')"):  # Journey stop: check it, then drive on
            await check(page, f'{name} stop'); await page.evaluate("()=>document.querySelector('[data-jd-drive]')?.click()")
        m = await page.evaluate("()=>JSON.parse(localStorage.getItem('network-tycoon-prototype-v2')).month")
        if m >= start + MONTHS: break
        if t % 12 == 6:  # open the tray and each item, and letters
            await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Pause')b.click()}")
            await page.evaluate("()=>document.querySelector('[data-rv-tray]')?.click()"); await page.wait_for_timeout(350); await check(page, f'{name} tray')
            await tap_all(page, '[data-rv-item]', f'{name} tray item', after="()=>{document.querySelector('[data-rv-card-close]')?.click()}", limit=4)
            await tap_all(page, '[data-tf-read]', f'{name} letter', after="()=>{document.querySelector('[data-tf-close]')?.click()}", limit=2)
        await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Drive')b.click()}")
    # Depot: rooms, sheets, needs, home menu, story, recap
    await page.evaluate("()=>{const b=document.querySelector('[data-rv-play]');if(b&&b.getAttribute('aria-label')==='Pause')b.click()}")
    await page.evaluate("()=>document.querySelector('[data-rv-depot]')?.click()"); await page.wait_for_timeout(700); await check(page, f'{name} depot')
    await tap_all(page, '[data-dp-tab]', f'{name} tab')
    await tap_all(page, '[data-dp-journal]', f'{name} journal', after="()=>document.querySelector('[data-jn-close]')?.click()")
    await tap_all(page, '[data-dp-need]', f'{name} need', after="()=>{document.querySelector('[data-dp-close]')?.click();" + CLOSE[5:-1] + "}", limit=4)
    await page.evaluate("()=>document.querySelector('[data-dp-home]')?.click()"); await page.wait_for_timeout(350); await check(page, f'{name} home menu')
    await page.evaluate("()=>document.querySelector('[data-dp-home]')?.click()"); await page.wait_for_timeout(200)
    await page.evaluate("()=>document.querySelector('[data-dp-story]')?.click()"); await page.wait_for_timeout(400); await check(page, f'{name} story'); await page.evaluate(CLOSE)
    await page.evaluate("()=>{document.querySelector('[data-dp-home]')?.click()}"); await page.wait_for_timeout(250)
    await page.evaluate("()=>{const b=[...document.querySelectorAll('[data-dp-go]')].find(b=>/recap/i.test(b.textContent));b?.click()}"); await page.wait_for_timeout(900); await check(page, f'{name} recap')
    await page.close()
    return logs


async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); logs_all = []
        runs = [(k, saves[k]) for k in saves] + [('story', story)]
        for name, save in runs:
            if ONLY and name not in ONLY: continue
            n0 = len(found); logs = await play(ctx, name, save); logs_all += logs
            print(f'save {name}: {len(found) - n0} new low-contrast lines', flush=True)
        by = {}
        for (root, line), (full, where) in found.items(): by.setdefault(root, []).append((full, where))
        for root, items in sorted(by.items()):
            print(f'overlay {root}: {len(items)}')
            for full, where in sorted(items)[:int(__import__('os').environ.get('SHOWN', '14'))]: print(f'   {full}  <{where}>')
        print('overlays checked:', '; '.join(f'{k} <{v}>' for k, v in sorted(seen.items())))
        print('console', logs_all[:5] or 'clean')
        print(f'live pop-up contrast {MODE}: {len(found)} low-contrast lines in {len(by)} overlays')
        await b.close()
asyncio.run(main())
