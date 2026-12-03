// The calendar and versioned seed are shared by all five Daily editions.
// Changing a generator incompatibly requires a new seed version.
const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"
});
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const TIERS = ["Easy", "Gentle", "Steady", "Tricky", "Tough", "Expert", "Maximum"];
export const DIRECTIONS = ["north", "east", "south", "west"];
export const ARROWS = ["↑", "→", "↓", "←"];
const ALL_DIRECTIONS = [0, 1, 2, 3];

export function dayKey(date = new Date()) {
  const parts = Object.fromEntries(calendar.formatToParts(date).map(({type, value}) => [type, value]));
  return [parts.year, parts.month, parts.day].join("-");
}

export function offsetDay(key, days) {
  const date = new Date(key + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayTier(key) {
  return (new Date(key + "T12:00:00Z").getUTCDay() + 6) % 7;
}

export function seededRandom(key) {
  let state = 2166136261;
  for (const char of key) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, random) {
  const values = [...list];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

const range = length => Array.from({length}, (_, index) => index);
const pick = (values, random) => values[Math.floor(random() * values.length)];

export function step(index, direction, width, height, distance = 1) {
  const row = Math.floor(index / width);
  const col = index % width;
  const nextRow = row + [-1, 0, 1, 0][direction] * distance;
  const nextCol = col + [0, 1, 0, -1][direction] * distance;
  return nextRow >= 0 && nextRow < height && nextCol >= 0 && nextCol < width
    ? nextRow * width + nextCol : -1;
}

export function directionBetween(from, to, width) {
  if (Math.floor(from / width) === Math.floor(to / width)) return to > from ? 1 : 3;
  return to > from ? 2 : 0;
}

function neighbors(index, size) {
  return ALL_DIRECTIONS.map(direction => step(index, direction, size, size)).filter(next => next >= 0);
}

function walk(start, adjacent, allowed = () => true) {
  const reached = new Set([start]);
  const queue = [start];
  for (const index of queue) {
    for (const next of adjacent(index)) {
      if (reached.has(next) || !allowed(next)) continue;
      reached.add(next);
      queue.push(next);
    }
  }
  return queue;
}

const GARDEN = [
  ["🌻", "Sunflower"], ["🌷", "Tulip"], ["🌵", "Cactus"], ["🍄", "Mushroom"],
  ["🍓", "Strawberry"], ["🍋", "Lemon"], ["🍐", "Pear"], ["🍎", "Apple"],
  ["🍒", "Cherries"], ["🫐", "Blueberries"], ["🍇", "Grapes"], ["🍊", "Orange"],
  ["🍉", "Watermelon"], ["🥝", "Kiwi"], ["🍑", "Peach"], ["🍍", "Pineapple"],
  ["🥕", "Carrot"], ["🌽", "Corn"], ["🥦", "Broccoli"], ["🫛", "Peas"],
  ["🪻", "Hyacinth"], ["🪴", "Planter"], ["🍁", "Maple leaf"], ["🍀", "Clover"],
  ["🌿", "Herb"], ["🌹", "Rose"], ["🪷", "Lotus"], ["🌼", "Daisy"],
  ["🌸", "Blossom"], ["🥥", "Coconut"], ["🦋", "Butterfly"], ["🐝", "Bee"],
  ["🐞", "Ladybug"], ["🐌", "Snail"], ["🐛", "Caterpillar"], ["🪺", "Nest"]
];

function garden(tier, random) {
  const pairs = tier + 5;
  const cards = shuffled(shuffled(range(GARDEN.length), random).slice(0, pairs)
    .flatMap(id => [0, 1].map(side => ({id, side, icon: GARDEN[id][0], name: GARDEN[id][1]}))), random);
  const cols = tier < 2 ? 4 : 6;
  return {cards, pairs, cols, turns: pairs * 3 + 5 - tier, preview: 6 - tier};
}

function routeWithSteps(size, lengths, random) {
  // A bounded self-avoiding walk. Jumped squares are reserved as gaps.
  for (let attempt = 0; attempt < 40; attempt++) {
    const start = pick(range(size * size), random);
    const path = [start], gaps = [], used = new Set(path);
    let nodes = 0;
    function extend() {
      const depth = path.length - 1;
      if (depth === lengths.length) return true;
      if (++nodes > 2800) return false;
      const cell = path.at(-1), length = lengths[depth];
      for (const direction of shuffled(ALL_DIRECTIONS, random)) {
        const next = step(cell, direction, size, size, length);
        const gap = length === 2 ? step(cell, direction, size, size) : -1;
        if (next < 0 || used.has(next) || used.has(gap)) continue;
        used.add(next);
        path.push(next);
        if (gap >= 0) {
          used.add(gap);
          gaps.push(gap);
        }
        if (extend()) return true;
        path.pop();
        used.delete(next);
        if (gap >= 0) {
          used.delete(gap);
          gaps.pop();
        }
      }
      return false;
    }
    if (extend()) return {path, gaps};
  }
  throw new Error("Could not find a Daily route");
}

const turnMask = (mask, turns) => ((mask << turns) | (mask >> (4 - turns))) & 15;
const bit = direction => 1 << direction;
const opposite = direction => (direction + 2) % 4;

function flow(tier, random) {
  const size = 5 + Math.floor(tier / 2);
  const {path} = routeWithSteps(size, Array(7 + tier * 2).fill(1), random);
  const start = path[0], goal = path.at(-1);
  const sourcePort = directionBetween(start, path[1], size);
  const goalPort = directionBetween(goal, path.at(-2), size);
  const offsets = Object.fromEntries(path.map((cell, index) => [cell, index]));
  const relays = range(1 + Math.floor(tier / 2)).map(index =>
    path[Math.floor((index + 1) * (path.length - 1) / (2 + Math.floor(tier / 2)))]);
  const blanks = new Set(shuffled(range(size * size).filter(index => offsets[index] === undefined), random)
    .slice(0, Math.max(0, 12 - 2 * tier)));
  const tiles = range(size * size).map(cell => {
    if (cell === start || cell === goal || blanks.has(cell)) return 0;
    const offset = offsets[cell];
    if (offset === undefined) return pick([3, 6, 9, 12, 5, 10], random);
    return bit(directionBetween(cell, path[offset - 1], size)) |
      bit(directionBetween(cell, path[offset + 1], size));
  });
  const turns = tiles.map(mask => mask ? Math.floor(random() * 4) : 0);
  turns[path[1]] = 1; // Close the inlet so the puzzle never starts solved.
  const entry = bit(opposite(sourcePort));
  while (turnMask(tiles[path[1]], turns[path[1]]) & entry) turns[path[1]] = (turns[path[1]] + 1) % 4;
  return {size, start, goal, relays, sourcePort, goalPort, tiles, turns, path};
}

export function traceFlow(puzzle, turns) {
  const {size, start, goal, sourcePort, goalPort, tiles, relays} = puzzle;
  const visited = [start], seen = new Set(visited);
  let index = start, direction = sourcePort;
  while (true) {
    index = step(index, direction, size, size);
    if (index < 0 || seen.has(index)) break;
    const entry = opposite(direction);
    if (index === goal) return {won: entry === goalPort && relays.every(cell => seen.has(cell)), visited: [...visited, goal]};
    const mask = turnMask(tiles[index], turns[index] ?? 0);
    if (!(mask & bit(entry))) break;
    direction = ALL_DIRECTIONS.find(port => port !== entry && (mask & bit(port)));
    if (direction === undefined) break;
    visited.push(index);
    seen.add(index);
  }
  return {won: false, visited};
}

export function pipePorts(mask, turns) {
  return ALL_DIRECTIONS.filter(direction => turnMask(mask, turns) & bit(direction));
}

function tinker(tier, random) {
  const size = 5 + Math.floor(tier / 2);
  const partCount = 5 + tier;
  const springCount = 1 + Math.floor(tier / 2);
  const springs = new Set(shuffled(range(partCount).map(index => index + 1), random).slice(0, springCount));
  const lengths = range(partCount + 1).map(index => springs.has(index) ? 2 : 1);
  const {path, gaps} = routeWithSteps(size, lengths, random);
  const solution = Object.fromEntries(path.slice(1, -1).map((cell, index) => [cell, {
    type: lengths[index + 1] === 2 ? "spring" : "belt",
    direction: directionBetween(cell, path[index + 2], size)
  }]));
  const fixedCells = shuffled(path.slice(1, -1).filter(cell => solution[cell].type === "belt"), random)
    .slice(0, Math.max(0, 3 - Math.floor(tier / 2)));
  const fixed = Object.fromEntries(fixedCells.map(cell => [cell, solution[cell]]));
  const fuelCount = 1 + Math.floor(tier / 2);
  const fuel = range(fuelCount).map(index => path[Math.floor((index + 1) * (path.length - 1) / (fuelCount + 1))]);
  const walls = shuffled(range(size * size).filter(cell => !path.includes(cell) && !gaps.includes(cell)), random)
    .slice(0, 3 + tier);
  return {
    size, start: path[0], goal: path.at(-1), entry: directionBetween(path[0], path[1], size),
    gaps, walls, fuel, fixed, solution,
    stock: {belt: partCount - springCount - fixedCells.length + (tier < 3 ? 1 : 0), spring: springCount}
  };
}

export function traceMachine(puzzle, placed) {
  const {size, start, goal, entry, fuel, fixed, walls, gaps} = puzzle;
  const visited = [start], seen = new Set(visited);
  let cell = step(start, entry, size, size);
  while (cell >= 0 && !seen.has(cell) && !walls.includes(cell) && !gaps.includes(cell)) {
    visited.push(cell);
    seen.add(cell);
    if (cell === goal) return {won: fuel.every(checkpoint => seen.has(checkpoint)), visited};
    const part = fixed[cell] ?? placed[cell];
    if (!part) break;
    cell = step(cell, part.direction, size, size, part.type === "spring" ? 2 : 1);
  }
  return {won: false, visited};
}

function catAt(patrol, beat) {
  const phase = beat % 4;
  return patrol[phase <= 2 ? phase : 1];
}

export function moveMaze(puzzle, run, direction) {
  const target = direction === -1 ? run.position : step(run.position, direction, puzzle.size, puzzle.size);
  if (target < 0 || !puzzle.open[target]) return null;
  const caught = puzzle.cats.some((patrol) =>
    catAt(patrol, run.beat + 1) === target ||
    (catAt(patrol, run.beat) === target && catAt(patrol, run.beat + 1) === run.position));
  const id = puzzle.treats.indexOf(target);
  const treats = !caught && id >= 0 ? run.treats | (1 << id) : run.treats;
  return {
    position: caught ? puzzle.start : target, beat: caught ? 0 : (run.beat + 1) % 4,
    treats, caught,
    won: !caught && target === puzzle.goal && treats === (1 << puzzle.treats.length) - 1
  };
}

export function mazeCats(puzzle, beat) {
  return puzzle.cats.map(patrol => catAt(patrol, beat));
}

export function solveMaze(puzzle) {
  const initial = {position: puzzle.start, beat: 0, treats: 0, previous: -1};
  const queue = [initial], seen = new Set();
  for (let index = 0; index < queue.length; index++) {
    const run = queue[index];
    if (run.won) {
      const actions = [];
      for (let entry = run; entry.previous >= 0; entry = queue[entry.previous]) actions.push(entry.action);
      return actions.reverse();
    }
    for (const action of [...ALL_DIRECTIONS, -1]) {
      const next = moveMaze(puzzle, run, action);
      if (!next || next.caught) continue;
      const key = (next.treats * 4 + next.beat) * puzzle.open.length + next.position;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({...next, previous: index, action});
    }
  }
  return null;
}

function maze(tier, random) {
  const size = 7 + 2 * Math.floor(tier / 2);
  const treatCount = tier + 2;
  const catCount = 1 + Math.floor(tier / 3);
  for (let attempt = 0; attempt < 100; attempt++) {
    const start = pick(range((size + 1) / 2), random) * size * 2;
    const open = Array(size * size).fill(false);
    const stack = [start];
    open[start] = true;
    while (stack.length) {
      const cell = stack.at(-1);
      const choices = ALL_DIRECTIONS.filter(direction => {
        const next = step(cell, direction, size, size, 2);
        return next >= 0 && !open[next];
      });
      if (!choices.length) {
        stack.pop();
        continue;
      }
      const direction = pick(choices, random);
      const next = step(cell, direction, size, size, 2);
      open[step(cell, direction, size, size)] = open[next] = true;
      stack.push(next);
    }
    const trail = cell => neighbors(cell, size).filter(next => open[next]);
    // Loops offer alternate routes around patrolling cats.
    const loops = shuffled(range(open.length).filter(cell => !open[cell] && trail(cell).length === 2), random);
    for (const cell of loops.slice(0, 3 + tier)) open[cell] = true;
    const fromStart = walk(start, trail);
    const goal = pick(fromStart.slice(-4), random);
    const treats = shuffled(fromStart.slice(4).filter(cell => cell !== goal), random).slice(0, treatCount);
    const anchors = shuffled(fromStart.slice(6).filter(cell => cell !== goal), random);
    const cats = [];
    for (const anchor of anchors) {
      const patrol = walk(anchor, trail).slice(0, 3);
      if (patrol.length < 3 || patrol.includes(start) ||
          !trail(patrol[1]).includes(patrol[2]) || patrol.some(cell => cats.flat().includes(cell))) continue;
      cats.push(patrol);
      if (cats.length === catCount) break;
    }
    if (cats.length !== catCount || treats.length !== treatCount) continue;
    const puzzle = {size, open, start, goal, treats, cats};
    const solution = solveMaze(puzzle);
    if (solution) return {...puzzle, goalSteps: solution.length, steps: solution.length + 28 - 2 * tier};
  }
  throw new Error("Could not certify a Daily maze");
}

function surrounding(cell, size) {
  const row = Math.floor(cell / size), col = cell % size, adjacent = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(size - 1, col + 1); c++) {
      if (r !== row || c !== col) adjacent.push(r * size + c);
    }
  }
  return adjacent;
}

export function rescueFlood(puzzle, start, opened, flagged = new Set()) {
  if (puzzle.hazards.includes(start) || flagged.has(start)) return [];
  return walk(start, cell => puzzle.clues[cell] === 0 ? surrounding(cell, puzzle.size) : [],
    next => !flagged.has(next)).filter(cell => !opened.has(cell));
}

export function rescuedCritters(puzzle, opened) {
  const connected = new Set(walk(puzzle.home, cell => neighbors(cell, puzzle.size), cell => opened.has(cell)));
  return puzzle.critters.filter(cell => connected.has(cell));
}

export function solveRescue(puzzle) {
  const {size, home, initial, clues, rowTotals} = puzzle;
  const cells = range(size * size);
  const opened = new Set(initial);
  const knownHazards = new Set();
  const moves = [];
  const addConstraint = (constraints, list, total) => {
    const pending = list.filter(cell => !opened.has(cell) && !knownHazards.has(cell));
    if (pending.length) constraints.push({cells: pending, need: total - list.filter(cell => knownHazards.has(cell)).length});
  };
  while (rescuedCritters(puzzle, opened).length < puzzle.critters.length) {
    const constraints = [];
    for (const cell of opened) addConstraint(constraints, surrounding(cell, size), clues[cell]);
    for (let row = 0; row < size; row++) addConstraint(constraints, cells.slice(row * size, (row + 1) * size), rowTotals[row]);
    const safe = new Set(), mines = new Set();
    for (const {cells: unknown, need} of constraints) {
      if (need === 0) unknown.forEach(cell => safe.add(cell));
      if (need === unknown.length) unknown.forEach(cell => mines.add(cell));
    }
    if (!safe.size && !mines.size) {
      for (const a of constraints) for (const b of constraints) {
        if (a.cells.length >= b.cells.length || !a.cells.every(cell => b.cells.includes(cell))) continue;
        const diff = b.cells.filter(cell => !a.cells.includes(cell));
        if (a.need === b.need) diff.forEach(cell => safe.add(cell));
        if (b.need - a.need === diff.length) diff.forEach(cell => mines.add(cell));
      }
    }
    if (!safe.size && !mines.size) return null;
    for (const cell of mines) knownHazards.add(cell);
    for (const cell of safe) {
      if (opened.has(cell)) continue;
      const cleared = rescueFlood(puzzle, cell, opened);
      if (!cleared.length) return null;
      moves.push(cell);
      for (const next of cleared) opened.add(next);
      if (rescuedCritters(puzzle, opened).length === puzzle.critters.length) break;
    }
  }
  return opened.has(home) && moves.length ? moves : null;
}

function rescue(tier, random) {
  const size = 5 + Math.floor(tier / 2);
  const hazardCount = 4 + 2 * tier;
  const cells = range(size * size);
  for (let attempt = 0; attempt < 120; attempt++) {
    const home = pick([0, size - 1, size * (size - 1), size * size - 1], random);
    const protectedCells = [home, ...surrounding(home, size)];
    const hazards = shuffled(cells.filter(cell => !protectedCells.includes(cell)), random).slice(0, hazardCount);
    const clues = cells.map(cell => surrounding(cell, size).filter(next => hazards.includes(next)).length);
    const rowTotals = range(size).map(row => hazards.filter(cell => Math.floor(cell / size) === row).length);
    const trail = walk(home, cell => neighbors(cell, size), next => !hazards.includes(next));
    const board = {size, hazards, clues, rowTotals, home};
    const initial = rescueFlood(board, home, new Set());
    const candidates = shuffled(trail.filter(cell => !initial.includes(cell)), random);
    const critters = candidates.slice(0, 3);
    if (critters.length !== 3) continue;
    for (const extra of candidates.slice(3, 3 + Math.max(0, 3 - Math.floor(tier / 2)))) {
      if (!initial.includes(extra)) initial.push(extra);
    }
    const puzzle = {...board, initial, critters};
    const solution = solveRescue(puzzle);
    if (solution) return {...puzzle, goalMoves: solution.length};
  }
  throw new Error("Could not certify a Daily rescue trail");
}

const generators = {match: garden, tinker, paws: maze, flow, rescue};

export function dailyPuzzle(key, game) {
  const tier = dayTier(key);
  const random = seededRandom("nt-daily-v1:" + key + ":" + game);
  return {...generators[game](tier, random), tier};
}
