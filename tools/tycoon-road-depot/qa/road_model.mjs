// Road interruption model for the scripted player (late_game_op.mjs). Journey plan, Phase 0.
// The road's tray, ribbons, pop-ups and the Depot's "Needs you" are drawn by the page (route-view.js). This mirrors
// the parts of the page that decide WHAT reaches the player each month, reading the same game state, so the harness
// can count interruptions over thousands of months without a browser:
//   pop-ups that stop the drive  crisis left unanswered at month end (stepMonth → showDecision), the yearly fork,
//                                the town mood pop-up (renderCharacters → presentPeopleMoodNotice), and in Story
//                                Chapters the "Chapter goal reached!" tip (the truck waits while a tip is up)
//   tray items created           new rvTrayItems() keys (each new letter counts once)
//   ribbons                      rvAfterMonth (at most 2 a month) and Mack's month-end note (rvWeekStep)
//   Needs you items              dpComputeNeeds() as seen arriving at the Depot once a month (0–3)
// Townsfolk letters run the real townsfolk.js (tfMonth) in a sandbox, so their timing is the page's own.
// With journey=true (the Journey switch) the real director.js runs in the same sandbox: one "Next stop" at a time
// (counted as tray items when shown), Mack's month-end choices, and the Journey's month-end ribbons.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export function roadModel(SRC, G, DT, { journey = false } = {}) {
  const ctx = { ...G, game: null, console };
  ctx.rrBoards = () => ctx.game?.rivalReturn?.active?.billboards ?? [];
  ctx.rrRival = () => null; ctx.speedMood = G.speedMood; ctx.rvRoot = null;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(SRC, 'townsfolk.js'), 'utf8') + '\n;globalThis.__tf={tfMonth,tfUnread,tfState,tfPerson};', ctx);
  const tf = ctx.__tf;
  const jd = journey ? (vm.runInContext(fs.readFileSync(path.join(SRC, 'director.js'), 'utf8') + '\n;globalThis.__jd={jdStops,jdNext,jdMonthEnd,jdMonthMessages,jdState,jdDueCallbacks,jdActOf,jdActStart};', ctx), ctx.__jd) : null;
  const on = d => d.status === 'active' || d.status === 'upgrading';
  const tpl = (s, id) => DT.find(t => t.id === id) ?? (s.frontierTemplates ?? []).find(t => t.id === id);
  // Same as app.js peopleMood().
  const peopleMood = s => { const a = s.districts.filter(on); if (!a.length) return 'okay'; const t = a.reduce((n, d) => n + d.subscribers, 0); const avg = t ? a.reduce((n, d) => n + d.satisfaction * d.subscribers, 0) / t : a.reduce((n, d) => n + d.satisfaction, 0) / a.length; return avg < 55 ? 'unhappy' : avg >= 82 ? 'happy' : 'okay'; };
  const careerPrefixes = ['🏆 Company promoted', '🎯 CEO Challenge completed', '⌛ CEO Challenge expired', '🏅 Victory track completed'];
  let prevKeys = new Set(), mood = null;
  const model = {
    journey, jd,
    // What the director is handed in the page (jdEnv), here from the game state and the harness's chapter flag.
    // story: Phase 3's story() for Story mode with the Journey on ({chapter, ready}), or null.
    env(s, { chapterReady = false, story = null } = {}) { ctx.game = s; return { ...(story ? { story } : {}), letters: () => (ctx.game = s, tf.tfUnread()), person: id => tf.tfPerson(id), storyReady: () => chapterReady, name: id => id ? tpl(s, id)?.name ?? null : null, rival: () => (s.rivals ?? []).find(r => r.id === s.rivalReturn?.active?.rivalId)?.name ?? null,
      // Phase 4: the territory bid stop (the game's dpBid: open, not cooling down, and the biggest bid affordable).
      bid: () => { const top = Math.min(6, G.frontierRoom ? G.frontierRoom(s) : 6); if (!top || (s.expansion ?? 0) >= 20 || s.bankrupt || (s.greenfieldRetryMonth ?? 0) > s.month) return null; const max = G.greenfieldBidCost(s.expansion ?? 0, top); return s.cash >= max ? { min: G.greenfieldBidCost(s.expansion ?? 0, Math.min(2, top)), max } : null; } }; },
    // Keys of what the tray shows (rvTrayItems), with one key per unread letter.
    trayKeys(s, extra = {}) {
      ctx.game = s; const k = [], e = s.pendingDecision;
      if (e) k.push(`decision-${e.type}-${e.districtId ?? ''}-${e.id ?? ''}`);
      if (s.pendingRecruitmentOffer) k.push('recruit');
      if (s.pendingInfrastructureUpgradeOffer) k.push('infra');
      if (s.pendingSpeedWave) k.push(`speed-${s.pendingSpeedWave.count}`);
      for (const l of tf.tfUnread()) k.push(`letter-${l.id}`);
      if (s.rivalReturn?.active?.billboards?.length) k.push(`billboards-${s.rivalReturn.count}`);
      if (s.pendingRecoveryNotices?.length) k.push('recovery');
      if (s.pendingAcquisitionReveal) k.push('acq');
      if (s.facilityNotices?.length) k.push('facility');
      if (extra.chapterReady) k.push(`story-${extra.chapter}`);
      if (s.cash < 15000 && !s.bankrupt) k.push('cash');
      return k;
    },
    // Needs you (dpComputeNeeds), at most three.
    needs(s, extra = {}) {
      ctx.game = s; const out = [], ds = s.districts;
      for (const key of model.trayKeys(s, extra)) if (key !== 'cash' && !key.startsWith('letter-')) out.push(key.split('-')[0]);
      if (ds.find(d => d.deferredRepair || ((d.outageMonths ?? 0) > 0 && d.status === 'active'))) out.push('repair');
      if (s.cash < 15000 && !s.bankrupt) out.push('cash');
      if ((s.staff ?? 0) < G.staffNeeded(s)) out.push('hire');
      if (G.speedWishDistricts(s).some(d => d.status === 'active' && G.speedMood(d) === 'sad')) out.push('speed-sad');
      if ((s.boardAlerts ?? []).find(a => s.month - (a.createdMonth ?? s.month) >= 5)) out.push('board-alert');
      if (ds.find(d => d.status === 'active' && d.capacity > 0 && d.subscribers / d.capacity >= .88 && d.capacity < (tpl(s, d.id)?.premises ?? 0))) out.push('full');
      if (!ds.some(d => d.status === 'building') && ds.some(d => d.status === 'unserved' && (() => { try { return G.projectCost(s, d.id, 'wireless') <= s.cash * .8; } catch (_) { return false; } })())) out.push('ready-to-build');
      if ((s.communityStories ?? []).some(x => x.status === 'pending')) out.push('townhall');
      if (out.length < 3 && tf.tfUnread().length) out.push('letter');
      return out.slice(0, 3);
    },
    // After advanceMonth: what the month end puts on the road. prior = Map(id → status) from before the month.
    monthEnd(s, prior, { chapterReady = false, chapter = 0, story = false } = {}) {
      ctx.game = s;
      const pop = [], l = s.history.at(-1) ?? { events: [] };
      const completed = s.districts.filter(d => { const b = prior.get(d.id); return (b === 'building' || b === 'upgrading') && d.status === 'active'; });
      const highlights = (l.events ?? []).filter(e => careerPrefixes.some(p => e.startsWith(p)));
      const msgs = [];
      if (journey) {
        const rn = s.rivalReturnNotice, rival = rn && rn.month === s.month ? { t: 'rival' } : null;
        tf.tfMonth();
        // The page queues town mood changes in render(); the Journey turns them into a ribbon at month's end.
        const now = peopleMood(s); if (mood && now !== mood) (s.pendingPeopleMoodNotices ??= []).push({ from: mood, to: now, month: s.month }); mood = now;
        const out = jd.jdMonthMessages(s, model.env(s, { chapterReady }), { online: completed.map(d => d.id), highlights: highlights.length ? highlights : s.milestones?.notice ? ['milestone'] : [], rival });
        if (s.milestones?.notice) Object.assign(s, G.acknowledgeMetricMilestone(s));
        if (s.month > 0 && s.month % 12 === 0 && !s.bankrupt) pop.push('fork');
        return { pop, ribbons: out.map(m => m.t === 'rival' ? 'rival' : m.t.startsWith('🎉') ? 'online' : m.t.startsWith('🏆') ? 'highlight' : 'ambient'), tray: [] };
      }
      if (completed.length) msgs.push('online');
      if (highlights.length) msgs.push('highlight'); else if (s.milestones?.notice) msgs.push('milestone');
      // Since Phase 1 the road marks the milestone seen once it is announced (OLD_MILESTONE=1 models the old repeat).
      if (s.milestones?.notice && process.env.OLD_MILESTONE !== '1' && G.acknowledgeMetricMilestone) Object.assign(s, G.acknowledgeMetricMilestone(s));
      if (s.pendingDecision?.districtId) msgs.push('decision');
      const n = s.rivalReturnNotice; if (n && n.month === s.month) msgs.unshift('rival');
      if (tf.tfMonth()) msgs.push('letter');
      const now = peopleMood(s); if (mood && now !== mood) pop.push('mood'); mood = now;
      if (s.month > 0 && s.month % 12 === 0 && !s.bankrupt) pop.push('fork');
      if (story && chapterReady) pop.push('chapter-tip');
      const keys = model.trayKeys(s, { chapterReady, chapter });
      const fresh = keys.filter(k => !prevKeys.has(k));
      return { pop, ribbons: msgs.slice(0, 2), tray: fresh.map(k => k.split('-')[0]) };
    },
    // At the end of the month's drive (after the player and Mack): the tray the next month starts from.
    settle(s, extra) { prevKeys = new Set(model.trayKeys(s, extra)); },
    // Mack's safe defaults at month's end (rvApplyDefaults): the same engine calls, returning the kinds Mack decided.
    mackDefaults(s, tryDo) {
      const kinds = [], e = s.pendingDecision;
      if (e && e.type !== 'crisis') {
        kinds.push(e.type);
        let n = null;
        if (e.type === 'storm' || e.type === 'failure') n = tryDo(s, x => G.resolveDecision(x, 'temporary'), x => G.resolveDecision(x, 'ignore'));
        else if (e.type === 'competitor' || e.type === 'opportunity') n = tryDo(s, x => G.resolveStrategicDecision(x, 'hold'));
        else { const act = { housing: 'pass', contract: 'pass', grant: 'pass', labor: 'delay', downturn: 'steady' }[e.type]; if (act) n = tryDo(s, x => G.resolveWorldEvent(x, act)); }
        if (n) s = n; if (s.pendingDecision === e || s.pendingDecision?.type === e.type) s.pendingDecision = null;
      }
      if (s.pendingRecruitmentOffer) { kinds.push('recruit'); s = tryDo(s, x => G.resolveRecruitmentOffer(x, false)) ?? Object.assign(s, { pendingRecruitmentOffer: null }); }
      if (s.pendingInfrastructureUpgradeOffer) { kinds.push('infra'); s = tryDo(s, x => G.resolveInfrastructureUpgradeOffer(x, null)) ?? Object.assign(s, { pendingInfrastructureUpgradeOffer: null }); }
      if (s.pendingSpeedWave) { kinds.push('speed'); s.pendingSpeedWave = null; }
      return { s, kinds };
    },
    readLetters(s) { ctx.game = s; for (const l of tf.tfUnread()) l.read = true; },
    reset() { prevKeys = new Set(); mood = null; },
  };
  return model;
}
