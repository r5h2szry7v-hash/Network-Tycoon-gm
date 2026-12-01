# Bytes the server sends for a first visit (page + service worker install + background caching),
# then for a return visit after a new deploy with one changed file.
import asyncio,sys,time,os,json
sys.path.insert(0,'/home/claude/tools')
from common import EXTERNAL,use_mock_firebase
from playwright.async_api import async_playwright
import re
OFFLINE_TITLE=re.search(r'<title>([^<]*)',open('/home/claude/build/public/offline.html').read()).group(1)
def read_log(path,since):
    tot=0;rows=[]
    if not os.path.exists(path): return 0,[]
    for line in open(path):
        t,n,u=line.split(' ',2); t=int(t); n=int(n)
        if t>=since: tot+=n; rows.append((t-since,n,u.strip()))
    return tot,rows
async def visit(port,log,game,save_data=False,wait=45,redeploy=None):
    base=f'http://localhost:{port}'
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='allow')
        async def route(r):
            if any(x in r.request.url for x in EXTERNAL): await r.abort()
            else: await r.continue_()
        await ctx.route('**/*',route); await use_mock_firebase(ctx)
        if save_data:
            await ctx.add_init_script("Object.defineProperty(navigator,'connection',{configurable:true,get:()=>({saveData:true,effectiveType:'4g',addEventListener(){}})})")
        page=await ctx.new_page()
        t0=int(time.time()*1000)
        await page.goto(f'{base}/{game}/'); await page.wait_for_timeout(wait*1000)
        first,rows=read_log(log,t0)
        early=sum(n for dt,n,u in rows if dt<10000)
        out={'first_visit_KB':round(first/1024),'first_10s_KB':round(early/1024),'requests':len(rows)}
        out['cached_entries']=await page.evaluate("async()=>{let n=0;for(const k of await caches.keys()){n+=(await (await caches.open(k)).keys()).length}return n}")
        if redeploy:
            redeploy()
            t1=int(time.time()*1000)
            await page.reload(); await page.wait_for_timeout(wait*1000)
            upd,rows2=read_log(log,t1)
            out['after_deploy_KB']=round(upd/1024); out['after_deploy_requests']=len(rows2)
            out['new_worker_waiting']=await page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration('/');return !!(r&&r.waiting)}")
        # offline first open of other games
        if not save_data:
            await ctx.set_offline(True); res={}
            for g in ['flow','match','paws','rescue','starlight','tinker','tycoon']:
                try:
                    await page.goto(f'{base}/{g}/',timeout=15000); await page.wait_for_timeout(600)
                    res[g]='ok' if await page.evaluate("()=>!document.querySelector('[data-offline-page]') && document.title!==OFFLINE_TITLE".replace('OFFLINE_TITLE',repr(OFFLINE_TITLE))) else 'OFFLINE PAGE'
                except Exception as e: res[g]='fail'
            out['offline_open']=res
        await b.close()
    return out
import shutil,subprocess
def make_redeploy(src,dst):
    def go():
        tmp='/tmp/src-v2'; shutil.rmtree(tmp,ignore_errors=True); shutil.copytree(src,tmp,ignore=shutil.ignore_patterns('.git'))
        with open(tmp+'/public/match/index.html','a') as f: f.write('\n<!-- release 2 -->\n')
        subprocess.run(['python3','/home/claude/tools/build.py',tmp,dst],env={**os.environ,'VERSION':'release2abcdef'},check=True,capture_output=True)
    return go
if __name__=='__main__':
    port,log,game=int(sys.argv[1]),sys.argv[2],sys.argv[3]
    rd=make_redeploy(sys.argv[sys.argv.index('--redeploy')+1],sys.argv[sys.argv.index('--redeploy')+2]) if '--redeploy' in sys.argv else None
    print(json.dumps(asyncio.run(visit(port,log,game,save_data='--save-data' in sys.argv,redeploy=rd))))
