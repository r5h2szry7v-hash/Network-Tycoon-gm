// Builds the test towns for landmarks and loops (Phase 1 of the plan in docs/NETWORK-TYCOON-2.md) into public/tycoon2/lab.js.
//   node tools/tycoon2/gen-lab.mjs
// The maps are drawn by hand; the tool deals decks until one gives a good puzzle: par in the planned range, the obvious
// move every time misses it (except on a rule's first level), and the new rule matters: with fireworks or loops switched off
// the town takes more pieces or can't be lit at all.
import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
import {answers, casual} from "./fast.mjs";
const R = createRequire(import.meta.url)("../../public/tycoon2/rules.js");
const BASIC = ["two", "three", "three", "corner", "corner", "ell", "tee"];
// F fireworks stand, P park, W water, T tree, H home, S shop, = street, D Depot. say: the one line shown when it opens.
const MAPS = [
  {name: "Across the river", needs: ["fire"], first: true, par: [2, 3], pool: BASIC, say: "No bridge! Light the fireworks stand instead.", map: ["..W...", "F.WHHH", "==W===", "H=W...", "==W...", "=D=W.."]},
  {name: "Main Street", needs: ["fire"], par: [3, 3], pool: BASIC, map: ["......", "HH.HFH", "======", "...=..", ".H.=HH", "===D=="]},
  {name: "Two stands", needs: ["fire"], par: [4, 4], pool: [...BASIC, "zig"], map: [".T...W.", "HF.H.WH", "=====W=", "=...=W.", "=HH.FWH", "=====W=", "..=..W.", "..D=.W."]},
  {name: "Tall order", needs: ["fire"], par: [5, 5], pool: [...BASIC, "zig", "tower"], map: ["H.HWH.F", "===W===", "...B.=.", "HF.WH=H", "===W===", ".=.W.T.", "H=.B.HH", "===D==="]},
  {name: "Round the park", needs: ["loop"], first: true, par: [3, 3], pool: BASIC, say: "No way to that front door. Run your line all the way around!", map: ["T...T", "..H..", "..P..", "T.D..", "====="]},
  {name: "The square", needs: ["loop"], par: [4, 5], pool: BASIC, map: ["....TT", ".HP.H.", ".PS.=.", "....=.", "T.D==T"]},
  {name: "Garden homes", needs: ["loop"], par: [5, 5], pool: [...BASIC, "zig", "four"], map: ["T.....T", "..HHP.H", "H.PTH.=", "=.....=", "==.D.=="]},
  {name: "Two gardens", needs: ["loop"], par: [4, 5], pool: [...BASIC, "four"], map: [".....T", ".H.H..", ".P.P.H", "..D...", "====.T"]},
  {name: "Party in the park", needs: ["fire", "loop"], par: [3, 4], pool: [...BASIC, "four"], say: "A stand in the middle of a park. Now what?", map: ["....W.T", ".F..WHH", ".P.HW..", ".D..WT.", "====W.."]},
  {name: "Grand opening", needs: ["fire", "loop"], par: [5, 6], pool: [...BASIC, "zig", "four", "tower"], map: ["H.F.W.H", "====W==", "....W..", ".F..WHH", ".P..WT.", "....W..", "H..HW..", "==D=W.."]}
];
const only = +process.argv[2] || 0, out = [];
MAPS.forEach((M, k) => { if (only && only !== k + 1) return; const cols = M.map[0].length, rows = M.map.length, map = M.map.join("/"); if (!M.map.every(r => r.length === cols)) throw new Error("ragged map " + M.name);
  const rand = R.rng(4242 + k * 977), good = [], t0 = Date.now(); let tried = 0, solved = 0;
  while (Date.now() - t0 < (only ? 40000 : 25000) && good.length < 30) { tried++;
    const deck = Array.from({length: M.par[1] + (k > 6 ? 5 : 4)}, () => M.pool[Math.floor(rand() * M.pool.length)]); if (new Set(deck.slice(0, 3)).size < 2) continue;
    const L = {id: "lab-" + (k + 1), town: 1 + (k > 3 ? 1 : 0) + (k > 7 ? 1 : 0), n: k + 1, name: M.name, cols, rows, map, deck, reach: 0, par: 0, folk: -1, say: M.say};
    const a = answers(L, 250, M.par[1]); if (!a || a.par < M.par[0]) continue; solved++;
    if (!M.needs.every(n => { const w = answers({...L, [n === "fire" ? "noFire" : "noLoop"]: true}, 250, a.par); return !w; })) continue;
    const f = answers(L, 2500, M.par[1]); L.par = f.par; if (f.par < M.par[0]) continue; const g = R.greedy(L); if (!M.first && g <= L.par) continue;
    const ease = casual(L, 80, 9), nets = new Set(f.wins.map(w => [...w.net].sort().join())).size; L.sol = f.wins[0].moves; good.push({L, ease, nets, d: Math.abs(ease - (M.first ? .7 : .4 - k * .02)) + (nets < 2 ? .3 : 0) + (nets > 60 ? .2 : 0)}); }
  good.sort((a, b) => a.d - b.d); const G = good[0]; console.log(`${k + 1} ${M.name}: tried ${tried}, solved ${solved}, good ${good.length}${G ? `  par ${G.L.par}  answers ${G.nets}  relaxed player ${Math.round(G.ease * 100)}%  deck ${G.L.deck.join(" ")}` : "  NONE"}`);
  if (G) out.push(G.L); });
if (!only && out.length === MAPS.length) writeFileSync(new URL("../../public/tycoon2/lab.js", import.meta.url), `/* global module */\n// Network Tycoon 2's test towns for landmarks and loops, built by tools/tycoon2/gen-lab.mjs (do not edit by hand). Unlisted: loaded\n// only by /tycoon2/?lab. sol is an answer in par.\n(function (root) {\n  const LAB = [\n${out.map(L => "  " + JSON.stringify(L)).join(",\n")}\n  ];\n  if (typeof module === "object" && module.exports) module.exports = LAB; else root.NT2Lab = LAB;\n})(typeof self !== "undefined" ? self : this);\n`);
