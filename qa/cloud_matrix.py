# Cloud-save safety matrix for every game page, using the stand-in Firebase.
#  S1 reported bug: device saves while sync is starting; cloud unchanged elsewhere -> no reload, device copy uploaded.
#  S2 real conflict mid-play: another device saved newer progress; player is playing -> no reload, prompt, cloud kept until choice.
#  S3 newer cloud before any play -> restore + one reload (safe: nothing played yet).
import asyncio,sys,json,time
sys.path.insert(0,'/home/claude/tools')
from common import *
GAMES=[('flow','greatFlowExpedition','greatFlowExpedition'),('match','matchGarden','matchGarden'),('paws','pawprintPursuit','pawprintPursuit'),
 ('rescue','critterRescue','critterRescue.campaignWins'),('starlight','starlightTracer','starlightTracer'),('tinker','tinkerFactory','tinkerFactory'),
 ('tycoon','networkTycoon','network-tycoon-prototype-v2'),('rebuild','networkTycoonChallengeLoop','network-tycoon-challenge-save-v1')]
DOC=lambda gid:f'users/u1/saves/{gid}'
async def cloud(page,gid):
    return await page.evaluate("(r)=>JSON.parse(localStorage.getItem('__mockCloud')||'{}')[r]||null",DOC(gid))
async def setdelay(page,ms):
    await page.evaluate(f"()=>{{localStorage.setItem('__mockAuthDelay','{ms}');localStorage.setItem('__mockDbDelay','400')}}")
async def mark(page): await page.evaluate("()=>window.__marker=1")
async def reloaded(page): return await page.evaluate("()=>!window.__marker")
async def play(page,g):
    if g=='flow':
        for sel in ('#resume-game-button:not([disabled])','#new-game-button'):
            if await page.locator(sel).count() and await page.locator(sel).first.is_visible(): await page.click(sel); break
        await page.wait_for_timeout(200); await page.evaluate("()=>document.querySelector('#pipe-grid button.pipe')?.click()")
    else:
        await page.mouse.click(12,700)
async def edit(page,key):
    await page.evaluate("(k)=>{const v=localStorage.getItem(k);localStorage.setItem(k,(v??'{}')+' ')}",key)
async def other_device(page,gid,key):
    await page.evaluate("""([r,k])=>{const s=JSON.parse(localStorage.getItem('__mockCloud')||'{}');const d=s[r];const raw=d.payload[k]??'{}';let next;
      try{const v=JSON.parse(raw);if(v&&typeof v==='object'&&!Array.isArray(v)){v.__otherDevice=(v.__otherDevice||0)+1;next=JSON.stringify(v)}}catch{}
      d.payload={...d.payload,[k]:next??raw+'\\n'};d.updatedAtMs=Date.now();localStorage.setItem('__mockCloud',JSON.stringify(s))}""",[DOC(gid),key])
async def run(g,gid,key):
    out={}
    async with async_playwright() as p:
        b,ctx=await phone(p); await use_mock_firebase(ctx); page=await ctx.new_page(); logs=[]; watch(page,logs)
        await page.goto(BASE+f'/{g}/'); await page.wait_for_timeout(1500)
        if g=='flow': await play(page,g)
        else: await edit(page,key)
        await page.wait_for_timeout(2000)
        c=await cloud(page,gid); out['setup']='cloud doc' if c else 'NO CLOUD DOC'
        # S1
        await setdelay(page,2500); await page.reload(); await page.wait_for_timeout(500); await mark(page)
        await play(page,g); await edit(page,key); await page.wait_for_timeout(5000)
        local=await page.evaluate("(k)=>localStorage.getItem(k)",key); c=await cloud(page,gid)
        out['S1']=dict(reloaded=await reloaded(page),prompt=await page.locator('.cloud-prompt').count(),uploaded=bool(c) and c['payload'].get(key)==local)
        # S2
        before=await cloud(page,gid); await other_device(page,gid,key); other=(await cloud(page,gid))['payload'][key]
        await page.reload(); await page.wait_for_timeout(500); await mark(page)
        await play(page,g); await edit(page,key); await page.wait_for_timeout(5000)
        c=await cloud(page,gid)
        s2=dict(reloaded=await reloaded(page),prompt=await page.locator('.cloud-prompt').count(),dialog=await page.locator('.cloud-overlay').count(),cloud_kept=c['payload'][key]==other)
        await page.wait_for_timeout(1500); c=await cloud(page,gid); s2['cloud_kept_after_more_saves']=c['payload'][key]==other
        if g=='flow':
            await page.evaluate("()=>document.querySelector('.portfolio-shell__game-home').click()"); await page.wait_for_timeout(1500)
            s2['home_dialog']=await page.locator('.cloud-overlay h2').all_text_contents()
            if s2['home_dialog']:
                await page.click("text=Keep this device's progress"); await page.wait_for_timeout(800)
                local=await page.evaluate("(k)=>localStorage.getItem(k)",key); c=await cloud(page,gid)
                s2['keep_uploads_device']=c['payload'][key]==local
        if s2['prompt']:
            await page.screenshot(path=f'{SHOTS}/prompt-{g}.png')
            await page.evaluate("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); await page.click('[data-cloud-keep]'); await page.wait_for_timeout(800)
            local=await page.evaluate("(k)=>localStorage.getItem(k)",key); c=await cloud(page,gid)
            s2['keep_uploads_device']=c['payload'][key]==local; s2['prompt_gone']=await page.locator('.cloud-prompt').count()==0
        out['S2']=s2
        # S3
        await page.wait_for_timeout(2000); await page.goto(BASE+'/version.json')
        await other_device(page,gid,key); other=(await cloud(page,gid))['payload'][key]
        await setdelay(page,800); await page.goto(BASE+f'/{g}/'); await page.wait_for_timeout(300); await mark(page)
        await page.wait_for_timeout(4500)
        local=await page.evaluate("(k)=>localStorage.getItem(k)",key)
        out['S3']=dict(reloaded_once=await reloaded(page),restored=(a:=local)==other or ('__otherDevice' in (a or '') and __import__('json').loads(a).get('__otherDevice')==__import__('json').loads(other).get('__otherDevice')),prompt=await page.locator('.cloud-prompt').count(),dialog=await page.locator('.cloud-overlay h2').all_text_contents(),meta=await page.evaluate('(id)=>localStorage.getItem("__firebaseCloudMeta_"+id)',gid),cloudT=(await cloud(page,gid))['updatedAtMs'])
        out['errors']=[l for l in logs if 'PAGEERROR' in l or 'error' in l][:3]
        await b.close()
    print(g.ljust(9),json.dumps(out))
async def main():
    sel=sys.argv[1:] or [g[0] for g in GAMES]
    for g in GAMES:
        if g[0] in sel: await run(*g)
if __name__=="__main__": asyncio.run(main())
