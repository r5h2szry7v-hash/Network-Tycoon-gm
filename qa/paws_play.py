import asyncio,sys,time,json
sys.path.insert(0,'/home/claude/tools')
from common import *
STATE='''()=>{const b=document.getElementById('maze');const tiles=[...b.querySelectorAll('.tile')];if(!tiles.length)return null;
 const W=Math.max(...tiles.map(t=>+t.dataset.x))+1,H=Math.max(...tiles.map(t=>+t.dataset.y))+1;
 const pos=a=>{const m=(a?.style.transform||'').match(/translate3d\\(([-\\d.]+)px, ?([-\\d.]+)px/);if(!m)return null;const t=tiles.find(t=>Math.abs(t.offsetLeft-m[1])<1&&Math.abs(t.offsetTop-m[2])<1);return t?[+t.dataset.x,+t.dataset.y]:null};
 return {W,H,walls:tiles.filter(t=>t.classList.contains('wall')).map(t=>[+t.dataset.x,+t.dataset.y]),
  items:tiles.filter(t=>t.classList.contains('item')).map(t=>[+t.dataset.x,+t.dataset.y,t.querySelector('.collectible').textContent]),
  dog:pos(b.querySelector('.actor.dog')),cats:[...b.querySelectorAll('.actor.cat')].map(pos),
  goal:document.getElementById('objective-count').textContent,lives:document.querySelectorAll('#lives .life:not(.lost)').length,
  done:!document.getElementById('outcome-interlude').hidden||!document.getElementById('result-modal').hidden}}'''
def bfs(s,start,targets,avoid):
    walls={tuple(w) for w in s['walls']}; from collections import deque
    q=deque([tuple(start)]); prev={tuple(start):None}
    while q:
        c=q.popleft()
        if c in targets:
            path=[];
            while prev[c]: path.append(c); c=prev[c]
            return path[::-1]
        for dx,dy in((0,-1),(1,0),(0,1),(-1,0)):
            n=(c[0]+dx,c[1]+dy)
            if 0<=n[0]<s['W'] and 0<=n[1]<s['H'] and n not in walls and n not in prev and n not in avoid: prev[n]=c; q.append(n)
    return None
async def play(page,limit=120):
    t0=time.time(); steps=0
    while time.time()-t0<limit:
        s=await page.evaluate(STATE)
        if not s or s['done']: return s,time.time()-t0,steps
        if not s['dog']: await page.wait_for_timeout(100); continue
        got,req=map(int,s['goal'].split('/'))
        targets={(x,y) for x,y,i in s['items'] if i in '🍪🧸🔔'} if got<req else {(s['W']-2,s['H']-2)}
        avoid=set()
        for c in s['cats']:
            if c:
                for dx,dy in((0,0),(0,-1),(1,0),(0,1),(-1,0)): avoid.add((c[0]+dx,c[1]+dy))
        path=bfs(s,s['dog'],targets,avoid) or bfs(s,s['dog'],targets,set())
        if not path: await page.wait_for_timeout(150); continue
        n=path[0]; d={(0,-1):'ArrowUp',(1,0):'ArrowRight',(0,1):'ArrowDown',(-1,0):'ArrowLeft'}[(n[0]-s['dog'][0],n[1]-s['dog'][1])]
        await page.keyboard.press(d); steps+=1; await page.wait_for_timeout(160)
    return await page.evaluate(STATE),time.time()-t0,steps
async def main(vw,vh,tag):
    async with async_playwright() as p:
        b,ctx=await phone(p)
        await ctx.close(); ctx=await b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2,is_mobile=vw<600,has_touch=vw<600,service_workers='block')
        async def route(r):
            if any(x in r.request.url for x in EXTERNAL): await r.abort()
            else: await r.continue_()
        await ctx.route('**/*',route)
        page=await ctx.new_page(); logs=[]; watch(page,logs)
        await page.goto(BASE+'/paws/'); await page.click('text=Start adventure'); await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{SHOTS}/paws-{tag}-board.png')
        print('overflow',await page.evaluate(OVERFLOW)); print('small taps',await page.evaluate(TAPS))
        print('maze',await page.evaluate("()=>{const r=document.getElementById('maze').getBoundingClientRect();const t=document.querySelector('#maze .tile').getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),w:Math.round(r.width),tile:Math.round(t.width)}}"))
        s=await page.evaluate(STATE); print('dims',s['W'],s['H'],'goal',s['goal'],'cats',s['cats'])
        # Save/resume mid-level
        for _ in range(6):
            s=await page.evaluate(STATE); path=bfs(s,s['dog'],{(x,y) for x,y,i in s['items'] if i=='🍪'},set())
            n=path[0]; d={(0,-1):'ArrowUp',(1,0):'ArrowRight',(0,1):'ArrowDown',(-1,0):'ArrowLeft'}[(n[0]-s['dog'][0],n[1]-s['dog'][1])]
            await page.keyboard.press(d); await page.wait_for_timeout(170)
        before=await page.evaluate(STATE)
        await page.reload(); await page.wait_for_timeout(800)
        print('home buttons after reload',await page.evaluate("()=>[...document.querySelectorAll('#home-screen button, .home button')].filter(b=>!b.hidden&&b.offsetParent).map(b=>b.textContent.trim())"))
        await page.click('#continue-button'); await page.wait_for_timeout(800)
        after=await page.evaluate(STATE)
        print('resume same maze:',before['walls']==after['walls'],'dog',before['dog'],'->',after['dog'],'goal',before['goal'],'->',after['goal'])
        s,secs,steps=await play(page)
        print(f'play result after {secs:.1f}s, {steps} steps: lives {s and s["lives"]} goal {s and s["goal"]} done {s and s["done"]}')
        t=time.time(); await page.wait_for_selector('#result-modal:not([hidden])',timeout=15000); print(f'outcome interlude -> result {time.time()-t:.1f}s')
        await page.wait_for_timeout(500); await page.screenshot(path=f'{SHOTS}/paws-{tag}-result.png')
        print('result',await page.evaluate("()=>document.getElementById('result-title').textContent"))
        # New adventure with progress -> confirmation
        await page.click('#result-actions >> text=Game home'); await page.wait_for_timeout(500)
        await page.click('#play-button'); await page.wait_for_timeout(400)
        print('confirm shown',await page.is_visible('#confirm-new-modal'),'|',await page.text_content('#confirm-new-copy'))
        await page.screenshot(path=f'{SHOTS}/paws-{tag}-confirm.png')
        await page.click('#confirm-new-keep'); await page.wait_for_timeout(300)
        print('after Keep: level kept',await page.evaluate("()=>JSON.parse(localStorage.getItem('pawprintPursuit')).level"),'home visible',await page.is_visible('#play-button'))
        await page.click('#play-button'); await page.click('#confirm-new-restart'); await page.wait_for_timeout(600)
        print('after Start over: level',await page.evaluate("()=>JSON.parse(localStorage.getItem('pawprintPursuit')).level"),'in play',await page.is_visible('#maze'))
        print('dataLayer',await page.evaluate("()=>dataLayer.filter(e=>e.event&&!String(e.event).startsWith('gtm')).map(e=>[e.event,e.nt_level,e.nt_moves,e.nt_seconds])"))
        print('console',logs)
        await b.close()
if __name__ == "__main__":
    asyncio.run(main(int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]))
