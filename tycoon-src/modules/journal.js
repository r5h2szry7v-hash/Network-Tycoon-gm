// ---------------------------------------------------------------------------------------------
// The Journey's Depot and Journal (Journey plan, Phase 4). With the Journey on, the Depot is the Next stop card and
// this month's plan, then three tabs: Build (town map and neighborhoods), Crew (+/− rows) and Money (last month,
// prices, loans). Offers, bids, rivals and borrowing come as stops on the road. The Journal (from the road and the
// Depot) keeps postcards, neighbors, notes, road finds and wrenches, the garage, milestones, Settings and New company.
let dpTab='build',jnOpen=false,jnOpener=null;
// Milestone names for kids (the old Achievement Cabinet's categories).
const jnTrophyNames={cash:'Piggy bank',revenue:'Money in each month',subscribers:'Customers',districts:'Neighborhoods online',streak:'Good months in a row'};
const dpjTabList=[['build','🏗️','Build'],['crew','👷','Crew'],['money','💰','Money']];
// The Journey Depot's frame: the yard, Journal button, story card, Next stop, tabs and one panel per tab.
function dpjFrame(){return `<div class="dp-main dpj"><p class="dp-paused">⏸ Time waits while you’re at the depot.</p><button type="button" class="dpj-journal" data-dp-journal>📔 Journal</button><div class="dp-story" data-dp-story></div><div class="dp-needs" data-dp-needs></div><div class="dpj-tabs" role="tablist" aria-label="Depot">${dpjTabList.map(([id,icon,name])=>`<button type="button" role="tab" id="dpj-tab-${id}" aria-controls="dpj-panel-${id}" data-dp-tab="${id}">${icon} ${name}</button>`).join('')}</div>${dpjTabList.map(([id])=>`<div class="dpj-panel" id="dpj-panel-${id}" role="tabpanel" aria-labelledby="dpj-tab-${id}" tabindex="-1">${id==='build'?'<section class="dp-map" data-dp-map aria-label="Town map"></section><div class="dp-mapbar" data-dp-mapbar></div>':''}<div data-dpj-body="${id}"></div></div>`).join('')}</div><div class="dp-sheet hidden" data-dp-sheet></div>`;}
// Fills the open tab and marks it selected (the others stay hidden; the town map stays mounted in Build).
function dpjRender(){
 const main=rvRoot?.querySelector('.dpj');if(!main)return;
 for(const [id] of dpjTabList){const on=id===dpTab,b=main.querySelector(`[data-dp-tab="${id}"]`),p=main.querySelector(`#dpj-panel-${id}`);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;b.classList.toggle('on',on);p.hidden=!on;}
 const body=main.querySelector(`[data-dpj-body="${dpTab}"]`);
 body.innerHTML=dpTab==='build'?`${dpSpeedWanted()?dpSpeedCard():''}${dpHoodList()}${dpRegionTile()}${jdOn?'':dpBidTile()}`:dpTab==='crew'?`${dpTeamCard()}${dpRegionsCard(true)}`:`${dpCashCard()}${dpPriceCard()}${dpRegionPriceCard()}${dpLoansCard()}`;
}
// Opens a tab (from a tap, an arrow key or an old room link) and keeps focus on its button.
function dpjShowTab(id,focus=false){if(!dpjTabList.some(t=>t[0]===id))return;const changed=dpTab!==id;dpTab=id;dpjRender();if(changed)ntEvent('depot_room',{kind:id});if(focus)rvRoot.querySelector(`[data-dp-tab="${id}"]`)?.focus({preventScroll:true});}
// Arrow keys move between the tabs (the usual tab pattern).
function dpjTabKey(e){const t=e.target.closest('[data-dp-tab]');if(!t||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const ids=dpjTabList.map(x=>x[0]),i=ids.indexOf(t.dataset.dpTab),n=e.key==='Home'?0:e.key==='End'?ids.length-1:(i+(e.key==='ArrowRight'?1:-1)+ids.length)%ids.length;dpjShowTab(ids[n],true);}
// The classic road's territory bid (on the Journey it comes as a stop).
function dpBidTile(){const b=dpBid();return `<h3 class="dp-h">Grow</h3><button type="button" class="dp-tile${b.ok?'':' off'}" data-dp-fn="bid"><span>${b.done?'🏁':'🎯'}</span><strong>Bid for new neighborhoods</strong><small>${escapeHtml(b.sub)}</small></button>`;}
// A tile to open the next region when it is ready (both roads).
function dpRegionTile(){const p=regionReady(game);if(!p)return '';const cost=regionOpenCost(game);return `<h3 class="dp-h">New place</h3><button type="button" class="dp-tile" data-dp-fn="region"><span>${p.icon}</span><strong>Open ${escapeHtml(p.name)}</strong><small>Road over the hill + 4 neighborhoods · ${money(cost)}</small></button>`;}
function dpSpeedWanted(){return speedWishDistricts(game).some(d=>d.status==='active'&&['meh','sad'].includes(speedMood(d)));}
// Neighborhoods grouped by Online, Under way and Open to build (shared with the old Build room).
function dpHoodList(){
 const groups=[['Online',d=>d.status==='active'||d.status==='upgrading'],['Under way',d=>d.status==='building'],['Open to build',d=>d.status==='unserved']];
 return groups.map(([label,f])=>{const list=game.districts.filter(f);if(!list.length)return '';return `<h3 class="dp-h">${label}</h3><div class="dp-list">${list.map(d=>{const tp=byId(d.id);if(!tp)return '';const st=dpStatusWord(d);return `<button type="button" class="dp-row" data-dp-district="${d.id}"><span class="dp-dot dp-${st==='Online'?'on':st==='Open to build'?'open':st==='Outage'?'bad':'work'}"></span><span><strong>${escapeHtml(tp.name)}</strong><small>${st}${d.status!=='unserved'?` · ${d.subscribers.toLocaleString()} of ${tp.premises.toLocaleString()} homes`:` · ${tp.premises.toLocaleString()} homes · from ${money(projectCost(game,d.id,'wireless'))}`}${d.status==='building'||d.status==='upgrading'?` · ${d.monthsRemaining} mo to go`:''}</small></span><b>›</b></button>`;}).join('')}</div>`;}).join('');
}
// Company-wide prices: three levels (shared with the old Money room).
function dpPriceCard(){return `<section class="dp-card"><h3>🏷️ Prices</h3><p class="dp-fine">Lower prices win more neighbors. Higher prices earn more from each one.</p><div class="dp-seg" role="group" aria-label="Company prices">${['value','standard','premium'].map(p=>`<button type="button" data-dp-price="${p}" class="${game.priceTier===p?'on':''}" aria-pressed="${game.priceTier===p}">${dpPriceNames[p]}</button>`).join('')}</div></section>`;}
// Prices by region, once more than one region is online (they used to sit in the People room's region cards).
function dpRegionPriceCard(){const live=[...Array(dpRegionCount()).keys()].filter(dpRegionLive);if(live.length<2)return '';return `<section class="dp-card"><h3>🗺️ Prices by region</h3>${live.map(r=>{const price=game.regionPrices?.[r]??game.priceTier;return `<div class="dp-region"><div class="dp-region-head"><strong>Region ${r+1} · ${escapeHtml(regionOf(game,r)?.name??regionPersonality(game,r).name)}</strong></div><div class="dp-seg dp-seg-sm" role="group" aria-label="Region ${r+1} prices">${['value','standard','premium'].map(t=>`<button type="button" data-dp-rprice="${r}:${t}" class="${price===t?'on':''}" aria-pressed="${price===t}">${dpPriceNames[t]}</button>`).join('')}</div></div>`;}).join('')}</section>`;}
// Loans in use: what is left and when each is paid off. Borrowing itself comes from a cash stop or a purchase.
function dpLoansCard(){const ls=game.loans.filter(l=>l.balance>0);return `<section class="dp-card"><h3>🏦 Loans · ${ls.length} of 3</h3>${ls.length?ls.map((l,i)=>`<div class="dp-line"><span><strong>Loan ${i+1}: ${money(l.balance)} left</strong><small>${l.remainingMonths} month${l.remainingMonths===1?'':'s'} to go · ${Math.round(l.annualRate*100)}% a year</small></span></div>`).join(''):'<p class="dp-fine">No loans. When cash runs low, a stop on the road offers one.</p>'}</section>`;}

// ----- Journal ---------------------------------------------------------------------------------
// The Journal's sections, built from the save (nothing new is stored).
// The Journal's Places: each open region pack and its rule (Phase 5).
function jnPlaces(sec){const open=regionPacks.filter(p=>game.packOpen?.[p.id]!==undefined);return open.length?sec('🗺️ Places',open.map(p=>`<div class="dp-line"><span><strong>${p.icon} ${escapeHtml(p.name)} · opened month ${game.packOpen[p.id]}</strong><small>${escapeHtml(p.rule)}</small></span></div>`).join('')):'';}
function jnBody(){
 const notes=(game.journey?.notes??[]).slice().reverse(),cards=notes.filter(n=>n.t.startsWith('📮')),rest=notes.filter(n=>!n.t.startsWith('📮')).slice(0,12);
 const sec=(h,b)=>`<section class="dp-card jn-sec"><h3>${h}</h3>${b}</section>`,line=n=>`<div class="dp-line"><span><strong>${escapeHtml(n.t)}</strong><small>Month ${n.month}</small></span></div>`;
 const act=game.experience==='story'&&JD_ACTS.find(a=>a.n===(game.journey?.act??jdActOf(game.storyCampaign?.chapter??1)));
 const car=game.shop?.vehicle??'bucket',own=(game.shop?.vehicles??['bucket']).length,w=game.shop?.wrenches??0,f=game.routeFinds?.count??0;
 const extra=[(game.shop?.repairKits??0)>0?`🧰 ${game.shop.repairKits} repair kit${game.shop.repairKits===1?'':'s'}`:'',(game.shop?.marketingMonths??0)>0?`📣 ${game.shop.marketingMonths} month${game.shop.marketingMonths===1?'':'s'} of sign-up boost`:''].filter(Boolean).join(' · ');
 const trophies=cabinetKinds.map(({kind,icon})=>{const name=jnTrophyNames[kind]??kind,t=metricTargets[kind],hi=game.milestones?.highest[kind]??0,got=t.filter(x=>x<=hi).length,nx=t.find(x=>x>hi);return `<div class="dp-line"><span><strong>${icon} ${name} · ${got} of ${t.length}</strong><small>${nx!==undefined?`Next: ${cabinetFormat(kind,nx)}`:'All done!'}</small></span></div>`;}).join('');
 return `${act?sec(`${act.icon} Act ${act.n}: ${escapeHtml(act.title)}`,`<p class="dp-fine">Chapter ${game.storyCampaign?.chapter??1} of 18.</p>`):''}${sec('📮 Postcards',cards.length?cards.map(line).join(''):'<p class="dp-fine">A postcard arrives at the end of each act.</p>')}${tfNeighborsCard()}${jnPlaces(sec)}${sec('📝 On the road',rest.length?rest.map(line).join(''):'<p class="dp-fine">News from town and how your choices turned out land here.</p>')}${sec('🔧 Wrenches and finds',`<div class="dp-line"><span><strong>🔧 ${w} wrench${w===1?'':'es'}</strong><small>Speed up a build, or pay half of a repair or a Tune-Up</small></span></div><p class="dp-fine">✨ ${f} sparkle${f===1?'':'s'} picked up on the road${extra?` · ${extra}`:''}</p>`)}${sec('🚚 Garage',`<div class="dp-line"><span><strong>Driving the ${escapeHtml(artVehicleName(car))}</strong><small>${own} of ${vehicleCatalog.length} vehicles</small></span><span class="dp-step dp-step-wide"><button type="button" data-jn="garage">Open</button></span></div>`)}${sec('🏆 Milestones',trophies)}<div class="jn-end"><button type="button" class="dp-act" data-jn="settings">⚙️ Settings</button><button type="button" class="dp-act" data-jn="new">↻ Start a new company</button></div>`;
}
// Opens the Journal over the road or the Depot. The drive waits while it is open; Escape or × closes it.
function jnShow(){
 if(!rvRoot||!game)return;jnClose(false);ntEvent('journal_open');jnOpener=document.activeElement!==document.body?document.activeElement:null;
 const el=document.createElement('div');el.className='jn';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','jn-title');el.tabIndex=-1;
 el.innerHTML=`<header class="jn-head"><h2 id="jn-title" tabindex="-1">📔 Journal</h2><button type="button" class="jn-x" data-jn-close aria-label="Close the Journal">×</button></header><div class="jn-scroll">${jnBody()}</div>`;
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();jnClose();}else if(e.key==='Tab'){const f=[...el.querySelectorAll('button:not([disabled])')];const a=f.indexOf(document.activeElement);if(e.shiftKey&&a<=0){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&a===f.length-1){e.preventDefault();f[0].focus();}}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-jn-close')){jnClose();return;}if(b.hasAttribute('data-tf-read')){jnClose(false);tfShowLetter(tfUnread()[0]);return;}const go=b.dataset.jn;if(!go)return;jnClose(false);if(go==='garage')showGarage();else if(go==='settings')showSettings();else if(go==='new')askNewCompany();});
 rvRoot.querySelector('.rv-frame').append(el);jnOpen=true;el.querySelector('#jn-title').focus({preventScroll:true});ntCoachHide();ntEvent('road_action',{kind:'journal'});
}
// Closes the Journal; focus goes back to the button that opened it.
function jnClose(restore=true){const el=rvRoot?.querySelector('.jn');if(!el)return;el.remove();jnOpen=false;if(restore&&jnOpener?.isConnected)jnOpener.focus({preventScroll:true});jnOpener=null;}
// Styles for the tabs and the Journal (light and dark).
(()=>{const st=document.createElement('style');st.id='journal-style';st.textContent=`
#route-view .dpj{position:relative}
#route-view .dpj-journal{position:absolute;top:10px;right:10px;z-index:2;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(12,18,34,.66);color:#fff;font:800 14px system-ui,-apple-system,sans-serif;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
#route-view .dpj-tabs{position:sticky;top:0;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:14px 0 10px;padding:5px;border-radius:16px;background:#e6eeec}
#route-view .dpj-tabs button{min-height:44px;border:0;border-radius:12px;background:transparent;color:#2c4a5a;font:800 15px system-ui,-apple-system,sans-serif}
#route-view .dpj-tabs button.on{background:#fff;color:#173143;box-shadow:0 2px 8px rgba(23,49,67,.14)}
#route-view .dpj-panel:focus{outline:none}#route-view .dpj-panel .dp-card{margin:0 0 10px}
#route-view .jn{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;background:#f4f2eb;color:#173143}
#route-view .jn:focus{outline:none}
#route-view .jn-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px 8px 16px;border-bottom:1px solid #e1e8e6}
#route-view .jn-head h2{margin:0;font:800 20px system-ui,-apple-system,sans-serif}#route-view .jn-head h2:focus{outline:none}
#route-view .jn-x{width:44px;height:44px;border-radius:50%;border:1px solid #d6dfdc;background:#fff;color:#173143;font:700 24px/1 system-ui}
#route-view .jn-scroll{flex:1;overflow:auto;padding:12px 12px 24px}#route-view .jn-sec{margin:0 0 10px;padding:12px 14px}
#route-view .jn-end{display:grid;gap:8px;margin-top:4px}#route-view .jn-end .dp-act{min-height:48px}
html.dark-mode #route-view .dpj-tabs{background:#1b2a32}html.dark-mode #route-view .dpj-tabs button{color:#c9d8dd}html.dark-mode #route-view .dpj-tabs button.on{background:#2c4450;color:#fff}
html.dark-mode #route-view .jn{background:#15232b;color:#eef4f5}html.dark-mode #route-view .jn-head{border-color:#2c3f49}html.dark-mode #route-view .jn-x{background:#24363f;border-color:#3a515c;color:#eef4f5}`;document.head.append(st);})();
// Wrench uses on the Journey besides speeding up a build: half of a repair bill or half of a Tune-Up.
function jnWrenchActs(d,id){
 if(!jdOn||!((game.shop?.wrenches??0)>0)||game.bankrupt)return [];const out=[],w=game.shop.wrenches,name=byId(id)?.name??'This neighborhood';
 if(d.deferredRepair){let c=null;try{c=wrenchRepairCost(game,id);}catch{}if(c!==null)out.push({key:'wfix',label:`🔧 Fix it with a wrench · ${money(c)} (${w} left)`,disabled:game.cash<c,run:()=>{try{game=wrenchRepair(game,id);save();render();rvRibbon(`🔧 ${name} is fixed! A wrench paid half.`);rvRenderTray();if(ntScreen==='depot')dpRender();}catch(e){toast(e.message);}}});}
 const mood=d.status==='active'?speedMood(d):null;if(mood&&mood!=='happy'){let c=null;try{c=Math.round(tuneUpCost(game,id)/2);}catch{}if(c!==null)out.push({key:'wtune',label:`🔧 Tune-Up with a wrench · ${money(c)} (${w} left)`,disabled:!canFundPurchase(c),run:()=>doTuneUp(id,false,true)});}
 return out;
}
