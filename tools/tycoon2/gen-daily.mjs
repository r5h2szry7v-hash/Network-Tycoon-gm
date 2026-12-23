// Builds the Town of the Day pool into public/tycoon2/daily.js: 26 weeks of towns, one a day, the same for everyone.
//   node tools/tycoon2/gen-daily.mjs            (about an hour; same seeds, same towns)
//   node tools/tycoon2/gen-daily.mjs 0 13       (weeks 0 to 12 only, into tools/tycoon2/out/; halves can run side by side)
//   node tools/tycoon2/gen-daily.mjs merge      (joins the parts)
//   node tools/tycoon2/gen-daily.mjs sort       (keeps the towns and only puts them in order again)
//   node tools/tycoon2/gen-daily.mjs wishes     (keeps the towns and picks every wish again; a town no wish suits is made anew)
// The first town belongs to a Monday and the pool repeats after 26 weeks, so each town keeps its day of the week:
// Mondays are the gentlest, and each day is a little harder until Sunday (arrange, below). A town is kept only if its par is right
// for its day, the obvious move every time misses par, a relaxed player can still light it often enough (casual), and
// a wish fits it (wishes.mjs). Each day's look and rules come from one of the six towns, never the same
// two days running; when a look can't make a good town for a day, the next look has a go.
import {createRequire} from "node:module";
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from "node:fs";
import {answers, casual} from "./fast.mjs";
import {town} from "./town-maker.mjs";
import {withWish} from "./wishes.mjs";
const R = createRequire(import.meta.url)("../../public/tycoon2/rules.js");
const WEEKS = 26, FROM = "2026-12-21", LINES = ["two", "three", "three", "corner", "corner", "ell", "tee"];
// Monday to Sunday: board, homes, par, and the least share of relaxed games that still light the whole town.
const DAYS = [
  {dims: [6, 6], homes: 6, par: [3, 3], ease: .5}, {dims: [6, 7], homes: 7, par: [3, 4], ease: .4}, {dims: [7, 7], homes: 8, par: [4, 4], ease: .35}, {dims: [7, 8], homes: 8, par: [4, 5], ease: .3},
  {dims: [7, 8], homes: 9, par: [5, 5], ease: .25}, {dims: [7, 9], homes: 10, par: [5, 6], ease: .2}, {dims: [7, 9], homes: 12, par: [6, 7], ease: .12}];
// Each look brings its town's own idea, the same as in the levels (Zoomly's gets a fireworks stand from Thursday on), and
// needs names what must matter: with it switched off, the town can't be lit in par.
const MORE = [...LINES, "zig", "four"], LOOKS = {1: {pool: MORE, trees: [0, 2], stand: 1, needs: ["fire"]}, 2: {pool: MORE, trees: [1, 3], river: true, mill: true, needs: ["wheel"]}, 3: {pool: [...LINES, "zig", "tower", "tower"], trees: [1, 3], needs: ["tower"]},
  4: {pool: MORE, trees: [1, 3], park: true, fewer: 2, needs: ["loop"]}, 5: {pool: MORE, trees: [1, 3], zoomly: true, needs: []}, 6: {pool: MORE, trees: [1, 3], shop: true, needs: ["gift"]}};
const OFF = {fire: "noFire", loop: "noLoop", wheel: "noWheel", gift: "noGift", tower: "noTower"}, GIFTS = ["tower", "tower", "four", "zig", "tee"];
const WISHES = ["bone", "first", "flowers", "big"], FOLK = Object.keys(R.FOLKS);
// 26 first words and 7 last words, one pair for each day of the pool.
const A = ["Clover", "Pebble", "Button", "Honey", "Willow", "Copper", "Thistle", "Maple", "Juniper", "Marble", "Bramble", "Sunny", "Acorn", "Velvet", "Ginger", "Puddle", "Feather", "Cinnamon", "Dandelion", "Lantern", "Hazel", "Poppy", "Whistle", "Buttercup", "Pumpkin", "Snowdrop"], Z = ["Corner", "Lane", "Green", "Crossing", "Row", "Hill", "Square"];

function make(day, look, index, wish) {
  const D = DAYS[day], K = LOOKS[look];
  for (let attempt = 0; attempt < 500; attempt++) {
    const seed = 900001 + index * 15485863 % 2147483647 + attempt * 104729, spec = {dims: [D.dims], homes: [D.homes - (K.fewer || 0)], trees: K.trees, river: K.river || false, zoomly: K.zoomly, mill: K.mill, stand: K.stand || (K.zoomly && day > 2 ? 1 : 0), shop: K.shop, park: K.park}, tw = town(spec, 0, seed); if (!tw || K.zoomly && !tw.map.includes("Z")) continue;
    const rand = R.rng(seed ^ 0x5bd1e995), deck = Array.from({length: D.par[1] + 5}, () => K.pool[Math.floor(rand() * K.pool.length)]); if (deck[0] === deck[1] && deck[1] === deck[2]) continue;
    const L = {id: "day-" + index, town: look, n: day + 1, cols: tw.cols, rows: tw.rows, map: tw.map, deck, reach: 0, par: 99, folk: tw.folk, folkName: FOLK[index % FOLK.length]}, needs = [...K.needs, ...(K.zoomly && day > 2 ? ["fire"] : [])]; if (K.shop) L.gift = GIFTS[Math.floor(rand() * GIFTS.length)];
    const a = answers(L, 300, D.par[1]); if (!a || a.par < D.par[0]) continue; L.deck = deck.slice(0, D.par[1] + 5 - (day > 3 ? 0 : 1));
    if (needs.some(k => answers({...L, [OFF[k]]: true}, 200, a.par)) || casual(L, 60, seed) < D.ease) continue;
    const full = answers(L, 3000, D.par[1]); if (!full || full.par < D.par[0]) continue; L.par = full.par; if (R.greedy(L) <= L.par || needs.some(k => answers({...L, [OFF[k]]: true}, 1000, full.par))) continue;
    try { const w = withWish(L, wish, seed); if (w.share > .7) continue; return w; } catch { continue; }
  }
  return null;
}
const dir = new URL("./out/", import.meta.url), arg = process.argv[2], rand = R.rng(20261221), looks = []; for (let i = 0, k = 0; i < WEEKS * 7; i++) { const from = [1, 2, 3, 4, 5, 6].filter(x => x !== k); looks.push(k = from[Math.floor(rand() * from.length)]); }
let out = [];
const nameFor = i => `${A[(i * 5 + Math.floor(i / 7) * 2) % 26]} ${Z[i % 7]}`;
const wishFor = i => WISHES[(i + Math.floor(i / 7)) % 4];
// Puts the finished towns in order. All 182 are ranked by ease (casual: how often a relaxed player lights the whole town): the
// easiest 26 become the Mondays, the next 26 the Tuesdays, down to the Sundays, so every week falls steadily. Then towns trade weeks
// within their own day until no look comes two days running, each day is a clear step down from the last, and the par mostly grows.
function arrange(list) {
  const ranked = list.map(L => ({L, e: casual(L, 2000, 7)})).sort((a, b) => b.e - a.e), N = ranked.length, at = Array.from({length: N}, (_, i) => ranked[i % 7 * WEEKS + Math.floor(i / 7)]), rnd = R.rng(20261223);
  const step = i => { const a = at[(i + N - 1) % N], b = at[i % N]; let c = (a.L.town === b.L.town ? 10 : 0) + (a.L.wish.k === b.L.wish.k ? .5 : 0); if (i % 7) c += Math.max(0, .05 - (a.e - b.e)) * 100 + Math.max(0, a.L.par - b.L.par) * .6; return c; };
  const week = w => { let c = step(w * 7 + 7); const seen = {}; for (let i = w * 7; i < w * 7 + 7; i++) { c += step(i); const k = at[i].L.town; c += seen[k] || 0; seen[k] = (seen[k] || 0) + 1; } return c; };
  for (let n = 0; n < 400000; n++) { const d = Math.floor(rnd() * 7), a = Math.floor(rnd() * WEEKS), b = Math.floor(rnd() * WEEKS), i = a * 7 + d, j = b * 7 + d; if (a === b) continue; const was = week(a) + week(b); [at[i], at[j]] = [at[j], at[i]]; if (week(a) + week(b) > was) [at[i], at[j]] = [at[j], at[i]]; }
  for (let d = 0; d < 7; d++) { const day = at.filter((_, i) => i % 7 === d), mean = f => day.reduce((m, x) => m + f(x), 0) / WEEKS; console.log(`${"Mon Tue Wed Thu Fri Sat Sun".split(" ")[d]}  ease ${Math.round(Math.min(...day.map(x => x.e)) * 100)}-${Math.round(Math.max(...day.map(x => x.e)) * 100)}%  mean ${Math.round(mean(x => x.e) * 100)}%  par ${mean(x => x.L.par).toFixed(1)}`); }
  console.log("same look two days running:", at.filter((x, i) => x.L.town === at[(i + N - 1) % N].L.town).length, " smallest step down within a week:", Math.min(...at.map((x, i) => i % 7 ? at[i - 1].e - x.e : 1)).toFixed(3));
  return at.map(({L}, i) => ({...L, name: nameFor(i)}));
}
if (arg === "sort") out = createRequire(import.meta.url)("../../public/tycoon2/daily.js").towns;
else if (arg === "merge") out = readdirSync(dir).filter(f => /^daily-\d+\.json$/.test(f)).sort().flatMap(f => JSON.parse(readFileSync(new URL(f, dir))));
else if (arg === "wishes") out = createRequire(import.meta.url)("../../public/tycoon2/daily.js").towns.map((T, i) => { let w = null; try { w = withWish({...T, id: "day-" + i}, wishFor(i), i + 1); } catch { for (let k = 0; k < 6 && !w; k++) w = make(i % 7, (looks[i] - 1 + k) % 6 + 1, i, wishFor(i)); console.log(`day ${i}: a new town, no wish suited the old one`); } delete w.n; delete w.name; delete w.id; delete w.share; const {sol, wish, ...rest} = w; return {name: nameFor(i), ...rest, wish, sol}; });
else { const w0 = +arg || 0, w1 = +process.argv[3] || WEEKS, t0 = Date.now();
  for (let i = w0 * 7; i < w1 * 7; i++) { const day = i % 7, before = out.length ? out[out.length - 1].town : 0; let L = null; for (let k = 0; k < 6 && !L; k++) { const look = (looks[i] - 1 + k) % 6 + 1; if (look !== before) L = make(day, look, i, wishFor(i)); } if (!L) throw new Error("no town for day " + i);
    out.push({name: nameFor(i), town: L.town, cols: L.cols, rows: L.rows, map: L.map, deck: L.deck, gift: L.gift, par: L.par, folk: L.folk, folkName: L.folkName, wish: L.wish, sol: L.sol}); if (day === 6) console.log(`week ${(i + 1) / 7}  ${Math.round((Date.now() - t0) / 1000)}s`); }
  console.log("looks", out.map(L => L.town).join("")); if (arg) { mkdirSync(dir, {recursive: true}); writeFileSync(new URL(`daily-${String(w0).padStart(2, "0")}.json`, dir), JSON.stringify(out)); process.exit(0); } }
if (out.length !== WEEKS * 7) throw new Error(`only ${out.length} towns`);
out = arrange(out);
writeFileSync(new URL("../../public/tycoon2/daily.js", import.meta.url), `/* global module */\n// Network Tycoon 2's Town of the Day pool, built by tools/tycoon2/gen-daily.mjs (do not edit by hand). The first town is for Monday\n// \`from\`; one a day after that, starting over at the end. Loaded only when a player opens the Towns screen or a daily town.\n(function (root) {\n  const DAILY = {from: "${FROM}", towns: [\n${out.map(L => "  " + JSON.stringify(L)).join(",\n")}\n  ]};\n  if (typeof module === "object" && module.exports) module.exports = DAILY; else root.NT2Daily = DAILY;\n})(typeof self !== "undefined" ? self : this);\n`);
console.log("names unique:", new Set(out.map(L => L.name)).size, "wishes:", out.reduce((m, L) => (m[L.wish.k] = (m[L.wish.k] || 0) + 1, m), {}), "looks:", out.reduce((m, L) => (m[L.town] = (m[L.town] || 0) + 1, m), {}));
