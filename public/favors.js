// Daily favors (Dec 2026): what the home story does once the Grand Festival is over. One neighbor a day asks for a small hand
// in their own game; one win of the right kind does it, and it pays FAVOR_TREATS biscuits on the map. Everyone sees the same favor
// on the same day (days change at midnight Eastern, like the Daily Pack), every neighbor asks once in 8 days, and no favor comes
// round again for 24. A missed day costs nothing. public/road.js pays, and nothing fetches this file until the story is done; the map (town.js, index.html) shows who is asking.
import {readRoad, storyDone, writeRoad} from "./road.js";

// Each neighbor's three favors: the goal, how a win must have gone (feat), what they ask on the map and what they say after.
const FAVORS = {
  starlight: [
    {text: "Solve a Starlight puzzle without a hint", feat: p => p.how === "clean", ask: "A new star turned up last night. Could you draw its picture for my chart?", thanks: "So that’s what it is! A teapot. I’d have guessed a goose."},
    {text: "Solve a Starlight puzzle without an undo", feat: p => p.moves === 0, ask: "My ink pen doesn’t rub out. I need somebody with a steady paw.", thanks: "Not one blot. I’m hanging this one over my nest."},
    {text: "Solve any 2 Starlight puzzles", need: 2, feat: () => true, ask: "I dozed off and missed two constellations. Would you catch them for me?", thanks: "Both of them! Please don’t tell anyone an owl fell asleep at night."}
  ],
  paws: [
    {text: "Finish a Pawprint Pursuit maze with all 3 hearts", feat: p => p.hearts >= 3, ask: "I’ve mislaid my good cushion. I would look for it, but I’m lying down.", thanks: "There it is. You may pat me once. Twice, if you’re quick."},
    {text: "Earn 3 stars in a Pawprint Pursuit maze", feat: p => p.stars >= 3, ask: "My cousins say nobody can outrun them. Prove them wrong, would you?", thanks: "They’re sulking on the roof. It’s wonderful."},
    {text: "Finish any 2 Pawprint Pursuit mazes", need: 2, feat: () => true, ask: "Somebody should patrol the hedges tonight. Somebody who isn’t me.", thanks: "All quiet. I supervised from the windowsill."}
  ],
  flow: [
    {text: "Clear a Great Flow level with all 3 hearts", feat: p => p.hearts >= 3, ask: "The bath’s gone cold and the pipe’s gone wobbly. Can you give it a turn?", thanks: "Hot water! I’ll be in here until Thursday."},
    {text: "Clear a Great Flow level in under a minute", feat: p => p.seconds < 60, ask: "Quick! The duck pond is nearly empty and the ducks are giving me looks.", thanks: "Full to the brim. The ducks have stopped looking at me."},
    {text: "Clear any 2 Great Flow levels", need: 2, feat: () => true, ask: "I’m building a water slide. It needs two more bends. Maybe three.", thanks: "Best slide in town! You get the first go. Mind the second bend."}
  ],
  match: [
    {text: "Match 3 pairs in a row in Match Garden", feat: p => p.run >= 3, ask: "The seed packets fell over and now they’re all mixed up. Have you got a minute?", thanks: "Peas with peas and beans with beans. That’s how it should be."},
    {text: "Match 4 pairs in a row in Match Garden", feat: p => p.run >= 4, ask: "It’s laundry day, and not one sock knows where its partner is.", thanks: "Every sock found! There’s one left over. There’s always one left over."},
    {text: "Win any 2 Match Garden rounds", need: 2, feat: () => true, ask: "I’ve got two flower beds to plant before lunch. Would you do them with me?", thanks: "Look at them grow! Take a carrot for the road."}
  ],
  tinker: [
    {text: "Solve a Tinker Factory puzzle without a hint", feat: p => p.how === "solo", ask: "I built a machine that butters toast. It butters everything else too.", thanks: "Just the toast! You’re a genius. Mind the floor."},
    {text: "Solve a Tinker Factory puzzle on the first try", feat: p => p.attempts === 1, ask: "I’ve only got one spring left. It has to work the first time.", thanks: "First try! I’m framing that spring."},
    {text: "Solve any 2 Tinker Factory puzzles", need: 2, feat: () => true, ask: "Two inventions, one afternoon, and I’ve lost my glasses.", thanks: "They both work! And my glasses were on my head."}
  ],
  rescue: [
    {text: "Win a gold paw in Critter Rescue", feat: p => p.how === "clean", ask: "One of the little ones went to look at a snail. That was an hour ago.", thanks: "Home safe, and so is the snail. We’re keeping the snail."},
    {text: "Win a Critter Rescue trail in under 2 minutes", feat: p => p.seconds < 120, ask: "It’s nearly bedtime and three of them are still out playing. Can you hurry them home?", thanks: "Teeth brushed, tucked in, asleep. You’re very good at this."},
    {text: "Win any 2 Critter Rescue trails", need: 2, feat: () => true, ask: "They’re playing hide and seek again, and I’ve been seeking since breakfast.", thanks: "Found, every one! Now they’d like you to hide."}
  ],
  tangle: [
    {text: "Light a Twinkle Tangle string without a hint", feat: p => p.how === "solo", ask: "I put the lights away tidy. I promise I did. Come and see them now.", thanks: "How do you do that? I’m tying my tail to a chair next time."},
    {text: "Earn 3 paws on a Twinkle Tangle string", feat: p => p.paws >= 3, ask: "The porch needs new lights, and I want them just so.", thanks: "Perfect! People will walk past on purpose."},
    {text: "Light any 2 Twinkle Tangle strings", need: 2, feat: () => true, ask: "I said I’d light both sides of the street. Then I saw the box.", thanks: "Both sides shining, and I only got stuck once!"}
  ],
  tycoon2: [
    {text: "Clear a Network Tycoon 2 level in par", feat: p => p.kind === "par", ask: "I’ve got honey cakes in the oven and one lamp for the whole kitchen.", thanks: "I can see the cakes now! Oh. Those ones are burnt. These are for you."},
    {text: "Clear a Network Tycoon 2 level without a hint", feat: p => p.how === "solo", ask: "A new family is moving in tonight. Let’s have their lights on when they get here.", thanks: "You should have seen their faces. Thank you, neighbor."},
    {text: "Clear any 2 Network Tycoon 2 levels", need: 2, feat: () => true, ask: "The night bus can’t find our stop. Could you brighten up the road?", thanks: "Here it comes, right on time! The driver waved at you."}
  ]
};
const ORDER = ["tangle", "match", "starlight", "tycoon2", "paws", "tinker", "flow", "rescue"];
// Today, as the Daily Pack counts days.
export const favorDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"}).format(now);
// The favor asked on a day ("2026-12-25"): {day, game, text, need, feat, ask, thanks}.
export function favorOn(day) { const n = Math.floor(Date.parse(day + "T00:00:00Z") / 864e5), game = ORDER[n % 8]; return {day, game, need: 1, ...FAVORS[game][Math.floor(n / 8) % 3]}; }

// Today's favor (public/favors.js), once the last chapter is paid on the map: {game, text, ask, thanks, need, count, done, total}, or null.
// The save keeps one day's count, how many favors were ever done and how many are still to be paid (nt-road.favor {day, count, done, owed}).
export function favorToday(store = localStorage, day = favorDay()) {
  if (!storyDone(store)) return null; const road = readRoad(store);
  const f = favorOn(day), count = road.favor?.day === day ? Math.min(f.need, road.favor.count) : 0; return {...f, count, done: count >= f.need, total: road.favor?.done || 0};
}
// Offers a win to today's favor. Returns the favor it moved, or null.
export function recordFavor({event, game, params = {}}, store = localStorage, day = favorDay()) {
  const g = game === "tinker2" ? "tinker" : game, f = favorToday(store, day); if (!f || f.done || f.game !== g || event !== "level_complete" || !f.feat(params)) return null;
  const road = readRoad(store), was = road.favor || {done: 0, owed: 0}, done = f.count + 1 >= f.need ? 1 : 0; road.favor = {day: f.day, count: f.count + 1, done: was.done + done, owed: was.owed + done}; writeRoad(road, store);
  return {...f, favor: true, count: f.count + 1, done: !!done, total: was.done + done};
}
