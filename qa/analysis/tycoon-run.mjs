// Play Network Tycoon's real engine with a simple scripted operator and log pressure month by month.
import * as G from './game/engine.js';
const scenarios=Object.keys(G.campaignScenarios), seeds=[11,23,37,41,53,67,71,89,97,101];
const tryAll=(s,fns)=>{for(const f of fns){try{return f(s)}catch(_){}}return null};
const out=[];
for(const scenario of scenarios){ for(const seed of seeds){ for(const mode of ['balanced','casual']){
  let s=G.createGame(mode,'Cedar Bay',seed,'Beacon Broadband','⚡',scenario); const log=[];
  for(let month=1;month<=120;month++){
    let guard=0, decisions=[];
    while(s.pendingDecision&&guard++<6){const t=s.pendingDecision.type;decisions.push(t);
      let n=null;
      if(t==='storm'||t==='failure') n=tryAll(s,[x=>G.resolveDecision(x,'fix'),x=>G.resolveDecision(x,'temporary'),x=>G.resolveDecision(x,'ignore')]);
      else if(t==='crisis'){let plans=[];try{plans=G.crisisPlans(s)}catch(_){}; const ids=plans.map(p=>p.id??p.key??p.name).filter(Boolean); n=tryAll(s,[...ids.map(id=>x=>G.resolveCrisis(x,id)),...['contain','balanced','minimal','standard','rapid','full'].map(a=>x=>G.resolveCrisis(x,a))]); if(n&&!(n.pendingDecision!==s.pendingDecision)) {} }
      else if(t==='competitor'||t==='opportunity') n=tryAll(s,['outreach','hold','match','defend','ignore','price','service'].map(a=>x=>G.resolveStrategicDecision(x,a)));
      else n=tryAll(s,['accept','decline','support','skip','pay','wait','apply','pass','hold','invest','partner','negotiate','cut','protect','minimal'].map(a=>x=>G.resolveWorldEvent(x,a)));
      if(!n) break; s=Array.isArray(n)?n[0]:(n.state??n);
    }
    if(s.pendingRecruitmentOffer) s=tryAll(s,[x=>{const r=G.resolveRecruitmentOffer(x,true,Math.max(1,G.staffNeeded(x)-x.staff));return r.state??r},x=>{const r=G.resolveRecruitmentOffer(x,false,0);return r.state??r}])||s;
    if(s.pendingInfrastructureUpgradeOffer) s=tryAll(s,[x=>{const r=G.resolveInfrastructureUpgradeOffer(x,[]);return r.state??r}])||s;
    if(s.acquisitionOffer&&!s.pendingDecision) s=tryAll(s,[x=>G.resolveAcquisition(x,'pass')])||s;
    for(const st of (s.communityStories||[]).filter(x=>x.status==='pending')) s=tryAll(s,[x=>G.resolveCommunityStory(x,st.id,'listen'),x=>G.resolveCommunityStory(x,st.id,'decline')])||s;
    while(G.staffNeeded(s)>s.staff&&s.cash>25000){const n=tryAll(s,[x=>G.hire(x)]);if(!n)break;s=n}
    // build the cheapest reachable district when cash allows a cushion
    const options=s.districts.filter(d=>G.canBuild(s,d.id)).map(d=>{let q=null;try{q=G.quoteConstruction(s,d.id,'coax',false)}catch(_){};return {id:d.id,cost:q?.cost??Infinity}}).sort((a,b)=>a.cost-b.cost);
    for(const o of options){if(s.pendingDecision||s.cash<o.cost+8000)break;const n=tryAll(s,[x=>G.build(x,o.id,'coax'),x=>G.build(x,o.id,'wireless')]);if(n)s=n}
    if(s.cash<15000&&!s.pendingDecision){const n=tryAll(s,[x=>G.borrow(x,(G.loanAmounts||[50000])[0])]);if(n)s=n.state??n}
    if(s.bankrupt){log.push({month,bankrupt:true});break}
    let next=null;try{next=G.advanceMonth(s)}catch(e){ if(String(e).includes('urgent')) {continue} log.push({month,error:String(e).slice(0,80)});break}
    s=next;
    const active=s.districts.filter(d=>d.status==='active'||d.status==='upgrading');
    log.push({month,cash:Math.round(s.cash),subs:active.reduce((a,d)=>a+d.subscribers,0),active:active.length,districts:s.districts.length,decisions:decisions.length+(s.pendingDecision?1:0),pending:s.pendingDecision?.type||'',crisisSeq:s.lateGameRisk?.sequence??0,rival:+(s.districts.reduce((a,d)=>a+(d.competitorBonus||0),0)).toFixed(2),achieved:Object.keys(s.victory?.achieved||{}).length,stage:s.career?.stage??0,bankrupt:!!s.bankrupt});
    if(s.bankrupt)break;
  }
  out.push({scenario,seed,mode,log});
}}}
import fs from 'fs'; fs.writeFileSync('/home/claude/analysis/tycoon.json',JSON.stringify(out));
for(const sc of scenarios){const runs=out.filter(r=>r.scenario===sc&&r.mode==='balanced');const br=runs.filter(r=>r.log.some(l=>l.bankrupt)).length;const last=runs.map(r=>r.log.at(-1));console.log(sc,'bankrupt',br,'/',runs.length,'| last month',last.map(l=>l.month).join(','),'| active',last.map(l=>l.active).join(','),'| goals',last.map(l=>l.achieved).join(','),'| errors',runs.map(r=>r.log.find(l=>l.error)?.error).filter(Boolean)[0]||'')}
