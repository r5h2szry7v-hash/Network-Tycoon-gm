// Seeded Network Tycoon saves for qa/tycoon_progress.py. Run from a folder holding src/ made by
// `python3 tycoon_src.py extract index.html src` (with {"type":"module"} in src/package.json).
import * as G from './src/game/engine.js';
const out = {};
// A: Story Chapters, month 11, two active districts with 120 customers, not yet promoted
let a = G.createGame('balanced', 'Cedar Bay', 777, 'Beacon Broadband', '⚡', 'chapters');
for (let i = 0; i < 11; i++) a = G.advanceMonth(a);
a.districts.slice(0, 2).forEach(d => { d.status = 'active'; d.technology = 'coax'; d.capacity = 400; d.subscribers = 70; });
a.career = { ...(a.career || {}), stage: 0 }; a.pendingDecision = null;
a.experience = 'story'; a.storyCampaign = { chapter: 1, complete: false, profitStreakMonths: 0 };
out.story = G.serialize(a);
// B: Classic, month 5, three months insolvent
let b = G.createGame('balanced', 'Cedar Bay', 778, 'Beacon Broadband', '⚡', 'classic');
for (let i = 0; i < 5; i++) b = G.advanceMonth(b);
b.cash = -80000; b.insolvencyMonths = 2; b.pendingDecision = null; b.experience = 'open';
out.bankrupt = G.serialize(b);
console.log(JSON.stringify(out));
