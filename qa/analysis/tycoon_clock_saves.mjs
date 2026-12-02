// Seeded Tycoon saves for qa/tycoon_clock.py (stdout) and qa/tycoon_tuning.py (../tunesaves.json). Run from a folder holding src/.
import * as G from './src/game/engine.js';
const out = {};
function grow(seed, mode, scenario, months) {
  let s = G.createGame(mode, 'Cedar Bay', seed, 'Beacon Broadband', '⚡', scenario);
  for (let i = 0; i < months; i++) { s.pendingDecision = null; s = G.advanceMonth(s); }
  s.pendingDecision = null; s.pendingRecruitmentOffer = null; s.pendingInfrastructureUpgradeOffer = null;
  s.districts.slice(0, 4).forEach((d, i) => { d.status = 'active'; d.technology = ['coax','fiber','wireless','coax'][i]; d.capacity = 400; d.subscribers = 60 + i * 25; d.satisfaction = 78; });
  const b = s.districts[4]; b.status = 'building'; b.technology = 'fiber'; b.monthsRemaining = 3; b.capacity = 0;
  s.lateGameRisk.lastCrisisMonth = s.month; s.lateGameRisk.sequence = 1; s.lateGameRisk.firstCrisisWarningIssued = true; s.lastIncidentMonth = s.month; s.cash = 180000; if (s.history.length) s.history.at(-1).closingCash = s.cash; s.experience = 'open'; s.pendingAcquisitionReveal = null; s.facilityNotices = []; s.pendingRecoveryNotices = []; s.pendingPeopleMoodNotices = [];
  return s;
}
out.midyear = G.serialize(grow(901, 'balanced', 'classic', 7));
// Year-end save: pick a seed whose next two months run without a decision popup.
function calm(months, ahead) { for (let seed = 9000; seed < 9400; seed++) { const s = grow(seed, 'balanced', 'classic', months); let t = s, ok = true; for (let i = 0; i < ahead && ok; i++) { try { t = G.advanceMonth(t); } catch { ok = false; break; } if (t.pendingDecision || t.pendingRecruitmentOffer || t.pendingInfrastructureUpgradeOffer || t.pendingAcquisitionReveal || t.facilityNotices?.length || t.pendingRecoveryNotices?.length) ok = false; } if (ok) return s; } throw Error('no calm seed'); }
out.yearend = G.serialize(calm(10, 3));
out.midyear = G.serialize(calm(7, 2));
out.casual = G.serialize(grow(903, 'casual', 'classic', 22));
console.log(JSON.stringify(out));
// Saves for qa/tycoon_tuning.py (build planner discount and runway warning)
const tune = {};
tune.bootstrap = G.serialize(G.createGame('balanced', 'Cedar Bay', 41, 'Beacon Broadband', '⚡', 'bootstrap'));
const low = G.createGame('balanced', 'Cedar Bay', 42, 'Beacon Broadband', '⚡', 'classic'); low.cash = 62000; tune.lowcash = G.serialize(low);
tune.stronghold = G.serialize(G.createGame('balanced', 'Cedar Bay', 43, 'Beacon Broadband', '⚡', 'stronghold'));
import fs from 'fs'; fs.writeFileSync('../tunesaves.json', JSON.stringify(tune));
