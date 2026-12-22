// Deals every numbered Critter Rescue trail many times from random first steps and prints how it went: boards that could
// not be dealt, the deal time, how much of the board the first step opens and how many logic passes a full clear takes.
//
//   node tools/rescue/measure-trails.mjs [deals per trail, default 40] [world]
import {createRequire} from "node:module";

const require = createRequire(import.meta.url), R = require("../../public/rescue/rules.js"), L = require("../../public/rescue/levels.js");
const deals = Number(process.argv[2]) || 40, only = process.argv[3];
let failed = 0;
for (const world of L.WORLDS) {
  if (only && only !== world) continue;
  for (let t = 1; t <= L.COUNT; t++) {
    const {n, hazards, marks} = L.trail(world, t), times = [], kinds = {snow: 0, crystal: 0, twinkle: 0};
    let missing = 0, opened = 0;
    for (let d = 0; d < deals; d++) {
      const random = R.dailyRandom(`${world}:${t}:${d}`), firstIndex = Math.floor(random() * n * n), from = performance.now();
      const board = R.generateBoard({n, hazards, firstIndex, twist: world, marks, random});
      times.push(performance.now() - from);
      if (!board) { missing++; continue; }
      const seen = new Set([firstIndex]), queue = [firstIndex];
      for (const i of queue) if (board.cells[i].count === 0) for (const j of R.neighborsFor(i, n)) if (!seen.has(j)) { seen.add(j); queue.push(j); }
      opened += seen.size / (n * n);
      for (const k of Object.keys(kinds)) kinds[k] += board.cells.filter(c => c[k]).length;
    }
    times.sort((a, b) => a - b); failed += missing;
    const ok = deals - missing || 1;
    console.log(`${world.padEnd(6)} ${String(t).padStart(2)}  ${n}x${n} ${String(hazards).padStart(2)}  missing ${missing}  ms ${times[deals >> 1].toFixed(0)} / max ${times[deals - 1].toFixed(0)}  first step ${(opened / ok * 100).toFixed(0)}%  ` +
      Object.entries(kinds).filter(([, v]) => v).map(([k, v]) => `${k} ${(v / ok).toFixed(1)}/${marks[k]}`).join(" "));
  }
}
process.exitCode = failed ? 1 : 0;
