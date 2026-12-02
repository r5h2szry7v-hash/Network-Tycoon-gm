// 'recap' save: four real engine months on top of the 'tf' town — a neighborhood comes online, the rival
// moves, neighbors join — plus a letter in one of those months, for the recap screenshots and test.
import * as G from './src/game/engine.js';
import fs from 'fs';
const saves=JSON.parse(fs.readFileSync('saves.json','utf8'));
let s=G.deserialize(saves.tf);
const sq=s.districts.find(d=>d.id==='square');sq.status='building';sq.technology='coax';sq.monthsRemaining=2;sq.capacity=0;
for(let i=0;i<4;i++){s.pendingDecision=null;s.pendingRecruitmentOffer=null;s.pendingInfrastructureUpgradeOffer=null;s.pendingSpeedWave=null;s=G.advanceMonth(s);}
s.pendingDecision=null;s.townsfolk.people.mei={stage:'online',last:s.month-2,onlineSince:s.month-2};
s.townsfolk.letters=[{id:1,who:'mei',kind:'online',month:s.month-2,read:true}];s.townsfolk.seq=1;
saves.recap=G.serialize(s);fs.writeFileSync('saves.json',JSON.stringify(saves));
console.log('recap save month',s.month,'| last events',s.history.slice(-4).map(h=>h.events.filter(e=>/connected|🏢|⚔/.test(e)).join(' ; ')).join(' || '));
