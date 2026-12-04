// Generator invariants for every chapter: run with `node tools/paws-sim/check-mazes.mjs`.
import * as E from "../../public/paws/engine.mjs";
let mazes = 0, failures = 0;
const counts = { gate: 0, key: 0, doghouses: 0, fetch: 0, stealth: 0 };
for (let level = 1; level <= 64; level++) for (const phone of [true, false]) for (let i = 0; i < 60; i++) {
  const cfg = E.levelConfig(level, { phone }), m = E.generateMaze(cfg);
  const gateSet = new Set(m.gates.map(p => E.key(p.x, p.y)));
  const shut = E.distancesFrom(m.grid, m.start, new Set([...gateSet, E.key(m.exit.x, m.exit.y)]));
  const open = E.distancesFrom(m.grid, m.start), bad = [];
  if (!open.has(E.key(m.exit.x, m.exit.y))) bad.push("exit unreachable");
  for (const [k, v] of m.items) if (!shut.has(k)) bad.push(`${v} at ${k} needs the gate open`);
  for (const d of m.doghouses) if (!shut.has(E.key(d.x, d.y))) bad.push("doghouse behind the gate");
  const goals = [...m.items.values()].filter(E.isGoal).length;
  if (goals !== m.required) bad.push(`goals ${goals} != required ${m.required}`);
  const keys = [...m.items.values()].filter(v => v === "key").length;
  if (cfg.gate && m.gates.length && keys !== 1) bad.push(`gate with ${keys} keys`);
  if (cfg.gate && !m.gates.length) bad.push("gate config but no gate cells");
  if (cfg.fetch && !m.bed) bad.push("fetch without a basket");
  if (m.cats.length !== cfg.cats.length) bad.push("cat missing");
  for (const c of m.cats) if ((open.get(E.key(c.x, c.y)) ?? 0) < 6) bad.push(`cat ${c.role} only ${open.get(E.key(c.x, c.y))} steps from start`);
  counts.gate += !!m.gates.length; counts.key += keys; counts.doghouses += m.doghouses.length; counts.fetch += cfg.fetch; counts.stealth += cfg.stealth;
  mazes++;
  if (bad.length) { failures++; if (failures <= 10) console.log(`level ${level} ${phone ? "phone" : "desktop"}: ${bad.join(", ")}`); }
}
console.log(`${mazes} mazes checked, ${failures} with problems`, counts);
process.exitCode = failures ? 1 : 0;
