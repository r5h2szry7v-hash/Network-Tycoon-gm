export const headquarters=[
 {id:'garage',name:'Founder’s Garage',icon:'🏠',rank:0,detail:'A humble beginning with room to dream.'},
 {id:'office',name:'Main Street Office',icon:'🏢',rank:1,detail:'A recognizable home for your growing team.'},
 {id:'campus',name:'Regional Campus',icon:'🏬',rank:2,detail:'A busy headquarters with several connected buildings.'},
 {id:'tower',name:'Skyline Tower',icon:'🏙️',rank:3,detail:'Your brand becomes part of the city skyline.'},
 {id:'landmark',name:'Legacy Landmark',icon:'🏛️',rank:4,detail:'An iconic headquarters earned by building an empire.'},
];
export const legacyKey='network-tycoon-player-legacy-v1';
export const legacyTracks=[{id:'leader',name:'Market Leader',icon:'🏁'},{id:'finance',name:'Financial Powerhouse',icon:'💰'},{id:'community',name:'Community Champion',icon:'💚'},{id:'empire',name:'Regional Empire',icon:'🗺️'},{id:'resilience',name:'Resilient Operator',icon:'🛡️'}];
const maxHallEntries=30;
const safeNumber=(value,min=0,max=1e12)=>Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value))):min;
const proportion=(amount,target)=>Math.max(0,Math.min(1,amount/target));
export function legacyScore(entry){
 const active=entry?.activeDistricts??0,subs=entry?.subscribers??0,netCash=Math.max(0,(entry?.cash??0)-(entry?.debt??0));
 const components={
  growth:Math.round(140*proportion(active,18)+110*proportion(subs,2000)),
  finance:Math.round(90*proportion(netCash,250000)+110*proportion(entry?.revenue??0,60000)),
  community:Math.round(120*proportion((entry?.satisfaction??0)-50,40)+80*proportion((entry?.reputation??0)-50,45)),
  leadership:Math.round(100*proportion(entry?.rank??0,4)+50*proportion(entry?.challengesWon??0,5)),
  legacy:Math.round(125*proportion(entry?.tracks?.length??0,5)+(entry?.won?75:0))
 };
 const score=Object.values(components).reduce((n,v)=>n+v,0);
 const title=score>=900?'Iconic':score>=750?'Legendary':score>=500?'Distinguished':score>=250?'Established':'Emerging';
 return {score,title,components};
}
export function legacyAwards(entry){
 const districts=entry?.districts??[],active=districts.filter(d=>d.status==='active'||d.status==='upgrading');
 const projects=districts.reduce((n,d)=>n+(d.communityProjects??0),0),technologies=new Set(active.map(d=>d.technology).filter(Boolean));
 const awards=[];
 if(entry?.won)awards.push({id:'champion',icon:'👑',name:'City Champion',detail:'Completed all five campaign goals.'});
 if((entry?.activeDistricts??0)>=16)awards.push({id:'architect',icon:'🏙️',name:'Empire Architect',detail:'Connected at least 16 districts.'});
 if((entry?.regions??0)>=3)awards.push({id:'explorer',icon:'🗺️',name:'Trailblazer',detail:'Reached three or more regions.'});
 if((entry?.acquisitions??0)>=2)awards.push({id:'dealmaker',icon:'🤝',name:'Deal Maker',detail:'Completed at least two acquisitions.'});
 if((entry?.satisfaction??0)>=82&&(entry?.reputation??0)>=85&&(entry?.activeDistricts??0)>=3)awards.push({id:'beloved',icon:'💚',name:'People’s Favorite',detail:'Earned strong community satisfaction and trust.'});
 if(projects>=3)awards.push({id:'steward',icon:'🌳',name:'Community Steward',detail:'Funded at least three neighborhood projects.'});
 if(technologies.size>=3)awards.push({id:'innovator',icon:'🛠️',name:'Versatile Builder',detail:'Operated three different network types.'});
 if((entry?.challengesWon??0)>=3)awards.push({id:'mentor',icon:'🎯',name:'Driven Leader',detail:'Completed at least three CEO challenges.'});
 if((entry?.month??0)>=120&&(entry?.cash??0)>0)awards.push({id:'endurance',icon:'🕰️',name:'Decade Builder',detail:'Kept the company running for ten game years.'});
 return awards;
}
const historicalEvent=/Company promoted|CEO Challenge completed|Victory track completed|Campaign victory| connected$|conversion completed|Acquisition|Town Hall invitation|Community partnership|Bankruptcy|downturn ended/i;
function captureTimeline(company){
 const items=[{month:0,text:`Founded ${company.companyName??'Beacon Broadband'} in ${company.cityName??'Cedar Bay'}.`}];
 for(const report of company.history??[]){
  for(const event of report.events??[]){
   if(historicalEvent.test(event)&&!(/target identified|opportunity.*expired|invitation.*expired/i.test(event)))items.push({month:safeNumber(report.month,0,100000),text:String(event).slice(0,190)});
  }
 }
 for(const story of company.communityStories??[]){
  if(story.status==='resolved'&&story.resolvedMonth!==undefined)items.push({month:safeNumber(story.resolvedMonth,0,100000),text:`${story.resident??'A resident'}: ${story.choice==='support'?'supported a community project':story.choice==='listen'?'listened to local concerns':'declined a local proposal'} in ${story.districtId??'the community'}.`});
 }
 items.sort((a,b)=>a.month-b.month);
 const unique=items.filter((item,i)=>!i||item.month!==items[i-1].month||item.text!==items[i-1].text);
 if(unique.length<=14)return unique;
 const picked=[unique[0]];
 for(let i=1;i<13;i++)picked.push(unique[Math.round(i*(unique.length-1)/13)]);
 picked.push(unique.at(-1));
 return picked.filter((item,i)=>i===0||item!==picked[i-1]);
}
function normalizeHallEntry(raw){
 if(!raw||typeof raw!=='object'||typeof raw.id!=='string'||!raw.id.slice(0,100))return null;
 const districts=Array.isArray(raw.districts)?raw.districts.slice(0,120).map(d=>({
  status:['active','upgrading','building','unserved'].includes(d?.status)?d.status:'unserved',
  technology:['wireless','coax','fiber'].includes(d?.technology)?d.technology:null,
  satisfaction:safeNumber(d?.satisfaction,0,100),subscribers:safeNumber(d?.subscribers),
  communityProjects:safeNumber(d?.communityProjects,0,25)
 })):[];
 const subs=districts.reduce((n,d)=>n+d.subscribers,0),weighted=districts.reduce((n,d)=>n+d.satisfaction*d.subscribers,0);
 return {id:raw.id.slice(0,100),companyName:String(raw.companyName??'Unnamed Company').slice(0,80),cityName:String(raw.cityName??'Unnamed City').slice(0,80),companyLogo:String(raw.companyLogo??'🏢').slice(0,10),scenario:String(raw.scenario??'classic').slice(0,30),mode:raw.mode==='balanced'?'balanced':'casual',month:safeNumber(raw.month,0,100000),rank:safeNumber(raw.rank,0,4),subscribers:safeNumber(raw.subscribers),activeDistricts:safeNumber(raw.activeDistricts),regions:safeNumber(raw.regions),cash:safeNumber(raw.cash,-1e12),debt:safeNumber(raw.debt),revenue:safeNumber(raw.revenue),satisfaction:safeNumber(raw.satisfaction??(subs?weighted/subs:0),0,100),reputation:safeNumber(raw.reputation,0,100),acquisitions:safeNumber(raw.acquisitions),challengesWon:safeNumber(raw.challengesWon),tracks:Array.isArray(raw.tracks)?[...new Set(raw.tracks.filter(id=>legacyTracks.some(t=>t.id===id)))]:[],won:Boolean(raw.won),archived:Boolean(raw.archived),districts,timeline:Array.isArray(raw.timeline)?raw.timeline.slice(0,14).filter(e=>e&&typeof e.text==='string').map(e=>({month:safeNumber(e.month,0,100000),text:e.text.slice(0,190)})):[],recordedAt:safeNumber(raw.recordedAt,0,1e15)};
}
export function normalizeLegacy(raw){
 const unlocked=new Set(Array.isArray(raw?.unlocked)?raw.unlocked.filter(id=>headquarters.some(h=>h.id===id)):[]);
 unlocked.add('garage');
 const selected=raw?.selected==='auto'||unlocked.has(raw?.selected)?raw.selected:'auto';
 return {version:2,unlocked:[...unlocked],selected,careerBest:Math.max(0,Math.min(4,Number.isInteger(raw?.careerBest)?raw.careerBest:0)),tracks:Array.isArray(raw?.tracks)?[...new Set(raw.tracks.filter(id=>legacyTracks.some(t=>t.id===id)))]:[],victories:Math.max(0,Number.isInteger(raw?.victories)?raw.victories:0),victoryCompanies:Array.isArray(raw?.victoryCompanies)?raw.victoryCompanies.filter(s=>typeof s==='string').slice(-50):[],hall:Array.isArray(raw?.hall)?raw.hall.map(normalizeHallEntry).filter(Boolean).slice(-maxHallEntries):[]};
}
export function archiveCompany(profile,company,{retired=false,recordedAt=Date.now()}={}){
 const next=normalizeLegacy(profile);
 if(!company||company.victoryPreviewEnabled||company.victory?.previewBaseline)return next;
 if(!retired&&!company.victory?.finale)return next;
 if(retired&&!company.victory?.finale&&!(company.month>0)&&!(company.districts??[]).some(d=>d.status!=='unserved'))return next;
 // The immutable construction seed identifies a playthrough even after its random state advances.
 const id=`run:${safeNumber(company.constructionSeed??company.seed)}:${String(company.companyName??'Beacon Broadband').slice(0,40)}:${String(company.cityName??'Cedar Bay').slice(0,40)}`;
 const active=(company.districts??[]).filter(d=>['active','upgrading'].includes(d.status));
 const seenRegions=new Set(active.map(d=>Math.floor((company.districts??[]).indexOf(d)/12)));
 const totalSubscribers=active.reduce((sum,d)=>sum+(d.subscribers??0),0);
 const entry=normalizeHallEntry({id,companyName:company.companyName,cityName:company.cityName,companyLogo:company.companyLogo,scenario:company.scenario,mode:company.mode,month:company.month,rank:company.career?.stage??0,subscribers:totalSubscribers,activeDistricts:active.length,regions:seenRegions.size,cash:company.cash,debt:(company.loans??[]).reduce((sum,loan)=>sum+Math.max(0,loan.balance??0),0),revenue:company.history?.at(-1)?.revenue??0,satisfaction:totalSubscribers?active.reduce((sum,d)=>sum+(d.satisfaction??0)*(d.subscribers??0),0)/totalSubscribers:0,reputation:company.reputation,acquisitions:company.acquisitions??0,challengesWon:company.career?.challengesWon??0,tracks:legacyTracks.filter(t=>company.victory?.achieved?.[t.id]!==undefined).map(t=>t.id),won:Boolean(company.victory?.finale),archived:retired,recordedAt,districts:company.districts??[],timeline:captureTimeline(company)});
 const index=next.hall.findIndex(h=>h.id===id);
 if(index!==-1){
  const prior=next.hall[index];
  // Do not erase the milestone snapshot with an earlier or less complete save.
  if(entry.month>prior.month||(retired&&!prior.archived)){entry.won ||=prior.won;entry.archived ||=prior.archived;next.hall.splice(index,1);next.hall.push(entry);}
 }else next.hall.push(entry);
 next.hall=next.hall.slice(-maxHallEntries);
 return next;
}
export function updateLegacy(profile,company){
 const next=normalizeLegacy(profile);
 // A temporary QA victory must never create a permanent reward.
 if(!company||company.victoryPreviewEnabled||company.victory?.previewBaseline)return next;
 const rank=Math.max(0,Math.min(4,Number.isInteger(company.career?.stage)?company.career.stage:0));
 next.careerBest=Math.max(next.careerBest,rank);
 for(const h of headquarters)if(h.rank<=rank&&!next.unlocked.includes(h.id))next.unlocked.push(h.id);
 for(const track of legacyTracks)if(company.victory?.achieved?.[track.id]!==undefined&&!next.tracks.includes(track.id))next.tracks.push(track.id);
 const finale=company.victory?.finale;
 if(finale&&Object.keys(company.victory?.achieved??{}).length>=5){
  // Include the immutable playthrough seed: two runs with the same company,
  // city, and victory month are still two separate accomplishments.
  const identity=company.constructionSeed!==undefined||company.seed!==undefined
   ?`run:${safeNumber(company.constructionSeed??company.seed)}:${finale.completedMonth}:${finale.legacy?.companyName??company.companyName}:${finale.legacy?.cityName??company.cityName}`
   :`${finale.completedMonth}:${finale.legacy?.companyName??company.companyName}:${finale.legacy?.cityName??company.cityName}`;
  if(!next.victoryCompanies.includes(identity)){next.victoryCompanies.push(identity);next.victoryCompanies=next.victoryCompanies.slice(-50);next.victories++;}
  return archiveCompany(next,company);
 }
 return next;
}
export function activeHeadquarters(profile,company){
 const p=normalizeLegacy(profile);
 if(p.selected!=='auto')return headquarters.find(h=>h.id===p.selected)??headquarters[0];
 const current=Math.max(0,Math.min(4,company?.career?.stage??0));
 return headquarters[current];
}
export function chooseHeadquarters(profile,id){
 const p=normalizeLegacy(profile);
 if(id==='auto'||p.unlocked.includes(id))p.selected=id;
 return p;
}
