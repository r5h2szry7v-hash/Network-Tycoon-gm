// Treats payout rules (public/treats.js): first clears, capped repeat wins, Daily Pack bonuses, bad saves.
import test from "node:test";
import assert from "node:assert/strict";
import {payout, normalizeWallet, importOnce, IMPORT_CAP, FIRST_CLEAR, REPEAT_WIN, REPEAT_DAILY_CAP, PACK_SOLVE, PACK_GOLD, PACK_COMPLETE, STAR_BONUS, ATLAS_REGION, STARLIGHT_NIGHT, STARLIGHT_CHAPTER, TINKER_THANKS} from "../public/treats.js";

const win = (wallet, game, level, extra = {}) => payout(wallet, {event: "level_complete", game, params: {level, ...extra}, date: "2026-12-10", ...extra.opts});

test("a first clear pays FIRST_CLEAR once; the same level again pays the repeat rate", () => {
  let r = win(null, "flow", 3);
  assert.equal(r.amount, FIRST_CLEAR);
  r = win(r.wallet, "flow", 3);
  assert.equal(r.amount, REPEAT_WIN);
  assert.equal(r.wallet.total, FIRST_CLEAR + REPEAT_WIN);
  assert.equal(win(r.wallet, "paws", 3).amount, FIRST_CLEAR, "levels are counted per game");
});

test("repeat wins stop paying at the daily cap and start again the next day", () => {
  let w = win(null, "match", 1).wallet, paid = 0;
  for (let i = 0; i < 20; i++) { const r = win(w, "match", 1); paid += r.amount; w = r.wallet; }
  assert.equal(paid, REPEAT_DAILY_CAP);
  assert.equal(payout(w, {event: "level_complete", game: "match", params: {level: 1}, date: "2026-12-11"}).amount, REPEAT_WIN);
});

test("Daily Pack plays never mark a campaign level cleared; the pack pays its own bonuses", () => {
  const r = payout(null, {event: "level_complete", game: "flow", params: {level: 7}, date: "2026-12-10", daily: true});
  assert.equal(r.amount, REPEAT_WIN);
  assert.deepEqual(r.wallet.cleared, {});
  assert.equal(payout(null, {event: "daily_pack", game: "flow", params: {kind: "solve", how: "gold"}, date: "2026-12-10"}).amount, PACK_SOLVE + PACK_GOLD);
  assert.equal(payout(null, {event: "daily_pack", game: "flow", params: {kind: "complete"}, date: "2026-12-10"}).amount, PACK_COMPLETE);
  assert.equal(payout(null, {event: "daily_pack", game: "daily", params: {kind: "open"}, date: "2026-12-10"}).amount, 0);
});

test("a replay flagged by the game pays the repeat rate even on an unseen level", () => {
  assert.equal(win(null, "tangle", 9, {kind: "replay"}).amount, REPEAT_WIN);
});

test("a broken save becomes a clean wallet", () => {
  assert.deepEqual(normalizeWallet("junk"), {v: 1, total: 0, spent: 0, cleared: {}, day: {date: "", repeat: 0, gift: 0}, imported: {}});
  const w = normalizeWallet({total: -4, cleared: {"flow:1": 1, "bad key": 1, "paws:2": "yes"}, day: {date: "x"}});
  assert.equal(w.total, 0);
  assert.deepEqual(w.cleared, {"flow:1": 1});
});

test("Twinkle Tangle's banked treats come over once, capped", () => {
  const first = importOnce({total: 5}, "tangle", 40);
  assert.equal(first.amount, 40); assert.equal(first.wallet.total, 45);
  assert.equal(importOnce(first.wallet, "tangle", 40).amount, 0, "only once");
  assert.equal(importOnce(null, "tangle", 1e9).amount, IMPORT_CAP);
  assert.equal(importOnce(null, "tangle", "junk").amount, 0);
  assert.deepEqual(importOnce(null, "tangle", 0).wallet.imported, {tangle: 1}, "an empty Tangle save still counts as done");
});

test("a new best star grade pays STAR_BONUS for each new star, on top of the win", () => {
  let r = win(null, "starlight", 4, {newStars: 2});
  assert.equal(r.amount, FIRST_CLEAR + 2 * STAR_BONUS);
  r = win(r.wallet, "starlight", 4, {newStars: 1});
  assert.equal(r.amount, REPEAT_WIN + STAR_BONUS);
  assert.equal(win(r.wallet, "starlight", 4, {newStars: 99}).amount, REPEAT_WIN + 3 * STAR_BONUS, "never more than 3 stars");
  assert.equal(win(null, "starlight", 5, {newStars: "x"}).amount, FIRST_CLEAR);
});

test("a finished Sky Atlas region pays ATLAS_REGION; other goals from Starlight pay nothing", () => {
  const goal = g => payout(null, {event: "goal_reached", game: "starlight", params: {goal: g}, date: "2026-12-11"}).amount;
  assert.equal(goal("atlas-1"), ATLAS_REGION);
  assert.equal(goal("atlas-6"), ATLAS_REGION);
  assert.equal(goal("atlas-x"), 0);
  assert.equal(goal(undefined), 0);
});

test("a Starlight chapter finale pays STARLIGHT_CHAPTER once per chapter", () => {
  const goal = (w, g) => payout(w, {event: "goal_reached", game: "starlight", params: {goal: g}, date: "2026-12-19"});
  let r = goal(null, "chapter-2"); assert.equal(r.amount, STARLIGHT_CHAPTER); assert.equal(r.wallet.cleared["starlightch:2"], 1);
  assert.equal(goal(r.wallet, "chapter-2").amount, 0, "paid once");
  assert.equal(goal(r.wallet, "chapter-3").amount, STARLIGHT_CHAPTER);
  assert.equal(goal(null, "chapter-0").amount, 0); assert.equal(goal(null, "chapter-x").amount, 0);
  assert.equal(normalizeWallet(r.wallet).cleared["starlightch:2"], 1, "the paid mark survives a reload");
});

test("a Wild Sky night pays STARLIGHT_NIGHT once a day", () => {
  const night = (w, date) => payout(w, {event: "goal_reached", game: "starlight", params: {goal: "wild-night", streak: 2}, date});
  let r = night(null, "2026-12-19"); assert.equal(r.amount, STARLIGHT_NIGHT);
  assert.equal(night(normalizeWallet(r.wallet), "2026-12-19").amount, 0, "once a day, even after a reload");
  assert.equal(night(r.wallet, "2026-12-20").amount, STARLIGHT_NIGHT, "again the next day");
});

test("the Daily Pack shows the biscuits a solve really pays", async () => {
  const daily = await import("../public/daily/progress.mjs");
  assert.equal(daily.PACK_SOLVE, PACK_SOLVE);
  assert.equal(daily.PACK_GOLD, PACK_GOLD);
});

test("helpers cost biscuits: spend takes them only when the balance covers the price", async () => {
  const {spend, balance} = await import("../public/treats.js");
  const w = normalizeWallet({total: 12, spent: 0});
  const short = spend(w, 13);
  assert.equal(short.ok, false);
  assert.equal(balance(short.wallet), 12);
  const ok = spend(w, 5);
  assert.equal(ok.ok, true);
  assert.equal(balance(ok.wallet), 7);
});

test("old game coins come over to biscuits once, at each game's rate, capped", async () => {
  const {importLegacy, LEGACY_CAP} = await import("../public/treats.js");
  const saves = {greatFlowExpedition: {coins: 4999}, pawprintPursuit: {biscuits: 41}, tinkerFactory: {bolts: 99999}};
  const first = importLegacy(normalizeWallet({total: 5}), saves);
  assert.equal(first.amount, 99 + 20 + LEGACY_CAP);
  assert.equal(first.wallet.total, 5 + 99 + 20 + LEGACY_CAP);
  assert.equal(importLegacy(first.wallet, saves).amount, 0, "never twice");
  assert.equal(importLegacy(normalizeWallet(null), {}).amount, 0, "a new player gets nothing extra");
});

test("road finds add biscuits, but never more than GIFT_DAILY_CAP a day", async () => {
  const {gift, GIFT_DAILY_CAP} = await import("../public/treats.js");
  let w = normalizeWallet(null), got = 0;
  for (let i = 0; i < GIFT_DAILY_CAP + 5; i++) { const r = gift(w, 1, "2026-12-14"); w = r.wallet; got += r.amount; }
  assert.equal(got, GIFT_DAILY_CAP);
  assert.equal(gift(w, 1, "2026-12-15").amount, 1, "a new day starts again");
  assert.equal(normalizeWallet(JSON.parse(JSON.stringify(w))).day.gift, GIFT_DAILY_CAP, "the count survives a save");
});

// Game ids with a digit (Network Tycoon 2 is "tycoon2") once failed the letters-only check, so their first clears paid
// the repeat rate and never counted toward the home road's stops.
test("a game id with a digit (tycoon2) earns first clears and counts them", () => {
  const {amount, wallet} = payout(normalizeWallet(null), {event: "level_complete", game: "tycoon2", params: {level: 1}, date: "2026-12-17"});
  assert.equal(amount, FIRST_CLEAR);
  assert.equal(wallet.cleared["tycoon2:1"], 1);
});

// The wallet is normalized on every read: clears from /tycoon2/ and /tinker2/ used to be dropped there, so the road never counted them.
test("clears from a game id with a digit survive a reload", () => {
  const w = normalizeWallet(JSON.parse(JSON.stringify({total: 20, cleared: {"tinker2:1": 1, "tycoon2:3": 1, "2bad:1": 1}})));
  assert.deepEqual(w.cleared, {"tinker2:1": 1, "tycoon2:3": 1});
});

test("old Tinker players get the thank-you gift once", () => {
  const first = importOnce({total: 5}, "tinkerthanks", TINKER_THANKS);
  assert.equal(first.amount, 50); assert.equal(first.wallet.total, 55);
  assert.equal(importOnce(first.wallet, "tinkerthanks", TINKER_THANKS).amount, 0);
});

test("Starlight's one-time thank-you goes to players who traced shapes in the old game", async () => {
  const {tracedStarlight, STARLIGHT_THANKS} = await import("../public/treats.js");
  assert.equal(STARLIGHT_THANKS, 50);
  assert.equal(tracedStarlight({level: 4, highestLevel: 9}), true);
  assert.equal(tracedStarlight({stars: {2: 3}}), true);
  for (const none of [null, {}, {level: 1, highestLevel: 1}, {sky: {best: {tent: 3}}}, "x"]) assert.equal(tracedStarlight(none), false);
});

test("Critter Rescue: clearing every trail of a world pays 30 biscuits once", () => {
  const goal = (w, g) => payout(w, {event: "goal_reached", game: "rescue", params: {goal: g}, date: "2026-12-22"});
  const one = goal(null, "world-1");
  assert.equal(one.amount, 30);
  assert.equal(goal(one.wallet, "world-1").amount, 0);
  assert.equal(goal(one.wallet, "world-2").amount, 30);
  assert.equal(goal(null, "world-9").amount, 0);
});

test("Network Tycoon 2: a wish pays 5 once, a whole town 30 once and five daily towns in a week 15 once, all in the win's own total", () => {
  const win = (w, params) => payout(w, {event: "level_complete", game: "tycoon2", params, date: "2026-12-23"});
  const a = win(null, {level: 8, wish: 1, town: 1}); assert.equal(a.amount, 10 + 5 + 30);
  assert.equal(win(a.wallet, {level: 8, wish: 1, town: 1}).amount, 3, "again: only a repeat win");
  const b = win(a.wallet, {level: 1002, wish: 0, town: 0, week: 1}); assert.equal(b.amount, 10 + 15); assert.equal(win(b.wallet, {level: 1003, week: 1}).amount, 10);
  assert.equal(payout(null, {event: "level_complete", game: "flow", params: {level: 1, wish: 1, town: 1, week: 1}, date: "2026-12-23"}).amount, 10, "other games are unchanged");
});
