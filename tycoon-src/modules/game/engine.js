import { districtTemplates, firstWords, modes, prices, secondWords, technologies, companyFirstWords, companySecondWords, companyLogos } from './data.js';










export const specialistRoles={
 marketing:{name:'Marketing',title:'Growth marketers',icon:'📣',hireCost:7500,monthlySalary:1800,max:3,effect:'Each one helps 5% more neighbors sign up'},
 construction:{name:'Construction',title:'Build coordinators',icon:'🦺',hireCost:8000,monthlySalary:2400,max:3,effect:'Each one finishes builds a month sooner'},
 technicians:{name:'Service technicians',title:'Repair specialists',icon:'🧰',hireCost:6500,monthlySalary:2100,max:3,effect:'Each one makes repairs 8% cheaper'},
 customerSuccess:{name:'Customer care',title:'Customer success',icon:'💚',hireCost:6000,monthlySalary:1800,max:3,effect:'Each one makes neighbors a little happier over time'},
 recruiter:{name:'Recruiter',title:'Network recruiter',icon:'🧑‍💼',hireCost:9000,monthlySalary:2300,max:1,effect:'Suggests new engineers when your team is short. You say yes or no.'},
 infrastructureEngineer:{name:'Infrastructure engineer',title:'Infrastructure engineer',icon:'🛠️',hireCost:12000,monthlySalary:3200,max:1,effect:'Suggests old gear worth fixing up. You say yes or no.'},
}         ;


const emptySpecialists=()                =>({marketing:0,construction:0,technicians:0,customerSuccess:0,recruiter:0,infrastructureEngineer:0});


export const acquisitionUnlock={subscribers:2500,cash:500_000}         ;
export function acquisitionDueDiligenceFee(askingPrice,bid){return bid==='full'||bid==='pass'?0:Math.max(25_000,Math.round(askingPrice*.015/1000)*1000);}
export function repairCostCeiling(activeDistricts       )        {
  const count=Math.max(1,activeDistricts);
  const baseline=Math.min(15_000,Math.max(1000,Math.floor((2500+count*1100)/100)*100));
  // Single-district repairs remain affordable; large footprints carry wider exposure.
  // At 36 active districts the original $15k ceiling is multiplied by four.
  const footprintMultiplier=1+Math.max(0,count-12)/8;
  return Math.min(250_000,Math.round(baseline*footprintMultiplier/100)*100);
}
export function districtNetworkCondition(d              )        {
  if(d.status!=='active'&&d.status!=='upgrading')return 100;
  const age=Math.max(0,d.assetAgeMonths??0),wear=Math.max(0,age-24)*.8;
  return Math.max(40,Math.round(100-wear-(d.deferredRepair?18:0)));
}
export function districtUpkeepRate(d              )        {
  const age=Math.max(0,d.assetAgeMonths??0);
  return .22+Math.min(.28,Math.max(0,age-24)*(.28/84));
}
export function networkRefreshCost(s          ,id       )        {
  const d=district(s,id);if(!d.technology)throw Error('This district has no network to refresh');
  return Math.max(15_000,Math.round(projectCost(s,id,d.technology)*.4/1000)*1000);
}
export function infrastructureUpgradeCandidates(s          )          {
  return s.districts.filter(d=>d.status==='active'&&Boolean(d.technology)&&(d.assetAgeMonths??0)>=36&&!d.deferredRepair&&d.outageMonths===0).sort((a,b)=>districtNetworkCondition(a)-districtNetworkCondition(b)||(b.assetAgeMonths??0)-(a.assetAgeMonths??0)).map(d=>d.id);
}
export function refreshDistrictNetwork(s          ,id       )           {
  const old=district(s,id);if(s.bankrupt||old.status!=='active'||!old.technology)throw Error('Choose an active district to refresh');
  if((old.assetAgeMonths??0)<36)throw Error('This network is still in good condition');
  if(old.deferredRepair||old.outageMonths>0)throw Error('Restore service before refreshing this network');
  const cost=networkRefreshCost(s,id);if(s.cash<cost)throw Error(`Need ${money(cost)} to refresh ${template(id).name}`);
  const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-cost);d.assetAgeMonths=0;d.satisfaction=clamp(d.satisfaction+3,20,100);n.reputation=clamp(n.reputation+1,0,100);n.alerts.push(`🛠 Refreshed ${template(id).name}: ${money(-cost)} · network condition restored`);return n;
}



export const metricTargets                            ={
  cash:[250_000,500_000,1_000_000,2_000_000,5_000_000,10_000_000,25_000_000,50_000_000,100_000_000,250_000_000,500_000_000,1_000_000_000,2_500_000_000,5_000_000_000,10_000_000_000],
  revenue:[10_000,25_000,50_000,100_000,250_000,500_000,1_000_000,2_500_000,5_000_000,10_000_000,25_000_000,50_000_000,100_000_000],
  subscribers:[100,250,500,1_000,2_000,5_000,10_000,25_000,50_000,100_000,250_000],
  districts:[3,6,12,20,24,28,32,36,40,50,60],
  streak:[6,12,24,36,60,100,180,300,500,1_000],
};












export const discoveryProjects                                                                                                                   = {
 fasterCrews:{name:'Faster Crews',icon:'🚧',description:'Train crews and streamline permits.',benefit:'New builds and upgrades finish one month sooner.',cost:250_000,months:4},
 betterCoverage:{name:'Better Coverage',icon:'📡',description:'Map the neighborhoods most ready to connect.',benefit:'Subscriber growth is 15% faster.',cost:350_000,months:5},
 townWelcome:{name:'Town Welcome Program',icon:'🎉',description:'Help new neighborhoods settle in after launch.',benefit:'Satisfaction rises faster and customer churn falls.',cost:225_000,months:4},
};
export const discoveryProjectTiers                                                                                                        ={
 pilot:{name:'Pilot',costMultiplier:.6,monthsAdjustment:2,summary:'Lower cost · 2 months longer · narrower lasting benefit'},
 standard:{name:'Standard',costMultiplier:1,monthsAdjustment:0,summary:'Full benefit · normal schedule'},
 fastTrack:{name:'Fast-track',costMultiplier:1.5,monthsAdjustment:-2,summary:'Full benefit · 2 months sooner'},
};
export const readyCrewPlans                                                                                                                      = {
 stormCrew:{name:'Storm Crew',icon:'🌧️',description:'Keep repair crews and spare equipment ready for bad weather.',benefit:'Severe weather recovery takes up to two fewer months.',setupCost:70_000,monthlyCost:2_000},
 backupOffice:{name:'Backup Office',icon:'💾',description:'Keep clean copies of company systems ready to restore.',benefit:'Malware recovery takes up to two fewer months.',setupCost:85_000,monthlyCost:2_400},
 teamSupport:{name:'Team Support',icon:'🤝',description:'Build strong connections and backup coverage across the engineering team.',benefit:'Poaching recovery takes up to two fewer months and costs one fewer engineer.',setupCost:65_000,monthlyCost:1_800},
};






export const campaignScenarios                                                                                                                                                   ={
 chapters:{name:'Story Chapters',description:'Follow short neighborhood goals at your own pace. The familiar city-building rules stay the same.',cashFactor:1,growthFactor:1,operatingFactor:1,initialRivalPressure:0},
 classic:{name:'Classic Campaign',description:'The familiar city-building experience.',cashFactor:1,growthFactor:1,operatingFactor:1,initialRivalPressure:0},
 boomtown:{name:'Boomtown',description:'Customers arrive 25% faster, but operating costs rise 15% and startup cash is 10% lower.',cashFactor:.9,growthFactor:1.25,operatingFactor:1.15,initialRivalPressure:0},
 stronghold:{name:'Rival Stronghold',description:'Tougher competition in every district, offset by 20% more startup capital.',cashFactor:1.2,growthFactor:1,operatingFactor:1,initialRivalPressure:.12},
 bootstrap:{name:'Bootstrap',description:'35% less starting cash, with 10% lower running costs and 25% off your first network build.',cashFactor:.65,growthFactor:1,operatingFactor:.9,initialRivalPressure:0},
};
export const arcadeUnlocks={circuit:2,strategy:5,chance:9}         ;
export const arcadeCooldown=24;
export function arcadeTier(month       )       {return Math.min(4,1+Math.floor(Math.max(0,month-1)/24));}
export function arcadeEligible(s          ,kind              )        {return s.month>=arcadeUnlocks[kind]&&!s.bankrupt&&!s.pendingDecision&&s.month-(s.challengeLastPlayed?.[kind]??-999)>=arcadeCooldown;}






















export const victoryKinds              =['leader','finance','community','empire','resilience'];
export const victoryNames                           ={leader:'Market Leader',finance:'Financial Powerhouse',community:'Community Champion',empire:'Regional Empire',resilience:'Resilient Operator'};
export const victoryIcons                           ={leader:'🏁',finance:'💰',community:'💚',empire:'🗺️',resilience:'🛡️'};
export function initialVictoryState()              {return {lastEvaluatedMonth:0,streaks:{leader:0,finance:0,community:0,empire:0,resilience:0},achieved:{}};}
export function configureVictoryPreview(s          ,enabled        )           {
  const n=cloneGame(s);n.victory??=initialVictoryState();
  if(!enabled&&n.victory.previewBaseline){
    n.victory.streaks=n.victory.previewBaseline.streaks;
    n.victory.achieved=n.victory.previewBaseline.achieved;
    n.victory.finale=n.victory.previewBaseline.finale;
    n.victory.lastEvaluatedMonth=n.month;
    delete n.victory.previewBaseline;
  }
  n.victoryPreviewEnabled=enabled;
  return n;
}
export function captureVictoryLegacy(s          )               {
  const active=s.districts.filter(d=>d.status==='active'||d.status==='upgrading');
  return {companyName:s.companyName??'Beacon Broadband',cityName:s.cityName,month:s.month,cash:s.cash,monthlyRevenue:s.history.at(-1)?.revenue??0,subscribers:active.reduce((sum,d)=>sum+d.subscribers,0),districts:active.length,regions:new Set(active.map(d=>Math.floor(s.districts.findIndex(x=>x.id===d.id)/12))).size,satisfaction:active.length?Math.round(active.reduce((sum,d)=>sum+d.satisfaction,0)/active.length):0,reputation:s.reputation,acquisitions:s.acquisitions??0};
}
export function victoryFinalePending(s          )         {return s.victory?.finale?.disposition==='pending';}
export function enterEndlessMode(s          )           {
  if(!s.victory?.finale)throw Error('Win the five campaign goals first');
  const n=cloneGame(s);n.victory .finale .disposition='endless';
  n.alerts.push('♾ Endless Mode unlocked. Your company legacy has been preserved.');
  return n;
}

export function victoryProgress(s          )                   {
  const active=s.districts.filter(d=>d.status==='active'||d.status==='upgrading');
  const sub=active.reduce((sum,d)=>sum+d.subscribers,0);
  const minimum=s.mode==='casual'?1400:2200,profitTarget=s.mode==='casual'?1_000_000:2_000_000;
  const regionSet=new Set(active.map(d=>Math.floor(s.districts.findIndex(x=>x.id===d.id)/12)));
  const regionsWon=[...regionSet].filter(region=>{
    const districts=active.filter(d=>Math.floor(s.districts.findIndex(x=>x.id===d.id)/12)===region);
    const player=districts.reduce((sum,d)=>sum+d.subscribers,0);
    const rivals=districts.reduce((sum,d)=>sum+template(d.id).premises*rivalMarketShare(s,d.id),0);
    return player>rivals&&player>0;
  }).length;
  const avgSatisfaction=active.length?active.reduce((sum,d)=>sum+d.satisfaction,0)/active.length:0;
  const last=s.history.at(-1),profitable=Boolean(last&&last.operatingCashFlow>0);
  const strained=active.filter(d=>d.outageMonths>0||Boolean(d.deferredRepair)).length;
  const reliabilityCap=Math.max(1,Math.floor(active.length*.10));
  const staffed=staffNeeded(s)<=s.staff;
  const regularRequirements                                             =[
    ['leader',12,active.length>=10&&sub>=minimum&&regionsWon>=2,`${sub.toLocaleString()} / ${minimum.toLocaleString()} subscribers · ${regionsWon} / 2 leading regions`,Math.min(1,sub/minimum,regionsWon/2,active.length/10)],
    ['finance',18,active.length>=10&&s.cash>=profitTarget&&profitable,`${money(s.cash).toLocaleString('en-US')} / ${money(profitTarget).toLocaleString('en-US')} cash · ${profitable?'profitable':'negative monthly cash flow'}`,Math.min(1,Math.max(0,s.cash)/profitTarget,active.length/10,profitable?1:.4)],
    ['community',12,active.length>=10&&avgSatisfaction>=75&&s.reputation>=70,`${Math.round(avgSatisfaction)} / 75 average happiness · ${s.reputation} / 70 reputation`,Math.min(1,avgSatisfaction/75,s.reputation/70,active.length/10)],
    ['empire',1,active.length>=18&&regionSet.size>=2&&((s.acquisitions??0)>=1||active.length>=25),`${active.length} / 18 districts · ${regionSet.size} / 2 regions · ${s.acquisitions??0} acquisitions (or 25 districts)`,Math.min(1,active.length/18,regionSet.size/2,Math.max((s.acquisitions??0)>=1?1:0,active.length/25))],
    ['resilience',12,active.length>=10&&strained<=reliabilityCap&&staffed,`${strained} / ${reliabilityCap} districts affected · ${staffed?'crews covered':'understaffed'}`,Math.min(1,active.length/10,strained<=reliabilityCap?1:.4,staffed?1:.4)],
  ];
  const requirements                                             =s.victoryPreviewEnabled?[
    ['leader',1,active.length>=1&&sub>=1,`${sub} / 1 subscriber · ${active.length} / 1 connected district`,Math.min(1,sub,active.length)],
    ['finance',1,active.length>=1&&s.cash>=1,`${money(s.cash).toLocaleString('en-US')} / 1 cash · 1 connected district`,Math.min(1,Math.max(0,s.cash),active.length)],
    ['community',1,active.length>=1&&avgSatisfaction>=1,`${Math.round(avgSatisfaction)} / 1 happiness · ${active.length} / 1 district`,Math.min(1,avgSatisfaction,active.length)],
    ['empire',1,active.length>=1,`${active.length} / 1 connected district`,Math.min(1,active.length)],
    ['resilience',1,active.length>=1,`${active.length} / 1 operating district`,Math.min(1,active.length)],
  ]:regularRequirements;
  return requirements.map(([kind,requiredMonths,eligible,detail,baseProgress])=>{
    const streak=s.victory?.streaks[kind]??0,earnedMonth=s.victory?.achieved[kind];
    return {kind,name:victoryNames[kind],icon:victoryIcons[kind],detail,progress:earnedMonth!==undefined?1:Math.min(.999,Math.max(0,baseProgress)*.7+Math.min(1,streak/requiredMonths)*.3),streak,requiredMonths,eligible,earnedMonth};
  });
}
export function updateVictory(s          )      {
  s.victory??=initialVictoryState();
  if(s.victory.lastEvaluatedMonth>=s.month)return;
  if(s.victoryPreviewEnabled&&!s.victory.previewBaseline){
    s.victory.previewBaseline={streaks:structuredClone(s.victory.streaks),achieved:structuredClone(s.victory.achieved),finale:s.victory.finale?structuredClone(s.victory.finale):undefined};
  }
  const goals=victoryProgress(s);
  for(const goal of goals){
    if(s.victory.achieved[goal.kind]!==undefined)continue;
    s.victory.streaks[goal.kind]=goal.eligible?(s.victory.streaks[goal.kind]??0)+1:0;
    if(s.victory.streaks[goal.kind]>=goal.requiredMonths){s.victory.achieved[goal.kind]=s.month;s.history.at(-1)?.events.push(`🏅 Victory track completed: ${goal.name}`);}
  }
  if(!s.victory.finale&&victoryKinds.every(kind=>s.victory .achieved[kind]!==undefined)){
    s.victory.finale={completedMonth:s.month,disposition:'pending',legacy:captureVictoryLegacy(s)};
    s.history.at(-1)?.events.push('🏆 Campaign victory! All five goals achieved.');
  }
  s.victory.lastEvaluatedMonth=s.month;
}
export const communityStoryCooldown=12;
const communityCharacters={
  suburb:{resident:'Maya Ellis',role:'Neighborhood organizer',portrait:'👩🏽',title:'A gathering place for neighbors',description:'Residents want a welcoming space to meet, celebrate, and connect.'},
  mdu:{resident:'Jordan Park',role:'Apartment community leader',portrait:'🧑🏽‍💼',title:'Making apartment life feel connected',description:'Neighbors are planning shared activities and asking local businesses to participate.'},
  business:{resident:'Avery Brooks',role:'Local shop owner',portrait:'👩🏻‍🍳',title:'A brighter main street',description:'Merchants want to bring more foot traffic and community events downtown.'},
  rural:{resident:'Sam Rivera',role:'Volunteer coordinator',portrait:'🧑🏾‍🌾',title:'Keeping the community together',description:'Volunteers are bringing neighbors together for a community improvement weekend.'},
  development:{resident:'Robin Hayes',role:'New residents representative',portrait:'👩🏼‍🔧',title:'Welcome to the neighborhood',description:'Families moving in want a neighborhood celebration and local partners.'},
}         ;
const communityConcerns={
  suburb:[['Neighborhood gathering','Families want a weekend market and a safe shared gathering space.'],['Park revival','The local park needs benches, shade, and a place for neighbors to meet.'],['School celebration','Parents are organizing a community celebration for local students.']],
  mdu:[['Courtyard connections','Apartment neighbors want to turn an unused courtyard into a lively common space.'],['Neighbors helping neighbors','Residents are building a welcome program for newcomers.'],['Shared spaces','The apartment community wants a safer, brighter shared entrance.']],
  business:[['Main street weekend','Shop owners propose a market weekend to bring new life to downtown.'],['Storefront revival','Independent merchants want lighting and decorations for the high street.'],['Local maker fair','Artists and small businesses are planning a maker fair.']],
  rural:[['Community center repairs','Volunteers need help restoring an aging neighborhood gathering hall.'],['Harvest festival','Neighbors are planning a seasonal festival and need local sponsors.'],['Rural trail day','Residents want to restore a public walking trail.']],
  development:[['Welcome celebration','New families want to hold their first neighborhood welcome day.'],['First neighborhood park','Residents propose a pocket park between new homes.'],['New community identity','Neighbors want signs, greenery, and a place to gather.']],
}         ;
export function communitySupportCost(s          ,districtId        )        {
  const district=districtId?s.districts.find(d=>d.id===districtId):undefined;
  const repeatPremium=Math.min(3,district?.communityProjects??0)*1700;
  return Math.min(30_000,Math.round((1800+activeDistricts(s)*400+repeatPremium)/100)*100);
}
export function communityChoiceEffects(s          ,districtId       ){
  const count=Math.min(3,s.districts.find(d=>d.id===districtId)?.communityProjects??0);
  return {supportSatisfaction:Math.max(3,7-count*2),supportReputation:count>=2?1:2,listenSatisfaction:2,listenReputation:1};
}
export function nextCommunityStory(s          ,districtId       )                                                                  {
  const district=s.districts.find(d=>d.id===districtId);
  if(!district)throw Error('District unavailable');
  const type=template(districtId).type,character=communityCharacters[type]??communityCharacters.suburb;
  const prior=[...(s.communityStories??[])].reverse().find(story=>story.districtId===districtId);
  const chapter=(prior?.chapter??(prior?1:0))+1;
  const themes=communityConcerns[type]??communityConcerns.suburb,theme=themes[(chapter-1)%themes.length];
  let callback='';
  if(prior?.status==='expired')callback=`Last time, ${character.resident} never heard back from your company. Neighbors are cautious, but willing to try again.`;
  else if(prior?.choice==='support')callback=`${character.resident} remembers your earlier investment. Neighbors appreciated it, and now have a new idea.`;
  else if(prior?.choice==='listen')callback=`${character.resident} remembers that you took the time to listen. Residents are hoping to see a tangible next step.`;
  else if(prior?.choice==='decline')callback=`${character.resident} remembers that your company passed last time. Residents are giving you another chance.`;
  const context=district.outageMonths>0||district.deferredRepair?' Service disruptions have made the community especially concerned about reliability.':district.satisfaction<55?' Residents are frustrated with the way the neighborhood is changing.':district.competitorBonus>.12?' Another company is getting attention from local residents.':'';
  return {districtId,...character,title:theme[0],description:`${theme[1]}${context}`,chapter,theme:theme[0],callback};
}
export function resolveCommunityStory(s          ,id       ,choice                )           {
  if(s.bankrupt||!['support','listen','decline'].includes(choice))throw Error('Community response unavailable');
  const n=cloneGame(s),story=n.communityStories?.find(item=>item.id===id&&item.status==='pending');
  if(!story)throw Error('This community invitation has closed');
  const cost=communitySupportCost(n,story.districtId),effects=communityChoiceEffects(n,story.districtId);
  if(choice==='support'&&n.cash<cost)throw Error('Not enough cash to sponsor this community project');
  const district=n.districts.find(d=>d.id===story.districtId);
  if(!district)throw Error('District unavailable');
  if(choice==='support'){n.cash=money(n.cash-cost);district.satisfaction=clamp(district.satisfaction+effects.supportSatisfaction,0,100);n.reputation=clamp(n.reputation+effects.supportReputation,0,100);district.communityProjects=Math.min(9,(district.communityProjects??0)+1);district.communityHighlightUntil=n.month+18;}
  else if(choice==='listen'){district.satisfaction=clamp(district.satisfaction+2,0,100);n.reputation=clamp(n.reputation+1,0,100);}
  else {district.satisfaction=clamp(district.satisfaction-2,0,100);n.reputation=clamp(n.reputation-1,0,100);}
  district.communityLastChoice=choice;
  story.status='resolved';story.choice=choice;story.resolvedMonth=n.month;
  n.alerts.push(`🏘 ${story.resident} in ${template(story.districtId).name}: ${choice==='support'?'New community improvements visible':choice==='listen'?'Community concerns heard':'Community invitation declined'}`);
  return n;
}

export const careerStages=[
  {name:'Neighborhood Startup',districts:0,subscribers:0,reward:'Your company begins its journey.'},
  {name:'Local ISP',districts:2,subscribers:100,reward:'🔧 Two construction wrenches'},
  {name:'Regional Operator',districts:5,subscribers:450,reward:'🏦 One credit confidence booster'},
  {name:'Broadband Powerhouse',districts:10,subscribers:1100,reward:'🧰 Two rapid response kits'},
  {name:'Network Empire',districts:16,subscribers:2000,reward:'📣 Six months of marketing and +5 reputation'},
]         ;
const totalSubscribers=(s          )=>s.districts.reduce((sum,d)=>sum+d.subscribers,0);
const activeDistricts=(s          )=>s.districts.filter(d=>d.status==='active'||d.status==='upgrading').length;
export function careerStageFor(s          )        {let stage=0;for(let i=1;i<careerStages.length;i++)if(activeDistricts(s)>=careerStages[i].districts&&totalSubscribers(s)>=careerStages[i].subscribers)stage=i;return stage;}
export function startCEOChallenge(s          ,kind             )           {
  if(s.bankrupt||s.pendingDecision||!['growth','profit','dominance'].includes(kind))throw Error('Challenge unavailable');
  const old=s.career??{stage:careerStageFor(s),nextChallengeMonth:0,challenge:null,challengesWon:0};
  if(old.challenge?.status==='active'||s.month<old.nextChallengeMonth)throw Error('A CEO Challenge is already active or cooling down');
  const eligible=s.districts.filter(d=>d.status==='active'||d.status==='upgrading');
  if(!eligible.length)throw Error('Activate your first district before taking a CEO Challenge');
  const n=cloneGame(s);n.career??=structuredClone(old);
  const subscribers=totalSubscribers(s),cashFlow=s.history.at(-1)?.operatingCashFlow??0;
  const best=eligible.sort((a,b)=>b.subscribers/Math.max(1,b.capacity)-a.subscribers/Math.max(1,a.capacity))[0];
  const baseline=kind==='growth'?subscribers:kind==='profit'?cashFlow:Math.round(best.subscribers/Math.max(1,best.capacity)*100);
  const target=kind==='growth'?subscribers+Math.max(80,Math.ceil(subscribers*.4)):kind==='profit'?Math.max(2500,cashFlow+1500):Math.min(90,Math.max(65,baseline+15));
  n.career.challenge={kind,startMonth:s.month,deadlineMonth:s.month+18,baseline,target,districtId:kind==='dominance'?best.id:undefined,status:'active',profitStreak:0};
  n.alerts.push(`🎯 CEO Challenge started: ${kind}, deadline month ${s.month+18}`);return n;
}
function updateCareer(n          ,events         )      {
  n.career??={stage:0,nextChallengeMonth:0,challenge:null,challengesWon:0};
  const c=n.career,stage=careerStageFor(n);
  for(let i=c.stage+1;i<=stage;i++){
    if(i===1)n.shop.wrenches+=2;
    if(i===2)n.shop.creditBoosters++;
    if(i===3)n.shop.repairKits+=2;
    if(i===4){n.shop.marketingMonths+=6;n.reputation=clamp(n.reputation+5,0,100);}
    events.push(`🏆 Company promoted to ${careerStages[i].name}! ${careerStages[i].reward}`);
  }
  c.stage=Math.max(c.stage,stage);
  const challenge=c.challenge;if(!challenge||challenge.status!=='active')return;
  const value=challenge.kind==='growth'?totalSubscribers(n):challenge.kind==='profit'?n.history.at(-1)?.operatingCashFlow??0:Math.round((district(n,challenge.districtId ).subscribers/Math.max(1,district(n,challenge.districtId ).capacity))*100);
  if(challenge.kind==='profit')challenge.profitStreak=value>=challenge.target?(challenge.profitStreak??0)+1:0;
  const won=challenge.kind==='profit'?(challenge.profitStreak??0)>=2:value>=challenge.target;
  if(won){challenge.status='won';challenge.completedMonth=n.month;c.challengesWon++;c.nextChallengeMonth=n.month+6;
    if(challenge.kind==='growth')n.shop.wrenches+=2;
    if(challenge.kind==='profit'){n.shop.repairKits++;n.shop.creditBoosters++;}
    if(challenge.kind==='dominance'){n.shop.marketingMonths+=4;n.reputation=clamp(n.reputation+5,0,100);}
    events.push(`🎯 CEO Challenge completed: ${challenge.kind}! Rewards delivered.`);
  }else if(n.month>=challenge.deadlineMonth){challenge.status='expired';c.nextChallengeMonth=n.month+6;if(n.mode==='balanced')n.reputation=clamp(n.reputation-5,0,100);events.push(`⌛ CEO Challenge expired: ${challenge.kind}${n.mode==='balanced'?' (−5 reputation)':''}`);}
}

const money = (n       ) => Math.round(n*100)/100;
const clamp = (v       ,min       ,max       ) => Math.max(min,Math.min(max,v));
const newShop=()          =>({theme:'classic',unlockedThemes:['classic'],wrenches:0,repairKits:0,creditBoosters:0,marketingMonths:0});
const emptyMilestones=()                 =>({highest:{cash:0,revenue:0,subscribers:0,districts:0,streak:0},queue:[],notice:null,lastCelebratedMonth:-4,profitStreak:0});
export function acknowledgeMetricMilestone(s          )           {const n=cloneGame(s);if(n.milestones)n.milestones.notice=null;return n;}
function updateMetricMilestones(n          ,events         )      {
  n.milestones??=emptyMilestones();const m=n.milestones,ledger=n.history.at(-1) ;
  m.profitStreak=ledger.operatingCashFlow>0?m.profitStreak+1:0;
  // Cash milestones exclude borrowed principal, preventing a loan from awarding a wealth achievement.
  const netCash=n.cash-n.loans.reduce((sum,l)=>sum+Math.max(0,l.balance),0);
  const readings                          ={cash:netCash,revenue:ledger.revenue,subscribers:ledger.subscribers,districts:activeDistricts(n),streak:m.profitStreak};
  for(const kind of ['cash','revenue','subscribers','districts','streak']                ){
    const newlyReached=metricTargets[kind].filter(t=>t>m.highest[kind]&&readings[kind]>=t);
    if(!newlyReached.length)continue;
    const target=newlyReached.at(-1) ;m.highest[kind]=target;
    m.queue.push({kind,threshold:target,earnedMonth:n.month});
    events.push(`🏅 Milestone earned: ${kind} ${target.toLocaleString('en-US')}`);
  }
  // Queue simultaneous achievements, but celebrate no more often than every four game months.
  if(!m.notice&&m.queue.length&&n.month-m.lastCelebratedMonth>=4){m.notice=m.queue.shift() ;m.lastCelebratedMonth=n.month;}
}
const newRivals=()                =>[
  {id:'value',name:'Budget Broadband',style:'price',cash:135_000,projects:[]},
  {id:'fiber',name:'Summit Fiber',style:'quality',cash:185_000,projects:[]},
];
export function rivalsInDistrict(s          ,id       )                                             {return (s.rivals??[]).flatMap(rival=>rival.projects.filter(project=>project.districtId===id).map(project=>({rival,project})));}
export function rivalMarketShare(s          ,id       )        {return clamp(rivalsInDistrict(s,id).filter(p=>p.project.status==='active').reduce((v,p)=>v+(p.rival.style==='price'?.13:.17),0),0,.34);}
function advanceRivals(n          ,events         )                                                   {
  let lost=0,revenueLost=0,opexSaved=0;
  const pressure=(id       ,rival              ,rate       )=>{
    const d=district(n,id),t=template(id);
    d.competitorBonus=clamp(d.competitorBonus+rate,0,.45);
    if(d.status==='active'||d.status==='upgrading'){
      const stolen=Math.min(d.subscribers,Math.round(d.subscribers*rate*(n.mode==='casual'?.38:.75)));
      d.subscribers-=stolen;lost+=stolen;
      const regional=prices[effectivePrice(n,id)];revenueLost+=stolen*(t.type==='business'?regional.business:regional.residential)*(n.downturnMonths?.93:1);
      opexSaved+=stolen*8*modes[n.mode].operatingMultiplier;
      events.push(`⚔ ${rival.name} won ${stolen} customers in ${t.name}.`);
    }
    addBoardAlert(n,{type:'competitor',districtId:id,title:`${rival.name} challenges ${t.name}!`,description:`${rival.name} is targeting customers with ${rival.style==='price'?'discounted service':'faster fiber service'}. Respond with a network upgrade, loyalty rewards, or marketing.`,cost:0});
  };
  for(const rival of n.rivals??[]){
    // Revenue from served premises replenishes investment capacity; construction must be financed.
    const active=rival.projects.filter(p=>p.status==='active');
    rival.cash=money(Math.min(500_000,rival.cash+1_000+active.reduce((sum,p)=>sum+Math.round(template(p.districtId).premises*(rival.style==='price'?6:8)),0)));
    for(const p of rival.projects){
      if(p.status==='active')continue;
      p.monthsRemaining--;
      if(p.monthsRemaining<=0){const upgraded=p.status==='upgrading';p.status='active';p.monthsRemaining=0;events.push(`🏢 ${rival.name} ${upgraded?'completed a fiber upgrade':'activated its network'} in ${template(p.districtId).name}.`);pressure(p.districtId,rival,upgraded?.10:.14);}
    }
  }
  // Only one rival makes a new decision per cycle. Casual rivals act less often.
  const cadence=n.mode==='casual'?6:4;
  if((n.month+1)%cadence!==0)return {lost,revenueLost,opexSaved};
  const rival=(n.rivals??[])[Math.floor((n.month+1)/cadence-1)%2];
  if(!rival)return {lost,revenueLost,opexSaved};
  const current=rival.projects.filter(p=>p.status!=='active');
  if(current.length)return {lost,revenueLost,opexSaved};
  const upgrade=rival.projects.find(p=>p.status==='active'&&p.technology!=='fiber'&&rival.cash>=template(p.districtId).buildCost*.65);
  if(upgrade && rival.style==='quality'){
    const price=Math.round(template(upgrade.districtId).buildCost*.65);
    rival.cash=money(rival.cash-price);upgrade.status='upgrading';upgrade.technology='fiber';upgrade.monthsRemaining=6;
    events.push(`⚒ ${rival.name} began a 6-month fiber upgrade in ${template(upgrade.districtId).name}.`);
    return {lost,revenueLost,opexSaved};
  }
  const tech           =rival.style==='price'?'wireless':'fiber';
  const candidates=n.districts.filter(d=>!rival.projects.some(p=>p.districtId===d.id)).map(d=>({d,cost:Math.round(template(d.id).buildCost*technologies[tech].buildMultiplier*.8)})).filter(x=>rival.cash>=x.cost);
  // Prefer markets the player has already entered, then grow into neighboring greenfield.
  candidates.sort((a,b)=>{
    const score=(d              )=>((d.status==='active'||d.status==='upgrading')?100:0)+(speedMood(d)==='sad'?80:0)+rival.projects.filter(p=>template(d.id).adjacent.includes(p.districtId)).length*30+template(d.id).premises/10;
    return score(b.d)-score(a.d)||a.d.id.localeCompare(b.d.id);
  });
  if(candidates.length){const chosen=candidates[Math.min(candidates.length-1,Math.floor(nextRandom(n)*Math.min(3,candidates.length)))];
    rival.cash=money(rival.cash-chosen.cost);rival.projects.push({districtId:chosen.d.id,technology:tech,status:'building',monthsRemaining:technologies[tech].duration});
    events.push(`⚒ ${rival.name} invested $${chosen.cost.toLocaleString('en-US')} to build ${technologies[tech].name} in ${template(chosen.d.id).name} (${technologies[tech].duration} months).`);
  }else if(rival.projects.some(p=>p.status==='active')&&rival.cash>=3000){const active=rival.projects.filter(p=>p.status==='active'),target=active.find(p=>speedMood(district(n,p.districtId))==='sad'&&district(n,p.districtId).subscribers>0)??active.find(p=>district(n,p.districtId).subscribers>0)??active[0];rival.cash-=3000;pressure(target.districtId,rival,.07);events.push(`📣 ${rival.name} funded a local promotion in ${template(target.districtId).name}.`);}
  return {lost,revenueLost,opexSaved};
}
export const shopPrices                        ={tropical:9000,mountain:11000,wrenches:4000,repairKit:6000,creditBoost:8000,marketing:6000};
function nextRandom(state          )        { state.seed = (Math.imul(state.seed,1664525)+1013904223)>>>0; return state.seed/4294967296; }
function addBoardAlert(state          ,event         )      {
  state.boardAlerts??=[];state.boardAlertSeq=(state.boardAlertSeq??0)+1;
  state.boardAlerts.push({...event,id:state.boardAlertSeq,createdMonth:state.month+1});
}
const template = (id       )                  => { const d=districtTemplates.find(d=>d.id===id); if(!d) throw Error(`Unknown district: ${id}`); return d; };
const district = (s          ,id       )               => { const d=s.districts.find(d=>d.id===id); if(!d) throw Error(`Unknown district: ${id}`); return d; };

export function createGame(mode     ='balanced',cityName='Cedar Bay',seed=12345,companyName='Beacon Broadband',companyLogo='⚡',scenario                 ='classic')           {
  districtTemplates.splice(12);
  if(!modes[mode]) throw Error('Invalid mode');
  const words=cityName.split(' ');
  if(words.length!==2 || !firstWords.includes(words[0]                             ) || !secondWords.includes(words[1]                              )) throw Error('City must use one word from each picker');
  const companyWords=companyName.split(' ');
  if(companyWords.length!==2||!companyFirstWords.includes(companyWords[0]                                    )||!companySecondWords.includes(companyWords[1]                                     ))throw Error('Company name must use one word from each picker');
  if(!companyLogos.some(x=>x.icon===companyLogo))throw Error('Choose an available company logo');
  if(!Object.hasOwn(campaignScenarios,scenario))throw Error('Invalid scenario');
  const challenge=campaignScenarios[scenario];
  return {version:1,mode,scenario,cityName,companyName,companyLogo,inventory:[],mapDiscoveries:[],acquisitionRecords:[],specialists:emptySpecialists(),pendingRecruitmentOffer:null,recruiterDeclinedNeed:null,recruiterLastInteractionMonth:null,pendingInfrastructureUpgradeOffer:null,infrastructureEngineerLastInteractionMonth:null,infrastructureEngineerDeclinedCount:null,greenfieldRetryMonth:null,facilityNotices:[],unlockedFacilities:[],discoveryProject:null,completedDiscoveryProjects:[],discoveryProjectVariants:{},readyCrewPlan:null,lateGameRisk:{lastCrisisMonth:-100,lastCrisisByKind:{},sequence:0,firstCrisisWarningIssued:false,malwareRecoveryMonths:0,poachingRecoveryMonths:0,poachingHireCap:0,poachingHiresThisMonth:0,poachingRecoveryElapsedMonths:0,poachingLastRecruiterOfferWindow:0,retentionPremiumMonthly:0,retentionPremiumMonths:0,weatherRecoveryDistrictIds:[],serviceRecovery:undefined},pendingRecoveryNotices:[],month:0,seed:seed>>>0,constructionSeed:seed>>>0,constructionDraws:{},rivals:newRivals(),milestones:emptyMilestones(),victory:initialVictoryState(),speedWaves:{count:0,nextMonth:speedWaveRules.firstMonth,heralded:false},cash:Math.round(modes[mode].openingCash*challenge.cashFactor),priceTier:'standard',districts:districtTemplates.map(d=>({id:d.id,status:'unserved',technology:null,capacity:0,subscribers:0,satisfaction:75,monthsRemaining:0,outageMonths:0,competitorBonus:challenge.initialRivalPressure})),loans:[],history:[],alerts:[],insolvencyMonths:0,bankrupt:false,staff:1,pendingDecision:null,boardAlerts:[],boardAlertSeq:0,lastIncidentMonth:-100,expansion:0,reputation:70,frontierTemplates:[],shop:newShop(),career:{stage:0,nextChallengeMonth:0,challenge:null,challengesWon:0},worldEventIndex:0,laborDelayBuilds:0,payrollPremiumMonths:0,downturnMonths:0,downturnSavingsMonths:0,grantProceedsPending:0,challengeProceedsPending:0,challengeLastPlayed:{}};
}

export function cloneGame(s          )           { return structuredClone(s); }
// Speed Waves: every few years a craze makes neighbors want faster internet. Each wave fills a Speed Wish
// meter (0-100: 😊 below 34, 😐 34-66, 😟 67+) in neighborhoods on the technologies it reaches. 😟 neighborhoods
// lose customers faster, sign up fewer neighbors and draw rivals. A Tune-Up calms one until the next wave;
// the Fast Fiber conversion (Big Upgrade) calms it through the next wave too. Casual is gentler.
export const speedWaveKinds=[
 {id:'game-night',icon:'🎮',name:'Game Night Wave',techs:['wireless'],line:'Everyone is playing games online after dinner. Wireless neighborhoods want more speed.'},
 {id:'movie-marathon',icon:'🎬',name:'Movie Marathon Wave',techs:['wireless','coax'],line:'The whole town is streaming movies. Wireless and coax neighborhoods want more speed.'},
 {id:'smart-home',icon:'🤖',name:'Smart Home Wave',techs:['wireless','coax','fiber'],line:'Talking speakers, robot vacuums and smart lights everywhere. Even fiber neighborhoods want a boost.'},
];
export const speedWaveRules={firstMonth:37,spacing:36,minNeighborhoods:6,heraldMonths:3,startWish:40,
 rise:{balanced:6,casual:4},churnBoost:{balanced:.5,casual:1.6},growth:{meh:{balanced:.95,casual:.9},sad:{balanced:.82,casual:.7}},rivalPull:{balanced:.008,casual:.004},tuneUpShare:.07};
export function speedWaveKind(count){return speedWaveKinds[(Math.max(1,count)-1)%speedWaveKinds.length];}
export function speedWaveTechs(count){return count>speedWaveKinds.length?['wireless','coax','fiber']:speedWaveKind(count).techs;}
export function speedMood(d){const w=d?.speedWish;return !(w>0)?null:w>=67?'sad':w>=34?'meh':'happy';}
export function speedWishDistricts(s){return s.districts.filter(d=>(d.status==='active'||d.status==='upgrading')&&d.speedWish>0);}
export function tuneUpCost(s,id){const d=district(s,id);if(!d.technology)throw Error('No network to tune up');return money(projectCost(s,id,d.technology)*speedWaveRules.tuneUpShare);}
export function tuneUp(s,id,wrench=false){
 const old=district(s,id);if(s.bankrupt)throw Error('Game over');if(old.status!=='active'||!(old.speedWish>0))throw Error('This neighborhood is happy with its speed');if(wrench&&!(s.shop.wrenches>0))throw Error('No wrenches available');
 const cost=wrench?Math.round(tuneUpCost(s,id)/2):tuneUpCost(s,id);if(s.cash<cost)throw Error('Not enough cash for a Tune-Up');
 const n=cloneGame(s),d=district(n,id);if(wrench)n.shop.wrenches--;n.cash=money(n.cash-cost);d.speedWish=0;d.speedShield=Math.max(d.speedShield??0,n.speedWaves?.count??0);d.satisfaction=clamp(d.satisfaction+2,0,100);
 n.alerts.push(`📶 Tuned up ${template(id).name} for $${cost.toLocaleString('en-US')}. Neighbors are happy until the next wave.`);return n;
}
// The Rival Returns: a few years in, a rival comes back with a billboard campaign. It is announced
// three months ahead, starts in a weak neighborhood and spreads to a neighboring one each month for
// eight months. Billboards raise competitive pressure (more neighbors leave) while they stand. Happy
// neighborhoods (80+ happiness, no speed complaints) keep them out, and a neighbor deal takes one down.
export const rivalReturnRules={firstMonth:55,spacing:36,minNeighborhoods:6,heraldMonths:3,campaignMonths:8,
 maxBillboards:{balanced:5,casual:4},pull:{balanced:.03,casual:.018},pullCap:{balanced:.2,casual:.16},answerCost:{balanced:[4000,15],casual:[2500,10]},answerRelief:.08,resist:80};
function rivalReturnState(n){return n.rivalReturn??={count:0,nextMonth:Math.max(rivalReturnRules.firstMonth,n.month+rivalReturnRules.heraldMonths),heralded:false,active:null};}
export function rivalReturnRival(s){const r=s.rivalReturn?.active;return r?(s.rivals??[]).find(x=>x.id===r.rivalId)??null:null;}
export function billboardAnswerCost(s,id){const [base,per]=rivalReturnRules.answerCost[s.mode]??rivalReturnRules.answerCost.balanced;return money(Math.max(base,Math.round(district(s,id).subscribers*per/100)*100));}
const resistsBillboards=d=>d.satisfaction>=rivalReturnRules.resist&&!['meh','sad'].includes(speedMood(d));
function advanceRivalReturn(n,events,activeNetwork){
 const r=rivalReturnState(n),month=n.month+1,rules=rivalReturnRules;n.rivalReturnNotice=null;
 const a=r.active;
 if(a){
  const rival=rivalReturnRival(n),name=rival?.name??'A rival';
  const placed=a.billboards.length+a.answered.length,cap=rules.maxBillboards[n.mode]??5;
  if(month>a.endMonth||(!a.billboards.length&&placed>=cap)){
   const answered=a.answered.length;r.active=null;
   events.push(a.billboards.length?`🪧 ${name} packed up its billboards.`:`🪧 You answered every billboard. ${name} gave up!`);
   n.rivalReturnNotice={type:'end',count:r.count,rivalId:a.rivalId,answered,standing:a.billboards.length,month};return;
  }
  const pull=(rules.pull[n.mode]??rules.pull.balanced)*(activeYearPlan(n,month)==='neighbors'?.5:1),pullCap=rules.pullCap[n.mode]??rules.pullCap.balanced;
  for(const id of a.billboards){const d=n.districts.find(x=>x.id===id);if(d&&d.status==='active'&&d.competitorBonus<pullCap)d.competitorBonus=Math.min(pullCap,d.competitorBonus+pull);}
  if(placed<cap&&month>a.startMonth){
   const near=new Set([...a.billboards,...a.answered].flatMap(id=>template(id).adjacent));
   const pick=activeNetwork.filter(d=>near.has(d.id)&&!a.billboards.includes(d.id)&&!a.answered.includes(d.id)&&!resistsBillboards(d)).sort((x,y)=>x.satisfaction-y.satisfaction||x.id.localeCompare(y.id))[0];
   if(pick){a.billboards.push(pick.id);events.push(`🪧 ${name} billboards spread to ${template(pick.id).name}.`);n.rivalReturnNotice={type:'spread',count:r.count,rivalId:a.rivalId,districtId:pick.id,month};}
  }
  return;
 }
 if(!(n.rivals??[]).length)return;
 const next=(n.rivals)[r.count%n.rivals.length];
 if(!r.heralded&&month>=r.nextMonth-rules.heraldMonths&&activeNetwork.length>=rules.minNeighborhoods-1){
  r.heralded=true;events.push(`🪧 Rumor: ${next.name} is planning a comeback. Happy neighborhoods keep rivals out!`);n.rivalReturnNotice={type:'herald',count:r.count+1,rivalId:next.id,month};
 }
 if(month>=r.nextMonth&&activeNetwork.length>=rules.minNeighborhoods){
  const target=[...activeNetwork].sort((x,y)=>(resistsBillboards(x)-resistsBillboards(y))||x.satisfaction-y.satisfaction||x.id.localeCompare(y.id))[0];
  r.count++;r.nextMonth=month+rules.spacing;r.heralded=false;
  const second=activeNetwork.filter(d=>d.id!==target.id&&template(target.id).adjacent.includes(d.id)&&!resistsBillboards(d)).sort((x,y)=>x.satisfaction-y.satisfaction||x.id.localeCompare(y.id))[0];
  r.active={rivalId:next.id,startMonth:month,endMonth:month+rules.campaignMonths-1,billboards:second?[target.id,second.id]:[target.id],answered:[]};
  events.push(`🪧 ${next.name} is back! Billboards went up in ${template(target.id).name}${second?` and ${template(second.id).name}`:''}.`);
  n.rivalReturnNotice={type:'start',count:r.count,rivalId:next.id,districtId:target.id,month};
 }
}
export function answerBillboard(s,id){
 const a=s.rivalReturn?.active;if(!a||!a.billboards.includes(id))throw Error('No rival billboard there');
 const cost=billboardAnswerCost(s,id);if(s.cash<cost)throw Error('Not enough cash for a neighbor deal');
 const n=cloneGame(s),r=n.rivalReturn.active,d=district(n,id),name=rivalReturnRival(n)?.name??'the rival';
 n.cash=money(n.cash-cost);d.competitorBonus=clamp(d.competitorBonus-rivalReturnRules.answerRelief,0,.45);d.satisfaction=clamp(d.satisfaction+3,0,100);
 r.billboards=r.billboards.filter(x=>x!==id);r.answered.push(id);
 n.alerts.push(`Neighbor deal in ${template(id).name}: −$${cost.toLocaleString('en-US')}, ${name}'s billboard came down`);
 return n;
}
function advanceSpeedWaves(n,events,activeNetwork){
 const w=n.speedWaves??={count:0,nextMonth:Math.max(speedWaveRules.firstMonth,n.month+speedWaveRules.heraldMonths),heralded:false};
 const month=n.month+1,rise=(speedWaveRules.rise[n.mode]??7)*(activeYearPlan(n,month)==='neighbors'?.67:1);n.speedWaveNotice=null;
 if(!w.heralded&&month>=w.nextMonth-speedWaveRules.heraldMonths&&activeNetwork.length>=speedWaveRules.minNeighborhoods-1){
  const next=speedWaveKind(w.count+1);w.heralded=true;events.push(`📶 Psst! Neighbors are buzzing about ${next.name.replace(' Wave','')}. A Speed Wave is coming soon.`);n.speedWaveNotice={type:'herald',count:w.count+1,kind:next.id,month};
 }
 if(month>=w.nextMonth&&activeNetwork.length>=speedWaveRules.minNeighborhoods){
  w.count++;w.nextMonth=month+speedWaveRules.spacing;w.heralded=false;w.startMonth=month;
  const kind=speedWaveKind(w.count),techs=speedWaveTechs(w.count),hit=[];
  for(const d of activeNetwork){if(!techs.includes(d.technology)||(d.speedShield??0)>=w.count)continue;d.speedWish=Math.max(d.speedWish??0,speedWaveRules.startWish);hit.push(d.id);}
  w.last={count:w.count,kind:kind.id,month,districtIds:hit};
  events.push(`${kind.icon} ${kind.name}! ${hit.length} neighborhood${hit.length===1?'':'s'} want${hit.length===1?'s':''} more speed.`);
  n.speedWaveNotice={type:'wave',count:w.count,kind:kind.id,month,districtIds:hit};
 }
 for(const d of n.districts){
  if(!(d.speedWish>0))continue;
  if(d.status==='upgrading'){d.speedWish=Math.min(d.speedWish,34);continue;}
  if(d.status!=='active'){d.speedWish=0;continue;}
  d.speedWish=clamp(d.speedWish+rise,0,100);
  if(d.speedWish>=67){const pullCap=rivalReturnRules.pullCap[n.mode]??rivalReturnRules.pullCap.balanced;if(d.competitorBonus<pullCap)d.competitorBonus=Math.min(pullCap,d.competitorBonus+(speedWaveRules.rivalPull[n.mode]??.008));}
 }
}

// Year in Review: at each year end the player may pick one focus for the coming 12 months.
export const yearPlans={
 growth:{id:'growth',icon:'🌱',name:'Grow the town',detail:'More neighbors sign up. Flyers cost a little each month.'},
 savings:{id:'savings',icon:'🐷',name:'Save money',detail:'Monthly costs shrink. Sign-ups slow a little.'},
 neighbors:{id:'neighbors',icon:'😊',name:'Happy neighbors',detail:'Fewer customers leave. Rivals and speed wishes bite less.'},
};
export function activeYearPlan(s,month=s.month+1){const p=s.yearPlan;return p&&yearPlans[p.focus]&&month>=p.startMonth&&month<=p.endMonth?p.focus:null;}
export function chooseYearPlan(s,focus){
 if(focus!==null&&!yearPlans[focus]) throw Error('Unknown year plan');
 const n=cloneGame(s);const year=Math.floor(n.month/12);
 n.yearReviewsDone=Math.max(n.yearReviewsDone??0,year);
 n.yearPlan=focus?{focus,year:year+1,startMonth:n.month+1,endMonth:n.month+12}:null;
 n.yearPlanHistory=[...(n.yearPlanHistory??[]),{year:year+1,focus:focus??'none'}].slice(-20);
 return n;
}
export function canScoutAcquisitions(s          )         {
 return totalSubscribers(s)>=acquisitionUnlock.subscribers&&s.cash>=acquisitionUnlock.cash;
}
export function fundOpportunity(s,principal){
 if(!Number.isFinite(principal)||principal<0||Math.round(principal)!==principal)throw Error('Invalid opportunity loan');
 if(!principal)return cloneGame(s);
 if(s.bankrupt||activeLoanCount(s)>=3)throw Error('No loan slot available');
 const n=cloneGame(s);n.cash=money(n.cash+principal);n.loans.push({balance:principal,annualRate:.08,remainingMonths:36});
 n.alerts.push(`Opportunity loan: $${principal.toLocaleString('en-US')} · 8% APR · 36 months`);return n;
}
export function resolveAcquisition(s,bid,borrowed=0){
 const sourceOffer=s.acquisitionOffer;
 if(!sourceOffer||s.bankrupt||s.pendingDecision||s.month>=sourceOffer.expiresMonth)throw Error('No available acquisition offer');
 if(!['full','balanced','aggressive','pass'].includes(bid))throw Error('Invalid acquisition choice');
 const assetBasis=sourceOffer.basePrice??Math.max(0,sourceOffer.askingPrice-(sourceOffer.cashPremium??0));
 const cashPremium=Math.max(0,sourceOffer.cashPremium??0);
 const offer={...sourceOffer,basePrice:assetBasis,cashPremium,askingPrice:money(assetBasis+cashPremium)};
 let n=cloneGame(s);n.acquisitionOffer=null;n.pendingAcquisitionReveal=false;
 if(bid==='pass'){n.alerts.push(`🏢 Passed on ${offer.companyName}`);return {state:n,won:false,message:'You passed on the acquisition. Your cash is preserved for future investments.',cost:0};}
 const fee=acquisitionDueDiligenceFee(offer.askingPrice,bid),price=money(offer.askingPrice*(bid==='full'?1:bid==='balanced'?.85:.7));
 if(!Number.isFinite(borrowed)||borrowed<0||Math.round(borrowed)!==borrowed)throw Error('Invalid loan amount');
 if(s.cash<fee||s.cash+borrowed<fee+price)throw Error(`Need ${money(fee).toLocaleString('en-US')} for the fee and enough cash plus loan funds for this offer`);
 n.cash=money(n.cash-fee);
 const success=bid==='full'||nextRandom(n)<(bid==='balanced'?.65:.30);
 if(!success){n.alerts.push(`🏢 ${offer.companyName} declined your bid. Due diligence fee: $${fee.toLocaleString('en-US')}`);return {state:n,won:false,message:`The seller rejected your offer. The $${fee.toLocaleString('en-US')} due-diligence fee is nonrefundable.`,cost:fee};}
 const districtIds=[...new Set(offer.districtIds??[offer.districtId])];if(!districtIds.length||districtIds.some(id=>district(n,id).status!=='unserved'))throw Error('Acquisition territory is no longer available');
 if(borrowed)n=fundOpportunity(n,borrowed);
 const targets=districtIds.map(id=>district(n,id));
 n.cash=money(n.cash-price);let acquiredSubscribers=0;
 for(const d of targets){const target=offer.targets?.find(x=>x.districtId===d.id)??{capacity:offer.capacity,subscribers:offer.subscribers};d.status='active';d.technology=offer.technology;d.capacity=target.capacity;d.subscribers=target.subscribers;d.satisfaction=offer.quality==='premium'?85:offer.quality==='value'?63:72;d.monthsRemaining=0;acquiredSubscribers+=d.subscribers;}
 const exposure=offer.quality==='value'?.55:offer.quality==='premium'?.10:.25;
 const troubled=nextRandom(n)<exposure;
 let surprise='';
 if(troubled){let lost=0;const liability=Math.round(offer.basePrice*(.05+nextRandom(n)*.15)/1000)*1000,totalReplacement=targets.reduce((sum,d)=>sum+projectCost(n,d.id,offer.technology),0);for(const d of targets){const atRisk=Math.floor(d.subscribers*(.12+nextRandom(n)*.18));d.subscribers-=atRisk;lost+=atRisk;d.satisfaction=Math.min(d.satisfaction,53);const share=totalReplacement?projectCost(n,d.id,offer.technology)/totalReplacement:1/targets.length,repair=Math.max(1000,Math.round(liability*share/1000)*1000);d.deferredRepair={cost:repair,title:'Inherited network maintenance',monthsDeferred:0};d.outageMonths=1;}surprise=` Due diligence uncovered ${money(liability)} in inherited repair exposure and ${lost.toLocaleString('en-US')} at-risk customers were lost across the portfolio.`;}
 for(const rival of n.rivals??[])rival.projects=rival.projects.filter(p=>!districtIds.includes(p.districtId));
 n.acquisitions=(n.acquisitions??0)+1;n.acquisitionRecords??=[];n.acquisitionRecords.push({districtId:offer.districtId,districtIds,companyName:offer.companyName,acquiredMonth:n.month,purchasePrice:money(price+fee),initialSubscribers:acquiredSubscribers});n.reputation=clamp(n.reputation+2,0,100);
 const places=districtIds.map(id=>template(id).name),placeSummary=places.length<=2?places.join(' and '):`${places.length} districts across ${new Set(districtIds.map(id=>regionIndex(n,id))).size} regions`;
 n.alerts.push(`🏢 Acquired ${offer.companyName}: ${districtIds.length} districts, ${acquiredSubscribers.toLocaleString('en-US')} subscribers for $${price.toLocaleString('en-US')}${fee?` plus $${fee.toLocaleString('en-US')} due diligence`:''}`);
 return {state:n,won:true,message:`${offer.companyName} has joined your company! You now control ${districtIds.length} ${offer.technology} network district${districtIds.length===1?'':'s'} and ${acquiredSubscribers.toLocaleString('en-US')} subscribers across ${placeSummary}.${surprise}`,cost:price+fee};
}
// Attempts are charged at launch. Abandoning a round or letting the real-time clock expire consumes the cooldown.
export function startArcadeAttempt(s          ,kind              )           {
  if(!arcadeEligible(s,kind))throw Error('Challenge is locked or cooling down');
  if(s.arcadeActive)throw Error('Finish or abandon the current challenge first');
  const stake=kind==='chance'?2000:0;if(s.cash<stake)throw Error('Need $2,000 to roll the dice');
  const n=cloneGame(s);n.challengeLastPlayed??={};n.challengeLastPlayed[kind]=n.month;
  n.arcadeActive={kind,month:n.month,tier:arcadeTier(n.month)};n.cash=money(n.cash-stake);return n;
}
export function finishArcadeAttempt(s          ,kind              ,won        ,prize=0)           {
  if(!s.arcadeActive||s.arcadeActive.kind!==kind||s.arcadeActive.month!==s.month)throw Error('No active arcade round');
  const n=cloneGame(s),tier=n.arcadeActive.tier;n.arcadeActive=undefined;
  if(won){
    if(kind==='circuit')n.shop.wrenches+=tier>=3?2:1;
    if(kind==='strategy'){n.shop.marketingMonths+=tier>=3?3:2;n.reputation=clamp(n.reputation+2,0,100);}
    if(kind==='chance'){if(!Number.isInteger(prize)||prize<0||prize>10000)throw Error('Invalid prize');n.cash=money(n.cash+prize);n.challengeProceedsPending=(n.challengeProceedsPending??0)+prize;}
  }
  n.alerts.push(`🎮 ${kind==='circuit'?'Pipe Works':kind==='strategy'?'Signal Match':'Investor’s Gamble'} ${won?'won':'ended'} (tier ${tier})`);
  return n;
}
export function completeChallenge(s          ,kind              ,outcome       )           {
  if(s.bankrupt||s.pendingDecision)throw Error('Resolve the current game event first');
  if(!['circuit','strategy','chance'].includes(kind))throw Error('Unknown challenge');
  const last=s.challengeLastPlayed?.[kind];if(last!==undefined&&s.month-last<arcadeCooldown)throw Error('Challenge is on cooldown');
  if(!Number.isInteger(outcome)||kind==='circuit'&&outcome!==1||kind==='strategy'&&(outcome<0||outcome>3)||kind==='chance'&&![0,4000,10000].includes(outcome))throw Error('Invalid challenge result');
  if(kind==='chance'&&s.cash<2000)throw Error('Need $2,000 for the entry stake');
  const n=cloneGame(s);n.challengeLastPlayed??={};n.challengeLastPlayed[kind]=n.month;
  if(kind==='circuit'){n.shop.wrenches++;n.alerts.push('🎮 Connected the network: earned 1 build wrench');}
  else if(kind==='strategy'){if(outcome>=2){n.shop.marketingMonths+=2;n.reputation=clamp(n.reputation+1,0,100);}n.alerts.push(`🎮 Market defense: ${outcome}/3 correct decisions`);}
  else {n.cash=money(n.cash-2000+outcome);n.challengeProceedsPending=(n.challengeProceedsPending??0)+outcome;n.alerts.push(`🎮 Investor's Gamble: $${outcome} payout on a $2,000 stake`);}
  return n;
}
export function buyShopItem(s          ,item         )           {
  if(s.bankrupt||!(item in shopPrices))throw Error('Item unavailable');const cost=shopPrices[item];if(s.cash<cost)throw Error('Not enough cash for this pack');
  if((item==='tropical'||item==='mountain')&&s.shop.unlockedThemes.includes(item))throw Error('Theme already unlocked');
  const n=cloneGame(s);n.cash=money(n.cash-cost);
  if(item==='tropical'||item==='mountain'){n.shop.unlockedThemes.push(item);n.shop.theme=item;}
  else if(item==='wrenches')n.shop.wrenches+=2;
  else if(item==='repairKit')n.shop.repairKits++;
  else if(item==='creditBoost')n.shop.creditBoosters++;
  else if(item==='marketing')n.shop.marketingMonths+=3;
  n.alerts.push(`Tycoon Shop: purchased ${item} for $${cost.toLocaleString('en-US')}`);return n;
}
// Garage: the truck on the road. Cosmetic; prices climb with each one and the bigger ones wait for more customers.
export const vehicleCatalog=[{id:'bucket',price:0,customers:0},{id:'pickup',price:25000,customers:0},{id:'van',price:60000,customers:1000},{id:'rig',price:120000,customers:2500},{id:'ev',price:200000,customers:5000},{id:'bus',price:350000,customers:8000}];
export function totalCustomers(s){return s.districts.reduce((n,d)=>n+(d.status==='active'||d.status==='upgrading'?d.subscribers:0),0);}
export function buyVehicle(s,id){
  const v=vehicleCatalog.find(x=>x.id===id);if(!v||s.bankrupt)throw Error('Vehicle unavailable');const owned=s.shop.vehicles??['bucket'];if(owned.includes(id))throw Error('Already in your garage');
  if(totalCustomers(s)<v.customers)throw Error(`Reach ${v.customers.toLocaleString('en-US')} customers to unlock this one`);if(s.cash<v.price)throw Error('Not enough cash for this vehicle');
  const n=cloneGame(s);n.cash=money(n.cash-v.price);n.shop.vehicles=[...owned,id];n.shop.vehicle=id;n.alerts.push(`Garage: bought a new vehicle for $${v.price.toLocaleString('en-US')}`);return n;
}
export function driveVehicle(s,id){if(!(s.shop.vehicles??['bucket']).includes(id))throw Error('Not in your garage yet');const n=cloneGame(s);n.shop.vehicle=id;return n;}
export function selectTheme(s          ,theme          )           {if(!s.shop.unlockedThemes.includes(theme))throw Error('Theme not unlocked');const n=cloneGame(s);n.shop.theme=theme;return n;}
export function useWrench(s          ,id       )           {const old=district(s,id);if(s.shop.wrenches<=0||s.bankrupt)throw Error('No wrenches available');if(!['building','upgrading'].includes(old.status)||old.monthsRemaining<=1)throw Error('No eligible project to accelerate');if((old.wrenchesUsed??0)>=2)throw Error('Maximum two wrenches per project');const n=cloneGame(s),d=district(n,id);n.shop.wrenches--;d.monthsRemaining--;d.wrenchesUsed=(d.wrenchesUsed??0)+1;n.alerts.push(`🔧 Used a wrench in ${template(id).name}: construction accelerated by 1 month`);return n;}
export function useRepairKit(s          ,id       )           {const old=district(s,id);if(s.bankrupt||!old.deferredRepair||s.shop.repairKits<=0)throw Error('Repair kit not available');const cost=repairRecoveryCost(s,Math.round(old.deferredRepair.cost*.5/100)*100);if(s.cash<cost)throw Error('Not enough cash for kit-assisted repair');const n=cloneGame(s),d=district(n,id);n.shop.repairKits--;n.cash=money(n.cash-cost);d.deferredRepair=null;d.outageMonths=0;d.satisfaction=clamp(d.satisfaction+12,0,100);n.reputation=clamp(n.reputation+4,0,100);n.alerts.push(`⚙ Rapid Response Kit restored ${template(id).name}: −$${cost.toLocaleString('en-US')}`);return n;}
// Journey (Phase 4): a wrench pays half of a repair bill, like a repair kit.
export function wrenchRepairCost(s,id){const d=district(s,id);if(!d.deferredRepair)throw Error('Nothing to repair');return repairRecoveryCost(s,Math.round(d.deferredRepair.cost*.5/100)*100);}
export function wrenchRepair(s,id){if(!(s.shop.wrenches>0))throw Error('No wrenches available');const n=useRepairKit({...s,shop:{...s.shop,repairKits:1}},id);n.shop.repairKits=s.shop.repairKits;n.shop.wrenches=s.shop.wrenches-1;n.alerts[n.alerts.length-1]=`🔧 A wrench halved the repair in ${template(id).name}`;return n;}
export const regionSize=12;


export const regionPersonalities                    =[
 {key:'boom',icon:'🏘️',name:'Growing Families',description:'New households are moving in quickly, but customers change plans more often.',tip:'Growth is strong; protect retention with good service.',growthFactor:1.16,churnFactor:1.08,marketPenalty:0,revenueFactor:1},
 {key:'value',icon:'🛒',name:'Value-Minded',description:'Residents compare bills closely. Affordable plans win loyalty; premium plans face resistance.',tip:'Value pricing attracts customers; premium pricing slows signups.',growthFactor:1,churnFactor:1,marketPenalty:0,revenueFactor:1},
 {key:'affluent',icon:'✨',name:'Upscale Enclave',description:'Residents favor premium service and are less interested in low-priced plans.',tip:'Premium pricing resonates here, provided you keep quality high.',growthFactor:1,churnFactor:1,marketPenalty:0,revenueFactor:1},
 {key:'competitive',icon:'⚔️',name:'Rival Heartland',description:'Established providers own more of the market, but a sharp value offer can break through.',tip:'Defensive strategy and value plans can help win share.',growthFactor:1.07,churnFactor:1.04,marketPenalty:.065,revenueFactor:1},
 {key:'community',icon:'🌳',name:'Community-Oriented',description:'Residents reward trusted, responsive operators and react poorly to premium prices.',tip:'Customer care and fair pricing support loyalty.',growthFactor:1,churnFactor:.94,marketPenalty:0,revenueFactor:1},
 {key:'industry',icon:'🏢',name:'Business District',description:'Commercial connections command a premium, but household adoption moves more slowly.',tip:'Strong revenue potential in business neighborhoods.',growthFactor:.94,churnFactor:1,marketPenalty:0,revenueFactor:1.1},
];
// Fixed construction seed preserves a region's character as the simulation RNG advances.
// The coprime step distributes all six types before repeating across successive regions.
export function regionPersonality(s          ,region       )                   {
 const seed=(s.constructionSeed??s.seed)>>>0;
 const offset=((Math.imul(seed^0x62ac9eb3,2654435761)>>>0)%regionPersonalities.length);
 return regionPersonalities[(offset+region*5)%regionPersonalities.length];
}
export function regionalDemandFactor(s          ,region       ,tier          )        {
 const key=regionPersonality(s,region).key;
 if(key==='value')return tier==='value'?1.17:tier==='premium'?.76:1;
 if(key==='affluent')return tier==='premium'?1.17:tier==='value'?.89:1;
 if(key==='competitive')return tier==='value'?1.12:1;
 if(key==='community')return tier==='premium'?.9:1;
 return 1;
}

export const regionStrategyCosts                              ={balanced:0,growth:900,service:700,efficiency:0,defense:800};
export const regionManagerSalary=1800;
export const regionManagerOnboarding=6000;
export const regionalMaintenanceSetupBase=22000;
export const regionalMaintenanceSetupPerDistrict=3000;
export const regionalMaintenanceMonthlyBase=3500;
export const regionalMaintenanceMonthlyPerDistrict=850;
export const regionalMaintenanceProtection=.45;
export const regionTrendMonths=24;
export function recordRegionalPerformance(s          )      {
 const mult=modes[s.mode].operatingMultiplier,regions                    =[];
 for(let region=0;region<Math.ceil(s.districts.length/regionSize);region++){
  const active=s.districts.slice(region*regionSize,(region+1)*regionSize).filter(d=>(d.status==='active'||d.status==='upgrading')&&d.technology);
  if(!active.length)continue;
  const subscribers=active.reduce((sum,d)=>sum+d.subscribers,0);
  const satisfaction=subscribers?Math.round(active.reduce((sum,d)=>sum+d.satisfaction*d.subscribers,0)/subscribers*10)/10:null;
  const personality=regionPersonality(s,region);
  const revenue=money(active.reduce((sum,d)=>{const p=prices[effectivePrice(s,d.id)],t=template(d.id);return sum+d.subscribers*(t.type==='business'?p.business*personality.revenueFactor:p.residential)*(s.downturnMonths?.93:1)+(d.contractMonths&&d.contractRevenue?d.contractRevenue:0);},0));
  const scenario=campaignScenarios[s.scenario??'classic'];
  const maintenance=active.reduce((sum,d)=>{const p=prices[effectivePrice(s,d.id)],t=template(d.id),income=d.subscribers*(t.type==='business'?p.business*regionPersonality(s,region).revenueFactor:p.residential)*(s.downturnMonths?.93:1);return sum+(technologies[d.technology ].maintenance*mult*(regionStrategy(s,region)==='efficiency'?.9:1)+income*districtUpkeepRate(d)*mult)*scenario.operatingFactor;},0);
  const directCosts=maintenance+regionStrategyCosts[regionStrategy(s,region)]*mult+(s.regionManagers?.[region]?regionManagerSalary*mult:0)+regionalMaintenanceCrewMonthlyCost(s,region);
  regions.push({region,subscribers,revenue,satisfaction,contribution:money(revenue-directCosts)});
 }
 s.regionHistory??=[];s.regionHistory.push({month:s.month,regions});s.regionHistory=s.regionHistory.slice(-regionTrendMonths);
}
function validRegion(s          ,region       )         {return Number.isInteger(region)&&region>=0&&region<Math.ceil(s.districts.length/regionSize);}
export function regionIndex(s          ,id       )        {const index=s.districts.findIndex(d=>d.id===id);if(index<0)throw Error('Unknown district');return Math.floor(index/regionSize);}
export function effectivePrice(s          ,id       )           {return s.regionPrices?.[regionIndex(s,id)]??s.priceTier;}
export function regionStrategy(s          ,region       )                {return s.regionStrategies?.[region]??'balanced';}
export function regionMaintenanceCrewCount(s          )        {return Object.values(s.regionMaintenanceCrews??{}).filter(Boolean).length;}
export function regionMaintenanceCrewActiveDistricts(s          ,region       )        {
 if(!validRegion(s,region))return 0;
 return s.districts.slice(region*regionSize,(region+1)*regionSize).filter(d=>(d.status==='active'||d.status==='upgrading')&&Boolean(d.technology)).length;
}
export function regionalMaintenanceSetupCost(s          ,region       )        {
 if(!validRegion(s,region))throw Error('Unknown region');
 return money(regionalMaintenanceSetupBase+regionMaintenanceCrewActiveDistricts(s,region)*regionalMaintenanceSetupPerDistrict);
}
export function regionalMaintenanceCrewMonthlyCost(s          ,region       )        {
 if(!s.regionMaintenanceCrews?.[region])return 0;
 return regionalMaintenanceCrewMonthlyQuote(s,region);
}
export function regionalMaintenanceCrewMonthlyQuote(s          ,region       )        {
 if(!validRegion(s,region))throw Error('Unknown region');
 return money((regionalMaintenanceMonthlyBase+regionMaintenanceCrewActiveDistricts(s,region)*regionalMaintenanceMonthlyPerDistrict)*modes[s.mode].operatingMultiplier);
}
export function regionalMaintenanceCoverageShare(s          )        {
 const active=s.districts.filter(d=>(d.status==='active'||d.status==='upgrading')&&Boolean(d.technology));
 return active.length?active.filter(d=>Boolean(s.regionMaintenanceCrews?.[Math.floor(s.districts.indexOf(d)/regionSize)])).length/active.length:0;
}
export function regionalRoutineRepairChance(s          )        {return (s.mode==='balanced'?.22:.16)*(1-regionalMaintenanceProtection*regionalMaintenanceCoverageShare(s));}
export function regionalRoutineRepairInterval(s          )        {return 11+Math.round(4*regionalMaintenanceCoverageShare(s));}
export function setRegionalMaintenanceCrew(s          ,region       ,deployed        )           {
 if(!validRegion(s,region))throw Error('Unknown region');
 if(s.bankrupt)throw Error('Cannot assign maintenance coverage while the company is bankrupt');
 const existing=Boolean(s.regionMaintenanceCrews?.[region]);
 if(existing===deployed)throw Error(deployed?'This region already has a service crew':'This region has no service crew');
 if(deployed){
  if(!staffingAgencyUnlocked(s))throw Error('Maintenance crews unlock after your company reaches 3 active regions');
  if(!(s.mapDiscoveries??[]).includes('staffing-agency'))throw Error('Find the Staffing Agency on the map before assigning a regional crew');
  if(!regionMaintenanceCrewActiveDistricts(s,region))throw Error('Connect a network in this region before assigning a service crew');
  const cost=regionalMaintenanceSetupCost(s,region);if(s.cash<cost)throw Error(`Need ${money(cost)} to deploy this region’s service crew`);
 }
 const n=cloneGame(s);n.regionMaintenanceCrews??={};
 if(deployed){const cost=regionalMaintenanceSetupCost(s,region);n.cash=money(n.cash-cost);n.regionMaintenanceCrews[region]=true;n.alerts.push(`Deployed Region ${region+1} service crew · ${money(-cost)} setup · ${money(regionalMaintenanceCrewMonthlyCost(n,region))}/mo`);}
 else{delete n.regionMaintenanceCrews[region];n.alerts.push(`Region ${region+1} service crew reassigned · monthly payroll removed`);}
 return n;
}
export function setRegionStrategy(s          ,region       ,strategy               )           {
 if(!validRegion(s,region))throw Error('Unknown region');
 if(!Object.hasOwn(regionStrategyCosts,strategy))throw Error('Unknown regional strategy');
 if(s.bankrupt)throw Error('Game over');
 const n=cloneGame(s);n.regionStrategies??={};if(strategy==='balanced')delete n.regionStrategies[region];else n.regionStrategies[region]=strategy;
 return n;
}
export function setRegionManager(s          ,region       ,hireManager        )           {
 if(!validRegion(s,region))throw Error('Unknown region');
 if(s.bankrupt)throw Error('Game over');
 const existing=Boolean(s.regionManagers?.[region]);if(existing===hireManager)throw Error(hireManager?'Region already has a manager':'No manager assigned');
 if(hireManager&&s.cash<regionManagerOnboarding)throw Error('Need $6,000 to appoint a regional manager');
 const n=cloneGame(s);n.regionManagers??={};
 if(hireManager){n.cash=money(n.cash-regionManagerOnboarding);n.regionManagers[region]=true;n.alerts.push(`Appointed Region ${region+1} manager for $6,000 · $1,800 monthly salary`);}
 else{delete n.regionManagers[region];n.alerts.push(`Region ${region+1} manager released · monthly salary removed`);}
 return n;
}
export function setRegionalPrice(s          ,region       ,priceTier          )           {
 if(!validRegion(s,region))throw Error('Unknown region');
 if(!Object.hasOwn(prices,priceTier))throw Error('Invalid regional price');
 if(s.bankrupt)throw Error('Game over');
 const n=cloneGame(s);n.regionPrices??={};n.regionPrices[region]=priceTier;return n;
}
export function setPrice(s          ,priceTier          )           { if(!Object.hasOwn(prices,priceTier)) throw Error('Invalid price'); const n=cloneGame(s); if(n.bankrupt) throw Error('Game over'); n.priceTier=priceTier;n.regionPrices={};return n; }
export function projectCost(s          ,id       ,technology           )        { return money(template(id).buildCost*technologies[technology].buildMultiplier*modes[s.mode].buildMultiplier*(rockDig(s,id,technology)?1.5:1)); }
const constructionKey=(id       ,conversion        )=>`${id}:${conversion?'conversion':'build'}`;
export const cardImpact                                ={leaf:-3,ridge:1.5,permit:2,water:7};
// The 6×5 deck is random per company and district, but stable across time and saves.
export function constructionCards(s          ,id       ,conversion=false)                    {
  template(id);let seed=(s.constructionSeed??s.seed)>>>0;
  for(const char of id)seed=(Math.imul(seed^char.charCodeAt(0),16777619))>>>0;
  seed^=conversion?0x5a91e47b:0x24b16c8d;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const cards                        =[...Array(6).fill('leaf'),...Array(3).fill('ridge'),...Array(2).fill('permit'),'water'];
  for(let i=cards.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}return cards;
}
export function constructionFlips(s          ,id       ,conversion=false)          {return [...(s.constructionDraws?.[constructionKey(id,conversion)]??[])];}
export function revealConstructionCard(s          ,id       ,conversion        ,index       )           {
  if(s.bankrupt||s.pendingDecision)throw Error('Resolve the current event first');
  const d=district(s,id),eligible=conversion?d.status==='active'&&d.technology!=='fiber':canBuild(s,id);
  if(!eligible)throw Error('Construction is unavailable in this district');
  if(!Number.isInteger(index)||index<0||index>=12)throw Error('Invalid card');
  const drawn=constructionFlips(s,id,conversion);
  if(drawn.length>=5)throw Error('All five flips have been used');
  if(drawn.includes(index))throw Error('Card already revealed');
  const n=cloneGame(s);n.constructionDraws??={};n.constructionDraws[constructionKey(id,conversion)]=[...drawn,index];return n;
}
export function quoteConstruction(s          ,id       ,technology           ,conversion        ,plan                  )                   {
  if(!technologies[technology])throw Error('Invalid network technology');
  const baseCost=money(projectCost(s,id,technology)*(conversion?.7:1)),baselineMonths=conversion?6:technologies[technology].duration;
  const crewProject=s.discoveryProjectVariants?.fasterCrews,crewSavings=(s.completedDiscoveryProjects??[]).includes('fasterCrews')&&(crewProject!=='pilot'||!conversion)?1:0;
  const months=Math.max(1,baselineMonths+(s.laborDelayBuilds?2:0)-Math.min(3,specialistHeadcount(s,'construction'))-crewSavings);
  const permitDiscount=!conversion&&s.constructionPermitCredits?5000:0;
  // Bootstrap: the first network build is 25% cheaper so a careful company can afford Classic Coax.
  const firstBuildFactor=!conversion&&s.scenario==='bootstrap'&&s.districts.every(d=>d.status==='unserved')?.75:1;
  if(!plan){const cost=Math.max(0,money(baseCost*firstBuildFactor)-permitDiscount);return {cost,months,adjustment:cost-baseCost,baseCost,baselineMonths,percentAdjustment:0,cardsFlipped:0};}
  if(plan.useFlips!==true)throw Error('Invalid construction plan');
  const revealed=constructionFlips(s,id,conversion);
  if(!revealed.length)throw Error('Flip at least one card before approving');
  const deck=constructionCards(s,id,conversion),percentAdjustment=clamp(revealed.reduce((sum,i)=>sum+cardImpact[deck[i]],0),-15,20);
  const cost=Math.max(0,money(Math.round(baseCost*firstBuildFactor*(1+percentAdjustment/100)/100)*100)-permitDiscount);
  return {cost,months,adjustment:money(cost-baseCost),baseCost,baselineMonths,percentAdjustment,cardsFlipped:revealed.length};
}
export function canBuild(s          ,id       )         {
  if(s.bankrupt || district(s,id).status!=='unserved') return false;
  // A region pack's first neighborhood sits by its new depot, so it can be built as soon as the region opens.
  return ['north','center'].includes(id) || template(id).adjacent.some(a=>['active','upgrading'].includes(district(s,a).status)) || (s.districts.findIndex(d=>d.id===id)%regionSize===0&&Boolean(packOf(s,id)));
}
export function build(s          ,id       ,technology           ,plan                  )           {
  if(!technologies[technology]) throw Error('Invalid technology');
  if(!canBuild(s,id)) throw Error('District unavailable: connect an adjacent district first');
  if(!plan&&constructionFlips(s,id,false).length)throw Error('Card flips already committed; approve the card estimate');
  const quote=quoteConstruction(s,id,technology,false,plan),cost=quote.cost; if(s.cash<cost) throw Error('Insufficient cash');
  const n=cloneGame(s),d=district(n,id),t=template(id);
  n.cash=money(n.cash-cost);if(n.constructionPermitCredits)n.constructionPermitCredits--; d.status='building'; d.technology=technology; d.monthsRemaining=quote.months;if(n.laborDelayBuilds)n.laborDelayBuilds--;d.wrenchesUsed=0;
  // Starting a player build supersedes any outstanding offer to buy this same territory.
  if((n.acquisitionOffer?.districtIds??[n.acquisitionOffer?.districtId]).includes(id)){n.alerts.push(`Acquisition offer withdrawn in ${t.name}: your own construction is underway`);n.acquisitionOffer=null;n.pendingAcquisitionReveal=false;}
  d.capacity=Math.max(1,Math.floor(t.premises*technologies[technology].capacityRatio));
  // Construction is paid at authorization, never again on activation.
  n.alerts.push(`Authorized ${technologies[technology].name} in ${t.name}: $${cost.toLocaleString('en-US',{maximumFractionDigits:0})}, ${quote.months} months${plan?' (card-flip estimate)':''}`);
  return n;
}
export function upgrade(s          ,id       )           {
  const old=district(s,id); if(s.bankrupt || old.status!=='active' || !old.technology) throw Error('District not active');
  const t=template(id); if(old.capacity>=t.premises) throw Error('Already at maximum capacity');
  const cost=money(projectCost(s,id,old.technology)*0.45); if(s.cash<cost) throw Error('Insufficient cash');
  const n=cloneGame(s),d=district(n,id); n.cash=money(n.cash-cost);
  d.capacity=Math.min(t.premises,d.capacity+Math.max(10,Math.ceil(t.premises*.3)));
  n.alerts.push(`Upgraded ${t.name} capacity for $${cost.toLocaleString('en-US',{maximumFractionDigits:0})}`); return n;
}
export function upgradeTechnology(s          ,id       ,plan                  )           {
  const old=district(s,id); if(s.bankrupt||old.status!=='active'||old.technology==='fiber'||!old.technology) throw Error('Only active coax or wireless can be converted');
  if(!plan&&constructionFlips(s,id,true).length)throw Error('Card flips already committed; approve the card estimate');
  const quote=quoteConstruction(s,id,'fiber',true,plan),cost=quote.cost;if(s.cash<cost)throw Error('Not enough cash for fiber conversion');
  const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-cost);d.status='upgrading';d.upgradeTarget='fiber';d.monthsRemaining=quote.months;if(n.laborDelayBuilds)n.laborDelayBuilds--;d.wrenchesUsed=0;n.alerts.push(`Started ${d.monthsRemaining}-month Fast Fiber conversion in ${template(id).name}: $${cost.toLocaleString('en-US',{maximumFractionDigits:0})}${plan?' (card-flip estimate)':''}`);return n;
}
export function hire(s          )           {
  if(s.bankrupt||s.cash<3000)throw Error('Need $3,000 cash for onboarding');if((s.lateGameRisk?.poachingRecoveryMonths??0)>0&&!poachingHiringWindowOpen(s))throw Error(`Emergency recruiting opens every six months. The next hiring window opens in ${monthsUntilPoachingHiringWindow(s)} months.`);if((s.lateGameRisk?.poachingRecoveryMonths??0)>0&&(s.lateGameRisk?.poachingHiresThisMonth??0)>=(s.lateGameRisk?.poachingHireCap??0))throw Error(`The ${s.lateGameRisk?.poachingHireCap??0}-engineer emergency limit for this six-month hiring window has been reached`);const n=cloneGame(s);n.cash=money(n.cash-3000);n.staff++;if((n.lateGameRisk?.poachingRecoveryMonths??0)>0)n.lateGameRisk .poachingHiresThisMonth++;n.alerts.push(`Hired field engineer #${n.staff} · $3,000 onboarding`);return n;
}
export function releaseFieldEngineer(s          )           {
  if(s.bankrupt||s.staff<=staffNeeded(s))throw Error('Keep enough engineers to cover the current workload');
  const n=cloneGame(s);n.staff--;n.alerts.push(`Released one field engineer · ${n.staff} remain`);return n;
}
export function staffNeeded(s          )        {return Math.max(1,Math.ceil(s.districts.filter(d=>d.status==='active'||d.status==='upgrading').length/3+s.districts.reduce((sum,d)=>sum+d.subscribers,0)/300));}
export function poachingHiringWindowOpen(s          )         {const risk=s.lateGameRisk;if(!risk?.poachingRecoveryMonths)return true;const elapsed=risk.poachingRecoveryElapsedMonths??0;return elapsed>0&&elapsed%6===0;}
export function monthsUntilPoachingHiringWindow(s          )        {const elapsed=s.lateGameRisk?.poachingRecoveryElapsedMonths??0;return 6-(elapsed%6);}
function prepareRecruitmentOffer(s          )      {
 if(s.bankrupt||s.pendingDecision||s.pendingRecruitmentOffer||specialistHeadcount(s,'recruiter')<1||!recruiterUnlocked(s)||!staffingAgencyUnlocked(s)||!(s.mapDiscoveries??[]).includes('staffing-agency'))return;
 const gap=Math.max(0,staffNeeded(s)-s.staff);if(!gap)return;
 if(Number.isInteger(s.recruiterLastInteractionMonth)&&s.month-(s.recruiterLastInteractionMonth          )<6)return;
 if(s.recruiterDeclinedNeed!==undefined&&s.recruiterDeclinedNeed!==null){if(staffNeeded(s)<=s.recruiterDeclinedNeed)return;s.recruiterDeclinedNeed=null;}
 const risk=s.lateGameRisk,restricted=(risk?.poachingRecoveryMonths??0)>0;
 if(restricted){
  if(!poachingHiringWindowOpen(s))return;
  const window=Math.floor((risk?.poachingRecoveryElapsedMonths??0)/6);
  if(window===(risk?.poachingLastRecruiterOfferWindow??0))return;
 }
 const capacity=restricted?Math.max(0,(risk?.poachingHireCap??0)-(risk?.poachingHiresThisMonth??0)):gap;
 const count=Math.min(gap,capacity,Math.floor(s.cash/3000));if(count<1)return;
 s.pendingRecruitmentOffer={month:s.month,count};
}
export function resolveRecruitmentOffer(s          ,approve        ,requestedCount        )                                                                  {
 const offer=s.pendingRecruitmentOffer;if(!offer)throw Error('No recruiter proposal is awaiting a decision');
 const gap=Math.max(0,staffNeeded(s)-s.staff),n=cloneGame(s);n.pendingRecruitmentOffer=null;n.recruiterLastInteractionMonth=s.month;
 const risk=n.lateGameRisk??(n.lateGameRisk={lastCrisisMonth:-100,sequence:0,firstCrisisWarningIssued:false,malwareRecoveryMonths:0,poachingRecoveryMonths:0,poachingHireCap:0,poachingHiresThisMonth:0,poachingRecoveryElapsedMonths:0,poachingLastRecruiterOfferWindow:0,retentionPremiumMonthly:0,retentionPremiumMonths:0});
 if((risk.poachingRecoveryMonths??0)>0)risk.poachingLastRecruiterOfferWindow=Math.floor((risk.poachingRecoveryElapsedMonths??0)/6);
 if(!approve){n.recruiterDeclinedNeed=staffNeeded(n);n.alerts.push(`Recruiter proposal declined: ${gap} network engineer${gap===1?'':'s'} remain below recommended staffing`);return {state:n,hired:0,gap,offer};}
 n.recruiterDeclinedNeed=null;
 if(n.specialists?.recruiter!==1)throw Error('The recruiter is no longer employed');
 if((risk.poachingRecoveryMonths??0)>0&&!poachingHiringWindowOpen(n))throw Error(`Emergency recruiting opens every six months. The next hiring window opens in ${monthsUntilPoachingHiringWindow(n)} months.`);
 const limit=(risk.poachingRecoveryMonths??0)>0?Math.max(0,risk.poachingHireCap-risk.poachingHiresThisMonth):gap;
 const affordable=Math.floor(n.cash/3000),requested=Number.isInteger(requestedCount)?Math.max(1,Math.min(offer.count,requestedCount          )):offer.count,count=Math.min(requested,gap,limit,affordable);
 if(count<1)throw Error('There is not enough cash or emergency hiring capacity to approve this proposal');
 for(let i=0;i<count;i++){
  if((risk.poachingRecoveryMonths??0)>0&&risk.poachingHiresThisMonth>=risk.poachingHireCap)break;
  n.cash=money(n.cash-3000);n.staff++;
  if((risk.poachingRecoveryMonths??0)>0)risk.poachingHiresThisMonth++;
 }
 n.alerts.push(`Recruiter hired ${n.staff-s.staff} network engineer${n.staff-s.staff===1?'':'s'} · recommended coverage restored where affordable`);
 return {state:n,hired:n.staff-s.staff,gap,offer};
}
function prepareInfrastructureUpgradeOffer(s          )      {
 if(s.bankrupt||s.pendingDecision||s.pendingRecruitmentOffer||s.pendingInfrastructureUpgradeOffer||specialistHeadcount(s,'infrastructureEngineer')<1||!staffingAgencyUnlocked(s)||!(s.mapDiscoveries??[]).includes('staffing-agency'))return;
 const districtIds=infrastructureUpgradeCandidates(s).filter(id=>networkRefreshCost(s,id)<=s.cash);if(!districtIds.length)return;
 if(Number.isInteger(s.infrastructureEngineerLastInteractionMonth)&&s.month-(s.infrastructureEngineerLastInteractionMonth          )<6)return;
 if(Number.isInteger(s.infrastructureEngineerDeclinedCount)&&districtIds.length<=(s.infrastructureEngineerDeclinedCount          ))return;
 s.infrastructureEngineerDeclinedCount=null;s.pendingInfrastructureUpgradeOffer={month:s.month,districtIds};
}
export function resolveInfrastructureUpgradeOffer(s          ,selectedDistrictIds              )                                                                                  {
 const offer=s.pendingInfrastructureUpgradeOffer;if(!offer)throw Error('No infrastructure upgrade proposal is awaiting a decision');
 const eligible=infrastructureUpgradeCandidates(s).filter(id=>offer.districtIds.includes(id)),n=cloneGame(s);n.pendingInfrastructureUpgradeOffer=null;n.infrastructureEngineerLastInteractionMonth=s.month;
 if(selectedDistrictIds===null){n.infrastructureEngineerDeclinedCount=eligible.length;n.alerts.push(`Infrastructure proposal deferred: ${eligible.length} network${eligible.length===1?'':'s'} remain ready for refresh`);return {state:n,upgraded:[],cost:0,offer};}
 const selected=[...new Set(selectedDistrictIds)];if(!selected.length||selected.some(id=>!eligible.includes(id)))throw Error('Choose one or more networks from the current upgrade proposal');
 const cost=selected.reduce((sum,id)=>sum+networkRefreshCost(s,id),0);if(n.cash<cost)throw Error(`Need ${money(cost)} to refresh the selected networks`);
 let next=n;for(const id of selected)next=refreshDistrictNetwork(next,id);next.pendingInfrastructureUpgradeOffer=null;next.infrastructureEngineerDeclinedCount=null;next.infrastructureEngineerLastInteractionMonth=s.month;next.alerts.push(`Infrastructure engineer refreshed ${selected.length} network${selected.length===1?'':'s'} for ${money(cost)}`);
 return {state:next,upgraded:selected,cost,offer};
}
export function activeRegionCount(s          )        {
  const active=s.districts.map((d,index)=>({d,index})).filter(({d})=>d.status==='active'||d.status==='upgrading');
  return new Set(active.map(({index})=>Math.floor(index/12))).size;
}
export function staffingAgencyUnlocked(s          )         {return activeRegionCount(s)>=3;}
export function recruiterUnlocked(s          )         {return activeRegionCount(s)>=4;}
export function infrastructureEngineerUnlocked(s          )         {return activeRegionCount(s)>=3;}
export function discoveryCenterUnlocked(s          )         {return activeRegionCount(s)>=5;}
export function readyCrewCenterUnlocked(s          )         {return activeRegionCount(s)>=6;}
export function discoveryProjectCost(s          ,kind                     ,tier                     ='standard')        {
 const project=discoveryProjects[kind],option=discoveryProjectTiers[tier];if(!project||!option)throw Error('Choose a valid Discovery Center project option');
 const standard=Math.max(project.cost,Math.round((s.cash*({fasterCrews:.075,betterCoverage:.10,townWelcome:.06}[kind]))/25_000)*25_000);
 return Math.max(25_000,Math.round(standard*option.costMultiplier/25_000)*25_000);
}
export function discoveryProjectDuration(kind                     ,tier                     ='standard')        {
 const project=discoveryProjects[kind],option=discoveryProjectTiers[tier];if(!project||!option)throw Error('Choose a valid Discovery Center project option');
 return Math.max(1,project.months+option.monthsAdjustment);
}
export function startDiscoveryProject(s          ,kind                     ,tier                     ='standard')           {
 const project=discoveryProjects[kind];if(!project)throw Error('Choose an available Discovery Center project');
 const option=discoveryProjectTiers[tier];if(!option)throw Error('Choose an available project funding option');
 if(!discoveryCenterUnlocked(s))throw Error('The Discovery Center opens when region 5 goes live');
 if(s.bankrupt)throw Error('Cannot start a project while the company is bankrupt');
 if(s.discoveryProject)throw Error('Finish the current Discovery Center project first');
 if((s.completedDiscoveryProjects??[]).includes(kind))throw Error('This improvement has already been completed');
 const cost=discoveryProjectCost(s,kind,tier),months=discoveryProjectDuration(kind,tier);if(s.cash<cost)throw Error(`Need ${money(cost)} to start ${project.name}`);
 const n=cloneGame(s);n.cash=money(n.cash-cost);n.discoveryProject={kind,tier,investment:cost,monthsRemaining:months};n.alerts.push(`Started Discovery Center project: ${project.name} · ${option.name} · ${months} months · ${money(cost)}`);return n;
}
export function setReadyCrewPlan(s          ,plan              )           {
 const option=readyCrewPlans[plan];if(!option)throw Error('Choose a preparedness plan');
 if(!readyCrewCenterUnlocked(s))throw Error('The Ready Crew Center opens when region 6 goes live');
 if(s.bankrupt)throw Error('Cannot change preparedness while the company is bankrupt');
 if(s.readyCrewPlan===plan)throw Error('This preparedness plan is already active');
 const cost=s.readyCrewPlan?15_000:option.setupCost;if(s.cash<cost)throw Error(`Need ${money(cost)} to ${s.readyCrewPlan?'change to':'start'} ${option.name}`);
 const n=cloneGame(s);n.cash=money(n.cash-cost);n.readyCrewPlan=plan;n.alerts.push(`${s.readyCrewPlan?'Changed':'Started'} Ready Crew plan: ${option.name} · ${money(option.monthlyCost*modes[n.mode].operatingMultiplier)}/mo`);return n;
}
export function specialistHeadcount(s          ,role               )        {return Math.max(0,Math.min(specialistRoles[role].max,Math.floor(s.specialists?.[role]??0)));}
export function specialistPayroll(s          )        {
  const multiplier=modes[s.mode].operatingMultiplier;
  return Object.entries(specialistRoles).reduce((sum,[role,info])=>sum+specialistHeadcount(s,role                  )*info.monthlySalary*multiplier,0);
}
export function repairRecoveryCost(s          ,baseCost       )        {
  const reduction=Math.min(.24,specialistHeadcount(s,'technicians')*.08);
  return money(Math.max(0,Math.round(baseCost*(1-reduction)/100)*100));
}

const crisisActionSets                            ={weather:['rapid','staged','defer'],malware:['clean','backup','manual'],poaching:['counter','selective','rebuild'],backbone:['reroute','prioritize','defer'],equipment:['replace','patch','phase'],construction:['emergency','reroute','local']};
export function crisisPlans(s          )              {
 const crisis=s.pendingDecision?.crisis;if(!crisis)throw Error('No enterprise incident is awaiting a response');
 const active=s.districts.filter(d=>d.status==='active'||d.status==='upgrading').length;
 const lastRevenue=s.history.at(-1)?.revenue??0;
 const specialistDiscount=Math.min(.24,(s.specialists?.technicians??0)*.08);
 const maxRatio                          ={weather:.14,malware:.12,poaching:.09,backbone:.18,equipment:.17,construction:.16};
 const scale=Math.min(Math.max(s.cash,lastRevenue*12,active*1_000_000,3_000_000),s.cash*.65/maxRatio[crisis.kind]);
 const rows                                                   ={
  weather:[['rapid','Rapid restoration · Dispatch mutual-aid crews and replace damaged equipment',.14,3],['staged','Phased restoration · Prioritize backbone routes, then rebuild neighborhood by neighborhood',.08,6],['defer','Essential repairs only · Keep critical routes stable while customers wait for full restoration',.015,10]],
  malware:[['clean','Clean rebuild · Isolate systems, rebuild from trusted images, and validate access',.12,3],['backup','Verified backup recovery · Restore clean backups and audit affected systems',.065,6],['manual','Manual operations · Keep essential work moving while systems are rebuilt',.025,10]],
  poaching:[['counter','Targeted retention offers · Keep key engineers with meaningful stay bonuses',.09,6],['selective','Selective counteroffers · Retain essential roles and recruit within a six-month window',.045,9],['rebuild','Rebuild the team gradually · Accept departures and work within a limited hiring pipeline',0,15]],
  backbone:[['reroute','Emergency reroute · Lease backup capacity from a second carrier while the main route is repaired',.18,3],['prioritize','Prioritize essential traffic · Protect core service and restore neighborhoods in stages',.10,6],['defer','Use limited alternate capacity · Keep critical traffic moving while customers wait',.025,10]],
  equipment:[['replace','Rapid equipment replacement · Swap the affected hardware batch across the network',.17,4],['patch','Vendor patch and targeted swaps · Fix the highest-impact sites first',.09,7],['phase','Phased replacement · Keep degraded equipment online until each replacement is ready',.02,11]],
  construction:[['emergency','Emergency repair crews · Pay rush rates to restore the damaged conduit quickly',.16,3],['reroute','Temporary route around the cut · Lease capacity while crews rebuild the route',.08,6],['local','Local crews and temporary service · Limit immediate spend and restore districts gradually',.025,10]],
 };
 const costReduction=crisis.kind==='equipment'||crisis.kind==='construction'?specialistDiscount:0;
 const costCap=Math.floor(s.cash*.65/100)*100,minimumCost=Math.min(25_000,Math.floor(s.cash*.2/100)*100),severityMonths=Math.max(0,Math.min(2,Math.floor(crisis.severity??1)-1));
 return rows[crisis.kind].map(([action,description,ratio,recoveryMonths],index)=>({action,title:index===0?'Fastest recovery':index===1?'Balanced response':'Lowest immediate spend',description,cost:money(ratio?Math.min(costCap,Math.max(minimumCost,Math.round(scale*ratio*(1-costReduction)/100)*100)):0),recoveryMonths:recoveryMonths+severityMonths}));
}
export function saveCrisisResponseResult(s          ,action       ,skillAdjustment       ,result=null)           {
 const event=s.pendingDecision;if(!event||event.type!=='crisis'||!event.crisis)throw Error('No enterprise incident is awaiting a response');
 if(!crisisActionSets[event.crisis.kind].includes(action))throw Error('Choose one of the listed incident responses');
 if(!Number.isInteger(skillAdjustment)||skillAdjustment>0||skillAdjustment< -2)throw Error('Invalid incident response result');
 if(result!==null&&(!Number.isInteger(result.stars)||result.stars<0||result.stars>3||typeof result.completed!=='boolean'||typeof result.skipped!=='boolean'))throw Error('Invalid incident challenge result');
 const n=cloneGame(s);n.pendingDecision .crisis .responseAction=action;n.pendingDecision .crisis .skillRecoveryAdjustment=skillAdjustment;if(result)n.pendingDecision.crisis.responseResult={stars:result.stars,completed:result.completed,skipped:result.skipped};return n;
}
export function resolveCrisis(s          ,action       ,recoveryChange=0)                                                                                                                     {
 const event=s.pendingDecision;if(!event||event.type!=='crisis'||!event.crisis)throw Error('No enterprise incident is awaiting a response');
 if(!Number.isInteger(recoveryChange)||recoveryChange< -2||recoveryChange>3)throw Error('Invalid recovery card');
 const crisis=event.crisis,plans=crisisPlans(s),index=crisisActionSets[crisis.kind].indexOf(action);
 if(index<0)throw Error('Choose one of the listed incident responses');
 const plan=plans[index];if(s.cash<plan.cost)throw Error(`Need ${money(plan.cost)} available cash for this response`);
 const n=cloneGame(s),risk=n.lateGameRisk??={lastCrisisMonth:n.month,lastCrisisByKind:{},sequence:0,firstCrisisWarningIssued:false,malwareRecoveryMonths:0,poachingRecoveryMonths:0,poachingHireCap:0,poachingHiresThisMonth:0,poachingRecoveryElapsedMonths:0,poachingLastRecruiterOfferWindow:0,retentionPremiumMonthly:0,retentionPremiumMonths:0,weatherRecoveryDistrictIds:[],serviceRecovery:undefined};
 const protectionMatches=crisis.kind==='weather'&&n.readyCrewPlan==='stormCrew'||crisis.kind==='malware'&&n.readyCrewPlan==='backupOffice'||crisis.kind==='poaching'&&n.readyCrewPlan==='teamSupport';
 const skillAdjustment=crisis.responseAction===action?Math.max(-2,Math.min(0,crisis.skillRecoveryAdjustment??0)):0;
 const recoveryMonths=Math.max(1,plan.recoveryMonths+recoveryChange+skillAdjustment-(protectionMatches?2:0)),affected=crisis.affectedDistrictIds.length;let staffLost=0;
 n.cash=money(n.cash-plan.cost);n.pendingDecision=null;
 if(['weather','backbone','equipment','construction'].includes(crisis.kind)){
  const damage=index===0?7:index===1?12:18;
  risk.weatherRecoveryDistrictIds=[];
  risk.serviceRecovery={kind:crisis.kind,districtIds:[]};
  for(const id of crisis.affectedDistrictIds){const d=n.districts.find(x=>x.id===id);if(!d||!(d.status==='active'||d.status==='upgrading'))continue;d.outageMonths=Math.max(d.outageMonths,recoveryMonths);d.satisfaction=clamp(d.satisfaction-damage,20,100);risk.serviceRecovery.districtIds.push(id);if(crisis.kind==='weather')risk.weatherRecoveryDistrictIds.push(id);}
  n.reputation=clamp(n.reputation-(damage<=7?1:damage<=12?3:6),0,100);
 }else if(crisis.kind==='malware'){
  risk.malwareRecoveryMonths=recoveryMonths;n.reputation=clamp(n.reputation-(action==='clean'?2:action==='backup'?4:7),0,100);
  for(const d of n.districts)if(d.status==='active'||d.status==='upgrading')d.satisfaction=clamp(d.satisfaction-(action==='clean'?2:action==='backup'?4:7),20,100);
 }else if(crisis.kind==='poaching'){
  const lossRate=action==='counter'?.1:action==='selective'?.25:.35;
  staffLost=Math.max(0,Math.min(Math.max(0,n.staff-1),Math.max(1,Math.ceil(n.staff*lossRate)))-(n.readyCrewPlan==='teamSupport'?1:0));n.staff-=staffLost;
  risk.poachingRecoveryMonths=recoveryMonths;risk.poachingHireCap=action==='counter'?Math.max(2,Math.ceil(staffLost/2)):action==='selective'?Math.max(2,Math.ceil(staffLost/3)):Math.max(1,Math.ceil(staffLost/4));risk.poachingHiresThisMonth=0;risk.poachingRecoveryElapsedMonths=0;risk.poachingLastRecruiterOfferWindow=0;
  if(action==='counter'){risk.retentionPremiumMonthly=Math.max(1500,staffLost*1200);risk.retentionPremiumMonths=6;}
  n.reputation=clamp(n.reputation-(action==='counter'?1:action==='selective'?3:5),0,100);
 }
 const timing=recoveryChange===0?'posted schedule':recoveryChange<0?`${Math.abs(recoveryChange)} month${recoveryChange===-1?'':'s'} sooner`: `${recoveryChange} month${recoveryChange===1?'':'s'} later`;
 const message=['weather','backbone','equipment','construction'].includes(crisis.kind)?`Service restoration is scheduled in ${recoveryMonths} month${recoveryMonths===1?'':'s'} (${timing}) across ${affected} affected districts.`:crisis.kind==='malware'?`Customer provisioning, dispatch, and billing recovery is scheduled in ${recoveryMonths} month${recoveryMonths===1?'':'s'} (${timing}). Core network traffic remains online.`:`${staffLost} engineer${staffLost===1?'':'s'} left. Emergency recruiting allows up to ${risk.poachingHireCap} hires per six-month window for ${recoveryMonths} months (${timing}); normal hiring resumes when recovery ends.`;
 n.alerts.push(`🚨 ${event.title} response: ${plan.title}; ${money(-plan.cost)}; ${recoveryMonths}-month recovery`);
 return {state:n,kind:crisis.kind,cost:plan.cost,recoveryMonths,affected,staffLost,message};
}
export function hireSpecialist(s          ,role               )           {
  const info=specialistRoles[role];if(!info)throw Error('Unknown specialist role');
  if(!staffingAgencyUnlocked(s)||!(s.mapDiscoveries??[]).includes('staffing-agency'))throw Error('Find the staffing agency after establishing service in 3 regions');
  if(role==='recruiter'&&!recruiterUnlocked(s))throw Error('Recruiter hiring unlocks after establishing service in 4 regions');if(role==='infrastructureEngineer'&&!infrastructureEngineerUnlocked(s))throw Error('Infrastructure engineer hiring unlocks after establishing service in 3 regions');
  if(s.bankrupt)throw Error('Cannot hire while the company is bankrupt');
  const count=specialistHeadcount(s,role);if(count>=info.max)throw Error(`${info.name} team is at its ${info.max}-person limit`);
  if(s.cash<info.hireCost)throw Error(`Need ${money(info.hireCost)} for ${info.name} onboarding`);
  const n=cloneGame(s);n.specialists??=emptySpecialists();n.specialists[role]=count+1;n.cash=money(n.cash-info.hireCost);n.alerts.push(`Hired ${info.name} #${count+1} · ${money(info.hireCost)} onboarding · ${money(info.monthlySalary)}/mo`);return n;
}
export function releaseSpecialist(s          ,role               )           {
  const info=specialistRoles[role];if(!info)throw Error('Unknown specialist role');
  if(!staffingAgencyUnlocked(s)||!(s.mapDiscoveries??[]).includes('staffing-agency'))throw Error('Staffing agency unavailable');
  if(s.bankrupt)throw Error('Cannot change staffing while the company is bankrupt');
  const count=specialistHeadcount(s,role);if(!count)throw Error(`No ${info.name.toLowerCase()} to release`);
  const n=cloneGame(s);n.specialists??=emptySpecialists();n.specialists[role]=count-1;if(role==='recruiter'){n.pendingRecruitmentOffer=null;n.recruiterDeclinedNeed=null;}if(role==='infrastructureEngineer'){n.pendingInfrastructureUpgradeOffer=null;n.infrastructureEngineerDeclinedCount=null;}n.alerts.push(`Released one ${info.name.toLowerCase()} · monthly payroll reduced by ${money(info.monthlySalary)}`);return n;
}
export function greenfieldBidCost(expansion       ,districtCount       )        {
  if(!(Number.isInteger(districtCount)&&districtCount>=1&&districtCount<=6))throw Error('Greenfield awards must contain 2, 4, or 6 districts');
  return money((40_000+20_000*expansion)*districtCount/4);
}
// A bid award stops at the edge of the current region when a region pack waits beyond it (frontierRoom).
export function expandFrontier(s          ,districtCount      ,borrowed=0)           {
  if(s.bankrupt)throw Error('Cannot expand while bankrupt');
  const count=Math.min(districtCount,frontierRoom(s));if(!count)throw Error('Open the next region first');
  const cost=greenfieldBidCost(s.expansion,count);if(s.cash+borrowed<cost)throw Error('Not enough capital for this greenfield award');
  if(s.expansion>=20)throw Error('All 20 greenfield regions unlocked');
  const n=addFrontier(s,count,cost,borrowed);n.alerts.push(`Won greenfield bid ${n.expansion}: ${count} new districts · $${cost.toLocaleString('en-US')}`);return n;
}
// Adds one wave of frontier districts (named from the region's pack, if it has one) and pays for it.
function addFrontier(s,districtCount,cost,borrowed){
  let n=cloneGame(s);if(borrowed)n=fundOpportunity(n,borrowed);const wave=n.expansion+1,previousFirst=n.frontierTemplates.find(t=>t.id===`frontier-${n.expansion}-1`)?.id,previous=previousFirst??n.frontierTemplates.at(-1)?.id??'newtown',newTemplates                   =[];
  const labels=['Prairie','Summit','Woodland','Horizon','Canyon','Meadow'];
  for(let k=1;k<=districtCount;k++){
    const id=`frontier-${wave}-${k}`,prev=k===1?previous:`frontier-${wave}-${k-1}`,next=k===districtCount?null:`frontier-${wave}-${k+1}`,at=n.districts.length+k-1,pack=regionOf(n,Math.floor(at/regionSize));
    const type=k===districtCount&&districtCount>=4?'business':k===districtCount-1&&districtCount>=4?'development':k===1&&wave%3===0?'rural':'suburb';
    // Each award fans out from its first district, so the rest of the award can be built side by side.
    const first=`frontier-${wave}-1`,siblings=Array.from({length:districtCount},(_,i)=>`frontier-${wave}-${i+1}`).filter(x=>x!==id);
    newTemplates.push({id,name:pack?pack.places[at%regionSize]:`${labels[k-1]} ${wave}`,type,premises:170+wave*40+k*45,buildCost:75_000+wave*12_000+k*8000,baseAdoption:.075,competitorShare:Math.min(.55,.06+wave*.025),adjacent:[...new Set(k===1?[previous,...siblings]:[first,prev,...(next?[next]:[])])]});
  }
  // Keep the shared data registry in sync with the save's explicit frontier records.
  districtTemplates.push(...newTemplates);n.frontierTemplates.push(...newTemplates);
  n.districts.push(...newTemplates.map(d=>({id:d.id,status:'unserved'         ,technology:null,capacity:0,subscribers:0,satisfaction:75,monthsRemaining:0,outageMonths:0,competitorBonus:0})));
  n.cash=money(n.cash-cost);n.expansion=wave;return n;
}
// ----- Journey Phase 5: regions as seasons. Every twelve neighborhoods are a region (regionSize). A region pack gives the
// next new region its names, look, neighbors and one twist rule. Packs are data, so more can follow (Farm, Lake).
export const regionPacks=[
 {id:'seaside',icon:'🌊',name:'Seaside',open:90_000,twist:'storm',rule:'Storms roll in from the sea. You hear about each one before it lands, so you can get ready.',places:['Dune Point','Gull Pier','Shell Cove','Saltwater Row','Lighthouse Hill','Driftwood Bay','Sandpiper Lane','Tidewater','Pelican Wharf','Seaglass Beach','Harbor Light','Coral Street']},
 {id:'mountain',icon:'⛰️',name:'Mountain',open:240_000,twist:'rock',rule:'Rock is hard to dig. Coax and fiber need tunnels and cost half again as much. Wireless needs no digging.',places:['Pine Switchback','Granite Ridge','Echo Pass','Snowcap','Cedar Lift','Summit View','Boulder Bend','Eagle Rock','Frost Hollow','Timberline','Avalanche Gap','High Meadow']},
];
export function regionOf(s,r){return regionPacks.find(p=>p.id===s.packs?.[r])??null;}
export function packOf(s,id){const i=s.districts.findIndex(d=>d.id===id);return i<0?null:regionOf(s,Math.floor(i/regionSize));}
export function nextPack(s){const used=Object.values(s.packs??{});return regionPacks.find(p=>!used.includes(p.id))??null;}
// Room left before the next pack's region starts (0: open it first); Infinity once every pack is open.
export function frontierRoom(s){return nextPack(s)?(regionSize-s.districts.length%regionSize)%regionSize:Infinity;}
export function regionOpenCost(s){const p=nextPack(s);return p?money(p.open*(s.mode==='casual'?1.25:1)):0;}
// The next pack, when it may open: the map's regions are full, and in free build 12 neighborhoods are online for the
// first pack, then about 24 months have passed since the last one. In Story mode it waits until 6 neighborhoods are
// online and last month earned more than it cost, so a new town can't spend its savings on an empty region.
export function regionReady(s){
 const p=nextPack(s);if(!p||frontierRoom(s)||s.bankrupt||s.expansion>=20)return null;const last=Math.max(-99,...Object.values(s.packOpen??{}));
 if(s.scenario==='chapters'){if(!regionEarned(s))return null;return p;}
 if(last>-99?s.month-last<24:activeDistricts(s)<12)return null;return p;
}
// Story mode's bar for a new region: 6 neighborhoods online and income covering costs last month.
export function regionEarned(s){return activeDistricts(s)>=6&&(s.history.at(-1)?.operatingCashFlow??0)>0;}
// Opens the next pack's region: the road over the hill and a small depot (the cost), and its first four neighborhoods.
export function openRegion(s,borrowed=0){
 const p=regionReady(s);if(!p)throw Error('No new region to open yet');const cost=regionOpenCost(s);if(s.cash+borrowed<cost)throw Error('Not enough cash to open a new region');
 const n=addFrontier({...s,packs:{...s.packs,[s.districts.length/regionSize]:p.id}},4,cost,borrowed);n.packOpen={...n.packOpen,[p.id]:n.month};n.alerts.push(`${p.icon} ${p.name} is open! Four new neighborhoods wait past the hill.`);return n;
}
// Mountain twist: digging (coax, fiber) through rock needs tunnels.
export function rockDig(s,id,technology){return technology!=='wireless'&&packOf(s,id)?.twist==='rock';}
const packHash=(s,k)=>(Math.imul(((s.constructionSeed??s.seed)^Math.imul(k+1,0x9e3779b1))>>>0,2654435761)>>>0)/4294967296;
const twistCost=(s,x)=>money(x*(s.mode==='casual'?1.25:1));
export const sandbagCost=s=>twistCost(s,3500*(s.seaStorm?.hits.length??0));
export const detourStep=s=>twistCost(s,2500);
// Each month: a Seaside storm is spotted at sea about every 10 months and lands at the end of the next month on up to
// four Seaside neighborhoods (big ones always do damage, small ones half the time); crews or sandbags keep places safe.
// A Mountain rockslide about every 11 months cuts one neighborhood off until a cable goes around it (fixSlide).
function advanceRegionTwists(n,events){
 let extra=0;const month=n.month+1,live=pk=>n.districts.filter((d,i)=>regionOf(n,Math.floor(i/regionSize))?.id===pk&&(d.status==='active'||d.status==='upgrading'));
 const st=n.seaStorm;
 if(st&&month>st.month){let hit=0;for(const h of st.hits){const d=n.districts.find(x=>x.id===h.id);if(!d||!(d.status==='active'||d.status==='upgrading')||st.sandbags||(st.safe??[]).includes(h.id)||!(h.big||packHash(n,month*7+h.id.length)<.5))continue;hit++;
   d.outageMonths=Math.max(d.outageMonths,h.big?2:1);d.satisfaction=clamp(d.satisfaction-(h.big?14:6),0,100);if(h.big&&!d.deferredRepair)d.deferredRepair={cost:6000,title:'Sea storm damage',monthsDeferred:0};}
  events.push(hit?`🌊 The sea storm hit ${hit} neighborhood${hit===1?'':'s'}.`:'🌊 The sea storm passed. Everyone stayed online!');n.seaStorm=null;}
 if(!n.seaStorm&&n.packOpen?.seaside!==undefined){const l=live('seaside');n.stormNext??=month+3;
  if(l.length>=2&&month>=n.stormNext){const pick=l.map(d=>({d,r:packHash(n,month*13+d.subscribers)})).sort((a,b)=>a.r-b.r).slice(0,4),hits=pick.map(({d},i)=>({id:d.id,big:i===0||packHash(n,month+i*5)<.45}));n.seaStorm={month,hits,safe:[],sandbags:false};n.stormNext=month+8+Math.floor(packHash(n,month+3)*5);events.push('🌊 A storm is coming in from the sea!');}}
 const sl=n.slide,sd=sl&&n.districts.find(x=>x.id===sl.id);
 if(sl&&month>sl.month+1){extra=detourStep(n)*(detourGrid(sl.seed).best.length+4);events.push(slideFixed(n,extra,true));}else if(sd)sd.outageMonths=Math.max(sd.outageMonths,1);
 if(!n.slide&&n.packOpen?.mountain!==undefined){const l=live('mountain');n.slideNext??=month+4;
  if(l.length&&month>=n.slideNext){const d=l[Math.floor(packHash(n,month*17)*l.length)];n.slide={id:d.id,month,seed:Math.floor(packHash(n,month*29)*1e9)+1};n.slideNext=month+9+Math.floor(packHash(n,month+11)*5);d.outageMonths=Math.max(d.outageMonths,1);events.push(`⛰️ A rockslide cut the cable to ${template(d.id).name}!`);}}
 return extra;
}
// Storm Shelf: send your two crews to two of the storm's neighborhoods (free), or sandbag them all (Mack's pick).
export function shelterStorm(s,ids){const st=s.seaStorm;if(!st)throw Error('No storm on the way');const safe=[...new Set(ids)];if(safe.length>2||safe.some(id=>!st.hits.some(h=>h.id===id)))throw Error('Two crews, storm places only');const n=cloneGame(s);n.seaStorm.safe=safe;n.seaStorm.how='crews';return n;}
export function sandbagStorm(s){if(!s.seaStorm)throw Error('No storm on the way');const cost=sandbagCost(s);if(s.cash<cost)throw Error('Not enough cash for sandbags');const n=cloneGame(s);n.cash=money(n.cash-cost);n.seaStorm.sandbags=true;n.seaStorm.how='sandbags';return n;}
// The Detour: a 5×4 grid of road pieces from your network (start, left) to the cut-off neighborhood (end, right), with
// rocks and closed stretches in the way (one always on the start's row, so the straight way is shut). The same seed gives the same grid everywhere. best is a shortest path.
export function detourGrid(seed){
 let x=seed>>>0||1;const r=()=>(x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296,w=5,h=4,start=Math.floor(r()*h)*w,end=Math.floor(r()*h)*w+w-1,cells=[...Array(w*h).keys()].filter(i=>i!==start&&i!==end);
 for(let i=cells.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
 const gate=start+1+Math.floor(r()*3),by=(a,b)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))<2,rest=cells.filter(c=>c!==gate&&!by(c,start)&&!by(c,end)),closed=[gate,rest[0]],rock=rest.slice(1,7);for(;;){const best=detourPath(w,h,start,end,new Set([...rock,...closed]));if(best)return {w,h,start,end,rock,closed,best};if(rock.length)rock.pop();else closed.pop();}
}
function detourPath(w,h,start,end,blocked){const prev=new Map([[start,-1]]),q=[start];for(const c of q){if(c===end){const p=[];for(let k=c;k!==start;k=prev.get(k))p.unshift(k);return p;}for(const v of [c-w,c+w,c%w?c-1:-1,c%w<w-1?c+1:-1])if(v>=0&&v<w*h&&!blocked.has(v)&&!prev.has(v)){prev.set(v,c);q.push(v);}}return null;}
// Lays the detour: path is the cells after the start, ending on the end cell (each piece costs detourStep). null takes
// Mack's long way (four pieces more than the shortest). auto: the month ran out, so Mack did it.
export function fixSlide(s,path){
 const sl=s.slide;if(!sl)throw Error('Nothing to fix');const g=detourGrid(sl.seed),bad=new Set([...g.rock,...g.closed]);
 if(path){let at=g.start;for(const c of path){const next=c-at===g.w||at-c===g.w||(Math.abs(c-at)===1&&Math.floor(c/g.w)===Math.floor(at/g.w));if(!next||bad.has(c))throw Error('That piece does not join the cable');at=c;}if(at!==g.end)throw Error('The cable must reach the neighborhood');}
 const cost=detourStep(s)*(path?path.length:g.best.length+4);if(s.cash<cost)throw Error('Not enough cash for the detour');
 const n=cloneGame(s);n.alerts.push(slideFixed(n,cost,false));return n;
}
// Pays for the detour and brings the neighborhood back (auto: the month ran out, so Mack laid the long way; the month's
// running costs pay for it, so the ledger balances).
function slideFixed(n,cost,auto){const sl=n.slide,d=n.districts.find(x=>x.id===sl.id);if(!auto)n.cash=money(n.cash-cost);n.slide=null;if(d)d.outageMonths=0;return `⛰️ ${auto?'Mack laid a long detour':'The detour cable is in'}: ${template(sl.id).name} is back online · $${cost.toLocaleString('en-US')}`;}
export function resolveDecision(s          ,action                           )           {
  if(!s.pendingDecision||!['storm','failure'].includes(s.pendingDecision.type))throw Error('No pending repair event');
  if(!['fix','ignore','temporary'].includes(action))throw Error('Invalid repair action');
  const n=cloneGame(s),e=n.pendingDecision,d=district(n,e.districtId);if(action==='fix'){
    const cost=repairRecoveryCost(s,e.cost);if(n.cash<cost)throw Error('Insufficient cash to respond');n.cash=money(n.cash-cost);d.outageMonths=0;d.satisfaction=clamp(d.satisfaction+3,0,100);n.reputation=clamp(n.reputation+2,0,100);n.alerts.push(`${e.title}: emergency repairs −$${cost.toLocaleString('en-US',{maximumFractionDigits:0})}`);
  }else if(action==='temporary'){
    d.outageMonths=Math.max(d.outageMonths,e.type==='storm'?4:2);
    d.deferredRepair={cost:e.cost,title:e.title,monthsDeferred:0};
    d.satisfaction=clamp(d.satisfaction-10,0,100);d.competitorBonus=clamp(d.competitorBonus+.02,0,.35);
    n.reputation=clamp(n.reputation-3,0,100);n.pendingDecision=null;
    return temporaryRestore(n,d.id);
  }else{d.outageMonths=Math.max(d.outageMonths,e.type==='storm'?4:2);d.deferredRepair={cost:e.cost,title:e.title,monthsDeferred:0};d.satisfaction=clamp(d.satisfaction-(e.type==='storm'?24:15),0,100);d.competitorBonus=clamp(d.competitorBonus+.05,0,.35);n.reputation=clamp(n.reputation-8,0,100);n.alerts.push(`${e.title}: repairs deferred in ${template(d.id).name} · restoration still required`);}
  n.pendingDecision=null;return n;
}
export function resolveStrategicDecision(s          ,action                                                 )           {
  const e=s.pendingDecision;if(!e||!['competitor','opportunity'].includes(e.type))throw Error('No strategic event pending');
  const id=e.districtId,t=template(id),old=district(s,id);
  if(e.type==='opportunity'){
    if(!['outreach','hold'].includes(action))throw Error('Invalid opportunity response');
    if(action==='hold'){const n=cloneGame(s);n.pendingDecision=null;n.alerts.push(`Passed on the community partnership in ${t.name}`);return n;}
    if(s.cash<3500)throw Error('Not enough cash for community outreach');
    const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-3500);n.shop.marketingMonths+=1;d.satisfaction=clamp(d.satisfaction+8,0,100);n.reputation=clamp(n.reputation+3,0,100);n.pendingDecision=null;n.alerts.push(`Community partnership launched in ${t.name}: −$3,500, +8 satisfaction and one month of marketing`);return n;
  }
  if(!['marketing','upgrade','rebate','hold'].includes(action))throw Error('Invalid competitor response');
  if(action==='hold'){const n=cloneGame(s);n.pendingDecision=null;n.alerts.push(`Held position against the rival ISP in ${t.name}; competitive pressure remains`);return n;}
  if(action==='marketing'){
    if(s.cash<shopPrices.marketing)throw Error('Not enough cash for a marketing pack');
    const n=buyShopItem(s,'marketing'),d=district(n,id);d.competitorBonus=clamp(d.competitorBonus-.09,0,.45);n.pendingDecision=null;n.alerts.push(`Marketing counterattack in ${t.name}: 3-month subscriber campaign and reduced rival pressure`);return n;
  }
  if(action==='rebate'){
    if(s.cash<5000)throw Error('Not enough cash for customer retention offers');
    const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-5000);d.competitorBonus=clamp(d.competitorBonus-.14,0,.45);d.satisfaction=clamp(d.satisfaction+5,0,100);n.pendingDecision=null;n.alerts.push(`Customer loyalty offers in ${t.name}: −$5,000, reduced competitor pressure and +5 satisfaction`);return n;
  }
  let n          ;
  if(old.status==='active'&&old.technology!=='fiber')n=upgradeTechnology(s,id);
  else if(old.status==='active'&&old.capacity<t.premises)n=upgrade(s,id);
  else throw Error('No available network upgrade for this district');
  const d=district(n,id);d.competitorBonus=clamp(d.competitorBonus-.08,0,.45);n.pendingDecision=null;
  n.alerts.push(`Network investment announced in ${t.name} to counter the new competitor`);return n;
}
export const grantOdds=(s          ,ambitious        )=>clamp((ambitious?.36:.66)+(s.reputation-70)/300,.15,.9);
export function resolveWorldEvent(s          ,action       )                                               {
  const e=s.pendingDecision;if(!e||!['housing','contract','labor','downturn','grant'].includes(e.type))throw Error('No special event awaiting a decision');
  const n=cloneGame(s),d=district(n,e.districtId),t=template(d.id),spend=(cost       )=>{if(n.cash<cost)throw Error('Insufficient cash for this option');n.cash=money(n.cash-cost);};
  let message='',won                  ;
  if(e.type==='housing'){
    if(!['modest','premium','pass'].includes(action))throw Error('Invalid development bid');
    if(action==='pass')message='You passed on exclusive access to the new homes.';
    else{
      const cost=action==='premium'?9000:4000;spend(cost);won=nextRandom(n)<clamp((action==='premium'?.8:.5)+(n.reputation-70)/500,.2,.95);
      if(won){
        const id=`housing-${n.month}-${n.worldEventIndex}`,name=`${t.name} Estates`;
        const addition                 ={id,name,type:'development',premises:160,buildCost:65_000,baseAdoption:.09,competitorShare:0,adjacent:[d.id]};
        districtTemplates.push(addition);n.frontierTemplates.push(addition);
        n.districts.push({id,status:'unserved',technology:null,capacity:0,subscribers:0,satisfaction:75,monthsRemaining:0,outageMonths:0,competitorBonus:0});
        message=`Exclusive access secured! ${name} is now available for your next network build (160 premises).`;
      }else message='The developer chose another operator. Your proposal expense is lost.';
    }
  }else if(e.type==='contract'){
    if(!['standard','premium','pass'].includes(action))throw Error('Invalid contract proposal');
    if(action==='pass')message='You declined the commercial contract opportunity.';
    else{
      const cost=action==='premium'?6500:2500;spend(cost);won=nextRandom(n)<clamp((action==='premium'?.83:.55)+(n.reputation-70)/400,.2,.95);
      if(won){d.contractMonths=12;d.contractRevenue=action==='premium'?6500:4500;message=`Contract awarded! ${t.name} earns $${d.contractRevenue.toLocaleString('en-US')} monthly for 12 months, with $1,200 monthly support costs.`;}
      else message='Your bid was not selected. Proposal expenses are nonrefundable.';
    }
  }else if(e.type==='labor'){
    if(action==='wages'){n.payrollPremiumMonths=(n.payrollPremiumMonths??0)+4;message='Retention bonuses committed: $1,500 extra payroll per month for four months. Build schedules remain intact.';}
    else if(action==='contractors'){spend(9000);n.shop.wrenches+=2;message='Contract crews retained for $9,000. Two construction wrenches were added to your inventory.';}
    else if(action==='delay'){n.laborDelayBuilds=(n.laborDelayBuilds??0)+1;message='You avoided immediate spending, but the next new build or fiber conversion will take two extra months.';}
    else throw Error('Invalid labor response');
  }else if(e.type==='downturn'){
    // The downturn starts when announced; a later board decision must not restart the clock.
    if(action==='discount'){n.priceTier='value';n.regionPrices={};n.shop.marketingMonths+=2;message='Company-wide value pricing adopted and two months of marketing activated. Revenue per subscriber falls, but retention improves.';}
    else if(action==='efficiency'){spend(4000);n.downturnSavingsMonths=6;d.satisfaction=clamp(d.satisfaction-3,0,100);message='Efficiency program funded for $4,000. Operating expenses fall 15% for six months, with a small satisfaction penalty.';}
    else if(action==='steady')message='You held your strategy. The six-month downturn will still pressure revenue, acquisitions and churn.';
    else throw Error('Invalid economic response');
  }else if(e.type==='grant'){
    if(!['safe','ambitious','pass'].includes(action))throw Error('Invalid grant application');
    if(action==='pass')message='You passed on the grant application without spending any money.';
    else{
      spend(2500);const ambitious=action==='ambitious',award=ambitious?100_000:50_000;
      won=nextRandom(n)<grantOdds(s,ambitious);
      if(won){n.cash=money(n.cash+award);n.grantProceedsPending=(n.grantProceedsPending??0)+award;message=`Grant awarded! ${award.toLocaleString('en-US')} in nonrepayable broadband expansion capital was deposited.`;}
      else message='The grant committee selected another applicant. The $2,500 preparation fee is lost.';
    }
  }
  n.pendingDecision=null;n.alerts.push(`${e.title} ${message}`);
  return {state:n,won,message};
}
export function completeDeferredRepair(s          ,id       )           {
  const old=district(s,id);if(s.bankrupt||!old.deferredRepair)throw Error('No outstanding repair in this district');
  const cost=repairRecoveryCost(s,old.deferredRepair.cost);if(s.cash<cost)throw Error('Not enough cash to complete the repair');
  const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-cost);d.deferredRepair=null;d.outageMonths=0;d.satisfaction=clamp(d.satisfaction+12,0,100);n.reputation=clamp(n.reputation+4,0,100);n.alerts.push(`Restored ${template(id).name}: deferred repair completed −$${cost.toLocaleString('en-US')}`);return n;
}
// An outage left by a big incident (storm, equipment, backbone...) counts down with no pending repair.
// Rushing it pays crews to restore service now: 3% of the neighborhood's build cost per month left.
export function outageRushCost(s,id){const d=district(s,id);if(!(d.outageMonths>0)||d.deferredRepair||!(d.status==='active'||d.status==='upgrading'))return null;const base=Math.max(2000,Math.round(projectCost(s,id,d.technology??'coax')*.03*d.outageMonths/100)*100);return repairRecoveryCost(s,base);}
export function rushOutageRepair(s,id){
  const cost=outageRushCost(s,id);if(cost===null)throw Error('No outage to rush in this neighborhood');if(s.bankrupt)throw Error('Company insolvent');if(s.cash<cost)throw Error('Not enough cash to rush the repair');
  const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-cost);d.outageMonths=0;d.satisfaction=clamp(d.satisfaction+4,0,100);
  n.alerts.push(`Rushed repairs in ${template(id).name}: −$${cost.toLocaleString('en-US')}, service restored`);return n;
}
export function temporaryRestore(s          ,id       )           {
  const old=district(s,id),repair=old.deferredRepair;if(s.bankrupt||!repair)throw Error('No outstanding repair in this district');
  if(repair.partialPaid)throw Error('Temporary restoration already used for this incident');
  const baseDeposit=Math.round(repair.cost*.35/100)*100,deposit=repairRecoveryCost(s,baseDeposit);if(s.cash<deposit)throw Error('Not enough cash for temporary restoration');
  const n=cloneGame(s),d=district(n,id);n.cash=money(n.cash-deposit);
  d.deferredRepair .cost-=baseDeposit;d.deferredRepair .partialPaid=true;d.deferredRepair .temporaryMonths=3;
  d.satisfaction=clamp(d.satisfaction+7,0,100);
  n.alerts.push(`Temporary service restored in ${template(id).name}: −$${deposit.toLocaleString('en-US')} · 3 months · $${d.deferredRepair .cost.toLocaleString('en-US')} remaining`);
  return n;
}
export const loanApplicationFee=1000;
export const casualOverheadShare=.35;
export function loanCapacity(s          )       {return Math.max(100_000,Math.floor(Math.max(0,s.cash)*.2/1000)*1000);}
export function loanAmounts(s          )         {const limit=loanCapacity(s);return [...new Set([.25,.5,.75,1].map(part=>Math.max(25_000,Math.round(limit*part/1000)*1000)))];}
export const activeLoanCount=(s          )=>s.loans.filter(l=>l.balance>0).length;
export function financeOdds(s          ,principal=50_000)        {
  const operating=s.history.slice(-3).reduce((n,l)=>n+l.operatingCashFlow,0)/Math.max(1,Math.min(3,s.history.length));
  const debt=s.loans.reduce((n,l)=>n+Math.max(0,l.balance),0);
  const amountPenalty=Math.max(0,principal-50_000)/Math.max(250_000,loanCapacity(s)*2.5);
  return clamp(.65+(s.cash>30_000?.12:-.12)+(operating>0?.1:-.1)+(s.reputation-70)/300-amountPenalty-debt/500_000,.12,.93);
}
export function applyFinancingOutcome(s          ,roll       ,principal=50_000,boosted=false)                                                {
  if(s.bankrupt||activeLoanCount(s)>=3)throw Error('Lending unavailable');
  if(!loanAmounts(s).includes(principal))throw Error('Choose an available loan amount');
  if(s.cash<loanApplicationFee)throw Error('Not enough cash for the application fee');
  if(!Number.isFinite(roll)||roll<0||roll>=1)throw Error('Invalid application draw');if(boosted&&s.shop.creditBoosters<1)throw Error('No credit booster available');
  const odds=clamp(financeOdds(s,principal)+(boosted?.15:0),.12,.98),n=cloneGame(s);n.cash=money(n.cash-loanApplicationFee);
  n.alerts.push(`Lender application fee: −$${loanApplicationFee.toLocaleString('en-US')} for $${principal.toLocaleString('en-US')} request`);
  if(boosted){n.shop.creditBoosters--;n.alerts.push('Credit booster used on loan application');}
  if(roll<odds)return {state:borrow(n,principal),approved:true,odds};
  n.reputation=clamp(n.reputation-2,0,100);n.alerts.push(`Lender declined $${principal.toLocaleString('en-US')} financing application`);return {state:n,approved:false,odds};
}
export function borrow(s          ,principal=50_000,annualRate=.08,termMonths=36)           {
  if(s.bankrupt) throw Error('Game over');
  if(principal<=0 || principal>loanCapacity(s)+loanApplicationFee || !Number.isFinite(principal) || annualRate<0 || annualRate>1 || !Number.isFinite(annualRate) || !Number.isInteger(termMonths) || termMonths<1) throw Error('Invalid loan');
  if(activeLoanCount(s)>=3) throw Error('Maximum three active loans');
  const n=cloneGame(s); n.cash=money(n.cash+principal); n.loans.push({balance:principal,annualRate,remainingMonths:termMonths}); n.alerts.push(`Borrowed $${principal}`); return n;
}

export function emergeFromBankruptcy(s          )           {
  if(!s.bankrupt)throw Error('Company is not bankrupt');
  if((s.bankruptcyRescues??0)>=1)throw Error('The company already used its one reorganization opportunity');
  const n=cloneGame(s),priorDebt=n.loans.reduce((sum,l)=>sum+Math.max(0,l.balance),0);
  const newCapital=money(30_000-n.cash),restructuredDebt=money(priorDebt*.6+newCapital);
  n.cash=30_000;n.loans=[{balance:restructuredDebt,annualRate:.06,remainingMonths:60}];
  n.reputation=Math.max(20,n.reputation-25);n.insolvencyMonths=0;n.bankrupt=false;n.bankruptcyRescues=1;n.pendingDecision=null;
  n.alerts.push(`Borrowed $${newCapital}`);
  n.alerts.push(`Court-approved reorganization: creditors wrote off 40% of prior debt; $${newCapital.toLocaleString('en-US')} rescue capital and one 60-month consolidation loan at 6% APR`);
  return n;
}

export function advanceMonth(s          )           {
  if(s.bankrupt) throw Error('Game over');
  if(s.pendingDecision) throw Error('Resolve the urgent event before advancing');
  const n=cloneGame(s), openingCash=n.cash, pending=n.alerts.splice(0), config=modes[n.mode],previousRegionCount=activeRegionCount(s);
  n.lateGameRisk??={lastCrisisMonth:-100,sequence:0,firstCrisisWarningIssued:false,malwareRecoveryMonths:0,poachingRecoveryMonths:0,poachingHireCap:0,poachingHiresThisMonth:0,retentionPremiumMonthly:0,retentionPremiumMonths:0};
  const savingsActive=Boolean(n.downturnSavingsMonths);
  const plan=activeYearPlan(n,n.month+1),planGrowth=plan==='growth'?1.15:plan==='savings'?.9:1,planChurn=plan==='neighbors'?.78:1,planCheer=plan==='neighbors'?.6:0;
  const scenario=campaignScenarios[n.scenario??'classic'];
  let adds=0,churn=0,revenue=0,networkUpkeep=0,opex=(850*config.operatingMultiplier+s.staff*2400*config.operatingMultiplier+specialistPayroll(n))*scenario.operatingFactor+(n.payrollPremiumMonths?1500:0)+(n.lateGameRisk.retentionPremiumMonths?n.lateGameRisk.retentionPremiumMonthly:0)+(n.readyCrewPlan?readyCrewPlans[n.readyCrewPlan].monthlyCost*config.operatingMultiplier:0);
  for(let region=0;region<Math.ceil(n.districts.length/regionSize);region++){
    if(n.regionManagers?.[region])opex+=regionManagerSalary*config.operatingMultiplier;
    if(n.regionMaintenanceCrews?.[region])opex+=regionalMaintenanceCrewMonthlyCost(n,region);
    if(n.districts.slice(region*regionSize,(region+1)*regionSize).some(d=>d.status==='active'||d.status==='upgrading'))opex+=regionStrategyCosts[regionStrategy(n,region)]*config.operatingMultiplier;
  }
  const events         =[...pending];
  advanceSpeedWaves(n,events,n.districts.filter(d=>d.status==='active'||d.status==='upgrading'));opex+=advanceRegionTwists(n,events);
  advanceRivalReturn(n,events,n.districts.filter(d=>d.status==='active'));
  // Routine board opportunities have a six-month response window. Expiry never
  // interrupts time. Unanswered labor shortages and downturns have consequences.
  n.boardAlerts=(n.boardAlerts??[]).filter(alert=>{
    if(n.month+1-alert.createdMonth<6)return true;
    if(alert.type==='labor'){if(n.safetyGearCharges){n.safetyGearCharges--;events.push('🦺 Safety gear prevented a construction delay.');}else n.laborDelayBuilds=(n.laborDelayBuilds??0)+1;}
    events.push(`⌛ ${alert.title} in ${template(alert.districtId).name}: response window expired`);
    return false;
  });
  const understaffed=staffNeeded(s)>s.staff;
  const welcomeTier=n.discoveryProjectVariants?.townWelcome,welcomeActive=(n.completedDiscoveryProjects??[]).includes('townWelcome');
  for(const d of n.districts) {
    if(d.status==='building') { d.monthsRemaining--; if(d.monthsRemaining===0) {d.status='active'; events.push(`${template(d.id).name} connected`);} }
    if(d.status==='upgrading') {d.monthsRemaining--;if(d.monthsRemaining===0){d.status='active';d.technology=d.upgradeTarget??'fiber';d.upgradeTarget=null;d.assetAgeMonths=0;if(d.speedWish>0||(n.speedWaves?.count??0)>0){d.speedWish=0;d.speedShield=Math.max(d.speedShield??0,(n.speedWaves?.count??0)+1);}d.capacity=template(d.id).premises;d.satisfaction=clamp(d.satisfaction+8,0,100);events.push(`✦ ${template(d.id).name} Fast Fiber conversion completed`);}}
    if((d.status!=='active'&&d.status!=='upgrading') || !d.technology) continue;
    const t=template(d.id),tech=technologies[d.technology],activePrice=prices[effectivePrice(n,d.id)],region=regionIndex(n,d.id),personality=regionPersonality(n,region),demand=regionalDemandFactor(n,region,effectivePrice(n,d.id)),strategy=regionStrategy(n,region),managed=Boolean(n.regionManagers?.[region]),market=Math.max(0,Math.floor(t.premises*(1-t.competitorShare-personality.marketPenalty-d.competitorBonus-rivalMarketShare(n,d.id)*.55)));
    const old=d.subscribers,networkCondition=districtNetworkCondition(d);
    const defenseFactor=strategy==='defense'?.8:1;
    const competitiveChurn=1+d.competitorBonus*7*defenseFactor+rivalMarketShare(n,d.id)*1.5*defenseFactor;
    const cyberRecovery=(n.lateGameRisk.malwareRecoveryMonths??0)>0;
    const temporary=Boolean(d.deferredRepair?.temporaryMonths&&d.deferredRepair.temporaryMonths>0);
    const welcomeSupport=welcomeActive&&welcomeTier!=='pilot';
    const wish=d.status==='active'?speedMood(d):null,speedChurn=wish==='sad'?1+(speedWaveRules.churnBoost[n.mode]??1):1,speedGrowth=wish==='sad'||wish==='meh'?speedWaveRules.growth[wish][n.mode]??1:1;
    const lost=clamp(Math.round(old*(.012*config.churnMultiplier*activePrice.churn)*personality.churnFactor*(d.satisfaction<60?1.5:1)*(1+Math.max(0,70-networkCondition)*.006)*(d.outageMonths>0?(temporary?1.25:2):1)*(understaffed?2:1)*competitiveChurn*(n.downturnMonths?1.3:1)*(cyberRecovery?1.35:1)*(managed?.95:1)*(strategy==='service'?.88:1)*(welcomeSupport?.95:1)*planChurn*speedChurn),0,old);
    const available=Math.max(0,Math.min(d.capacity,market)-(old-lost));
    const coverageBonus=(n.completedDiscoveryProjects??[]).includes('betterCoverage')?(n.discoveryProjectVariants?.betterCoverage==='pilot'?.07:.15):0;
    const acquired=clamp(Math.round(Math.max(0,market-(old-lost))*t.baseAdoption*config.acquisitionMultiplier*scenario.growthFactor*personality.growthFactor*demand*activePrice.attractiveness*(n.shop.marketingMonths>0?1.25:1)*(1+specialistHeadcount(n,'marketing')*.05)*(1+coverageBonus)*(.6+.4*d.satisfaction/100)*(d.outageMonths>0?(temporary?.85:.5):1)*(understaffed?.45:1)*(1-Math.min(.7,d.competitorBonus*2.5))*(n.downturnMonths?.7:1)*(cyberRecovery?.72:1)*(managed?1.04:1)*(strategy==='growth'?1.12:1)*planGrowth*speedGrowth),0,available);
    d.subscribers=old-lost+acquired; adds+=acquired; churn+=lost;
    revenue+=d.subscribers*(t.type==='business'?activePrice.business*personality.revenueFactor:activePrice.residential)*(n.downturnMonths?.93:1);
    const districtRevenue=d.subscribers*(t.type==='business'?activePrice.business*personality.revenueFactor:activePrice.residential)*(n.downturnMonths?.93:1);
    const upkeep=districtRevenue*districtUpkeepRate(d)*config.operatingMultiplier*(strategy==='efficiency'?.9:1)*scenario.operatingFactor;
    networkUpkeep+=upkeep;opex+=(tech.maintenance*config.operatingMultiplier*(strategy==='efficiency'?.9:1))*scenario.operatingFactor+upkeep;
    if(d.contractMonths&&d.contractMonths>0){revenue+=d.contractRevenue??0;opex+=1200;d.contractMonths--;if(d.contractMonths===0)events.push(`🏢 Commercial service contract completed in ${t.name}`);}
    const utilized=d.capacity ? d.subscribers/d.capacity : 0;
    d.satisfaction=clamp(d.satisfaction+(utilized>.9?-3:1)+activePrice.satisfaction*.1+(networkCondition<70?-.45:0)+(d.outageMonths>0?(temporary?-1:-7):0)+(understaffed?-3:0)+(managed?.15:0)+(strategy==='service'?.4:0)-(strategy==='efficiency'?.2:0)+specialistHeadcount(n,'customerSuccess')*.4+(welcomeActive&&(welcomeTier!=='pilot'||d.satisfaction<80)?1:0)+planCheer-(wish==='sad'?.8:0),20,100);
    d.assetAgeMonths=Math.min(240,(d.assetAgeMonths??0)+1);
    if(d.deferredRepair){d.deferredRepair.monthsDeferred++;d.outageMonths=Math.max(1,d.outageMonths);if(d.deferredRepair.temporaryMonths){d.deferredRepair.temporaryMonths--;if(d.deferredRepair.temporaryMonths===0)events.push(`⚠ Temporary restoration expired in ${t.name}. Complete the permanent repair to restore full service.`);}if(d.deferredRepair.monthsDeferred%2===0)events.push(`🔧 REPAIR REMINDER: ${t.name} remains impaired. Permanent restoration costs $${d.deferredRepair.cost.toLocaleString('en-US')}.`);}
    else d.outageMonths=Math.max(0,d.outageMonths-1);
    d.competitorBonus=Math.max(0,money(d.competitorBonus-(strategy==='defense'?.02:.01)));
  }
  const serviceRecovery=n.lateGameRisk.serviceRecovery;
  if(serviceRecovery?.districtIds.length){
    const recoveryIds=[...serviceRecovery.districtIds],stillImpaired=recoveryIds.filter(id=>{const d=n.districts.find(x=>x.id===id);return d&&(d.outageMonths>0||d.deferredRepair);});
    serviceRecovery.districtIds=stillImpaired;n.lateGameRisk.weatherRecoveryDistrictIds=serviceRecovery.kind==='weather'?stillImpaired:[];
    if(!stillImpaired.length){const titles                          ={weather:'Severe weather',poaching:'Staffing',malware:'Cyber',backbone:'Backbone route',equipment:'Equipment replacement',construction:'Conduit repair'};events.push(`✅ ${titles[serviceRecovery.kind]} recovery complete: service restored in ${recoveryIds.length} affected districts`);n.pendingRecoveryNotices??=[];n.pendingRecoveryNotices.push({kind:serviceRecovery.kind,month:n.month+1,affectedDistricts:recoveryIds.length});n.lateGameRisk.serviceRecovery=undefined;}
  }
  if(n.shop.marketingMonths>0){n.shop.marketingMonths--;if(n.shop.marketingMonths===0)events.push('📣 Marketing campaign completed');}
  if(n.payrollPremiumMonths){n.payrollPremiumMonths--;if(n.payrollPremiumMonths===0)events.push('👷 Labor retention bonuses completed');}
  if(n.lateGameRisk.retentionPremiumMonths){n.lateGameRisk.retentionPremiumMonths--;if(!n.lateGameRisk.retentionPremiumMonths)n.lateGameRisk.retentionPremiumMonthly=0;}
  if(n.lateGameRisk.malwareRecoveryMonths){n.lateGameRisk.malwareRecoveryMonths--;if(!n.lateGameRisk.malwareRecoveryMonths){events.push('🛡️ Cyber recovery complete: normal provisioning, billing, and customer support are restored');n.pendingRecoveryNotices??=[];n.pendingRecoveryNotices.push({kind:'malware',month:n.month+1});}}
  if(n.lateGameRisk.poachingRecoveryMonths){n.lateGameRisk.poachingRecoveryMonths--;n.lateGameRisk.poachingRecoveryElapsedMonths=(n.lateGameRisk.poachingRecoveryElapsedMonths??0)+1;if(n.lateGameRisk.poachingRecoveryMonths>0&&n.lateGameRisk.poachingRecoveryElapsedMonths%6===0)n.lateGameRisk.poachingHiresThisMonth=0;if(!n.lateGameRisk.poachingRecoveryMonths){n.lateGameRisk.poachingHireCap=0;n.lateGameRisk.poachingHiresThisMonth=0;events.push('👷 Emergency recruiting restrictions lifted; normal hiring is available');n.pendingRecoveryNotices??=[];n.pendingRecoveryNotices.push({kind:'poaching',month:n.month+1});}}
  if(n.downturnMonths){n.downturnMonths--;if(n.downturnMonths===0)events.push('📈 Economic downturn ended; market conditions are recovering');}
  if(n.downturnSavingsMonths){n.downturnSavingsMonths--;}
  // Rivals have individual cash reserves, visible construction, and delayed activation.
  const rivalImpact=advanceRivals(n,events);
  churn+=rivalImpact.lost;revenue-=rivalImpact.revenueLost;opex-=rivalImpact.opexSaved;
  // Optional M&A offers live on the district map and never pause the clock until opened.
  if(n.acquisitionOffer&&n.month+1>=n.acquisitionOffer.expiresMonth){events.push(`⌛ Acquisition opportunity for ${n.acquisitionOffer.companyName} expired`);n.acquisitionOffer=null;n.pendingAcquisitionReveal=false;}
  if(!n.acquisitionOffer&&canScoutAcquisitions(n)&&n.month+1-(n.lastAcquisitionOfferMonth??-100)>=12){
    const candidates=n.districts.filter(d=>d.status==='unserved');
    if(candidates.length){
      const target=candidates[Math.floor(nextRandom(n)*candidates.length)],t=template(target.id),cash=n.cash;
      const tierRoll=nextRandom(n),tierRanges={'tuck-in':{min:.08,max:.15,count:[1,2]},regional:{min:.20,max:.35,count:[3,5]},major:{min:.40,max:.60,count:[5,8]}};let dealTier=cash<1_000_000||tierRoll<.45?'tuck-in':tierRoll<.82?'regional':'major';while(tierRanges[dealTier].count[0]>candidates.length)dealTier=dealTier==='major'?'regional':'tuck-in';const range=tierRanges[dealTier],wanted=range.count[0]+Math.floor(nextRandom(n)*(range.count[1]-range.count[0]+1)),regionTargets=candidates.filter(d=>regionIndex(n,d.id)===regionIndex(n,target.id)),pool=regionTargets.length>=wanted?regionTargets:candidates,shuffled=[...pool];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(nextRandom(n)*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}const districtIds=[target.id,...shuffled.filter(d=>d.id!==target.id).slice(0,Math.max(0,Math.min(wanted,pool.length)-1)).map(d=>d.id)];
      const technology           =nextRandom(n)<.2?'fiber':nextRandom(n)<.65?'coax':'wireless';
      const targets=districtIds.map(districtId=>{const place=template(districtId),capacity=Math.max(1,Math.floor(place.premises*technologies[technology].capacityRatio)),subscribers=Math.max(1,Math.min(capacity,Math.floor(place.premises*(1-place.competitorShare)*(.65+nextRandom(n)*.2))));return {districtId,capacity,subscribers};}),subscribers=targets.reduce((sum,d)=>sum+d.subscribers,0),capacity=targets.reduce((sum,d)=>sum+d.capacity,0);
      const roll=nextRandom(n),quality                            =roll<.38?'value':roll<.75?'standard':'premium';
      const factor=quality==='value'?.75:quality==='premium'?1.25:1,scenario=campaignScenarios[n.scenario??'classic'],mode=modes[n.mode],replacementValue=districtIds.reduce((sum,id)=>sum+projectCost(n,id,technology),0),monthlyContribution=targets.reduce((sum,target)=>{const place=template(target.districtId),region=regionPersonality(n,regionIndex(n,target.districtId)),price=prices[effectivePrice(n,target.districtId)],revenue=target.subscribers*(place.type==='business'?price.business*region.revenueFactor:price.residential),cost=(technologies[technology].maintenance+revenue*districtUpkeepRate({assetAgeMonths:0}))*mode.operatingMultiplier*scenario.operatingFactor;return sum+revenue-cost;},0),basePrice=money(Math.round((replacementValue*.8+Math.max(0,monthlyContribution)*12)*factor/1000)*1000),share=range.min+nextRandom(n)*(range.max-range.min),cashScale=money(Math.round(cash*share/10000)*10000),askingPrice=Math.max(basePrice,cashScale);
      const cashPremium=money(Math.max(0,askingPrice-basePrice));
      const names=['ValleyLink Communications','Pioneer Regional Internet','Horizon Broadband','Oakline Networks','Blue Ridge Connect'];
      n.acquisitionOffer={districtId:target.id,districtIds,targets,dealTier,companyName:names[Math.floor(nextRandom(n)*names.length)],technology,subscribers,capacity,askingPrice,basePrice,cashPremium,createdMonth:n.month+1,expiresMonth:n.month+7,quality};
      n.pendingAcquisitionReveal=true;
      n.lastAcquisitionOfferMonth=n.month+1;
      events.push(`🏢 Acquisition target identified in ${t.name}: review the map icon or M&A desk`);
    }
  }
  // Occasional upbeat milestone with a player-controlled investment decision.
  if(!n.pendingDecision && (n.month+1)%9===0){const targets=n.districts.filter(d=>d.status==='active');if(targets.length){const d=targets[Math.floor(nextRandom(n)*targets.length)];addBoardAlert(n,{type:'opportunity',districtId:d.id,title:'Community partnership opportunity!',description:`The neighborhood association in ${template(d.id).name} invited your ISP to sponsor a broadband event. This could strengthen customer loyalty and local reputation.`,cost:3500});events.push(`🤝 Community partnership invitation in ${template(d.id).name}: available on the map`);}}
  // Rotate through five larger story events on months 5, 11, 17, 23, 29, then repeat.
  if(!n.pendingDecision && n.month+1>=5 && (n.month+1-5)%6===0){
    const targets=n.districts.filter(d=>d.status==='active');
    if(targets.length){const types                 =['housing','contract','labor','downturn','grant'];const kind=types[(n.worldEventIndex??0)%types.length];
      const d=targets[Math.floor(nextRandom(n)*targets.length)];n.worldEventIndex=(n.worldEventIndex??0)+1;
      const content={housing:['New housing development!','A developer is planning 160 new homes beside this district. Bid for exclusive network access before a rival provider signs the deal.'],contract:['Major business contract!','A regional business wants a 12-month managed connection. Submit a competitive proposal for recurring service revenue.'],labor:['Construction labor shortage!','Skilled technicians are scarce. Your next build could face delays unless you invest in workforce retention or contract crews.'],downturn:['Economic downturn!','Consumer budgets are tightening for six months. Churn is rising and subscriber acquisition and revenue are under pressure. Choose a survival strategy.'],grant:['Broadband grant competition!','A government expansion grant is open. Prepare a conservative or ambitious application, paying a nonrefundable fee for a chance at nonrepayable capital.']}                                          ;
      addBoardAlert(n,{type:kind,districtId:d.id,title:content[kind][0],description:content[kind][1],cost:0});
      if(kind==='downturn')n.downturnMonths=6;
      events.push(`📣 ${content[kind][0]} Select the district icon to respond`);
    }
  }
  // Major incident pressure follows the network as it grows, rather than waiting
  // for a cash milestone. Give players a month of notice, then guarantee one
  // manageable first incident once the company has a real operating footprint.
  const activeNetwork=n.districts.filter(d=>d.status==='active'||d.status==='upgrading');
  const weatherTargets=activeNetwork.filter(d=>!d.deferredRepair&&d.outageMonths===0);
  const risk=n.lateGameRisk;
  const agedNetwork=activeNetwork.filter(d=>(d.assetAgeMonths??0)>=36).length;
  const recoveryInProgress=risk.malwareRecoveryMonths>0||risk.poachingRecoveryMonths>0||(risk.serviceRecovery?.districtIds.length??0)>0||(risk.weatherRecoveryDistrictIds?.length??0)>0||(n.pendingRecoveryNotices?.length??0)>0;
  if(!risk.firstCrisisWarningIssued&&risk.sequence===0&&n.month+1>=7&&activeNetwork.length>=3){
    risk.firstCrisisWarningIssued=true;
    events.push('⚠️ Your network is growing. A major incident may arrive soon; keep a cash reserve and maintain older equipment.');
  }
  const firstIncidentReady=risk.sequence===0&&n.month+1>=8&&activeNetwork.length>=4&&n.cash>=50_000;
  const recurringRiskReady=risk.sequence>0&&(activeNetwork.length>=6||agedNetwork>=3);
  if(!n.pendingDecision&&!recoveryInProgress&&n.cash>=50_000&&(firstIncidentReady||recurringRiskReady)){
    const elapsed=n.month+1-risk.lastCrisisMonth;
    const incidentChance=Math.min(.14,.05+activeNetwork.length*.002+agedNetwork*.003);
    if(firstIncidentReady||(elapsed>=18&&(elapsed>=30||nextRandom(n)<incidentChance))){
      const eligibleKinds             =[...(weatherTargets.length>=2?['weather'         ]:[]),...(n.staff>=8?['poaching'         ]:[]),'malware','backbone','equipment','construction'];
      risk.lastCrisisByKind??={};
      const availableKinds=eligibleKinds.filter(kind=>n.month+1-(risk.lastCrisisByKind?.[kind]??-100)>=30);
      if(availableKinds.length){
      const kind=availableKinds[Math.floor(nextRandom(n)*availableKinds.length)];
      const scale=Math.max(n.cash,Math.max(0,revenue)*12,activeNetwork.length*1_000_000,3_000_000);
      const severity=scale>=100_000_000||activeNetwork.length>=30||agedNetwork>=12?3:scale>=20_000_000||activeNetwork.length>=12||agedNetwork>=5?2:1;
      const regionPools=[...new Set(activeNetwork.map(d=>regionIndex(n,d.id)))].map(region=>activeNetwork.filter(d=>regionIndex(n,d.id)===region));
      const constructionPool=regionPools.filter(group=>group.length>=2);
      const constructionTargets=constructionPool.length?constructionPool[Math.floor(nextRandom(n)*constructionPool.length)]:activeNetwork;
      const targets=kind==='weather'?weatherTargets:kind==='construction'?constructionTargets:activeNetwork;
      const affectedCount=Math.min(targets.length,Math.max(2,Math.ceil(targets.length*(severity===3?.28:.2))));
      const selected=[...targets].map(d=>({d,key:nextRandom(n)})).sort((a,b)=>a.key-b.key).slice(0,affectedCount).map(x=>x.d);
      const recoveryCards=[-2,-1,1,2,3];for(let i=recoveryCards.length-1;i>0;i--){const j=Math.floor(nextRandom(n)*(i+1));[recoveryCards[i],recoveryCards[j]]=[recoveryCards[j],recoveryCards[i]];}
      const story={
        weather:['Regional severe weather','A powerful wind-and-rain system has damaged aerial lines, backup power, and roadside network cabinets across several connected neighborhoods. Crews can restore the most important routes first, but the full footprint will take time.'],
        poaching:['Competitor poaching campaign','A rival is targeting experienced field engineers with signing bonuses. Departures would slow repairs and expansion; counteroffers can retain key people, while rebuilding the crew will take time.'],
        malware:['Cyber incident in business systems','Malware has disrupted customer provisioning, dispatch, and billing tools. Network traffic is still flowing, but service changes and support work are delayed while systems are isolated and restored.'],
        backbone:['Regional backbone route failure','A critical upstream route has failed, reducing service across multiple neighborhoods. Temporary capacity is available at a premium, while slower rerouting keeps essential traffic moving first.'],
        equipment:['Network equipment defect recall','A hardware defect has appeared in equipment installed across several neighborhoods. The vendor has a fix, but replacing the affected batch will take time and can strain the repair budget.'],
        construction:['Third-party construction damages fiber conduit','A nearby construction crew has cut a shared underground conduit. Several connected neighborhoods are impaired; emergency crews can restore it quickly, or temporary routing can bridge the gap.'],
      }[kind];
      const first=selected[0];
      n.pendingDecision={type:'crisis',districtId:first.id,title:story[0],description:story[1],cost:0,crisis:{kind,severity,affectedDistrictIds:selected.map(d=>d.id),recoveryCards}};
      risk.lastCrisisMonth=n.month+1;risk.lastCrisisByKind[kind]=n.month+1;risk.sequence++;
      events.push(`🚨 ${story[0]}: major incident response required`);
      }
    }
  }
  // Keep damage meaningful but spaced out. After a quiet stretch, schedule a repair decision
  // so unlucky random rolls cannot make the entire mechanic effectively disappear.
  const eligible=n.districts.filter(d=>(d.status==='active'||d.status==='upgrading')&&!d.deferredRepair&&d.outageMonths===0);
  const elapsed=n.lastIncidentMonth<0?n.month-2:n.month+1-n.lastIncidentMonth;
  const repairChance=regionalRoutineRepairChance(n),forcedRepairInterval=regionalRoutineRepairInterval(n);
  if(!n.pendingDecision && eligible.length && n.month+1>=6 && elapsed>=6 && (elapsed>=forcedRepairInterval || nextRandom(n)<repairChance)) {
    const kind=Math.floor(nextRandom(n)*2);
    // Storms can strike any technology. Equipment failures favor the less reliable networks.
    const weights=eligible.map(d=>kind===0?1:Math.max(.001,1-technologies[d.technology ].reliability)*(1+Math.max(0,(d.assetAgeMonths??0)-24)/48));
    let draw=nextRandom(n)*weights.reduce((sum,w)=>sum+w,0),index=0;
    for(;index<weights.length-1;index++){draw-=weights[index];if(draw<0)break;}
    const d=eligible[index];
    // Incident frequency is fixed; only the $1,000–$15,000 repair ceiling scales with active districts.
    const ceiling=repairCostCeiling(n.districts.filter(x=>x.status==='active'||x.status==='upgrading').length);
    const repairCost=1000+Math.floor(nextRandom(n)*((ceiling-1000)/100+1))*100;
    n.lastIncidentMonth=n.month+1;
    if(kind===0){n.pendingDecision={type:'storm',districtId:d.id,title:'Storm damage!',description:`Heavy winds damaged network equipment in ${template(d.id).name}. Dispatch a repair crew or risk a prolonged outage and customer losses.`,cost:repairCost};events.push(`⚠ Storm damage in ${template(d.id).name}: decision required`);}
    else {n.pendingDecision={type:'failure',districtId:d.id,title:'Critical equipment failure!',description:`A major network component failed in ${template(d.id).name}. Replace it or accept outages and customer churn.`,cost:repairCost};events.push(`⚠ Equipment failure in ${template(d.id).name}: decision required`);}
  }
  // Fixed-payment amortization with final-payment rounding adjustment.
  let interest=0,principalPaid=0;
  for(const loan of n.loans) {
    if(loan.balance<=0) continue;
    const r=loan.annualRate/12, months=loan.remainingMonths;
    const dueInterest=money(loan.balance*r);
    const rawPayment=r===0?loan.balance/months:loan.balance*r/(1-Math.pow(1+r,-months));
    const duePrincipal=Math.min(loan.balance,Math.max(0,money(rawPayment)-dueInterest));
    interest+=dueInterest; principalPaid+=duePrincipal;
    loan.balance=money(loan.balance-duePrincipal); loan.remainingMonths--;
    if(loan.remainingMonths===0 && loan.balance>0) { principalPaid+=loan.balance; loan.balance=0; }
  }
  // Casual late game: a large network carries regional overhead (billing, support, compliance) that grows
  // from month 49 to month 84, so cash stays meaningful instead of piling up.
  if(n.mode==='casual'&&n.month>=48&&revenue>0){const share=casualOverheadShare*Math.min(1,(n.month-47)/36);opex+=revenue*share;if(n.month===48)events.push(`📈 Regional overhead begins: billing, support and compliance now cost a share of revenue, rising to ${Math.round(casualOverheadShare*100)}% by year 7.`);}
  if(savingsActive){opex*=.85;networkUpkeep*=.85;}
  // Year plan: growth pays for neighborhood flyers, happy neighbors pays for a thank-you program, savings trims costs.
  if(plan==='growth')opex+=revenue*.007;else if(plan==='neighbors')opex+=revenue*.005;else if(plan==='savings')opex*=.95;
  const operatingExpenses=money(opex), operatingCashFlow=money(revenue-operatingExpenses);
  n.cash=money(n.cash+operatingCashFlow-interest-principalPaid);
  n.month++;
  if(n.discoveryProject){n.discoveryProject.monthsRemaining--;if(n.discoveryProject.monthsRemaining<=0){const finished=n.discoveryProject.kind,tier=n.discoveryProject.tier??'standard';n.discoveryProject=null;n.completedDiscoveryProjects??=[];n.discoveryProjectVariants??={};n.discoveryProjectVariants[finished]=tier;if(!n.completedDiscoveryProjects.includes(finished))n.completedDiscoveryProjects.push(finished);n.facilityNotices??=[];n.facilityNotices.push(`project:${finished}`);events.push(`🔬 Discovery Center project completed: ${discoveryProjects[finished].name}`);}}
  recordRegionalPerformance(n);
  const subscribers=n.districts.reduce((sum,d)=>sum+d.subscribers,0);
  // Capital spending and new borrowing happened between months; journal them explicitly.
  const priorCash=n.history.length?n.history[n.history.length-1].closingCash:Math.round(modes[n.mode].openingCash*campaignScenarios[n.scenario??'classic'].cashFactor);
  const interimChange=money(openingCash-priorCash);
  const netBorrow=events.filter(e=>e.startsWith('Borrowed $')).reduce((sum,e)=>sum+Number(e.slice(10)),0);
  const grantProceeds=n.grantProceedsPending??0;n.grantProceedsPending=0;
  const challengeProceeds=n.challengeProceedsPending??0;n.challengeProceedsPending=0;
  const capitalSpending=money(Math.max(0,netBorrow+grantProceeds+challengeProceeds-interimChange));
  const ledger       ={month:n.month,openingCash:priorCash,revenue:money(revenue),operatingExpenses,operatingCashFlow,networkUpkeep:money(networkUpkeep),capitalSpending,loanProceeds:netBorrow,grantProceeds,challengeProceeds,interest:money(interest),principal:money(principalPaid),closingCash:n.cash,subscriberAdds:adds,churn,subscribers,events};
  // The journal identity is checked rather than silently balancing with a plug.
  const expected=money(priorCash+operatingCashFlow-capitalSpending+netBorrow+grantProceeds+challengeProceeds-interest-principalPaid);
  if(Math.abs(expected-n.cash)>.011) throw Error(`Ledger mismatch: ${expected} vs ${n.cash}`);
  n.history.push(ledger);
  updateCareer(n,ledger.events);
  updateMetricMilestones(n,ledger.events);
  // A new company gets six months after its first customers before unpaid months count toward bankruptcy,
  // so an over-eager opening is not bankrupted before its first neighborhood has had time to grow.
  if(n.firstEarningMonth===undefined&&n.history.some(h=>h.subscribers>0))n.firstEarningMonth=n.history.find(h=>h.subscribers>0).month;
  const networkUnderway=n.districts.some(d=>d.status!=='unserved');
  const insolvencyCounts=!networkUnderway||(n.firstEarningMonth!==undefined&&n.month-n.firstEarningMonth>=6);
  n.insolvencyMonths=n.cash<0?(insolvencyCounts?n.insolvencyMonths+1:n.insolvencyMonths):0;
  if(n.insolvencyMonths>=3 && n.mode==='balanced') {n.bankrupt=true;ledger.events.push('Bankruptcy: obligations unpaid for three consecutive months');}
  else if(n.insolvencyMonths>=3 && n.mode==='casual') {
    // The rescue must actually restore positive working capital. Consolidate it
    // into an existing obligation when all three lending slots are occupied.
    const rescue=money(25_000-n.cash);n.cash=25_000;ledger.closingCash=n.cash;ledger.loanProceeds+=rescue;n.insolvencyMonths=0;
    ledger.events.push(`Casual rescue financing: $${rescue.toLocaleString('en-US')} to restore $25,000 in working capital`);
    if(activeLoanCount(n)<3)n.loans.push({balance:rescue,annualRate:0,remainingMonths:60});
    else{const loan=n.loans.find(l=>l.balance>0) ;loan.balance=money(loan.balance+rescue);loan.remainingMonths=Math.max(loan.remainingMonths,60);}
  }
  n.communityStories??=[];
  for(const story of n.communityStories){
    if(story.status==='pending'&&n.month>=story.expiresMonth){story.status='expired';story.resolvedMonth=n.month;ledger.events.push(`⌛ ${story.resident}'s community invitation expired`);}
  }
  const active=n.districts.filter(d=>d.status==='active'||d.status==='upgrading');
  if(active.length&&n.month>=12&&n.month-(n.lastCommunityStoryMonth??0)>=communityStoryCooldown&&!n.communityStories.some(story=>story.status==='pending')){
    // Alternate fresh neighborhoods with follow-ups so returning residents
    // remain recognizable without depriving newly built districts of stories.
    const priorIds=new Set(n.communityStories.map(story=>story.districtId));
    const returning=n.communityStories.length%2===1;
    const candidates=active.filter(d=>returning?priorIds.has(d.id):!priorIds.has(d.id));
    const pool=candidates.length?candidates:active;
    const district=pool[Math.floor(n.month/communityStoryCooldown)%pool.length];
    const chapter=nextCommunityStory(n,district.id);
    const story               ={id:(n.communityStorySeq??0)+1,...chapter,createdMonth:n.month,expiresMonth:n.month+12,status:'pending'};
    n.communityStorySeq=story.id;n.communityStories.push(story);n.lastCommunityStoryMonth=n.month;
    ledger.events.push(`🏘 Town Hall invitation from ${story.resident} in ${template(district.id).name}`);
  }
  n.communityStories=n.communityStories.slice(-18);
  n.unlockedFacilities??=[];n.facilityNotices??=[];const currentRegionCount=activeRegionCount(n);
  for(const [key,threshold] of [['discovery',5],['readyCrew',6]]         ){if(previousRegionCount<threshold&&currentRegionCount>=threshold&&!n.unlockedFacilities.includes(key)){n.unlockedFacilities.push(key);n.facilityNotices.push(`unlock:${key}`);}}
  if(!n.bankrupt)updateVictory(n);
  prepareRecruitmentOffer(n);
  prepareInfrastructureUpgradeOffer(n);
  return n;
}

export function grantInventoryItem(s          ,item                                                                   )           { if(!item.id||!item.name||!Number.isInteger(item.quantity??1)||(item.quantity??1)<1)throw Error('Invalid inventory item');const n=cloneGame(s);n.inventory??=[];const existing=n.inventory.find(x=>x.id===item.id);if(existing)existing.quantity+=item.quantity??1;else n.inventory.push({id:item.id,name:item.name,icon:item.icon,quantity:item.quantity??1,description:item.description,source:item.source,acquiredMonth:n.month});return n; }
export function consumeInventoryItem(s          ,id       ,quantity=1)           { if(!Number.isInteger(quantity)||quantity<1)throw Error('Invalid item quantity');const n=cloneGame(s);n.inventory??=[];const item=n.inventory.find(x=>x.id===id);if(!item||item.quantity<quantity)throw Error('Not enough items in inventory');item.quantity-=quantity;n.inventory=n.inventory.filter(x=>x.quantity>0);return n; }
export function serialize(s          )        { return JSON.stringify(s); }
function restoreAcquisitionRecords(s          )      {
  if(Array.isArray(s.acquisitionRecords)){
    s.acquisitionRecords=s.acquisitionRecords.filter(r=>r&&typeof r.companyName==='string'&&typeof r.districtId==='string'&&Number.isFinite(r.acquiredMonth)&&Number.isFinite(r.purchasePrice)&&Number.isFinite(r.initialSubscribers));
    return;
  }
  // Older saves kept the completed-deal details in the monthly journal event.
  // Rebuild the portfolio from those entries when possible so existing runs retain their history.
  const templates=[...districtTemplates,...(s.frontierTemplates??[])],records                    =[];
  const entries=[...(s.history??[]).flatMap(row=>row.events.map(event=>({event,month:row.month}))),...(s.alerts??[]).map(event=>({event,month:s.month}))];
  for(const {event,month} of entries){
    if(!event.startsWith('🏢 Acquired '))continue;
    const detail=event.slice('🏢 Acquired '.length),target=templates.find(t=>detail.includes(` in ${t.name}:`));
    if(!target)continue;
    const marker=` in ${target.name}:`,split=detail.indexOf(marker),companyName=detail.slice(0,split),match=detail.slice(split+marker.length).match(/^\s*([\d,]+) subscribers for \$([\d,]+)(?: plus \$([\d,]+) due diligence)?/);
    if(!companyName||!match||records.some(r=>r.companyName===companyName&&r.districtId===target.id&&r.acquiredMonth===month))continue;
    records.push({districtId:target.id,companyName,acquiredMonth:month,purchasePrice:Number(match[2].replaceAll(',',''))+Number((match[3]??'0').replaceAll(',','')),initialSubscribers:Number(match[1].replaceAll(',',''))});
  }
  s.acquisitionRecords=records;
}
export function deserialize(raw       )           { const s=JSON.parse(raw)             ; if(s.version!==1 || !modes[s.mode] || !Array.isArray(s.districts)) throw Error('Invalid save format');
  // Speed Waves never look backward: a save made before them gets its first wave at least 3 months after load.
  if(!s.speedWaves||!Number.isInteger(s.speedWaves.count)||!Number.isInteger(s.speedWaves.nextMonth))s.speedWaves={count:0,nextMonth:Math.max(speedWaveRules.firstMonth,(s.month??0)+speedWaveRules.heraldMonths),heralded:false};
  // The Rival Returns never looks backward either: an older save gets its first rumor at least 3 months after load.
  {const r=s.rivalReturn,ok=r&&Number.isInteger(r.count)&&Number.isInteger(r.nextMonth)&&(r.active===null||(r.active&&Array.isArray(r.active.billboards)&&Array.isArray(r.active.answered)&&Number.isInteger(r.active.endMonth)));
   if(!ok)s.rivalReturn={count:0,nextMonth:Math.max(rivalReturnRules.firstMonth,(s.month??0)+rivalReturnRules.heraldMonths+3),heralded:false,active:null};
   else if(r.active){const ids=new Set(s.districts.map(d=>d.id));r.active.billboards=r.active.billboards.filter(x=>ids.has(x));r.active.answered=r.active.answered.filter(x=>ids.has(x));}}
  // Year in Review never looks backward: a loaded save counts every finished year as reviewed.
  s.yearReviewsDone=Number.isInteger(s.yearReviewsDone)?s.yearReviewsDone:Math.floor((s.month??0)/12);if(s.yearPlan&&(!yearPlans[s.yearPlan.focus]||!Number.isInteger(s.yearPlan.startMonth)||!Number.isInteger(s.yearPlan.endMonth)))s.yearPlan=null;
  for(const d of s.districts)d.assetAgeMonths=Number.isFinite(d.assetAgeMonths)?Math.max(0,Math.min(240,Math.floor(d.assetAgeMonths ))):0;
  const hadFacilityProgress=Array.isArray(s.unlockedFacilities);s.facilityNotices=Array.isArray(s.facilityNotices)?s.facilityNotices.filter(x=>typeof x==='string'&&/^(unlock:(discovery|readyCrew)|project:(fasterCrews|betterCoverage|townWelcome))$/.test(x)):[];s.unlockedFacilities=Array.isArray(s.unlockedFacilities)?[...new Set(s.unlockedFacilities.filter(x=>x==='discovery'||x==='readyCrew'))]:[];s.completedDiscoveryProjects=Array.isArray(s.completedDiscoveryProjects)?[...new Set(s.completedDiscoveryProjects.filter((x)                          =>Object.hasOwn(discoveryProjects,x)))]:[];if(!s.discoveryProject||!Object.hasOwn(discoveryProjects,s.discoveryProject.kind)||!Number.isInteger(s.discoveryProject.monthsRemaining)||s.discoveryProject.monthsRemaining<1||s.completedDiscoveryProjects.includes(s.discoveryProject.kind))s.discoveryProject=null;if(!s.readyCrewPlan||!Object.hasOwn(readyCrewPlans,s.readyCrewPlan))s.readyCrewPlan=null;if(!hadFacilityProgress){const regions=activeRegionCount(s);if(regions>=5){s.unlockedFacilities.push('discovery');s.facilityNotices.push('unlock:discovery');}if(regions>=6){s.unlockedFacilities.push('readyCrew');s.facilityNotices.push('unlock:readyCrew');}}
  s.discoveryProjectVariants=Object.fromEntries(Object.entries(s.discoveryProjectVariants??{}).filter(([kind,tier])=>Object.hasOwn(discoveryProjects,kind)&&Object.hasOwn(discoveryProjectTiers,tier)))                                                              ;for(const kind of s.completedDiscoveryProjects??[])s.discoveryProjectVariants[kind]??='standard';if(s.discoveryProject){if(!Object.hasOwn(discoveryProjectTiers,s.discoveryProject.tier))s.discoveryProject.tier='standard';if(!Number.isFinite(s.discoveryProject.investment)||s.discoveryProject.investment<0)s.discoveryProject.investment=discoveryProjectCost(s,s.discoveryProject.kind,s.discoveryProject.tier);}
  s.scenario=s.scenario&&Object.hasOwn(campaignScenarios,s.scenario)?s.scenario:'classic';
  s.regionHistory=Array.isArray(s.regionHistory)?s.regionHistory.filter(row=>Number.isInteger(row?.month)&&Array.isArray(row?.regions)&&row.month<=s.month).slice(-regionTrendMonths):[];
  s.regionPrices=Object.fromEntries(Object.entries(s.regionPrices??{}).filter(([key,value])=>/^\d+$/.test(key)&&Number(key)<Math.ceil(s.districts.length/regionSize)&&Object.hasOwn(prices,value)));
  s.regionManagers=Object.fromEntries(Object.entries(s.regionManagers??{}).filter(([key,value])=>/^\d+$/.test(key)&&Number(key)<Math.ceil(s.districts.length/regionSize)&&value===true));
  s.regionMaintenanceCrews=Object.fromEntries(Object.entries(s.regionMaintenanceCrews??{}).filter(([key,value])=>/^\d+$/.test(key)&&Number(key)<Math.ceil(s.districts.length/regionSize)&&value===true));
  s.regionStrategies=Object.fromEntries(Object.entries(s.regionStrategies??{}).filter(([key,value])=>/^\d+$/.test(key)&&Number(key)<Math.ceil(s.districts.length/regionSize)&&Object.hasOwn(regionStrategyCosts,value)));
  s.companyName??='Beacon Broadband';s.companyLogo??='⚡';
  s.communityStories=Array.isArray(s.communityStories)?s.communityStories.filter(story=>story&&Number.isInteger(story.id)&&s.districts.some(d=>d.id===story.districtId)&&['pending','resolved','expired'].includes(story.status)).slice(-18):[];
  s.communityStorySeq??=Math.max(0,...s.communityStories.map(story=>story.id));s.lastCommunityStoryMonth??=s.communityStories.at(-1)?.createdMonth??0;
  if(!s.victory)s.victory={...initialVictoryState(),lastEvaluatedMonth:s.month};
  else {const fresh=initialVictoryState();s.victory.streaks={...fresh.streaks,...s.victory.streaks};s.victory.achieved=Object.fromEntries(Object.entries(s.victory.achieved??{}).filter(([kind,month])=>victoryKinds.includes(kind               )&&Number.isInteger(month)&&month>=0&&month<=s.month));s.victory.lastEvaluatedMonth=Math.min(s.month,Math.max(0,s.victory.lastEvaluatedMonth??s.month));if(s.victory.finale&&!['pending','endless'].includes(s.victory.finale.disposition))delete s.victory.finale;}
  if(!s.victory.finale&&victoryKinds.every(kind=>s.victory .achieved[kind]!==undefined))s.victory.finale={completedMonth:s.month,disposition:'pending',legacy:captureVictoryLegacy(s)};
  s.inventory=Array.isArray(s.inventory)?s.inventory.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&Number.isInteger(x.quantity)&&x.quantity>0):[];s.mapDiscoveries=Array.isArray(s.mapDiscoveries)?[...new Set(s.mapDiscoveries.filter(x=>typeof x==='string'))]:[];s.mapFindLocations=Object.fromEntries(Object.entries(s.mapFindLocations??{}).filter(([id,districtId])=>typeof id==='string'&&typeof districtId==='string'&&s.districts.some(d=>d.id===districtId)));s.territoryStockPeriod??=Math.floor(s.month/3);s.territoryPurchases??={};s.constructionPermitCredits??=0;s.safetyGearCharges??=0;s.staff??=1;s.pendingDecision??=null;s.pendingRecruitmentOffer??=null;s.recruiterDeclinedNeed=Number.isInteger(s.recruiterDeclinedNeed)&&s.recruiterDeclinedNeed >0?s.recruiterDeclinedNeed:null;if(!Number.isInteger(s.recruiterLastInteractionMonth))s.recruiterLastInteractionMonth=s.recruiterDeclinedNeed!==null?s.month:null;s.infrastructureEngineerLastInteractionMonth=Number.isInteger(s.infrastructureEngineerLastInteractionMonth)?s.infrastructureEngineerLastInteractionMonth:null;s.infrastructureEngineerDeclinedCount=Number.isInteger(s.infrastructureEngineerDeclinedCount)&&s.infrastructureEngineerDeclinedCount >=0?s.infrastructureEngineerDeclinedCount:null;s.greenfieldRetryMonth=Number.isInteger(s.greenfieldRetryMonth)&&s.greenfieldRetryMonth >=s.month?s.greenfieldRetryMonth:null;s.boardAlerts??=[];s.boardAlertSeq??=0;s.lastIncidentMonth??=-100;s.expansion??=0;s.reputation??=70;s.frontierTemplates??=[];s.shop??=newShop();{const ok=vehicleCatalog.map(v=>v.id),own=Array.isArray(s.shop.vehicles)?s.shop.vehicles.filter(v=>ok.includes(v)):[];if(!own.includes('bucket'))own.unshift('bucket');s.shop.vehicles=[...new Set(own)];if(!own.includes(s.shop.vehicle))s.shop.vehicle='bucket';}s.rivals??=newRivals();s.constructionSeed??=s.seed;s.constructionDraws??={};s.uiPalette=['harbor','violet','ocean'].includes(s.uiPalette??'')?s.uiPalette:'harbor';s.bankruptcyRescues??=0;s.worldEventIndex??=0;s.laborDelayBuilds??=0;s.payrollPremiumMonths??=0;s.downturnMonths??=0;s.downturnSavingsMonths??=0;s.grantProceedsPending??=0;s.challengeProceedsPending??=0;s.challengeLastPlayed??={};s.lateGameRisk={lastCrisisMonth:-100,lastCrisisByKind:{},sequence:0,firstCrisisWarningIssued:s.lateGameRisk?.firstCrisisWarningIssued??((s.lateGameRisk?.sequence??0)>0),malwareRecoveryMonths:0,poachingRecoveryMonths:0,poachingHireCap:0,poachingHiresThisMonth:0,poachingRecoveryElapsedMonths:0,poachingLastRecruiterOfferWindow:0,retentionPremiumMonthly:0,retentionPremiumMonths:0,...s.lateGameRisk};if(typeof s.lateGameRisk.firstCrisisWarningIssued!=='boolean')s.lateGameRisk.firstCrisisWarningIssued=s.lateGameRisk.sequence>0;const crisisKinds             =['weather','poaching','malware','backbone','equipment','construction'];s.lateGameRisk.lastCrisisByKind=Object.fromEntries(Object.entries(s.lateGameRisk.lastCrisisByKind??{}).filter(([kind,month])=>crisisKinds.includes(kind              )&&Number.isInteger(month)&&month<=s.month))                                      ;s.lateGameRisk.weatherRecoveryDistrictIds=Array.isArray(s.lateGameRisk.weatherRecoveryDistrictIds)?s.lateGameRisk.weatherRecoveryDistrictIds.filter(id=>s.districts.some(d=>d.id===id)):[];if(s.lateGameRisk.serviceRecovery&&crisisKinds.includes(s.lateGameRisk.serviceRecovery.kind)&&Array.isArray(s.lateGameRisk.serviceRecovery.districtIds))s.lateGameRisk.serviceRecovery.districtIds=s.lateGameRisk.serviceRecovery.districtIds.filter(id=>s.districts.some(d=>d.id===id));else if(s.lateGameRisk.weatherRecoveryDistrictIds.length)s.lateGameRisk.serviceRecovery={kind:'weather',districtIds:[...s.lateGameRisk.weatherRecoveryDistrictIds]};else s.lateGameRisk.serviceRecovery=undefined;s.pendingRecoveryNotices=Array.isArray(s.pendingRecoveryNotices)?s.pendingRecoveryNotices.filter(notice=>notice&&crisisKinds.includes(notice.kind)&&Number.isInteger(notice.month)).slice(0,10):[];if(!['happy','okay','unhappy'].includes(s.peopleMoodState??''))delete s.peopleMoodState;s.pendingPeopleMoodNotices=Array.isArray(s.pendingPeopleMoodNotices)?s.pendingPeopleMoodNotices.filter(notice=>notice&&['happy','okay','unhappy'].includes(notice.from)&&['happy','okay','unhappy'].includes(notice.to)&&notice.from!==notice.to&&Number.isInteger(notice.month)).slice(-3):[];
  const mapArcadeKinds=['word','code','spot','domino','sudoku'];s.mapArcadePlays=Object.fromEntries(mapArcadeKinds.map(kind=>[kind,Math.max(0,Math.floor(Number.isFinite(s.mapArcadePlays?.[kind])?s.mapArcadePlays[kind]:0))]));s.mapArcadeBestStars=Object.fromEntries(mapArcadeKinds.map(kind=>[kind,Math.max(0,Math.min(3,Math.floor(Number.isFinite(s.mapArcadeBestStars?.[kind])?s.mapArcadeBestStars[kind]:0)))]));
  restoreAcquisitionRecords(s);s.pendingAcquisitionReveal=Boolean(s.acquisitionOffer&&(s.pendingAcquisitionReveal??(s.acquisitionOffer.createdMonth===s.month)));s.specialists={...emptySpecialists(),...s.specialists};s.pendingRecruitmentOffer=s.pendingRecruitmentOffer&&Number.isInteger(s.pendingRecruitmentOffer.count)&&s.pendingRecruitmentOffer.count>0&&Number.isInteger(s.pendingRecruitmentOffer.month)&&s.pendingRecruitmentOffer.month===s.month&&s.specialists.recruiter>0?{month:s.pendingRecruitmentOffer.month,count:s.pendingRecruitmentOffer.count}:null;s.pendingInfrastructureUpgradeOffer=s.pendingInfrastructureUpgradeOffer&&Array.isArray(s.pendingInfrastructureUpgradeOffer.districtIds)&&s.pendingInfrastructureUpgradeOffer.districtIds.length>0&&Number.isInteger(s.pendingInfrastructureUpgradeOffer.month)&&s.pendingInfrastructureUpgradeOffer.month===s.month&&s.specialists.infrastructureEngineer>0?{month:s.pendingInfrastructureUpgradeOffer.month,districtIds:[...new Set(s.pendingInfrastructureUpgradeOffer.districtIds.filter(id=>s.districts.some(d=>d.id===id)))]}:null;if(!s.pendingInfrastructureUpgradeOffer?.districtIds.length)s.pendingInfrastructureUpgradeOffer=null;for(const role of Object.keys(specialistRoles)                    )s.specialists[role]=Math.max(0,Math.min(specialistRoles[role].max,Math.floor(s.specialists[role]??0)));
  if(!s.milestones){
    const m=emptyMilestones(),records=s.history;
    let streak=0,bestStreak=0;for(const l of records){streak=l.operatingCashFlow>0?streak+1:0;bestStreak=Math.max(streak,bestStreak);}m.profitStreak=streak;
    const debt=s.loans.reduce((sum,l)=>sum+Math.max(0,l.balance),0);
    const historical={cash:Math.max(s.cash-debt,Math.max(0,...records.map(l=>l.closingCash-debt))),revenue:Math.max(0,...records.map(l=>l.revenue)),subscribers:Math.max(0,...records.map(l=>l.subscribers)),districts:activeDistricts(s),streak:bestStreak};
    for(const kind of Object.keys(metricTargets)                )m.highest[kind]=metricTargets[kind].filter(t=>t<=historical[kind]).at(-1)??0;
    m.lastCelebratedMonth=s.month;s.milestones=m;
  }
  // When the trophy ladder grows, recognize newly introduced tiers already
  // surpassed by an existing company without replaying old celebrations.
  const m=s.milestones,records=s.history,debt=s.loans.reduce((sum,l)=>sum+Math.max(0,l.balance),0);
  let run=0,longest=0;for(const l of records){run=l.operatingCashFlow>0?run+1:0;longest=Math.max(longest,run);}
  const peaks                          ={cash:Math.max(s.cash-debt,...records.map(l=>l.closingCash-debt)),revenue:Math.max(0,...records.map(l=>l.revenue)),subscribers:Math.max(totalSubscribers(s),...records.map(l=>l.subscribers)),districts:activeDistricts(s),streak:longest};
  for(const kind of Object.keys(metricTargets)                )m.highest[kind]=Math.max(m.highest[kind]??0,metricTargets[kind].filter(t=>t<=peaks[kind]).at(-1)??0);
  if(s.pendingDecision && !['storm','failure','crisis'].includes(s.pendingDecision.type)){
    // A selected board alert is already in boardAlerts. Legacy modal-only
    // decisions still need migrating, but never add the same alert twice.
    const pending=s.pendingDecision                           ;
    if(typeof pending.id!=='number'||!(s.boardAlerts??[]).some(a=>a.id===pending.id))addBoardAlert(s,pending);
    s.pendingDecision=null;
  }
  if(s.pendingDecision?.type==='crisis'&&s.pendingDecision.crisis){const crisis=s.pendingDecision.crisis,actions=crisisActionSets[crisis.kind];if(!actions?.includes(crisis.responseAction??'')){delete crisis.responseAction;delete crisis.skillRecoveryAdjustment;}else if(!Number.isInteger(crisis.skillRecoveryAdjustment)||crisis.skillRecoveryAdjustment >0||crisis.skillRecoveryAdjustment < -2)crisis.skillRecoveryAdjustment=0;}
  districtTemplates.splice(12);districtTemplates.push(...s.frontierTemplates);
  if(s.districts.length!==districtTemplates.length)throw Error('Save district count mismatch');
  // Existing players keep their earned footprint and rank, without replaying past rewards.
  s.career??={stage:careerStageFor(s),nextChallengeMonth:0,challenge:null,challengesWon:0};return s; }
