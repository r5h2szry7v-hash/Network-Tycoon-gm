# Reproduce "kicked back to game home mid-play": a returning player starts playing
# while cloud sync is still booting (slow network), using a stand-in Firebase.
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
GAMES={
 'paws':  dict(start=['#continue-button','#play-button'],keys=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'],playing="()=>!document.getElementById('play-screen').hidden"),
 'flow':  dict(start=['#resume-game-button:not([disabled])','#new-game-button'],pipes=True,playing="()=>document.getElementById('game-home').hidden"),
 'match': dict(start=['#resumeBtn','text=New game'],cards=True,playing="()=>document.getElementById('game').classList.contains('active')"),
}
async def act(page,g):
    cfg=GAMES[g]
    if cfg.get('keys'):
        for k in cfg['keys']: await page.keyboard.press(k); await page.wait_for_timeout(150)
    if cfg.get('pipes'):
        await page.evaluate("()=>document.querySelectorAll('#pipe-grid button.pipe')[0]?.click()")
    if cfg.get('cards'):
        await page.evaluate("()=>{if(typeof deck==='undefined')return;const left=deck.filter(c=>!c.matched&&!c.wildflower);const a=left[0];if(!a)return;const b=left.find(c=>c!==a&&c.value===a.value);for(const c of [a,b])document.querySelector('.card[data-id=\"'+c.id+'\"]')?.click()}")
async def start(page,g):
    for sel in GAMES[g]['start']:
        loc=page.locator(sel)
        if await loc.count() and await loc.first.is_visible():
            await loc.first.click(); return sel
async def main(g,delay):
    async with async_playwright() as p:
        b,ctx=await phone(p); await use_mock_firebase(ctx)
        page=await ctx.new_page(); logs=[]; watch(page,logs)
        await page.goto(BASE+f'/{g}/'); await page.wait_for_timeout(1500)
        # Session 1: play a bit so the guest save reaches the cloud.
        await start(page,g); await page.wait_for_timeout(600); await act(page,g); await page.wait_for_timeout(2500)
        cloud=await page.evaluate("()=>Object.keys(JSON.parse(localStorage.getItem('__mockCloud')||'{}'))")
        print(g,'session 1 cloud docs:',cloud)
        # Session 2: slow network; player starts immediately.
        await page.evaluate(f"()=>{{localStorage.setItem('__mockAuthDelay','{delay}');localStorage.setItem('__mockDbDelay','600')}}")
        await page.reload(); await page.wait_for_timeout(700)
        await page.evaluate("()=>window.__marker='still-here'")
        used=await start(page,g); await page.wait_for_timeout(500)
        for _ in range(8):
            await act(page,g); await page.wait_for_timeout(700)
        await page.wait_for_timeout(delay+1500)
        marker=await page.evaluate("()=>window.__marker||null"); playing=await page.evaluate(GAMES[g]['playing'])
        overlay=await page.evaluate("()=>document.querySelector('.cloud-overlay h2')?.textContent||null")
        print(f'{g}: started with {used}; page reloaded={marker is None}; still in game={playing}; dialog={overlay}')
        await page.screenshot(path=f'{SHOTS}/kick-{g}.png')
        if logs: print('  console',logs[:5])
        await b.close()
if __name__=='__main__': asyncio.run(main(sys.argv[1],int(sys.argv[2]) if len(sys.argv)>2 else 3000))
