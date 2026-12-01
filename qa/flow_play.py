import asyncio, sys, json, time
sys.path.insert(0,'/home/claude/tools')
from common import *
SOLVE="""async(args)=>{
 const [path,cols,delay]=args; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const dir=(a,b)=>b-a===-cols?'N':b-a===1?'E':b-a===cols?'S':'W';
 let taps=0;
 for(let k=1;k<path.length-1;k++){const i=path[k];const need=[dir(i,path[k-1]),dir(i,path[k+1])].sort().join();
  for(let r=0;r<4;r++){const b=document.querySelector('.pipe[data-index="'+i+'"]');if(!b)break;const m=(b.getAttribute('aria-label')||'').match(/orientation ([NESW]) and ([NESW])/);if(m&&[m[1],m[2]].sort().join()===need)break;b.click();taps++;await sleep(delay)}}
 return {taps};
}"""
async def main(reduced):
    tag='reduced' if reduced else 'full'
    async with async_playwright() as p:
        b,ctx=await phone(p,reduced); page=await ctx.new_page(); logs=[]; watch(page,logs)
        t0=time.time(); await page.goto(BASE+'/flow/',wait_until='load')
        await page.click('#new-game-button'); t_board=time.time()
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{SHOTS}/flow-{tag}-board.png')
        print('overflow',await page.evaluate(OVERFLOW)); print('small taps',await page.evaluate(TAPS))
        path=[10,11,12,17,22,23,24,19,14]
        r=await page.evaluate(SOLVE,[path,5,350]); print('solve',r)
        hud=await page.evaluate("()=>({moves:document.getElementById('move-count').textContent,timer:document.getElementById('timer-count').textContent})"); print('hud',hud)
        await page.screenshot(path=f'{SHOTS}/flow-{tag}-solved.png')
        t1=time.time(); await page.click('#test-button')
        await page.wait_for_selector('#result-modal:not([hidden])',timeout=20000); t2=time.time()
        print(f'test->result modal: {t2-t1:.2f}s')
        await page.wait_for_timeout(300); await page.screenshot(path=f'{SHOTS}/flow-{tag}-win.png')
        dl=await page.evaluate("()=>dataLayer.filter(e=>e.event&&e.event.startsWith&&!e.event.startsWith('gtm')).map(e=>({event:e.event,level:e.nt_level,moves:e.nt_moves,seconds:e.nt_seconds}))"); print('dataLayer',dl)
        save=await page.evaluate("()=>Object.keys(localStorage).map(k=>[k,localStorage.getItem(k).slice(0,200)])"); print('storage',save)
        # Progress then 'New game' on home: does it wipe?
        await page.click('#result-button'); await page.wait_for_timeout(800)
        lvl=await page.evaluate("()=>document.getElementById('level-current').textContent"); print('after next, level',lvl)
        await page.reload(wait_until='load'); await page.wait_for_timeout(800)
        print('home buttons', await page.evaluate("()=>[...document.querySelectorAll('#game-home button')].map(b=>b.textContent.trim()+(b.disabled?' (disabled)':''))"))
        await page.screenshot(path=f'{SHOTS}/flow-{tag}-home-progress.png')
        await page.click('#new-game-button'); await page.wait_for_timeout(400)
        print('confirm shown:',await page.evaluate("()=>document.getElementById('new-game-confirm').open"),'|',await page.text_content('#new-game-confirm-copy'))
        await page.screenshot(path=f'{SHOTS}/flow-{tag}-confirm.png')
        await page.click('#new-game-keep'); await page.wait_for_timeout(400)
        print('after Keep: still home',await page.evaluate("()=>!document.getElementById('game-home').hidden"),'save',await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('greatFlowExpedition'));return [s.levelIndex,s.unlockedLevel]}"))
        await page.click('#new-game-button'); await page.wait_for_timeout(300); await page.click("#new-game-confirm button[value=restart]"); await page.wait_for_timeout(600)
        print('after Start over: level',await page.evaluate("()=>document.getElementById('level-current').textContent"),'save',await page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('greatFlowExpedition'));return [s.levelIndex,s.unlockedLevel,s.coins]}"))
        print('console',logs)
        await b.close()
asyncio.run(main(sys.argv[1]=='reduced'))
