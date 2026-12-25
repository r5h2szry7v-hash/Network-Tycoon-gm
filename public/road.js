// The road (new-look roadmap, phase 3): one path through every game on the home page. Each chapter is a row of stops,
// one small goal per game; clearing a stop pays Treats and runs a glowing network line from that building to the
// Network Tycoon 2 tower, and clearing a chapter pays a bigger prize. Every game stays open: the road only adds rewards on top.
// Progress is read on this device from the shared Treats wallet (levels cleared since Treats began) and Critter Rescue's own win tally, so a
// stop counts however the player got there. Sent to analytics as goal_reached (goal road-<chapter>-<stop>), so no new event.
import {readWallet, writeWallet, balance} from "./treats.js";

export const ROAD_KEY = "nt-road", STOP_TREATS = 15, CHAPTER_TREATS = 100, STEEP_TREATS = 25, OPEN_STOPS = 3, FAVOR_TREATS = 25;
// A chapter is finished, and pays its prize, once this many of its stops are done (Gary, Dec 25 2026; all 8 until then). The rest stay open as a bonus: they still
// pay as usual whenever they are cleared, in a later chapter too, and a win counts for every open chapter's stop at once.
export const CHAPTER_STOPS = 6;
// Chapters 1 to 3 count levels cleared in all. From chapter 4 a stop asks for a small feat instead (feat: how a win must have
// gone): feats count from the moment the chapter opens on the map, on any level, replays too, so every stop is something new
// to do and no game can run out of levels. daily: the win must come from the Daily Pack (today's, also when it was solved before the chapter opened: creditPack). pack: a whole day's Daily Pack must be solved. place: the town it happens in (PLACES in public/town.js; the home town when left out). scene: what the town wears that lap.
// steep (story three on): a second, harder way to clear the same stop, with its own need, text and feat. A win counts toward both ways at
// once (its text leaves out the game, which the house or the gentle goal beside it already says), whichever is finished first clears the stop, and the steep one pays more (STEEP_TREATS). Its count is kept in feats as "<stop>-s".
// Each chapter is one more lap of the storybook trail around town (the same order every lap, ending at the Network
// Tycoon 2 tower, where every line meets). Needs count levels cleared in all since Treats began, so later chapters ask for a few more of each game.
export const CHAPTERS = [
  {n: 1, title: "Light up the town", prize: "Festival lanterns strung over the town", stops: [
    {game: "starlight", need: 1, text: "Solve a Starlight puzzle"},
    {game: "paws", need: 1, text: "Finish a Pawprint Pursuit maze"},
    {game: "flow", need: 2, text: "Clear 2 Great Flow levels"},
    {game: "match", need: 1, text: "Clear a Match Garden level"},
    {game: "tinker", need: 1, text: "Solve a Tinker Factory puzzle"},
    {game: "rescue", need: 1, text: "Bring critters home in Critter Rescue"},
    {game: "tangle", need: 2, text: "Light 2 Twinkle Tangle strings"},
    {game: "tycoon2", need: 1, text: "Light up a town in Network Tycoon 2"}
  ]},
  {n: 2, title: "Flags over the rooftops", prize: "Bunting flags waving over the town", stops: [
    {game: "starlight", need: 4, text: "Solve 4 Starlight puzzles in all"},
    {game: "paws", need: 3, text: "Finish 3 Pawprint Pursuit mazes in all"},
    {game: "flow", need: 6, text: "Clear 6 Great Flow levels in all"},
    {game: "match", need: 3, text: "Clear 3 Match Garden levels in all"},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles in all"},
    {game: "rescue", need: 3, text: "Win 3 Critter Rescue levels in all"},
    {game: "tangle", need: 5, text: "Light 5 Twinkle Tangle strings in all"},
    {game: "tycoon2", need: 4, text: "Clear 4 Network Tycoon 2 levels in all"}
  ]},
  {n: 3, title: "Fireworks night", prize: "Fireworks over the town every evening", stops: [
    {game: "starlight", need: 8, text: "Solve 8 Starlight puzzles in all"},
    {game: "paws", need: 6, text: "Finish 6 Pawprint Pursuit mazes in all"},
    {game: "flow", need: 12, text: "Clear 12 Great Flow levels in all"},
    {game: "match", need: 6, text: "Clear 6 Match Garden levels in all"},
    {game: "tinker", need: 6, text: "Solve 6 Tinker Factory puzzles in all"},
    {game: "rescue", need: 6, text: "Win 6 Critter Rescue levels in all"},
    {game: "tangle", need: 10, text: "Light 10 Twinkle Tangle strings in all"},
    {game: "tycoon2", need: 8, text: "Clear 8 Network Tycoon 2 levels in all"}
  ]},
  {n: 4, title: "Snow day", prize: "Northern lights over the snowy town", scene: "snow", stops: [
    {game: "starlight", need: 3, text: "Solve 3 Starlight puzzles without a hint", feat: p => p.how === "clean"},
    {game: "paws", need: 2, text: "Finish 2 Pawprint Pursuit mazes with all 3 hearts", feat: p => p.hearts >= 3},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels with all 3 hearts", feat: p => p.hearts >= 3},
    {game: "match", need: 2, text: "Match 3 pairs in a row in 2 Match Garden rounds", feat: p => p.run >= 3},
    {game: "tinker", need: 2, text: "Solve 2 Tinker Factory puzzles without a hint", feat: p => p.how === "solo"},
    {game: "rescue", need: 1, text: "Solve Critter Rescue in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tangle", need: 2, text: "Earn 3 paws on 2 Twinkle Tangle strings", feat: p => p.paws >= 3},
    {game: "tycoon2", need: 3, text: "Clear 3 Network Tycoon 2 levels in par", feat: p => p.kind === "par"}
  ]},
  {n: 5, title: "Garden party", prize: "Flower garlands over the streets and petals on the breeze", scene: "spring", stops: [
    {game: "starlight", need: 3, text: "Solve 3 Starlight puzzles without an undo", feat: p => p.moves === 0},
    {game: "paws", need: 2, text: "Earn 3 stars in 2 Pawprint Pursuit mazes", feat: p => p.stars >= 3},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels in under a minute", feat: p => p.seconds < 60},
    {game: "match", need: 1, text: "Win Match Garden in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tinker", need: 2, text: "Solve 2 Tinker Factory puzzles on the first try", feat: p => p.attempts === 1},
    {game: "rescue", need: 3, text: "Win 3 Critter Rescue trails in under 2 minutes", feat: p => p.seconds < 120},
    {game: "tangle", need: 3, text: "Light 3 Twinkle Tangle strings without a hint", feat: p => p.how === "solo"},
    {game: "tycoon2", need: 3, text: "Clear 3 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  {n: 6, title: "Starry parade", prize: "The parade float rolling along the trail, all the way round town", scene: "parade", stops: [
    {game: "starlight", need: 3, text: "Solve 3 Starlight puzzles with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0},
    {game: "paws", need: 1, text: "Finish Pawprint Pursuit in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3},
    {game: "match", need: 2, text: "Match 4 pairs in a row in 2 Match Garden rounds", feat: p => p.run >= 4},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"},
    {game: "rescue", need: 3, text: "Win 3 gold paws in Critter Rescue", feat: p => p.how === "clean"},
    {game: "tangle", need: 3, text: "Earn 3 paws on 3 Twinkle Tangle strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"},
    {game: "tycoon2", need: 4, text: "Clear 4 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  {n: 7, title: "The Grand Festival", prize: "Balloons over the town by day, sky lanterns by night, and the Town Hero medal", scene: "festival", stops: [
    {game: "starlight", need: 5, text: "Solve 5 Starlight puzzles with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0},
    {game: "paws", need: 3, text: "Earn 3 stars in 3 Pawprint Pursuit mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels in under 45 seconds with all 3 hearts", feat: p => p.seconds < 45 && p.hearts >= 3},
    {game: "match", need: 2, text: "Match 5 pairs in a row in 2 Match Garden rounds", feat: p => p.run >= 5},
    {game: "tinker", need: 4, text: "Solve 4 Tinker Factory puzzles on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"},
    {game: "rescue", need: 3, text: "Win 3 gold paws in Critter Rescue in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120},
    {game: "tangle", need: 1, text: "Solve every puzzle in one day’s Daily Pack", pack: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tycoon2", need: 5, text: "Clear 5 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  // Story two, Pip's harbor (design/harbor-story.md): a second town, and goals that start gently again.
  {n: 8, title: "Fog on the water", prize: "Clear skies over the harbor, and gulls over the bay", place: "harbor", scene: "fog", stops: [
    {game: "starlight", need: 3, text: "Solve any 3 Starlight puzzles", feat: () => true},
    {game: "paws", need: 2, text: "Finish 2 Pawprint Pursuit mazes with at least 2 hearts", feat: p => p.hearts >= 2},
    {game: "flow", need: 1, text: "Solve Great Flow in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "match", need: 3, text: "Match 3 pairs in a row in 3 Match Garden rounds", feat: p => p.run >= 3},
    {game: "tinker", need: 2, text: "Solve any 2 Tinker Factory puzzles", feat: () => true},
    {game: "rescue", need: 2, text: "Win 2 gold paws in Critter Rescue", feat: p => p.how === "clean"},
    {game: "tangle", need: 3, text: "Light 3 Twinkle Tangle strings without a hint", feat: p => p.how === "solo"},
    {game: "tycoon2", need: 3, text: "Clear 3 Network Tycoon 2 levels in par", feat: p => p.kind === "par"}
  ]},
  {n: 9, title: "The boats come home", prize: "Eight little boats at anchor, with their lamps lit at night", place: "harbor", scene: "boats", stops: [
    {game: "starlight", need: 1, text: "Solve Starlight Tracer in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "paws", need: 2, text: "Earn 3 stars in 2 Pawprint Pursuit mazes", feat: p => p.stars >= 3},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels with all 3 hearts", feat: p => p.hearts >= 3},
    {game: "match", need: 2, text: "Match 4 pairs in a row in 2 Match Garden rounds", feat: p => p.run >= 4},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles without a hint", feat: p => p.how === "solo"},
    {game: "rescue", need: 3, text: "Win 3 Critter Rescue trails in under 2 minutes", feat: p => p.seconds < 120},
    {game: "tangle", need: 3, text: "Earn 3 paws on 3 Twinkle Tangle strings", feat: p => p.paws >= 3},
    {game: "tycoon2", need: 3, text: "Clear 3 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  {n: 10, title: "The old lighthouse", prize: "The lighthouse beam, sweeping over the town every night", place: "harbor", scene: "lighthouse", stops: [
    {game: "starlight", need: 3, text: "Solve 3 Starlight puzzles without a hint", feat: p => p.how === "clean"},
    {game: "paws", need: 2, text: "Finish 2 Pawprint Pursuit mazes with all 3 hearts", feat: p => p.hearts >= 3},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels in under a minute", feat: p => p.seconds < 60},
    {game: "match", need: 1, text: "Solve Match Garden in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tinker", need: 2, text: "Solve 2 Tinker Factory puzzles on the first try", feat: p => p.attempts === 1},
    {game: "rescue", need: 3, text: "Win 3 gold paws in Critter Rescue", feat: p => p.how === "clean"},
    {game: "tangle", need: 3, text: "Earn 3 paws on 3 Twinkle Tangle strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"},
    {game: "tycoon2", need: 4, text: "Clear 4 Network Tycoon 2 levels in par", feat: p => p.kind === "par"}
  ]},
  {n: 11, title: "Market day", prize: "The market on the pier, with its flags flying", place: "harbor", scene: "market", stops: [
    {game: "starlight", need: 3, text: "Solve 3 Starlight puzzles with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0},
    {game: "paws", need: 3, text: "Earn 3 stars in 3 Pawprint Pursuit mazes", feat: p => p.stars >= 3},
    {game: "flow", need: 3, text: "Clear 3 Great Flow levels in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3},
    {game: "match", need: 3, text: "Match 4 pairs in a row in 3 Match Garden rounds", feat: p => p.run >= 4},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles on the first try", feat: p => p.attempts === 1},
    {game: "rescue", need: 1, text: "Solve Critter Rescue in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tangle", need: 4, text: "Light 4 Twinkle Tangle strings without a hint", feat: p => p.how === "solo"},
    {game: "tycoon2", need: 4, text: "Clear 4 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  {n: 12, title: "The glowing tide", prize: "A sea that glows at night, and a whale who comes up to say hello", place: "harbor", scene: "tide", stops: [
    {game: "starlight", need: 4, text: "Solve 4 Starlight puzzles without a hint", feat: p => p.how === "clean"},
    {game: "paws", need: 1, text: "Finish Pawprint Pursuit in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "flow", need: 4, text: "Clear 4 Great Flow levels with all 3 hearts", feat: p => p.hearts >= 3},
    {game: "match", need: 2, text: "Match 5 pairs in a row in 2 Match Garden rounds", feat: p => p.run >= 5},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles on the first try", feat: p => p.attempts === 1},
    {game: "rescue", need: 4, text: "Win 4 gold paws in Critter Rescue", feat: p => p.how === "clean"},
    {game: "tangle", need: 4, text: "Earn 3 paws on 4 Twinkle Tangle strings", feat: p => p.paws >= 3},
    {game: "tycoon2", need: 4, text: "Clear 4 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  {n: 13, title: "The Golden Biscuit", prize: "The Golden Biscuit, sailing across the bay", place: "harbor", scene: "ship", stops: [
    {game: "starlight", need: 4, text: "Solve 4 Starlight puzzles with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0},
    {game: "paws", need: 3, text: "Finish 3 Pawprint Pursuit mazes with all 3 hearts", feat: p => p.hearts >= 3},
    {game: "flow", need: 4, text: "Clear 4 Great Flow levels in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3},
    {game: "match", need: 4, text: "Match 4 pairs in a row in 4 Match Garden rounds", feat: p => p.run >= 4},
    {game: "tinker", need: 3, text: "Solve 3 Tinker Factory puzzles on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"},
    {game: "rescue", need: 4, text: "Win 4 Critter Rescue trails in under 2 minutes", feat: p => p.seconds < 120},
    {game: "tangle", need: 1, text: "Solve Twinkle Tangle in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tycoon2", need: 5, text: "Clear 5 Network Tycoon 2 levels in par", feat: p => p.kind === "par"}
  ]},
  {n: 14, title: "The Lantern Regatta", prize: "The regatta round the bay, a captain’s hat for each pup, and the Harbor Hero medal", place: "harbor", scene: "regatta", stops: [
    {game: "starlight", need: 5, text: "Solve 5 Starlight puzzles with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0},
    {game: "paws", need: 3, text: "Earn 3 stars in 3 Pawprint Pursuit mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3},
    {game: "flow", need: 1, text: "Solve every puzzle in one day’s Daily Pack", pack: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "match", need: 3, text: "Match 5 pairs in a row in 3 Match Garden rounds", feat: p => p.run >= 5},
    {game: "tinker", need: 4, text: "Solve 4 Tinker Factory puzzles on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"},
    {game: "rescue", need: 3, text: "Win 3 gold paws in Critter Rescue in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120},
    {game: "tangle", need: 4, text: "Earn 3 paws on 4 Twinkle Tangle strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"},
    {game: "tycoon2", need: 5, text: "Clear 5 Network Tycoon 2 levels in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}
  ]},
  // Story three, Kettle Peak (design/mountain-story.md): a third town, and two ways up to every stop but the Daily Pack's.
  {n: 15, title: "The kettle’s on", prize: "Smoke from every chimney, and snow that sparkles", place: "mountain", scene: "wake", stops: [
    {game: "starlight", need: 4, text: "Solve any 4 Starlight puzzles", feat: () => true, steep: {need: 2, text: "Solve 2 with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0}},
    {game: "paws", need: 3, text: "Finish any 3 Pawprint Pursuit mazes", feat: () => true, steep: {need: 1, text: "Earn 3 stars in 1 maze with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3}},
    {game: "flow", need: 5, text: "Clear any 5 Great Flow levels", feat: () => true, steep: {need: 2, text: "Clear 2 in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3}},
    {game: "match", need: 3, text: "Clear any 3 Match Garden rounds", feat: () => true, steep: {need: 1, text: "Match 5 pairs in a row in 1 round", feat: p => p.run >= 5}},
    {game: "tinker", need: 3, text: "Solve any 3 Tinker Factory puzzles", feat: () => true, steep: {need: 1, text: "Solve 1 on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"}},
    {game: "rescue", need: 3, text: "Win any 3 Critter Rescue trails", feat: () => true, steep: {need: 1, text: "Win 1 gold paw in under 2 minutes", feat: p => p.how === "clean" && p.seconds < 120}},
    {game: "tangle", need: 1, text: "Solve Twinkle Tangle in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tycoon2", need: 4, text: "Clear any 4 Network Tycoon 2 levels", feat: () => true, steep: {need: 2, text: "Clear 2 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]},
  {n: 16, title: "The little cable car", prize: "Cable cars gliding over the rooftops, lit up at night", place: "mountain", scene: "cable", stops: [
    {game: "starlight", need: 5, text: "Solve any 5 Starlight puzzles", feat: () => true, steep: {need: 3, text: "Solve 3 with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0}},
    {game: "paws", need: 4, text: "Finish any 4 Pawprint Pursuit mazes", feat: () => true, steep: {need: 2, text: "Earn 3 stars in 2 mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3}},
    {game: "flow", need: 6, text: "Clear any 6 Great Flow levels", feat: () => true, steep: {need: 3, text: "Clear 3 in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3}},
    {game: "match", need: 4, text: "Clear any 4 Match Garden rounds", feat: () => true, steep: {need: 2, text: "Match 5 pairs in a row in 2 rounds", feat: p => p.run >= 5}},
    {game: "tinker", need: 1, text: "Solve Tinker Factory in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "rescue", need: 4, text: "Win any 4 Critter Rescue trails", feat: () => true, steep: {need: 2, text: "Win 2 gold paws in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120}},
    {game: "tangle", need: 4, text: "Light any 4 Twinkle Tangle strings", feat: () => true, steep: {need: 2, text: "Earn 3 paws on 2 strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"}},
    {game: "tycoon2", need: 5, text: "Clear any 5 Network Tycoon 2 levels", feat: () => true, steep: {need: 3, text: "Clear 3 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]},
  {n: 17, title: "Skates on", prize: "Neighbors skating round the pond, day and night", place: "mountain", scene: "skate", stops: [
    {game: "starlight", need: 1, text: "Solve Starlight Tracer in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "paws", need: 4, text: "Finish any 4 Pawprint Pursuit mazes", feat: () => true, steep: {need: 2, text: "Earn 3 stars in 2 mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3}},
    {game: "flow", need: 6, text: "Clear any 6 Great Flow levels", feat: () => true, steep: {need: 3, text: "Clear 3 in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3}},
    {game: "match", need: 4, text: "Clear any 4 Match Garden rounds", feat: () => true, steep: {need: 2, text: "Match 5 pairs in a row in 2 rounds", feat: p => p.run >= 5}},
    {game: "tinker", need: 4, text: "Solve any 4 Tinker Factory puzzles", feat: () => true, steep: {need: 2, text: "Solve 2 on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"}},
    {game: "rescue", need: 5, text: "Win any 5 Critter Rescue trails", feat: () => true, steep: {need: 2, text: "Win 2 gold paws in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120}},
    {game: "tangle", need: 5, text: "Light any 5 Twinkle Tangle strings", feat: () => true, steep: {need: 3, text: "Earn 3 paws on 3 strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"}},
    {game: "tycoon2", need: 5, text: "Clear any 5 Network Tycoon 2 levels", feat: () => true, steep: {need: 3, text: "Clear 3 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]},
  {n: 18, title: "Who’s snoring?", prize: "Ember, wide awake and flying loops over the peaks", place: "mountain", scene: "ember", stops: [
    {game: "starlight", need: 6, text: "Solve any 6 Starlight puzzles", feat: () => true, steep: {need: 3, text: "Solve 3 with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0}},
    {game: "paws", need: 5, text: "Finish any 5 Pawprint Pursuit mazes", feat: () => true, steep: {need: 3, text: "Earn 3 stars in 3 mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3}},
    {game: "flow", need: 1, text: "Solve Great Flow in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "match", need: 5, text: "Clear any 5 Match Garden rounds", feat: () => true, steep: {need: 3, text: "Match 5 pairs in a row in 3 rounds", feat: p => p.run >= 5}},
    {game: "tinker", need: 5, text: "Solve any 5 Tinker Factory puzzles", feat: () => true, steep: {need: 3, text: "Solve 3 on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"}},
    {game: "rescue", need: 5, text: "Win any 5 Critter Rescue trails", feat: () => true, steep: {need: 3, text: "Win 3 gold paws in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120}},
    {game: "tangle", need: 6, text: "Light any 6 Twinkle Tangle strings", feat: () => true, steep: {need: 3, text: "Earn 3 paws on 3 strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"}},
    {game: "tycoon2", need: 6, text: "Clear any 6 Network Tycoon 2 levels", feat: () => true, steep: {need: 4, text: "Clear 4 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]},
  {n: 19, title: "Downhill all the way", prize: "The great sled race, down the mountain and right past the pond", place: "mountain", scene: "race", stops: [
    {game: "starlight", need: 6, text: "Solve any 6 Starlight puzzles", feat: () => true, steep: {need: 4, text: "Solve 4 with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0}},
    {game: "paws", need: 5, text: "Finish any 5 Pawprint Pursuit mazes", feat: () => true, steep: {need: 3, text: "Earn 3 stars in 3 mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3}},
    {game: "flow", need: 7, text: "Clear any 7 Great Flow levels", feat: () => true, steep: {need: 4, text: "Clear 4 in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3}},
    {game: "match", need: 5, text: "Clear any 5 Match Garden rounds", feat: () => true, steep: {need: 3, text: "Match 5 pairs in a row in 3 rounds", feat: p => p.run >= 5}},
    {game: "tinker", need: 5, text: "Solve any 5 Tinker Factory puzzles", feat: () => true, steep: {need: 3, text: "Solve 3 on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"}},
    {game: "rescue", need: 1, text: "Solve Critter Rescue in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tangle", need: 6, text: "Light any 6 Twinkle Tangle strings", feat: () => true, steep: {need: 4, text: "Earn 3 paws on 4 strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"}},
    {game: "tycoon2", need: 6, text: "Clear any 6 Network Tycoon 2 levels", feat: () => true, steep: {need: 4, text: "Clear 4 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]},
  {n: 20, title: "The longest night", prize: "The summit light, and the harbor’s lighthouse answering it", place: "mountain", scene: "summit", stops: [
    {game: "starlight", need: 7, text: "Solve any 7 Starlight puzzles", feat: () => true, steep: {need: 4, text: "Solve 4 with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0}},
    {game: "paws", need: 6, text: "Finish any 6 Pawprint Pursuit mazes", feat: () => true, steep: {need: 4, text: "Earn 3 stars in 4 mazes with all 3 hearts", feat: p => p.stars >= 3 && p.hearts >= 3}},
    {game: "flow", need: 8, text: "Clear any 8 Great Flow levels", feat: () => true, steep: {need: 4, text: "Clear 4 in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3}},
    {game: "match", need: 1, text: "Solve Match Garden in the Daily Pack", daily: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "tinker", need: 6, text: "Solve any 6 Tinker Factory puzzles", feat: () => true, steep: {need: 4, text: "Solve 4 on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"}},
    {game: "rescue", need: 6, text: "Win any 6 Critter Rescue trails", feat: () => true, steep: {need: 3, text: "Win 3 gold paws in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120}},
    {game: "tangle", need: 6, text: "Light any 6 Twinkle Tangle strings", feat: () => true, steep: {need: 4, text: "Earn 3 paws on 4 strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"}},
    {game: "tycoon2", need: 7, text: "Clear any 7 Network Tycoon 2 levels", feat: () => true, steep: {need: 5, text: "Clear 5 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]},
  {n: 21, title: "Three lights", prize: "A golden line joining all three places, a bobble hat for each pup, and the Mountain Hero medal", place: "mountain", scene: "lights", stops: [
    {game: "starlight", need: 8, text: "Solve any 8 Starlight puzzles", feat: () => true, steep: {need: 5, text: "Solve 5 with no hint and no undo", feat: p => p.how === "clean" && p.moves === 0}},
    {game: "paws", need: 1, text: "Solve every puzzle in one day’s Daily Pack", pack: true, href: "/daily/?from=road", go: "today’s Daily Pack"},
    {game: "flow", need: 8, text: "Clear any 8 Great Flow levels", feat: () => true, steep: {need: 5, text: "Clear 5 in under a minute with all 3 hearts", feat: p => p.seconds < 60 && p.hearts >= 3}},
    {game: "match", need: 6, text: "Clear any 6 Match Garden rounds", feat: () => true, steep: {need: 4, text: "Match 5 pairs in a row in 4 rounds", feat: p => p.run >= 5}},
    {game: "tinker", need: 6, text: "Solve any 6 Tinker Factory puzzles", feat: () => true, steep: {need: 4, text: "Solve 4 on the first try, no hints", feat: p => p.attempts === 1 && p.how === "solo"}},
    {game: "rescue", need: 6, text: "Win any 6 Critter Rescue trails", feat: () => true, steep: {need: 4, text: "Win 4 gold paws in under 2 minutes each", feat: p => p.how === "clean" && p.seconds < 120}},
    {game: "tangle", need: 7, text: "Light any 7 Twinkle Tangle strings", feat: () => true, steep: {need: 5, text: "Earn 3 paws on 5 strings without a hint", feat: p => p.paws >= 3 && p.how === "solo"}},
    {game: "tycoon2", need: 8, text: "Clear any 8 Network Tycoon 2 levels", feat: () => true, steep: {need: 5, text: "Clear 5 in par without a hint", feat: p => p.kind === "par" && p.how === "solo"}}
  ]}
];
// The last chapter of story one, the home town's, and of every place whose story is over: once it is paid, the train goes back there for a visit.
export const TOWN_LAST = 7, LAST = {town: TOWN_LAST, harbor: 14, mountain: 21};
// Where a stop's Play button goes.
export const stopHref = s => s.href || "/" + (s.game === "tinker" ? "tinker2" : s.game) + "/";
export const GAME_NAMES = {match: "Match Garden", flow: "Great Flow", paws: "Pawprint Pursuit", rescue: "Critter Rescue", tangle: "Twinkle Tangle", starlight: "Starlight Tracer", tinker: "Tinker Factory", tycoon2: "Network Tycoon 2"};

const readJSON = (store, key) => { try { return JSON.parse(store.getItem(key) || "null"); } catch { return null; } };
// Chapter 1's first order (Dec 2026, stop ids were numbers then): saved payouts move over to ids by game.
const V1_ORDER = ["match", "flow", "paws", "rescue", "tangle", "starlight", "tinker", "tycoon"];
// The saved road: which stops and chapters have already paid out (so each pays once), how many feats count so far (feats, by stop id) and which story scenes were shown (seen: "4a" opens chapter 4, "4b" ends it).
// Where Mack and Pooch were last shown on the trail (at: "<chapter>-<stop number>", 0 before the first stop), so the page can walk them on.
export function readRoad(store = localStorage) {
  const r = readJSON(store, ROAD_KEY) || {}, paid = {};
  for (const k of Object.keys(r.paid && typeof r.paid === "object" ? r.paid : {})) { const m = /^(\d+)(?:-(\d+|[a-z]+\d?))?$/.exec(k); if (!m) continue; paid[m[2] && /^\d/.test(m[2]) && r.v !== 2 ? m[1] + "-" + V1_ORDER[m[2] - 1] : k] = 1; }
  const feats = {}, seen = {};
  for (const [k, n] of Object.entries(r.feats && typeof r.feats === "object" ? r.feats : {})) if (/^\d+-[a-z]+\d?(?:-s)?$/.test(k) && n > 0) feats[k] = Math.min(99, Math.floor(n));
  for (const k of Object.keys(r.seen && typeof r.seen === "object" ? r.seen : {})) if (/^\d+[ab]$/.test(k)) seen[k] = 1;
  const f = r.favor, whole = n => Math.max(0, Math.floor(Number(n) || 0)), favor = f && /^\d{4}-\d\d-\d\d$/.test(f.day) ? {favor: {day: f.day, count: whole(f.count), done: whole(f.done), owed: Math.min(whole(f.owed), whole(f.done))}} : {};
  return {v: 2, paid, at: /^\d+-\d+$/.test(r.at) ? r.at : "", feats, seen, ...favor};
}
export function writeRoad(road, store = localStorage) { try { store.setItem(ROAD_KEY, JSON.stringify(road)); } catch {} }

// Levels won per game, for the road's stops and the town's lights: the wallet's cleared levels, which count each numbered
// level once. Critter Rescue makes a new trail every time but has only eight numbered levels (two per world), so its own
// tally of trail wins counts instead when it is higher: a win in a world already cleared, or from before the wallet, still counts.
export function gameWins(store = localStorage) {
  const counts = {}, sum = key => Object.values(readJSON(store, key) || {}).reduce((n, v) => n + Math.max(0, Math.floor(Number(v) || 0)), 0);
  // The new Tinker Factory (/tinker2/, Dec 2026) counts toward the same Tinker stops as the original.
  for (const k of Object.keys(readJSON(store, "nt-treats")?.cleared || {})) { const g = k.split(":")[0].replace(/^tinker2$/, "tinker"); counts[g] = (counts[g] || 0) + 1; }
  const rescue = Math.max(counts.rescue || 0, sum("critterRescue.difficultyWinsBySize"), sum("critterRescue.campaignWins"));
  if (rescue) counts.rescue = rescue;
  return counts;
}

// Where the player is on the road: every stop with its count and done flag, the open stops (the next few not yet
// done, in road order), and whether each chapter is complete. Pure apart from reading `store`.
export function roadState(store = localStorage) {
  const counts = gameWins(store), feats = readRoad(store).feats;
  const chapters = CHAPTERS.map(ch => {
    const stops = ch.stops.map((s, i) => { const count = (s.feat || s.daily || s.pack ? feats[ch.n + "-" + s.game] : counts[s.game]) || 0; const n = feats[ch.n + "-" + s.game + "-s"] || 0, steep = s.steep ? {...s.steep, count: n, done: n >= s.steep.need} : undefined;
      return {...s, id: ch.n + "-" + s.game, n: i + 1, count, steep, done: count >= s.need || !!steep?.done, pays: steep?.done ? STEEP_TREATS : STOP_TREATS, how: steep?.done ? steep.text : s.text}; }); // how: what cleared it
    const done = stops.filter(s => s.done).length;
    return {...ch, stops, done, complete: done >= CHAPTER_STOPS, open: stops.filter(s => !s.done).slice(0, OPEN_STOPS)};
  });
  const current = chapters.find(c => !c.complete) || chapters[chapters.length - 1];
  return {chapters, current, fresh: chapters.every(c => c.done === 0)};
}

// The chapters whose stops can still move: the current one and every one before it.
const openChapters = store => { const st = roadState(store); return st.chapters.slice(0, st.chapters.indexOf(st.current) + 1); };

// A win reported by a game (juice.js passes every "nt:progress" on): counts it toward that game's stop in the open chapter, and in
// any earlier chapter where it was left as a bonus, when
// the win was the feat it asks for, the gentle way, the steep one or both. A chapter opens once the one before it is paid on the map. Returns the stop it moved (up: whether it was on the steep way), or null.
export function recordFeat({event, game, params = {}}, store = localStorage) {
  const g = game === "tinker2" ? "tinker" : game, road = readRoad(store), whole = event === "daily_pack" && params.kind === "complete"; let moved = null;
  for (const ch of openChapters(store)) {
    if (ch.n > 1 && !road.paid[ch.n - 1]) continue;
    const s = ch.stops.find(s => whole ? s.pack : s.game === g && !s.pack); if (!s || s.done) continue; // the last puzzle of a pack can be any game's
    const win = event === "level_complete", up = !!(win && s.steep?.feat(params)), on = whole || (s.daily ? event === "daily_pack" && params.kind === "solve" : !!(win && s.feat?.(params))); if (!on && !up) continue;
    if (on) road.feats[s.id] = s.count + 1; if (up) road.feats[s.id + "-s"] = s.steep.count + 1; writeRoad(road, store);
    moved = {...roadState(store).chapters[ch.n - 1].stops[s.n - 1], up};
  }
  return moved;
}

// A Daily Pack stop also counts puzzles solved earlier the same day, before its chapter opened: nobody has to wait for tomorrow's pack.
// won: today's solved games by id ({rescue: true}); all: whether the whole pack is solved. The home page calls this before it settles the
// road. A stop that ends its chapter opens the next one, so that chapter's Daily Pack stop is looked at too. Returns whether anything moved.
export function creditPack(won, all, store = localStorage) {
  for (let moved = false; ; moved = true) {
    const s = openChapters(store).flatMap(ch => ch.stops).find(s => !s.done && (s.daily ? won[s.game] : s.pack && all)); if (!s) return moved;
    const road = readRoad(store); road.feats[s.id] = s.need; writeRoad(road, store); if (!(readRoad(store).feats[s.id] >= s.need)) return moved; // storage is full or blocked
  }
}

// Whether the home town's story is done and paid, so its daily favors (public/favors.js, fetched only then) have begun and the harbor train runs.
export const storyDone = (store = localStorage) => !!readRoad(store).paid[TOWN_LAST];
// Back for a visit in a place whose story is over ("town" or "harbor"), while the story goes on elsewhere (the train button, /?visit=town); "" otherwise.
export const visiting = () => { const v = new URLSearchParams(location.search).get("visit"), n = Object.hasOwn(LAST, v || "") ? LAST[v] : 0; return n && readRoad().paid[n] && (roadState().current.place || "town") !== v ? v : ""; };
// A stop's goals and counts as one line, both ways up when it has two: "Solve any 4 puzzles (1 of 4), or the steep path: … (0 of 2)".
// The one near goal a win card names (treats-ui.js) after a win in `game`: what is left for this game's stop, or the next stop once it is done. "" when the story is over.
export function nearGoal(game, store = localStorage) {
  const g = game === "tinker2" ? "tinker" : game, ch = roadState(store).current; if (ch.complete) return "";
  if (ch.n > 1 && !readRoad(store).paid[ch.n - 1]) return "Your next chapter is waiting on the map";
  const s = ch.stops.find(s => s.game === g && !s.done); if (!s) return "Next stop: " + GAME_NAMES[ch.open[0].game];
  return s.feat || s.daily || s.pack ? "Next: " + s.text + (s.count ? ` (${s.count} of ${s.need})` : "") : `${s.need - s.count} more for your next stop`;
}
export const goalText = s => { const of = (x, n) => x.text + (n > 1 ? ` (${Math.min(x.count || 0, n)} of ${n})` : ""); return of(s, s.need) + (s.steep ? `, or the steep path: ${of(s.steep, s.steep.need).replace(/^./, c => c.toLowerCase())}` : ""); };

// Pays for stops, chapters and daily favors cleared since the last visit: Treats into the shared wallet, the stops marked paid, and
// one goal_reached each for analytics. Returns what was new so the page can celebrate it.
export function settleRoad(store = localStorage) {
  const state = roadState(store), road = readRoad(store), fresh = {stops: [], chapters: [], favors: 0, treats: 0};
  for (const ch of state.chapters.slice(0, state.chapters.indexOf(state.current) + 1)) { // later laps wait their turn
    for (const s of ch.stops) if (s.done && !road.paid[s.id]) { road.paid[s.id] = 1; fresh.stops.push(s); fresh.treats += s.pays; }
    if (ch.complete && !road.paid[String(ch.n)]) { road.paid[String(ch.n)] = 1; fresh.chapters.push(ch); fresh.treats += CHAPTER_TREATS; }
  }
  if (road.favor?.owed) { fresh.favors = road.favor.owed; fresh.treats += FAVOR_TREATS * road.favor.owed; road.favor.owed = 0; }
  if (!fresh.treats) return {...fresh, state, total: balance(readWallet())};
  writeRoad(road, store);
  const w = readWallet(); w.total += fresh.treats; writeWallet(w);
  for (const s of fresh.stops) window.ntTrack?.("goal_reached", {goal: "road-" + s.id, ...(s.steep?.done ? {how: "steep"} : {})});
  for (const c of fresh.chapters) window.ntTrack?.("goal_reached", {goal: "road-" + c.n});
  if (fresh.favors) window.ntTrack?.("goal_reached", {goal: "favor", streak: road.favor.done});
  return {...fresh, state, total: balance(w)};
}
