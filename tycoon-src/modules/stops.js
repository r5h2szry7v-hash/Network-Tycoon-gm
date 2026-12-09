// ---------------------------------------------------------------------------------------------
// The Journey, Phase 2: stops on the road (docs/NETWORK-TYCOON-JOURNEY-PLAN.md). Only with the Journey switch on.
// The director's Next stop gets a signpost up the road (drive.js draws it on the lot jdClaimLot picks). The truck
// slows and pulls over beside it, and a stop scene opens: a bottom sheet with who is asking, a line or two, and
// 2-3 choices with their cost. "Drive on" leaves it for later (Mack's safe choice at the deadline, as in Phase 1).
// The choices run the same game code as today's dialogs: the scene opens the old dialog out of sight, reads its
// buttons, and clicks the one you pick, so prices, loans, odds and splashes stay exactly as they are. Choices that
// did something come back 2-3 months later as a callback: the truck passes the place and a ribbon tells the result.
// Joined after director.js into the page's app.js (shared module scope).
let jdSceneStop=null,jdSceneOpener=null,jdStealthOn=false,jdQuickPay=false,jdNow=null,jdNowAt=0;
const JD_PULL=165;          // the stop's lot is this far ahead of the camera once the truck has pulled over (world units):
                            // its sign then stands in the middle of the road view, above the stop sheet
const JD_EASE=RV_SEG*.35;    // the truck slows over this last stretch (about a second at normal speed)
// Plain words for every choice of today's dialogs, keyed type:choice. [label, what it does]
const jdWords={
 'storm:fix':['🛠 Fix it for good','Service comes back right away'],'storm:temporary':['🩹 Quick patch for now','Works for 3 months; pay the rest later'],'storm:ignore':['⏳ Leave it for now','No cost, but neighbors lose service and some leave'],
 'competitor:marketing':['📣 Neighborhood Buzz','Three months of ads to keep neighbors'],'competitor:upgrade':['✨ Fast Fiber upgrade','Neighbors stay for the speed'],'competitor:rebate':['🎁 Thank-you gift','Happier neighbors stay put'],'competitor:hold':['🛡 Hold steady','No cost, but some neighbors may switch'],
 'opportunity:outreach':['🎪 Sponsor the party','Happier neighbors and a bit of buzz'],'opportunity:hold':['🙂 No, thanks','No cost'],
 'housing:modest':['📑 Make a friendly offer','About a 50% chance to wire 160 new homes'],'housing:premium':['🏆 Make a big offer','About an 80% chance to wire them'],'housing:pass':['🚶 Let it go','No cost'],
 'contract:standard':['📋 Make an offer','About a 55% chance of a year of extra money'],'contract:premium':['🏅 Make a deluxe offer','About an 83% chance, and more money'],'contract:pass':['📂 Skip it','No cost'],
 'labor:wages':['💵 Pay crews a bit more','Builds stay on time (extra pay for 4 months)'],'labor:contractors':['🛠 Hire extra crews','You get 2 wrenches to speed up builds'],'labor:delay':['⏳ Wait it out','No cost, but the next build takes 2 months longer'],
 'downturn:discount':['🏷️ Lower prices','Keeps neighbors, but brings in less money'],'downturn:efficiency':['📊 Tighten the budget','Lower bills for 6 months; neighbors a bit less happy'],'downturn:steady':['🛡 Hold steady','No cost, but slower months ahead'],
 'grant:safe':['📋 Ask for $50,000',''],'grant:ambitious':['🚀 Ask for $100,000',''],'grant:pass':['📂 Skip it','No cost'],
 'crisis:0':['🚀 Big response',''],'crisis:1':['🛠 Steady response',''],'crisis:2':['🧯 Small response',''],
 'townhall:support':['🤝 Help with the project','Happier neighbors, and you can see it on the road'],'townhall:listen':['💬 Hear them out','Free · a little happier'],'townhall:decline':['↪ Not this time','Free · a little less happy'],
 'recruit:positive':['🙋 Hire them',''],'recruit:negative':['🙂 Not now','Keep the team as it is'],
 'infra:positive':['🛠 Refresh the old gear','Fewer breakdowns, lower upkeep'],'infra:negative':['🙂 Not now','Wait until more need it']};
// Mack's safe choice for each type (the same one jdMack takes at the deadline).
const jdMackChoice={storm:'temporary',failure:'temporary',competitor:'hold',opportunity:'hold',housing:'pass',contract:'pass',grant:'pass',labor:'delay',downturn:'steady',recruit:'negative',infra:'negative'};
// What happened, in plain words, for each decision type ({place} = the neighborhood).
const jdTypeLine={storm:'A storm knocked out some gear in {place}. Neighbors there have spotty internet.',failure:'Some gear broke in {place}, and neighbors there lost their internet.',
 competitor:'Another internet company is offering cheap deals in {place}, and some neighbors are tempted to switch.',opportunity:'Neighbors in {place} are planning a party and asked if you’d like to help.',
 housing:'A builder is putting up 160 new homes next to {place}. Whoever wins the deal brings them internet.',contract:'A business in {place} needs internet for a whole year and is picking a company.',
 labor:'Building crews are very busy right now, so new builds could slow down.',downturn:'Money is tight around town, and neighbors are watching every penny.',grant:'The town is giving money to bring internet to more homes. Want to ask for some?'};
const jdCrisisLine={weather:'A big storm hit several neighborhoods at once.',poaching:'Another company is trying to hire away your crew.',malware:'A computer bug got into your office. The internet still works, but the office is a mess.',backbone:'A main cable broke, and several neighborhoods lost their internet.',equipment:'Faulty gear is breaking down in several places.',construction:'A digging crew cut through your cables by accident.'};
const jdKindLine={recruit:'Some good people are looking for work. Want to grow your crew?',infra:'Some older gear could use a refresh to keep things running smoothly.',acq:'Another small internet company is for sale. Want a look?',story:'You reached this chapter’s goal! The next part of the story starts at the depot.'};
// Runs one of today's dialog openers with the dialog out of sight (the stop scene shows its choices instead).
function jdStealth(open){const m=$('modal');jdStealthOn=true;m.classList.add('jd-stealth');try{open();}finally{jdStealthOn=false;}const out=$('modal').classList.contains('hidden')?null:$('modal');m.classList.add('hidden');m.classList.remove('jd-stealth');return out;}
// The choices of the old dialog for a stop, in plain words: [{label, effect, cost, mack, disabled, run, acted}].
function jdHarvest(s,open,type){
 const shown=jdStealth(open);if(!shown)return [];const list=[];
 const btns=[...document.querySelectorAll('#modal-choices button.decision-button,#modal-content button[data-community-choice]')].filter(b=>!/selected amount/i.test(b.textContent));
 btns.forEach((b,i)=>{
  const attr=b.dataset.response??b.dataset.strategy??b.dataset.world??b.dataset.communityChoice??(b.dataset.crisisPlan!==undefined?String(i):b.classList.contains('positive-choice')?'positive':b.classList.contains('negative-choice')?'negative':null);
  const strong=b.querySelector('strong')?.textContent.trim()??b.textContent.trim(),small=b.querySelector('small')?.textContent.trim()??'';
  const w=jdWords[`${type==='failure'?'storm':type}:${attr}`],price=(strong+' '+small).match(/[−-]?\$[\d,.]+[kKM]?/)?.[0]?.replace(/^[−-]/,'')??null;
  let effect=w?.[1]||small.split(' · ').filter(x=>!/\$/.test(x)).join(' · ');
  if(type==='crisis'){const r=small.match(/recovery: (\d+) months?/i);effect=r?`Back to normal in about ${r[1]} months`:effect;}
  if(type==='grant'){const r=small.match(/(\d+)% estimated/);effect=r?`A ${r[1]}% chance it’s approved; the $2,500 fee isn’t refunded`:effect;}
  const pick=b.dataset.response??b.dataset.strategy??b.dataset.world??b.dataset.communityChoice??b.dataset.crisisPlan??attr;
  list.push({label:w?.[0]??strong.replace(/ · .*$/,''),effect,cost:price,mack:jdMackChoice[type]===attr,disabled:b.disabled,acted:!/^(hold|pass|ignore|decline|negative|delay|steady)$/.test(attr??''),pick,
   run:()=>{const again=jdStealth(open);if(!again)return;const nb=[...document.querySelectorAll('#modal-choices button.decision-button,#modal-content button[data-community-choice]')].filter(x=>!/selected amount/i.test(x.textContent))[i];
    // Show the dialog again only if the choice opens a follow-up (a loan question, a result, a mini-game).
    $('modal').classList.remove('hidden');$('modal').classList.add('jd-stealth');const before=$('modal-title').textContent;jdQuickPay=true;try{const ready=nb?.dataset.fundingReady;nb?.click();/* Old dialogs re-click their own button once paid; a browser ignores a click from inside that same click, so do it here. */if(nb&&!ready&&nb.dataset.fundingReady==='true'&&nb.isConnected)nb.click();}finally{jdQuickPay=false;}const m=$('modal');m.classList.remove('jd-stealth');
    if($('modal-title').textContent===before&&!m.classList.contains('hidden')&&document.contains(nb))m.classList.add('hidden');}});
 });
 return list;
}
// Who is asking: a neighbor's portrait, the rival's badge, or Mack or Pooch.
// The face for a stop (Phase 3: neighbors, the named rivals, Mack or Pooch; see acts.js).
function jdFace(s){return jdFaceFor(s);}
// ----- Ask Mack: a dog treat buys his advice. He marks the choice he'd make and says why in one line. -------------
// Treats are road prizes; a new town starts with 2. Advice is kept per stop, so opening the stop again is free.
function mkTreats(){return game?.shop?.treats??0;}
// A choice's price in dollars from its label ("$12,500", "$1.2k", "$2M"), or 0 when it's free.
function mkPrice(c){const m=String(c.cost??'').match(/\$([\d,.]+)\s*([kKM]?)/);if(!m)return 0;const n=Number(m[1].replace(/,/g,''));return Math.round(n*(m[2]==='M'?1e6:/k/i.test(m[2])?1e3:1));}
// Mack's advice for a list of choices ({label, cost, disabled, acted, pick, effect}). type: the stop kind or decision
// type. Returns {i, why}: i is the choice's index, or -1 for "drive on / not now".
function mkAdvise(choices,type){
 const cash=game.cash,net=game.history?.at(-1)?.operatingCashFlow??0,cushion=Math.max(15000,20000+Math.max(0,-net)*3);
 const ok=c=>c&&!c.disabled,safe=c=>ok(c)&&cash-mkPrice(c)>=cushion,at=p=>choices.findIndex(c=>c.pick===p),pickOf=(...ps)=>{for(const p of ps){const i=at(p);if(i>=0&&ok(choices[i]))return i;}return -1;};
 const firstSafe=f=>choices.findIndex(c=>safe(c)&&f(c));
 if(type==='storm'||type==='failure'){if(safe(choices[at('fix')]))return {i:at('fix'),why:'Fix it for good. You can afford it, and neighbors stay happy.'};if(safe(choices[at('temporary')]))return {i:at('temporary'),why:'A quick patch keeps neighbors online and saves cash for now.'};const i=pickOf('ignore');return {i,why:'Money is tight. Wait, and fix it when more cash comes in.'};}
 if(type==='crisis'){let best=-1,bm=1e9;choices.forEach((c,i)=>{if(!safe(c))return;const m=Number(String(c.effect).match(/(\d+) month/)?.[1]??99);if(m<bm){bm=m;best=i;}});if(best>=0)return {i:best,why:'This plan gets neighbors back to normal fastest, and you can afford it.'};let cheap=-1,cp=1e15;choices.forEach((c,i)=>{if(ok(c)&&mkPrice(c)<cp){cp=mkPrice(c);cheap=i;}});return {i:cheap,why:'Cash is tight, so pick the plan that costs the least.'};}
 if(type==='rival'){const i=firstSafe(c=>c.acted);return i>=0?{i,why:'A neighbor deal is cheaper than winning people back later.'}:{i:-1,why:'Save your cash. Happy neighborhoods keep rivals out on their own.'};}
 if(type==='speed'){const i=at('tuneup');return safe(choices[i])?{i,why:'A quick Tune-Up keeps the slowest place happy, and you can afford it.'}:{i:at('look'),why:'Look first, and pick the fix that fits your cash.'};}
 if(type==='region'){const c=choices[0];return c&&ok(c)&&cash-mkPrice(c)>=cushion*2?{i:0,why:'You earn more than you spend and have savings. Time to grow!'}:{i:-1,why:'Wait a little and save up, so a new place doesn’t empty your piggy bank.'};}
 if(type==='sea'){const i=at('sandbags');return safe(choices[i])?{i,why:'Sandbags keep every storm place safe, and you can afford them.'}:{i:at('crews'),why:'Your crews are free! Send them to the big storms first.'};}
 if(type==='slide')return {i:at('route'),why:'Lay it yourself. The shortest way around costs the least.'};
 if(type==='letter'){const i=choices.findIndex(c=>ok(c)&&c.acted&&(!mkPrice(c)||safe(c)));return i>=0?{i,why:'Neighbors remember when you help them.'}:{i:choices.findIndex(c=>!c.acted),why:'Say thanks for now. You can help when you have more cash.'};}
 if(type==='cash'){const i=at('borrow');return cash<0&&ok(choices[i])?{i,why:'A small loan keeps the lights on. Pay it back as customers grow.'}:{i:at('money'),why:'Check your prices first. A small raise can fix this without a loan.'};}
 if(type==='bid'){const c=choices[0];return c&&ok(c)&&net>0&&cash-mkPrice(c)>=cushion?{i:0,why:'More neighborhoods means more customers, and you can afford it.'}:{i:-1,why:'Grow your savings first. Bids come around again.'};}
 // anything else (offers, hiring, upgrades, Town Hall): yes when you're earning and can afford it, otherwise pass
 const free=choices.findIndex(c=>ok(c)&&c.acted&&!mkPrice(c));
 if(net>0){const i=firstSafe(c=>c.acted&&mkPrice(c)>0);if(i>=0)return {i,why:'You earn more than you spend, so this is a good time to say yes.'};}
 if(free>=0&&!/look|story|thanks/.test(choices[free].pick??''))return {i:free,why:'It costs nothing, so why not?'};
 const no=choices.findIndex(c=>ok(c)&&!c.acted);return {i:no,why:net>0?'Mack would keep this cash for building.':'Money is tight right now. Mack would pass this time.'};
}
// Ask Mack inside a decision pop-up: reads its choice buttons the way a stop does, marks his pick and says why.
function mkModalChoices(){const type=game.pendingDecision?.type;return [...document.querySelectorAll('#modal-choices button.decision-button,#modal-content button[data-community-choice]')].filter(b=>!/selected amount/i.test(b.textContent)).map((b,i)=>{const attr=b.dataset.response??b.dataset.strategy??b.dataset.world??b.dataset.communityChoice??(b.dataset.crisisPlan!==undefined?String(i):b.classList.contains('positive-choice')?'positive':b.classList.contains('negative-choice')?'negative':null),t=b.textContent;return {b,label:b.querySelector('strong')?.textContent??t,effect:t,cost:t.match(/[−-]?\$[\d,.]+[kKM]?/)?.[0]?.replace(/^[−-]/,'')??null,disabled:b.disabled,acted:!/^(hold|pass|ignore|decline|negative|delay|steady)$/.test(attr??''),pick:attr};});}
function mkModalMark(guide,a){const list=mkModalChoices(),c=list[a?.i];guide.querySelector('[data-mk-ask]')?.remove();guide.querySelector('.mk-why')?.remove();guide.insertAdjacentHTML('beforeend',mkAskHtml(a));if(c){c.b.classList.add('mk-picked');c.b.insertAdjacentHTML('afterbegin','<em class="jd-mack jd-says">🐾 Mack says</em>');}}
function mkModalAsk(guide){const key=guide.dataset.guideActionId,j=jdState(game);j.asked??={};const done=j.asked[key];if(done){mkModalMark(guide,done);return;}guide.insertAdjacentHTML('beforeend',mkAskHtml(null));guide.querySelector('[data-mk-ask]')?.addEventListener('click',()=>{if(!mkSpend())return;const type=game.pendingDecision?.type==='crisis'?'crisis':game.pendingDecision?.type,a=mkAdvise(mkModalChoices(),type);j.asked[key]=a;save();mkModalMark(guide,a);});}
// Spends one treat; false when there are none.
function mkSpend(){if(!game.shop||mkTreats()<1)return false;game.shop.treats--;save();return true;}
// The "Ask Mack" row for a stop or a decision pop-up: a button while unasked, Mack's line once asked.
function mkAskHtml(advice){if(advice)return `<p class="mk-why" role="status">🐾 <b>Mack:</b> ${escapeHtml(advice.why)}</p>`;const n=mkTreats();return `<button type="button" class="mk-ask" data-mk-ask${n<1?' disabled':''}><span>🦴 Ask Mack · 1 treat</span><small>${n<1?'Find dog treats on the road':`You have ${n} treat${n===1?'':'s'}`}</small></button>`;}
// The scene's words and choices for a stop. Returns {place, line, quotes, choices, driveLabel}.
function jdSceneInfo(s){
 const place=s.districtId?byId(s.districtId)?.name??'':'',e=game.pendingDecision,quotes=(s.letters??[]).map(l=>({who:tfPerson(l.who),t:tfLine(l)}));
 let line=s.line||jdKindLine[s.kind]||'',choices=[];
 const typed=t=>jdTypeLine[t]?.replace('{place}',place||'town');
 if(s.kind==='decision'||s.kind==='crisis'){line=s.kind==='crisis'?jdCrisisLine[e?.crisis?.kind]??e?.description??line:typed(e?.type)??e?.description??line;choices=jdHarvest(s,()=>showDecision(),s.kind==='crisis'?'crisis':e?.type);}
 else if(s.kind==='offer'){const a=(game.boardAlerts??[]).find(x=>x.id===s.alertId);line=typed(a?.type)??a?.description??line;const keep=game.pendingDecision;choices=jdHarvest(s,()=>openBoardAlert(s.alertId),a?.type);if(!keep&&game.pendingDecision?.id===s.alertId)game.pendingDecision=null;}
 else if(s.kind==='recruit')choices=jdHarvest(s,()=>presentPendingRecruitmentOffer(),'recruit');
 else if(s.kind==='infra')choices=jdHarvest(s,()=>presentPendingInfrastructureUpgradeOffer(),'infra');
 else if(s.kind==='townhall'){const st=(game.communityStories??[]).find(x=>x.id===s.storyId),v=st&&jdTownHallVoice(st);if(v)s.who=v.id;line=st?(v?`${v.short} says: “${st.description} Can you help? There’s a Town Hall vote.”`:`${st.resident} (${(st.role??'a neighbor').toLowerCase()}) says: ${st.description}`):`A neighbor has an idea for ${place||'the neighborhood'}.`;choices=jdHarvest(s,()=>showCommunityStories(),'townhall');}
 else if(s.kind==='letter'){const l=s.letter,p=tfPerson(l.who);line=tfLine(l);choices=tfActions(l).map(a=>({label:a.label,effect:'',cost:null,disabled:a.disabled,acted:true,pick:'help',run:()=>{l.read=true;save();a.run();}}));choices.push({label:`💌 Thanks, ${p.short}!`,effect:'Put the letter in the Journal',cost:null,acted:false,pick:'thanks',run:()=>{l.read=true;save();rvRenderTray();}});}
 else if(s.kind==='rival'){const rp=JD_RIVALS[rrRival()?.id??''];if(rp)line=`${rp.name} says: ${rp.says} ${line}`;let cost=null;try{cost=billboardAnswerCost(game,s.districtId);}catch{}if(cost!==null)choices=[{label:'🤝 Neighbor deal: take it down',effect:'Neighbors stay with you',cost:money(cost),disabled:!canFundPurchase(cost),acted:true,pick:'answer',run:()=>rrAnswer(s.districtId)}];}
 else if(s.kind==='speed'){const top=wantingNeighborhoods()[0],n=wantingNeighborhoods().length;line=n?`Everyone is online at once! ${n===1?'One neighborhood wants':`${n} neighborhoods want`} more speed.`:'Everyone is online at once, and your network kept up!';let cost=null;if(top)try{cost=tuneUpCost(game,top.id);}catch{}
  if(top&&cost!==null)choices.push({label:`📶 Tune-Up ${byId(top.id)?.name??''}`,effect:'The quick fix for the slowest place',cost:money(cost),disabled:!canFundPurchase(cost),acted:true,pick:'tuneup',district:top.id,run:()=>{game.pendingSpeedWave=null;doTuneUp(top.id);}});
  choices.push({label:'🗺 See every neighborhood',effect:'Pick Tune-Ups or Fast Fiber',cost:null,acted:false,pick:'look',run:()=>presentSpeedWave()});}
 else if(s.kind==='acq')choices=[{label:'🏢 Look at the offer',effect:'See the price and what you’d get',cost:null,acted:false,pick:'look',run:()=>presentPendingAcquisitionNotice()}];
 else if((s.kind==='story'||s.kind==='intro')&&jdStoryNow()){const x=jdStoryScene(s);return {place,line:x.line,quotes,choices:x.choices,driveLabel:x.driveLabel,mackDrive:false,eyebrow:x.eyebrow,goal:x.goal,heading:x.heading};}
 else if(s.kind==='story')choices=[{label:'📖 Start the next chapter',effect:'At the depot',cost:null,acted:false,pick:'story',run:()=>{ntShow('depot');rvRoot.querySelector('.dp-main').scrollTop=0;}}];
 else if(s.kind==='cash')choices=[{label:'🏦 Borrow a little',effect:'A loan you pay back each month',cost:null,disabled:activeLoanCount(game)>=3,acted:true,pick:'borrow',run:()=>showFinancing()},{label:'🏷️ Look at prices',effect:'In the Depot’s Money tab',cost:null,acted:false,pick:'money',run:()=>{ntShow('depot');dpOpenRoom('money');}}];
 else if(s.kind==='bid'){const b=s.bid??dpBid();choices=[{label:'🎯 Play the bid game',effect:`Win ${(b.top??6)>2?`2 to ${b.top??6}`:b.top} new neighborhoods`,cost:`${money(b.min)}–${money(b.max)}`,acted:true,pick:'bid',run:()=>startGreenfieldBid()}];}
 else if(s.kind==='region'){const p=regionReady(game);if(p){const c=regionOpenCost(game);line=`${line} ${p.icon} ${p.rule}`;choices=[{label:`${p.icon} Open the road to ${p.name}`,effect:`Four new neighborhoods and a new rule · ${money(Math.max(0,game.cash-c))} left after`,cost:money(c),disabled:!canFundPurchase(c),acted:true,pick:'open',run:()=>showRegionOpen()}];}}
 else if(s.kind==='packnews')choices=[{label:'🗺️ Can’t wait!',effect:'Mack will tell you when the road can open',cost:null,plain:true,acted:false,pick:'thanks',run:()=>{jdState(game).done.packnews=game.month;}}];
 else if(s.kind==='sea'&&game.seaStorm){const c=sandbagCost(game),n=game.seaStorm.hits.length;choices=[{label:'🚚 Send your 2 crews',effect:'Pick the 2 places that need help most',cost:null,acted:true,pick:'crews',puzzle:'storm'},{label:'🧱 Sandbags everywhere',effect:`Keeps all ${n} storm place${n===1?'':'s'} safe`,cost:money(c),disabled:game.cash<c,acted:true,mack:true,pick:'sandbags',run:()=>{game=sandbagStorm(game);save();render();rvRibbon('🧱 Sandbags are down. Every storm place is safe!');}}];}
 else if(s.kind==='slide'&&game.slide){const g=detourGrid(game.slide.seed),step=detourStep(game),long=step*(g.best.length+4);choices=[{label:'🗺️ Find a way around',effect:'Lay the cable yourself. A short way costs less!',cost:`${money(step)} a piece`,acted:true,pick:'route',puzzle:'detour'},{label:'🐾 Mack’s long way',effect:`${g.best.length+4} pieces, no puzzle`,cost:money(long),disabled:game.cash<long,acted:true,mack:true,pick:'long',run:()=>{game=fixSlide(game,null);save();render();rvRibbon(`⛰️ ${byId(s.districtId)?.name??'They'} ${byId(s.districtId)?'is':'are'} back online!`);}}];}
 const mackDrive=!choices.some(c=>c.mack)&&!['crisis','story','letter','cash'].includes(s.kind);
 const driveLabel=s.kind==='crisis'?'🚚 Drive on (decide before the month ends)':s.lane==='urgent'?'🚚 Drive on (Mack decides at month’s end)':'🚚 Drive on (decide later)';
 return {place,line,quotes,choices:choices.slice(0,4),driveLabel,mackDrive};
}
// Opens the stop scene for the active stop (pulled over, or tapped on the tray, sign or screen-reader list).
function jdShowScene(s){
 if(!s||ntScreen!=='road')return;jdCloseScene(false);jdPuzzleCancel();rvCloseCard();tfCloseLetter();
 const info=jdSceneInfo(s),j=jdState(game),tip=jdTip(s,{letter:'letter',speed:'speed',rival:'rival',intro:'intro'}[s.kind],info.mackDrive||s.lane==='urgent');j.opened=s.key;jdSceneStop={...s,info};
 jdSceneOpener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 const el=document.createElement('div');el.className='jd-scene';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','jd-scene-title');el.tabIndex=-1;
 const cost=c=>c.plain?'':c.cost?`<b class="jd-cost">${escapeHtml(c.cost)}</b>`:'<b class="jd-cost free">Free</b>';
 const mkType=s.kind==='decision'?game.pendingDecision?.type:s.kind==='offer'?(game.boardAlerts??[]).find(x=>x.id===s.alertId)?.type??'offer':s.kind,mkAsk=game.experience==='story'&&!['story','intro','packnews','acq'].includes(s.kind)&&info.choices.some(c=>!c.disabled),adv=(j.asked??={})[s.key]??null;
 el.innerHTML=`${s.districtId&&byId(s.districtId)?'<div class="jd-pic" aria-hidden="true"><canvas></canvas></div>':''}<div class="jd-scene-head"><span class="jd-face">${jdFace(s)}</span><span><small>${info.eyebrow?escapeHtml(info.eyebrow):`${s.icon} Next stop${info.place?` · ${escapeHtml(info.place)}`:''}`}</small><strong id="jd-scene-title">${escapeHtml(s.title)}</strong></span></div>
 ${info.line?`<p class="jd-line">${escapeHtml(info.line)}</p>`:''}${info.goal?`<div class="jd-goal"><span><b>🎯 ${escapeHtml(info.goal.text)}</b><small>${info.goal.value.toLocaleString('en-US')} of ${info.goal.target.toLocaleString('en-US')}</small></span><i role="progressbar" aria-label="Goal progress" aria-valuemin="0" aria-valuemax="${info.goal.target}" aria-valuenow="${info.goal.value}"><b style="width:${Math.round(info.goal.value/info.goal.target*100)}%"></b></i></div>`:''}${tip?`<p class="jd-tip"><img src="${ntPups.Mack}" alt="" width="22" height="22"><span><b>Mack’s tip:</b> ${escapeHtml(tip)}</span></p>`:''}${info.heading?`<p class="jd-ask">${escapeHtml(info.heading)}</p>`:''}${info.quotes.map(q=>`<p class="jd-quote">${q.who?tfFace(q.who,22):''}<span>${escapeHtml(q.t)}</span></p>`).join('')}
 ${mkAsk?mkAskHtml(adv):''}<div class="jd-choices">${info.choices.map((c,i)=>`<button type="button" data-jd-choice="${i}"${c.disabled?' disabled':''}${adv?.i===i?' class="jd-picked"':''}><span>${adv?.i===i?'<em class="jd-mack jd-says">🐾 Mack says</em>':''}${c.mack?'<em class="jd-mack jd-default">If you drive past</em>':''}<strong>${escapeHtml(c.label)}</strong>${c.effect?`<small>${escapeHtml(c.effect)}</small>`:''}</span>${cost(c)}</button>`).join('')}</div>
 <button type="button" class="jd-drive${adv?.i===-1?' jd-picked':''}" data-jd-drive>${adv?.i===-1?'<em class="jd-mack jd-says">🐾 Mack says</em>':''}${escapeHtml(info.driveLabel)}${info.mackDrive?'<em class="jd-mack jd-default">Also what happens if you drive past</em>':''}</button>`;
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(jdPz){jdPuzzleCancel();jdShowScene(s);}else jdDriveOn();}else if(e.key==='Tab'){const f=[...el.querySelectorAll('button:not([disabled])')];if(!f.length)return;const a=f.indexOf(document.activeElement);if(e.shiftKey&&a<=0){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&a===f.length-1){e.preventDefault();f[0].focus();}}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-mk-ask')){if(!mkSpend())return;const a=mkAdvise(info.choices,mkType);jdState(game).asked[s.key]=a;save();jdShowScene(s);rvRoot.querySelector('.jd-scene .jd-picked')?.focus({preventScroll:true});return;}if(b.hasAttribute('data-jd-drive')){jdDriveOn();return;}if(b.closest('.jd-puzzle')){jdPuzzleTap(el,s,b);return;}const c=info.choices[Number(b.dataset.jdChoice)];if(c?.puzzle){jdPuzzleOpen(el,s,c);return;}if(c)jdChoose(s,c);});
 rvRoot.querySelector('.rv-frame').append(el);dyPaintLot(el.querySelector('.jd-pic canvas'),s.districtId);(el.querySelector('.jd-choices button:not([disabled])')??el.querySelector('[data-jd-drive]')).focus({preventScroll:true});
}
// ----- Phase 5 stop puzzles: Storm Shelf (pick two places for your crews) and The Detour (lay a cable around the rocks).
// Both live inside the stop sheet, are tap-only with Back and Undo, and say what changed in a polite live region.
let jdPz=null;
// Swaps the sheet's choices for the puzzle.
function jdPuzzleOpen(el,s,c){jdPz={kind:c.puzzle,c,picks:[]};el.querySelector('.jd-choices').outerHTML='<div class="jd-puzzle"></div>';el.querySelector('.jd-drive').hidden=true;jdPuzzleDraw(el,null);el.querySelector('.jd-puzzle button:not([disabled])')?.focus({preventScroll:true})}
// Draws the puzzle; keep: the cell or place to keep focus on after a tap.
function jdPuzzleDraw(el,keep,say=''){
 const box=el.querySelector('.jd-puzzle'),z=jdPz;if(!box||!z)return;let body,note,ready,go;
 if(z.kind==='storm'){const st=game.seaStorm;if(!st)return;const need=Math.min(2,st.hits.length);ready=z.picks.length>0;go='👥 Send the crews';note=say||`${z.picks.length} of ${need} crews sent`;
  body=`<p class="jd-ask">Tap ${need===1?'the place':'2 places'} for your crews. ⛈ big storms always hit. 🌧 small ones hit half the time.</p><div class="jd-choices jd-storm">${st.hits.map(h=>{const d=game.districts.find(x=>x.id===h.id),on=z.picks.includes(h.id);return `<button type="button" data-jd-storm="${h.id}" aria-pressed="${on}"><span class="jd-storm-sky" aria-hidden="true">${h.big?'⛈':'🌧'}</span><span><strong>${escapeHtml(byId(h.id)?.name??'')}</strong><small>${h.big?'Big storm':'Small storm'} · ${(d?.subscribers??0).toLocaleString('en-US')} homes</small></span><b aria-hidden="true">${on?'👥':''}</b></button>`;}).join('')}</div>`;}
 else{const sl=game.slide;if(!sl)return;const g=detourGrid(sl.seed),step=detourStep(game),at=z.picks.at(-1)??g.start,bad=new Set([...g.rock,...g.closed]);ready=at===g.end;go=`🔌 Lay the cable · ${money(z.picks.length*step)}`;
  const near=c=>c-at===g.w||at-c===g.w||(Math.abs(c-at)===1&&Math.floor(c/g.w)===Math.floor(at/g.w));
  note=say||(ready?(z.picks.length===g.best.length?`🏅 Shortest way! ${z.picks.length} pieces`:`${z.picks.length} pieces. A shorter way costs less.`):`${z.picks.length} piece${z.picks.length===1?'':'s'} · ${money(z.picks.length*step)}`);
  body=`<p class="jd-ask">Tap squares next to the cable to lay it from ⚡ to 🏠. Go around ⛰ rocks and 🚧 closed roads.</p><div class="jd-detour" style="--w:${g.w}">${Array.from({length:g.w*g.h},(_,i)=>{const r=Math.floor(i/g.w)+1,col=i%g.w+1,on=z.picks.includes(i),what=i===g.start?['⚡','start']:i===g.end?['🏠',`${byId(sl.id)?.name??'home'}`]:g.rock.includes(i)?['⛰','rock']:g.closed.includes(i)?['🚧','closed']:on?['🔌','cable']:['',near(i)&&!ready?'open, next to the cable':'open'];return `<button type="button" data-jd-cell="${i}" class="${on?'on':''}${near(i)&&!ready&&!bad.has(i)&&!on?' next':''}"${bad.has(i)||i===g.start?' disabled':''} aria-label="Row ${r}, column ${col}: ${what[1]}">${what[0]}</button>`;}).join('')}</div>`;}
 box.innerHTML=`${body}<p class="jd-pz-note" aria-live="polite">${escapeHtml(note)}</p><div class="jd-choices jd-pz-row"><button type="button" data-jd-pz="back">← Back</button>${z.kind==='detour'?`<button type="button" data-jd-pz="undo"${z.picks.length?'':' disabled'}>↩ Undo</button>`:''}<button type="button" data-jd-pz="go" class="go"${ready?'':' disabled'}>${go}</button></div>`;
 if(keep)box.querySelector(keep)?.focus({preventScroll:true});
}
// A tap inside a puzzle: pick or unpick a place, add a cable piece (tapping the last one takes it back), Undo, Back, or go.
function jdPuzzleTap(el,s,b){
 const z=jdPz,ds=b.dataset;if(!z)return;
 if(ds.jdPz==='back'){jdPuzzleCancel();jdShowScene(s);return;}
 if(ds.jdPz==='undo'){z.picks.pop();jdPuzzleDraw(el,null);(el.querySelector('[data-jd-pz="undo"]:not([disabled])')??el.querySelector('[data-jd-pz="back"]'))?.focus({preventScroll:true});return;}
 if(ds.jdPz==='go'){const picks=[...z.picks],c=z.c;jdPz=null;ntEvent('stop_puzzle',{kind:z.kind,how:'solved'});jdChoose(s,{...c,run:z.kind==='storm'?()=>{game=shelterStorm(game,picks);save();render();rvRibbon(`👥 Your crews are ready at ${picks.map(id=>byId(id)?.name).join(' and ')}.`);}:()=>{game=fixSlide(game,picks);save();render();rvRibbon(`🔌 ${byId(s.districtId)?.name??'They'} ${byId(s.districtId)?'is':'are'} back online!`);}});return;}
 if(ds.jdStorm){const id=ds.jdStorm,i=z.picks.indexOf(id);let say='';if(i>=0)z.picks.splice(i,1);else if(z.picks.length<2)z.picks.push(id);else say='Both crews are busy. Tap a place again to call its crew back.';jdPuzzleDraw(el,`[data-jd-storm="${id}"]`,say);return;}
 if(ds.jdCell!==undefined){const g=detourGrid(game.slide.seed),c=Number(ds.jdCell),at=z.picks.at(-1)??g.start;let say='';
  if(c===at&&z.picks.length)z.picks.pop();else if(z.picks.includes(c))say='The cable already goes there. Tap its end to take a piece back.';else if(at===g.end)say='The cable is home! Lay it, or Undo to try another way.';
  else if(c-at===g.w||at-c===g.w||(Math.abs(c-at)===1&&Math.floor(c/g.w)===Math.floor(at/g.w)))z.picks.push(c);else say='Pick a square right next to the end of the cable.';
  jdPuzzleDraw(el,`[data-jd-cell="${c}"]`,say);}
}
// The player backed out of a puzzle (Back, Escape, or the sheet closed under it): report it once.
function jdPuzzleCancel(){if(jdPz)ntEvent('stop_puzzle',{kind:jdPz.kind,how:'cancel'});jdPz=null;}
// Closes the sheet; focus goes back to where it was (the tray chip, the sign's list item, or the play button).
function jdCloseScene(restore=true){const el=rvRoot?.querySelector('.jd-scene');if(!el)return;const had=el.contains(document.activeElement);el.remove();jdSceneStop=null;if(restore&&had&&ntScreen==='road')(jdSceneOpener?.isConnected?jdSceneOpener:rvRoot.querySelector('[data-rv-play]'))?.focus({preventScroll:true});jdSceneOpener=null;}
// A choice: remember it (for the callback and stop_choice), close the sheet, run today's code for it.
function jdChoose(s,c){
 const j=jdState(game);j.opened=s.key;j.pick={key:s.key,choice:c.pick??'answered',acted:Boolean(c.acted),district:c.district??s.districtId};j.passed??={};j.passed[s.key]=jdWeek();save();
 jdCloseScene();jdQuickPay=true;try{c.run();jdResult(s,c);}catch(err){toast(err.message);}finally{jdQuickPay=false;}
 rvRenderTray();rvRenderHud();
}
// Drive on: the stop stays as the Next stop (tap the chip or the sign any time); no more pulling over for it.
function jdDriveOn(){const s=jdSceneStop;if(!s){jdCloseScene();return;}const j=jdState(game);j.passed??={};j.passed[s.key]=jdWeek();if(s.kind==='intro')j.done[s.key]=game.month;save();ntEvent('stop_choice',{kind:s.kind,how:'player',choice:'drive_on'});jdCloseScene();}
// ----- On the road: the signpost lot, slowing down and pulling over ----------------------------
// Picks the lot the stop's signpost stands on: one already up the road (so nothing pops in close by), preferably
// one that already shows the stop's neighborhood; urgent stops must be reached before the month ends.
function jdClaimLot(s){
 for(const lot of rvLots.values())if(lot.stopKey===s.key)return lot;
 const monthEnd=(game.month+1)*WEEKS_PER_MONTH*RV_SEG,hi=s.lane==='urgent'?Math.min(rvDist+RV_SEG*2.6,monthEnd-RV_SEG*.25+JD_PULL):rvDist+RV_SEG*3,lo=rvDist+JD_PULL+RV_SEG*.5;
 if(hi<lo)return null;
 const ok=[...rvLots.values()].filter(l=>l.wy>=lo&&l.wy<=hi&&!l.stopKey&&!l.cb&&!(rvFork&&l.wy>rvFork.wy-RV_SEG*.3&&l.wy<rvFork.wy+RV_SEG*1.6)).sort((a,b)=>b.wy-a.wy);if(!ok.length)return null;
 const lot=(s.districtId&&ok.find(l=>l.id===s.districtId))??ok[0];
 if(s.districtId&&lot.id!==s.districtId){lot.id=s.districtId;lot.born=performance.now();}
 lot.stopKey=s.key;return lot;
}
// Called every frame from rvLoop with the distance the truck would move. Returns the distance it may move, slowing
// down for the stop's lot, and opens the scene once pulled over. Crises pull over right away.
function jdRoadStep(move){
 if(!game||game.bankrupt||jdSceneStop||ntScreen!=='road')return move;
 // The director is asked a few times a second, not every frame; drive.js draws the sign from jdNow.
 const t=performance.now();if(t-jdNowAt>250||!jdNow){jdNow=jdCurrent();jdNowAt=t;}const s=jdNow;for(const lot of rvLots.values())if(lot.stopKey&&lot.stopKey!==s?.key)lot.stopKey=null;
 if(!s)return move;const j=jdState(game);if(j.passed?.[s.key]!==undefined)return move;
 if(s.kind==='crisis'){jdShowScene(s);return 0;}
 const lot=jdClaimLot(s);
 if(!lot){// no lot in reach before the month ends: an urgent stop pulls over where the truck is
  if(s.lane==='urgent'&&(game.month+1)*WEEKS_PER_MONTH*RV_SEG-rvDist<RV_SEG*.35){jdShowScene(s);return 0;}return move;}
 const left=lot.wy-JD_PULL-rvDist;if(left<=0.5){jdShowScene(s);return 0;}
 if(shouldReduceMotion())return Math.min(move,left);
 return Math.min(left,move*Math.max(.18,Math.min(1,left/JD_EASE)));
}
// The stop's sign was tapped (or its screen-reader item, or the tray chip on the road).
function jdTapStop(){const s=jdCurrent();jdNow=s;if(s)jdShowScene(s);}
// ----- Callbacks: results of your choices, seen on the road 2-3 months later ------------------
// Words for a callback: the neighbor's own line when one lives there, otherwise a line for the choice.
function jdCallbackLine(c){
 const place=byId(c.districtId)?.name??'town',p=c.who?tfPerson(c.who):tfPeople.find(x=>x.home===c.districtId),d=game.districts.find(x=>x.id===c.districtId);
 if(p&&d&&(d.status==='active'||d.status==='upgrading')&&!(d.outageMonths>0)&&p.lines.thriving)return `Remember ${p.short} in ${place}? “${p.lines.thriving}”`;
 const k=c.decision??c.kind,ch=c.choice;
 if(k==='storm'||k==='failure')return d?.deferredRepair||(d?.outageMonths??0)>0?`${place} is still waiting for its full repair. The cones are still up.`:`Remember the outage in ${place}? The lights are on and everyone’s back online.`;
 if(c.kind==='rival')return `Remember the billboard in ${place}? It’s gone, and your neighbors stayed with you.`;
 if(c.kind==='townhall')return `Remember the Town Hall chat in ${place}? Neighbors are still talking about it.`;
 if(c.kind==='speed')return `${place} has been zooming along since the Tune-Up.`;
 if(k==='housing'||k==='contract'||k==='grant')return `Remember that offer in ${place}? Check the Journal to see how it turned out.`;
 if(c.kind==='recruit')return 'Your new crew members are settling in. Builds feel a little quicker.';
 if(c.kind==='infra')return 'The refreshed gear is humming along. Fewer breakdowns lately!';
 return ch?`Remember your choice in ${place}? Neighbors noticed.`:`Things are looking up in ${place}.`;
}
// Month's end: due callbacks get a lot up the road; passing it shows the ribbon (jdPassCallbacks).
function jdQueueCallbacks(busy=0){if(!game)return;for(const c of jdDueCallbacks(game,busy)){const at=c.districtId?[...rvLots.values()].filter(l=>l.wy>rvDist+RV_SEG*.9&&l.wy<rvDist+RV_SEG*2.6&&!l.stopKey&&!l.cb).sort((a,b)=>a.wy-b.wy)[0]:null;
 const line=jdCallbackLine(c);if(!at){if(c.ribbon)rvRibbon(`💭 ${line}`,c.districtId??null);jdJournal(game,line);continue;}if(at.id!==c.districtId){at.id=c.districtId;at.born=performance.now();}at.cb={line,ribbon:c.ribbon,kind:c.kind,decision:c.decision,fx:c.kind==='rival'?'gone':c.decision==='storm'||c.decision==='failure'?'lights':'party'};}save();}
// The truck passes a callback lot: ribbon and a line in the Journal.
function jdPassCallbacks(){for(const lot of rvLots.values())if(lot.cb&&!lot.cb.shown&&lot.wy<rvDist+JD_PULL){lot.cb.shown=true;if(lot.cb.ribbon)rvRibbon(`💭 ${lot.cb.line}`,lot.id);jdJournal(game,lot.cb.line);save();}}
// A line in the Journal (game.journey.notes), kept short.
function jdJournal(g,t){const j=jdState(g);j.notes.push({month:g.month,t});if(j.notes.length>jdRules.keep)j.notes.splice(0,j.notes.length-jdRules.keep);}
// ----- Look ----------------------------------------------------------------------------------
(function jdStyle(){if(document.getElementById('jd-style'))return;const st=document.createElement('style');st.id='jd-style';st.textContent=`
#modal.jd-stealth{visibility:hidden!important;pointer-events:none!important}
.jd-scene{position:absolute;left:8px;right:8px;bottom:8px;z-index:7;max-height:calc(100% - 80px);overflow:auto;padding:14px 14px 12px;border-radius:20px;background:#fffaf0;border:2px solid #e8d9b5;box-shadow:0 14px 36px #12322b55;color:#173143;animation:jd-up .28s cubic-bezier(.2,1.1,.3,1) both}
@keyframes jd-up{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
html[data-portfolio-motion=reduce] .jd-scene{animation:none}
.jd-scene:focus{outline:none}
.jd-scene-head{display:flex;align-items:center;gap:12px}
.jd-pic{position:relative;height:88px;margin:-14px -14px 0;border-radius:18px 18px 0 0;overflow:hidden}.jd-pic canvas{position:absolute;inset:0;width:100%;height:100%}.jd-pic::after{content:'';position:absolute;inset:auto 0 0;height:58px;background:linear-gradient(transparent,#fffaf0 45%)}.jd-pic+.jd-scene-head{position:relative;margin-top:-30px}.jd-pic+.jd-scene-head .jd-face img,.jd-pic+.jd-scene-head .jd-face svg{box-shadow:0 4px 10px rgba(23,49,67,.25)}
.jd-scene-head small{display:block;font:800 12px system-ui;color:#6b5a3a;letter-spacing:.02em}
.jd-scene-head strong{display:block;font:800 17px/1.25 system-ui;color:#173143}
.jd-face{flex:0 0 56px;width:56px;height:56px;display:grid;place-items:center}
.jd-face img,.jd-face svg{width:56px;height:56px;border-radius:50%;background:#f4ead2;border:2.5px solid #4b3a2f;box-sizing:border-box}
.jd-face .jd-pup{object-fit:contain;padding:2px}
.jd-rival{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;border:2.5px solid #4b3a2f;font-size:26px;box-sizing:border-box}
.jd-line{margin:10px 2px 8px;font:600 14px/1.45 system-ui;color:#3d4a52}.jd-goal{display:grid;gap:5px;margin:4px 2px 10px;padding:8px 10px;border-radius:12px;background:#fff3d6;color:#5f4a1f}.jd-goal>span{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.jd-goal b{font:800 14px/1.3 system-ui}.jd-goal small{font:700 12px/1.3 system-ui;color:#6b5428;white-space:nowrap}.jd-goal i{display:block;height:8px;border-radius:4px;background:#f0dfb5;overflow:hidden}.jd-goal i b{display:block;height:100%;background:#1d9e75;border-radius:4px}.jd-tip{display:flex;gap:8px;align-items:flex-start;margin:2px 2px 10px;padding:7px 9px;border-radius:12px;background:#eaf4f1;font:500 13px/1.4 system-ui;color:#24433c}.jd-tip img{flex:none;border-radius:50%}.jd-ask{margin:2px 2px 8px;font:800 13px/1.3 system-ui;color:#5f4a1f;letter-spacing:.01em}
.jd-quote{display:flex;gap:8px;align-items:flex-start;margin:6px 2px 8px;font:500 14px/1.5 Georgia,'Times New Roman',serif;color:#3a2f1c}
.jd-quote svg,.jd-quote img{flex:0 0 22px;width:22px;height:22px;border-radius:50%}
.jd-choices{display:grid;gap:7px;margin-top:8px}
.jd-choices button,.jd-drive{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:8px 12px;border:1.5px solid #cfc6aa;border-radius:14px;background:#fff;color:#173143;text-align:left;cursor:pointer;font:inherit}
.jd-choices button span{flex:1}
.jd-choices strong{display:block;font:800 14.5px/1.25 system-ui}
.jd-choices small{display:block;margin-top:2px;font:600 12.5px/1.35 system-ui;color:#4e5d64}
.jd-cost{flex:0 0 auto;padding:3px 8px;border-radius:9px;background:#fff3d6;color:#7a4a08;font:800 12.5px system-ui;font-variant-numeric:tabular-nums}
.jd-cost.free{background:#e2f3ec;color:#0f6b50}
.jd-scene em.jd-mack{display:table;margin:0 0 3px;padding:1px 8px;border-radius:8px;background:#173143;color:#fff;font:800 11px/1.5 system-ui;font-style:normal}.jd-drive em.jd-mack{display:inline-block;margin:0 8px 0 0}.jd-choices button.jd-picked,.jd-drive.jd-picked{border:2px solid #13805e!important;box-shadow:0 0 0 3px rgba(19,128,94,.16)!important}.jd-scene em.jd-default{background:#eef1ee;color:#4b5a55;font-weight:700}.jd-drive em.jd-default{display:block;margin:3px 0 0;background:none;padding:0;font:600 11px/1.3 system-ui;color:#5d6d68}.jd-scene em.jd-says{background:#13805e;color:#fff}.mk-ask{display:grid;gap:1px;width:100%;margin:0 0 10px;padding:9px 14px;border:2px dashed #c99a3b;border-radius:14px;background:#fff8e6;color:#5f3d07;text-align:left;cursor:pointer;min-height:48px}.mk-ask span{font:800 14.5px/1.3 system-ui}.mk-ask small{font:600 12px/1.3 system-ui;color:#7a5a1e}.mk-ask:disabled{opacity:.7;cursor:default}.mk-why{margin:0 0 10px;padding:9px 13px;border-radius:14px;background:#e3f6ee;border:1px solid #9fd8c1;color:#0f4d3a;font:600 14px/1.4 system-ui}#modal .mk-picked{outline:3px solid #13805e;outline-offset:2px}#modal .mk-picked em.jd-mack{display:table;margin:0 0 4px;padding:1px 8px;border-radius:8px;background:#13805e;color:#fff;font:800 11px/1.5 system-ui;font-style:normal}.story-coach .mk-ask,.story-coach .mk-why{grid-column:1/-1;margin:8px 0 0}html.dark-mode .jd-scene em.jd-default{background:#2a3a41;color:#c8d6da}html.dark-mode .jd-drive em.jd-default{background:none;color:#b9cdd3}html.dark-mode .jd-scene em.jd-says{background:#5fd0a8;color:#0d2a20}html.dark-mode .mk-ask{background:#3a3424;border-color:#b08a3e;color:#ffe2a6}html.dark-mode .mk-ask small{color:#e8cf9a}html.dark-mode .mk-why{background:#173a30;border-color:#2f6b55;color:#c9f0de}html.dark-mode #modal .mk-picked{outline-color:#5fd0a8}html.dark-mode #modal .mk-picked em.jd-mack{background:#5fd0a8;color:#0d2a20}
.jd-choices button:disabled{opacity:.55;cursor:default}
.jd-drive{justify-content:center;margin-top:10px;background:#f1ece0;border-color:#e0d6bd;font:800 14px system-ui;color:#173143}
.jd-choices button:focus-visible,.jd-drive:focus-visible{outline:3px solid #2a6fe0;outline-offset:2px}
html.dark-mode .jd-scene{background:#22312f;border-color:#3d5450;color:#eef4f5}
html.dark-mode .jd-pic::after{background:linear-gradient(transparent,#22312f 45%)}
html.dark-mode .jd-scene-head small{color:#e2cfa4}
html.dark-mode .jd-scene-head strong{color:#f3f7f6}
html.dark-mode .jd-line{color:#c9d6da}html.dark-mode .jd-goal{background:#3a3424;color:#f3e6c4}html.dark-mode .jd-goal small{color:#e2cfa4}html.dark-mode .jd-goal i{background:#4d4530}html.dark-mode .jd-tip{background:#2b403c;color:#d9ece7}html.dark-mode .jd-ask{color:#e2cfa4}
html.dark-mode .jd-quote{color:#f3ead2}
html.dark-mode .jd-choices button{background:#2b3d3a;border-color:#4a625d;color:#eef4f5}
html.dark-mode .jd-choices small{color:#bccbcd}
html.dark-mode .jd-cost{background:#4a3a17;color:#ffe2a6}
html.dark-mode .jd-cost.free{background:#16453a;color:#bdf0dd}
html.dark-mode .jd-scene em.jd-mack{background:#eef4f5;color:#173143}html.dark-mode .jd-choices button.jd-picked,html.dark-mode .jd-drive.jd-picked{border-color:#5fd0a8!important;box-shadow:0 0 0 3px rgba(95,208,168,.18)!important}
html.dark-mode .jd-drive{background:#33433f;border-color:#4a625d;color:#eef4f5}
html.dark-mode .jd-face img,html.dark-mode .jd-face svg{background:#3a4a44}
.jd-puzzle .jd-ask{margin:4px 0 8px}
.jd-storm-sky{flex:0 0 auto!important;font-size:24px}.jd-drive[hidden]{display:none}.jd-storm b{min-width:28px;font-size:22px;text-align:center}
.jd-storm button[aria-pressed="true"]{border-color:#0f6b50;background:#e2f3ec;box-shadow:inset 0 0 0 1.5px #0f6b50}
.jd-detour{display:grid;grid-template-columns:repeat(var(--w),1fr);gap:5px}
.jd-detour button{min-height:48px;border:1.5px solid #d8cfb5;border-radius:10px;background:#f6f1e4;color:#173143;font:22px/1 system-ui;cursor:pointer}
.jd-detour .next{border:1.5px dashed #2a6fe0;background:#fff}.jd-detour .on{background:#ffe7a3;border-color:#c98a06}.jd-detour :disabled{cursor:default;background:#e6dfcc}
.jd-pz-note{min-height:20px;margin:8px 2px;font:700 13px/1.35 system-ui}
.jd-pz-row{display:flex;flex-wrap:wrap}.jd-pz-row button{justify-content:center;flex:1 1 auto;width:auto}.jd-pz-row .go{flex-basis:100%;background:#173143;color:#fff}
.jd-puzzle button:focus-visible{outline:3px solid #2a6fe0;outline-offset:2px}
html.dark-mode .jd-storm button[aria-pressed="true"]{background:#16453a;border-color:#7fd8b6;box-shadow:inset 0 0 0 1.5px #7fd8b6}
html.dark-mode .jd-detour button{background:#2b3d3a;border-color:#4a625d;color:#eef4f5}html.dark-mode .jd-detour .next{background:#22312f;border-color:#8bb4ff}
html.dark-mode .jd-detour .on{background:#5a4512;border-color:#e0b04a}html.dark-mode .jd-detour :disabled{background:#1b2725}html.dark-mode .jd-pz-row .go{background:#eef4f5;color:#173143}
`;document.head.append(st);})();
