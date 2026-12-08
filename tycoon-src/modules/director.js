// ---------------------------------------------------------------------------------------------
// The Journey director (docs/NETWORK-TYCOON-JOURNEY-PLAN.md, Phase 1). Only runs with the Journey switch on (jdOn).
// One road, one next stop: every week the director looks at what is waiting in the game (urgent repairs, board
// offers, letters, billboards, Town Hall, Speed Waves, hiring and upgrade ideas, story chapters, low cash), puts
// ONE of them in front of the player as the "Next stop", spaces them out, and lets Mack take today's safe choice
// for anything left waiting too long. Nothing in the engine changes: a stop is a view of state that already exists.
// Joined after townsfolk.js into the page's app.js (shared module scope). The pure part (jdStops, jdNext,
// jdMonthEnd, jdMonthMessages) also runs in the scripted player (tools/tycoon-road-depot/qa/road_model.mjs), so
// it only touches the game object, engine functions and the small `env` it is handed.
// Save: optional game.journey = {seen:{key:month}, done:{key:month}, active, lastStopWeek, history:[], notes:[]};
// Phase 2 adds pick (the player's choice in a stop scene), passed:{key:week} (drove on) and callbacks:[] (results to
// show on the road 2-3 months later). Phase 3 adds act (last act begun, for the act start), actLook (the one-time
// "new look" ribbon was shown) and planAhead ({year, focus}: a year plan picked at an act end, used when that year ends).
const jdRules={optionalGap:1,storyGapWeeks:2,optionalWait:2,storyStepAside:2,keep:40};
const jdLaneRank={urgent:0,story:1,optional:2};
const jdBoardLabels={competitor:['⚔️','Rival deals','Mack holds steady'],opportunity:['🤝','Partnership offer','Mack passes'],housing:['🏘️','New homes bid','Mack passes'],contract:['📝','Contract offer','Mack passes'],labor:['👷','Crew shortage','Mack waits'],downturn:['📉','Slow economy','Mack holds steady'],grant:['🏛️','Grant chance','Mack passes'],storm:['⚡','Storm damage','Mack patches it'],failure:['⚡','Outage','Mack patches it'],crisis:['🚨','Big trouble','You decide']};
const jdMackWords={storm:'🩹 Mack set up a temporary fix in {place}.',failure:'🩹 Mack set up a temporary fix in {place}.',competitor:'⚔️ Mack held steady against the rival in {place}.',opportunity:'🤝 Mack passed on the partnership in {place}.',recruit:'🧑‍💼 Mack said “maybe later” to the hiring offer.',infra:'🛠️ Mack saved the upgrade idea for another day.',speed:'📶 Mack waited out the Speed Wave. Some neighbors are grumbling.',offer:'📋 Mack left that offer on your desk at the depot.'};
// Phase 3: the 18 story chapters become four acts. The number goals stay underneath as the "done" check, so balance and
// old saves carry over (chapter N is chapter N). reward: vehicles given at the act end (Story mode).
const JD_ACTS=[{n:1,title:'First Connections',icon:'🏡',first:1,last:4,reward:['pickup']},{n:2,title:'The Rival',icon:'🪧',first:5,last:9,reward:['van']},{n:3,title:'Faster, Farther',icon:'⚡',first:10,last:14,reward:['rig']},{n:4,title:'The Long Haul',icon:'🌙',first:15,last:18,reward:['ev','bus']}];
// The act a chapter belongs to.
// Phase 5: the neighbor who asks you over the hill to each new region.
const JD_PACKS={seaside:{who:'kai',ask:'Kai says: “Surf’s up past the hill! Dune Point and Gull Pier have no internet at all. Open the coast road and come build?”'},mountain:{who:'ben',ask:'Ben says: “Ski patrol here! Up in the mountains we still use radios. Open the road up and bring us online?”'}};
function jdActOf(ch){return JD_ACTS.find(a=>ch>=a.first&&ch<=a.last)??JD_ACTS[0];}
// Each chapter is told by one neighbor (who: a townsfolk id, 'penny' or 'baron' for the rivals, null for Mack, 'pooch').
// ask: their request at the chapter's start; goal: the plain goal; done: what they say when it is reached.
const JD_CH=[
 {who:'rosa',icon:'📡',title:'Rosa wants to video-call her grandkids',ask:'Hello! I’m Rosa. My grandkids live far away, and I’d love to see their faces on video calls. Can you connect your first neighborhood?',goal:'Connect 1 neighborhood',done:'It worked! I saw my grandkids on a video call last night. Thank you!'},
 {who:'novak',icon:'👋',title:'Lena & Theo want their whole street online',ask:'We just moved here, and we want everyone on our street online! Can you welcome 250 customers?',goal:'Welcome 250 customers',done:'Our block party video-called friends back home. 250 neighbors and counting!'},
 {who:'mei',icon:'🥐',title:'Mei wants online bakery orders',ask:'My bakery wants to take orders online! With 4 neighborhoods connected, everyone can find us.',goal:'Connect 4 neighborhoods',done:'Online orders are rolling in! I baked you a thank-you loaf.'},
 {who:'rosa',icon:'🛣️',title:'Rosa’s friends want in too',ask:'My friends across town keep asking how I video-call. Could you reach 6 neighborhoods?',goal:'Connect 6 neighborhoods',done:'Six neighborhoods! My whole knitting club is online now.'},
 {who:'okafor',icon:'🤝',title:'The Okafors want a town that trusts you',ask:'Hi from the Okafors! Someone is handing out cheap flyers. Keep everyone happy so the town trusts you. Can you reach 75 trust?',goal:'Reach 75 trust',done:'The whole school says your internet is the best. Trust is at 75!'},
 {who:'hank',icon:'🗺️',title:'Hank’s farm is past the county line',ask:'Howdy, Hank here. My farm is past the county line, and my storm radar needs internet. Can you reach a second region?',goal:'Reach a 2nd region',done:'My storm radar works! I saw the rain coming an hour early.'},
 {who:'okafor',icon:'⚡',title:'The Okafors need more speed',ask:'Three kids doing homework at once is a lot! Can you switch a neighborhood to Fast Fiber?',goal:'Switch 1 neighborhood to Fast Fiber',done:'Fast Fiber! Homework, movies and a video call, all at once.'},
 {who:'penny',icon:'🪧',title:'Penny Pinch wants your town',ask:'Penny Pinch here! Cheap, cheap, cheap! I bet I reach 10 neighborhoods before you do.',goal:'Connect 10 neighborhoods',done:'Ten already? Hmph. Don’t get too comfy!'},
 {who:'hank',icon:'📣',title:'Hank’s market wants more shoppers',ask:'The farmers market wants to sell online. Can you welcome 1,500 customers?',goal:'Welcome 1,500 customers',done:'1,500 neighbors! The market sold out of pies in an hour.'},
 {who:'dev',icon:'🌐',title:'Dev wants to stream to a new town',ask:'Hey, Dev here! My stream fans live in the next region over. Can you reach a third region?',goal:'Reach a 3rd region',done:'New town, new fans! Chat says hi.'},
 {who:null,icon:'📈',title:'Mack wants six good months',ask:'Let’s earn more than we spend. Six good months in a row?',goal:'6 good months in a row',done:'Six good months! The piggy bank is happy.'},
 {who:'dev',icon:'🧭',title:'Dev’s game night goes town-wide',ask:'I’m hosting a town-wide game night! Can you connect 13 neighborhoods?',goal:'Connect 13 neighborhoods',done:'Thirteen neighborhoods online. Best game night ever!'},
 {who:'dev',icon:'🏡',title:'Dev’s big charity stream',ask:'Big dream: 3,000 neighbors watching my charity stream!',goal:'Welcome 3,000 customers',done:'We raised enough for a new playground. Thank you!'},
 {who:'pooch',icon:'📍',title:'Pooch wants more parks',ask:'Sniff, sniff! More neighborhoods means more parks. Can you connect 16?',goal:'Connect 16 neighborhoods',done:'Sixteen neighborhoods! I found a new favorite park.'},
 {who:'baron',icon:'💡',title:'Baron Von Fiber wants the fastest town',ask:'Baron Von Fiber here. Fiber is MY thing. I bet you can’t switch 4 neighborhoods to Fast Fiber!',goal:'Switch 4 neighborhoods to Fast Fiber',done:'Four fiber neighborhoods?! My monocle fell off.'},
 {who:null,icon:'🛡️',title:'Mack wants nine steady months',ask:'Nine good months in a row. Can we do it?',goal:'9 good months in a row',done:'Nine good months in a row. Steady as a lighthouse!'},
 {who:'rosa',icon:'🏘️',title:'Rosa’s reading class goes everywhere',ask:'My reading class has kids from all over! Can you connect 20 neighborhoods?',goal:'Connect 20 neighborhoods',done:'Twenty neighborhoods. My class is the biggest in the state!'},
 {who:'pooch',icon:'🏆',title:'The last big drive',ask:'One last goal: earn $3 million in all. Then we celebrate!',goal:'Earn $3 million in all',done:'We did it! The whole map is lit up.'},
];
// The two rivals' faces on the Journey (engine ids: value = Budget Broadband, fiber = the fiber company).
const JD_RIVALS={value:{id:'penny',name:'Penny Pinch',company:'Budget Broadband',says:'“Switch to Budget Broadband! Half the price, and… well, it’s cheap!”'},fiber:{id:'baron',name:'Baron Von Fiber',company:'the fiber company',says:'“Fiber is for winners. Join the Baron, darlings!”'}};
// Who tells a chapter, as a short name.
function jdWhoName(who,env){return who==='penny'?'Penny Pinch':who==='baron'?'Baron Von Fiber':who==='pooch'?'Pooch':who?env.person(who)?.short??'A neighbor':'Mack';}
// An act begins (Story mode). Act 2 brings the first rival about 3 months early, rumor first, instead of month 55.
function jdActStart(g,n){const j=jdState(g);if((j.act??0)>=n)return;j.act=n;if(n===2){const r=g.rivalReturn??={count:0,nextMonth:g.month+4,heralded:false,active:null};if(!r.active&&r.count===0)r.nextMonth=Math.min(r.nextMonth,g.month+4);}}
// The journey part of the save, created on first use. Old saves start with an empty one; nothing is applied backward.
function jdState(g){
 if(!g.journey||typeof g.journey!=='object')g.journey={};
 const j=g.journey;j.seen??={};j.done??={};j.history=Array.isArray(j.history)?j.history:[];j.notes=Array.isArray(j.notes)?j.notes:[];j.active??=null;j.lastStopWeek??=-99;
 return j;
}
// Everything that could be a stop right now, derived from the game. env: {letters(), person(id), storyReady(), name(id),
// rival(), and optionally story() (Phase 3: {chapter, ready} in Story mode) and voice(townHallStory) (the neighbor who tells it)}.
function jdStops(g,env){
 const out=[],name=id=>env.name(id)??'town',add=s=>out.push({districtId:null,who:null,choices:[],...s,createdMonth:g.month});
 const e=g.pendingDecision;
 if(e){const [icon,label,mack]=jdBoardLabels[e.type]??['❗','Decision','Mack decides'];const place=e.districtId?name(e.districtId):'';
  add({key:e.type==='crisis'?`crisis-${e.districtId??''}-${g.month}`:'id' in e?`offer-${e.id}`:`decision-${e.type}-${e.districtId??''}-${g.month}`,kind:e.type==='crisis'?'crisis':'id' in e?'offer':'decision',lane:'urgent',districtId:e.districtId??null,icon,title:place?`${label} in ${place}`:label,line:e.title??'',mackPick:e.type==='crisis'?null:{storm:'temporary',failure:'temporary'}[e.type]??'hold',mackLabel:mack,decision:e.type,...('id' in e?{alertId:e.id}:{})});}
 if(g.cash<15000&&!g.bankrupt)add({key:`cash-${Math.floor(g.month/3)}`,kind:'cash',lane:'urgent',icon:'💵',title:'Cash is low',line:'Check prices at the depot, or borrow a little.',mackPick:'wait'});
 // Story (Phase 3): a chapter starts with its neighbor's request (intro) and ends with their thanks (story).
 const st=env.story?.(),ch=st&&JD_CH[st.chapter-1];
 if(ch){const who=jdWhoName(ch.who,env);if(st.ready)add({key:`story-${st.chapter}`,kind:'story',lane:'story',icon:'⭐',who:ch.who,chapter:st.chapter,title:`${who}: chapter done!`,line:ch.done,mackPick:null});else add({key:`intro-${st.chapter}`,kind:'intro',lane:'story',icon:ch.icon,who:ch.who,chapter:st.chapter,title:ch.title,line:ch.ask,mackPick:'go'});}
 else if(env.storyReady())add({key:`story-${g.storyCampaign?.chapter??0}`,kind:'story',lane:'story',icon:'📖',title:'Chapter goal reached!',line:'Start the next chapter at the depot.',mackPick:null});
 const rr=g.rivalReturn?.active,rival=env.rival();
 const rk=`rival-${g.rivalReturn?.count}-`,firstRival=Object.keys(g.journey?.seen??{}).find(k=>k.startsWith(rk));
 if(rr)(rr.billboards??[]).forEach((id,i)=>add({key:`${rk}${id}`,kind:'rival',lane:(firstRival?firstRival===`${rk}${id}`:i===0)?'story':'optional',districtId:id,who:rr.rivalId,icon:'🪧',title:`${rival??'A rival'}’s billboard in ${name(id)}`,line:'Neighbors are being tempted away. A neighbor deal takes it down.',mackPick:'leave'}));
 // A neighbor's worried letter about the same trouble joins that stop (told by them) instead of making its own.
 const host=(l,p)=>l.kind==='trouble'?out.find(s=>(s.kind==='decision'||s.kind==='crisis')&&s.districtId===p.home):l.kind==='billboard'?out.find(s=>s.kind==='rival'&&s.districtId===p.home):l.kind==='speed'?out.find(s=>s.kind==='speed'):null;
 if(g.pendingSpeedWave)add({key:`speed-${g.pendingSpeedWave.count}`,kind:'speed',lane:'optional',icon:'📶',title:'Speed Wave: neighbors want more speed',line:'',mackPick:'wait'});
 for(const l of env.letters()){const p=env.person(l.who);if(!p)continue;const h=host(l,p);if(h){h.who??=p.id;(h.letters??=[]).push(l);continue;}add({key:`letter-${l.id}`,kind:'letter',lane:['online','thriving','fiber'].includes(l.kind)?'story':'optional',districtId:p.home,who:p.id,icon:'✉️',title:`Letter from ${p.short??p.name}`,line:'',letter:l,mackPick:'file'});}
 for(const a of (g.boardAlerts??[]).filter(a=>!(e&&e.id===a.id))){const [icon,label,mack]=jdBoardLabels[a.type]??['📋','Offer','Mack passes'];add({key:`offer-${a.id}`,kind:'offer',lane:'optional',districtId:a.districtId??null,created:a.createdMonth??g.month,icon,title:a.districtId?`${label} in ${name(a.districtId)}`:label,line:a.title??'',alertId:a.id,mackPick:'leave',mackLabel:mack});}
 if(g.pendingRecruitmentOffer)add({key:`recruit-${g.pendingRecruitmentOffer.month??0}`,kind:'recruit',lane:'optional',icon:'🧑‍💼',title:'Hiring offer',line:'',mackPick:'decline'});
 if(g.pendingInfrastructureUpgradeOffer)add({key:`infra-${g.pendingInfrastructureUpgradeOffer.month??0}`,kind:'infra',lane:'optional',icon:'🛠️',title:'Upgrade idea',line:'',mackPick:'decline'});
 for(const st of (g.communityStories??[]).filter(x=>x.status==='pending'))add({key:`townhall-${st.id}`,kind:'townhall',lane:'optional',districtId:st.districtId??null,icon:'🏘️',title:`Town Hall: ${env.voice?.(st)?.short??st.resident??'a neighbor'} would like a word`,line:'',storyId:st.id,mackPick:'leave'});
 // Phase 4: a territory bid (the old Depot's bid card) is an optional stop, about once a year while one is open.
 const bid=env.bid?.();if(bid)add({key:`bid-${g.expansion??0}-${Math.floor(g.month/12)}`,kind:'bid',lane:'optional',icon:'🎯',title:'New neighborhoods up for grabs',line:'Town Hall is giving out land past the edge of town. Win the bid game to get 2 to 6 new neighborhoods.',bid,mackPick:'pass'});
 // Phase 5: the road over the hill to a new region (optional, so a player saving up never blocks the story), a sea storm on its way (Storm Shelf), a rockslide (The Detour), and
 // for saves that already grew past the first twelve neighborhoods, one note that new places wait past the hills.
 const pk=regionReady(g),pf=JD_PACKS[pk?.id];if(pk&&pf)add({key:`region-${pk.id}-${Math.floor(g.month/6)}`,kind:'region',lane:'optional',icon:pk.icon,who:pf.who,title:`Over the hill: ${pk.name}!`,line:pf.ask,mackPick:'wait'});
 if(g.seaStorm&&!g.seaStorm.how)add({key:`sea-${g.seaStorm.month}`,kind:'sea',lane:'urgent',icon:'🌊',who:'nell',title:'A storm is coming from the sea!',line:'It lands at the end of the month. Send your two crews where they help most, or sandbag every place.',mackPick:'sandbags'});
 if(g.slide)add({key:`slide-${g.slide.month}`,kind:'slide',lane:'urgent',districtId:g.slide.id,icon:'⛰️',who:'ollie',title:`Rockslide near ${name(g.slide.id)}`,line:'Rocks cut the cable, so neighbors there are offline. Lay a new cable around the rocks.',mackPick:'long'});
 const jj=jdState(g);jj.packAt??=g.month;if(!g.packs&&g.districts.length>12&&g.month>=jj.packAt+3)add({key:'packnews',kind:'packnews',lane:'optional',icon:'🗺️',title:'News from past the hills',line:'Mack heard about a seaside town and mountain villages past the hills! When your map fills up, you can open the road to them.',mackPick:'file'});
 if(g.pendingAcquisitionReveal&&g.acquisitionOffer)add({key:`acq-${g.acquisitionOffer.createdMonth??g.month}`,kind:'acq',lane:'optional',icon:'🏢',title:'Company for sale',line:'',mackPick:'pass'});
 return out;
}
// The next stop. Keeps the active one until it is answered or expires; an urgent stop steps in front. Spacing: optional
// stops at least jdRules.optionalGap months after the last stop ended, story stops 2 weeks, urgent ones right away.
// A story stop left waiting 2 months steps aside for the others (it stays on the story card). week = month*4+week.
// onShow(stop) is called when a new stop is put on the road.
function jdNext(g,env,week,onShow){
 const j=jdState(g),m=g.month,stops=jdStops(g,env).filter(s=>!(s.key in j.done));
 for(const s of stops)if(!(s.key in j.seen))j.seen[s.key]=m;
 if(j.active&&!stops.some(s=>s.key===j.active)){jdCloseLetters(j,j.active,m);const pick=j.pick?.key===j.active?j.pick:null,last=j.stops?.[j.active];j.history.push({key:j.active,month:m,how:j.opened===j.active?'player':'gone',...(last?.title?{title:last.title,icon:last.icon}:{}),...(pick?{choice:pick.choice}:{})});if(pick?.acted&&last)jdAddCallback(g,{key:j.active,kind:last.kind,decision:last.decision??null,districtId:last.districtId,who:last.who,choice:pick.choice});j.pick=null;if(j.history.length>jdRules.keep)j.history.splice(0,j.history.length-jdRules.keep);j.done[j.active]=m;j.active=null;j.lastStopWeek=week;}
 const rank=s=>s.lane==='story'&&m-j.seen[s.key]>=jdRules.storyStepAside?3:jdLaneRank[s.lane];
 stops.sort((a,b)=>rank(a)-rank(b)||j.seen[a.key]-j.seen[b.key]);
 let cur=stops.find(s=>s.key===j.active)??null;const top=stops[0];
 if(cur&&top&&top.lane==='urgent'&&cur.lane!=='urgent')cur=null;
 if(!cur&&top){const gap=week-j.lastStopWeek;const ok=s=>s.lane==='urgent'||(s.lane==='story'&&rank(s)===1?gap>=jdRules.storyGapWeeks:gap>=jdRules.optionalGap*4);cur=stops.find(ok)??null;}
 if(cur&&cur.key!==j.active){j.active=cur.key;j.opened=null;onShow?.(cur);}
 j.with=cur?.letters?.length?{[cur.key]:cur.letters.map(l=>l.id)}:{};
 // A small copy of the active stop, so its callback knows where and what it was once the source is gone.
 j.stops=cur?{[cur.key]:{kind:cur.kind,decision:cur.decision??null,districtId:cur.districtId,who:cur.who,title:cur.title,icon:cur.icon}}:{};
 return cur;
}
// Callbacks: a choice the player made comes back 2 or 3 months later as a visible result on the road (Phase 2).
function jdAddCallback(g,c){if(['recruit','infra','acq','story','cash','bid','region','sea','slide','packnews'].includes(c.kind))return;const j=jdState(g);j.callbacks=Array.isArray(j.callbacks)?j.callbacks:[];const due=g.month+2+(((c.key??'').length+g.month)%2);j.callbacks.push({...c,month:g.month,due});if(j.callbacks.length>12)j.callbacks.splice(0,j.callbacks.length-12);}
// Callbacks whose month has come (removed from the save).
// At most one every 4 months gets a ribbon (c.ribbon), and only when the month's end has room (busy = ribbons
// already shown, under 2); the rest show on the road (balloons) and in the Journal only.
function jdDueCallbacks(g,busy=0){const j=jdState(g),list=Array.isArray(j.callbacks)?j.callbacks:[],due=list.filter(c=>c.due<=g.month);j.callbacks=list.filter(c=>c.due>g.month);for(const c of due){c.ribbon=busy<2&&g.month-(j.cbRibbon??-99)>=4;if(c.ribbon)j.cbRibbon=g.month;}return due;}
// Letters that rode along with a stop are read and done when it is.
function jdCloseLetters(j,key,m,letters){for(const id of letters?letters.map(l=>l.id):j.with?.[key]??[])j.done[`letter-${id}`]=m;for(const l of letters??[])l.read=true;}
// Month's end (replaces the road's rvApplyDefaults with the switch on): urgent repairs get Mack's patch as today, and
// stops left waiting jdRules.optionalWait months get Mack's safe choice. Returns {g, notes (ribbon words), kinds}.
// Big incidents are never decided by Mack (they still open at month's end), and story stops never expire.
function jdMonthEnd(g,env,week){
 const j=jdState(g),notes=[],kinds=[],m=g.month,stops=jdStops(g,env).filter(s=>!(s.key in j.done));
 for(const s of stops){
  // Board offers already wait 6 months on the board, so their stop waits until their last month (as Needs you did).
  const waited=m-(j.seen[s.key]??m)+1,due=s.kind==='intro'?waited>=2:s.lane==='urgent'?s.kind!=='crisis':s.kind==='offer'?m-(s.created??m)>=5:s.lane==='optional'&&waited>=jdRules.optionalWait;
  if(!due)continue;
  const r=jdMack(g,s);g=r.g;if(r.note)notes.push(r.note.replace('{place}',env.name(s.districtId)??'town'));kinds.push(s.kind==='decision'?s.decision:s.kind);
  jdState(g).done[s.key]=m;jdCloseLetters(jdState(g),s.key,m,s.letters);if(jdState(g).active===s.key){jdState(g).active=null;jdState(g).lastStopWeek=week;}
  jdState(g).history.push({key:s.key,month:m,how:'mack',choice:s.mackPick,title:s.title,icon:s.icon});
 }
 const jj=jdState(g);if(jj.history.length>jdRules.keep)jj.history.splice(0,jj.history.length-jdRules.keep);
 for(const k of Object.keys(jj.done))if(m-jj.done[k]>24)delete jj.done[k];
 for(const k of Object.keys(jj.seen))if(m-jj.seen[k]>24&&!stops.some(s=>s.key===k))delete jj.seen[k];
 return {g,notes,kinds};
}
// Mack's safe choice for one stop: the same engine calls and words as the road's rvApplyDefaults.
function jdMack(g,s){
 try{
  if(s.kind==='decision'){const e=g.pendingDecision;
   if(e.type==='storm'||e.type==='failure'){try{g=resolveDecision(g,'temporary');return {g,note:jdMackWords.storm};}catch{g=resolveDecision(g,'ignore');return {g,note:'⚠️ Mack put off the repair in {place}. Service is spotty there.'};}}
   if(e.type==='competitor'||e.type==='opportunity'){g=resolveStrategicDecision(g,'hold');return {g,note:jdMackWords[e.type]};}
   const act={housing:'pass',contract:'pass',grant:'pass',labor:'delay',downturn:'steady'}[e.type];if(act){g=resolveWorldEvent(g,act).state;return {g,note:`🐾 Mack took the safe choice on the ${(jdBoardLabels[e.type]?.[1]??'event').toLowerCase()}.`};}
   g.pendingDecision=null;return {g,note:null};}
  if(s.kind==='offer'){if(g.pendingDecision&&g.pendingDecision.id===s.alertId){g.pendingDecision=null;return {g,note:jdMackWords.offer};}return {g,note:null};}
  if(s.kind==='recruit'){g=resolveRecruitmentOffer(g,false).state;return {g,note:jdMackWords.recruit};}
  if(s.kind==='infra'){g=resolveInfrastructureUpgradeOffer(g,null).state;return {g,note:jdMackWords.infra};}
  if(s.kind==='speed'){g.pendingSpeedWave=null;return {g,note:jdMackWords.speed};}
  if(s.kind==='acq'){g.pendingAcquisitionReveal=false;return {g,note:null};}
  if(s.kind==='sea'){try{g=sandbagStorm(g);return {g,note:'🧱 Mack sandbagged every storm place.'};}catch{return {g,note:'🌊 Mack couldn’t pay for sandbags. The storm lands soon.'};}}
  if(s.kind==='slide'){try{g=fixSlide(g,null);return {g,note:'⛰️ Mack laid the long way around the rocks.'};}catch{return {g,note:null};}}
 }catch(err){console.warn('Journey default failed',err);if(s.kind==='decision')g.pendingDecision=null;if(s.kind==='recruit')g.pendingRecruitmentOffer=null;if(s.kind==='infra')g.pendingInfrastructureUpgradeOffer=null;}
 return {g,note:null};
}
// Month-end ribbons with the switch on: what changed in town (neighborhoods online, big news, the rival's rumor and
// exit, town mood, service restored, something new at the depot), never what waits for a choice (that is the next
// stop). Mood, recovery and facility notices are used up here and kept as Journal notes. info: {online:[ids],
// highlights:[text], rival:{t,id}|null}. At most two a month, like today.
function jdMonthMessages(g,env,info){
 const j=jdState(g),msgs=[],note=t=>{j.notes.push({month:g.month,t});if(j.notes.length>jdRules.keep)j.notes.splice(0,j.notes.length-jdRules.keep);};
 const rn=g.rivalReturnNotice;if(info.rival&&rn&&rn.month===g.month&&(rn.type==='herald'||rn.type==='end'))msgs.push(info.rival);
 if(info.online.length)msgs.push(info.online.length===1?{t:`🎉 ${env.name(info.online[0])} is online! Look for it up the road.`,id:info.online[0]}:{t:`🎉 ${info.online.length} neighborhoods came online!`});
 // Milestones are keepsakes: they go to the Journal, and only show as a ribbon in a month with no other news.
 for(const h of info.highlights.slice(0,1))note(`🏆 ${h}`);
 const moods=g.pendingPeopleMoodNotices??[];if(moods.length){const to=moods.at(-1).to;g.pendingPeopleMoodNotices=[];const t=to==='happy'?'😊 Neighbors are delighted with your network!':to==='unhappy'?'😟 Neighbors are getting grumpy. Look for cones, clouds and full neighborhoods.':'🙂 The town mood is back to calm.';msgs.push({t});note(t);}
 if(g.pendingRecoveryNotices?.length){const n=g.pendingRecoveryNotices.reduce((a,x)=>a+(x.affectedDistricts??0),0);g.pendingRecoveryNotices=[];const t=`✅ Service is back${n?` in ${n} neighborhood${n===1?'':'s'}`:''}. Nice work, crews!`;msgs.push({t});note(t);}
 if(g.facilityNotices?.length){const f=g.facilityNotices;g.facilityNotices=[];const t=f.some(x=>x.startsWith('unlock'))?'🏗️ Something new opened at the depot. Take a look!':'🔬 A Discovery Center project is done!';msgs.push({t});note(t);}
 if(!msgs.length&&info.highlights.length&&!(g.month%12))msgs.push({t:`🏆 ${info.highlights[0]}`});
 return msgs.slice(0,2);
}
// ----- Page side (only with the switch on) -----------------------------------------------------------------
function jdEnv(){return {letters:()=>tfUnread(),person:id=>tfPerson(id),storyReady:()=>Boolean(document.querySelector('#story-campaign-card [data-story-continue],#story-campaign-card [data-story-next]')),name:id=>id?byId(id)?.name:null,rival:()=>rrRival()?jdRivalName(rrRival().id):null,story:jdStoryNow,voice:st=>jdTownHallVoice(st),bid:()=>{const b=dpBid();return b.ok?{min:b.min,max:b.max,top:b.top}:null;}};}
function jdWeek(){return (game?.month??0)*WEEKS_PER_MONTH+weekIndex;}
// The single stop for the tray, Needs you and the road; analytics stop_shown when a new one appears.
function jdCurrent(){if(!game||game.bankrupt)return null;const s=jdNext(game,jdEnv(),jdWeek(),x=>ntEvent('stop_shown',{kind:x.kind,lane:x.lane}));jdReportAnswered();return s;}
function jdTrayItems(){const s=jdCurrent();return s?[{key:`jd:${s.key}`,kind:s.kind==='decision'||s.kind==='crisis'?'decision':s.kind,icon:s.icon,label:`Next stop: ${s.title}`,deadline:s.lane!=='story'&&s.kind!=='crisis',stop:s}]:[];}
function jdNote(s){if(!s)return '';if(s.kind==='crisis')return 'Needs you this month';if(s.kind==='story')return 'Tap to finish the chapter';if(s.kind==='intro')return 'A neighbor needs your help';if(s.kind==='cash')return ntScreen==='depot'?'Open Money':'Tap to visit the depot';if(s.lane==='urgent')return 'Drive past and Mack decides at month’s end';return s.mackPick&&s.lane==='optional'?'Tap when ready · Mack decides if you drive past':'Tap when ready';}
// Opening a stop does what the tray item did before: the same pop-ups, cards and desks.
function jdOpen(key){
 const s=jdStops(game,jdEnv()).find(x=>`jd:${x.key}`===key);if(!s)return;
 // On the road it opens the stop scene (Phase 2); at the depot, today's dialogs.
 if(ntScreen==='road'){jdShowScene({...s,...(jdCurrent()?.key===s.key?jdCurrent():{})});return;}
 jdState(game).opened=s.key;
 if(s.kind!=='story'&&s.kind!=='cash')ntEvent('road_choice',{kind:s.kind==='decision'||s.kind==='crisis'?(game.pendingDecision?.type??'decision'):s.kind==='offer'?'decision':s.kind,how:'player'});
 if(s.kind==='decision'||s.kind==='crisis')showDecision();
 else if(s.kind==='offer')openBoardAlert(s.alertId);
 else if(s.kind==='recruit')presentPendingRecruitmentOffer();
 else if(s.kind==='infra')presentPendingInfrastructureUpgradeOffer();
 else if(s.kind==='speed')presentSpeedWave();
 else if(s.kind==='acq')presentPendingAcquisitionNotice();
 else if(s.kind==='bid')startGreenfieldBid();
 else if(s.kind==='letter')tfShowLetter(s.letter);
 else if(s.kind==='townhall')showCommunityStories();
 else if(s.kind==='rival'){if(ntScreen==='depot')dpOpenDistrict(s.districtId);else rvActionCard(s.districtId,'billboard');}
 else if(s.kind==='cash'){ntShow('depot');dpOpenRoom('money');}
 else if(s.kind==='story'){if(jdStoryNow())jdAdvanceChapter();else{ntShow('depot');rvRoot.querySelector('.dp-main').scrollTop=0;}}
 else if(s.kind==='intro'){jdState(game).done[s.key]=game.month;save();rvRenderTray();}
}
// Month's end with the switch on: Mack's choices (ribbon words as today) and analytics for each.
function jdApplyDefaults(){
 const before=jdState(game).history.length,r=jdMonthEnd(game,jdEnv(),jdWeek());game=r.g;
 for(const h of jdState(game).history.slice(before))if(h.how==='mack'){const kind=h.key.split('-')[0];ntEvent('stop_choice',{kind,how:'mack',choice:h.choice??'none'});if(kind==='sea'||kind==='slide')ntEvent('stop_puzzle',{kind:kind==='sea'?'storm':'detour',how:'mack'});if(['decision','recruit','infra','speed','offer'].includes(kind))ntEvent('road_choice',{kind:kind==='decision'?(r.kinds[0]??'decision'):kind,how:'mack'});}
 return r.notes;
}
// A stop the player opened and then answered (its source is gone) reports stop_choice once.
function jdReportAnswered(){const j=game?.journey;if(!j)return;const h=j.history.at(-1);if(h&&h.how==='player'&&!h.reported){h.reported=true;ntEvent('stop_choice',{kind:h.key.split('-')[0],how:'player',choice:h.choice??'answered'});}}
// Needs you with the switch on: the same single stop.
function jdNeeds(){const s=jdCurrent();return s?[{icon:s.icon,title:s.title,tone:s.lane==='urgent'?'bad':s.lane==='story'?'good':'gold',detail:jdNote(s),go:()=>jdOpen(`jd:${s.key}`)}]:[];}
