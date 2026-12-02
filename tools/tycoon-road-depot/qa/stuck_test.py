import asyncio,sys,json
sys.path.insert(0,'/home/claude/tools')
from common import *
exec(open('dp_test.py').read().split('SCR=')[0].split('from common import *')[1])
async def main():
    async with async_playwright() as p:
        b,ctx=await phone(p);page,logs=await open_save(ctx,'stuck')
        warns=[];page.on('console',lambda m: warns.append(m.text) if 'unrecorded' in m.text else None)
        st=lambda: page.evaluate("()=>{const s=JSON.parse(localStorage.getItem('network-tycoon-prototype-v2'));return {month:s.month,cash:Math.round(s.cash),hist:s.history.length,toast:document.getElementById('toast').classList.contains('hidden')?null:document.getElementById('toast').textContent,date:document.querySelector('[data-rv-date]')?.textContent}}")
        print('start',await st())
        for i in range(24):
            await page.wait_for_timeout(1000);s=await st()
            if s['month']>=12:break
        print('after',s,'| warn',warns,'| errors',[l for l in logs if 'Ledger' in l or 'PAGEERROR' in l] or 'none')
        await b.close()
asyncio.run(main())
