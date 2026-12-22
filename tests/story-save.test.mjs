// The home story in the player's account (public/story-save.js): two devices merge, nothing is lost and no biscuit counts twice.
import assert from "node:assert/strict";
import test from "node:test";
import {hasStory, mergeRoad, mergeStory, readLink, sameMap, storyBalance} from "../public/story-save.js";

const MACK = ["bandana-cherry", "bandana-ocean"];
const wallet = (total, spent = 0, cleared = {}) => JSON.stringify({v: 1, total, spent, cleared, day: {date: "", repeat: 0, gift: 0}, imported: {}});
// A device that syncs the way cloud-save.js does: write the account, then keep the merged copy and the note.
const device = (id, data = {}) => ({data, link: JSON.stringify({device: id}), sync(cloud, keep = true) {
  cloud.text = mergeStory(this.data, cloud.text, readLink(this.link), keep).account;
  const r = mergeStory(this.data, cloud.text, readLink(this.link), keep); this.data = r.local; this.link = r.link; return this; },
  get w() { return JSON.parse(this.data["nt-treats"]); }, earn(n) { const w = this.w; w.total += n; this.data["nt-treats"] = JSON.stringify(w); }, spend(n) { const w = this.w; w.spent += n; this.data["nt-treats"] = JSON.stringify(w); }});

test("biscuits from two devices add up once, however often they sync", () => {
  const cloud = {text: ""}, a = device("daaaa", {"nt-treats": wallet(100, 20, {"flow:1": 1})}), b = device("dbbbb", {"nt-treats": wallet(50, 0, {"match:1": 1})});
  a.sync(cloud); b.sync(cloud); a.sync(cloud); a.sync(cloud); b.sync(cloud);
  for (const d of [a, b]) { assert.equal(d.w.total, 150); assert.equal(d.w.spent, 20); assert.deepEqual(Object.keys(d.w.cleared), ["flow:1", "match:1"]); }
  a.earn(10); b.earn(5); b.spend(30); b.sync(cloud); a.sync(cloud); b.sync(cloud);
  assert.equal(storyBalance(a.data["nt-treats"]), 115); assert.equal(storyBalance(b.data["nt-treats"]), 115);
});

test("a dropped connection after the account was written changes nothing", () => {
  const cloud = {text: ""}, a = device("daaaa", {"nt-treats": wallet(40)}), b = device("dbbbb", {"nt-treats": wallet(60)});
  a.sync(cloud);
  cloud.text = mergeStory(b.data, cloud.text, readLink(b.link)).account; // b never heard back
  b.earn(1); a.sync(cloud); b.sync(cloud); a.sync(cloud);
  assert.equal(a.w.total, 101); assert.equal(b.w.total, 101);
});

test("a settled account is not written again", () => {
  const cloud = {text: ""}, a = device("daaaa", {"nt-treats": wallet(40)}), b = device("dbbbb", {"nt-treats": wallet(60)});
  a.sync(cloud); b.sync(cloud); a.sync(cloud); const text = cloud.text; b.sync(cloud); a.sync(cloud); assert.equal(cloud.text, text);
});

test("somebody else's device can start from the account alone, or add only its own part", () => {
  const start = () => { const mine = {text: ""}, theirs = {text: ""}; device("dcccc", {"nt-treats": wallet(500)}).sync(mine); device("deeee", {"nt-treats": wallet(70)}).sync(theirs);
    const d = device("daaaa", {"nt-treats": wallet(30)}).sync(theirs); assert.equal(d.w.total, 100); return {mine, d}; };
  let {mine, d} = start(); d.sync(mine, false); assert.equal(d.w.total, 500); d.earn(5); d.sync(mine); assert.equal(d.w.total, 505);
  ({mine, d} = start()); d.sync(mine, true); assert.equal(d.w.total, 530, "the other account's 70 stay with it");
});

test("roads merge: every stop, the further spot, the higher feats, and favors paid once", () => {
  const r = (paid, at, feats, favor) => ({v: 2, paid: Object.fromEntries(paid.map(k => [k, 1])), at, feats, seen: {}, ...(favor ? {favor} : {})});
  const m = mergeRoad(r(["1", "1-flow"], "2-1", {"4-flow": 2}, {day: "2026-12-22", count: 1, done: 3, owed: 0}), r(["1", "2"], "10-1", {"4-flow": 1, "4-paws": 1}, {day: "2026-12-21", count: 2, done: 2, owed: 1}));
  assert.deepEqual(Object.keys(m.paid).sort(), ["1", "1-flow", "2"]); assert.equal(m.at, "10-1"); assert.deepEqual(m.feats, {"4-flow": 2, "4-paws": 1});
  assert.deepEqual(m.favor, {day: "2026-12-22", count: 1, done: 3, owed: 0}, "the device that did more has already been paid");
});

test("the closet keeps every piece, and the outfit changed last", () => {
  const closet = (owned, mack = "") => JSON.stringify({v: 1, owned: Object.fromEntries(owned.map(k => [k, 1])), wear: {mack, pooch: ""}});
  const [x, y] = MACK, cloud = {text: ""}, a = device("daaaa", {"nt-closet": closet([x], x)}), b = device("dbbbb", {"nt-closet": closet([y])});
  a.sync(cloud); b.sync(cloud); const c = d => JSON.parse(d.data["nt-closet"]);
  assert.deepEqual(Object.keys(c(b).owned).sort(), [x, y].sort()); assert.equal(c(b).wear.mack, x);
  b.data["nt-closet"] = closet([x, y], y); b.sync(cloud); a.sync(cloud); assert.equal(c(a).wear.mack, y);
});

test("damaged copies are read as empty, and an empty device has nothing to save", () => {
  for (const bad of ["", "nope", "[]", '{"by":{"daaaa":["x",-4],"!":[9,9]},"road":7}']) { const r = mergeStory({"nt-treats": wallet(9)}, bad, readLink('{"device":"daaaa"}')); assert.equal(storyBalance(r.local["nt-treats"]), 9); }
  assert.equal(hasStory({}), false); assert.equal(hasStory({"nt-treats": wallet(1)}), true);
  assert.equal(sameMap('{"v":2,"paid":{"1":1}}', '{"v":2,"paid":{"1":1},"seen":{"1a":1}}'), true); assert.equal(sameMap('{"v":2,"paid":{"1":1}}', "{}"), false);
});

test("a captain's hat put on or taken off on one device follows to the other", () => {
  const hat = on => JSON.stringify({v: 1, owned: {"hat-captain": 1}, wear: {mack: "", pooch: "", ...(on ? {"mack-hat": "hat-captain"} : {})}}), worn = d => JSON.parse(d.data["nt-closet"]).wear["mack-hat"];
  const cloud = {text: ""}, a = device("daaaa", {"nt-treats": wallet(1), "nt-closet": hat(true)}), b = device("dbbbb", {"nt-treats": wallet(1)});
  a.sync(cloud); b.sync(cloud); assert.equal(worn(b), "hat-captain");
  b.data["nt-closet"] = hat(false); b.sync(cloud); a.sync(cloud); assert.ok(!worn(a)); assert.ok(!worn(b));
});
