# Phase 4 checks in a phone browser: bolted-down parts (Repair Shop) and tunnels (Tunnel Yard).
# Bolted parts show, can't be turned, removed or cleared, aren't saved as the player's, don't count toward the part
# limit or medals; tunnels show as matching pairs, can't hold parts, and carry the marble; the new-idea cards;
# a generation-4 save keeps progress and clears only redesigned layouts; light and dark screenshots.
# Usage: python3 repair_tunnels_test.py <base url> <tinker html>
import asyncio, sys, json, os, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
HERE = os.path.dirname(os.path.abspath(__file__))
base, html = sys.argv[1:3]
SHOW = [61, 64, 70, 71, 73, 80]
P = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'tinker_puzzle.js'), html, *map(str, SHOW)]))
fails = []
def check(name, ok, detail=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f' | {detail}' if detail else ''))
    if not ok: fails.append(name)
SAVE = "()=>JSON.parse(localStorage.getItem('tinkerFactory'))"
SEEN = ['star', 'splitter', 'twoBulbs', 'gear', 'fuseFirst', 'bolted', 'tunnel']
def own_layout(p):
    fixed = {x['index'] for x in p.get('fixedParts') or []}
    return {str(x['index']): {'type': x['type'], 'rotation': x['rotation']} for x in p['solution'] if x['index'] not in fixed}
def save_at(level, **extra):
    s = {'schemaVersion': 9, 'puzzleGenerationVersion': 8, 'levelIndex': level - 1, 'solved': list(range(level - 1)), 'layouts': {}, 'hintCredits': 0, 'bolts': 20,
         'workshopRewardsClaimed': list(range(1, (level - 1) // 10 + 1)), 'seenMechanics': SEEN, 'endlessSetsCleared': 0, 'levelRuns': 0}
    s.update(extra); return s
async def open_with(ctx, save, logs, dark=False):
    page = await ctx.new_page(); watch(page, logs)
    if dark: await page.emulate_media(color_scheme='dark')
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(save)))
    await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#resume-game-button'); await page.wait_for_timeout(1200)
    return page
cell = lambda i: f'#board .cell[data-index="{i}"]'

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True); logs = []
        # 1. Bolted parts on level 61.
        p61 = P['61']; fixed = p61['fixedParts']; f0 = fixed[0]
        page = await open_with(ctx, save_at(61, seenMechanics=[m for m in SEEN if m != 'bolted']), logs)
        title = await page.text_content('#intro-title') if await page.is_visible('#intro-modal') else None
        check('level 61 shows the bolted-parts card', title == 'New: bolted-down parts', str(title))
        await page.screenshot(path=f'{SHOTS}/tinker-p4-intro-bolted-light.png')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        shown = await page.evaluate("()=>document.querySelectorAll('#board .cell.is-bolted').length")
        check('bolted parts are on the board', shown == len(fixed), f'{shown} of {len(fixed)}')
        before = await page.get_attribute(cell(f0['index']), 'aria-label')
        await page.click(cell(f0['index'])); await page.wait_for_timeout(300)
        status = await page.text_content('#status'); after = await page.get_attribute(cell(f0['index']), 'aria-label')
        check('tapping a bolted part does not turn it', 'bolted down' in status and before == after, status)
        await page.click('#remove-button'); await page.click(cell(f0['index'])); await page.wait_for_timeout(900)
        check('remove mode leaves bolted parts', await page.evaluate("()=>document.querySelectorAll('#board .cell.is-bolted').length") == len(fixed))
        await page.click('#remove-button'); await page.click('#reset-button'); await page.wait_for_timeout(400)
        check('reset keeps bolted parts', await page.evaluate("()=>document.querySelectorAll('#board .cell.is-bolted').length") == len(fixed))
        tray = await page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('#parts .part')].map(b=>[b.dataset.part,+b.querySelector('.part-count').textContent]))")
        want = {k: v for k, v in p61['stock'].items() if v}
        check('tray holds only the player\'s parts', all(tray.get(k) == v for k, v in want.items()) and tray.get('ramp', 0) == p61['stock']['ramp'], f'tray {tray} stock {want}')
        await page.close()
        page = await open_with(ctx, save_at(61, layouts={'60': own_layout(p61)}), logs)
        note = await page.text_content('#parts-budget-note')
        await page.click('#run-button'); await page.wait_for_timeout(4500)
        s = await page.evaluate(SAVE)
        check('level 61 solved with only the player\'s parts; 3 medals', 60 in s['solved'] and s['bestMedalsByLevel'].get('60') == 3 and str(p61['idealPartCount']) in note, f"{note} | medals {s['bestMedalsByLevel'].get('60')}")
        check('bolted parts are not saved as the player\'s', all(str(x['index']) not in s['layouts']['60'] for x in fixed), str(list(s['layouts']['60'])))
        await page.close()
        # 2. Tunnels on level 71.
        p71 = P['71']; a, bb = p71['tunnels'][0]
        page = await open_with(ctx, save_at(71, seenMechanics=[m for m in SEEN if m != 'tunnel']), logs)
        title = await page.text_content('#intro-title') if await page.is_visible('#intro-modal') else None
        check('level 71 shows the tunnel card', title == 'New: tunnels', str(title))
        await page.screenshot(path=f'{SHOTS}/tinker-p4-intro-tunnel-dark.png') if False else None
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        marks = await page.evaluate("()=>[...document.querySelectorAll('#board .tunnel-cell')].map(c=>c.textContent+':'+c.dataset.index)")
        check('both tunnel mouths show the same mark', len(marks) == 2 and marks[0][0] == marks[1][0], str(marks))
        await page.click('#parts .part[data-part="belt"]'); await page.click(cell(a)); await page.wait_for_timeout(300)
        status = await page.text_content('#status'); placed = await page.evaluate(f"()=>!!document.querySelector('{cell(a)}').dataset.type")
        check('a tunnel mouth cannot hold a part', not placed and 'tunnel' in status, status)
        await page.close()
        for level in (71, 73, 80):
            page = await open_with(ctx, save_at(level, layouts={str(level - 1): own_layout(P[str(level)])}), logs, dark=level == 71)
            await page.click('#run-button'); await page.wait_for_timeout(5500)
            s = await page.evaluate(SAVE)
            check(f'level {level} ({P[str(level)]["pattern"]}) solved through its tunnel', level - 1 in s['solved'])
            if level == 71:
                if await page.is_visible('#win-close'): await page.click('#win-close'); await page.wait_for_timeout(300)
                await page.locator('#board').scroll_into_view_if_needed()
                await page.screenshot(path=f'{SHOTS}/tinker-p4-L71-solved-dark.png')
            await page.close()
        # 3. A generation-4 save on level 65.
        old = save_at(65, puzzleGenerationVersion=4, layouts={'64': {'3': {'type': 'belt', 'rotation': 0}}, '30': {'2': {'type': 'belt', 'rotation': 0}}}, hintStepByLevel={'30': 1, '64': 2}, bolts=55)
        page = await open_with(ctx, old, logs)
        s = await page.evaluate(SAVE)
        keys = sorted(k for k, v in s['layouts'].items() if v)
        check('generation-4 save: level 65 layout cleared, level 31 kept, progress kept', keys == ['30'] and s['hintStepByLevel'] == {'30': 1} and len(s['solved']) == 64 and s['bolts'] == 55 and s['puzzleGenerationVersion'] == 6, f'layouts {keys} hints {s["hintStepByLevel"]} bolts {s["bolts"]}')
        await page.close()
        # 4. Screenshots and tap sizes.
        for level in SHOW:
            for dark in (False, True):
                page = await open_with(ctx, save_at(level), logs, dark)
                await page.screenshot(path=f'{SHOTS}/tinker-p4-L{level}-{"dark" if dark else "light"}.png')
                if not dark:
                    pz = P[str(level)]
                    print(f"   L{level}: {(await page.text_content('#workshop-line')).strip()} | {pz['title']} | {pz['pattern']} on {pz['base']}, {pz['idealPartCount']} parts to place, {len(pz.get('fixedParts') or [])} bolted, {len(pz.get('tunnels') or [])} tunnel pairs")
                if level == 80 and not dark:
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
