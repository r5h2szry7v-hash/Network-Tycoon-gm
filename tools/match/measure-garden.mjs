// How hard are Match Garden's levels? Three made-up players play each level many times. Run: node tools/match/measure-garden.mjs [games]
// The first version of this tool made people far too good: they always knew which cards had been turned before, even after the wind had moved one, and could hold a whole
// board in mind. A real player reported the wind levels as nearly impossible (Dec 25 2026) while it said 98%. These players only know what they saw:
//   hold    how many cards they can keep in mind at once (the oldest falls out)
//   forget  the chance to lose each of those in a turn
//   miss    the chance to reach for the card next to the one they meant
//   blur    the chance, each turn, to lose track of whether a spot has been turned
//   eye     the chance to follow a card the wind moves
// They take a pair they remember, otherwise a card they believe is new, then its partner if they remember it, otherwise another card they believe is new.
import {createRequire} from "node:module";
const R = createRequire(import.meta.url)("../../public/match/rules.js"), GAMES = Number(process.argv[2]) || 1500;
export const PLAYERS = [["Forgetful", {hold: 4, forget: .1, miss: .12, blur: .05, eye: .4}], ["Average", {hold: 6, forget: .06, miss: .07, blur: .03, eye: .6}], ["Sharp", {hold: 10, forget: .03, miss: .03, blur: .015, eye: .85}]];
const pick = a => a[Math.floor(Math.random() * a.length)];
// One game to the end: {turns, slips}. `turn` can be swapped for older rules.
export function play(plan, cards, who, turn = R.turn) {
  const mind = new Map(), turned = new Set(); let turns = 0, slips = 0; // mind: spot -> pair remembered there; turned: spots they believe they have seen
  const learn = (i, pair) => { mind.delete(i); mind.set(i, pair); turned.add(i); while (mind.size > who.hold) mind.delete(mind.keys().next().value); };
  while (cards.some(c => !c.matched) && turns < 600) {
    const open = cards.map((c, i) => i).filter(i => !cards[i].matched && !cards[i].vine), aim = (i, not) => { if (Math.random() >= who.miss) return i; const near = R.beside(plan, i).filter(n => n !== not && open.includes(n)); return near.length ? pick(near) : i; };
    const known = [...mind.keys()].filter(i => open.includes(i)), fresh = not => { const rest = open.filter(i => i !== not && !mind.has(i)), novel = rest.filter(i => !turned.has(i)); return pick(novel.length ? novel : rest.length ? rest : open.filter(i => i !== not)); };
    let a = known.find(i => known.some(j => j !== i && mind.get(j) === mind.get(i))); a = a === undefined ? fresh() : aim(a);
    const mate = known.find(i => i !== a && mind.get(i) === cards[a].pair), b = mate === undefined ? fresh(a) : aim(mate, a);
    const pa = cards[a].pair, pb = cards[b].pair, r = turn(plan, cards, a, b, Math.random); turns++; if (r.slip) slips++;
    for (const k of [...mind.keys()]) if (Math.random() < who.forget) mind.delete(k);
    for (const k of [...turned]) if (Math.random() < who.blur) turned.delete(k);
    if (r.hit) { mind.delete(a); mind.delete(b); } else { learn(a, pa); learn(b, pb); }
    if (r.swap) { const [f, t] = r.swap, x = mind.get(f), y = mind.get(t); if (Math.random() < who.eye) { mind.delete(f); mind.delete(t); if (x !== undefined) mind.set(t, x); if (y !== undefined) mind.set(f, y); } }
  }
  return {turns, slips};
}
// The wind as it was until Dec 25 2026: on every miss, to any spot, and a moved card still counted as seen.
function oldTurn(plan, cards, a, b, random) {
  if (plan.twist !== "breeze" || cards[a].pair === cards[b].pair) return R.turn(plan, cards, a, b, random);
  const slip = cards[a].seen || cards[b].seen; cards[a].seen = cards[b].seen = true; const from = random() < .5 ? a : b, others = cards.map((c, i) => i).filter(i => i !== a && i !== b && !cards[i].matched); let swap = null;
  if (others.length) { const to = pick(others); swap = [from, to]; [cards[from], cards[to]] = [cards[to], cards[from]]; } return {hit: false, freed: [], slip, swap};
}
const pct = (n, of) => String(Math.round(n / of * 100)).padStart(4) + "%";
// Win chance, win chance with Pooch's free petals taken once, and two and three stars or more.
function row(n, petals, turn) {
  const p = R.levelPlan(n), items = R.categories[0].items, out = PLAYERS.map(([, who]) => { let w = 0, kept = 0, two = 0, three = 0; for (let i = 0; i < GAMES; i++) { const q = {...p}, {slips} = play(q, R.gardenDeck(q, items, Math.random), who, turn); if (petals && slips >= petals + p.more) continue; kept++; if (petals && slips >= petals) continue; w++; const s = R.slipStars(slips, p); if (s > 1) two++; if (s > 2) three++; } return (pct(w, GAMES) + pct(kept, GAMES) + pct(two, GAMES) + pct(three, GAMES)).padEnd(24); });
  return `Level ${n}, ${p.cols}x${p.rows} ${p.twist || "plain"}, ${petals ? petals + " petals" : "calm"} (${p.slips.join("/")})`.padEnd(46) + out.join("");
}
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("Win, win with the free petals, two stars, three stars".padEnd(46) + PLAYERS.map(p => p[0].padEnd(24)).join("")); console.log("The old wind, with its old petals");
  for (const [n, petals] of [[5, 11], [21, 14]]) console.log(row(n, petals, oldTurn));
  console.log("Now"); for (let n = 1; n <= 24; n++) console.log(row(n, R.levelPlan(n).petals));
}
