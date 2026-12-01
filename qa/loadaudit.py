import asyncio, json, sys, time
from playwright.async_api import async_playwright
BASE='http://localhost:8080'
EXTERNAL=('googletagmanager.com','google-analytics.com','gstatic.com','googleapis.com','firebaseapp.com','firebase')
PROFILES={'fast':None,'slow4g':dict(latency=150,down=1.6e6/8,up=750e3/8,cpu=4)}
async def run(game, prof, cold=True):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,
            user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',service_workers='block')
        page=await ctx.new_page()
        logs=[]; reqs=[]; ext=[]
        page.on('console',lambda m: logs.append(f'{m.type}: {m.text}') if m.type in('error','warning') else None)
        page.on('pageerror',lambda e: logs.append(f'PAGEERROR: {e}'))
        async def route(r):
            if any(x in r.request.url for x in EXTERNAL): ext.append(r.request.url[:100]); await r.abort()
            else: await r.continue_()
        await page.route('**/*',route)
        cdp=await ctx.new_cdp_session(page)
        await cdp.send('Network.enable')
        sizes={}
        cdp.on('Network.loadingFinished',lambda e: sizes.__setitem__(e['requestId'],e['encodedDataLength']))
        urls={}
        cdp.on('Network.responseReceived',lambda e: urls.__setitem__(e['requestId'],(e['response']['url'],e['type'])))
        pr=PROFILES[prof]
        if pr:
            await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':pr['latency'],'downloadThroughput':pr['down'],'uploadThroughput':pr['up']})
            await cdp.send('Emulation.setCPUThrottlingRate',{'rate':pr['cpu']})
        await page.add_init_script("""window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
        window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});
        window.__lt=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true})}catch(e){}""")
        t0=time.time()
        await page.goto(f'{BASE}/{game}/',wait_until='load',timeout=120000)
        await page.wait_for_timeout(4000)
        m=await page.evaluate("""()=>{const n=performance.getEntriesByType('navigation')[0];const fcp=performance.getEntriesByName('first-contentful-paint')[0];
          const de=document.documentElement;
          const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.right>innerWidth+1&&s.position!=='fixed'&&s.visibility!=='hidden'}).slice(0,8).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,30)+'#'+e.id+' r='+Math.round(e.getBoundingClientRect().right));
          return {ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),fcp:fcp?Math.round(fcp.startTime):null,lcp:Math.round(window.__lcp),cls:+window.__cls.toFixed(3),longtask_ms:Math.round(window.__lt),
          scrollW:de.scrollWidth,scrollH:de.scrollHeight,overflow:over}}""")
        await page.screenshot(path=f'/home/claude/shots/{game}-{prof}-load.png')
        tot=sum(sizes.values())
        items=sorted(((sizes.get(k,0),u[0].replace(BASE,''),u[1]) for k,u in urls.items()),reverse=True)
        print(json.dumps({'game':game,'profile':prof,**m,'requests':len(urls),'transfer_KB':round(tot/1024,1),'blocked_external':len(ext),'console':logs[:30]},indent=1))
        for s,u,t in items[:14]: print(f'   {s/1024:8.1f} KB  {t:10s} {u[:90]}')
        await b.close()
async def main():
    for g in sys.argv[2:]:
        await run(g, sys.argv[1])
asyncio.run(main())
