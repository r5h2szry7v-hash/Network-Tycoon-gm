import { vehicleCatalog, totalCustomers, buyVehicle, driveVehicle, outageRushCost, rushOutageRepair, acquisitionUnlock, acquisitionDueDiligenceFee, canScoutAcquisitions, resolveAcquisition, arcadeUnlocks, arcadeCooldown, arcadeEligible, startArcadeAttempt, finishArcadeAttempt, createGame, build, advanceMonth, canBuild, projectCost, quoteConstruction, constructionCards, constructionFlips, revealConstructionCard, cardImpact, upgrade, upgradeTechnology, hire, releaseFieldEngineer, staffNeeded, specialistRoles, specialistHeadcount, specialistPayroll, activeRegionCount, staffingAgencyUnlocked, recruiterUnlocked, discoveryCenterUnlocked, readyCrewCenterUnlocked, discoveryProjects, discoveryProjectTiers, discoveryProjectCost, discoveryProjectDuration, readyCrewPlans, startDiscoveryProject, setReadyCrewPlan, hireSpecialist, releaseSpecialist, repairRecoveryCost, expandFrontier, greenfieldBidCost, resolveDecision, resolveStrategicDecision, resolveWorldEvent, grantOdds, completeDeferredRepair, temporaryRestore, buyShopItem, selectTheme, useWrench, useRepairKit, grantInventoryItem, consumeInventoryItem, shopPrices, financeOdds, applyFinancingOutcome, activeLoanCount, loanApplicationFee, loanAmounts, fundOpportunity, emergeFromBankruptcy, setPrice, setRegionalPrice, setRegionManager, setRegionStrategy, regionStrategy, regionStrategyCosts, regionManagerSalary, regionManagerOnboarding, regionMaintenanceCrewActiveDistricts, regionalMaintenanceCrewMonthlyCost, regionalMaintenanceCrewMonthlyQuote, regionalMaintenanceSetupCost, regionalMaintenanceProtection, setRegionalMaintenanceCrew, effectivePrice, regionIndex, regionSize, regionPersonality, serialize, deserialize, careerStages, startCEOChallenge, rivalsInDistrict, metricTargets, acknowledgeMetricMilestone, communitySupportCost, resolveCommunityStory, crisisPlans, resolveCrisis, saveCrisisResponseResult, resolveRecruitmentOffer, poachingHiringWindowOpen, monthsUntilPoachingHiringWindow, districtNetworkCondition, districtUpkeepRate, networkRefreshCost, refreshDistrictNetwork, infrastructureEngineerUnlocked, infrastructureUpgradeCandidates, resolveInfrastructureUpgradeOffer } from './game/engine.js';
import { districtTemplates, firstWords, secondWords, companyFirstWords, companySecondWords, companyLogos, technologies, prices, modes } from './game/data.js';
import { cityMomentForGame, mapBadgeLayout } from './game/city-moments.js';
import { seasonForMonth, districtAppearance } from './game/world-season.js';
import { landmarkForDistrict,landmarkGrowth } from './game/landmarks.js';
import { communityChoiceEffects } from './game/engine.js';
import { victoryProgress } from './game/engine.js';
import { victoryFinalePending,enterEndlessMode,configureVictoryPreview } from './game/engine.js';
import { chooseYearPlan, yearPlans } from './game/engine.js';
import { speedWaveKinds, speedWaveKind, speedMood, speedWishDistricts, tuneUp, tuneUpCost } from './game/engine.js';
import { answerBillboard, billboardAnswerCost, rivalReturnRival } from './game/engine.js';
import { campaignScenarios } from './game/engine.js';
import { headquarters,legacyTracks,legacyKey,normalizeLegacy,updateLegacy,activeHeadquarters,chooseHeadquarters,archiveCompany,legacyScore,legacyAwards } from './game/legacy.js';
import { showDecisionReveal } from './game/decision-reveal.js';
import { freshPipePuzzleSeed, generatePipePuzzle } from './game/pipe-puzzle.js';
import { createGreenfieldRound, greenfieldStars, greenfieldTimeLimit, greenfieldGameInfo, greenfieldPuzzleIcons } from './game/greenfield-games.js';
import { createMapArcadePuzzle, mapArcadeGames, mapArcadeStars } from './game/map-arcade.js';
import { createCrisisMiniGame, crisisMiniGameKinds, crisisMiniGameSeconds, crisisMiniGameStars, crisisMiniGameRecoveryBonus } from './game/crisis-games.js';

const $removedIds=new Set(["welcome-tour-replay","achievement-value","achievements-control","action-queue","action-queue-count","action-queue-later","action-queue-now","action-queue-title","arcade-board","available-cash","board-rival-pressure-card","board-rival-pressure-copy","build-btn","career-hint","career-value","cash-value","challenge-open","character-strip","city-label","city-moment","company-finance-target","company-label","company-mark","convert-btn","crew-control","dashboard","district-capacity","district-company-controls","district-kind","district-name","district-note","district-panel","district-satisfaction","district-subs","economy-cash-detail","economy-cash-meter","economy-cash-state","economy-customer-detail","economy-customer-meter","economy-customer-state","economy-network-detail","economy-network-meter","economy-network-state","economy-vital-cash","economy-vital-customers","economy-vital-network","economy-vitals","event-list","flow-value","frontier-btn","frontier-cost","frontier-detail","inventory-control","inventory-count","loan-btn","mobile-district-close","mobile-game-nav","mode-label","month-label","monthly-recap","monthly-recap-title","new-game","opportunity-control","opportunity-value","premises","queue-later-title","queue-now-title","recap-guidance","recap-metrics","recap-news","recap-signal","rep-value","repair-btn","report-body","report-period","reputation-control","revenue-value","rival-control","rival-value","settings-open","shop-open","shop-wrench-count","staff-value","staff-warning","staffing-agency-status","staffing-headcount","staffing-manage","staffing-monthly-payroll","staffing-people-label","staffing-roster","staffing-unlock-note","staffing-widget-title","subs-trend","subs-value","technology-list","upgrade-btn","wrench-btn","world-beat","world-season-icon","world-beat-text","time-state","time-progress","time-ticks","time-current","time-next","time-speeds","time-play","time-next-event","next-month","time-feedback"]),$sinks=new Map(),$=id=>document.getElementById(id)??($removedIds.has(id)?($sinks.get(id)||$sinks.set(id,document.createElement('div')).get(id)):null), money=n=>`${n<0?'−':''}$${Math.abs(Math.round(n)).toLocaleString()}`;
let worldHeartbeatMonth=null,worldHeartbeatSeason=null;

const glyph={wireless:'◉',coax:'⌁',fiber:'✦'};
const descriptions={suburb:'A comfortable residential neighborhood.',mdu:'Dense apartment buildings and townhomes.',business:'A valuable commercial customer district.',rural:'A scattered community on the outskirts.',development:'A new community with room to grow.'};
const savedKey='network-tycoon-prototype-v2';
const mapFinds={
 north:[{id:'town-festival',icon:'🎪',name:'Neighborhood Block Party',copy:'Neighbors are setting up a small festival with handmade games, music, and a table of home-baked treats.',reward:'A $2,500 community grant from the organizers.',kind:'cash',amount:2500}],
 maple:[{id:'local-expert',icon:'🧑‍🔧',name:'The Neighborhood Expert',copy:'A retired line technician offers practical advice about where new connections would make the biggest difference.',reward:'A Local Insight keepsake in Inventory.',kind:'inventory',item:{id:'local-insight',name:'Local Insight',icon:'💡',description:'A useful tip from a neighborhood broadband veteran.',source:'discovery'}}],
 east:[{id:'lost-pet',icon:'🐕',name:'The Lost Pet Flyer',copy:'A family is looking for their adventurous dog, Biscuit. A quick search turns up a wagging tail near the community garden.',reward:'A $1,500 thank-you from Biscuit’s family.',kind:'cash',amount:1500}],
 ridge:[{id:'secret-shortcut',icon:'🪜',name:'The Rooftop Shortcut',copy:'A friendly caretaker points out a safe service path between two blocks that crews often overlook.',reward:'One Construction Wrench in Inventory.',kind:'inventory',item:{id:'wrenches',name:'Construction Wrench',icon:'🔧',description:'Speed up an active build.',source:'discovery'}}],
 center:[{id:'market-noticeboard',icon:'📌',name:'Community Bulletin Board',copy:'A hand-painted board is covered in neighborhood announcements, requests, and local recommendations.',reward:'A Bulletin Board keepsake in Inventory.',kind:'inventory',item:{id:'community-bulletin',name:'Community Bulletin',icon:'📌',description:'A snapshot of what matters around town.',source:'discovery'}},{id:'staffing-agency',icon:'🧑‍💼',name:'Neighborhood Staffing Agency',copy:'A cheerful local staffing agency opens once your network serves three regions. Specialist roles are available there, with the recruiter role opening after your fourth region goes live.',reward:'Staff for growth, construction, repairs, and customer care at 3 regions; network recruiter at 4 regions.',kind:'staffingAgency',unlock:()=>staffingAgencyUnlocked(game)}],
 harbor:[{id:'harbor-radio-club',icon:'📻',name:'Harbor Radio Club',copy:'A rooftop group is tracking the weather and sharing friendly local updates over a crackly radio.',reward:'A Harbor Radio keepsake in Inventory.',kind:'inventory',item:{id:'harbor-radio-pin',name:'Harbor Radio Pin',icon:'📻',description:'A souvenir from the rooftop radio crew.',source:'discovery'}}],
 square:[
  {id:'pop-up-arcade',icon:'🕹️',name:'Neighborhood Arcade',copy:'A few colorful cabinets have appeared in a shop window. The neighborhood crew invites you to try five quick games made just for this arcade.',reward:'Five unique randomized games, star scores, cash prizes, and collectible champion pins.',kind:'arcade'},
  {id:'talent-show',icon:'🎤',name:'Neighborhood Talent Show',copy:'A plaza is hosting an impromptu talent show. A little encouragement turns a shy crowd into a lively audience.',reward:'A small boost to company reputation and local satisfaction.',kind:'community'}
 ],
 industrial:[{id:'recycling-depot',icon:'♻️',name:'Recycling Depot',copy:'The depot salvages usable equipment and keeps it available for local repair crews.',reward:'One Repair Kit in Inventory.',kind:'inventory',item:{id:'repairKit',name:'Repair Kit',icon:'🧰',description:'Reduce the cost of a network repair.',source:'discovery'}}],
 grove:[{id:'pine-trail-marker',icon:'🦊',name:'Pine Grove Hidden Landmark',copy:'A tiny carved fox marks a quiet footpath through the grove. Behind it, a painted stone points toward an old lookout.',reward:'A Pine Grove postcard in Inventory.',kind:'inventory',item:{id:'pine-grove-postcard',name:'Pine Grove Postcard',icon:'🦊',description:'A keepsake from the hidden lookout.',source:'discovery'}}],
 farms:[{id:'food-truck',icon:'🌮',name:'The Roaming Food Truck',copy:'A popular food truck has parked near a busy neighborhood path. The owner knows everyone and has plenty of local stories to share.',reward:'A $1,000 thank-you for helping spread the word.',kind:'cash',amount:1000}],
 shore:[{id:'territory-supply-shop',icon:'🧺',name:'Territory Supply Shop',copy:'A neighborhood storefront carries practical one-use supplies, rotating local stock, and a few emergency tools for your growing network.',reward:'Access to the Territory Supply Shop.',kind:'supplyShop'}],
 newtown:[{id:'historic-archive',icon:'🏛️',name:'Historic Community Archive',copy:'A volunteer archivist shares old maps and stories about how the town grew from a small settlement into a connected community.',reward:'One Credit Booster in Inventory.',kind:'inventory',item:{id:'creditBoost',name:'Credit Booster',icon:'💳',description:'Improve a lender application.',source:'discovery'}},{id:'discovery-center',icon:'🔬',name:'Build & Discovery Center',copy:'A lively workshop where the company can invest in practical improvements for crews, coverage, and local communities.',reward:'Choose lasting company improvements through short, affordable research projects.',kind:'discoveryCenter',unlock:()=>discoveryCenterUnlocked(game)},{id:'ready-crew-center',icon:'🛟',name:'Ready Crew Center',copy:'A welcoming operations hub helps the company prepare for storms, computer trouble, and staff poaching.',reward:'Choose one protection plan with a clear monthly cost and crisis benefit.',kind:'readyCrewCenter',unlock:()=>readyCrewCenterUnlocked(game)}]
};
const mapFindCatalog=Object.values(mapFinds).flat(),mapFindById=new Map(mapFindCatalog.map(find=>[find.id,find]));
const repeatableMapFindKinds=new Set(['supplyShop','staffingAgency','arcade','discoveryCenter','readyCrewCenter']);
const gatedFacilityFindIds=new Set(['discovery-center','ready-crew-center']);
const isRepeatableMapFind=find=>repeatableMapFindKinds.has(find.kind);
const regionalFindTemplates=[
 {icon:'🎨',name:'A Traveling Mural Crew',copy:'Local artists are painting a mural to celebrate the new connection between neighborhoods. They have a postcard for the company archive.',kind:'keepsake',reward:'A regional mural postcard in Inventory.'},
 {icon:'🧰',name:'The Crew’s Lost Supply Crate',copy:'A volunteer crew found a sealed toolbox while clearing an old service path and left it for the network team.',kind:'wrench',reward:'One Construction Wrench in Inventory.'},
 {icon:'🪙',name:'The Neighborhood Raffle',copy:'A community group held a raffle to celebrate the growing network and saved a little of the prize pool for the crew.',kind:'cash',amount:1800,reward:'A $1,800 neighborhood grant.'},
 {icon:'📻',name:'The Long-Distance Radio Club',copy:'A local radio hobbyist has been tracking the new region’s signal reach and offers a useful keepsake from the first transmission.',kind:'keepsake',reward:'A regional signal postcard in Inventory.'},
 {icon:'🧺',name:'The Pop-up Repair Tent',copy:'A pop-up repair tent is helping neighbors reuse old equipment and has a spare kit for the network crew.',kind:'repairKit',reward:'One Repair Kit in Inventory.'}
];
function mapFindHash(value){let hash=2166136261;for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619);}return hash>>>0;}
function seededMapOrder(items,seed,salt){return [...items].sort((a,b)=>mapFindHash(`${seed}:${salt}:${a.id}`)-mapFindHash(`${seed}:${salt}:${b.id}`)||a.id.localeCompare(b.id));}
function regionalMapFind(id){const match=/^frontier-find-(\d+)$/.exec(id);if(!match)return null;const wave=Number(match[1]),template=regionalFindTemplates[mapFindHash(`${game?.seed??0}:${id}`)%regionalFindTemplates.length];if(template.kind==='keepsake'){const itemId=`frontier-postcard-${wave}`;return {...template,id,kind:'inventory',item:{id:itemId,name:template.name.replace('A Traveling ','').replace('The Long-Distance ','')+' Keepsake',icon:template.icon,description:'A one-of-a-kind keepsake from a newly connected region.',source:'discovery'}};}if(template.kind==='wrench')return {...template,id,kind:'inventory',item:{id:'wrenches',name:'Construction Wrench',icon:'🔧',description:'Speed up an active build.',source:'discovery'}};if(template.kind==='repairKit')return {...template,id,kind:'inventory',item:{id:'repairKit',name:'Repair Kit',icon:'🧰',description:'Reduce the cost of a network repair.',source:'discovery'}};return {...template,id};}
function mapFindDefinition(id){return mapFindById.get(id)??regionalMapFind(id);}
function ensureMapFindAssignments(state=game){if(!state)return false;state.mapFindLocations??={};let changed=false;const locations=state.mapFindLocations,regionGroups=[];for(let start=0;start<state.districts.length;start+=regionSize)regionGroups.push(state.districts.slice(start,start+regionSize).map(d=>d.id));if(!regionGroups.length)return false;
 const regionCounts=regionGroups.map(()=>0),districtCounts=Object.fromEntries(state.districts.map(d=>[d.id,0]));for(const [id,districtId] of Object.entries(locations)){const index=state.districts.findIndex(d=>d.id===districtId);if(index>=0){const region=Math.floor(index/regionSize);regionCounts[region]=(regionCounts[region]??0)+1;districtCounts[districtId]=(districtCounts[districtId]??0)+1;}}
 const isFresh=state.month===0&&state.expansion===0&&!(state.mapDiscoveries??[]).length&&Object.keys(locations).length===0;
 if(!state.mapFindLocationsSeeded){const eligible=mapFindCatalog.filter(find=>!locations[find.id]&&find.id!=='staffing-agency'&&!gatedFacilityFindIds.has(find.id)),ordered=seededMapOrder(eligible,state.seed,'initial-map-finds'),limit=isFresh?4:ordered.length;for(const find of ordered.slice(0,limit)){const regionOrder=regionGroups.map((_,index)=>index).sort((a,b)=>regionCounts[a]-regionCounts[b]||mapFindHash(`${state.seed}:region:${find.id}:${a}`)-mapFindHash(`${state.seed}:region:${find.id}:${b}`));const region=regionOrder[0],districts=regionGroups[region].map(id=>({id})).sort((a,b)=>(districtCounts[a.id]??0)-(districtCounts[b.id]??0)||mapFindHash(`${state.seed}:${find.id}:${a.id}`)-mapFindHash(`${state.seed}:${find.id}:${b.id}`));const target=districts[0]?.id;if(target){locations[find.id]=target;regionCounts[region]++;districtCounts[target]=(districtCounts[target]??0)+1;changed=true;}}state.mapFindLocationsSeeded=true;changed=true;}
 if(staffingAgencyUnlocked(state)&&!locations['staffing-agency']){const districts=seededMapOrder(state.districts.map(d=>({id:d.id})),state.seed,'agency-location');locations['staffing-agency']=districts[0].id;changed=true;}
 for(const [id,targetRegion,threshold] of [['discovery-center',4,5],['ready-crew-center',5,6]]){if(activeRegionCount(state)<threshold||locations[id]||!regionGroups[targetRegion]?.length)continue;const districts=seededMapOrder(regionGroups[targetRegion].map(id=>({id})),state.seed,`facility-location:${id}`);if(districts[0]){locations[id]=districts[0].id;changed=true;}}
 return changed;}
let pendingMapFindHighlight=null,mapFindHighlightTimer=null;
function assignExpansionMapFind(state,newDistrictIds){if(!newDistrictIds.length)return null;ensureMapFindAssignments(state);const missing=mapFindCatalog.filter(find=>find.id!=='staffing-agency'&&!gatedFacilityFindIds.has(find.id)&&!state.mapFindLocations[find.id]);let id;if(missing.length)id=seededMapOrder(missing,state.seed,`expansion:${state.expansion}`)[0].id;else id=`frontier-find-${state.expansion}`;const firstNewIndex=state.districts.findIndex(d=>d.id===newDistrictIds[0]),previousRegionCount=Math.ceil(firstNewIndex/regionSize),newRegionDistricts=newDistrictIds.filter(districtId=>{const index=state.districts.findIndex(d=>d.id===districtId);return index>=0&&Math.floor(index/regionSize)>=previousRegionCount;}),targetPool=newRegionDistricts.length?newRegionDistricts:newDistrictIds,target=seededMapOrder(targetPool.map(id=>({id})),state.seed,`location:${id}:${state.expansion}`)[0]?.id;if(target)state.mapFindLocations[id]=target;ensureMapFindAssignments(state);return target?id:null;}
function availableMapFinds(districtId){if(!game)return [];return Object.entries(game.mapFindLocations??{}).filter(([,location])=>location===districtId).map(([id])=>mapFindDefinition(id)).filter(find=>find&&(!find.unlock||find.unlock()));}
function availableMapFindCount(){return Object.keys(game?.mapFindLocations??{}).filter(id=>{const find=mapFindDefinition(id);return find&&(!find.unlock||find.unlock());}).length;}
function mapFindLocationLabel(id){const districtId=game?.mapFindLocations?.[id],district=byId(districtId),index=game?.districts.findIndex(d=>d.id===districtId)??-1;return district?`${district.name} · Region ${Math.floor(index/regionSize)+1}`:'a district on your map';}
const territorySupplyItems=[
 {id:'territory-repair-kit',name:'Field Repair Kit',icon:'🧰',price:7000,desc:'Complete a deferred repair for half its remaining cost, restoring service and satisfaction.',use:'repairHalf',target:'repair'},
 {id:'territory-spare-parts',name:'Spare Parts Crate',icon:'📦',price:4500,desc:'Take $5,000 off one deferred repair. If the repair costs less, it is covered in full.',use:'parts',target:'repair'},
 {id:'territory-generator',name:'Backup Generator',icon:'🔌',price:9000,desc:'Restore temporary service for three months while a deferred repair is pending.',use:'generator',target:'repair'},
 {id:'territory-signal-booster',name:'Signal Booster',icon:'📶',price:9500,desc:'Connect up to 5% of the district’s capacity, limited by open capacity.',use:'signal',target:'active'},
 {id:'territory-welcome-pack',name:'Welcome Pack',icon:'🎁',price:4500,desc:'Improve local satisfaction by 8 and company reputation by 2.',use:'welcome',target:'active'},
 {id:'territory-local-flyers',name:'Local Flyers',icon:'📣',price:5000,desc:'Run a two-month company marketing boost and soften rival pressure in one district.',use:'flyers',target:'active'},
 {id:'territory-event-kit',name:'Community Event Kit',icon:'🎪',price:7500,desc:'Host a neighborhood event: +10 satisfaction, +3 reputation, and a visible community project.',use:'event',target:'active'},
 {id:'territory-construction-materials',name:'Construction Materials',icon:'🪵',price:6500,desc:'Accelerate one active build or fiber upgrade by one month.',use:'materials',target:'building'},
 {id:'territory-permit-packet',name:'Permit Packet',icon:'📝',price:8000,desc:'Save $5,000 on your next new district construction project.',use:'permit'},
 {id:'territory-meal-vouchers',name:'Crew Meal Vouchers',icon:'🥪',price:3500,desc:'Give the field crew a morale boost: +2 company reputation.',use:'meal'},
 {id:'territory-safety-gear',name:'Safety Gear',icon:'🦺',price:5500,desc:'Protect the next construction schedule from one labor-delay penalty.',use:'safety'},
 {id:'territory-survey-drone',name:'Survey Drone',icon:'🚁',price:4000,desc:'Reveal a current district intelligence report with service, capacity, and rival pressure.',use:'survey'},
 {id:'territory-weatherproofing',name:'Weatherproofing Bundle',icon:'🌧️',price:6000,desc:'Reduce an active service interruption by up to two months; permanent repairs remain necessary.',use:'weather',target:'outage'},
 {id:'territory-emergency-voucher',name:'Emergency Cash Voucher',icon:'🧾',price:1000,desc:'Receive a $12,000 short-term advance, repaid over 12 months at 12% APR.',use:'voucher'}
];
const settingsKey='network-tycoon-appearance-v1',preferencesKey='network-tycoon-player-preferences-v1';
const defaultPreferences={textSize:'normal',highContrast:false,colorAssist:false,reducedMotion:false,ignoreSystemReducedMotion:false,showDistrictNames:true,showLandmarks:true,showSeasons:true,guidance:'detailed',buildPopups:true,milestonePopups:true,pauseOnLowCash:true,autoResumeClock:false,alerts:{community:true,maintenance:true,staffing:true,competition:true}};
const normalizePreferences=raw=>({...defaultPreferences,...raw,alerts:{...defaultPreferences.alerts,...raw?.alerts}});
let preferences=(()=>{try{return normalizePreferences(JSON.parse(localStorage.getItem(preferencesKey)));}catch{return normalizePreferences(null);}})();
// darkMode in this key belongs to the shared colour mode (public/color-mode.js): keep whatever is stored now.
function savePreferences(){try{const stored=JSON.parse(localStorage.getItem(preferencesKey)||'null')||{},next={...preferences};if(typeof stored.darkMode==='boolean')next.darkMode=stored.darkMode;else delete next.darkMode;localStorage.setItem(preferencesKey,JSON.stringify(next));}catch{}}
function shouldReduceMotion(){const systemReducedMotion=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);return Boolean(preferences.reducedMotion||(systemReducedMotion&&!preferences.ignoreSystemReducedMotion));}
function applyPreferences(){document.body.classList.toggle('pref-large-text',preferences.textSize==='large');document.body.classList.toggle('pref-high-contrast',preferences.highContrast);document.body.classList.toggle('pref-color-assist',preferences.colorAssist);const reduceMotion=shouldReduceMotion();document.documentElement.classList.toggle('pref-reduced-motion',reduceMotion);document.body.classList.toggle('pref-reduced-motion',reduceMotion);document.body.classList.toggle('pref-hide-district-names',!preferences.showDistrictNames);document.body.classList.toggle('pref-hide-landmarks',!preferences.showLandmarks);document.body.classList.toggle('pref-hide-seasons',!preferences.showSeasons);}
applyPreferences();
const systemMotionQuery=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');if(systemMotionQuery?.addEventListener)systemMotionQuery.addEventListener('change',applyPreferences);else if(systemMotionQuery?.addListener)systemMotionQuery.addListener(applyPreferences);
let playerLegacy=(()=>{try{return normalizeLegacy(JSON.parse(localStorage.getItem(legacyKey)));}catch{return normalizeLegacy(null);}})();
function persistLegacy(){try{localStorage.setItem(legacyKey,JSON.stringify(playerLegacy));}catch{}}
function syncLegacy(){if(!game)return;const updated=updateLegacy(playerLegacy,game);if(JSON.stringify(updated)!==JSON.stringify(playerLegacy)){playerLegacy=updated;persistLegacy();}}
function retireCompany(company){if(!company)return;playerLegacy=archiveCompany(updateLegacy(playerLegacy,company),company,{retired:true});persistLegacy();}
function retireSavedCompany(){try{const old=localStorage.getItem(savedKey);if(old)retireCompany(deserialize(old));}catch{}}
// Victory preview disabled after finale QA. Saved preview achievements are
// rolled back to the pre-preview baseline when the company is next loaded.
const TEMP_VICTORY_PREVIEW=false;
const appearanceOptions={palette:['harbor','violet','ocean','sunset','forest','golden','bubblegum','citrus','lagoon','storybook'],skin:['#f4c7a1','#cc916c','#986343','#6b422d'],hair:['#302a31','#805039','#d6aa53','#a65b44','#dde0e8'],outfit:['navy','teal','violet','formal'],presentation:['short','long'],hat:['none','baseball','hardhat','beanie'],facialHair:['none','stubble','mustache','beard'],glasses:['none','round','square'],town:['neighbor','student','builder','senior','business','outdoors','artist','chef','scientist','musician','gardener']};
const initialAppearance={palette:'harbor',skin:'#cc916c',hair:'#302a31',outfit:'navy',presentation:'short',hat:'none',facialHair:'none',glasses:'none',town:'neighbor'};
const normalizeAppearance=raw=>Object.fromEntries(Object.entries(appearanceOptions).map(([key,options])=>[key,options.includes(raw?.[key])?raw[key]:initialAppearance[key]]));
let appearance=(()=>{try{return normalizeAppearance(JSON.parse(localStorage.getItem(settingsKey)));}catch{return {...initialAppearance};}})();
function saveAppearance(){try{localStorage.setItem(settingsKey,JSON.stringify(appearance));}catch{}}
const outfitColors={navy:'#304b78',teal:'#128d83',violet:'#724da1',formal:'#263642'};
const townStyles={neighbor:['Friendly Neighbor','#4b83aa'],student:['College Student','#dc9250'],builder:['Construction Worker','#d3a032'],senior:['Retired Neighbor','#9b7dbb'],business:['Local Entrepreneur','#3d9f8d'],outdoors:['Outdoor Enthusiast','#718d55'],artist:['Local Artist','#bb668f'],chef:['Neighborhood Chef','#5b91b3'],scientist:['Community Scientist','#568b70'],musician:['Street Musician','#835da5'],gardener:['Community Gardener','#718d55']};
function characterSvg(person,mood,prefs){
 const town=person==='town',idx=Math.max(0,appearanceOptions.town.indexOf(prefs.town)),style=town?townStyles[prefs.town]:null;
 const skin=town?['#d39d77','#a86f50','#e0ac83','#9c6346','#c88765','#dcb58a','#e0ac83','#a86f50','#d39d77','#9c6346','#c88765'][idx]:prefs.skin;
 const hair=town?['#4c3833','#3a2d2c','#624b38','#d6d4d2','#302b3b','#85603b','#302a31','#805039','#d6aa53','#a65b44','#dde0e8'][idx]:prefs.hair;
 const coat=town?style[1]:outfitColors[prefs.outfit],happy=mood==='rich'||mood==='happy',worried=mood==='distressed'||mood==='unhappy';
 const colors=town?{accent:['#f1c56d','#eeaf68','#3f627a','#8c719c','#debb72','#86a35e','#d98caa','#e9bd69','#8ec29c','#b58ad4','#8cad5d'][idx],shirt:['#f3eee0','#46566e','#315a65','#eee8f1','#f4f0e7','#e8eee1','#ead7e1','#faf7ef','#f5fbf8','#393848','#677449'][idx]}:{accent:'#d0a55f',shirt:'#f4f1e9'};
 const brow=worried?'M37 38 Q42 35 46 38 M54 38 Q59 35 63 38':happy?'M37 38 Q42 35 46 37 M54 37 Q59 35 63 38':'M37 37 Q42 36 46 37 M54 37 Q59 36 63 37';
 const mouth=happy?'M43 53 Q50 62 57 53':worried?'M43 57 Q50 50 57 57':'M44 54 Q50 57 56 54';
 const frontHair={neighbor:'<path d="M29 40 Q25 17 45 17 Q54 12 66 22 Q73 29 70 42 L64 34 Q52 35 43 28 Q39 35 31 39Z"/>',student:'<path d="M28 41 Q25 17 48 17 Q69 17 72 39 L66 35 Q61 27 55 27 Q48 37 36 34Z"/>',builder:'<path d="M31 34 Q32 20 50 20 Q68 20 69 35 L64 32 Q51 36 37 31Z"/>',senior:'<path d="M28 41 Q27 18 49 18 Q69 18 71 40 L65 34 Q50 35 37 28 L31 40Z"/>',business:'<path d="M29 39 Q29 17 50 17 Q70 17 71 39 L65 31 Q53 31 44 25 Q39 32 31 35Z"/>',outdoors:'<path d="M29 42 Q26 18 48 17 Q68 16 72 39 L66 34 Q59 29 54 30 Q43 37 32 35Z"/>',artist:'<path d="M27 43 Q24 19 47 17 Q69 16 73 40 L65 36 Q56 31 48 34 Q40 39 30 38Z"/>',chef:'<path d="M29 40 Q28 18 50 17 Q70 17 71 39 L65 33 Q54 36 42 28 L32 38Z"/>',scientist:'<path d="M29 40 Q29 18 49 17 Q70 16 71 39 L65 33 Q54 34 44 26 L32 37Z"/>',musician:'<path d="M27 41 Q27 17 49 17 Q72 17 73 42 L66 35 Q60 29 54 29 Q43 38 31 35Z"/>',gardener:'<path d="M28 42 Q26 19 49 17 Q71 17 72 41 L65 34 Q55 37 45 30 Q38 37 30 38Z"/>'};
 const hairShape=town?frontHair[prefs.town]:prefs.presentation==='long'?'<path d="M28 40 Q25 15 50 16 Q75 15 72 41 L77 73 Q70 82 65 72 L65 40 Q52 34 39 29 L34 43 L35 72 Q29 80 23 70Z"/>':'<path d="M28 40 Q26 16 50 16 Q74 16 72 40 L65 34 Q51 35 39 27 L32 40Z"/>';
 const backHair=!town&&prefs.presentation==='long'?`<path d="M29 38 Q24 18 49 17 Q74 16 71 40 L77 72 Q72 79 66 73 L65 42 Q51 36 39 29 L34 43 L35 72 Q28 80 22 71Z" fill="${hair}"/>`:'';
 const hats={
  builder:'<path d="M28 30 Q31 11 50 10 Q69 11 72 30 L78 34 H22Z" fill="#f4c64b" stroke="#aa7926" stroke-width="2.2"/><path d="M50 11 V28 M29 29 H71" stroke="#ffe9a1" stroke-width="2.2"/>',
  outdoors:'<path d="M28 28 Q50 8 72 28 L72 33 H28Z" fill="#55794f" stroke="#36563b" stroke-width="2"/><path d="M50 30 Q76 27 81 37 Q66 40 50 34Z" fill="#3f633d"/>',
  artist:'<path d="M28 28 Q31 10 51 12 Q69 12 73 29 L68 33 Q49 27 31 34Z" fill="#694165" stroke="#492d49" stroke-width="2"/><path d="M50 13 Q53 8 59 10" fill="none" stroke="#d7a8c6" stroke-width="2"/>',
  chef:'<path d="M33 29 Q25 19 35 14 Q34 4 45 9 Q50 0 56 9 Q69 4 67 15 Q77 19 68 29Z" fill="#fffdf8" stroke="#a9b8bb" stroke-width="2.2"/><path d="M34 27 H67" stroke="#d4dfdf" stroke-width="2"/>',
  gardener:'<path d="M28 29 Q50 10 72 29 L77 34 H23Z" fill="#6c884b" stroke="#496337" stroke-width="2"/><path d="M45 20 Q41 8 48 7 Q54 10 49 20 M53 19 Q57 6 64 9 Q66 16 55 21" fill="#91ae5a" stroke="#557741" stroke-width="1.5"/>',
  musician:'<path d="M28 44 V34 Q28 17 50 17 Q72 17 72 34 V44" fill="none" stroke="#343447" stroke-width="5"/><rect x="25" y="38" width="9" height="16" rx="4" fill="#343447"/><rect x="66" y="38" width="9" height="16" rx="4" fill="#343447"/><path d="M32 40 Q35 23 50 23 Q65 23 68 40" fill="none" stroke="#c9b0e4" stroke-width="1.5"/>'
 };
 const accessories=town?(hats[prefs.town]??''):'';
 const townGlasses=prefs.town==='senior'||prefs.town==='scientist'?'<circle cx="41" cy="44" r="8" fill="#fff" fill-opacity=".15" stroke="#344e5a" stroke-width="2.1"/><circle cx="59" cy="44" r="8" fill="#fff" fill-opacity=".15" stroke="#344e5a" stroke-width="2.1"/><path d="M49 44 H51 M33 43 H29 M67 43 H71" stroke="#344e5a" stroke-width="2"/>':'';
 const ceoHat=!town&&prefs.hat==='baseball'?'<path d="M28 29 Q50 8 72 29 L72 33 H28Z" fill="#31577d" stroke="#203e5d" stroke-width="2"/><path d="M50 31 Q74 28 80 37 Q65 40 50 35Z" fill="#24445f"/>':!town&&prefs.hat==='hardhat'?'<path d="M28 30 Q30 10 50 10 Q70 10 72 30 L77 34 H23Z" fill="#f4c64b" stroke="#aa7926" stroke-width="2"/><path d="M50 11 V29 M30 29 H70" stroke="#ffe9a1" stroke-width="2"/>':!town&&prefs.hat==='beanie'?'<path d="M29 31 Q31 10 50 10 Q69 10 71 31Z" fill="#8a4e65" stroke="#623347" stroke-width="2"/><path d="M29 29 H71 V35 H29Z" fill="#6e3a50"/>':'';
 const beard=!town&&prefs.facialHair==='beard'?`<path d="M33 50 Q50 58 67 50 L64 64 Q50 76 36 64Z" fill="${hair}"/>`:!town&&prefs.facialHair==='mustache'?`<path d="M39 51 Q45 47 50 51 Q55 47 61 51 Q57 59 50 55 Q43 59 39 51Z" fill="${hair}"/>`:!town&&prefs.facialHair==='stubble'?`<path d="M37 56 Q50 64 63 56 L60 63 Q50 67 40 63Z" fill="${hair}" opacity=".42"/>`:'';
 const glasses=!town&&['round','square'].includes(prefs.glasses)?prefs.glasses==='round'?'<circle cx="41" cy="44" r="8" fill="#fff" fill-opacity=".16" stroke="#263e50" stroke-width="2.3"/><circle cx="59" cy="44" r="8" fill="#fff" fill-opacity=".16" stroke="#263e50" stroke-width="2.3"/><path d="M49 44 H51 M33 43 H29 M67 43 H71" stroke="#263e50" stroke-width="2"/>':'<rect x="33" y="36" width="16" height="16" rx="4" fill="#fff" fill-opacity=".16" stroke="#263e50" stroke-width="2.3"/><rect x="51" y="36" width="16" height="16" rx="4" fill="#fff" fill-opacity=".16" stroke="#263e50" stroke-width="2.3"/><path d="M49 44 H51 M33 43 H29 M67 43 H71" stroke="#263e50" stroke-width="2"/>':'';
 const shirtDetails=town?({business:'<path d="M45 70 L50 78 L55 70 L53 88 L50 92 L47 88Z" fill="#d4a450"/><path d="M43 70 L50 78 L45 82 L40 72 M57 70 L50 78 L55 82 L60 72" fill="#fff"/>',scientist:'<path d="M39 70 L50 79 L61 70 L68 97 H32Z" fill="#f9fbf7" stroke="#d0dfdd" stroke-width="1.4"/><path d="M50 80 V98 M57 84 H63" stroke="#7aa69a" stroke-width="1.6"/>',chef:'<path d="M39 70 L50 79 L61 70 L67 98 H33Z" fill="#fffdf8" stroke="#d6dfdd" stroke-width="1.5"/><circle cx="58" cy="85" r="1.3" fill="#75898a"/><circle cx="58" cy="91" r="1.3" fill="#75898a"/>',musician:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#454153"/><path d="M38 74 L61 97" stroke="#d5ad68" stroke-width="3"/>',gardener:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#76884f"/><path d="M40 83 H46 M54 83 H60" stroke="#d9c389" stroke-width="2"/>',builder:'<path d="M38 70 L50 79 L62 70 L68 98 H32Z" fill="#e8ae39"/><path d="M37 81 H63 M37 90 H63" stroke="#fff0b7" stroke-width="2"/>',artist:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#a75f8c"/><path d="M40 85 Q50 79 60 85" stroke="#f2d5e5" stroke-width="2" fill="none"/>',student:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#435269"/><path d="M37 77 L63 93" stroke="#d09a52" stroke-width="3"/>',neighbor:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#f3eee0" stroke="#d5ded7" stroke-width="1.4"/><path d="M50 79 V97" stroke="#73a69d" stroke-width="2"/>',senior:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#f1edf3" stroke="#d9d0df" stroke-width="1.4"/><path d="M50 80 V98" stroke="#9b7dbb" stroke-width="2"/>',outdoors:'<path d="M39 70 L50 79 L61 70 L68 98 H32Z" fill="#e8eee1" stroke="#cfddca" stroke-width="1.4"/><path d="M50 80 V98" stroke="#63834f" stroke-width="2"/>'})[prefs.town]:`<path d="M39 70 L50 79 L61 70 L69 99 H31Z" fill="${colors.shirt}" stroke="#ffffff" stroke-opacity=".25" stroke-width="1.4"/><path d="M39 72 L50 80 L61 72" fill="none" stroke="${colors.accent}" stroke-width="2.5"/><path d="M50 80 V99" stroke="${colors.accent}" stroke-width="1.6"/>`;
 const cheek=happy?'<circle cx="36" cy="50" r="4" fill="#e78678" opacity=".35"/><circle cx="64" cy="50" r="4" fill="#e78678" opacity=".35"/>':'';
 const freckles=town&&['student','gardener','neighbor','artist'].includes(prefs.town)?'<g fill="#9b5c4f" opacity=".43"><circle cx="36" cy="48" r=".8"/><circle cx="39" cy="50" r=".8"/><circle cx="64" cy="48" r=".8"/><circle cx="61" cy="50" r=".8"/></g>':'';
 return `<svg class="avatar-figure" viewBox="0 0 100 100" aria-hidden="true"><circle class="avatar-backdrop" cx="50" cy="50" r="48" fill="${happy?'#e4f7e9':worried?'#fff0e8':'#eaf2f7'}"/><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="50" cy="95" rx="26" ry="4" fill="#234e4515"/><g class="avatar-body"><path d="M12 100 Q14 72 32 68 L41 66 H59 L68 68 Q86 72 88 100Z" fill="${coat}" stroke="#294e5b" stroke-opacity=".25" stroke-width="1.5"/><path d="M40 67 L50 79 L60 67 L66 100 H34Z" fill="${colors.shirt}" stroke="#ffffff" stroke-opacity=".3" stroke-width="1.4"/>${shirtDetails}<path d="M39 67 L50 79 L44 83 L34 70 M61 67 L50 79 L56 83 L66 70" fill="${town?'#fff':'#f8f7f0'}" fill-opacity=".96"/><path d="M43 63 H57 V75 Q50 80 43 75Z" fill="${skin}" stroke="#9d6d57" stroke-opacity=".2"/></g><g class="avatar-head">${backHair}<ellipse cx="29" cy="46" rx="4.5" ry="7" fill="${skin}" stroke="#9c6a52" stroke-opacity=".24"/><ellipse cx="71" cy="46" rx="4.5" ry="7" fill="${skin}" stroke="#9c6a52" stroke-opacity=".24"/><ellipse cx="50" cy="43" rx="21" ry="25" fill="${skin}" stroke="#9c6a52" stroke-opacity=".27" stroke-width="1.3"/><path d="M38 56 Q50 62 62 56" fill="none" stroke="#b77860" stroke-opacity=".25" stroke-width="1.3"/>${cheek}<path d="${brow}" fill="none" stroke="${hair}" stroke-width="2.4" stroke-linecap="round"/><g class="avatar-eyes"><ellipse cx="42" cy="44" rx="2.2" ry="2.8" fill="#273742"/><ellipse cx="58" cy="44" rx="2.2" ry="2.8" fill="#273742"/><circle cx="42.7" cy="43.2" r=".7" fill="#fff"/><circle cx="58.7" cy="43.2" r=".7" fill="#fff"/></g><path d="M50 45 Q47 50 50 51" fill="none" stroke="#9d6b55" stroke-width="1.5" stroke-linecap="round"/><path d="${mouth}" fill="none" stroke="#8c4b49" stroke-width="2.3" stroke-linecap="round"/>${freckles}${beard}${hairShape.replaceAll('<path ',`<path fill="${hair}" stroke="#493a39" stroke-opacity=".22" stroke-width="1.1" `)}${town?townGlasses:glasses}${town?accessories:ceoHat}</g></svg>`;
}
function businessMood(s){const flow=s.history.at(-1)?.operatingCashFlow??0;return s.bankrupt||s.cash<15000||flow< -5000?'distressed':s.cash>=1_000_000&&flow>=50_000?'rich':'okay';}
function peopleMood(s){const active=s.districts.filter(d=>d.status==='active'||d.status==='upgrading');if(!active.length)return 'okay';const total=active.reduce((n,d)=>n+d.subscribers,0);const average=total?active.reduce((n,d)=>n+d.satisfaction*d.subscribers,0)/total:active.reduce((n,d)=>n+d.satisfaction,0)/active.length;return average<55?'unhappy':average>=82?'happy':'okay';}
function renderCharacters(){if(!game)return;const prefs=normalizeAppearance(game.appearance??appearance),ceo=businessMood(game),people=peopleMood(game);queuePeopleMoodTransition(people);}
function insightsMeter(label,value,target,unit=''){
 const percent=target>0?Math.min(100,Math.round(Math.max(0,value)/target*100)):100;
 return `<div class="insight-meter"><div><strong>${label}</strong><span>${Math.round(value).toLocaleString()}${unit} / ${Math.round(target).toLocaleString()}${unit}</span></div><div class="insight-track" role="progressbar" aria-label="${label}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><i style="width:${percent}%"></i></div></div>`;
}
function showCEOInsights(){
 if(!game)return;
 const career=game.career??{stage:0,nextChallengeMonth:0,challenge:null,challengesWon:0},rank=careerStages[career.stage],next=careerStages[career.stage+1];
 const active=game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length,subs=game.districts.reduce((sum,d)=>sum+d.subscribers,0),flow=game.history.at(-1)?.operatingCashFlow??0,required=staffNeeded(game),mood=businessMood(game);
 const health=`<div class="insight-tiles"><div><small>Cash reserves</small><strong>${money(game.cash)}</strong></div><div><small>Monthly cash flow</small><strong class="${flow<0?'negative':'positive'}">${money(flow)}</strong></div><div><small>Field staffing</small><strong>${game.staff} / ${required}</strong></div><div><small>Challenges won</small><strong>${career.challengesWon}</strong></div></div>`;
 const reason=mood==='distressed'?`Under pressure because ${game.bankrupt?'the company is insolvent':game.cash<15000?'cash is below $15,000':'monthly cash flow is below −$5,000'}.`:mood==='rich'?'Thriving: at least $1 million cash and $50,000 positive monthly cash flow.':'Focused: financially stable, with room to grow. Thriving requires $1 million cash and $50,000 monthly cash flow.';
 const ranks=next?`${insightsMeter('Connected districts',active,next.districts)}${insightsMeter('Subscribers',subs,next.subscribers)}`:'<p class="insight-success">🏆 Highest company career rank achieved.</p>';
 const challenge=career.challenge,challengeInfo=challenge?.status==='active'?`<div class="insight-challenge"><strong>🎯 ${ceoNames[challenge.kind]}</strong><p>${ceoProgress(challenge).progress}</p><div class="insight-track"><i style="width:${ceoProgress(challenge).percent}%"></i></div><small>${Math.max(0,challenge.deadlineMonth-game.month)} game months left · ${ceoRewards[challenge.kind]}</small></div>`:career.nextChallengeMonth>game.month?`<p>Next optional CEO Challenge available in ${career.nextChallengeMonth-game.month} months.</p>`:'<p>Optional CEO Challenges are available through Company Career once a district is connected.</p>';
 openModal('👔 CEO Performance',`<div class="insight-lead"><strong>${escapeHtml(rank.name)}</strong><p>${reason}</p></div>${health}<h3 class="insight-heading">🏆 Next company rank</h3>${next?`<p><strong>${escapeHtml(next.name)}</strong> · ${escapeHtml(next.reward)}</p>`:''}${ranks}<h3 class="insight-heading">CEO objective</h3>${challengeInfo}<button id="insight-open-career" class="secondary-button full" type="button">Open Company Career and challenges ↗</button><p class="insight-note">CEO demeanor reflects cash and cash flow. Career promotions require both district and subscriber targets.</p>`);
 $('insight-open-career').addEventListener('click',showCareer);
}
function showTownspeopleInsights(){
 if(!game)return;
 const active=game.districts.filter(d=>d.status==='active'||d.status==='upgrading'),subs=active.reduce((sum,d)=>sum+d.subscribers,0),total=active.reduce((sum,d)=>sum+d.satisfaction*(subs?d.subscribers:1),0),divisor=subs||active.length,average=divisor?total/divisor:null;
 const outages=active.filter(d=>d.outageMonths>0||d.deferredRepair).length,congested=active.filter(d=>d.capacity&&d.subscribers/d.capacity>.9).length,contested=active.filter(d=>d.competitorBonus>.08||rivalsInDistrict(game,d.id).length).length,understaffed=game.staff<staffNeeded(game),premium=active.filter(d=>effectivePrice(game,d.id)==='premium').length,community=active.filter(d=>(d.communityProjects??0)>0).length;
 const weakest=[...active].sort((a,b)=>a.satisfaction-b.satisfaction).slice(0,4);
 const districts=weakest.length?weakest.map(d=>`<button type="button" class="insight-district" data-insight-district="${d.id}"><span>${escapeHtml(byId(d.id)?.name??d.id)}</span><strong class="${d.satisfaction<60?'negative':''}">${Math.round(d.satisfaction)}/100 ↗</strong></button>`).join(''):'<p>Connect your first district to begin measuring local customer satisfaction.</p>';
 const drivers=[['🔧 Service disruptions',outages,'districts need attention'],['📡 Network congestion',congested,'districts above 90% capacity'],['⚔ Competitive pressure',contested,'districts facing strong rivals'],['🏷 Premium pricing',premium,'districts with a satisfaction tradeoff'],['🌳 Community investment',community,'districts with funded improvements'],['👷 Staff coverage',game.staff,`${understaffed?'below':'meeting'} ${staffNeeded(game)} recommended engineers`]];
 openModal('🏘 Townspeople Satisfaction',`<div class="insight-lead"><strong>${average===null?'No customers yet':`${Math.round(average)}/100 · ${{happy:'Delighted',okay:'Content',unhappy:'Concerned'}[peopleMood(game)]}`}</strong><p>${average===null?'No active districts to survey yet.':'Overall score is weighted by subscribers, so larger districts influence the town mood more.'}</p></div><div class="insight-tiles"><div><small>Customers represented</small><strong>${subs.toLocaleString()}</strong></div><div><small>Active districts</small><strong>${active.length}</strong></div><div><small>Company reputation</small><strong>${game.reputation}/100</strong></div><div><small>Districts below 55 satisfaction</small><strong>${active.filter(d=>d.satisfaction<55).length}</strong></div></div><h3 class="insight-heading">What influences satisfaction?</h3><div class="insight-drivers">${drivers.map(([label,count,detail])=>`<div><strong>${label}</strong><span>${count} · ${detail}</span></div>`).join('')}</div><p class="insight-note">Pricing, network utilization, outages, staffing, local management strategies, and community decisions affect district satisfaction over time. Positive service and investment can help it recover.</p><h3 class="insight-heading">Neighborhoods needing attention</h3>${districts}<button id="insight-open-regions" class="secondary-button full" type="button">Open Regional Management ↗</button>`);
 $('insight-open-regions').addEventListener('click',showRegionalManagement);
 $('modal-content').querySelectorAll('[data-insight-district]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.insightDistrict;$('modal').classList.add('hidden');render();if(mobileLayout()){setMobileView('map');toggleMobileDistrict(true);}else $('district-panel').scrollIntoView({behavior:'smooth',block:'center'});}));
}
let townMoodPopupTimer=null;
const townMoodNames={happy:'Delighted',okay:'Content',unhappy:'Concerned'};
function queuePeopleMoodTransition(current){
 const previous=game.peopleMoodState;
 if(!previous){game.peopleMoodState=current;save();return;}
 if(previous===current)return;
 game.peopleMoodState=current;
 const queue=Array.isArray(game.pendingPeopleMoodNotices)?game.pendingPeopleMoodNotices:[];
 const last=queue.at(-1);
 if(last&&last.to===previous){last.to=current;last.month=game.month;if(last.from===current)queue.pop();}
 else queue.push({from:previous,to:current,month:game.month});
 game.pendingPeopleMoodNotices=queue.slice(-3);
 save();
}
function townMoodRecommendations(mood){
 const active=game.districts.filter(d=>d.status==='active'||d.status==='upgrading'),actions=[],used=new Set();
 const add=(type,label,detail,districtId)=>{if(actions.length>=3||districtId&&used.has(districtId))return;if(districtId)used.add(districtId);actions.push({type,label,detail,districtId});};
 const repair=active.find(d=>d.deferredRepair||d.outageMonths>0);
 if(repair)add('repair',`Restore service · ${byId(repair.id)?.name??'District'}`,repair.deferredRepair?'Open repair choices for this neighborhood.':'Review the active service disruption.',repair.id);
 const congested=active.filter(d=>d.capacity&&d.subscribers/d.capacity>.9).sort((a,b)=>b.subscribers/b.capacity-a.subscribers/a.capacity)[0];
 if(congested)add('district',`Review network capacity · ${byId(congested.id)?.name??'District'}`,'Inspect upgrade options before congestion worsens.',congested.id);
 if(game.staff<staffNeeded(game))add('staffing','Review network staffing','Check recommended field-engineer coverage and payroll.');
 const contested=active.find(d=>d.competitorBonus>.08||rivalsInDistrict(game,d.id).length);
 if(contested)add('competition','Respond to local competition',`${byId(contested.id)?.name??'A district'} is facing rival pressure.`);
 const weak=active.filter(d=>d.satisfaction<65).sort((a,b)=>a.satisfaction-b.satisfaction).find(d=>!used.has(d.id));
 if(weak)add('district',`Review neighborhood · ${byId(weak.id)?.name??'District'}`,`Satisfaction is ${Math.round(weak.satisfaction)}/100. Review service, price, and capacity.`,weak.id);
 if(!actions.length&&active.some(d=>effectivePrice(game,d.id)==='premium'))add('regions','Review regional pricing','Premium pricing can trade satisfaction for stronger revenue.');
 if(!actions.length)add('regions',mood==='happy'?'Plan a sustainable next step':'Explore local improvement options','Review district performance and choose where to invest next.');
 return actions;
}
function presentPeopleMoodNotice(){
 if(!game||$('game').classList.contains('hidden')||!$('modal').classList.contains('hidden')||game.pendingDecision)return false;
 if(!preferences.alerts.community){if(game.pendingPeopleMoodNotices?.length){game.pendingPeopleMoodNotices=[];save();}return false;}
 const queue=game.pendingPeopleMoodNotices??[],notice=queue.shift();
 if(!notice)return false;
 game.pendingPeopleMoodNotices=queue;save();
 const mood=notice.to,actions=townMoodRecommendations(mood),copy=mood==='unhappy'?'Customer satisfaction has slipped, and some neighborhoods may need attention. Start with a service or staffing issue below.':mood==='happy'?'Customers are broadly satisfied. Protect that trust as the network grows.':'The town mood has stabilized. Continue easing local pressures to build satisfaction.';
 const buttons=actions.map(action=>`<button type="button" class="town-mood-action" data-town-mood-action="${action.type}" ${action.districtId?`data-district-id="${action.districtId}"`:''}><strong>${escapeHtml(action.label)} ↗</strong><small>${escapeHtml(action.detail)}</small></button>`).join('');
 showActionSplash(`🏘 Town mood: ${townMoodNames[mood]}`,`<div class="town-mood-change"><span class="town-mood-avatar">${characterSvg('town',mood,normalizeAppearance(game.appearance??appearance))}</span><div><strong>${townMoodNames[notice.from]} → ${townMoodNames[mood]}</strong><small>Community outlook · Month ${notice.month}</small></div></div><p>${copy}</p><h3 class="town-mood-heading">Suggested next steps</h3><div class="town-mood-actions">${buttons}<button type="button" class="town-mood-action secondary" data-town-mood-action="insights"><strong>Review satisfaction drivers ↗</strong><small>See district scores and what is influencing them.</small></button></div>`,{icon:mood==='happy'?'😊':mood==='unhappy'?'😟':'🙂',kicker:'COMMUNITY UPDATE'});
 $('modal-content').querySelectorAll('[data-town-mood-action]').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();const type=button.dataset.townMoodAction,id=button.dataset.districtId;$('modal').classList.add('hidden');jumpToTownMoodAction(type,id);}));
 return true;
}
function jumpToTownMoodAction(type,id){
 if(type==='insights'){showTownspeopleInsights();return;}
 if(type==='staffing'){setMobileView('company');showCrewCosts();return;}
 if(type==='competition'){showRivalPressure();return;}
 if(type==='regions'){showRegionalManagement();return;}
 if(type==='opportunities'){showOpportunityDesk();return;}
 if(type==='repair'||type==='district'){
  if(id)selected=id;
  render();
  if(mobileLayout()){setMobileView('map');toggleMobileDistrict(true);}
  else document.querySelector('.map-card').scrollIntoView({behavior:'smooth',block:'start'});
  if(type==='repair'&&id)showRepairOptions(id);
  else {const focus=type==='district'?$('upgrade-btn'):$('district-name');focus?.focus({preventScroll:true});}
 }
}
let storyPauseCue=null;let storyActiveSince=Date.now(),storyTimingPersistAt=Date.now(),storyTimingEnabled=false;let game=null,selected='north',tech='wireless',mode='casual',scenario='chapters',first='Cedar',second='Bay',companyFirst='Beacon',companySecond='Broadband',companyLogo='⚡',toastTimeout,celebrationOpen=false,actionQueueReturnContext=null,opportunityDeskReturnFilter=null,recapMove=null,greenfieldRun=null,greenfieldTimer=null,greenfieldPendingAward=null,crisisResponseRun=null,crisisResponseTimer=null,crisisResponseStageTimers=[],regionalManagementReturnScroll=null;
let mapArcadeRun=null,mapArcadeTimer=null;
const districtsPerMapPage=12;
const regionalControl=document.createElement('button');regionalControl.id='regional-control';regionalControl.className='management-stat rival-control';regionalControl.type='button';regionalControl.dataset.mobileDestination='company';regionalControl.innerHTML='<span>🗺 REGIONAL MANAGEMENT ↗</span><strong id="regional-value">1 region</strong><small>Pricing · performance · strategy</small>';
regionalControl.dataset.mobileDestination='company';
document.querySelector('.management-bar').append(regionalControl);
document.querySelector('.price-options').previousElementSibling.textContent='COMPANY-WIDE PRICING';
const pricingHint=document.createElement('p');pricingHint.className='context-note';pricingHint.textContent='Sets prices in every region and clears regional overrides. For local prices, open Regional Management.';document.querySelector('.price-options').after(pricingHint);
const mapPages=document.createElement('nav');mapPages.id='district-map-pages';mapPages.className='district-map-pages';mapPages.setAttribute('aria-label','Navigate territory regions');
document.querySelector('.map-stage').before(mapPages);
let savedMapViewBox=null,mapBaseViewBox=null,mapActivityCues=new Map(),mapActivityTimer=null;const mapStage=document.querySelector('.map-stage'),mapCard=document.querySelector('.map-card'),mapFooter=document.querySelector('.map-footer'),mapExpandToggle=$('map-expand-toggle'),mapPopout=document.createElement('section');mapPopout.id='map-popout';mapPopout.className='map-popout hidden';mapPopout.setAttribute('role','dialog');mapPopout.setAttribute('aria-modal','true');mapPopout.setAttribute('aria-labelledby','map-popout-title');mapPopout.innerHTML='<header class="map-popout-header"><div><span class="eyebrow">CITY EXPLORER</span><h2 id="map-popout-title"></h2><small class="map-popout-subtitle">Swipe to browse · Tap a district for controls</small></div><div class="map-popout-actions"><button id="map-popout-fit" type="button" aria-pressed="false">▦ Fit map</button><button id="map-popout-close" type="button" aria-label="Close expanded map">× Close</button></div></header><div id="map-popout-toolbar"></div><div id="map-popout-viewport" class="map-popout-viewport" tabindex="0" aria-label="Scrollable interactive district map"></div>';document.body.append(mapPopout);const mapPopoutToolbar=$('map-popout-toolbar'),mapPopoutViewport=$('map-popout-viewport'),mapPopoutFit=$('map-popout-fit'),mapPopoutClose=$('map-popout-close');let mapPopoutOpen=false,mapReturnScroll=0,mapReturnLeft=0,mapReturnTop=0;
let currentMapLayer='network';
const mapLayerLegend=document.querySelector('.map-legend'),mapLayerToolbar=document.createElement('div');
mapLayerToolbar.id='map-layer-toolbar';mapLayerToolbar.className='map-layer-toolbar';
mapLayerToolbar.setAttribute('role','group');mapLayerToolbar.setAttribute('aria-label','Map information layer');
mapLayerToolbar.innerHTML='<span class="map-layer-label">MAP VIEW</span><button type="button" class="map-layer-button" data-map-layer="network" aria-pressed="true">Network</button><button type="button" class="map-layer-button" data-map-layer="demand" aria-pressed="false">Demand</button><button type="button" class="map-layer-button" data-map-layer="capacity" aria-pressed="false">Capacity</button>';
mapCard.querySelector('.section-title').after(mapLayerToolbar);
const mapLayerLegends={network:[['active','Connected'],['building','Building'],['idle','Available']],demand:[['demand-high','High potential'],['demand-mid','Moderate'],['demand-low','Lower']],capacity:[['capacity-high','Tight'],['capacity-mid','Watch'],['capacity-low','Headroom'],['capacity-none','No network']]};
function setMapLayer(layer){if(!mapLayerLegends[layer])return;currentMapLayer=layer;mapLayerToolbar.querySelectorAll('[data-map-layer]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mapLayer===layer)));mapLayerLegend.innerHTML=mapLayerLegends[layer].map(([kind,label])=>'<span><i class="legend-dot '+kind+'"></i>'+label+'</span>').join('');$('city-map').setAttribute('aria-label','Interactive city map, '+layer+' layer');drawMap();}
mapLayerToolbar.querySelectorAll('[data-map-layer]').forEach(button=>button.addEventListener('click',()=>setMapLayer(button.dataset.mapLayer)));
mapLayerLegend.innerHTML=mapLayerLegends.network.map(([kind,label])=>'<span><i class="legend-dot '+kind+'"></i>'+label+'</span>').join('');
function openMapPopout(){if(mapPopoutOpen)return;mapPopoutOpen=true;mapReturnScroll=window.scrollY;mapReturnLeft=mapStage.scrollLeft;mapReturnTop=mapStage.scrollTop;$('map-popout-title').textContent=`Explore ${game.cityName}`;mapPages.classList.add('map-popout-nav');mapPopoutToolbar.append(mapPages);mapStage.classList.add('map-popout-stage');mapPopoutViewport.append(mapStage);mapPopoutViewport.insertBefore(mapExpandToggle,mapStage);mapPopout.classList.remove('hidden');document.body.classList.add('map-popout-open');mapPopoutViewport.scrollLeft=0;mapPopoutViewport.scrollTop=0;mapExpandToggle.textContent='×';mapExpandToggle.setAttribute('aria-label','Close map');mapExpandToggle.title='Close map';mapPopoutFit.setAttribute('aria-pressed',String(mapStage.classList.contains('mobile-overview')));mapPopoutFit.textContent=mapStage.classList.contains('mobile-overview')?'↔ Explore':'▦ Fit map';mapExpandToggle.focus();}
function closeMapPopout(){if(!mapPopoutOpen)return;mapPopoutOpen=false;const expandedLeft=mapPopoutViewport.scrollLeft,expandedTop=mapPopoutViewport.scrollTop;mapStage.classList.remove('map-popout-stage');mapCard.insertBefore(mapStage,mapFooter);mapStage.append(mapExpandToggle);mapCard.insertBefore(mapPages,mapStage);mapPages.classList.remove('map-popout-nav');mapPopout.classList.add('hidden');document.body.classList.remove('map-popout-open');mapExpandToggle.textContent='⛶';mapExpandToggle.setAttribute('aria-label','Expand map');mapExpandToggle.title='Expand map';mapStage.scrollLeft=mapReturnLeft||expandedLeft;mapStage.scrollTop=mapReturnTop||expandedTop;window.scrollTo(0,mapReturnScroll);mapExpandToggle.focus();}
mapExpandToggle.addEventListener('click',()=>mapPopoutOpen?closeMapPopout():openMapPopout());mapPopoutClose.addEventListener('click',closeMapPopout);mapPopout.addEventListener('click',e=>{if(e.target===mapPopout)closeMapPopout();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mapPopoutOpen)closeMapPopout();});mapPopoutFit.addEventListener('click',()=>{const fit=mapStage.classList.toggle('mobile-overview');savedMapViewBox=null;if(mapBaseViewBox)$('city-map').setAttribute('viewBox',`0 0 ${mapBaseViewBox.width} ${mapBaseViewBox.height}`);mapPopoutFit.setAttribute('aria-pressed',String(fit));mapPopoutFit.textContent=fit?'↔ Explore':'▦ Fit map';$('map-fit').textContent=fit?'↔ Explore':'▦ Fit city';$('map-fit').setAttribute('aria-pressed',String(fit));});
const hqShowcase=document.createElement('button');hqShowcase.type='button';hqShowcase.id='headquarters-showcase';hqShowcase.className='headquarters-showcase';hqShowcase.setAttribute('aria-label','View headquarters designs and permanent legacy rewards');
document.querySelector('.map-card .section-title').after(hqShowcase);
hqShowcase.addEventListener('click',showLegacyCollection);
function renderHeadquarters(){if(!game)return;const h=activeHeadquarters(playerLegacy,game),rank=h.rank;hqShowcase.innerHTML=`<span class="hq-building hq-rank-${rank}" aria-hidden="true"><i></i><i></i><i></i><b>${escapeHtml(game.companyLogo??'⚡')}</b></span><span class="hq-caption"><small>YOUR COMPANY HEADQUARTERS · ${playerLegacy.selected==='auto'?'EVOLVING':'CUSTOM DESIGN'}</small><strong>${escapeHtml(h.name)} ↗</strong><span>${escapeHtml(h.detail)}</span></span><span class="hq-unlock-count">🏆 ${playerLegacy.unlocked.length}/${headquarters.length}</span>`;}
const timePaceKey='network-tycoon-pace',timePaces={relaxed:{label:'Relaxed',ms:9000},standard:{label:'Standard',ms:7000},fast:{label:'Fast',ms:3000}};
const WEEKS_PER_MONTH=4,QUICK_WEEK_MS=450;let weekIndex=0,weekPreview=null,weekRollFrame=0,quickMonthTimer=null;
let monthAdvanceFeedbackTimer=null;
let timeMode='paused',timePace=(()=>{try{const saved=localStorage.getItem(timePaceKey);return Object.hasOwn(timePaces,saved)?saved:'standard';}catch{return 'standard';}})(),timeTimer=null,timeSteps=0,timeResumeAfterEvent=false,timeResumeMode='auto';
const mobileLayout=()=>Boolean(document.body?.classList.contains('nt-shell-on'))||window.matchMedia('(max-width: 680px)').matches;
const districtCompanyControls=$('district-company-controls'),companyFinanceTarget=$('company-finance-target'),mobileGameNav=$('mobile-game-nav');
function syncCompanyFinance(){if(!districtCompanyControls)return;const target=mobileLayout()&&$('game').dataset.mobileView==='company'?companyFinanceTarget:$('district-panel');if(districtCompanyControls.parentElement!==target)target.append(districtCompanyControls);}
function setMobileView(view,{scroll=true}={}){if(!['board','map','company','more'].includes(view))return;$('game').dataset.mobileView=view;mobileGameNav.querySelectorAll('[data-mobile-view-button]').forEach(button=>{if(button.dataset.mobileViewButton===view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});if(view!=='map')toggleMobileDistrict(false);syncCompanyFinance();if(scroll)window.scrollTo({top:0,behavior:'smooth'});}
mobileGameNav.querySelectorAll('[data-mobile-view-button]').forEach(button=>button.addEventListener('click',()=>setMobileView(button.dataset.mobileViewButton)));
window.addEventListener('resize',syncCompanyFinance);
function toggleMobileDistrict(open){if(open&&ntShellOn()){if(ntScreen!=='depot')ntShow('depot');dpOpenDistrict(selected);return;}$('mobile-district-open').setAttribute('aria-expanded',String(Boolean(open)));if(open&&game?.experience==='story')requestAnimationFrame(renderStoryCoach);}
const mapPointers=new Map();let mapPinchState=null,mapClickSuppressedUntil=0;
function mapPointAt(clientX,clientY){const root=$('city-map'),matrix=root.getScreenCTM();if(!matrix)return null;const point=root.createSVGPoint();point.x=clientX;point.y=clientY;return point.matrixTransform(matrix.inverse());}
mapStage.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch')return;mapPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(mapPointers.size===2){const points=[...mapPointers.values()],mid={x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2},box=$('city-map').viewBox.baseVal,anchor=mapPointAt(mid.x,mid.y);if(!anchor)return;mapPinchState={ids:[...mapPointers.keys()],distance:Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y),box:{x:box.x,y:box.y,width:box.width,height:box.height},anchor,fx:(mid.x-$('city-map').getBoundingClientRect().left)/$('city-map').clientWidth,fy:(mid.y-$('city-map').getBoundingClientRect().top)/$('city-map').clientHeight};event.preventDefault();}},{passive:false});
mapStage.addEventListener('pointermove',event=>{if(!mapPinchState||!mapPointers.has(event.pointerId))return;mapPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});const first=mapPointers.get(mapPinchState.ids[0]),second=mapPointers.get(mapPinchState.ids[1]);if(!first||!second)return;event.preventDefault();const distance=Math.hypot(second.x-first.x,second.y-first.y),factor=Math.max(.45,Math.min(2.5,mapPinchState.distance/Math.max(40,distance))),width=Math.max(360,Math.min(1920,mapPinchState.box.width*factor)),height=mapPinchState.box.height*(width/mapPinchState.box.width),box={x:mapPinchState.anchor.x-mapPinchState.fx*width,y:mapPinchState.anchor.y-mapPinchState.fy*height,width,height};savedMapViewBox=box;$('city-map').setAttribute('viewBox',`${box.x} ${box.y} ${box.width} ${box.height}`);},{passive:false});
function endMapPointer(event){if(!mapPointers.has(event.pointerId))return;if(mapPinchState)mapClickSuppressedUntil=Date.now()+350;mapPointers.delete(event.pointerId);if(mapPointers.size<2)mapPinchState=null;}
mapStage.addEventListener('pointerup',endMapPointer);mapStage.addEventListener('pointercancel',endMapPointer);mapStage.addEventListener('click',event=>{if(Date.now()<mapClickSuppressedUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
$('mobile-district-open').addEventListener('click',()=>toggleMobileDistrict(true));

$('map-fit').addEventListener('click',()=>{const stage=document.querySelector('.map-stage'),fit=stage.classList.toggle('mobile-overview');savedMapViewBox=null;if(mapBaseViewBox)$('city-map').setAttribute('viewBox',`0 0 ${mapBaseViewBox.width} ${mapBaseViewBox.height}`);$('map-fit').textContent=fit?'↔ Explore':'▦ Fit city';$('map-fit').setAttribute('aria-pressed',String(fit));if(fit)stage.scrollLeft=0;});
const wheelState={first:{words:firstWords,id:'first-wheel',index:0},second:{words:secondWords,id:'second-wheel',index:0},companyFirst:{words:companyFirstWords,id:'company-first-wheel',index:0},companySecond:{words:companySecondWords,id:'company-second-wheel',index:0},companyLogo:{words:companyLogos.map(x=>x.icon),id:'company-logo-wheel',index:0}};
const byId=id=>districtTemplates.find(d=>d.id===id);
const localDistrict=id=>game?.districts.find(d=>d.id===id);

function toast(message){const el=$('toast');el.textContent=message;el.classList.remove('hidden');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.add('hidden'),3200);}
let hireCelebrationTimeout=null;
function showHireCelebration(name,icon,detail){document.querySelector('.hire-celebration')?.remove();clearTimeout(hireCelebrationTimeout);const pop=document.createElement('div');pop.className='hire-celebration';pop.setAttribute('role','status');pop.setAttribute('aria-live','polite');const confetti=Array.from({length:18},(_,i)=>`<i style="--i:${i};--turn:${(i*360)/18}deg;--delay:${(i%6)*35}ms"></i>`).join('');pop.innerHTML=`<div class="hire-celebration-confetti" aria-hidden="true">${confetti}</div><span class="hire-celebration-kicker">NEW TEAMMATE</span><span class="hire-celebration-avatar" aria-hidden="true">${icon}</span><strong class="hire-celebration-title">Hired!</strong><span class="hire-celebration-name">${escapeHtml(name)} joined your team</span><small>${escapeHtml(detail)}</small>`;document.body.append(pop);hireCelebrationTimeout=setTimeout(()=>{pop.classList.add('leaving');setTimeout(()=>pop.remove(),350);},2600);}
// Name pickers: rows are measured, not assumed (they are 50 px on desktop and 46 px on phones).
// The selected row is the one whose middle is closest to the wheel's middle.
function wheelCenterIndex(el){const mid=el.scrollTop+el.clientHeight/2;let best=-1,dist=Infinity;el.querySelectorAll('.wheel-option').forEach((row,i)=>{const d=Math.abs(row.offsetTop+row.offsetHeight/2-mid);if(d<dist){dist=d;best=i;}});return best;}
function setWheel(which,index,animate=false){const w=wheelState[which];w.index=(index+w.words.length)%w.words.length;const el=$(w.id);const row=el.querySelector(`[data-index="${w.index}"]`);if(row){const top=Math.round(row.offsetTop-(el.clientHeight-row.offsetHeight)/2);if(Math.abs(el.scrollTop-top)>1)el.scrollTo({top,behavior:'instant'});}updateWheel(which);}
function updateWheel(which){const w=wheelState[which];$(w.id).querySelectorAll('.wheel-option').forEach((el,i)=>{const active=i===w.index;el.classList.toggle('active',active);el.setAttribute('aria-selected',active?'true':'false')});if(which==='first')first=w.words[w.index];else if(which==='second')second=w.words[w.index];else if(which==='companyFirst')companyFirst=w.words[w.index];else if(which==='companySecond')companySecond=w.words[w.index];else companyLogo=w.words[w.index];$('preview-city').textContent=`${first} ${second}`;$('preview-company').textContent=`${companyFirst} ${companySecond}`;$('preview-company-logo').textContent=companyLogo;}
function setupWheel(which){const w=wheelState[which],el=$(w.id);el.innerHTML=`<div class="wheel-spacer"></div>${w.words.map((v,i)=>`<div class="wheel-option" role="option" data-index="${i}" aria-selected="false">${which==='companyLogo'?`<span class="logo-option-icon">${v}</span><small>${companyLogos[i].label}</small>`:v}</div>`).join('')}<div class="wheel-spacer"></div>`;
  let timer;el.addEventListener('scroll',()=>{const idx=wheelCenterIndex(el);if(idx<0)return;if(w.index!==idx){w.index=idx;updateWheel(which);}clearTimeout(timer);timer=setTimeout(()=>setWheel(which,idx,false),110)},{passive:true});
  el.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const idx=e.key==='Home'?0:e.key==='End'?w.words.length-1:w.index+(e.key==='ArrowDown'?1:-1);setWheel(which,idx);}});
  el.addEventListener('click',e=>{const row=e.target.closest('[data-index]');if(row)setWheel(which,Number(row.dataset.index));});setWheel(which,0,false);
}

document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.mode;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b===button));}));
document.querySelectorAll('[data-scenario]').forEach(button=>button.addEventListener('click',()=>{scenario=button.dataset.scenario;document.querySelectorAll('[data-scenario]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});$('scenario-detail').textContent=campaignScenarios[scenario].description;}));
$('randomize').addEventListener('click',()=>{const old=`${first} ${second}`;let a,b;do{a=Math.floor(Math.random()*12);b=Math.floor(Math.random()*12);}while(`${firstWords[a]} ${secondWords[b]}`===old);setWheel('first',a);setWheel('second',b);});
$('randomize-company').addEventListener('click',()=>{const old=`${companyFirst} ${companySecond} ${companyLogo}`;let a,b,c;do{a=Math.floor(Math.random()*companyFirstWords.length);b=Math.floor(Math.random()*companySecondWords.length);c=Math.floor(Math.random()*companyLogos.length);}while(`${companyFirstWords[a]} ${companySecondWords[b]} ${companyLogos[c].icon}`===old);setWheel('companyFirst',a);setWheel('companySecond',b);setWheel('companyLogo',c);});
$('start-game').addEventListener('click',()=>{retireSavedCompany();game=createGame(mode,`${first} ${second}`,Math.floor(Math.random()*4294967295),`${companyFirst} ${companySecond}`,companyLogo,scenario);game.experience=scenario==='chapters'?'story':'open';if(game.experience==='story')game.storyCampaign={chapter:1,complete:false,guideStep:1};selected='north';showGame();});
$('home-new').addEventListener('click',()=>{$('overwrite-warning').classList.toggle('hidden',$('resume-game').disabled);$('home').classList.add('hidden');$('setup').classList.remove('hidden');window.scrollTo(0,0);});
$('setup-back').addEventListener('click',()=>showHome());
$('home-settings').addEventListener('click',()=>showSettings());
$('home-tutorial-toggle').addEventListener('click',()=>{const button=$('home-tutorial-toggle'),tutorial=$('home-tutorial'),show=tutorial.classList.contains('hidden');tutorial.classList.toggle('hidden',!show);button.setAttribute('aria-expanded',String(show));const howto=button.querySelector('[data-nh-howto]');if(howto)howto.textContent=show?'Close':'How to play';if(show)tutorial.scrollIntoView({block:'nearest'});});
$('home-hall').addEventListener('click',showLegacyCollection);
$('resume-game').addEventListener('click',()=>{try{game=deserialize(localStorage.getItem(savedKey));selected='north';showGame();}catch(error){console.error('Could not resume saved Network Tycoon game:',error);toast(`Could not resume the saved game: ${error.message||'unexpected error'}. Your saved data is still stored.`);}});
$('new-game').addEventListener('click',()=>{openModal('Start a new company?', '<p>This will replace the current saved game. Your existing progress cannot be recovered after confirming.</p>',true);});
function stopTime(message,{event=false}={}){clearQuickMonth();const wasRunning=timeMode!=='paused';if(event&&wasRunning){timeResumeAfterEvent=true;timeResumeMode=timeMode;}else if(wasRunning&&!event)timeResumeAfterEvent=false;if(timeTimer!==null)clearInterval(timeTimer);timeTimer=null;timeMode='paused';if(message)$('time-feedback').textContent=message;renderTime();}
function captureActionQueueContext(action){const stage=document.querySelector('.map-stage'),panel=$('district-panel');return{action,selected,mobileView:$('game').dataset.mobileView??'board',scrollX:window.scrollX,scrollY:window.scrollY,mapScrollLeft:stage?.scrollLeft??0,panelScrollTop:panel?.scrollTop??0,mobilePanelOpen:panel?.classList.contains('mobile-open')??false};}
function refreshActionQueueNext(){const control=$('modal-review-next');if(!control)return;const buttons=[...$('action-queue').querySelectorAll('[data-queue-action]')],current=buttons.findIndex(button=>button.dataset.queueAction===actionQueueReturnContext?.action),next=buttons[current<0?0:current+1];control.dataset.queueAction=next?.dataset.queueAction??'';control.textContent=next?`Review next: ${next.querySelector('.queue-copy strong')?.textContent??'queued action'} →`:'';control.classList.toggle('hidden',!actionQueueReturnContext?.fromQueue||!next);}
function restoreActionQueueContext(){const context=actionQueueReturnContext;if(!context)return;actionQueueReturnContext=null;if(!game||$('game').classList.contains('hidden'))return;setMobileView(context.mobileView??'board',{scroll:false});selected=context.selected;render();toggleMobileDistrict(context.mobilePanelOpen);const stage=document.querySelector('.map-stage'),panel=$('district-panel');if(stage)stage.scrollLeft=context.mapScrollLeft;if(panel)panel.scrollTop=context.panelScrollTop;window.scrollTo(context.scrollX,context.scrollY);const target=$(`[data-queue-action="${context.action}"]`)??$('action-queue-title');if(target=== $('action-queue-title'))target.setAttribute('tabindex','-1');target?.focus({preventScroll:true});}

function focusRecapControl(controlId){const companyControls=['company-pricing','loan-btn','staffing-manage','crew-control','rival-control','opportunity-control','regional-control','victory-control'].includes(controlId),panel=mobileLayout()&&companyControls?companyFinanceTarget:$('district-panel');if(mobileLayout()){setMobileView(companyControls?'company':'map',{scroll:false});if(!companyControls)toggleMobileDistrict(true);}panel.scrollIntoView({behavior:'smooth',block:'center'});const control=controlId==='company-pricing'?document.querySelector('.price-options button.selected'):$(controlId);control?.focus({preventScroll:true});control?.classList.add('recap-focus');setTimeout(()=>control?.classList.remove('recap-focus'),1800);}
function territoryOpportunityGroups(){
 const unserved=game.districts.filter(d=>d.status==='unserved'),upgrades=game.districts.filter(d=>{const t=byId(d.id);return !game.bankrupt&&d.status==='active'&&d.capacity>0&&t&&d.capacity<t.premises&&d.subscribers/d.capacity>=.85&&game.cash>=projectCost(game,d.id,d.technology)*.45;});
 return {unserved,upgrades};
}
function showTerritoryOpportunities(){
 const {unserved,upgrades}=territoryOpportunityGroups(),section=(title,icon,districts,kind)=>districts.length?`<section class="district-opportunity-section"><h3>${icon} ${title} <span>${districts.length}</span></h3><div class="district-opportunity-list">${districts.map(d=>{
  const t=byId(d.id),reachable=kind==='build'&&canBuild(game,d.id),cost=kind==='build'?projectCost(game,d.id,tech):Math.round(projectCost(game,d.id,d.technology)*.45),affordable=game.cash>=cost,controlId=kind==='build'?'build-btn':'upgrade-btn';
  const headline=kind==='build'?(game.bankrupt?'Company recovery required':reachable&&affordable?'Ready to connect':!reachable?'Needs a nearby network':'Funds needed'):`Capacity nearing limit · ${Math.round(d.subscribers/Math.max(1,d.capacity)*100)}% in use`;
  const detail=kind==='build'?`${t.premises.toLocaleString()} premises · ${game.bankrupt?'Expansion paused during bankruptcy':reachable&&affordable?`builds from ${money(cost)}`:!reachable?'Connect an adjacent district first':`lowest network estimate ${money(cost)}`}`:`${d.subscribers.toLocaleString()} customers · ${d.capacity.toLocaleString()} / ${t.premises.toLocaleString()} total premises · upgrade ${money(cost)}`;
  const action=kind==='build'&&(!reachable||!affordable||game.bankrupt)?'View district':'Review options';
  return `<button type="button" class="decision-button district-opportunity-option" data-territory-district="${escapeHtml(d.id)}" data-territory-control="${controlId}"><span class="district-opportunity-copy"><strong>${escapeHtml(t.name)} · ${headline}</strong><small>${detail}</small></span><span class="district-opportunity-action">${action} →</span></button>`;
 }).join('')}</div></section>`:'';
 openModal('🗺 District opportunities',`<p>Choose a district to inspect its connection or capacity options. You’ll see the available controls before authorizing a project.</p><div class="district-opportunity-menu">${section('Without service','📡',unserved,'build')}${section('Ready for capacity upgrades','✦',upgrades,'upgrade')}</div>`);
 $('modal-content').querySelectorAll('[data-territory-district]').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();event.stopPropagation();const id=button.dataset.territoryDistrict,controlId=button.dataset.territoryControl,context=actionQueueReturnContext;
  if(context)context.selected=id;else selected=id;
  $('modal').classList.add('hidden');if(context)restoreActionQueueContext();else render();focusRecapControl(controlId);
 }));
}

function showNetworkCareDesk(){
 const aging=game.districts.filter(d=>d.status==='active'&&d.technology&&(d.assetAgeMonths??0)>=36).sort((a,b)=>districtNetworkCondition(a)-districtNetworkCondition(b));
 const cards=aging.map(d=>{const condition=districtNetworkCondition(d),cost=networkRefreshCost(game,d.id),blocked=Boolean(d.deferredRepair||d.outageMonths>0),rate=Math.round(districtUpkeepRate(d)*100);return `<article class="network-care-card" data-tone="${condition<70?'risk':'warn'}"><div class="network-care-head"><span aria-hidden="true">${condition<70?'⚠️':'🛠️'}</span><strong>${escapeHtml(byId(d.id).name)}</strong><b>${condition}%</b></div><div class="network-condition-meter"><i style="width:${condition}%"></i></div><div class="network-care-foot"><small>${blocked?'Restore service first':`${rate}% upkeep · ${d.assetAgeMonths??0} months old`}</small><button type="button" class="secondary-button" data-refresh-network="${escapeHtml(d.id)}" ${blocked||!canFundPurchase(cost)?'disabled':''}>${!canFundPurchase(cost)?'Need funds':blocked?'Repair first':`Refresh · ${money(cost)}`}</button></div></article>`;}).join('');
 openModal('📡 Network upkeep',`${aging.length?`<div class="network-care-summary"><strong>${aging.length} network${aging.length===1?'':'s'} ready for attention</strong><span>Upkeep starts at 22% of revenue and can rise to 50% as equipment ages. Refresh resets the rate and protects customer growth.</span></div><div class="network-care-list">${cards}</div>`:'<div class="network-care-all-clear"><span>✨</span><strong>Networks are in good shape</strong><small>Upkeep starts at 22% and rises with age. Refresh choices appear after 36 months.</small></div>'}`);
 $('modal-content').querySelectorAll('[data-refresh-network]').forEach(button=>button.addEventListener('click',()=>{const id=button.dataset.refreshNetwork,cost=networkRefreshCost(game,id),name=byId(id).name;confirmPurchaseFunding('Network refresh',cost,()=>{try{game=refreshDistrictNetwork(game,id);save();render();showActionSplash('Network refreshed',`<p><strong>${escapeHtml(name)}</strong> is back in top condition.</p><div class="refresh-result"><span>NETWORK HEALTH</span><strong>100% ✨</strong><small>−${money(cost)} · lower upkeep restored</small></div>`,{icon:'📡',kicker:'NEIGHBORHOOD UPGRADE'});}catch(error){toast(error.message);}});}));
}
function showCashFlowDesk(){
 const entries=game.history.slice(-3),trend=entries.length?entries.reduce((sum,entry)=>sum+entry.closingCash-entry.openingCash,0)/entries.length:0,last=game.history.at(-1),trendTone=trend<0?'negative':'positive';
 openModal('💵 Cash flow',`<div class="cashflow-readout"><div><small>RECENT TREND</small><strong class="${trendTone}">${entries.length?`${trend<0?'−':'+'}${money(Math.abs(trend))}/mo`:'New company'}</strong></div><div><small>OPERATING FLOW</small><strong class="${(last?.operatingCashFlow??0)<0?'negative':'positive'}">${money(last?.operatingCashFlow??0)}/mo</strong></div><div><small>CASH RESERVE</small><strong>${money(game.cash)}</strong></div></div><div class="cashflow-tools"><button type="button" class="decision-button" data-cashflow-regions><strong>⚙️ Lower regional upkeep</strong><small>Efficiency strategy reduces network upkeep by 10%.</small></button><button type="button" class="decision-button" data-cashflow-funding><strong>🏦 Review funding</strong><small>Compare available loans and current debt.</small></button></div>`);
 $('modal-content').querySelector('[data-cashflow-regions]').addEventListener('click',()=>{ $('modal').classList.add('hidden');showRegionalManagement();});
 $('modal-content').querySelector('[data-cashflow-funding]').addEventListener('click',()=>{ $('modal').classList.add('hidden');showFinancing();});
}

function showReputationDesk(){
 if(!game)return;
 const score=Math.max(0,Math.min(100,game.reputation)),tier=score>=80?'Neighborhood favorite':score>=60?'Building trust':score>=40?'Mixed reputation':'At risk';
 openModal('⭐ Reputation',`<div class="reputation-readout"><span aria-hidden="true">${score>=80?'🌟':score>=60?'🤝':score>=40?'🏘️':'⚠️'}</span><strong>${score}<small> / 100</small></strong><b>${tier}</b></div><p>Town trust grows with reliable service and thoughtful local choices. Repairs, fair pricing, and community projects can help rebuild it.</p><button id="reputation-towns" class="secondary-button full" type="button">🏘 Review town satisfaction ↗</button>`);
 $('reputation-towns').addEventListener('click',showTownspeopleInsights);
}
const storyChapters=[
 {title:'The first connection',intro:'The town is ready for better service. Choose a neighborhood and connect it.',goal:'Connect your first neighborhood.',target:1,measure:stats=>stats.connected,icon:'🏘️'},
 {title:'Word gets around',intro:'More neighbors are asking to join. Welcome 250 customers to your growing network.',goal:'Welcome 250 customers.',target:250,measure:stats=>stats.customers,icon:'👋'},
 {title:'A town connected',intro:'Bring more of the town online. Choose where to grow, and build a network people can rely on.',goal:'Connect 4 neighborhoods.',target:4,measure:stats=>stats.connected,icon:'🌳'},
 {title:'Room to grow',intro:'The first neighborhoods are thriving. Extend service to two more communities and decide where your next investment belongs.',goal:'Connect 6 neighborhoods.',target:6,measure:stats=>stats.connected,icon:'🛣️'},
 {title:'Trust takes work',intro:'A growing network brings more expectations. Keep service dependable and listen when customers need help.',goal:'Reach 75 reputation.',target:75,measure:stats=>stats.reputation,icon:'🤝'},
 {title:'Across the county line',intro:'The next chapter begins beyond the town center. Open a second region and bring its first neighborhood online.',goal:'Serve 2 regions.',target:2,measure:stats=>stats.regions,icon:'🗺️'},
 {title:'A faster promise',intro:'Long-term growth needs capacity. Upgrade two active neighborhoods to Fast Fiber.',goal:'Have 2 active Fast Fiber neighborhoods.',target:2,measure:stats=>stats.fiber,icon:'⚡'},
 {title:'A broader footprint',intro:'Competition is following the growth. Build a network that reaches ten neighborhoods before the next wave arrives.',goal:'Connect 10 neighborhoods.',target:10,measure:stats=>stats.connected,icon:'🏙️'},
 {title:'Two thousand voices',intro:'Every new connection adds a household counting on you. Welcome 2,000 customers.',goal:'Welcome 2,000 customers.',target:2000,measure:stats=>stats.customers,icon:'📣'},
 {title:'A regional operator',intro:'Your company has outgrown its original market. Establish service in a third region.',goal:'Serve 3 regions.',target:3,measure:stats=>stats.regions,icon:'🌐'},
 {title:'Reliable month after month',intro:'Growth only lasts when the books work. Keep operating cash flow positive for six months in a row.',goal:'Post positive operating cash flow for 6 consecutive months.',target:6,measure:stats=>stats.profitStreak,icon:'📈'},
 {title:'Sixteen strong',intro:'The network now connects distant communities. Reach sixteen active neighborhoods.',goal:'Connect 16 neighborhoods.',target:16,measure:stats=>stats.connected,icon:'🧭'},
 {title:'A town that trusts you',intro:'The customer base keeps widening. Welcome 5,000 subscribers across the network.',goal:'Welcome 5,000 customers.',target:5000,measure:stats=>stats.customers,icon:'🏡'},
 {title:'Four corners connected',intro:'One region is no longer enough. Expand into a fourth region and make the service footprint feel truly regional.',goal:'Serve 4 regions.',target:4,measure:stats=>stats.regions,icon:'📍'},
 {title:'Fiber where it matters',intro:'Put lasting capacity where demand is strongest. Upgrade eight active neighborhoods to Fast Fiber.',goal:'Have 8 active Fast Fiber neighborhoods.',target:8,measure:stats=>stats.fiber,icon:'💡'},
 {title:'A year of resilience',intro:'A larger network brings difficult months. Maintain positive operating cash flow for a full year.',goal:'Post positive operating cash flow for 12 consecutive months.',target:12,measure:stats=>stats.profitStreak,icon:'🛡️'},
 {title:'Twenty-four neighborhoods',intro:'The company has become part of daily life across the map. Connect twenty-four neighborhoods.',goal:'Connect 24 neighborhoods.',target:24,measure:stats=>stats.connected,icon:'🏘️'},
 {title:'The regional network',intro:'Close the campaign by showing that the network can sustain the city for the long haul. Build $5 million in lifetime revenue.',goal:'Earn $5 million in lifetime revenue.',target:5000000,measure:stats=>stats.lifetimeRevenue,icon:'🏆'},
];
function storyStats(){const connected=game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length,customers=game.districts.reduce((sum,d)=>sum+d.subscribers,0),regions=activeRegionCount(game),fiber=game.districts.filter(d=>(d.status==='active'||d.status==='upgrading')&&d.technology==='fiber').length,lifetimeRevenue=game.history.reduce((sum,month)=>sum+(month.revenue??0),0);return{connected,customers,regions,fiber,reputation:game.reputation??0,profitStreak:game.storyCampaign?.profitStreakMonths??0,lifetimeRevenue};}
const storyGuideSteps={
 1:{target:'.map-stage',icon:'🗺️',title:'1 · City map',copy:'Your map is home base. Neighborhoods and connections live here.',tour:true},
 2:{target:'#dashboard',icon:'📊',title:'2 · Company snapshot',copy:'Cash, customers, monthly flow, and revenue stay up here.',tour:true},
 3:{target:'#action-queue',icon:'⚡',title:'3 · Next Moves',copy:'Urgent needs appear first. Optional growth can wait.',tour:true},
 4:{target:'#crew-control',related:'#rival-control',icon:'🧰',title:'4 · Team and rivals',copy:'Manage your crew here and keep an eye on nearby competitors.',tour:true},
 5:{target:'#opportunity-control',icon:'🎯',title:'5 · Opportunities',copy:'Grants, bids, and neighborhood events collect here.',tour:true},
 6:{target:'#world-overview-open',icon:'🌎',title:'6 · Wider city',copy:'Open the globe to explore the city beyond this map.',tour:true},
 7:{target:'.map-stage',icon:'📍',title:'Ready to connect?',copy:'Tour complete. Choose the highlighted neighborhood to begin.'},
 8:{target:'#technology-list',icon:'📡',title:'Choose a network',copy:'Compare the network options for this neighborhood.'},
 9:{target:'#build-btn',icon:'🏗️',title:'Plan your build',copy:'Open the build plan and check the connection time.'},
 10:{target:'.flip-board',related:'.route-actions',icon:'🎴',title:'Choose your price',copy:'Flip up to five cards for a new offer, or use Quick Build at the base price.'},
 11:{target:'#next-month',icon:'⏳',title:'Bring it to life',copy:'Advance one month at a time until the network is connected.'},
 12:{target:'#action-queue',icon:'💬',title:'Check neighborhood needs',copy:'Requests, repairs, and new opportunities will appear in Next Moves.',finish:true,doneStep:13},
 14:{target:'#arcade-board',icon:'🎮',title:'Mini games',copy:'Have you tried the mini games? Find them in the MORE menu.',next:true},
 15:{target:'.map-stage',related:'#next-month',icon:'🗺️',title:'Map surprises',copy:'Keep an eye on the map for surprises as districts come online.',finish:true,doneStep:16},
};
const storyChapterGuidance={
 4:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'🗺️',title:'Connect two more neighborhoods',copy:'Choose an unserved district, compare its network options, and start a build. The goal is six connected neighborhoods.'},
 5:{id:'start',target:'#reputation-control',related:'#opportunity-control',view:'company',icon:'🤝',title:'Build local trust',copy:'Review reputation and customer satisfaction. Fair pricing, reliable service, repairs, and community choices can all help.'},
 6:{id:'start',target:'#district-map-pages',related:'.map-stage',view:'map',icon:'🌐',title:'Serve another region',copy:'Use the region pages to find an unserved district beyond your current footprint. Connect one to serve two regions.'},
 7:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'⚡',title:'Upgrade two connections',copy:'Select a connected neighborhood and convert it to Fast Fiber. Let the project finish, then repeat once.'},
 8:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'🏙️',title:'Connect ten neighborhoods',copy:'Choose additional unserved districts and connect them one at a time. Your goal is ten active neighborhoods.'},
 9:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'👥',title:'Welcome two thousand customers',copy:'Bring more neighborhoods online and advance months to welcome their subscribers.'},
 10:{id:'start',target:'#district-map-pages',related:'.map-stage',view:'map',icon:'🌐',title:'Establish a third region',copy:'Explore the map pages and connect a neighborhood in a third region.'},
 11:{id:'start',target:'#next-month',related:'#flow-value',view:'map',icon:'📈',title:'Protect six profitable months',copy:'Keep operating cash flow positive for six months in a row. Review the flow after each month before advancing again.'},
 12:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'🧭',title:'Connect sixteen neighborhoods',copy:'Continue building across the map until sixteen neighborhoods are connected.'},
 13:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'🏡',title:'Welcome five thousand customers',copy:'Grow the network, keep service dependable, and advance months as new subscribers join.'},
 14:{id:'start',target:'#district-map-pages',related:'.map-stage',view:'map',icon:'📍',title:'Enter a fourth region',copy:'Use the map pages to find the next region, then connect its first neighborhood.'},
 15:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'💡',title:'Put fiber where demand is growing',copy:'Select active non-fiber neighborhoods and convert them to Fast Fiber until eight are upgraded.'},
 16:{id:'start',target:'#next-month',related:'#flow-value',view:'map',icon:'🛡️',title:'Sustain a year of positive flow',copy:'Review monthly cash flow and advance one month at a time. A negative month resets the twelve-month streak.'},
 17:{id:'start',target:'.map-stage',related:'#mobile-district-open',view:'map',icon:'🏘️',title:'Connect twenty-four neighborhoods',copy:'Continue expanding district by district until twenty-four are active.'},
 18:{id:'start',target:'#revenue-value',related:'.map-stage',view:'board',icon:'🏆',title:'Build lasting revenue',copy:'Keep the network operating and growing until lifetime revenue reaches five million dollars.'}
};
function storyActionGuidance(){
 const state=game?.storyCampaign;
 if(!state||game.experience!=='story'||!state.storyTwoStarted||state.complete)return null;
 const number=state.chapter,story=storyChapters[number-1],stats=storyStats();if(!story||story.measure(stats)>=story.target)return null;
 const selectedDistrict=localDistrict(selected),building=game.districts.find(d=>d.status==='building');
 const cue=(id,target,title,copy,options={})=>({id,target,title,copy,view:options.view||'map',related:options.related,icon:story.icon,pup:options.pup});
 const mapCue=(id,title,copy,related='#mobile-district-open')=>cue(id,'.map-stage',title,copy,{view:'map',related});
 const actionQueueCue=(id,title,copy)=>cue(id,'#action-queue',title,copy,{view:'board',related:'#cash-value',pup:'Mack'});
 const buildCue=(district,title='Choose a network and build')=>cue('build-'+district.id,'#build-btn',title,'Choose a network for '+(byId(district.id)?.name||'this neighborhood')+', then review cost and construction time before starting.',{view:'map',related:'#technology-list',pup:'Pooch'});
 const monthCue=(district,title='Bring the project online')=>cue('month-'+district.id,'#next-month',title,(byId(district.id)?.name||'This district')+' is still in progress. Advance a month when you are ready, then return to the next story action.',{view:'map',related:'#time-feedback',pup:'Pooch'});
 const connectionChapters=[4,8,12,17];
 if(connectionChapters.includes(number)){
  if(building)return monthCue(building,'Finish the next connection');
  if(selectedDistrict?.status==='unserved'){
   if(!canBuild(game,selected))return actionQueueCue('funding-'+selected,'Check what is blocking this build','This neighborhood is ready, but its build is not available yet. Review Next Moves and your cash before returning to the map.');
   return buildCue(selectedDistrict,'Choose a network and build');
  }
  return mapCue('select-'+stats.connected,'Connect '+(story.target-stats.connected)+' more neighborhood'+(story.target-stats.connected===1?'':'s'),'Select an unserved district on the map, open its controls, and start the next connection. Your goal is '+story.target+' active neighborhoods.');
 }
 if([6,10,14].includes(number)){
  const newRegionBuild=game.districts.find(d=>d.status==='building'&&regionIndex(game,d.id)>=stats.regions);
  if(newRegionBuild)return monthCue(newRegionBuild,'Bring the new region online');
  if(selectedDistrict?.status==='unserved'&&regionIndex(game,selected)>=stats.regions){
   if(!canBuild(game,selected))return actionQueueCue('region-funding-'+selected,'Prepare this regional build','Review available cash and Next Moves, then return to this district to start service.');
   return buildCue(selected,'Connect a neighborhood in this region');
  }
  return cue('region-'+stats.regions,'#district-map-pages','Find region '+(stats.regions+1),'Use the map pages to locate an unserved district in a new region. Select it, then start a network build.',{view:'map',related:'.map-stage',pup:'Mack'});
 }
 if([7,15].includes(number)){
  const fiberBuild=game.districts.find(d=>d.status==='upgrading'&&d.technology==='fiber');
  if(fiberBuild)return monthCue(fiberBuild,'Finish the fiber upgrade');
  if(selectedDistrict&&['active','upgrading'].includes(selectedDistrict.status)&&selectedDistrict.technology!=='fiber'){
   return cue('fiber-'+selected,'#convert-btn','Convert this neighborhood to Fast Fiber','Choose Convert to Fast Fiber, review the investment, and let the upgrade finish. '+stats.fiber+' of '+story.target+' fiber neighborhoods are counted so far.',{view:'map',related:'#technology-list',pup:'Mack'});
  }
  return mapCue('fiber-select-'+stats.fiber,'Choose a connected neighborhood',stats.fiber+' of '+story.target+' Fast Fiber neighborhoods are counted. Select an active non-fiber district and open its controls.','#mobile-district-open');
 }
 if(number===5)return cue('reputation','#reputation-control','Review reputation and service','Open the reputation view for practical trust drivers. Repair service problems, keep pricing fair, and respond to community invitations.',{view:'company',related:'#opportunity-control',pup:'Mack'});
 if([11,16].includes(number)){
  const streak=stats.profitStreak,flow=game.history.at(-1)?.operatingCashFlow??0;
  return cue('cashflow-'+streak+'-'+(flow<0?'negative':'positive'),flow<=0?'#flow-value':'#next-month',flow<=0?'Steady the monthly cash flow':'Continue the positive streak · '+streak+' of '+story.target+' months',flow<=0?'Review cash flow and costs before advancing. A negative month resets the streak.':'Advance one month at a time while operating cash flow stays positive. Review the Board if the trend changes.',{view:flow<=0?'board':'map',related:flow<=0?'#next-month':'#flow-value',pup:flow<=0?'Mack':'Pooch'});
 }
 if([9,13].includes(number)){
  if(building)return monthCue(building,'Grow the customer base');
  return mapCue('customers-'+stats.connected,'Grow toward '+story.target.toLocaleString()+' customers','Connect more neighborhoods, then advance months as subscribers join. Keep service quality steady as the network grows.','#mobile-district-open');
 }
 if(number===18){
  if(building)return monthCue(building,'Keep the network growing');
  return cue('revenue','#revenue-value','Watch lifetime revenue grow','Connected neighborhoods bring recurring revenue. Keep service healthy, add customers, and check lifetime progress in the Board.',{view:'board',related:'#map-heading',pup:'Pooch'});
 }
 return null;
}
function setStoryPauseCue(id,pup,title,copy,target,view='board',related){
 if(game?.experience!=='story'||game.storyCampaign?.complete)return;
 storyPauseCue={id,pup,title,copy,target,view,related,icon:pup==='Mack'?'🧭':'💬'};
 if(mobileLayout()&&document.getElementById('game').dataset.mobileView!==view)setMobileView(view,{scroll:false});
 renderStoryCoach();
}

function setStoryGuideStep(step){
 if(!game?.storyCampaign)return;
 if(step===13&&game.month>=25)step=14;
 game.storyCampaign.guideStep=step;
 const views={1:'map',2:'board',3:'board',4:'company',5:'company',6:'map',7:'map',8:'map',9:'map',10:'map',11:'map',12:'board',14:'more',15:'map',16:'map'};
 if(views[step])setMobileView(views[step],{scroll:false});
 save();renderStoryCoach();
}
function renderStoryCoach(){if(document.body.classList.contains('nt-shell-on')){document.querySelectorAll('.story-coach,.story-coach-pointer,.story-spotlight').forEach(el=>el.remove());return;}
 const state=game?.storyCampaign,existing=$('story-coach'),modal=$('modal');
 const clearTargets=()=>document.querySelectorAll('.story-guide-target,.story-guide-related,.story-guide-arriving,.story-first-build-target').forEach(el=>el.classList.remove('story-guide-target','story-guide-related','story-guide-arriving','story-first-build-target'));
 if(modal&&!modal.classList.contains('hidden')){if(!existing?.closest('#modal-content'))existing?.remove();clearTargets();return;}
 const postStoryCue=[14,15].includes(state?.guideStep);
 const regularStep=state?.guideStep&&!([0,13].includes(state.guideStep)||state.guideStep>=16)?storyGuideSteps[state.guideStep]:null;
 const openingCue=state?.storyTwoStarted&&state.chapterGuideOpen&&state.chapterGuideChapter===state.chapter?storyChapterGuidance[state.chapter]:null;
 const actionCue=state?.storyTwoStarted&&!postStoryCue?storyActionGuidance():null;
 const isPauseCue=Boolean(storyPauseCue);
 const isChapterCue=Boolean(!isPauseCue&&!regularStep&&!postStoryCue&&(openingCue||actionCue));
 const step=isPauseCue?storyPauseCue:postStoryCue?storyGuideSteps[state.guideStep]:regularStep?regularStep:openingCue||actionCue;
 if(!state||(!step&&!postStoryCue)||(!postStoryCue&&game.experience!=='story')||(!postStoryCue&&state.complete)){existing?.remove();clearTargets();return;}
 const stepToShow=step??storyGuideSteps[state.guideStep];if(!stepToShow){existing?.remove();clearTargets();return;}
 const activeCueId=isPauseCue?'pause-'+storyPauseCue.id:isChapterCue?'chapter-'+state.chapter+'-'+(stepToShow.id||'start'):String(state.guideStep);
 if(isChapterCue&&state.chapterGuideHiddenKey===activeCueId){existing?.remove();clearTargets();return;}
 if((isChapterCue||isPauseCue)&&stepToShow.view&&mobileLayout()&&$('game').dataset.mobileView!==stepToShow.view)setMobileView(stepToShow.view,{scroll:false});
 const target=document.querySelector(stepToShow.target);if(!target){existing?.remove();clearTargets();return;}
 let cue=existing;if(!cue){cue=document.createElement('aside');cue.id='story-coach';}
 const changed=cue.dataset.guideActionId!==activeCueId;
 const oldTarget=cue.dataset.focusTarget?document.querySelector(cue.dataset.focusTarget):null;
 const oldRelated=cue.dataset.relatedTarget?document.querySelector(cue.dataset.relatedTarget):null;
 if(changed){
  oldTarget?.classList.remove('story-guide-target','story-guide-arriving','story-first-build-target');
  oldRelated?.classList.remove('story-guide-related');
  cue.className='story-coach story-coach-inline';
  cue.setAttribute('role','status');cue.setAttribute('aria-live','polite');cue.setAttribute('aria-label','Story guide: '+stepToShow.title);
  const nextLabel=state.guideStep===6?'Start building →':'Next →';
  const controls=isPauseCue?'<button type="button" class="story-coach-skip" data-story-pause-dismiss>Got it</button>':isChapterCue?'<button type="button" class="story-coach-skip" data-chapter-guide-dismiss>Got it</button>':stepToShow.tour||stepToShow.next?'<button type="button" class="story-coach-next" data-guide-next>'+nextLabel+'</button>'+(stepToShow.tour&&state.guideStep<6?'<button type="button" class="story-coach-skip" data-guide-skip>Skip tour</button>':''):stepToShow.finish?'<button type="button" class="story-coach-next" data-guide-finish>Done</button>':'<button type="button" class="story-coach-skip" data-guide-dismiss aria-label="Dismiss guide" title="Dismiss guide">×</button>';
  cue.innerHTML='<span class="story-coach-icon" aria-hidden="true">'+stepToShow.icon+'</span><span class="story-coach-copy"><strong>'+escapeHtml(stepToShow.title)+'</strong>'+(stepToShow.tour?'<em class="story-coach-progress">QUICK TOUR · '+state.guideStep+' / 6</em>':'')+'<small>'+escapeHtml(stepToShow.copy)+'</small></span><span class="story-coach-actions">'+controls+'</span>';
  cue.dataset.guideStep=isChapterCue||isPauseCue?'chapter-'+state.chapter:String(state.guideStep);
  cue.dataset.guideActionId=activeCueId;
  cue.dataset.guidePup=stepToShow.pup||(state.chapter%2?'Pooch':'Mack');
  cue.dataset.focusTarget=stepToShow.target;
  cue.dataset.relatedTarget=stepToShow.related||'';
  cue.querySelector('[data-guide-next]')?.addEventListener('click',()=>setStoryGuideStep(state.guideStep===6?7:state.guideStep+1));
  cue.querySelector('[data-guide-skip]')?.addEventListener('click',()=>setStoryGuideStep(7));
  cue.querySelector('[data-guide-dismiss]')?.addEventListener('click',()=>setStoryGuideStep(13));
  cue.querySelector('[data-guide-finish]')?.addEventListener('click',()=>{if(stepToShow.doneStep===16)game.storyCampaign.postYearTwoCuesComplete=true;setStoryGuideStep(stepToShow.doneStep??13);});
  cue.querySelector('[data-story-pause-dismiss]')?.addEventListener('click',()=>{storyPauseCue=null;renderStoryCoach();});
  cue.querySelector('[data-chapter-guide-dismiss]')?.addEventListener('click',()=>{const current=game?.storyCampaign;if(!current)return;current.chapterGuideOpen=false;current.chapterGuideSeen=current.chapter;current.chapterGuideHiddenKey=activeCueId;save();renderStoryCoach();});
 }
 target.classList.add('story-guide-target');
 if(stepToShow.related)document.querySelector(stepToShow.related)?.classList.add('story-guide-related');
 if(state.guideStep===7)document.querySelector('.district-tile.selected:not(.world-struggling)')?.classList.add('story-first-build-target');
 const cueAnchor=target;
 if(target.closest('#modal-content')){const grid=target.closest('.flip-board'),parent=target.closest('#modal-content');if(cue.parentElement!==parent||cue.nextElementSibling!==(grid||target))parent.insertBefore(cue,grid||target);}
 else if(cueAnchor.parentElement&&(cue.parentElement!==cueAnchor.parentElement||cue.nextElementSibling!==cueAnchor))cueAnchor.parentElement.insertBefore(cue,cueAnchor);
 const needsReveal=changed||cue.dataset.pendingReveal==='true';
 if(needsReveal){
  const canReveal=cue.getClientRects().length>0&&target.getClientRects().length>0;
  if(canReveal){
   requestAnimationFrame(()=>{
    const reduceMotion=document.documentElement.classList.contains('pref-reduced-motion');
    cue.scrollIntoView({block:'start',behavior:reduceMotion?'auto':'smooth'});
    target.classList.add('story-guide-arriving');
    window.setTimeout(()=>target.classList.remove('story-guide-arriving'),900);
    delete cue.dataset.pendingReveal;
   });
  }else cue.dataset.pendingReveal='true';
 }
}

function focusStoryContinuePrompt(card,promptId){
 if(card.dataset.storyContinueFocus===promptId)return;
 card.dataset.storyContinueFocus=promptId;
 requestAnimationFrame(()=>{if(!card.isConnected)return;card.scrollIntoView({block:'start',inline:'nearest',behavior:document.documentElement.classList.contains('pref-reduced-motion')?'auto':'smooth'});});
}
function ensureStoryPlaytimeStyles(){
 if(document.getElementById('story-playtime-style'))return;
 const style=document.createElement('style');style.id='story-playtime-style';style.textContent='.story-playtime-total{display:grid;gap:4px;margin-top:12px;padding:10px 12px;border:1px solid #9fcbb2;border-radius:12px;background:#effaf2}.story-playtime-total strong{font-size:.86rem}.story-playtime-total small{font-size:.76rem;line-height:1.4;color:#466b62}.story-playtime-details{margin-top:8px}.story-playtime-details summary{min-height:40px;display:flex;align-items:center;cursor:pointer;font-weight:800;color:#245f4b}.story-playtime-details ol{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 16px;margin:8px 0 0;padding:0;list-style:none}.story-playtime-details li{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #d9e8df;font-size:.77rem}.story-playtime-details li span{min-width:0}.story-playtime-details li strong{white-space:nowrap}.dark-mode .story-playtime-total{border-color:#517e64;background:#233a2f}.dark-mode .story-playtime-total small{color:#c4decf}.dark-mode .story-playtime-details summary{color:#a8e4c1}.dark-mode .story-playtime-details li{border-color:#405b4a}@media(max-width:680px){.story-playtime-total{padding:9px}.story-playtime-details ol{grid-template-columns:1fr}.story-playtime-details li{font-size:.8rem}}';
 document.head.append(style);
}
function renderStoryCampaign(){
 const card=$('story-campaign-card');if(!card)return;
 const active=game.experience==='story';$('game').classList.toggle('story-experience',active&&!game.storyCampaign?.complete);card.classList.toggle('hidden',!active);
 if(!active)return;
 if(!game.storyCampaign){game.storyCampaign={chapter:1,complete:false,profitStreakMonths:0};save();}
 const state=game.storyCampaign;
 // Saves made before the regional story existed finished the three chapter opening arc.
 if(state.complete&&!state.storyTwoStarted){state.complete=false;state.firstStoryComplete=true;state.chapter=3;save();}
 if(state.firstStoryComplete&&!state.storyTwoStarted){
  card.className='story-campaign-card is-finished';
  card.innerHTML='<div class="story-card-icon" aria-hidden="true">🏆</div><div class="story-card-copy"><span class="eyebrow">STORY ONE COMPLETE</span><h3>The town is connected!</h3><p>You built the foundation. Choose whether to continue the regional story or keep building freely.</p></div><div class="story-card-action story-choice-actions"><button class="story-continue" type="button" data-story-next>Begin the next story <span>→</span></button><button class="secondary-button" type="button" data-story-free>Enter free build</button></div>';
  card.querySelector('[data-story-next]').addEventListener('click',()=>{tickStoryPlaytime();state.chapter=4;state.storyTwoStarted=true;state.profitStreakMonths=0;save();renderStoryCampaign();renderStoryCoach();});
  card.querySelector('[data-story-free]').addEventListener('click',()=>{tickStoryPlaytime();game.experience='open';save();render();});
  focusStoryContinuePrompt(card,'story-one-complete');
  return;
 }
 if(state.complete){
  ensureStoryPlaytimeStyles();
  const chapterRows=storyChapterTimingRows(state),timingDetail=chapterRows?'<details class="story-playtime-details"><summary>View chapter timing</summary><ol>'+chapterRows+'</ol></details>':'';
  card.className='story-campaign-card is-finished';
  card.innerHTML='<div class="story-card-icon" aria-hidden="true">🏆</div><div class="story-card-copy"><span class="eyebrow">STORIES COMPLETE</span><h3>The regional network is thriving!</h3><p>You built a durable network across the city. Continue in free build whenever you like.</p><div class="story-playtime-total"><strong>Recorded Story Mode time · '+storyDurationLabel(state.activePlayMs??0)+'</strong><small>Foreground play time across the campaign. Time in another tab is excluded.</small></div>'+timingDetail+'</div><div class="story-card-action"><button class="story-continue" type="button" data-story-open>Continue in free build <span>→</span></button></div>';
  card.querySelector('[data-story-open]').addEventListener('click',()=>{tickStoryPlaytime();game.experience='open';save();render();});
  focusStoryContinuePrompt(card,'stories-complete');
  return;
 }
 const stats=storyStats(),chapterNumber=Math.max(1,Math.min(storyChapters.length,state.chapter??1)),index=chapterNumber-1,chapter=storyChapters[index],value=chapter.measure(stats),complete=value>=chapter.target,percent=Math.min(100,Math.round(value/chapter.target*100)),arc=index<3?'STORY ONE · FIRST CONNECTIONS':'STORY TWO · THE REGIONAL NETWORK';
 if(complete)trackStoryChapterGoal(state,chapterNumber);
 if(state.storyTwoStarted&&storyChapterGuidance[chapterNumber]&&state.chapterGuideSeen!==chapterNumber&&state.chapterGuideChapter!==chapterNumber){state.chapterGuideChapter=chapterNumber;state.chapterGuideOpen=true;setMobileView(storyChapterGuidance[chapterNumber].view,{scroll:false});save();}
 card.className='story-campaign-card'+(complete?' is-complete':'');card.innerHTML='<div class="story-card-icon" aria-hidden="true">'+(complete?'✨':chapter.icon)+'</div><div class="story-card-copy"><span class="eyebrow">'+arc+' · CHAPTER '+chapterNumber+' OF '+storyChapters.length+' · NO DEADLINE</span><h3>'+escapeHtml(chapter.title)+'</h3><p>'+escapeHtml(complete?'Chapter goal reached!':chapter.intro)+'</p><div class="story-goal"><strong>'+escapeHtml(chapter.goal)+'</strong><span>'+Math.min(value,chapter.target).toLocaleString()+' / '+chapter.target.toLocaleString()+'</span></div><div class="story-progress" role="progressbar" aria-label="Chapter goal progress" aria-valuemin="0" aria-valuemax="'+chapter.target+'" aria-valuenow="'+Math.min(value,chapter.target)+'"><i style="width:'+percent+'%"></i></div></div><div class="story-card-action">'+(complete?'<button class="story-continue" type="button" data-story-continue>'+(index===2?'Choose what’s next':index===storyChapters.length-1?'Finish stories':'Continue')+' <span>→</span></button>':'<span class="story-wait">Drive on when you’re ready</span>')+'</div>';
 const next=card.querySelector('[data-story-continue]');if(next)next.addEventListener('click',()=>{tickStoryPlaytime();if(index===2){state.firstStoryComplete=true;}else if(index===storyChapters.length-1){state.complete=true;}else{state.chapter=index+2;}save();renderStoryCampaign();renderStoryCoach();if(state.complete)renderTime();});
 if(complete)focusStoryContinuePrompt(card,'chapter-'+chapterNumber);
}

function renderActionQueue(){
 const items=[],repairs=game.districts.filter(d=>d.deferredRepair),agingNetworks=game.districts.filter(d=>d.status==='active'&&(d.assetAgeMonths??0)>=36),alerts=game.boardAlerts??[],communityStories=(game.communityStories??[]).filter(story=>story.status==='pending').sort((a,b)=>a.expiresMonth-b.expiresMonth),deadlines=[],territory=territoryOpportunityGroups();
 if(game.pendingDecision)items.push({key:'decision',priority:'now',icon:'⚠️',title:'Decision needs you',detail:game.pendingDecision.title,action:'Review decision',tone:'urgent'});
 if(game.cash<15000)items.push({key:'cash',priority:'now',icon:'💵',title:'Cash reserve is low',detail:`${money(game.cash)} available · review financing or costs`,action:'Review finances',tone:'urgent'});
 if(communityStories.length){const story=communityStories[0],place=byId(story.districtId),monthsLeft=Math.max(0,story.expiresMonth-game.month);deadlines.push({key:'community',priority:monthsLeft<=1?'now':'later',icon:'🏘',title:communityStories.length===1?'Town Hall invitation':`${communityStories.length} Town Hall invitations`,detail:`${story.resident} · ${place?.name??'District'} · closes in ${monthsLeft} month${monthsLeft===1?'':'s'}${communityStories.length>1?` · ${communityStories.length-1} more waiting`:''}`,action:'Visit Town Hall',tone:monthsLeft<=1?'warning':'normal',expires:story.expiresMonth});}
 if(alerts.length){const earliest=[...alerts].sort((a,b)=>a.createdMonth-b.createdMonth)[0],monthsLeft=Math.max(0,6-Math.max(0,game.month-earliest.createdMonth));deadlines.push({key:'opportunities',priority:monthsLeft<=1?'now':'later',icon:'⚑',title:`${alerts.length} district opportunit${alerts.length===1?'y':'ies'}`,detail:`Review offers and market events · earliest closes in ${monthsLeft} month${monthsLeft===1?'':'s'}`,action:'Open opportunity desk',tone:monthsLeft<=1?'warning':'normal',expires:earliest.createdMonth+6});}
 if(game.acquisitionOffer){const offer=game.acquisitionOffer,monthsLeft=Math.max(0,offer.expiresMonth-game.month),count=(offer.districtIds??[offer.districtId]).length;deadlines.push({key:'acquisition',priority:monthsLeft<=1?'now':'later',icon:'🏢',title:'Acquisition offer available',detail:`${offer.companyName} · ${count} districts · ${money(offer.askingPrice)} · closes in ${monthsLeft} month${monthsLeft===1?'':'s'}`,action:'Review offer',tone:monthsLeft<=1?'warning':'normal',expires:offer.expiresMonth});}
 deadlines.sort((a,b)=>a.expires-b.expires);items.push(...deadlines);
 const speedWants=speedWishDistricts(game).filter(d=>['meh','sad'].includes(speedMood(d))&&d.status==='active');if(speedWants.length){const sad=speedWants.filter(d=>speedMood(d)==='sad').length;items.push({key:'speed',priority:sad?'now':'later',icon:'📶',title:`${speedWants.length} neighborhood${speedWants.length===1?' wants':'s want'} more speed`,detail:sad?`${sad} ${sad===1?'is':'are'} 😟 and losing customers · a Tune-Up fixes it until the next wave`:'A Tune-Up keeps them 😊 until the next wave',action:'Open Speed Wishes',tone:sad?'warning':'normal'});}
 if(repairs.length)items.push({key:'repairs',priority:'now',icon:'🔧',title:`${repairs.length} repair${repairs.length===1?'':'s'} outstanding`,detail:'Service is impaired until repairs are addressed; consider this when planning your next month.',action:'Manage repairs',tone:'warning'});
 if(agingNetworks.length)items.push({key:'network-refresh',priority:'later',icon:'📡',title:`${agingNetworks.length} network${agingNetworks.length===1?'':'s'} ready to refresh`,detail:'A refresh restores condition and lowers upkeep.',action:'Review networks',tone:'warning'});
 const needed=staffNeeded(game);if(game.staff<needed){const canHire=game.cash>=3000&&!game.bankrupt,payroll=Math.round(2400*modes[game.mode].operatingMultiplier);items.push({key:'crew',priority:'now',icon:'👷',title:'Hire an engineer',detail:`${needed-game.staff} additional engineer${needed-game.staff===1?'':'s'} needed · ${money(3000)} onboarding · +${money(payroll)}/mo`,action:canHire?'Hire engineer':'Review staffing',tone:'warning'});}
 if(!game.acquisitionOffer&&(canScoutAcquisitions(game)||(game.acquisitions??0)>0))items.push({key:'acquisition',priority:'later',icon:'🏢',title:'M&A scouting desk',detail:`${game.acquisitions??0} companies acquired · review available acquisition targets.`,action:'Open M&A desk',tone:'normal'});
 if(territory.unserved.length||territory.upgrades.length){const parts=[];if(territory.unserved.length)parts.push(`${territory.unserved.length} district${territory.unserved.length===1?'':'s'} without service`);if(territory.upgrades.length)parts.push(`${territory.upgrades.length} capacity upgrade${territory.upgrades.length===1?'':'s'} ready`);items.push({key:'territory',priority:'later',icon:'🗺️',title:'District growth opportunities',detail:parts.join(' · '),action:'Review districts',tone:'normal'});}
 const visible=item=>item.key==='decision'||item.key==='speed'||item.key==='cash'||item.key==='acquisition'||item.key==='network-refresh'||(item.key==='community'&&preferences.alerts.community)||(item.key==='repairs'&&preferences.alerts.maintenance)||(item.key==='crew'&&preferences.alerts.staffing)||(item.key==='opportunities'&&preferences.alerts.competition)||(item.key==='territory');const filtered=items.filter(visible),now=filtered.filter(item=>item.priority==='now'),later=filtered.filter(item=>item.priority==='later'),renderItems=list=>list.map(item=>`<button type="button" class="queue-item ${item.priority==='now'?'act-now':'can-wait'} ${item.tone}" data-queue-action="${item.key}"><span class="queue-icon" aria-hidden="true">${item.icon}</span><span class="queue-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.detail)}</small></span><span class="queue-link">${escapeHtml(item.action)} <b>→</b></span></button>`).join('');

 refreshActionQueueNext();
 const minimumAward=greenfieldBidCost(game.expansion,2),maximumAward=greenfieldBidCost(game.expansion,6),territoryComplete=game.expansion>=20,bidCooldown=Math.max(0,(game.greenfieldRetryMonth??0)-game.month),canExpand=!territoryComplete&&!game.bankrupt&&!bidCooldown&&game.cash>=maximumAward;

}
function startTime(nextMode){if(!game||game.bankrupt)return;if(game.pendingDecision){showDecision();return;}if(game.pendingRecruitmentOffer){presentPendingRecruitmentOffer();return;}if(game.pendingInfrastructureUpgradeOffer){presentPendingInfrastructureUpgradeOffer();return;}timeResumeAfterEvent=false;stopTime();timeMode=nextMode;timeSteps=0;renderTime();const monthMs=timePaces[timePace].ms*(nextMode==='event'?.5:1);timeTimer=setInterval(weekTick,monthMs/WEEKS_PER_MONTH);}
function pulseMonthAdvanceCue(month){
 const state=$('time-state'),current=$('time-current'),button=$('next-month'),board=document.querySelector('.map-stage');
 if(!state||!current||!button)return;
 clearTimeout(monthAdvanceFeedbackTimer);
 state.textContent='ADVANCING';
 state.setAttribute('aria-label',`Month ${month} advancing`);
 state.setAttribute('aria-live','polite');
 [state,current,button].forEach(el=>{el.classList.remove('month-advance-bounce');void el.offsetWidth;el.classList.add('month-advance-bounce');});
 if(board){board.dataset.advanceMonth=String(month);board.classList.remove('board-month-flip');void board.offsetWidth;board.classList.add('board-month-flip');}
 monthAdvanceFeedbackTimer=setTimeout(()=>{[state,current,button].forEach(el=>el.classList.remove('month-advance-bounce'));board?.classList.remove('board-month-flip');renderTime();},850);
}
function cueMapMonthActivity(prior){
 clearTimeout(mapActivityTimer);mapActivityCues.clear();
 for(const d of game.districts){
  const before=prior.get(d.id);if(!before)continue;
  if((before.status==='building'||before.status==='upgrading')&&d.status==='active')mapActivityCues.set(d.id,{kind:'connected',count:d.subscribers});
  else if((before.status==='building'||before.status==='upgrading')&&d.status===before.status&&(d.monthsRemaining??0)<(before.monthsRemaining??0))mapActivityCues.set(d.id,{kind:'construction'});
  else if((before.status==='active'||before.status==='upgrading')&&(d.status==='active'||d.status==='upgrading')&&d.subscribers>before.subscribers)mapActivityCues.set(d.id,{kind:'homes',count:d.subscribers-before.subscribers});
 }
 if(mapActivityCues.size)mapActivityTimer=setTimeout(()=>{mapActivityCues.clear();document.querySelectorAll('#city-map .map-activity-cue').forEach(cue=>cue.remove());document.querySelectorAll('#city-map .district-tile[data-map-activity]').forEach(tile=>tile.removeAttribute('data-map-activity'));},2400);
}
// Progress analytics: months reached, career promotions, goals reached and bankruptcy, sent through the
// shared ntTrack helper (public/analytics.js), which drops them when the player has turned analytics off.
const trackedProgressMonths=new Set([1,2,3,6,12,18,24,36,48,60,84,120]);
function tycoonProgressSnapshot(s){return {month:s.month,stage:s.career?.stage??0,achieved:{...(s.victory?.achieved??{})},challengesWon:s.career?.challengesWon??0,bankrupt:!!s.bankrupt};}
function sendProgress(event,s,extra={}){try{if(typeof window.ntTrack==='function')window.ntTrack(event,{scenario:s.scenario,mode:s.mode,stage:s.career?.stage??0,month:s.month,...extra});}catch{}}
function trackTycoonProgress(before,s){
 if(!s||!before)return;
 if(s.month>before.month&&(trackedProgressMonths.has(s.month)||s.month%60===0))sendProgress('month_reached',s);
 for(let stage=before.stage+1;stage<=(s.career?.stage??0);stage++)sendProgress('career_stage',s,{stage});
 for(const kind of Object.keys(s.victory?.achieved??{}))if(before.achieved[kind]===undefined&&s.victory.achieved[kind]!==undefined)sendProgress('goal_reached',s,{goal:'victory_'+kind});
 if((s.career?.challengesWon??0)>before.challengesWon)sendProgress('goal_reached',s,{goal:'ceo_'+(s.career?.challenge?.kind??'challenge')});
 if(s.bankrupt&&!before.bankrupt)sendProgress('bankruptcy',s);
}
function trackStoryChapterGoal(state,chapterNumber){
 state.goalsTracked??=[];if(state.goalsTracked.includes(chapterNumber))return;
 state.goalsTracked.push(chapterNumber);sendProgress('goal_reached',game,{goal:'chapter_'+chapterNumber});save();
}
function stepMonth(manual=false){if(!game)return;resetWeek();if(game.pendingDecision){stopTime('',{event:true});showDecision();return;}if(game.pendingRecruitmentOffer){stopTime('',{event:true});presentPendingRecruitmentOffer();return;}if(game.pendingInfrastructureUpgradeOffer){stopTime('',{event:true});presentPendingInfrastructureUpgradeOffer();return;}if(game.bankrupt){stopTime('Company insolvent. Start a new company to try again.');return;}
 try{const progressBefore=tycoonProgressSnapshot(game),previousCash=game.cash,prior=new Map(game.districts.map(d=>[d.id,{status:d.status,technology:d.technology,subscribers:d.subscribers,monthsRemaining:d.monthsRemaining}]));game=advanceMonthJournaled(game);trackTycoonProgress(progressBefore,game);noteSpeedWave();if(game.month>0&&game.month%12===0&&(game.yearReviewsDone??0)<game.month/12)game.yearReviewPending=game.month/12;cueMapMonthActivity(prior);timeSteps++;if(game.storyCampaign&&game.month>=25&&!game.storyCampaign.postYearTwoCuesComplete&&!([14,15].includes(game.storyCampaign.guideStep))){game.storyCampaign.guideStep=14;setMobileView('more',{scroll:false});}if(game.experience==='story'&&game.storyCampaign?.guideStep===11&&game.districts.some(d=>d.status==='active'||d.status==='upgrading'))game.storyCampaign.guideStep=12;const completed=game.districts.filter(d=>{const before=prior.get(d.id);return before&&(before.status==='building'&&d.status==='active'||before.status==='upgrading'&&d.status==='active');}).map(d=>({district:d,kind:prior.get(d.id).status==='upgrading'?'conversion':'build'}));const l=game.history.at(-1);if(game.storyCampaign)game.storyCampaign.profitStreakMonths=l.operatingCashFlow>0?(game.storyCampaign.profitStreakMonths??0)+1:0;const careerNews=l.events.filter(e=>e.startsWith('🏆 Company promoted')||e.startsWith('🎯 CEO Challenge completed')||e.startsWith('⌛ CEO Challenge expired')),campaignNews=l.events.filter(e=>e.startsWith('🏅 Victory track completed')),metricNotice=game.milestones?.notice;render();save();
  const cashWarning=previousCash>=15000&&game.cash<15000,checkpoint=timeMode==='event'&&timeSteps>=6,otherHighlights=[...careerNews,...campaignNews];if(metricNotice)otherHighlights.push(`Company metric milestone reached: ${cabinetFormat(metricNotice.kind,metricNotice.threshold)}.`);
  if(game.bankrupt){stopTime('Company has entered bankruptcy.');showBankruptcy();}
  else if(victoryFinalePending(game)){stopTime('All five campaign goals achieved!');showGrandFinale();}
  else if(rvActive){rvAfterMonth({completed,highlights:otherHighlights,metricNotice});}
  else if(game.pendingDecision){stopTime('A decision needs your attention. The month recap and Action Queue are updated.',{event:true});showDecision();}
  else if(completed.length&&preferences.buildPopups){stopTime('Construction milestone reached. The month recap and Action Queue are updated.',{event:true});showBuildCelebration(completed);if(otherHighlights.length)$('modal-content').insertAdjacentHTML('beforeend',`<div class="career-celebration month-highlights">${otherHighlights.map(e=>`<p>${escapeHtml(e)}</p>`).join('')}</div>`);if(metricNotice)$('modal-close').dataset.metric='true';}
  else if(preferences.milestonePopups&&metricNotice&&otherHighlights.length===1){stopTime('Company milestone reached. The month recap and Action Queue are updated.',{event:true});showMetricMilestone(metricNotice);}
  else if(preferences.milestonePopups&&otherHighlights.length){stopTime('Company milestones reached. The month recap and Action Queue are updated.',{event:true});openModal(otherHighlights.length===1?'🏆 Company milestone!':'🏆 Company milestones',`<div class="activation-badge">MONTH ${l.month} HIGHLIGHTS</div>${otherHighlights.map(e=>`<p class="career-news">${escapeHtml(e)}</p>`).join('')}<p>Your company journal and campaign goals have the full progress details.</p>`);if(metricNotice)$('modal-close').dataset.metric='true';}
  else if(game.pendingRecoveryNotices?.length){const moment=cityMomentForGame(game);if(!moment||!['service-restored','systems-restored','team-recovered'].includes(moment.kind))stopTime('Major incident recovery completed.',{event:true});showNextRecoveryNotice();}
  else if(game.pendingAcquisitionReveal){stopTime('New acquisition opportunity arrived.',{event:true});presentPendingAcquisitionNotice();}
  else if(game.facilityNotices?.length){stopTime('A new company facility is available.',{event:true});presentNextFacilityNotice();}
  else if(game.pendingRecruitmentOffer){stopTime('Your recruiter has a staffing proposal.',{event:true});presentPendingRecruitmentOffer();}
  else if(game.pendingInfrastructureUpgradeOffer){stopTime('Your infrastructure engineer has an upgrade proposal.',{event:true});presentPendingInfrastructureUpgradeOffer();}
  else if(speedWaveDue()){stopTime('A Speed Wave arrived. Choose how to answer it.',{event:true});presentSpeedWave();}
  else if(yearReviewDue()){stopTime('Year in Review. Pick a plan for the year ahead.',{event:true});presentYearReview();}
  else if(cashWarning&&preferences.pauseOnLowCash){stopTime('Cash crossed below the $15,000 operating buffer. Review the Action Queue when ready.');setStoryPauseCue('cash-buffer','Mack','Check the cash buffer','The clock is paused. Review Next Moves and the company dashboard, then decide whether to trim costs or continue.','#action-queue','board','#cash-value');}
  else if(timeMode==='event'&&l.events.some(e=>e.startsWith('⚒')||(e.startsWith('🏢')&&!e.includes('Acquisition target'))||e.startsWith('⚔'))){stopTime('A rival milestone changed the market. Review the territory or Rival Pressure panel.');setStoryPauseCue('rival-milestone','Pooch','A rival just moved','The clock is paused. Check the Rival Pressure panel and map to see what changed, then choose your next move.','#rival-control','board','#action-queue');}
  else if(timeMode==='event'&&checkpoint){stopTime('6-month check-in reached. Review the Monthly Recap and Action Queue.');setStoryPauseCue('six-month-checkin','Mack','Six-month check-in','The clock is paused. Review the monthly recap and Next Moves before resuming. When you reach a year mark, look for optional mini-games and map surprises too.','#action-queue','board','#flow-value');}
  else if(manual)$('time-feedback').textContent=`Month ${l.month} settled · ${l.subscriberAdds.toLocaleString()} new subscribers · ${money(l.operatingCashFlow)} operating cash flow. Recap and Action Queue refreshed.`;
  else if(timeMode==='event')$('time-feedback').textContent=`Fast-forward · Month ${l.month} · +${l.subscriberAdds.toLocaleString()} subscribers · ${money(l.operatingCashFlow)} cash flow · monitoring for milestones.`;
  else $('time-feedback').textContent=`Month ${l.month} · +${l.subscriberAdds.toLocaleString()} subscribers · ${money(l.operatingCashFlow)} operating cash flow`;
  pulseMonthAdvanceCue(l.month);announceSeason(l.month);renderWeek();
 }catch(e){stopTime(e.message);toast(e.message);}}

document.querySelectorAll('[data-pace]').forEach(b=>b.addEventListener('click',()=>{timePace=b.dataset.pace;try{localStorage.setItem(timePaceKey,timePace);}catch{}if(timeMode!=='paused')startTime(timeMode);else renderTime();}));
document.addEventListener('visibilitychange',()=>{if(game?.experience==='story'){tickStoryPlaytime();storyTimingEnabled=false;storyActiveSince=Date.now();storyTimingPersistAt=Date.now();save();}if(document.hidden&&timeMode!=='paused')stopTime('Paused while the game is in the background.');});
window.addEventListener('pagehide',()=>{if(game?.experience==='story'){tickStoryPlaytime();storyTimingEnabled=false;storyActiveSince=Date.now();save();}});
window.setInterval(()=>{const added=tickStoryPlaytime();if(added&&Date.now()-storyTimingPersistAt>=60000){storyTimingPersistAt=Date.now();save();}},5000);
 
 $('upgrade-btn').addEventListener('click',()=>{const id=selected,cost=Math.round(projectCost(game,id,localDistrict(id).technology)*.45);confirmPurchaseFunding('Capacity upgrade',cost,()=>{try{const districtName=byId(id)?.name??'This district',before=localDistrict(id).capacity;game=upgrade(game,id);const after=localDistrict(id).capacity;render();save();const returnLabel=game.experience==='story'?'Return to story mode':'Return to game mode';showActionSplash('📶 CAPACITY UPGRADE COMPLETE!',`<div class="activation-badge">MORE ROOM TO GROW</div><h3 class="celebration-district">${escapeHtml(districtName)}</h3><p class="celebration-message">Capacity expanded. More households can connect while your network keeps serving current customers.</p><div class="activation-stats"><div><small>NEW CAPACITY ADDED</small><strong>+${(after-before).toLocaleString()}</strong></div><div><small>AVAILABLE CAPACITY</small><strong>${after.toLocaleString()}</strong></div></div><button id="capacity-upgrade-return" class="primary-button full" type="button">${returnLabel} →</button>`,{icon:'📶',kicker:'NETWORK EXPANDED'});$('capacity-upgrade-return').addEventListener('click',()=>$('modal-close').click());}catch(e){toast(e.message);}});});

function inventoryItems(){const items=[...(game.inventory??[])],s=game.shop??{};for(const [id,name,icon,quantity,description] of [['wrenches','Construction Wrench','🔧',s.wrenches,'Speed up an active build.'],['repairKit','Repair Kit','🧰',s.repairKits,'Reduce the cost of a network repair.'],['creditBoost','Credit Booster','💳',s.creditBoosters,'Improve a lender application.'],['marketing','Marketing Boost','📣',s.marketingMonths,'Temporary marketing effect.']])if(quantity>0)items.push({id,name,icon,quantity,description});if(game.constructionPermitCredits>0)items.push({id:'ready-permit-credit',name:'Ready construction credit',icon:'📝',quantity:game.constructionPermitCredits,description:'Automatically saves $5,000 on each eligible new district build.'});if(game.safetyGearCharges>0)items.push({id:'ready-safety-gear',name:'Ready safety gear',icon:'🦺',quantity:game.safetyGearCharges,description:'Automatically prevents a future labor-delay penalty.'});return items;}
function showInventory(){const items=inventoryItems(),finds=game.mapDiscoveries??[];openModal('🎒 Inventory',`<p>Track supplies, gameplay rewards, and effects waiting for their next use here.</p>${items.length?`<div class="inventory-list">${items.map(x=>`<div><span>${x.icon} ${escapeHtml(x.name)}</span><strong>×${x.quantity}</strong><small>${escapeHtml(x.description)}</small>${x.id.startsWith('territory-')?`<button type="button" class="inventory-use" data-use-territory="${escapeHtml(x.id)}">Use item</button>`:''}</div>`).join('')}</div>`:'<div class="inventory-empty">No items yet. Explore the map and play challenges to find rewards.</div>'}<h3 class="insight-heading">Map discoveries</h3><p>${finds.length} of ${availableMapFindCount()} neighborhood curiosities explored</p>`);$('modal-content').querySelectorAll('[data-use-territory]').forEach(button=>button.addEventListener('click',()=>prepareTerritoryItemUse(button.dataset.useTerritory)));}
function ensureTerritoryStock(){const period=Math.floor(game.month/3);if(game.territoryStockPeriod!==period){game.territoryStockPeriod=period;game.territoryPurchases={};save();}}
function territoryStock(item,index,period){return 1+((index+period)%3);}
function openTerritorySupplyShop(){ensureTerritoryStock();const period=game.territoryStockPeriod??0,start=(period*4)%territorySupplyItems.length,stockItems=territorySupplyItems.map((item,index)=>({item,index,position:(index-start+territorySupplyItems.length)%territorySupplyItems.length})).filter(x=>x.position<8).sort((a,b)=>a.position-b.position);const cards=stockItems.map(({item,index})=>{const stock=territoryStock(item,index,period),owned=game.territoryPurchases?.[item.id]??0,quantity=game.inventory?.find(x=>x.id===item.id)?.quantity??0,available=stock-owned;return `<article class="territory-shop-item"><div class="territory-shop-heading"><span>${item.icon}</span><div><strong>${escapeHtml(item.name)}</strong><small>${available?`${available} in stock`:'Sold out'} · ${quantity?`Owned ×${quantity}`:'Not in inventory'}</small></div></div><p>${escapeHtml(item.desc)}</p><button type="button" class="shop-action" data-buy-territory="${item.id}" ${available<=0||!canFundPurchase(item.price)?'disabled':''}>${!canFundPurchase(item.price)?'Need funds':available<=0?'Sold out':`Buy · ${money(item.price)} · cash + loan`}</button></article>`;}).join('');openModal('🧺 Territory Supply Shop',`<div class="territory-shop-intro"><p>One-use field supplies and neighborhood services. Stock rotates every three in-game months.</p><strong>Available cash: ${money(game.cash)}</strong></div><div class="territory-shop-grid">${cards}</div><p class="shop-footnote">Purchases go to Inventory. Use them when the situation fits; they never change the Tycoon Shop stock.</p>`);$('modal-content').querySelectorAll('[data-buy-territory]').forEach(button=>button.addEventListener('click',()=>buyTerritorySupply(button.dataset.buyTerritory)));}
function buyTerritorySupply(id){const item=territorySupplyItems.find(x=>x.id===id);if(!item)return;ensureTerritoryStock();const period=game.territoryStockPeriod??0,index=territorySupplyItems.indexOf(item),available=territoryStock(item,index,period)-(game.territoryPurchases?.[id]??0);if(game.bankrupt||available<1){toast('That supply is currently unavailable.');return;}confirmPurchaseFunding(item.name,item.price,borrowed=>{game.cash-=item.price;game=grantInventoryItem(game,{id:item.id,name:item.name,icon:item.icon,description:item.desc,source:'purchase'});game.territoryPurchases??={};game.territoryPurchases[id]=(game.territoryPurchases[id]??0)+1;save();render();showActionSplash(`${item.icon} Added to Inventory!`,`<p><strong>${escapeHtml(item.name)}</strong> is ready to use whenever it fits your network’s needs.</p><p class="damage-loss">Cash impact <strong>${money(-item.price)}</strong></p>${borrowed?`<p>Loan ${money(borrowed)} · ${money(opportunityMonthlyPayment(borrowed))}/mo for 36 months.</p>`:''}<p>Purchase confirmed · The item is now tracked in Inventory.</p><button id="supply-shop-return" class="secondary-button full" type="button">Back to Territory Supply Shop</button>`,{icon:item.icon,kicker:'SUPPLY PURCHASED'});$('supply-shop-return').addEventListener('click',openTerritorySupplyShop);});}
function territoryDistrictEligible(item,d,state=game){
 if(item.use==='repairHalf'||item.use==='parts'||item.use==='generator')return Boolean(d.deferredRepair);
 if(item.use==='signal')return d.status==='active'&&d.capacity>d.subscribers;
 if(item.use==='welcome')return d.status==='active'&&(d.satisfaction<100||state.reputation<100);
 if(item.use==='flyers'||item.use==='event')return d.status==='active';
 if(item.use==='materials')return ['building','upgrading'].includes(d.status)&&d.monthsRemaining>1;
 if(item.use==='weather')return d.outageMonths>0;
 return false;
}
function prepareTerritoryItemUse(id){const item=territorySupplyItems.find(x=>x.id===id),entry=game.inventory?.find(x=>x.id===id);if(!item||!entry?.quantity)return;if(game.bankrupt){toast('Supplies cannot be used while the company is bankrupt.');return;}if(item.target){const eligible=game.districts.filter(d=>territoryDistrictEligible(item,d));if(!eligible.length){toast(item.use==='signal'?'No active district has open capacity for a Signal Booster.':item.use==='materials'?'No active build has more than one month remaining.':`No district currently needs ${item.name.toLowerCase()}.`);return;}openModal(`Use ${item.name}`,`<p>Choose a district for this one-use supply.</p><div class="territory-target-list">${eligible.map(d=>`<button type="button" data-supply-target="${d.id}"><strong>${escapeHtml(byId(d.id)?.name??d.id)}</strong><small>${d.status==='active'?`${d.subscribers.toLocaleString('en-US')} customers · ${Math.round(d.satisfaction)}/100 satisfaction`:d.deferredRepair?`Repair cost ${money(d.deferredRepair.cost)} · ${d.outageMonths} outage months`:d.outageMonths?`${d.outageMonths} outage months`:`${d.monthsRemaining} months remaining`}</small></button>`).join('')}</div>`);$('modal-content').querySelectorAll('[data-supply-target]').forEach(button=>button.addEventListener('click',()=>useTerritorySupplyItem(id,button.dataset.supplyTarget)));return;}if(item.use==='survey'&&!game.districts.some(d=>d.status==='active')){toast('Connect a district before using the Survey Drone.');return;}if(item.use==='voucher'&&activeLoanCount(game)>=3){toast('Pay down an existing loan before using this advance.');return;}useTerritorySupplyItem(id);}
function useTerritorySupplyItem(id,districtId){const item=territorySupplyItems.find(x=>x.id===id);if(game.bankrupt){toast('Supplies cannot be used while the company is bankrupt.');return;}if(!item||!(game.inventory??[]).some(x=>x.id===id&&x.quantity>0))return;let next=consumeInventoryItem(game,id),d=next.districts.find(x=>x.id===districtId),detail='',repairSplash=null;
 try{
  if(item.use==='repairHalf'||item.use==='parts'){if(!d?.deferredRepair)throw Error('That district has no deferred repair.');const baseCost=item.use==='repairHalf'?Math.round(d.deferredRepair.cost*.5/100)*100:Math.max(0,d.deferredRepair.cost-5000),cost=repairRecoveryCost(next,baseCost);if(next.cash<cost)throw Error(`You need ${money(cost)} to use this supply.`);next.cash-=cost;d.deferredRepair=null;d.outageMonths=0;const satisfactionGain=item.use==='repairHalf'?12:8,reputationGain=item.use==='repairHalf'?4:2;d.satisfaction=Math.min(100,d.satisfaction+satisfactionGain);next.reputation=Math.min(100,next.reputation+reputationGain);detail=`Service restored in ${byId(districtId)?.name??districtId} for ${money(cost)}.`;repairSplash={title:'🛠 Service fully restored',icon:'🧰',kicker:'NETWORK RESTORED',html:`<p>Permanent repairs in <strong>${escapeHtml(byId(districtId)?.name??districtId)}</strong> are complete. The backlog is cleared and full service is restored.</p><p class="damage-loss">Cash impact <strong>${money(-cost)}</strong></p><p>Customer satisfaction +${satisfactionGain} · Company reputation +${reputationGain} · ${escapeHtml(item.name)} consumed</p>`};}
  else if(item.use==='generator'){if(!d?.deferredRepair)throw Error('That district has no deferred repair.');const cashBefore=next.cash;next=temporaryRestore(next,districtId);const remaining=next.districts.find(x=>x.id===districtId)?.deferredRepair?.cost??0,paid=cashBefore-next.cash;detail=`Temporary service restored in ${byId(districtId)?.name??districtId} for three months.`;repairSplash={title:'🔌 Backup power online',icon:'🔌',kicker:'TEMPORARY SERVICE RECOVERY',html:`<p><strong>${escapeHtml(byId(districtId)?.name??districtId)}</strong> has temporary service for three months while permanent repairs remain pending.</p><p class="damage-loss">Cash impact <strong>${money(-paid)}</strong></p><p>The generator supply is consumed. Remaining repair balance: <strong>${money(remaining)}</strong>.</p>`};}
  else if(item.use==='signal'){if(!d||!territoryDistrictEligible(item,d,next))throw Error('Choose an active district with open capacity.');const added=Math.min(d.capacity-d.subscribers,Math.max(1,Math.ceil(d.capacity*.05)));if(added<=0)throw Error('This district has no spare capacity.');d.subscribers+=added;detail=`${added.toLocaleString('en-US')} additional customers connected in ${byId(districtId)?.name??districtId}.`;}
  else if(item.use==='welcome'){if(!d||!territoryDistrictEligible(item,d,next))throw Error('Choose an active district that can still benefit.');d.satisfaction=Math.min(100,d.satisfaction+8);next.reputation=Math.min(100,next.reputation+2);detail=`${byId(districtId)?.name??districtId} gained 8 satisfaction; company reputation rose by 2.`;}
  else if(item.use==='flyers'){if(!d)throw Error('Choose an active district.');next.shop.marketingMonths+=2;d.competitorBonus=Math.max(0,d.competitorBonus-.04);d.satisfaction=Math.min(100,d.satisfaction+3);detail=`Two months of marketing launched; rival pressure eased in ${byId(districtId)?.name??districtId}.`;}
  else if(item.use==='event'){if(!d)throw Error('Choose an active district.');d.satisfaction=Math.min(100,d.satisfaction+10);d.communityProjects=(d.communityProjects??0)+1;d.communityHighlightUntil=next.month+3;next.reputation=Math.min(100,next.reputation+3);detail=`Community event completed in ${byId(districtId)?.name??districtId}: +10 satisfaction and +3 reputation.`;}
  else if(item.use==='materials'){if(!d||!territoryDistrictEligible(item,d,next))throw Error('Choose a build with more than one month remaining.');d.monthsRemaining--;d.wrenchesUsed=(d.wrenchesUsed??0)+1;detail=`Construction in ${byId(districtId)?.name??districtId} accelerated by one month.`;}
  else if(item.use==='permit'){next.constructionPermitCredits=(next.constructionPermitCredits??0)+1;detail='A $5,000 credit is ready for your next new-district build.';}
  else if(item.use==='meal'){next.reputation=Math.min(100,next.reputation+2);detail='The field crew appreciated the meal break. Company reputation rose by 2.';}
  else if(item.use==='safety'){next.safetyGearCharges=(next.safetyGearCharges??0)+1;detail='Safety gear is ready to prevent one future labor-delay penalty.';}
  else if(item.use==='survey'){detail='Survey report prepared.';}
  else if(item.use==='weather'){if(!d||d.outageMonths<=0)throw Error('Choose a district with an active service interruption.');const before=d.outageMonths;d.outageMonths=Math.max(d.deferredRepair?1:0,d.outageMonths-2);const reduced=before-d.outageMonths;detail=`Service interruption shortened in ${byId(districtId)?.name??districtId}. Any deferred repair still needs permanent restoration.`;repairSplash={title:'🌧️ Outage reduced',icon:'🌧️',kicker:'SERVICE RECOVERY',html:`<p>Weatherproofing shortened the interruption in <strong>${escapeHtml(byId(districtId)?.name??districtId)}</strong> by <strong>${reduced} month${reduced===1?'':'s'}</strong>.</p><p>${d.deferredRepair?'Permanent repairs are still required to clear the repair backlog.':'Service is returning sooner.'} The supply is consumed.</p>`};}
  else if(item.use==='voucher'){if(next.loans.filter(x=>x.balance>0).length>=3)throw Error('Pay down an existing loan before using this advance.');next.cash+=12000;next.alerts.push('Borrowed $12000');next.loans.push({balance:12000,annualRate:.12,remainingMonths:12});detail='A $12,000 short-term advance was added. It is repaid over 12 months at 12% APR.';}
  game=next;save();render();
  if(item.use==='survey'){const active=next.districts.filter(x=>x.status==='active').sort((a,b)=>b.competitorBonus-a.competitorBonus).slice(0,5);openModal('🚁 Survey Drone Report',active.length?`<p>Highest-priority active districts by rival pressure:</p><div class="survey-report">${active.map(x=>`<div><strong>${escapeHtml(byId(x.id)?.name??x.id)}</strong><span>Rival pressure ${Math.round(x.competitorBonus*100)}%</span><small>${x.subscribers.toLocaleString('en-US')} customers · ${Math.round(x.satisfaction)}/100 satisfaction · ${x.capacity?Math.round(x.subscribers/x.capacity*100):0}% capacity used</small></div>`).join('')}</div>`:'<p>No active districts to survey yet. Connect a neighborhood and try again.</p>');}
  else if(repairSplash){showActionSplash(repairSplash.title,repairSplash.html,{icon:repairSplash.icon,kicker:repairSplash.kicker});}
  else {showInventory();toast(detail);}
 }catch(error){toast(error.message);}
}
function mapFindReward(find,districtId){
 if(find.kind==='cash'){game.cash+=find.amount;game.challengeProceedsPending=(game.challengeProceedsPending??0)+find.amount;}
 if(find.kind==='inventory'){
  if(find.item.id==='wrenches')game.shop.wrenches++;
  else if(find.item.id==='repairKit')game.shop.repairKits++;
  else if(find.item.id==='creditBoost')game.shop.creditBoosters++;
  else game=grantInventoryItem(game,find.item);
 }
 if(find.kind==='community'){game.reputation=Math.min(100,game.reputation+3);const d=game.districts.find(x=>x.id===districtId);if(d)d.satisfaction=Math.min(100,d.satisfaction+5);}
}
function showMapFindCollectionSplash(find,districtId,districtName,before){
 const district=byId(districtId),impact=[];
 if(find.kind==='cash')impact.push(['Cash collected',`+${money(find.amount)}`,`Available cash: ${money(game.cash)}`,'up']);
 if(find.kind==='inventory')impact.push(['Item collected',`${find.item?.icon??find.icon} ${escapeHtml(find.item?.name??find.name)}`,find.item?.id==='wrenches'?'Added to construction supplies':'Added to Inventory','up']);
 if(find.kind==='community'){
  const satisfactionDelta=(district?.satisfaction??before.satisfaction)-before.satisfaction,reputationDelta=game.reputation-before.reputation;
  impact.push(['District satisfaction',`${satisfactionDelta>0?'+':''}${satisfactionDelta} points`,escapeHtml(districtName),satisfactionDelta>0?'up':'neutral'],['Company reputation',`${reputationDelta>0?'+':''}${reputationDelta} points`,'Community goodwill',reputationDelta>0?'up':'neutral']);
 }
 showActionSplash(`${find.icon} Found: ${escapeHtml(find.name)}`,`<p class="map-find-splash-copy">${escapeHtml(find.copy)}</p>${decisionImpactGrid(impact)}<button id="map-find-return" class="secondary-button full" type="button">Back to ${escapeHtml(districtName)} discoveries</button>`,{icon:find.icon,kicker:'MAP DISCOVERY COLLECTED'});
 $('map-find-return').addEventListener('click',()=>showMapFinds(districtId,districtName));
}
function showMapFinds(districtId,districtName){
 const finds=availableMapFinds(districtId),collected=game.mapDiscoveries??[];
 openModal(`🧭 ${escapeHtml(districtName)} discoveries`,`<p>Explore the neighborhood. Keepsakes can be collected once; shops, the arcade, the staffing agency, and company centers can be revisited.</p><div class="map-find-list">${finds.map(find=>{const found=collected.includes(find.id),isSupplyShop=find.kind==='supplyShop',isAgency=find.kind==='staffingAgency',isArcade=find.kind==='arcade',isDiscovery=find.kind==='discoveryCenter',isReadyCrew=find.kind==='readyCrewCenter';return `<article class="map-find-card"><div class="map-find-title"><span>${find.icon}</span><strong>${escapeHtml(find.name)}</strong></div><p>${escapeHtml(find.copy)}</p><small>Reward: ${escapeHtml(find.reward)}</small><button type="button" class="secondary-button full" data-explore-map-find="${escapeHtml(find.id)}" ${found&&!isRepeatableMapFind(find)?'disabled':''}>${isSupplyShop?'🧺 Browse supplies':isAgency?'👥 Open staffing agency':isArcade?'🕹️ Play arcade games':isDiscovery?'🔬 Choose an improvement':isReadyCrew?'🛟 Choose a protection plan':found?'✓ Collected':'Explore'}</button></article>`;}).join('')}</div>`);
 $('modal-content').querySelectorAll('[data-explore-map-find]').forEach(button=>button.addEventListener('click',()=>{
  const find=finds.find(item=>item.id===button.dataset.exploreMapFind);if(!find)return;const found=(game.mapDiscoveries??[]).includes(find.id);if(found&&!isRepeatableMapFind(find))return;
  if(!found){const before={cash:game.cash,reputation:game.reputation,satisfaction:localDistrict(districtId)?.satisfaction??0};game.mapDiscoveries??=[];game.mapDiscoveries.push(find.id);mapFindReward(find,districtId);save();render();if(['cash','inventory','community'].includes(find.kind)){showMapFindCollectionSplash(find,districtId,districtName,before);return;}}
  if(find.kind==='supplyShop'){openTerritorySupplyShop();return;}
  if(find.kind==='arcade'){showMapArcadeHub();return;}
  if(find.kind==='staffingAgency'){showCrewCosts();return;}
  if(find.kind==='discoveryCenter'){showDiscoveryCenter();return;}
  if(find.kind==='readyCrewCenter'){showReadyCrewCenter();return;}
  showMapFinds(districtId,districtName);
 }));
}

$('crew-control').addEventListener('click',()=>showCrewCosts());

regionalControl.addEventListener('click',()=>showRegionalManagement());
$('career-control').addEventListener('click',()=>showCareer());

function activateQueueAction(action){
 if(!game)return;
 actionQueueReturnContext=captureActionQueueContext(action);actionQueueReturnContext.fromQueue=true;
 if(action==='speed'){showSpeedDesk();return;}
 if(action==='decision')showDecision();
 else if(action==='cash')showFinancing();
 else if(action==='network-refresh')showNetworkCareDesk();
 else if(action==='community')showCommunityStories();
 else if(action==='opportunities')showOpportunityDesk();
 else if(action==='repairs')showOpportunityDesk('repairs');
 else if(action==='acquisition')showAcquisitionDesk();
 else if(action==='crew')showCrewCosts();
 else if(action==='territory')showTerritoryOpportunities();
 if($('modal').classList.contains('hidden'))restoreActionQueueContext();
}

document.querySelectorAll('[data-price]').forEach(button=>button.addEventListener('click',()=>{game=setPrice(game,button.dataset.price);render();save();toast(`Pricing changed to ${button.textContent}`);}));
 const modalSheet=$('modal'),modalSwipeHeader=modalSheet.querySelector('.modal-header'),modalSwipeClose=$('modal-close');let modalSwipeState=null;
modalSwipeHeader.style.touchAction='pan-x';
function finishModalSwipe(event,cancelled=false){
 if(!modalSwipeState||event.pointerId!==modalSwipeState.pointerId)return;
 const state=modalSwipeState,elapsed=Math.max(1,performance.now()-state.startedAt),distance=Math.max(0,event.clientY-state.startY);
 modalSwipeState=null;modalSheet.classList.remove('swipe-dragging');
 if(!cancelled&&!modalSwipeClose.disabled&&(distance>=105||distance>=55&&elapsed<180)){
  modalSheet.classList.add('swipe-dismissing');modalSheet.style.translate='0 100vh';
  setTimeout(()=>{if(!modalSheet.classList.contains('hidden')&&!modalSwipeClose.disabled)modalSwipeClose.click();modalSheet.classList.remove('swipe-dismissing');modalSheet.style.translate='';modalSheet.style.opacity='';},190);
 }else{
  modalSheet.classList.add('swipe-snapping-back');modalSheet.style.translate='';modalSheet.style.opacity='';
  setTimeout(()=>modalSheet.classList.remove('swipe-snapping-back'),230);
 }
}
modalSwipeHeader.addEventListener('pointerdown',event=>{
 if(!window.matchMedia('(max-width:680px)').matches||event.pointerType==='mouse'||event.isPrimary===false||modalSwipeClose.disabled||modalSheet.classList.contains('hidden')||event.target.closest('button'))return;
 modalSwipeState={pointerId:event.pointerId,startY:event.clientY,startedAt:performance.now()};
 try{modalSwipeHeader.setPointerCapture(event.pointerId);}catch{}
});
modalSwipeHeader.addEventListener('pointermove',event=>{
 if(!modalSwipeState||event.pointerId!==modalSwipeState.pointerId)return;
 const distance=Math.max(0,event.clientY-modalSwipeState.startY);
 modalSheet.classList.add('swipe-dragging');modalSheet.style.translate='0 '+Math.min(distance,220)+'px';modalSheet.style.opacity=String(Math.max(.55,1-distance/500));
});
modalSwipeHeader.addEventListener('pointerup',event=>finishModalSwipe(event,false));
modalSwipeHeader.addEventListener('pointercancel',event=>finishModalSwipe(event,true));
$('modal-close').addEventListener('click',()=>{if(greenfieldRun){clearInterval(greenfieldTimer);greenfieldTimer=null;greenfieldRun=null;toast('Territory bid closed. No cost was charged.');}if(mapArcadeRun){clearMapArcadeTimer();mapArcadeRun=null;toast('Arcade game closed. No stars were awarded.');}clearCrisisMiniGameTimers();crisisResponseRun=null;if(rivalRelay)finishRivalRelay(false,true);if(greenfieldPendingAward){greenfieldPendingAward=null;save();}if(arcadeOnExit&&game?.arcadeActive){clearArcadeTimer();arcadeOnExit=false;game=finishArcadeAttempt(game,game.arcadeActive.kind,false);save();render();toast('Challenge forfeited. Cooldown applies.');}},true);
 $('modal-close').addEventListener('click',()=>{if($('modal-close').dataset.metric==='true'&&game){game=acknowledgeMetricMilestone(game);save();$('modal-close').dataset.metric='false';} $('modal').classList.add('hidden');$('modal').classList.remove('finale-celebration');if(opportunityDeskReturnFilter!==null){const returnFilter=opportunityDeskReturnFilter;opportunityDeskReturnFilter=null;showOpportunityDesk(returnFilter);return;}if(pendingMapFindHighlight){const id=pendingMapFindHighlight;pendingMapFindHighlight=null;requestAnimationFrame(()=>{const marker=[...document.querySelectorAll('.map-discovery-marker')].find(el=>el.dataset.mapFindId===id);if(!marker)return;marker.classList.remove('recently-added');void marker.getBoundingClientRect();marker.classList.add('recently-added');clearTimeout(mapFindHighlightTimer);mapFindHighlightTimer=setTimeout(()=>marker.classList.remove('recently-added'),4200);});}if(celebrationOpen){celebrationOpen=false;$('modal').classList.remove('celebration','metric-celebration');if(game?.pendingDecision)showDecision();}let queued=Boolean(game?.pendingDecision);if(!queued)queued=showNextRecoveryNotice()||presentPendingAcquisitionNotice()||presentPeopleMoodNotice()||presentNextFacilityNotice();if(!queued)queued=presentPendingRecruitmentOffer()||presentPendingInfrastructureUpgradeOffer();if(!queued)queued=presentSpeedWave()||presentYearReview();if(!queued)renderStoryCoach();if(timeResumeAfterEvent&&!queued&&!game?.pendingDecision){const resume=preferences.autoResumeClock&&!game?.bankrupt;const mode=timeResumeMode;timeResumeAfterEvent=false;if(resume)startTime(mode);}});
$('modal-review-next').addEventListener('click',()=>{const action=$('modal-review-next').dataset.queueAction;if(action)activateQueueAction(action);});
$('modal').addEventListener('click',()=>{if($('modal').classList.contains('hidden'))restoreActionQueueContext();});
function showHome(){stopTime();$('setup').classList.add('hidden');$('game').classList.add('hidden');$('home').classList.remove('hidden');renderHomeContinue();window.scrollTo(0,0);}
// Home: a "keep driving" card for the saved town (name, date, customers, neighborhoods, cash, last drive).
function homeAgo(ms){const m=Math.round(ms/60000),h=Math.round(ms/3600000),d=Math.round(ms/86400000);return m<2?'just now':m<60?`${m} minutes ago`:h<24?`${h} hour${h===1?'':'s'} ago`:d<30?`${d} day${d===1?'':'s'} ago`:'a while ago';}
function renderHomeContinue(){
 const box=$('home-continue'),home=$('home');if(!box||!home)return;let s=null;
 try{const raw=localStorage.getItem(savedKey);if(raw)s=deserialize(raw);}catch{s=null;}
 home.classList.toggle('nh-has-save',Boolean(s));box.hidden=!s;if(!s){box.innerHTML='';return;}
 const on=s.districts.filter(d=>d.status==='active'||d.status==='upgrading'),subs=on.reduce((t,d)=>t+d.subscribers,0),n=s.month+1,year=Math.floor((n-1)/12)+1,ofYear=((n-1)%12)+1;
 let season='';try{season=seasonForMonth(s.month).icon+' ';}catch{}
 let last='';try{const p=JSON.parse(localStorage.getItem('network-tycoon-route-view-v1')||'{}');if(p.lastSeen)last=`Last drive: ${homeAgo(Math.max(0,Date.now()-p.lastSeen))}`;}catch{}
 box.innerHTML=`<div class="nh-co-head"><span class="nh-co-logo" aria-hidden="true">${escapeHtml(s.companyLogo||'⚡')}</span><div><strong>${escapeHtml(s.companyName||'Your company')}</strong><small>${escapeHtml(s.cityName||'Your town')} · ${season}Year ${year} · Month ${ofYear}</small></div></div><div class="nh-stats"><span><b>${subs.toLocaleString('en-US')}</b>customers</span><span><b>${on.length}</b>${on.length===1?'neighborhood':'neighborhoods'}</span><span><b>${money(s.cash)}</b>cash</span></div>${last?`<p class="nh-last">${escapeHtml(last)}</p>`:''}`;
}
function goHome(){stopTime();retireCompany(game);try{localStorage.removeItem(savedKey);}catch{}game=null;$('resume-game').disabled=true;showHome();}
function showBankruptcy(){
 const debt=game.loans.reduce((sum,l)=>sum+Math.max(0,l.balance),0),canRecover=(game.bankruptcyRescues??0)<1;
 openModal('💥 BANKRUPTCY!',`<div class="choice-graphic">💸 <span>COMPANY INSOLVENT</span> 💸</div><p>Your ISP has been unable to cover its obligations for three consecutive months. Cash stands at <strong class="negative">${money(game.cash)}</strong>, with <strong>${money(debt)}</strong> in outstanding loans.</p><p>${canRecover?'You have one opportunity to reorganize: creditors write off 40% of existing debt, a rescue investor restores cash to $30,000, and all remaining obligations become a single 60-month loan at 6% APR. Your reputation falls by 25 points. Another bankruptcy will end this run.':'Your previous restructuring has already been used. You can restart this same town or return home.'}</p>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');
 choices.innerHTML=`${canRecover?'<button class="decision-button positive-choice" data-bankruptcy="recover"><strong>🌱 Emerge from bankruptcy</strong><small>One-time restructuring · $30,000 operating cash · 60-month consolidated debt · reputation penalty</small></button>':''}<button class="decision-button" data-bankruptcy="restart"><strong>🔄 Restart this game</strong><small>Same city and difficulty, fresh balance sheet and network</small></button><button class="decision-button negative-choice" data-bankruptcy="home"><strong>🏠 Return to home</strong><small>Leave this company and set up a new game</small></button>`;
 choices.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.bankruptcy;
  if(action==='home'){goHome();$('modal').classList.add('hidden');return;}
  if(action==='restart'){const experience=game.experience??(game.scenario==='chapters'?'story':'open');retireCompany(game);game=createGame(game.mode,game.cityName,Math.floor(Math.random()*4294967295),game.companyName,game.companyLogo,game.scenario);game.experience=experience;if(experience==='story')game.storyCampaign={chapter:1,complete:false,guideStep:1};selected='north';render();save();$('modal').classList.add('hidden');toast('Fresh start! Your previous company is in the Hall of Fame.');return;}
  try{game=emergeFromBankruptcy(game);render();save();openModal('🌱 A second chance',`<p>Your reorganization is approved. You have <strong>${money(game.cash)}</strong> to stabilize operations, but you still owe <strong>${money(game.loans[0].balance)}</strong> over 60 months.</p><p>Build sustainably. Your company cannot reorganize a second time.</p>`);}catch(err){toast(err.message);}
 }));
}
function openModal(title,html,confirmRestart=false){clearCrisisMiniGameTimers();const modal=$('modal'),scrollPane=$('modal-scroll'),preserveScroll=!modal.classList.contains('hidden')&&$('modal-title').textContent===title,previousScroll=preserveScroll?scrollPane.scrollTop:0;if(arcadeOnExit&&game?.arcadeActive){clearArcadeTimer();arcadeOnExit=false;game=finishArcadeAttempt(game,game.arcadeActive.kind,false);save();render();}if(timeMode!=='paused')stopTime('Paused for a decision.');modal.classList.remove('celebration','region-management-modal','finale-celebration','staffing-modal','action-splash','recruiter-offer-modal','recruiter-hire-splash','recruiter-decline-splash','facility-unlock-splash','crisis-mini-modal','crisis-mini-result-modal','rival-relay-modal','construction-planner-modal');celebrationOpen=false;$('modal-title').textContent=title;$('modal-art').textContent=title.startsWith('⚠')?'⚡':title.startsWith('Month')?'📊':title.startsWith('⛰')?'⛰':title.startsWith('✦')?'✦':'◈';$('modal-content').innerHTML=html;$('modal-choices').innerHTML='';$('modal-choices').classList.add('hidden');$('modal-close').disabled=false;$('modal-close').title='Close';$('modal-close').setAttribute('aria-label','Close dialog');$('modal-close').dataset.metric='false';if(confirmRestart){$('modal-choices').innerHTML='<button id="confirm-new-company" class="decision-button negative-choice" type="button"><strong>Replace saved company</strong><small>Erase the current run and return to setup.</small></button>';$('modal-choices').classList.remove('hidden');$('confirm-new-company').addEventListener('click',()=>{goHome();modal.classList.add('hidden');});}scrollPane.scrollTop=previousScroll;refreshActionQueueNext();storyPauseCue=null;if(game?.experience==='story'&&!game.storyCampaign?.complete&&game.pendingDecision){const guide=$('story-coach')||document.createElement('aside');guide.id='story-coach';guide.className='story-coach story-coach-inline story-coach-modal';guide.dataset.guideStep='chapter-'+game.storyCampaign.chapter;guide.dataset.guideActionId='modal-'+game.storyCampaign.chapter+'-'+title;guide.dataset.guidePup=game.storyCampaign.chapter%2?'Pooch':'Mack';guide.setAttribute('role','status');guide.setAttribute('aria-live','polite');guide.setAttribute('aria-label','Story guide: paused decision');guide.innerHTML='<span class="story-coach-icon" aria-hidden="true">💬</span><span class="story-coach-copy"><strong>'+escapeHtml(guide.dataset.guidePup)+' is here to help</strong><small>Read the situation, choose a response, and take your time. The clock is paused while this decision is open.</small></span>';const content=$('modal-content');content.insertBefore(guide,content.firstChild);}modal.classList.remove('hidden');if(preserveScroll)requestAnimationFrame(()=>{if(!modal.classList.contains('hidden')&&$('modal-title').textContent===title)scrollPane.scrollTop=previousScroll;});}
function showActionSplash(title,html,{icon='✨',kicker='CHOICE RESOLVED'}={}){openModal(title,`<div class="action-splash-kicker">${escapeHtml(kicker)}</div><div class="action-splash-art" aria-hidden="true"><span>${icon}</span><i></i><i></i><i></i><i></i></div><div class="action-splash-result">${html}</div>`);$('modal').classList.add('action-splash');if(kicker==='NEW COMPANY FACILITY')$('modal').classList.add('facility-unlock-splash');}
function presentNextFacilityNotice(){
 const notice=game?.facilityNotices?.[0];if(!notice||!game||game.pendingDecision)return false;
 game.facilityNotices=game.facilityNotices.slice(1);save();
 const [type,key]=notice.split(':');
 if(type==='unlock'&&key==='discovery'){
  showActionSplash('🔬 Build & Discovery Center unlocked',`<div class="facility-unlock-badge">REGION 5 CONNECTED</div><p>Your growing company can now invest in improvements that help crews, attract customers, and build community trust.</p><button id="facility-open-discovery" class="primary-button full" type="button">Explore the center ↗</button><button id="facility-later" class="secondary-button full" type="button">Maybe later</button>`,{icon:'🔬',kicker:'NEW COMPANY FACILITY'});
  $('facility-open-discovery').addEventListener('click',showDiscoveryCenter);$('facility-later').addEventListener('click',()=>$('modal-close').click());return true;
 }
 if(type==='unlock'&&key==='readyCrew'){
  showActionSplash('🛟 Ready Crew Center unlocked',`<div class="facility-unlock-badge">REGION 6 CONNECTED</div><p>Prepare for severe weather, system recovery, or staff poaching. Each plan protects against its specific risk; route failures, equipment defects, and construction damage can still occur.</p><button id="facility-open-ready" class="primary-button full" type="button">Choose a protection plan ↗</button><button id="facility-later" class="secondary-button full" type="button">Maybe later</button>`,{icon:'🛟',kicker:'NEW COMPANY FACILITY'});
  $('facility-open-ready').addEventListener('click',showReadyCrewCenter);$('facility-later').addEventListener('click',()=>$('modal-close').click());return true;
 }
 if(type==='project'&&Object.hasOwn(discoveryProjects,key)){
  const item=discoveryProjects[key],tier=game.discoveryProjectVariants?.[key]??'standard';showActionSplash(`${item.icon} Project complete!`,`<div class="facility-unlock-badge">${escapeHtml(item.name.toUpperCase())} · ${escapeHtml(discoveryProjectTiers[tier].name.toUpperCase())}</div><p>${escapeHtml(discoveryProjectBenefitText(key,tier))} This improvement is now active across your company.</p><button id="facility-open-discovery" class="primary-button full" type="button">Review the Discovery Center ↗</button>`,{icon:item.icon,kicker:'DISCOVERY CENTER'});$('facility-open-discovery').addEventListener('click',showDiscoveryCenter);return true;
 }
 return presentNextFacilityNotice();
}
const crisisActions={weather:['rapid','staged','defer'],malware:['clean','backup','manual'],poaching:['counter','selective','rebuild'],backbone:['reroute','prioritize','defer'],equipment:['replace','patch','phase'],construction:['emergency','reroute','local']};
function clearCrisisMiniGameTimers(){if(crisisResponseTimer){clearInterval(crisisResponseTimer);crisisResponseTimer=null;}for(const timer of crisisResponseStageTimers)clearTimeout(timer);crisisResponseStageTimers=[];}
function scheduleCrisisStage(callback,delay){const timer=setTimeout(()=>{crisisResponseStageTimers=crisisResponseStageTimers.filter(item=>item!==timer);callback();},delay);crisisResponseStageTimers.push(timer);return timer;}
function crisisMiniGameIntro(kind){return{weather:['🌩️','Watch the storm map. Then tap every damaged site you remember.'],equipment:['🧰','Match the spare parts to find the equipment needed for repairs.'],malware:['🛡️','Watch the firewall sequence, then repeat it in the same order.'],poaching:['🧑‍🔧','The rival is targeting key roles. Select the specialists shown in the coverage request.']}[kind];}
function beginCrisisMiniGame(action){
 const event=game?.pendingDecision;if(!event||event.type!=='crisis'||!event.crisis)return toast('This incident is no longer open.');
 const kind=event.crisis.kind;if(!crisisMiniGameKinds.includes(kind))return chooseCrisisTiming(action);
 if(event.crisis.responseAction)return chooseCrisisTiming(event.crisis.responseAction);
 const seed=`${game.seed}:${game.month}:${game.lateGameRisk?.sequence??0}:${event.crisis.affectedDistrictIds.join(',')}`;
 crisisResponseRun={kind,action,challenge:createCrisisMiniGame(kind,seed,event.crisis.severity),startedAt:0,remaining:crisisMiniGameSeconds,mistakes:0,finished:false,weatherRound:0,weatherFound:[],weatherPreview:true,pairOpen:[],pairMatched:[],selectedRoles:[],malwareIndex:0,malwareInput:false,feedback:'Ready when you are.'};
 const [icon,instructions]=crisisMiniGameIntro(kind);
 openModal(`${icon} Hands-on response`,`<div class="crisis-mini-intro"><div class="crisis-mini-badge">${icon}</div><div><strong>${escapeHtml(instructions)}</strong><small>One quick challenge · up to ${crisisMiniGameSeconds} seconds · your response plan and cost stay the same.</small></div></div><div id="crisis-mini-game-content"></div><div class="crisis-mini-actions"><button id="crisis-mini-start" class="primary-button full" type="button">Start response challenge</button><button id="crisis-mini-skip" class="secondary-button full" type="button">Skip challenge · no time bonus</button></div>`);
 $('modal').classList.add('crisis-mini-modal');
 $('crisis-mini-start').addEventListener('click',startCrisisMiniGame);
 $('crisis-mini-skip').addEventListener('click',()=>finishCrisisMiniGame(false,true));
}
function startCrisisMiniGame(){
 const run=crisisResponseRun;if(!run||run.startedAt)return;
 run.startedAt=Date.now();run.weatherPreview=true;$('crisis-mini-start').remove();
 $('crisis-mini-game-content').innerHTML=`<div class="crisis-mini-status"><span>RESPONSE CHALLENGE</span><strong id="crisis-mini-clock">00:${String(crisisMiniGameSeconds).padStart(2,'0')}</strong></div><div class="crisis-mini-feedback" id="crisis-mini-feedback" aria-live="polite">Get ready…</div><div class="crisis-mini-board" id="crisis-mini-board"></div><button id="crisis-mini-skip" class="secondary-button full" type="button">Skip challenge · no time bonus</button>`;
 $('crisis-mini-skip').addEventListener('click',()=>finishCrisisMiniGame(false,true));
 crisisResponseTimer=setInterval(()=>{if(!crisisResponseRun||crisisResponseRun.finished)return;const elapsed=(Date.now()-crisisResponseRun.startedAt)/1000;crisisResponseRun.remaining=Math.max(0,crisisMiniGameSeconds-Math.floor(elapsed));const clock=$('crisis-mini-clock');if(clock)clock.textContent=`00:${String(crisisResponseRun.remaining).padStart(2,'0')}`;if(crisisResponseRun.remaining<=0)finishCrisisMiniGame(false,false);},250);
 renderCrisisMiniGame();if(run.kind==='malware')playCrisisSignal();else if(run.kind==='weather')showCrisisWeatherRound();
}
function renderCrisisMiniGame(){
 const run=crisisResponseRun,board=$('crisis-mini-board');if(!run||!board)return;
 if(run.kind==='weather'){
  const round=run.challenge.rounds[run.weatherRound];
  board.innerHTML=`<div class="crisis-mini-round">STORM MAP · ROUND ${run.weatherRound+1} / ${run.challenge.rounds.length}</div><p>${run.weatherPreview?'Memorize the flashing sites.':'Tap the damaged sites you saw.'}</p><div class="crisis-weather-grid">${Array.from({length:run.challenge.size},(_,i)=>{const preview=run.weatherPreview&&round.targets.includes(i),found=run.weatherFound.includes(i);return `<button class="crisis-weather-cell ${preview?'is-target':''} ${found?'is-found':''}" type="button" data-weather-cell="${i}" aria-label="Map site ${i+1}" ${run.weatherPreview||found?'disabled':''}><span>${preview?'⚡':found?'✓':'·'}</span></button>`;}).join('')}</div><div class="crisis-mini-progress">${run.weatherFound.length} / ${round.targets.length} damaged sites found</div>`;
  board.querySelectorAll('[data-weather-cell]').forEach(button=>button.addEventListener('click',()=>{if(run.weatherPreview||run.finished)return;const cell=Number(button.dataset.weatherCell);if(round.targets.includes(cell)){run.weatherFound.push(cell);run.feedback='Good find!';if(run.weatherFound.length===round.targets.length){run.weatherRound++;run.weatherFound=[];if(run.weatherRound>=run.challenge.rounds.length)finishCrisisMiniGame(true,false);else{run.weatherPreview=true;renderCrisisMiniGame();showCrisisWeatherRound();return;}}}else{run.mistakes++;run.feedback='That site was clear. Check the map again.';}renderCrisisMiniGame();}));
 }else if(run.kind==='equipment'){
  const cards=run.challenge.cards;
  board.innerHTML=`<div class="crisis-mini-round">SPARE PART MATCH · ${run.pairMatched.length} / ${run.challenge.pairs} PAIRS</div><p>Flip two cards to find matching parts.</p><div class="crisis-pair-grid">${cards.map(card=>{const shown=run.pairOpen.includes(card.id)||run.pairMatched.includes(card.pair);return `<button class="crisis-pair-card ${shown?'is-open':''} ${run.pairMatched.includes(card.pair)?'is-matched':''}" type="button" data-pair-card="${card.id}" aria-label="Spare part card ${card.id+1}" ${shown?'disabled':''}><span>${shown?card.icon:'✦'}</span></button>`;}).join('')}</div><div class="crisis-mini-progress">${run.challenge.pairs-run.pairMatched.length} pairs remain</div>`;
  board.querySelectorAll('[data-pair-card]').forEach(button=>button.addEventListener('click',()=>{if(run.finished||run.pairOpen.length>=2)return;const id=Number(button.dataset.pairCard),card=cards.find(x=>x.id===id);run.pairOpen.push(id);if(run.pairOpen.length===2){const [first,second]=run.pairOpen.map(index=>cards.find(x=>x.id===index));if(first.pair===second.pair){run.pairMatched.push(first.pair);run.pairOpen=[];run.feedback='Matched! Keep going.';if(run.pairMatched.length===run.challenge.pairs){renderCrisisMiniGame();finishCrisisMiniGame(true,false);return;}renderCrisisMiniGame();}else{run.mistakes++;run.feedback='Not a match. Try another pair.';renderCrisisMiniGame();scheduleCrisisStage(()=>{if(crisisResponseRun!==run||run.finished)return;run.pairOpen=[];renderCrisisMiniGame();},650);}}else renderCrisisMiniGame();}));
 }else if(run.kind==='malware'){
  board.innerHTML=`<div class="crisis-mini-round">FIREWALL SEQUENCE · ${run.challenge.sequence.length} ICONS</div><p id="crisis-signal-hint">${run.malwareInput?'Repeat the sequence in order.':'Watch the firewall icons.'}</p><div class="crisis-signal-grid">${run.challenge.icons.map((icon,index)=>`<button class="crisis-signal-pad" type="button" data-signal="${index}" aria-label="Firewall icon ${index+1}" ${run.malwareInput?'':'disabled'}>${icon}</button>`).join('')}</div><div class="crisis-mini-progress">${run.malwareInput?`${run.malwareIndex} / ${run.challenge.sequence.length} correct`:'Sequence loading'}</div>`;
  board.querySelectorAll('[data-signal]').forEach(button=>button.addEventListener('click',()=>{if(!run.malwareInput||run.finished)return;const choice=Number(button.dataset.signal);if(choice!==run.challenge.sequence[run.malwareIndex]){run.mistakes++;run.malwareIndex=0;run.feedback='One icon was out of order. Watch the sequence again.';renderCrisisMiniGame();playCrisisSignal();return;}run.malwareIndex++;run.feedback='Correct. Keep going.';if(run.malwareIndex===run.challenge.sequence.length){finishCrisisMiniGame(true,false);return;}renderCrisisMiniGame();}));
 }else if(run.kind==='poaching'){
  const needed=run.challenge.required.length;
  board.innerHTML=`<div class="crisis-mini-round">COVERAGE REQUEST · SELECT ${needed}</div><p>Keep one specialist for each role: <strong>${run.challenge.required.map(id=>run.challenge.roles.find(role=>role.id===id)?.name).join(', ')}</strong>.</p><div class="crisis-role-grid">${run.challenge.roles.map(role=>`<button class="crisis-role-card ${run.selectedRoles.includes(role.id)?'is-selected':''}" type="button" data-role-card="${role.id}" aria-pressed="${run.selectedRoles.includes(role.id)}"><span>${role.icon}</span><strong>${escapeHtml(role.name)}</strong></button>`).join('')}</div><div class="crisis-mini-progress">${run.selectedRoles.length} / ${needed} specialists chosen</div>`;
  board.querySelectorAll('[data-role-card]').forEach(button=>button.addEventListener('click',()=>{if(run.finished)return;const id=button.dataset.roleCard;if(run.selectedRoles.includes(id))run.selectedRoles=run.selectedRoles.filter(item=>item!==id);else if(run.selectedRoles.length<needed)run.selectedRoles.push(id);if(run.selectedRoles.length===needed){const correct=run.challenge.required.every(role=>run.selectedRoles.includes(role));if(correct){finishCrisisMiniGame(true,false);return;}run.mistakes++;run.selectedRoles=[];run.feedback='That team is missing a key skill. Review the request.';}renderCrisisMiniGame();}));
 }
 const feedback=$('crisis-mini-feedback');if(feedback)feedback.textContent=run.feedback||'';
}
function showCrisisWeatherRound(){
 const run=crisisResponseRun;if(!run||run.kind!=='weather'||run.finished)return;
 run.weatherPreview=true;renderCrisisMiniGame();run.feedback='Memorize the flashing sites.';
 scheduleCrisisStage(()=>{if(crisisResponseRun!==run||run.finished)return;run.weatherPreview=false;run.feedback='Tap the damaged sites you saw.';renderCrisisMiniGame();},1100);
}
function playCrisisSignal(){
 const run=crisisResponseRun;if(!run||run.kind!=='malware'||run.finished)return;
 run.malwareInput=false;run.malwareIndex=0;renderCrisisMiniGame();
 run.challenge.sequence.forEach((signal,index)=>scheduleCrisisStage(()=>{if(crisisResponseRun!==run||run.finished)return;const button=$(`modal-content`).querySelector(`[data-signal="${signal}"]`);button?.classList.add('is-flashing');scheduleCrisisStage(()=>button?.classList.remove('is-flashing'),260);if(index===run.challenge.sequence.length-1)scheduleCrisisStage(()=>{if(crisisResponseRun!==run||run.finished)return;run.malwareInput=true;run.feedback='Repeat the sequence in order.';renderCrisisMiniGame();},450);},450+index*650));
}
function finishCrisisMiniGame(completed,skipped){
 const run=crisisResponseRun;if(!run||run.finished)return;
 run.finished=true;clearCrisisMiniGameTimers();const elapsed=run.startedAt?Math.min(crisisMiniGameSeconds,(Date.now()-run.startedAt)/1000):0,stars=skipped?0:crisisMiniGameStars({completed,elapsedSeconds:elapsed,mistakes:run.mistakes}),bonus=skipped?0:crisisMiniGameRecoveryBonus(stars),action=run.action;
 try{game=saveCrisisResponseResult(game,action,bonus,{stars,completed,skipped});save();}catch(err){crisisResponseRun=null;return toast(err.message);}
 crisisResponseRun=null;
 chooseCrisisTiming(action,{stars,bonus,skipped,completed});
}
function showNextRecoveryNotice(){
 const notice=game?.pendingRecoveryNotices?.[0];if(!notice||game.pendingDecision)return false;
 game.pendingRecoveryNotices.shift();save();
 const copy={
  weather:{title:'🌤️ Network restoration complete',icon:'🌤️',kicker:'SERVICE RESTORED',text:`Full service is back in ${notice.affectedDistricts??0} districts. Customers can connect normally again.`,detail:'Severe weather recovery crews have completed the regional restoration.'},
  malware:{title:'🛡️ Cyber recovery complete',icon:'🛡️',kicker:'SYSTEMS RESTORED',text:'Provisioning, dispatch, billing, and customer support tools are back to normal.',detail:'The incident response team has completed system recovery and validation.'},
  poaching:{title:'👷 Recruiting recovery complete',icon:'👷',kicker:'TEAM RECOVERY',text:'The six-month emergency hiring windows have ended. Normal engineer recruiting is available again.',detail:`Your network engineering team now has ${game.staff} field engineers.`},
  backbone:{title:'🌐 Backbone route restored',icon:'🌐',kicker:'SERVICE RESTORED',text:`Full service is back in ${notice.affectedDistricts??0} districts. Carrier routing is stable again.`,detail:'The temporary route has been removed and normal backbone capacity is restored.'},
  equipment:{title:'🧰 Equipment replacement complete',icon:'🧰',kicker:'NETWORK STABILIZED',text:`${notice.affectedDistricts??0} affected districts are back to full service.`,detail:'The defective hardware batch has been replaced or repaired.'},
  construction:{title:'🚧 Conduit repairs complete',icon:'🚧',kicker:'SERVICE RESTORED',text:`Full service is back in ${notice.affectedDistricts??0} affected districts.`,detail:'Crews have repaired the damaged conduit and restored the permanent route.'},
 }[notice.kind];
 showActionSplash(copy.title,`${decisionImpactGrid([["Recovery status","Complete",`Month ${notice.month}`,'positive'],["Update",copy.text,copy.detail,'neutral']])}<p>${escapeHtml(copy.text)}</p>`,{icon:copy.icon,kicker:copy.kicker});return true;
}
function showMetricMilestone(m){
 const info={cash:['💰','CASH RESERVE CHAMPION','Your company has built an impressive financial cushion without counting borrowed capital.','Cash net of debt'],revenue:['📈','REVENUE ROCKET','Your network is generating serious monthly revenue.','Monthly revenue'],subscribers:['🎉','SUBSCRIBER SUPERSTAR','More households and businesses are choosing your service.','Subscribers'],districts:['🌐','NETWORK EXPANSION HERO','Your footprint has grown into a regional network.','Districts connected'],streak:['🔥','PROFIT STREAK','You kept operating cash flow positive for consecutive months.','Profitable months']}[m.kind];
 const value=cabinetFormat(m.kind,m.threshold);
 const next=metricTargets[m.kind].find(t=>t>m.threshold),nextText=next?`Next target: ${cabinetFormat(m.kind,next)}`:'Final target achieved!';
 const confetti=Array.from({length:38},(_,i)=>`<i style="--i:${i};--x:${Math.round((Math.random()-.5)*430)}px;--y:${Math.round(90+Math.random()*230)}px;--h:${(i*43)%360}deg"></i>`).join('');
 openModal(`${info[0]} MILESTONE UNLOCKED!`,`<div class="confetti-burst" aria-hidden="true">${confetti}</div><div class="metric-halo" aria-hidden="true"><span>${info[0]}</span></div><div class="activation-badge">${info[1]}</div><div class="metric-counter">${value}</div><p class="metric-label">${info[3]}</p><p class="celebration-message">${info[2]}</p><div class="metric-next">🏁 ${nextText}</div>`);
 $('modal').classList.add('celebration','metric-celebration');$('modal-art').textContent='🏆';$('modal-close').dataset.metric='true';celebrationOpen=true;
}
function showBuildCelebration(completed){const primary=completed[0],d=primary.district,t=byId(d.id),isConversion=primary.kind==='conversion';selected=d.id;render();const confetti=Array.from({length:28},(_,i)=>`<i style="--i:${i};--x:${Math.round((Math.random()-.5)*390)}px;--y:${Math.round(95+Math.random()*220)}px;--h:${(i*47)%360}deg"></i>`).join('');const extra=completed.length>1?`<p class="celebration-extra">Plus ${completed.length-1} more network${completed.length>2?'s':''} completed this month!</p>`:'';openModal(isConversion?'✦ FIBER UPGRADE COMPLETE!':'🎉 DISTRICT CONNECTED!',`<div class="confetti-burst" aria-hidden="true">${confetti}</div><div class="activation-badge">${isConversion?'✦ FIBER IS LIVE':'✓ NETWORK ONLINE'}</div><h3 class="celebration-district">${escapeHtml(t.name)}</h3><p class="celebration-message">${isConversion?'Your modernization project is complete. Fast Fiber is ready for new customers.':'Your new network is live! Start winning subscribers and collecting revenue.'}</p><div class="activation-stats"><div><small>TECHNOLOGY</small><strong>${escapeHtml(technologies[d.technology].name)}</strong></div><div><small>PREMISES READY</small><strong>${t.premises.toLocaleString()}</strong></div><div><small>MONTH</small><strong>${game.month}</strong></div></div>${extra}`);$('modal').classList.add('celebration');$('modal-art').textContent='🏆';celebrationOpen=true;}
function commitCrisis(action,recoveryChange,fundingReady=false){
 const event=game.pendingDecision,kind=event.crisis.kind,oldCash=game.cash;
 if(!fundingReady){const index=crisisActions[kind].indexOf(action),plan=crisisPlans(game)[index];confirmPurchaseFunding('Incident response',plan.cost,()=>commitCrisis(action,recoveryChange,true),{description:`${plan.title} · ${plan.description}`});return;}
 try{
  const result=resolveCrisis(game,action,recoveryChange);game=result.state;save();render();
  const icons={weather:'🌩️',poaching:'🧑‍🔧',malware:'🛡️',backbone:'🌐',equipment:'🧰',construction:'🚧'},labels={weather:'NETWORK RESTORATION',poaching:'TEAM RECOVERY',malware:'CYBER RECOVERY',backbone:'ROUTE RESTORATION',equipment:'EQUIPMENT RECOVERY',construction:'CONDUIT REPAIR'};
  const items=[["Cash impact",money(game.cash-oldCash),"Incident response spending",'negative'],["Recovery window",`${result.recoveryMonths} months`,result.message,'neutral']];
  if(['weather','backbone','equipment','construction'].includes(kind))items.push(["Districts affected",String(result.affected),"Service returns automatically as repairs and reroutes finish",'neutral']);
  if(kind==='poaching')items.push(["Engineers lost",String(result.staffLost),`Up to ${game.lateGameRisk.poachingHireCap} hires per six-month window`,'negative']);
  if(kind==='malware')items.push(["Service status","Network online","Provisioning and support systems recover in phases",'positive']);
  showActionSplash(`${icons[kind]} Response underway`,`${decisionImpactGrid(items)}<p>${escapeHtml(result.message)}</p>`,{icon:icons[kind],kicker:labels[kind]});
 }catch(err){toast(err.message);}
}
function playCrisisRecoveryCard(action){
 const event=game.pendingDecision,deck=event.crisis.recoveryCards??[-2,-1,1,2,3],names={"-2":["🚀","Mobilized crews","2 months sooner"],"-1":["🧭","Clear route","1 month sooner"],"1":["🌧️","Weather delay","1 month later"],"2":["🚧","Access delay","2 months later"],"3":["📦","Parts shortage","3 months later"]};
 const title={weather:'Restoration card draw',poaching:'Recruiting recovery card draw',malware:'Cyber recovery card draw',backbone:'Backbone recovery card draw',equipment:'Equipment recovery card draw',construction:'Conduit repair card draw'}[event.crisis.kind];
 openModal(`🃏 ${title}`,`<p>Choose one hidden card. It can shorten or extend the posted recovery schedule. The five-card draw was set when this incident began.</p><div class="recovery-card-grid">${deck.map((_,i)=>`<button class="recovery-card" data-recovery-card="${i}" type="button" aria-label="Flip recovery card ${i+1}"><span class="recovery-card-back">✦</span></button>`).join('')}</div><p class="recovery-card-hint">One draw · no redraws · outcome applies to the actual recovery timer.</p>`);
 $('modal-content').querySelectorAll('[data-recovery-card]').forEach(button=>button.addEventListener('click',()=>{
  const change=deck[Number(button.dataset.recoveryCard)],info=names[String(change)];
  $('modal-content').innerHTML=`<div class="recovery-card-reveal"><div class="recovery-card-face"><span>${info[0]}</span><strong>${escapeHtml(info[1])}</strong><small>${escapeHtml(info[2])}</small></div></div><p class="recovery-card-hint">This result is locked for the current incident.</p><button id="apply-recovery-card" class="primary-button full" type="button">Apply this recovery schedule</button>`;
  $('apply-recovery-card').addEventListener('click',()=>commitCrisis(action,change));
 }));
}
function chooseCrisisTiming(action,miniResult=null){
 const choices=crisisPlans(game),event=game.pendingDecision,kind=event.crisis.kind,selectedPlan=choices[crisisActions[kind].indexOf(action)];
 if(!selectedPlan)return toast('That response is no longer available.');
 const skill=event.crisis.responseAction===action?Math.max(-2,Math.min(0,event.crisis.skillRecoveryAdjustment??0)):0,protectedPlan=kind==='weather'&&game.readyCrewPlan==='stormCrew'||kind==='malware'&&game.readyCrewPlan==='backupOffice'||kind==='poaching'&&game.readyCrewPlan==='teamSupport',adjustedMonths=Math.max(1,selectedPlan.recoveryMonths+skill-(protectedPlan?2:0));
 const protectionCopy=protectedPlan?'<span>Preparedness plan <b>2 months sooner</b></span>':'';
 const responseStars=miniResult?.stars??null,responseBonus=miniResult?.bonus??skill,responseCopy=miniResult?.skipped?'Challenge skipped · posted recovery preserved.':miniResult?.completed?responseStars>=2?`Quick response: ${Math.abs(responseBonus)} month${responseBonus===-1?'':'s'} sooner.`:'Challenge complete · posted recovery preserved.':miniResult?'Time ran out · posted recovery preserved.':skill?`Hands-on response: ${Math.abs(skill)} month${skill===-1?'':'s'} sooner.`:null;
 const responseBadge=responseCopy?`<div class="crisis-outcome-inline"><span class="crisis-outcome-icon" aria-hidden="true">${miniResult?.skipped?'⏭️':miniResult?.completed?'🎉':miniResult?'⏱️':'🛠️'}</span><div><strong>${escapeHtml(responseCopy)}</strong><small>${miniResult?.completed?`${responseStars} of 3 stars`:'No penalty for skipping or timing out.'}</small></div></div>`:'';
 const plannedMonths=Math.max(1,selectedPlan.recoveryMonths-(protectedPlan?2:0)),monthsSaved=Math.max(0,plannedMonths-adjustedMonths),barMax=Math.max(plannedMonths,adjustedMonths,1);
 const recoveryVisual=miniResult?`<section class="crisis-result-visual ${monthsSaved?'earned':'steady'}" aria-label="${monthsSaved?`${monthsSaved} months of recovery time saved`:'No recovery time saved'}"><div class="crisis-result-head"><span class="crisis-result-icon">${monthsSaved?'⚡':'⏱️'}</span><div><small>${monthsSaved?'TIME SAVED':'NO TIME BONUS'}</small><strong>${monthsSaved?`−${monthsSaved} mo`:'Schedule unchanged'}</strong></div><span class="crisis-result-stars" aria-label="${responseStars??0} of 3 stars">${[1,2,3].map(n=>`<i class="${n<=(responseStars??0)?'earned':''}" style="--star-index:${n}">★</i>`).join('')}</span></div><div class="crisis-result-bars"><div><span>PLANNED</span><b>${plannedMonths} mo</b><i class="crisis-result-track"><em style="--bar-width:${plannedMonths/barMax*100}%"></em></i></div><div><span>AFTER CHALLENGE</span><b>${adjustedMonths} mo</b><i class="crisis-result-track"><em style="--bar-width:${adjustedMonths/barMax*100}%"></em></i></div></div><small class="crisis-result-note">${miniResult?.completed&&monthsSaved?'Faster restoration!':miniResult?.completed?'Your original schedule stays.':'No penalty. Your original schedule stays.'}</small></section>`:'';
 openModal('🕒 Choose recovery timing',`${responseBadge}${recoveryVisual}<div class="crisis-timing-plan"><strong>${escapeHtml(selectedPlan.title)}</strong><p>${escapeHtml(selectedPlan.description)}</p><div class="crisis-timing-metrics"><span>Response cost <b>${money(-selectedPlan.cost)}</b></span><span>Plan schedule <b>${selectedPlan.recoveryMonths} months</b></span>${protectionCopy}</div><div class="crisis-mini-adjusted">Expected recovery: <strong>${adjustedMonths} month${adjustedMonths===1?'':'s'}</strong></div></div><p>Use the posted schedule, or take one optional card draw for a chance to recover sooner with a risk of additional delay.</p>`);
 const wrap=$('modal-choices');wrap.classList.remove('hidden');wrap.innerHTML=`<button class="decision-button positive-choice" type="button" data-crisis-timing="static"><strong>✓ Use posted recovery schedule</strong><small>Guaranteed ${adjustedMonths} month${adjustedMonths===1?'':'s'} · ${money(-selectedPlan.cost)}</small></button><button class="decision-button" type="button" data-crisis-timing="card"><strong>🃏 Try one recovery card</strong><small>Possible result: 2 months sooner to 3 months later · optional risk</small></button>`;
 wrap.querySelector('[data-crisis-timing="static"]').addEventListener('click',()=>commitCrisis(action,0));wrap.querySelector('[data-crisis-timing="card"]').addEventListener('click',()=>playCrisisRecoveryCard(action));
}
function showCrisisEvent(event){
 const crisis=event.crisis,kind=crisis.kind,plans=crisisPlans(game),actions=crisisActions[kind],icons={weather:['🌧️','⚡','SEVERE WEATHER RESPONSE'],poaching:['🧑‍🔧','🎯','WORKFORCE RETENTION'],malware:['🛡️','💻','CYBER INCIDENT RESPONSE'],backbone:['🌐','🛰️','BACKBONE ROUTE FAILURE'],equipment:['🧰','⚙️','EQUIPMENT DEFECT RESPONSE'],construction:['🚧','🛠️','CONDUIT DAMAGE RESPONSE']},[a,b,kicker]=icons[kind],regions=new Set(crisis.affectedDistrictIds.map(id=>regionIndex(game,id))).size;
 if(crisis.responseAction){chooseCrisisTiming(crisis.responseAction,crisis.responseResult?{...crisis.responseResult,bonus:crisis.skillRecoveryAdjustment??0}:undefined);return;}
 const serviceIncident=['weather','backbone','equipment','construction'].includes(kind),names=crisis.affectedDistrictIds.slice(0,4).map(id=>byId(id).name).join(', ')+(crisis.affectedDistrictIds.length>4?` + ${crisis.affectedDistrictIds.length-4} more`:''),notice=serviceIncident?`Service is impaired in ${crisis.affectedDistrictIds.length} districts across ${regions} region${regions===1?'':'s'}.`:kind==='poaching'?`Your current field team has ${game.staff} engineers. Competitor offers may pull away experienced people.`:'Core internet service remains online. Provisioning, dispatch, billing, and customer support are disrupted.';
 const miniPrompt=crisisMiniGameKinds.includes(kind)?'Choose a response plan, then handle a quick challenge. Strong play can shorten recovery by up to 2 months; the cost shown stays the same. You can skip the challenge.':'Choose a response plan, then accept its recovery time or try one recovery-card flip.';
 openModal(`🚨 ${event.title}`,`<div class="event-illustration crisis-${kind}"><span class="event-sprite">${a}</span><span class="event-sprite middle">${b}</span><span class="event-sprite">${a}</span></div><div class="event-eyebrow">${kicker} · TIER ${crisis.severity}</div><p>${escapeHtml(event.description)}</p><div class="crisis-scope"><strong>Incident scope</strong><span>${escapeHtml(notice)}</span>${serviceIncident?`<small>${escapeHtml(names)}</small>`:''}</div><p class="crisis-prompt">${escapeHtml(miniPrompt)}</p>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');choices.innerHTML=plans.map((plan,index)=>`<button class="decision-button ${index===0?'positive-choice':index===2?'negative-choice':''}" data-crisis-plan="${actions[index]}" ${game.cash<plan.cost?'disabled':''}><strong>${escapeHtml(plan.title)} · ${money(-plan.cost)}</strong><small>${escapeHtml(plan.description)} · Posted recovery: ${plan.recoveryMonths} months</small></button>`).join('');
 choices.querySelectorAll('[data-crisis-plan]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.crisisPlan;if(crisisMiniGameKinds.includes(kind))beginCrisisMiniGame(action);else chooseCrisisTiming(action);}));
}
function showDecision(){
 const e=game.pendingDecision;if(!e)return;
 if(e.type==='crisis'){showCrisisEvent(e);return;}
 if(e.type==='competitor'||e.type==='opportunity'){showStrategicEvent(e);return;}
 if(['housing','contract','labor','downturn','grant'].includes(e.type)){showWorldEvent(e);return;}
 const fullCost=repairRecoveryCost(game,e.cost),baseDeposit=Math.round(e.cost*.35/100)*100,deposit=repairRecoveryCost(game,baseDeposit),remaining=repairRecoveryCost(game,e.cost-baseDeposit);
 openModal(`⚠ ${e.title}`,`<p>${escapeHtml(e.description)}</p><div class="choice-graphic">⚡ <span>NETWORK AT RISK</span> ⚡</div><p class="damage-loss">Emergency repair estimate: <strong>${money(-fullCost)}</strong>${specialistHeadcount(game,'technicians')?` <small>· ${specialistHeadcount(game,'technicians')} service tech${specialistHeadcount(game,'technicians')===1?'':'s'} applied</small>`:''}</p><p>Choose a response. Temporary restoration improves service for three months while permanent repairs remain outstanding.</p>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');
 choices.innerHTML=`<button class="decision-button positive-choice" data-response="fix" ${!canFundPurchase(fullCost)?'disabled':''}><strong>🛠 Dispatch repair crew</strong><small>Pay ${money(-fullCost)} · Fully restore service now</small></button><button class="decision-button" data-response="temporary" ${!canFundPurchase(deposit)?'disabled':''}><strong>🩹 Temporarily restore service</strong><small>Pay ${money(-deposit)} now · Improved service for 3 months · ${money(remaining)} remains</small></button><button class="decision-button negative-choice" data-response="ignore"><strong>⚠ Defer the repair</strong><small>No immediate cost · Ongoing outages and customer losses</small></button>`;
 choices.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{try{
  const action=b.dataset.response;if((action==='fix'||action==='temporary')&&!b.dataset.fundingReady){const cost=action==='fix'?fullCost:deposit;confirmPurchaseFunding(action==='fix'?'Emergency repair':'Temporary restoration',cost,()=>{b.dataset.fundingReady='true';b.click();});return;}game=resolveDecision(game,action);render();save();$('modal').classList.add('hidden');
  if(action==='fix')showActionSplash('🛠 Emergency repair completed',`<p>Repair crews restored service in <strong>${escapeHtml(byId(e.districtId).name)}</strong>.</p><p class="damage-loss">Cash impact <strong>${money(-fullCost)}</strong></p><p>Full service restored; customer satisfaction and company reputation recover.</p>`,{icon:'🛠️',kicker:'NETWORK RESTORED'});
  else if(action==='temporary'){const remainingBalance=localDistrict(e.districtId)?.deferredRepair?.cost??remaining;showActionSplash('🩹 Temporary service restored',`<p><strong>${escapeHtml(byId(e.districtId).name)}</strong> has improved service for three months. Permanent repairs remain outstanding.</p><p class="damage-loss">Cash impact <strong>${money(-deposit)}</strong></p><p>Remaining repair balance: <strong>${money(remainingBalance)}</strong>. Return before the temporary fix expires to prevent full outage penalties.</p>`,{icon:'🩹',kicker:'SERVICE RECOVERY'});}
  else showActionSplash('⚠ Repair deferred',`<p>Repairs in <strong>${escapeHtml(byId(e.districtId).name)}</strong> remain outstanding.</p><p>No immediate cash was spent, but service disruption, customer losses, and reputation risk continue.</p>`,{icon:'⚠️',kicker:'SERVICE AT RISK'});
 }catch(err){toast(err.message);}}));
}
function openBoardAlert(id){
 if(!game||game.bankrupt){toast('Company decisions are unavailable after bankruptcy.');return;}
 const alert=game.boardAlerts?.find(event=>Number(event.id)===Number(id));
 if(!alert){toast('This opportunity is no longer available.');showOpportunityDesk();return;}
 // Only truly urgent incidents take priority. Other unresolved desk items can
 // be revisited in any order without consuming or forfeiting an offer.
 if(game.pendingDecision&&!('id' in game.pendingDecision)){showDecision();return;}
 stopTime('Paused to review a district alert.',{event:true});
 game.pendingDecision={...alert};selected=alert.districtId;save();render();showDecision();
}
function offerDeskReturn(event){
 if(typeof event.id!=='number')return;
 const button=document.createElement('button');button.className='secondary-button';button.type='button';button.textContent='← Back to Opportunity Desk';button.style.marginTop='10px';
 button.addEventListener('click',()=>{game.pendingDecision=null;save();showOpportunityDesk();});
 $('modal-choices').append(button);
}
function resolveBoardAlert(event,nextState){
 if(typeof event.id==='number')nextState.boardAlerts=(nextState.boardAlerts??[]).filter(alert=>alert.id!==event.id);
 return nextState;
}
function decisionImpact(label,value,detail='',tone='neutral'){
 return `<div class="decision-impact ${tone}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>${detail?`<small>${escapeHtml(detail)}</small>`:''}</div>`;
}
function decisionImpactGrid(items){return `<div class="decision-impact-grid" aria-label="Decision costs and effects">${items.map(item=>decisionImpact(...item)).join('')}</div>`;}
function opportunityMonthlyPayment(amount){return amount?amount*(.08/12)/(1-Math.pow(1+.08/12,-36)):0;}
function canFundPurchase(cost,cashReserved=0){const max=activeLoanCount(game)<3?Math.min(cost,Math.floor(cost*.8/1000)*1000):0,min=Math.ceil(Math.max(0,cost-(game.cash-cashReserved))/1000)*1000;return !game.bankrupt&&max>=min;}
function confirmPurchaseFunding(title,cost,run,options={}){
 const prefix=`purchase-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,cashReserved=options.cashReserved??0;
 const maxBorrow=activeLoanCount(game)<3?Math.min(cost,Math.floor(cost*.8/1000)*1000):0;
 const minBorrow=Math.ceil(Math.max(0,cost-(game.cash-cashReserved))/1000)*1000;
 if(game.bankrupt||maxBorrow<minBorrow){toast(options.unavailableMessage??'This purchase needs more cash or an open loan slot.');return;}
 openModal(`💵 ${title}`,`<p>${escapeHtml(options.description??'Choose how to fund this purchase. Borrowed funds are added to your existing loan balance.')}</p>${opportunityFundingMarkup(cost,prefix,options.initialBorrow??0,cashReserved)}<button type="button" class="primary-button full" id="purchase-funding-confirm">Confirm purchase · ${money(cost)}</button><button type="button" class="secondary-button full" id="purchase-funding-cancel" style="margin-top:8px">Cancel</button>`);
 bindOpportunityFunding(prefix);
 $('purchase-funding-confirm').addEventListener('click',()=>{try{const borrowed=opportunityLoanAmount(prefix);if(cost-borrowed>game.cash-cashReserved)throw Error('Available cash changed. Review the funding split.');if(borrowed)game=fundOpportunity(game,borrowed);run(borrowed);}catch(error){toast(error.message);}});
 $('purchase-funding-cancel').addEventListener('click',()=>{regionalManagementReturnScroll=null;$('modal').classList.add('hidden');});
}
function opportunityFundingMarkup(cost,prefix,initial=0,cashReserved=0){
 const canBorrow=activeLoanCount(game)<3&&!game.bankrupt,max=Math.min(cost,Math.floor(cost*.8/1000)*1000),min=Math.ceil(Math.max(0,cost-(game.cash-cashReserved))/1000)*1000,disabled=!canBorrow||max<min;
 const value=disabled?0:Math.min(max,Math.max(min,Math.round(initial/1000)*1000));
 return `<div class="opportunity-funding ${disabled?'unavailable':''}" data-funding="${prefix}" data-cost="${cost}" data-cash-reserved="${cashReserved}"><div class="opportunity-funding-head"><strong>💵 Cash + loan</strong><small>${activeLoanCount(game)} / 3 loans</small></div><input type="range" min="${min}" max="${Math.max(min,max)}" step="1000" value="${value}" data-funding-range="${prefix}" aria-label="Choose loan amount" ${disabled?'disabled':''}><div class="opportunity-funding-values"><span>Cash used <b data-funding-cash="${prefix}">${money(cost-value)}</b></span><span>Loan added <b data-funding-loan="${prefix}">${money(value)}</b></span></div><div class="opportunity-funding-bar" role="img" aria-label="Cash and loan split"><i data-funding-cashbar="${prefix}" style="width:${cost?((cost-value)/cost*100):100}%"></i><b data-funding-loanbar="${prefix}" style="width:${cost?(value/cost*100):0}%"></b></div><div class="opportunity-funding-after"><span>${prefix==='acquisition'?'Cash after close':'Cash after purchase'}</span><b data-funding-after="${prefix}">${money(Math.max(0,game.cash-(cost-value)-cashReserved))}</b></div><div class="opportunity-funding-foot"><span>Payment <b data-funding-payment="${prefix}">${money(opportunityMonthlyPayment(value))}/mo</b></span><small>8% · 36 mo</small></div>${disabled?'<small class="opportunity-funding-note">Need cash or an open loan slot</small>':''}</div>`;
}
function bindOpportunityFunding(prefix){
 const range=document.querySelector(`[data-funding-range="${prefix}"]`),box=document.querySelector(`[data-funding="${prefix}"]`);if(!range||!box)return;
 const update=()=>{const cost=Number(box.dataset.cost),loan=Number(range.value),cash=Math.max(0,cost-loan),reserved=Number(box.dataset.cashReserved||0),payment=opportunityMonthlyPayment(loan);
  box.querySelector(`[data-funding-cash="${prefix}"]`).textContent=money(cash);box.querySelector(`[data-funding-loan="${prefix}"]`).textContent=money(loan);box.querySelector(`[data-funding-after="${prefix}"]`).textContent=money(Math.max(0,game.cash-cash-reserved));box.querySelector(`[data-funding-payment="${prefix}"]`).textContent=`${money(payment)}/mo`;
  box.querySelector(`[data-funding-cashbar="${prefix}"]`).style.width=`${cost?cash/cost*100:100}%`;box.querySelector(`[data-funding-loanbar="${prefix}"]`).style.width=`${cost?loan/cost*100:0}%`;
 };range.addEventListener('input',update);update();
}
function opportunityLoanAmount(prefix){return Number(document.querySelector(`[data-funding-range="${prefix}"]`)?.value??0);}
function showWorldEvent(e){
 const styles={housing:['🏗️','🏘️','DEVELOPMENT DEAL'],contract:['🏢','🤝','COMMERCIAL OPPORTUNITY'],labor:['👷','⚒️','WORKFORCE CRISIS'],downturn:['📉','💸','ECONOMIC PRESSURE'],grant:['🏛️','💰','FUNDING COMPETITION']};
 const [a,b,kicker]=styles[e.type],t=byId(e.districtId);
 const options={
  housing:[['modest','📑 Submit a standard proposal','−$4,000 · About 50% chance to secure 160 exclusive homes'],['premium','🏆 Make a premium exclusivity bid','−$9,000 · About 80% chance to win the development'],['pass','🚶 Pass on the development','No cost · The developer selects another provider']],
  contract:[['standard','📋 Submit a competitive bid','−$2,500 · About 55% chance · $4,500 monthly revenue for 12 months'],['premium','🏅 Offer a premium service package','−$6,500 · About 83% chance · $6,500 monthly revenue for 12 months'],['pass','📂 Skip this RFP','No cost · Forgo the business opportunity']],
  labor:[['wages','💵 Raise crew retention pay','+$1,500 payroll monthly for 4 months · Protect construction schedules'],['contractors','🛠 Bring in contract crews','−$9,000 now · Receive 2 construction wrenches'],['delay','⏳ Accept a delayed schedule','No upfront cost · Next build or fiber conversion takes 2 extra months']],
  downturn:[['discount','🏷️ Reduce prices to defend subscribers','Switch to Value pricing · 2 marketing months · Lower revenue per subscriber'],['efficiency','📊 Launch an efficiency program','−$4,000 · Cut operating expenses by 15% for 6 months · −3 satisfaction'],['steady','🛡 Maintain the current strategy','No upfront cost · Face 6 months of market headwinds']],
  grant:[['safe','📋 Apply for a $50,000 grant',`−$2,500 nonrefundable fee · ${Math.round(grantOdds(game,false)*100)}% estimated approval`],['ambitious','🚀 Pitch a $100,000 expansion',`−$2,500 nonrefundable fee · ${Math.round(grantOdds(game,true)*100)}% estimated approval`],['pass','📂 Skip this funding round','No cost · Wait for a future opportunity']]
 };
 const cashCosts={housing:{modest:4000,premium:9000},contract:{standard:2500,premium:6500},labor:{contractors:9000},downturn:{efficiency:4000},grant:{safe:2500,ambitious:2500}};
 openModal(`${a} ${e.title}`,`<div class="event-illustration world-${e.type}"><span class="event-sprite">${a}</span><span class="event-sprite middle">${b}</span><span class="event-sprite">${a}</span></div><div class="event-eyebrow">${kicker}</div><h3 class="event-district">${escapeHtml(t.name)}</h3><p>${escapeHtml(e.description)}</p>${e.type==='grant'?'<p class="event-warning">Applications are competitive. A grant is not guaranteed, and the preparation fee is never refunded.</p>':e.type==='contract'?'<p class="event-positive">If awarded, the contract also adds $1,200 in monthly support expenses.</p>':e.type==='downturn'?'<p class="event-warning">Subscriber growth, churn and revenue will be affected over the next six months.</p>':''}<p>What will your company do?</p>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');
 choices.innerHTML=options[e.type].map(([action,label,detail],index)=>`<button class="decision-button ${index===0?'positive-choice':index===2?'negative-choice':''}" data-world="${action}" ${!canFundPurchase(cashCosts[e.type]?.[action]??0)?'disabled':''}><strong>${label}</strong><small>${detail}</small></button>`).join('');
 choices.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{try{
  const action=button.dataset.world,required=cashCosts[e.type]?.[action]??0;if(required&&!button.dataset.fundingReady){confirmPurchaseFunding('Opportunity bid',required,()=>{button.dataset.fundingReady='true';button.click();},{description:`${e.title} · ${options[e.type].find(([key])=>key===action)?.[1]??'Paid response'}`});return;}const oldCash=game.cash,result=resolveWorldEvent(game,action),nextState=resolveBoardAlert(e,result.state);selected=e.districtId;
  const delta=nextState.cash-oldCash;
  if(result.won!==undefined&&action!=='pass'&&['housing','contract','grant'].includes(e.type)){
   const details=`${result.message} Cash impact: ${delta===0?'No immediate change':money(delta)}.${e.type==='grant'&&result.won?' This is a grant, not a loan, and does not require repayment.':''}`;
   const heading=e.type==='housing'?'Development bid decision':e.type==='contract'?'Commercial bid decision':'Grant application decision';
   commitDecisionReveal(nextState,{outcome:result.won?'approved':'denied',heading,message:details});
   return;
  }
  game=nextState;render();save();
  const impacts=[['Cash today',delta===0?'No immediate change':money(delta),delta<0?'One-time cash impact':'',delta<0?'down':delta>0?'up':'neutral']];
  if(e.type==='labor'&&action==='wages')impacts.push(['Payroll commitment','+$1,500 / month','For 4 months · $6,000 total','down']);
  if(e.type==='labor'&&action==='contractors')impacts.push(['Construction supply','+2 wrenches','Available immediately for builds','up']);
  if(e.type==='labor'&&action==='delay')impacts.push(['Next eligible build','+2 months','One new build or fiber conversion','down']);
  if(e.type==='downturn'&&action==='discount')impacts.push(['Pricing strategy','Value pricing','Company-wide · lower revenue per subscriber','down'],['Marketing boost','+2 months','Active across the company','up']);
  if(e.type==='downturn'&&action==='efficiency')impacts.push(['Operating expenses','−15%','For 6 months','up'],['District satisfaction','−3 points','In '+t.name,'down']);
  if(e.type==='downturn'&&action==='steady')impacts.push(['Market pressure','Continues','Revenue, acquisitions, and churn remain exposed','down']);
  if(action==='pass')impacts.push(['Opportunity','Passed',e.type==='housing'?'No exclusive access to the new homes':e.type==='contract'?'No contract revenue added':'No grant application submitted','neutral']);
  if(action==='steady')impacts.push(['Market pressure','Continues','The six-month downturn continues to affect revenue and churn','down']);
  showActionSplash(result.won===true?'🏆 DEAL WON!':result.won===false?'📋 Bid unsuccessful':action==='pass'?'📂 Opportunity passed':'✅ Decision made',`<p>${escapeHtml(result.message)}</p>${decisionImpactGrid(impacts)}${e.type==='grant'&&result.won?'<p>This is a grant, not a loan. It does not require repayment.</p>':''}`,{icon:action==='pass'?'📂':result.won===false?'📋':a,kicker:action==='pass'?'OPPORTUNITY CLOSED':result.won===false?'BID RESULT':'YOUR RESPONSE IS IN'});
 }catch(err){toast(err.message);}}));
 offerDeskReturn(e);
}
function showStrategicEvent(e){
 const t=byId(e.districtId),d=localDistrict(e.districtId),competition=e.type==='competitor';
 const upgradePossible=d.status==='active'&&(d.technology!=='fiber'||d.capacity<t.premises);
 const upgradePrice=d.technology==='fiber'?projectCost(game,e.districtId,'fiber')*.45:projectCost(game,e.districtId,'fiber')*.7;
 const upgradeLabel=d.technology==='fiber'?'Expand fiber capacity':'Begin 6-month Fast Fiber conversion';
 const header=competition?'⚔ COMPETITOR ALERT!':'🤝 A LOCAL OPPORTUNITY!';
 openModal(header,`<div class="event-illustration ${competition?'rival':'community'}"><span class="event-sprite">${competition?'🏢':'🎪'}</span><span class="event-sprite middle">${competition?'⚔️':'🤝'}</span><span class="event-sprite">${competition?'🏘️':'🏡'}</span></div><div class="event-eyebrow">${competition?'MARKET DEFENSE REQUIRED':'GROW YOUR COMMUNITY PRESENCE'}</div><h3 class="event-district">${escapeHtml(t.name)}</h3><p>${escapeHtml(e.description)}</p>${competition?`<p class="event-warning">⚠ Increased churn and slower subscriber growth until competitive pressure subsides.</p>`:'<p class="event-positive">A local partnership could help earn goodwill and attract new subscribers.</p>'}<p>Choose your response:</p>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');
 choices.innerHTML=competition?`<button class="decision-button positive-choice" data-strategy="marketing" ${!canFundPurchase(shopPrices.marketing)?'disabled':''}><strong>📣 Buy Neighborhood Buzz from the shop</strong><small>${money(-shopPrices.marketing)} · 3-month marketing campaign · Reduce rival pressure</small></button>${upgradePossible?`<button class="decision-button" data-strategy="upgrade" ${!canFundPurchase(upgradePrice)?'disabled':''}><strong>✦ ${upgradeLabel}</strong><small>${money(-upgradePrice)} · Cash + optional loan · Reduce rival pressure</small></button>`:''}<button class="decision-button" data-strategy="rebate" ${!canFundPurchase(5000)?'disabled':''}><strong>🎁 Reward loyal customers</strong><small>−$5,000 · Improve satisfaction and counter rival promotions</small></button><button class="decision-button negative-choice" data-strategy="hold"><strong>🛡 Hold our position</strong><small>No immediate expense · Continue facing churn and slower acquisition</small></button>`:`<button class="decision-button positive-choice" data-strategy="outreach" ${!canFundPurchase(3500)?'disabled':''}><strong>🎪 Sponsor the neighborhood event</strong><small>−$3,500 · +8 satisfaction · +3 reputation · 1 month of extra marketing</small></button><button class="decision-button" data-strategy="hold"><strong>📋 Politely decline</strong><small>No expense or reputation penalty · Miss this growth opportunity</small></button>`;
 const finish=(action,borrowed=0,fundingApplied=false)=>{try{
  const oldCash=game.cash,oldMarketing=game.shop.marketingMonths,oldSatisfaction=d.satisfaction,oldPressure=d.competitorBonus,oldReputation=game.reputation;
  const financed=fundingApplied?game:borrowed?fundOpportunity(game,borrowed):game;
  game=resolveBoardAlert(e,resolveStrategicDecision(financed,action));selected=e.districtId;render();save();
  const cashDelta=game.cash-oldCash-(fundingApplied?0:borrowed),newDistrict=localDistrict(e.districtId),pressureDrop=Math.max(0,Math.round((oldPressure-newDistrict.competitorBonus)*100)),satisfactionDelta=newDistrict.satisfaction-oldSatisfaction,reputationDelta=game.reputation-oldReputation,marketingDelta=game.shop.marketingMonths-oldMarketing;
  const impacts=[['Cash today',cashDelta<0?money(cashDelta):'No cost',cashDelta<0?'One-time expense':'No immediate cash expense',cashDelta<0?'down':'neutral']];
  if(borrowed)impacts.push(['Loan',money(borrowed),`${money(opportunityMonthlyPayment(borrowed))}/mo · 36 months`,'down']);
  if(action==='marketing')impacts.push(['Marketing campaign',`+${marketingDelta} months`,'Neighborhood Buzz pack is active','up'],['Competitive pressure',`−${pressureDrop} pp`,'Lower in this district','up']);
  if(action==='upgrade')impacts.push(['Network investment','Started',newDistrict.monthsRemaining?`${newDistrict.monthsRemaining} months remaining`:'Build timeline begins normally','up'],['Competitive pressure',`−${pressureDrop} pp`,'Lower in this district','up']);
  if(action==='rebate')impacts.push(['Customer satisfaction',`+${satisfactionDelta} points`,'In this district','up'],['Competitive pressure',`−${pressureDrop} pp`,'Lower in this district','up']);
  if(action==='outreach')impacts.push(['Customer satisfaction',`+${satisfactionDelta} points`,'In this district','up'],['Company reputation',`+${reputationDelta} points`,'Company-wide','up'],['Marketing boost',`+${marketingDelta} month`,'Active across the company','up']);
  if(action==='hold')impacts.push([competition?'Rival pressure':'Partnership opportunity',competition?'Remains active':'Passed',competition?'Churn and slower subscriber growth continue':'No community partnership or growth boost applied','down']);
  showActionSplash(action==='hold'?'📋 Decision recorded':competition?'🛡 Market response launched!':'🎉 Partnership confirmed!',`<p><strong>${escapeHtml(t.name)}</strong></p><p>${action==='marketing'?'Your shop marketing pack is now active for three months, and rival pressure is reduced.':action==='upgrade'?'Your network investment is underway. The new capacity or fiber build follows its normal completion timeline.':action==='rebate'?'Customer rewards improved satisfaction and reduced competitive pressure.':action==='outreach'?'Your sponsorship improved customer satisfaction and reputation. A one-month marketing boost is active.':competition?'You are holding steady. Rival pressure remains in the market.':'You declined the partnership. No cash was spent.'}</p>${decisionImpactGrid(impacts)}`,{icon:action==='marketing'?'📣':action==='upgrade'?'✦':action==='rebate'?'🎁':action==='outreach'?'🎪':'🛡️',kicker:competition?'MARKET RESPONSE':'COMMUNITY RESPONSE'});
 }catch(err){toast(err.message);}};
 choices.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.strategy;if(action!=='upgrade'){const costs={marketing:shopPrices.marketing,rebate:5000,outreach:3500},cost=costs[action]??0;if(cost){confirmPurchaseFunding('Market response',cost,borrowed=>finish(action,borrowed,true),{description:`${t.name} · ${action==='marketing'?'Neighborhood Buzz campaign':action==='rebate'?'customer retention offer':'community outreach'}`});return;}finish(action);return;}
  const maxBorrow=activeLoanCount(game)<3?Math.min(upgradePrice,Math.floor(upgradePrice*.8/1000)*1000):0;
  openModal('✦ Counterattack',`<p>${escapeHtml(t.name)} · ${money(upgradePrice)}</p>${opportunityFundingMarkup(upgradePrice,'counterattack',Math.min(Math.floor(upgradePrice*.3/1000)*1000,upgradePrice))}<button id="counterattack-confirm" class="primary-button full" ${upgradePrice>game.cash+maxBorrow?'disabled':''}>Launch upgrade</button><button id="counterattack-back" class="secondary-button full" style="margin-top:8px">Back</button>`);
  bindOpportunityFunding('counterattack');$('counterattack-confirm').addEventListener('click',()=>finish('upgrade',opportunityLoanAmount('counterattack')));$('counterattack-back').addEventListener('click',()=>showStrategicEvent(e));
 }));
 offerDeskReturn(e);
}
function showRepairOptions(id){
 const repair=localDistrict(id)?.deferredRepair;if(!repair)return;selected=id;render();
 const baseDeposit=Math.round(repair.cost*.35/100)*100,baseKitCost=Math.round(repair.cost*.5/100)*100,repairCost=repairRecoveryCost(game,repair.cost),deposit=repairRecoveryCost(game,baseDeposit),kitCost=repairRecoveryCost(game,baseKitCost),temporary=repair.temporaryMonths??0;
 openModal('🔧 Pending network repairs',`<p><strong>${escapeHtml(byId(id).name)}</strong> has an unresolved ${escapeHtml(repair.title.toLowerCase())} incident. ${temporary?`Temporary service is operating for ${temporary} more month${temporary!==1?'s':''}.`:'Customers are experiencing ongoing service problems and increased churn.'}</p><p class="damage-loss">Permanent repair balance <strong>${money(-repair.cost)}</strong></p><p>Choose how to restore service:</p>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');
 choices.innerHTML=`<button class="decision-button positive-choice" data-action="complete" ${!canFundPurchase(repairCost)?'disabled':''}><strong>✅ Complete permanent repairs</strong><small>Pay ${money(-repairCost)} · Fully restore service and clear the backlog</small></button>${repair.partialPaid?'':`<button class="decision-button" data-action="temporary" ${!canFundPurchase(deposit)?'disabled':''}><strong>🩹 Temporary restoration · 3 months</strong><small>Pay ${money(-deposit)} now · Reduce churn and restore most service · ${money(repair.cost-baseDeposit)} still owed</small></button>`}${game.shop.repairKits?`<button class="decision-button" data-action="kit" ${!canFundPurchase(kitCost)?'disabled':''}><strong>🧰 Use Rapid Response Kit</strong><small>Consume 1 kit · Pay only ${money(-kitCost)} · Fully restore service</small></button>`:''}`;
 choices.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{try{
  const original=localDistrict(id).deferredRepair.cost,action=button.dataset.action,cost=action==='temporary'?deposit:action==='kit'?kitCost:repairCost;if(!button.dataset.fundingReady){confirmPurchaseFunding(action==='temporary'?'Temporary repair':action==='kit'?'Kit-assisted repair':'Permanent repair',cost,()=>{button.dataset.fundingReady='true';button.click();});return;}const cashBefore=game.cash;
  if(action==='temporary'){game=temporaryRestore(game,id);const remainingBalance=localDistrict(id).deferredRepair.cost,paid=cashBefore-game.cash;render();save();showActionSplash('🩹 Temporary service restored',`<p>${escapeHtml(byId(id).name)} has improved service for <strong>three months</strong>.</p><p class="damage-loss">Cash impact <strong>${money(-paid)}</strong></p><p>Remaining balance: ${money(remainingBalance)}.</p>`,{icon:'🩹',kicker:'SERVICE RECOVERY'});}
  else{game=action==='kit'?useRepairKit(game,id):completeDeferredRepair(game,id);const paid=cashBefore-game.cash;render();save();showActionSplash('🛠 Service restored!',`<p>Permanent repairs in <strong>${escapeHtml(byId(id).name)}</strong> are complete. The backlog is cleared and full service is restored.</p><p class="damage-loss">Cash impact <strong>${money(-paid)}</strong></p><p>${action==='kit'?'Rapid Response Kit consumed. ':''}Customer satisfaction and company reputation recover.</p>`,{icon:action==='kit'?'🧰':'🛠️',kicker:'NETWORK RESTORED'});}
 }catch(err){toast(err.message);}}));
}
// Arcade progression is intentionally driven by game months; challenge countdowns use real seconds.
const arcadeGames={circuit:['🔌','Pipe Works','Rotate the network into service','🔧 1–2 construction wrenches'],strategy:['🃏','Signal Match','Find pairs of network icons','📣 2–3 marketing months and +2 reputation'],chance:['📦','Investor’s Gamble','Select one of three hidden offers','💰 $4,000–$10,000 gross prize']};
let arcadeClock=null,arcadeDeadline=0,arcadeOnExit=false;
let rivalRelayClock=null,rivalRelay=null,rivalRelayFinishMs=0;
const rivalRelayStages=6,rivalRelayDuration=180000,rivalRelayGridSize=6;
function arcadeStatus(kind){if(game.month<arcadeUnlocks[kind])return `Unlocks month ${arcadeUnlocks[kind]}`;const wait=Math.max(0,arcadeCooldown-(game.month-(game.challengeLastPlayed?.[kind]??-999)));if(wait)return `Cooldown ${wait} mo`;if(game.arcadeActive)return 'Round in progress';if(game.bankrupt)return 'Company insolvent';if(game.pendingDecision)return 'Resolve current event';if(kind==='chance'&&game.cash<2000)return 'Requires $2,000';return 'READY';}

function showArcadeHub(){openModal('🎮 Tycoon Arcade',`<p>Earn useful company power-ups in timed games. Each game unlocks at a different company age, gets harder every 24 months, and can be played once per 24 game months. An abandoned or expired attempt still consumes its cooldown.</p><div class="challenge-cards">${Object.entries(arcadeGames).map(([kind,[icon,name,description,reward]])=>`<article class="challenge-card"><div class="challenge-emoji">${icon}</div><div><strong>${name}</strong><p>${description}</p><small>${reward}</small></div><button class="shop-action" data-arcade-launch="${kind}" ${arcadeStatus(kind)==='READY'?'':'disabled'}>${arcadeStatus(kind)}</button></article>`).join('')}</div>`);$('modal-content').querySelectorAll('[data-arcade-launch]').forEach(b=>b.addEventListener('click',()=>launchArcade(b.dataset.arcadeLaunch)));}
const mapArcadeCashByStars=[0,2000,4500,7500];
function mapArcadeStarMarks(stars){return `<span class="map-arcade-starline" role="img" aria-label="Best score: ${stars} of 3 stars">${[1,2,3].map(n=>`<b class="${n<=stars?'earned':''}">★</b>`).join('')}</span>`;}
function showMapArcadeHub(){
 const cards=Object.entries(mapArcadeGames).map(([kind,info])=>{const best=game.mapArcadeBestStars?.[kind]??0;return `<article class="map-arcade-card"><span class="map-arcade-card-icon">${info.icon}</span><div class="map-arcade-card-copy"><strong>${info.name}</strong><p>${info.description}</p><small>Best ${mapArcadeStarMarks(best)}</small></div><button type="button" class="map-arcade-play" data-map-arcade-launch="${kind}">Play ↗</button></article>`;}).join('');
 openModal('🕹 Neighborhood Arcade',`<div class="map-arcade-hub"><p>Five games made for this neighborhood arcade. Each round is freshly randomized, takes about 2–3 minutes, and has a 2:45 limit. Earn stars for finishing quickly and accurately.</p><div class="map-arcade-star-guide"><strong>★</strong> Finish · <strong>★★</strong> strong run · <strong>★★★</strong> fast and accurate</div><div class="map-arcade-list">${cards}</div><p class="map-arcade-reward-note">Your best score upgrades the prize: $2,000 at 1 star, $4,500 total at 2, and $7,500 total plus a game pin at 3. Prizes are earned once per game and improve when you beat your record.</p></div>`);
 $('modal-content').querySelectorAll('[data-map-arcade-launch]').forEach(button=>button.addEventListener('click',()=>launchMapArcade(button.dataset.mapArcadeLaunch)));
}
function clearMapArcadeTimer(){if(mapArcadeTimer!==null)clearInterval(mapArcadeTimer);mapArcadeTimer=null;}
function startMapArcadeTimer(){clearMapArcadeTimer();const update=()=>{if(!mapArcadeRun){clearMapArcadeTimer();return;}const remaining=Math.max(0,Math.ceil((mapArcadeRun.deadline-Date.now())/1000)),clock=$('map-arcade-clock');if(clock){clock.textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;clock.classList.toggle('urgent',remaining<=30);}if(remaining===0)finishMapArcadeGame(false,'Time ran out before the puzzle was complete.');};update();if(mapArcadeRun)mapArcadeTimer=setInterval(update,200);}
function launchMapArcade(kind){
 const info=mapArcadeGames[kind];if(!game||!info)return;game.mapArcadePlays??={};const play=(game.mapArcadePlays[kind]??0)+1;game.mapArcadePlays[kind]=play;const puzzle=createMapArcadePuzzle(kind,mapFindHash(`${game.seed}:neighborhood-arcade:${kind}:${play}`));mapArcadeRun={kind,info,puzzle,play,startedAt:Date.now(),deadline:Date.now()+info.seconds*1000,stats:{mistakes:0,guesses:0,solved:0,completed:false}};save();showMapArcadeGame();
}
function mapArcadeGameFrame(kind,howTo,content){const info=mapArcadeGames[kind];openModal(`${info.icon} ${info.name}`,`<div class="map-arcade-game"><div class="map-arcade-game-head"><div><span class="eyebrow">NEIGHBORHOOD ARCADE</span><strong>${escapeHtml(info.name)}</strong></div><b id="map-arcade-clock" role="timer" aria-live="off">02:45</b></div><p class="map-arcade-instructions">${howTo}</p><div class="map-arcade-playfield">${content}</div><p id="map-arcade-status" class="map-arcade-status" role="status" aria-live="polite"></p><p class="map-arcade-hint">★ Finish · ★★ Strong run · ★★★ Fast and accurate</p></div>`);}
function showMapArcadeGame(){const run=mapArcadeRun;if(!run)return;if(run.kind==='word')playMapWordSearch(run);else if(run.kind==='code')playMapCodebreaker(run);else if(run.kind==='spot')playMapSpotDifference(run);else if(run.kind==='domino')playMapDominoChain(run);else playMapSudoku(run);startMapArcadeTimer();}
function finishMapArcadeGame(completed,message='Puzzle complete!'){
 const run=mapArcadeRun;if(!run)return;clearMapArcadeTimer();const elapsed=Date.now()-run.startedAt,stars=mapArcadeStars(run.kind,elapsed,{...run.stats,completed}),previous=game.mapArcadeBestStars?.[run.kind]??0,improved=stars>previous;let reward=0,pinAdded=false;
 if(improved){game.mapArcadeBestStars??={};game.mapArcadeBestStars[run.kind]=stars;reward=mapArcadeCashByStars[stars]-mapArcadeCashByStars[previous];game.cash+=reward;if(reward>0)game.challengeProceedsPending=(game.challengeProceedsPending??0)+reward;if(stars===3&&previous<3){game=grantInventoryItem(game,{id:`map-arcade-${run.kind}-pin`,name:`${run.info.name} Champion Pin`,icon:'🏅',description:`A one-of-a-kind keepsake earned by mastering ${run.info.name} at the Neighborhood Arcade.`,source:'gameplay'});pinAdded=true;}}
 mapArcadeRun=null;save();render();const starRow=`<div class="greenfield-stars map-arcade-stars" role="img" aria-label="${stars} of 3 stars earned">${[1,2,3].map((n)=>`<span class="${n<=stars?'earned':''}" style="--star-index:${n-1}">★</span>`).join('')}</div>`,rewardLine=improved?`<p class="map-arcade-earned">New personal best! <strong>+${money(reward)}</strong>${pinAdded?' and a unique Champion Pin added to Inventory.':` added to cash.`}</p>`:`<p class="map-arcade-earned">${stars?`You earned ${stars} star${stars===1?'':'s'}, but your best remains ${previous}.`:'No stars this run.'} Beat your record to upgrade the reward.</p>`;
 showActionSplash(stars===3?'🏆 Arcade record!':stars?'🎟 Arcade results':'⏱ Arcade round ended',`<div class="map-arcade-result"><span class="eyebrow">${escapeHtml(run.info.name.toUpperCase())}</span>${starRow}<strong>${escapeHtml(message)}</strong><p>${Math.floor(elapsed/60000)}:${String(Math.floor(elapsed/1000)%60).padStart(2,'0')} played · ${run.stats.mistakes??0} mistakes</p>${rewardLine}<button type="button" class="primary-button full" id="map-arcade-return">Back to Neighborhood Arcade</button></div>`,{icon:pinAdded?'🏅':reward>0?'🎉':'🕹️',kicker:pinAdded?'CHAMPION PIN COLLECTED':reward>0?'ARCADE REWARD':'ARCADE ROUND COMPLETE'});$('map-arcade-return').addEventListener('click',showMapArcadeHub);
}
function playMapWordSearch(run){
 const p=run.puzzle,size=p.size;let first=null;const found=new Set(),marked=new Set();
 const draw=()=>{const grid=$('map-word-grid');if(!grid||!mapArcadeRun)return;grid.innerHTML=p.grid.flat().map((letter,index)=>`<button type="button" class="map-word-cell ${marked.has(index)?'found':''} ${first===index?'selected':''}" data-word-cell="${index}" aria-label="Row ${Math.floor(index/size)+1}, column ${index%size+1}, ${letter}">${letter}</button>`).join('');$('map-word-list').innerHTML=p.words.map(word=>`<span class="${found.has(word)?'found':''}">${word}</span>`).join('');grid.querySelectorAll('[data-word-cell]').forEach(button=>button.addEventListener('click',()=>{const index=Number(button.dataset.wordCell);if(first===null){first=index;$('map-arcade-status').textContent='Now tap the last letter of one word.';draw();return;}const a=first,b=index;first=null;const r1=Math.floor(a/size),c1=a%size,r2=Math.floor(b/size),c2=b%size,dr=r2-r1,dc=c2-c1,steps=Math.max(Math.abs(dr),Math.abs(dc));if(!steps||!(dr===0||dc===0||Math.abs(dr)===Math.abs(dc))){run.stats.mistakes++;$('map-arcade-status').textContent='Choose a straight row, column, or diagonal.';draw();return;}const sr=Math.sign(dr),sc=Math.sign(dc),cells=Array.from({length:steps+1},(_,i)=>(r1+sr*i)*size+c1+sc*i),word=cells.map(cell=>p.grid[Math.floor(cell/size)][cell%size]).join(''),reverse=[...word].reverse().join(''),match=p.words.find(candidate=>(candidate===word||candidate===reverse)&&!found.has(candidate));if(match){found.add(match);cells.forEach(cell=>marked.add(cell));$('map-arcade-status').textContent=`Found ${match}! ${found.size} / ${p.words.length} words.`;}else{run.stats.mistakes++;$('map-arcade-status').textContent='No listed word on that line. Try another.';}draw();if(found.size===p.words.length){run.stats.completed=true;finishMapArcadeGame(true,'All twelve words found!');}}));};
 mapArcadeGameFrame('word','Tap the first and last letters of each hidden word. Words run in a straight row, column, or diagonal, forwards or backwards.',`<div id="map-word-list" class="map-word-list"></div><div id="map-word-grid" class="map-word-grid" style="--word-size:${size}"></div>`);$('map-arcade-status').textContent='Find all twelve words in the grid.';draw();
}
function playMapCodebreaker(run){
 const symbols=run.puzzle.symbols;let stage=0,current=[],stageGuesses=0;const history=[];
 const draw=()=>{if(!mapArcadeRun)return;$('map-code-slots').innerHTML=Array.from({length:4},(_,i)=>`<span>${current[i]??'·'}</span>`).join('');$('map-code-history').innerHTML=history.map(row=>`<div class="map-code-history-row"><span>${row.guess.join('')}</span><small>${row.exact} exact · ${row.misplaced} misplaced</small></div>`).join('');$('map-code-stage').textContent=`Lock ${stage+1} of 3`;$('map-code-symbols').querySelectorAll('[data-code-symbol]').forEach(button=>button.disabled=current.includes(symbols[Number(button.dataset.codeSymbol)]));$('map-code-submit').disabled=current.length!==4;};
 const check=()=>{if(current.length!==4)return;const secret=run.puzzle.codes[stage],guess=[...current],exact=guess.filter((symbol,i)=>symbol===secret[i]).length,misplaced=guess.filter(symbol=>secret.includes(symbol)).length-exact;history.unshift({guess,exact,misplaced});run.stats.guesses++;stageGuesses++;current=[];if(exact===4){run.stats.solved++;stage++;stageGuesses=0;if(stage===3){run.stats.completed=true;finishMapArcadeGame(true,'All three locks cracked!');return;}$('map-arcade-status').textContent=`Lock ${stage} open! Crack the next code.`;}else if(stageGuesses>=6){$('map-arcade-status').textContent='The lock held after six guesses.';finishMapArcadeGame(false,run.stats.solved?`${run.stats.solved} lock${run.stats.solved===1?'':'s'} cracked.`:'No locks opened.');return;}else $('map-arcade-status').textContent=`Clue: ${exact} exact position${exact===1?'':'s'}, ${misplaced} correct symbol${misplaced===1?'':'s'} in another position.`;draw();};
 mapArcadeGameFrame('code','Tap four different symbols, then submit. Clues tell you how many are in the right spot and how many belong elsewhere. Crack all three locks.',`<div class="map-code-top"><strong id="map-code-stage">Lock 1 of 3</strong><span id="map-code-slots" class="map-code-slots"></span></div><div id="map-code-symbols" class="map-code-symbols">${symbols.map((symbol,index)=>`<button type="button" data-code-symbol="${index}" aria-label="Choose ${symbol}">${symbol}</button>`).join('')}</div><div class="map-code-actions"><button type="button" class="secondary-button" id="map-code-undo">Undo</button><button type="button" class="primary-button" id="map-code-submit" disabled>Submit guess</button></div><div id="map-code-history" class="map-code-history"></div>`);$('map-code-symbols').querySelectorAll('[data-code-symbol]').forEach(button=>button.addEventListener('click',()=>{if(current.length>=4)return;current.push(symbols[Number(button.dataset.codeSymbol)]);draw();}));$('map-code-undo').addEventListener('click',()=>{current.pop();draw();});$('map-code-submit').addEventListener('click',check);$('map-arcade-status').textContent='Use the feedback to solve each four-symbol sequence.';draw();
}
function playMapSpotDifference(run){
 const p=run.puzzle;let round=0,found=new Set();
 const draw=()=>{if(!mapArcadeRun)return;const scene=p.rounds[round];$('map-spot-progress').textContent=`Scene ${round+1} of 3 · Find 6 differences`;for(const side of ['left','right']){$(`map-spot-${side}`).innerHTML=scene[side].map((icon,index)=>`<button type="button" class="map-spot-cell ${found.has(index)?'found':''}" data-spot-cell="${index}" aria-label="${found.has(index)?'Difference found':'Scene detail'}">${icon}</button>`).join('');$(`map-spot-${side}`).querySelectorAll('[data-spot-cell]').forEach(button=>button.addEventListener('click',()=>{const index=Number(button.dataset.spotCell);if(found.has(index))return;if(scene.changes.has(index)){found.add(index);$('map-arcade-status').textContent=`Scene ${round+1} · ${found.size} / 6 differences found.`;}else{run.stats.mistakes++;$('map-arcade-status').textContent='That detail matches. Look for another change.';}draw();if(found.size===6){round++;if(round===p.rounds.length){run.stats.completed=true;finishMapArcadeGame(true,'All three scenes solved! Eighteen differences found.');return;}found=new Set();$('map-arcade-status').textContent=`Scene ${round+1} of 3 · Find six differences.`;draw();}}));}};
 mapArcadeGameFrame('spot','Compare each pair of neighborhood scenes and tap a detail that differs. Complete all three scenes to find eighteen changes.',`<p class="map-spot-progress" id="map-spot-progress">Scene 1 of 3 · Find 6 differences</p><div class="map-spot-scenes"><section><small>Scene A</small><div id="map-spot-left" class="map-spot-grid"></div></section><section><small>Scene B</small><div id="map-spot-right" class="map-spot-grid"></div></section></div>`);$('map-arcade-status').textContent='Compare the two scenes and find six changes.';draw();
}
function playMapDominoChain(run){
 const p=run.puzzle,remaining=[...p.tiles],placed=[p.start],open=p.start[1];run.dominoOpen=open;
 const draw=()=>{if(!mapArcadeRun)return;$('map-domino-chain').innerHTML=placed.map(tile=>`<span class="map-domino-tile"><b>${tile[0]}</b><i></i><b>${tile[1]}</b></span>`).join('');$('map-domino-open').textContent=`Open end: ${run.dominoOpen} · ${placed.length} / ${p.total} tiles`;$('map-domino-options').innerHTML=remaining.map(tile=>`<button type="button" class="map-domino-tile map-domino-choice" data-domino="${tile.id}" aria-label="Place domino ${tile.ends[0]} and ${tile.ends[1]}"><b>${tile.ends[0]}</b><i></i><b>${tile.ends[1]}</b></button>`).join('');$('map-domino-options').querySelectorAll('[data-domino]').forEach(button=>button.addEventListener('click',()=>{const index=remaining.findIndex(tile=>tile.id===Number(button.dataset.domino)),tile=remaining[index];if(index<0)return;let oriented;if(tile.ends[0]===run.dominoOpen)oriented=tile.ends;else if(tile.ends[1]===run.dominoOpen)oriented=[tile.ends[1],tile.ends[0]];else{run.stats.mistakes++;$('map-arcade-status').textContent=`That tile does not fit the open end, ${run.dominoOpen}.`;return;}placed.push(oriented);remaining.splice(index,1);run.dominoOpen=oriented[1];$('map-arcade-status').textContent='Good fit. Keep the chain going.';draw();if(!remaining.length){run.stats.completed=true;finishMapArcadeGame(true,'The full domino chain is connected!');}}));};
 mapArcadeGameFrame('domino','Start with the shown tile. Tap a domino that matches the open number to extend the chain. The pieces are shuffled, but there is one clear route.',`<div class="map-domino-start"><span>Starting tile</span><span class="map-domino-tile"><b>${p.start[0]}</b><i></i><b>${p.start[1]}</b></span></div><strong id="map-domino-open" class="map-domino-open"></strong><div id="map-domino-chain" class="map-domino-chain"></div><div id="map-domino-options" class="map-domino-options"></div>`);$('map-arcade-status').textContent='Find the tile that matches the open number.';draw();
}
function playMapSudoku(run){
 const p=run.puzzle,board=p.puzzle.map(row=>[...row]);let selected=null;
 const draw=()=>{if(!mapArcadeRun)return;$('map-sudoku-grid').innerHTML=board.flat().map((value,index)=>{const r=Math.floor(index/6),c=index%6,blank=p.puzzle[r][c]===0,classes=`map-sudoku-cell ${blank?'editable':'fixed'} ${selected===index?'selected':''} ${c%3===2&&c<5?'box-right':''} ${r%2===1&&r<5?'box-bottom':''}`;return blank?`<button type="button" class="${classes}" data-sudoku-cell="${index}" aria-label="Row ${r+1}, column ${c+1}, ${value||'empty'}">${value||''}</button>`:`<span class="${classes}" aria-label="Row ${r+1}, column ${c+1}, ${value}">${value}</span>`;}).join('');$('map-sudoku-pad').querySelectorAll('[data-sudoku-number]').forEach(button=>button.disabled=selected===null);$('map-sudoku-grid').querySelectorAll('[data-sudoku-cell]').forEach(button=>button.addEventListener('click',()=>{selected=Number(button.dataset.sudokuCell);draw();}));};
 mapArcadeGameFrame('sudoku','Fill the empty cells with 1–6. Each row, column, and 2×3 box must contain every number once. Select a cell, then tap a number.',`<div id="map-sudoku-grid" class="map-sudoku-grid"></div><div id="map-sudoku-pad" class="map-sudoku-pad">${[1,2,3,4,5,6].map(number=>`<button type="button" data-sudoku-number="${number}">${number}</button>`).join('')}</div>`);$('map-arcade-status').textContent=`${p.blanks} cells to complete. A few number-entry mistakes still allow a top score.`;$('map-sudoku-pad').querySelectorAll('[data-sudoku-number]').forEach(button=>button.addEventListener('click',()=>{if(selected===null)return;const r=Math.floor(selected/6),c=selected%6,number=Number(button.dataset.sudokuNumber);if(p.solution[r][c]===number){board[r][c]=number;selected=null;const filled=board.flat().filter((value,index)=>p.puzzle[Math.floor(index/6)][index%6]===0&&value>0).length;$('map-arcade-status').textContent=`Correct. ${filled} / ${p.blanks} cells filled.`;draw();if(board.every(row=>row.every(value=>value>0))){run.stats.completed=true;finishMapArcadeGame(true,'Neighborhood puzzle solved!');}}else{run.stats.mistakes++;$('map-arcade-status').textContent='That number conflicts with the puzzle. Try another.';}}));draw();
}
function acquisitionPortfolioSummary(){
 const records=[...(game.acquisitionRecords??[])].sort((a,b)=>b.acquiredMonth-a.acquiredMonth),untracked=Math.max(0,(game.acquisitions??0)-records.length);
 if(!records.length)return `<section class="acquisition-portfolio"><div class="acquisition-portfolio-head"><h3>Acquired networks</h3><span>0 tracked</span></div><p>${untracked?'This save has earlier acquisitions without target-level records. New completed deals will be tracked here.':'Completed acquisitions will appear here with subscriber growth, estimated monthly billing and customer satisfaction.'}</p></section>`;
 const rows=records.map(record=>{
  const districtIds=record.districtIds??[record.districtId],districts=districtIds.map(id=>game.districts.find(d=>d.id===id)).filter(Boolean),places=districtIds.map(byId).filter(Boolean);
  if(!districts.length||!places.length)return '';
  const billing=districts.reduce((sum,d)=>{const place=byId(d.id),price=prices[effectivePrice(game,d.id)],personality=regionPersonality(game,regionIndex(game,d.id));return sum+d.subscribers*(place.type==='business'?price.business*personality.revenueFactor:price.residential)*(game.downturnMonths?0.93:1)+(d.contractMonths>0?d.contractRevenue??0:0);},0),currentSubscribers=districts.reduce((sum,d)=>sum+d.subscribers,0),growth=currentSubscribers-record.initialSubscribers,delta=`${growth>0?'+':''}${growth.toLocaleString('en-US')}`;
  const satisfaction=districts.reduce((sum,d)=>sum+d.satisfaction,0)/districts.length,repairs=districts.reduce((sum,d)=>sum+(d.deferredRepair?.cost??0),0),outage=Math.max(0,...districts.map(d=>d.outageMonths)),operatingStatus=repairs?`🔧 Repair needed · ${money(repairs)}`:outage?`⚠ Service impaired · ${outage} mo`:'';
  const age=Math.max(0,game.month-record.acquiredMonth);
  return `<article class="acquisition-performance-card"><div class="acquisition-performance-head"><div><strong>${escapeHtml(record.companyName)}</strong><small>📍 ${districts.length} districts · acquired month ${record.acquiredMonth}</small></div><span>${age} mo owned</span></div><div class="acquisition-performance-metrics"><div><strong>${currentSubscribers.toLocaleString('en-US')} <small class="${growth>=0?'positive':'negative'}">${delta}</small></strong><span>Customers · change since deal</span></div><div><strong>${money(billing)}</strong><span>Estimated monthly billing</span></div><div><strong>${Math.round(satisfaction)}/100</strong><span>Average customer satisfaction</span></div></div><div class="acquisition-performance-foot"><span>Cash invested ${money(record.purchasePrice)}</span>${operatingStatus?`<b>${operatingStatus}</b>`:''}</div></article>`;
 }).join('');
 return `<section class="acquisition-portfolio"><div class="acquisition-portfolio-head"><h3>Acquired networks</h3><span>${records.length} tracked</span></div><div class="acquisition-performance-list">${rows}</div>${untracked?`<p class="acquisition-portfolio-note">${untracked} earlier acquisition${untracked===1?'':'s'} in this save lack target-level history.</p>`:''}</section>`;
}
function showAcquisitionDesk(){
 let offer=game?.acquisitionOffer;
 if(!offer){
  const subs=game.districts.reduce((sum,d)=>sum+d.subscribers,0),markets=game.districts.filter(d=>d.status==='unserved').length;
  openModal('🏢 Mergers & Acquisitions',`<p>Purchase an established broadband network to add customers, infrastructure and recurring revenue without waiting for new construction.</p><div class="acquisition-overview"><strong>${game.acquisitions??0} companies acquired</strong><small>${subs.toLocaleString('en-US')} subscribers · ${markets} unserved districts available</small></div>${acquisitionPortfolioSummary()}<p>${!canScoutAcquisitions(game)?`M&A unlocks at <strong>${acquisitionUnlock.subscribers.toLocaleString('en-US')} subscribers and ${money(acquisitionUnlock.cash)} cash</strong>. Keep growing to qualify.`:!markets?'Open a new greenfield region to create more acquisition targets.':'Your acquisition team is scouting potential sellers. New opportunities appear periodically as the clock advances.'}</p>`);return;
 }
 const assetBasis=offer.basePrice??Math.max(0,offer.askingPrice-(offer.cashPremium??0)),cashPremium=Math.max(0,offer.cashPremium??0),askingPrice=assetBasis+cashPremium;
 if(offer.basePrice!==assetBasis||offer.cashPremium!==cashPremium||offer.askingPrice!==askingPrice){offer={...offer,basePrice:assetBasis,cashPremium,askingPrice};game.acquisitionOffer=offer;save();}
 if(game.pendingAcquisitionReveal){game.pendingAcquisitionReveal=false;save();}
 const districtIds=offer.districtIds??[offer.districtId],targets=offer.targets??[{districtId:offer.districtId,subscribers:offer.subscribers,capacity:offer.capacity}],targetDistricts=districtIds.map(byId).filter(Boolean),districtCount=districtIds.length,t=byId(offer.districtId),scenario=campaignScenarios[game.scenario??'classic'],mode=modes[game.mode??'balanced'];
 const monthly={revenue:0,cost:0};for(const target of targets){const place=byId(target.districtId),region=regionIndex(game,target.districtId),personality=regionPersonality(game,region),strategy=regionStrategy(game,region),efficiency=strategy==='efficiency'?.9:1,price=prices[effectivePrice(game,target.districtId)],revenue=target.subscribers*(place.type==='business'?price.business*personality.revenueFactor:price.residential)*(game.downturnMonths?.93:1);monthly.revenue+=revenue;monthly.cost+=(technologies[offer.technology].maintenance*mode.operatingMultiplier*efficiency+revenue*districtUpkeepRate({assetAgeMonths:0})*mode.operatingMultiplier*efficiency)*scenario.operatingFactor;}
 const estNet=Math.round(monthly.revenue-monthly.cost),payback=estNet>0?Math.ceil(offer.askingPrice/estNet):null,assetValue=offer.basePrice??Math.max(0,offer.askingPrice-(offer.cashPremium??0)),premiumValue=offer.cashPremium??0,baseShare=offer.askingPrice?Math.round(assetValue/offer.askingPrice*100):100,feeBalanced=acquisitionDueDiligenceFee(offer.askingPrice,'balanced'),feeAggressive=acquisitionDueDiligenceFee(offer.askingPrice,'aggressive'),close=offer.expiresMonth-game.month,regions=new Set(districtIds.map(id=>regionIndex(game,id))).size;
 const options=[['full','💰 Pay asking price',offer.askingPrice,1,0],['balanced','🤝 Negotiate a 15% discount',Math.round(offer.askingPrice*.85),.65,feeBalanced],['aggressive','⚔ Offer 30% below asking',Math.round(offer.askingPrice*.7),.30,feeAggressive],['pass','🚶 Walk away',0,0,0]];
 showActionSplash('🏢 Acquisition Opportunity',`<div class="acquisition-overview"><span class="eyebrow">${technologies[offer.technology].name.toUpperCase()} · ${(offer.dealTier??'tuck-in').toUpperCase()} DEAL</span><h3>${escapeHtml(offer.companyName)}</h3><p>📍 ${districtCount} districts · ${regions} region${regions===1?'':'s'} · ${offer.subscribers.toLocaleString('en-US')} customers</p><div class="acquisition-facts"><div><small>Buy now</small><strong>${money(offer.askingPrice)}</strong></div><div><small>Net / month</small><strong class="${estNet>=0?'positive':'negative'}">${money(estNet)}</strong><small>portfolio contribution</small></div><div><small>Payback</small><strong>${payback===null?'No return':payback+' mo'}</strong></div><div><small>Customers</small><strong>+${offer.subscribers.toLocaleString('en-US')}</strong></div></div><div class="acquisition-price-mix"><div class="acquisition-price-labels"><span>🏗 Replacement ${money(assetValue)}</span><span>💸 Deal premium ${money(premiumValue)}</span></div><div class="acquisition-price-track" role="img" aria-label="Purchase price breakdown"><i style="width:${baseShare}%"></i><b style="width:${100-baseShare}%"></b></div></div><small class="acquisition-deal-note">${targetDistricts.slice(0,4).map(place=>escapeHtml(place.name)).join(' · ')}${districtCount>4?' · and more':''}</small></div><p class="acquisition-deal-note">Closes in ${Math.max(0,close)} mo · replacement cost plus recurring contribution · excludes shared overhead.</p>`,{icon:'🏢',kicker:'NEW ACQUISITION TARGET'});
 const quality=offer.quality??'standard',risk=quality==='value'?55:quality==='premium'?10:25,repairMin=Math.max(1000,Math.round(assetValue*.05/1000)*1000),repairMax=Math.max(1000,Math.round(assetValue*.20/1000)*1000);
 $('modal-content').insertAdjacentHTML('beforeend',`<div class="acquisition-risk ${quality}"><div class="acquisition-risk-head"><strong>${quality==='value'?'⚠ Value target':quality==='premium'?'✦ Premium target':'📋 Standard target'}</strong><b>${risk}%</b></div><div class="acquisition-risk-track" role="img" aria-label="${risk}% chance of hidden problems"><i style="width:${risk}%"></i></div><div class="acquisition-risk-effects"><span>👥 −12–30% portfolio customers</span><span>🔧 ${money(repairMin)}–${money(repairMax)} exposure</span><span>🙂 Satisfaction ↓</span></div></div>`);
 const choices=$('modal-choices');choices.classList.remove('hidden');let selectedBid='full';
 const draw=()=>{const [,label,price,odds,fee]=options.find(row=>row[0]===selectedBid),cost=price,canBorrow=selectedBid!=='pass'&&activeLoanCount(game)<3,maxBorrow=canBorrow?Math.min(cost,Math.floor(cost*.8/1000)*1000):0;
  choices.innerHTML=`<div class="acquisition-bid-options">${options.map(([bid,text,amount,chance,feeAmount])=>`<button class="decision-button ${selectedBid===bid?'selected':''}" data-acquire="${bid}" ${bid==='pass'?'':'aria-pressed="'+(selectedBid===bid)+'"'}><strong>${text}</strong><small>${bid==='pass'?'No cost':`${money(amount)}${feeAmount?` + ${money(feeAmount)} fee`:''} · ${Math.round(chance*100)}% chance`}</small></button>`).join('')}</div>${selectedBid==='pass'?'':canBorrow?opportunityFundingMarkup(cost,'acquisition',Math.min(Math.floor(cost*.3/1000)*1000,cost),fee): '<p class="opportunity-funding-note">Three active loans · pay with cash</p>'}<button class="primary-button full" id="confirm-acquisition" ${selectedBid==='pass'?'':game.cash<fee||cost>game.cash-fee+maxBorrow?'disabled':''}>${selectedBid==='pass'?'Pass on this deal':`Continue · ${label.replace(/^\S+\s/, '')}`}</button>`;
  choices.querySelectorAll('[data-acquire]').forEach(b=>b.addEventListener('click',()=>{selectedBid=b.dataset.acquire;draw();}));
  if(canBorrow)bindOpportunityFunding('acquisition');
  $('confirm-acquisition').addEventListener('click',()=>{try{const cashBefore=game.cash,borrowed=selectedBid==='pass'||!canBorrow?0:opportunityLoanAmount('acquisition'),bid=selectedBid,result=resolveAcquisition(game,bid,borrowed),cashImpact=result.state.cash-cashBefore;selected=offer.districtId;
  if(bid==='balanced'||bid==='aggressive'){
   const details=`${result.message} Cash impact after financing: ${cashImpact?money(cashImpact):'None'}.${result.won?` Borrowed ${money(borrowed)} · payment ${money(opportunityMonthlyPayment(borrowed))}/mo. Your new territory is active immediately.`:''}`;
   commitDecisionReveal(result.state,{outcome:result.won?'approved':'denied',heading:'Acquisition offer decision',message:details});
   return;
  }
  game=result.state;render();save();showActionSplash(result.won?'🎉 Acquisition completed!':bid==='pass'?'📂 Opportunity passed':'📉 Offer declined',`<p>${escapeHtml(result.message)}</p><p class="${cashImpact<0?'damage-loss':'event-positive'}">Cash impact after financing: <strong>${cashImpact?money(cashImpact):'None'}</strong></p>${result.won?`<p>Borrowed ${money(borrowed)} · payment ${money(opportunityMonthlyPayment(borrowed))}/mo. Your new territory is active immediately.</p>`:''}`,{icon:result.won?'🏢':bid==='pass'?'🚶':'📋',kicker:bid==='pass'?'OFFER DECLINED':result.won?'ACQUISITION CLOSED':'OFFER RESULT'});
 }catch(err){toast(err.message);}});
 };draw();
}
function presentPendingAcquisitionNotice(){
 if(!game||game.pendingDecision||!game.pendingAcquisitionReveal||!game.acquisitionOffer||!$('modal').classList.contains('hidden'))return false;
 showAcquisitionDesk();return true;
}
let regionalTrendMetric='revenue',regionalTrendRange=12;
const regionalTrendLabels={subscribers:'Customers',revenue:'Estimated billing',satisfaction:'Satisfaction',contribution:'Direct contribution'};
function regionalTrendChart(region){
 const rows=(game.regionHistory??[]).filter(row=>row.month>game.month-regionalTrendRange).map(row=>({month:row.month,point:row.regions.find(x=>x.region===region)})).filter(row=>row.point&&Number.isFinite(row.point[regionalTrendMetric]));
 if(rows.length<2)return `<div class="region-trend-empty">📈 ${rows.length?'One month recorded.':'No history yet.'} Advance the clock to see a trend.</div>`;
 const values=rows.map(row=>row.point[regionalTrendMetric]),low=Math.min(...values),high=Math.max(...values),span=Math.max(1,high-low),pad=span*.18;
 const points=values.map((v,i)=>`${(i/(values.length-1)*292+4).toFixed(1)},${(93-(v-low+pad)/(span+pad*2)*86).toFixed(1)}`).join(' ');
 const start=values[0],end=values.at(-1),change=end-start,format=regionalTrendMetric==='revenue'||regionalTrendMetric==='contribution'?money:regionalTrendMetric==='satisfaction'?v=>`${Math.round(v)} pts`:v=>Math.round(v).toLocaleString();
 const delta=change===0?'No change':`${change>0?'+':'−'}${format(Math.abs(change))}`;
 return `<div class="region-spark"><div class="region-spark-head"><strong>${regionalTrendLabels[regionalTrendMetric]}</strong><span class="${change>=0?'positive':'negative'}">${delta}</span></div><svg viewBox="0 0 300 105" role="img" aria-label="Region ${region+1} ${regionalTrendLabels[regionalTrendMetric]} from month ${rows[0].month} to ${rows.at(-1).month}: ${format(start)} to ${format(end)}"><line x1="4" y1="96" x2="296" y2="96" stroke="#d8e6e3" stroke-width="1"/><polyline points="${points}" fill="none" stroke="${change>=0?'#168d80':'#d28d46'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${points.split(' ').at(-1).split(',')[0]}" cy="${points.split(' ').at(-1).split(',')[1]}" r="4" fill="${change>=0?'#168d80':'#d28d46'}"/></svg><div class="region-spark-footer"><span>M${rows[0].month} · ${format(start)}</span><span>M${rows.at(-1).month} · ${format(end)}</span></div></div>`;
}
function showRegionalManagement(){
 const dashboardOpen=$('modal').classList.contains('region-management-modal'),previousScroll=dashboardOpen?$('modal-scroll').scrollTop:(regionalManagementReturnScroll??0);
 regionalManagementReturnScroll=null;
 const regions=Math.ceil(game.districts.length/regionSize),current=regionIndex(game,selected);
 const mult=modes[game.mode].operatingMultiplier;
 const summaries=Array.from({length:regions},(_,region)=>{
  const area=game.districts.slice(region*regionSize,(region+1)*regionSize),active=area.filter(d=>d.status==='active'||d.status==='upgrading');
  const subscribers=active.reduce((sum,d)=>sum+d.subscribers,0),totalPremises=area.reduce((sum,d)=>sum+(byId(d.id)?.premises??0),0);
  const satisfaction=subscribers?Math.round(active.reduce((sum,d)=>sum+d.subscribers*d.satisfaction,0)/subscribers):null;
  const rivals=area.filter(d=>d.competitorBonus>.04||rivalsInDistrict(game,d.id).length>0).length;
  const tier=effectivePrice(game,area[0].id),p=prices[tier],personality=regionPersonality(game,region);
  const estRevenue=active.reduce((sum,d)=>sum+d.subscribers*(byId(d.id)?.type==='business'?p.business*personality.revenueFactor:p.residential)+(d.contractRevenue&&d.contractMonths?d.contractRevenue:0),0);
  const crew=Boolean(game.regionMaintenanceCrews?.[region]),crewDistricts=regionMaintenanceCrewActiveDistricts(game,region),crewMonthly=regionalMaintenanceCrewMonthlyCost(game,region),crewQuote=regionalMaintenanceCrewMonthlyQuote(game,region),crewSetup=crewDistricts?regionalMaintenanceSetupCost(game,region):0,agencyReady=staffingAgencyUnlocked(game)&&(game.mapDiscoveries??[]).includes('staffing-agency');
  const crewStatus=crew?`🛡️ Protected · ${crewDistricts} districts · ${money(crewMonthly)}/mo`:!crewDistricts?'Connect a network to cover this region':agencyReady?`Uncovered · ${money(crewSetup)} setup + ${money(crewQuote)}/mo`:'Unlocks at 3 active regions and Staffing Agency discovery';
  const crewButton=crew?'Release crew · stop payroll':crewDistricts?`Deploy crew · ${money(crewSetup)} + ${money(crewQuote)}/mo`:'Deploy crew';
  const crewDisabled=game.bankrupt||(!crew&&(!crewDistricts||!agencyReady||!canFundPurchase(crewSetup)));
  const maintenanceMarkup=`<div class="region-maintenance ${crew?'covered':''}"><div><strong>🛡️ Service crew</strong><small>${escapeHtml(crewStatus)}</small></div><button type="button" data-region-maintenance="${region}:${crew?'release':'deploy'}" ${crewDisabled?'disabled':''}>${crewButton}</button><small class="region-maintenance-effect">Lowers routine repair risk; full network coverage cuts routine incidents by up to ${Math.round(regionalMaintenanceProtection*100)}%.</small></div>`;
  return {region,area,active:active.length,subscribers,totalPremises,satisfaction,rivals,tier,estRevenue,personality,managed:Boolean(game.regionManagers?.[region]),strategy:regionStrategy(game,region),maintenanceMarkup};
 });
 const strategies={balanced:['Balanced','No bonus or added fee'],growth:['Expansion','12% faster acquisition · $900/mo'],service:['Customer care','12% less churn · improved satisfaction · $700/mo'],efficiency:['Efficiency','10% lower network maintenance · slight satisfaction cost'],defense:['Defense','Reduced competitive churn and faster pressure recovery · $800/mo']};
 const cards=summaries.map(r=>`<div class="region-card ${r.region===current?'selected':''}"><div class="region-card-head"><strong>🗺 Region ${r.region+1}</strong><small>${r.area.length} districts · ${r.active} connected</small></div><div class="region-personality"><strong>${r.personality.icon} ${r.personality.name}</strong><p>${r.personality.description}</p><small>💡 ${r.personality.tip}</small></div><div class="region-facts"><span><b>${r.subscribers.toLocaleString('en-US')}</b><small>Customers</small></span><span><b>${r.satisfaction??'—'}${r.satisfaction===null?'':'/100'}</b><small>Satisfaction</small></span><span><b>${r.rivals}</b><small>Contested</small></span><span><b>${money(r.estRevenue)}</b><small>Est. monthly billing</small></span></div>${regionalTrendChart(r.region)}<div class="region-coverage">${r.totalPremises.toLocaleString('en-US')} premises · ${r.tier.toUpperCase()} pricing ${game.regionPrices?.[r.region]?'· Custom':'· Company default'}</div><div class="region-price-actions">${Object.keys(prices).map(tier=>`<button type="button" data-regional-price="${r.region}:${tier}" class="${tier===r.tier?'active':''}" ${game.bankrupt?'disabled':''} aria-pressed="${tier===r.tier}">${tier[0].toUpperCase()+tier.slice(1)}</button>`).join('')}</div><div class="region-operations"><div class="region-subheading">👔 REGIONAL MANAGER</div><p>${r.managed?`Assigned · ${money(regionManagerSalary*mult)}/mo · +4% customer acquisition, −5% churn and a small satisfaction boost`:'Unassigned · Optional local leadership bonus'}</p><button type="button" class="region-manager-btn" data-region-manager="${r.region}:${r.managed?'release':'hire'}" ${game.bankrupt||(!r.managed&&!canFundPurchase(regionManagerOnboarding))?'disabled':''}>${r.managed?'Release manager · stop salary':`Hire manager · ${money(regionManagerOnboarding)} onboarding`}</button><div class="region-subheading">🛡 REGIONAL MAINTENANCE</div>${r.maintenanceMarkup}<div class="region-subheading">🎯 REGIONAL STRATEGY</div><div class="region-strategies">${Object.entries(strategies).map(([key,[name,detail]])=>`<button type="button" class="${r.strategy===key?'active':''}" data-region-strategy="${r.region}:${key}" aria-pressed="${r.strategy===key}" ${game.bankrupt?'disabled':''}><strong>${name}</strong><small>${detail}</small></button>`).join('')}</div><small class="region-fee">Active regional programs: ${money((r.active?regionStrategyCosts[r.strategy]:0)*mult+(r.managed?regionManagerSalary*mult:0)+regionalMaintenanceCrewMonthlyCost(game,r.region))}/mo, plus regular network costs</small></div><button type="button" class="region-jump" data-region-jump="${r.region}">View region ${r.region+1} on map ↗</button></div>`).join('');
 openModal('🗺 Regional Management',`<p>Compare regions, customize pricing, assign local leadership, and choose a strategy. Optional service crews cover connected districts in their region and lower routine repair risk; major incidents can still happen.</p><div class="region-trend-toolbar"><div class="region-trend-metrics">${Object.entries(regionalTrendLabels).map(([key,label])=>`<button type="button" data-trend-metric="${key}" class="${regionalTrendMetric===key?'active':''}" aria-pressed="${regionalTrendMetric===key}">${label}</button>`).join('')}</div><div class="region-trend-ranges">${[6,12,24].map(months=>`<button type="button" data-trend-range="${months}" class="${regionalTrendRange===months?'active':''}" aria-pressed="${regionalTrendRange===months}">${months} mo</button>`).join('')}</div></div><div class="region-summary-note">Charts show up to 24 recorded months. Billing and contribution are estimates based on active customers and regional direct costs. Contribution includes service crew and program costs, but excludes central payroll, overhead, and financing. Previous saves start collecting regional history from their next completed month.</div><div class="region-summary-note">Company pricing default: <strong>${game.priceTier.toUpperCase()}</strong>. The district panel resets regional pricing. Managers cost ${money(regionManagerOnboarding)} once plus ${money(regionManagerSalary*mult)}/mo. Program fees apply to connected regions.</div><div class="region-grid">${cards}</div>`);
 $('modal').classList.add('region-management-modal');
 $('modal-scroll').scrollTop=previousScroll;
 $('modal-content').querySelectorAll('[data-trend-metric]').forEach(b=>b.addEventListener('click',()=>{regionalTrendMetric=b.dataset.trendMetric;showRegionalManagement();}));
 $('modal-content').querySelectorAll('[data-trend-range]').forEach(b=>b.addEventListener('click',()=>{regionalTrendRange=Number(b.dataset.trendRange);showRegionalManagement();}));
 $('modal-content').querySelectorAll('[data-regional-price]').forEach(b=>b.addEventListener('click',()=>{try{const [region,tier]=b.dataset.regionalPrice.split(':');game=setRegionalPrice(game,Number(region),tier);save();render();showRegionalManagement();toast(`Region ${Number(region)+1} now uses ${tier} pricing`);}catch(e){toast(e.message);}}));
 $('modal-content').querySelectorAll('[data-region-manager]').forEach(b=>b.addEventListener('click',()=>{const [region,action]=b.dataset.regionManager.split(':');const hireManager=action==='hire',run=()=>{try{game=setRegionManager(game,Number(region),hireManager);save();render();showRegionalManagement();if(hireManager)showHireCelebration('Regional manager','🗺️',`Region ${Number(region)+1} leadership · ${money(regionManagerSalary*modes[game.mode].operatingMultiplier)}/mo`);else toast(`Region ${Number(region)+1} manager released.`);}catch(e){toast(e.message);}};if(hireManager)regionalManagementReturnScroll=$('modal-scroll').scrollTop;hireManager?confirmPurchaseFunding('Regional manager onboarding',regionManagerOnboarding,run):run();}));
 $('modal-content').querySelectorAll('[data-region-maintenance]').forEach(b=>b.addEventListener('click',()=>{const [regionText,action]=b.dataset.regionMaintenance.split(':'),region=Number(regionText),deploy=action==='deploy',run=()=>{try{game=setRegionalMaintenanceCrew(game,region,deploy);const monthly=regionalMaintenanceCrewMonthlyCost(game,region);save();render();showRegionalManagement();toast(deploy?`🛡 Region ${region+1} covered · ${money(monthly)}/mo`:`Region ${region+1} crew reassigned · payroll removed`);}catch(e){toast(e.message);}};if(deploy)regionalManagementReturnScroll=$('modal-scroll').scrollTop;deploy?confirmPurchaseFunding('Regional maintenance setup',regionalMaintenanceSetupCost(game,region),run):run();}));
 $('modal-content').querySelectorAll('[data-region-strategy]').forEach(b=>b.addEventListener('click',()=>{try{const [region,strategy]=b.dataset.regionStrategy.split(':');game=setRegionStrategy(game,Number(region),strategy);save();render();showRegionalManagement();toast(`Region ${Number(region)+1}: ${strategies[strategy][0]} strategy`);}catch(e){toast(e.message);}}));
 $('modal-content').querySelectorAll('[data-region-jump]').forEach(b=>b.addEventListener('click',()=>{const target=game.districts[Number(b.dataset.regionJump)*regionSize];if(!target)return;selected=target.id;render();$('modal').classList.add('hidden');document.querySelector('.map-card').scrollIntoView({behavior:'smooth',block:'start'});}));
}
function staffingRoleProfiles(){
 const mult=modes[game.mode].operatingMultiplier,managers=Object.values(game.regionManagers??{}).filter(Boolean).length,agencyFound=(game.mapDiscoveries??[]).includes('staffing-agency');
 const engineerNeed=staffNeeded(game),specialists=Object.keys(specialistRoles);
 const recruiting=game.lateGameRisk?.poachingRecoveryMonths??0,hireCap=game.lateGameRisk?.poachingHireCap??0,hiresUsed=game.lateGameRisk?.poachingHiresThisMonth??0,windowOpen=poachingHiringWindowOpen(game),windowWait=monthsUntilPoachingHiringWindow(game);
 const rows=[{key:'engineers',name:'Network engineers',icon:'👷',count:game.staff,payroll:game.staff*2400*mult,unitSalary:2400*mult,hireCost:3000,impact:recruiting?`Emergency recruiting · ${windowOpen?`${Math.max(0,hireCap-hiresUsed)} of ${hireCap} hires left this window`:`next window in ${windowWait} months`} · ${recruiting} months until restrictions lift`:game.staff<engineerNeed?`${engineerNeed-game.staff} more needed for current coverage`:`${engineerNeed} recommended · builds and network operations`}];
 for(const role of specialists){const info=specialistRoles[role],count=specialistHeadcount(game,role);let impact=info.effect;
  if(role==='marketing')impact=`+${count*5}% subscriber acquisition · ${count}/3 specialists`;
  if(role==='construction')impact=`${Math.min(3,count)} month${Math.min(3,count)===1?'':'s'} faster on new projects`;
  if(role==='technicians')impact=`−${count*8}% emergency and deferred repair bills`;
  if(role==='customerSuccess')impact='Gradual satisfaction recovery across active districts';
  if(role==='recruiter')impact=count?(recruiterUnlocked(game)?'Approval-based engineer hiring proposals when coverage falls short':'Inactive until region 4 goes live'):recruiterUnlocked(game)?'Available at the Staffing Agency':'Unlocks when a fourth region goes live';
  if(role==='infrastructureEngineer'){const ready=infrastructureUpgradeCandidates(game).length;impact=count?(ready?`${ready} aging network${ready===1?'':'s'} ready for an approval-based refresh plan`:'Monitors equipment and proposes refreshes when networks reach 36 months'):infrastructureEngineerUnlocked(game)?'Available at the Staffing Agency':'Unlocks when a third region goes live';}
  rows.push({key:role,name:info.title,icon:info.icon,count,payroll:count*info.monthlySalary*mult,unitSalary:info.monthlySalary*mult,hireCost:info.hireCost,impact});
 }
 rows.push({key:'regional',name:'Regional managers',icon:'🗺️',count:managers,payroll:managers*regionManagerSalary*mult,unitSalary:regionManagerSalary*mult,hireCost:regionManagerOnboarding,impact:managers?'Local acquisition, retention, and satisfaction support':'Assign from Regional Management'});
 const maintenanceRegions=Object.entries(game.regionMaintenanceCrews??{}).filter(([,assigned])=>assigned).map(([region])=>Number(region)),maintenancePayroll=maintenanceRegions.reduce((sum,region)=>sum+regionalMaintenanceCrewMonthlyCost(game,region),0);
 rows.push({key:'maintenance',name:'Regional service crews',icon:'🛡️',count:maintenanceRegions.length,unitLabel:'crew',payroll:maintenancePayroll,unitSalary:null,hireCost:null,setupLabel:'Deploy by region',salaryLabel:'Payroll scales with connected districts',impact:!staffingAgencyUnlocked(game)?'Unlock after establishing service in 3 regions':!agencyFound?'Find the Staffing Agency on the map to assign regional crews':`Assigned regions reduce routine repair risk · up to ${Math.round(regionalMaintenanceProtection*100)}% lower when all active districts are covered`});
 const totalPeople=rows.filter(row=>!row.unitLabel).reduce((n,row)=>n+row.count,0),payroll=rows.reduce((n,row)=>n+row.payroll,0),roleCount=rows.filter(row=>!row.unitLabel).length;
 return {rows,totalPeople,payroll,agencyFound,managers,engineerNeed,roleCount};
}

function discoveryProjectBenefitText(kind,tier='standard'){
 if(kind==='fasterCrews')return tier==='pilot'?'New district builds finish one month sooner. Fiber upgrades keep their current schedule.':'New builds and fiber upgrades finish one month sooner.';
 if(kind==='betterCoverage')return `Subscriber growth is ${tier==='pilot'?'7%':'15%'} faster.`;
 return tier==='pilot'?'+1 satisfaction each month in active districts below 80.':'+1 satisfaction each month across active districts, plus 5% less customer churn.';
}
function discoveryProjectEstimate(kind,tier='standard'){
 const recent=game.history.slice(-12);
 if(kind==='fasterCrews'){
  const opportunities=game.districts.filter(d=>d.status==='unserved'||(d.status==='active'&&d.technology!=='fiber')).length;
  return opportunities?`Up to ${opportunities} future builds or upgrades could finish a month sooner.`:'The next build or fiber upgrade will finish a month sooner.';
 }
 if(kind==='betterCoverage'){
  const adds=recent.reduce((sum,row)=>sum+row.subscriberAdds,0),bonus=Math.round(adds*(tier==='pilot'?.07:.15));
  return adds?`At the last year’s pace, that could mean about ${bonus.toLocaleString()} additional signups over 12 months.`:`${tier==='pilot'?'7%':'15%'} faster subscriber growth as neighborhoods are connected.`;
 }
 const active=game.districts.filter(d=>d.status==='active'||d.status==='upgrading'),eligible=tier==='pilot'?active.filter(d=>d.satisfaction<80).length:active.length;
 const churn=recent.reduce((sum,row)=>sum+row.churn,0),saved=tier==='pilot'?0:Math.round(churn*.05);
 return tier==='pilot'?`Starts with ${eligible} active districts below 80 satisfaction.`:`Supports ${eligible} active districts; based on last year, about ${saved.toLocaleString()} fewer customers may leave over the next 12 months.`;
}
function showDiscoveryCenter(){
 if(!discoveryCenterUnlocked(game))return toast('The Build & Discovery Center opens when region 5 goes live.');
 const active=game.discoveryProject,completed=game.completedDiscoveryProjects??[],project=active?discoveryProjects[active.kind]:null;
 const progress=project?Math.round((discoveryProjectDuration(active.kind,active.tier)-active.monthsRemaining)/discoveryProjectDuration(active.kind,active.tier)*100):0;
 const tiers=Object.entries(discoveryProjectTiers);
 const cards=Object.entries(discoveryProjects).map(([key,item])=>{const done=completed.includes(key),busy=Boolean(active),tierDone=game.discoveryProjectVariants?.[key]??'standard';const choices=tiers.map(([tier,option])=>{const cost=discoveryProjectCost(game,key,tier),months=discoveryProjectDuration(key,tier),remaining=game.cash-cost,disabled=done||busy||!canFundPurchase(cost);return `<button type="button" class="facility-project-option tier-${tier}" data-discovery-project="${key}" data-project-tier="${tier}" ${disabled?'disabled':''}><strong>${option.name}</strong><span>${money(cost)} · ${months} mo</span><small>${remaining>=0?`Cash after: ${money(remaining)}`:`Funding needed: ${money(-remaining)}`}</small><small>${escapeHtml(discoveryProjectEstimate(key,tier))}</small></button>`;}).join('');return `<article class="facility-choice-card discovery-project-card ${done?'complete':''}"><div class="facility-choice-icon">${done?'✅':item.icon}</div><div><strong>${escapeHtml(item.name)}${done?' · Complete':''}</strong><p>${escapeHtml(item.description)}</p><small><b>${done?`Completed as ${discoveryProjectTiers[tierDone].name}`:'Full benefit'}:</b> ${escapeHtml(done?discoveryProjectBenefitText(key,tierDone):item.benefit)}</small></div>${done?'<span class="facility-status">Benefit active</span>':`<div class="facility-project-options">${choices}</div>`}</article>`;}).join('');
 openModal('🔬 Build & Discovery Center',`<div class="facility-intro"><span class="eyebrow">GROW YOUR COMPANY</span><h3>Pick the investment that fits your plan</h3><p>Projects are priced from current cash. Choose a smaller pilot, the full standard project, or pay more to finish sooner. Benefits stay active after completion.</p></div>${project?`<div class="facility-progress-card"><div><strong>${project.icon} ${escapeHtml(project.name)} · ${discoveryProjectTiers[active.tier].name}</strong><span>${active.monthsRemaining} month${active.monthsRemaining===1?'':'s'} remaining</span></div><div class="facility-progress-track"><span style="width:${progress}%"></span></div><small>${escapeHtml(discoveryProjectBenefitText(active.kind,active.tier))} · ${money(active.investment)} invested</small></div>`:''}<div class="facility-choice-grid">${cards}</div>`);
 $('modal-content').querySelectorAll('[data-discovery-project]').forEach(button=>button.addEventListener('click',()=>{const key=button.dataset.discoveryProject,tier=button.dataset.projectTier,cost=discoveryProjectCost(game,key,tier);confirmPurchaseFunding('Discovery Center project',cost,()=>{try{game=startDiscoveryProject(game,key,tier);save();render();const item=discoveryProjects[key],months=discoveryProjectDuration(key,tier),investment=game.discoveryProject.investment;showActionSplash(`${item.icon} Project underway`,`<p><strong>${escapeHtml(item.name)} · ${discoveryProjectTiers[tier].name}</strong> will be ready in ${months} months.</p><p>${escapeHtml(discoveryProjectBenefitText(key,tier))}</p><p>Investment: ${money(investment)} · Cash remaining: ${money(game.cash)}.</p><button id="discovery-center-return" class="secondary-button full" type="button">View project progress</button>`,{icon:item.icon,kicker:'DISCOVERY CENTER'});$('discovery-center-return').addEventListener('click',showDiscoveryCenter);}catch(error){toast(error.message);}});}));
}
function showReadyCrewCenter(){
 if(!readyCrewCenterUnlocked(game))return toast('The Ready Crew Center opens when region 6 goes live.');
 const active=game.readyCrewPlan,mult=modes[game.mode].operatingMultiplier;
 const cards=Object.entries(readyCrewPlans).map(([key,item])=>{const selected=active===key,setup=active?15000:item.setupCost;return `<article class="facility-choice-card ${selected?'complete':''}"><div class="facility-choice-icon">${selected?'🛡️':item.icon}</div><div><strong>${escapeHtml(item.name)}${selected?' · Active':''}</strong><p>${escapeHtml(item.description)}</p><small><b>When trouble hits:</b> ${escapeHtml(item.benefit)}</small></div><div class="facility-choice-footer">${selected?`<span class="facility-status">Active · ${money(item.monthlyCost*mult)}/mo</span>`:`<span>${money(setup)} setup · ${money(item.monthlyCost*mult)}/mo</span><button type="button" data-ready-crew-plan="${key}" ${!canFundPurchase(setup)?'disabled':''}>${active?'Switch plan':'Choose plan'}</button>`}</div></article>`;}).join('');
 openModal('🛟 Ready Crew Center',`<div class="facility-intro"><span class="eyebrow">PREPARE FOR TROUBLE</span><h3>Choose one protection plan</h3><p>The plan costs monthly and softens one kind of major setback. You can switch plans later for $15,000.</p></div>${cards}`);
 $('modal-content').querySelectorAll('[data-ready-crew-plan]').forEach(button=>button.addEventListener('click',()=>{const key=button.dataset.readyCrewPlan,setup=game.readyCrewPlan?15000:readyCrewPlans[key].setupCost;confirmPurchaseFunding('Ready Crew setup',setup,()=>{try{game=setReadyCrewPlan(game,key);save();render();const item=readyCrewPlans[key];showActionSplash(`${item.icon} ${item.name} is ready`,`<p>${escapeHtml(item.benefit)}</p><p>Ongoing cost: ${money(item.monthlyCost*mult)}/month. Your team is prepared for this kind of setback.</p><button id="ready-center-return" class="secondary-button full" type="button">Review protection plans</button>`,{icon:item.icon,kicker:'READY CREW CENTER'});$('ready-center-return').addEventListener('click',showReadyCrewCenter);}catch(error){toast(error.message);}});}));
}
function showCrewCosts(){
 const mult=modes[game.mode].operatingMultiplier,active=game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length,subs=game.districts.reduce((n,d)=>n+d.subscribers,0),state=staffingRoleProfiles(),unlocked=staffingAgencyUnlocked(game),agencyFound=state.agencyFound,bonus=game.payrollPremiumMonths?1500:0,risk=game.lateGameRisk??{},recruiting=Boolean(risk.poachingRecoveryMonths),hireLimit=risk.poachingHireCap??0,hireRemaining=Math.max(0,hireLimit-(risk.poachingHiresThisMonth??0)),windowOpen=poachingHiringWindowOpen(game),windowWait=monthsUntilPoachingHiringWindow(game);
 const engineerPayroll=game.staff*2400*mult;
 const engineerCard=`<article class="staffing-manage-card"><div class="staffing-manage-heading"><span class="staffing-avatar">👷</span><div><strong>Network engineers</strong><small>${game.staff} employed · ${money(engineerPayroll)}/mo · ${game.staff<state.engineerNeed?`${state.engineerNeed-game.staff} needed`: 'coverage ready'}</small></div></div><p>Field engineers cover active districts and customers. ${money(2400*mult)} per engineer monthly; onboarding is $3,000.</p>${recruiting?`<p class="staffing-premium-note">Poaching recovery: ${windowOpen?`${hireRemaining}/${hireLimit} hires available this six-month window`:`next hiring window in ${windowWait} months`} · ${risk.poachingRecoveryMonths} months until restrictions lift.</p>`:''}<div class="staffing-manage-actions"><button type="button" data-staff-engineer="hire" ${!canFundPurchase(3000)||recruiting&&(!windowOpen||!hireRemaining)?'disabled':''}>Hire · $3,000</button><button type="button" data-staff-engineer="release" ${game.staff<=state.engineerNeed||game.bankrupt?'disabled':''}>Release one</button></div></article>`;
 const specialistCards=Object.entries(specialistRoles).map(([role,info])=>{const count=specialistHeadcount(game,role),monthly=count*info.monthlySalary*mult,roleUnlocked=role==='recruiter'?recruiterUnlocked(game):role==='infrastructureEngineer'?infrastructureEngineerUnlocked(game):true,canManage=agencyFound&&(roleUnlocked||count>0),lockMessage=!agencyFound?(unlocked?'Find the agency on the map to recruit.':`Unlocks after you operate in 3 regions · ${activeRegionCount(game)}/3`):role==='recruiter'&&!roleUnlocked?`Recruiter unlocks when region 4 goes live · ${activeRegionCount(game)}/4`:role==='infrastructureEngineer'&&!roleUnlocked?`Infrastructure engineer unlocks when region 3 goes live · ${activeRegionCount(game)}/3`:'Find the agency on the map to recruit.';return `<article class="staffing-manage-card"><div class="staffing-manage-heading"><span class="staffing-avatar">${info.icon}</span><div><strong>${escapeHtml(info.title)}</strong><small>${count}/${info.max} people · team ${money(monthly)}/mo</small></div></div><p>${escapeHtml(info.effect)}. Team limit ${info.max}. Pay ${money(info.monthlySalary*mult)}/person each month.</p>${canManage?`<div class="staffing-manage-actions"><button type="button" data-specialist="${role}:hire" ${!canFundPurchase(info.hireCost)||count>=info.max||game.bankrupt||!roleUnlocked?'disabled':''}>Hire · ${money(info.hireCost)}</button><button type="button" data-specialist="${role}:release" ${count<1||game.bankrupt?'disabled':''}>Release one</button></div>`:`<small class="staffing-lock">${lockMessage}</small>`}</article>`;}).join('');
 const managerPayroll=state.managers*regionManagerSalary*mult,rolePayroll=state.payroll,regularPayroll=rolePayroll+bonus;
 const agencyMessage=unlocked?(agencyFound?'Staffing agency discovered. Recruit or release specialists at any time.':`The agency marker is in ${escapeHtml(mapFindLocationLabel('staffing-agency'))}. Explore that district to open specialist hiring.`):`Build an active service presence in 3 regions to unlock the hidden staffing agency. Current coverage: ${activeRegionCount(game)}/3 regions.`;
 openModal('👥 Team & Talent',`<div class="acquisition-overview"><span class="eyebrow">WORKFORCE OVERVIEW</span><h3>${state.totalPeople} team member${state.totalPeople===1?'':'s'} · ${money(regularPayroll)}/mo payroll</h3><p>${active} active districts · ${subs.toLocaleString('en-US')} customers · ${state.engineerNeed} engineer${state.engineerNeed===1?'':'s'} recommended</p></div><div class="staffing-manage-grid">${engineerCard}${specialistCards}<article class="staffing-manage-card"><div class="staffing-manage-heading"><span class="staffing-avatar">🗺️</span><div><strong>Regional managers</strong><small>${state.managers} assigned · ${money(managerPayroll)}/mo</small></div></div><p>Local acquisition, churn reduction, and satisfaction support. Each manager costs ${money(regionManagerSalary*mult)}/mo plus ${money(regionManagerOnboarding)} onboarding.</p><button id="crew-regions-direct" type="button" class="secondary-button full">Manage regional managers ↗</button></article></div><div class="staffing-agency-callout">${agencyMessage}</div>${bonus?`<p class="staffing-premium-note">Temporary labor retention premium: ${money(bonus)}/mo for ${game.payrollPremiumMonths} more month${game.payrollPremiumMonths===1?'':'s'}.</p>`:''}${risk.retentionPremiumMonths?`<p class="staffing-premium-note">Poaching counteroffer premium: ${money(risk.retentionPremiumMonthly)}/mo for ${risk.retentionPremiumMonths} more months.</p>`:''}`);
 $('modal').classList.add('staffing-modal');
 $('modal-content').querySelectorAll('[data-staff-engineer]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.staffEngineer,run=()=>{try{game=action==='hire'?hire(game):releaseFieldEngineer(game);save();render();showCrewCosts();if(action==='hire')showHireCelebration('Network engineer','👷',`Network coverage · ${money(2400*modes[game.mode].operatingMultiplier)}/mo`);else toast('Engineer released. Payroll updated.');}catch(e){toast(e.message);}};action==='hire'?confirmPurchaseFunding('Engineer onboarding',3000,run):run();}));
 $('modal-content').querySelectorAll('[data-specialist]').forEach(button=>button.addEventListener('click',()=>{const [role,action]=button.dataset.specialist.split(':'),info=specialistRoles[role],run=()=>{try{game=action==='hire'?hireSpecialist(game,role):releaseSpecialist(game,role);save();render();showCrewCosts();if(action==='hire')showHireCelebration(info.title,info.icon,`${money(info.hireCost)} onboarding · ${money(info.monthlySalary*modes[game.mode].operatingMultiplier)}/mo · ${info.effect}`);else toast(`${info.title} team updated.`);}catch(e){toast(e.message);}};action==='hire'?confirmPurchaseFunding(`${info.title} onboarding`,info.hireCost,run):run();}));
 $('crew-regions-direct').addEventListener('click',()=>showRegionalManagement());
}
function presentPendingRecruitmentOffer(){
 const offer=game?.pendingRecruitmentOffer;if(!offer||!game||game.pendingDecision||specialistHeadcount(game,'recruiter')<1)return false;
 const needed=staffNeeded(game),shortfall=Math.max(0,needed-game.staff),count=Math.min(offer.count,shortfall),mult=modes[game.mode].operatingMultiplier;
 if(!count){game.pendingRecruitmentOffer=null;save();render();return false;}
 const onboarding=count*3000,payroll=count*2400*mult,recovery=game.lateGameRisk?.poachingRecoveryMonths??0,windowOpen=poachingHiringWindowOpen(game),partialStart=count>1?Math.max(1,Math.floor(count/2)):0;
 const partialPanel=count>1?`<div class="recruiter-partial-panel"><label for="recruiter-partial-count">Or choose a smaller number</label><div class="recruiter-partial-row"><input id="recruiter-partial-count" type="number" min="1" max="${count-1}" step="1" value="${partialStart}" inputmode="numeric" aria-describedby="recruiter-partial-summary"><div id="recruiter-partial-summary" aria-live="polite"></div></div></div>`:'';
 openModal('🧑‍💼 Recruiter recommendation',`<div class="recruiter-offer-hero"><span class="recruiter-offer-avatar" aria-hidden="true">👩‍💼</span><div class="recruiter-need-copy"><span class="eyebrow">YOUR RECRUITER</span><h3>I found ${shortfall} engineer${shortfall===1?'':'s'} needed for coverage</h3><p>I can bring up to <strong>${count}</strong> candidates to your team now. You currently have ${game.staff} of ${needed} recommended engineers.</p></div><div class="recruiter-need-badge" aria-label="${shortfall} engineers needed"><strong>+${shortfall}</strong><small>needed</small></div></div><div class="recruiter-offer-metrics"><div><small>HIRE ALL · ONBOARDING</small><strong>${money(onboarding)}</strong></div><div><small>HIRE ALL · MONTHLY PAYROLL</small><strong>+${money(payroll)}/mo</strong></div><div><small>COVERAGE AFTER HIRE ALL</small><strong>${Math.min(needed,game.staff+count)} / ${needed}</strong></div></div>${partialPanel}${recovery?`<p class="recruiter-window-note">Emergency hiring window is open · ${Math.max(0,(game.lateGameRisk?.poachingHireCap??0)-(game.lateGameRisk?.poachingHiresThisMonth??0))} of ${game.lateGameRisk?.poachingHireCap??0} hires available this six-month window · ${recovery} months until restrictions lift.</p>`:'<p class="recruiter-cadence-note">Choose how many to hire. I’ll check back at least six game months later; after a decline, I’ll wait until the staffing need grows before asking again.</p>'}`);
 $('modal').classList.add('recruiter-offer-modal');$('modal-close').disabled=true;$('modal-close').title='Choose a hiring amount or decline to continue';
 const choices=$('modal-choices');choices.classList.remove('hidden');choices.setAttribute('role','group');choices.setAttribute('aria-label','Choose recruiter hiring amount');choices.innerHTML=`<button id="recruiter-approve" class="decision-button positive-choice" type="button"><strong>✓ Hire all ${count}</strong><small>${money(onboarding)} onboarding · +${money(payroll)}/mo</small></button>${count>1?'<button id="recruiter-partial" class="decision-button partial-choice" type="button"><strong>Hire selected amount</strong><small>Use the number selected above</small></button>':''}<button id="recruiter-decline" class="decision-button negative-choice" type="button"><strong>× Decline this proposal</strong><small>Keep the current team and accept the coverage gap</small></button>`;
 const partialInput=$('recruiter-partial-count'),partialSummary=$('recruiter-partial-summary');
 const selectedCount=()=>Math.max(1,Math.min(count-1,Math.floor(Number(partialInput?.value)||1)));
 const updatePartialSummary=()=>{if(!partialInput||!partialSummary)return;const selected=selectedCount(),charge=selected*3000,addedPayroll=selected*2400*mult,covers=Math.min(needed,game.staff+selected);partialInput.value=String(selected);partialSummary.innerHTML=`<strong>${selected} engineer${selected===1?'':'s'}</strong><span>${money(charge)} onboarding · +${money(addedPayroll)}/mo · coverage ${covers}/${needed}</span>`;};
 partialInput?.addEventListener('input',updatePartialSummary);updatePartialSummary();
 const finishHire=(requested,fundingReady=false)=>{const onboarding=requested*3000;if(!fundingReady){confirmPurchaseFunding('Recruiter onboarding',onboarding,()=>finishHire(requested,true),{description:`Hire ${requested} network engineer${requested===1?'':'s'} · ${money(requested*2400*mult)}/mo ongoing payroll`});return;}try{const result=resolveRecruitmentOffer(game,true,requested);game=result.state;render();save();showActionSplash('🎉 Hired!',`<div class="recruiter-hire-result"><span class="recruiter-result-avatar" aria-hidden="true">👷</span><strong>+${result.hired}</strong><span>NETWORK ENGINEER${result.hired===1?'':'S'} HIRED</span></div><p>Your recruiter brought ${result.hired} engineer${result.hired===1?'':'s'} onto the team. ${money(result.hired*3000)} onboarding was paid, and monthly payroll increased by ${money(result.hired*2400*mult)}.</p><p>Engineering coverage is now ${game.staff} of ${staffNeeded(game)} recommended.</p>`,{icon:'👷',kicker:result.hired===count?'NETWORK COVERAGE RESTORED':'TEAM BOOST'});$('modal').classList.add('recruiter-hire-splash');}catch(e){toast(e.message);}};
 $('recruiter-approve').addEventListener('click',()=>finishHire(count));
 $('recruiter-partial')?.addEventListener('click',()=>finishHire(selectedCount()));
 $('recruiter-decline').addEventListener('click',()=>{try{const result=resolveRecruitmentOffer(game,false);game=result.state;render();save();const need=staffNeeded(game),gap=Math.max(0,need-game.staff);showActionSplash('📉 Staffing gap remains',`<div class="recruiter-decline-hero"><span class="recruiter-result-avatar" aria-hidden="true">👷</span><strong>${gap} engineer${gap===1?'':'s'} below recommended coverage</strong></div><p>While the team remains understaffed, each month applies these network-wide effects:</p>${decisionImpactGrid([['New customer growth','−55%','Subscriber acquisition is reduced while coverage is short','down'],['Customer churn','2×','Understaffing doubles monthly churn','down'],['District satisfaction','−3 modifier','Each month below recommended engineering coverage','down']])}<p>Your recruiter will stay quiet until your recommended staffing need grows, and will wait at least six game months before returning.</p>`,{icon:'👷',kicker:'IMPACT OF DECLINING'});$('modal').classList.add('recruiter-decline-splash');}catch(e){toast(e.message);}});
 return true;
}
function presentPendingInfrastructureUpgradeOffer(){
 const offer=game?.pendingInfrastructureUpgradeOffer;if(!offer||!game||game.pendingDecision||game.pendingRecruitmentOffer||specialistHeadcount(game,'infrastructureEngineer')<1)return false;
 const ids=infrastructureUpgradeCandidates(game).filter(id=>offer.districtIds.includes(id));
 if(!ids.length){game.pendingInfrastructureUpgradeOffer=null;save();render();return false;}
 const costs=ids.map(id=>networkRefreshCost(game,id)),allCost=costs.reduce((sum,cost)=>sum+cost,0),mult=modes[game.mode].operatingMultiplier,initial=ids.length>1?Math.max(1,Math.ceil(ids.length/2)):1,otherAging=infrastructureUpgradeCandidates(game).length-ids.length;
 const rows=ids.map((id,i)=>`<div class="infra-offer-row"><span><strong>${escapeHtml(byId(id).name)}</strong><small>${districtNetworkCondition(game.districts.find(d=>d.id===id))}% health · ${game.districts.find(d=>d.id===id).assetAgeMonths??0} months old</small></span><b>${money(costs[i])}</b></div>`).join('');
 openModal('🛠 Infrastructure upgrade plan',`<div class="infra-offer-hero"><span class="infra-offer-avatar" aria-hidden="true">👩‍🔧</span><div><span class="eyebrow">YOUR INFRASTRUCTURE ENGINEER</span><h3>I spotted ${ids.length} network${ids.length===1?'':'s'} ready for a refresh</h3><p>I can help restore network health and lower upkeep. The oldest, weakest networks are listed first.</p></div><div class="infra-offer-count"><strong>${ids.length}</strong><small>ready</small></div></div><div class="infra-offer-summary"><div><small>REFRESH ALL · ONE-TIME COST</small><strong>${money(allCost)}</strong></div><div><small>INFRASTRUCTURE ENGINEER PAY</small><strong>${money(specialistRoles.infrastructureEngineer.monthlySalary*mult)}/mo</strong></div></div><div class="infra-offer-list">${rows}</div>${otherAging>0?`<p class="infra-offer-note">${otherAging} additional aging network${otherAging===1?' is':'s are'} waiting for enough cash to refresh.</p>`:''}${ids.length>1?`<div class="infra-partial-panel"><label for="infra-refresh-count">Or refresh a portion</label><div class="infra-partial-row"><input id="infra-refresh-count" type="number" min="1" max="${ids.length-1}" value="${initial}" inputmode="numeric" aria-describedby="infra-refresh-summary"><div id="infra-refresh-summary" aria-live="polite"></div></div><small>I’ll start with the highest-priority networks.</small></div>`:'<p class="infra-offer-note">Approve this refresh or defer it. I’ll check again in at least six game months.</p>'}`);
 $('modal').classList.add('infrastructure-offer-modal');$('modal-close').disabled=true;$('modal-close').title='Choose an upgrade amount or defer the proposal';
 const choices=$('modal-choices');choices.classList.remove('hidden');choices.setAttribute('role','group');choices.setAttribute('aria-label','Choose infrastructure refresh amount');
 choices.innerHTML=`<button id="infra-refresh-all" class="decision-button positive-choice" type="button" ${!canFundPurchase(allCost)?'disabled':''}><strong>✓ Refresh all ${ids.length}</strong><small>${money(allCost)} one-time refresh cost</small></button>${ids.length>1?'<button id="infra-refresh-selected" class="decision-button partial-choice" type="button"><strong>Refresh selected amount</strong><small>Review the total above before approving</small></button>':''}<button id="infra-refresh-decline" class="decision-button negative-choice" type="button"><strong>× Not now</strong><small>Wait for more networks to need refresh before another proposal</small></button>`;
 const input=$('infra-refresh-count'),summary=$('infra-refresh-summary'),selectedCount=()=>Math.max(1,Math.min(ids.length-1,Math.floor(Number(input?.value)||1)));
 const updateSummary=()=>{if(!input||!summary)return;const count=selectedCount(),cost=costs.slice(0,count).reduce((sum,value)=>sum+value,0);input.value=String(count);summary.innerHTML=`<strong>${count} network${count===1?'':'s'}</strong><span>${money(cost)} one-time${cost>game.cash?' · above available cash':''}</span>`;$('infra-refresh-selected').disabled=!canFundPurchase(cost);};
 input?.addEventListener('input',updateSummary);updateSummary();
 const approve=(chosen)=>{const cost=chosen.reduce((sum,id)=>sum+networkRefreshCost(game,id),0);confirmPurchaseFunding('Infrastructure refresh',cost,()=>{try{const result=resolveInfrastructureUpgradeOffer(game,chosen);game=result.state;save();render();const names=result.upgraded.map(id=>byId(id).name);showActionSplash('✨ Networks refreshed',`<div class="infra-refresh-result"><span aria-hidden="true">📡</span><strong>${result.upgraded.length}</strong><small>NETWORK${result.upgraded.length===1?'':'S'} RESTORED</small></div><p>${escapeHtml(names.join(', '))} ${names.length===1?'is':'are'} back in top condition.</p><div class="refresh-result"><span>ONE-TIME INVESTMENT</span><strong>−${money(result.cost)}</strong><small>Refresh costs are paid now; upkeep returns to the fresh-network rate.</small></div>`,{icon:'🛠️',kicker:'INFRASTRUCTURE UPGRADE'});}catch(error){toast(error.message);}});};
 $('infra-refresh-all').addEventListener('click',()=>approve(ids));$('infra-refresh-selected')?.addEventListener('click',()=>approve(ids.slice(0,selectedCount())));
 $('infra-refresh-decline').addEventListener('click',()=>{try{const result=resolveInfrastructureUpgradeOffer(game,null);game=result.state;save();render();showActionSplash('🕰️ Upgrade plan deferred',`<div class="infra-refresh-result"><span aria-hidden="true">🛠️</span><strong>${ids.length}</strong><small>NETWORK${ids.length===1?'':'S'} STILL AGING</small></div><p>No upgrade cost was charged. The engineer will wait at least six game months and until additional networks are ready before suggesting the same plan again.</p>`,{icon:'🛠️',kicker:'NO COST TODAY'});}catch(error){toast(error.message);}});
 return true;
}
function clearArcadeTimer(){if(arcadeClock!==null)clearInterval(arcadeClock);arcadeClock=null;}
function arcadeEnd(kind,won,summary,prize=0){clearArcadeTimer();arcadeOnExit=false;try{game=finishArcadeAttempt(game,kind,won,prize);save();render();openModal(won?'🏆 Arcade victory!':'⏱ Challenge ended',`<div class="event-outcome">${arcadeGames[kind][0]}</div><p>${escapeHtml(summary)}</p><p>${won?`Reward: <strong>${arcadeGames[kind][3]}</strong>.`:'No reward this attempt.'} Play again after 24 game months.</p>`);}catch(e){toast(e.message);}}
function startArcadeTimer(kind,seconds){arcadeDeadline=Date.now()+seconds*1000;arcadeOnExit=true;const update=()=>{if(!game?.arcadeActive||game.arcadeActive.kind!==kind){clearArcadeTimer();return;}const remaining=Math.max(0,Math.ceil((arcadeDeadline-Date.now())/1000));const el=$('arcade-countdown');if(el){el.textContent=`⏱ ${remaining}s remaining`;el.classList.toggle('urgent',remaining<=10);}if(!remaining)arcadeEnd(kind,false,'The countdown expired before you completed the challenge.');};update();arcadeClock=setInterval(update,150);}
function launchArcade(kind){if(!arcadeEligible(game,kind))return toast(arcadeStatus(kind));try{clearArcadeTimer();game=startArcadeAttempt(game,kind);save();render();if(kind==='circuit')playPipes();else if(kind==='strategy')playMatch();else playDice();}catch(e){toast(e.message);}}
function arcadeHeading(name,tier){return `<div class="arcade-round-head"><b>${name} · TIER ${tier}</b><strong id="arcade-countdown" role="timer">⏱</strong></div>`;}
function playPipes(){const tier=game.arcadeActive.tier,size=[4,5,6][Math.floor(Math.random()*3)],count=size*size,target=count-1,dirs=['N','E','S','W'],step={N:-size,E:1,S:size,W:-1},opposite={N:'S',E:'W',S:'N',W:'E'},rotate=tile=>tile.map(direction=>dirs[(dirs.indexOf(direction)+1)%4]);
 // Generate from fresh entropy and avoid recently displayed boards for this company.
 const history=Array.isArray(game.pipeWorksPuzzleHistory)?game.pipeWorksPuzzleHistory:[],puzzle=generatePipePuzzle(size,freshPipePuzzleSeed(),history),tiles=puzzle.tiles;
 game.pipeWorksPuzzleHistory=[...history,puzzle.signature];save();let moves=0;
 openModal('🔌 Pipe Works',`${arcadeHeading('PIPE WORKS',tier)}<p>Rotate pipes to connect HQ to the customer. Grid size changes each round: 4×4, 5×5, or 6×6. Finish before the timer runs out.</p><div id="circuit-grid" class="circuit-grid" style="grid-template-columns:repeat(${size},minmax(0,1fr))"></div><p id="circuit-status" role="status"></p>`);
 const draw=()=>{const visited=new Set([0]),queue=[0];while(queue.length){const i=queue.shift();for(const d of tiles[i]){const j=i+step[d];if(j<0||j>=count||d==='E'&&i%size===size-1||d==='W'&&i%size===0)continue;if(tiles[j].includes(opposite[d])&&!visited.has(j)){visited.add(j);queue.push(j);}}}if(visited.has(target)){arcadeEnd('circuit',true,`Network connected in ${moves} rotations. The engineering team earned a construction boost!`);return;}
 const grid=$('circuit-grid');if(!grid)return;grid.innerHTML=tiles.map((a,i)=>`<button type="button" class="circuit-tile ${visited.has(i)?'lit':''}" data-tile="${i}" aria-label="Rotate pipe ${i+1}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="9" fill="currentColor"/>${a.map(d=>`<path d="M50 50 L${{N:'50 7',E:'93 50',S:'50 93',W:'7 50'}[d]}" stroke="currentColor" stroke-width="16" stroke-linecap="round"/>`).join('')}</svg>${i===0?'🏢':i===target?'🏠':''}</button>`).join('');$('circuit-status').textContent=`${moves} rotations · ${visited.size}/${count} connected`;
 grid.querySelectorAll('[data-tile]').forEach(b=>b.addEventListener('click',()=>{tiles[+b.dataset.tile]=rotate(tiles[+b.dataset.tile]);moves++;draw();}));};draw();startArcadeTimer('circuit',tier===1?80:tier===2?70:tier===3?85:70);
}
function playMatch(){const tier=game.arcadeActive.tier,pairs=3+tier*2,symbols=['📡','🔌','🌐','🛰️','📶','🏢','🔧','⚡','🌲','💡','🗼'],cards=symbols.slice(0,pairs).flatMap(x=>[x,x]);for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}let open=[],matched=new Set(),busy=false;
 openModal('🃏 Signal Match',`${arcadeHeading('SIGNAL MATCH',tier)}<p>Reveal matching network icons. Match all ${pairs} pairs before the clock expires. Higher tiers add more cards and less time.</p><div id="match-grid" class="match-grid"></div><p id="match-status" role="status"></p>`);
 const draw=()=>{const grid=$('match-grid');if(!grid)return;grid.innerHTML=cards.map((icon,i)=>`<button class="match-tile ${matched.has(i)?'matched':open.includes(i)?'shown':''}" data-match="${i}" ${matched.has(i)?'disabled':''} aria-label="${matched.has(i)||open.includes(i)?icon:'Hidden network card'}">${matched.has(i)||open.includes(i)?icon:'?'}</button>`).join('');$('match-status').textContent=`${matched.size/2} / ${pairs} pairs found`;grid.querySelectorAll('[data-match]').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.match;if(busy||open.includes(i)||matched.has(i))return;open.push(i);draw();if(open.length===2){if(cards[open[0]]===cards[open[1]]){open.forEach(x=>matched.add(x));open=[];if(matched.size===cards.length){arcadeEnd('strategy',true,`Matched every pair! Earned marketing momentum and reputation.`);return;}draw();}else{busy=true;setTimeout(()=>{if(game?.arcadeActive?.kind!=='strategy')return;open=[];busy=false;draw();},tier>=3?1000:800);}}}));};draw();startArcadeTimer('strategy',tier===1?65:tier===2?60:tier===3?55:50);
}
function playDice(){
 const tier=game.arcadeActive.tier;
 // Every round has at least one payout; only the top tier adds a fourth, empty vault.
 const deck=tier===1?[0,4000,10000]:tier===2?(Math.random()<.5?[0,4000,10000]:[0,0,10000]):tier===3?[0,0,10000]:[0,0,0,10000];
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 const odds=[67,50,33,25][tier-1],vaultLabels=['A','B','C','D'].slice(0,deck.length);let chosen=false;
 const offerHtml=vaultLabels.map((label,index)=>`<button type="button" data-vault="${index}" aria-label="Hidden offer ${label}" disabled>📦<small>Offer ${label}</small></button>`).join('');
 openModal('📦 Investor’s Gamble',`${arcadeHeading('INVESTOR’S GAMBLE',tier)}<p>Watch the ${deck.length} vaults shuffle, then choose one before the timer runs out. Your <strong>$2,000 entry fee</strong> has already been deducted.</p><div class="sealed-offers offer-count-${deck.length} shuffling" role="group" aria-label="Investment offers shuffling">${offerHtml}</div><p id="chance-reveal-status" class="chance-reveal-status" role="status" aria-live="polite">Watch closely. The offers are moving…</p><p class="arcade-odds">Tier ${tier} · Approx. ${odds}% chance of payout · At least one vault has a payout.</p>`);
 const offerGrid=$('modal-content').querySelector('.sealed-offers'),offers=[...offerGrid.querySelectorAll('[data-vault]')],status=$('chance-reveal-status');offers.forEach((offer,index)=>offer.style.gridColumn=String(index+1));
 // Shuffle only the positions of the sealed vaults. Their already-randomized prizes stay fixed.
 arcadeOnExit=true;
 const shuffleMoves=()=>{let moves,attempts=0;const pairs=[];for(let a=0;a<offers.length;a++)for(let b=a+1;b<offers.length;b++)pairs.push([a,b]);do{const order=offers.map((_,i)=>i);moves=[];let last='';for(let step=0;step<6;step++){const choices=pairs.filter(([a,b])=>`${a}${b}`!==last),pair=choices[Math.floor(Math.random()*choices.length)];last=`${pair[0]}${pair[1]}`;moves.push(pair);const t=order[pair[0]];order[pair[0]]=order[pair[1]];order[pair[1]]=t;}attempts++;if(order.some((vault,slot)=>vault!==slot))return moves;}while(attempts<20);return offers.length===3?[[0,1],[1,2],[0,1],[0,2],[1,2],[0,1]]:[[0,1],[1,2],[2,3],[0,1],[0,2],[1,3]];};
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),shuffleDuration=shouldReduceMotion()?0:820;
 const animateShuffle=async()=>{const order=offers.map((_,i)=>i),moves=shuffleMoves();for(const [slotA,slotB] of moves){if(game?.arcadeActive?.kind!=='chance'||!status.isConnected)return;const vaultA=order[slotA],vaultB=order[slotB],a=offers.find(x=>Number(x.dataset.vault)===vaultA),b=offers.find(x=>Number(x.dataset.vault)===vaultB);if(!a||!b)return;const delta=b.getBoundingClientRect().left-a.getBoundingClientRect().left;a.style.transition=`transform ${shuffleDuration}ms cubic-bezier(.2,.75,.25,1)`;b.style.transition=`transform ${shuffleDuration}ms cubic-bezier(.2,.75,.25,1)`;a.style.transform=`translateX(${delta}px)`;b.style.transform=`translateX(${-delta}px)`;await pause(shuffleDuration+30);if(game?.arcadeActive?.kind!=='chance'||!status.isConnected)return;a.style.transition='none';b.style.transition='none';a.style.gridColumn=String(slotB+1);b.style.gridColumn=String(slotA+1);a.style.transform='translateX(0)';b.style.transform='translateX(0)';order[slotA]=vaultB;order[slotB]=vaultA;void offerGrid.offsetWidth;requestAnimationFrame(()=>{a.style.transition='';b.style.transition='';});}if(game?.arcadeActive?.kind!=='chance'||!status.isConnected)return;offerGrid.classList.remove('shuffling');offerGrid.setAttribute('aria-label','Choose an investment offer');offers.forEach(x=>{x.disabled=false;x.removeAttribute('aria-label');});status.textContent='The vaults have stopped. Choose one offer to lock in your selection.';startArcadeTimer('chance',tier===1?20:15);};
 setTimeout(animateShuffle,250);
 offers.forEach(b=>b.addEventListener('click',()=>{
  if(chosen||game?.arcadeActive?.kind!=='chance'||b.disabled)return;chosen=true;clearArcadeTimer();
  const selectedIndex=Number(b.dataset.vault),selectedPrize=deck[selectedIndex],unselected=offers.map(x=>Number(x.dataset.vault)).filter(i=>i!==selectedIndex);
  offers.forEach(x=>x.disabled=true);b.classList.add('selected');
  status.textContent='Offer locked. The other vaults are being checked first…';
  const revealOffer=(index,final=false)=>{const offer=offers.find(x=>Number(x.dataset.vault)===index),amount=deck[index];if(!offer)return;offer.classList.add('revealed',final?'selected-reveal':'decoy-reveal');offer.innerHTML=`${amount?'💰':'📭'}<small>${amount?money(amount):'Empty offer'}</small>`;};
  const revealSteps=unselected.map((index,i)=>({index,wait:unselected.length===3?1100:1250,label:`${['First','Second','Last'][i]} other offer: ${deck[index]?money(deck[index])+' gross':'empty'}.${i<unselected.length-1?' Your selection is still sealed.':' Opening your selection next…'}`}));revealSteps.push({index:selectedIndex,wait:850,label:'Your offer is turning over…'});
  let stepIndex=0;
  const revealNext=()=>{if(game?.arcadeActive?.kind!=='chance'||!status.isConnected)return;if(stepIndex>=revealSteps.length){arcadeEnd('chance',selectedPrize>0,selectedPrize?`Offer ${vaultLabels[selectedIndex]} paid ${money(selectedPrize)} gross, a net gain of ${money(selectedPrize-2000)} after the entry fee.`:'Your selected offer was empty. The $2,000 entry fee was lost.',selectedPrize);return;}const step=revealSteps[stepIndex++];status.textContent=step.label;revealOffer(step.index,step.index===selectedIndex);setTimeout(revealNext,step.wait);};
  setTimeout(revealNext,900);
 }));
}
const greenfieldTargetNames={'🏗️':'construction crane','🏢':'office tower','🌳':'tree','📡':'satellite dish','⚡':'power bolt','🛠️':'tool kit','🧰':'tool box','🪜':'ladder','🪧':'survey sign','🚧':'road barrier','🦺':'safety vest','🔦':'flashlight','📋':'clipboard','🪛':'screwdriver','🚜':'tractor','🛻':'utility truck','🗺️':'map','🔩':'bolt','🧤':'work glove','🪣':'bucket','🪵':'lumber','📦':'supply crate','🧯':'fire extinguisher','🪚':'hand saw','🔧':'wrench','🪙':'coin'};
const greenfieldLetters='ABCDEFGHIJ';
function formatGreenfieldTime(milliseconds){const seconds=Math.round(milliseconds/1000);return`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
function greenfieldHeader(name,description,limit){const oneStar=limit/1000,twoStar=Math.round(limit*2/3000),threeStar=Math.round(limit/3000);return `<div class="greenfield-round-head"><div><span class="eyebrow">TERRITORY BID · ${escapeHtml(name.toUpperCase())}</span><strong>${escapeHtml(description)}</strong></div><b id="greenfield-clock" role="timer" aria-live="off">${formatGreenfieldTime(limit)}</b></div><p class="greenfield-star-guide">${formatGreenfieldTime(limit)} limit · 1★ within ${oneStar}s, 2★ within ${twoStar}s, or 3★ within ${threeStar}s, with a strong score. Time gradually tightens as you gain bid experience.</p>`;}
function startGreenfieldBid(){
 if(!game||game.bankrupt||game.expansion>=20)return;
 const cooldown=Math.max(0,(game.greenfieldRetryMonth??0)-game.month);if(cooldown){toast(`The next territory bid opens in ${cooldown} game month${cooldown===1?'':'s'}.`);return;}
 const maxCost=greenfieldBidCost(game.expansion,6);if(!canFundPurchase(maxCost)){toast(`Territory bidding needs a path to ${money(maxCost)} for the largest possible award.`);return;}
 if(!actionQueueReturnContext)actionQueueReturnContext=captureActionQueueContext('expansion');
 try{const round=createGreenfieldRound(game),limit=greenfieldTimeLimit(round.attempt);save();greenfieldRun={...round,startedAt:Date.now(),limit,moveCount:0,missCount:0,selected:null,score:0,guesses:new Set(),hits:new Set(),found:new Set(),searched:new Set()};playGreenfieldRound();}
 catch(error){toast(error.message||'Could not start the territory bid.');restoreActionQueueContext();}
}
function startGreenfieldClock(){clearInterval(greenfieldTimer);const tick=()=>{if(!greenfieldRun)return;const remaining=Math.max(0,greenfieldRun.limit-(Date.now()-greenfieldRun.startedAt)),clock=$('greenfield-clock');if(clock){const seconds=Math.ceil(remaining/1000);clock.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;clock.classList.toggle('urgent',remaining<=30000);}if(remaining<=0)finishGreenfieldRound(false);};tick();if(greenfieldRun)greenfieldTimer=setInterval(tick,250);}
function finishGreenfieldRound(completed,quality={}){
 const run=greenfieldRun;if(!run)return;clearInterval(greenfieldTimer);greenfieldTimer=null;const elapsed=Date.now()-run.startedAt,stars=completed?greenfieldStars(run.kind,elapsed,quality,run.limit):0,districts=stars*2,cost=districts?greenfieldBidCost(game.expansion,districts):0;
 greenfieldRun=null;greenfieldPendingAward=stars?{stars,districts,cost,kind:run.kind}:null;if(!stars)game.greenfieldRetryMonth=game.month+12;save();render();
 const info=greenfieldGameInfo[run.kind],starRow=`<div class="greenfield-stars" role="img" aria-label="${stars} of 3 stars earned">${Array.from({length:3},(_,i)=>`<span class="${i<stars?'earned':''}" style="--star-index:${i}">★</span>`).join('')}</div>`,body=stars?`${starRow}<p class="greenfield-result-label">${stars} of 3 stars earned</p><div class="greenfield-award"><strong>${districts} new districts</strong><span>Bid award cost: ${money(cost)} · ${money(Math.round(cost/districts))} per district</span></div><p>Your bid secured this territory package. Confirm to add the districts to your map and pay the award cost.</p><button id="greenfield-accept" class="primary-button full" type="button">Accept ${districts}-district award · ${money(cost)}</button><p class="greenfield-note">You have ${money(game.cash)} available. The top possible award required ${money(greenfieldBidCost(game.expansion,6))} before entering the bid.</p>`:`${starRow}<p class="greenfield-result-label">0 of 3 stars · No districts won</p><p>${completed?'The bid quality or completion speed did not meet the minimum threshold. No award was secured, and no expansion cost was charged.':`The ${formatGreenfieldTime(run.limit)} bid window expired. No award was secured, and no expansion cost was charged.`}</p><p class="greenfield-note">New territory bids unlock again in 12 game months, after Month ${game.greenfieldRetryMonth}.</p>`;
 openModal(stars?'🏆 Territory bid secured':'📄 Bid round ended',`<div class="greenfield-outcome"><span class="greenfield-outcome-icon">${info.icon}</span><span class="eyebrow">${escapeHtml(info.name.toUpperCase())}</span>${body}</div>`);
 if(stars)$('greenfield-accept').addEventListener('click',showGreenfieldFunding);
}
function showGreenfieldFunding(){
 const award=greenfieldPendingAward;if(!award||!game)return;
 const canBorrow=activeLoanCount(game)<3,maxBorrow=canBorrow?Math.min(award.cost,Math.floor(award.cost*.8/1000)*1000):0;
 openModal('🏞️ Claim new territory',`<p>${award.districts} districts · ${money(award.cost)}</p>${opportunityFundingMarkup(award.cost,'territory',Math.min(Math.floor(award.cost*.3/1000)*1000,award.cost))}<button id="territory-accept" class="primary-button full" ${award.cost>game.cash+maxBorrow?'disabled':''}>Claim territory</button><button id="territory-cancel" class="secondary-button full" style="margin-top:8px">Back</button>`);
 bindOpportunityFunding('territory');$('territory-accept').addEventListener('click',()=>acceptGreenfieldAward(opportunityLoanAmount('territory')));$('territory-cancel').addEventListener('click',()=>{openModal('🏆 Territory bid secured',`<p>${award.districts} new districts · ${money(award.cost)}</p><button id="greenfield-accept" class="primary-button full">Review payment</button>`);$('greenfield-accept').addEventListener('click',showGreenfieldFunding);});
}
function acceptGreenfieldAward(borrowed=0){
 const award=greenfieldPendingAward;if(!award||!game)return;
 try{const priorCount=game.districts.length;game=expandFrontier(game,award.districts,borrowed);pendingMapFindHighlight=assignExpansionMapFind(game,game.districts.slice(priorCount).map(d=>d.id));greenfieldPendingAward=null;selected=game.frontierTemplates.at(-award.districts).id;if(actionQueueReturnContext)actionQueueReturnContext.selected=selected;save();render();openModal('⛰ Territory award accepted',`<div class="greenfield-outcome"><span class="greenfield-outcome-icon">🏞️</span><span class="eyebrow">BID AWARDED</span><p>Your company won <strong>${award.districts} new districts</strong>. Cash ${money(-(award.cost-borrowed))} · loan ${money(borrowed)} · payment ${money(opportunityMonthlyPayment(borrowed))}/mo.</p><p>A new hidden discovery appeared in the new territory. Close this message to see its marker pulse on the map.</p></div>`);}
 catch(error){toast(error.message||'Could not accept the greenfield award.');}
}
function playGreenfieldRound(){
 const run=greenfieldRun,info=greenfieldGameInfo[run.kind];
 if(run.kind==='match3')playGreenfieldMatch3(run,info);
 else if(run.kind==='battleship')playGreenfieldBattleship(run,info);
 else playGreenfieldHidden(run,info);
 startGreenfieldClock();
}
function playGreenfieldMatch3(run,info){
 const p=run.puzzle,icons=greenfieldPuzzleIcons.matchTokens;
 openModal(`${info.icon} ${info.name}`,`${greenfieldHeader(info.name,info.description,run.limit)}<div class="greenfield-meter"><span id="greenfield-score-label">0 / ${p.target} bid points</span><div><i id="greenfield-score-bar"></i></div><b><span id="greenfield-moves">28</span> moves left</b></div><div id="greenfield-match-grid" class="greenfield-match-grid" style="--greenfield-size:${p.size}" role="group" aria-label="Match three network assets"></div><p id="greenfield-game-status" class="greenfield-game-status" role="status">Swap neighboring assets to match three or more.</p><p class="greenfield-hint">Reach the bid score in 28 moves. Faster, cleaner runs earn more stars.</p>`);
 const draw=()=>{const grid=$('greenfield-match-grid');if(!grid||!greenfieldRun)return;grid.innerHTML=run.puzzle.board.map((tile,index)=>`<button type="button" class="greenfield-match-tile ${run.selected===index?'selected':''}" data-match-cell="${index}" aria-label="${icons[tile]} tile ${index+1}" aria-pressed="${run.selected===index}">${icons[tile]}</button>`).join('');$('greenfield-score-label').textContent=`${run.score} / ${p.target} bid points`;$('greenfield-score-bar').style.width=`${Math.min(100,run.score/p.target*100)}%`;$('greenfield-moves').textContent=String(28-run.moveCount);grid.querySelectorAll('[data-match-cell]').forEach(button=>button.addEventListener('click',()=>moveMatch3(Number(button.dataset.matchCell))));};
 const moveMatch3=index=>{if(!greenfieldRun)return;if(run.selected===null){run.selected=index;draw();return;}const first=run.selected,size=p.size,adjacent=Math.abs(first-index)===size||Math.floor(first/size)===Math.floor(index/size)&&Math.abs(first-index)===1;if(!adjacent){run.selected=index;draw();return;}const board=p.board;[board[first],board[index]]=[board[index],board[first]];let matched=findGreenfieldMatches(board,size);if(!matched.size){[board[first],board[index]]=[board[index],board[first]];run.selected=null;$('greenfield-game-status').textContent='That swap makes no match. Choose another pair.';draw();return;}run.moveCount++;run.selected=null;let cascade=0;while(matched.size&&cascade++<12){run.score+=matched.size*20;for(const cell of matched)board[cell]=-1;for(let col=0;col<size;col++){const values=[];for(let row=size-1;row>=0;row--){const value=board[row*size+col];if(value>=0)values.push(value);}while(values.length<size)values.push(Math.floor(Math.random()*p.types));for(let row=size-1;row>=0;row--)board[row*size+col]=values[size-1-row];}matched=findGreenfieldMatches(board,size);}draw();$('greenfield-game-status').textContent=run.score>=p.target?'Bid score reached!':`Good match. ${run.score} / ${p.target} points.`;if(run.score>=p.target){finishGreenfieldRound(true,{score:run.score,target:p.target,moves:run.moveCount});return;}if(run.moveCount>=28)finishGreenfieldRound(false);};
 draw();
}
function findGreenfieldMatches(board,size){const found=new Set();for(let row=0;row<size;row++)for(let col=0;col<size;col++){const i=row*size+col,v=board[i];if(col<=size-3&&v===board[i+1]&&v===board[i+2]){let n=3;while(col+n<size&&board[i+n]===v)n++;for(let k=0;k<n;k++)found.add(i+k);}if(row<=size-3&&v===board[i+size]&&v===board[i+size*2]){let n=3;while(row+n<size&&board[i+n*size]===v)n++;for(let k=0;k<n;k++)found.add(i+k*size);}}return found;}
function playGreenfieldBattleship(run,info){
 const p=run.puzzle,targetSet=new Set(p.targets),allSunk=()=>p.ships.every(ship=>ship.every(cell=>run.hits.has(cell)));
 openModal(`${info.icon} ${info.name}`,`${greenfieldHeader(info.name,info.description,run.limit)}<div class="greenfield-meter"><span id="greenfield-fleet-status">${p.ships.length} hidden fleets · 0 hits</span><b><span id="greenfield-guesses">0</span> searches</b></div><div id="greenfield-battle-grid" class="greenfield-battle-grid" style="--greenfield-size:${p.size}" role="group" aria-label="Ten by ten territory search grid"></div><p id="greenfield-game-status" class="greenfield-game-status" role="status">Find all four hidden fleets. Hits and misses stay marked.</p><p class="greenfield-hint">Ships never overlap or touch. Search efficiently to earn more stars.</p>`);
 const draw=()=>{const grid=$('greenfield-battle-grid');if(!grid||!greenfieldRun)return;const sunkCells=new Set(p.ships.filter(ship=>ship.every(cell=>run.hits.has(cell))).flat());grid.innerHTML=Array.from({length:p.size*p.size},(_,index)=>{const hit=run.hits.has(index),miss=run.guesses.has(index)&&!hit,coord=`${greenfieldLetters[index%p.size]}${Math.floor(index/p.size)+1}`,label=hit?(sunkCells.has(index)?'sunken fleet':'hit') :miss?'miss':'hidden water';return `<button type="button" class="greenfield-battle-cell ${hit?'hit':''} ${miss?'miss':''} ${sunkCells.has(index)?'sunk':''}" data-battle-cell="${index}" aria-label="${coord}, ${label}" title="${coord}">${hit?(sunkCells.has(index)?'🚢':'💥'):miss?'·':coord}</button>`;}).join('');$('greenfield-guesses').textContent=String(run.guesses.size);$('greenfield-fleet-status').textContent=`${p.ships.filter(ship=>ship.every(cell=>run.hits.has(cell))).length} / ${p.ships.length} fleets found · ${run.hits.size} / ${p.targets.length} hits`;grid.querySelectorAll('[data-battle-cell]').forEach(button=>button.addEventListener('click',()=>{const cell=Number(button.dataset.battleCell);if(run.guesses.has(cell))return;run.guesses.add(cell);if(targetSet.has(cell)){run.hits.add(cell);$('greenfield-game-status').textContent=allSunk()?'All fleets found!':`Hit at ${greenfieldLetters[cell%p.size]}${Math.floor(cell/p.size)+1}. Keep searching.`;}else $('greenfield-game-status').textContent=`Water at ${greenfieldLetters[cell%p.size]}${Math.floor(cell/p.size)+1}. Search another square.`;draw();if(allSunk())finishGreenfieldRound(true,{guesses:run.guesses.size});}));};
 draw();
}
function playGreenfieldHidden(run,info){
 const p=run.puzzle,targetSet=new Set(p.targets),themeClass=['ridge','harbor','valley','pine','copper','summit'][p.theme];
 openModal(`${info.icon} ${info.name}`,`${greenfieldHeader(info.name,`${info.description} ${p.scene} survey.`,run.limit)}<div class="greenfield-target-list" aria-label="Objects to locate">${p.targets.map(item=>`<span data-target="${escapeHtml(item)}" class="target-chip">${item} <small>${escapeHtml(greenfieldTargetNames[item])}</small></span>`).join('')}</div><div id="greenfield-hidden-grid" class="greenfield-hidden-grid scene-${themeClass}" style="--greenfield-size:${p.size}" role="group" aria-label="Cluttered ${escapeHtml(p.scene)} field survey"></div><p id="greenfield-game-status" class="greenfield-game-status" role="status">0 / ${p.targets.length} found · 0 wrong taps</p><p class="greenfield-hint">Tap each listed object once. Extra searches slow your bid score.</p>`);
 const draw=()=>{const grid=$('greenfield-hidden-grid');if(!grid||!greenfieldRun)return;grid.innerHTML=p.cells.map((item,index)=>{const found=run.found.has(item),searched=run.searched.has(index),target=targetSet.has(item);return `<button type="button" class="greenfield-hidden-cell ${found?'found':''} ${searched&&!target?'empty':''}" data-hidden-cell="${index}" aria-label="${target&&!found?greenfieldTargetNames[item]:searched?'searched area':'Survey detail'}" ${found||searched?'disabled':''}>${found||searched&&!target?'':item}</button>`;}).join('');$('greenfield-game-status').textContent=`${run.found.size} / ${p.targets.length} found · ${run.missCount} wrong taps`;document.querySelectorAll('.target-chip').forEach(chip=>chip.classList.toggle('found',run.found.has(chip.dataset.target)));grid.querySelectorAll('[data-hidden-cell]').forEach(button=>button.addEventListener('click',()=>{const index=Number(button.dataset.hiddenCell),item=p.cells[index];if(run.searched.has(index))return;run.searched.add(index);if(targetSet.has(item)){run.found.add(item);$('greenfield-game-status').textContent=`Found ${greenfieldTargetNames[item]}. ${run.found.size} / ${p.targets.length} objects located.`;}else{run.missCount++;$('greenfield-game-status').textContent=`Not on the survey list. ${run.missCount} wrong taps.`;}draw();if(run.found.size===p.targets.length)finishGreenfieldRound(true,{misses:run.missCount});}));};
 draw();
}
function showSettings(){
 if(game)appearance=normalizeAppearance(game.appearance??appearance);
 preferences=normalizePreferences(preferences);
 const prefs=normalizeAppearance(appearance),palettes=[['harbor','🌿 Harbor Teal'],['violet','💜 Twilight Violet'],['ocean','🌊 Ocean Blue'],['sunset','🌅 Sunset Coral'],['forest','🌲 Forest Grove'],['golden','☀️ Golden Hour'],['bubblegum','🍬 Bubblegum'],['citrus','🍊 Citrus Pop'],['lagoon','🫧 Lagoon Splash'],['storybook','🎠 Storybook'] ];
 const select=(key,title,labels)=>`<label class="setting-field"><span>${title}</span><select data-appearance="${key}">${appearanceOptions[key].map((v,i)=>`<option value="${v}" ${prefs[key]===v?'selected':''}>${labels[i]}</option>`).join('')}</select></label>`;
 const toggle=(key,label,detail='',checked=true)=>`<label class="settings-toggle"><input role="switch" type="checkbox" data-pref="${key}" ${checked?'checked':''}><span class="settings-toggle-copy"><strong>${label}</strong>${detail?`<small>${detail}</small>`:''}</span><span class="switch-track" aria-hidden="true"></span></label>`;
 const alertToggle=(key,label,detail)=>`<label class="settings-toggle"><input role="switch" type="checkbox" data-alert-pref="${key}" ${preferences.alerts[key]?'checked':''}><span class="settings-toggle-copy"><strong>${label}</strong><small>${detail}</small></span><span class="switch-track" aria-hidden="true"></span></label>`;
 const townLabels={neighbor:'Friendly Neighbor',student:'College Student',builder:'Construction Worker',senior:'Retired Neighbor',business:'Local Entrepreneur',outdoors:'Outdoor Enthusiast',artist:'Local Artist',chef:'Neighborhood Chef',scientist:'Community Scientist',musician:'Street Musician',gardener:'Community Gardener'};
 const section=(title,content,cls='')=>`<section class="settings-section ${cls}"><h3 class="settings-subheading">${title}</h3>${content}</section>`;
 const avatarControls=`<div class="settings-avatar-grid"><div class="settings-avatar-panel"><h4>Your CEO</h4><div class="settings-portrait" id="settings-ceo-preview"></div><div class="settings-grid">${select('presentation','Hairstyle',['Short','Long'])}${select('skin','Skin tone',['Light','Medium','Tan','Deep'])}${select('hair','Hair color',['Dark','Brown','Blonde','Auburn','Silver'])}${select('outfit','Outfit',['Navy jacket','Teal jacket','Violet jacket','Business suit'])}${select('hat','Hat',['None','Baseball cap','Hard hat','Beanie'])}${select('facialHair','Facial hair',['None','Light stubble','Mustache','Beard'])}${select('glasses','Glasses',['None','Round frames','Square frames'])}</div></div><div class="settings-avatar-panel"><h4>Townspeople</h4><div class="settings-portrait" id="settings-town-preview"></div>${select('town','Character',appearanceOptions.town.map(key=>townLabels[key]))}<p class="settings-note">Expressions change with company performance and satisfaction. Avatar choices are cosmetic and do not change game difficulty.</p></div></div>`;
 const gameFlow=`<div class="settings-grid"><label class="setting-field"><span>Monthly recap guidance</span><select data-setting-pref="guidance"><option value="detailed" ${preferences.guidance==='detailed'?'selected':''}>Detailed suggestion</option><option value="brief" ${preferences.guidance==='brief'?'selected':''}>Short suggestion</option><option value="off" ${preferences.guidance==='off'?'selected':''}>No suggested move</option></select></label></div><div class="settings-toggle-list">${toggle('buildPopups','Build completion celebrations','Show the animated completion card')}${toggle('milestonePopups','Company milestone pop-ups','Show achievement and promotion cards')}${toggle('pauseOnLowCash','Pause when cash falls below $15,000','Keep the low-cash warning and pause enabled',preferences.pauseOnLowCash)}${toggle('autoResumeClock','Auto-resume after events','Return to the previous play speed when an event interrupts a running clock. Manual pauses stay paused.',preferences.autoResumeClock)}</div>`;
 const alerts=`<div class="settings-toggle-list">${alertToggle('community','Town Hall and community updates','Show community items in the Action Queue and mood pop-ups')}${alertToggle('maintenance','Maintenance reminders','Show repair reminders in the Action Queue')}${alertToggle('staffing','Staffing suggestions','Show routine staffing reminders; recruiter decisions remain available')}${alertToggle('competition','Competition updates','Show competitor and market-opportunity reminders')}</div>`;
 const accessibility=`<div class="settings-grid"><label class="setting-field"><span>Text size</span><select data-setting-pref="textSize"><option value="normal" ${preferences.textSize==='normal'?'selected':''}>Standard</option><option value="large" ${preferences.textSize==='large'?'selected':''}>Large text</option></select></div><div class="settings-toggle-list">${toggle('highContrast','High contrast','Strengthen text and control contrast',preferences.highContrast)}${toggle('colorAssist','Color-assisted map','Add stronger outlines and text cues to district states',preferences.colorAssist)}${toggle('reducedMotion','Reduce motion','Turn off decorative animation and transitions',preferences.reducedMotion)}${toggle('ignoreSystemReducedMotion','Ignore device reduced-motion setting','Allow animations when your device requests less motion',preferences.ignoreSystemReducedMotion)}</div>`;
 const mapDetails=`<div class="settings-toggle-list">${toggle('showDistrictNames','District names','Show labels on map tiles',preferences.showDistrictNames)}${toggle('showLandmarks','Landmarks','Show buildings and landmarks on the map',preferences.showLandmarks)}${toggle('showSeasons','Season indicators','Show the season icon on the map and time strip',preferences.showSeasons)}</div>`;
 const audio=`<div class="settings-audio-disabled"><span>🔊</span><div><strong>Music and interface sounds · Coming soon</strong><small>Audio controls will be available when game audio is implemented.</small></div></div>`;
 const paletteChoices=`<div class="palette-options compact">${palettes.map(([key,label])=>`<button type="button" class="palette-option ${prefs.palette===key?'chosen':''}" data-palette="${key}"><span class="palette-swatch ${key}"></span><strong>${label}</strong></button>`).join('')}</div>`;
 const content=`<div class="settings-layout"><p class="settings-intro">Personalize how Network Tycoon looks and delivers updates. Preferences save for this company and become defaults for future games.</p>${section('Appearance',avatarControls,'settings-appearance')}${section('Color scheme',paletteChoices,'settings-colors')}${section('Game flow',gameFlow)}${section('Alerts',alerts)}${section('Accessibility',accessibility)}${section('Map details',mapDetails)}${section('Audio',audio,'settings-audio')}</div>`;
 openModal('⚙ Game Settings',content);
 const update=()=>{const current=normalizeAppearance(game?.appearance??appearance);$('settings-ceo-preview').innerHTML=characterSvg('ceo',game?businessMood(game):'okay',current);$('settings-town-preview').innerHTML=characterSvg('town',game?peopleMood(game):'okay',current);$('modal-content').querySelectorAll('[data-palette]').forEach(b=>b.classList.toggle('chosen',b.dataset.palette===current.palette));};
 const change=(key,value)=>{appearance=normalizeAppearance({...appearance,[key]:value});saveAppearance();document.body.classList.remove(...appearanceOptions.palette.map(p=>`palette-${p}`));document.body.classList.add(`palette-${appearance.palette}`);if(game){game.appearance={...appearance};game.uiPalette=appearance.palette;save();render();}update();};
 $('modal-content').querySelectorAll('[data-appearance]').forEach(s=>s.addEventListener('change',()=>change(s.dataset.appearance,s.value)));
 $('modal-content').querySelectorAll('[data-palette]').forEach(b=>b.addEventListener('click',()=>change('palette',b.dataset.palette)));
 $('modal-content').querySelectorAll('[data-pref]').forEach(input=>input.addEventListener('change',()=>{preferences={...preferences,[input.dataset.pref]:input.checked};savePreferences();applyPreferences();render();}));
 $('modal-content').querySelectorAll('[data-alert-pref]').forEach(input=>input.addEventListener('change',()=>{preferences.alerts={...preferences.alerts,[input.dataset.alertPref]:input.checked};savePreferences();renderActionQueue();}));
 $('modal-content').querySelectorAll('[data-setting-pref]').forEach(input=>input.addEventListener('change',()=>{preferences={...preferences,[input.dataset.settingPref]:input.value};savePreferences();render();}));
 update();
}
const rivalPersonas={value:{title:'The Price Pirate',motto:'Your customers are one coupon away.',icon:'🏴‍☠️',tactic:'undercuts your plans with bargain wireless'},fiber:{title:'The Fiber Baron',motto:'Soon, every street will answer to my network.',icon:'🦹',tactic:'races for premium neighborhoods with fiber'}};

function rivalRelayStakeRange(d){
 const base=Math.min(d.subscribers,Math.max(0,d.capacity-d.subscribers));
 if(base<40)return null;
 return{min:Math.max(20,Math.floor(base*.22)),max:Math.min(base,Math.max(21,Math.floor(base*.46)))};
}
function clearRivalRelayClock(){if(rivalRelayClock!==null)clearInterval(rivalRelayClock);rivalRelayClock=null;}
function rivalRelayProgress(){if(!rivalRelay)return 0;if(rivalRelay.solved>=rivalRelayStages)return 100;return Math.min(99,Math.round(rivalRelay.solved/rivalRelayStages*100+rivalRelay.bestLinked/25*24));}
function finishRivalRelay(playerWon,forfeit=false){
 if(!rivalRelay)return;
 clearRivalRelayClock();
 const contest=rivalRelay;rivalRelay=null;
 const d=game&&game.districts.find(x=>x.id===contest.districtId);
 if(!d)return;
 const amount=contest.stake.min+Math.floor(Math.random()*(contest.stake.max-contest.stake.min+1));
 const moved=Math.min(amount,playerWon?Math.max(0,d.capacity-d.subscribers):d.subscribers);
 if(playerWon){d.subscribers+=moved;d.satisfaction=Math.min(100,d.satisfaction+5);d.competitorBonus=Math.max(0,d.competitorBonus-.1);}
 else{d.subscribers-=moved;d.satisfaction=Math.max(0,d.satisfaction-6);d.competitorBonus=Math.min(.45,d.competitorBonus+.08);}
 game.rivalRelayCooldowns??={};game.rivalRelayCooldowns[contest.districtId]=game.month+4;
 save();render();
 const rivalLabel=contest.rivalTitle.replace(/^The\s+/i,'');
 const customerCount=moved.toLocaleString("en-US");
 if(forfeit){toast("You forfeited. The "+rivalLabel+" poached "+customerCount+" customers.");return;}
 const name=escapeHtml(byId(contest.districtId)?.name??contest.districtId);
 const html='<div class="event-outcome">'+(playerWon?'🏆':'💥')+'</div><p><strong>'+(playerWon?'You crushed the '+escapeHtml(rivalLabel)+'! '+customerCount+' customers joined your network!':'You lost '+customerCount+' customers to the '+escapeHtml(rivalLabel)+'!')+'</strong></p><p>'+(playerWon?'Your network surged in '+name+'. Satisfaction rose and local pressure eased.':'The rival won the race in '+name+'. Local pressure increased.')+' You can race here again in four game months.</p>';
 openModal(playerWon?'⚡ Rival routed!':'💥 Customers poached!',html);
}
function updateRivalRelayRace(){
 if(!rivalRelay)return;
 const elapsed=Date.now()-rivalRelay.startedAt,player=rivalRelayProgress(),rival=Math.min(100,Math.round(elapsed/rivalRelayFinishMs*100));
 const playerBar=$('rival-relay-player-fill'),rivalBar=$('rival-relay-rival-fill');
 if(playerBar){playerBar.style.width=player+'%';$('rival-relay-player-score').textContent=player+'%';}
 if(rivalBar){rivalBar.style.width=rival+'%';$('rival-relay-rival-score').textContent=rival+'%';}
 const seconds=Math.max(0,Math.ceil((rivalRelayDuration-elapsed)/1000)),clock=$('rival-relay-clock');
 if(clock)clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 const dots=$('rival-relay-stops');
 if(dots)dots.innerHTML=Array.from({length:rivalRelayStages},(_,i)=>'<i class="'+(i<rivalRelay.solved?'done':'')+'" aria-hidden="true"></i>').join('');
 if(rivalRelay.transitionPending)return;
 if(rival>=100){finishRivalRelay(false);return;}
 if(seconds===0)finishRivalRelay(player>=rival);
}
function drawRivalRelayPuzzle(){
 if(!rivalRelay)return;
 const size=rivalRelay.solved<rivalRelayStages-1?5:rivalRelayGridSize,count=size*size,target=count-1,dirs=['N','E','S','W'],step={N:-size,E:1,S:size,W:-1},opposite={N:'S',E:'W',S:'N',W:'E'},rotate=tile=>tile.map(x=>dirs[(dirs.indexOf(x)+1)%4]);
 const puzzle=generatePipePuzzle(size,freshPipePuzzleSeed(),rivalRelay.history);
 rivalRelay.history.push(puzzle.signature);rivalRelay.tiles=puzzle.tiles;rivalRelay.moves=0;rivalRelay.bestLinked=0;rivalRelay.transitionPending=false;
 const draw=()=>{
  if(!rivalRelay)return;
  const tiles=rivalRelay.tiles,visited=new Set([0]),queue=[0];
  while(queue.length){const i=queue.shift();for(const d of tiles[i]){const j=i+step[d];if(j<0||j>=count||d==='E'&&i%size===size-1||d==='W'&&i%size===0)continue;if(tiles[j].includes(opposite[d])&&!visited.has(j)){visited.add(j);queue.push(j);}}}
  rivalRelay.bestLinked=Math.max(rivalRelay.bestLinked,visited.size);
  const grid=$('rival-relay-grid');if(!grid)return;
  grid.style.gridTemplateColumns='repeat('+size+',minmax(0,1fr))';
  grid.innerHTML=tiles.map((tile,i)=>{
   const pipes=tile.map(d=>'<path d="M50 50 L'+({N:'50 7',E:'93 50',S:'50 93',W:'7 50'}[d])+'" stroke="currentColor" stroke-width="16" stroke-linecap="round"/>').join('');
   return '<button type="button" class="circuit-tile '+(visited.has(i)?'lit':'')+'" data-relay-tile="'+i+'" aria-label="Rotate pipe '+(i+1)+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="9" fill="currentColor"/>'+pipes+'</svg>'+(i===0?'🏢':i===target?'🏠':'')+'</button>';
  }).join('');
  const completed=visited.has(target);
  if(completed){
   rivalRelay.solved++;rivalRelay.bestLinked=0;rivalRelay.transitionPending=true;
   const finalTile=grid.querySelector('[data-relay-tile="'+target+'"]');
   if(finalTile){finalTile.classList.add('route-complete');finalTile.disabled=true;finalTile.setAttribute('aria-label','Route connected!');}
   grid.querySelectorAll('[data-relay-tile]').forEach(button=>button.disabled=true);
   $('rival-relay-status').textContent='Route connected! '+rivalRelay.solved+' / '+rivalRelayStages;
   const pauseAt=Date.now();
   clearRivalRelayClock();updateRivalRelayRace();
   setTimeout(()=>{
    if(!rivalRelay)return;
    rivalRelay.startedAt+=Date.now()-pauseAt;
    if(rivalRelay.solved>=rivalRelayStages){finishRivalRelay(true);return;}
    drawRivalRelayPuzzle();rivalRelayClock=setInterval(updateRivalRelayRace,250);
   },420);
   return;
  }
  $('rival-relay-status').textContent='Puzzle '+(rivalRelay.solved+1)+' / '+rivalRelayStages+' · '+visited.size+' linked · '+rivalRelay.moves+' turns';
  updateRivalRelayRace();
  grid.querySelectorAll('[data-relay-tile]').forEach(button=>button.addEventListener('click',()=>{if(!rivalRelay)return;const i=Number(button.dataset.relayTile);tiles[i]=rotate(tiles[i]);rivalRelay.moves++;draw();}));
 };
 draw();
}

function launchRivalRelay(id){
 const d=game&&game.districts.find(x=>x.id===id),target=byId(id),stake=d&&rivalRelayStakeRange(d);
 if(!d||!target||!stake)return toast('Connect this district and leave room for at least 40 more customers before racing.');
 const wait=Math.max(0,(game.rivalRelayCooldowns?.[id]??0)-game.month);
 if(wait)return toast('Try this district again in '+wait+' game months.');
 const entry=rivalsInDistrict(game,id)[0],rival=entry&&entry.rival;
 const persona=rivalPersonas[rival?.id]??{title:rival?.name??'Local challenger',icon:'⚔️'};
 rivalRelayFinishMs=100000+Math.random()*70000+(rival?.style==='fiber'?-10000:0);
 game.rivalRelayCooldowns??={};game.rivalRelayCooldowns[id]=game.month+4;save();
 rivalRelay={districtId:id,rivalTitle:persona.title,rivalName:rival?.name??'Local challenger',stake,solved:0,history:[],startedAt:Date.now()};
 const body='<section class="rival-relay"><div class="rival-relay-heading"><div><strong>'+escapeHtml(target.name)+'</strong><small>'+persona.icon+' '+escapeHtml(persona.title)+' · '+escapeHtml(rival?.name??'Local challenger')+'</small></div><b id="rival-relay-clock" role="timer">3:00</b></div><p class="rival-relay-instructions">Solve six pipe puzzles before the rival. Winner takes <strong>'+stake.min+'–'+stake.max+' customers</strong>.</p><div class="rival-relay-lane"><div class="rival-relay-lane-label"><strong>YOU</strong><b id="rival-relay-player-score">0%</b></div><div class="rival-relay-track"><i id="rival-relay-player-fill"></i></div></div><div class="rival-relay-lane rival-relay-opponent"><div class="rival-relay-lane-label"><strong>'+persona.icon+' '+escapeHtml(persona.title)+'</strong><b id="rival-relay-rival-score">0%</b></div><div class="rival-relay-track"><i id="rival-relay-rival-fill"></i></div></div><div id="rival-relay-stops" class="rival-relay-stops" aria-label="Six pipe puzzles to complete"></div><div id="rival-relay-grid" class="circuit-grid rival-relay-grid" style="grid-template-columns:repeat(5,minmax(0,1fr))"></div><p id="rival-relay-status" class="rival-relay-status" role="status" aria-live="polite"></p></section>';
 openModal('🏁 Rival Relay',body);$('modal').classList.add('rival-relay-modal');$('modal-close').setAttribute('aria-label','Forfeit rival relay');$('modal-close').title='Forfeit relay';
 drawRivalRelayPuzzle();rivalRelayClock=setInterval(updateRivalRelayRace,250);
}

function launchRivalCounterattack(id){
 const activeAlert=(game.boardAlerts??[]).find(e=>e.type==='competitor'&&e.districtId===id);
 if(activeAlert){$('modal').classList.add('hidden');openBoardAlert(activeAlert.id);return;}
 const target=byId(id);if(!target)return;
 stopTime('Counterattack selected. Choose how to defend the neighborhood.',{event:true});
 game.pendingDecision={type:'competitor',districtId:id,title:`Counterattack in ${target.name}`,description:`Choose a focused response to the rival campaign in ${target.name}.`};selected=id;save();render();showDecision();
}
function showRivalPressure(focusDistrictId=null){
 const alerts=(game.boardAlerts??[]).filter(e=>e.type==='competitor');
 const contested=game.districts.filter(d=>d.competitorBonus>.04||rivalsInDistrict(game,d.id).length).sort((a,b)=>b.competitorBonus-a.competitorBonus);
 const operators=(game.rivals??[]).map(r=>{const persona=rivalPersonas[r.id]??{title:'The Challenger',motto:'This market will be mine.',icon:'⚔️',tactic:'targets customer loyalty'};const active=r.projects.filter(p=>p.status==='active').length,building=r.projects.filter(p=>p.status!=='active').length;return `<div class="rival-intel-card rival-villain rival-villain-${r.id}"><span class="rival-villain-avatar" aria-hidden="true">${persona.icon}</span><div><strong>${escapeHtml(persona.title)} <small class="rival-company">${escapeHtml(r.name)}</small></strong><em>“${escapeHtml(persona.motto)}”</em><small>${persona.tactic} · ${active} live network${active===1?'':'s'} · ${building} project${building===1?'':'s'} underway · War chest ${r.cash<35000?'running low':r.cash<120000?'building':'well funded'}</small></div></div>`;}).join('');
 const regionCount=Math.ceil(game.districts.length/regionSize);
 const pressureFor=d=>{const projects=rivalsInDistrict(game,d.id),liveShare=projects.filter(x=>x.project.status==='active').reduce((sum,x)=>sum+(x.rival.style==='price'?.13:.17),0),building=projects.some(x=>x.project.status!=='active');return Math.min(.85,Math.max(0,d.competitorBonus)+liveShare+(building?.04:0));};
 const regions=Array.from({length:regionCount},(_,region)=>{const districts=game.districts.slice(region*regionSize,(region+1)*regionSize),regionalContested=districts.filter(d=>d.competitorBonus>.04||rivalsInDistrict(game,d.id).length),peak=Math.round(Math.max(0,...districts.map(pressureFor))*100),level=peak>=45?'high':peak>=20?'medium':peak>0?'low':'clear';return{region,districts,contested:regionalContested,peak,level,alerts:alerts.filter(a=>regionIndex(game,a.districtId)===region)};});
 const regionCards=regions.map(r=>{const districtCards=r.contested.map(d=>{const rivals=rivalsInDistrict(game,d.id),rivalNames=rivals.map(x=>`${rivalPersonas[x.rival.id]?.title??x.rival.name} (${x.project.status==='active'?'LIVE':`${x.project.monthsRemaining} mo to launch`})`).join(' · ')||'Local promotion',canCounter=['active','upgrading'].includes(d.status),relayWait=Math.max(0,(game.rivalRelayCooldowns?.[d.id]??0)-game.month),relayRoom=d.capacity-d.subscribers,canRelay=d.status==='active'&&d.subscribers>=40&&relayRoom>=40&&!relayWait;return `<div class="rival-district-action ${focusDistrictId===d.id?'focused':''}"><strong>⚔ ${escapeHtml(byId(d.id)?.name??d.id)}</strong><small>${rivalNames} · Pressure ${Math.round(d.competitorBonus*100)}% · ${d.subscribers.toLocaleString('en-US')} customers at stake</small><div class="rival-action-buttons"><button type="button" class="secondary-button" data-rival-district="${d.id}">Inspect</button>${d.status==='active'?`<button type="button" class="${canRelay?'primary-button':'secondary-button'}" data-rival-relay="${d.id}" ${canRelay?'':'disabled'} title="${relayWait?'Ready in '+relayWait+' game months':relayRoom<40?'Upgrade capacity to race':'Race for customers'}">${relayWait?'⏳ '+relayWait+' mo':relayRoom<40?'🔒 Upgrade':'🏁 Race'}</button>`:''}${canCounter?`<button type="button" class="secondary-button" data-rival-counterattack="${d.id}">🛡 Counter</button>`:''}</div></div>`;}).join('');return `<details class="rival-region-card" data-pressure-level="${r.level}"><summary class="rival-region-summary"><span class="rival-region-icon" aria-hidden="true">${r.level==='high'?'🚨':r.level==='medium'?'⚔️':r.level==='low'?'🛡️':'🌿'}</span><span class="rival-region-copy"><strong>Region ${r.region+1}</strong><small>${r.contested.length} contested · ${r.districts.length} districts${r.alerts.length?` · ${r.alerts.length} urgent`:''}</small></span><span class="rival-region-gauge"><b>Peak ${r.peak}%</b><i><span style="width:${r.peak}%"></span></i></span><span class="rival-region-chevron" aria-hidden="true">⌄</span></summary><div class="rival-region-body">${districtCards||'<p class="rival-region-clear">✨ No active rival pressure in this region.</p>'}</div></details>`;}).join('');
 const pending=alerts.map(a=>{const district=game.districts.find(d=>d.id===a.districtId),wait=Math.max(0,(game.rivalRelayCooldowns?.[a.districtId]??0)-game.month),stake=district&&rivalRelayStakeRange(district),canRace=Boolean(stake&&!wait),raceLabel=canRace?'🏁 Race':wait?'⏳ '+wait+' mo':!district||district.status!=='active'?'Build to race':'Upgrade to race',raceHint=wait?'Ready in '+wait+' game months':!district||district.status!=='active'?'Connect this district first':!stake?'Upgrade capacity to race':'Start a three-minute relay against this rival';return `<div class="rival-urgent-attack"><button class="decision-button positive-choice" data-rival-alert="${a.id}"><strong>⚑ Answer the attack in ${escapeHtml(byId(a.districtId)?.name??a.districtId)}</strong><small>${escapeHtml(a.title)} · Choose a direct response now.</small></button><button type="button" class="secondary-button rival-alert-race" data-rival-relay="${a.districtId}" ${canRace?'':'disabled'} title="${raceHint}">${raceLabel}</button></div>`}).join('');
 const totalThreat=Math.max(0,contested.reduce((sum,d)=>sum+Math.round(d.competitorBonus*100),0));
 openModal('⚔ Rival Pressure',`<div class="rival-war-banner"><strong>${contested.length?`${contested.length} neighborhood${contested.length===1?'':'s'} under pressure`:'The rivals are making their move'}</strong><span>${totalThreat} pressure points · ${alerts.length} unanswered attack${alerts.length===1?'':'s'}</span><small>Expand a region to inspect districts and choose a response.</small></div><h3 class="rival-section-title">⚔ Rival operators</h3><div class="rival-actions">${operators}</div>${pending?`<h3 class="rival-section-title">🔴 Urgent attacks</h3><div class="rival-actions">${pending}</div>`:''}<h3 class="rival-section-title">🗺 Regional pressure</h3><div class="rival-region-list">${regionCards}</div><p class="rival-guidance"><strong>Counterplay:</strong> use marketing, loyalty rewards, or network upgrades to defend your customers.</p><button id="rival-shop" class="secondary-button full" type="button">📣 Marketing shop</button>`);
 $('modal-content').querySelectorAll('[data-rival-alert]').forEach(b=>b.addEventListener('click',()=>{$('modal').classList.add('hidden');openBoardAlert(Number(b.dataset.rivalAlert));}));
 $('modal-content').querySelectorAll('[data-rival-counterattack]').forEach(b=>b.addEventListener('click',()=>launchRivalCounterattack(b.dataset.rivalCounterattack)));
 $('modal-content').querySelectorAll('[data-rival-relay]').forEach(b=>b.addEventListener('click',()=>launchRivalRelay(b.dataset.rivalRelay)));
 $('modal-content').querySelectorAll('[data-rival-district]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.rivalDistrict;$('modal').classList.add('hidden');render();if(mobileLayout())toggleMobileDistrict(true);else document.querySelector('.sidepanel').scrollIntoView({behavior:'smooth',block:'center'});}));
 $('rival-shop').addEventListener('click',()=>showShop());
}

const ceoNames={growth:'📈 Subscriber Sprint',profit:'💰 Profitability Push',dominance:'🏁 Market Dominance'};
const cabinetKinds=[
 {kind:'cash',icon:'💰',name:'Cash Reserves',description:'Cash after outstanding loan balances'},
 {kind:'revenue',icon:'📈',name:'Monthly Revenue',description:'Subscriber and contract revenue per month'},
 {kind:'subscribers',icon:'👥',name:'Subscribers',description:'Customers connected across your districts'},
 {kind:'districts',icon:'🌐',name:'Network Footprint',description:'Districts connected or undergoing upgrades'},
 {kind:'streak',icon:'🔥',name:'Profit Streak',description:'Consecutive months of positive operating cash flow'},
];
const compactNumber=n=>n>=1_000_000_000?`${(n/1_000_000_000).toLocaleString('en-US',{maximumFractionDigits:1})}B`:n>=1_000_000?`${(n/1_000_000).toLocaleString('en-US',{maximumFractionDigits:1})}M`:n>=1_000?`${(n/1_000).toLocaleString('en-US',{maximumFractionDigits:1})}K`:Math.round(n).toLocaleString('en-US');
const cabinetFormat=(kind,n)=>kind==='cash'||kind==='revenue'?`${n<0?'−':''}$${compactNumber(Math.abs(n))}`:kind==='streak'?`${compactNumber(n)} mo`:compactNumber(n);
function cabinetCount(){return cabinetKinds.reduce((sum,{kind})=>sum+metricTargets[kind].filter(t=>t<=(game.milestones?.highest[kind]??0)).length,0);}
function showAchievementCabinet(){
 const m=game.milestones,earned=cabinetCount(),total=Object.values(metricTargets).reduce((n,targets)=>n+targets.length,0),latest=game.history.at(-1);
 const debt=game.loans.reduce((sum,l)=>sum+Math.max(0,l.balance),0);
 const readings={cash:game.cash-debt,revenue:latest?.revenue??0,subscribers:game.districts.reduce((sum,d)=>sum+d.subscribers,0),districts:game.districts.filter(d=>['active','upgrading'].includes(d.status)).length,streak:m?.profitStreak??0};
 const categories=cabinetKinds.map(({kind,icon,name,description})=>{
   const thresholds=metricTargets[kind],highest=m?.highest[kind]??0,next=thresholds.find(t=>t>highest),current=Math.max(0,readings[kind]),progress=next?Math.max(0,Math.min(100,Math.round((current-highest)/(next-highest)*100))):100;
   const badges=thresholds.map(t=>`<div class="cabinet-trophy ${t<=highest?'earned':'locked'}" aria-label="${name} ${cabinetFormat(kind,t)} ${t<=highest?'unlocked':'locked'}"><span>${t<=highest?'🏆':'🔒'}</span><strong>${cabinetFormat(kind,t)}</strong></div>`).join('');
   return `<section class="cabinet-category"><div class="cabinet-category-head"><span class="cabinet-icon">${icon}</span><div><h3>${name}</h3><small>${description}</small></div><b>${thresholds.filter(t=>t<=highest).length}/${thresholds.length}</b></div><div class="cabinet-trophies">${badges}</div><div class="cabinet-progress-title"><strong>${next?`Next: ${cabinetFormat(kind,next)}`:'All trophies unlocked!'}</strong><span>${next?`${cabinetFormat(kind,current)} current`:'100% complete'}</span></div><div class="cabinet-progress" role="progressbar" aria-label="${name} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div></section>`;
 }).join('');
 openModal('🏅 Achievement Cabinet',`<div class="cabinet-summary"><div class="cabinet-gem">🏆</div><div><strong>${earned} of ${total} company trophies earned</strong><p>These trophies describe this company. Your Legacy Collection survives new games.</p></div></div><button id="legacy-cabinet-link" class="legacy-collection-link" type="button">🏛️ Open your permanent Legacy Collection ↗<small>${playerLegacy.unlocked.length} of ${headquarters.length} headquarters unlocked · ${playerLegacy.victories} campaign victories</small></button>${m?.queue.length?`<p class="cabinet-queued">✨ ${m.queue.length} achievement${m.queue.length===1?'':'s'} waiting for a celebration. Major rewards are spaced four months apart.</p>`:''}<div class="cabinet-categories">${categories}</div>`);
 $('legacy-cabinet-link').addEventListener('click',showLegacyCollection);
}
function showLegacyCollection(){
 const current=activeHeadquarters(playerLegacy,game);
 const choices=headquarters.map(h=>{const unlocked=playerLegacy.unlocked.includes(h.id),selected=playerLegacy.selected===h.id;return `<button class="legacy-hq-option ${selected?'selected':''} ${unlocked?'':'locked'}" data-hq="${h.id}" ${unlocked?'':'disabled'} type="button"><span class="legacy-hq-icon">${h.icon}</span><span><strong>${escapeHtml(h.name)}</strong><small>${unlocked?escapeHtml(h.detail):`🔒 Reach ${escapeHtml(careerStages[h.rank].name)} in any company`}</small></span><span>${selected?'✓':unlocked?'Equip':'🔒'}</span></button>`;}).join('');
 const hall=[...playerLegacy.hall].reverse();
 const exhibits=hall.length?hall.map((record,i)=>{const legacy=legacyScore(record),awards=legacyAwards(record);return `<button type="button" class="hall-exhibit" data-hall-index="${i}"><div class="hall-exhibit-top"><span class="hall-company-logo">${escapeHtml(record.companyLogo)}</span><div><strong>${escapeHtml(record.companyName)}</strong><small>${escapeHtml(record.cityName)} · Year ${Math.ceil(Math.max(1,record.month)/12)} · ${escapeHtml(careerStages[record.rank].name)}</small></div><b class="hall-status ${record.won?'winner':''}">${record.won?'🏆 Champion':record.archived?'📜 Retired':'🏁 Victory'}</b></div>${hallCityHtml(record)}<div class="hall-exhibit-score"><strong>✦ ${legacy.score} <small>/ 1,000</small></strong><span>${legacy.title} legacy</span><span>🏅 ${awards.length} awards</span></div><div class="hall-exhibit-foot"><span>👥 ${record.subscribers.toLocaleString()} customers</span><span>🏙 ${record.activeDistricts} districts</span><span>View the story ↗</span></div></button>`;}).join(''):'<div class="hall-empty"><strong>🏙 Your Hall of Fame begins here</strong><p>Complete a campaign or start a new company after building a city to preserve its story and miniature map.</p></div>';
 openModal('🏆 Hall of Fame & Legacy Rewards',`<div class="legacy-summary"><strong>🏆 ${playerLegacy.victories} campaign victories</strong><span>Highest career rank: ${escapeHtml(careerStages[playerLegacy.careerBest].name)} · ${playerLegacy.tracks.length}/5 lifetime victory tracks</span><span>${hall.length} company histories preserved · ${playerLegacy.unlocked.length}/${headquarters.length} headquarters designs unlocked</span></div><div class="hall-section-heading"><h3>🏛 Company Hall of Fame</h3><small>Snapshots are frozen at victory or retirement.</small></div><div class="hall-gallery">${exhibits}</div>${playerLegacy.victories>hall.filter(h=>h.won).length?'<p class="legacy-note">Some victories predate the Hall of Fame feature. Their lifetime rewards remain unlocked, but their original city snapshots cannot be reconstructed.</p>':''}<div class="hall-section-heading"><h3>✨ Lifetime achievement badges</h3></div><div class="legacy-track-badges">${legacyTracks.map(t=>`<span class="${playerLegacy.tracks.includes(t.id)?'earned':'locked'}">${playerLegacy.tracks.includes(t.id)?t.icon:'🔒'} ${escapeHtml(t.name)}</span>`).join('')}</div><div class="hall-section-heading"><h3>🏢 Headquarters Collection</h3><small>Cosmetic designs persist across campaigns.</small></div><div class="legacy-hq-choices"><button class="legacy-hq-option ${playerLegacy.selected==='auto'?'selected':''}" data-hq="auto" type="button"><span class="legacy-hq-icon">✨</span><span><strong>Grow with this company</strong><small>Headquarters evolves automatically as this company earns promotions.</small></span><span>${playerLegacy.selected==='auto'?'✓':'Equip'}</span></button>${choices}</div>${game?`<p class="legacy-note">Currently displayed: <strong>${escapeHtml(current.name)}</strong></p>`:''}<p class="legacy-note">Stored in this browser profile. Clearing site data removes the collection; cloud sync is not yet available.</p>`);
 $('modal-content').querySelectorAll('[data-hq]').forEach(b=>b.addEventListener('click',()=>{playerLegacy=chooseHeadquarters(playerLegacy,b.dataset.hq);persistLegacy();renderHeadquarters();showLegacyCollection();}));
 $('modal-content').querySelectorAll('[data-hall-index]').forEach(b=>b.addEventListener('click',()=>showHallEntry(hall[Number(b.dataset.hallIndex)])));
}
function hallCityHtml(record){
 const districts=record.districts.slice(0,24),limit=Math.max(12,Math.min(24,districts.length)),tiles=Array.from({length:limit},(_,i)=>{
  const d=districts[i]??{status:'unserved'},active=d.status==='active'||d.status==='upgrading',type=d.technology??'none',healthy=d.satisfaction>=80?'thriving':d.satisfaction<50?'stressed':'steady';
  return `<span class="hall-city-block ${active?'connected':d.status==='building'?'building':'vacant'} ${type} ${healthy} ${d.communityProjects>0?'supported':''}"><i></i>${active?`<b>${type==='fiber'?'✦':type==='coax'?'⌁':'◉'}</b>`:d.status==='building'?'<b>⚒</b>':''}</span>`;
 }).join('');
 return `<div class="hall-city"><div class="hall-city-sky"><span>☁</span><span>${escapeHtml(record.cityName)}</span><span>☀</span></div><div class="hall-city-grid">${tiles}</div><div class="hall-city-ground">🌳　🚙　🌲　🏡　🌳　🚗　🌲</div></div>`;
}
function showHallEntry(record){
 if(!record)return showLegacyCollection();
 const legacy=legacyScore(record),awards=legacyAwards(record);
 const stat=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`;
 const stats=[stat('Lifetime customers',record.subscribers.toLocaleString()),stat('Connected districts',record.activeDistricts.toLocaleString()),stat('Regions served',record.regions.toLocaleString()),stat('Final cash',money(record.cash)),stat('Monthly revenue',money(record.revenue)),stat('Reputation',`${record.reputation}/100`),stat('Acquisitions',record.acquisitions.toLocaleString()),stat('CEO challenges won',record.challengesWon.toLocaleString())].join('');
 const goals=legacyTracks.map(t=>`<span class="${record.tracks.includes(t.id)?'earned':'locked'}">${record.tracks.includes(t.id)?t.icon:'🔒'} ${escapeHtml(t.name)}</span>`).join('');
 const components=[['Growth',legacy.components.growth,250],['Financial strength',legacy.components.finance,200],['Community impact',legacy.components.community,200],['Leadership',legacy.components.leadership,150],['Victory legacy',legacy.components.legacy,200]];
 const breakdown=components.map(([name,value,max])=>`<div class="hall-score-row"><span>${name}</span><div class="hall-score-track"><i style="width:${value/max*100}%"></i></div><strong>${value}/${max}</strong></div>`).join('');
 const awardsHtml=awards.length?awards.map(a=>`<div class="hall-award"><span>${a.icon}</span><div><strong>${escapeHtml(a.name)}</strong><small>${escapeHtml(a.detail)}</small></div></div>`).join(''):'<p class="legacy-note">No commemorative awards yet. Next time, try expanding, serving neighborhoods, or completing CEO challenges.</p>';
 const timeline=record.timeline?.length?record.timeline:[{month:0,text:`Founded ${record.companyName} in ${record.cityName}.`},{month:record.month,text:`Last recorded: ${record.activeDistricts} districts and ${record.subscribers} customers.`}];
 const timelineHtml=timeline.map(event=>`<div class="hall-timeline-event"><span>${event.month===0?'FOUNDING':`MONTH ${event.month}`}</span><p>${escapeHtml(event.text)}</p></div>`).join('');
 openModal(`🏆 ${record.won?'Champion':'Company'} History`,`<div class="hall-detail-title"><span>${escapeHtml(record.companyLogo)}</span><div><h3>${escapeHtml(record.companyName)}</h3><p>${escapeHtml(record.cityName)} · ${escapeHtml(record.scenario)} campaign · ${escapeHtml(record.mode)} mode</p></div></div>${hallCityHtml(record)}<div class="hall-legacy-score"><span>COMPANY LEGACY SCORE</span><strong>${legacy.score.toLocaleString()} <small>/ 1,000</small></strong><b>✦ ${legacy.title} Legacy</b><p>A commemorative score for balanced company growth. It does not affect gameplay.</p></div><div class="hall-score-breakdown">${breakdown}</div><div class="hall-history-status">${record.won?'🏆 All five campaign goals completed':record.archived?'📜 Company retired before final victory':'🏁 Campaign victory recorded'} · ${escapeHtml(careerStages[record.rank].name)} · ${record.month} game months</div><div class="hall-section-heading"><h3>🏅 Commemorative awards</h3><small>${awards.length} earned</small></div><div class="hall-awards">${awardsHtml}</div><div class="hall-section-heading"><h3>📖 The company story</h3><small>Selected milestones and decisions</small></div>${record.timeline?.length?'':'<p class="legacy-note">This archived company predates detailed story tracking. Only its beginning and final recorded state are available.</p>'}<div class="hall-timeline">${timelineHtml}</div><h3 class="insight-heading">Final company snapshot</h3><div class="hall-stat-grid">${stats}</div><h3 class="insight-heading">Campaign goals</h3><div class="legacy-track-badges">${goals}</div><p class="legacy-note">This is a preserved snapshot, not a playable save. The current company remains unchanged.</p><button id="hall-back" type="button" class="secondary-button full">← Back to Hall of Fame</button>`);
 $('hall-back').addEventListener('click',showLegacyCollection);
}
const ceoRewards={growth:'Earn 2 construction wrenches',profit:'Earn 1 repair kit and 1 credit booster',dominance:'Earn 4 marketing months and +5 reputation'};
function ceoProgress(challenge){
 const subs=game.districts.reduce((sum,d)=>sum+d.subscribers,0),flow=game.history.at(-1)?.operatingCashFlow??0;
 const d=challenge.districtId?localDistrict(challenge.districtId):null;
 const current=challenge.kind==='growth'?subs:challenge.kind==='profit'?flow:d?Math.round(d.subscribers/Math.max(1,d.capacity)*100):0;
 const progress=challenge.kind==='profit'?`${money(current)} / ${money(challenge.target)} · ${challenge.profitStreak??0}/2 consecutive profitable months`:challenge.kind==='growth'?`${subs.toLocaleString()} / ${challenge.target.toLocaleString()} subscribers`:`${current}% / ${challenge.target}% of capacity in ${escapeHtml(byId(challenge.districtId)?.name??'district')}`;
 const percent=Math.max(0,Math.min(100,Math.round(current/Math.max(1,challenge.target)*100)));
 return {progress,percent};
}
function showCareer(){
 const career=game.career??{stage:0,nextChallengeMonth:0,challenge:null,challengesWon:0},stage=careerStages[career.stage];
 const subs=game.districts.reduce((sum,d)=>sum+d.subscribers,0),districts=game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length;
 const next=careerStages[career.stage+1],challenge=career.challenge,active=challenge?.status==='active',available=!active&&game.month>=career.nextChallengeMonth&&districts>0;
 const stages=careerStages.map((s,i)=>`<div class="career-rank ${i<=career.stage?'unlocked':''}"><span>${i<=career.stage?'✓':i+1}</span><div><strong>${escapeHtml(s.name)}</strong><small>${i===0?'Start your company':`${s.districts} active districts and ${s.subscribers.toLocaleString()} subscribers`} · ${escapeHtml(s.reward)}</small></div></div>`).join('');
 const challenges=active?`<div class="career-active"><strong>${ceoNames[challenge.kind]}</strong><p>${ceoProgress(challenge).progress}</p><div class="career-progress"><i style="width:${ceoProgress(challenge).percent}%"></i></div><small>${Math.max(0,challenge.deadlineMonth-game.month)} months remain · ${ceoRewards[challenge.kind]}</small></div>`:
   challenge?.status==='won'||challenge?.status==='expired'?`<p>Your last challenge ${challenge.status==='won'?'was completed!':'expired.'} ${game.month<career.nextChallengeMonth?`You can start another in ${career.nextChallengeMonth-game.month} months.`:'Choose a new objective below.'}</p>`:'';
 const options=available?`<div class="career-options"><button data-ceo-start="growth" class="decision-button"><strong>📈 Subscriber Sprint</strong><small>Grow your subscribers by at least 40% (minimum 80). ${ceoRewards.growth}.</small></button><button data-ceo-start="profit" class="decision-button"><strong>💰 Profitability Push</strong><small>Reach your personalized cash-flow target for two consecutive months. ${ceoRewards.profit}.</small></button><button data-ceo-start="dominance" class="decision-button"><strong>🏁 Market Dominance</strong><small>Win a larger share of your strongest active district. ${ceoRewards.dominance}.</small></button></div>`:!districts?'<p>Connect your first district to unlock CEO Challenges.</p>':'';
 openModal('🏆 Company Career',`<div class="career-overview"><strong>${escapeHtml(stage.name)}</strong><small>${districts} active districts · ${subs.toLocaleString()} subscribers · ${career.challengesWon} CEO Challenge${career.challengesWon===1?'':'s'} won</small>${next?`<p>Next rank: ${escapeHtml(next.name)} requires ${next.districts} districts and ${next.subscribers.toLocaleString()} subscribers.</p>`:'<p>Highest rank achieved! Keep growing your network empire.</p>'}</div><div class="career-ranks">${stages}</div><h3 class="career-subtitle">🎯 CEO Challenges</h3><p>Choose one optional 18-month objective. Rewards are virtual game power-ups. Casual mode has no penalty on expiry; Balanced mode loses 5 reputation points if a goal expires.</p>${challenges}${options}`);
 $('modal-content').querySelectorAll('[data-ceo-start]').forEach(b=>b.addEventListener('click',()=>{try{game=startCEOChallenge(game,b.dataset.ceoStart);render();save();showCareer();toast(`${ceoNames[b.dataset.ceoStart]} started!`);}catch(err){toast(err.message);}}));
}
const victoryControl=document.createElement('button');
victoryControl.id='victory-control';victoryControl.className='management-stat rival-control victory-control';victoryControl.type='button';victoryControl.dataset.mobileDestination='more';
victoryControl.setAttribute('aria-label','View campaign victory tracks and progress');
document.querySelector('#career-control').before(victoryControl);
victoryControl.addEventListener('click',showVictoryFramework);

function showVictoryFramework(){
 if(!game)return;
 const goals=victoryProgress(game),won=goals.filter(t=>t.earnedMonth!==undefined).length;
 const html=goals.map(goal=>{
  const earned=goal.earnedMonth!==undefined,percent=Math.round(goal.progress*100);
  return `<section class="victory-goal ${earned?'earned':''}"><div class="victory-goal-head"><span class="victory-goal-icon">${goal.icon}</span><div><strong>${escapeHtml(goal.name)}</strong><small>${earned?`✓ Earned in month ${goal.earnedMonth}`:goal.requiredMonths>1?`${goal.streak} / ${goal.requiredMonths} qualifying months${goal.eligible?' · currently qualifying':' · conditions not met'}`:'Complete the conditions below'}</small></div><b>${earned?'✓':`${percent}%`}</b></div><div class="victory-progress"><i style="width:${percent}%"></i></div><p>${escapeHtml(goal.detail)}</p></section>`;
 }).join('');
 openModal('🏁 Campaign Victory Framework',`${game.victoryPreviewEnabled?'<div class="victory-qa-notice">🧪 TEMPORARY VICTORY PREVIEW · Targets are intentionally reduced to test the finale. Preview victories will be removed when normal thresholds return; company progress is safe.</div>':''}<div class="victory-intro"><strong>${won} of 5 victory tracks earned</strong><p>Build a company that leads its markets, finances growth responsibly, cares for neighborhoods, expands across regions, and runs a reliable network. Milestones stay earned once completed.</p><p>${game.victoryPreviewEnabled?'For this test, connect one district, gain one subscriber, and retain at least $1 cash. All five tracks can then complete after one game month.':'Most goals require 12–18 consecutive qualifying months; losing the conditions resets that track’s current streak. Casual mode has lower financial and customer thresholds.'}</p></div><div class="victory-goals">${html}</div><p class="victory-finale-hint">${won===5?'🏆 Your five-track campaign victory is complete. Your legacy remains available to revisit.':'Earn all five tracks to qualify for the campaign victory. You can continue building after that.'}</p>${game.victory?.finale?.disposition==='endless'?'<button id="legacy-replay" class="secondary-button full" type="button">🏆 Revisit company legacy ↗</button>':''}`);
 $('legacy-replay')?.addEventListener('click',showLegacyReport);
}
function legacyReportHtml(){
 const legacy=game.victory.finale.legacy;
 const stats=[['👥','CUSTOMERS',legacy.subscribers.toLocaleString()],['💵','CASH RESERVES',money(legacy.cash)],['📈','MONTHLY REVENUE',money(legacy.monthlyRevenue)],['🏙','DISTRICTS',legacy.districts.toLocaleString()],['🗺','REGIONS',legacy.regions.toLocaleString()],['💚','CUSTOMER HAPPINESS',`${Math.round(legacy.satisfaction)}%`],['⭐','REPUTATION',`${legacy.reputation} / 100`],['🤝','ACQUISITIONS',legacy.acquisitions.toLocaleString()]];
 return `<div class="legacy-brand"><div class="legacy-laurel">🏆</div><div class="legacy-overline">THE NETWORK TYCOON HALL OF FAME</div><h3>${escapeHtml(legacy.companyName)}</h3><p>${escapeHtml(legacy.cityName)} · Victory in Month ${legacy.month} · Year ${Math.ceil(legacy.month/12)}</p></div><div class="legacy-stat-grid">${stats.map(([icon,label,value])=>`<div><span>${icon} ${label}</span><strong>${value}</strong></div>`).join('')}</div><div class="legacy-tracks">${victoryProgress(game).map(goal=>`<span>${goal.icon} ${escapeHtml(goal.name)}</span>`).join('')}</div><p class="legacy-message">From one neighborhood to a thriving regional company, your decisions shaped the city. Your five campaign victories are permanently part of this company's history.</p>`;
}
function showLegacyReport(){
 if(!game?.victory?.finale)return;
 openModal('🏆 Your Company Legacy',legacyReportHtml());
 $('modal').classList.add('finale-celebration');$('modal-art').textContent='🏆';

}
function showGrandFinale(){
 if(!game?.victory?.finale||game.victory.finale.disposition!=='pending')return;
 const confetti=Array.from({length:65},(_,i)=>`<i style="--i:${i};--x:${Math.round((Math.random()-.5)*500)}px;--y:${Math.round(80+Math.random()*280)}px;--h:${(i*53)%360}deg"></i>`).join('');
 openModal('🎆 YOU WON NETWORK TYCOON!',`<div class="confetti-burst" aria-hidden="true">${confetti}</div><div class="finale-hero"><span>★ FIVE VICTORY TRACKS COMPLETE ★</span><strong>YOU BUILT A LEGACY</strong><span class="finale-sparkles" aria-hidden="true">✦ ★ ✦ ★ ✦</span></div><div class="finale-actions finale-actions-primary"><button id="finale-endless" class="primary-button" type="button">♾ Enter Endless Mode<small>Keep your company, territories, and save</small></button><button id="finale-restart" class="secondary-button" type="button">🌱 Start a new company<small>Begin a fresh campaign</small></button></div><p class="finale-scroll-hint">↓ Your Hall of Fame legacy is below</p>${legacyReportHtml()}`);
 $('modal').classList.add('celebration','finale-celebration');$('modal-art').textContent='🏆';$('modal-scroll').scrollTop=0;
 $('finale-endless').addEventListener('click',()=>{game=enterEndlessMode(game);save();render();$('modal').classList.add('hidden');$('modal').classList.remove('celebration','finale-celebration');toast('♾ Endless Mode unlocked. Your legacy is safe in Campaign Goals.');});
 $('finale-restart').addEventListener('click',showFinaleNewGameConfirmation);
}
function showFinaleNewGameConfirmation(){
 openModal('🌱 Start a new company?',`<p>Starting over will <strong>replace your current saved company</strong>, including its territories and completed campaign. You can stay in Endless Mode to keep building instead.</p><div class="finale-actions"><button class="secondary-button" id="finale-reconsider" type="button">← Keep my company</button><button class="primary-button" id="finale-confirm-new" type="button">Erase save and return to start</button></div>`);

 $('finale-reconsider').addEventListener('click',showGrandFinale);
 $('finale-confirm-new').addEventListener('click',()=>{$('modal').classList.add('hidden');$('modal').classList.remove('celebration','finale-celebration');goHome();});
}
const cardIcons={leaf:'🍃',ridge:'⛰️',permit:'🏛️',water:'🌊'};
const cardNames={leaf:'Green route',ridge:'Mountain crossing',permit:'Permit review',water:'Underwater construction'};
// Warn when a build would leave too little cash to cover running costs until customers arrive.
function buildRunwayWarning(cost,months){
 if(!game||game.mode!=='balanced')return '';
 const earning=game.districts.some(d=>d.status==='active'||d.status==='upgrading');
 const monthly=Math.max(game.history.at(-1)?.operatingExpenses??0,(850+2400*game.staff)*(campaignScenarios[game.scenario??'classic']?.operatingFactor??1));
 const need=Math.round(monthly*(earning?3:months+3)/1000)*1000,left=game.cash-cost;
 if(left>=need)return '';
 return `<p class="flip-rule" role="note" style="color:#9a3412;font-weight:700">⚠️ This leaves ${money(Math.max(0,left))}. ${earning?'Three months of running costs':'Running costs until your first customers arrive'} come to about ${money(need)}. If cash stays below zero, the company can go bankrupt.</p>`;
}
function showConstructionPlanner(id,technology,conversion,lastFlipped=-1){
 if(!game||game.bankrupt)return;
 const deck=constructionCards(game,id,conversion),draws=constructionFlips(game,id,conversion),quick=quoteConstruction(game,id,technology,conversion);
 const quote=draws.length?quoteConstruction(game,id,technology,conversion,{useFlips:true}):quick;
 const cards=deck.map((kind,i)=>{const revealed=draws.includes(i),impact=cardImpact[kind],signed=`${impact>0?'+':''}${impact}%`;
  return `<button type="button" class="flip-card ${revealed?'is-revealed':''} ${lastFlipped===i?'just-flipped':''}" data-flip-index="${i}" ${revealed||draws.length>=5?'disabled':''} aria-label="${revealed?`${cardNames[kind]} ${signed}`:'Flip mystery construction card'}"><span class="flip-card-inner"><span class="flip-card-back"><span>?</span><small>FLIP</small></span><span class="flip-card-front ${kind}"><span>${cardIcons[kind]}</span><small>${signed}</small></span></span></button>`;}).join('');
 const impactText=quote.adjustment<0?`SAVE ${money(-quote.adjustment)}`:quote.adjustment>0?`EXTRA ${money(quote.adjustment)}`:'AT BASELINE';
 const status=draws.length?`<div class="flip-results"><span class="flip-result-label">NEW BUILD PRICE</span><strong>${money(quote.cost)}</strong><b class="${quote.adjustment<=0?'positive':'negative'}">${impactText} · ${Math.abs(quote.percentAdjustment)}%</b><small>${draws.length} / 5 cards · ${5-draws.length} left</small></div>`:'<div class="flip-results pending"><strong>🎴 Flip to change the price</strong><small>Up to 5 flips · stop when you like the offer</small></div>';
 openModal(`🏗️ Build · ${byId(id).name}`,`<div class="flip-purchase-head"><span class="flip-tech-icon ${technology}" aria-hidden="true">${glyph[technology]}</span><div class="flip-tech-copy"><strong>${technologies[technology].name}</strong><small>${quick.months} month${quick.months===1?'':'s'} to connect</small></div><div class="flip-base-price"><small>QUICK BUILD</small><strong>${money(quick.cost)}</strong></div></div><div class="flip-board" role="group" aria-label="12 construction price cards">${cards}</div><div class="flip-legend" aria-label="Card effects"><span>🍃 Save 3%</span><span>⛰️ +1.5%</span><span>🏛️ +2%</span><span>🌊 +7%</span></div>${status}<p class="flip-rule">Quick Build keeps the base price. First flip starts a new offer.</p>${buildRunwayWarning(quote.cost,quick.months)}<div class="route-actions">${draws.length?'':`<button id="route-quick" type="button" class="secondary-button" ${!canFundPurchase(quick.cost)?'disabled':''}>Quick Build · ${money(quick.cost)}</button>`}<button id="route-approve" type="button" class="primary-button" ${!draws.length||!canFundPurchase(quote.cost)?'disabled':''}>✓ Build · ${money(quote.cost)}</button></div>`);
 $('modal').classList.add('construction-planner-modal');
 const panel=$('modal-content');panel.querySelectorAll('[data-flip-index]').forEach(b=>b.addEventListener('click',()=>{try{const i=Number(b.dataset.flipIndex);game=revealConstructionCard(game,id,conversion,i);save();showConstructionPlanner(id,technology,conversion,i);}catch(err){toast(err.message);}}));
 const approve=chosen=>{const approvedCost=chosen?quote.cost:quick.cost;confirmPurchaseFunding(conversion?'Fast Fiber conversion':`${technologies[technology].name} network`,approvedCost,()=>{try{game=conversion?upgradeTechnology(game,id,chosen):build(game,id,technology,chosen);selected=id;if(game.experience==='story'&&game.storyCampaign?.guideStep===10)game.storyCampaign.guideStep=11;render();save();$('modal').classList.add('hidden');const d=localDistrict(id);toast(`${technologies[technology].name} launched for ${money(approvedCost)} · ${d.monthsRemaining} months.`);}catch(err){toast(err.message);}});};
 panel.querySelector('#route-quick')?.addEventListener('click',()=>{if(game?.experience==='story'&&game.storyCampaign?.guideStep===10)$('story-coach')?.remove();approve(undefined);});
 if(game?.experience==='story'&&game.storyCampaign?.guideStep===10)requestAnimationFrame(renderStoryCoach);
 panel.querySelector('#route-approve').addEventListener('click',()=>approve({useFlips:true}));
}
const opportunityTypes={housing:{icon:'🏗️',name:'Housing developments',hint:'Bid for exclusive neighborhood access'},contract:{icon:'🏢',name:'Business contracts',hint:'Pursue commercial customers'},grant:{icon:'🏛️',name:'Broadband grants',hint:'Apply for expansion funding'},opportunity:{icon:'🤝',name:'Local opportunities',hint:'Explore new market partnerships'},labor:{icon:'👷',name:'Workforce decisions',hint:'Manage staffing and construction delays'},downturn:{icon:'📉',name:'Economic pressures',hint:'Protect margins and subscriber retention'},competitor:{icon:'⚔️',name:'Rival challenges',hint:'Defend your customers and territory'}};
function showOpportunityDesk(filter='all'){
 const alerts=game.boardAlerts??[],repairs=game.districts.filter(d=>d.deferredRepair);
 const groups=Object.entries(opportunityTypes).map(([type,info])=>({type,...info,count:alerts.filter(a=>a.type===type).length}));
 const tabs=[{type:'all',icon:'⚑',name:'All',count:alerts.length+repairs.length},...groups.filter(g=>g.count),{type:'repairs',icon:'🔧',name:'Repairs',count:repairs.length}];
 const visible=filter==='repairs'?[]:alerts.filter(a=>filter==='all'||a.type===filter).sort((a,b)=>a.createdMonth-b.createdMonth);
 const entries=visible.map(a=>{const info=opportunityTypes[a.type]??{icon:'⚑',name:'District alert'},age=Math.max(0,game.month-a.createdMonth),monthsLeft=Math.max(0,6-age);
   return `<article class="opportunity-entry"><div class="opportunity-entry-head"><strong>${info.icon} ${escapeHtml(a.title)}</strong><span>${monthsLeft} mo left</span></div><p>${escapeHtml(byId(a.districtId)?.name??'District')} · ${escapeHtml(a.description)}</p><button class="secondary-button" type="button" data-opportunity-alert="${a.id}">Review options →</button></article>`;
 }).join('');
 const repairEntries=(filter==='all'||filter==='repairs'?repairs:[]).map(d=>`<article class="opportunity-entry"><div class="opportunity-entry-head"><strong>🔧 ${escapeHtml(d.deferredRepair.title)}</strong><span>Outstanding</span></div><p>${escapeHtml(byId(d.id).name)} · ${money(d.deferredRepair.cost)} remaining · ${d.deferredRepair.monthsDeferred} month(s) deferred</p><button class="secondary-button" type="button" data-opportunity-repair="${d.id}">Manage repairs →</button></article>`).join('');
 const tabsHtml=tabs.map(t=>`<button class="opportunity-tab ${filter===t.type?'selected':''}" type="button" data-opportunity-filter="${t.type}" aria-pressed="${filter===t.type}">${t.icon} ${t.name} <b>${t.count}</b></button>`).join('');
 const summary=groups.filter(g=>g.count).map(g=>`${g.icon} ${g.count} ${g.name.toLowerCase()}`).join(' · ');
 openModal('⚑ Opportunity Desk',`<p>Review district decisions in one place. Map icons remain available for direct access. Offers expire after six game months, and time resumes when you close this panel and press Play.</p><div class="opportunity-tabs" role="group" aria-label="Filter district opportunities">${tabsHtml}</div><p class="opportunity-summary">${summary||'No open bids or market events right now.'}${repairs.length?` · 🔧 ${repairs.length} repair${repairs.length===1?'':'s'}`:''}</p><div class="opportunity-list">${entries}${repairEntries}${!entries&&!repairEntries?'<div class="opportunity-empty">Nothing needs attention in this category. Keep expanding and check back as new events appear.</div>':''}</div>`);
 $('modal-content').querySelectorAll('[data-opportunity-filter]').forEach(b=>b.addEventListener('click',()=>showOpportunityDesk(b.dataset.opportunityFilter)));
 $('modal-content').querySelectorAll('[data-opportunity-alert]').forEach(b=>b.addEventListener('click',()=>{opportunityDeskReturnFilter=filter;openBoardAlert(Number(b.dataset.opportunityAlert));}));
 $('modal-content').querySelectorAll('[data-opportunity-repair]').forEach(b=>b.addEventListener('click',()=>{opportunityDeskReturnFilter=filter;showRepairOptions(b.dataset.opportunityRepair);}));
}
function showShop(){
 const items=[
  {id:'tropical',icon:'🏝️',name:'Tropical Paradise',desc:'Turquoise lagoon, sunny sand and tropical accents.',kind:'theme'},
  {id:'mountain',icon:'🏔️',name:'Mountain Villas',desc:'Alpine peaks, pine forests and cool mountain colors.',kind:'theme'},
  {id:'wrenches',icon:'🔧',name:'Builder Wrench Pack',desc:'Two wrenches. Each removes one month from an active build or fiber conversion.',kind:'boost'},
  {id:'repairKit',icon:'🧰',name:'Rapid Response Kit',desc:'One use: complete a deferred repair for half its remaining cash cost.',kind:'boost'},
  {id:'creditBoost',icon:'🏦',name:'Credit Confidence',desc:'One use: +15 percentage points on a loan application of your chosen amount.',kind:'boost'},
  {id:'marketing',icon:'📣',name:'Neighborhood Buzz',desc:'Increase subscriber acquisition by 25% for three months.',kind:'boost'}
 ];
 const owned=id=>game.shop.unlockedThemes.includes(id),themeButton=id=>owned(id)?`<button class="shop-action" data-theme="${id}" ${game.shop.theme===id?'disabled':''}>${game.shop.theme===id?'✓ Active theme':'Apply theme'}</button>`:`<button class="shop-action" data-buy="${id}" ${!canFundPurchase(shopPrices[id])?'disabled':''}>Unlock · ${money(shopPrices[id])} · cash + loan</button>`;
 const cards=items.map(item=>`<article class="shop-item ${item.kind} ${item.id}"><div class="shop-icon">${item.icon}</div><div class="shop-detail"><strong>${item.name}</strong><p>${item.desc}</p></div>${item.kind==='theme'?themeButton(item.id):`<button class="shop-action" data-buy="${item.id}" ${!canFundPurchase(shopPrices[item.id])?'disabled':''}>Buy · ${money(shopPrices[item.id])} · cash + loan</button>`}</article>`).join('');
 openModal('🛍 Tycoon Shop',`<div class="shop-intro"><p>Invest your <strong>in-game cash</strong> in city styles and strategic advantages. No real-money purchases.</p><strong>Available: ${money(game.cash)}</strong></div><div class="shop-inventory">🔧 ${game.shop.wrenches} wrenches &nbsp; 🧰 ${game.shop.repairKits} repair kits &nbsp; 🏦 ${game.shop.creditBoosters} credit boosts &nbsp; 📣 ${game.shop.marketingMonths} marketing months</div><div class="shop-grid">${cards}</div><p class="shop-footnote">Themes unlock permanently for this company. Power-ups are consumable and all prices use virtual cash.</p>`);
 document.querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.buy;confirmPurchaseFunding('Tycoon Shop',shopPrices[id],()=>{try{game=buyShopItem(game,id);render();save();showShop();toast('Purchase complete!');}catch(err){toast(err.message);}});}));
 document.querySelectorAll('[data-theme]').forEach(b=>b.addEventListener('click',()=>{try{game=selectTheme(game,b.dataset.theme);render();save();showShop();toast('City theme applied!');}catch(err){toast(err.message);}}));
}
function showFinancing(){if(activeLoanCount(game)>=3){toast('Three active loans is the maximum.');return;}
 if(game.cash<loanApplicationFee){toast(`You need ${money(loanApplicationFee)} to apply.`);return;}
 const amounts=loanAmounts(game);let amount=amounts[Math.min(1,amounts.length-1)],boosted=false;
 const draw=()=>{const odds=Math.min(.98,financeOdds(game,amount)+(boosted?.15:0));
  $('modal-content').innerHTML=`<p>Choose how much capital to request. Lender limits grow with your cash reserve; larger requests and existing debt can still make approval harder.</p><div class="choice-graphic">🏦 <span>${activeLoanCount(game)} / 3 ACTIVE LOANS</span> 💵</div><div class="available-capital"><div class="available-capital-label"><span>AVAILABLE BORROWING POWER</span><small>20% of available cash, with a $100,000 minimum facility</small></div><strong>${money(amounts.at(-1)??0)}</strong></div><p>Current cash: <strong>${money(game.cash)}</strong>. Nonrefundable application fee: <strong class="negative">${money(-loanApplicationFee)}</strong> on every submission, including denials.</p><div class="loan-amounts">${amounts.map(n=>`<button class="loan-amount ${amount===n?'selected':''}" data-loan-amount="${n}">${money(n)}</button>`).join('')}</div><p>Estimated approval: <strong>${Math.round(odds*100)}%</strong> · 8% APR · 36-month repayment</p>${game.shop.creditBoosters?`<label class="loan-boost"><input type="checkbox" id="loan-credit-boost" ${boosted?'checked':''}> Apply Credit Confidence (+15 points, consumes one boost)</label>`:''}`;
  const choices=$('modal-choices');choices.classList.remove('hidden');choices.innerHTML=`<button class="decision-button positive-choice" id="submit-loan"><strong>📋 Submit ${money(amount)} application</strong><small>Pay ${money(loanApplicationFee)} now · Approval not guaranteed</small></button><button class="decision-button" id="cancel-loan"><strong>Not now</strong><small>Return to managing your network without a fee</small></button>`;
  $('modal-content').querySelectorAll('[data-loan-amount]').forEach(b=>b.addEventListener('click',()=>{amount=Number(b.dataset.loanAmount);draw();}));
  $('loan-credit-boost')?.addEventListener('change',e=>{boosted=e.target.checked;draw();});
  $('cancel-loan').addEventListener('click',()=>$('modal').classList.add('hidden'));
  $('submit-loan').addEventListener('click',()=>{try{
   const outcome=applyFinancingOutcome(game,Math.random(),amount,boosted),message=outcome.approved
    ?`Your lender approved ${money(amount)} in new capital. The ${money(loanApplicationFee)} application fee was deducted. Monthly principal and interest payments begin next month. You now have ${activeLoanCount(outcome.state)} of 3 available loan slots in use.`
    :`The credit committee declined your ${money(amount)} proposal. The ${money(loanApplicationFee)} fee is nonrefundable. Improve your cash flow or request a smaller loan before trying again.`;
   commitDecisionReveal(outcome.state,{outcome:outcome.approved?'approved':'denied',heading:'Lender application decision',message});
  }catch(err){toast(err.message);}});
 };
 openModal('🏦 Pitch the lender','');draw();
}
let storageWarningShown=false,activeDecisionRevealController=null;
function tickStoryPlaytime(now=Date.now()){const state=game?.storyCampaign,active=Boolean(game?.experience==='story'&&state&&!state.complete);if(!active){storyTimingEnabled=false;storyActiveSince=now;storyTimingPersistAt=now;return 0;}if(!storyTimingEnabled){storyTimingEnabled=true;storyActiveSince=now;storyTimingPersistAt=now;return 0;}const elapsed=Math.max(0,Math.min(10000,now-storyActiveSince));storyActiveSince=now;if(!elapsed)return 0;state.activePlayMs=(state.activePlayMs??0)+elapsed;state.chapterPlayMs??={};const chapter=String(Math.max(1,state.chapter??1));state.chapterPlayMs[chapter]=(state.chapterPlayMs[chapter]??0)+elapsed;return elapsed;}
function storyDurationLabel(milliseconds){const minutes=Math.floor(Math.max(0,milliseconds||0)/60000),hours=Math.floor(minutes/60),remaining=minutes%60;if(hours)return hours+' hr'+(hours===1?'':'s')+' '+remaining+' min';return minutes?minutes+' min':milliseconds>0?'<1 min':'Not recorded';}
function storyChapterTimingRows(state){return Object.entries(state.chapterPlayMs??{}).sort((a,b)=>Number(a[0])-Number(b[0])).map(([number,milliseconds])=>{const chapter=storyChapters[Number(number)-1];return chapter?'<li><span>Chapter '+number+' · '+escapeHtml(chapter.title)+'</span><strong>'+storyDurationLabel(milliseconds)+'</strong></li>':'';}).filter(Boolean).join('');}
function save(){tickStoryPlaytime();syncLegacy();try{localStorage.setItem(savedKey,serialize(game));storageWarningShown=false;}catch{if(!storageWarningShown){storageWarningShown=true;toast('Browser storage unavailable; game may not be saved.');}}}
function presentPendingDecisionReveal(){
 const receipt=game?.pendingDecisionReveal;if(!receipt||activeDecisionRevealController)return;
 const remainingMs=Math.max(0,5000-(Date.now()-receipt.submittedAt)),controller=new AbortController();activeDecisionRevealController=controller;
 openModal(receipt.heading,'<div id="decision-reveal-mount"></div>');
 const close=$('modal-close');close.disabled=false;close.title='Close';close.setAttribute('aria-label','Close dialog');
 showDecisionReveal({mount:$('decision-reveal-mount'),outcome:receipt.outcome,heading:receipt.heading,message:receipt.message,transactionId:receipt.transactionId,durationMs:remainingMs,signal:controller.signal,reducedMotion:shouldReduceMotion()}).then(result=>{
  if(activeDecisionRevealController===controller)activeDecisionRevealController=null;
  if(result.displayed&&game?.pendingDecisionReveal?.transactionId===receipt.transactionId){game.pendingDecisionReveal=null;save();}
 });
}
function commitDecisionReveal(state,{outcome,heading,message}){
 if(state.pendingDecisionReveal)return;
 game=state;game.pendingDecisionReveal={transactionId:globalThis.crypto?.randomUUID?.()??`decision-${Date.now()}-${Math.random().toString(36).slice(2)}`,outcome,heading,message,submittedAt:Date.now()};
 render();save();presentPendingDecisionReveal();
}
function showGame(){stopTime();if(game.arcadeActive){game.arcadeActive=undefined;toast('Unfinished arcade attempt forfeited.');}game=configureVictoryPreview(game,TEMP_VICTORY_PREVIEW);game.appearance=normalizeAppearance(game.appearance??{...appearance,palette:game.uiPalette??appearance.palette});game.uiPalette=game.appearance.palette;appearance={...game.appearance};saveAppearance();$('home').classList.add('hidden');$('setup').classList.add('hidden');$('game').classList.remove('hidden');setMobileView(mobileLayout()?'map':game.experience==='story'&&game.storyCampaign?.guideStep?'map':'board',{scroll:false});save();window.scrollTo(0,0);render();if(game.pendingDecisionReveal)presentPendingDecisionReveal();else if(game.bankrupt)showBankruptcy();else if(victoryFinalePending(game))showGrandFinale();else if(!showNextRecoveryNotice()&&!presentPendingAcquisitionNotice()&&!presentPeopleMoodNotice()&&!presentNextFacilityNotice()){if(!presentPendingRecruitmentOffer()&&!presentPendingInfrastructureUpgradeOffer()&&!presentSpeedWave())presentYearReview();}announceClockUpdate();}

function updateWorldHeartbeat(){
 const current=game.month,season=seasonForMonth(current),monthAdvanced=worldHeartbeatMonth!==null&&current>worldHeartbeatMonth,seasonChanged=worldHeartbeatSeason!==null&&season.id!==worldHeartbeatSeason&&current>worldHeartbeatMonth;
 const beat=$('world-beat'),icon=$('world-season-icon'),copy=$('world-beat-text');beat.dataset.season=season.id;icon.textContent=season.icon;icon.title=season.name;
 const activeRepairs=game.districts.filter(d=>d.outageMonths>0||d.deferredRepair).length,builds=game.districts.filter(d=>d.status==='building'||d.status==='upgrading').length,ledger=game.history.at(-1),subscribers=game.districts.reduce((n,d)=>n+d.subscribers,0);
 let message='Your city is ready to grow';
 if(game.pendingDecision||game.pendingRecruitmentOffer||game.pendingInfrastructureUpgradeOffer)message='A company decision is ready';
 else if(seasonChanged&&current>0&&((current-1)%3===0))message=`${season.name} arrives in ${game.cityName}`;
 else if(activeRepairs)message=`Restoration crews active in ${activeRepairs} district${activeRepairs===1?'':'s'}`;
 else if(builds)message=`Crews at work in ${builds} district${builds===1?'':'s'}`;
 else if(monthAdvanced&&ledger?.subscriberAdds>0)message=`+${ledger.subscriberAdds.toLocaleString()} customers joined this month`;
 else if(subscribers)message=`Network serving ${subscribers.toLocaleString()} customers`;
 copy.textContent=message;beat.title=`${season.name} · ${message}`;beat.classList.toggle('is-running',timeMode!=='paused');
 if(monthAdvanced){beat.classList.remove('is-ticking');void beat.offsetWidth;beat.classList.add('is-ticking');clearTimeout(beat._tickTimer);beat._tickTimer=setTimeout(()=>beat.classList.remove('is-ticking'),720);if(seasonChanged){icon.classList.remove('season-change');void icon.offsetWidth;icon.classList.add('season-change');clearTimeout(icon._seasonTimer);icon._seasonTimer=setTimeout(()=>icon.classList.remove('season-change'),850);}}
 worldHeartbeatMonth=current;worldHeartbeatSeason=season.id;
}
function renderTime(){if(!game)return;const current=game.month,year=Math.floor(Math.max(0,current-1)/12)+1,yearMonth=current?((current-1)%12)+1:0,progress=current?yearMonth:0;updateWorldHeartbeat();
 renderSeasonBand();renderWeek();
 const builds=game.districts.filter(d=>(d.status==='building'||d.status==='upgrading')&&d.monthsRemaining>0).sort((a,b)=>a.monthsRemaining-b.monthsRemaining);
 const active=game.districts.some(d=>d.status==='active'||d.status==='upgrading');
 const candidates=builds.length?[{months:builds[0].monthsRemaining,label:`${byId(builds[0].id).name} · ${builds[0].monthsRemaining} mo`}]:[];
 const rivalCadence=game.mode==='casual'?6:4,competition=rivalCadence-current%rivalCadence;
 candidates.push({months:competition,label:`Rival market cycle · ${competition} mo`});
 const rivalBuilds=(game.rivals??[]).flatMap(r=>r.projects.filter(p=>p.status!=='active'));
 if(rivalBuilds.length){const soon=Math.min(...rivalBuilds.map(p=>p.monthsRemaining));candidates.push({months:soon,label:`Rival network activation · ${soon} mo`});}
 if(active){const world=current<5?5-current:6-(current-5)%6,community=9-current%9;
  candidates.push({months:world,label:`Major opportunity · ${world} mo`},{months:community,label:`Community event · ${community} mo`});}
 candidates.sort((a,b)=>a.months-b.months);

 if(game.experience==='story'&&!game.storyCampaign?.complete){}else{if(game.experience==='story')$('time-feedback').textContent='Story complete. Keep building or play at your own pace.';}
 for(const b of document.querySelectorAll('[data-pace]')){const active=b.dataset.pace===timePace;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}
 const blocked=game.bankrupt||Boolean(game.pendingDecision||game.pendingRecruitmentOffer||game.pendingInfrastructureUpgradeOffer);
}

const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={},children=[]){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));for(const c of children)e.appendChild(c);return e;}
function building(x,y,kind,status,index,id,impaired){
 // Map buildings use the road's palette: the same walls and roofs you drive past (seeded by the
 // neighborhood id). Not connected or in an outage: muted and dark windows.
 const connected=status==='active'||status==='upgrading',developing=status==='building'||status==='upgrading',mute=!connected||impaired;
 const commercial=kind==='business',apartments=kind==='mdu',rural=kind==='rural';
 const w=commercial?25:apartments?23:rural?17:20,h=commercial?37+(index%3)*8:apartments?34+(index%2)*6:rural?14+(index%2)*5:21+(index%2)*4;
 const parts=id?dvDistrictParts(id,kind).filter(q=>q.k==='house'||q.k==='tower'||q.k==='shop'||q.k==='barn'):[],p0=parts.length?parts[index%parts.length]:{k:apartments?'tower':commercial?'shop':'house',s:(index*.37)%1},p=rural&&index>0?{k:'house',s:(p0.s+index*.31)%1}:p0;
 const winter=seasonForMonth(game.month).id==='winter',C=(c,m=1)=>{let v=dvDk(c,m);if(mute)v=dvMixA(v,[205,199,187],.65);return`rgb(${v.map(n=>Math.round(Math.min(255,n))).join(',')})`;};
 let wall,roof,flat=true;if(p.k==='tower'){wall=dvTowers[(p.s*6)|0];roof=dvDk(wall,.74);}else if(p.k==='shop'){wall=dvWalls[(p.s*7)|0];roof=dvAwn[(p.s*41|0)%4];}else if(p.k==='barn'){wall=[178,56,48];roof=[88,76,72];flat=false;}else{wall=dvWalls[(p.s*7)|0];roof=dvRoofs[(p.s*97%1*5)|0];flat=false;}
 if(winter&&!flat)roof=[246,248,251];
 const g=svg('g',{class:'world-building'}),poly=(pts,fill)=>g.append(svg('polygon',{points:pts.map(q=>q.map(n=>n.toFixed(1)).join(',')).join(' '),fill}));
 const F=(u,v)=>[x+15+u*w,y+11-u*10-v*(h+1)],L=(u,v)=>[x+u*15,y+u*11-v*h];
 g.append(svg('ellipse',{cx:x+13,cy:y+8,rx:w+13,ry:8,fill:'#3d5a52',opacity:.14}));
 poly([L(0,0),L(1,0),L(1,1),L(0,1)],C(wall,1.04));poly([F(0,0),F(1,0),F(1,1),F(0,1)],C(wall,.8));
 if(flat){poly([[x,y-h],[x+w,y-h-9],[x+w+15,y-h],[x+15,y-h+10]],C(roof,1.1));}
 else{const rh=Math.max(7,h*.42),aL=[x+7.5,y-h+5-rh],aR=[aL[0]+w,aL[1]-10];poly([[x,y-h],aL,aR,[x+w,y-h-9]],C(roof,.82));poly([[x+15,y-h+10],[x+w+15,y-h],aR,aL],C(roof,1));poly([[x,y-h],[x+15,y-h+10],aL],C(wall,1.08));}
 const lit=connected&&!impaired,glass=lit?'#ffd98a':mute?'#9eaaa8':'#a9c3d4';
 if(p.k==='tower'){for(let r=0;r<3;r++)for(let q=0;q<3;q++){const u0=.12+q*.29,v0=.18+r*.25;poly([F(u0,v0),F(u0+.16,v0),F(u0+.16,v0+.14),F(u0,v0+.14)],(lit&&(r+q+index)%3)?glass:mute?'#8e9a9b':'#7f9bb5');}}
 else if(p.k==='shop'){poly([F(.06,.42),F(.94,.42),F(.94,.58),F(.06,.58)],C(roof,1));poly([F(.12,.06),F(.88,.06),F(.88,.38),F(.12,.38)],lit?'#ffd28c':'#55636f');}
 else{poly([L(.25,.42),L(.7,.42),L(.7,.72),L(.25,.72)],glass);poly([F(.35,0),F(.5,0),F(.5,.55),F(.35,.55)],C(dvDoors[(p.s*53|0)%6]));poly([F(.65,.42),F(.85,.42),F(.85,.7),F(.65,.7)],glass);}
 if(lit&&!flat)g.append(svg('circle',{cx:x+7.5,cy:y-h+1,r:2.4,fill:'#3cecd6'}));
 if(developing&&index===0)g.append(svg('path',{d:`M ${x+23} ${y-h-7} v -18 h 23 m -7 -5 l 7 5 -7 5`,stroke:'#e6a146','stroke-width':2.6,fill:'none'}));
 return g;
}
function worldTree(x,y,theme,scale=1,season='summer'){
 const g=svg('g',{transform:`translate(${x} ${y}) scale(${scale})`});
 g.append(svg('ellipse',{cx:0,cy:3,rx:12,ry:5,fill:'#467a69',opacity:.2}),svg('path',{d:'M 0 1 V -17',stroke:'#846d4f','stroke-width':3}));
 if(theme==='tropical')g.append(svg('path',{d:'M 0 -19 Q -22 -28 -25 -12 Q -7 -24 0 -19 Q 19 -32 27 -17 Q 9 -23 0 -19 Q -5 -38 8 -40 Q 7 -25 0 -19',fill:season==='autumn'?'#80af6f':'#2c9d74'}));
 else if(theme==='mountain')g.append(svg('polygon',{points:'0,-43 -17,-11 17,-11 0,-32 -14,-3 14,-3',fill:season==='winter'?'#bcdad6':'#357c73'}));
 else if(season==='winter')g.append(svg('circle',{cx:0,cy:-25,r:10,fill:'#b5c9c7'}),svg('circle',{cx:8,cy:-31,r:7,fill:'#ebf7f8'}));
 else {const leaves=season==='spring'?['#f6aeca','#edcadc','#acd8a6']:season==='autumn'?['#d89545','#e5b961','#b77343']:['#5ba98a','#79c69a','#3b987e'];g.append(svg('circle',{cx:0,cy:-24,r:15,fill:leaves[0]}),svg('circle',{cx:-10,cy:-19,r:9,fill:leaves[1]}),svg('circle',{cx:9,cy:-28,r:9,fill:leaves[2]}));}
 return g;
}
function worldInfrastructure(cx,cy,technology){
 const g=svg('g',{class:'world-infrastructure','aria-hidden':'true'});
 if(technology==='wireless')g.append(svg('path',{d:`M ${cx-54} ${cy+49} v -34 m -8 34 h 16 m -14 -23 l 12 -11 12 11`,stroke:'#567c80','stroke-width':3,fill:'none'}),svg('circle',{cx:cx-54,cy:cy+13,r:4,fill:'#e6faff'}),svg('path',{d:`M ${cx-65} ${cy+12} q 11 -13 22 0 M ${cx-71} ${cy+6} q 17 -21 34 0`,stroke:'#f3fdff','stroke-width':2,fill:'none'}));
 else if(technology==='coax')g.append(svg('path',{d:`M ${cx-64} ${cy+58} v -27 m 0 6 h 21 m -14 0 v 9`,stroke:'#6c7779','stroke-width':3,fill:'none'}),svg('rect',{x:cx-72,y:cy+42,width:15,height:11,rx:2,fill:'#f3e6ba',stroke:'#b69f6b'}));
 else if(technology==='fiber')g.append(svg('path',{d:`M ${cx-57} ${cy+57} q 17 -22 34 -18 t 40 -18`,stroke:'#bffcf2','stroke-width':5,fill:'none'}),svg('path',{d:`M ${cx-57} ${cy+57} q 17 -22 34 -18 t 40 -18`,stroke:'#1bafa9','stroke-width':2,fill:'none','stroke-dasharray':'4 5'}),svg('rect',{x:cx-63,y:cy+51,width:11,height:12,rx:2,fill:'#2f9c97',stroke:'#e4fff8'}));
 return g;
}
function worldConstruction(cx,cy){
 const g=svg('g',{class:'world-construction','aria-hidden':'true'});
 g.append(svg('rect',{x:cx-69,y:cy+66,width:33,height:12,rx:3,fill:'#df9b4e',stroke:'#fff0cf','stroke-width':1.5}),svg('rect',{x:cx-44,y:cy+60,width:14,height:18,rx:2,fill:'#f8d27e'}));
 for(const x of [cx-60,cx-37])g.append(svg('circle',{cx:x,cy:cy+80,r:4.5,fill:'#46565c'}));
 g.append(svg('path',{d:`M ${cx+56} ${cy+57} v -46 h -24 m 9 0 v 12`,stroke:'#cd8a43','stroke-width':3,fill:'none'}),svg('path',{d:`M ${cx+40} ${cy+24} l -6 7 h 12 z`,fill:'#f0a75a'}));
 const worker=svg('g',{class:'world-worker'});worker.append(svg('circle',{cx:cx+12,cy:cy+68,r:4,fill:'#f6c79a'}),svg('path',{d:`M ${cx+8} ${cy+72} h 8 v 9 h -8 z`,fill:'#ef8f47'}),svg('path',{d:`M ${cx+7} ${cy+66} q 5 -9 10 0`,fill:'#f2c957'}));g.append(worker);
 return g;
}
function worldStreetLife(cx,cy,index){
 const g=svg('g',{class:'world-street-life','aria-hidden':'true'}),car=svg('g',{class:`world-car world-car-${index%2}`});
 car.append(svg('rect',{x:cx-24,y:cy+73,width:19,height:8,rx:3,fill:index%2?'#e8ad66':'#f9fff4',stroke:'#75aaa0','stroke-width':1}),svg('circle',{cx:cx-20,cy:cy+81,r:2,fill:'#4f6265'}),svg('circle',{cx:cx-8,cy:cy+81,r:2,fill:'#4f6265'}));g.append(car);
 for(const [dx,dy] of [[-47,72],[25,67]])g.append(svg('circle',{cx:cx+dx,cy:cy+dy,r:2.6,fill:'#f3c69e'}),svg('path',{d:`M ${cx+dx} ${cy+dy+3} v 6`,stroke:'#536fa0','stroke-width':3,'stroke-linecap':'round'}));
 return g;
}
function showWorldOverview(){
 const count=Math.ceil(game.districts.length/regionSize);
 const cards=Array.from({length:count},(_,region)=>{const ds=game.districts.slice(region*regionSize,(region+1)*regionSize),live=ds.filter(d=>d.status==='active'||d.status==='upgrading'),subs=live.reduce((n,d)=>n+d.subscribers,0),share=ds.length?live.length/ds.length:0,personality=regionPersonality(game,region);
  return `<button type="button" class="world-region-card" data-world-region="${region}" aria-label="Explore region ${region+1}, ${personality.name}, ${live.length} active districts"><span class="world-region-number">REGION ${region+1} · ${personality.name}</span><span class="world-region-landscape"><span>${personality.icon}</span><span>${share>=.75?'🏙️':share>=.35?'🏡':'🌿'}</span><span>📡</span></span><strong>${live.length} / ${ds.length} connected</strong><small>${subs.toLocaleString()} customers · ${Math.round(share*100)}% developed</small><span class="world-region-progress"><i style="width:${Math.round(share*100)}%"></i></span></button>`;}).join('');
 openModal('🌎 Your Growing Network',`<p>Explore each region to see how your company is transforming the city.</p><div class="world-overview-summary"><strong>${game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length} districts connected</strong><span>${count} regions in your territory</span></div><div class="world-overview-grid">${cards}</div><button id="world-open-strategy" class="secondary-button full" type="button">🗺 Open regional strategy</button>`);
 document.querySelectorAll('[data-world-region]').forEach(button=>button.addEventListener('click',()=>{const target=game.districts[Number(button.dataset.worldRegion)*regionSize];if(target){selected=target.id;$('modal-close').click();render();document.querySelector('.map-stage').scrollLeft=0;}}));
 $('world-open-strategy').addEventListener('click',()=>showRegionalManagement());
}
function worldLandmark(cx,cy,landmark,season,growth=0,quality='steady',hasDiscovery=false){
 const g=svg('g',{class:`world-landmark world-landmark-${landmark.type} world-landmark-level-${growth} world-landmark-${quality}`,'aria-hidden':'true','pointer-events':'none'});
 const x=cx+12,y=cy+42;
 g.append(svg('ellipse',{class:'world-landmark-base',cx:x,cy:y+13,rx:25,ry:11,fill:'#316b69',opacity:.18}));
 if(growth>=1){g.append(svg('ellipse',{cx:x,cy:y+7,rx:33,ry:18,fill:'#f8f5dc',stroke:'#fffef1','stroke-width':2,opacity:.82}));
  for(const dx of [-26,26])g.append(svg('circle',{cx:x+dx,cy:y+11,r:4.2,fill:season==='autumn'?'#e59b52':'#f5b9cb',stroke:'#fff7df','stroke-width':1}));}
 if(growth>=2){g.append(svg('path',{d:`M ${x-31} ${y-12} Q ${x} ${y-38} ${x+31} ${y-12}`,stroke:'#e9b95e','stroke-width':4,fill:'none','stroke-linecap':'round'}),
  svg('path',{d:`M ${x-27} ${y-16} v 14 M ${x+27} ${y-16} v 14`,stroke:'#e9b95e','stroke-width':3,fill:'none'}));
  for(const dx of [-21,0,21])g.append(svg('circle',{cx:x+dx,cy:y-20-(dx===0?5:0),r:3,fill:'#ffdf78',stroke:'#fff5da','stroke-width':1}));}
 if(landmark.type==='oak')g.append(svg('path',{d:`M ${x} ${y+9} v -25`,stroke:'#795c3f','stroke-width':5}),svg('circle',{cx:x,cy:y-25,r:15,fill:season==='autumn'?'#c48243':'#4b9e70',stroke:'#eaf3c9','stroke-width':2}),svg('circle',{cx:x-11,cy:y-18,r:9,fill:season==='autumn'?'#d49752':'#67b47c'}),svg('circle',{cx:x+11,cy:y-18,r:9,fill:season==='autumn'?'#b9753c':'#348d68'}));
 else if(landmark.type==='playground')g.append(svg('path',{d:`M ${x-24} ${y+8} v -26 h 3 l 19 19 v 7 M ${x-22} ${y-7} h 18 M ${x+18} ${y-20} v 28 m -8 -24 h 16 m -15 0 l 4 22 m 7 -22 l -4 22`,stroke:'#d27b50','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}),svg('path',{d:`M ${x-25} ${y+10} h 48`,stroke:'#f4d372','stroke-width':4,'stroke-linecap':'round'}));
 else if(landmark.type==='garden')g.append(svg('path',{d:`M ${x-23} ${y+9} q 23 -24 46 0 M ${x-18} ${y+11} q 18 -16 36 0`,stroke:'#78a85e','stroke-width':3,fill:'none'}),svg('circle',{cx:x-16,cy:y-5,r:5,fill:'#eb9aaf',stroke:'#fff5d9','stroke-width':1}),svg('circle',{cx:x,cy:y-11,r:5,fill:'#f1ce65',stroke:'#fff5d9','stroke-width':1}),svg('circle',{cx:x+16,cy:y-5,r:5,fill:'#b294df',stroke:'#fff5d9','stroke-width':1}));
 else if(landmark.type==='waterfront')g.append(svg('ellipse',{cx:x,cy:y+4,rx:27,ry:11,fill:'#7dcdd7',stroke:'#dff9f9','stroke-width':2}),svg('path',{d:`M ${x-17} ${y+7} h 33 m -9 -10 v 17`,stroke:'#a97951','stroke-width':4,fill:'none'}));
 else if(landmark.type==='marina')g.append(svg('ellipse',{cx:x,cy:y+6,rx:29,ry:12,fill:'#70c6d3',stroke:'#e3ffff','stroke-width':2}),svg('path',{d:`M ${x-16} ${y+5} q 13 8 27 0 l -4 7 h -18 z M ${x-3} ${y-21} v 26 m 0 -22 l 14 17 h -14 z M ${x-4} ${y-12} l -10 15 h 10 z`,fill:'#fbf3dd',stroke:'#806a4f','stroke-width':1.5,'stroke-linejoin':'round'}));
 else if(landmark.type==='farm')g.append(svg('path',{d:`M ${x-27} ${y+5} l 16 -7 m 0 15 l 16 -7 m 0 15 l 16 -7`,stroke:'#c79e5a','stroke-width':5,'stroke-linecap':'round'}),svg('path',{d:`M ${x-10} ${y+7} v -17 l 12 -9 13 9 v 19 z M ${x-14} ${y-10} l 16 -12 18 12`,fill:'#d78f55',stroke:'#fff0d3','stroke-width':2,'stroke-linejoin':'round'}));
 else if(landmark.type==='industrial')g.append(svg('rect',{x:x-17,y:y-4,width:34,height:18,rx:2,fill:'#80999d',stroke:'#e3f0ed'}),svg('path',{d:`M ${x-17} ${y-4} l 9 -9 l 9 9 l 9 -9 l 7 9`,stroke:'#bdced0','stroke-width':3,fill:'none'}),svg('rect',{x:x+9,y:y-23,width:5,height:20,fill:'#728a8b'}),svg('path',{d:`M ${x+11} ${y-24} q -8 -7 0 -12 q 7 7 0 12`,fill:'#cad8d4',opacity:.72}));
 else if(landmark.type==='lookout')g.append(svg('polygon',{points:`${x-28},${y+12} ${x-4},${y-20} ${x+7},${y+12}`,fill:'#97aaa2'}),svg('polygon',{points:`${x-7},${y+12} ${x+13},${y-14} ${x+29},${y+12}`,fill:'#d8c29d'}),svg('path',{d:`M ${x-20} ${y+7} h 44 m -36 -5 l 6 -5 h 17 l 6 5`,stroke:'#aa8052','stroke-width':3,fill:'none'}));
 else if(landmark.type==='fountain')g.append(svg('ellipse',{cx:x,cy:y+9,rx:26,ry:10,fill:'#d9c99a',stroke:'#fff4cf','stroke-width':2}),svg('ellipse',{cx:x,cy:y+7,rx:18,ry:6,fill:'#65c6d5',stroke:'#fff','stroke-width':1.5}),svg('path',{d:`M ${x} ${y+4} q -9 -12 0 -24 q 9 12 0 24 M ${x-9} ${y+5} q -7 -8 0 -16 M ${x+9} ${y+5} q 7 -8 0 -16`,stroke:'#70cddd','stroke-width':3,fill:'none','stroke-linecap':'round'}));
 else if(landmark.type==='plaza')g.append(svg('ellipse',{cx:x,cy:y+7,rx:25,ry:12,fill:'#f1e1b6',stroke:'#fff6db','stroke-width':2}),svg('path',{d:`M ${x-16} ${y+9} h 32 M ${x} ${y-7} v 18`,stroke:'#a4c4bd','stroke-width':2,fill:'none'}));
 else if(landmark.type==='forest')g.append(svg('polygon',{points:`${x-23},${y+13} ${x-13},${y-17} ${x-2},${y+13}`,fill:'#2f8771'}),svg('polygon',{points:`${x+2},${y+13} ${x+15},${y-18} ${x+28},${y+13}`,fill:'#4a9c78'}),svg('polygon',{points:`${x-2},${y+13} ${x+6},${y-11} ${x+14},${y+13}`,fill:'#67ac7e'}));
 else if(landmark.type==='pavilion')g.append(svg('path',{d:`M ${x-27} ${y-4} l 27 -17 27 17 z`,fill:'#d58b58',stroke:'#fff1d7','stroke-width':2}),svg('path',{d:`M ${x-22} ${y-4} v 22 m 14 -22 v 22 m 16 -22 v 22 m 14 -22 v 22 M ${x-28} ${y+18} h 56`,stroke:'#8c7458','stroke-width':3,fill:'none'}),svg('circle',{cx:x,cy:y-22,r:3,fill:'#f5d878'}));
 else if(landmark.type==='garden'||landmark.type==='park')g.append(svg('ellipse',{cx:x,cy:y+8,rx:26,ry:12,fill:season==='autumn'?'#c7b477':'#82c79b',stroke:'#e5f7cc','stroke-width':2}),svg('path',{d:`M ${x-13} ${y+11} q 14 -11 28 -2`,stroke:'#f4edcf','stroke-width':4,fill:'none'}));
 const icon=svg('text',{x,y:y+2,'font-size':25,'text-anchor':'middle',class:'world-landmark-icon'});icon.textContent=landmark.icon;g.append(icon);
 g.append(svg('rect',{x:x-30,y:y+18,width:60,height:13,rx:6,fill:'#fffcf1',stroke:'#c5d8c9','stroke-width':1,opacity:.97}));
 const tag=svg('text',{x,y:y+27,'text-anchor':'middle','font-size':8,'font-weight':900,fill:'#3a6961','letter-spacing':'.45'});tag.textContent=landmark.tag;g.append(tag);
 if(hasDiscovery){const find=svg('g',{class:'world-landmark-discovery'});find.append(svg('circle',{cx:x+31,cy:y-25,r:9}),svg('text',{x:x+31,y:y-22,'text-anchor':'middle'}));find.querySelector('text').textContent='✦';g.append(find);}
 return g;
}
function drawMap(){const root=$('city-map');root.innerHTML='';root.dataset.mapLayer=currentMapLayer;const season=seasonForMonth(game.month);const road=svg('g',{opacity:.8}),scene=svg('g',{class:'theme-scenery'}),tiles=svg('g');const cols=4;const total=districtTemplates.length;const pages=Math.ceil(total/districtsPerMapPage);const selectedIndex=Math.max(0,districtTemplates.findIndex(t=>t.id===selected));const page=Math.floor(selectedIndex/districtsPerMapPage);const visible=districtTemplates.slice(page*districtsPerMapPage,(page+1)*districtsPerMapPage);const rows=Math.ceil(visible.length/cols),rowStep=156;mapBaseViewBox={x:0,y:0,width:960,height:Math.max(600,rows*rowStep+125)};const vb=savedMapViewBox??mapBaseViewBox;root.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.width} ${vb.height}`);root.style.height='100%';root.parentElement.classList.remove('expanded-map');root.parentElement.dataset.season=season.id;
 mapPages.classList.remove('hidden');mapPages.innerHTML=`<button type="button" data-map-page="${page-1}" ${page===0?'disabled':''} aria-label="Previous territory region">‹ Prev</button><span>R${page+1}/${pages} · ${page*districtsPerMapPage+1}–${Math.min(total,(page+1)*districtsPerMapPage)}</span><span class="world-season-label" aria-label="Current game season: ${season.name}">${season.icon}</span><button type="button" data-map-page="${page+1}" ${page===pages-1?'disabled':''} aria-label="Next territory region">Next ›</button><button type="button" id="world-overview-open" aria-label="Open regional world overview">🌎</button>`;
 mapPages.querySelectorAll('[data-map-page]').forEach(b=>b.addEventListener('click',()=>{const target=Number(b.dataset.mapPage);const district=districtTemplates[target*districtsPerMapPage];if(district){savedMapViewBox=null;selected=district.id;render();document.querySelector('.map-stage').scrollLeft=0;}}));
 $('world-overview-open').addEventListener('click',()=>{if(mapPopoutOpen)closeMapPopout();showWorldOverview();});
 if(game.shop.theme==='tropical'){
  for(const [x,y] of [[90,260],[840,145],[820,465]]){scene.append(svg('ellipse',{cx:x,cy:y+23,rx:72,ry:27,fill:'#f5e1a6',opacity:.84}));for(let k=0;k<3;k++){scene.append(svg('path',{d:`M ${x-43+k*34} ${y+24} q 12 -14 24 0`,stroke:'#fff8d2','stroke-width':3,fill:'none'}));}const palm=svg('text',{x:x-16,y:y+17,'font-size':55});palm.textContent='🌴';scene.append(palm);}
 }else if(game.shop.theme==='mountain'){
  for(const [x,y] of [[92,100],[835,145],[100,490],[835,485]]){scene.append(svg('polygon',{points:`${x-75},${y+90} ${x},${y-45} ${x+80},${y+90}`,fill:'#98aaa6',opacity:.68}));scene.append(svg('polygon',{points:`${x-23},${y-4} ${x},${y-45} ${x+25},${y-3} ${x},${y-11}`,fill:'#fff'}));const tree=svg('text',{x:x-61,y:y+86,'font-size':30});tree.textContent='🌲';scene.append(tree);}
 }
 // Background landscaping is decorative and stays behind a single interactive map layer.
 scene.append(svg('path',{d:'M -20 185 Q 250 139 475 187 T 985 174 M -15 458 Q 250 401 478 455 T 980 439',fill:'none',stroke:'#f7fcf1','stroke-width':20,opacity:.25}));
 scene.append(svg('path',{d:'M -20 185 Q 250 139 475 187 T 985 174 M -15 458 Q 250 401 478 455 T 980 439',fill:'none',stroke:'#76b29e','stroke-width':2,'stroke-dasharray':'10 13',opacity:.42}));
 if(game.shop.theme==='tropical')scene.append(svg('path',{d:'M -10 555 Q 165 488 260 543 T 640 555 T 980 546',fill:'none',stroke:'#64c5cb','stroke-width':36,opacity:.46}));
 else if(game.shop.theme!=='mountain')scene.append(svg('path',{d:'M -10 565 Q 200 520 355 558 T 985 548',fill:'none',stroke:'#89c8dc','stroke-width':24,opacity:.34}));
 const weather=svg('g',{class:`world-weather world-weather-${season.id}`,'aria-hidden':'true','pointer-events':'none'});
 if(season.id==='winter'){for(let i=0;i<24;i++){const x=31+(i*137)%902,y=38+(i*71)%490;weather.append(svg('circle',{cx:x,cy:y,r:2+(i%3),fill:'#fff',opacity:.73}));}}
 if(season.id==='spring'){for(let i=0;i<18;i++){const x=29+(i*117)%910,y=36+(i*87)%470;weather.append(svg('circle',{cx:x,cy:y,r:2.5,fill:'#f8c6d7',opacity:.72}));}}
 if(season.id==='autumn'){for(let i=0;i<18;i++){const x=37+(i*131)%900,y=48+(i*79)%466;weather.append(svg('ellipse',{cx:x,cy:y,rx:5,ry:2.2,fill:i%2?'#e7a448':'#ba7847',opacity:.7,transform:`rotate(${i*23%160} ${x} ${y})`}));}}
 if(season.id==='summer')weather.append(svg('circle',{cx:885,cy:56,r:32,fill:'#fff6bd',opacity:.6}));
 scene.append(weather);
 visible.forEach((t,i)=>{const row=Math.floor(i/cols),col=i%cols;const cx=148+col*210+(row%2)*44,cy=54+row*rowStep; const d=localDistrict(t.id),status=d.status,appearance=districtAppearance(d,t.premises),region=regionIndex(game,t.id),maintenanceCovered=Boolean(game.regionMaintenanceCrews?.[region]),indicators=[];const addIndicator=(icon,label,kind,activate=null,count=0)=>indicators.push({icon,label,kind,activate,count});const demandRatio=Math.max(0,(t.premises-d.subscribers)/Math.max(1,t.premises)),demandTier=demandRatio>=.7?'high':demandRatio>=.4?'mid':'low',capacityRatio=d.capacity>0?d.subscribers/d.capacity:0,capacityTier=d.capacity<=0?'none':capacityRatio>=.85?'high':capacityRatio>=.6?'mid':'low';const activity=mapActivityCues.get(t.id),activityLabel=activity?(activity.kind==='connected'?'network connected this month':activity.kind==='homes'?`${activity.count} new subscribers this month`:'construction progressed this month'):'',findings=availableMapFinds(t.id),foundFindIds=new Set(game.mapDiscoveries??[]),hasUnfoundDiscovery=findings.some(find=>!foundFindIds.has(find.id)&&!isRepeatableMapFind(find)),landmark=landmarkForDistrict(t),landmarkLevel=landmarkGrowth(d,t.premises),landmarkQuality=appearance.impaired?'impaired':appearance.struggling?'strained':landmarkLevel>=2?'thriving':landmarkLevel===1?'growing':'steady';const group=svg('g',{class:`district-tile ${selected===t.id?'selected':''} ${appearance.struggling?'world-struggling':''} ${maintenanceCovered?'crew-covered':''}`,'data-id':t.id,tabindex:'0',role:'button','aria-label':`${t.name}, ${status}, ${d.subscribers} subscribers, ${landmark.name}, ${landmarkQuality} landmark${hasUnfoundDiscovery?', undiscovered map discovery':''}${status==='active'||status==='upgrading'?(maintenanceCovered?', regional service crew coverage':', no regional service crew'):''}${activityLabel?`, ${activityLabel}`:''}`});group.dataset.mapDemand=demandTier;group.dataset.cx=cx;group.dataset.cy=cy;group.dataset.mapCapacity=capacityTier;if(activity)group.dataset.mapActivity=activity.kind;group.dataset.landmarkQuality=landmarkQuality;
   const outer=`${cx},${cy} ${cx+100},${cy+54} ${cx},${cy+108} ${cx-100},${cy+54}`;group.append(svg('polygon',{points:outer,fill:'#8eac95',transform:'translate(0 9)',opacity:.48}));
   const palette=game.shop.theme==='tropical'?['#8ce0b6','#f8d77d','#bce9c1']:game.shop.theme==='mountain'?['#8fbea7','#e2bb7d','#c0d6bf']:['#8bd5bb','#f6c969','#d0e6c6'];const seasonalGround=season.id==='winter'?'#d8e9e7':season.id==='autumn'?'#d4be8b':season.id==='spring'?'#bce8c2':null;const lawn=(dvGround[season.id]??dvGround.summer)[0],fill=status==='building'?'#e6cf96':status==='active'||status==='upgrading'?`rgb(${lawn.map(Math.round).join(',')})`:`rgb(${dvMixA(lawn,[205,199,187],.55).map(Math.round).join(',')})`;group.append(svg('polygon',{class:'tile-ground',points:outer,fill,stroke:'#eff8df','stroke-width':3,'stroke-linejoin':'round'}));
   if(season.id==='winter')group.append(svg('path',{d:`M ${cx-66} ${cy+42} l 22 -12 M ${cx+37} ${cy+38} l 24 15`,stroke:'#f9ffff','stroke-width':8,'stroke-linecap':'round',opacity:.82}));
   const worldTheme=game.shop.theme;
   group.append(svg('path',{d:`M ${cx-65} ${cy+54} L ${cx} ${cy+89} L ${cx+68} ${cy+53}`,fill:'none',stroke:'#f9fff0','stroke-width':12,opacity:.8}));
   group.append(svg('path',{d:`M ${cx-65} ${cy+54} L ${cx} ${cy+89} L ${cx+68} ${cy+53}`,fill:'none',stroke:'#b3c3aa','stroke-width':1.5,'stroke-dasharray':'5 10',opacity:.85}));
   if(t.type==='rural'){group.append(svg('path',{d:`M ${cx-73} ${cy+33} q 36 -22 67 -9 t 64 -10`,fill:'none',stroke:'#7cc7bd','stroke-width':10,opacity:.75}));}
   if(t.type==='business'){group.append(svg('rect',{x:cx-66,y:cy+57,width:22,height:13,rx:3,fill:'#d5f1eb',stroke:'#80b9b6'}));}
   if(t.type==='development'){group.append(svg('path',{d:`M ${cx+13} ${cy+14} l 35 15 m -43 -8 l 30 15`,stroke:'#c18d5e','stroke-width':3,'stroke-dasharray':'5 4'}));}
   group.append(worldTree(cx-67,cy+49,worldTheme,.8,season.id),worldTree(cx+69,cy+54,worldTheme,.7,season.id));
   if(t.type==='rural'||t.type==='suburb')group.append(worldTree(cx+2,cy+9,worldTheme,.66,season.id));
   if(t.type==='mdu'||t.type==='business')group.append(svg('path',{d:`M ${cx-52} ${cy+74} h 22 m 15 0 h 16`,stroke:'#e5f3d9','stroke-width':3,'stroke-linecap':'round'}));
   if(status==='active')group.append(svg('path',{d:`M ${cx-77} ${cy+50} L ${cx} ${cy+93} L ${cx+77} ${cy+50}`,fill:'none',stroke:'#35aeae','stroke-width':3,'stroke-dasharray':'7 5'}));
   const offsets=[[-36,46],[-6,29],[26,48],[-8,65],[43,62]];
   offsets.forEach(([ox,oy],j)=>group.append(building(cx+ox,cy+oy,t.type,status,j,t.id,appearance.impaired||(d.outageMonths??0)>0)));
   group.append(worldLandmark(cx,cy,landmark,season.id,landmarkLevel,landmarkQuality,hasUnfoundDiscovery));
   if((d.communityProjects??0)>0&&(status==='active'||status==='upgrading')){
    const projects=d.communityProjects,celebrating=(d.communityHighlightUntil??0)>game.month;
    const community=svg('g',{class:`world-community-project ${celebrating?'world-community-festival':''}`,'aria-hidden':'true','pointer-events':'none'});
    community.append(svg('rect',{x:cx-74,y:cy+15,width:39,height:14,rx:6,fill:'#f3f2d4',stroke:'#59a88a','stroke-width':2}));
    community.append(svg('path',{d:`M ${cx-68} ${cy+15} l 0 -13 m 27 13 l 0 -13`,stroke:'#628e74','stroke-width':2}));
    if(projects>=2){community.append(svg('circle',{cx:cx-66,cy:cy+31,r:4,fill:'#e698a7'}),svg('circle',{cx:cx-51,cy:cy+33,r:4,fill:'#eec963'}),svg('circle',{cx:cx-39,cy:cy+29,r:4,fill:'#ab92cc'}));}
    if(projects>=3)community.append(svg('path',{d:`M ${cx-75} ${cy+14} Q ${cx-54} ${cy-7} ${cx-34} ${cy+14}`,fill:'none',stroke:'#4a9f80','stroke-width':4}));
    if(celebrating)community.append(svg('path',{d:`M ${cx-77} ${cy-3} Q ${cx-54} ${cy+7} ${cx-32} ${cy-3}`,stroke:'#cd9b4e','stroke-width':1.7,fill:'none'}),svg('path',{d:`M ${cx-69} ${cy} l 5 9 l 4 -7 M ${cx-51} ${cy+2} l 5 9 l 4 -8`,fill:'#ea876d',stroke:'#d47463','stroke-width':1}));
    group.append(community);
   }
   if(status==='building'||status==='upgrading')group.append(worldConstruction(cx,cy));
   if(status==='active'||status==='upgrading')group.append(worldInfrastructure(cx,cy,d.technology));
   if(status==='active'){
    if(appearance.prosperity){group.append(svg('path',{d:`M ${cx-70} ${cy+33} q 21 -13 40 0 M ${cx+10} ${cy+18} q 18 -15 34 -3`,stroke:'#fae9a3','stroke-width':4,fill:'none','stroke-linecap':'round'}),svg('circle',{cx:cx-47,cy:cy+32,r:5,fill:'#f7d87e'}),svg('circle',{cx:cx+27,cy:cy+22,r:5,fill:'#f7d87e'}));}
    if(appearance.lively)group.append(worldStreetLife(cx,cy,i));
   }
   if(appearance.struggling){group.append(svg('path',{d:`M ${cx-58} ${cy+40} q 12 -10 25 0 M ${cx+21} ${cy+35} q 15 -11 30 0`,fill:'none',stroke:'#758784','stroke-width':4,opacity:.7}));}
   if(appearance.contested){group.append(svg('rect',{x:cx-47,y:cy+16,width:26,height:12,rx:2,fill:'#f1c17f',stroke:'#b38348'}));}
   if(status==='active'){
    const beacon=svg('g',{class:'world-beacon'});
    beacon.append(svg('circle',{cx:cx+39,cy:cy+31,r:11,fill:'#e9fff4',stroke:'#48b4a2','stroke-width':2}),svg('circle',{cx:cx+39,cy:cy+31,r:4,fill:'#229e97'}),svg('circle',{class:'world-signal',cx:cx+39,cy:cy+31,r:17,fill:'none',stroke:'#3cc6bd','stroke-width':2}));
    group.append(beacon);
   }
   if(maintenanceCovered&&(status==='active'||status==='upgrading'))addIndicator('🛡️',`Region ${region+1} service crew covers ${t.name}`,'coverage');
   const discoveries=findings;if(discoveries.length){const collected=game.mapDiscoveries??[],allFound=discoveries.every(find=>collected.includes(find.id)),hasRepeatable=discoveries.some(isRepeatableMapFind),completedOnce=allFound&&!hasRepeatable,hasActiveNetwork=status==='active'||status==='upgrading',visit=hasActiveNetwork?ev=>{ev.stopPropagation();showMapFinds(t.id,t.name);}:null;addIndicator(completedOnce?'✓':discoveries.length>1?'🔎':discoveries[0].icon,`${allFound||hasRepeatable?'Revisit':'Explore'} ${discoveries.length} ${discoveries.length===1?'discovery':'discoveries'} in ${t.name}`,'discovery',visit,discoveries.length>1?discoveries.length:0);}
   group.append(svg('rect',{x:cx-56,y:cy+83,width:112,height:26,rx:8,fill:'#f9fff0',opacity:.91}));
   const label=svg('text',{x:cx,y:cy+101,'text-anchor':'middle',class:'tile-title'});label.textContent=t.name;group.append(label);
   if(status==='building'||status==='upgrading')addIndicator(status==='upgrading'?'⚒':'🚧',`${status==='upgrading'?'Fiber upgrade':'Construction'} underway in ${t.name}`,'construction');
   if(d.outageMonths>0&&!d.deferredRepair)addIndicator('⚡',`Service disruption in ${t.name}`,'outage');
   if(d.deferredRepair){const openRepair=e=>{e.stopPropagation();showRepairOptions(t.id);};addIndicator(d.deferredRepair.temporaryMonths?'🩹':'🔧',`Open pending repairs in ${t.name}`,'repair',openRepair);}
   if(game.acquisitionOffer?.districtId===t.id){const openAcquisition=e=>{e.stopPropagation();showAcquisitionDesk();};addIndicator('🏢',`Review acquisition of ${game.acquisitionOffer.companyName} in ${t.name}`,'acquisition',openAcquisition);}
   const tileAlerts=(game.boardAlerts??[]).filter(event=>event.districtId===t.id);
   if(tileAlerts.length){const first=tileAlerts[0],symbols={competitor:'⚔',opportunity:'🤝',housing:'🏗',contract:'🏢',labor:'👷',downturn:'📉',grant:'🏛'},respond=e=>{e.stopPropagation();openBoardAlert(first.id);};addIndicator(symbols[first.type]??'⚑',`${tileAlerts.length} pending event${tileAlerts.length>1?'s':''} in ${t.name}: ${first.title}. Click to respond`,'event',respond,tileAlerts.length);}
   else if(d.competitorBonus>.04||rivalsInDistrict(game,t.id).length)addIndicator(rivalsInDistrict(game,t.id).some(x=>x.project.status!=='active')?'🏗':'⚔',`Rival activity in ${t.name} · click to open the Rival War Room`,'rival',e=>{e.stopPropagation();showRivalPressure(t.id);});
   const wishMood=d.status==='active'?speedMood(d):null;if(wishMood)addIndicator({happy:'😊',meh:'😐',sad:'😟'}[wishMood],`${t.name} speed wish: ${wishMood==='sad'?'unhappy, wants more speed':wishMood==='meh'?'wants more speed':'happy'} · tap for a Tune-Up`,'speed',e=>{e.stopPropagation();selected=t.id;render();if(mobileLayout())toggleMobileDistrict(true);document.getElementById('tuneup-btn')?.focus({preventScroll:true});});
   if(indicators.length){const positions=mapBadgeLayout(cx,cy,indicators.length);indicators.forEach((item,index)=>{const {x,y,radius}=positions[index],button=Boolean(item.activate),badge=svg('g',{class:`district-map-badge ${item.kind} ${button?'interactive':''}`,'aria-label':item.label,role:button?'button':'img',tabindex:button?'0':-1});badge.append(svg('circle',{cx:x,cy:y,r:radius,fill:item.kind==='speed'?'#fff':item.kind==='event'?'#fff4d8':item.kind==='repair'||item.kind==='outage'?'#fff0e8':item.kind==='coverage'?'#e5f8ed':'#f8fcf8',stroke:item.kind==='event'?'#d8a65b':item.kind==='repair'||item.kind==='outage'?'#cf8068':item.kind==='coverage'?'#54a080':'#91b9a4','stroke-width':1.8}));const icon=svg('text',{x,y:y+4.5,'text-anchor':'middle','font-size':item.icon==='🛡️'?12:13});icon.textContent=item.icon;badge.append(icon);if(item.count>1){badge.append(svg('circle',{cx:x+8,cy:y-8,r:6,fill:'#38695c',stroke:'#fff','stroke-width':1.2}));const count=svg('text',{x:x+8,y:y-5.7,'text-anchor':'middle','font-size':7,'font-weight':900,fill:'#fff'});count.textContent=item.count>9?'9+':String(item.count);badge.append(count);}if(item.activate){badge.addEventListener('click',item.activate);badge.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();item.activate(event);}});}group.append(badge);});}
   if(activity){
    const cue=svg('g',{class:`map-activity-cue map-activity-${activity.kind}`,'aria-hidden':'true','pointer-events':'none'});
    cue.append(svg('circle',{class:'map-activity-halo',cx,cy:cy+54,r:59}),svg('path',{class:'map-activity-route',d:`M ${cx-65} ${cy+54} L ${cx} ${cy+89} L ${cx+68} ${cy+53}`}));
    if(activity.kind==='homes')for(const [dx,dy] of [[-40,68],[0,86],[42,68]])cue.append(svg('circle',{class:'map-activity-node',cx:cx+dx,cy:cy+dy,r:5}));
    const tag=svg('g',{class:'map-activity-tag'});tag.append(svg('rect',{x:cx-48,y:cy-35,width:96,height:20,rx:10}),svg('text',{x:cx,y:cy-21,'text-anchor':'middle'}));tag.querySelector('text').textContent=activity.kind==='connected'?'NETWORK LIVE':activity.kind==='homes'?`+${activity.count} CONNECTED`:'BUILD PROGRESS';cue.append(tag);group.append(cue);
   }
   group.addEventListener('click',()=>{selected=t.id;if(game?.experience==='story'&&game.storyCampaign?.guideStep===7)setStoryGuideStep(8);if(mapPopoutOpen)closeMapPopout();render();if(mobileLayout())toggleMobileDistrict(true);});group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selected=t.id;if(game?.experience==='story'&&game.storyCampaign?.guideStep===7)setStoryGuideStep(8);if(mapPopoutOpen)closeMapPopout();render();if(mobileLayout())toggleMobileDistrict(true);}});tiles.append(group);
 });root.append(scene,road,tiles);
}
function render(){if(!game)return;const mapFindsChanged=ensureMapFindAssignments(game);if(mapFindsChanged)save();renderCharacters();ntLeanRender();
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function showCommunityStories(){
 if(!game)return;
 const pending=(game.communityStories??[]).filter(story=>story.status==='pending');
 const history=(game.communityStories??[]).filter(story=>story.status!=='pending').slice(-5).reverse();
 const current=pending[0];
 if(!current){openModal('🏘 Town Hall','<p>No open invitations right now. Neighbors will reach out as your company grows.</p>');return;}
 const place=byId(current.districtId),cost=communitySupportCost(game,current.districtId),effects=communityChoiceEffects(game,current.districtId);
 openModal('🏘 Town Hall',`<div class="community-person"><span class="community-portrait">${current.portrait}</span><div><strong>${escapeHtml(current.resident)}</strong><small>${escapeHtml(current.role)} · ${escapeHtml(place.name)} · Chapter ${current.chapter??1}</small></div></div><h3>${escapeHtml(current.title)}</h3>${current.callback?`<div class="community-memory">💬 ${escapeHtml(current.callback)}</div>`:''}<p>${escapeHtml(current.description)}</p><p class="community-deadline">⏳ Invitation closes in ${Math.max(0,current.expiresMonth-game.month)} game months.</p><div class="community-choices"><button data-community-choice="support" ${!canFundPurchase(cost)?'disabled':''}><strong>🤝 Sponsor the project · ${money(cost)}</strong><small>District happiness +${effects.supportSatisfaction} · Reputation +${effects.supportReputation} · Adds visible improvements</small></button><button data-community-choice="listen"><strong>💬 Hear them out · Free</strong><small>District happiness +${effects.listenSatisfaction} · Reputation +${effects.listenReputation}</small></button><button data-community-choice="decline"><strong>↪ Pass for now · Free</strong><small>District happiness −2 · Reputation −1</small></button></div>${history.length?`<div class="community-history"><h4>Previous neighborhood stories</h4>${history.map(s=>`<p>${escapeHtml(s.resident)} · ${escapeHtml(byId(s.districtId).name)} · ${escapeHtml(s.title)} · ${s.status==='expired'?'Unanswered':s.choice==='support'?'Supported':s.choice==='listen'?'Heard out':'Declined'}</p>`).join('')}</div>`:''}`);
 document.querySelectorAll('[data-community-choice]').forEach(button=>button.addEventListener('click',()=>{
  try{const choice=button.dataset.communityChoice;if(choice==='support'&&!button.dataset.fundingReady){confirmPurchaseFunding('Community sponsorship',cost,()=>{button.dataset.fundingReady='true';button.click();});return;}const before=localDistrict(current.districtId),oldSatisfaction=before.satisfaction,oldReputation=game.reputation,oldCash=game.cash;game=resolveCommunityStory(game,current.id,choice);const after=localDistrict(current.districtId),cashDelta=game.cash-oldCash,satisfactionDelta=after.satisfaction-oldSatisfaction,reputationDelta=game.reputation-oldReputation;save();render();const title=choice==='support'?'🤝 Community project supported':choice==='listen'?'💬 Neighbors heard':'↪ Invitation declined',description=choice==='support'?`Your investment in ${escapeHtml(place.name)} is visible to the neighborhood.`:choice==='listen'?`You heard ${escapeHtml(current.resident)} and recorded the community's concerns.`:`You passed on the proposal in ${escapeHtml(place.name)}.`;showActionSplash(title,`<p><strong>${escapeHtml(current.resident)}</strong></p><p>${description}</p>${decisionImpactGrid([['Cash today',cashDelta===0?'No cost':money(cashDelta),cashDelta<0?'Community sponsorship':'No immediate cash impact',cashDelta<0?'down':'neutral'],['District satisfaction',`${satisfactionDelta>0?'+':''}${satisfactionDelta} points`,escapeHtml(place.name),satisfactionDelta>0?'up':satisfactionDelta<0?'down':'neutral'],['Company reputation',`${reputationDelta>0?'+':''}${reputationDelta} points`,'Community trust',reputationDelta>0?'up':reputationDelta<0?'down':'neutral']])}`,{icon:choice==='support'?'🤝':choice==='listen'?'💬':'↪',kicker:'COMMUNITY RESPONSE'});}
  catch(error){toast(error.message);}
 }));
}
document.body.classList.add(`palette-${appearance.palette}`);
setupWheel('first');setupWheel('second');setupWheel('companyFirst');setupWheel('companySecond');setupWheel('companyLogo');try{if(localStorage.getItem(savedKey))$('resume-game').disabled=false;}catch{}renderHomeContinue();

const welcomeTourOverlay=$('welcome-tour'),welcomeTourCard=welcomeTourOverlay.querySelector('.welcome-tour-card'),welcomeTourPages=[...welcomeTourOverlay.querySelectorAll('[data-welcome-page]')],welcomeTourDots=[...welcomeTourOverlay.querySelectorAll('[data-welcome-dot]')];
let welcomeTourIndex=0,welcomeTourReturnFocus=null;
function renderWelcomeTourStep(index,direction='none'){
 welcomeTourIndex=Math.max(0,Math.min(welcomeTourPages.length-1,index));
 welcomeTourPages.forEach((page,i)=>{page.hidden=i!==welcomeTourIndex;page.setAttribute('aria-hidden',String(i!==welcomeTourIndex));page.classList.remove('welcome-enter-forward','welcome-enter-back');if(i===welcomeTourIndex&&direction!=='none'){void page.offsetWidth;page.classList.add(direction==='back'?'welcome-enter-back':'welcome-enter-forward');}});
 const activePage=welcomeTourPages[welcomeTourIndex],activeHeading=activePage.querySelector('h2'),activeDescription=activePage.querySelector('p');
 activeHeading.id=`welcome-tour-title-${welcomeTourIndex}`;activeDescription.id=`welcome-tour-description-${welcomeTourIndex}`;
 welcomeTourCard.setAttribute('aria-labelledby',activeHeading.id);welcomeTourCard.setAttribute('aria-describedby',activeDescription.id);
 welcomeTourDots.forEach((dot,i)=>{if(i===welcomeTourIndex)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});
 $('welcome-tour-count').textContent=`${String(welcomeTourIndex+1).padStart(2,'0')} / ${String(welcomeTourPages.length).padStart(2,'0')}`;
 $('welcome-tour-progress-fill').style.width=`${((welcomeTourIndex+1)/welcomeTourPages.length)*100}%`;
 $('welcome-tour-back').disabled=welcomeTourIndex===0;
 $('welcome-tour-next').hidden=welcomeTourIndex===welcomeTourPages.length-1;
 $('welcome-tour-finish').hidden=welcomeTourIndex!==welcomeTourPages.length-1;
}
function closeWelcomeTour(){
 welcomeTourOverlay.classList.add('hidden');welcomeTourOverlay.setAttribute('aria-hidden','true');document.body.classList.remove('welcome-tour-open');
 const target=welcomeTourReturnFocus&&welcomeTourReturnFocus.isConnected&&!welcomeTourReturnFocus.hidden?welcomeTourReturnFocus:$('home-new');welcomeTourReturnFocus=null;target?.focus?.();
}
function openWelcomeTour(){
 if($('home').classList.contains('hidden'))return;
 welcomeTourReturnFocus=document.activeElement;renderWelcomeTourStep(0);welcomeTourOverlay.classList.remove('hidden');welcomeTourOverlay.setAttribute('aria-hidden','false');document.body.classList.add('welcome-tour-open');requestAnimationFrame(()=>$('welcome-tour-close').focus());
}
$('welcome-tour-close').addEventListener('click',closeWelcomeTour);
$('welcome-tour-skip').addEventListener('click',closeWelcomeTour);
$('welcome-tour-finish').addEventListener('click',closeWelcomeTour);
$('welcome-tour-back').addEventListener('click',()=>renderWelcomeTourStep(welcomeTourIndex-1,'back'));
$('welcome-tour-next').addEventListener('click',()=>renderWelcomeTourStep(welcomeTourIndex+1,'next'));
welcomeTourDots.forEach(dot=>dot.addEventListener('click',()=>{const next=Number(dot.dataset.welcomeDot);renderWelcomeTourStep(next,next<welcomeTourIndex?'back':'next');}));
$('welcome-tour-replay').addEventListener('click',openWelcomeTour);
welcomeTourOverlay.addEventListener('click',event=>{if(event.target===welcomeTourOverlay)closeWelcomeTour();});
document.addEventListener('keydown',event=>{
 if(welcomeTourOverlay.classList.contains('hidden'))return;
 if(event.key==='Escape'){event.preventDefault();closeWelcomeTour();return;}
 if(event.key==='ArrowRight'){event.preventDefault();if(welcomeTourIndex<welcomeTourPages.length-1)renderWelcomeTourStep(welcomeTourIndex+1,'next');return;}
 if(event.key==='ArrowLeft'){event.preventDefault();if(welcomeTourIndex>0)renderWelcomeTourStep(welcomeTourIndex-1,'back');return;}
 if(event.key==='Tab'){
  const focusable=[...welcomeTourCard.querySelectorAll('button:not([disabled]):not([hidden])')].filter(el=>el.getClientRects().length);
  if(!focusable.length)return;const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 }
});

// ---------------------------------------------------------------------------------------------
// Smoother clock: each month plays as four visible weeks. The month itself is still settled by one
// advanceMonth call at the end of week 4, so results match the monthly engine exactly. During the
// weeks the screen eases toward a preview of that month (customers pop in, crews move, cash rolls).
const seasonBlurbs={spring:'Flowers pop up all over town.',summer:'Long sunny days. Neighbors stream more shows.',autumn:'Leaves fall and school starts again.',winter:'Snow day! Everyone stays in and goes online.'};
function weekFingerprint(s){return [s.month,s.cash,s.priceTier,s.staff,...s.districts.map(d=>d.status+':'+d.capacity+':'+d.technology)].join('|');}
// Saves from before the cash-journal fix can hold a prize that was never journaled. Book the gap as
// prize money once and continue, instead of failing the month forever.
function advanceMonthJournaled(s,preview=false){try{return advanceMonth(s);}catch(e){const m=/^Ledger mismatch: (-?[\d.]+) vs (-?[\d.]+)/.exec(e?.message??'');if(!m)throw e;const gap=Math.round((Number(m[2])-Number(m[1]))*100)/100;if(!(gap>0))throw e;const t=preview?deserialize(serialize(s)):s;t.challengeProceedsPending=(t.challengeProceedsPending??0)+gap;if(!preview)console.warn(`Network Tycoon: booked an unrecorded $${gap} as prize money so the month can close.`);return advanceMonth(t);}}
function previewMonth(){
 if(!game||game.bankrupt||game.pendingDecision)return null;
 const key=weekFingerprint(game);if(weekPreview?.key===key)return weekPreview;
 try{const next=advanceMonthJournaled(game,true);weekPreview={key,cash:next.cash,subscribers:next.districts.reduce((n,d)=>n+d.subscribers,0),adds:new Map(next.districts.map(d=>[d.id,Math.max(0,d.subscribers-(game.districts.find(x=>x.id===d.id)?.subscribers??0))]))};}
 catch{weekPreview={key,cash:game.cash,subscribers:game.districts.reduce((n,d)=>n+d.subscribers,0),adds:new Map()};}
 return weekPreview;
}
function resetWeek(){weekIndex=0;cancelAnimationFrame(weekRollFrame);document.querySelectorAll('#city-map .week-pop,#city-map .week-crew').forEach(el=>el.remove());}
function weekTick(){
 if(!game||game.bankrupt){stopTime();return;}
 if(weekIndex>=WEEKS_PER_MONTH-1){stepMonth(false);return;}
 weekIndex++;showWeek(weekIndex);
}
function rollNumber(id,from,to,format){
 const el=$(id);if(!el)return;
 if(shouldReduceMotion()){el.textContent=format(to);return;}
 const start=performance.now(),span=Math.min(700,timePaces[timePace].ms/WEEKS_PER_MONTH*.8);
 const step=now=>{const t=Math.min(1,(now-start)/span),e=1-(1-t)**3;el.textContent=format(from+(to-from)*e);if(t<1)weekRollFrame=requestAnimationFrame(step);};
 cancelAnimationFrame(weekRollFrame);weekRollFrame=requestAnimationFrame(step);
}
function weekShare(total,w){return Math.round(total*w/WEEKS_PER_MONTH)-Math.round(total*(w-1)/WEEKS_PER_MONTH);}
function showWeek(w){
 const preview=previewMonth();renderWeek();showSeasonBanner();
 if(!preview)return;
 const startSubs=game.districts.reduce((n,d)=>n+d.subscribers,0);
 const cashFrom=game.cash+(preview.cash-game.cash)*(w-1)/WEEKS_PER_MONTH,cashTo=game.cash+(preview.cash-game.cash)*w/WEEKS_PER_MONTH;
 const subsFrom=startSubs+(preview.subscribers-startSubs)*(w-1)/WEEKS_PER_MONTH,subsTo=startSubs+(preview.subscribers-startSubs)*w/WEEKS_PER_MONTH;
 rollNumber('cash-value',cashFrom,cashTo,money);
 const subsEl=$('subs-value');if(subsEl)subsEl.textContent=Math.round(subsTo).toLocaleString();void subsFrom;
 const sel=game.districts.find(x=>x.id===selected),selAdds=sel?(preview.adds.get(sel.id)??0):0;if(sel&&$('district-subs'))$('district-subs').textContent=sel.subscribers+Math.round(selAdds*w/WEEKS_PER_MONTH);
 const weekAdds=[...preview.adds.values()].reduce((n,a)=>n+weekShare(a,w),0),builds=game.districts.filter(d=>d.status==='building'||d.status==='upgrading').length,beat=$('world-beat-text');
 if(beat)beat.textContent=weekAdds>0?`Week ${w}: +${weekAdds.toLocaleString()} neighbor${weekAdds===1?'':'s'} joined`:builds?`Week ${w}: crews at work in ${builds} district${builds===1?'':'s'}`:`Week ${w} in ${game.cityName}`;
 const root=$('city-map');if(!root)return;
 const season=seasonForMonth(game.month),reduce=shouldReduceMotion();
 const weather=root.querySelector('.world-weather');if(weather&&!reduce)weather.style.transform=`translate(${w*3}px,${w*5}px)`;
 for(const tile of root.querySelectorAll('.district-tile[data-id]')){
  const id=tile.dataset.id,d=game.districts.find(x=>x.id===id),cx=Number(tile.dataset.cx),cy=Number(tile.dataset.cy);if(!d||!Number.isFinite(cx))continue;
  const added=weekShare(preview.adds.get(id)??0,w);
  if(added>0){
   const pop=svg('g',{class:'week-pop','aria-hidden':'true','pointer-events':'none'}),x=cx+((w*37)%60)-30,y=cy+18;
   pop.append(svg('rect',{x:x-25,y:y-13,width:50,height:22,rx:11}));const label=svg('text',{x,y:y+3,'text-anchor':'middle'});label.textContent=`🏠 +${added}`;pop.append(label);
   tile.querySelectorAll('.week-pop').forEach(old=>old.remove());tile.append(pop);setTimeout(()=>pop.remove(),reduce?900:Math.min(1400,(quickMonthTimer?QUICK_WEEK_MS:timePaces[timePace].ms/WEEKS_PER_MONTH)*1.6));
  }
  if(d.status==='building'||d.status==='upgrading'){
   let crew=tile.querySelector('.week-crew');
   if(!crew){crew=svg('g',{class:'week-crew','aria-hidden':'true','pointer-events':'none'});const icon=svg('text',{x:cx-58,y:cy+78,'text-anchor':'middle','font-size':18});icon.textContent=season.id==='winter'?'🚜':'🚚';crew.append(icon);tile.append(crew);}
   crew.style.transform=`translateX(${w*30}px)`;
  }
 }
}
function renderWeek(){
 const dots=$('time-weeks');if(!dots||!game)return;
 const shown=timeMode==='paused'&&weekIndex===0?0:weekIndex;
 dots.querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('on',i<shown));
 dots.setAttribute('aria-label',shown?`Week ${shown} of ${WEEKS_PER_MONTH}`:`Month ${game.month+1} starts next`);
 dots.title=dots.getAttribute('aria-label');
 const base=game.month%12;if(weekIndex>0){
  const n=game.month+1,year=Math.floor((n-1)/12)+1,ofYear=((n-1)%12)+1;
  if(quickMonthTimer){}
  
 }
}
// "+1 mo" / "Advance month" plays the remaining weeks quickly, then settles the month. Tapping again skips ahead.
function clearQuickMonth(){if(quickMonthTimer){clearInterval(quickMonthTimer);quickMonthTimer=null;}}

function renderSeasonBand(){
 let band=$('time-seasons');const timeline=document.querySelector('.time-timeline');if(!timeline||!game)return;
 if(!band){band=document.createElement('div');band.id='time-seasons';band.className='time-seasons';band.setAttribute('aria-hidden','true');band.innerHTML=[['spring','🌸','Spring'],['summer','☀️','Summer'],['autumn','🍂','Fall'],['winter','❄️','Winter']].map(([id,icon,name])=>`<span data-season="${id}">${icon} ${name}</span>`).join('');timeline.after(band);}
 const now=seasonForMonth(game.month).id;band.querySelectorAll('span').forEach(el=>el.classList.toggle('current',el.dataset.season===now));
}
let lastSeasonAnnounced=null,pendingSeasonBanner=null;
// A new season is announced on the map; if a popup is open it waits for the next week tick.
function announceSeason(month){
 if(month<2||((month-1)%3)!==0||lastSeasonAnnounced===month||!preferences.showSeasons)return;lastSeasonAnnounced=month;pendingSeasonBanner=month;showSeasonBanner();
}
function showSeasonBanner(){
 if(pendingSeasonBanner===null||!$('modal').classList.contains('hidden')||$('game').classList.contains('hidden'))return;
 const next=seasonForMonth(pendingSeasonBanner);pendingSeasonBanner=null;
 document.querySelector('.season-arrival')?.remove();
 const banner=document.createElement('div');banner.className=`season-arrival season-${next.id}`;banner.setAttribute('role','status');
 banner.innerHTML=`<span aria-hidden="true">${next.icon}</span><strong>${escapeHtml(next.name)} is here!</strong><small>${escapeHtml(seasonBlurbs[next.id])}</small>`;
 document.body.append(banner);setTimeout(()=>{banner.classList.add('leaving');setTimeout(()=>banner.remove(),400);},2800);
}
// Year in Review: at each year end the clock pauses for a short recap and one plan for the year ahead.
let yearReviewOpen=false;
function yearReviewDue(){return Boolean(game&&!game.bankrupt&&game.yearReviewPending&&!game.pendingDecision&&!yearReviewOpen);}
function yearStats(year){
 const months=game.history.filter(h=>h.month>(year-1)*12&&h.month<=year*12),prior=game.history.find(h=>h.month===(year-1)*12);
 const customers=game.districts.reduce((n,d)=>n+d.subscribers,0),startCustomers=prior?.subscribers??0;
 const best=months.reduce((b,h)=>(h.subscriberAdds??0)>(b?.subscriberAdds??-1)?h:b,null);
 return {customers,grew:customers-startCustomers,joined:months.reduce((n,h)=>n+(h.subscriberAdds??0),0),earned:months.reduce((n,h)=>n+(h.revenue??0),0),cashNow:game.cash,cashChange:game.cash-(prior?.closingCash??months[0]?.openingCash??game.cash),neighborhoods:game.districts.filter(d=>d.status==='active'||d.status==='upgrading').length,bestMonth:best?((best.month-1)%12)+1:null,bestAdds:best?.subscriberAdds??0};
}
const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
function presentYearReview(){
 if(!yearReviewDue())return false;
 const year=game.yearReviewPending,st=yearStats(year),last=game.yearPlan?.year===year?game.yearPlan.focus:null;
 const pup=year%2?'Pooch':'Mack';
 const cheer=st.grew>0?`We added ${st.grew.toLocaleString()} customers this year. What should we focus on next?`:st.neighborhoods?'A quiet year. A clear plan can get things moving again.':'Every big network starts small. Let’s plan a strong year.';
 const choices=Object.values(yearPlans).map(p=>`<button type="button" class="decision-button year-plan-choice" data-year-plan="${p.id}"><strong>${p.icon} ${escapeHtml(p.name)}</strong><small>${escapeHtml(p.detail)}</small></button>`).join('');
 openModal(`🗓️ Year ${year} in Review`,`<div class="year-review" data-year="${year}"><div class="year-review-banner"><span aria-hidden="true">❄️</span><span><small>WINTER IN ${escapeHtml(game.cityName.toUpperCase())}</small><strong>Year ${year} is in the books!</strong></span></div><div class="year-review-stats"><div><small>CUSTOMERS</small><strong>${st.customers.toLocaleString()}</strong><span>${st.grew>=0?'+':'−'}${Math.abs(st.grew).toLocaleString()} this year</span></div><div><small>NEIGHBORHOODS</small><strong>${st.neighborhoods}</strong><span>online now</span></div><div><small>MONEY EARNED</small><strong>${money(st.earned)}</strong><span>from customers</span></div><div><small>CASH</small><strong>${money(st.cashNow)}</strong><span>${st.cashChange>=0?'+':'−'}${money(Math.abs(st.cashChange))} this year</span></div></div>${st.bestMonth&&st.bestAdds>0?`<p class="year-review-best">⭐ Best month: <strong>${monthNames[st.bestMonth-1]}</strong>, when ${st.bestAdds.toLocaleString()} neighbors joined.</p>`:''}<div class="year-review-voice" data-year-voice></div><h3 class="year-review-heading">Plan your year</h3><p class="year-review-note">Pick one focus for Year ${year+1}. It lasts 12 months.${last?` Last year: ${escapeHtml(yearPlans[last]?.name??'')}.`:''}</p><div class="year-plan-choices">${choices}</div></div>`);
 yearReviewOpen=true;$('modal').classList.add('year-review-modal');$('modal-art').textContent='🗓️';
 const voice=document.querySelector('[data-year-voice]');const card=window.PortfolioCompanions?.announce?.(voice,{pup,line:cheer,mood:'celebrate'});if(!card&&voice)voice.innerHTML=`<p class="year-review-cheer">🐾 ${escapeHtml(pup)}: ${escapeHtml(cheer)}</p>`;
 document.querySelectorAll('[data-year-plan]').forEach(b=>b.addEventListener('click',()=>finishYearReview(b.dataset.yearPlan)));
 return true;
}
function finishYearReview(focus,fromClose=false){
 if(!game?.yearReviewPending)return;const year=game.yearReviewPending;
 try{game=chooseYearPlan(game,focus);}catch(e){toast(e.message);return;}
 game.yearReviewPending=null;yearReviewOpen=false;$('modal').classList.remove('year-review-modal');
 sendProgress('year_plan',game,{year,plan:focus??'none'});save();render();
 if(focus)toast(`${yearPlans[focus].icon} Year ${year+1} plan: ${yearPlans[focus].name}`);
 if(!fromClose&&!$('modal').classList.contains('hidden'))$('modal-close').click();
}
$('modal-close').addEventListener('click',()=>{if(yearReviewOpen&&game?.yearReviewPending)finishYearReview(null,true);yearReviewOpen=false;$('modal').classList.remove('year-review-modal','speed-wave-modal');},true);
function announceClockUpdate(){
 if(!game||game.clockUpdateSeen)return;game.clockUpdateSeen=true;save();
 if(game.month>0)setTimeout(()=>toast('🗓️ New: the clock now ticks week by week, and each year ends with a Year in Review.'),600);
}

// ---------------------------------------------------------------------------------------------
// Speed Waves (screens): the wave card, a Speed Wish meter per neighborhood (map badge + panel),
// Tune-Up / Big Upgrade buttons, the "📶 N neighborhoods want more speed" pill and Mack & Pooch tips.
const speedFaces={happy:'😊',meh:'😐',sad:'😟'},speedWords={happy:'Happy with its speed',meh:'Wants more speed',sad:'Unhappy · losing customers'};
function speedKindById(id){return speedWaveKinds.find(k=>k.id===id)??speedWaveKinds[0];}
function noteSpeedWave(){
 const notice=game.speedWaveNotice;if(!notice)return;
 ntEvent('speed_wave',{kind:notice.type==='wave'?notice.kind:'herald'});
 if(notice.type==='wave')game.pendingSpeedWave={count:notice.count,kind:notice.kind,month:notice.month};
 else if(notice.type==='herald'){const k=speedKindById(notice.kind);setTimeout(()=>toast(`📶 Mack: “Neighbors are buzzing about ${k.name.replace(' Wave','')}. A Speed Wave is coming soon. Keep some cash ready!”`),400);}
}
function speedWaveDue(){return Boolean(game&&!game.bankrupt&&game.pendingSpeedWave&&!game.pendingDecision);}
function wantingNeighborhoods(){return speedWishDistricts(game).filter(d=>d.status==='active').sort((a,b)=>(b.speedWish??0)-(a.speedWish??0)||b.subscribers-a.subscribers);}
function speedRow(d){
 const t=byId(d.id),mood=speedMood(d),cost=tuneUpCost(game,d.id),canFiber=d.technology!=='fiber';
 return `<div class="speed-row" data-speed-row="${escapeHtml(d.id)}"><span class="speed-face" aria-hidden="true">${speedFaces[mood]}</span><span class="speed-copy"><strong>${escapeHtml(t.name)}</strong><small>${escapeHtml(technologies[d.technology].name)} · ${d.subscribers.toLocaleString()} customers · ${speedWords[mood]}</small><i class="speed-meter"><b style="width:${Math.round(d.speedWish)}%"></b></i></span><span class="speed-actions"><button type="button" class="secondary-button" data-tuneup="${escapeHtml(d.id)}" ${game.cash<cost?'disabled':''}>Tune-Up · ${money(cost)}</button>${canFiber?`<button type="button" class="ghost-button" data-bigupgrade="${escapeHtml(d.id)}">Big Upgrade</button>`:''}</span></div>`;
}
function speedDeskHtml(kind,intro){
 const wants=wantingNeighborhoods(),total=wants.reduce((n,d)=>n+tuneUpCost(game,d.id),0);
 const list=wants.length?wants.map(speedRow).join(''):'<p class="speed-empty">😊 Every neighborhood is happy with its speed. Nice work!</p>';
 return `<div class="speed-desk">${intro}<div class="speed-voice" data-speed-voice></div><div class="speed-choices"><p><b>Tune-Up</b> · quick and cheap. Happy until the next wave.</p><p><b>Big Upgrade</b> · switch to Fast Fiber. Happy through the next wave too.</p><p><b>Wait</b> · save money, but neighbors grumble. 😟 neighborhoods lose customers and rivals notice.</p></div><div class="speed-list">${list}</div>${wants.length>1?`<button type="button" class="primary-button full" data-tuneup-all ${game.cash<total?'disabled':''}>📶 Tune up all ${wants.length} · ${money(total)}</button>`:''}<button type="button" class="ghost-button full" data-speed-wait>Wait for now</button></div>`;
}
function wireSpeedDesk(pup,line){
 const voice=document.querySelector('[data-speed-voice]');if(voice){const card=window.PortfolioCompanions?.announce?.(voice,{pup,line,mood:'think'});if(!card)voice.innerHTML=`<p class="speed-tip">🐾 ${escapeHtml(pup)}: ${escapeHtml(line)}</p>`;}
 document.querySelectorAll('[data-tuneup]').forEach(b=>b.addEventListener('click',()=>{doTuneUp(b.dataset.tuneup,true);}));
 document.querySelectorAll('[data-bigupgrade]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.bigupgrade;showConstructionPlanner(selected,'fiber',true);}));
 document.querySelector('[data-tuneup-all]')?.addEventListener('click',()=>{for(const d of wantingNeighborhoods()){try{game=tuneUp(game,d.id);}catch{break;}}afterTuneUp(true);toast('📶 Every neighborhood got a Tune-Up. Smiles all around!');});
 document.querySelector('[data-speed-wait]')?.addEventListener('click',()=>$('modal-close').click());
}
function presentSpeedWave(){
 if(!speedWaveDue())return false;
 const wave=game.pendingSpeedWave,kind=speedKindById(wave.kind);game.pendingSpeedWave=null;save();
 const pup=wave.count%2?'Pooch':'Mack',wants=wantingNeighborhoods().length;
 const cheer={'game-night':'Uh-oh, game night lag!','movie-marathon':'Popcorn time, but the movies keep pausing!','smart-home':'Beep boop! The gadgets want more speed.'}[kind.id]??'Here comes a Speed Wave!';
 const line=wants?`${cheer} ${wants===1?'One neighborhood is':`${wants} neighborhoods are`} asking for more. A Tune-Up is the quick fix, or go big with Fast Fiber.`:'Our network was ready for this one. Everyone is still happy!';
 openModal(`${kind.icon} ${kind.name}!`,speedDeskHtml(kind,`<div class="speed-banner speed-${kind.id}"><span aria-hidden="true">${kind.icon}</span><span><small>SPEED WAVE ${wave.count}</small><strong>${escapeHtml(kind.line)}</strong></span></div>`));
 $('modal').classList.add('speed-wave-modal');$('modal-art').textContent='📶';wireSpeedDesk(pup,line);return true;
}
function showSpeedDesk(){
 const count=game.speedWaves?.count??0,kind=speedWaveKind(count),wants=wantingNeighborhoods(),sad=wants.filter(d=>speedMood(d)==='sad').length;
 openModal('📶 Speed Wishes',speedDeskHtml(kind,''));$('modal-art').textContent='📶';
 wireSpeedDesk('Mack',sad?`${sad===1?'One neighborhood is':`${sad} neighborhoods are`} 😟. Rivals love unhappy neighbors, so let’s start there.`:wants.length?'A Tune-Up now keeps these neighbors from getting grumpy.':'All quiet. Every neighborhood is happy.');
}
function doTuneUp(id,fromDesk=false){
 if(!game)return;const name=byId(id)?.name??'This neighborhood';
 try{const cost=tuneUpCost(game,id);if(!canFundPurchase(cost)){toast('Not enough cash for a Tune-Up yet.');return;}game=tuneUp(game,id);}catch(e){toast(e.message);return;}
 afterTuneUp(fromDesk);toast(`📶 ${name} got a Tune-Up. Happy until the next wave!`);
}
function afterTuneUp(fromDesk){
 save();render();
 if(fromDesk&&!$('modal').classList.contains('hidden')){const scroll=$('modal-scroll').scrollTop;showSpeedDesk();$('modal-scroll').scrollTop=scroll;}
}

