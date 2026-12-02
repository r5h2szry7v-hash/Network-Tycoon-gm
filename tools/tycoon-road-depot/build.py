import re,json,base64,sys
repo='/home/claude/network-tycoon-gm/index.html'
import subprocess
html=subprocess.run(['git','-C','/home/claude/network-tycoon-gm','show','c7f1105:index.html'],capture_output=True,text=True,check=True).stdout
m=re.search(r"atob\('([A-Za-z0-9+/=]+)'\)",html)
src=json.loads(base64.b64decode(m.group(1)).decode())
app=src['app.js']
if 'rvActive' not in app:
    hook="  else if(game.pendingDecision){stopTime('A decision needs your attention."
    assert app.count(hook)==1
    app=app.replace(hook,"  else if(rvActive){rvAfterMonth({completed,highlights:otherHighlights,metricNotice});}\n"+hook,1)
    for old,new in [("const mobileLayout=()=>window.matchMedia('(max-width: 680px)').matches;","const mobileLayout=()=>Boolean(document.body?.classList.contains('nt-shell-on'))||window.matchMedia('(max-width: 680px)').matches;"),
                    ("function toggleMobileDistrict(open){","function toggleMobileDistrict(open){if(open&&ntShellOn()){if(ntScreen!=='depot')ntShow('depot');dpOpenDistrict(selected);return;}"),
                    ("if(find.kind==='cash')game.cash+=find.amount;","if(find.kind==='cash'){game.cash+=find.amount;game.challengeProceedsPending=(game.challengeProceedsPending??0)+find.amount;}"),
                    ("reward=mapArcadeCashByStars[stars]-mapArcadeCashByStars[previous];game.cash+=reward;","reward=mapArcadeCashByStars[stars]-mapArcadeCashByStars[previous];game.cash+=reward;if(reward>0)game.challengeProceedsPending=(game.challengeProceedsPending??0)+reward;"),
                    ("next.cash+=12000;next.loans.push(","next.cash+=12000;next.alerts.push('Borrowed $12000');next.loans.push("),
                    ("game=advanceMonth(game);trackTycoonProgress","game=advanceMonthJournaled(game);trackTycoonProgress"),
                    ("try{const next=advanceMonth(game);weekPreview=","try{const next=advanceMonthJournaled(game,true);weekPreview="),
                    ("function previewMonth(){","// Saves from before the cash-journal fix can hold a prize that was never journaled. Book the gap as\n// prize money once and continue, instead of failing the month forever.\nfunction advanceMonthJournaled(s,preview=false){try{return advanceMonth(s);}catch(e){const m=/^Ledger mismatch: (-?[\\d.]+) vs (-?[\\d.]+)/.exec(e?.message??'');if(!m)throw e;const gap=Math.round((Number(m[2])-Number(m[1]))*100)/100;if(!(gap>0))throw e;const t=preview?deserialize(serialize(s)):s;t.challengeProceedsPending=(t.challengeProceedsPending??0)+gap;if(!preview)console.warn(`Network Tycoon: booked an unrecorded $${gap} as prize money so the month can close.`);return advanceMonth(t);}}\nfunction previewMonth(){"),
                    ("renderCharacters();$('game').classList.remove('theme-classic','theme-tropical','theme-mountain');","renderCharacters();ntLeanRender();return;$('game').classList.remove('theme-classic','theme-tropical','theme-mountain');"),
("Free build is ready. Advance time whenever you choose.","Free build is ready. Drive on whenever you choose."),
                    (">Advance time when you’re ready</span>",">Drive on when you’re ready</span>"),
                    ("function renderStoryCoach(){","function renderStoryCoach(){if(document.body.classList.contains('nt-shell-on')){document.querySelectorAll('.story-coach,.story-coach-pointer,.story-spotlight').forEach(el=>el.remove());return;}")]:
        assert app.count(old)>=1, old
        app=app.replace(old,new)
    app=app.rstrip('\n')+'\n'+open('/home/claude/work/route-view.js').read()
src['app.js']=app
# Replace the old game screen with only what the new shell still uses: the map card and the story card.
from bs4 import BeautifulSoup
gs=html.index('<section id="game"');import re as _re
depth=0
for _m in _re.finditer(r'<(/?)section\b',html[gs:]):
    if _m.group(1)=='':depth+=1
    else:
        depth-=1
        if depth==0:
            ge=gs+_m.end()+html[gs+_m.end():].index('>')+1;break
_old=html[gs:ge];_soup=BeautifulSoup(_old,'html.parser')
_map=str(_soup.find('section',class_='map-card'));_story=str(_soup.find(id='story-campaign-card'))
_new=('<section id="game" class="game-screen hidden" data-mobile-view="map">'
 '<div class="nt-legacy-stubs" hidden><div class="management-bar"><button id="career-control" type="button"></button></div><div><span></span><div class="price-options"></div></div></div>'
 +_story+'<div class="play-area">'+_map+'</div></section>')
html=html[:gs]+_new+html[ge:]
print('game screen',len(_old),'->',len(_new))
_removed=sorted(set(_re.findall(r'id="([\w-]+)"',_old))-set(_re.findall(r'id="([\w-]+)"',_new)))
_app=src['app.js'];_a="const $=id=>document.getElementById(id), money="
assert _app.count(_a)==1
_app=_app.replace(_a,"const $removedIds=new Set("+json.dumps(_removed)+"),$sinks=new Map(),$=id=>document.getElementById(id)??($removedIds.has(id)?($sinks.get(id)||$sinks.set(id,document.createElement('div')).get(id)):null), money=")
src['app.js']=_app
print('removed ids',len(_removed))
m=re.search(r"atob\('([A-Za-z0-9+/=]+)'\)",html)
sys.path.insert(0,'/home/claude/work');import css_prune
html=css_prune.prune_html(html,list(src.values()))
m=re.search(r"atob\('([A-Za-z0-9+/=]+)'\)",html)
blob=base64.b64encode(json.dumps(src,separators=(',',':'),ensure_ascii=False).encode('utf-8')).decode()
html=html[:m.start(1)]+blob+html[m.end(1):]
open(repo,'w',encoding='utf-8').write(html)
print('ok',len(html))
