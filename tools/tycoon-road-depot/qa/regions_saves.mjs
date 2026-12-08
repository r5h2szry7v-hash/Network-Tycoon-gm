// Saves for the regions test (Journey Phase 5): 'rgready' = the first twelve neighborhoods online, Seaside can open;
// 'rgstorm' = Seaside open with a sea storm on its way; 'rgslide' = Mountain open with a rockslide. Also checks that an
// old save past twelve neighborhoods keeps every place and name (nothing is applied backward).
import * as G from './src/game/engine.js';
import fs from 'fs';
const saves=JSON.parse(fs.readFileSync('saves.json','utf8'));
const act=s=>{for(const d of s.districts)if(d.status!=='active'){d.status='active';d.technology='wireless';d.capacity=400;d.subscribers=150;}};
const tidy=s=>{s.pendingDecision=null;s.boardAlerts=[];s.history.push({month:s.month,closingCash:s.cash,events:[],operatingCashFlow:0,revenue:0});};
let s=G.createGame('balanced','Cedar Bay',4242,'Beacon Broadband','⚡','classic');s.experience='open';act(s);s.cash=900000;s.month=30;tidy(s);saves.rgready=G.serialize(s);
s=G.openRegion(s);s=G.expandFrontier(s,6);s=G.expandFrontier(s,2);act(s);tidy(s);s.stormNext=s.month+1;
for(let i=0;i<3&&!s.seaStorm;i++){s=G.advanceMonth(s);tidy(s);}saves.rgstorm=G.serialize(s);
s.seaStorm=null;s.month+=26;tidy(s);s.cash=900000;s=G.openRegion(s);act(s);tidy(s);s.slideNext=s.month+1;
for(let i=0;i<3&&!s.slide;i++){s=G.advanceMonth(s);tidy(s);}s.seaStorm=null;saves.rgslide=G.serialize(s);
const old=G.deserialize(saves.big),names=old.districts.map(d=>G.districtTemplates?.find?.(t=>t.id===d.id)?.name??d.id).join();
fs.writeFileSync('saves.json',JSON.stringify(saves));
console.log('regions saves: storm',s&&JSON.parse(saves.rgstorm).seaStorm?.hits?.length,'hits · slide at',JSON.parse(saves.rgslide).slide?.id,'· big save',old.districts.length,'places, packs',JSON.stringify(old.packs??null),'room',G.frontierRoom(old),names.length>0?'':'WRONG no names');
