// ---------------------------------------------------------------------------------------------
// Townsfolk: six named neighbors who live in the first twelve neighborhoods (every town has them).
// Their lives change with your network (waiting → connected → thriving → a fiber moment), and at
// most one letter a month lands in the tray: thank-yous, requests to build, and calls for help with
// outages, slow speed or rival billboards, each with a one-tap fix. Letters never cost anything to
// ignore; unread ones are filed after three months. State lives in game.townsfolk (optional).
// Joined after route-view.js into the page's app.js, so it shares that module scope.
const tfPeople=[
 {id:'rosa',name:'Rosa Delgado',short:'Rosa',icon:'👵🏽',home:'north',
  status:{waiting:'Waiting for internet on Oak Lane',online:'Video-calls her grandkids',thriving:'Teaches a free online reading class',fiber:'Her online class has forty kids'},
  lines:{waiting:'Hello! I’m Rosa on Oak Lane. My grandkids live far away and I’d love to see their faces on video calls. Will your trucks come our way?',
   online:'It worked! I saw my grandkids on a video call last night. Mateo showed me his loose tooth. Thank you!',
   trouble:'My calls keep cutting out, and Mateo thinks Grandma is frozen. Can you take a look?',
   speed:'Everyone on Oak Lane is streaming at once and my calls get blurry. Could you give us a boost?',
   billboard:'A flyer from {rival} landed in my mailbox. I like you folks, but my neighbors are tempted.',
   thriving:'Guess what? I’m teaching a free reading class online now. Twelve kids from three states!',
   fiber:'With fiber, my reading class has grown to forty kids. Retirement is busier than teaching!'}},
 {id:'dev',name:'Dev Patel',short:'Dev',icon:'🧑🏽‍💻',home:'center',
  status:{waiting:'Wants to stream games at night',online:'Streams games every night',thriving:'Hit 1,000 followers',fiber:'Has a gaming sponsor'},
  lines:{waiting:'Hey! Dev from Cedar Flats. I stream games at night, but my old connection is a potato. Any chance you’re building here?',
   online:'First stream on your network: zero lag! Chat kept asking what changed.',
   trouble:'My stream dropped in the middle of a boss fight. Chat was NOT happy. Can you fix it?',
   speed:'Game night across the building is slowing my stream down. Could use more speed!',
   billboard:'{rival} put a billboard right across from my window. Should I be worried?',
   thriving:'I just hit 1,000 followers! I gave your company a shout-out on stream.',
   fiber:'Fiber is unreal. I’m streaming in full HD and a gaming team wants to sponsor me!'}},
 {id:'okafor',name:'The Okafor family',short:'the Okafors',icon:'👨🏿‍👩🏿‍👧🏿',home:'east',
  status:{waiting:'Need internet for homework',online:'Homework is easy now',thriving:'Ada won the science fair',fiber:'Both parents work from home'},
  lines:{waiting:'Hi from the Okafors! Three kids, one slow connection and lots of homework. Please come to East Meadow soon!',
   online:'Homework now takes half the time, and family movie night didn’t pause once.',
   trouble:'The internet keeps dropping and Ada has a project due Friday. Help!',
   speed:'Five people, five screens, one tired connection. Could you speed us up?',
   billboard:'{rival} knocked on our door with a deal. The kids are begging to switch.',
   thriving:'Ada won the regional science fair with a project she built online!',
   fiber:'Both of us work from home now. Fiber made it possible. Thank you!'}},
 {id:'mei',name:'Mei Chen',short:'Mei',icon:'👩🏻‍🍳',home:'square',
  status:{waiting:'Stuck with cash only',online:'Takes cards and online orders',thriving:'Hired two bakers',fiber:'Opening a second bakery'},
  lines:{waiting:'Mei here, from Mei’s Bakery on Market Square. My card reader needs internet. Cash only is losing me customers!',
   online:'The card reader works! I took down my “cash only” sign today. Free muffin next time you’re by.',
   trouble:'My card reader went down during the morning rush. Long lines, grumpy customers. Please hurry!',
   speed:'Online orders are piling up and my shop connection is crawling. Could you give us more speed?',
   billboard:'{rival} wants to hang a poster in my window. I said I’d think about it.',
   thriving:'Online orders are booming. I hired two bakers!',
   fiber:'Big news: I’m opening a second bakery across town!'}},
 {id:'hank',name:'Hank Miller',short:'Hank',icon:'👨🏼‍🌾',home:'farms',
  status:{waiting:'Checks the weather on a radio',online:'Watches the storm radar',thriving:'Sells eggs online',fiber:'Runs a farm camera for city kids'},
  lines:{waiting:'Howdy. Hank Miller, West Farms. Out here we check the weather on a radio. Would be nice to see the radar.',
   online:'I can see the storm radar before I head to the fields. Saved my hay this week!',
   trouble:'Internet’s out and a storm’s coming. Can’t see the radar. Could use a hand.',
   speed:'Grandkids came to visit and the whole farm slowed to a crawl. More speed?',
   billboard:'A fella from {rival} came by the farm stand with a sign. Told him I’d think on it.',
   thriving:'Started selling eggs online. Folks drive out from town now!',
   fiber:'With fiber, my nephew runs a farm camera so city kids can watch the calves.'}},
 {id:'novak',name:'Lena & Theo Novak',short:'Lena & Theo',icon:'👫',home:'shore',
  status:{waiting:'Moving to Lakeshore soon',online:'Settled into Lakeshore',thriving:'Hosted the first block party',fiber:'Staying in Lakeshore for good'},
  lines:{waiting:'Hi! We’re Lena and Theo, moving into Lakeshore next month. Will there be internet when we unpack?',
   online:'We moved in and the internet just worked. Best housewarming gift ever!',
   trouble:'Our internet keeps dropping and Theo’s job interview is tomorrow. Can you help?',
   speed:'The whole new street is online now and things are slow. Could you give us a boost?',
   billboard:'{rival} left flyers on every door in Lakeshore. The new neighbors are curious.',
   thriving:'We hosted the first Lakeshore block party, and planned it all online!',
   fiber:'Theo got the remote job! We’re staying in Lakeshore for good.'}},
 // Phase 5: three neighbors in each new region. Their home is a slot in the region (0–11), found once it is open.
 {id:'kai',name:'Kai Nakoa',short:'Kai',icon:'🏄🏽',pack:'seaside',slot:0,
  status:{waiting:'Runs a surf school with no internet',online:'Posts the surf report every morning',thriving:'Surf school is booked all summer',fiber:'Streams surf lessons worldwide'},
  lines:{waiting:'Aloha! Kai here, from the surf school on Dune Point. Kids want to see the wave report before school. Can you get us online?',
   online:'The surf report goes up every morning now. Twelve kids came to class today!',
   thriving:'The surf school is booked all summer, thanks to online sign-ups!',
   fiber:'With fiber, I stream surf lessons to kids in three countries!'}},
 {id:'grace',name:'Grace Boateng',short:'Grace',icon:'👩🏾',pack:'seaside',slot:2,
  status:{waiting:'Writes fish prices on a chalkboard',online:'Takes fish orders online',thriving:'Ships fresh fish to the city',fiber:'Has a fish market app'},
  lines:{waiting:'Hello from the Shell Cove fish market! I write the day’s prices on a chalkboard. Could you bring internet so folks can order ahead?',
   online:'Online orders! Restaurants order fish before the boats even dock.',
   thriving:'We ship fresh fish to the city now. Business is swimming!',
   fiber:'My grandson built a fish market app. It runs great on fiber!'}},
 {id:'nell',name:'Nell Ortiz',short:'Nell',icon:'👵🏼',pack:'seaside',slot:4,
  status:{waiting:'Warns boats by ringing a bell',online:'Posts storm warnings online',thriving:'Her alerts keep every boat safe',fiber:'Runs a live lighthouse camera'},
  lines:{waiting:'Nell from the lighthouse here. I watch for storms, but I can only warn folks by ringing a bell. Internet would help!',
   online:'Now I post storm warnings online. The fishing boats check them before they sail!',
   thriving:'My storm alerts kept every boat safe this year!',
   fiber:'With fiber, my lighthouse camera shows the waves live to the whole town.'}},
 {id:'lucia',name:'Lucia Reyes',short:'Ms. Reyes',icon:'👩🏽‍🏫',pack:'mountain',slot:1,
  status:{waiting:'Teaches with paper maps',online:'Her class video-chats with a city school',thriving:'Her class won a science prize',fiber:'Takes the class on virtual field trips'},
  lines:{waiting:'Hi! I’m Ms. Reyes, the teacher at the little school on Granite Ridge. My students have never been on a video call. Can you help?',
   online:'My class video-chatted with a school in the city today. The kids could not stop smiling!',
   thriving:'My class won a science prize with a project they shared online!',
   fiber:'With fiber we take virtual field trips to museums all over the world.'}},
 {id:'ben',name:'Ben Ward',short:'Ben',icon:'⛷️',pack:'mountain',slot:3,
  status:{waiting:'Ski patrol uses old radios',online:'Posts the snow report online',thriving:'Teaches snow safety online',fiber:'Has live cameras on every trail'},
  lines:{waiting:'Ben from ski patrol. Up here we still use crackly radios. Could you bring the mountain online?',
   online:'The snow report is online now! Skiers know which trails are open before they drive up.',
   thriving:'I teach snow safety online now. Three schools signed up!',
   fiber:'Fiber lets us run live cameras on every trail. Nobody gets lost now!'}},
 {id:'ollie',name:'Ranger Ollie',short:'Ollie',icon:'🧑🏼‍🌾',pack:'mountain',slot:7,
  status:{waiting:'Watches for fires from a tower',online:'Checks fire cameras online',thriving:'Spotted a fire early',fiber:'Streams the forest to classrooms'},
  lines:{waiting:'Ranger Ollie here. I watch for forest fires from a tall tower with binoculars. Internet would let me see so much more!',
   online:'Now I check fire cameras on my tablet. I can watch the whole forest at once!',
   thriving:'The fire cameras spotted a small fire early. The forest is safe!',
   fiber:'With fiber I stream the forest live to classrooms. Kids love the owls!'}},
];
const TF_GAP=3,TF_THRIVE=8,TF_KEEP=3,tfStage={none:0,waiting:1,online:2,thriving:3,fiber:4};
let tfLetterOpen=false;
function tfState(){
 if(!game)return null;
 if(!game.townsfolk||typeof game.townsfolk!=='object'||!game.townsfolk.people){
  // Never look backward: a town already under way starts quietly, with letters from three months on.
  const people={};for(const p of tfPeople){const d=game.districts.find(x=>x.id===p.home),on=d&&(d.status==='active'||d.status==='upgrading');people[p.id]={stage:on?'online':'none',last:-99,onlineSince:on?game.month:null};}
  game.townsfolk={start:game.month,quietUntil:game.month>2?game.month+3:0,people,letters:[],seq:0,announced:false};
 }
 // Phase 5 neighbors live in a region pack's slot, once that region is open (the save's packs say which region).
 for(const p of tfPeople)if(p.pack){const r=Object.keys(game.packs??{}).find(k=>game.packs[k]===p.pack);p.home=r===undefined?null:game.districts[r*regionSize+p.slot]?.id??null;}
 const t=game.townsfolk;t.letters=Array.isArray(t.letters)?t.letters.filter(l=>l&&tfPeople.some(p=>p.id===l.who)&&tfPeople[0].lines[l.kind]!==undefined):[];
 for(const p of tfPeople)t.people[p.id]??={stage:'none',last:-99,onlineSince:null};
 return t;
}
function tfPerson(id){return tfPeople.find(p=>p.id===id);}
function tfUnread(){return (tfState()?.letters??[]).filter(l=>!l.read);}
// Shared words for neighbors without their own line of that kind (the region packs' neighbors).
const tfShared={trouble:'Our internet is down at {place}. Can you help us?',speed:'Everyone at {place} is online at once. Our connection is crawling!',billboard:'{rival} put up big signs near {place}. Neighbors are curious.'};
function tfLine(l){const p=tfPerson(l.who);return (p.lines[l.kind]??tfShared[l.kind]??'').replace('{rival}',rrRival()?.name??'A rival').replace('{place}',byId(p.home)?.name??'our place');}
function tfMoodFor(p){
 const d=game.districts.find(x=>x.id===p.home);if(!d)return '';const st=tfState().people[p.id].stage;
 if(d.status==='unserved')return '⌛';if(d.status==='building')return '🚧';
 if((d.outageMonths??0)>0||d.deferredRepair||d.satisfaction<45)return '😟';
 if(rrBoards().includes(p.home))return '🤔';const m=speedMood(d);if(m==='sad'||m==='meh')return '😐';
 return tfStage[st]>=tfStage.thriving?'🌟':'😊';
}
function tfStatus(p){const t=tfState(),st=t.people[p.id].stage;return st==='none'?'':p.status[st]??'';}
// Called once per month from rvAfterMonth. Returns a ribbon message when a letter arrives.
function tfMonth(){
 const t=tfState();if(!t)return null;const m=game.month;
 t.letters=t.letters.filter(l=>m-l.month<=TF_GAP);           // file old letters
 while(t.letters.filter(l=>!l.read).length>TF_KEEP){const i=t.letters.findIndex(l=>!l.read);t.letters.splice(i,1);}
 if(m<t.quietUntil)return null;
 const anyOn=game.districts.some(d=>d.status==='active'||d.status==='upgrading'),cands=[];
 const folk=tfPeople.filter(p=>p.home),order=[...folk.slice(m%folk.length),...folk.slice(0,m%folk.length)];
 for(const p of order){
  const d=game.districts.find(x=>x.id===p.home),s=t.people[p.id];if(!d)continue;
  const served=d.status==='active'||d.status==='upgrading',due=m-s.last>=TF_GAP,mood=served?speedMood(d):null;
  if(served&&tfStage[s.stage]<tfStage.online)cands.push({p,kind:'online',rank:0});
  else if(served&&due&&((d.outageMonths??0)>0||d.deferredRepair||d.satisfaction<45))cands.push({p,kind:'trouble',rank:1});
  else if(served&&due&&rrBoards().includes(p.home))cands.push({p,kind:'billboard',rank:2});
  else if(served&&due&&(mood==='meh'||mood==='sad'))cands.push({p,kind:'speed',rank:3});
  else if(served&&s.stage==='online'&&m-(s.onlineSince??m)>=TF_THRIVE&&d.satisfaction>=70&&!(d.outageMonths>0))cands.push({p,kind:'thriving',rank:4});
  else if(served&&s.stage==='thriving'&&d.technology==='fiber'&&due&&d.satisfaction>=70)cands.push({p,kind:'fiber',rank:5});
  else if(!served&&d.status==='unserved'&&s.stage==='none'&&anyOn&&m-t.start>=2)cands.push({p,kind:'waiting',rank:6});
 }
 const pick=cands.sort((a,b)=>a.rank-b.rank)[0];if(!pick)return null;
 const s=t.people[pick.p.id];s.last=m;
 if(pick.kind==='online'){s.stage='online';s.onlineSince=m;}else if(pick.kind==='waiting')s.stage='waiting';else if(pick.kind==='thriving'||pick.kind==='fiber')s.stage=pick.kind;
 t.letters.push({id:++t.seq,who:pick.p.id,kind:pick.kind,month:m,read:false});
 const first=!t.announced;t.announced=true;
 return {t:first?`✉️ Your neighbors have started writing to you! A letter from ${pick.p.name} is in the tray.`:`✉️ A letter from ${pick.p.name} is in the tray.`};
}
function tfActions(l){
 const p=tfPerson(l.who),id=p.home,d=game.districts.find(x=>x.id===id),name=byId(id)?.name??'';const acts=[];
 const depot=()=>{ntShow('depot');dpOpenDistrict(id);};
 if(l.kind==='waiting'&&d?.status==='unserved')acts.push({label:`🏗️ Plan a build in ${name}`,run:depot});
 if(l.kind==='trouble'){if(d?.deferredRepair)acts.push({label:'🛠 Fix it',run:()=>showRepairOptions(id)});else acts.push({label:`🏠 Check on ${name}`,run:depot});}
 if(l.kind==='speed'){let cost=null;try{cost=tuneUpCost(game,id);}catch{}if(cost!==null&&speedMood(d)&&speedMood(d)!=='happy')acts.push({label:`📶 Tune-Up · ${money(cost)}`,disabled:!canFundPurchase(cost),run:()=>doTuneUp(id)});}
 if(l.kind==='billboard'&&rrBoards().includes(id)){const cost=billboardAnswerCost(game,id);acts.push({label:`🪧 Answer the billboard · ${money(cost)}`,disabled:!canFundPurchase(cost),run:()=>rrAnswer(id)});}
 return acts;
}
function tfCloseLetter(){const el=rvRoot?.querySelector('.rv-letter'),had=el?.contains(document.activeElement),was=tfLetterOpen;el?.remove();tfLetterOpen=false;if(had)rvRoot.querySelector('[data-rv-tray] .rv-chip,[data-rv-depot]')?.focus({preventScroll:true});if(was)setTimeout(ntCoachCheck,0);}
function tfShowLetter(l){
 if(!l){tfCloseLetter();return;}const p=tfPerson(l.who);if(!p)return;tfCloseLetter();rvCloseCard();
 const acts=tfActions(l),more=jdOn?0:tfUnread().filter(x=>x.id!==l.id).length,home=byId(p.home)?.name??'';
 const el=document.createElement('div');el.className='rv-card rv-letter';el.setAttribute('role','dialog');el.setAttribute('aria-label',`Letter from ${p.name}`);el.tabIndex=-1;
 el.innerHTML=`<div class="rv-card-head"><span class="rv-letter-from" aria-hidden="true">${tfFace(p,44)}</span><span><strong>From ${escapeHtml(p.name)}</strong><small>${escapeHtml(home)}</small></span><button type="button" class="rv-card-x" data-tf-close aria-label="Close">×</button></div><p class="rv-letter-text">${escapeHtml(tfLine(l))}</p><div class="rv-card-acts">${acts.map((a,i)=>`<button type="button" class="primary" data-tf-act="${i}"${a.disabled?' disabled':''}>${escapeHtml(a.label)}</button>`).join('')}<button type="button" class="${acts.length?'':'primary'}" data-tf-thanks>${more?`💌 Thanks! Next letter (${more}) ›`:`💌 Thanks, ${escapeHtml(p.short)}!`}</button></div>`;
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();tfCloseLetter();}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.hasAttribute('data-tf-close')){tfCloseLetter();return;}
  l.read=true;save();rvRenderTray();
  if(b.dataset.tfAct!==undefined){const a=acts[Number(b.dataset.tfAct)];tfCloseLetter();ntEvent('road_action',{kind:'letter'});try{a?.run();}catch(err){toast(err.message);}return;}
  const next=jdOn?null:tfUnread()[0];if(next)tfShowLetter(next);else tfCloseLetter();
  if(ntScreen==='depot')dpRender();});
 rvRoot.querySelector('.rv-frame').append(el);tfLetterOpen=true;el.focus({preventScroll:true});
 // reading a letter answers the Story guide's letter tip
 if(ntStoryOn()&&!ntSeenTip('road-letter')){game.storyCampaign.roadTips??=[];game.storyCampaign.roadTips.push('road-letter');ntEvent('story_tip',{kind:'road-letter'});save();}
 ntCoachHide();
}
function tfNeighborsCard(){
 const t=tfState();if(!t)return '';const met=tfPeople.filter(p=>p.home&&t.people[p.id].stage!=='none');
 const rows=met.map(p=>`<div class="dp-line"><span><strong>${tfFace(p,26)}${escapeHtml(p.name)} <em class="tf-mood">${tfMoodFor(p)}</em></strong><small>${escapeHtml(byId(p.home)?.name??'')} · ${escapeHtml(tfStatus(p))}</small></span></div>`).join('');
 const unread=tfUnread().length;
 return `<section class="dp-card tf-card"><h3>🏡 Neighbors${met.length?` · ${met.length} of ${tfPeople.filter(p=>p.home).length}`:''}</h3>${rows||'<p class="dp-fine">Your neighbors will write to you as your network grows. Letters land in the tray.</p>'}${unread?`<div class="dp-card-links"><button type="button" data-tf-read>✉️ Read ${unread} letter${unread===1?'':'s'}</button></div>`:''}</section>`;
}
