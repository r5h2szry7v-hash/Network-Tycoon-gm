// Generator invariants for every chapter: run with `node tools/paws-sim/check-mazes.mjs`.
import * as E from "../../public/paws/engine.mjs";
let mazes = 0, failures = 0;
for (let level = 1; level <= 64; level++) for (const phone of [true, false]) for (let i = 0; i < 60; i++) {
  const cfg = E.levelConfig(level, { phone }), m = E.generateMaze(cfg);
  const d = E.distancesFrom(m.grid, m.start), bad = [];
  if (!d.has(E.key(m.exit.x, m.exit.y))) bad.push("exit unreachable");
  for (const k of m.items.keys()) if (!d.has(k)) bad.push(`item ${k} unreachable`);
  const goals = [...m.items.values()].filter(v => v === "treat" || v === "toy" || v === "bell").length;
  if (goals !== m.required) bad.push(`goals ${goals} != required ${m.required}`);
  if (m.cats.length !== cfg.cats.length) bad.push("cat missing");
  for (const c of m.cats) if ((d.get(E.key(c.x, c.y)) ?? 0) < 6) bad.push(`cat ${c.role} only ${d.get(E.key(c.x, c.y))} steps from start`);
  mazes++;
  if (bad.length) { failures++; if (failures <= 10) console.log(`level ${level} ${phone ? "phone" : "desktop"}: ${bad.join(", ")}`); }
}
console.log(`${mazes} mazes checked, ${failures} with problems`);
process.exitCode = failures ? 1 : 0;
