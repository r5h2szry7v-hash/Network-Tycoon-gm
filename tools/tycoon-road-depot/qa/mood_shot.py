# Shows the town mood card (dark or light) and audits its text contrast.
import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
saves=json.load(open('/home/claude/work/saves.json'))
mode=sys.argv[1];mood=sys.argv[2] if len(sys.argv)>2 else 'unhappy'
s=json.loads(saves['big']);g=s.get('game',s);g['pendingPeopleMoodNotices']=[{'from':'okay','to':mood,'month':g['month']}];save=json.dumps(s)
prefs=json.dumps({'darkMode':mode=='dark'})
CON="""()=>{const lum=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const bgOf=el=>{for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none'){const m=cs.backgroundImage.match(/rgba?\\([^)]*\\)/);if(m)return m[0]}const b=cs.backgroundColor;if(b&&!/rgba\\(0, 0, 0, 0\\)|transparent/.test(b)){const a=b.match(/[\\d.]+/g);if(a.length<4||Number(a[3])>.5)return b}}return 'rgb(255,255,255)'};
const out=[];for(const el of document.querySelectorAll('#modal-content *')){if(!el.childNodes.length||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const cs=getComputedStyle(el);const L1=lum(cs.color),L2=lum(bgOf(el));const r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);const big=parseFloat(cs.fontSize)>=18.6||(parseFloat(cs.fontSize)>=14&&Number(cs.fontWeight)>=700);if(r<(big?3:4.5))out.push(r.toFixed(2)+' '+el.tagName+'.'+el.className+' "'+el.textContent.trim().slice(0,30)+'" '+cs.color+' on '+bgOf(el))}return out}"""
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page=await ctx.new_page();logs=[];watch(page,logs)
        await page.add_init_script("window.__routeViewDay=0.3;if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('network-tycoon-prototype-v2',%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}));localStorage.setItem('network-tycoon-player-preferences-v1',%s)}"%(json.dumps(save),json.dumps(prefs)))
        await page.goto(BASE+'/tycoon/');await page.wait_for_timeout(1400);await page.evaluate("()=>document.getElementById('resume-game').click()");await page.wait_for_timeout(1800)
        title=await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-content').textContent.slice(0,60)")
        print('modal:',title)
        await page.screenshot(path=f'/home/claude/shots/mood-{mode}-{mood}.png')
        print('low contrast:',await page.evaluate(CON));print('console',logs or 'clean');await b.close()
asyncio.run(main())
