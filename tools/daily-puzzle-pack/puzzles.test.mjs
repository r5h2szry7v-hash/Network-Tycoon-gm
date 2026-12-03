import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {runInNewContext} from "node:vm";
import {
  dailyPuzzle, dayKey, dayTier, moveMaze, offsetDay, rescueFlood, rescuedCritters,
  solveMaze, solveRescue, traceFlow, traceMachine
} from "../../public/daily/puzzles.mjs";
import {
  AVATARS, GAMES, dayTotals, leaderboard, readProgress, recordResult, streak
} from "../../public/daily/progress.mjs";
import {checkRun, newRun, playCell, stockLeft} from "../../public/daily/rounds.mjs";

const MONDAY = "2026-11-30";
const SUNDAY = "2026-12-06";
const WINDOW = 728;

test("Eastern calendar rollover and Monday–Sunday progression across DST", () => {
  assert.equal(dayKey(new Date("2026-03-08T04:59:59Z")), "2026-03-07");
  assert.equal(dayKey(new Date("2026-03-08T05:00:00Z")), "2026-03-08");
  assert.equal(dayKey(new Date("2026-11-02T04:59:59Z")), "2026-11-01");
  assert.equal(dayKey(new Date("2026-11-02T05:00:00Z")), "2026-11-02");
  assert.deepEqual(Array.from({length: 7}, (_, offset) => dayTier(offsetDay(MONDAY, offset))), [0, 1, 2, 3, 4, 5, 6]);
  for (const {id} of GAMES) assert.deepEqual(dailyPuzzle(SUNDAY, id), dailyPuzzle(SUNDAY, id));
});

test("workload increases every weekday for every game", () => {
  const effort = {
    match: puzzle => puzzle.pairs,
    tinker: puzzle => Object.keys(puzzle.solution).length,
    paws: puzzle => puzzle.treats.length,
    flow: puzzle => puzzle.path.length,
    rescue: puzzle => puzzle.hazards.length
  };
  for (const {id} of GAMES) {
    const week = Array.from({length: 7}, (_, offset) => dailyPuzzle(offsetDay(MONDAY, offset), id));
    for (let day = 1; day < week.length; day++) assert.ok(effort[id](week[day]) > effort[id](week[day - 1]), id);
  }
});

function authoredFlowRoutes() {
  const html = readFileSync(new URL("../../public/flow/index.html", import.meta.url), "utf8");
  const start = html.indexOf("const LEVELS=");
  const end = html.indexOf("\nfunction buildPuzzle", start);
  const levels = runInNewContext(html.slice(start, end) + "\nLEVELS;");
  assert.equal(levels.length, 500);
  const signatures = levels.flatMap(config => (config.routes ?? [config.path]).filter(Boolean)
    .flatMap(path => [path, [...path].reverse()].map(route => `${config.rows ?? 5}:${config.cols ?? 5}:${route}`)));
  return new Set(signatures);
}

const comparisons = {
  match(puzzle) {
    const pairs = new Map();
    for (const card of puzzle.cards) pairs.set(card.id, [...(pairs.get(card.id) ?? []), card.side]);
    assert.equal(pairs.size, puzzle.pairs);
    for (const sides of pairs.values()) assert.deepEqual(sides.sort(), [0, 1]);
    // Compare identity arrangement without counting seed/bloom ordering as a different puzzle.
    return puzzle.cards.map(card => card.id).join(",");
  },
  tinker(puzzle) {
    const run = newRun("tinker", puzzle);
    run.placed = Object.fromEntries(Object.entries(puzzle.solution).filter(([cell]) => !puzzle.fixed[cell]));
    assert.ok(Object.values(stockLeft(puzzle, run)).every(count => count >= 0));
    assert.equal(traceMachine(puzzle, {}).won, false);
    assert.equal(traceMachine(puzzle, run.placed).won, true);
    return JSON.stringify([puzzle.size, puzzle.start, puzzle.goal, puzzle.fuel.toSorted(), puzzle.gaps.toSorted(), puzzle.walls.toSorted(), puzzle.fixed]);
  },
  paws(puzzle) {
    let run = newRun("paws", puzzle);
    for (const direction of solveMaze(puzzle)) {
      run = moveMaze(puzzle, run, direction);
      assert.ok(run && !run.caught);
    }
    assert.equal(run.won, true);
    assert.ok(puzzle.steps > puzzle.goalSteps);
    return JSON.stringify([puzzle.open, puzzle.start, puzzle.goal, puzzle.treats, puzzle.cats]);
  },
  flow(puzzle, existingRoutes) {
    assert.equal(traceFlow(puzzle, puzzle.turns).won, false);
    assert.equal(traceFlow(puzzle, Array(puzzle.tiles.length).fill(0)).won, true);
    assert.ok(!existingRoutes.has(`${puzzle.size}:${puzzle.size}:${puzzle.path}`), "duplicates a campaign route");
    return JSON.stringify([puzzle.start, puzzle.goal, puzzle.relays, puzzle.tiles, puzzle.turns]);
  },
  rescue(puzzle) {
    const opened = new Set(puzzle.initial);
    assert.equal(rescuedCritters(puzzle, opened).length, 0);
    for (const cell of solveRescue(puzzle)) {
      assert.ok(!puzzle.hazards.includes(cell));
      for (const next of rescueFlood(puzzle, cell, opened)) opened.add(next);
    }
    assert.equal(rescuedCritters(puzzle, opened).length, 3);
    return JSON.stringify([puzzle.size, puzzle.home, puzzle.hazards.toSorted(), puzzle.critters]);
  }
};

test(`${WINDOW * 5} daily boards are distinct, solvable and use new layouts`, () => {
  const signatures = new Map(GAMES.map(game => [game.id, new Set()]));
  const existingRoutes = authoredFlowRoutes();
  for (let offset = 0; offset < WINDOW; offset++) {
    const date = offsetDay("2026-01-01", offset);
    for (const [id, validate] of Object.entries(comparisons)) {
      const puzzle = dailyPuzzle(date, id);
      const signature = validate(puzzle, existingRoutes);
      assert.ok(!signatures.get(id).has(signature), `${date} repeats a ${id} puzzle`);
      signatures.get(id).add(signature);
    }
  }
});

test("failed and successful results, medals, streaks and rank changes are deterministic", () => {
  const progress = readProgress("broken storage");
  const rank = () => leaderboard(progress, MONDAY).find(entry => entry.id === "you").rank;
  const starting = rank();
  assert.equal(recordResult(progress, MONDAY, "tinker", {won: false}).score, 0);
  assert.ok(rank() > starting);
  const won = recordResult(progress, MONDAY, "tinker", {won: true, cost: 0});
  assert.ok(rank() < 11);
  assert.equal(won.medal, "Silver");
  assert.equal(won.attempts, 2);
  assert.equal(won.cookies, 2);
  assert.deepEqual(recordResult(progress, MONDAY, "tinker", {won: true, cost: 0}), won);
  assert.deepEqual(dayTotals(progress.days[MONDAY]), {played: 1, won: 1, score: 890, cookies: 2});
  assert.equal(streak(progress, MONDAY, "tinker"), 1);
  const tue = offsetDay(MONDAY, 1);
  assert.equal(streak(progress, tue, "tinker"), 1);
  recordResult(progress, tue, "tinker", {won: true, cost: 0});
  assert.equal(streak(progress, tue, "tinker"), 2);
  assert.equal(streak(progress, offsetDay(tue, 2), "tinker"), 0);
  assert.equal(streak(progress, tue, "match"), 0);
  const leaders = leaderboard({...progress, avatar: "westley"}, MONDAY);
  assert.deepEqual(leaders, leaderboard({...progress, avatar: "westley"}, MONDAY));
  assert.deepEqual(leaders.filter(entry => entry.cast).map(entry => entry.name).sort(), ["Kitty", "Kit’n", "Mack", "Pooch", "Westley"].sort());
  assert.equal(leaders.filter(entry => !entry.cast && entry.id !== "you").length, 5);
  assert.equal(leaders.find(entry => entry.id === "you").image, AVATARS.find(entry => entry.id === "westley").image);
});

test("interactive logic rejects incomplete boards and invalid attempts never award rewards", () => {
  const date = SUNDAY;
  const rescue = dailyPuzzle(date, "rescue");
  const rescueRun = newRun("rescue", rescue);
  const first = rescue.hazards[0];
  rescueRun.tool = "flag";
  playCell("rescue", rescue, rescueRun, first);
  assert.ok(rescueRun.flagged.has(first));
  rescueRun.tool = "reveal";
  playCell("rescue", rescue, rescueRun, first);
  assert.equal(rescueRun.lives, 2);
  const flow = dailyPuzzle(date, "flow");
  assert.equal(checkRun("flow", flow, newRun("flow", flow)).won, false);
  const machine = dailyPuzzle(date, "tinker");
  assert.equal(checkRun("tinker", machine, newRun("tinker", machine)).won, false);
});
