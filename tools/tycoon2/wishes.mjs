// Picks each Network Tycoon 2 level's wish (its second goal; the kinds are in public/tycoon2/rules.js). A wish is only
// chosen when at least one in-par answer grants it, so three stars and the wish can always be had in one go, and where
// possible only a small share of the in-par answers do, so it asks for a second thought. The level's stored answer is
// swapped for one that grants the wish, so hints lead to both.
import {createRequire} from "node:module";
import {answers} from "./fast.mjs";
const R = createRequire(import.meta.url)("../../public/tycoon2/rules.js");

// Which kind each level asks for first; the others stand in, in this order, when it doesn't suit the level. Each kind
// is met on its own before they mix. Levels 1-1 and 1-2 have none, while the
// basics are taught, and nor do the levels that bring in a landmark or the loop.
const ORDER = ["flowers", "first", "big", "bone"];
export const SCHEDULE = {1: ["", "", "bone", "bone", "", "flowers", "bone", "big"], 2: ["", "bone", "flowers", "first", "bone", "first", "big", "flowers"], 3: ["big", "bone", "first", "flowers", "big", "bone", "flowers", "first"],
  4: ["", "bone", "first", "flowers", "bone", "first", "flowers", "big"], 5: ["", "bone", "flowers", "big", "first", "bone", "flowers", "big"], 6: ["", "bone", "first", "flowers", "big", "bone", "first", "flowers"]};

export function withWish(level, kind, seed = 1, width = 3000) {
  const L = {...level}; delete L.wish; R.use(L); if (!kind) return L;
  const found = answers(L, width), {wins} = found, rnd = R.rng(seed * 7919 + 13), tiles = L.map.split("/").join("").split(""), share = f => wins.filter(f).length / wins.length;
  if (found.par !== L.par) throw new Error(`${L.id}: par is ${found.par}, not ${L.par}`);
  // How good a wish is: an answer must grant it; about one in-par answer in six is ideal.
  const best = list => list.map(([w, ok]) => ({w, ok, f: share(ok)})).filter(x => x.f > 0).map(x => ({...x, d: Math.abs(x.f - .16) + rnd() * .03})).sort((a, b) => a.d - b.d)[0];
  // The biscuit and flowers go on grass that nothing hides: a building or tree on the tile in front stands up over it.
  const clear = i => tiles[i] === "." && !/[HShDRTFMK]/.test(tiles[i + L.cols] || "");
  const make = {
    bone: () => best(tiles.map((k, i) => clear(i) ? [{k: "bone", at: i}, w => w.net.has(i)] : null).filter(Boolean).filter(([w]) => R.dist(w.at, tiles.indexOf("D")) >= 2)),
    // Two or three grass tiles that many answers build on, and at least one leaves alone.
    flowers: () => { const g = tiles.map((k, i) => clear(i) && share(w => w.net.has(i)) > .1 ? i : -1).filter(i => i >= 0), sets = []; for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) { sets.push([g[a], g[b]]); for (let c = b + 1; c < g.length; c++) sets.push([g[a], g[b], g[c]]); }
      const b = best(sets.slice(0, 1500).map(at => [{k: "flowers", at}, w => !at.some(i => w.net.has(i))])); return b && b.f < .75 ? b : null; },
    big: () => best([3, 4, 5, 6].map(n => [{k: "big", n}, w => w.big >= n])),
    first: () => best([1, 2, 3, 4, 5].filter(by => by < L.par).map(by => [{k: "first", by}, w => w.litAt.get(L.folk) <= by]))
  };
  R.use(L); const order = [kind, ...ORDER.filter(k => k !== kind)], got = order.map(k => make[k]()).filter(Boolean), pick = got.find(x => x.f <= .62) || got.sort((a, b) => a.f - b.f)[0];
  if (!pick) throw new Error(`${L.id}: no wish fits`);
  L.wish = pick.w; L.sol = wins.find(pick.ok).moves; const s = R.start(L); for (const m of L.sol) if (!R.place(s, ...m)) throw new Error(`${L.id}: answer does not play`);
  if (!R.done(s) || R.wishState(s) !== "met") throw new Error(`${L.id}: answer misses the wish`);
  return Object.assign(L, {share: pick.f});
}
