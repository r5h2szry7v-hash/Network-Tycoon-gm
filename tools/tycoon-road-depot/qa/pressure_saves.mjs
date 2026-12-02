// Saves for the late-game pressure tests: a Rival Returns campaign under way plus Speed Wave weather,
// and a save in the rumor (herald) month. Run from /home/claude/work (needs saves.json and src/).
import * as G from './src/game/engine.js';
import fs from 'fs';
const saves=JSON.parse(fs.readFileSync('saves.json','utf8'));
const base=G.deserialize(saves.big);
const active=base.districts.filter(d=>d.status==='active');
// campaign: billboards in two active neighborhoods, one already answered elsewhere
const p=structuredClone(base);
p.rivalReturn={count:1,nextMonth:p.month+36,heralded:false,active:{rivalId:'value',startMonth:p.month,endMonth:p.month+7,billboards:[active[0].id,active[1].id],answered:[]}};
// weather: one neighborhood meh, one sad, a wave waiting in the tray
const pa=p.districts.filter(d=>d.status==='active');pa[2].speedWish=50;pa[3].speedWish=80;pa[4].speedWish=72;p.districts.find(d=>d.id===active[1].id).speedWish=80;p.districts.find(d=>d.id===active[0].id).speedWish=50;
p.speedWaves={count:1,nextMonth:p.month+30,heralded:false,startMonth:p.month};p.pendingSpeedWave={count:1,kind:'game-night',month:p.month};
saves.pressure=G.serialize(p);
// herald: the month before a campaign starts, Speed Wave clouds gathering too
const h=structuredClone(base);h.rivalReturn={count:0,nextMonth:h.month+3,heralded:false,active:null};h.speedWaves={count:0,nextMonth:h.month+2,heralded:true};
saves.herald=G.serialize(h);
fs.writeFileSync('saves.json',JSON.stringify(saves));console.log('pressure + herald saves', p.month, active.length,'active');
