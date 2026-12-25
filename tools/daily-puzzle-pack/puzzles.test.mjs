import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {dayKey, dayTier, offsetDay, seededRandom} from "../../public/daily/puzzles.mjs";
import {AVATARS, GAMES, dayTotals, fullPack, gamesOn, mergeProgress, packStreak, readProgress, recordResult, resultEvents, streak} from "../../public/daily/progress.mjs";
import {dayState, records} from "../../public/daily/scores.mjs";
import {liveStreak, suggest} from "../../public/daily/today.mjs";
import {flowFixture, matchFixture, nativeMode, pawsFixture, rescueFixture, tinkerFixture} from "./native-fixtures.mjs";

const MONDAY = "2026-11-30";

test("cloud merges preserve wins, one award per puzzle, streaks, and the latest avatar", () => {
  const device = readProgress(null), cloud = readProgress(null);
  const tuesday = offsetDay(MONDAY, 1);
  for (const {id} of gamesOn(tuesday)) {
    recordResult(device, MONDAY, id, {won:true, cost:0});
    recordResult(id === "match" ? device : cloud, tuesday, id, {won:true, cost:0});
  }
  recordResult(cloud, tuesday, "match", {won:false, cost:0});
  recordResult(cloud, tuesday, "match", {won:true, cost:100});
  recordResult(device, MONDAY, "flow", {won:false, cost:0});
  device.avatar = "owl";
  cloud.avatar = "mack";
  cloud.avatarUpdatedAt = 100;
  const merged = mergeProgress(device, cloud);
  assert.deepEqual(merged, mergeProgress(cloud, device));
  assert.equal(packStreak(merged, tuesday), 2);
  assert.deepEqual(dayTotals(merged.days[tuesday]), {won:5, played:5, biscuits:75, score:5000});
  assert.equal(merged.avatar, "mack");
  assert.equal(mergeProgress(device, readProgress(null)).avatar, "owl");
  device.avatar = "fox";
  device.avatarUpdatedAt = 200;
  assert.equal(mergeProgress(device, merged).avatar, "fox");
  assert.deepEqual(merged, mergeProgress(merged, merged));

  const wednesday = offsetDay(tuesday, 1);
  const loss = recordResult(cloud, wednesday, "match", {won:false, cost:0});
  recordResult(device, wednesday, "match", {won:false, cost:0});
  recordResult(device, wednesday, "match", {won:false, cost:0});
  assert.equal(loss.attempts, 1);
  const retry = mergeProgress(device, cloud);
  assert.equal(retry.days[wednesday].match.attempts, 2);
  const win = recordResult(retry, wednesday, "match", {won:true, cost:0});
  assert.deepEqual(mergeProgress(cloud, retry).days[wednesday].match, win);
});

test("Eastern calendar, weekday tiers, and native seeds agree", () => {
  assert.equal(dayKey(new Date("2026-03-08T04:59:59Z")), "2026-03-07");
  assert.equal(dayKey(new Date("2026-03-08T05:00:00Z")), "2026-03-08");
  assert.equal(dayKey(new Date("2026-11-02T04:59:59Z")), "2026-11-01");
  assert.equal(dayKey(new Date("2026-11-02T05:00:00Z")), "2026-11-02");
  for (let index = 0; index < 7; index++) {
    const date = offsetDay(MONDAY, index);
    const mode = nativeMode("match", date);
    assert.equal(dayTier(date), mode.tier);
    assert.equal(mode.tier, index);
    assert.equal(mode.random("deck")(), nativeMode("match", date).random("deck")());
    assert.notEqual(mode.seed("deck"), nativeMode("match", offsetDay(date, 1)).seed("deck"));
  }
  assert.equal(nativeMode("match", "2026-02-30"), undefined);
  assert.equal(nativeMode("tycoon2", MONDAY), undefined);
  assert.equal(nativeMode("starlight", MONDAY).tier, 0);
});

function reachablePaws(puzzle) {
  const {grid, player, exit, items, cats} = puzzle;
  const key = ({x,y}) => x + "," + y;
  const seen = new Set([key(player)]);
  const queue = [player];
  for (const {x,y} of queue) {
    for (const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]) {
      const next = {x:x+dx,y:y+dy};
      if (grid[next.y]?.[next.x] !== 0 || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  assert.ok(seen.has(key(exit)));
  assert.ok(items.every(([cell]) => seen.has(cell)));
  assert.ok(cats.every(cat => seen.has(key(cat))));
}

test("native generators certify unique native decks, pipes, workbenches, mazes, and rescue trails over 52 weeks", () => {
  const seen = new Map();
  for (let day = 0; day < 364; day++) {
    const date = offsetDay(MONDAY, day);
    const match = matchFixture(date);
    const counts = new Map();
    for (const face of match.faces) counts.set(face, (counts.get(face) ?? 0) + 1);
    assert.ok([...counts.values()].every(count => count === 2), "Match " + date);
    assert.equal(counts.size, Math.floor(match.cols * match.rows / 2));
    const flow = flowFixture(date);
    const tinker = tinkerFixture(date);
    const paws = pawsFixture(date, true);
    const desktopPaws = pawsFixture(date, false);
    const rescue = rescueFixture(date);
    assert.ok(flow.solvable && !flow.startsSolved, "Flow " + date);
    assert.ok(tinker.solvable, "Tinker " + date);
    assert.ok(rescue?.solvable, "Rescue " + date);
    reachablePaws(paws);
    reachablePaws(desktopPaws);
    const workbench = tinker.puzzle;
    const entries = [
      ["match", match.faces],
      ["flow", [flow.cfg.rows, flow.cfg.cols, flow.cfg.path]],
      ["tinker", [workbench.size, workbench.start, workbench.goal, workbench.walls.map(cell=>cell.join()).sort(),
        workbench.solution.map(part=>[part.index,part.type,part.rotation]).sort()]],
      ["paws", [paws.grid, paws.items, paws.cats]],
      ["desktop-paws", [desktopPaws.grid, desktopPaws.items, desktopPaws.cats]],
      ["rescue", [rescue.start, rescue.grid.map(cell => cell.hazard), rescue.animals]]
    ];
    for (const [game, board] of entries) {
      const signature = game + ":" + JSON.stringify(board);
      assert.ok(!seen.has(signature), date + " repeats " + game + " from " + seen.get(signature));
      seen.set(signature, date);
    }
  }
});

test("results award points once and retain independent streaks", () => {
  const progress = readProgress("broken storage");
  assert.equal(recordResult(progress, MONDAY, "tinker", {won: false}).score, 0);
  const won = recordResult(progress, MONDAY, "tinker", {won: true, cost: 0});
  assert.equal(won.medal, "Silver");
  assert.equal(won.attempts, 2);
  assert.deepEqual(recordResult(progress, MONDAY, "tinker", {won: true, cost: 0}), won);
  assert.deepEqual(dayTotals(progress.days[MONDAY]), {played: 1, won: 1, score: 890, biscuits: 10});
  const tuesday = offsetDay(MONDAY, 1);
  assert.equal(streak(progress, tuesday, "tinker"), 1);
  recordResult(progress, tuesday, "tinker", {won: true, cost: 0});
  assert.equal(streak(progress, tuesday, "tinker"), 2);
  assert.equal(streak(progress, tuesday, "match"), 0);
  assert.equal(streak(progress, offsetDay(tuesday, 2), "tinker"), 0);
  assert.equal(AVATARS.length, 15);
});

// Dec 25 2026: any one pack puzzle keeps the streak; until then it took the whole pack. This is the old rule, kept to
// prove that no save's streak got shorter.
function wholePackStreak(progress, date, {restStart = false} = {}) {
  const solved = day => fullPack(progress, day), week = day => offsetDay(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7)), rested = new Set();
  let count = 0;
  for (let cursor = date, first = true; ; cursor = offsetDay(cursor, -1), first = false) {
    if (solved(cursor)) { count++; continue; }
    if ((first && !restStart) || rested.has(week(cursor)) || !solved(offsetDay(cursor, -1))) break;
    rested.add(week(cursor));
  }
  return count;
}

test("any one puzzle keeps the streak; a try that isn't solved doesn't", () => {
  const progress = readProgress(null), day = n => offsetDay(MONDAY, n), win = (date, id) => recordResult(progress, date, id, {won: true, cost: 0});
  win(day(0), "flow"); win(day(1), "match"); recordResult(progress, day(2), "match", {won: false});
  assert.equal(packStreak(progress, day(1)), 2);
  assert.deepEqual(liveStreak(progress, day(1)), {days: 2, safe: true});
  assert.deepEqual(liveStreak(progress, day(2)), {days: 2, safe: false}, "not solved yet today: the streak is waiting");
  assert.deepEqual(liveStreak(progress, day(3)), {days: 2, safe: false}, "Wednesday can be the rest day");
  assert.deepEqual(liveStreak(progress, day(4)), {days: 0, safe: false}, "two missed days in a row end it");
  win(day(2), "match");
  assert.equal(packStreak(progress, day(2)), 3);
  assert.equal(fullPack(progress, day(2)), false);
  for (const {id} of gamesOn(day(2))) win(day(2), id);
  assert.equal(fullPack(progress, day(2)), true, "the full pack is a bonus on top");
  assert.equal(packStreak(progress, day(2)), 3);
});

test("no saved streak is shorter than under the old whole-pack rule", () => {
  const rng = seededRandom("old-saves");
  let kept = 0;
  for (let save = 0; save < 400; save++) {
    const progress = readProgress(null), full = .4 + rng() * .6, last = offsetDay(MONDAY, 30);
    for (let n = 0; n <= 30; n++) for (const {id} of gamesOn(offsetDay(MONDAY, n))) {
      if (rng() < full || rng() < .8) (progress.days[offsetDay(MONDAY, n)] ??= {})[id] = {won: n % 7 === save % 7 ? rng() < .5 : rng() < .995, score: 1};
    }
    for (const options of [{}, {restStart: true}]) {
      const before = wholePackStreak(progress, last, options);
      kept += before > 1;
      assert.ok(packStreak(progress, last, options) >= before);
    }
  }
  assert.ok(kept > 20, "the saves tried include real streaks: " + kept);
});

test("Today's suggestion is unsolved, changes by the day, and starts with a game the player knows", () => {
  const day = n => offsetDay("2026-12-25", n), empty = readProgress(null);
  assert.equal(new Set([0, 1, 2, 3, 4, 5, 6].map(n => suggest(empty, day(n)).id)).size, GAMES.length);
  const progress = readProgress(null);
  recordResult(progress, day(-2), "rescue", {won: true, cost: 0});
  for (let n = 0; n < 7; n++) assert.equal(suggest(progress, day(n)).id, "rescue");
  recordResult(progress, day(0), "rescue", {won: true, cost: 0});
  assert.notEqual(suggest(progress, day(0)).id, "rescue");
  for (const {id} of gamesOn(day(0))) recordResult(progress, day(0), id, {won: true, cost: 0});
  assert.equal(suggest(progress, day(0)), undefined);
});

test("the scores panel adds up only the player's own saved days", () => {
  const progress = readProgress(null), day = n => offsetDay(MONDAY, n), win = (date, id, cost = 0) => recordResult(progress, date, id, {won: true, cost});
  assert.deepEqual(records(progress, MONDAY), {today: 0, best: {date: "", score: 0}, week: 0, lastWeek: 0, medals: {Gold: 0, Silver: 0, Bronze: 0}});
  win(day(1), "flow"); win(day(1), "match", 200); win(day(6), "flow"); win(day(7), "flow", 390); win(day(8), "flow");
  assert.deepEqual(records(progress, day(8)), {today: 1000, best: {date: day(1), score: 1800}, week: 1610, lastWeek: 2800, medals: {Gold: 3, Silver: 1, Bronze: 1}});
});

test("the stamp page: a month from the saved days, and one missed holiday piece for 20 stamps, given once", async () => {
  const {STAMP_GOAL, monthPage, months, prizeFor, settleStamps} = await import("../../public/daily/stamps.mjs");
  const progress = readProgress(null), dec = n => `2026-12-${String(n).padStart(2, "0")}`, win = (date, id = "flow") => recordResult(progress, date, id, {won: true, cost: 0});
  for (let n = 1; n < STAMP_GOAL; n++) win(dec(n));
  for (const {id} of gamesOn(dec(3))) win(dec(3), id);
  recordResult(progress, dec(25), "flow", {won: false});
  win("2026-10-05");
  const page = monthPage(progress, "2026-12");
  assert.deepEqual([page.days.length, page.lead, page.count, page.days[2].stamp, page.days[3].stamp, page.days[24].stamp], [31, 1, 19, "full", "paw", ""]);
  assert.deepEqual(months(progress, dec(25)), ["2026-10", "2026-12"]);
  const given = [], give = id => given.push(id);
  assert.deepEqual(settleStamps(progress, dec(25), {}, give), [], "19 stamps: not yet");
  win(dec(25));
  assert.equal(prizeFor("2026-12", {}).id, "scarf-harvest", "the piece just missed, not December's own free one");
  assert.equal(prizeFor("2026-12", {"scarf-harvest": 1}).id, "collar-pumpkin");
  assert.equal(settleStamps(progress, dec(25), {}, give).length, 1);
  assert.deepEqual([given, progress.gifts], [["scarf-harvest"], {"2026-12": "scarf-harvest"}]);
  assert.deepEqual(settleStamps(progress, dec(26), {}, give), [], "one piece a month");
  // Another device that has the same days but not the gift takes it over with the account's save.
  const other = readProgress(JSON.stringify({days: progress.days}));
  assert.deepEqual(mergeProgress(other, progress).gifts, progress.gifts);
  assert.equal(mergeProgress(other, other).gifts, undefined);
  const all = Object.fromEntries(["scarf-newyear", "bowtie-hearts", "bandana-shamrock", "collar-blossom", "bandana-fireworks", "collar-pumpkin", "scarf-harvest", "collar-jingle"].map(id => [id, 1]));
  assert.equal(prizeFor("2026-12", all), undefined);
  assert.deepEqual(settleStamps(other, dec(25), all, give), [], "a player with every holiday piece just fills the page");
});

test("the week strip says solved, partly solved or missed, and nothing before the first puzzle", () => {
  const all = Object.fromEntries(gamesOn("2026-12-22").map(({id}) => [id, {won: true}]));
  const progress = {days: {"2026-12-22": all, "2026-12-23": {flow: {won: true}, match: {won: false}}, "2026-12-25": {flow: {won: false}}}};
  assert.deepEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"].map(day => dayState(progress, day)),
    ["", "solved", "part", "missed", "missed"]);
});

test("one rest day a week keeps a streak; a second miss that week, or two in a row, ends it", () => {
  const progress = readProgress(null);
  const day = n => offsetDay(MONDAY, n);
  const win = date => { for (const {id} of gamesOn(date)) recordResult(progress, date, id, {won: true, cost: 0}); };
  [0, 1, 3, 4, 6].forEach(n => win(day(n)));        // week 1: Wednesday and Saturday missed
  assert.equal(packStreak(progress, day(4)), 4, "Wednesday is the week's rest day");
  assert.equal(packStreak(progress, day(6)), 3, "Saturday rests, then Wednesday is a second miss that week");
  [7, 9].forEach(n => win(day(n)));                  // week 2: Tuesday missed
  assert.equal(packStreak(progress, day(9)), 5, "each week has its own rest day");
  assert.equal(packStreak(progress, day(10)), 0, "today unfinished: no streak counted from today");
  assert.equal(packStreak(progress, day(10), {restStart: true}), 1, "Thursday would be week 2's second rest day");
  assert.equal(packStreak(progress, day(11), {restStart: true}), 0, "two missed days in a row end it");
});

test("a game added later does not break streaks from days before it joined", () => {
  const progress = readProgress(null);
  const tuesday = offsetDay(MONDAY, 1), wednesday = offsetDay(MONDAY, 2);
  const later = {id: "later", name: "Later", icon: "✨", detail: "Joins on Wednesday", since: wednesday};
  GAMES.push(later);
  try {
    assert.ok(!gamesOn(tuesday).includes(later));
    assert.equal(gamesOn(wednesday).at(-1), later);
    for (const date of [MONDAY, tuesday, wednesday]) {
      for (const {id} of gamesOn(date)) recordResult(progress, date, id, {won: true, cost: 0});
    }
    assert.equal(packStreak(progress, wednesday), 3);
    const thursday = offsetDay(wednesday, 1);
    for (const {id} of gamesOn(thursday).slice(0, -1)) recordResult(progress, thursday, id, {won: true, cost: 0});
    assert.equal(fullPack(progress, tuesday), true);
    assert.equal(fullPack(progress, thursday), false, "from its first day the new game is part of the pack");
  } finally {
    GAMES.pop();
  }
});

test("every copy of the Daily game list matches GAMES", () => {
  const ids = JSON.stringify(GAMES.map(game => game.id));
  const read = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
  const listIn = (text, pattern) => JSON.stringify(JSON.parse(pattern.exec(text)[1]));
  assert.equal(listIn(read("public/daily/native.js"), /if \(!(\[[^\]]+\])\.includes\(game\)\)/), ids);
  // The service worker caches each game's page group, named by its route (route, when a game has one).
  assert.equal(listIn(read("public/service-worker.js"), /first === "daily"\) return (\[[^\]]+\])/), JSON.stringify(GAMES.map(game => game.route || game.id)));
  const words = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  // The dashboard's first paint; app.mjs then counts the games offered on the day.
  assert.match(read("public/daily/index.html"), new RegExp(`>${words[GAMES.length]} fresh puzzles every day\\.<`));
});

test("native.js and puzzles.mjs draw the same random numbers", () => {
  for (const game of GAMES.map(game => game.id)) {
    const mode = nativeMode(game, MONDAY), mine = mode.random("deck");
    const shared = seededRandom(`nt-native-v1:${MONDAY}:${game}:deck`);
    for (let draw = 0; draw < 20; draw++) assert.equal(mine(), shared());
  }
});

test("Twinkle Tangle joins the pack on its start date without breaking streaks", () => {
  const tangle = GAMES.find(game => game.id === "tangle");
  const before = offsetDay(tangle.since, -1);
  assert.ok(!gamesOn(before).includes(tangle));
  assert.ok(gamesOn(tangle.since).includes(tangle));
  const progress = readProgress(null);
  for (const date of [offsetDay(before, -1), before, tangle.since]) {
    for (const {id} of gamesOn(date)) recordResult(progress, date, id, {won: true, cost: 0});
  }
  assert.equal(packStreak(progress, tangle.since), 3);
  const next = offsetDay(tangle.since, 1);
  for (const {id} of gamesOn(next)) if (id !== "tangle") recordResult(progress, next, id, {won: true, cost: 0});
  assert.equal(fullPack(progress, tangle.since), true);
  assert.equal(fullPack(progress, next), false);
});

test("daily_pack events: a miss, a solve, and the solve that completes the pack", () => {
  const progress = readProgress(null), saturday = "2026-12-05";
  const miss = recordResult(progress, saturday, "flow", {won:false, cost:0});
  assert.deepEqual(resultEvents(progress, saturday, "flow", miss),
    [["daily_pack", {kind:"miss", level:6, attempts:1, how:undefined}]]);
  const [last, ...rest] = gamesOn(saturday).map(({id}) => id).filter(id => id !== "flow");
  for (const id of rest) recordResult(progress, saturday, id, {won:true, cost:0});
  const solve = recordResult(progress, saturday, "flow", {won:true, cost:200});
  assert.deepEqual(resultEvents(progress, saturday, "flow", solve),
    [["daily_pack", {kind:"solve", level:6, attempts:2, how:"bronze"}]], "not complete while a game is left");
  const finish = recordResult(progress, saturday, last, {won:true, cost:0});
  assert.deepEqual(resultEvents(progress, saturday, last, finish), [
    ["daily_pack", {kind:"solve", level:6, attempts:1, how:"gold"}],
    ["daily_pack", {kind:"complete", level:6, streak:1}]
  ]);
});
