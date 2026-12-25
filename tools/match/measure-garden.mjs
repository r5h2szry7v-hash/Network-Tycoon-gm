// How hard are the garden test's boards? Three made-up players (easy to forget, average, sharp) play each board many times, next to today's Match
// Garden levels. Run: node tools/match/measure-garden.mjs [games]
// A player remembers a card they saw and forgets it with a fixed chance each turn; when a card trades places in the breeze they follow it with chance `eye`.
// They turn a new card first, take the partner if they remember it, otherwise another new card.
import {createRequire} from "node:module";
import {LEVELS, deal, turn, pairsOf} from "../../public/match/garden-rules.mjs";
const R = createRequire(import.meta.url)("../../public/match/rules.js"), GAMES = Number(process.argv[2]) || 3000;
const PLAYERS = [["Forgetful", {forget: .16, eye: .5}], ["Average", {forget: .08, eye: .75}], ["Sharp", {forget: .03, eye: .92}]];
// Seconds for one turn (two cards and a look), used only to compare with today's 120 s clock.
const TURN = 2.6, pick = a => a[Math.floor(Math.random() * a.length)];
export function play(lv, cards, who) {
  const mind = new Map(); let turns = 0, misses = 0, fell = 0; // mind: spot -> pair remembered there
  while (cards.some(c => !c.matched) && turns < 400) {
    const open = cards.map((c, i) => i).filter(i => !cards[i].matched && !cards[i].vine), knows = i => mind.has(i);
    let a, b; const known = open.filter(knows); a = known.find(i => (b = known.find(j => j !== i && mind.get(j) === mind.get(i))) !== undefined);
    if (a === undefined) {
      const fresh = open.filter(i => !knows(i)), first = fresh.filter(i => !cards[i].seen); a = pick(first.length ? first : fresh.length ? fresh : open);
      b = known.find(i => i !== a && mind.get(i) === cards[a].pair);
      if (b === undefined) { const next = first.filter(i => i !== a), rest = fresh.filter(i => i !== a); b = pick(next.length ? next : rest.length ? rest : open.filter(i => i !== a)); }
    }
    const pa = cards[a].pair, pb = cards[b].pair, r = turn(lv, cards, a, b); turns++; if (!r.hit) misses++; if (r.petal) fell++;
    if (r.hit) { mind.delete(a); mind.delete(b); } else { mind.set(a, pa); mind.set(b, pb); }
    if (r.swap && Math.random() < who.eye) { const [f, t] = r.swap, x = mind.get(f), y = mind.get(t); mind.delete(f); mind.delete(t); if (x !== undefined) mind.set(t, x); if (y !== undefined) mind.set(f, y); }
    for (const k of [...mind.keys()]) if (k !== a && k !== b && Math.random() < who.forget) mind.delete(k);
  }
  return {turns, misses, fell};
}
const stat = (make, lv, won) => PLAYERS.map(([, who]) => { let w = 0, t = 0; for (let i = 0; i < GAMES; i++) { const r = play(lv, make(), who); t += r.turns; if (won(r)) w++; } return `${String(Math.round(w / GAMES * 100)).padStart(4)}% ${(t / GAMES).toFixed(1).padStart(5)}`; }).join("  ");
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("win chance and turns, for each player:".padEnd(38) + PLAYERS.map(p => p[0].padEnd(13)).join(""));
  console.log("\nToday (2 minutes on the clock)");
  for (const n of [1, 3, 5, 7, 12]) { const [cols, rows] = R.levelShape(n), pairs = R.pairsFor(cols, rows), lv = {cols: pairs * 2, rows: 1}; console.log(`Level ${n}, ${cols}x${rows}`.padEnd(36) + stat(() => R.shuffle([...Array(pairs * 2).keys()], Math.random).map(i => ({pair: i >> 1, seen: false, matched: false, vine: false})), lv, r => r.turns * TURN <= 120)); }
  console.log("\nA garden that remembers");
  LEVELS.forEach((lv, i) => console.log(`${i + 1} ${lv.name}, ${pairsOf(lv)} pairs${lv.petals ? `, ${lv.petals} petals` : ", calm"}`.padEnd(36) + stat(() => deal(i + 1), lv, r => !lv.petals || r.fell < lv.petals)));
}
