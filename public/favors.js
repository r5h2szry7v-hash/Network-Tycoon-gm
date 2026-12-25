// Daily favors (Dec 2026): what the home story does once the Grand Festival is over. One neighbor a day asks for a small hand
// in their own game; one win of the right kind does it, and it pays FAVOR_TREATS biscuits on the map. Everyone sees the same favor
// on the same day (days change at midnight Eastern, like the Daily Pack), every neighbor asks once in 8 days, and no favor comes
// round again for 24. A missed day costs nothing. public/road.js pays, and nothing fetches this file until the story is done; the map (town.js, index.html) shows who is asking.
import {readRoad, storyDone, writeRoad} from "./road.js";

// Each neighbor's three favors: the goal, how a win must have gone (feat), what they ask on the map and what they say after.
const FAVORS = {
  starlight: [
    {text: "Solve a Starlight puzzle without a hint", feat: p => p.how === "clean", ask: "There’s a new star over my roof. Could you draw its picture for my chart?", thanks: "It’s a teapot! I’d been telling everyone it was a goose."},
    {text: "Solve a Starlight puzzle without an undo", feat: p => p.moves === 0, ask: "My chart’s in ink, and ink never forgets. Could I borrow your steady paw?", thanks: "Not one blot! I’m hanging it where visitors can’t miss it."},
    {text: "Solve any 2 Starlight puzzles", need: 2, feat: () => true, ask: "I dozed off and missed two constellations. Could you catch them before anyone notices?", thanks: "You got both! Let’s not mention that an owl fell asleep at night."}
  ],
  paws: [
    {text: "Finish a Pawprint Pursuit maze with all 3 hearts", feat: p => p.hearts >= 3, ask: "I’ve lost my good cushion. I’d look for it, but this one’s so comfortable.", thanks: "There it is! You may pat me once. Oh, go on, twice."},
    {text: "Earn 3 stars in a Pawprint Pursuit maze", feat: p => p.stars >= 3, ask: "My cousins say nobody can outrun them. Would you? I’ve just sat down.", thanks: "They’re sulking on the roof. How lovely!"},
    {text: "Finish any 2 Pawprint Pursuit mazes", need: 2, feat: () => true, ask: "Somebody ought to patrol the hedges tonight. I’ve chosen you.", thanks: "All quiet! We make a wonderful team."}
  ],
  flow: [
    {text: "Clear a Great Flow level with all 3 hearts", feat: p => p.hearts >= 3, ask: "My bath’s gone cold and I’m still in it. Could you give that pipe a turn?", thanks: "Hot water! I live here now."},
    {text: "Clear a Great Flow level in under a minute", feat: p => p.seconds < 60, ask: "The duck pond’s nearly empty, and the ducks are in my kitchen. Can you hurry?", thanks: "Full to the brim! The ducks went home with my towels."},
    {text: "Clear any 2 Great Flow levels", need: 2, feat: () => true, ask: "My water slide needs two more bends. Would three be showing off?", thanks: "It’s the best slide in town! You go first. I’ll hold your hat."}
  ],
  match: [
    {text: "Match 3 pairs in a row in Match Garden", feat: p => p.run >= 3, ask: "I dropped the seed packets, and now the peas are in with the beans. Got a minute?", thanks: "Peas with peas and beans with beans! They’ve promised to write."},
    {text: "Match 4 pairs in a row in Match Garden", feat: p => p.run >= 4, ask: "It’s laundry day, and every sock came out single. Could you introduce them?", thanks: "You matched every sock but one. There’s always one. I’ve named him."},
    {text: "Win any 2 Match Garden rounds", need: 2, feat: () => true, ask: "Help me plant two flower beds before lunch, and there’s a carrot in it.", thanks: "Look at them grow! Here’s your carrot. I only nibbled it."}
  ],
  tinker: [
    {text: "Solve a Tinker Factory puzzle without a hint", feat: p => p.how === "solo", ask: "I built a machine that butters toast. It also butters walls.", thanks: "It only butters toast now! Would you like forty slices?"},
    {text: "Solve a Tinker Factory puzzle on the first try", feat: p => p.attempts === 1, ask: "This is my last spring, so it has to work first time. I can’t look.", thanks: "It worked? I’m framing that spring!"},
    {text: "Solve any 2 Tinker Factory puzzles", need: 2, feat: () => true, ask: "I’ve got two inventions to finish and no glasses. Help!", thanks: "They both work! Were my glasses on my head?"}
  ],
  rescue: [
    {text: "Win a gold paw in Critter Rescue", feat: p => p.how === "clean", ask: "One of the little ones followed a snail an hour ago. How far could they get?", thanks: "Home safe, and the snail came too. I’ve made it a bed."},
    {text: "Win a Critter Rescue trail in under 2 minutes", feat: p => p.seconds < 120, ask: "It’s bedtime, and three of them are still out playing. They shout that they can’t hear me.", thanks: "They’re washed, tucked in and asleep. Are you busy tomorrow?"},
    {text: "Win any 2 Critter Rescue trails", need: 2, feat: () => true, ask: "We’re playing hide and seek. I’ve been seeking since breakfast. Could you help?", thanks: "You found every one! Your turn to hide. Take a sandwich."}
  ],
  tangle: [
    {text: "Light a Twinkle Tangle string without a hint", feat: p => p.how === "solo", ask: "I put the lights away neatly, I promise. Come and see what they did in the box.", thanks: "How do you do that? I blinked, and you were done!"},
    {text: "Earn 3 paws on a Twinkle Tangle string", feat: p => p.paws >= 3, ask: "I want my porch lights perfectly straight. That’s why I’m asking you.", thanks: "They’re perfect! I keep walking past to look."},
    {text: "Light any 2 Twinkle Tangle strings", need: 2, feat: () => true, ask: "I promised to light both sides of the street. Then I opened the box. Help?", thanks: "Both sides are shining, and I only needed untying once!"}
  ],
  tycoon2: [
    {text: "Clear a Network Tycoon 2 level in par", feat: p => p.kind === "par", ask: "I’ve got honey cakes in the oven and one lamp for the kitchen. Any ideas?", thanks: "Now I can see the cakes! Oh. These are for you. Those are for the path."},
    {text: "Clear a Network Tycoon 2 level without a hint", feat: p => p.how === "solo", ask: "A new family’s moving in tonight. Let’s have every light on when they turn the corner.", thanks: "You should have seen their faces! They’ve already borrowed sugar."},
    {text: "Clear any 2 Network Tycoon 2 levels", need: 2, feat: () => true, ask: "The night bus keeps driving past our stop. Could you brighten up the road?", thanks: "Here it comes! Everyone on board since Tuesday says thank you."}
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
