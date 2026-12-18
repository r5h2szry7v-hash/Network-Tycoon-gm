// Mack and Pooch's town (public/town.js): how lit each building is, from this device's visits and cleared levels.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {townProgress} from "../public/town.js";

const store = data => ({getItem: key => key in data ? data[key] : null});
const cleared = (game, n) => Object.fromEntries([...Array(n).keys()].map(i => [game + ":" + (i + 1), 1]));

test("an unplayed game is dark and a first visit turns its porch lamp on", () => {
  const tiers = townProgress(store({"nt-visits-paws": JSON.stringify({first: 100, last: 100})}));
  assert.equal(tiers.flow, 0);
  assert.equal(tiers.paws, 1);
});

test("cleared levels and return days light the windows, then the festival lights", () => {
  const tiers = townProgress(store({
    "nt-treats": JSON.stringify({total: 0, cleared: {...cleared("flow", 3), ...cleared("match", 10)}}),
    "nt-visits-rescue": JSON.stringify({first: 100, last: 102}),
    "nt-visits-tinker": JSON.stringify({first: 100, last: 107})
  }));
  assert.deepEqual([tiers.flow, tiers.match, tiers.rescue, tiers.tinker], [2, 3, 2, 3]);
});

test("players from before visit tracking still count through each game's own save", () => {
  assert.equal(townProgress(store({greatFlowExpedition: "{}"})).flow, 1);
});

test("a broken save never stops the town from drawing", () => {
  assert.equal(townProgress(store({"nt-treats": "{oops", "nt-visits-flow": "nope"})).flow, 0);
});

// Explore the City was retired on Dec 10 2026, and the original Network Tycoon on Dec 17 2026: old links to either go
// to Network Tycoon 2. The original's code stays in the repo and the build, but its files are not uploaded.
test("retired pages redirect to Network Tycoon 2, and the original Network Tycoon is not uploaded", () => {
  const hosting = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url))).hosting;
  for (const source of ["/rebuild", "/rebuild/**", "/tycoon", "/tycoon/**"]) assert.ok(hosting.redirects.some(r => r.source === source && r.destination === "/tycoon2/"), source);
  for (const path of ["tycoon/**", "images/tycoon/**", "images/key-art/tycoon.webp", "og/tycoon.jpg"]) assert.ok(hosting.ignore.includes(path), path);
  // The original Tinker Factory went the same way (Dec 2026): the rebuilt game at /tinker2/ replaces it, Daily Pack included.
  for (const source of ["/tinker", "/tinker/**"]) assert.ok(hosting.redirects.some(r => r.source === source && r.destination === "/tinker2/"), source);
  assert.ok(hosting.ignore.includes("tinker/**"));
});

// Network Tycoon 2 is the town's tower, where every network line meets; its cleared levels light it like any game.
test("Network Tycoon 2's cleared levels light the tower", () => {
  const tiers = townProgress(store({"nt-treats": JSON.stringify({total: 0, cleared: cleared("tycoon2", 3)})}));
  assert.equal(tiers.tycoon2, 2); assert.equal(tiers.tycoon, undefined);
});
