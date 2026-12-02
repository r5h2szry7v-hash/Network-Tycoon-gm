# Play chosen Great Flow levels in a headless phone browser: open each level from a save,
# screenshot it, solve it by tapping tiles like a player, check the win and analytics.
# Also checks that a run saved on an OLDER layout of a level (old build) restarts on the new board.
# Usage: python3 flow_levels_play.py <base url> <new flow html> [--old-html <old flow html> --stale <level>] <levels…>
import asyncio, sys, json, subprocess, time
sys.path.insert(0, '/home/claude/tools')
from common import *

args = sys.argv[1:]
base, new_html = args[0], args[1]; args = args[2:]
old_html = stale = None
if '--old-html' in args: i = args.index('--old-html'); old_html = args[i + 1]; del args[i:i + 2]
if '--stale' in args: i = args.index('--stale'); stale = int(args[i + 1]); del args[i:i + 2]
levels = [int(x) for x in args]
needs_for = lambda html, lv: json.loads(subprocess.check_output(['node', '/home/claude/tools/flow_level_needs.js', html, *map(str, lv)]))
NEW = needs_for(new_html, sorted(set(levels + ([stale] if stale else []))))
OLD = needs_for(old_html, [stale]) if stale else {}

SOLVE = """async(needs)=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));let taps=0;const stuck=[];
 const ok=(label,n)=>{if(n.kind==='gate')return label.startsWith('Open sluice gate');if(n.kind==='leak')return label.includes('sealed and aligned');
  if(n.kind==='valve')return label.includes('inlet '+n.inlet+' to');const m=label.match(/orientation ([NESW](?: and [NESW])+)/);return !!m&&m[1].split(' and ').sort().join()===n.ports};
 for(const [cell,n] of Object.entries(needs)){let done=false;
  for(let r=0;r<5;r++){const b=document.querySelector('.pipe[data-index="'+cell+'"]');if(!b)break;if(ok(b.getAttribute('aria-label')||'',n)){done=true;break}b.click();taps++;await sleep(260)}
  if(!done)stuck.push(cell)}
 return {taps,stuck};
}"""

def seed(level, run=None):
    s = {'coins': 500, 'firstClear': True, 'bulbHints': 3, 'extraLifeHints': 3, 'levelIndex': level - 1, 'unlockedLevel': level - 1, 'run': run}
    return "if(!sessionStorage.getItem('qaSeeded')){sessionStorage.setItem('qaSeeded','1');localStorage.setItem('greatFlowExpedition', %s)}" % json.dumps(json.dumps(s))

async def play(ctx, level, shot_name, run=None, expect_fresh=False):
    page = await ctx.new_page(); logs = []; watch(page, logs)
    await page.add_init_script(seed(level, run))
    await page.goto(base + '/flow/', wait_until='load'); await page.wait_for_timeout(600)
    label = await page.text_content('#resume-game-button')
    await page.click('#resume-game-button'); await page.wait_for_timeout(1300)
    info = await page.evaluate("()=>({level:document.getElementById('level-current').textContent,tiles:document.querySelectorAll('#pipe-grid .tile').length,cols:getComputedStyle(document.getElementById('pipe-grid')).getPropertyValue('--pipe-cols'),timer:document.getElementById('timer-count').textContent,moves:document.getElementById('move-count').textContent,guide:document.getElementById('guide-copy').textContent})")
    print(f'L{level} resume button "{label.strip()}" ->', info)
    print('  overflow', await page.evaluate(OVERFLOW), '| small taps', await page.evaluate(TAPS))
    if shot_name: await page.screenshot(path=f'{SHOTS}/{shot_name}.png')
    want = NEW[str(level)]
    built = await page.evaluate("()=>[...document.querySelectorAll('#pipe-grid .pipe')].map(b=>+b.dataset.index).filter(Number.isFinite).sort((a,b)=>a-b)")
    expected = sorted(int(c) for c, t in want['tiles'].items() if t['kind'] != 'bridge')
    print('  board matches new layout:', built == expected, f'({len(built)} tappable tiles)')
    if expect_fresh: print('  fresh restart (full timer, 0 moves):', int(info['timer'].split(':')[-1]) + 60 * int(info['timer'].split(':')[0]) >= 58 and int(info['moves']) == 0, info['timer'], info['moves'])
    r = await page.evaluate(SOLVE, want['needs']); print('  solve', r)
    t1 = time.time(); await page.click('#test-button')
    await page.wait_for_selector('#result-modal:not([hidden])', timeout=25000)
    await page.wait_for_timeout(400)
    title = await page.text_content('#result-title'); copy = await page.text_content('#result-copy')
    print(f'  result after {time.time() - t1:.1f}s: {title} | {copy[:90]}')
    if shot_name: await page.screenshot(path=f'{SHOTS}/{shot_name}-win.png')
    dl = await page.evaluate("()=>dataLayer.filter(e=>e.event==='level_complete'||e.event==='game_start').map(e=>({event:e.event,level:e.nt_level,moves:e.nt_moves,seconds:e.nt_seconds}))")
    print('  analytics', dl)
    button = (await page.text_content('#result-button')).strip()
    if button == 'Next location':
        await page.click('#result-button'); await page.wait_for_timeout(900)
        print(f'  "{button}" ->', 'level', await page.text_content('#level-current'), '|', await page.text_content('.chapter-bar h1, .chapter-name, #chapter-name') if await page.query_selector('.chapter-bar h1, .chapter-name, #chapter-name') else '')
    else: print(f'  result button: "{button}"')
    print('  console', logs or 'clean')
    await page.close()
    return 'Beautiful' in title or 'complete' in title

async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p)
        results = []
        for lv in levels: results.append(await play(ctx, lv, f'flow-L{lv}'))
        if stale:
            old_tiles = OLD[str(stale)]['tiles']
            run = {'levelIndex': stale - 1, 'seconds': 31, 'lives': 2, 'moves': 9, 'tiles': old_tiles}
            print(f'--- stale save: level {stale} run saved on the old {OLD[str(stale)]["rows"]}x{OLD[str(stale)]["cols"]} board ({len(old_tiles)} tiles)')
            results.append(await play(ctx, stale, f'flow-L{stale}-stale', run=run, expect_fresh=True))
        print('ALL WON' if all(results) else 'FAILURES', results)
        await b.close()

asyncio.run(main())
