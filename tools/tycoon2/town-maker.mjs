// Lays out Network Tycoon 2 towns from a seed. Shared by the level tool (gen-levels.mjs) and the Town of the Day tool
// (gen-daily.mjs), so both make the same kind of town.
import {createRequire} from "node:module";
const R = createRequire(import.meta.url)("../../public/tycoon2/rules.js");

// One town laid out from a seed. Returns {map, cols, rows, folk} or null if this seed doesn't give a usable town.
export function town(spec, n, seed) {
  const [cols, rows] = spec.dims[n], rand = R.rng(seed), pick = a => a[Math.floor(rand() * a.length)];
  R.use({cols, rows}); const t = Array(cols * rows).fill("."), I = R.idx;
  const across = []; for (let r = rows - 1; r >= 1; r -= 3) across.push(r);
  const street = new Set();
  for (const r of across) { const c0 = r === rows - 1 ? 0 : Math.floor(rand() * 2), c1 = r === rows - 1 ? cols - 1 : cols - 1 - Math.floor(rand() * 2); for (let c = c0; c <= c1; c++) street.add(I(c, r)); }
  for (let k = 0; k < across.length - 1; k++) { const lo = across[k], hi = across[k + 1], nUp = rand() < .5 ? 1 : 2, cs = new Set(); while (cs.size < nUp) cs.add(1 + Math.floor(rand() * (cols - 2)));
    for (const c of cs) for (let r = hi; r <= lo; r++) street.add(I(c, r)); }
  street.forEach(i => { t[i] = "="; });
  const depot = I(Math.floor(cols / 2), rows - 1); t[depot] = "D";
  // A river along a spare row (not a street, not a home row), with bridges where the streets up the board cross.
  const wantRiver = Array.isArray(spec.river) ? spec.river[n] : spec.river;
  if (wantRiver) { const spare = []; for (const r of across) if (r - 2 >= 0 && !across.includes(r - 2)) spare.push(r - 2); const rr = spare.filter(r => r < rows - 3); if (rr.length) { const r = pick(rr); for (let c = 0; c < cols; c++) { const i = I(c, r); t[i] = street.has(i) ? spec.mill ? "V" : "B" : "W"; } } }
  // A park with a home behind it, in the block between two streets: no line reaches that door, so a loop has to go round
  // both. The tiles of that loop are kept clear.
  const keep = new Set(); if (spec.park) { const ok = []; for (const r of across) if (r >= 3) for (let c = 1; c < cols - 1; c++) { const box = []; for (let y = r - 3; y <= r; y++) for (let x = c - 1; x <= c + 1; x++) box.push(I(x, y)); if (t[I(c, r - 1)] === "." && t[I(c, r - 2)] === "." && box.every(i => ".=BD".includes(t[i]))) ok.push([c, r, box]); }
    if (!ok.length) return null; const [c, r, box] = pick(ok); t[I(c, r - 1)] = "P"; t[I(c, r - 2)] = "H"; box.forEach(i => keep.add(i)); }
  // Homes just above the streets across (never on a street, never right above the Depot).
  const spots = t.map((k, i) => k === "." && R.row(i) < rows - 1 && street.has(i + cols) && i + cols !== depot && !keep.has(i) ? i : -1).filter(i => i >= 0);
  if (spots.length < spec.homes[n]) return null;
  for (let h = 0; h < spec.homes[n]; h++) { const i = spots.splice(Math.floor(rand() * spots.length), 1)[0]; t[i] = rand() < .2 ? "S" : "H"; }
  // Landmarks: a water wheel on the Depot's side of a river of raised bridges, with homes beyond it;
  // fireworks stands in rows with at least two homes; a workshop. Each takes the place of a home.
  const river = t.findIndex(k => k === "V"), homesNow = () => t.map((k, i) => R.HOMES.has(k) ? i : -1).filter(i => i >= 0);
  if (spec.mill) { const near = homesNow().filter(i => R.row(i) > R.row(river)); if (river < 0 || !near.length || homesNow().length - near.length < 2) return null; t[pick(near)] = "M"; }
  for (let k = 0; k < (spec.stand || 0); k++) { const ok = homesNow().filter(i => homesNow().filter(j => j !== i && R.row(j) === R.row(i)).length >= 2 && !t.some((x, j) => x === "F" && R.row(j) === R.row(i))); if (!ok.length) return null; t[pick(ok)] = "F"; }
  if (spec.shop) t[pick(homesNow())] = "K";
  const [tLo, tHi] = spec.trees, nTrees = tLo + Math.floor(rand() * (tHi - tLo + 1)), grass = () => t.map((k, i) => k === "." && !keep.has(i) ? i : -1).filter(i => i >= 0);
  for (let k = 0; k < nTrees; k++) { const g = grass(); if (g.length) t[pick(g)] = "T"; }
  // Zoomly: a stretch of one street (away from the Depot) is theirs, and so are the homes above it.
  if (spec.zoomly) { const rowsUp = across.filter(r => r < rows - 1); if (!rowsUp.length) return null; const r = pick(rowsUp), run = [...street].filter(i => R.row(i) === r && t[i] === "=").sort((a, b) => a - b); if (run.length < 4) return null;
    const len = 2 + Math.floor(rand() * 2), start = pick([0, run.length - len]); for (const i of run.slice(start, start + len)) { t[i] = "Z"; if (R.HOMES.has(t[i - cols])) t[i - cols] = "h"; }
    const end = run[start === 0 ? 0 : run.length - 1]; if (R.row(end) > 0 && t[end - cols] === ".") t[end - cols] = "R"; }
  // Every home's door must be reachable over open ground from the Depot.
  const reach = new Set([depot]), q = [depot]; while (q.length) { const i = q.shift(); for (const j of R.around(i)) if (!reach.has(j) && (R.GROUNDS.has(t[j]) || t[j] === "V")) { reach.add(j); q.push(j); } }
  const homes = t.map((k, i) => R.HOMES.has(k) ? i : -1).filter(i => i >= 0); if (homes.length < Math.max(3, spec.homes[n] - 2 - (spec.mill ? 1 : 0) - (spec.stand || 0) - (spec.shop ? 1 : 0))) return null;
  if (!homes.every(h => reach.has(R.door(h)) || t[R.door(h)] === "P") || t.some((k, i) => R.MARKS.has(k) && !reach.has(R.door(i)))) return null;
  const folk = homes.slice().sort((a, b) => R.dist(b, depot) - R.dist(a, depot))[0];
  const map = Array.from({length: rows}, (_, r) => t.slice(r * cols, r * cols + cols).join("")).join("/");
  return {map, cols, rows, folk};
}
