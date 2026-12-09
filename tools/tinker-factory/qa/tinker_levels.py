# Tinker Factory in a phone browser: seed each level's verified solution as a saved layout, press Run, expect the
# level to be marked solved; check that a version-2 save for a redesigned level comes back with an empty board.
# Usage: python3 tinker_levels.py <base url> <tinker html> <levels…>
import asyncio, sys, json, os, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
HERE = os.path.dirname(os.path.abspath(__file__))
base, html, *levels = sys.argv[1:]; levels = [int(x) for x in levels]
subprocess.run(['node', os.path.join(HERE, 'tinker_verify.js'), html, '1', str(max(levels)), '/tmp/tv.json'], check=True, stdout=subprocess.DEVNULL)
rows = {r['level']: r for r in json.load(open('/tmp/tv.json'))}

async def open_with(ctx, save):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(save)))
    await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#resume-game-button'); await page.wait_for_timeout(1500)
    for _ in range(2):  # workshop reward or new-part cards
        if await page.locator('.home-modal:not([hidden])').count(): await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
    return page, logs

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p, reduced=True)
        bad = 0
        for lv in levels:
            r = rows[lv]; idx = lv - 1
            save = {'schemaVersion': 9, 'puzzleGenerationVersion': 8, 'levelIndex': idx, 'solved': list(range(idx)), 'layouts': {str(idx): r['layout']}, 'hintCredits': 0, 'bolts': 0}
            page, logs = await open_with(ctx, save)
            title = await page.text_content('#mission-title'); placed = await page.evaluate("()=>document.querySelectorAll('#board .cell[data-type]').length")
            await page.click('#run-button'); await page.wait_for_timeout(4000)
            solved = await page.evaluate("()=>JSON.parse(localStorage.getItem('tinkerFactory')).solved")
            ok = idx in solved and not logs; bad += not ok
            print(f"L{lv:>3} {r['type'] or ('hand' if lv <= 3 else 'early'):12} '{title.strip()[:40]}' parts placed {placed}/{r['parts']} chk {r['checkpoints']} | solved after Run: {idx in solved} | console {logs or 'clean'}")
            await page.close()
        stale = {'schemaVersion': 8, 'puzzleGenerationVersion': 2, 'levelIndex': 29, 'solved': list(range(29)), 'layouts': {'29': {'21': {'type': 'belt', 'rotation': 0}, '22': {'type': 'belt', 'rotation': 0}}, '5': {'1': {'type': 'belt', 'rotation': 0}}}, 'bolts': 40}
        page, logs = await open_with(ctx, stale)
        placed = await page.evaluate("()=>document.querySelectorAll('#board .cell[data-type]').length")
        kept = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('tinkerFactory'));return {solved:s.solved.length,bolts:s.bolts,layouts:Object.keys(s.layouts||{})}}")
        print('old v2 save on level 30: parts on board', placed, '| kept', kept, '| console', logs or 'clean')
        await b.close()
        sys.exit(1 if bad else 0)
asyncio.run(main())
