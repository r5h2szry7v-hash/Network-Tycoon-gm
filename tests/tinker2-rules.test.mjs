// Tinker Factory rebuild prototype: the machine (public/tinker2/rules.js) and workshop 1 (public/tinker2/levels.js,
// built by tools/tinker2/build-levels.mjs). Every level wins with its stored answer (bolt included), nothing wins with no
// parts, par is the true fewest parts, most placements fail, and a run gives the same result each time.
//   node --test tests/tinker2-rules.test.mjs
import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const req = createRequire(import.meta.url), T = req("../public/tinker2/rules.js"), LEVELS = req("../public/tinker2/levels.js");

test("each workshop has 8 levels with unique ids", () => {
  const rooms = {}; for (const L of LEVELS) rooms[L.room || 1] = (rooms[L.room || 1] || 0) + 1;
  for (const n of Object.values(rooms)) assert.equal(n, 8);
  assert.equal(new Set(LEVELS.map(L => L.id)).size, LEVELS.length);
});

for (const L of LEVELS) test(`level ${L.id} ${L.name}: answer wins with the bolt, empty fails, par is the fewest`, () => {
  const r = T.run(L, L.answer);
  assert.ok(r.win, "stored answer wins");
  assert.ok(r.parts >= L.par);
  assert.equal(T.stars(L, {...r, tries: 1}), 3, "the answer on the first try earns all three stars");
  assert.equal(T.run(L, []).win, false, "no parts never wins");
  const s = T.solve(L);
  assert.equal(s.par, L.par);
  assert.ok(s.wins.length / s.total <= .5, `at most half the placements win (${s.wins.length}/${s.total})`);
});

test("the same placement gives the same run every time", () => {
  const L = LEVELS[LEVELS.length - 1], a = T.run(L, L.answer), b = T.run(L, L.answer);
  assert.deepEqual(a, b);
});

test("stars: a win without the bolt, or after more than 3 tries, loses a star each", () => {
  const L = LEVELS.find(v => v.bolt);
  assert.equal(T.stars(L, {win: true, bolt: true, tries: 3}), 3);
  assert.equal(T.stars(L, {win: true, bolt: false, tries: 1}), 2);
  assert.equal(T.stars(L, {win: true, bolt: true, tries: 4}), 2);
  assert.equal(T.stars(L, {win: true, bolt: false, tries: 9}), 1);
  assert.equal(T.stars(L, {win: false, bolt: true, tries: 1}), 0);
});

test("later levels hide the bolt off the easy path: some winning placements miss it", () => {
  const misses = LEVELS.filter(L => L.bolt && T.solve(L).wins.some(w => !w.bolt));
  assert.ok(misses.length >= 2, misses.map(L => L.id).join(","));
});

// The Daily Pack machine: every day of the week picks a level from its own pool, adds one spare part the level doesn't
// need, and the stored answer still wins with the spare in the hand.
test("the Daily machine climbs Monday to Sunday, adds one spare part and still wins", () => {
  for (let tier = 0; tier < 7; tier++) for (const r of [0, .3, .62, .99]) {
    const L = T.daily(LEVELS, tier, r, 1 - r), from = LEVELS.find(v => v.id === L.from);
    assert.ok(T.DAILY_POOLS[tier].includes(L.from), `tier ${tier} picks from its pool`);
    assert.ok(L.spare && !from.hand[L.spare] && L.hand[L.spare] === 1, "one new spare part");
    assert.ok(T.run(L, L.answer).win, `${L.from} still wins`);
  }
  assert.deepEqual(T.daily(LEVELS, 3, .5, .5), T.daily(LEVELS, 3, .5, .5), "the same day gives the same machine");
  for (const ids of T.DAILY_POOLS) for (const id of ids) assert.ok(LEVELS.some(v => v.id === id), id);
});

// Pooch's bowl rocks like a real one (Dec 2026): a ball that knocks its corner tips it and it rocks back and forth, softer
// each time, until it is flat again, also when the run is a miss. A ball dropped straight in does not tip it.
const drop = x => ({start: {x: 300 + x, y: 500, vx: 0}, goal: {x: 300, y: 800}, slots: [], hand: {}});
const leans = L => { const m = T.machine(L, []), a = []; while (!m.st.done) { m.step(); a.push(m.st.world.bowl.a); } for (let i = 0; i < 1200; i++) { m.settle(); a.push(m.st.world.bowl.a); } return {st: m.st, a}; };
test("the bowl rocks back and forth when a missing ball knocks its corner, then stands flat", () => {
  for (const s of [-1, 1]) {
    const {st, a} = leans(drop(54 * s)), first = a.find(v => v), peak = (sign, from = 0) => Math.max(0, ...a.slice(from).map(v => v * sign));
    assert.equal(st.win, false, "a knock on the outside of the rim is a miss");
    assert.equal(Math.sign(first), s, "it tips toward the side that was hit");
    assert.ok(peak(s) > .08, `it tips enough to see (${peak(s)})`);
    assert.ok(peak(-s) > .03 && peak(-s) < peak(s), "it rocks back the other way, softer");
    assert.equal(a[a.length - 1], 0, "it ends flat");
  }
});
test("a ball dropped straight into the bowl wins, stays inside it and does not tip it", () => {
  const {st, a} = leans(drop(0)); assert.ok(st.win); assert.ok(a.every(v => v === 0));
  assert.ok(Math.abs(st.caught.x - 300) < 34 && st.caught.y > 795 && st.caught.y < 810, `it rests in the bowl (${st.caught.y})`);
});

// A lid is pushed open by its gear's teeth (Dec 2026): the gear touches the bar, the bar moves exactly as far as the
// gear's rim turns, and it ends clear of the bowl. No other gear may touch the bar: it would turn the wrong way.
const touches = (q, L, g) => Math.abs(q.y + T.GR - (g.a[1] - 6)) < 6 && [0, 1].some(k => { const xs = [g.a[0], g.b[0]].map(x => x + g.dir * T.GS * k); return q.x > xs[0] - 1 && q.x < xs[1] + 1; });
test("every lid has a gear in its teeth that pushes it clear of the bowl, tooth by tooth", () => {
  const lids = LEVELS.filter(L => L.gates); assert.ok(lids.length >= 7);
  for (const L of lids) { const g = L.gates[0], out = L.gears.find(q => q.opens === g.id); assert.ok(out && touches(out, L, g), `${L.id}: the lid's gear touches the lid`);
    for (const [x, y] of [...L.slots, ...L.gears.filter(q => q !== out).map(q => [q.x, q.y])]) assert.ok(!(y + T.GR + 4 > g.a[1] - 14 && y < g.a[1] && x > Math.min(g.a[0], g.a[0] + g.dir * T.GS) - 40 && x < Math.max(g.b[0], g.b[0] + g.dir * T.GS) + 40), `${L.id}: nothing else sits on the lid`);
    const m = T.machine(L, L.answer), q = m.st.world.gates[0], gear = m.st.world.gears.find(o => o.opens); let before = null;
    while (!m.st.done) { m.step(); if (q.open && q.k > 0 && q.k < T.GK) { assert.ok(Math.abs(Math.abs(q.s.ax - g.a[0]) - gear.turn) < 3, `${L.id}: rim and lid move together`); before = q.s.ax; } }
    assert.ok(before !== null && q.k === T.GK, `${L.id}: it slides, then stands open`); assert.equal(gear.spin, -g.dir, `${L.id}: the gear turns the way the lid goes`);
    assert.ok(g.dir > 0 ? q.s.ax > L.goal.x + 44 : q.s.bx < L.goal.x - 44, `${L.id}: the bowl is clear`); }
});
test("a gear that runs a belt turns the way the belt runs", () => {
  for (const L of LEVELS.filter(v => v.belts)) { const m = T.machine(L, L.answer); while (!m.st.done) m.step(); assert.equal(m.st.world.gears.find(q => q.powers && q.powers !== q.id).spin, L.belts[0].dir, L.id); }
});
