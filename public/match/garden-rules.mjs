// "A garden that remembers": rules for Match Garden's small test (/match/garden.html, not linked anywhere). Pure data and functions, shared by
// the page (garden.mjs), the tests (tests/match-garden.test.mjs) and the difficulty check (tools/match/measure-garden.mjs).
// Every pair found plants the flower on its cards beside the board, and the garden stays between visits.
// Boards take turns: calm ones can't be lost; a careful one gives you a flower with `petals`. A petal falls only on a miss with a card that was
// already turned over earlier, so looking at new cards is always free and the board is won by remembering, not by speed.
// One twist at a time: "together" (two different pictures that belong together), "breeze" (after a miss, one of the two cards trades places with
// another face-down card, in plain sight) and "vines" (a wrapped card can't be turned until a card right beside it is matched).

// What can be planted, all painted for the Sunny Garden deck: they stand on their own leaves, so they can grow straight out of the ground.
export const FLOWERS = ["daisy", "tulip", "sunflower", "rose", "blossom", "hibiscus", "wildflower", "mushroom", "strawberry", "carrot", "blueberries", "pineapple", "melon", "seedling", "grapes"];
// Pairs that belong together: the two pictures (under /match/art/) and what to call them.
export const TOGETHER = [
  ["weather/sun", "weather/moon-face", "the sun and the moon"], ["woodland/bee", "treats/honey", "the bee and its honey"], ["woodland/bunny", "garden/carrot", "the bunny and its carrot"],
  ["woodland/caterpillar", "woodland/butterfly", "the caterpillar and the butterfly"], ["cozy/teapot", "cozy/tea-cup", "the teapot and the cup"], ["weather/rain", "weather/rainbow", "the rain and the rainbow"],
  ["mythical/dragon", "mythical/castle", "the dragon and its castle"], ["cozy/soap", "cozy/sponge", "the soap and the sponge"], ["space/rocket", "space/ringed-planet", "the rocket and its planet"], ["cozy/teddy", "cozy/bed", "the teddy and its bed"]
];
// The eight boards: calm and careful in turn. `petals`: misses you can afford (tuned with tools/match/measure-garden.mjs).
export const LEVELS = [
  {cols: 3, rows: 4, name: "First flowers", tip: "Find a pair and it grows in your garden."},
  {cols: 4, rows: 4, twist: "together", name: "Better together", tip: "Match what belongs together, like the sun and the moon."},
  {cols: 4, rows: 5, twist: "together", petals: 3, name: "Old friends", tip: "New cards are free to peek at. Miss with one you have seen and a petal falls."},
  {cols: 4, rows: 4, twist: "breeze", name: "A little breeze", tip: "After a miss, the breeze swaps two cards. Watch where they land."},
  {cols: 4, rows: 5, twist: "breeze", petals: 8, name: "Windy day", tip: "The breeze is back. Miss with a card you have seen and a petal falls."},
  {cols: 4, rows: 4, twist: "vines", vines: 4, name: "Climbing vines", tip: "Match a card right beside a vine to set it free."},
  {cols: 4, rows: 6, twist: "vines", vines: 8, petals: 4, name: "Tangled up", tip: "More vines. Miss with a card you have seen and a petal falls."},
  {cols: 5, rows: 6, name: "In full bloom", tip: "One big, easy board to fill the garden. Take your time."}
];
export const pairsOf = lv => lv.cols * lv.rows / 2;

const shuffle = (list, random) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// The spots right beside a spot (up, down, left, right).
export function beside(lv, at) { const x = at % lv.cols, y = Math.floor(at / lv.cols); return [y > 0 && at - lv.cols, y < lv.rows - 1 && at + lv.cols, x > 0 && at - 1, x < lv.cols - 1 && at + 1].filter(n => n !== false); }

// A dealt board: cards in spot order, {id, pair, art, plant, vine}. Two cards match when their `pair` is the same. Boards with vines are dealt again
// until every card can be reached, whatever order the pairs are found in.
export function deal(n, random = Math.random) {
  const lv = LEVELS[n - 1], count = pairsOf(lv), plants = shuffle(FLOWERS, random).slice(0, count), friends = lv.twist === "together" ? shuffle(TOGETHER, random).slice(0, count) : null;
  for (;;) {
    const cards = shuffle(plants.flatMap((plant, pair) => [0, 1].map(side => ({pair, plant, art: friends ? friends[pair][side] : "garden/" + plant, says: friends?.[pair][2], vine: false, seen: false, matched: false}))), random);
    cards.forEach((c, i) => { c.id = i; });
    if (lv.vines) shuffle(cards, random).slice(0, lv.vines).forEach(c => { c.vine = true; });
    if (solvable(lv, cards)) return cards;
  }
}
// Vines let go only as cards are matched, so finding any open pair never hurts: match every open pair until none is left and see if the board is empty.
export function solvable(lv, cards) {
  const b = cards.map(c => ({...c}));
  for (;;) {
    const open = b.filter(c => !c.matched && !c.vine), one = open.find(c => open.some(d => d !== c && d.pair === c.pair)); if (!one) return b.every(c => c.matched);
    b.forEach(c => { if (c.pair === one.pair) c.matched = true; }); freed(lv, b).forEach(c => { c.vine = false; });
  }
}
// The vines that let go now: wrapped cards with a matched card right beside them.
export const freed = (lv, cards) => cards.filter((c, at) => c.vine && beside(lv, at).some(n => cards[n].matched));

// Turn over two cards (spots a then b) and change the board. Says what happened: {hit, freed, petal (one fell), swap: [spot, spot]}.
export function turn(lv, cards, a, b, random = Math.random) {
  const x = cards[a], y = cards[b], known = x.seen || y.seen; x.seen = y.seen = true;
  if (x.pair === y.pair) { x.matched = y.matched = true; const open = freed(lv, cards); open.forEach(c => { c.vine = false; }); return {hit: true, freed: open, petal: false, swap: null}; }
  let swap = null;
  if (lv.twist === "breeze") {
    const from = random() < .5 ? a : b, others = cards.map((c, i) => i).filter(i => i !== a && i !== b && !cards[i].matched);
    if (others.length) { const to = others[Math.floor(random() * others.length)]; swap = [from, to]; [cards[from], cards[to]] = [cards[to], cards[from]]; }
  }
  return {hit: false, freed: [], petal: known && !!lv.petals, swap};
}

// The garden kept in the save: {plants: {"level-pair": [flower, day planted]}, done: {level: times}}. A spot belongs to one pair of one level, so a board
// played again plants the same spots afresh and nothing already growing is taken away.
export const spotId = (level, pair) => level + "-" + pair;
export function plant(garden, level, nth, flower, day) { const id = spotId(level, nth); garden.plants[id] = [flower, garden.plants[id]?.[1] ?? day]; return id; }
// How grown a plant is: a fresh one is small, and it has grown a little more each day you come back, up to full size on the third.
export const grown = (planted, day) => Math.min(1, .72 + .14 * Math.max(0, day - planted));
