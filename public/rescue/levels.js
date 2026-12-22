/* global module */
// Critter Rescue's numbered trails: eight worlds of twelve. A trail is a board size and a number of dangers, plus the
// world's special clues; the board itself is dealt fresh on every try (rules.js generateBoard), always safe on the first
// step and always solvable by logic, so a retry is never a memory test. Tuned with tools/rescue/measure-trails.mjs.
(function (root) {
  "use strict";
  // [size, dangers, special clues] for trails 1 to 12. Each world starts gentler than the last one ended.
  const TRAILS = {
    moon: [[6, 3], [6, 4], [6, 5], [7, 6], [7, 7], [7, 8], [8, 9], [8, 10], [8, 11], [9, 12], [9, 13], [10, 16]],
    reef: [[6, 5], [6, 6], [7, 7], [7, 8], [8, 9], [8, 10], [8, 11], [9, 12], [9, 14], [9, 15], [10, 17], [10, 18]],
    autumn: [[7, 7], [7, 8], [8, 9], [8, 11], [8, 12], [9, 12], [9, 14], [9, 15], [10, 16], [10, 18], [10, 19], [10, 20]],
    cloud: [[7, 7], [7, 9], [8, 10], [8, 11], [8, 13], [9, 14], [9, 15], [9, 16], [10, 17], [10, 19], [10, 20], [10, 21]],
    // Snow hides some numbers until the nearest friend is found.
    snow: [[6, 4, {snow: 3}], [7, 6, {snow: 4}], [7, 7, {snow: 5}], [8, 8, {snow: 6}], [8, 10, {snow: 7}], [8, 11, {snow: 8}],
      [9, 12, {snow: 9}], [9, 13, {snow: 10}], [9, 14, {snow: 11}], [10, 16, {snow: 12}], [10, 17, {snow: 13}], [10, 18, {snow: 15}]],
    // Crystals count along their row and column.
    cave: [[6, 4, {crystal: 2}], [7, 6, {crystal: 3}], [7, 7, {crystal: 4}], [8, 8, {crystal: 4}], [8, 10, {crystal: 5}], [8, 11, {crystal: 6}],
      [9, 12, {crystal: 6}], [9, 13, {crystal: 7}], [9, 14, {crystal: 8}], [10, 16, {crystal: 8}], [10, 17, {crystal: 9}], [10, 18, {crystal: 11}]],
    // Dangers stand in side-by-side pairs.
    dune: [[7, 6, {twins: true}], [7, 8, {twins: true}], [8, 8, {twins: true}], [8, 10, {twins: true}], [8, 12, {twins: true}], [8, 14, {twins: true}],
      [9, 12, {twins: true}], [9, 14, {twins: true}], [9, 16, {twins: true}], [10, 16, {twins: true}], [10, 18, {twins: true}], [10, 20, {twins: true}]],
    // Twinkling clues are one of two numbers; from trail 7 on, one more world's trick joins in.
    star: [[6, 4, {twinkle: 2}], [7, 6, {twinkle: 3}], [7, 7, {twinkle: 4}], [8, 9, {twinkle: 5}], [8, 10, {twinkle: 6}], [8, 11, {twinkle: 7}],
      [9, 12, {twinkle: 5, snow: 4}], [9, 13, {twinkle: 5, crystal: 4}], [9, 14, {twinkle: 6, twins: true}], [10, 16, {twinkle: 6, snow: 6}],
      [10, 17, {twinkle: 6, crystal: 6}], [10, 18, {twinkle: 8, twins: true}]]
  };
  // The worlds on the site. The other four are built and playable at /rescue/?worlds=new; each goes live when its painted
  // art lands: add its id here and drop its `stand` pictures below.
  const LIVE = ["moon", "reef", "autumn", "cloud"], WORLDS = Object.keys(TRAILS), COUNT = 12, OPEN_AT = 4;
  // Clearing OPEN_AT trails opens the next world.

  // The special clues for a free trail of size n: those of the world's hardest numbered trail that size.
  function freeMarks(world, n) { return TRAILS[world].filter(r => r[0] === n).pop()?.[2] || null; }

  // The new worlds' names and lines, in the page's own `worlds` shape. `art`, `hazard`, `exitIcon` and the backdrop are the
  // painted files to come (design/art/toon-repaint-batch18-rescue-worlds.md); `stand` lends pictures we have until then.
  const world = (w, stand) => ({homeMotifs: ["✦", "✧"], ...w, ...stand});
  const NEW_WORLDS = {
    snow: world({name: "Snowbell Pass", hazard: "hazard-icicle", hazardSingular: "thin ice patch", hazardPlural: "thin ice patches", exitName: "Warm Igloo", exitIcon: "exit-igloo",
      critters: ["Penguin", "Seal", "Reindeer"], art: ["penguin", "seal", "reindeer"], homeBeat: "{critter} slides home over the snow!", groupHomeBeat: "The snow friends slide home together!",
      gateBeat: "The Warm Igloo glows as the trail reaches it!", winBeat: "The snow friends are toasty in their igloo.", missions: ["Find three snow friends and clear a trail to the Warm Igloo."]},
      {hazard: "hazard-storm", exitIcon: "exit-nest", critters: ["Bunny", "Owl", "Fox"], art: ["bunny", "owl", "fox"]}),
    cave: world({name: "Crystal Caverns", hazard: "hazard-geode", hazardSingular: "sharp geode", hazardPlural: "sharp geodes", exitName: "Glow Grotto", exitIcon: "exit-grotto",
      critters: ["Bat", "Mole", "Snail"], art: ["bat", "mole", "snail"], homeBeat: "{critter} follows the crystal light home!", groupHomeBeat: "The cave friends follow the crystal light together!",
      gateBeat: "The Glow Grotto lights up as the trail reaches it!", winBeat: "The cave friends are safe in the Glow Grotto.", missions: ["Find three cave friends and clear a trail to the Glow Grotto."]},
      {hazard: "hazard-coral", exitIcon: "exit-lantern-gate", critters: ["Octopus", "Hedgehog", "Turtle"], art: ["octopus", "hedgehog", "turtle"]}),
    dune: world({name: "Twin Dunes", hazard: "hazard-thorns", hazardSingular: "thorn bush", hazardPlural: "thorn bushes", exitName: "Palm Oasis", exitIcon: "exit-oasis",
      critters: ["Camel", "Meerkat", "Lizard"], art: ["camel", "meerkat", "lizard"], homeBeat: "{critter} trots home across the warm sand!", groupHomeBeat: "The desert friends trot home together!",
      gateBeat: "The Palm Oasis shimmers as the trail reaches it!", winBeat: "The desert friends are resting at the oasis.", missions: ["Find three desert friends and clear a trail to the Palm Oasis."]},
      {hazard: "hazard-cactus", exitIcon: "exit-den", critters: ["Squirrel", "Raccoon", "Fox"], art: ["squirrel", "raccoon", "fox"]}),
    star: world({name: "Stardust Harbor", hazard: "hazard-meteor", hazardSingular: "hot meteor", hazardPlural: "hot meteors", exitName: "Moon Dock", exitIcon: "exit-moondock",
      critters: ["Moon Mouse", "Star Bear", "Comet Kitten"], art: ["moonmouse", "starbear", "cometkitten"], homeBeat: "{critter} floats home on a trail of stardust!", groupHomeBeat: "The star friends float home together!",
      gateBeat: "The Moon Dock lights up as the trail reaches it!", winBeat: "The star friends are safe at the Moon Dock.", missions: ["Find three star friends and clear a trail to the Moon Dock."]},
      {hazard: "hazard-storm", exitIcon: "exit-lagoon", critters: ["Butterfly", "Glider", "Bluebird"], art: ["butterfly", "glider", "bluebird"]})
  };
  // Each new world's clue rule, in the page's `worldTwists` shape.
  const NEW_TWISTS = {
    snow: {name: "Snowed under", text: "Snow hides some numbers. Find a friend to melt the snow near them."},
    cave: {name: "Crystal clues", text: "A crystal counts dangers along its whole row and column. Tap it to see them."},
    dune: {name: "Twin thorns", text: "Dangers grow in pairs, side by side. Find one and its twin is next to it."},
    star: {name: "Twinkling clues", text: "A twinkling tile shows two numbers. Only one of them is right."}
  };

  // The number a trail reports in level_complete, which also marks it paid in the biscuit wallet. The first two trails of
  // the first four worlds keep the numbers 1 to 8 they had before Dec 2026; the rest are 100 x world + trail (moon 3 = 103).
  function levelNumber(world, trail) {
    const w = WORLDS.indexOf(world);
    return w < 4 && trail <= 2 ? w * 2 + trail : (w + 1) * 100 + trail;
  }
  function trail(world, number) {
    const row = TRAILS[world]?.[number - 1];
    return row ? {n: row[0], hazards: row[1], marks: row[2] || null} : null;
  }

  // The saved trails: {v: 1, done: {moon: {"1": {best: seconds, gold: 1}}}, open: [worlds opened under the old two-win
  // rule]}. Before Dec 2026 only a win count per world was saved (critterRescue.campaignWins): that many first trails
  // count as cleared, and the worlds it had opened stay open.
  function readTrails(saved, wins) {
    const out = {v: 1, done: {}, open: []}, old = saved && saved.v === 1 ? saved : null, count = w => Math.min(COUNT, Math.max(0, Math.floor(Number(wins?.[w]) || 0)));
    for (const w of WORLDS) {
      out.done[w] = {};
      for (let t = 1; t <= COUNT; t++) {
        const d = old?.done?.[w]?.[t];
        if (d && typeof d === "object") out.done[w][t] = {best: Math.max(0, Math.floor(Number(d.best) || 0)), gold: d.gold ? 1 : 0};
      }
      for (let t = 1; t <= COUNT && cleared(out, w) < count(w); t++) out.done[w][t] ||= {best: 0, gold: 0};
    }
    if (old) out.open = WORLDS.filter(w => Array.isArray(old.open) && old.open.includes(w));
    else for (let i = 1; i < 4 && count(WORLDS[i - 1]) >= 2; i++) out.open.push(WORLDS[i]);
    return out;
  }
  const cleared = (save, world) => Object.keys(save.done[world] || {}).length;
  // A world is open when it is the first, was open before, or the world ahead of it has enough cleared trails.
  function worldOpen(save, world, worlds = WORLDS) {
    const i = worlds.indexOf(world);
    return i === 0 || (i > 0 && (save.open.includes(world) || cleared(save, world) > 0 || (cleared(save, worlds[i - 1]) >= OPEN_AT && worldOpen(save, worlds[i - 1], worlds))));
  }
  // A trail is open when it is the first, already cleared, or the one before it is cleared.
  function trailOpen(save, world, number, worlds = WORLDS) {
    return worldOpen(save, world, worlds) && (number === 1 || !!save.done[world][number] || !!save.done[world][number - 1]);
  }
  // The next trail to play after (world, number): the next uncleared one in this world, then in the worlds after it, then
  // any left behind, or null when every open trail is cleared.
  function nextTrail(save, world, number, worlds = WORLDS) {
    const at = Math.max(0, worlds.indexOf(world)), order = [];
    for (let k = 0; k <= worlds.length; k++) {
      const w = worlds[(at + k) % worlds.length];
      for (let t = 1; t <= COUNT; t++) if (k === 0 ? t > number : k < worlds.length || t <= number) order.push([w, t]);
    }
    const hit = order.find(([w, t]) => !save.done[w][t] && trailOpen(save, w, t, worlds));
    return hit ? {world: hit[0], trail: hit[1]} : null;
  }

  const api = {TRAILS, LIVE, WORLDS, NEW_WORLDS, NEW_TWISTS, freeMarks, COUNT, OPEN_AT, levelNumber, trail, readTrails, cleared, worldOpen, trailOpen, nextTrail};
  root.RescueLevels = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
