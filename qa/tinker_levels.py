# Tinker Factory in a phone browser: seed each level's verified solution as a saved layout, press Run, expect the
# level to be marked solved; check that a version-2 save for a redesigned level comes back with an empty board.
# Usage: python3 tinker_levels.py <base url> <tinker html> <levels…>
import asyncio, sys, json, subprocess
sys.path.insert(0, '/home/claude/tools')
from common import *
base, html, *levels = sys.argv[1:]; levels = [int(x) for x in levels]
rows = {r['level']: r for r in json.loads(subprocess.check_output(['node', '-e', f"""
const r=require('child_process').execFileSync('node',['/home/claude/network-tycoon-gm/qa/analysis/tinker_verify.js','{html}','1','{max(levels)}','/tmp/tv.json']);console.log(require('fs').readFileSync('/tmp/tv.json','utf8'))"""]))}

async def open_with(ctx, save):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('tinkerFactory',%s)}" % json.dumps(json.dumps(save)))
    await page.goto(base + '/tinker/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#resume-game-button'); await page.wait_for_timeout(1500)
    return page, logs

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        for lv in levels:
            r = rows[lv]; idx = lv - 1
            save = {'schemaVersion': 8, 'puzzleGenerationVersion': 3, 'levelIndex': idx, 'solved': list(range(idx)), 'layouts': {str(idx): r['layout']}, 'hintCredits': 0, 'bolts': 0}
            page, logs = await open_with(ctx, save)
            title = await page.text_content('#mission-title'); placed = await page.evaluate("()=>document.querySelectorAll('#board .cell[data-type]').length")
            await page.click('#run-button'); await page.wait_for_timeout(9000 if lv > 20 else 6000)
            solved = await page.evaluate("()=>JSON.parse(localStorage.getItem('tinkerFactory')).solved")
            print(f"L{lv:>3} {r['type'] or 'hand':12} '{title.strip()[:40]}' parts placed {placed}/{r['parts']} chk {r['checkpoints']} | solved after Run: {idx in solved} | console {logs or 'clean'}")
            if lv in (3, 33, 47): await page.screenshot(path=f'{SHOTS}/tinker-L{lv}.png')
            await page.close()
        stale = {'schemaVersion': 8, 'puzzleGenerationVersion': 2, 'levelIndex': 29, 'solved': list(range(29)), 'layouts': {'29': {'21': {'type': 'belt', 'rotation': 0}, '22': {'type': 'belt', 'rotation': 0}}, '5': {'1': {'type': 'belt', 'rotation': 0}}}, 'bolts': 40}
        page, logs = await open_with(ctx, stale)
        placed = await page.evaluate("()=>document.querySelectorAll('#board .cell[data-type]').length")
        await page.wait_for_timeout(300); await page.click('#reset-button') if False else None
        kept = await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('tinkerFactory'));return {solved:s.solved.length,bolts:s.bolts,layouts:Object.keys(s.layouts||{})}}")
        print('old v2 save on level 30: parts on board', placed, '| kept', kept, '| console', logs or 'clean')
        print('small taps', await page.evaluate(TAPS), '| overflow', (await page.evaluate(OVERFLOW))['over'])
        await b.close()
asyncio.run(main())
