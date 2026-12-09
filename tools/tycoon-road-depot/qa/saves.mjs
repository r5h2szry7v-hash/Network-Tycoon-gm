import * as G from './src/game/engine.js';
import fs from 'fs';
function grow(seed, months){
  let s=G.createGame('balanced','Cedar Bay',seed,'Beacon Broadband','⚡','classic');
  for(let i=0;i<months;i++){s.pendingDecision=null;s=G.advanceMonth(s);}
  s.pendingDecision=null;s.pendingRecruitmentOffer=null;s.pendingInfrastructureUpgradeOffer=null;
  s.districts.slice(0,5).forEach((d,i)=>{d.status='active';d.technology=['coax','fiber','wireless','coax','coax'][i];d.capacity=400;d.subscribers=[180,240,60,120,30][i];d.satisfaction=[80,85,40,78,70][i];});
  const b=s.districts[5];b.status='building';b.technology='fiber';b.monthsRemaining=1;b.capacity=0;
  s.lateGameRisk.lastCrisisMonth=s.month;s.lateGameRisk.sequence=1;s.lateGameRisk.firstCrisisWarningIssued=true;s.lastIncidentMonth=s.month;
  s.cash=180000;if(s.history.length)s.history.at(-1).closingCash=s.cash;s.experience='open';s.pendingAcquisitionReveal=null;s.facilityNotices=[];s.pendingRecoveryNotices=[];s.pendingPeopleMoodNotices=[];s.clockUpdateSeen=true;s.boardAlerts=[];
  return s;
}
const out={};
const a=grow(901,10);out.route=G.serialize(a);
const b=grow(902,10);b.speedWaves={count:0,nextMonth:b.month+1,heralded:true};b.pendingDecision={type:'storm',districtId:'east',title:'Storm damage!',description:'Heavy winds damaged network equipment in East Meadow.',cost:12000};out.tray=G.serialize(b);
fs.writeFileSync('saves.json',JSON.stringify(out));console.log(Object.keys(out), a.month);
const st=G.deserialize(out.route);st.cash+=1000;out.stuck=JSON.stringify(st);
const w=G.deserialize(out.route);out.wallet=G.serialize(w);
fs.writeFileSync('saves.json',JSON.stringify(out));console.log('stuck save added');
{
 let s=G.deserialize(out.route);
 // Grow into two new regions (Phase 5: bids stop at a region's edge, so open Seaside and Mountain on the way; the
 // story rule opens each without the wait; the town counts as ready just for the opening), to 30 neighborhoods as before.
 s.cash=2_000_000;const open=x=>{const sc=x.scenario,st=new Map(x.districts.map(d=>[d.id,d.status]));x.scenario='chapters';x.districts.forEach(d=>d.status='active');const n=G.openRegion({...x,history:[...x.history,{month:x.month,operatingCashFlow:1}]});n.history=x.history;n.districts.forEach(d=>{if(st.has(d.id))d.status=st.get(d.id);});n.scenario=sc;return n;};s=G.expandFrontier(open(s),6);s=G.expandFrontier(s,2);s=G.expandFrontier(open(s),2);
 const R=G.regionSize;s.districts.forEach((d,i)=>{if(i>=R&&i<R*3&&i%R<3){d.status='active';d.technology='coax';d.capacity=300;d.subscribers=120;d.satisfaction=76;}});
 s.mapDiscoveries=[...(s.mapDiscoveries??[]),'staffing-agency'];s.staff=2;s.cash=420000;if(s.history.length)s.history.at(-1).closingCash=s.cash;
 s.boardAlerts=[{id:1,type:'opportunity',districtId:'north',title:'Community partnership opportunity!',description:'The neighborhood association in North Oaks invited your ISP to sponsor a broadband event.',createdMonth:s.month-5},{id:2,type:'competitor',districtId:'maple',title:'Budget Broadband challenges Maple Park!',description:'Budget Broadband is targeting customers with discounted service.',createdMonth:s.month-1}];s.boardAlertSeq=2;
 s.districts[2].deferredRepair={cost:9000,title:'Storm damage!',monthsDeferred:1};s.districts[2].outageMonths=2;
 out.big=G.serialize(s);console.log('big regions',Math.ceil(s.districts.length/R),'active',G.activeRegionCount(s));
}
fs.writeFileSync('saves.json',JSON.stringify(out));

{const t=G.deserialize(out.tray);t.shop.wrenches=2;t.districts[5].monthsRemaining=4;out.card=G.serialize(t);fs.writeFileSync('saves.json',JSON.stringify(out));console.log('card save');}
{const u=G.deserialize(out.route);u.districts[1].capacity=120;u.districts[1].subscribers=110;out.upg=G.serialize(u);fs.writeFileSync('saves.json',JSON.stringify(out));console.log('upg save');}
