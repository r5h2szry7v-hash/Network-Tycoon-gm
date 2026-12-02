import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
exec(open('dp_test.py').read().split('async def main')[0].split('from common import *')[1])
CARD="()=>{const c=document.querySelector('.rv-card');return c?{title:c.querySelector('strong').textContent,badge:c.querySelector('b').textContent,acts:[...c.querySelectorAll('[data-rv-act]')].map(b=>b.textContent+(b.disabled?' (off)':''))}:null}"
MODAL="()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent"
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page,logs=await open_save(ctx,'card');await closemodal(page)
        await page.evaluate("()=>window.__routeView.card('east')");await page.wait_for_timeout(300);print('east',await page.evaluate(CARD));await page.screenshot(path=f'{SHOTS}/card-east.png')
        await page.click('.rv-card [data-rv-act="0"]');await page.wait_for_timeout(400);print(' ->',await page.evaluate(MODAL));await closemodal(page)
        await page.evaluate("()=>window.__routeView.card('harbor','rival')");await page.wait_for_timeout(300);c=await page.evaluate(CARD);print('harbor van',c)
        i=[k for k,a in enumerate(c['acts']) if a.startswith('⚔')][0];await page.click(f'.rv-card [data-rv-act="{i}"]');await page.wait_for_timeout(400);print(' ->',await page.evaluate(MODAL));await closemodal(page)
        await page.evaluate("()=>window.__routeView.card('square')");await page.wait_for_timeout(300);c=await page.evaluate(CARD);print('square',c)
        await page.click('.rv-card [data-rv-act="0"]');await page.wait_for_timeout(500);print(' -> screen',await page.evaluate("()=>[document.querySelector('.rv-frame').dataset.screen,document.querySelector('.dp-sheet-head h2')?.textContent]"));await page.screenshot(path=f'{SHOTS}/card-to-depot.png')
        print('console',logs or 'clean');await b.close()
asyncio.run(main())
