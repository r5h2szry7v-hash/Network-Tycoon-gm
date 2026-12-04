// Pawprint Pursuit rules shared by the game page and tools/paws-sim.
// Pure functions only: no DOM, no clock. Callers pass `random` (Math.random or the Daily seed).

export const key = (x, y) => `${x},${y}`;
export const DIRS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const STEPS = Object.values(DIRS);

/* ---------- Difficulty table (roadmap phase 10) ----------
 * Each chapter is 8 mazes. Values given as [first, last] ramp linearly across the chapter.
 * phone/desktop: maze sizes [width, height] for mazes 1–4 and 5–8.
 * cats: roster in arrival order. stepMs: chaser step time. chase/scatter: phase lengths in ms.
 * treats: treat count on the phone maze (scaled by floor area elsewhere).
 * prizes: map prizes unlocked by maze-in-chapter (1-based).
 */
export const CHAPTERS = [
  { id: "backyard", name: "Backyard", newIdea: "Meet Kitty, the chaser",
    phone: [[13, 13], [13, 15]], desktop: [[17, 13], [19, 13]],
    cats: ["chaser"], stepMs: [800, 660], chase: [7000, 7000], scatter: [5000, 4500], treats: [8, 10],
    prizes: { 1: [], 2: ["zoom"], 4: ["zoom", "squeak"], 6: ["zoom", "squeak", "magnet"] }, prizeCount: [1, 2], corners: false },
  { id: "kitchen", name: "Kitchen", newIdea: "Kit’n cuts you off ahead",
    phone: [[13, 15], [15, 15]], desktop: [[19, 15], [21, 15]],
    cats: ["chaser", "interceptor"], stepMs: [640, 560], chase: [7000, 7500], scatter: [4500, 4000], treats: [11, 13],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [2, 3], corners: true },
  { id: "park", name: "Park", newIdea: "Westley lurks, then pounces",
    phone: [[15, 15], [15, 15]], desktop: [[21, 15], [23, 17]],
    cats: ["chaser", "interceptor", "shadow"], stepMs: [580, 500], chase: [7500, 8000], scatter: [4000, 3500], treats: [13, 15],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [2, 3], corners: true },
  { id: "rooftops", name: "Rooftops", newIdea: "Shorter breaks between chases",
    phone: [[15, 15], [15, 17]], desktop: [[23, 17], [23, 17]],
    cats: ["chaser", "interceptor", "shadow"], stepMs: [500, 440], chase: [8000, 8500], scatter: [3500, 3000], treats: [15, 17],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [3, 3], corners: true },
  { id: "night", name: "Night", newIdea: "The fastest cats yet",
    phone: [[15, 17], [15, 17]], desktop: [[23, 17], [25, 17]],
    cats: ["chaser", "interceptor", "shadow"], stepMs: [440, 390], chase: [8500, 9000], scatter: [3000, 2500], treats: [17, 19],
    prizes: { 1: ["zoom", "squeak", "magnet"] }, prizeCount: [3, 4], corners: true },
];
export const MAZES_PER_CHAPTER = 8;
export const ENDLESS = { id: "endless", name: "Endless", newIdea: "Every trick at once" };

export const ROLE_NAMES = { chaser: "Kitty", interceptor: "Kit’n", shadow: "Westley" };
export const ROLE_PACE = { chaser: 1, interceptor: 1.12, shadow: 1.3 }; // multiplier on stepMs
export const SHADOW_CHARGE_PACE = 0.85; // a charging shadow is the fastest cat on the board
export const SHADOW_SIGHT = 5;          // path steps at which the shadow notices the dog
export const INTERCEPT_LOOKAHEAD = 4;
export const PLAYER_STEP_MS = 145, ZOOM_STEP_MS = 105;
export const FREEZE_MS = 5000, TOY_MS = 7000, ZOOM_MS = 4200;

const lerp = (range, t) => Array.isArray(range) ? range[0] + (range[1] - range[0]) * t : range;

/** Everything that defines one maze number. `phone` picks the portrait-phone maze sizes. */
export function levelConfig(level, { phone = false } = {}) {
  level = Math.max(1, Math.floor(level));
  const chapterIndex = Math.floor((level - 1) / MAZES_PER_CHAPTER);
  const maze = (level - 1) % MAZES_PER_CHAPTER + 1;
  const boss = maze === MAZES_PER_CHAPTER;
  let c, t, chapter;
  if (chapterIndex < CHAPTERS.length) {
    c = CHAPTERS[chapterIndex]; chapter = c; t = (maze - 1) / (MAZES_PER_CHAPTER - 1);
  } else {
    // Endless: the Night settings, 3% faster every 5 mazes, capped.
    const last = CHAPTERS[CHAPTERS.length - 1], n = level - CHAPTERS.length * MAZES_PER_CHAPTER - 1;
    c = { ...last, stepMs: Math.max(330, Math.round(last.stepMs[1] * Math.pow(0.97, Math.floor(n / 5)))),
      chase: 9000, scatter: 2500, treats: 19, prizeCount: 4 };
    chapter = { ...ENDLESS }; t = 1;
  }
  const sizes = phone ? c.phone : c.desktop, half = maze <= 4 ? 0 : 1;
  const [width, height] = sizes[half], [pw, ph] = c.phone[half];
  const goals = ["treats", "toys", "bells"];
  const objective = boss ? "treats" : goals[(maze - 1) % 3];
  let prizes = [];
  for (const [from, list] of Object.entries(c.prizes || {})) if (maze >= Number(from)) prizes = list;
  const prizeCount = prizes.length ? Math.round(lerp(c.prizeCount, t)) : 0;
  return {
    level, chapterIndex, chapter, maze, boss,
    width, height, phoneArea: (pw - 2) * (ph - 2), cats: c.cats.slice(),
    stepMs: Math.round(lerp(c.stepMs, t) * (boss ? 0.94 : 1)),
    chaseMs: Math.round(lerp(c.chase, t)), scatterMs: Math.round(lerp(c.scatter, t)),
    objective, treatsOnPhone: Math.round(lerp(c.treats, t) * (boss ? 1.25 : 1)),
    prizes, prizeCount, varyCorners: !!c.corners,
  };
}

/** Phase at a given number of ms into the maze. Mazes open with a short scatter as a head start. */
export function catPhase(cfg, elapsedMs) {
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
export function stepToward(grid, from, to) {
  const d = distancesFrom(grid, from);
  let k = key(to.x, to.y);
  if (!d.has(k) || k === key(from.x, from.y)) return { x: from.x, y: from.y };
  while (d.prev.get(k) !== key(from.x, from.y)) k = d.prev.get(k);
  const [x, y] = k.split(",").map(Number);
  return { x, y };
}

export function corners(width, height) {
  return [{ x: 1, y: 1 }, { x: width - 2, y: 1 }, { x: width - 2, y: height - 2 }, { x: 1, y: height - 2 }];
}

/** Carve a maze and place the start, exit, goal items, prizes and cats for `cfg`. */
export function generateMaze(cfg, random = Math.random) {
  const rand = n => Math.floor(random() * n);
  const { width, height } = cfg;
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
  const corner = corners(width, height), startIndex = cfg.varyCorners ? rand(4) : 0;
  const start = corner[startIndex], exit = corner[(startIndex + 2) % 4];
  const homes = [0, 1, 2, 3].filter(i => i !== startIndex).map(i => corner[i]); // scatter corners, farthest-from-start last
  homes.sort((a, b) => (Math.abs(b.x - start.x) + Math.abs(b.y - start.y)) - (Math.abs(a.x - start.x) + Math.abs(a.y - start.y)));

  const items = new Map();
  const phoneArea = cfg.phoneArea || (width - 2) * (height - 2);
  const required = cfg.objective === "treats"
    ? Math.max(6, Math.round(cfg.treatsOnPhone * Math.pow(phoneArea / ((width - 2) * (height - 2)), 1.2)))
    : 3;
  const near = new Set([key(start.x, start.y), key(exit.x, exit.y)]);
  for (const [dx, dy] of STEPS) near.add(key(start.x + dx, start.y + dy));
  const floors = [];
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) if (!grid[y][x] && !near.has(key(x, y))) floors.push({ x, y });
  const take = () => floors.splice(rand(floors.length), 1)[0];
  const goalType = cfg.objective === "treats" ? "treat" : cfg.objective === "toys" ? "toy" : "bell";
  for (let i = 0; i < required && floors.length; i++) { const p = take(); items.set(key(p.x, p.y), goalType); }
  for (let i = 0; i < cfg.prizeCount && floors.length && cfg.prizes.length; i++) { const p = take(); items.set(key(p.x, p.y), cfg.prizes[(i + cfg.level) % cfg.prizes.length]); }

  const dist = distancesFrom(grid, start), safe = Math.min(10, Math.floor((width + height) / 4));
  const cats = [];
  cfg.cats.forEach((role, id) => {
    const ok = p => (dist.get(key(p.x, p.y)) || 0) >= safe && Math.abs(p.x - exit.x) + Math.abs(p.y - exit.y) >= 3;
    let choices = floors.filter(p => ok(p) && !cats.some(c => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) < 4));
    if (!choices.length) choices = floors.filter(ok);
    if (!choices.length) choices = floors.slice();
    const pos = choices[rand(choices.length)];
    if (!pos) return;
    floors.splice(floors.indexOf(pos), 1);
    cats.push({ x: pos.x, y: pos.y, id, role, name: ROLE_NAMES[role], home: homes[id % homes.length], lastX: pos.x, lastY: pos.y });
  });
  return { grid, start, exit, items, required, cats };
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

/**
 * One cat decision. Returns { x, y, pace } where pace multiplies cfg.stepMs for the wait before its next step.
 * ctx: { grid, player, facing, phase, toyTarget, random }
 */
export function chooseCatMove(cat, ctx) {
  const { grid, player, facing, phase, toyTarget, random } = ctx;
  const basePace = ROLE_PACE[cat.role] ?? 1;
  if (toyTarget) return { ...stepToward(grid, cat, toyTarget), pace: basePace, mode: "toy" };
  if (phase === "scatter") {
    const home = cat.home || cat;
    // At home, the cat circles its corner instead of standing still.
    if (Math.abs(cat.x - home.x) + Math.abs(cat.y - home.y) <= 1) return { ...wander(grid, cat, random), pace: basePace * 1.15, mode: "scatter" };
    return { ...stepToward(grid, cat, home), pace: basePace * 1.05, mode: "scatter" };
  }
  if (cat.role === "interceptor") {
    const aim = interceptTarget(grid, player, facing);
    // Right beside the dog, stop predicting and pounce.
    const gap = Math.abs(cat.x - player.x) + Math.abs(cat.y - player.y);
    return { ...stepToward(grid, cat, gap <= 2 ? player : aim), pace: basePace, mode: "chase" };
  }
  if (cat.role === "shadow") {
    const steps = distancesFrom(grid, cat).get(key(player.x, player.y)) ?? Infinity;
    if (steps <= SHADOW_SIGHT) return { ...stepToward(grid, cat, player), pace: SHADOW_CHARGE_PACE, mode: "charge" };
    return { ...wander(grid, cat, random), pace: basePace, mode: "lurk" };
  }
  return { ...stepToward(grid, cat, player), pace: basePace, mode: "chase" };
}

/** A random step that avoids doubling back unless it is a dead end. */
export function wander(grid, cat, random = Math.random) {
  const options = STEPS.map(([dx, dy]) => ({ x: cat.x + dx, y: cat.y + dy })).filter(p => passable(grid, p.x, p.y));
  const forward = options.filter(p => p.x !== cat.lastX || p.y !== cat.lastY);
  const pool = forward.length ? forward : options;
  return pool.length ? pool[Math.floor(random() * pool.length)] : { x: cat.x, y: cat.y };
}

/* ---------- Stars and Biscuits (roadmap phase 9) ---------- */
export const PRICES = { splash: 15, toy: 20 };
export const MAX_CHARGES = 3;
export const STARTING_CHARGES = { splash: 2, toy: 2 };

/**
 * Par time in ms: a nearest-goal-first walk through every goal item and on to the exit,
 * at normal pace, with room for detours around cats.
 */
export function parTime(m) {
  const goals = [...m.items].filter(([, v]) => v === "treat" || v === "toy" || v === "bell").map(([k]) => k);
  let at = m.start, steps = 0;
  const left = new Set(goals);
  while (left.size) {
    const d = distancesFrom(m.grid, at);
    let best = null;
    for (const k of left) if (d.has(k) && (best === null || d.get(k) < d.get(best))) best = k;
    if (best === null) break;
    steps += d.get(best); left.delete(best);
    const [x, y] = best.split(",").map(Number); at = { x, y };
  }
  steps += distancesFrom(m.grid, at).get(key(m.exit.x, m.exit.y)) ?? 0;
  return Math.ceil((steps * PLAYER_STEP_MS * PAR_SLACK + PAR_EXTRA_MS) / 1000) * 1000;
}
export const PAR_SLACK = 1.7, PAR_EXTRA_MS = 4000;

/** Stars for a cleared maze: clear it, lose no hearts, beat par. */
export function starsFor({ lives, playMs, parMs }) {
  return 1 + (lives >= 3 ? 1 : 0) + (playMs <= parMs ? 1 : 0);
}
/** Biscuits for a cleared maze: one per goal item, plus 5 for clearing, 5 for no bumps, 10 for par. */
export function biscuitsFor({ collected, lives, playMs, parMs }) {
  return collected + 5 + (lives >= 3 ? 5 : 0) + (playMs <= parMs ? 10 : 0);
}
