# Phase 5 checks in a phone browser: the bridge (loop-the-loop and fuse crossings), buttons and gates, the
# new-idea cards, the bridge in the Parts Store, optional badges, master and Endless workshop names, a
# generation-5 save, light and dark screenshots. Usage: python3 bridges_gates_test.py <base url> <tinker html>
import asyncio, sys, json, os, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
HERE = os.path.dirname(os.path.abspath(__file__))
base, html = sys.argv[1:3]
SHOW = [81, 83, 91, 93, 120, 201]
LEVELS = sorted(set(SHOW + [85, 88, 92, 94, 95, 97, 100]))
P = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'tinker_puzzle.js'), html, *map(str, LEVELS)]))
fails = []
def check(name, ok, detail=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f' | {detail}' if detail else ''))
    if not ok: fails.append(name)
SAVE = "()=>JSON.parse(localStorage.getItem('tinkerFactory'))"
SEEN = ['star', 'splitter', 'twoBulbs', 'gear', 'fuseFirst', 'bolted', 'tunnel', 'bridge', 'gate']
def own_layout(p, drop=()):
    fixed = {x['index'] for x in p.get('fixedParts') or []}
    return {str(x['index']): {'type': x['type'], 'rotation': x['rotation']} for x in p['solution'] if x['index'] not in fixed and x['index'] not in drop}
def save_at(level, **extra):
    s = {'schemaVersion': 9, 'puzzleGenerationVersion': 8, 'levelIndex': level - 1, 'solved': list(range(level - 1)), 'layouts': {}, 'hintCredits': 0, 'bolts': 40,
         'workshopRewardsClaimed': list(range(1, (level - 1) // 10 + 1)), 'seenMechanics': SEEN, 'endlessSetsCleared': 0, 'levelRuns': 0}
    s.update(extra); return s
async def open_with(ctx, save, logs, dark=False):
    page = await ctx.new_page(); watch(page, logs)
    if dark: await page.emulate_media(color_scheme='dark')
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(save)))
    await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#resume-game-button'); await page.wait_for_timeout(1200)
    return page
async def run(page, wait=5500):
    await page.click('#run-button'); await page.wait_for_timeout(wait)
    return await page.evaluate(SAVE)

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True); logs = []
        # 1. Cards for the bridge and for gates.
        for level, name, title in ((81, 'bridge', 'New part: the bridge'), (91, 'gate', 'New: buttons and gates')):
            page = await open_with(ctx, save_at(level, seenMechanics=[m for m in SEEN if m != name]), logs)
            got = await page.text_content('#intro-title') if await page.is_visible('#intro-modal') else None
            check(f'level {level} shows "{title}"', got == title, str(got))
            await page.screenshot(path=f'{SHOTS}/tinker-p5-intro-{name}-light.png')
            await page.close()
        # 2. Every bridge and gate pattern solves with its own solution in the phone browser.
        for level in (81, 83, 85, 88, 91, 92, 93, 95, 100):
            pz = P[str(level)]
            page = await open_with(ctx, save_at(level, layouts={str(level - 1): own_layout(pz)}), logs, dark=level in (81, 93))
            s = await run(page)
            kinds = [k for k, v in (('bridge', any(x['type'] == 'bridge' for x in pz['solution'])), ('gate:' + (pz.get('gates') or [{}])[0].get('by', ''), bool(pz.get('gates')))) if v]
            check(f'level {level} ({pz["pattern"]}, {", ".join(kinds) or "plain"}) solved', level - 1 in s['solved'])
            if level in (81, 93):
                if await page.is_visible('#win-close'): await page.click('#win-close'); await page.wait_for_timeout(300)
                await page.locator('#board').scroll_into_view_if_needed()
                await page.screenshot(path=f'{SHOTS}/tinker-p5-L{level}-solved-dark.png')
            await page.close()
        # 3. A fuse-button gate stays shut when the fuse never reaches its button.
        pz = P['93']; gate = pz['gates'][0]; splitter = next(x['index'] for x in pz['solution'] if x['type'] == 'splitter')
        fuse_parts = [x['index'] for x in pz['solution'] if x['index'] == gate['button']]
        page = await open_with(ctx, save_at(93, layouts={'92': own_layout(pz, drop=fuse_parts)}), logs)
        s = await run(page); status = await page.text_content('#status')
        check('fuse gate stays shut without its button, and says so', 92 not in s['solved'] and 'gate' in status.lower(), status)
        await page.close()
        # 4. Gate and button marks on the board.
        page = await open_with(ctx, save_at(91), logs)
        marks = await page.evaluate("()=>({gate:document.querySelectorAll('#board .gate-cell').length,button:document.querySelectorAll('#board .button-cell').length,label:document.querySelector('#board .gate-cell')?.getAttribute('aria-label')||''})")
        check('one gate and one button marked, gate says where its button is', marks['gate'] == 1 and marks['button'] == 1 and 'button at row' in marks['label'], str(marks))
        await page.close()
        # 5. The bridge in the Parts Store.
        lv = next(l for l in LEVELS if (P[str(l)]['stock'].get('bridge') or 0) > 0)
        page = await open_with(ctx, save_at(lv), logs)
        await page.click('#store-button'); await page.wait_for_timeout(300)
        items = await page.evaluate("()=>[...document.querySelectorAll('#parts-store-list li')].map(li=>li.textContent.replace(/\\s+/g,' ').trim())")
        check(f'level {lv}: Parts Store offers a bridge for 14 bolts', any('Bridge' in t and '14' in t for t in items), str(items))
        await page.screenshot(path=f'{SHOTS}/tinker-p5-store-light.png')
        await page.close()
        # 6. Optional badges.
        page = await open_with(ctx, save_at(92, layouts={'91': own_layout(P['92'])}), logs)
        goal = await page.text_content('#badge-goal')
        s = await run(page); line = await page.text_content('#win-badge') if await page.is_visible('#win-badge') else ''
        check('level 92 badge "No hints needed" shown, then earned', 'No hints needed' in goal and 'Badge earned: No hints needed' in line and s['badgesByLevel'].get('91') is True, f'{goal} | {line}')
        await page.screenshot(path=f'{SHOTS}/tinker-p5-badge-light.png')
        await page.close()
        page = await open_with(ctx, save_at(94, layouts={'93': own_layout(P['94'])}), logs)
        s = await run(page)
        check('level 94 "First-try fixer" earned on the first Run', s['badgesByLevel'].get('93') is True)
        await page.close()
        page = await open_with(ctx, save_at(97), logs)
        await run(page, 2500)
        await page.evaluate("(lay)=>{const s=JSON.parse(localStorage.getItem('tinkerFactory'));s.layouts['96']=lay;localStorage.setItem('tinkerFactory',JSON.stringify(s))}", own_layout(P['97']))
        await page.reload(wait_until='load'); await page.wait_for_timeout(600); await page.click('#resume-game-button'); await page.wait_for_timeout(900)
        s = await run(page)
        check('level 97 solved on a second Run: no first-try badge', 96 in s['solved'] and not s.get('badgesByLevel', {}).get('96'), str(s.get('badgesByLevel')))
        await page.click('#win-close') if await page.is_visible('#win-close') else None
        await page.click('#workshops-button'); await page.wait_for_timeout(300)
        meta = await page.evaluate("()=>[...document.querySelectorAll('.workshop-card')].map(c=>c.querySelector('.workshop-name').textContent)")
        check('workshops 9-22 have their names', meta[8].endswith('Crossroads') and meta[9].endswith('Gatehouse') and meta[10].endswith('Flip Works') and meta[11].endswith('Magnet Works') and meta[12].endswith('Clockwork') and meta[21].endswith('Master Machine'), str(meta[8:22]))
        await page.close()
        # 7. A generation-5 save on level 85.
        old = save_at(85, puzzleGenerationVersion=5, layouts={'84': {'3': {'type': 'belt', 'rotation': 0}}, '70': {'2': {'type': 'belt', 'rotation': 0}}}, hintStepByLevel={'70': 1, '84': 2})
        page = await open_with(ctx, old, logs)
        s = await page.evaluate(SAVE); keys = sorted(k for k, v in s['layouts'].items() if v)
        check('generation-5 save: level 85 layout cleared, level 71 kept', keys == ['70'] and s['hintStepByLevel'] == {'70': 1} and s['puzzleGenerationVersion'] == 8 and len(s['solved']) == 84, f'layouts {keys} hints {s["hintStepByLevel"]}')
        await page.close()
        # 8. Screenshots, Endless name, tap sizes.
        for level in SHOW:
            for dark in (False, True):
                page = await open_with(ctx, save_at(level), logs, dark)
                line = (await page.text_content('#workshop-line')).strip()
                await page.screenshot(path=f'{SHOTS}/tinker-p5-L{level}-{"dark" if dark else "light"}.png')
                if not dark:
                    pz = P[str(level)]
                    print(f"   L{level}: {line} | {pz['title']} | {pz['pattern']}, {pz['idealPartCount']} parts")
                    if level == 201: check('level 201 is Endless set 1 with a theme', line.startswith('Endless set 1 · ') and line.endswith('1 of 10'), line)
                    if level == 120:
                        taps = []
                        for y in range(0, 4000, 600):
                            await page.evaluate(f'window.scrollTo(0,{y})'); await page.wait_for_timeout(100)
                            taps += [t for t in await page.evaluate(TAPS) if t not in taps]
                        over = (await page.evaluate(OVERFLOW))['over']
                        check('tap targets 44 px or more, no overflow', not taps and not over, str(taps or over))
                await page.close()
        check('console clean', not logs, str(logs[:3]))
        await b.close()
    print('ALL PASS' if not fails else f'{len(fails)} FAILED: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
