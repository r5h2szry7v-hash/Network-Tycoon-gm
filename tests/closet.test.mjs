// Mack and Pooch's closet rules (public/closet.js): buying with Treats, wearing, and repairing bad saves.
import test from "node:test";
import assert from "node:assert/strict";
import {ITEMS, ANCHORS, normalizeCloset, buy, wear, placement, gift, priceOf, shelf, slotOf} from "../public/closet.js";
import {balance, spend, normalizeWallet} from "../public/treats.js";
import {existsSync} from "node:fs";

const cherry = ITEMS.find(i => i.id === "bandana-cherry");

test("buying takes the price from the balance, keeps the total and puts the piece on", () => {
  const r = buy(null, {total: 100}, cherry.id, "mack");
  assert.equal(r.ok, true);
  assert.equal(r.wallet.total, 100);
  assert.equal(balance(r.wallet), 100 - cherry.price);
  assert.deepEqual(r.closet.owned, {[cherry.id]: 1});
  assert.equal(r.closet.wear.mack, cherry.id);
  assert.equal(r.closet.wear.pooch, "");
});

test("a short balance or a piece already owned is refused and spends nothing", () => {
  const short = buy(null, {total: 20}, cherry.id, "mack");
  assert.equal(short.ok, false); assert.equal(short.reason, "short"); assert.equal(short.need, cherry.price - 20);
  assert.equal(short.wallet.spent, 0);
  const again = buy({owned: {[cherry.id]: 1}}, {total: 500}, cherry.id, "pooch");
  assert.equal(again.reason, "owned");
  assert.equal(buy(null, {total: 500}, "hat-huge", "mack").reason, "unknown");
});

test("spend never goes past what was earned", () => {
  assert.equal(spend({total: 50, spent: 40}, 20).ok, false);
  assert.equal(normalizeWallet({total: 10, spent: 99}).spent, 10);
});

test("both pups can wear one owned piece; tapping it again takes it off", () => {
  let c = normalizeCloset({owned: {[cherry.id]: 1}});
  c = wear(c, "pooch", cherry.id); c = wear(c, "mack", cherry.id);
  assert.deepEqual(c.wear, {mack: cherry.id, pooch: cherry.id});
  assert.equal(wear(c, "mack", cherry.id).wear.mack, "");
  assert.equal(wear(c, "mack", "medal-star").wear.mack, "", "a piece not owned can't be worn");
});

test("a broken save becomes a clean closet", () => {
  assert.deepEqual(normalizeCloset("junk"), {v: 1, owned: {}, wear: {mack: "", pooch: ""}});
  assert.deepEqual(normalizeCloset({owned: {nope: 1, [cherry.id]: "yes"}, wear: {mack: cherry.id}}).wear.mack, "");
});

test("every piece has its picture and every pose a neck spot inside the picture", () => {
  for (const item of ITEMS) assert.ok(existsSync(new URL("../public/images/closet/" + item.id + ".webp", import.meta.url)), item.id);
  for (const pose of Object.keys(ANCHORS)) {
    const p = placement(pose);
    assert.ok(p.left > -5 && p.left + p.width < 105 && p.top > 0 && p.top + p.height < 100, pose);
  }
});

test("a prize piece is owned for free and worn by nobody; unknown pieces are ignored", () => {
  const c = gift(null, "bandana-starry");
  assert.deepEqual(c.owned, {"bandana-starry": 1});
  assert.deepEqual(c.wear, {mack: "", pooch: ""});
  assert.deepEqual(gift(c, "no-such-piece").owned, {"bandana-starry": 1});
});

test("a holiday piece is free in its month, kept after it, and costs its price other months", () => {
  const dec = new Date(2026, 11, 15), jun = new Date(2026, 5, 15), jingle = ITEMS.find(i => i.id === "collar-jingle");
  assert.equal(jingle.month, 12);
  const r = buy(null, {total: 0}, jingle.id, "pooch", dec);
  assert.equal(r.ok, true); assert.equal(r.free, true); assert.equal(r.wallet.spent, 0);
  assert.equal(r.closet.wear.pooch, jingle.id);
  assert.equal(buy(r.closet, {total: 0}, jingle.id, "mack", jun).reason, "owned", "kept after December");
  assert.equal(buy(null, {total: 50}, jingle.id, "mack", jun).reason, "short");
  const paid = buy(null, {total: 500}, jingle.id, "mack", jun);
  assert.equal(paid.free, false); assert.equal(balance(paid.wallet), 500 - jingle.price);
  assert.equal(priceOf(cherry, dec), cherry.price, "everyday pieces are never free");
  assert.equal(shelf(dec)[0].id, jingle.id, "this month's free piece comes first");
  assert.equal(shelf(jun).length, ITEMS.length);
  assert.equal(new Set(ITEMS.filter(i => i.month).map(i => i.month)).size, ITEMS.filter(i => i.month).length, "one holiday piece per month");
});

test("a story prize can't be bought at any price, only given", () => {
  for (const item of ITEMS.filter(i => i.prize)) {
    const r = buy(null, {total: 9999}, item.id, "mack");
    assert.equal(r.ok, false); assert.equal(r.reason, "prize"); assert.deepEqual(r.closet.owned, {});
    assert.equal(wear(gift(null, item.id), item.pup, item.id).wear[slotOf(item.pup, item)], item.id);
  }
  assert.equal(ITEMS.filter(i => i.prize).length, 6);
});

test("a hat and a neck piece are worn together, and each comes off alone", () => {
  let c = gift(gift(null, "hat-captain"), "bandana-starry"); c = wear(wear(c, "mack", "hat-captain"), "mack", "bandana-starry");
  assert.deepEqual(c.wear, {mack: "bandana-starry", pooch: "", "mack-hat": "hat-captain"});
  assert.deepEqual(wear(c, "mack", "bandana-starry").wear, {mack: "", pooch: "", "mack-hat": "hat-captain"});
  assert.deepEqual(wear(c, "mack", "hat-captain").wear, {mack: "bandana-starry", pooch: ""});
  assert.deepEqual(normalizeCloset({v: 1, owned: c.owned, wear: {mack: "hat-captain", "mack-hat": "bandana-starry"}}).wear, {mack: "", pooch: ""}, "a hat stays off the neck, a bandana off the head");
  for (const pose of Object.keys(ANCHORS)) assert.ok(placement(pose, true), pose);
  for (const pose of Object.keys(ANCHORS)) { const cap = placement(pose, true), bobble = placement(pose, true, true); assert.ok(bobble.height > cap.height && bobble.top < cap.top, pose); assert.ok(Math.abs((bobble.top + bobble.height * bobble.originY / 100) - (cap.top + cap.height * cap.originY / 100)) < .01, pose + ": the brim rests where a cap's band does"); }
});
