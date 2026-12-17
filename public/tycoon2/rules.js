/* global module */
// Network Tycoon 2 (preview): the rules, kept pure so tests/tycoon2-rules.test.mjs can play whole seasons in Node.
// A town is a 7 x 9 grid. Each day the player picks 3 pieces (one of three cards each time) and lays them on open
// ground touching their lines; a home lights up when a line runs past its door (or a tower stands near it). Nights,
// the rival (Zoomly) grows its own lines and claims homes nobody has lit. On Speed Wave days, homes too far down
// a line from the Depot (or a booster) go slow and don't count until a booster reaches them. Loaded as a plain
// script (window.NT2Rules) by the page and with require() by the tests.
(function (root) {
  "use strict";
  const COLS = 7, ROWS = 9, SLOW_DIST = 4, RIVAL_STEPS = 3, PICKS_PER_DAY = 2, REROLL_COST = 2, EXTRA_COST = 4, FOLK_WRENCHES = 2, STREET_WRENCHES = 2, HINTS = 3;
  // Tile letters: . ground, H home, S shop, T tree, W water, B bridge (ground over water), D Depot, R rival depot.
  const GROUNDS = new Set([".", "B"]), HOMES = new Set(["H", "S"]);
  // Pieces, as cells [col,row]. Lines join the network; a tower lights homes around it; a booster is a mini Depot.
  const PIECES = {
    two: {name: "Short line", cells: [[0, 0], [1, 0]]},
    three: {name: "Long line", cells: [[0, 0], [1, 0], [2, 0]]},
    corner: {name: "Corner", cells: [[0, 0], [1, 0], [1, 1]]},
    tee: {name: "Tee", cells: [[0, 0], [1, 0], [2, 0], [1, 1]]},
    ell: {name: "Bend", cells: [[0, 0], [0, 1], [0, 2], [1, 2]]},
    zig: {name: "Zigzag", cells: [[0, 0], [1, 0], [1, 1], [2, 1]]},
    tower: {name: "Tower", cells: [[0, 0]], tower: 1},
    boost: {name: "Booster", cells: [[0, 0]], boost: true}
  };
  // The seasons. Each adds one idea: Riverbend brings the rival, Hilltop brings Speed Waves. After that, endless towns.
  const SEASONS = [
    {id: 1, name: "Maple Hollow", days: 3, homes: 14, river: false, rival: false, waves: [], stars: [8, 11, 14], folks: ["rosa", "dev"],
      intro: "Two pieces a day, and not enough for every home. Run lines past the front doors that matter most!"},
    {id: 2, name: "Riverbend", days: 5, homes: 15, river: true, rival: true, waves: [], stars: [8, 11, 13], folks: ["okafor", "mei"],
      intro: "Zoomly arrives tomorrow night. Reach the far homes first!"},
    {id: 3, name: "Hilltop Heights", days: 5, homes: 16, river: false, rival: true, waves: [3], stars: [8, 10, 12], folks: ["hank", "novak"],
      intro: "Speed Waves are coming. Boosters keep far homes fast."}
  ];
  const ENDLESS = {id: 0, name: "Endless towns", days: 5, homes: 16, river: true, rival: true, waves: [3], stars: [8, 10, 12], folks: ["rosa", "hank"], intro: "A brand new town. How bright can you make it?"};
  // Townsfolk: a home with a face. Lighting it tells a tiny story.
  const FOLKS = {
    rosa: {name: "Rosa", line: "Rosa's bakery takes card taps now. Warm bread for everyone!"},
    dev: {name: "Dev", line: "Dev can work from home now. No more long drive!"},
    okafor: {name: "the Okafors", line: "The Okafor kids just video-called Grandma!"},
    mei: {name: "Mei", line: "Mei's art shop is open online. First order already!"},
    hank: {name: "Hank", line: "Hank checks the weather from his tractor now."},
    novak: {name: "Lena and Theo", line: "Lena and Theo are streaming movie night!"}
  };
  const idx = (c, r) => r * COLS + c, col = i => i % COLS, row = i => Math.floor(i / COLS);
  const inside = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  // The four neighbours of a tile, as indexes.
  const around = i => { const c = col(i), r = row(i), out = []; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(c + dc, r + dr)) out.push(idx(c + dc, r + dr)); return out; };
  // Small seeded random numbers (mulberry32), so a season's town is the same for everyone.
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const seasonDef = n => SEASONS[n - 1] || ENDLESS;
  // Every home's front door faces the camera: the tile just below it. A line must run past the door to light it.
  const door = i => row(i) + 1 < ROWS ? i + COLS : -1;

  // Builds a town for a season: the Depot near the bottom, homes in little neighbourhoods, trees, a river with two
  // bridges in Riverbend, Zoomly's depot in a top corner. Retries until every home can be reached over open ground.
  function makeTown(def, seed) {
    for (let tries = 0; tries < 400; tries++) {
      const rand = rng(seed * 7919 + tries * 104729 + def.id), t = Array(COLS * ROWS).fill("."), pick = a => a[Math.floor(rand() * a.length)];
      // Streets: three across (the Depot's row and two more), joined by short streets up the board. Homes sit just
      // above the streets across, so every front door opens onto one. The river (Riverbend) runs through a spare row
      // and the streets up the board cross it on bridges.
      const plan = rand() < .5 ? {across: [8, 5, 2], river: 3} : {across: [8, 6, 3], river: 4};
      const depot = idx(3, ROWS - 1), street = new Set(), ups = [];
      for (const r of plan.across) { const c0 = r === 8 ? 0 : Math.floor(rand() * 2), c1 = r === 8 ? COLS - 1 : COLS - 1 - Math.floor(rand() * 2); for (let c = c0; c <= c1; c++) street.add(idx(c, r)); }
      for (let k = 0; k < plan.across.length - 1; k++) { const lo = plan.across[k], hi = plan.across[k + 1], n = rand() < .5 ? 1 : 2, cs = new Set(); while (cs.size < n) cs.add(1 + Math.floor(rand() * (COLS - 2)));
        for (const c of cs) { ups.push(c); for (let r = hi; r <= lo; r++) street.add(idx(c, r)); } }
      if (def.river) for (let c = 0; c < COLS; c++) { const i = idx(c, plan.river); t[i] = street.has(i) ? "B" : "W"; }
      t[depot] = "D";
      // Zoomly starts in a top corner, a little way from the nearest street, so the race is fair.
      let rival = -1; if (def.rival) { rival = idx(rand() < .5 ? 0 : COLS - 1, 0); t[rival] = "R"; street.delete(rival); }
      const near = new Set([depot, ...around(depot), depot - COLS - 1, depot - COLS + 1, ...(rival >= 0 ? [rival, ...around(rival)] : [])]); // room to start from
      const free = () => t.map((k, i) => k === "." && !near.has(i) ? i : -1).filter(i => i >= 0);
      const doors = new Set(), spots = t.map((k, i) => k === "." && i !== rival && !near.has(i) && !street.has(i) && street.has(door(i)) ? i : -1).filter(i => i >= 0);
      let homes = 0; while (homes < def.homes && spots.length) { const i = spots.splice(Math.floor(rand() * spots.length), 1)[0]; t[i] = rand() < .18 ? "S" : "H"; doors.add(door(i)); homes++; }
      for (let k = 0, n = 4 + Math.floor(rand() * 3); k < n; k++) { const f = free().filter(i => !street.has(i)); if (f.length) t[pick(f)] = "T"; }
      // Every door must be reachable over open ground from the Depot.
      const reach = new Set([depot]), q = [depot]; while (q.length) { const i = q.shift(); for (const j of around(i)) if (!reach.has(j) && GROUNDS.has(t[j])) { reach.add(j); q.push(j); } }
      // Zoomly must be able to reach the streets too, or there is no race.
      let ok = [...doors].every(d => reach.has(d));
      if (ok && rival >= 0) { const rr = new Set([rival]), rq = [rival]; while (rq.length) { const i = rq.shift(); for (const j of around(i)) if (!rr.has(j) && GROUNDS.has(t[j])) { rr.add(j); rq.push(j); } } ok = [...doors].some(d => rr.has(d)); }
      if (!ok || homes < def.homes) continue;
      // Townsfolk live in the two homes farthest from the Depot, in different neighbourhoods when possible.
      const hs = t.map((k, i) => HOMES.has(k) ? i : -1).filter(i => i >= 0).sort((a, b) => dist(b, depot) - dist(a, depot));
      const folks = {}; folks[hs[0]] = def.folks[0]; const second = hs.find(i => i !== hs[0] && dist(i, hs[0]) > 3) ?? hs[1]; folks[second] = def.folks[1];
      return {tiles: t, depot, rival, folks, seed, street: [...street].sort((a, b) => a - b)};
    }
    throw new Error("no town for seed " + seed);
  }
  const dist = (a, b) => Math.abs(col(a) - col(b)) + Math.abs(row(a) - row(b));
  // A tower lights the homes in the eight tiles around it.
  const covers = (tw, h) => Math.max(Math.abs(col(tw) - col(h)), Math.abs(row(tw) - row(h))) <= PIECES.tower.tower;

  // A fresh season: the town, no lines yet, day 1 morning.
  function newSeason(n, seed = n * 1000 + 7) {
    const def = seasonDef(n), town = makeTown(def, seed);
    return {season: n, seed, day: 1, pick: 0, tiles: town.tiles, depot: town.depot, rival: town.rival, folks: town.folks, street: town.street,
      net: [], towers: [], boosts: [], rivalNet: town.rival >= 0 ? [town.rival] : [], owned: [], claimed: [], wrenches: 0, deals: 0, hand: [], next: [], extra: 0, done: false, log: [], hints: HINTS};
  }

  // Turns a piece's cells a quarter turn k times and moves them so the top-left cell is at 0,0.
  function shape(kind, rot = 0) {
    let cells = PIECES[kind].cells.map(c => c.slice());
    for (let k = 0; k < ((rot % 4) + 4) % 4; k++) cells = cells.map(([c, r]) => [-r, c]);
    const mc = Math.min(...cells.map(c => c[0])), mr = Math.min(...cells.map(c => c[1]));
    return cells.map(([c, r]) => [c - mc, r - mr]);
  }
  // The tiles a piece would cover with its top-left at tile `at`, or null if any falls off the board.
  function cover(kind, rot, at) { const out = []; for (const [dc, dr] of shape(kind, rot)) { const c = col(at) + dc, r = row(at) + dr; if (!inside(c, r)) return null; out.push(idx(c, r)); } return out; }
  // Network tiles the player owns, including the Depot.
  const mine = s => new Set([s.depot, ...s.net]);
  // Can this piece go here? Open ground only, nothing already built, and touching the player's lines.
  function canPlace(s, kind, rot, at) {
    const cells = cover(kind, rot, at); if (!cells) return false;
    const taken = new Set([...s.net, ...s.rivalNet]), own = mine(s);
    if (cells.some(i => !GROUNDS.has(s.tiles[i]) || taken.has(i))) return false;
    return cells.some(i => around(i).some(j => own.has(j)));
  }
  // Every place a piece fits, as [at, rot] pairs (no repeats for shapes that look the same turned).
  function spots(s, kind) {
    const out = [], seen = new Set();
    for (let rot = 0; rot < 4; rot++) for (let at = 0; at < COLS * ROWS; at++) { if (!canPlace(s, kind, rot, at)) continue; const key = cover(kind, rot, at).sort((a, b) => a - b).join(","); if (seen.has(key)) continue; seen.add(key); out.push([at, rot]); }
    return out;
  }
  // Homes the player's lines and towers reach right now (claimed homes are Zoomly's for good).
  function reached(s, net = s.net, towers = s.towers) {
    const own = new Set([s.depot, ...net]), claimed = new Set(s.claimed), out = new Set();
    s.tiles.forEach((k, i) => { if (!HOMES.has(k) || claimed.has(i)) return; if (own.has(door(i)) || towers.some(tw => covers(tw, i))) out.add(i); });
    return out;
  }
  // Homes that would light if this piece went here (for the glowing preview).
  function wouldLight(s, kind, rot, at) {
    const cells = cover(kind, rot, at) || [], net = [...s.net, ...cells], towers = PIECES[kind].tower ? [...s.towers, ...cells] : s.towers, owned = new Set(s.owned);
    return [...reached(s, net, towers)].filter(i => !owned.has(i));
  }
  // How far each network tile is along the lines from the Depot or the nearest booster.
  function lineDistance(s) {
    const own = mine(s), d = new Map(), q = [];
    for (const src of [s.depot, ...s.boosts]) { d.set(src, 0); q.push(src); }
    while (q.length) { const i = q.shift(); for (const j of around(i)) if (own.has(j) && !d.has(j)) { d.set(j, d.get(i) + 1); q.push(j); } }
    return d;
  }
  const waveOn = s => seasonDef(s.season).waves.some(w => s.day >= w);
  // Lit homes that are slow during a Speed Wave: every line and tower that reaches them is too far from a source.
  function slowHomes(s) {
    if (!waveOn(s)) return [];
    const d = lineDistance(s), own = mine(s);
    return s.owned.filter(h => { let best = own.has(door(h)) ? d.get(door(h)) ?? 1e9 : 1e9; for (const tw of s.towers) if (covers(tw, h)) best = Math.min(best, d.get(tw) ?? 1e9); return best > SLOW_DIST; });
  }
  // Bright homes are the score: lit and not slow.
  const score = s => s.owned.length - slowHomes(s).length;
  const stars = s => seasonDef(s.season).stars.filter(n => score(s) >= n).length;
  const totalHomes = s => s.tiles.filter(k => HOMES.has(k)).length;

  // A neighbourhood is a group of homes touching (corners count). Lighting all of one is a "whole street".
  function streets(s) {
    const homes = s.tiles.map((k, i) => HOMES.has(k) ? i : -1).filter(i => i >= 0), left = new Set(homes), out = [];
    while (left.size) { const first = left.values().next().value, group = [first], q = [first]; left.delete(first);
      while (q.length) { const i = q.shift(); for (const j of [...left]) if (Math.abs(col(i) - col(j)) <= 1 && Math.abs(row(i) - row(j)) <= 1) { left.delete(j); group.push(j); q.push(j); } }
      if (group.length >= 2) out.push(group); }
    return out;
  }

  // Lays a piece. Returns what happened, for the page to celebrate: the cells, homes newly lit, any townsfolk,
  // any whole streets finished and the wrenches earned.
  function place(s, kind, rot, at) {
    if (s.done || !canPlace(s, kind, rot, at)) return null;
    const cells = cover(kind, rot, at), before = new Set(s.owned), streetsBefore = streets(s).filter(g => g.every(h => before.has(h))).length;
    s.net.push(...cells); if (PIECES[kind].tower) s.towers.push(...cells); if (PIECES[kind].boost) s.boosts.push(...cells);
    const lit = [...reached(s)].filter(h => !before.has(h)); s.owned.push(...lit);
    const owned = new Set(s.owned), done = streets(s).filter(g => g.every(h => owned.has(h)) && g.some(h => lit.includes(h)));
    const folks = lit.filter(h => s.folks[h]).map(h => s.folks[h]);
    const wrenches = done.length * STREET_WRENCHES + folks.length * FOLK_WRENCHES; s.wrenches += wrenches;
    s.hand = []; s.pick++;
    s.log.push({day: s.day, kind, rot, at, lit: lit.length});
    return {cells, lit, folks, streets: done, wrenches, streetsBefore, endOfDay: s.pick >= picksToday(s)};
  }

  // The cards that can come up today: lines always, towers from day 2, boosters once a Speed Wave is near.
  function poolFor(s) { const def = seasonDef(s.season), pool = ["two", "two", "three", "three", "corner", "corner", "tee", "ell", "zig"]; if (s.day >= 2) pool.push("tower"); if (def.waves.some(w => s.day >= w - 1)) pool.push("boost", "boost"); return pool; }
  // Three cards from the pool, seeded by the day, the pick and a salt. Towers come from day 2 and boosters once a
  // Speed Wave is near; the rest are lines.
  function draw(s, salt) {
    const rand = rng((Math.imul(s.seed, 2654435761) ^ Math.imul(s.day + 7, 40503) ^ Math.imul(salt + 3, 2246822519)) >>> 0), pool = poolFor(s), waveSoon = pool.includes("boost");
    const hand = []; while (hand.length < 3) { const k = pool[Math.floor(rand() * pool.length)]; if (!hand.includes(k) || rand() < .15) hand.push(k); }
    if (waveSoon && !hand.includes("boost") && rand() < .5) hand[2] = "boost";
    return hand;
  }
  // Deals the next hand: the one shown as "next" becomes the hand, and a new "next" is drawn (none after the day's
  // last pick, since tomorrow brings new cards).
  function deal(s) {
    s.hand = s.next && s.next.length ? s.next : draw(s, s.pick * 2 + s.deals * 17); s.deals++;
    // A hand where nothing fits is redrawn (a few tries), so a fresh hand always gives the player a real choice.
    for (let k = 1; k <= 8 && s.hand.every(c => !spots(s, c).length); k++) s.hand = draw(s, 700 + k * 13 + s.deals * 17);
    s.next = s.pick + 1 < picksToday(s) ? draw(s, s.pick * 2 + 1 + s.deals * 17) : [];
    return s.hand;
  }
  const picksToday = s => PICKS_PER_DAY + (s.extra || 0);
  // Swap the cards for wrenches. The first swap of any hand with nowhere to go is free.
  function reroll(s) { const stuck = s.hand.every(k => !spots(s, k).length); if (!stuck) { if (s.wrenches < REROLL_COST) return false; s.wrenches -= REROLL_COST; } s.hand = draw(s, 500 + s.deals * 17); s.deals++; return true; }
  // One more piece today, for wrenches (and a next hand to go with it).
  function buyExtra(s) { if (s.done || s.wrenches < EXTRA_COST || full(s)) return false; s.wrenches -= EXTRA_COST; s.extra = (s.extra || 0) + 1; if (!s.next.length) s.next = draw(s, 900 + s.deals * 17); return true; }

  // The move a hint suggests: the card and spot that light the most homes now, with wrenches, homes it gets close to
  // and the best the next hand could do afterward as tie-breaks. Returns null if nothing fits.
  function bestMove(s) {
    const clone = o => JSON.parse(JSON.stringify(o)), base = score(s), w0 = s.wrenches, taken = new Set([...s.owned, ...s.claimed]);
    const open = s.tiles.map((k, i) => HOMES.has(k) && !taken.has(i) ? i : -1).filter(i => i >= 0);
    let best = null;
    s.hand.forEach((kind, card) => { for (const [at, rot] of spots(s, kind)) {
      const c = clone(s), res = place(c, kind, rot, at), gain = score(c) - base, cells = res.cells;
      let ahead = 0; for (const k2 of c.next || []) for (const [a2, r2] of spots(c, k2)) ahead = Math.max(ahead, wouldLight(c, k2, r2, a2).length);
      const near = open.filter(h => !res.lit.includes(h) && cells.some(x => dist(x, door(h)) <= 2)).length;
      const v = gain * 10 + (c.wrenches - w0) * 3 + ahead * 3 + near + (row(at) * -.01);
      if (!best || v > best.v) best = {v, card, kind, rot, at, lit: res.lit.length, streets: res.streets.length, folks: res.folks, near};
    } });
    return best;
  }

  // Night: Zoomly grows up to RIVAL_STEPS tiles toward the nearest home nobody has, then claims every free home
  // its lines pass. Returns the new rival tiles and claimed homes, for the page to animate.
  function night(s) {
    const out = {cells: [], claimed: []}; if (!seasonDef(s.season).rival || s.rival < 0 || s.day < 2) return out; // Zoomly arrives after the first day
    const owned = new Set(s.owned), taken = new Set([...s.net, s.depot]);
    for (let step = 0; step < RIVAL_STEPS; step++) {
      const rnet = new Set(s.rivalNet), claimed = new Set(s.claimed);
      const want = new Set(); s.tiles.forEach((k, i) => { const j = door(i); if (HOMES.has(k) && !owned.has(i) && !claimed.has(i) && !taken.has(j) && !rnet.has(j)) want.add(j); });
      if (!want.size) break;
      // Breadth-first from Zoomly's lines over free ground to the nearest wanted tile; take the first step.
      const prev = new Map(), q = []; for (const i of rnet) { prev.set(i, -1); q.push(i); }
      let hit = -1; while (q.length && hit < 0) { const i = q.shift(); for (const j of around(i)) { if (prev.has(j) || !GROUNDS.has(s.tiles[j]) || taken.has(j)) continue; prev.set(j, i); if (want.has(j)) { hit = j; break; } q.push(j); } }
      if (hit < 0) break;
      let first = hit; while (!rnet.has(prev.get(first))) first = prev.get(first);
      s.rivalNet.push(first); out.cells.push(first);
      const rn = new Set(s.rivalNet);
      s.tiles.forEach((k, i) => { if (HOMES.has(k) && !owned.has(i) && !s.claimed.includes(i) && rn.has(door(i))) { s.claimed.push(i); out.claimed.push(i); } });
    }
    return out;
  }
  // Every home is lit or Zoomly's: nothing left to play for in this town.
  const allDecided = s => s.owned.length + s.claimed.length >= totalHomes(s);
  // No card that can come up today fits anywhere: the town is full.
  const full = s => [...new Set(poolFor(s))].every(k => !spots(s, k).length);
  // Ends the day after the drive: night for the rival, then the next morning (or the season's end).
  function endDay(s) {
    const rival = night(s);
    if (s.day >= seasonDef(s.season).days || allDecided(s) || full(s)) { s.done = true; return {rival, done: true, early: s.day < seasonDef(s.season).days}; }
    s.day++; s.pick = 0; s.extra = 0; s.hand = []; s.next = [];
    const wave = seasonDef(s.season).waves.includes(s.day);
    return {rival, done: false, wave};
  }

  const api = {HINTS, bestMove, EXTRA_COST, FOLK_WRENCHES, STREET_WRENCHES, covers, draw, picksToday, buyExtra, allDecided, full, door, COLS, ROWS, SLOW_DIST, PICKS_PER_DAY, REROLL_COST, PIECES, SEASONS, ENDLESS, FOLKS, HOMES, GROUNDS, idx, col, row, around, dist, rng, seasonDef,
    makeTown, newSeason, shape, cover, canPlace, spots, reached, wouldLight, lineDistance, waveOn, slowHomes, score, stars, totalHomes, streets, place, deal, reroll, night, endDay};
  if (typeof module === "object" && module.exports) module.exports = api; else root.NT2Rules = api;
})(typeof self !== "undefined" ? self : this);
