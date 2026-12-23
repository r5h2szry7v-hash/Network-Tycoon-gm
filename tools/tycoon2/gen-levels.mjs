// Builds Network Tycoon 2's 48 levels into public/tycoon2/levels.js.
//   node tools/tycoon2/gen-levels.mjs 3          (one town, saved to tools/tycoon2/out/town-3.json; towns can run side by side)
//   node tools/tycoon2/gen-levels.mjs 3 5 6      (levels 5 and 6 of a town again; the rest of its file stays)
//   node tools/tycoon2/gen-levels.mjs merge      (joins the six town files, picks the wishes and writes levels.js)
//   node tools/tycoon2/gen-levels.mjs wishes     (keeps the towns as they are and picks every level's wish again)
//   node tools/tycoon2/gen-levels.mjs table      (how hard each level is)
// A level's town is drawn by hand (map) or laid out from a seed (town-maker.mjs); decks are dealt until one suits. Each town
// opens with its new idea in its plainest form, then climbs, with an easier breather at levels 4 and 7 and its hardest at 8.
// How hard a level is: ease, the share of relaxed players (fast.mjs casual(): anything that lights something, no undo) who
// light the whole town. A level is kept when its par is in range, the solver says its idea matters (with it switched off the
// town can't be lit in par), and the obvious move every time misses par (not asked of openers and breathers); of those, the
// one closest to the planned ease wins. It stops at a number of tries; the clock is only a safety net.
import {createRequire} from "node:module";
import {writeFileSync, readFileSync, mkdirSync} from "node:fs";
import {answers, casual} from "./fast.mjs";
import {town} from "./town-maker.mjs";
import {SCHEDULE, withWish} from "./wishes.mjs";
const req = createRequire(import.meta.url), R = req("../../public/tycoon2/rules.js"), FOLK_KEYS = Object.keys(R.FOLKS);
const LINES = ["two", "three", "three", "corner", "corner", "ell", "tee"], MORE = [...LINES, "zig", "four"], TALL = [...LINES, "zig", "tower", "tower"];
const OFF = {fire: "noFire", loop: "noLoop", wheel: "noWheel", gift: "noGift", tower: "noTower"};
// The plan. ease: the share of relaxed players to aim for. needs: the ideas that must matter. dims, homes, trees and the rest are
// for the town maker; map is a town drawn by hand (letters in rules.js). keep: a finished town and deck, used as they are (levels from
// before Dec 23 2026, and the ones tuned that day). was: earlier versions of a level players may hold a postcard of.
const PLAN = {
  1: [{keep: {map: "SHH../====./.=.../.=.../==D==", deck: ["ell", "three", "three", "three", "corner", "corner"]}, say: "Run your lines past the front doors. Every home they reach lights up."}, {keep: {map: ".H.S./.===./.==../T==SH/==D==", deck: ["two", "ell", "two", "three", "three", "three", "corner"]}},
    {keep: {map: "...../HHH.H/=====/..=../.H=../==D==", deck: ["two", "three", "ell", "tee", "two", "corner", "corner"]}}, {keep: {map: "....../..HHHH/.=====/.==.../H==.HT/===D==", deck: ["two", "ell", "three", "corner", "corner", "three", "two", "tee"]}, was: [{deck: ["two", "ell", "three", "corner", "corner", "three", "ell", "tee"]}]},
    {map: ["..W...", "F.WHHH", "==W===", "H=W...", "==W...", "=D=W.."], par: [2, 3], ease: .85, needs: ["fire"], pool: LINES, say: "No bridge! Light the fireworks stand and its rockets light the whole row."},
    {map: ["......", "HH.HFH", "======", "...=..", ".H.=HH", "===D=="], par: [3, 4], ease: .5, needs: ["fire"], pool: LINES},
    {keep: {map: ".T...W./HF.H.WH/=====W=/=...=W./=HHHFWH/=====W=/..=..W./..D=.W.", deck: ["tee", "corner", "three", "three", "ell", "three", "ell", "ell", "tee"]}, was: [{map: ".T...W./HF.H.WH/=====W=/=...=W./=HH.FWH/=====W=/..=..W./..D=.W.", deck: ["tee", "corner", "three", "three", "tee", "three", "ell", "ell", "tee"]}]},
    {map: ["H.HWH.F", "===W===", "...B.=.", "HF.WH=H", "===W===", ".=.W.T.", "H=.B.HH", "===D==="], par: [5, 6], ease: .4, needs: ["fire"], pool: LINES}],
  2: [{map: ["HH.H..", "======", "WWVWWW", "..=.M.", "==D==="], par: [3, 4], ease: .85, needs: ["wheel"], pool: LINES, say: "The bridge is up! Light the water wheel to drop it."},
    {map: ["HHTH.H", "======", "WWWVWW", ".H.=MH", "===D=="], par: [4, 5], ease: .55, needs: ["wheel"], pool: MORE},
    {keep: {map: "T.HH.H./=======/WVWWWWW/.=T..=./H=H.M=H/===D===", deck: ["ell", "three", "tee", "ell", "two", "two", "corner", "zig", "tee"]}, was: [{map: "T.HH.H./=======/WVWWWWW/.=T..=./H=.HM=H/===D===", deck: ["four", "three", "ell", "ell", "two", "two", "corner", "zig", "tee"]}]},
    {dims: [7, 8], homes: 7, trees: [2, 4], river: true, par: [4, 5], ease: .75, pool: MORE},
    {dims: [7, 8], homes: 8, trees: [1, 3], river: true, mill: true, par: [4, 5], ease: .42, needs: ["wheel"], pool: MORE},
    {dims: [7, 9], homes: 9, trees: [1, 3], river: true, mill: true, par: [5, 6], ease: .35, needs: ["wheel"], pool: MORE},
    {dims: [7, 8], homes: 8, trees: [2, 4], river: true, mill: true, par: [4, 5], ease: .65, needs: ["wheel"], pool: MORE},
    {dims: [7, 9], homes: 11, trees: [1, 3], river: true, mill: true, par: [6, 7], ease: .28, needs: ["wheel"], pool: MORE}],
  3: [{dims: [6, 6], homes: 6, trees: [1, 2], par: [2, 3], ease: .85, needs: ["tower"], pool: TALL}, {dims: [6, 7], homes: 7, trees: [1, 3], par: [3, 4], ease: .55, needs: ["tower"], pool: TALL}, {dims: [7, 7], homes: 8, trees: [1, 3], par: [4, 4], ease: .4, needs: ["tower"], pool: TALL},
    {dims: [7, 8], homes: 8, trees: [1, 3], par: [4, 5], ease: .75, needs: ["tower"], pool: TALL}, {dims: [7, 8], homes: 10, trees: [1, 3], stand: 1, par: [4, 5], ease: .4, needs: ["tower", "fire"], pool: TALL}, {dims: [7, 9], homes: 10, trees: [1, 3], river: true, par: [5, 6], ease: .32, needs: ["tower"], pool: TALL},
    {keep: {map: "SHH..../======./...T=../..HH=HH/.======/.=...../.=H.HHF/===D===", deck: ["three", "tower", "ell", "two", "two", "corner", "tee", "zig", "corner", "tower"]}, was: [{map: "SHH..../======./...T=../..HH=HH/.======/.=...../.=..HHF/===D===", deck: ["corner", "tower", "ell", "two", "two", "corner", "tee", "zig", "corner", "tower"]}]}, {dims: [7, 9], homes: 12, trees: [1, 3], river: true, mill: true, par: [6, 7], ease: .25, needs: ["tower", "wheel"], pool: TALL}],
  4: [{map: ["T...T", "..H..", "..P..", "T.D..", "====="], par: [3, 3], ease: .8, needs: ["loop"], pool: LINES, say: "No way to that front door. Run your line all the way around!"},
    {map: ["T...T.", "..H..H", "..P..=", "..D..=", "======"], par: [3, 4], ease: .5, needs: ["loop"], pool: LINES},
    {map: ["....TT", ".HP.H.", ".PS.=.", "....=.", "T.D==T"], par: [4, 5], ease: .36, needs: ["loop"], pool: LINES},
    {map: [".H..H.", "......", "..HH..", "..PP..", "...D..", "======"], par: [4, 5], ease: .65, needs: ["loop"], pool: MORE},
    {map: ["T.....T", "..HHP.H", "H.PTH.=", "=.....=", "==.D.=="], par: [5, 6], ease: .35, needs: ["loop"], pool: MORE},
    {map: ["....W.T", ".F..WHH", ".P.HW..", ".D..WT.", "====W.."], par: [3, 4], ease: .3, needs: ["fire", "loop"], pool: MORE},
    {map: [".....T", ".H.H..", ".P.P.H", "..D...", "====.T"], par: [4, 5], ease: .55, needs: ["loop"], pool: MORE},
    {map: ["T.HH.HT", ".......", "..HS.=.", "..PP.=H", ".....==", "=.H.H=.", "===D==="], par: [5, 7], ease: .2, needs: ["loop"], pool: [...MORE, "tower"]}],
  5: [{map: ["T..RTT", "F..ZHH", "===Z==", "=..ZZZ", "H..=HS", "==D==="], par: [3, 4], ease: .8, needs: ["fire"], pool: MORE, say: "Zoomly's purple lines are in the way. Rockets fly right over them!"},
    {keep: {map: "...Th../HF..ZHH/====Z==/T=..ZZR/H=H...H/===D===", deck: ["three", "three", "corner", "corner", "two", "corner", "zig", "tee"]}, was: [{map: "...Th../HF..ZHH/====Z==/T=..ZZR/H=.H..H/===D===", deck: ["four", "three", "corner", "three", "two", "corner", "zig", "tee"]}]},
    {dims: [7, 8], homes: 9, trees: [1, 3], zoomly: true, par: [4, 5], ease: .36, pool: MORE},
    {map: ["..R.h..", "HHZFZHS", "==Z=Z==", "ZZZ=ZZZ", "H.H=H.H", "===D==="], par: [3, 4], ease: .7, needs: ["fire"], pool: MORE},
    {dims: [7, 8], homes: 10, trees: [1, 3], zoomly: true, stand: 1, par: [4, 5], ease: .35, needs: ["fire"], pool: MORE},
    {dims: [7, 9], homes: 11, trees: [1, 3], zoomly: true, stand: 1, par: [5, 6], ease: .28, needs: ["fire"], pool: MORE},
    {map: ["HHZF.T", "==Z===", "ZZR.=.", "HH.H=H", "==D==="], par: [3, 4], ease: .6, needs: ["fire"], pool: MORE},
    {map: ["T.hZ..T", "HF.ZHHH", "===Z===", ".=.ZZZR", "H=HH..H", "=======", "..=T.=.", "HH=.FSH", "===D==="], par: [5, 7], ease: .2, needs: ["fire"], pool: MORE}],
  6: [{map: ["T.H..", "..T..", "..H.K", "T.T..", "==D=="], gifts: ["tower"], par: [3, 3], ease: .7, needs: ["gift"], pool: LINES, say: "Light the workshop and it makes you a tower."},
    {dims: [7, 7], homes: 8, trees: [1, 3], shop: true, par: [3, 4], ease: .48, needs: ["gift"], pool: MORE},
    {dims: [7, 8], homes: 10, trees: [1, 3], shop: true, stand: 1, par: [4, 5], ease: .35, needs: ["gift", "fire"], pool: MORE},
    {dims: [7, 8], homes: 9, trees: [1, 3], shop: true, par: [4, 5], ease: .62, needs: ["gift"], pool: MORE},
    {dims: [7, 8], homes: 9, trees: [1, 3], river: true, mill: true, shop: true, par: [5, 6], ease: .3, needs: ["gift", "wheel"], pool: MORE},
    {map: ["H.F.W.H", "====W==", "....W..", ".F..WHH", ".P..WT.", "....W..", "H..HW..", "==D=W.."], par: [5, 6], ease: .25, needs: ["fire", "loop"], pool: [...MORE, "tower"]},
    {dims: [7, 8], homes: 10, trees: [1, 3], shop: true, stand: 1, par: [4, 5], ease: .55, needs: ["gift"], pool: MORE},
    {map: ["T.....T", "..HHH..", "..PPP..", ".......", "HK.T.HH", ".=...=.", "===D==="], gifts: ["four", "zig"], par: [7, 7], ease: .17, needs: ["gift", "loop"], pool: MORE}]
};
const BREATHER = new Set([4, 7]), GIFTS = ["tower", "tower", "four", "zig", "tee"];

function makeLevel(t, n) {
  const spec = PLAN[t][n - 1], good = [], base = {id: `${t}-${n}`, town: t, n, reach: 0, par: 0, folkName: FOLK_KEYS[(t * 8 + n - 1) % FOLK_KEYS.length], say: spec.say}, open = n === 1 || !!spec.say;
  const sized = map => { const rows = map.split("/"), L = {map, cols: rows[0].length, rows: rows.length}; if (rows.some(r => r.length !== L.cols)) throw new Error(`${base.id}: ragged map`); R.use(L); const tl = rows.join("").split(""), d = tl.indexOf("D"); L.folk = tl.map((k, i) => R.HOMES.has(k) ? i : -1).filter(i => i >= 0).sort((a, b) => R.dist(b, d) - R.dist(a, d))[0]; return L; };
  if (spec.keep) { const L = {...base, ...sized(spec.keep.map), deck: spec.keep.deck}, a = answers(L); return {...L, par: a.par, sol: a.wins[0].moves, ease: casual(L, 300, 7), was: spec.was}; }
  const hand = spec.map && sized(spec.map.join("/")), tries = +process.env.NT2_TRIES || (hand ? 2500 : 5000), t0 = Date.now(); let tried = 0;
  for (; tried < tries && good.length < 24 && Date.now() - t0 < 150000; tried++) {
    const seed = t * 100003 + n * 7919 + tried * 104729, tw = hand || town({...spec, dims: [spec.dims], homes: [spec.homes]}, 0, seed); if (!tw || spec.zoomly && !tw.map.includes("Z")) continue;
    const rand = R.rng(seed ^ 0x5bd1e995), deal = a => a[Math.floor(rand() * a.length)], deck = Array.from({length: spec.par[1] + (n > 5 ? 5 : 4)}, () => deal(spec.pool)); if (new Set(deck.slice(0, 3)).size < 2 || n === 1 && new Set(deck.slice(0, 5)).size < 4) continue; // an opener shows a mix of pieces
    const L = {...base, ...tw, deck}; if (tw.map.includes("K")) L.gift = deal(spec.gifts || GIFTS); const needs = spec.needs || [];
    if (needs.includes("tower") && !deck.slice(0, spec.par[1]).includes("tower")) continue;
    const a = answers(L, 200, spec.par[1]); if (!a || a.par < spec.par[0]) continue; if (needs.some(k => answers({...L, [OFF[k]]: true}, 200, a.par))) continue;
    const ease = casual(L, 120, 9); if (Math.abs(ease - spec.ease) > .25) continue; if (!open && !BREATHER.has(n) && R.greedy(L) <= a.par) continue;
    const f = answers(L, 2500, spec.par[1]); if (f.par < spec.par[0] || !open && !BREATHER.has(n) && R.greedy(L) <= f.par) continue; L.par = f.par; L.sol = f.wins[0].moves; L.ease = casual(L, 400, 7);
    if (needs.some(k => answers({...L, [OFF[k]]: true}, 1500, f.par))) continue; const nets = new Set(f.wins.map(w => [...w.net].sort().join())).size;
    good.push({L, d: Math.abs(L.ease - spec.ease) + (nets < 2 ? .15 : 0) + (nets > 80 ? .08 : 0) - (f.par === spec.par[1] ? .03 : 0)}); }
  good.sort((a, b) => a.d - b.d); console.log(`${base.id}  tried ${tried}  good ${good.length}  ${Math.round((Date.now() - t0) / 1000)}s${good[0] ? `  par ${good[0].L.par}  ease ${Math.round(good[0].L.ease * 100)}% (plan ${Math.round(spec.ease * 100)}%)` : "  NONE"}`);
  // The best few, so a wish that suits none of its answers can fall to the next.
  return good.length ? {...good[0].L, spare: good.slice(1, 4).map(g => g.L)} : null;
}

const args = process.argv.slice(2), dir = new URL(`./out/${process.env.NT2_PART ? process.env.NT2_PART + "/" : ""}`, import.meta.url), file = t => new URL(`town-${t}.json`, dir);
const read = t => { try { return JSON.parse(readFileSync(file(t))); } catch { return []; } };
function write(plain) {
  const levels = plain.map((L, k) => { let w = null, why = ""; for (const X of [L, ...(L.spare || [])]) { try { w = withWish(X, SCHEDULE[L.town][L.n - 1], k + 1); break; } catch (e) { why = e.message; } } if (!w) throw new Error(why); if (w.wish) console.log(`${L.id}  wish ${JSON.stringify(w.wish)}  granted by ${Math.round(w.share * 100)}% of in-par answers`); return w; });
  const body = levels.map(L => "  " + JSON.stringify({id: L.id, town: L.town, n: L.n, cols: L.cols, rows: L.rows, map: L.map, deck: L.deck, gift: L.gift, reach: L.reach, par: L.par, folk: L.folk, folkName: L.folkName, say: L.say, wish: L.wish, sol: L.sol, was: L.was})).join(",\n");
  writeFileSync(new URL("../../public/tycoon2/levels.js", import.meta.url), `/* global module */\n// Network Tycoon 2's levels, built by tools/tycoon2/gen-levels.mjs (do not edit by hand). sol is the solver's answer in par.\n(function (root) {\n  const LEVELS = [\n${body}\n  ];\n  if (typeof module === "object" && module.exports) module.exports = LEVELS; else root.NT2Levels = LEVELS;\n})(typeof self !== "undefined" ? self : this);\n`);
  console.log(`wrote ${levels.length} levels`);
}
if (args[0] === "merge") { const all = [1, 2, 3, 4, 5, 6].flatMap(read); if (all.length !== 48 || all.some(L => !L)) throw new Error("a town is missing levels"); write(all); }
else if (args[0] === "wishes") write(req("../../public/tycoon2/levels.js"));
else if (args[0] === "table") for (const L of req("../../public/tycoon2/levels.js")) console.log(`${L.id}  par ${L.par}  ${"#".repeat(Math.round(casual(L, 400, 7) * 40))} ${Math.round(casual(L, 400, 7) * 100)}%`);
else { const t = +args[0], got = read(t), ns = args.length > 1 ? args.slice(1).map(Number) : [1, 2, 3, 4, 5, 6, 7, 8]; for (const n of ns) got[n - 1] = makeLevel(t, n); mkdirSync(dir, {recursive: true}); writeFileSync(file(t), JSON.stringify(got)); }
