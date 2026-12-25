#!/usr/bin/env node
// Great Flow's two ideas after level 250 (Dec 2026), written into FLOW_500_LEVELS in public/flow/game.mjs:
//   level ends in 2 or 7: turning wheels ("w", the top-left pipe of each wheel's four; "k", how far each starts off)
//   level ends in 4 or 9: numbered pots ("o", the pots in order)
//   level ends in 0 or 5: a breather, with no valves, gates or leaks and only a few spare pipes (not level 500)
// "m" is the board's spare pipes, one letter a cell.
// Run it once on a table without the ideas: node tools/flow/gen-ideas.mjs
// Difficulty, for any copy of the file:     node tools/flow/gen-ideas.mjs --measure [file]
import fs from "node:fs";
const FILE = new URL("../../public/flow/game.mjs", import.meta.url).pathname, HEAD = "const FLOW_500_LEVELS=[", COLS = 7;
const measuring = process.argv.includes("--measure"), file = measuring ? process.argv[process.argv.indexOf("--measure") + 1] || FILE : FILE;
const source = fs.readFileSync(file, "utf8"), from = source.indexOf(HEAD) + HEAD.length, to = source.indexOf("\n];", from);
const levels = (0, eval)("[" + source.slice(from, to) + "]");
// A small seeded random, so a level always comes out the same.
let seed = 1;
const random = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const pick = list => list[Math.floor(random() * list.length)], shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const rowsOf = d => d.c >= 10 ? 8 : 7;
function near(cell, rows) { const x = cell % COLS, y = Math.floor(cell / COLS), out = []; if (y) out.push(cell - COLS); if (x < COLS - 1) out.push(cell + 1); if (y < rows - 1) out.push(cell + COLS); if (x) out.push(cell - 1); return out }
const straightAt = (route, i) => route[i] - route[i - 1] === route[i + 1] - route[i];
// A walk of exactly `length` cells that never touches itself twice.
function walk(length, rows) {
  for (;;) {
    const path = [Math.floor(random() * rows * COLS)], used = new Set(path);
    while (path.length < length) { const next = near(path.at(-1), rows).filter(cell => !used.has(cell)); if (!next.length) break; const cell = pick(next); path.push(cell); used.add(cell) }
    if (path.length === length) return path;
  }
}
// Every way water could run from a source to a goal, if each pipe may be turned freely.
function waysThrough(start, port, goal, goalFrom, kinds, rows, limit = 4000) {
  const found = [], path = [start], used = new Set(path);
  const step = (at, before) => {
    if (found.length >= limit) return;
    const kind = kinds[at];
    for (const next of near(at, rows)) {
      if (used.has(next)) continue;
      if (at !== start) { const ahead = next - at === at - before; if (kind === "elbow" ? ahead : kind !== "splitter" && !ahead) continue } else if (next !== port) continue;
      if (next === goal) { if (at === goalFrom) found.push([...path, next]); continue }
      if (!kinds[next]) continue;
      path.push(next); used.add(next); step(next, at); path.pop(); used.delete(next);
    }
  };
  step(start, null);
  return found;
}
const inOrder = (path, pots) => { let at = -1; return pots.every(pot => { const i = path.indexOf(pot); const ok = i > at; at = i; return ok }) };
// The spare pipes of a pots level as one letter a cell: 0 to 3 a turned elbow, 4 and 5 a straight, a dot for none.
const letter = tile => tile ? tile[0] === "elbow" ? String(tile[1]) : String(4 + tile[1] % 2) : ".";
function potsLevel(d, nth) {
  const rows = rowsOf(d), count = nth < 8 ? 2 : 3, best = { score: -99 };
  for (let tries = 0; tries < 700; tries++) {
    const length = rows === 7 ? 12 + Math.floor(random() * 3) + (nth > 12 ? 1 : 0) : 14 + Math.floor(random() * 4), route = walk(length, rows), kinds = {}, spare = {};
    for (let i = 1; i < length - 1; i++) kinds[route[i]] = straightAt(route, i) ? "straight" : "elbow";
    for (let cell = 0; cell < rows * COLS; cell++) if (!route.includes(cell) && random() < .9) spare[cell] = [random() < .74 ? "elbow" : "straight", Math.floor(random() * 4)], kinds[cell] = spare[cell][0];
    const ways = waysThrough(route[0], route[1], route.at(-1), route.at(-2), kinds, rows, 400);
    if (ways.length < 5 || ways.length >= 400) continue;
    for (let k = 0; k < 6; k++) {
      const spots = shuffle(route.slice(2, -2).map((_, i) => i + 2)).slice(0, count).sort((a, b) => a - b);
      if (spots.some((at, i) => i && at - spots[i - 1] < 3)) continue;
      const pots = spots.map(i => route[i]), right = ways.filter(way => inOrder(way, pots)), shorter = ways.filter(way => way.length < length && !inOrder(way, pots)).length, mixedUp = ways.filter(way => pots.every(pot => way.includes(pot)) && !inOrder(way, pots)).length;
      const score = Math.min(shorter, 12) * 2 + Math.min(ways.length, 40) / 4 + mixedUp * 3 - right.length * 5;
      if (score > best.score) Object.assign(best, { score, route, pots, spare, rows });
    }
  }
  return { c: d.c, f: "single", r: [best.route], o: best.pots, m: Array.from({ length: best.rows * COLS }, (_, cell) => letter(best.spare[cell])).join("") };
}
function wheelsLevel(d, nth) {
  const rows = rowsOf(d), ends = new Set(d.r.flatMap(route => [route[0], route.at(-1)])), fixed = new Set([...(d.b || []), ...(d.g || [])]), onRoute = new Set(d.r.flatMap(route => route.slice(1, -1)));
  const uses = {}; d.r.forEach(route => route.slice(1, -1).forEach((cell, i) => { (uses[cell] ??= new Set()).add(route[i] - cell).add(route[i + 2] - cell) })); for (const cell in uses) if (uses[cell].size > 3) fixed.add(Number(cell));
  const cells = top => [top, top + 1, top + COLS, top + COLS + 1], tops = [];
  for (let top = 0; top < (rows - 1) * COLS; top++) if (top % COLS < COLS - 1 && cells(top).every(cell => !ends.has(cell) && !fixed.has(cell)) && cells(top).filter(cell => onRoute.has(cell)).length >= 2) tops.push(top);
  const want = nth < 2 ? 1 : nth < 14 ? 2 : nth < 40 ? 3 : 4;
  let best = null;
  for (let tries = 0; tries < 400; tries++) {
    const w = []; for (const top of shuffle(tops)) { if (w.length === want) break; const mine = cells(top); if (w.some(other => cells(other).filter(cell => mine.includes(cell)).length > 1 && nth < 14)) continue; w.push(top) }
    const seen = {}; w.forEach(top => cells(top).forEach(cell => { seen[cell] = (seen[cell] || 0) + 1 }));
    const shared = Object.keys(seen).filter(cell => seen[cell] > 1 && onRoute.has(Number(cell))).length, covered = Object.keys(seen).filter(cell => onRoute.has(Number(cell))).length, score = w.length * 100 + (nth < 2 ? 0 : Math.min(shared, want) * 12) + covered;
    if (!best || score > best.score) best = { score, w, seen };
  }
  if (!best?.w.length) return null;
  const k = best.w.map(() => 1 + Math.floor(random() * 3)), have = new Set([...onRoute, ...(d.d || []).map(tile => tile[0])]), extra = Object.keys(best.seen).map(Number).filter(cell => !have.has(cell)).map(cell => [cell, random() < .5 ? "elbow" : "straight", Math.floor(random() * 4)]);
  return { ...d, d: [...(d.d || []).filter(tile => tile[1] !== "gate" || !best.seen[tile[0]]), ...extra, ...(d.d || []).filter(tile => tile[1] === "gate" && best.seen[tile[0]]).map(tile => [tile[0], "straight", tile[2]])], w: best.w, k };
}
function breather(d) {
  const rest = Object.fromEntries(Object.entries(d).filter(([key]) => !["v", "g", "l"].includes(key))), rows = rowsOf(d);
  if (d.f === "single") { const r = [walk(9 + Math.floor(random() * 3), rows)], free = shuffle([...Array(rows * COLS).keys()].filter(cell => !r[0].includes(cell))); return { ...rest, r, d: free.slice(0, 3).map(cell => [cell, random() < .5 ? "elbow" : "straight", Math.floor(random() * 4)]) } }
  return { ...rest, d: (d.d || []).filter(tile => ["elbow", "straight"].includes(tile[1])).slice(0, 3) };
}
// The table keeps every plain spare pipe in "m", which is a third of the size; a spare gate or valve stays in "d".
function pack(d) {
  if (d.m || !d.d) return d;
  const m = Array(rowsOf(d) * COLS).fill("."), other = [];
  for (const tile of d.d) if (tile[1] === "elbow" || tile[1] === "straight") { if (m[tile[0]] === ".") m[tile[0]] = letter([tile[1], tile[2]]) } else other.push(tile);
  const packed = { ...d, m: m.join("") }; if (other.length) packed.d = other; else delete packed.d;
  return packed;
}
if (measuring) {
  // What a player faces: pipes in play, spare pipes, and how many ways each stream could run to its star.
  const groups = {};
  levels.forEach((d, i) => {
    const n = 251 + i, rows = rowsOf(d), kinds = {};
    d.r.forEach(route => { for (let j = 1; j < route.length - 1; j++) kinds[route[j]] = kinds[route[j]] || (straightAt(route, j) ? "straight" : "elbow") }); (d.s || []).forEach(cell => { kinds[cell] = "splitter" }); (d.b || []).forEach(cell => { kinds[cell] = "straight" });
    const onRoute = Object.keys(kinds).length; (d.d || []).forEach(tile => { kinds[tile[0]] ??= tile[1] }); [...(d.m || "")].forEach((c, cell) => { if (c !== ".") kinds[cell] ??= c < "4" ? "elbow" : "straight" });
    const ways = d.r.reduce((sum, route) => sum + waysThrough(route[0], route[1], route.at(-1), route.at(-2), kinds, rows).length, 0) / d.r.length, right = d.o ? waysThrough(d.r[0][0], d.r[0][1], d.r[0].at(-1), d.r[0].at(-2), kinds, rows).filter(way => inOrder(way, d.o)).length : ways;
    for (const key of [["breather", "plain 1", "wheels", "plain 3", "pots"][n % 5] + (n < 376 ? " 251-375" : " 376-500")]) { const g = groups[key] ??= { levels: 0, pipesOnRoute: 0, spare: 0, ways: 0, right: 0, special: 0 }; g.levels++; g.pipesOnRoute += onRoute; g.spare += Object.keys(kinds).length - onRoute; g.ways += ways; g.right += right; g.special += (d.v || []).length + (d.g || []).length + (d.l || []).length + (d.w || []).length + (d.o || []).length }
  });
  console.table(Object.fromEntries(Object.entries(groups).sort().map(([key, g]) => [key, Object.fromEntries(Object.entries(g).map(([k, v]) => [k, k === "levels" ? v : Math.round(v / g.levels * 10) / 10]))])));
} else {
  if (levels.some(d => d.w || d.o)) throw new Error("The ideas are already in this table. Start from a copy without them.");
  const seenPots = { n: 0 }, seenWheels = { n: 0 }, plain = [];
  const made = levels.map((d, i) => { const n = 251 + i; seed = n * 7919; if (n % 5 === 2) { const made = wheelsLevel(d, seenWheels.n++); if (!made) plain.push(n); return made || d } if (n % 5 === 4) return potsLevel(d, seenPots.n++); if (n % 5 === 0 && n < 500) return breather(d); return d });
  fs.writeFileSync(file, source.slice(0, from) + "\n" + made.map(d => JSON.stringify(pack(d))).join(",\n") + source.slice(to));
  console.log("Written. Levels with no room for a wheel:", plain.join(", ") || "none", "| wheels:", made.filter(d => d.w).map(d => d.w.length).join(""));
}
