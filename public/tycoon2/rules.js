/* global module */
// Network Tycoon 2 (preview): the rules, kept pure so the level tool and tests run them in Node.
// Each level is a small town (up to 7 x 9 tiles) with a Depot and a fixed deck of pieces. The player holds three cards;
// playing one lays its lines on open ground touching the network, and the next card in the deck fills the slot. A
// home lights when a line runs past its front door (the tile below it) or a tower stands in one of the eight tiles
// around it. Light every home to clear the level; doing it in par (the fewest pieces, found by the solver here) earns
// three stars. Landmarks do one thing the moment they are lit: a fireworks stand lights every home in its row, a water wheel
// drops the bridges, a workshop deals a bonus piece. A closed loop of line lights everything inside it (towns with a park).
// Zoomly's lines block tiles, though rockets fly over them. Some daily towns have a signal reach (homes too far down the
// lines from the Depot or a booster stay dim). From level 3 on most levels also make a wish, a second goal that some in-par answer
// always grants. Undo and restart are free. Loaded as window.NT2Rules, or with require().
(function (root) {
  "use strict";
  let COLS = 7, ROWS = 9;
  const HINTS = 3;
  // Tile letters: . grass, = street, B bridge (all open ground); H home, S shop; T tree, W water; D Depot;
  // R Zoomly's depot, Z Zoomly's line, h a home Zoomly already has. F a fireworks stand, M a water wheel, V a raised bridge (water until a wheel
  // turns), K a workshop (its bonus piece is the level's gift), P a park.
  const GROUNDS = new Set([".", "=", "B"]), HOMES = new Set(["H", "S"]), MARKS = new Set(["F", "M", "K"]);
  const PIECES = {
    two: {name: "Short line", cells: [[0, 0], [1, 0]]},
    three: {name: "Long line", cells: [[0, 0], [1, 0], [2, 0]]},
    corner: {name: "Corner", cells: [[0, 0], [1, 0], [1, 1]]},
    tee: {name: "Tee", cells: [[0, 0], [1, 0], [2, 0], [1, 1]]},
    ell: {name: "Bend", cells: [[0, 0], [0, 1], [0, 2], [1, 2]]},
    zig: {name: "Zigzag", cells: [[0, 0], [1, 0], [1, 1], [2, 1]]},
    four: {name: "Long run", cells: [[0, 0], [1, 0], [2, 0], [3, 0]]},
    tower: {name: "Tower", cells: [[0, 0]], tower: 1},
    boost: {name: "Booster", cells: [[0, 0]], boost: true}
  };
  // The towns. Each brings one new idea; the levels themselves are in levels.js.
  const TOWNS = [
    {id: 1, name: "Maple Hollow", idea: "Run lines past front doors. Light a fireworks stand and its whole row lights up."},
    {id: 2, name: "Riverbend", idea: "Lines cross water on bridges. Light the water wheel to drop the raised ones."},
    {id: 3, name: "Tower Hill", idea: "A tower lights the homes in the eight tiles around it."},
    {id: 4, name: "Lantern Ridge", idea: "Run a line all the way around a park and everything inside lights up."},
    {id: 5, name: "Zoomly's Turf", idea: "Zoomly got here first. Go around their purple lines, or send rockets over them."},
    {id: 6, name: "Cogwheel Corner", idea: "Light the workshop and it makes you a bonus piece."}
  ];
  // Townsfolk: one home per level has a face, and lighting it tells a tiny story.
  const FOLKS = {
    rosa: {name: "Rosa", line: "Rosa's bakery takes card taps now. Warm bread for everyone!"},
    dev: {name: "Dev", line: "Dev can work from home now. No more long drive!"},
    okafor: {name: "the Okafors", line: "The Okafor kids just video-called Grandma!"},
    mei: {name: "Mei", line: "Mei's art shop is open online. First order already!"},
    hank: {name: "Hank", line: "Hank checks the weather from his tractor now."},
    novak: {name: "Lena and Theo", line: "Lena and Theo are streaming movie night!"}
  };

  const use = s => { COLS = s.cols; ROWS = s.rows; return s; };
  const idx = (c, r) => r * COLS + c, col = i => i % COLS, row = i => Math.floor(i / COLS);
  const inside = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  const around = i => { const c = col(i), r = row(i), out = []; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(c + dc, r + dr)) out.push(idx(c + dc, r + dr)); return out; };
  // A home's front door faces the player: the tile just below it.
  const door = i => row(i) + 1 < ROWS ? i + COLS : -1;
  const dist = (a, b) => Math.abs(col(a) - col(b)) + Math.abs(row(a) - row(b));
  // A tower lights the homes in the eight tiles around it.
  const covers = (tw, h) => Math.max(Math.abs(col(tw) - col(h)), Math.abs(row(tw) - row(h))) <= 1;
  // Small seeded random numbers (mulberry32), for the level tool.
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // A level ready to play: the town, an empty network, the first three cards in hand.
  function start(level) {
    const tiles = level.map.split("/").join("").split(""), deck = level.deck.slice();
    const s = {L: level, cols: level.cols, rows: level.rows, tiles, depot: tiles.indexOf("D"), deck, hand: deck.slice(0, 3), ptr: Math.min(3, deck.length),
      net: [], towers: [], boosts: [], used: 0, history: [], hints: HINTS, bridge: false};
    while (s.hand.length < 3) s.hand.push(null); if (level.gift) s.hand.push(null); // the fourth slot waits for the workshop
    return use(s);
  }
  // Turns a piece a quarter turn rot times and moves it so its top-left cell is at 0,0.
  function shape(kind, rot = 0) {
    let cells = PIECES[kind].cells.map(c => c.slice());
    for (let k = 0; k < ((rot % 4) + 4) % 4; k++) cells = cells.map(([c, r]) => [-r, c]);
    const mc = Math.min(...cells.map(c => c[0])), mr = Math.min(...cells.map(c => c[1]));
    return cells.map(([c, r]) => [c - mc, r - mr]);
  }
  // The tiles a piece covers with its top-left at tile `at`, or null if any falls off the board.
  function cover(s, kind, rot, at) { use(s); const out = []; for (const [dc, dr] of shape(kind, rot)) { const c = col(at) + dc, r = row(at) + dr; if (!inside(c, r)) return null; out.push(idx(c, r)); } return out; }
  // Ground a line can stand on: grass, streets, bridges, and raised bridges once they are down.
  const open = (s, i) => GROUNDS.has(s.tiles[i]) || s.tiles[i] === "V" && !!s.bridge;
  // Can this piece go here? Open ground only, nothing built there yet, touching the Depot or the player's lines.
  function canPlace(s, kind, rot, at) {
    const cells = cover(s, kind, rot, at); if (!cells) return false;
    const taken = new Set(s.net), own = new Set([s.depot, ...s.net]);
    if (cells.some(i => !open(s, i) || taken.has(i))) return false;
    return cells.some(i => around(i).some(j => own.has(j)));
  }
  // Every distinct place a piece fits, as [at, rot] pairs.
  function spots(s, kind) {
    use(s); const out = [], seen = new Set();
    for (let rot = 0; rot < 4; rot++) for (let at = 0; at < COLS * ROWS; at++) { if (!canPlace(s, kind, rot, at)) continue; const key = cover(s, kind, rot, at).sort((a, b) => a - b).join(","); if (seen.has(key)) continue; seen.add(key); out.push([at, rot]); }
    return out;
  }
  // How far each network tile is along the lines from the Depot or the nearest booster.
  function lineDistance(s, net = s.net, boosts = s.boosts) {
    use(s); const own = new Set([s.depot, ...net]), d = new Map(), q = [];
    for (const src of [s.depot, ...boosts]) { d.set(src, 0); q.push(src); }
    while (q.length) { const i = q.shift(); for (const j of around(i)) if (own.has(j) && !d.has(j)) { d.set(j, d.get(i) + 1); q.push(j); } }
    return d;
  }
  // Loops: the tiles your lines (with the Depot) go all the way around. A flood from the edge of the board that can't cross a
  // line, or squeeze between two that only touch at a corner, never reaches them. Homes, trees and water are not walls.
  function enclosed(s, net = s.net) {
    use(s); const own = new Set([s.depot, ...net]), out = new Set(), q = [], N = COLS * ROWS, add = i => { if (!own.has(i) && !out.has(i)) { out.add(i); q.push(i); } };
    for (let i = 0; i < N; i++) if (!col(i) || !row(i) || col(i) === COLS - 1 || row(i) === ROWS - 1) add(i);
    while (q.length) { const i = q.pop(), c = col(i), r = row(i); for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) if (inside(c + dc, r + dr)) add(idx(c + dc, r + dr)); }
    const ins = new Set(); if (out.size + own.size < N) for (let i = 0; i < N; i++) if (!own.has(i) && !out.has(i)) ins.add(i); return ins;
  }
  const special = s => s.special ??= s.tiles.some(k => MARKS.has(k) || k === "P");
  // Everything lit in a town with landmarks or a park, and what lit it: "line" (a line or tower, as ever), "loop" (it is inside a loop) or
  // "fire" (a lit fireworks stand is in its row). One can set off the next, so via also says in which wave it lit.
  function chain(s, net = s.net, towers = s.towers) {
    use(s); const own = new Set([s.depot, ...net]), ins = s.tiles.includes("P") ? enclosed(s, net) : new Set(), via = new Map(), things = []; s.tiles.forEach((k, i) => { if (HOMES.has(k) || MARKS.has(k)) things.push(i); });
    for (const i of things) if (own.has(door(i)) || towers.some(tw => covers(tw, i))) via.set(i, {k: "line", wave: 0}); else if (ins.has(i)) via.set(i, {k: "loop", wave: 1});
    const fires = [...via.keys()].filter(i => s.tiles[i] === "F");
    while (fires.length) { const f = fires.shift(), w = via.get(f).wave + 1; for (const i of things) if (row(i) === row(f) && !via.has(i)) { via.set(i, {k: "fire", from: f, wave: w}); if (s.tiles[i] === "F") fires.push(i); } }
    return {via, ins, stands: new Set([...via.keys()].filter(i => MARKS.has(s.tiles[i])))};
  }
  // Lit homes: a line at the front door or a tower beside it, and, with a signal reach, close enough along the lines.
  // Also returns the homes that are reached but too far (dim), for drawing.
  function light(s, net = s.net, towers = s.towers, boosts = s.boosts) {
    if (special(s)) return {lit: new Set([...chain(s, net, towers).via.keys()].filter(i => HOMES.has(s.tiles[i]))), dim: new Set()};
    use(s); const own = new Set([s.depot, ...net]), reach = s.L.reach || 0, d = reach ? lineDistance(s, net, boosts) : null, lit = new Set(), dim = new Set();
    s.tiles.forEach((k, i) => { if (!HOMES.has(k)) return; let best = Infinity, hit = false;
      if (own.has(door(i))) { hit = true; best = d ? d.get(door(i)) ?? Infinity : 0; }
      for (const tw of towers) if (covers(tw, i)) { hit = true; best = Math.min(best, d ? d.get(tw) ?? Infinity : 0); }
      if (!hit) return; if (!reach || best <= reach) lit.add(i); else dim.add(i); });
    return {lit, dim};
  }
  const lit = s => light(s).lit;
  const total = s => s.tiles.filter(k => HOMES.has(k)).length;
  const done = s => lit(s).size >= total(s);
  // Homes that would newly light if this piece went here (for the +N preview).
  function wouldLight(s, kind, rot, at) {
    const cells = cover(s, kind, rot, at) || [], p = PIECES[kind], before = lit(s);
    const after = light(s, [...s.net, ...cells], p.tower ? [...s.towers, ...cells] : s.towers, p.boost ? [...s.boosts, ...cells] : s.boosts).lit;
    return [...after].filter(h => !before.has(h));
  }
  // Plays the card in a hand slot. The next deck card fills the slot. Returns what happened, for the page to celebrate.
  function place(s, slot, rot, at) {
    const kind = s.hand[slot]; if (!kind || !canPlace(s, kind, rot, at)) return null;
    const before = lit(s), cells = cover(s, kind, rot, at), p = PIECES[kind], marks = special(s) ? chain(s).stands : null;
    s.history.push({slot, kind, rot, at, ptr: s.ptr, bridge: s.bridge, hand: s.hand.slice(), n: cells.length, lit: []});
    s.net.push(...cells); if (p.tower) s.towers.push(...cells); if (p.boost) s.boosts.push(...cells);
    s.hand[slot] = slot < 3 && s.ptr < s.deck.length ? s.deck[s.ptr++] : null; s.used++;
    // A water wheel that starts turning drops the bridges; a workshop that opens puts its bonus piece in the fourth slot.
    if (marks) for (const i of chain(s).stands) if (!marks.has(i)) { if (s.tiles[i] === "M") s.bridge = true; if (s.tiles[i] === "K") s.hand[3] = s.L.gift; }
    const now = lit(s), newly = [...now].filter(h => !before.has(h)), lost = [...before].filter(h => !now.has(h));
    s.history[s.history.length - 1].lit = newly;
    const folk = s.L.folk >= 0 && newly.includes(s.L.folk) ? s.L.folkName : null;
    return {kind, cells, lit: newly, lost, folk, done: now.size >= total(s), stuck: stuck(s)};
  }
  // Takes back the last piece: the network, the hand and the deck go back exactly as they were.
  function undo(s) {
    const h = s.history.pop(); if (!h) return null; use(s);
    const cells = s.net.splice(s.net.length - h.n, h.n), drop = new Set(cells);
    s.towers = s.towers.filter(i => !drop.has(i)); s.boosts = s.boosts.filter(i => !drop.has(i));
    s.hand = h.hand; s.ptr = h.ptr; s.bridge = h.bridge; s.used--;
    return {cells, kind: h.kind};
  }
  const next = s => s.deck.slice(s.ptr, s.ptr + 3);
  const left = s => s.hand.filter(Boolean).length + Math.max(0, s.deck.length - s.ptr);
  // Nothing in hand fits anywhere (and the town isn't lit yet): undo or restart.
  const stuck = s => !done(s) && s.hand.every(k => !k || !spots(s, k).length);
  const stars = s => !done(s) ? 0 : s.used <= s.L.par ? 3 : s.used <= s.L.par + 1 ? 2 : 1;

  // ---- wishes: one extra goal per level, on top of lighting every home ----
  // bone: run a line over the buried biscuit. flowers: finish without building on any flower tile. big: light n homes
  // with one piece. first: light the townsfolk's home within the first `by` pieces. Undo takes a wish back too, because
  // the answer is worked out from the pieces on the board.
  // "met", "open" (still possible), "lost" (undo to get it back), or null when the level has no wish.
  function wishState(s) {
    const w = s.L.wish; if (!w) return null;
    if (w.k === "bone") return s.net.includes(w.at) ? "met" : "open";
    if (w.k === "flowers") return w.at.some(i => s.net.includes(i)) ? "lost" : done(s) ? "met" : "open";
    if (w.k === "big") return s.history.some(h => h.lit.length >= w.n) ? "met" : "open";
    const n = s.history.findIndex(h => h.lit.includes(s.L.folk)); return n >= 0 && n < w.by ? "met" : s.used >= w.by ? "lost" : "open";
  }
  // The wish in words. Short fits the chip on the town; long is what Mack or Pooch says.
  function wishText(L) {
    const w = L.wish; if (!w) return null; const who = FOLKS[L.folkName].name, whose = who.endsWith("s") ? who + "\u2019" : who + "\u2019s";
    if (w.k === "bone") return {short: "Dig up the biscuit", long: "There\u2019s a biscuit buried here! Run a line over it to dig it up."};
    if (w.k === "flowers") return {short: "Keep the flowers", long: "Those flowers took all spring. Light the town without building on them."};
    if (w.k === "big") return {short: `Light ${w.n} with one piece`, long: `Can you light ${w.n} homes with a single piece?`};
    const cap = whose[0].toUpperCase() + whose.slice(1);
    return {short: `${cap} home by piece ${w.by}`, long: `The home with the star is ${whose}. Light it with one of your first ${w.by} pieces.`};
  }

  // ---- solver (the level tool's par and the page's hints) ----
  const copy = s => ({L: s.L, cols: s.cols, rows: s.rows, tiles: s.tiles, depot: s.depot, deck: s.deck, hand: s.hand.slice(), ptr: s.ptr, net: s.net.slice(), towers: s.towers.slice(), boosts: s.boosts.slice(), used: s.used, history: [], hints: s.hints, bridge: s.bridge, special: s.special});
  // How far a dark home is from being lit the long way round: by a fireworks stand in its row, or by finishing a loop around
  // it. A home no line can reach counts only these.
  function detour(s, h, own) {
    let m = GROUNDS.has(s.tiles[door(h)]) ? 99 : 9; s.tiles.forEach((k, i) => { if (k === "F" && row(i) === row(h) && GROUNDS.has(s.tiles[door(i)])) for (const o of own) m = Math.min(m, dist(o, door(i))); });
    if (s.tiles.includes("P")) { let n = 0; for (const o of own) if (Math.max(Math.abs(col(o) - col(h)), Math.abs(row(o) - row(h))) <= 2) n++; m = Math.min(m, Math.max(1, 9 - n)); } return m;
  }
  // How promising a position is: homes lit first, then how close the lines are to the dark front doors.
  function rate(s) {
    const {lit: on, dim} = light(s), own = [s.depot, ...s.net]; let far = 0; use(s);
    s.tiles.forEach((k, i) => { if (!HOMES.has(k) || on.has(i)) return; let m = 99; const d = door(i); for (const o of own) m = Math.min(m, dist(o, d), covers(o, i) ? 0 : 99); if (special(s)) m = Math.min(m, detour(s, i, own)); far += Math.min(m, 9) + (dim.has(i) ? 2 : 0); });
    let marks = 0; if (special(s)) { const lit = chain(s).stands; s.tiles.forEach((k, i) => { if (k !== "M" && k !== "K") return; if (lit.has(i)) { marks++; return; } let m = 9; for (const o of own) m = Math.min(m, dist(o, door(i))); far += m; }); }
    return (on.size + marks) * 100 - far * 6 - s.net.length * 2;
  }
  // Beam search for a way to light every home with as few pieces as possible from here. Returns the moves
  // (hand slot, turn, tile) or null. width is how many positions it keeps at each step.
  function solve(s0, width = 120) {
    let beam = [{s: copy(s0), moves: []}];
    const maxDepth = s0.hand.filter(Boolean).length + s0.deck.length - s0.ptr + (s0.L.gift ? 1 : 0);
    for (let depth = 0; depth < maxDepth; depth++) {
      const kids = [], seen = new Set();
      for (const {s, moves} of beam) {
        const tried = new Set();
        s.hand.forEach((kind, slot) => { const card = kind + (slot > 2 ? "+" : ""); if (!kind || tried.has(card)) return; tried.add(card); // the bonus piece draws no new card
          for (const [at, rot] of spots(s, kind)) { const c = copy(s); place(c, slot, rot, at); c.history = [];
            const key = c.net.slice().sort((a, b) => a - b).join(",") + "|" + c.towers + "|" + c.hand.slice(0, 3).sort().join(",") + "+" + (c.hand[3] || "") + "|" + c.ptr;
            if (seen.has(key)) continue; seen.add(key); const m = moves.concat([[slot, rot, at]]);
            if (done(c)) return kids.push({s: c, moves: m, win: true}); kids.push({s: c, moves: m, v: rate(c)}); } });
      }
      const win = kids.find(k => k.win); if (win) return win.moves;
      if (!kids.length) return null;
      kids.sort((a, b) => b.v - a.v); beam = kids.slice(0, width);
    }
    return null;
  }
  // The greedy player: always the card and spot that light the most homes right now. Used to keep only levels where
  // thinking ahead pays. Returns the pieces it needed, or Infinity if it gets stuck.
  function greedy(level) {
    const s = start(level);
    while (!done(s)) { let best = null;
      s.hand.forEach((kind, slot) => { if (!kind) return; for (const [at, rot] of spots(s, kind)) { const v = wouldLight(s, kind, rot, at).length * 10 - cover(s, kind, rot, at).length * .1; if (!best || v > best.v) best = {slot, rot, at, v}; } });
      if (!best) return Infinity; place(s, best.slot, best.rot, best.at); }
    return s.used;
  }

  const api = {HINTS, GROUNDS, HOMES, MARKS, PIECES, TOWNS, FOLKS, use, idx, col, row, inside, around, door, dist, covers, rng, start, shape, cover, open, canPlace, spots, lineDistance, light, lit, total, done,
    enclosed, special, chain, detour, wouldLight, place, undo, wishState, wishText, next, left, stuck, stars, copy, solve, greedy};
  if (typeof module === "object" && module.exports) module.exports = api; else root.NT2Rules = api;
})(typeof self !== "undefined" ? self : this);
