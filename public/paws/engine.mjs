// Pawprint Pursuit rules shared by the game page and tools/paws-sim.
// Pure functions only: no DOM, no clock. Callers pass `random` (Math.random or the Daily seed).

export const key = (x, y) => `${x},${y}`;
export const DIRS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const STEPS = Object.values(DIRS);

/* ---------- Difficulty table (roadmap phases 10–11) ----------
 * Each chapter is 8 mazes. Values given as [first, last] ramp linearly across the chapter.
 * phone/desktop: maze sizes [width, height] for mazes 1–4 and 5–8.
 * cats: roster in arrival order. stepMs: chaser step time. chase/scatter: phase lengths in ms.
 * treats: treat count on the phone maze (scaled by floor area elsewhere).
 * prizes: map prizes unlocked by maze-in-chapter (1-based).
 * Features (each chapter adds one idea and keeps the earlier ones):
 *   bellsWake  – ringing a bell sends every cat on a 3 s rush at 1.5× speed
 *   doghouses  – dead-end hideouts cats cannot enter; inside, the dog is out of sight
 *   fetch      – the toy goal becomes Fetch: carry each toy back to the basket at the start
 *   gate       – a fence guards the exit until the dog picks up the key
 *   stealth    – no chase rhythm: cats patrol and only chase when they see the dog
 * Two pups, one maze (Dec 2026): each chapter's finale, and maze 4 from the Kitchen on, is played with both pups (DUO).
 * One runs and the other waits. A pup waiting on a paw pad holds that pad's fence open; a pup waiting nearby draws a cat
 * away for a while, and is never caught.
 *   pens  – this many fenced yards, each opened by its own pad out in the maze
 *   relay – the second yard's pad is inside the first yard, so the pups take turns
 */
export const CHAPTERS = [
  { id: "backyard", name: "Backyard", newIdea: "Meet Kitty, the chaser",
    phone: [[13, 13], [13, 15]], desktop: [[17, 13], [19, 13]],
    cats: ["chaser"], stepMs: [800, 660], chase: [7000, 7000], scatter: [5000, 4500], treats: [8, 10],
    prizes: { 1: [], 2: ["zoom"], 4: ["zoom", "squeak"], 6: ["zoom", "squeak", "magnet"] }, prizeCount: [1, 2], corners: false,
    features: {} },
  { id: "kitchen", name: "Kitchen", newIdea: "Kit’n cuts you off, and bells wake the cats",
    phone: [[13, 15], [15, 15]], desktop: [[19, 15], [21, 15]],
    cats: ["chaser", "interceptor"], stepMs: [640, 560], chase: [7000, 7500], scatter: [4500, 4000], treats: [11, 13],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [2, 3], corners: true,
    features: { bellsWake: true } },
  { id: "park", name: "Park", newIdea: "Westley pounces, so duck into a doghouse",
    phone: [[15, 15], [15, 15]], desktop: [[21, 15], [23, 17]],
    cats: ["chaser", "interceptor", "shadow"], stepMs: [580, 500], chase: [7500, 8000], scatter: [4000, 3500], treats: [13, 15],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [2, 3], corners: true,
    features: { bellsWake: true, doghouses: 1 } },
  { id: "rooftops", name: "Rooftops", newIdea: "Fetch toys home, and find the key to the gate",
    phone: [[15, 15], [15, 17]], desktop: [[23, 17], [23, 17]],
    cats: ["chaser", "interceptor", "shadow"], stepMs: [500, 440], chase: [8000, 8500], scatter: [3500, 3000], treats: [15, 17],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [3, 3], corners: true,
    features: { bellsWake: true, doghouses: 2, fetch: true, gate: true } },
  { id: "night", name: "Night", newIdea: "Cats patrol in the dark. Stay out of sight",
    phone: [[15, 17], [15, 17]], desktop: [[23, 17], [25, 17]],
    cats: ["chaser", "interceptor", "shadow"], stepMs: [420, 370], chase: [8500, 9000], scatter: [3000, 2500], treats: [17, 19],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [3, 4], corners: true,
    features: { bellsWake: true, doghouses: 2, fetch: true, gate: "even", stealth: true } },
];
export const MAZES_PER_CHAPTER = 8;
const DUO = { "backyard-8": { pens: 1 }, "kitchen-4": { pens: 1 }, "kitchen-8": { pens: 2 }, "park-4": { pens: 1 }, "park-8": { pens: 2, relay: true }, "rooftops-4": { pens: 2 }, "rooftops-8": { pens: 2, relay: true }, "night-4": { pens: 2 }, "night-8": { pens: 2, relay: true }, "endless-4": { pens: 2 }, "endless-8": { pens: 2, relay: true } };
export const WATCH_MS = 6000, BORED_MS = 12000, SWAP_CALM_MS = 900, CALM_AGAIN_MS = 5000; // how long a waiting pup holds a cat's eye, how long that cat then ignores it, the head start after a swap beside a cat, and how long until that cat gives another
export const ENDLESS = { id: "endless", name: "Endless", newIdea: "Every trick at once" };

export const ROLE_NAMES = { chaser: "Kitty", interceptor: "Kit’n", shadow: "Westley" };
export const ROLE_PACE = { chaser: 1, interceptor: 1.12, shadow: 1.3 }; // multiplier on stepMs
export const SHADOW_CHARGE_PACE = 0.85; // a charging shadow is the fastest cat on the board
export const SHADOW_SIGHT = 5;          // path steps at which the shadow notices the dog
export const INTERCEPT_LOOKAHEAD = 4;
export const PLAYER_STEP_MS = 145, ZOOM_STEP_MS = 105;
export const FREEZE_MS = 10000, TOY_MS = 10000, ZOOM_MS = 4200; // FREEZE_MS: the rubber-duck Squeak pickup
export const SPLASH_MS = 5000; // cats soaked by a Splash stay put this long after they scatter
export const BELL_RUSH_MS = 3000, BELL_RUSH_PACE = 1 / 1.5;
export const SIGHT_RANGE = 5, SPOTTED_MS = 6000, PATROL_PACE = 1.0, SPOTTED_PACE = 0.9;

const lerp = (range, t) => Array.isArray(range) ? range[0] + (range[1] - range[0]) * t : range;

/** Everything that defines one maze number. `phone` picks the portrait-phone maze sizes.
 *  `puppy` is Puppy mode: the same mazes with cats at half speed. */
export const PUPPY_PACE = 2;
export function levelConfig(level, { phone = false, puppy = false } = {}) {
  level = Math.max(1, Math.floor(level));
  const chapterIndex = Math.floor((level - 1) / MAZES_PER_CHAPTER);
  const maze = (level - 1) % MAZES_PER_CHAPTER + 1;
  const boss = maze === MAZES_PER_CHAPTER;
  const endless = chapterIndex >= CHAPTERS.length;
  let c, t, chapter, features;
  if (!endless) {
    c = CHAPTERS[chapterIndex]; chapter = c; t = (maze - 1) / (MAZES_PER_CHAPTER - 1);
    features = { ...c.features };
    if (features.gate === "even") features.gate = maze % 2 === 0;
  } else {
    // Endless: the Night settings, 3% faster every 5 mazes, capped; the features rotate.
    const last = CHAPTERS[CHAPTERS.length - 1], n = level - CHAPTERS.length * MAZES_PER_CHAPTER - 1;
    c = { ...last, stepMs: Math.max(330, Math.round(last.stepMs[1] * Math.pow(0.97, Math.floor(n / 5)))),
      chase: 9000, scatter: 2500, treats: 19, prizeCount: 4 };
    chapter = { ...ENDLESS }; t = 1;
    features = { bellsWake: true, doghouses: 2, fetch: true, gate: maze % 2 === 0, stealth: maze % 3 === 0 };
  }
  const sizes = phone ? c.phone : c.desktop, half = maze <= 4 ? 0 : 1;
  const [width, height] = sizes[half], [pw, ph] = c.phone[half];
  const goals = ["treats", features.fetch ? "fetch" : "toys", "bells"];
  const objective = boss ? "treats" : goals[(maze - 1) % 3];
  let prizes = [];
  for (const [from, list] of Object.entries(c.prizes || {})) if (maze >= Number(from)) prizes = list;
  const prizeCount = prizes.length ? Math.round(lerp(c.prizeCount, t)) : 0;
  return {
    level, chapterIndex, chapter, maze, boss,
    width, height, phoneArea: (pw - 2) * (ph - 2), cats: c.cats.slice(),
    stepMs: Math.round(lerp(c.stepMs, t) * (boss ? 0.94 : 1) * (puppy ? PUPPY_PACE : 1)),
    puppy,
    chaseMs: Math.round(lerp(c.chase, t)), scatterMs: Math.round(lerp(c.scatter, t)),
    objective, treatsOnPhone: Math.round(lerp(c.treats, t) * (boss ? 1.25 : 1)),
    prizes, prizeCount, varyCorners: !!c.corners,
    bellsWake: !!features.bellsWake, doghouses: features.doghouses || 0, fetch: objective === "fetch",
    gate: !!features.gate, stealth: !!features.stealth, duo: DUO[`${chapter.id}-${maze}`] || null,
  };
}

/** Phase at a given number of ms into the maze. Mazes open with a short scatter as a head start. */
export function catPhase(cfg, elapsedMs) {
  if (cfg.stealth) return "patrol";
  const opening = 2500;
  if (elapsedMs < opening) return "scatter";
  const cycle = cfg.chaseMs + cfg.scatterMs, at = (elapsedMs - opening) % cycle;
  return at < cfg.chaseMs ? "chase" : "scatter";
}

export function passable(grid, x, y) { return y >= 0 && x >= 0 && y < grid.length && x < grid[0].length && grid[y][x] === 0; }

/** Breadth-first distances from `from`; `.prev` maps each reached cell to its parent. */
export function distancesFrom(grid, from, blocked) {
  const dist = new Map([[key(from.x, from.y), 0]]), prev = new Map(), queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i], d = dist.get(key(p.x, p.y));
    for (const [dx, dy] of STEPS) {
      const nx = p.x + dx, ny = p.y + dy, k = key(nx, ny);
      if (passable(grid, nx, ny) && !dist.has(k) && !(blocked && blocked.has(k))) { dist.set(k, d + 1); prev.set(k, key(p.x, p.y)); queue.push({ x: nx, y: ny }); }
    }
  }
  dist.prev = prev;
  return dist;
}

/** The first step of a shortest path from `from` to `to` (or `from` if unreachable). */
export function stepToward(grid, from, to, blocked) {
  const d = distancesFrom(grid, from, blocked);
  let k = key(to.x, to.y);
  if (!d.has(k) || k === key(from.x, from.y)) return { x: from.x, y: from.y };
  while (d.prev.get(k) !== key(from.x, from.y)) k = d.prev.get(k);
  const [x, y] = k.split(",").map(Number);
  return { x, y };
}

export function corners(width, height) {
  return [{ x: 1, y: 1 }, { x: width - 2, y: 1 }, { x: width - 2, y: height - 2 }, { x: 1, y: height - 2 }];
}

function carve(width, height, random) {
  const rand = n => Math.floor(random() * n);
  const grid = Array.from({ length: height }, () => Array(width).fill(1));
  const seen = new Set([key(1, 1)]), stack = [{ x: 1, y: 1 }];
  grid[1][1] = 0;
  while (stack.length) {
    const here = stack[stack.length - 1], choices = [];
    for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) {
      const nx = here.x + dx, ny = here.y + dy;
      if (nx > 0 && ny > 0 && nx < width - 1 && ny < height - 1 && !seen.has(key(nx, ny))) choices.push({ x: nx, y: ny, dx, dy });
    }
    if (!choices.length) { stack.pop(); continue; }
    const next = choices[rand(choices.length)];
    grid[here.y + next.dy / 2][here.x + next.dx / 2] = 0; grid[next.y][next.x] = 0;
    seen.add(key(next.x, next.y)); stack.push({ x: next.x, y: next.y });
  }
  // A few breaks in the walls make alternate routes and loops, so a cat can be dodged around a block.
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    if (grid[y][x] !== 1) continue;
    const joins = (x % 2 === 0 && grid[y][x - 1] === 0 && grid[y][x + 1] === 0) || (y % 2 === 0 && grid[y - 1][x] === 0 && grid[y + 1][x] === 0);
    if (joins && random() < 0.13) grid[y][x] = 0;
  }
  return grid;
}

const GOAL_TYPES = new Set(["treat", "toy", "bell"]);
export const isGoal = type => GOAL_TYPES.has(type);

/**
 * Carve a maze and place the start, exit, goal items, prizes, key, gate, doghouses and cats for `cfg`.
 * A layout where the gate would cut anything off is thrown away and carved again.
 */
export function generateMaze(cfg, random = Math.random) {
  for (let attempt = 0; ; attempt++) {
    const m = tryMaze(cfg, random);
    if (m || attempt >= 60) return m || tryMaze({ ...cfg, gate: false, doghouses: 0, duo: null }, random);
  }
}

/**
 * Fenced yards for a two-pup maze: a corridor tile whose fence cuts off 5 to 20 tiles, with neither the start, the exit nor
 * another yard inside. Returns { gate: {x, y}, cells: Set } or null.
 */
function findPen(grid, start, exit, taken, random) {
  const found = [], open = distancesFrom(grid, start);
  for (const k of open.keys()) {
    const [x, y] = k.split(",").map(Number);
    if (taken.has(k) || open.get(k) < 4 || Math.abs(x - exit.x) + Math.abs(y - exit.y) < 2 || STEPS.filter(([dx, dy]) => passable(grid, x + dx, y + dy)).length !== 2) continue;
    const left = distancesFrom(grid, start, new Set([k]));
    const size = open.size - left.size - 1;
    if (size < 5 || size > 20 || !left.has(key(exit.x, exit.y))) continue;
    const cells = new Set([...open.keys()].filter(c => c !== k && !left.has(c)));
    if ([...cells].some(c => taken.has(c))) continue;
    found.push({ gate: { x, y }, cells });
  }
  return found.length ? found[Math.floor(random() * found.length)] : null;
}

function tryMaze(cfg, random) {
  const rand = n => Math.floor(random() * n);
  const { width, height } = cfg;
  const grid = carve(width, height, random);
  const corner = corners(width, height), startIndex = cfg.varyCorners ? rand(4) : 0;
  const start = corner[startIndex], exit = corner[(startIndex + 2) % 4];
  const homes = [0, 1, 2, 3].filter(i => i !== startIndex).map(i => corner[i]); // scatter corners
  homes.sort((a, b) => (Math.abs(b.x - start.x) + Math.abs(b.y - start.y)) - (Math.abs(a.x - start.x) + Math.abs(a.y - start.y)));

  // The gate: every open cell next to the exit. Only the dog is stopped by it; cats hop the fence.
  const gates = cfg.gate ? STEPS.map(([dx, dy]) => ({ x: exit.x + dx, y: exit.y + dy })).filter(p => passable(grid, p.x, p.y)) : [];
  const gateSet = new Set(gates.map(p => key(p.x, p.y)));
  const fromStart = distancesFrom(grid, start, new Set([...gateSet, key(exit.x, exit.y)]));

  const items = new Map();
  const phoneArea = cfg.phoneArea || (width - 2) * (height - 2);
  const required = cfg.objective === "treats"
    ? Math.max(6, Math.round(cfg.treatsOnPhone * Math.pow(phoneArea / ((width - 2) * (height - 2)), 1.2)))
    : 3;
  const near = new Set([key(start.x, start.y), key(exit.x, exit.y), ...gateSet]);
  // Two pups: the yards come first, so that everything but their treats stays out in the maze.
  const pens = [], pads = [], yard = new Set();
  if (cfg.duo) {
    for (let i = 0; i < cfg.duo.pens; i++) {
      const pen = findPen(grid, start, exit, new Set([...near, ...yard]), random);
      if (!pen) return null;
      pens.push(pen); yard.add(key(pen.gate.x, pen.gate.y)); for (const c of pen.cells) yard.add(c);
    }
  }
  for (const [dx, dy] of STEPS) near.add(key(start.x + dx, start.y + dy));
  const floors = [];
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const k = key(x, y);
    if (!grid[y][x] && !near.has(k) && !yard.has(k) && fromStart.has(k)) floors.push({ x, y });
  }
  // Each yard's pad: a good walk from its fence, or for a relay inside the yard before it.
  for (const [i, pen] of pens.entries()) {
    const inside = cfg.duo.relay && i > 0, walk = distancesFrom(grid, pen.gate);
    let spots = inside ? [...pens[i - 1].cells].map(k => { const [x, y] = k.split(",").map(Number); return { x, y }; }) : floors.filter(p => walk.get(key(p.x, p.y)) >= 5);
    if (inside) { const deep = distancesFrom(grid, pens[i - 1].gate); spots = spots.filter(p => deep.get(key(p.x, p.y)) >= 2); }
    if (!spots.length) return null;
    const p = spots[rand(spots.length)];
    pads.push({ ...p, gate: { ...pen.gate }, cells: [...pen.cells] });
    if (inside) pens[i - 1].cells.delete(key(p.x, p.y));
    if (!inside) floors.splice(floors.indexOf(p), 1);
  }

  // Doghouses: dead ends at least 4 steps from the start, spread apart.
  const doghouses = [];
  if (cfg.doghouses) {
    const deadEnds = floors.filter(p => STEPS.filter(([dx, dy]) => passable(grid, p.x + dx, p.y + dy)).length === 1 && fromStart.get(key(p.x, p.y)) >= 4);
    for (let i = deadEnds.length - 1; i > 0; i--) { const j = rand(i + 1); [deadEnds[i], deadEnds[j]] = [deadEnds[j], deadEnds[i]]; }
    for (const p of deadEnds) {
      if (doghouses.length >= cfg.doghouses) break;
      if (doghouses.every(d => Math.abs(d.x - p.x) + Math.abs(d.y - p.y) >= 6)) { doghouses.push(p); floors.splice(floors.indexOf(p), 1); }
    }
  }

  const take = () => floors.splice(rand(floors.length), 1)[0];
  const goalType = cfg.objective === "treats" ? "treat" : cfg.objective === "bells" ? "bell" : "toy";
  // A quarter of a two-pup maze's treats (at least two) wait in each yard.
  let share = 0;
  for (const pen of pens) { const cells = [...pen.cells]; for (let i = 0, n = Math.min(cells.length, Math.max(2, Math.round(required / 4))); i < n; i++) { items.set(cells.splice(rand(cells.length), 1)[0], goalType); share++; } }
  for (let i = share; i < required && floors.length; i++) { const p = take(); items.set(key(p.x, p.y), goalType); }
  if (cfg.gate) {
    // The key sits well away from the exit, so opening the gate is a trip of its own.
    const fromExit = distancesFrom(grid, exit), far = Math.max(...floors.map(p => fromExit.get(key(p.x, p.y)) || 0));
    const choices = floors.filter(p => (fromExit.get(key(p.x, p.y)) || 0) >= far * 0.55);
    const p = choices[rand(choices.length)];
    if (!p) return null;
    floors.splice(floors.indexOf(p), 1); items.set(key(p.x, p.y), "key");
  }
  for (let i = 0; i < cfg.prizeCount && floors.length && cfg.prizes.length; i++) { const p = take(); items.set(key(p.x, p.y), cfg.prizes[(i + cfg.level) % cfg.prizes.length]); }

  // With the gate shut, every item and doghouse must still be reachable from the start, and the exit from the gate.
  for (const k of items.keys()) if (!fromStart.has(k)) return null;
  if (!distancesFrom(grid, start).has(key(exit.x, exit.y))) return null;

  const dist = distancesFrom(grid, start), safe = Math.min(10, Math.floor((width + height) / 4));
  const cats = [];
  cfg.cats.forEach((role, id) => {
    const ok = p => (dist.get(key(p.x, p.y)) || 0) >= safe && Math.abs(p.x - exit.x) + Math.abs(p.y - exit.y) >= 3;
    let choices = floors.filter(p => ok(p) && !cats.some(c => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) < 4));
    if (!choices.length) choices = floors.filter(ok);
    // Last resort: anywhere at least 6 steps from the dog (closer is unfair at the start). None left: a new layout.
    if (!choices.length) choices = floors.filter(p => (dist.get(key(p.x, p.y)) || 0) >= 6);
    const pos = choices[rand(choices.length)];
    if (!pos) return;
    floors.splice(floors.indexOf(pos), 1);
    cats.push({ x: pos.x, y: pos.y, id, role, name: ROLE_NAMES[role], home: homes[id % homes.length], lastX: pos.x, lastY: pos.y });
  });
  // Too few open tiles left for every cat (a small phone maze full of treats): try another layout.
  if (cats.length < cfg.cats.length) return null;
  return { grid, start, exit, items, required, cats, gates, doghouses, bed: cfg.fetch ? { ...start } : null, pads, mate: cfg.duo ? mateSpot(grid, start) : null };
}

/** The second pup waits beside the start. */
export function mateSpot(grid, start) { const s = STEPS.map(([dx, dy]) => ({ x: start.x + dx, y: start.y + dy })).filter(p => passable(grid, p.x, p.y)); return s[s.length - 1]; }

/** Fences still shut: each pad's gate opens while the waiting or the running pup is on the pad (Puppy mode: `held`, once pressed). */
export function shutPens(pads, pups, held = new Set()) {
  return new Set(pads.filter(p => !held.has(key(p.x, p.y)) && !pups.some(d => d.x === p.x && d.y === p.y)).map(p => key(p.gate.x, p.gate.y)));
}

/** Can the running pup's magnet reach this tile? Not through a shut fence. */
export const fencedOff = (pads, shut, k) => pads.some(p => shut.has(key(p.gate.x, p.gate.y)) && p.cells.includes(k));

/**
 * A cat's step in a two-pup maze. ctx is chooseCatMove's, plus { waiting: the pup left behind, now: play time in ms }.
 * A cat on the chase goes for the nearer pup. The one that waits is safe: one cat at a time sits and watches it for
 * WATCH_MS, then loses interest for BORED_MS. Patrolling cats are drawn when they see the waiting pup.
 */
export function chooseDuoMove(cat, ctx) {
  const { grid, player, waiting, now, blocked, phase } = ctx, still = { x: cat.x, y: cat.y, pace: 0.5, mode: "watch" };
  const leave = () => { cat.watchUntil = 0; cat.drawn = false; return chooseCatMove(cat, ctx); };
  if (!waiting || ctx.toyTarget || ctx.rush || phase === "scatter" || now < (cat.boredUntil || 0) || (ctx.others || []).some(o => o.drawn) || (blocked && blocked.has(key(waiting.x, waiting.y)))) return leave();
  const beside = Math.abs(cat.x - waiting.x) + Math.abs(cat.y - waiting.y) <= 1;
  if (cat.watchUntil && beside) { if (now < cat.watchUntil) return still; cat.boredUntil = now + BORED_MS; return leave(); }
  let drawn = cat.drawn;
  if (!drawn && phase === "patrol" && !ctx.spotted) drawn = canSee(grid, cat, waiting, blocked);
  else if (phase !== "patrol") { const d = distancesFrom(grid, cat, blocked), far = p => d.get(key(p.x, p.y)) ?? Infinity; drawn = far(waiting) < (ctx.hidden ? Infinity : far(player)); }
  if (!drawn) return leave();
  cat.drawn = true;
  if (beside) { cat.watchUntil = now + WATCH_MS; return still; }
  return { ...stepToward(grid, cat, waiting, blocked), pace: ROLE_PACE[cat.role] ?? 1, mode: "decoy" };
}

/** Where the interceptor aims: up to INTERCEPT_LOOKAHEAD tiles ahead of the dog along its heading. */
export function interceptTarget(grid, player, facing) {
  const d = DIRS[facing];
  let target = { x: player.x, y: player.y };
  if (!d) return target;
  for (let i = 0; i < INTERCEPT_LOOKAHEAD; i++) {
    const nx = target.x + d[0], ny = target.y + d[1];
    if (!passable(grid, nx, ny)) break;
    target = { x: nx, y: ny };
  }
  return target;
}

/** The direction a cat is looking: the way it last moved. */
export function catFacing(cat) {
  const dx = Math.sign(cat.x - (cat.lastX ?? cat.x)), dy = Math.sign(cat.y - (cat.lastY ?? cat.y));
  return dx || dy ? [dx, dy] : null;
}

/** Cells a patrolling cat can see: straight ahead up to SIGHT_RANGE, stopping at walls and doghouses. */
export function sightCells(grid, cat, blocked) {
  const f = catFacing(cat), cells = [];
  if (!f) return cells;
  let x = cat.x, y = cat.y;
  for (let i = 0; i < SIGHT_RANGE; i++) {
    x += f[0]; y += f[1];
    if (!passable(grid, x, y) || (blocked && blocked.has(key(x, y)))) break;
    cells.push({ x, y });
  }
  return cells;
}

/** True if the cat notices the dog: right beside it, or anywhere in its sight line. A dog in a doghouse is never seen. */
export function canSee(grid, cat, player, blocked) {
  if (blocked && blocked.has(key(player.x, player.y))) return false;
  if (Math.abs(cat.x - player.x) + Math.abs(cat.y - player.y) <= 1) return true;
  return sightCells(grid, cat, blocked).some(p => p.x === player.x && p.y === player.y);
}

/**
 * One cat decision. Returns { x, y, pace, mode } where pace multiplies cfg.stepMs for the wait before its next step.
 * ctx: { grid, player, facing, phase, toyTarget, random, blocked (doghouse cells), hidden (dog in a doghouse),
 *        rush (bell rush active), spotted (stealth: this cat has seen the dog recently),
 *        waypoints (stealth: cells worth guarding, i.e. the goals left and the exit), others (the other cats) }
 * Patrolling cats keep a waypoint on the cat object (cat.waypoint) and walk between the places the dog must visit.
 */
export function chooseCatMove(cat, ctx) {
  const { grid, player, facing, toyTarget, random, blocked, hidden, rush, spotted } = ctx;
  let phase = ctx.phase;
  const basePace = ROLE_PACE[cat.role] ?? 1;
  if (toyTarget) return { ...stepToward(grid, cat, toyTarget, blocked), pace: basePace, mode: "toy" };
  if (phase === "patrol" && (spotted || rush)) phase = "chase";
  if (phase === "patrol") {
    if (!cat.waypoint || (cat.x === cat.waypoint.x && cat.y === cat.waypoint.y) || random() < 0.03) {
      // Guard spots: the goals left, the exit, and every cat's home corner. Two cats never head for the same spot,
      // and a cat never re-picks the spot it just reached, so the exit can be guarded but not camped.
      const others = ctx.others || [], claimed = new Set(others.map(o => o.waypoint && key(o.waypoint.x, o.waypoint.y)));
      const points = [...(ctx.waypoints || []), cat.home, ...others.map(o => o.home)].filter(Boolean)
        .filter(p => !claimed.has(key(p.x, p.y)) && Math.abs(p.x - cat.x) + Math.abs(p.y - cat.y) > 2);
      cat.waypoint = points.length ? points[Math.floor(random() * points.length)] : null;
    }
    const step = cat.waypoint && random() < 0.8 ? stepToward(grid, cat, cat.waypoint, blocked) : wander(grid, cat, random, blocked);
    return { ...step, pace: basePace * PATROL_PACE, mode: "patrol" };
  }
  const spottedPace = spotted && ctx.phase === "patrol" ? SPOTTED_PACE : 1;
  const rushPace = rush ? BELL_RUSH_PACE : spottedPace;
  if (rush) phase = "chase";
  if (phase === "scatter") {
    const home = cat.home || cat;
    // At home, the cat circles its corner instead of standing still.
    if (Math.abs(cat.x - home.x) + Math.abs(cat.y - home.y) <= 1) return { ...wander(grid, cat, random, blocked), pace: basePace * 1.15, mode: "scatter" };
    return { ...stepToward(grid, cat, home, blocked), pace: basePace * 1.05, mode: "scatter" };
  }
  // The dog is tucked in a doghouse: the cats lose the scent and poke around.
  if (hidden) return { ...wander(grid, cat, random, blocked), pace: basePace, mode: "lost" };
  const mode = rush ? "rush" : "chase";
  if (cat.role === "interceptor") {
    const aim = interceptTarget(grid, player, facing);
    // Right beside the dog, stop predicting and pounce.
    const gap = Math.abs(cat.x - player.x) + Math.abs(cat.y - player.y);
    return { ...stepToward(grid, cat, gap <= 2 ? player : aim, blocked), pace: basePace * rushPace, mode };
  }
  if (cat.role === "shadow" && !rush && !spotted) {
    const steps = distancesFrom(grid, cat, blocked).get(key(player.x, player.y)) ?? Infinity;
    if (steps <= SHADOW_SIGHT) return { ...stepToward(grid, cat, player, blocked), pace: SHADOW_CHARGE_PACE, mode: "charge" };
    return { ...wander(grid, cat, random, blocked), pace: basePace, mode: "lurk" };
  }
  return { ...stepToward(grid, cat, player, blocked), pace: (cat.role === "shadow" ? SHADOW_CHARGE_PACE : basePace) * rushPace, mode };
}

/** A random step that avoids doubling back unless it is a dead end. */
export function wander(grid, cat, random = Math.random, blocked) {
  const options = STEPS.map(([dx, dy]) => ({ x: cat.x + dx, y: cat.y + dy })).filter(p => passable(grid, p.x, p.y) && !(blocked && blocked.has(key(p.x, p.y))));
  const forward = options.filter(p => p.x !== cat.lastX || p.y !== cat.lastY);
  const pool = forward.length ? forward : options;
  return pool.length ? pool[Math.floor(random() * pool.length)] : { x: cat.x, y: cat.y };
}

/* ---------- Stars and Biscuits (roadmap phase 9) ---------- */
export const PRICES = { splash: 5, toy: 6 }; // biscuits, the shared wallet (public/treats.js)
export const MAX_CHARGES = 3;
export const STARTING_CHARGES = { splash: 2, toy: 2 };
export const PAR_SLACK = 1.7, PAR_EXTRA_MS = 4000, FETCH_PAR_SLACK = 1.15;

/**
 * Par time in ms: a nearest-first walk through the goal (out and back to the basket for Fetch),
 * the key if there is a gate, and on to the exit, at normal pace with room for detours around cats.
 */
export function parTime(m) {
  const goals = [...m.items].filter(([, v]) => isGoal(v)).map(([k]) => k);
  const toPoint = k => { const [x, y] = k.split(",").map(Number); return { x, y }; };
  let at = m.start, steps = 0;
  const left = new Set(goals);
  while (left.size) {
    const d = distancesFrom(m.grid, at);
    let best = null;
    for (const k of left) if (d.has(k) && (best === null || d.get(k) < d.get(best))) best = k;
    if (best === null) break;
    left.delete(best);
    if (m.bed) { steps += d.get(best) * 2 * FETCH_PAR_SLACK; at = m.bed; }
    else { steps += d.get(best); at = toPoint(best); }
  }
  const keyCell = [...m.items].find(([, v]) => v === "key")?.[0];
  if (keyCell) { steps += distancesFrom(m.grid, at).get(keyCell) ?? 0; at = toPoint(keyCell); }
  steps += distancesFrom(m.grid, at).get(key(m.exit.x, m.exit.y)) ?? 0;
  for (const p of m.pads || []) steps += (distancesFrom(m.grid, m.start).get(key(p.x, p.y)) ?? 0) * 1.2 + 8; // the other pup's walk to each pad
  return Math.ceil((steps * PLAYER_STEP_MS * PAR_SLACK + PAR_EXTRA_MS) / 1000) * 1000;
}

/** Stars for a cleared maze: clear it, lose no hearts, beat par. */
export function starsFor({ lives, playMs, parMs }) {
  return 1 + (lives >= 3 ? 1 : 0) + (playMs <= parMs ? 1 : 0);
}
/** Biscuits for a cleared maze: one per goal item, plus 5 for clearing, 5 for no bumps, 10 for par. */
export function biscuitsFor({ collected, lives, playMs, parMs }) {
  return collected + 5 + (lives >= 3 ? 5 : 0) + (playMs <= parMs ? 10 : 0);
}
