# Phase 1 checks in a phone browser: an old schema 8 save upgrades to 9 with nothing lost, Run counting,
# level_complete in dataLayer (first clear and replay), New game resets the new fields, tap sizes, overflow,
# light and dark screenshots. Usage: python3 groundwork_test.py <base url> <tinker html>
import asyncio, sys, json, os, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
HERE = os.path.dirname(os.path.abspath(__file__))
base, html = sys.argv[1:3]
subprocess.run(['node', os.path.join(HERE, 'tinker_verify.js'), html, '1', '30', '/tmp/tv.json'], check=True, stdout=subprocess.DEVNULL)
rows = {r['level']: r for r in json.load(open('/tmp/tv.json'))}
fails = []
def check(name, ok, detail=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f' | {detail}' if detail else ''))
    if not ok: fails.append(name)
EVENTS = "()=>(window.dataLayer||[]).filter(e=>e.event==='level_complete').map(e=>({level:e.nt_level,moves:e.nt_moves,seconds:e.nt_seconds,kind:e.nt_kind,game:e.nt_game}))"
SAVE = "()=>JSON.parse(localStorage.getItem('tinkerFactory'))"

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True)
        lv = 5; idx = lv - 1; sol = rows[lv]['layout']
        wrong = dict(list(sol.items())[:-1])  # one part short: the run fails
        old = {'schemaVersion': 8, 'puzzleGenerationVersion': 3, 'levelIndex': idx, 'solved': [0, 1, 2, 3], 'layouts': {str(idx): {'1': {'type': 'belt', 'rotation': 0}}, '1': {'20': {'type': 'belt', 'rotation': 0}}},
               'hintCredits': 2, 'hintStepByLevel': {'1': 1, '4': 2}, 'bolts': 37, 'purchasedByLevel': {'3': 'ramp'}, 'purchasedQuantityByLevel': {'3': 1}, 'bestMedalsByLevel': {'3': 2}, 'soundEnabled': False}
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(old)))
        await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
        await page.screenshot(path=f'{SHOTS}/tinker-p1-home-light.png')
        await page.click('#resume-game-button'); await page.wait_for_timeout(1200)
        placed = await page.evaluate("()=>document.querySelectorAll('#board .cell[data-type]').length")
        check('old generation-3 layout on redesigned level 5 is cleared', placed == 0, f'{placed} parts on board')
        await page.evaluate("(sol)=>{const s=JSON.parse(localStorage.getItem('tinkerFactory'));s.layouts[String(s.levelIndex)]=sol;localStorage.setItem('tinkerFactory',JSON.stringify(s))}", wrong)
        await page.reload(wait_until='load'); await page.wait_for_timeout(600); await page.click('#resume-game-button'); await page.wait_for_timeout(1000)
        await page.click('#run-button'); await page.wait_for_timeout(3500)
        s = await page.evaluate(SAVE)
        check('failed run counted and saved as schema 9, generation 5', s['schemaVersion'] == 9 and s['puzzleGenerationVersion'] == 5 and s['levelRuns'] == 1 and idx not in s['solved'], f"schema {s['schemaVersion']} runs {s['levelRuns']}")
        check('no level_complete on a failed run', await page.evaluate(EVENTS) == [])
        # finish the machine through a saved layout, as a player would after fixing it
        await page.evaluate("(sol)=>{const s=JSON.parse(localStorage.getItem('tinkerFactory'));s.layouts[String(s.levelIndex)]=sol;localStorage.setItem('tinkerFactory',JSON.stringify(s))}", sol)
        await page.reload(wait_until='load'); await page.wait_for_timeout(600)
        await page.click('#resume-game-button'); await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{SHOTS}/tinker-p1-board-light.png')
        await page.click('#run-button'); await page.wait_for_timeout(4500)
        s = await page.evaluate(SAVE); ev = await page.evaluate(EVENTS)
        check('second run solves level 5', idx in s['solved'], f"solved {s['solved']}")
        check('level_complete first clear: level 5, 2 runs', len(ev) == 1 and ev[0]['level'] == 5 and ev[0]['moves'] == 2 and ev[0]['kind'] == 'first' and ev[0]['game'] == 'tinker' and isinstance(ev[0]['seconds'], int), str(ev))
        kept = s['bolts'] == 42 and s['hintCredits'] == 3 and s['solved'][:4] == [0, 1, 2, 3] and s['purchasedByLevel'] == {'3': 'ramp'} and s['bestMedalsByLevel'].get('3') == 2 and s['layouts'].get('1') and s['hintStepByLevel'] == {'1': 1}
        check('old progress kept (bolts +5, hints +1, medals, purchases, level-2 layout and hint step)', kept, json.dumps({k: s[k] for k in ['bolts', 'hintCredits', 'bestMedalsByLevel', 'purchasedByLevel']}))
        check('new fields present with defaults', s['workshopRewardsClaimed'] == [] and s['seenMechanics'] == [] and s['endlessSetsCleared'] == 0, json.dumps({k: s[k] for k in ['workshopRewardsClaimed', 'seenMechanics', 'endlessSetsCleared', 'levelRuns']}))
        await page.screenshot(path=f'{SHOTS}/tinker-p1-win-light.png')
        await page.emulate_media(color_scheme='dark'); await page.wait_for_timeout(300)
        await page.screenshot(path=f'{SHOTS}/tinker-p1-win-dark.png')
        await page.click('#win-close'); await page.wait_for_timeout(400)
        await page.screenshot(path=f'{SHOTS}/tinker-p1-board-dark.png')
        await page.emulate_media(color_scheme='light')
        await page.click('#run-button'); await page.wait_for_timeout(4500)
        ev = await page.evaluate(EVENTS); s = await page.evaluate(SAVE)
        check('replay sends kind replay and no second reward', len(ev) == 2 and ev[1]['kind'] == 'replay' and ev[1]['moves'] == 3 and s['bolts'] == 42, str(ev[-1:]))
        if await page.is_visible('#win-close'): await page.click('#win-close'); await page.wait_for_timeout(300)
        await page.click('#next-button') if await page.is_visible('#next-button') else None
        await page.wait_for_timeout(800)
        s = await page.evaluate(SAVE)
        check('next level resets the run count', s['levelIndex'] == idx + 1 and s['levelRuns'] == 0, f"level {s['levelIndex'] + 1} runs {s['levelRuns']}")
        taps = []
        for y in range(0, 4000, 600):
            await page.evaluate(f'window.scrollTo(0,{y})'); await page.wait_for_timeout(120)
            taps += [t for t in await page.evaluate(TAPS) if t not in taps]
        await page.evaluate('window.scrollTo(0,0)')
        over = (await page.evaluate(OVERFLOW))['over']
        check('tap targets 44 px or more, whole page', not taps, str(taps)); check('no sideways overflow', not over, str(over))
        check('console clean', not logs, str(logs))
        await b.close()
    print('ALL PASS' if not fails else f'{len(fails)} FAILED: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
