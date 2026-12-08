"""Accessibility audit of the road and Depot: tap targets under 44 px, controls without names,
the canvas alternative (road list), keyboard focus on cards and sheets."""
import asyncio, sys, json
from common import *
saves = json.load(open('saves.json'))
KEY = 'network-tycoon-prototype-v2'
SCOPE_TAPS = TAPS.replace('.filter(x=>x.w<44||x.h<44)','.filter(x=>(x.w<44||x.h<44)&&x.w>1)').replace("document.querySelectorAll('button,a,[role=button],input,select,summary')", "document.querySelectorAll('#route-view button,#route-view a,#route-view [role=button],#route-view input,#route-view select,.nt-coach button,.rv-card button')")
NONAME = "()=>[...document.querySelectorAll('#route-view button,#route-view a,#route-view [role=button]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!(e.getAttribute('aria-label')||e.textContent.replace(/[\\p{Extended_Pictographic}\\s‹›×]/gu,'').trim())}).map(e=>e.outerHTML.slice(0,90))"

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        page = await ctx.new_page(); logs = []; watch(page, logs)
        await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'quick',hintSeen:true}))}" % (json.dumps(KEY), json.dumps(saves['big'])))
        await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1500)
        await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1300)
        await page.evaluate("()=>document.querySelectorAll('.nt-event-reaction button').forEach(b=>b.click())")
        await page.wait_for_timeout(1500)
        report = {}
        async def audit(name):
            await page.wait_for_timeout(350)
            small = await page.evaluate(SCOPE_TAPS); noname = await page.evaluate(NONAME)
            if small or noname: report[name] = {'small': small[:10], 'noname': noname[:5]}
        await audit('road')
        alt = await page.evaluate("()=>[...document.querySelectorAll('[data-rv-alt] button')].map(b=>b.textContent.trim())")
        print('road list for screen readers:', alt if alt else 'MISSING')
        if alt:
            # keyboard: focus the first road button, press Enter, focus should land in the card; Escape closes and returns focus
            await page.focus('[data-rv-alt] button'); await page.keyboard.press('Enter'); await page.wait_for_timeout(300)
            inside = await page.evaluate("()=>!!document.activeElement?.closest('.rv-card')")
            await page.screenshot(path=f'{SHOTS}/a11y-road-card.png')
            await audit('road-card')
            await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
            back = await page.evaluate("()=>!!document.activeElement?.closest('[data-rv-alt]')&&!document.querySelector('.rv-card')")
            print('card: focus moves in', inside, '| Escape closes and returns focus', back)
            await page.focus('[data-rv-alt] button'); await page.screenshot(path=f'{SHOTS}/a11y-road-focus.png')
        await page.click('[data-rv-depot]'); await page.wait_for_timeout(700); await audit('depot')
        await page.evaluate("()=>document.querySelector('.dp-main').scrollTop=9999"); await audit('depot-bottom')
        # Phase 4: the three tabs and the Journal
        for t in ['build', 'crew', 'money']:
            await page.click(f'[data-dp-tab={t}]'); await page.wait_for_timeout(250)
            focus = await page.evaluate("()=>document.activeElement?.dataset?.dpTab||document.activeElement?.tagName")
            await audit(f'tab-{t}')
            if t == 'crew': print('tab keeps focus on its button:', focus)
        await page.click('[data-dp-journal]'); await page.wait_for_timeout(250)
        jf = await page.evaluate("()=>document.activeElement?.id"); await audit('journal'); print('journal opens with focus on:', jf)
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        await page.click('[data-dp-tab=build]'); d = await page.evaluate("()=>document.querySelector('[data-dp-district]').dataset.dpDistrict")
        await page.click(f'[data-dp-district="{d}"]'); await audit('district')
        print('a11y', json.dumps(report, indent=1, ensure_ascii=False) if report else 'no small targets or unnamed controls', '| console', logs or 'clean')
        await b.close()
asyncio.run(main())
