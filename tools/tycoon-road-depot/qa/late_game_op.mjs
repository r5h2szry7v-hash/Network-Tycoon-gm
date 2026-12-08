// Late-game copy of the QA harness operator (analysis/tycoon_operator.mjs) that also answers The Rival Returns
// billboards (RIVAL=ignore never answers) and logs late-game decisions, billboards and customers.
// Network Tycoon: a competent scripted operator that plays the real engine month by month, per campaign
// scenario, and records the difficulty curve (cash headroom, distress, bankruptcies, career stages, story
// chapters, victory tracks).
// Run from a folder holding src/ made by `python3 tycoon_src.py extract index.html src`
// (with {"type":"module"} in src/package.json):
//   node tycoon_operator.mjs <out.json> [seeds=20] [months=120] [mode=balanced] [style=competent]
// style "competent": keeps a cash reserve, builds the best-value reachable district, adds capacity at 85% use,
// converts to fiber when rich, bids for greenfield regions once the map is built out, answers every event with
// the sensible option, borrows through the real lender odds when cash runs low.
// style "eager": same, but builds whenever it can pay (small reserve) — a keen new player.
// style "lazy": builds, hires and adds room like "competent", but drives past every choice: Mack takes the safe
// default at month's end (the road's rvApplyDefaults), nobody reads letters, answers billboards, tunes up or picks a
// year plan. Big incidents still stop the drive and get the cheapest answer.
// Every run also logs what reached the player each month (road_model.mjs): pop-ups that stop the drive, new tray
// items, ribbons, Needs you items and who decided what. Summarize with interruptions_summary.mjs.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
// SRC=<folder> picks which extracted build to play (default ./src), so before/after builds can be compared.
const SRC = path.resolve(process.env.SRC || './src');
const G = await import(pathToFileURL(path.join(SRC, 'game/engine.js')).href);
const { districtTemplates: DT } = await import(pathToFileURL(path.join(SRC, 'game/data.js')).href);
const { roadModel } = await import(pathToFileURL(path.resolve(path.dirname(new URL(import.meta.url).pathname), 'road_model.mjs')).href);
// JOURNEY=1 plays with the Journey switch on: the real director.js picks one stop at a time (road_model.mjs).
const JOURNEY = process.env.JOURNEY === '1';
const ROAD = roadModel(SRC, G, DT, { journey: JOURNEY });

const [out = 'tycoon-op.json', seedsArg = '20', monthsArg = '120', mode = 'balanced', style = 'competent'] = process.argv.slice(2);
const SEEDS = Array.from({ length: +seedsArg }, (_, i) => 1009 + i * 7919);
const MONTHS = +monthsArg;
const SCENARIOS = process.env.SCENARIOS ? process.env.SCENARIOS.split(',') : Object.keys(G.campaignScenarios);
const LAZY = style === 'lazy';
// This month's tally of who decided what (filled by manage, planYear and play).
let M = { player: [], mack: [] };
const player = k => M.player.push(k);

const CHAPTERS = [
  ['connected', 1], ['customers', 250], ['connected', 4], ['connected', 6], ['reputation', 75], ['regions', 2], ['fiber', 1],
  ['connected', 10], ['customers', 1500], ['regions', 3], ['profitStreak', 6], ['connected', 13], ['customers', 3000],
  ['connected', 16], ['fiber', 4], ['profitStreak', 9], ['connected', 20], ['lifetimeRevenue', 3_000_000],
];

let rngState = 1;
const rand = () => { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; };
const tryDo = (s, ...fns) => { for (const f of fns) { try { const r = f(s); if (r) return r.state ?? r; } catch (_) { } } return null; };
const isOn = d => d.status === 'active' || d.status === 'upgrading';
const activeCount = s => s.districts.filter(isOn).length;
const subs = s => s.districts.reduce((a, d) => a + d.subscribers, 0);

const payment = (balance, annualRate = 0.08, months = 36) => { const r = annualRate / 12; return months <= 0 ? balance : r ? balance * r / (1 - (1 + r) ** -months) : balance / months; };
const debtService = s => s.loans.filter(l => l.balance > 0).reduce((a, l) => a + payment(l.balance, l.annualRate, l.remainingMonths), 0);
const fixedCost = s => (850 + 2400 * s.staff) * (s.mode === 'casual' ? 0.8 : 1) * G.campaignScenarios[s.scenario].operatingFactor;
function reserve(s) {
  const last = s.history.at(-1);
  const burn = last ? Math.max(0, -(last.operatingCashFlow ?? 0)) : 0;
  return style === 'eager' ? 5_000 + 2 * burn : 12_000 + 4 * burn + 1500 * s.staff + 3 * debtService(s);
}

function answerDecision(s) {
  const e = s.pendingDecision, R = reserve(s);
  switch (e.type) {
    case 'storm': case 'failure': {
      const cost = G.repairRecoveryCost(s, e.cost);
      return s.cash >= cost + R / 2 ? tryDo(s, x => G.resolveDecision(x, 'fix'), x => G.resolveDecision(x, 'temporary'))
        : tryDo(s, x => G.resolveDecision(x, 'temporary'), x => G.resolveDecision(x, 'ignore'));
    }
    case 'competitor':
      return tryDo(s, ...(s.cash >= 5000 + R ? ['rebate', 'marketing', 'hold'] : s.cash >= 6000 + R / 2 ? ['marketing', 'hold'] : ['hold']).map(a => x => G.resolveStrategicDecision(x, a)));
    case 'opportunity':
      return tryDo(s, ...(s.cash >= 3500 + R ? ['outreach', 'hold'] : ['hold']).map(a => x => G.resolveStrategicDecision(x, a)));
    case 'housing': return tryDo(s, ...(s.cash >= 9000 + R ? ['premium', 'pass'] : s.cash >= 4000 + R ? ['modest', 'pass'] : ['pass']).map(a => x => G.resolveWorldEvent(x, a)));
    case 'contract': return tryDo(s, ...(s.cash >= 6500 + R ? ['premium', 'pass'] : s.cash >= 2500 + R / 2 ? ['standard', 'pass'] : ['pass']).map(a => x => G.resolveWorldEvent(x, a)));
    case 'labor': return tryDo(s, ...(s.cash >= 9000 + R ? ['contractors', 'wages'] : ['wages', 'delay']).map(a => x => G.resolveWorldEvent(x, a)));
    case 'downturn': return tryDo(s, ...(s.cash >= 4000 + R / 2 ? ['efficiency', 'steady'] : ['steady']).map(a => x => G.resolveWorldEvent(x, a)));
    case 'grant': {
      const amb = G.grantOdds(s, true) * 100_000 > G.grantOdds(s, false) * 50_000;
      return tryDo(s, ...(s.cash >= 2500 ? [amb ? 'ambitious' : 'safe', 'pass'] : ['pass']).map(a => x => G.resolveWorldEvent(x, a)));
    }
    case 'crisis': {
      let plans = []; try { plans = G.crisisPlans(s); } catch (_) { }
      // Balanced response when it leaves the reserve intact, else the cheapest.
      const order = [plans[1], plans[2], plans[0]].filter(Boolean).filter(p => s.cash - p.cost >= R / 2);
      const pick = (order[0] ?? plans.at(-1));
      return pick ? tryDo(s, x => G.resolveCrisis(x, pick.action, 0)) : null;
    }
    default: return null;
  }
}

// Answers one board item the way the page does (openBoardAlert, then the decision, then it leaves the board).
function answerAlert(s, a) {
  const t = structuredClone(s); t.pendingDecision = { ...a };
  const n = answerDecision(t); if (!n) return null;
  n.pendingDecision = null; n.boardAlerts = (n.boardAlerts ?? []).filter(x => x.id !== a.id); player(a.type); return n;
}

// The careful player's answer to a Journey stop (the same choices it makes in the old flow). null = drove past.
function answerStop(s, st) {
  const k = st.kind;
  if (k === 'decision' || k === 'crisis') { const t = s.pendingDecision?.type, n = answerDecision(s); if (n) player(t); return n; }
  if (k === 'offer') { const a = (s.boardAlerts ?? []).find(x => x.id === st.alertId); return a ? answerAlert(s, a) : null; }
  if (k === 'recruit') { player('recruit'); return tryDo(s, x => G.resolveRecruitmentOffer(x, x.cash > reserve(x) + 10_000, Math.max(1, G.staffNeeded(x) - x.staff)), x => G.resolveRecruitmentOffer(x, false, 0)); }
  if (k === 'infra') { player('infra'); return tryDo(s, x => G.resolveInfrastructureUpgradeOffer(x, [])); }
  if (k === 'speed') { player('speed'); s.pendingSpeedWave = null; return s; }
  if (k === 'letter') { st.letter.read = true; return s; }
  if (k === 'townhall') { const story = (s.communityStories ?? []).find(x => x.id === st.storyId); return story ? answerTownHall(s, story) : null; }
  if (k === 'rival') { let cost; try { cost = G.billboardAnswerCost(s, st.districtId); } catch (_) { return null; } if (s.cash < cost + reserve(s)) return null; const n = tryDo(s, x => G.answerBillboard(x, st.districtId)); if (n) { player('billboard'); n._answers = (n._answers ?? 0) + 1; n._answerSpend = (n._answerSpend ?? 0) + cost; } return n; }
  // Phase 5: open the region when there is money for it, crews to the two places a storm would hurt most (big storms
  // always hit, small ones half the time), and the shortest detour around a rockslide (Mack's long way if cash is short).
  if (k === 'region') { if (s.cash < G.regionOpenCost(s) + reserve(s)) return null; player('region'); return tryDo(s, x => G.openRegion(x)); }
  if (k === 'packnews') { ROAD.jd.jdState(s).done.packnews = s.month; return s; }
  if (k === 'sea' && s.seaStorm) { player('storm'); const loss = h => (h.big ? 1 : .5) * (s.districts.find(d => d.id === h.id)?.subscribers ?? 0); return tryDo(s, x => G.shelterStorm(x, [...x.seaStorm.hits].sort((a, b) => loss(b) - loss(a)).slice(0, 2).map(h => h.id))); }
  if (k === 'slide' && s.slide) { player('slide'); return tryDo(s, x => G.fixSlide(x, G.detourGrid(x.slide.seed).best)) ?? tryDo(s, x => G.fixSlide(x, null)); }
  if (k === 'acq') { player('acq'); const n = tryDo(s, x => G.resolveAcquisition(x, 'pass')) ?? s; n.pendingAcquisitionReveal = false; return n; }
  return null;
}

function manage(s) {
  // Offers and stories
  if (LAZY) return manageBuild(s);
  // With the Journey on, offers, letters, Town Hall, waves and board items reach the player as stops (answerStop).
  if (!JOURNEY) s = manageOffers(s);
  s = manageRoad(s);
  return manageBuild(s);
}

// What the old tray, pop-ups and Needs you put in front of the careful player.
function manageOffers(s) {
  if (s.pendingSpeedWave) { player('speed'); s.pendingSpeedWave = null; }
  if (s.pendingRecruitmentOffer) player('recruit');
  if (s.pendingInfrastructureUpgradeOffer) player('infra');
  if (s.acquisitionOffer && !s.pendingDecision) player('acq');
  s.pendingRecoveryNotices = []; s.facilityNotices = []; s.pendingAcquisitionReveal = false; ROAD.readLetters(s);
  if (s.pendingRecruitmentOffer) s = tryDo(s, x => G.resolveRecruitmentOffer(x, x.cash > reserve(x) + 10_000, Math.max(1, G.staffNeeded(x) - x.staff)), x => G.resolveRecruitmentOffer(x, false, 0)) ?? s;
  if (s.pendingInfrastructureUpgradeOffer) s = tryDo(s, x => G.resolveInfrastructureUpgradeOffer(x, [])) ?? s;
  if (s.acquisitionOffer && !s.pendingDecision) s = tryDo(s, x => G.resolveAcquisition(x, 'pass')) ?? s;
  // Board items (rival moves, partnerships, housing bids, contracts, crew shortages, slow economy, grants) wait 6
  // months on the board; Needs you lists them in their last month, where the careful player answers them.
  for (const a of (s.boardAlerts ?? []).filter(a => s.month - (a.createdMonth ?? s.month) >= 5)) s = answerAlert(s, a) ?? s;
  for (const st of (s.communityStories ?? []).filter(x => x.status === 'pending')) {
    s = answerTownHall(s, st);
  }
  return s;
}

// Town Hall: support it when cash allows, otherwise listen.
function answerTownHall(s, st) {
  const cost = (() => { try { return G.communitySupportCost(s, st.districtId); } catch (_) { return 1e9; } })();
  player('townhall');
  return tryDo(s, ...(s.cash >= cost + reserve(s) ? ['support', 'listen', 'decline'] : ['listen', 'decline']).map(c => x => G.resolveCommunityStory(x, st.id, c))) ?? s;
}

// Tune-Ups and billboard answers: Depot and road-card actions, open to the careful player in both flows.
function manageRoad(s) {
  // Speed Waves (builds that have them): tune up a neighborhood once its wish shows (😐 or 😟) if cash allows.
  // WAVES=ignore plays a player who never answers.
  if (G.tuneUp && process.env.WAVES !== 'ignore') for (const d of s.districts.filter(d => d.status === 'active' && d.speedWish >= 34).sort((a, b) => b.subscribers - a.subscribers)) {
    let cost; try { cost = G.tuneUpCost(s, d.id); } catch (_) { continue; }
    if (s.cash >= cost + reserve(s)) { const n = tryDo(s, x => G.tuneUp(x, d.id)); if (n) { s = n; s._tuneUps = (s._tuneUps ?? 0) + 1; player('tuneup'); } }
  }
  // The Rival Returns: answer standing billboards, biggest neighborhood first, if cash allows. RIVAL=ignore never does.
  if (G.answerBillboard && process.env.RIVAL !== 'ignore') for (const id of [...(s.rivalReturn?.active?.billboards ?? [])].sort((a, b) => (s.districts.find(d => d.id === b)?.subscribers ?? 0) - (s.districts.find(d => d.id === a)?.subscribers ?? 0))) {
    let cost; try { cost = G.billboardAnswerCost(s, id); } catch (_) { continue; }
    if (s.cash >= cost + reserve(s)) { const n = tryDo(s, x => G.answerBillboard(x, id)); if (n) { s = n; player('billboard'); s._answers = (s._answers ?? 0) + 1; s._answerSpend = (s._answerSpend ?? 0) + cost; } }
  }
  return s;
}

// Crews, repairs, building, room, loans and regions: what both careful and lazy players do at the Depot.
// REPAIRS=skip plays a lazy player who never pays for a real repair either (Mack's temporary fixes only).
function manageBuild(s) {
  // Crews
  for (let g = 0; g < 6 && G.staffNeeded(s) > s.staff && s.cash > 8000; g++) { const n = tryDo(s, x => G.hire(x)); if (!n) break; s = n; }
  // Deferred repairs
  if (!(LAZY && process.env.REPAIRS === 'skip')) for (const d of s.districts.filter(d => d.deferredRepair)) {
    const cost = G.repairRecoveryCost(s, d.deferredRepair.cost);
    if (s.cash >= cost + reserve(s)) { const n = tryDo(s, x => G.completeDeferredRepair(x, d.id)); if (n) { s = n; player('repair'); } }
  }
  // Capacity where the network is nearly full
  for (const d of s.districts.filter(d => d.status === 'active' && d.capacity > 0 && d.subscribers / d.capacity >= 0.85)) {
    const cost = G.projectCost(s, d.id, d.technology) * 0.45;
    if (s.cash >= cost + reserve(s)) s = tryDo(s, x => G.upgrade(x, d.id)) ?? s;
  }
  // New builds: best customers-per-dollar first
  const building = s.districts.filter(d => d.status === 'building').length;
  const maxBuilds = style === 'eager' ? 4 : 2;
  const options = s.districts.filter(d => G.canBuild(s, d.id)).map(d => {
    const t = DT.find(t => t.id === d.id);
    const quotes = ['fiber', 'coax', 'wireless'].map(tech => ({ tech, cost: (() => { try { return G.quoteConstruction(s, d.id, tech, false).cost; } catch (_) { return Infinity; } })() }));
    const value = t ? t.premises * t.baseAdoption * (1 - (t.competitorShare ?? 0)) : 1;
    return { id: d.id, quotes, value, score: value / quotes[1].cost };
  }).sort((a, b) => b.score - a.score);
  // A story player works on the current chapter: for "Serve N regions", a neighborhood in a region with none online
  // comes first (the game's stop and goal card point there).
  const goal = s.scenario === 'chapters' ? CHAPTERS[s._chapter ?? 0] : null, regionOf = id => Math.floor(s.districts.findIndex(d => d.id === id) / G.regionSize);
  let saveFor = null;
  if (goal?.[0] === 'regions' && G.activeRegionCount(s) < goal[1]) { const lit = new Set(s.districts.filter(isOn).map(d => regionOf(d.id))); options.sort((a, b) => lit.has(regionOf(a.id)) - lit.has(regionOf(b.id))); if (options[0] && !lit.has(regionOf(options[0].id)) && !s.districts.some(d => d.status === 'building' && !lit.has(regionOf(d.id)))) saveFor = options[0].id; }
  let started = building;
  for (const o of options) {
    if (started >= maxBuilds || s.pendingDecision) break;
    const R = reserve(s);
    // Until revenue flows, the company must also carry its fixed costs through construction (+3 months).
    const months = tech => ({ wireless: 3, coax: 6, fiber: 9 })[tech] + 3;
    const runway = tech => activeCount(s) ? 0 : (style === 'eager' ? 0 : fixedCost(s) * months(tech));
    const fits = q => s.cash >= q.cost + R + runway(q.tech);
    const choice = o.quotes.find(q => q.tech === 'fiber' && fits(q) && s.cash >= q.cost + R + 120_000) ?? o.quotes.find(q => q.tech === 'coax' && fits(q)) ?? o.quotes.find(q => q.tech === 'wireless' && fits(q));
    if (!choice) { if (o.id === saveFor) break; continue; } // saving up for the new region's first neighborhood
    const n = tryDo(s, x => G.build(x, o.id, choice.tech)); if (n) { s = n; started++; }
  }
  // Growth loan: a profitable company borrows (through the real lender odds) to fund the next good build.
  const last = s.history.at(-1);
  if (!s.pendingDecision && started === building && options.length && last && (last.operatingCashFlow ?? 0) > 0 && G.activeLoanCount(s) < (style === 'eager' ? 3 : 2) && s.cash >= G.loanApplicationFee) {
    const need = options[0].quotes[1].cost + reserve(s) - s.cash, amount = G.loanAmounts(s).find(a => a >= need);
    if (need > 0 && amount && (style === 'eager' || (last.operatingCashFlow ?? 0) - debtService(s) >= 1.3 * payment(amount))) { const r = tryDo(s, x => G.applyFinancingOutcome(x, rand(), amount)); if (r) s = r; }
  }
  // Fiber conversions once comfortable (a story player whose chapter asks for fiber converts as soon as it can pay)
  const storyFiber = s.scenario === 'chapters' && CHAPTERS[s._chapter ?? 0]?.[0] === 'fiber';
  for (const d of s.districts.filter(d => d.status === 'active' && d.technology !== 'fiber')) {
    let q; try { q = G.quoteConstruction(s, d.id, 'fiber', true); } catch (_) { continue; }
    if (s.cash >= q.cost + reserve(s) + (storyFiber ? 0 : 150_000)) s = tryDo(s, x => G.upgradeTechnology(x, d.id)) ?? s;
  }
  // Phase 5: a region pack opens like a bid; without the Journey (no stops) the careful player also shelters storms and
  // lays the shortest detour here. The lazy player leaves storms and slides to Mack (Journey) or lets them land.
  if (!JOURNEY && !LAZY) { if (s.seaStorm && !s.seaStorm.how) s = answerStop(s, { kind: 'sea' }) ?? s; if (s.slide) s = answerStop(s, { kind: 'slide' }) ?? s; }
  // Greenfield regions once the reachable map is built out
  // ...or, with a healthy surplus, at most once a year while the current map is still being built.
  const surplus = s.cash >= reserve(s) + 250_000 && s.month - (s._lastBid ?? -99) >= 12;
  // A story player whose current chapter asks for another region bids as soon as it can afford one.
  const storyNeedsRegion = s.scenario === 'chapters' && CHAPTERS[s._chapter ?? 0]?.[0] === 'regions' && s.month - (s._lastBid ?? -99) >= 1;
  if (G.regionReady?.(s) && (!JOURNEY || LAZY) && ((!options.length && !building) || surplus || storyNeedsRegion) && s.cash >= G.regionOpenCost(s) + reserve(s) + (storyNeedsRegion ? 0 : 100_000)) { const n = tryDo(s, x => G.openRegion(x)); if (n) { s = n; s._lastBid = s.month; player('region'); } }
  if (((!options.length && !building) || surplus || storyNeedsRegion) && s.expansion < 20 && !s.bankrupt) {
    for (const count of storyNeedsRegion ? [6, 4, 2] : [4, 2]) {
      let cost; try { cost = G.greenfieldBidCost(s.expansion, count); } catch (_) { continue; }
      if (s.cash >= cost + reserve(s) + (storyNeedsRegion ? 0 : 100_000) && (s.greenfieldRetryMonth ?? 0) <= s.month) { const n = tryDo(s, x => G.expandFrontier(x, count)); if (n) { s = n; s._lastBid = s.month; break; } }
    }
  }
  // Borrow through the real lender odds when cash is thin
  if (s.cash < 20_000 && !s.bankrupt && G.activeLoanCount(s) < 3 && s.cash >= G.loanApplicationFee) {
    const amounts = G.loanAmounts(s);
    const r = tryDo(s, x => G.applyFinancingOutcome(x, rand(), amounts[0]));
    if (r) s = r;
  }
  return s;
}

// Year in Review (builds that have it): at each year end pick one focus for the next 12 months.
// Careful: save money when cash is thin, keep neighbors happy when satisfaction sags, otherwise grow. Bold: always grow.
// PLANS=off skips the choice (a player who closes the card).
function planYear(s) {
  if (!G.chooseYearPlan || s.month === 0 || s.month % 12 || (s.yearReviewsDone ?? 0) >= s.month / 12) return s;
  // The fork stops the truck either way; "keep driving with no plan" is still a tap.
  player('fork'); if (LAZY || process.env.PLANS === 'off') return s;
  const on = s.districts.filter(isOn), sat = on.length ? on.reduce((a, d) => a + d.satisfaction, 0) / on.length : 75;
  const focus = process.env.PLANFORCE || (style === 'eager' ? 'growth' : s.cash < reserve(s) + 60_000 ? 'savings' : sat < 68 ? 'neighbors' : 'growth');
  s = tryDo(s, x => G.chooseYearPlan(x, focus)) ?? s; (s._plans ??= []).push(focus); return s;
}

function play(scenario, seed) {
  rngState = seed;
  let s = G.createGame(mode, 'Cedar Bay', seed, 'Beacon Broadband', '⚡', scenario);
  ROAD.reset(); const story = scenario === 'chapters'; let chapterReady = false, pending = { pop: [], ribbons: [], tray: [] };
  // Story mode with the Journey on (Phase 3): the chapter moves on only when its "chapter done" stop is taken on the road
  // (storyCh), each chapter starts with a neighbor's stop, and Act 2 brings the first rival early. actMonth: month each act ended.
  let storyCh = 1; const actMonth = [];
  const statsOf = x => ({ connected: activeCount(x), customers: subs(x), regions: G.activeRegionCount(x), fiber: x.districts.filter(d => isOn(d) && d.technology === 'fiber').length, reputation: x.reputation, profitStreak, lifetimeRevenue: x.history.reduce((a, h) => a + (h.revenue ?? 0), 0) });
  const storyNow = story && JOURNEY ? () => storyCh <= CHAPTERS.length ? { chapter: storyCh, ready: statsOf(s)[CHAPTERS[storyCh - 1][0]] >= CHAPTERS[storyCh - 1][1] } : null : null;
  const log = [], chapterMonth = [], stageMonth = { 0: 0 };
  let profitStreak = 0, chapter = 0, minCash = s.cash, distress = 0, errors = 0;
  for (let m = 1; m <= MONTHS; m++) {
    const before = { d: !!s.pendingDecision, rec: !!s.pendingRecruitmentOffer, inf: !!s.pendingInfrastructureUpgradeOffer, acq: !!s.acquisitionOffer, story: (s.communityStories ?? []).some(x => x.status === 'pending'), wave: !!s.speedWaveNotice && s.speedWaveNotice.type !== 'herald', wish: s.districts.some(d => d.status === 'active' && d.speedWish >= 34), rival: !!s.rivalReturnNotice && s.rivalReturnNotice.type !== 'herald' && s.rivalReturnNotice.type !== 'end', board: (s.rivalReturn?.active?.billboards.length ?? 0) > 0, year: s.month > 0 && s.month % 12 === 0, board_alert: (s.boardAlertSeq ?? 0) > (s._seenAlerts ?? 0) };
    s._seenAlerts = s.boardAlertSeq ?? 0;
    const decided = Object.entries(before).filter(([, v]) => v).map(([k]) => k);
    M = { player: [], mack: [] };
    const decide = () => { for (let g = 0; g < 8 && s.pendingDecision && !(LAZY && s.pendingDecision.type !== 'crisis'); g++) { const t = s.pendingDecision.type, n = answerDecision(s); if (!n) break; s = n; player(t); } };
    let road;
    if (JOURNEY) {
      // Four weeks of road: the director shows one stop at a time; the careful player answers it, the lazy one
      // drives past (story stops are progress, so both take those). The Depot visit happens in week 1.
      road = { ...pending, tray: [], needs: [] };
      // Checks from the plan: an optional stop never comes less than a month after the last one (spacing), and no
      // stop waits past its last month without the player or Mack settling it (stuck).
      let wk = 0; road.spacing = 0; road.stuck = 0;
      const env = () => ROAD.env(s, { chapterReady, story: storyNow }), shown = x => { road.tray.push(x.kind); if (x.lane === 'optional' && wk - s.journey.lastStopWeek < 4) road.spacing++; };
      for (let w = 0; w < 4; w++) {
        wk = s.month * 4 + w;
        const st = ROAD.jd.jdNext(s, env(), s.month * 4 + w, shown);
        if (w === 0) road.needs = st ? [st.kind] : [];
        if (st?.kind === 'story') { chapterReady = false; player('story'); if (storyNow) { const was = ROAD.jd.jdActOf(storyCh).n; storyCh++; const now = ROAD.jd.jdActOf(Math.min(storyCh, CHAPTERS.length)).n; if (storyCh > CHAPTERS.length || now > was) actMonth.push(s.month); if (now > was && storyCh <= CHAPTERS.length) ROAD.jd.jdActStart(s, now); } }
        else if (st?.kind === 'intro') { ROAD.jd.jdState(s).done[st.key] = s.month; }
        else if (st && !LAZY) { const n = answerStop(s, st); if (n) { s = n; const j = ROAD.jd.jdState(s); j.opened = st.key; j.pick = { key: st.key, choice: 'answered', acted: true }; } }
        if (w === 0) { s = manage(s); s = planYear(s); }
      }
      ROAD.jd.jdNext(s, env(), s.month * 4 + 3, shown);
      const r = ROAD.jd.jdMonthEnd(s, env(), s.month * 4 + 3); s = r.g; M.mack.push(...r.kinds); if (r.notes.length) road.ribbons.push('mack');
      // Phase 2 callbacks: each due one is a ribbon when the truck passes the place.
      for (const c of ROAD.jd.jdDueCallbacks(s, road.ribbons.length)) if (c.ribbon) road.ribbons.push('callback');
      { const j = s.journey; for (const x of ROAD.jd.jdStops(s, env())) if (!(x.key in j.done) && x.lane !== 'story' && x.kind !== 'crisis' && s.month - (j.seen[x.key] ?? s.month) > 6) road.stuck++; }
      if (s.pendingDecision?.type === 'crisis') road.pop.push('crisis');
    } else {
    road = { ...pending, needs: ROAD.needs(s, { chapterReady, chapter }) };
    if (chapterReady) { player('story'); chapterReady = false; }
    if (!LAZY) decide();
    s = manage(s);
    s = planYear(s);
    }
    if (LAZY && !JOURNEY) {
      // Month's end: Mack's safe defaults, then an unanswered big incident pops up and must be answered.
      const r = ROAD.mackDefaults(s, tryDo); s = r.s; M.mack.push(...r.kinds); if (r.kinds.length) road.ribbons.push('mack');
      if (s.pendingDecision?.type === 'crisis') road.pop.push('crisis');
    }
    // Closing any dialog on today's road shows the waiting "service is back" notice next (app.js pop-up chain) and
    // clears it, so the hands-off player sees it too. (Before Phase 1 the model kept it, and with it the engine's
    // pause on new big incidents, which made hands-off play look safer than it is.)
    if (LAZY && !JOURNEY && road.pop.length && s.pendingRecoveryNotices?.length) { road.pop.push('recovery'); s.pendingRecoveryNotices = []; }
    decide();
    if (s.pendingDecision) { errors++; break; }
    ROAD.settle(s, { chapterReady, chapter });
    const prior = new Map(s.districts.map(d => [d.id, d.status])), chapterBefore = chapter;
    try { s = G.advanceMonth(s); } catch (e) { errors++; log.push({ month: m, error: String(e).slice(0, 100) }); break; }
    const l = s.history.at(-1);
    profitStreak = (l.operatingCashFlow ?? 0) > 0 ? profitStreak + 1 : 0;
    const stats = { connected: activeCount(s), customers: subs(s), regions: G.activeRegionCount(s), fiber: s.districts.filter(d => isOn(d) && d.technology === 'fiber').length, reputation: s.reputation, profitStreak, lifetimeRevenue: s.history.reduce((a, h) => a + (h.revenue ?? 0), 0) };
    while (chapter < CHAPTERS.length && stats[CHAPTERS[chapter][0]] >= CHAPTERS[chapter][1]) { chapterMonth.push(s.month); chapter++; }
    s._chapter = chapter;
    if (s.speedWaveNotice?.type === 'wave' && s.speedWaveNotice.month === s.month) s.pendingSpeedWave = { count: s.speedWaveNotice.count };
    chapterReady = story && chapter > chapterBefore;
    pending = ROAD.monthEnd(s, prior, { chapterReady, chapter, story });
    const stage = s.career?.stage ?? 0; if (stageMonth[stage] === undefined) for (let k = 0; k <= stage; k++) stageMonth[k] ??= s.month;
    minCash = Math.min(minCash, s.cash); if (s.cash < 15_000 || s.bankrupt) distress++;
    log.push({ month: s.month, waves: s.speedWaves?.count ?? 0, wish: s.districts.filter(d => d.speedWish > 0).length, sad: s.districts.filter(d => d.speedWish >= 67 && d.status === 'active').length, cash: Math.round(s.cash), ocf: Math.round(l.operatingCashFlow ?? 0), revenue: Math.round(l.revenue ?? 0), subs: stats.customers, active: stats.connected, regions: stats.regions, stage, chapter, rep: s.reputation, districts: s.districts.length, expansion: s.expansion, loans: G.activeLoanCount(s), bankrupt: !!s.bankrupt, decided, road: { ...road, player: M.player, mack: M.mack }, boards: s.rivalReturn?.active?.billboards.length ?? 0, campaigns: s.rivalReturn?.count ?? 0, achieved: Object.keys(s.victory?.achieved ?? {}).length });
    if (s.bankrupt) break;
  }
  return { scenario, seed, mode, style, plans: s._plans ?? [], tuneUps: s._tuneUps ?? 0, answers: s._answers ?? 0, answerSpend: s._answerSpend ?? 0, bankruptMonth: s.bankrupt ? s.month : null, minCash: Math.round(minCash), distressMonths: distress, chapterMonth, actMonth, storyChapter: storyCh, stageMonth, victory: s.victory?.achieved ?? {}, errors, log };
}

const runs = [];
for (const sc of SCENARIOS) for (const seed of SEEDS) runs.push(play(sc, seed));
fs.writeFileSync(out, JSON.stringify(runs));
const med = a => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
for (const sc of SCENARIOS) {
  const r = runs.filter(x => x.scenario === sc);
  const at = m => med(r.map(x => x.log.find(l => l.month === m)?.cash ?? (x.bankruptMonth ? -1 : null)));
  console.log(`${sc.padEnd(10)} bankrupt ${r.filter(x => x.bankruptMonth).length}/${r.length} (median month ${med(r.map(x => x.bankruptMonth)) ?? '-'}) | distress months ${med(r.map(x => x.distressMonths))} | min cash ${med(r.map(x => x.minCash))} | cash m6 ${at(6)} m12 ${at(12)} m24 ${at(24)} m60 ${at(60)} | stage1-4 months ${[1, 2, 3, 4].map(k => med(r.map(x => x.stageMonth[k])) ?? '-').join('/')} | chapters done ${med(r.map(x => x.chapterMonth.length))} | victory tracks ${med(r.map(x => Object.keys(x.victory).length))} | errors ${r.reduce((a, x) => a + x.errors, 0)}`);
}
