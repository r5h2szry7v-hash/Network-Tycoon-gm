# Phase 3 checks in a phone browser: an old generation-3 save keeps progress but clears layouts and hint steps of
# redesigned levels; medals follow the part count (fewest parts = 3); a hint places a solution part; the "new idea"
# cards for stars, two bulbs and fuse first; light and dark screenshots of new puzzles.
# Usage: python3 generator_test.py <base url> <tinker html>
import asyncio, sys, json, os, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
HERE = os.path.dirname(os.path.abspath(__file__))
base, html = sys.argv[1:3]
SHOW = [11, 21, 31, 33, 41, 51, 60, 120]
P = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'tinker_puzzle.js'), html, '12', *map(str, SHOW)]))
fails = []
def check(name, ok, detail=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f' | {detail}' if detail else ''))
    if not ok: fails.append(name)
SAVE = "()=>JSON.parse(localStorage.getItem('tinkerFactory'))"
layout = lambda p: {str(x['index']): {'type': x['type'], 'rotation': x['rotation']} for x in p['solution']}
SEEN = ['star', 'splitter', 'twoBulbs', 'gear', 'fuseFirst']

async def open_with(ctx, save, logs, dark=False):
    page = await ctx.new_page(); watch(page, logs)
    if dark: await page.emulate_media(color_scheme='dark')
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(save)))
    await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#resume-game-button'); await page.wait_for_timeout(1200)
    return page

def save_at(level, **extra):
    s = {'schemaVersion': 9, 'puzzleGenerationVersion': 7, 'levelIndex': level - 1, 'solved': list(range(level - 1)), 'layouts': {}, 'hintCredits': 0, 'bolts': 20,
         'workshopRewardsClaimed': list(range(1, (level - 1) // 10 + 1)), 'seenMechanics': SEEN, 'endlessSetsCleared': 0, 'levelRuns': 0}
    s.update(extra); return s

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True); logs = []
        # 1. Old generation-3 save on level 45.
        old = {'schemaVersion': 8, 'puzzleGenerationVersion': 3, 'levelIndex': 44, 'solved': list(range(44)), 'bolts': 100, 'hintCredits': 1,
               'layouts': {'44': {'3': {'type': 'belt', 'rotation': 0}}, '10': {'2': {'type': 'belt', 'rotation': 0}}, '1': {'20': {'type': 'belt', 'rotation': 0}}},
               'hintStepByLevel': {'1': 1, '10': 2, '44': 1}, 'bestMedalsByLevel': {'5': 3, '30': 2}, 'purchasedByLevel': {'44': 'belt'}, 'purchasedQuantityByLevel': {'44': 1}}
        page = await open_with(ctx, old, logs)
        placed = await page.evaluate("()=>document.querySelectorAll('#board .cell[data-type]').length")
        s = await page.evaluate(SAVE)
        keys = sorted(k for k, v in s['layouts'].items() if v)
        check('old save: redesigned layouts and hint steps cleared, level 2 kept', placed == 0 and keys == ['1'] and s['hintStepByLevel'] == {'1': 1}, f'board {placed}, layouts with parts {keys}, hint steps {s["hintStepByLevel"]}')
        check('old save: solved, medals, purchases kept; workshops 1-4 paid once', len(s['solved']) == 44 and s['bestMedalsByLevel'] == {'5': 3, '30': 2} and s['purchasedByLevel'] == {'44': 'belt'} and s['bolts'] == 160 and s['puzzleGenerationVersion'] == 6,
              f"solved {len(s['solved'])} bolts {s['bolts']} medals {s['bestMedalsByLevel']}")
        await page.close()
        # 2. Medals: fewest parts = 3, one spare part used = 2.
        p12 = P['12']; sol = layout(p12)
        used = {x['index'] for x in p12['solution']} | {w[0] * p12['size'] + w[1] for w in p12['walls']} | set(p12.get('signalGoals') or [])
        free = next(i for i in range(p12['size'] ** 2) if i not in used and all(abs(i // p12['size'] - j // p12['size']) + abs(i % p12['size'] - j % p12['size']) > 1 for j in {x['index'] for x in p12['solution']}))
        counts = {}
        for x in p12['solution']: counts[x['type']] = counts.get(x['type'], 0) + 1
        spare = next(t for t, n in p12['stock'].items() if n > counts.get(t, 0))
        for extra, want in ((None, 3), (spare, 2)):
            lay = dict(sol)
            if extra: lay[str(free)] = {'type': extra, 'rotation': 0}
            page = await open_with(ctx, save_at(12, layouts={'11': lay}, bestMedalsByLevel={}), logs)
            await page.click('#run-button'); await page.wait_for_timeout(4500)
            s = await page.evaluate(SAVE)
            check(f"level 12 with {len(lay)} parts (fewest {p12['idealPartCount']}, limit {p12['partBudget']}) earns {want} medals", s['bestMedalsByLevel'].get('11') == want, f"medals {s['bestMedalsByLevel'].get('11')}")
            if extra: await page.screenshot(path=f'{SHOTS}/tinker-p3-medals-light.png')
            await page.close()
        # 3. A hint places a part of the solution.
        page = await open_with(ctx, save_at(21, hintCredits=2), logs)
        await page.click('#hint-button'); await page.wait_for_timeout(600)
        status = await page.text_content('#status'); first = P['21']['solution'][0]; size = P['21']['size']
        want = f"row {first['index'] // size + 1}, column {first['index'] % size + 1}"
        check('a hint points at the first part of the solution', want in status and first['type'] in status.lower(), status)
        await page.close()
        # 4. Cards for the ideas taught in workshops 2, 4 and 6.
        for level, title in ((11, 'New: starred squares'), (31, 'New: two bulbs'), (51, 'New: the fuse goes first')):
            name = {11: 'star', 31: 'twoBulbs', 51: 'fuseFirst'}[level]
            page = await open_with(ctx, save_at(level, seenMechanics=[m for m in SEEN if m != name]), logs)
            got = await page.text_content('#intro-title') if await page.is_visible('#intro-modal') else None
            check(f'level {level} shows "{title}"', got == title, str(got))
            if level == 31:
                await page.screenshot(path=f'{SHOTS}/tinker-p3-intro-light.png')
            await page.close()
        # 5. Screenshots: new puzzles as the player first sees them, light and dark; one solved two-bulb machine.
        for level in SHOW:
            for dark in (False, True):
                page = await open_with(ctx, save_at(level), logs, dark)
                title = (await page.text_content('#mission-title')).strip(); line = await page.text_content('#workshop-line')
                await page.screenshot(path=f'{SHOTS}/tinker-p3-L{level}-{"dark" if dark else "light"}.png')
                if not dark: print(f'   L{level}: {line} | {title} | {P[str(level)]["pattern"]}, {P[str(level)]["idealPartCount"]} parts, limit {P[str(level)]["partBudget"]}')
                await page.close()
        page = await open_with(ctx, save_at(31, layouts={'30': layout(P['31'])}), logs, True)
        await page.click('#run-button'); await page.wait_for_timeout(5000)
        if await page.is_visible('#win-close'): await page.click('#win-close'); await page.wait_for_timeout(300)
        await page.screenshot(path=f'{SHOTS}/tinker-p3-L31-solved-dark.png')
        await page.close()
        taps = []
        page = await open_with(ctx, save_at(60), logs)
        for y in range(0, 4000, 600):
            await page.evaluate(f'window.scrollTo(0,{y})'); await page.wait_for_timeout(100)
            taps += [t for t in await page.evaluate(TAPS) if t not in taps]
        over = (await page.evaluate(OVERFLOW))['over']
        check('7x7 board: tap targets 44 px or more, no overflow', not taps and not over, str(taps or over))
        check('console clean', not logs, str(logs[:3]))
        await b.close()
    print('ALL PASS' if not fails else f'{len(fails)} FAILED: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
