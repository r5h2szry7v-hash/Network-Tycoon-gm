// How hard are Match Garden's levels? Three made-up players (easy to forget, average, sharp) play each level many times. Run: node tools/match/measure-garden.mjs [games]
// The first table is the game before the garden (Dec 2026): any board, two minutes on the clock. The second is the game now: misses with a card already
// seen drop a petal on careful levels, and decide the stars everywhere.
// A player remembers a card they saw and forgets it with a fixed chance each turn; when a card trades places in the breeze they follow it with chance `eye`.
// They turn a new card first, take the partner if they remember it, otherwise another new card.
import {createRequire} from "node:module";
const R = createRequire(import.meta.url)("../../public/match/rules.js"), GAMES = Number(process.argv[2]) || 1500;
const PLAYERS = [["Forgetful", {forget: .16, eye: .5}], ["Average", {forget: .08, eye: .75}], ["Sharp", {forget: .03, eye: .92}]];
// Seconds for one turn (two cards and a look), used only to compare with the old clock.
const TURN = 2.6, pick = a => a[Math.floor(Math.random() * a.length)];
export function play(plan, cards, who) {
  const mind = new Map(); let turns = 0, slips = 0; // mind: spot -> pair remembered there
  while (cards.some(c => !c.matched) && turns < 400) {
    const open = cards.map((c, i) => i).filter(i => !cards[i].matched && !cards[i].vine), knows = i => mind.has(i);
    let a, b; const known = open.filter(knows); a = known.find(i => (b = known.find(j => j !== i && mind.get(j) === mind.get(i))) !== undefined);
    if (a === undefined) {
      const fresh = open.filter(i => !knows(i)), first = fresh.filter(i => !cards[i].seen); a = pick(first.length ? first : fresh.length ? fresh : open);
      b = known.find(i => i !== a && mind.get(i) === cards[a].pair);
      if (b === undefined) { const next = first.filter(i => i !== a), rest = fresh.filter(i => i !== a); b = pick(next.length ? next : rest.length ? rest : open.filter(i => i !== a)); }
    }
    const pa = cards[a].pair, pb = cards[b].pair, r = R.turn(plan, cards, a, b, Math.random); turns++; if (r.slip) slips++;
    if (r.hit) { mind.delete(a); mind.delete(b); } else { mind.set(a, pa); mind.set(b, pb); }
    if (r.swap && Math.random() < who.eye) { const [f, t] = r.swap, x = mind.get(f), y = mind.get(t); mind.delete(f); mind.delete(t); if (x !== undefined) mind.set(t, x); if (y !== undefined) mind.set(f, y); }
    for (const k of [...mind.keys()]) if (k !== a && k !== b && Math.random() < who.forget) mind.delete(k);
  }
  return {turns, slips};
}
const pct = (n, of) => String(Math.round(n / of * 100)).padStart(4) + "%";
if (import.meta.url === `file://${process.argv[1]}`) {
  const items = R.categories[0].items;
  console.log("Before: win chance with two minutes on the clock".padEnd(52) + PLAYERS.map(p => p[0].padEnd(20)).join(""));
  for (const n of [1, 3, 5, 7, 12]) { const [cols, rows] = R.levelShape(n), plan = {cols, rows, pairs: R.pairsFor(cols, rows), twist: null, vines: 0}; console.log(`Level ${n}, ${cols}x${rows}`.padEnd(52) + PLAYERS.map(([, who]) => { let w = 0; for (let i = 0; i < GAMES; i++) if (play(plan, R.gardenDeck(plan, items, Math.random), who).turns * TURN <= 120) w++; return pct(w, GAMES).padEnd(20); }).join("")); }
  console.log("\nNow: win chance, then two and three stars or more");
  for (let n = 1; n <= 24; n++) { const p = R.levelPlan(n); console.log(`Level ${n}, ${p.cols}x${p.rows} ${p.twist || "plain"}, ${p.petals ? p.petals + " petals" : "calm"} (${p.slips.join("/")})`.padEnd(52) + PLAYERS.map(([, who]) => { let w = 0, two = 0, three = 0; for (let i = 0; i < GAMES; i++) { const r = play(p, R.gardenDeck(p, items, Math.random), who); if (p.petals && r.slips >= p.petals) continue; w++; const s = R.slipStars(r.slips, p); if (s > 1) two++; if (s > 2) three++; } return (pct(w, GAMES) + pct(two, GAMES) + pct(three, GAMES)).padEnd(20); }).join("")); }
}
