// 'outage' save: Maple Park in a crisis-recovery outage (3 months, no pending repair), East Meadow with a
// pending repair, for the outage-recovery test.
import * as G from './src/game/engine.js';
import fs from 'fs';
const saves=JSON.parse(fs.readFileSync('saves.json','utf8'));
const s=G.deserialize(saves.big);
const m=s.districts.find(d=>d.id==='maple');m.outageMonths=3;m.deferredRepair=undefined;delete m.deferredRepair;m.satisfaction=58;
s.lateGameRisk.serviceRecovery={kind:'weather',districtIds:['maple']};s.lateGameRisk.weatherRecoveryDistrictIds=['maple'];
saves.outage=G.serialize(s);fs.writeFileSync('saves.json',JSON.stringify(saves));
console.log('outage save: maple', JSON.stringify({o:m.outageMonths,rep:!!m.deferredRepair}),'| east repair',!!s.districts.find(d=>d.id==='east').deferredRepair);
