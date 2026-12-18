// Builds public/tinker2/levels.js from tools/tinker2/levels.src.mjs: the solver tries every way to place each level's
// hand, records par (fewest parts that win) and an answer (the fewest parts that also gets the golden bolt), and reports how many placements win out of all of them.
//   node tools/tinker2/build-levels.mjs          (write levels.js)
//   node tools/tinker2/build-levels.mjs --check  (report only)
import {createRequire} from "node:module"; import {writeFileSync} from "node:fs";
const req = createRequire(import.meta.url), T = req("../../public/tinker2/rules.js");
const {default: SRC} = await import("./levels.src.mjs?" + Date.now());
const out = [];
for (const L of SRC) {
  const s = T.solve(L), best = s.wins[0], boltWin = s.wins.find(w => w.bolt);
  console.log(`${L.id} ${L.name.padEnd(22)} placements ${String(s.total).padStart(5)}  wins ${String(s.wins.length).padStart(4)}  par ${s.par}  bolt ${L.bolt ? (boltWin ? "yes (" + boltWin.parts + " parts)" : "NO") : "-"}  empty wins ${T.run(L, []).win}`);
  if (!best) { console.log("   UNSOLVABLE"); continue; }
  console.log("   answer", JSON.stringify(best.p));
  out.push({...L, par: s.par, answer: (boltWin || best).p});
}
if (!process.argv.includes("--check")) writeFileSync(new URL("../../public/tinker2/levels.js", import.meta.url), `/* global module */\n// Tinker Factory (rebuild prototype) levels, written by tools/tinker2/build-levels.mjs from tools/tinker2/levels.src.mjs.\n// Do not edit by hand: change the source and run the tool again.\n(function (root) { const LEVELS = ${JSON.stringify(out)};\n  if (typeof module === "object" && module.exports) module.exports = LEVELS; else root.TinkerLevels = LEVELS; })(typeof window !== "undefined" ? window : globalThis);\n`);
