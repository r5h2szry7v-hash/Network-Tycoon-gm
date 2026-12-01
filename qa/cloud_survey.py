import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
GAMES=['flow','match','paws','rescue','starlight','tinker','tycoon','rebuild','']
Q="""()=>[...document.querySelectorAll('.nt-sync,[data-cloud-login],.cloud-account-button')].map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {cls:e.className,text:e.textContent.trim(),x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),pos:s.position,bg:s.backgroundColor,border:s.borderTopWidth+' '+s.borderTopColor,radius:s.borderTopLeftRadius,font:s.fontSize+' '+s.fontWeight+' '+s.fontFamily.slice(0,20),visible:r.width>0&&s.visibility!=='hidden',parent:e.parentElement.className.slice(0,40)}})"""
async def main(vw,vh,tag):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2,is_mobile=vw<600,has_touch=vw<600,service_workers='block')
        async def route(r):
            if any(x in r.request.url for x in EXTERNAL): await r.abort()
            else: await r.continue_()
        await ctx.route('**/*',route); await use_mock_firebase(ctx)
        page=await ctx.new_page()
        for g in GAMES:
            await page.goto(BASE+f'/{g}'+('/' if g else '')); await page.wait_for_timeout(1800)
            await page.evaluate("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
            print((g or 'picker').ljust(9),json.dumps(await page.evaluate(Q)))
            await page.screenshot(path=f'{SHOTS}/cloud-{g or "picker"}-{tag}.png')
        await b.close()
asyncio.run(main(int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]))
