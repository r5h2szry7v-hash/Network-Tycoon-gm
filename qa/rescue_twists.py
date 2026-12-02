# Critter Rescue in a phone browser: per-size win counts (incl. migration of the old single counter),
# each world's twist on a real first step, firefly tile, gate position, Daily unchanged, console clean.
# Usage: python3 rescue_twists.py <base url>
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080'
SEED = {'critterRescue.tutorialSeen': 'yes', 'critterRescue.difficultyWins': '7', 'critterRescue.boardSize': '10',
        'critterRescue.campaignWins': json.dumps({'moon': 2, 'reef': 2, 'autumn': 2, 'cloud': 2})}
BOARD = """()=>{const cells=[...document.querySelectorAll('#board .cell')];const n=Math.round(Math.sqrt(cells.length));
 return {n,danger:document.getElementById('dangerCount').textContent,status:document.getElementById('status').textContent,
  open:cells.filter(c=>c.classList.contains('open')).length,firefly:cells.findIndex(c=>c.classList.contains('firefly')),
  gate:cells.findIndex(c=>/home|gate|nest/i.test(c.getAttribute('aria-label')||'')&&!c.classList.contains('open'))}}"""

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);const s=%s;for(const k in s)localStorage.setItem(k,s[k])}" % json.dumps(SEED))
        await page.goto(BASE + '/rescue/', wait_until='load'); await page.wait_for_timeout(800)
        for n in ('10', '8', '6'):
            await page.select_option('#sizeSelect', n); await page.wait_for_timeout(500)
            print(f'{n}x{n} danger counter (wins migrated to the 10x10 board only):', (await page.evaluate(BOARD))['danger'])
        print('stored per-size wins:', await page.evaluate("()=>localStorage.getItem('critterRescue.difficultyWinsBySize')"))
        await page.select_option('#sizeSelect', '8'); await page.wait_for_timeout(400)
        for world in ('moon', 'reef', 'autumn', 'cloud'):
            await page.select_option('#worldSelect', world); await page.wait_for_timeout(600)
            before = await page.evaluate(BOARD)
            await page.click('#board .cell >> nth=27'); await page.wait_for_timeout(900)
            after = await page.evaluate(BOARD)
            print(f"{world:7} status: {before['status'][-95:]}\n        first step opened {after['open']} tiles, firefly tile {after['firefly']}, danger {after['danger']}")
            if world in ('moon', 'cloud'): await page.screenshot(path=f'{SHOTS}/rescue-{world}.png')
        await page.click('#dailyButton'); await page.wait_for_timeout(800)
        print('daily status:', (await page.evaluate(BOARD))['status'][:110])
        print('overflow', await page.evaluate(OVERFLOW), '| small taps', await page.evaluate(TAPS))
        print('console', logs or 'clean')
        await b.close()
asyncio.run(main())
