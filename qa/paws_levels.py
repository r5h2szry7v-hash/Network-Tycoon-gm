# Pawprint Pursuit levels from a save: cat count, goal, maze size on phone and desktop; plays chosen levels to a win;
# checks that a run saved mid-level by another build (--old <url>) resumes with its own maze, cats and goal.
# Usage: python3 paws_levels.py <url> [--old <old url>] [--play 5,8] <levels…>
import asyncio, sys, json, time
sys.path.insert(0, '/home/claude/tools')
from common import *
from paws_play import STATE, play  # reuse the maze reader and the autoplayer

args = sys.argv[1:]; base = args.pop(0); old = None; to_play = set()
if '--old' in args: i = args.index('--old'); old = args[i + 1]; del args[i:i + 2]
if '--play' in args: i = args.index('--play'); to_play = {int(x) for x in args[i + 1].split(',')}; del args[i:i + 2]
levels = [int(x) for x in args]

async def context(p, vw, vh):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2, is_mobile=vw < 600, has_touch=vw < 600, service_workers='block')
    async def route(r):
        if any(x in r.request.url for x in EXTERNAL): await r.abort()
        else: await r.continue_()
    await ctx.route('**/*', route)
    return b, ctx

async def open_level(ctx, url, level, prefs=None):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    seed = prefs or {'level': level, 'best': level - 1}
    await page.add_init_script("if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem('pawprintPursuit',%s)}" % json.dumps(json.dumps(seed)))
    await page.goto(url + '/paws/', wait_until='load'); await page.wait_for_timeout(700)
    await page.click('#continue-button'); await page.wait_for_timeout(1200)
    return page, logs

async def main():
    async with async_playwright() as p:
        for vw, vh, tag in ((390, 844, 'phone'), (1440, 900, 'desktop')):
            b, ctx = await context(p, vw, vh)
            for lv in levels:
                page, logs = await open_level(ctx, base, lv)
                s = await page.evaluate(STATE)
                line = f"{tag:7} L{lv:>2} maze {s['W']}x{s['H']} cats {len(s['cats'])} goal {s['goal']}"
                if lv in to_play and tag == 'phone':
                    res, secs, steps = await play(page, 150)
                    line += f" | played {secs:.0f}s: done {res and res['done']} lives {res and res['lives']}"
                    await page.wait_for_timeout(1500)
                    line += f" | events {await page.evaluate('()=>dataLayer.filter(e=>e.event===\"level_complete\").map(e=>e.nt_level)')}"
                print(line, '| console', logs or 'clean', '| small taps', await page.evaluate(TAPS) or '[]')
                if lv in (5, 8): await page.screenshot(path=f'{SHOTS}/paws-{tag}-L{lv}.png')
                await page.close()
            await b.close()
        if old:
            b, ctx = await context(p, 390, 844)
            page, _ = await open_level(ctx, old, 4)
            for k in ['ArrowRight', 'ArrowDown', 'ArrowRight']: await page.keyboard.press(k); await page.wait_for_timeout(200)
            before = await page.evaluate(STATE); saved = json.loads(await page.evaluate("()=>{dispatchEvent(new Event('pagehide'));return localStorage.getItem('pawprintPursuit')}"))
            await page.close()
            page, logs = await open_level(ctx, base, 4, prefs=saved)
            after = await page.evaluate(STATE)
            print('old-build run on level 4 resumes: same maze', before['walls'] == after['walls'], '| cats', len(before['cats']), '->', len(after['cats']), '| goal', before['goal'], '->', after['goal'], '| console', logs or 'clean')
            await b.close()

asyncio.run(main())
