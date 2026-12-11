// Mack and Pooch's closet rules (public/closet.js): buying with Treats, wearing, and repairing bad saves.
import test from "node:test";
import assert from "node:assert/strict";
import {ITEMS, ANCHORS, normalizeCloset, buy, wear, placement, gift} from "../public/closet.js";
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
