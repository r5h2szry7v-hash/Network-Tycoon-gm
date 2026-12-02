// Saves for the townsfolk test: 'tf' = mid-game town whose neighbors already know you (letters flow now),
// 'tfold' = the same town from before townsfolk existed (should stay quiet for three months).
import * as G from './src/game/engine.js';
import fs from 'fs';
const saves=JSON.parse(fs.readFileSync('saves.json','utf8'));
const s=G.deserialize(saves.big);
const homes={rosa:'north',dev:'center',okafor:'east',mei:'square',hank:'farms',novak:'shore'},people={};
for(const [id,home] of Object.entries(homes)){const d=s.districts.find(x=>x.id===home),on=d&&(d.status==='active'||d.status==='upgrading');people[id]={stage:on?'online':'none',last:-99,onlineSince:on?s.month-2:null};}
s.townsfolk={start:0,quietUntil:0,people,letters:[],seq:0,announced:true};
saves.tf=G.serialize(s);saves.tfold=saves.big;
const L=structuredClone(s);L.townsfolk.letters=[{id:1,who:'rosa',kind:'thriving',month:L.month,read:false},{id:2,who:'mei',kind:'waiting',month:L.month,read:false}];L.townsfolk.seq=2;saves.tfletter=G.serialize(L);
fs.writeFileSync('saves.json',JSON.stringify(saves));
console.log('tf saves', Object.entries(people).map(([k,v])=>k+':'+v.stage).join(' '), '| east repair', !!s.districts.find(d=>d.id==='east').deferredRepair);
