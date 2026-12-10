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

// Explore the City was retired on Dec 10 2026: old links go to Network Tycoon.
test("the retired Explore the City page redirects to Network Tycoon", () => {
  const redirects = JSON.parse(readFileSync(new URL("../firebase.json", import.meta.url))).hosting.redirects;
  for (const source of ["/rebuild", "/rebuild/**"]) assert.ok(redirects.some(r => r.source === source && r.destination === "/tycoon/" && r.type === 301), source);
});
