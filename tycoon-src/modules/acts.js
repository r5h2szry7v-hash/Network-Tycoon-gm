// ---------------------------------------------------------------------------------------------
// The Journey, Phase 3: Story mode as four acts told by neighbors (docs/NETWORK-TYCOON-JOURNEY-PLAN.md).
// Only runs with the Journey switch on (jdOn). The acts and chapter words live in director.js (JD_ACTS, JD_CH) so the
// scripted player can use them too; this file is the page side: the chapter stops' scenes, the act end (night drive,
// postcard, year plan, new vehicle), the rivals' names and faces, Town Hall told by a neighbor, Mack's tips inside
// stops, the plain result after a choice, the "Coming up" teaser and the one-time "new look" ribbon.
// Joined after stops.js into the page's app.js (shared module scope).
let jdNight=null,jdResultShown=null;
// Postcard lines for the Journal at each act's end.
const JD_POSTCARDS={1:'The first lights are on all over town. Rosa, Lena & Theo and Mei say thanks!',2:'Penny Pinch packed up her flyers. The town trusts you.',3:'Dev streamed the whole fiber party. Three regions cheered.',4:'Every street on the map is lit. What a road trip!'};
// Mack's first-time tips, shown once inside the first stop of each kind (they used to float over the road).
const JD_TIPS={any:'Tap a choice, or drive on. If you drive past, Mack picks the safe choice at month’s end.',letter:'Letters show how neighbors’ lives change with your network.',speed:'A Speed Wave! A Tune-Up is the quick fix. Fast Fiber is the big one.',rival:'A neighbor deal takes a billboard down and keeps neighbors with you.',intro:'Each chapter starts with a neighbor who needs help. Their goal stays on your card.'};
// What the director needs to know about the story right now (Story mode only): the chapter and whether its goal is met.
function jdStoryNow(){const st=game?.storyCampaign;if(game?.experience!=='story'||!st||st.complete)return null;const ch=Math.max(1,Math.min(storyChapters.length,st.chapter??1)),c=storyChapters[ch-1];return {chapter:ch,ready:(st.firstStoryComplete&&!st.storyTwoStarted)||c.measure(storyStats())>=c.target};}
// A chapter's goal progress, for the scene's goal bar.
function jdGoal(ch){const c=storyChapters[ch-1];if(!c)return null;const v=Math.min(c.target,c.measure(storyStats()));return {text:JD_CH[ch-1]?.goal??c.goal,value:v,target:c.target};}
// The rivals' Journey names (Penny Pinch, Baron Von Fiber) by engine rival id.
function jdRivalName(id){return JD_RIVALS[id]?.name??(game?.rivals??[]).find(r=>r.id===id)?.name??'A rival';}
// The face for a stop: a neighbor, a rival, Mack or Pooch.
function jdFaceFor(s){const rid=s.who==='penny'||s.who==='baron'?s.who:s.kind==='rival'?JD_RIVALS[rrRival()?.id??'']?.id:null;if(rid)return `<img class="tf-face" src="${artFaceSrc(rid)}" width="56" height="56" alt="">`;const p=s.who&&s.who!=='pooch'?tfPerson(s.who):null;if(p)return tfFace(p,56);const pup=s.who==='pooch'?'Pooch':s.lane==='urgent'||s.kind==='cash'||((s.kind==='intro'||s.kind==='story')&&!s.who)?'Mack':'Pooch';return `<img class="jd-pup" src="${ntPups[pup]}" alt="" width="56" height="56">`;}
// The year-end fork lands near an act end (within 2 months either way): the act end asks for the year plan instead.
function jdForkNear(){if(!game)return false;if(game.yearReviewPending)return true;const left=12-(game.month%12);return left<=2&&!(game.yearPlan&&game.yearPlan.startMonth>game.month);}
// Scene words and choices for a chapter's start (intro) and end (story). Returns {line, eyebrow, goal, choices, driveLabel}.
function jdStoryScene(s){
 const ch=s.chapter??game.storyCampaign?.chapter??1,act=jdActOf(ch),c=JD_CH[ch-1],eyebrow=`${act.icon} Act ${act.n} · ${act.title} · Chapter ${ch-act.first+1} of ${act.last-act.first+1}`;
 const done=()=>{jdState(game).done[s.key]=game.month;save();};
 if(s.kind==='intro'){
  const kind=storyChapters[ch-1]?.measure.toString()??'',build=/connected|regions|fiber/.test(kind),choices=[{label:'🚚 Let’s do it!',effect:c.goal,cost:null,plain:true,acted:false,pick:'go',run:()=>{done();rvRenderTray();}}];
  if(build)choices.push({label:'🗺️ Plan it at the depot',effect:'Pick a neighborhood on the map',cost:null,plain:true,acted:false,pick:'depot',run:()=>{done();ntShow('depot');}});
  return {line:c.ask,eyebrow,goal:jdGoal(ch),choices,driveLabel:'🚚 Drive on (the goal stays on your card)',tip:'intro'};
 }
 const end=ch===act.last,next=JD_CH[ch],na=JD_ACTS[act.n];let choices;
 if(!end)choices=[{label:'⭐ On to the next chapter',effect:next?`Next: ${next.goal}`:'',cost:null,plain:true,acted:false,pick:'next',run:()=>jdAdvanceChapter()}];
 else if(!na)choices=[{label:'🏆 Finish the story',effect:'Then keep building, your way',cost:null,plain:true,acted:false,pick:'finish',run:()=>jdAdvanceChapter()}];
 else if(jdForkNear())choices=Object.values(yearPlans).map(p=>({label:`${p.icon} ${p.name}`,effect:`Plan for next year, then Act ${na.n}: ${na.title}`,cost:null,plain:true,acted:false,pick:`plan_${p.id}`,run:()=>jdAdvanceChapter({plan:p.id})}));
 else choices=[{label:`🎉 On to Act ${na.n}: ${na.title}`,effect:act.reward.length?`Plus a present in the garage`:'',cost:null,plain:true,acted:false,pick:'next',run:()=>jdAdvanceChapter()}];
 if(end&&act.n===1)choices.push({label:'🛠️ Keep building, no more story',effect:'Free build: no chapter goals',cost:null,plain:true,acted:false,pick:'free',run:()=>jdAdvanceChapter({free:true})});
 return {line:c.done,eyebrow:end?`${act.icon} Act ${act.n} · ${act.title} · the last chapter is done!`:eyebrow,goal:null,choices,driveLabel:'🚚 Drive on (finish it later)',heading:end&&jdForkNear()&&na?'Pick a plan for the year ahead':null};
}
// Finishes the current chapter (what the story card's Continue did), then the act end and the next act's start.
// opts: {plan: a year plan picked at the act end, free: leave the story for free build}.
function jdAdvanceChapter(opts={}){
 const st=game?.storyCampaign;if(!st)return;tickStoryPlaytime();const ch=st.chapter??1,act=jdActOf(ch),end=ch===act.last;
 if(ch===3||(st.firstStoryComplete&&!st.storyTwoStarted)){st.firstStoryComplete=true;st.storyTwoStarted=true;st.profitStreakMonths=0;st.chapter=4;}
 else if(ch>=storyChapters.length)st.complete=true;
 else st.chapter=ch+1;
 if(end){jdActEnd(act,opts);ntEvent('act_complete',{kind:`act_${act.n}`});}
 if(opts.free||st.complete){game.experience='open';ntEvent('road_action',{kind:st.complete?'story_done':'story_free'});}
 else{const na=jdActOf(st.chapter);if(na.n>act.n)jdActStart(game,na.n);}
 save();render();rvRenderTray();rvRenderHud();
}
// An act's end: a night drive for the next week of road, a postcard in the Journal, the year plan (when the year-end
// fork is near) and, in Story mode, the act's vehicle in the garage.
function jdActEnd(act,opts){
 jdNight={from:rvDist,to:rvDist+RV_SEG*WEEKS_PER_MONTH};
 jdJournal(game,`📮 Postcard: Act ${act.n}, ${act.title}. ${JD_POSTCARDS[act.n]}`);
 if(opts.plan){if(game.yearReviewPending)finishYearReview(opts.plan,true);else jdState(game).planAhead={year:Math.floor(game.month/12)+1,focus:opts.plan};}
 const owned=game.shop.vehicles??['bucket'],gifts=act.reward.filter(id=>!owned.includes(id)),names=gifts.map(id=>artVehicles.find(v=>v.id===id)?.name).filter(Boolean);
 if(gifts.length){game.shop.vehicles=[...owned,...gifts];game.shop.vehicle=gifts.at(-1);jdJournal(game,`🎁 New in the garage: ${names.join(' and ')}!`);}
 rvRibbon(`🌙 Act ${act.n} is done! ${names.length?`🎁 ${names.join(' and ')} joined the garage.`:'Enjoy the night drive.'}`);
 ntEvent('road_action',{kind:`act_${act.n}_done`});
}
// A year plan picked at an act end is used when that year ends, so the year-end fork doesn't ask again.
function jdUsePlanAhead(){const j=game?.journey,p=j?.planAhead;if(!jdOn||!p||!game.yearReviewPending)return false;if(p.year!==game.yearReviewPending){delete j.planAhead;return false;}delete j.planAhead;finishYearReview(p.focus,true);rvRibbon(`🗓️ Next year’s plan: ${yearPlans[p.focus]?.name??''} (you picked it at the act end)`);return true;}
// The night drive after an act ends: the sky turns to night for a month of road, then eases back to the hour of day.
function jdNightPhase(x){if(!jdNight)return x;const t=(rvDist-jdNight.from)/(jdNight.to-jdNight.from);if(t>=1||t<0){jdNight=null;return x;}const k=rvStill?1:Math.min(1,t/.06,(1-t)/.15);return x+(.93-x)*Math.max(0,k);}
// Town Hall in the Journey is told by the nearest neighbor we know (same neighborhood, next door, or anyone online).
function jdTownHallVoice(st){const ids=[st.districtId,...(byId(st.districtId)?.adjacent??[])];return tfPeople.find(p=>p.home===st.districtId)??tfPeople.find(p=>ids.includes(p.home))??tfPeople.find(p=>{const d=game.districts.find(x=>x.id===p.home);return d&&(d.status==='active'||d.status==='upgrading');})??null;}
// Mack's first-time tip for a stop kind (once per save), or null. mack: Mack decides this stop if you drive past, so
// the first such stop explains that.
function jdTip(s,kind,mack){const j=jdState(game);j.tips??=[];const k=mack&&!j.tips.includes('any')?'any':kind;if(!k||j.tips.includes(k)||!JD_TIPS[k])return null;j.tips.push(k);return JD_TIPS[k];}
// After a choice, a short old "done" pop-up becomes a plain line in a bubble over the road (no more jargon titles).
function jdResult(s,c){const m=$('modal');if(m.classList.contains('hidden'))return;if(m.querySelector('#modal-choices:not(.hidden) button, #modal-content button[data-community-choice], #decision-reveal-mount'))return;if(!m.classList.contains('action-splash'))return;$('modal-close').click();jdResultShown=Date.now();rvRibbon(`✅ ${c.label.replace(/^\S+\s/,'')}: done!${c.effect?` ${c.effect}.`:''}`);}
// Saved when the player leaves the road (Home, tab hidden): the next story stop, for the home card and the HUD.
function jdTeaser(){if(!jdOn||!game)return;const s=jdCurrent(),t=s&&(s.kind==='intro'||s.kind==='story'||s.lane==='story')?s.title:null;try{const p=JSON.parse(localStorage.getItem(RV_PREF_KEY)||'{}');if(t)p.teaser=t;else delete p.teaser;localStorage.setItem(RV_PREF_KEY,JSON.stringify(p));}catch{}}
// "Coming up: …" from the last visit, shown under the HUD date for the first stretch of road.
function jdTeaserLine(){if(!jdOn||!game||game.experience!=='story')return '';try{const t=JSON.parse(localStorage.getItem(RV_PREF_KEY)||'{}').teaser;return t&&performance.now()<45000?`Coming up: ${t}`:'';}catch{return '';}}
// Old Story saves with the switch on get one ribbon: the story now comes as acts and neighbors on the road.
function jdNewLook(){if(!jdOn||!game||game.experience!=='story'||!game.storyCampaign)return;const j=jdState(game),st=game.storyCampaign;if(j.actLook)return;j.actLook=1;if(st.complete){j.act=4;game.experience='open';rvRibbon('🏆 Your story is finished: all four acts done! Keep building your way.');save();render();return;}j.act=Math.max(j.act??0,jdActOf(st.chapter??1).n);if((st.chapter??1)>1||st.firstStoryComplete||(st.activePlayMs??0)>60000)rvRibbon('📖 Your story has a new look: four acts, told by your neighbors on the road.');save();}
addEventListener('pagehide',jdTeaser);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')jdTeaser();});
