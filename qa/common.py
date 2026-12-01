import asyncio, json, time
from playwright.async_api import async_playwright
BASE='http://localhost:8080'
EXTERNAL=('googletagmanager.com','google-analytics.com','gstatic.com','googleapis.com','firebaseapp.com')
SHOTS='/home/claude/shots'
async def phone(p, reduced=False):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,
        reduced_motion='reduce' if reduced else 'no-preference',service_workers='block',
        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
    async def route(r):
        if any(x in r.request.url for x in EXTERNAL): await r.abort()
        else: await r.continue_()
    await ctx.route('**/*',route)
    return b,ctx
def watch(page,logs):
    def con(m):
        if m.type in('error','warning') and 'ERR_FAILED' not in m.text and 'Service Worker registration blocked' not in m.text and 'cloud services could not start' not in m.text:
            logs.append(f'{m.type}: {m.text[:300]}')
    page.on('console',con)
    page.on('pageerror',lambda e: logs.append(f'PAGEERROR: {str(e)[:300]}'))
TAPS="""()=>[...document.querySelectorAll('button,a,[role=button],input,select,summary')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&r.bottom>0&&r.top<innerHeight}).map(e=>{const r=e.getBoundingClientRect();return {t:(e.getAttribute('aria-label')||e.textContent||e.id||e.className).trim().replace(/\\s+/g,' ').slice(0,40),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w<44||x.h<44)"""
OVERFLOW="""()=>({scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,innerH:innerHeight,over:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&(r.right>innerWidth+1||r.left<-1)&&s.position!=='fixed'&&s.visibility!=='hidden'&&!e.closest('[hidden]')}).slice(0,8).map(e=>e.tagName+'.'+String(e.className).slice(0,30)+'#'+e.id+' L='+Math.round(e.getBoundingClientRect().left)+' R='+Math.round(e.getBoundingClientRect().right))})"""
import os
MOCK='/home/claude/tools/mockfb'
async def use_mock_firebase(ctx):
    async def fb(route):
        name=route.request.url.rsplit('/',1)[-1].split('?')[0]
        await route.fulfill(status=200,content_type='text/javascript',body=open(os.path.join(MOCK,name)).read())
    await ctx.route('https://www.gstatic.com/firebasejs/**',fb)
