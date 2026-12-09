// Network Tycoon regions: in Story mode a new region (Seaside) waits until 6 neighborhoods are online and last month
// earned more than it cost, so a brand-new town with 0 customers can't spend its savings on an empty region.
import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../tycoon-src/modules/game/engine.js";

const story = () => G.createGame("casual", "Cedar Bay", 4242, "Beacon Broadband", "⚡", "chapters");
const online = (s, n) => { s.districts.slice(0, n).forEach(d => { d.status = "active"; d.technology = "wireless"; d.capacity = 400; d.subscribers = 150; }); };
const lastMonth = (s, flow) => s.history.push({month: s.month, closingCash: s.cash, events: [], operatingCashFlow: flow, revenue: Math.max(0, flow)});

test("Tycoon Story: a new town with 0 customers is never offered Seaside", () => {
  let s = story();
  for (let i = 0; i < 12; i++) { s = G.advanceMonth(s); assert.equal(G.regionReady(s), null, `month ${s.month}`); }
  assert.equal(G.regionEarned(s), false);
  assert.throws(() => G.openRegion(s), /No new region/);
});

test("Tycoon Story: Seaside opens with 6 neighborhoods online and a good month", () => {
  const s = story();
  online(s, 5); lastMonth(s, 5000); assert.equal(G.regionReady(s), null, "5 online is not enough");
  online(s, 6); lastMonth(s, -2000); assert.equal(G.regionReady(s), null, "a losing month waits");
  lastMonth(s, 5000); assert.equal(G.regionReady(s)?.id, "seaside");
});

test("Tycoon free build keeps its own rule: 12 neighborhoods for the first region", () => {
  const s = G.createGame("balanced", "Cedar Bay", 4242, "Beacon Broadband", "⚡", "classic");
  online(s, 6); lastMonth(s, 5000); assert.equal(G.regionReady(s), null);
  online(s, 12); assert.equal(G.regionReady(s)?.id, "seaside");
});
