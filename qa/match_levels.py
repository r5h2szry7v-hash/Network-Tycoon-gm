# Match Garden levels 10–21 from a save: board size, deck, star target shown, star award after a solve,
# level-13/16/19 deck introductions, store lock labels, analytics. Usage: python3 match_levels.py <base url>
import asyncio, sys, json
sys.path.insert(0, '/home/claude/tools')
from common import *
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080'

async def solve(page, delay=120):
    pairs = await page.evaluate("()=>{const m={};deck.filter(c=>!c.matched).forEach(c=>(m[c.value]=m[c.value]||[]).push(c.id));return Object.values(m)}")
    for a, b in pairs:
        await page.click(f'.card[data-id="{a}"]'); await page.wait_for_timeout(delay)
        await page.click(f'.card[data-id="{b}"]'); await page.wait_for_timeout(delay + 380)

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); page = await ctx.new_page(); logs = []; watch(page, logs)
        seed = {'xp': 300, 'xpEarned': 300, 'completed': 9, 'roundNumber': 10, 'score': 500}
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('matchGarden',%s)}" % json.dumps(json.dumps(seed)))
        await page.goto(BASE + '/match/', wait_until='load'); await page.wait_for_timeout(600)
        await page.click('#resumeBtn'); await page.wait_for_timeout(800)
        for i in range(12):
            info = await page.evaluate("()=>({level,sub:document.getElementById('levelSub').textContent,pairs:basePairs,cards:deck.length,unlocked:state.unlocked.filter(x=>['shapes','words','numbers'].includes(x)),toast:document.getElementById('toast').textContent.trim().slice(0,60)})")
            if info['level'] in (11, 13, 16, 19, 21): await page.screenshot(path=f'{SHOTS}/match-L{info["level"]}.png')
            await solve(page, 60 if i % 2 else 120)
            await page.wait_for_selector('#modal .success-stars', timeout=15000)
            win = await page.evaluate("()=>({stars:document.querySelector('#modal .success-stars').getAttribute('aria-label'),secs:elapsedSeconds})")
            print(f"L{info['level']:>2} {info['pairs']:>2} pairs | {info['sub']} | {win['stars']} in {win['secs']} s | colourless unlocked {info['unlocked']} | toast: {info['toast']}")
            if info['level'] == 13: await page.screenshot(path=f'{SHOTS}/match-win-L13.png')
            await page.click('text=Next round'); await page.wait_for_timeout(700)
        print('overflow', await page.evaluate(OVERFLOW), '| small taps', await page.evaluate(TAPS))
        await page.evaluate("()=>openModal('store')"); await page.wait_for_timeout(400)
        print('store locks:', await page.evaluate("()=>[...document.querySelectorAll('.category-item.locked')].map(e=>e.textContent.trim()).slice(0,6)"))
        print('events', await page.evaluate("()=>dataLayer.filter(e=>e.event==='level_complete').map(e=>e.nt_level)"))
        print('console', logs or 'clean')
        await b.close()
asyncio.run(main())
