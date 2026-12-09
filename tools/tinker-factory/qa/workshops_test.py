# Phase 2 checks in a phone browser: workshop line, Workshops screen, replaying a solved puzzle, Continue,
# one-time rewards for workshops finished before the update, the reward on finishing a workshop, the new-part card,
# tap sizes, overflow, console, light and dark screenshots. Usage: python3 workshops_test.py <base url> <tinker html>
import asyncio, sys, json, os, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
HERE = os.path.dirname(os.path.abspath(__file__))
base, html = sys.argv[1:3]
subprocess.run(['node', os.path.join(HERE, 'tinker_verify.js'), html, '1', '40', '/tmp/tv.json'], check=True, stdout=subprocess.DEVNULL)
rows = {r['level']: r for r in json.load(open('/tmp/tv.json'))}
fails = []
def check(name, ok, detail=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f' | {detail}' if detail else ''))
    if not ok: fails.append(name)
SAVE = "()=>JSON.parse(localStorage.getItem('tinkerFactory'))"
TAPS_MODAL = """(sel)=>[...document.querySelectorAll(sel+' button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>{const r=e.getBoundingClientRect();return {t:(e.getAttribute('aria-label')||e.textContent).trim().slice(0,30),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w<44||x.h<44)"""

async def open_with(ctx, save, logs, dark=False):
    page = await ctx.new_page(); watch(page, logs)
    if dark: await page.emulate_media(color_scheme='dark')
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(save)))
    await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#resume-game-button'); await page.wait_for_timeout(1200)
    return page

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True); logs = []
        # 1. An old save that already finished workshops 1 and 2 gets both rewards once.
        old = {'schemaVersion': 8, 'puzzleGenerationVersion': 3, 'levelIndex': 22, 'solved': list(range(22)), 'layouts': {}, 'hintCredits': 2, 'bolts': 50, 'bestMedalsByLevel': {'7': 3, '8': 3, '9': 2}}
        for dark in (False, True):
            page = await open_with(ctx, old, logs, dark)
            vis = await page.is_visible('#workshop-reward-modal'); title = await page.text_content('#workshop-reward-title')
            await page.screenshot(path=f'{SHOTS}/tinker-p2-reward-{"dark" if dark else "light"}.png')
            if not dark:
                s = await page.evaluate(SAVE)
                check('finished workshops rewarded on first load', vis and s['bolts'] == 80 and s['hintCredits'] == 4 and s['workshopRewardsClaimed'] == [1, 2], f"{title} bolts {s['bolts']} hints {s['hintCredits']} claimed {s['workshopRewardsClaimed']}")
                check('stars and splitter counted as seen for a player past them', 'splitter' in s['seenMechanics'] and 'star' in s['seenMechanics'] and 'gear' not in s['seenMechanics'], str(s['seenMechanics']))
                await page.click('#workshop-reward-modal [data-close-modal]:not(.home-dialog-close)'); await page.wait_for_timeout(300)
                line = await page.text_content('#workshop-line')
                check('workshop line on the level screen', line == 'Workshop 3 · Signal Room · 3 of 10', line)
                await page.screenshot(path=f'{SHOTS}/tinker-p2-board-light.png')
                await page.reload(wait_until='load'); await page.wait_for_timeout(600); await page.click('#resume-game-button'); await page.wait_for_timeout(900)
                s = await page.evaluate(SAVE)
                check('no second reward after reload', not await page.is_visible('#workshop-reward-modal') and s['bolts'] == 80, f"bolts {s['bolts']}")
                # 2. Workshops screen
                await page.click('#workshops-button'); await page.wait_for_timeout(400)
                info = await page.evaluate("""()=>({cards:document.querySelectorAll('.workshop-card').length,
                  open:[...document.querySelectorAll('.workshop-levels')].filter(g=>!g.hidden).map(g=>g.id),
                  enabled:[...document.querySelectorAll('.workshop-level')].filter(b=>!b.disabled).map(b=>+b.firstChild.textContent),
                  locked:document.querySelectorAll('.workshop-card[data-state=locked]').length,
                  earned:document.querySelectorAll('.workshop-badge.earned').length,
                  cont:document.getElementById('workshop-continue').textContent})""")
                check('Workshops screen lists 20 workshops, 17 locked, 2 badges', info['cards'] == 20 and info['locked'] == 17 and info['earned'] == 2, str({k: info[k] for k in ['cards', 'locked', 'earned']}))
                check('current workshop open; puzzles 1-23 playable, 24+ not', info['open'] == ['workshop-levels-2'] and info['enabled'] == list(range(1, 24)), f"open {info['open']} enabled up to {max(info['enabled'])}")
                await page.screenshot(path=f'{SHOTS}/tinker-p2-workshops-light.png')
                await page.click('.workshop-card:nth-child(1) .workshop-toggle'); await page.wait_for_timeout(200)
                small = await page.evaluate(TAPS_MODAL, '#workshops-modal')
                check('Workshops screen buttons 44 px or more', not small, str(small))
                await page.click('#workshop-levels-0 .workshop-level:nth-child(8)'); await page.wait_for_timeout(900)
                s = await page.evaluate(SAVE); line = await page.text_content('#workshop-line')
                check('replay a solved puzzle from the Workshops screen', s['levelIndex'] == 7 and line == 'Workshop 1 · Starter Bench · 8 of 10', line)
                await page.click('#workshops-button'); await page.wait_for_timeout(300)
                cont = await page.text_content('#workshop-continue')
                await page.click('#workshop-continue'); await page.wait_for_timeout(800)
                s = await page.evaluate(SAVE)
                check('Continue goes back to the latest puzzle', cont == 'Continue: puzzle 23' and s['levelIndex'] == 22, f'{cont} -> level {s["levelIndex"] + 1}')
                over = (await page.evaluate(OVERFLOW))['over']; check('no sideways overflow', not over, str(over))
            else:
                await page.click('#workshop-reward-open'); await page.wait_for_timeout(400)
                await page.screenshot(path=f'{SHOTS}/tinker-p2-workshops-dark.png')
            await page.close()
        # 3. Finishing workshop 3 on a win pays its reward and says so.
        lv = 30; idx = lv - 1
        save = {'schemaVersion': 9, 'puzzleGenerationVersion': 7, 'levelIndex': idx, 'solved': list(range(idx)), 'layouts': {str(idx): rows[lv]['layout']}, 'hintCredits': 0, 'bolts': 10, 'workshopRewardsClaimed': [1, 2], 'seenMechanics': ['star', 'splitter', 'twoBulbs', 'gear', 'fuseFirst'], 'endlessSetsCleared': 0, 'levelRuns': 0}
        page = await open_with(ctx, save, logs)
        await page.click('#run-button'); await page.wait_for_timeout(4500)
        s = await page.evaluate(SAVE); wl = await page.text_content('#win-workshop'); shown = await page.is_visible('#win-workshop')
        check('finishing workshop 3 pays 15 bolts and 1 hint on top of the usual', shown and 'Workshop complete' in wl and 'Workshop 3 · Signal Room' in wl and s['bolts'] == 30 and s['hintCredits'] == 2 and s['workshopRewardsClaimed'] == [1, 2, 3], f"{wl} | bolts {s['bolts']} hints {s['hintCredits']}")
        await page.screenshot(path=f'{SHOTS}/tinker-p2-win-light.png')
        await page.click('#win-next'); await page.wait_for_timeout(800)
        line = await page.text_content('#workshop-line'); check('next puzzle opens workshop 4', line == 'Workshop 4 · Spring Loft · 1 of 10', line)
        await page.close()
        # 4. New-part card the first time gears appear (level 41, workshop 5).
        save = {'schemaVersion': 9, 'puzzleGenerationVersion': 7, 'levelIndex': 40, 'solved': list(range(40)), 'layouts': {}, 'hintCredits': 0, 'bolts': 10, 'workshopRewardsClaimed': [1, 2, 3, 4], 'seenMechanics': ['star', 'splitter', 'twoBulbs'], 'endlessSetsCleared': 0, 'levelRuns': 0}
        for dark in (False, True):
            page = await open_with(ctx, save, logs, dark)
            vis = await page.is_visible('#intro-modal'); title = await page.text_content('#intro-title')
            await page.screenshot(path=f'{SHOTS}/tinker-p2-intro-{"dark" if dark else "light"}.png')
            if not dark:
                s = await page.evaluate(SAVE)
                check('gear card on the first gear puzzle, then remembered', vis and title == 'New part: gears' and 'gear' in s['seenMechanics'], title)
                small = await page.evaluate(TAPS_MODAL, '#intro-modal'); check('new-part card buttons 44 px or more', not small, str(small))
            await page.close()
        # 5. A brand-new game starts with no workshop rewards.
        page = await ctx.new_page(); watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.removeItem('tinkerFactory')}")
        await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(600)
        home_disabled = await page.is_disabled('#home-workshops-button')
        await page.click('#new-game-button'); await page.wait_for_timeout(900)
        s = await page.evaluate(SAVE); line = await page.text_content('#workshop-line')
        check('new game: workshop 1 line, nothing claimed', home_disabled and line == 'Workshop 1 · Starter Bench · 1 of 10' and s['workshopRewardsClaimed'] == [], line)
        check('console clean', not logs, str(logs[:3]))
        await b.close()
    print('ALL PASS' if not fails else f'{len(fails)} FAILED: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
