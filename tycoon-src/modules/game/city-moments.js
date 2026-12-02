import { districtTemplates } from './data.js';

const recentWithin = (month, occurred, window = 2) => Number.isFinite(occurred) && month - occurred >= 0 && month - occurred <= window;

/** Keep actionable map markers in a collision-free lane above each tile. */
export function mapBadgeLayout(cx, cy, count) {
  const gap = count > 1 ? Math.min(25, 174 / (count - 1)) : 0;
  return Array.from({ length: count }, (_, index) => ({ x: cx + (index - (count - 1) / 2) * gap, y: cy - 24, radius: 11.5 }));
}

/** Pick one quiet, optional neighborhood vignette from events already recorded in the save. */
export function cityMomentForGame(game) {
  if (!game) return null;

  const recentChoice = [...(game.communityStories ?? [])]
    .filter(story => story.status === 'resolved' && story.resolvedMonth < game.month && recentWithin(game.month, story.resolvedMonth, 2))
    .sort((a, b) => (b.resolvedMonth ?? 0) - (a.resolvedMonth ?? 0) || b.id - a.id)[0];

  if (recentChoice) {
    const name = districtTemplates.find(district => district.id === recentChoice.districtId)?.name ?? recentChoice.districtId;
    const moments = {
      support: {
        icon: '🌱', title: `Your support is taking root in ${name}`,
        detail: `Neighbors can see the improvement you funded. ${recentChoice.resident} remembers that choice.`,
        kind: 'community-support'
      },
      listen: {
        icon: '💬', title: `Residents felt heard in ${name}`,
        detail: `Your listening session built goodwill before the next neighborhood decision.`,
        kind: 'community-listen'
      },
      decline: {
        icon: '🏘️', title: `${name} is still waiting on its next step`,
        detail: `You passed on the last invitation. ${recentChoice.resident} may bring the idea back later.`,
        kind: 'community-decline'
      }
    };
    return { ...moments[recentChoice.choice], districtId: recentChoice.districtId, month: recentChoice.resolvedMonth };
  }

  const ledgers = [...(game.history ?? [])].reverse().filter(ledger => ledger.month <= game.month && game.month - ledger.month <= 1);
  for (const ledger of ledgers) {
    const age = game.month - ledger.month, events = ledger.events ?? [];
    if (age === 0) {
      const recovery = events.find(event => event.includes('recovery complete: service restored'));
      if (recovery) return { icon: '🧰', title: 'The neighborhoods are back online', detail: recovery.replace(/^✅ /, '').replace(/\.$/, ''), kind: 'service-restored', month: ledger.month };
      const systems = events.find(event => event.includes('Cyber recovery complete'));
      if (systems) return { icon: '🛡️', title: 'Core systems are back online', detail: 'Provisioning, dispatch, billing, and customer support are back to normal.', kind: 'systems-restored', month: ledger.month };
      const team = events.find(event => event.includes('Emergency recruiting restrictions lifted'));
      if (team) return { icon: '🧑‍🔧', title: 'The network team has steadied', detail: 'Emergency hiring limits have lifted, and regular recruiting is available again.', kind: 'team-recovered', month: ledger.month };
    }
    if (age === 1) {
      const connected = events.find(event => event.endsWith(' connected'));
      if (connected) {
        const name = connected.replace(/ connected$/, '');
        return { icon: '📡', title: `${name} is online`, detail: 'The first neighbors can now connect as the new network settles into the district.', kind: 'network-arrival', month: ledger.month };
      }
      const upgraded = events.find(event => event.includes('Fast Fiber conversion completed'));
      if (upgraded) {
        const name = upgraded.replace(/^✦ /, '').replace(/ Fast Fiber conversion completed$/, '');
        return { icon: '✨', title: `Fast Fiber reaches ${name}`, detail: 'A faster network is ready for the neighborhood to grow into.', kind: 'fiber-arrival', month: ledger.month };
      }
    }
  }
  return null;
}
