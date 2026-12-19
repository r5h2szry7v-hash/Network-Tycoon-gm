// Starlight's rules (public/starlight/rules.js), the same file the page runs.
//
//   node --test tests/starlight-rules.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const S = require("../public/starlight/rules.js");
// Later picture packs arrive from js/star-packs.js. Before they do, their shapes are placeholders.
const beforeLoad = {needs: S.needsPacks(42, 2), level: S.getLevel(42, 2), curve: S.getLevel(41, 2).d, loaded: S.packsLoaded()};
S.addPacks(require("../public/starlight/js/star-packs.js"));

const points = d => [...d.matchAll(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g)].map(m => ({x: +m[1], y: +m[2]}));
const DRIFT = Array.from({length: 500}, (_, i) => S.getLevel(101 + i));

test("100 library shapes: the 12 named trails first, then every title different", () => {
  assert.equal(S.levels.length, 100);
  assert.equal(S.namedLevels, 12);
  assert.deepEqual(S.levels.slice(0, 3).map(l => l.title), ["First Light", "Three Stars", "Crescent Trail"]);
  assert.equal(new Set(S.levels.map(l => l.title)).size, 100);
  const kinds = {};
  for (const level of S.levels) kinds[level.shapeKind] = (kinds[level.shapeKind] ?? 0) + 1;
  assert.deepEqual(kinds, {wave: 25, spiral: 25, arc: 20, oval: 15, squiggle: 15});
});

test("every shape, Drift levels included, is one smooth path that fits on the board", () => {
  for (const [i, level] of [...S.levels, ...DRIFT].entries()) {
    const where = `shape ${i + 1} (${level.title})`;
    assert.match(level.d, /^M-?[\d.]+ -?[\d.]+( C(-?[\d.]+ -?[\d.]+ ?){3})+$/, where);
    const ps = points(level.d);
    assert.ok(ps.length > 20, where);
    for (const p of ps) {
      // fitShapeToBoard scales each shape to 136 from the centre; control points may sit a little outside.
      assert.ok(p.x >= 0 && p.x <= 360 && p.y >= 0 && p.y <= 360, `${where}: ${p.x} ${p.y}`);
    }
    const onCurve = ps.filter((_, k) => k % 3 === 0);  // M point, then each curve's end point
    assert.ok(onCurve.every(p => Math.hypot(p.x - 180, p.y - 180) <= 136.1), where);
  }
});

test("after shape 100 the library repeats as Drift levels, turned to a new angle each time", () => {
  assert.equal(S.getLevel(101).title, "First Light · Drift 1");
  assert.equal(S.getLevel(201).title, "First Light · Drift 2");
  assert.equal(S.getLevel(150).shapeKind, S.levels[49].shapeKind);
  assert.notEqual(S.getLevel(101).d, S.levels[0].d);
  assert.deepEqual(S.getLevel(345), S.getLevel(345), "the same every time");
  assert.equal(new Set(DRIFT.map(l => l.d)).size, DRIFT.length, "no two Drift levels draw the same path");
  assert.equal(S.getLevel(101).chapter, "Nebula Fields");
  assert.equal(S.getLevel(113).chapter, "Aurora Reach");
  assert.equal(S.getLevel(101 + 12 * 5).chapter, "Nebula Fields 2");
});

test("chapters: the named trails, then a new region every 12 shapes", () => {
  assert.ok(S.levels.slice(0, 12).every(l => !l.regionGlow));
  const regions = S.libraryRegions.map(r => r.name);
  S.levels.slice(12).forEach((level, i) => {
    const region = Math.floor(i / 12);
    assert.equal(level.chapter.replace(/ \d+$/, ""), regions[region % regions.length], level.title);
  });
});

test("unlocks: what the message announces is exactly what unlocks at that shape", () => {
  const unlockAt = level => [...S.palettes, ...S.starStyles].filter(x => x.unlockLevel === level).map(x => x.name);
  const levelsWithUnlocks = [...new Set([...S.palettes, ...S.starStyles].map(x => x.unlockLevel))].sort((a, b) => a - b);
  assert.deepEqual(levelsWithUnlocks, [1, 13, 25, 55, 100, 115, 130, 160, 175, 190]);
  for (const level of [13, 25]) {
    const message = S.unlockMessage(level - 1, level);
    for (const name of unlockAt(level)) assert.ok(message.includes(name), `${message} should name ${name}`);
  }
  assert.equal(S.unlockMessage(13, 14), null);
  assert.equal(S.unlockMessage(30, 39), null);
  assert.equal(S.unlockMessage(39, 40), "Shooting stars in Your Sky unlocked");
  assert.ok(S.palettes.some(p => p.name === "Deep Orbit" && p.unlockLevel === 1), "the default palette is open");
  assert.ok(S.starStyles.some(s => s.name === "Quiet" && s.unlockLevel === 1), "the default stars are open");
});

test("a saved game is read back with anything missing or broken replaced by the defaults", () => {
  const fresh = S.loadState({});
  assert.deepEqual({...fresh, colorStudio: undefined}, {theme: "Deep Orbit", level: 1, highestLevel: 1, starStyle: "Quiet",
    sound: true, music: false, haptics: true, ignoreDeviceReducedMotion: false, autoTrace: false, numberStars: false, seasonDone: {}, keepsakes: [], unlockSeen: 1, newUnlock: false, skyDecor: {}, picturesFrom: 2, driftFrom: 101, stars: {}, twistsSeen: {}, puzzles: null, atlasClaims: {}, packStarts: {"more-constellations": 42, "ocean-friends": 82, "space-travel": 122, "cozy-things": 162, "animals": 202, "two-part": 242, "finish-the-picture": 282, "mirror-shapes": 322, "garden": 362, "things-that-go": 402}, colorStudio: undefined});
  assert.deepEqual(fresh.colorStudio, {scene: 0, selectedColor: 0, guided: false, fills: {}});
  assert.deepEqual(S.loadState(null), fresh);
  const broken = S.loadState({level: "x", highestLevel: -4, colorStudio: {scene: 99, selectedColor: -2, fills: 5}});
  assert.equal(broken.level, 1);
  assert.equal(broken.highestLevel, 1);
  assert.deepEqual(broken.colorStudio, {scene: 13, selectedColor: 0, guided: false, fills: {}});
  const saved = S.loadState({level: 40, highestLevel: 52, theme: "Lunar", music: false, colorStudio: {scene: 3, fills: {a: 1}}});
  assert.deepEqual([saved.level, saved.highestLevel, saved.theme, saved.music, saved.colorStudio.fills], [40, 52, "Lunar", false, {a: 1}]);
  const older = S.loadState({level: 9, music: true, sound: false});
  assert.deepEqual([older.music, older.sound, older.autoTrace], [true, false, false], "an existing player's sound choices are kept");
});

test("tracing finds the nearest point along the path, only within the allowed stretch", () => {
  // A straight path from (0,0) to (100,0), sampled every 1, as the page samples its paths finely.
  const samples = Array.from({length: 101}, (_, i) => ({x: i, y: 0, length: i}));
  const near = (x, y, min, max) => S.nearestOnPath(samples, 100, {x, y}, min, max);
  assert.deepEqual(near(42.5, 5), {length: 42.5, distance: 5});
  assert.deepEqual(near(-10, 0), {length: 0, distance: 10});
  // A finger far ahead is held at the end of the allowed stretch (the search keeps a sample of slack).
  const held = near(90, 0, 0, 30);
  assert.ok(held.length >= 30 && held.length <= 32, String(held.length));
  assert.ok(held.distance >= 58);
  assert.ok(near(10, 0, 50, 100).length <= 50 && near(10, 0, 50, 100).length >= 48, "and cannot slide far back");
});

test("star pictures start after a saved journey, so no shape a player has seen changes", () => {
  assert.equal(S.loadState({}).picturesFrom, 2, "new players meet the first picture at shape 2");
  assert.equal(S.loadState({level: 40, highestLevel: 52}).picturesFrom, 53, "a saved journey meets them after its furthest shape");
  assert.equal(S.loadState({level: 3, highestLevel: 30, picturesFrom: 9}).picturesFrom, 9, "a stored start is kept");
  for (const from of [2, 31, 53, 140]) {
    for (let n = 1; n < from; n++) assert.equal(S.getLevel(n, from).d, S.getLevel(n).d, `shape ${n} unchanged for a journey starting pictures at ${from}`);
    const seen = [];
    for (let k = 0; k < S.starPictures.length; k++) {
      const level = S.getLevel(from + k * S.PICTURE_GAP, from);
      assert.equal(level.pictureId, S.starPictures[k].id);
      seen.push(level.pictureId);
    }
    assert.equal(new Set(seen).size, S.starPictures.length, "every picture appears once");
    // Curves carry on in order around the pictures: no curve is skipped or repeated.
    const curves = [];
    for (let n = from; n < from + S.starPictures.length * S.PICTURE_GAP + 8; n++) if (!S.getLevel(n, from).stars) curves.push(S.getLevel(n, from).d);
    curves.forEach((d, i) => assert.equal(d, S.getLevel(from + i).d));
  }
});

test("each star picture is a path through its stars that never traces the same line twice", () => {
  const all = S.picturePacks.flatMap(pack => pack.pictures);
  assert.equal(new Set(all.map(p => p.id)).size, all.length, "every picture has its own name");
  for (const picture of all) {
    const level = S.getLevel(2 + all.indexOf(picture) * S.PICTURE_GAP, 2);
    assert.equal(level.pictureId, picture.id, "new players meet every pack in turn, one picture every few shapes");
    const parts = picture.parts || [picture.stars];
    assert.equal(level.stars.length, parts.flat().length);
    assert.equal(level.stars[0].at, 0);
    assert.equal(level.stars.at(-1).at, 1);
    // Stars come in order; the last star of one part and the first of the next sit at the same place along the line.
    level.stars.forEach((star, i) => i && assert.ok(star.at > level.stars[i - 1].at || (star.first && level.stars[i - 1].last), `${picture.id} stars in order`));
    assert.equal((level.breaks || []).length, parts.length - 1);
    for (const [x, y] of parts.flat()) assert.ok(x >= 40 && x <= 320 && y >= 40 && y <= 320, `${picture.id} star (${x}, ${y}) on the board`);
    const edges = new Set();
    for (const stars of parts) {
      assert.ok(stars.length >= 2, `${picture.id} every part is a line`);
      for (let i = 1; i < stars.length; i++) {
        const key = [stars[i - 1].join(","), stars[i].join(",")].sort().join("|");
        assert.ok(!edges.has(key), `${picture.id} traces ${key} twice`);
        edges.add(key);
      }
    }
    if (picture.mirror) {
      assert.ok(level.mirror.startsWith("M") && level.mirrorStars.length, `${picture.id} has a mirrored half`);
      assert.ok(level.mirrorStars.every((star) => star.x > 180), `${picture.id} mirrors to the right`);
    }
    if (picture.prelit) assert.ok(level.prelit > 0 && level.prelit < .8, `${picture.id} leaves most of the picture to finish`);
    assert.ok(picture.fact && picture.art.length, `${picture.id} has a fact and a drawing`);
  }
});

test("after shape 100 the challenge rises in runs of five with an easy breather, a rising floor and a ceiling", () => {
  const effort = d => S.shapeEffort(d), hardest = effort(S.levels[S.effortOrder.at(-1)].d);
  const at = n => effort(S.getLevel(n, undefined, 101).d) / hardest;
  const runAverage = start => [1, 2, 3, 4].reduce((sum, i) => sum + at(start + i), 0) / 4;
  for (let start = 101; start < 1100; start += 5) {
    assert.ok(at(start) < 0.3, `shape ${start} opens its run gently`);
    assert.ok(at(start + 4) > at(start + 1), `run from ${start} climbs`);
  }
  assert.ok(runAverage(101) < runAverage(201) && runAverage(201) < runAverage(301), "each stretch is a little harder");
  for (let n = 101; n < 2000; n++) assert.ok(at(n) <= 1.01, `shape ${n} is no harder than the hardest of the first 100`);
  const titles = new Set(Array.from({length: 500}, (_, i) => S.getLevel(101 + i, undefined, 101).title.split(" · ")[0]));
  assert.ok(titles.size > 60, `${titles.size} different shapes in 500`);
});

test("a journey past shape 100 keeps every shape it has seen", () => {
  const saved = {level: 150, highestLevel: 160, picturesFrom: 120};
  const state = S.loadState(saved);
  assert.equal(state.driftFrom, 151, "curves 101-150 were already reached (ten pictures sit among shapes 120-160)");
  for (let n = 1; n <= 160; n++) assert.equal(S.getLevel(n, state.picturesFrom, state.driftFrom).d, S.getLevel(n, 120).d, `shape ${n}`);
  assert.equal(S.loadState({level: 3, highestLevel: 40}).driftFrom, 101, "a journey not yet past 100 gets the new order");
  assert.equal(S.loadState({...saved, driftFrom: 140}).driftFrom, 140, "a stored value is kept");
});

test("unlocks keep coming across the whole journey, and returning players hear about new ones once", () => {
  const levels = S.allUnlocks().map(u => u.level);
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i] - levels[i - 1] <= 30, `a gap of ${levels[i] - levels[i - 1]} shapes before shape ${levels[i]}`);
  assert.ok(levels.at(-1) >= 200, "unlocks run past shape 200");
  assert.deepEqual(S.unlocksBetween(13, 25), ["Pulsar Blue palette", "Stardust starfield"]);
  // A save from before this change, past several new unlocks, has seen the old ones only.
  const old = S.loadState({level: 90, highestLevel: 90});
  assert.equal(old.unlockSeen, 25);
  assert.deepEqual(S.unlocksBetween(old.unlockSeen, old.highestLevel), ["shooting stars in Your Sky", "Sunrise palette", "gold lines for finished star pictures", "a moon to place in Your Sky"]);
  assert.equal(S.loadState({}).unlockSeen, 1);
  assert.ok(S.hasSkyUnlock("moon", 85) && !S.hasSkyUnlock("moon", 84));
});

test("a new pack lands after the pack before it, or after a saved journey's furthest shape", () => {
  const second = S.picturePacks[1].id, first = S.starPictures.length * S.PICTURE_GAP;
  assert.equal(S.loadState({}).packStarts[second], 2 + first, "new players: straight after the first pack");
  assert.equal(S.loadState({level: 5, highestLevel: 10, picturesFrom: 2}).packStarts[second], 2 + first);
  assert.equal(S.loadState({level: 60, highestLevel: 70, picturesFrom: 2}).packStarts[second], 71, "after the furthest shape");
  assert.equal(S.loadState({level: 150, highestLevel: 160, picturesFrom: 120}).packStarts[second], 161);
  assert.equal(S.loadState({level: 3, highestLevel: 300, picturesFrom: 2, packStarts: {[second]: 99}}).packStarts[second], 99, "a stored start is kept");
  const third = S.picturePacks[2].id, secondLength = S.picturePacks[1].pictures.length * S.PICTURE_GAP;
  assert.equal(S.loadState({}).packStarts[third], 2 + first + secondLength, "and the next pack straight after that");
  assert.equal(S.loadState({level: 90, highestLevel: 95, picturesFrom: 2, packStarts: {[second]: 42}}).packStarts[third], 96, "a journey saved before a pack existed meets it after its furthest shape");
  assert.equal(S.loadState({level: 50, highestLevel: 50, picturesFrom: 2, packStarts: {[second]: 42}}).packStarts[third], 2 + first + secondLength);
  // Every shape a saved journey has reached is exactly what it was before the pack existed.
  const before = (n, from, driftFrom) => {
    const k = n - from;
    if (k >= 0 && k % S.PICTURE_GAP === 0 && k / S.PICTURE_GAP < S.starPictures.length) return S.starPictures[k / S.PICTURE_GAP].id;
    return S.getLevel(n - Math.min(S.starPictures.length, Math.max(0, Math.ceil(k / S.PICTURE_GAP))), undefined, driftFrom).d;
  };
  for (const saved of [{level: 60, highestLevel: 70, picturesFrom: 2}, {level: 150, highestLevel: 160, picturesFrom: 120}, {level: 90, highestLevel: 99, picturesFrom: 61}]) {
    const state = S.loadState(saved);
    for (let n = 1; n <= saved.highestLevel; n++) {
      const level = S.getLevel(n, state.picturesFrom, state.driftFrom, state.packStarts);
      assert.equal(level.pictureId || level.d, before(n, state.picturesFrom, state.driftFrom), `shape ${n} of a journey at ${saved.highestLevel}`);
    }
    const start = state.packStarts[second];
    S.picturePacks[1].pictures.forEach((picture, k) => assert.equal(S.getLevel(start + k * S.PICTURE_GAP, state.picturesFrom, state.driftFrom, state.packStarts).pictureId, picture.id));
  }
});

test("later packs load on their own, and shape numbers don't depend on whether they have", () => {
  assert.equal(beforeLoad.loaded, false);
  assert.equal(beforeLoad.needs, true, "shape 42 waits for its pack");
  assert.equal(beforeLoad.level.pending, true);
  assert.equal(beforeLoad.level.kind, "constellation");
  assert.equal(beforeLoad.curve, S.getLevel(41, 2).d, "shapes around it are the same either way");
  assert.equal(S.packsLoaded(), true);
  assert.equal(S.needsPacks(42, 2), false);
  for (const pack of S.picturePacks) assert.equal(pack.pictures.length, pack.count, `${pack.id} has the pictures it promised`);
});

test("the gap between two parts of a picture is never part of the line", () => {
  // Two parallel strokes, sampled the way the page samples a path: along the length, jumping at the break.
  const samples = [];
  for (let i = 0; i <= 100; i++) samples.push({length: i, x: i, y: 0});
  for (let i = 0; i <= 100; i++) samples.push({length: 100 + i, x: i, y: 80});
  const near = S.nearestOnPath(samples, 200, {x: 50, y: 40}, 90, 110);
  // Halfway between the strokes, the nearest point is an end of a stroke, not a point on the jump.
  assert.ok(near.distance >= 40, String(near.distance));
});

test("seasonal surprises: one picture around its time of year, found once per season", () => {
  const on = (m, d, y = 2026) => S.seasonNow(new Date(y, m - 1, d));
  assert.equal(on(12, 24).id, "snowflake");
  assert.equal(on(1, 10).key, "snowflake:2025", "January belongs to the winter that began in December");
  assert.equal(on(2, 10).id, "heart", "the heart wins over the snowflake in early February");
  assert.equal(on(2, 20).id, "snowflake");
  assert.equal(on(10, 31).id, "pumpkin");
  assert.equal(on(11, 15).id, "lantern");
  assert.equal(on(4, 1).id, "blossom");
  assert.equal(on(7, 4).id, "sandcastle");
  assert.equal(on(5, 15), null, "some weeks have no surprise");
  for (const season of S.seasons) {
    const level = S.seasonalLevel(season.id);
    assert.ok(level && level.stars.length > 4 && level.fact && level.art.length, `${season.id} has a picture`);
    assert.equal(level.chapter, "Seasonal surprise");
  }
  assert.deepEqual(S.loadState({level: 30, highestLevel: 30}).seasonDone, {}, "old saves start with no surprises found");
  assert.deepEqual(S.loadState({seasonDone: {pumpkin: "pumpkin:2026"}}).seasonDone, {pumpkin: "pumpkin:2026"});
});

test("star letters: initials, a short word or the year, made of stars that fit the board", () => {
  assert.equal(S.cleanLetters(" amy!! "), "AMY");
  assert.equal(S.cleanLetters("happy birthday"), "HAPPY");
  assert.equal(S.lettersLevel("!!"), null, "nothing to trace");
  for (const text of ["A", "AMY", "2027", "HELLO", "MW 88", "QUIZ", "BKGJRS"]) {
    const level = S.lettersLevel(text);
    assert.ok(level && level.stars.length > 2, text);
    assert.equal(level.chapter, "Star letters");
    for (const star of level.stars) assert.ok(star.x >= 40 && star.x <= 320 && star.y >= 40 && star.y <= 320, `${text} fits the board`);
    assert.equal(level.breaks.length, level.d.split("M").length - 2, `${text}: one part per stroke`);
  }
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") assert.ok(S.lettersLevel(ch), `${ch} has a shape`);
});

test("a short note names each new pack of pictures where it begins", () => {
  const starts = S.loadState({}).packStarts;
  assert.equal(S.packNote(42, 2, starts), "New pictures: More constellations! Ten more real star patterns to find");
  assert.match(S.packNote(322, 2, starts), /Mirror shapes/);
  assert.equal(S.packNote(43, 2, starts), null);
  assert.equal(S.packNote(2, 2, starts), null, "the first pictures need no note");
  const saved = S.loadState({level: 90, highestLevel: 90});
  assert.match(S.packNote(saved.packStarts["ocean-friends"], saved.picturesFrom, saved.packStarts), /Ocean friends/, "a saved journey hears about a pack where it really begins");
  for (const pack of S.picturePacks.slice(1)) assert.ok(pack.note, `${pack.id} has a note`);
});

test("keepsakes: finished seasonal pictures and star letters are kept, without repeats", () => {
  let list = S.addKeepsake([], {text: "AMY"});
  list = S.addKeepsake(list, {season: "snowflake", key: "snowflake:2026"});
  list = S.addKeepsake(list, {text: "AMY"});
  assert.deepEqual(list, [{season: "snowflake", key: "snowflake:2026"}, {text: "AMY"}], "tracing AMY again moves it to the end");
  list = S.addKeepsake(list, {season: "snowflake", key: "snowflake:2027"});
  assert.equal(list.length, 3, "next winter's snowflake is a new keepsake");
  assert.equal(S.keepsakeLevel({text: "AMY"}).title, "AMY");
  assert.equal(S.keepsakeLevel({season: "pumpkin", key: "pumpkin:2026"}).title, "Pumpkin");
  for (let i = 0; i < 80; i++) list = S.addKeepsake(list, {text: "A" + i});
  assert.equal(list.length, 60, "at most 60");
  assert.deepEqual(S.loadState({keepsakes: [{text: "HI"}, null, 5, {season: "heart", key: "heart:2027"}]}).keepsakes, [{text: "HI"}, {season: "heart", key: "heart:2027"}]);
});

test("star grades: close, clean traces earn 3 stars; slips and wide gaps earn fewer; keys earn 1", () => {
  const touch = S.gradeMarks(1, true), mouse = S.gradeMarks(1, false);
  assert.ok(touch.three > mouse.three && touch.two > touch.three);
  assert.equal(S.gradeTrace({gap: 3, slips: 0, level: 1, touch: true}), 3);
  assert.equal(S.gradeTrace({gap: 3, slips: 1, level: 1, touch: true}), 2, "one slip caps the grade at 2");
  assert.equal(S.gradeTrace({gap: 3, slips: 2, level: 1, touch: true}), 1);
  assert.equal(S.gradeTrace({gap: touch.three + 1, slips: 0, level: 1, touch: true}), 2);
  assert.equal(S.gradeTrace({gap: touch.two + 1, slips: 0, level: 1, touch: true}), 1);
  assert.equal(S.gradeTrace({gap: 0, slips: 0, level: 1, assisted: true}), 1);
  assert.equal(S.gradeTrace({}), 1, "a broken report still finishes with 1 star");
  // The marks and the line's grip tighten as the journey goes on, and stop tightening.
  assert.ok(S.gradeMarks(60, true).three < touch.three);
  assert.equal(S.gripFor(1), 1);
  assert.equal(S.gripFor(200), S.gripFor(500));
});

test("sparks: early shapes and bonus pictures cannot be missed; later shapes give 3", () => {
  assert.equal(S.sparksFor(1), 0);
  assert.equal(S.sparksFor(S.MISS_FROM - 1), 0);
  assert.equal(S.sparksFor(S.MISS_FROM), 3);
  assert.equal(S.sparksFor(150, true), 0);
});

test("best stars are saved per shape and repaired when broken", () => {
  assert.deepEqual(S.loadState({}).stars, {});
  assert.deepEqual(S.loadState({level: 9, stars: {1: 3, 2: 1, 3: 7, x: 2, 4: "2", "-1": 2}}).stars, {1: 3, 2: 1, 4: 2});
  assert.deepEqual(S.loadState({stars: [3, 2]}).stars, {});
  assert.equal(S.starTotal({1: 3, 2: 1, 4: 2}), 6);
});

test("twists: each is introduced on its own shape, then returns about every third shape", () => {
  assert.equal(S.twistFor(14), null);
  for (const t of S.TWISTS) assert.equal(S.twistFor(t.from).id, t.id, `${t.id} starts on shape ${t.from}`);
  assert.equal(S.twistFor(S.TWISTS[0].from, true), null, "bonus pictures have no twist");
  // Only twists already met can come back.
  for (let n = 15; n < 400; n++) { const t = S.twistFor(n); if (t) assert.ok(t.from <= n, `shape ${n}: ${t.id}`); }
  const share = (a, b) => { let k = 0; for (let n = a; n < b; n++) if (S.twistFor(n)) k++; return k / (b - a); };
  assert.ok(share(16, 60) > .25 && share(16, 60) < .45);
  assert.ok(share(60, 300) > .6 && share(60, 300) < .72);
  assert.deepEqual(new Set(Array.from({length: 120}, (_, i) => S.twistFor(60 + i)?.id).filter(Boolean)), new Set(S.TWISTS.map(t => t.id)));
  // A twist's ease widens the star marks.
  assert.ok(S.gradeMarks(20, true, S.TWISTS[0]).three > S.gradeMarks(20, true).three);
  assert.deepEqual(S.loadState({twistsSeen: {memory: 1, bogus: 1, lantern: "yes"}}).twistsSeen, {memory: 1});
});

test("Sky Atlas: regions of 20 shapes in four constellations of five, each finished once", () => {
  assert.equal(S.ATLAS.length * S.ATLAS_REGION, 120);
  assert.deepEqual(S.atlasDone(20), [], "shape 20 reached but not finished");
  assert.deepEqual(S.atlasDone(21), [1]);
  assert.deepEqual(S.atlasDone(500), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(S.atlasPlace(1), {region: 1, group: 1});
  assert.deepEqual(S.atlasPlace(25), {region: 2, group: 1});
  assert.deepEqual(S.atlasPlace(120), {region: 6, group: 4});
  assert.equal(S.atlasPlace(121), null);
  assert.deepEqual(S.loadState({atlasClaims: {1: 1, 2: "x", 9: 1}}).atlasClaims, {1: 1});
});
