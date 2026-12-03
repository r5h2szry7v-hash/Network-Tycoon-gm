"""Opens every pop-up card type (everything that goes through openModal) and checks text contrast (WCAG AA).
The page is served as built, plus a test-only line that exposes the card functions on window.__ntPop.
Each card is scrolled through so text below the fold is checked too.
usage: python3 popup_sweep.py dark|light [--shots] [--verbose] [--owners] [--only name,name]
Prints a line for each card that fails ("card: <name> N low|not opened|error ...", --verbose for all) and a "popup contrast" summary.
In dark mode it also flags bright panels left inside a pop-up ("glare ...")."""
import asyncio, sys, json, re
sys.path.insert(0, '/home/claude/tools')
from common import *
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from pixel_contrast import pixel_contrast
saves = json.load(open('/home/claude/work/saves.json'))
KEY = 'network-tycoon-prototype-v2'; PREF = 'network-tycoon-player-preferences-v1'
MODE = sys.argv[1] if len(sys.argv) > 1 else 'dark'; SHOTS_ON = '--shots' in sys.argv
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
CONTRAST = re.search(r'CONTRAST = r"""(.*?)"""', open('/home/claude/work/contrast_sweep.py').read(), re.S).group(1).replace('←→·•✓]', '←→·•✓\\u{FE0F}\\u{200D}]')  # emoji with variation selectors are pictures, not text

FUNCS = ('showCEOInsights showTownspeopleInsights showTerritoryOpportunities showNetworkCareDesk showCashFlowDesk '
         'showReputationDesk showInventory openTerritorySupplyShop prepareTerritoryItemUse useTerritorySupplyItem showMapFinds showBankruptcy '
         'showActionSplash showMetricMilestone showBuildCelebration chooseCrisisTiming showCrisisEvent showDecision '
         'confirmPurchaseFunding showWorldEvent showStrategicEvent showRepairOptions showArcadeHub showMapArcadeHub '
         'showAcquisitionDesk showRegionalManagement showDiscoveryCenter showReadyCrewCenter showCrewCosts arcadeEnd '
         'showGreenfieldFunding showSettings showRivalPressure showAchievementCabinet showLegacyCollection showCareer '
         'showVictoryFramework showLegacyReport showGrandFinale showFinaleNewGameConfirmation showConstructionPlanner '
         'showOpportunityDesk showShop showFinancing showWorldOverview showCommunityStories presentYearReview '
         'presentSpeedWave showSpeedDesk launchRivalRelay byId localDistrict').split()
HOOK = ';try{window.__ntPop={' + ','.join(f'{f}:(...a)=>{f}(...a)' for f in FUNCS) + \
       ',run:c=>eval(c),game:()=>game,setGame:f=>f(game),openModal:(...a)=>openModal(...a),setAward:a=>{greenfieldPendingAward=a},'+\
       'grow:n=>{for(let i=0;i<n;i++){game.cash+=5e6;game=expandFrontier(game,6)}game.districts.forEach((d,i)=>{if(i%12===0&&d.status!=="active"){d.status="active";d.technology=d.technology||"fiber";d.subscribers=d.subscribers||20;d.capacity=d.capacity||100}})}}}catch(e){console.warn("ntPop hook",e.message)}'

# name -> (save, JS run inside the page with P=window.__ntPop, g=game, act=first active district id)
EV = lambda t, extra='': f"P.setGame(g=>{{g.pendingDecision={{type:'{t}',districtId:act,title:'Test {t}',description:'A test card for {t}.',cost:1200{extra}}}}});P.showDecision()"
CR = lambda k: f"P.setGame(g=>{{g.pendingDecision={{type:'crisis',districtId:act,title:'Test {k}',description:'Test crisis.',cost:0,crisis:{{kind:'{k}',severity:2,affectedDistrictIds:[act],recoveryCards:[-2,-1,1,2,3]}}}}}});P.showDecision()"
# Dark mode only: panels inside a pop-up that still paint a bright fill (any solid or gradient stop with luminance > .55).
# Game pieces (puzzle tiles, cards) and earned trophies (collectibles) are allowed to stay bright.
GLARE = r"""()=>{const parse=c=>{const m=c.match(/[\d.]+/g);return m?{rgb:m.slice(0,3).map(Number),a:m[3]===undefined?1:+m[3]}:null};
const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const out=[];for(const e of document.querySelectorAll('#modal-content *, #modal-choices *')){const r=e.getBoundingClientRect(),s=getComputedStyle(e);
 if(e.closest('.circuit-tile,.match3-tile,.recovery-card,.crisis-pair-card,.cabinet-trophy.earned,.greenfield-match-tile,.map-word-cell,.map-spot-scenes,.map-sudoku-grid,.map-domino-tile,.match-tile,.chance-box,.greenfield-battle-cell,.greenfield-hidden-cell,.sealed-offers'))continue;
 if(r.width<60||r.height<24||r.bottom<0||r.top>innerHeight||s.visibility==='hidden'||+s.opacity<.3||e.closest('.hidden,[hidden]'))continue;
 const cols=[parse(s.backgroundColor),...[...(s.backgroundImage||'').matchAll(/rgba?\([^)]*\)/g)].map(x=>parse(x[0]))].filter(c=>c&&c.a>.6);
 if(cols.some(c=>lum(c.rgb)>.55))out.push(e.tagName.toLowerCase()+'.'+[...e.classList].join('.')+' '+Math.round(r.width)+'x'+Math.round(r.height))}
return [...new Set(out)]}"""
NO_TAP = {'new company', 'finale new game', 'bankruptcy', 'grand finale', 'settings', 'funding'}  # tapping these would end or reset the test game
CARDS = [
    ('ceo', 'big', 'P.showCEOInsights()'), ('townspeople', 'big', 'P.showTownspeopleInsights()'),
    ('opportunities', 'big', 'P.showTerritoryOpportunities()'), ('network care', 'big', 'P.showNetworkCareDesk()'),
    ('cash flow', 'big', 'P.showCashFlowDesk()'), ('reputation', 'big', 'P.showReputationDesk()'),
    ('inventory', 'big', 'P.showInventory()'), ('supply shop', 'big', 'P.openTerritorySupplyShop()'),
    ('map finds', 'big', "P.showMapFinds(act,P.byId(act).name)"),
    ('bankruptcy', 'big', 'P.showBankruptcy()'),
    ('action splash', 'big', "P.showActionSplash('Test result','<p>Your crew finished the job.</p>',{icon:'✨'})"),
    ('milestone', 'big', "P.showMetricMilestone({kind:'cash',threshold:100000})"),
    ('build celebration', 'big', "P.showBuildCelebration([{district:P.localDistrict(act),kind:'build'}])"),
    ('storm', 'big', EV('storm')), ('failure', 'big', EV('failure')),
    ('competitor', 'big', EV('competitor')), ('opportunity', 'big', EV('opportunity')),
    ('housing', 'big', EV('housing')), ('contract', 'big', EV('contract')), ('labor', 'big', EV('labor')),
    ('downturn', 'big', EV('downturn')), ('grant', 'big', EV('grant')),
    ('crisis weather', 'big', CR('weather')), ('crisis poaching', 'big', CR('poaching')), ('crisis malware', 'big', CR('malware')),
    ('crisis backbone', 'big', CR('backbone')), ('crisis equipment', 'big', CR('equipment')),
    ('funding', 'big', "P.confirmPurchaseFunding('Test purchase',900000,()=>{})"),
    ('repairs', 'outage', "P.setGame(g=>{const d=g.districts.find(d=>d.id===act);d.deferredRepair=d.deferredRepair||{cost:12000,title:'Storm damage',monthsDeferred:1}});P.showRepairOptions(act)"),
    ('arcade', 'big', 'P.showArcadeHub()'), ('map arcade', 'big', 'P.showMapArcadeHub()'),
    ('arcade end', 'big', "P.run(\"game=startArcadeAttempt(game,'circuit');arcadeEnd('circuit',true,'You did it.',500)\")"),
    ('acquisitions', 'big', 'P.showAcquisitionDesk()'), ('regions', 'big', 'P.showRegionalManagement()'),
    ('discovery', 'big', 'P.grow(9);P.showDiscoveryCenter()'), ('ready crew', 'big', 'P.showReadyCrewCenter()'),
    ('crew costs', 'big', 'P.showCrewCosts()'), ('greenfield', 'big', "P.setAward({stars:2,districts:4,cost:250000,kind:'match3'});P.showGreenfieldFunding()"),
    ('settings', 'big', 'P.showSettings()'), ('rival pressure', 'pressure', 'P.showRivalPressure()'),
    ('cabinet', 'big', 'P.showAchievementCabinet()'), ('legacy', 'big', 'P.showLegacyCollection()'),
    ('career', 'big', 'P.showCareer()'), ('victory', 'big', 'P.showVictoryFramework()'),
    ('grand finale', 'big', "P.setGame(g=>{g.victory=g.victory||{};g.victory.finale={completedMonth:g.month,disposition:'pending',legacy:{companyName:g.companyName||'Beacon Broadband',cityName:g.cityName,month:g.month,cash:g.cash,monthlyRevenue:9000,subscribers:1350,districts:11,regions:3,satisfaction:74,reputation:g.reputation||60,acquisitions:0}}});P.showGrandFinale()"),
    ('legacy report', 'big', "P.setGame(g=>{g.victory=g.victory||{};g.victory.finale={completedMonth:g.month,disposition:'pending',legacy:{companyName:g.companyName||'Beacon Broadband',cityName:g.cityName,month:g.month,cash:g.cash,monthlyRevenue:9000,subscribers:1350,districts:11,regions:3,satisfaction:74,reputation:g.reputation||60,acquisitions:0}}});P.showLegacyReport()"),
    ('finale new game', 'big', 'P.showFinaleNewGameConfirmation()'),
    ('build planner', 'route', "P.showConstructionPlanner(P.game().districts.find(d=>d.status!=='active')?.id||act,'fiber')"),
    ('opportunity desk', 'big', 'P.showOpportunityDesk()'), ('shop', 'big', 'P.showShop()'), ('financing', 'big', 'P.showFinancing()'),
    ('world overview', 'big', 'P.showWorldOverview()'), ('town hall', 'big', 'P.showCommunityStories()'),
    ('year review', 'big', "P.setGame(g=>{g.yearReviewPending=Math.max(1,Math.floor(g.month/12))});P.presentYearReview()"),
    ('speed wave', 'pressure', "P.setGame(g=>{g.pendingSpeedWave=g.pendingSpeedWave||{kind:'streaming',count:1,month:g.month}});P.presentSpeedWave()"),
    ('speed desk', 'pressure', 'P.showSpeedDesk()'),
    ('rival relay', 'pressure', 'P.launchRivalRelay(act)'), ('new company', 'big', "P.openModal('Start a new company?','<p>This will replace the current saved game.</p>',true)"),
    # moments that only happen in play
    ('town hall invite', 'big', "P.run(\"game.communityStories=[...(game.communityStories||[]).filter(s=>s.status!=='pending'),{id:'sweep',status:'pending',resident:'Maya Ellis',role:'Neighborhood organizer',portrait:'👩🏽',title:'Neighborhood gathering',description:'Families want a weekend market and a safe shared gathering space.',districtId:act,expiresMonth:game.month+11,chapter:2,callback:'You kept our lights on during the storm.'}];showCommunityStories()\".replace(/act/g,JSON.stringify(act)))"),
    ('recruiter offer', 'big', "P.run(\"game.specialists={...(game.specialists||{}),recruiter:1};game.staff=Math.max(0,game.staff-4);game.pendingDecision=null;game.pendingRecruitmentOffer={month:game.month,count:3};presentPendingRecruitmentOffer()\")"),
    ('infra offer', 'big', "P.run(\"game.specialists={...(game.specialists||{}),infrastructureEngineer:1};game.pendingDecision=null;game.districts.forEach(d=>{if(d.status==='active'){d.assetAgeMonths=48;d.deferredRepair=null;d.outageMonths=0}});game.pendingRecruitmentOffer=null;game.pendingInfrastructureUpgradeOffer={month:game.month,districtIds:infrastructureUpgradeCandidates(game)};presentPendingInfrastructureUpgradeOffer()\")"),
    ('hire celebration', 'big', "P.run(\"showHireCelebration('Sam Rivera','🧑‍🔧','Joins your field crew')\")", '.hire-celebration'),
    ('map find splash', 'big', "P.run(\"showMapFindCollectionSplash({kind:'cash',amount:5000,icon:'💰',name:'Lost wallet'},ACT,byId(ACT).name,{cash:game.cash})\".replace(/ACT/g,JSON.stringify(act)))"),
] + [(f'map game {k}', 'big', f"P.run(\"game.cash+=1e6;launchMapArcade('{k}')\")") for k in ('word', 'code', 'spot', 'domino', 'sudoku')] + \
    [(f'arcade {k}', 'big', f"P.run(\"game.challengeLastPlayed={{}};game.arcadeActive=null;launchArcade('{k}')\")") for k in ('circuit', 'strategy', 'chance')] + [
    ('territory bid', 'big', "P.run(\"game.cash+=5e6;game.greenfieldRetryMonth=0;startGreenfieldBid()\")"),
]


async def check_open(page, scope, name):
    lines = set()
    if scope != '#modal':
        lines |= set(await page.evaluate(CONTRAST, scope)); lines |= {'px ' + x for x in await pixel_contrast(page, scope)}
        if SHOTS_ON: await page.screenshot(path=f'{SHOTS}/pop-{MODE}-{name.replace(" ", "-")}-0.png')
        return lines
    await page.evaluate("()=>{document.querySelectorAll('#modal details').forEach(d=>d.open=true);document.querySelectorAll('#modal [aria-expanded=false]').forEach(b=>{try{b.click()}catch(e){}})}"); await page.wait_for_timeout(250)
    k = 0; y = 0
    h = await page.evaluate("()=>document.getElementById('modal-scroll').scrollHeight")
    while True:
        await page.evaluate("y=>document.getElementById('modal-scroll').scrollTop=y", y); await page.wait_for_timeout(160)
        lines |= set(await page.evaluate(CONTRAST, '#modal'))
        lines |= {'px ' + x for x in await pixel_contrast(page, '#modal')}
        if MODE == 'dark': lines |= {'glare ' + x for x in await page.evaluate(GLARE)}
        if SHOTS_ON or k == 0: await page.screenshot(path=f'{SHOTS}/pop-{MODE}-{name.replace(" ", "-").replace("→", "to")}-{k}.png')
        y += 560; k += 1
        if y >= h or k > 10: break
    return lines


async def main():
    async with async_playwright() as p:
        b, ctx = await phone(p); total = 0; checked = 0; bad_cards = []; owners = {}
        async def patch(route):
            r = await route.fetch(); body = await r.text()
            m = re.search(r'(<script type="application/json" id="tycoon-modules">)(.*?)(</script>)', body, re.S)
            mods = json.loads(m.group(2)); mods['app.js'] += HOOK
            t = json.dumps(mods, separators=(',', ':'), ensure_ascii=False).replace('</', '<\\/').replace('<!--', '\\u003c!--')
            t = re.sub(r'<(?=script)', r'\\u003c', t, flags=re.I)
            await route.fulfill(response=r, body=body[:m.start(2)] + t + body[m.end(2):])
        pages = {}
        for card in CARDS:
            name, save, js = card[:3]; scope = card[3] if len(card) > 3 else '#modal'
            if ONLY and name not in ONLY: continue
            if save not in pages:
                for pg in pages.values(): await pg.close()
                pages = {}
                page = await ctx.new_page(); logs = []; watch(page, logs)
                await page.route(re.compile(r'.*/tycoon/(index\.html)?(\?.*)?$'), patch)
                await page.add_init_script("window.__routeViewDay=0.4;if(!sessionStorage.getItem('q')){sessionStorage.setItem('q',1);localStorage.setItem(%s,%s);localStorage.setItem('network-tycoon-route-view-v1',JSON.stringify({speed:'relaxed',hintSeen:true}));localStorage.setItem(%s,%s)}" % (json.dumps(KEY), json.dumps(saves[save]), json.dumps(PREF), json.dumps(json.dumps({'darkMode': MODE == 'dark'}))))
                await page.goto(BASE + '/tycoon/', wait_until='load'); await page.wait_for_timeout(1400)
                await page.evaluate("()=>document.getElementById('resume-game').click()"); await page.wait_for_timeout(1200)
                await page.evaluate("()=>{window.__bgOwners={}}")
                pages[save] = page; page._logs = logs
            page = pages[save]
            await page.evaluate("()=>{const m=document.getElementById('modal');m.classList.add('hidden');document.getElementById('modal-content').innerHTML=''}")
            err = await page.evaluate("js=>{try{const P=window.__ntPop;if(!P)return 'no hook';const act=(P.game().districts.find(d=>d.status==='active')||P.game().districts[0]).id;(new Function('P','act',js))(P,act);return null}catch(e){return String(e.message||e).slice(0,120)}}", js)
            await page.wait_for_timeout(700)
            opened = await page.evaluate("s=>s==='#modal'?(!document.getElementById('modal').classList.contains('hidden')&&document.getElementById('modal-content').textContent.trim().length>0):!!document.querySelector(s)", scope)
            if not opened:
                print(f'card: {name:18s} {"error " + err if err else "not opened"}'); continue
            for step in range(2):
                label = name if step == 0 else name + ' → choice'
                lines = await check_open(page, scope, label)
                total += len(lines); checked += 1
                if lines or '--verbose' in sys.argv: print(f'card: {label:18s} ' + ('ok' if not lines else f'{len(lines)} low'))
                if lines: bad_cards.append(label)
                for l in sorted(lines)[:12]: print('   ' + l)
                if step == 1 or scope != '#modal' or name in NO_TAP: break
                # tap the first choice and check what comes next (results, mini-games, reveals)
                before = await page.evaluate("()=>document.getElementById('modal-title').textContent+document.getElementById('modal-content').textContent.length")
                tapped = await page.evaluate("""()=>{const b=[...document.querySelectorAll('#modal-choices button:not(:disabled),#modal-content [data-community-choice]:not(:disabled),#modal-content [data-crisis-plan]:not(:disabled),#modal-content [data-crisis-timing]:not(:disabled)')].find(b=>b.offsetParent&&!/close|cancel|not now|later/i.test(b.textContent));if(!b)return false;b.click();return true}""")
                if not tapped: break
                await page.wait_for_timeout(1100)
                after = await page.evaluate("()=>document.getElementById('modal').classList.contains('hidden')?null:document.getElementById('modal-title').textContent+document.getElementById('modal-content').textContent.length")
                if not after or after == before: break
            for k2, v2 in (await page.evaluate("()=>{const o=window.__bgOwners||{};window.__bgOwners={};return o}")).items(): owners[k2] = owners.get(k2, 0) + v2
        if '--owners' in sys.argv:
            for k2, v2 in sorted(owners.items(), key=lambda x: -x[1]): print(f'owner: {v2:3d} {k2}')
        for pg in pages.values():
            if pg._logs: print('console', pg._logs[:5])
        print(f'popup contrast {MODE}: {checked} cards opened, {total} low-contrast lines in {len(bad_cards)} cards', bad_cards)
        await b.close()
asyncio.run(main())
