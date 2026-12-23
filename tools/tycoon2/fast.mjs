// A quick solver for the level tools: the same rules as public/tycoon2/rules.js, with the board held as bits (two
// 32-bit halves), so it can keep thousands of positions where the page's own solver keeps a hundred. It finds the
// fewest pieces AND every in-par answer it meets, which is what the wishes are chosen from. Tools only; never served.
//   answers(level, width)  -> {par, wins: [{moves, net:Set, litAt:Map(home -> step), big}]} or null
//   casual(level, games)   -> how often a player who just lights something each turn finishes (0 to 1)
import {createRequire} from "node:module";
const R = createRequire(import.meta.url)("../../public/tycoon2/rules.js");
const KINDS = Object.keys(R.PIECES);
const bit = i => i < 32 ? [1 << i, 0] : [0, 1 << (i - 32)], mask = a => { let lo = 0, hi = 0; for (const i of a) { const [l, h] = bit(i); lo |= l; hi |= h; } return [lo, hi]; };

// Everything about a level that never changes while it is played.
function board(L) {
  const s = R.start(L), N = L.cols * L.rows, open = s.tiles.map(k => R.GROUNDS.has(k) || k === "V" && s.tiles.includes("M")), draw = s.tiles.map(k => k === "V"), homes = s.tiles.map((k, i) => R.HOMES.has(k) ? i : -1).filter(i => i >= 0);
  const adj = Array.from({length: N}, (_, i) => mask(R.around(i))), put = {};
  for (const kind of new Set([...L.deck, ...(L.gift ? [L.gift] : [])])) { const seen = new Set(); put[kind] = [];
    for (let rot = 0; rot < 4; rot++) for (let at = 0; at < N; at++) { const cells = R.cover(s, kind, rot, at); if (!cells || !cells.every(i => open[i])) continue; const key = cells.slice().sort((a, b) => a - b).join(); if (seen.has(key)) continue; seen.add(key);
      const [lo, hi] = mask(cells); let al = 0, ah = 0; for (const i of cells) { al |= adj[i][0]; ah |= adj[i][1]; } put[kind].push({rot, at, cells, lo, hi, al, ah, wet: cells.some(i => draw[i])}); } }
  const H = homes.map(h => { const [dl, dh] = mask([R.door(h)]), [nl, nh] = mask(s.tiles.map((_, i) => i).filter(i => R.covers(i, h))); return {h, dl, dh, nl, nh, far: Array.from({length: N}, (_, i) => Math.min(R.dist(i, R.door(h)), R.covers(i, h) ? 0 : 99, 9))}; });
  // Landmarks (stands, wheels, workshops) and loops. Landmarks are kept after the homes, each with its row as bits.
  const F = s.tiles.map((k, i) => R.MARKS.has(k) ? i : -1).filter(i => i >= 0), special = R.special(s), rowOf = i => Math.floor(i / L.cols);
  const things = [...homes, ...F], T = things.map(h => { const [dl, dh] = mask([R.door(h)]), [nl, nh] = mask(s.tiles.map((_, i) => i).filter(i => R.covers(i, h))), [bl, bh] = bit(h); return {h, dl, dh, nl, nh, bl, bh, k: s.tiles[h], row: things.reduce((m, x, k) => rowOf(x) === rowOf(h) ? m | 1 << k : m, 0)}; });
  const adj8 = Array.from({length: N}, (_, i) => mask(s.tiles.map((_, j) => j).filter(j => j !== i && Math.max(Math.abs(i % L.cols - j % L.cols), Math.abs(rowOf(i) - rowOf(j))) <= 1))), edge = mask(s.tiles.map((_, i) => i).filter(i => !(i % L.cols) || i % L.cols === L.cols - 1 || !rowOf(i) || rowOf(i) === L.rows - 1)), full = mask(s.tiles.map((_, i) => i));
  if (special) H.forEach(x => { x.det = own => R.detour(s, x.h, own); });
  return {L, N, put, H, adj, adj8, edge, full, special, T, nH: homes.length, noLoop: !!L.noLoop || !s.tiles.includes("P"), wheels: L.noWheel ? 0 : things.reduce((m, x, k) => s.tiles[x] === "M" ? m | 1 << k : m, 0), shops: L.noGift ? 0 : things.reduce((m, x, k) => s.tiles[x] === "K" ? m | 1 << k : m, 0), noFire: !!L.noFire, depot: s.depot, d: bit(s.depot), all: (1 << H.length) - 1};
}
// Which homes are lit, as bits in the order of B.H.
function litBits(B, lo, hi, tl, th, bl, bh) {
  if (B.special) { if (B.L.noTower) tl = th = 0; const ol = lo | B.d[0], oh = hi | B.d[1]; let out = 0;
    for (let k = 0; k < B.T.length; k++) { const h = B.T[k]; if ((h.dl & ol) | (h.dh & oh) | (h.nl & tl) | (h.nh & th)) out |= 1 << k; }
    if (!B.noLoop) { let sl = B.edge[0] & ~ol, sh = B.edge[1] & ~oh, fl = sl, fh = sh; while (fl | fh) { let gl = 0, gh = 0; for (let v = fl; v; v &= v - 1) { const a = B.adj8[31 - Math.clz32(v & -v)]; gl |= a[0]; gh |= a[1]; } for (let v = fh; v; v &= v - 1) { const a = B.adj8[63 - Math.clz32(v & -v)]; gl |= a[0]; gh |= a[1]; } fl = gl & ~ol & ~sl; fh = gh & ~oh & ~sh; sl |= fl; sh |= fh; }
      const il = B.full[0] & ~ol & ~sl, ih = B.full[1] & ~oh & ~sh; if (il | ih) for (let k = 0; k < B.T.length; k++) if ((B.T[k].bl & il) | (B.T[k].bh & ih)) out |= 1 << k; }
    if (!B.noFire) for (let more = true; more;) { more = false; for (let k = B.nH; k < B.T.length; k++) if (B.T[k].k === "F" && out >> k & 1 && (out | B.T[k].row) !== out) { out |= B.T[k].row; more = true; } }
    return out; }
  if (B.L.noTower) tl = th = 0; let nl = lo | B.d[0], nh = hi | B.d[1]; const reach = B.L.reach || 0;
  if (reach) { const ol = nl, oh = nh; nl = B.d[0] | bl; nh = B.d[1] | bh; let fl = nl, fh = nh;
    for (let k = 0; k < reach && (fl | fh); k++) { let gl = 0, gh = 0; for (let v = fl; v; v &= v - 1) { const a = B.adj[31 - Math.clz32(v & -v)]; gl |= a[0]; gh |= a[1]; } for (let v = fh; v; v &= v - 1) { const a = B.adj[63 - Math.clz32(v & -v)]; gl |= a[0]; gh |= a[1]; } fl = gl & ol & ~nl; fh = gh & oh & ~nh; nl |= fl; nh |= fh; }
    tl &= nl; th &= nh; }
  let out = 0; for (let k = 0; k < B.H.length; k++) { const h = B.H[k]; if ((h.dl & nl) | (h.dh & nh) | (h.nl & tl) | (h.nh & th)) out |= 1 << k; } return out;
}
const count = v => { let n = 0; for (; v; v &= v - 1) n++; return n; };
const root = B => ({lo: 0, hi: 0, tl: 0, th: 0, bl: 0, bh: 0, hand: B.L.deck.slice(0, 3), ptr: Math.min(3, B.L.deck.length), lit: 0, on: 0, tiles: [B.depot], up: null, move: null});
// Plays one card; null if it doesn't fit.
function play(B, s, slot, p) {
  if ((p.lo & (s.lo | B.d[0])) | (p.hi & (s.hi | B.d[1])) || !((p.al & (s.lo | B.d[0])) | (p.ah & (s.hi | B.d[1])))) return null;
  if (p.wet && !(s.on & B.wheels)) return null;
  const kind = s.hand[slot], k = R.PIECES[kind], hand = s.hand.slice(); hand[slot] = slot < 3 && s.ptr < B.L.deck.length ? B.L.deck[s.ptr] : null;
  const c = {lo: s.lo | p.lo, hi: s.hi | p.hi, tl: s.tl, th: s.th, bl: s.bl, bh: s.bh, hand, ptr: slot < 3 ? Math.min(B.L.deck.length, s.ptr + 1) : s.ptr, lit: 0, on: 0, tiles: null, up: s, move: [slot, p.rot, p.at], p};
  if (k.tower) { c.tl |= p.lo; c.th |= p.hi; } if (k.boost) { c.bl |= p.lo; c.bh |= p.hi; }
  c.on = litBits(B, c.lo, c.hi, c.tl, c.th, c.bl, c.bh); c.lit = c.on & B.all; if (B.shops & c.on & ~s.on) c.hand[3] = B.L.gift; return c;
}
export function answers(L, width = 3000, maxPar = 99) {
  const B = board(L); let beam = [root(B)];
  for (let depth = 1; depth <= Math.min(maxPar, L.deck.length + (L.gift ? 1 : 0)); depth++) {
    const kids = [], wins = [], seen = new Set();
    for (const s of beam) { const tried = new Set();
      s.hand.forEach((kind, slot) => { const card = kind + (slot > 2 ? "+" : ""); if (!kind || tried.has(card)) return; tried.add(card);
        for (const p of B.put[kind]) { const c = play(B, s, slot, p); if (!c) continue; const win = c.lit === B.all;
          // Two orders of the same pieces are kept apart for wins (a wish can depend on the order), not for positions.
          if (win) { wins.push(c); continue; }
          let key = c.lo + "," + c.hi + "," + c.tl + "," + c.th + "," + c.bl + "," + c.bh + "," + c.ptr + ","; key += (c.hand[3] || "") + c.hand.slice(0, 3).map(k => KINDS.indexOf(k)).sort((a, b) => a - b).join("."); if (seen.has(key)) continue; seen.add(key);
          c.tiles = s.tiles.concat(p.cells); let far = 0; for (let k = 0; k < B.H.length; k++) if (!(c.lit >> k & 1)) { let m = 9; const h = B.H[k], f = h.far; for (const i of c.tiles) if (f[i] < m) m = f[i]; if (h.det) m = Math.min(m, h.det(c.tiles)); far += m; }
          for (let k = B.nH; k < B.T.length; k++) if (B.T[k].k !== "F" && !(c.on >> k & 1)) { let m = 9; for (const i of c.tiles) m = Math.min(m, R.dist(i, R.door(B.T[k].h))); far += m; }
          c.v = (count(c.lit) + count(c.on & (B.wheels | B.shops))) * 100 - far * 6 - c.tiles.length * 2; kids.push(c); } }); }
    if (wins.length) return {par: depth, wins: wins.map(w => { const chain = []; for (let c = w; c.up; c = c.up) chain.unshift(c); const litAt = new Map(), net = new Set(); let big = 0;
      chain.forEach((c, n) => { const fresh = c.lit & ~c.up.lit; big = Math.max(big, count(fresh)); B.H.forEach((h, k) => { if (fresh >> k & 1 && !litAt.has(h.h)) litAt.set(h.h, n + 1); }); c.p.cells.forEach(i => net.add(i)); });
      return {moves: chain.map(c => c.move), net, litAt, big}; })};
    if (!kids.length) return null; kids.sort((a, b) => b.v - a.v); beam = kids.slice(0, width);
  }
  return null;
}
// A relaxed player: any move that lights something, else any move that fits. No undo, no planning.
export function casual(L, games = 200, seed = 1) {
  const B = board(L), rnd = R.rng(seed); let won = 0;
  for (let g = 0; g < games; g++) { let s = root(B); for (;;) { const good = [], any = []; s.hand.forEach((kind, slot) => { if (kind) for (const p of B.put[kind]) { const c = play(B, s, slot, p); if (c) (count(c.on) > count(s.on) ? good : any).push(c); } }); const a = good.length ? good : any; if (!a.length) break; s = a[Math.floor(rnd() * a.length)]; if (s.lit === B.all) { won++; break; } } }
  return won / games;
}
