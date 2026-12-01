import asyncio,sys,time,json
sys.path.insert(0,'/home/claude/tools')
from common import *
async def perfect(page,delay):
    pairs=await page.evaluate("()=>{const m={};deck.filter(c=>!c.matched).forEach(c=>(m[c.value]=m[c.value]||[]).push(c.id));return Object.values(m)}")
    for a,b in pairs:
        await page.click(f'.card[data-id="{a}"]'); await page.wait_for_timeout(delay)
        await page.click(f'.card[data-id="{b}"]'); await page.wait_for_timeout(delay)
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p); page=await ctx.new_page(); logs=[]; watch(page,logs)
        await page.goto(BASE+'/match/'); await page.click('text=New game'); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{SHOTS}/match-board.png')
        print('overflow',await page.evaluate(OVERFLOW)); print('small taps',await page.evaluate(TAPS))
        print('board',await page.evaluate("()=>{const r=document.getElementById('board').getBoundingClientRect();const c=document.querySelector('.card').getBoundingClientRect();return {boardTop:Math.round(r.top),boardBottom:Math.round(r.bottom),card:[Math.round(c.width),Math.round(c.height)],timer:document.getElementById('timer').textContent,cards:deck.length}}"))
        t0=time.time(); await perfect(page,250); t1=time.time()
        await page.wait_for_selector('#modalCover.open'); t2=time.time()
        print(f'perfect play {t1-t0:.1f}s, last match->modal {t2-t1:.2f}s')
        await page.wait_for_timeout(500); await page.screenshot(path=f'{SHOTS}/match-win.png')
        print('dataLayer',await page.evaluate("()=>dataLayer.filter(e=>e.event&&!String(e.event).startsWith('gtm')).map(e=>[e.event,e.nt_level,e.nt_moves,e.nt_seconds])"))
        await page.click('text=Next round'); await page.wait_for_timeout(600)
        # Mid-round reload: score inflation?
        s0=await page.evaluate("()=>state.score")
        pairs=await page.evaluate("()=>{const m={};deck.forEach(c=>(m[c.value]=m[c.value]||[]).push(c.id));return Object.values(m).filter(x=>x.length==2).slice(0,3)}")
        for a,c in pairs:
            await page.click(f'.card[data-id="{a}"]'); await page.wait_for_timeout(150); await page.click(f'.card[data-id="{c}"]'); await page.wait_for_timeout(300)
        s1=await page.evaluate("()=>state.score")
        await page.reload(); await page.wait_for_timeout(500); await page.click('#resumeBtn'); await page.wait_for_timeout(600)
        s2=await page.evaluate("()=>({score:state.score,level,matches,board:document.getElementById('matchCount').textContent})")
        print(f'score start of round {s0}, after 3 pairs {s1}, after reload+resume {s2}')
        # Race: finish with timer about to expire
        pairs=await page.evaluate("()=>{const m={};deck.filter(c=>!c.matched).forEach(c=>(m[c.value]=m[c.value]||[]).push(c.id));return Object.values(m)}")
        for a,c in pairs[:-1]:
            await page.click(f'.card[data-id="{a}"]'); await page.click(f'.card[data-id="{c}"]'); await page.wait_for_timeout(50)
        a,c=pairs[-1]
        await page.wait_for_function("()=>true")
        # Set the clock so the next tick lands inside the 500 ms win delay
        await page.evaluate("()=>{remaining=1;startClock()}"); await page.wait_for_timeout(700)
        await page.evaluate("([a,c])=>{document.querySelector('.card[data-id=\"'+a+'\"]').click();document.querySelector('.card[data-id=\"'+c+'\"]').click()}",[a,c])
        await page.wait_for_selector('#modalCover.open',timeout=5000); await page.wait_for_timeout(600)
        print('race result:',await page.evaluate("()=>document.querySelector('#modal h2')?.textContent"))
        print('console',logs)
        await b.close()
asyncio.run(main())
