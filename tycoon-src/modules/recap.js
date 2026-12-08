// ---------------------------------------------------------------------------------------------
// "While you were away": time only moves while you drive, so nothing happens in town while you are
// gone. When you come back after a while (4+ hours) to a town at month 3 or later, the truck makes a
// quick replay drive back over your last three months with their highlights, then shows where you
// left off and what is waiting. Skip any time; replay it from the Home menu. Reduce Motion shows the
// summary without the drive. The replay only moves the camera: it never changes the game.
// Joined after townsfolk.js into the page's app.js, so it shares that module scope.
const RC_AWAY_MS=4*3600*1000,RC_MONTHS=3,RC_MONTH_MS=2300;
let rcActive=false,rc=null;
function rcPrefs(){try{return JSON.parse(localStorage.getItem(RV_PREF_KEY)||'{}')||{};}catch{return {};}}
function rcTouch(){try{const p=rcPrefs();p.lastSeen=Date.now();localStorage.setItem(RV_PREF_KEY,JSON.stringify(p));}catch{}}
function rcAwayLongEnough(){const last=Number(rcPrefs().lastSeen);return Number.isFinite(last)&&last>0&&Date.now()-last>=RC_AWAY_MS;}
function rcMonthLabel(month){const n=month,year=Math.floor((n-1)/12)+1,of=((n-1)%12)+1;return `Year ${year} · Month ${of}`;}
// Plain-language highlights for one finished month.
function rcBeats(h){
 const out=[],net=(h.subscriberAdds??0)-(h.churn??0),prev=game.history.find(x=>x.month===h.month-1),cash=prev?h.closingCash-prev.closingCash:null;
 for(const e of h.events??[]){
  let m;
  if((m=/^(.+?) connected/.exec(e))&&!e.startsWith('🏢'))out.push(`🎉 ${m[1]} came online`);
  else if((m=/^✦ (.+?) Fast Fiber conversion completed/.exec(e)))out.push(`✦ ${m[1]} switched to Fast Fiber`);
  else if((m=/^🏢 (.+?) (activated its network|completed a fiber upgrade) in (.+?)\./.exec(e)))out.push(`🏢 ${m[1]} ${m[2]==='activated its network'?'opened':'upgraded'} in ${m[3]}`);
  else if((m=/^⚔ (.+?) won (\d+) customers in (.+?)\./.exec(e)))out.push(`⚔️ ${m[1]} took ${m[2]} neighbors in ${m[3]}`);
  else if(/Wave!/.test(e)||/^🪧/.test(e))out.push(e.replace(/\s+/g,' ').trim());
  else if(/^✅ /.test(e))out.push('✅ Service was restored');
  else if((m=/^🏅 Victory track completed: (.+)/.exec(e)))out.push(`🏅 Goal reached: ${m[1]}`);
 }
 for(const l of game.townsfolk?.letters??[])if(l.month===h.month){const p=tfPerson(l.who);if(p)out.push(`✉️ ${p.name} wrote to you`);}
 const nums=`${net>=0?'+':'−'}${Math.abs(net).toLocaleString()} neighbor${Math.abs(net)===1?'':'s'}${cash===null?'':` · cash ${cash>=0?'+':'−'}${money(Math.abs(cash))}`}`;
 return [nums,...[...new Set(out)].slice(0,3)];
}
function rcPlan(){
 const hist=(game.history??[]).slice(-RC_MONTHS);if(!hist.length)return null;
 return hist.map(h=>({month:h.month,label:rcMonthLabel(h.month),beats:rcBeats(h)}));
}
function rcSummaryHtml(){
 const subs=game.districts.reduce((t,d)=>t+d.subscribers,0),online=game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length;
 const from=(rc?.plan?.[0]?.month??game.month)-1,hist=(game.journey?.history??[]).filter(h=>h.month>=from&&h.title),list=how=>[...new Set(hist.filter(h=>h.how===how).map(h=>`${h.icon??'📍'} ${h.title}`))].slice(-3).map(escapeHtml).join(' · ');
 const mine=list('player'),mack=list('mack'),next=(()=>{try{return jdCurrent();}catch{return null;}})();
 return `<div class="rc-sum"><strong>Here’s where you left off</strong><p>${subs.toLocaleString()} customers · ${online} neighborhood${online===1?'':'s'} online · ${escapeHtml(money(game.cash))}</p>${mine?`<p class="rc-wait"><b>You handled:</b> ${mine}</p>`:''}${mack?`<p class="rc-wait"><b>🐾 Mack handled:</b> ${mack}</p>`:''}<p class="rc-next"><b>Coming up:</b> ${next?`${escapeHtml(next.icon??'📍')} ${escapeHtml(next.title)}`:'Open road. Enjoy the drive!'}</p></div>`;
}
function rcRender(){
 if(!rc)return;const el=rc.el,list=el.querySelector('[data-rc-months]');
 // add only what is new, so earlier months don't fade in again
 while(rc.rendered<rc.shown){const m=rc.plan[rc.rendered++];const div=document.createElement('div');div.className='rc-month';div.innerHTML=`<b>${escapeHtml(m.label)}</b>${m.beats.map(x=>`<span>${escapeHtml(x)}</span>`).join('')}`;list.append(div);}
 if(rc.done&&!list.querySelector('.rc-sum'))list.insertAdjacentHTML('beforeend',rcSummaryHtml());
 const go=el.querySelector('[data-rc-go]');go.textContent=rc.done?'🚚 Let’s roll':'Skip ›';go.classList.toggle('primary',rc.done);
 list.scrollTop=list.scrollHeight;
 const date=rvRoot.querySelector('[data-rv-date]');if(rc.done)rvRenderHud();else if(date&&rc.shown)date.textContent=`↺ ${rc.plan[rc.shown-1].label}`;
}
function rcStart(manual=false){
 if(!game||!rvRoot||rcActive||ntScreen!=='road')return false;const plan=rcPlan();if(!plan)return false;
 rvCloseCard();tfCloseLetter?.();ntCoachHide();
 const scene=rvRoot.querySelector('[data-rv-scene]'),el=document.createElement('div');el.className='rc-panel';el.setAttribute('role','dialog');el.setAttribute('aria-label',`Last time in ${game.cityName}`);el.tabIndex=-1;
 el.innerHTML=`<div class="rc-head"><span aria-hidden="true">↺</span><strong>Last time in ${escapeHtml(game.cityName)}…</strong></div><div class="rc-months" data-rc-months aria-live="polite"></div><div class="rc-acts"><button type="button" data-rc-go>Skip ›</button></div>`;
 el.querySelector('[data-rc-go]').addEventListener('click',()=>{if(rc&&!rc.done){ntEvent('road_action',{kind:'recap_skip'});rcFinish();}else rcEnd();});
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(rc&&!rc.done)rcFinish();else rcEnd();}});
 scene.append(el);
 const here=rvDist,from=Math.max(0,(plan[0].month-1)*WEEKS_PER_MONTH*RV_SEG);
 rc={el,plan,shown:0,rendered:0,done:false,t0:performance.now(),dur:plan.length*RC_MONTH_MS,from,to:here,manual};rcActive=true;
 ntEvent('road_action',{kind:manual?'recap_open':'recap'});
 if(shouldReduceMotion())rcFinish();else{rvLots=new Map();rvFloaters=[];rvDist=from;rcRender();}
 el.querySelector('[data-rc-go]').focus({preventScroll:true});
 return true;
}
function rcFinish(){if(!rc)return;rc.shown=rc.plan.length;rc.done=true;rvLots=new Map();rvDist=rc.to;rcRender();rc.el.querySelector('[data-rc-go]').focus({preventScroll:true});}
function rcEnd(){if(!rc)return;const el=rc.el;if(rc.done)ntEvent('road_action',{kind:'recap_done'});el.remove();rvLots=new Map();rvDist=rc.to;rc=null;rcActive=false;rcTouch();rvPaused=false;rvRenderControls();setTimeout(ntCoachCheck,0);}
// One frame of the replay drive, called from rvLoop while rcActive.
function rcStep(now){
 if(!rc||rc.done)return;const p=Math.min(1,(now-rc.t0)/rc.dur),ease=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
 rvDist=rc.from+(rc.to-rc.from)*ease;const shown=Math.min(rc.plan.length,Math.floor(p*rc.plan.length)+1);
 if(shown!==rc.shown){rc.shown=shown;rcRender();}
 if(p>=1)rcFinish();
}
// On opening the game: replay if the player has been away a while and the town has some history.
function rcMaybeStart(){const away=rcAwayLongEnough();rcTouch();if(!away||!game||game.month<3||rvRoot?.querySelector('.rv-hint'))return;setTimeout(()=>rcStart(false),350);}
