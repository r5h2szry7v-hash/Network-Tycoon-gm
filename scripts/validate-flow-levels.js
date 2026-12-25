#!/usr/bin/env node
// Release gate for Great Flow Expedition. Validates authored routes and executes
// the same puzzle-generation and flow functions used by gameplay.
const fs = require('node:fs');
const vm = require('node:vm');
const file = 'public/flow/game.mjs';
const html = fs.readFileSync(file, 'utf8');
const marker = 'const LEVELS=';
const startAt = html.indexOf(marker);
if (startAt < 0) throw new Error(`Could not find ${marker} in ${file}`);
const arrayStart = startAt + marker.length;
const arrayEnd = html.indexOf('\n];', arrayStart);
if (arrayEnd < 0) throw new Error('Could not find the end of the LEVELS array');
const setupEnd = html.indexOf('\nfunction buildPuzzle', arrayEnd);
if (setupEnd < 0) throw new Error('Could not find the end of the generated campaign setup');
const campaignSource = 'const LEVELS=' + html.slice(arrayStart, arrayEnd + 3)
  + html.slice(arrayEnd + 3, setupEnd) + '\nLEVELS;';
const levels = vm.runInNewContext(campaignSource);
const errors = [];

const puzzleEnd = html.indexOf('\nfunction levelTimeLimit', setupEnd);
const flowStart = html.indexOf('\nfunction wheelCells', puzzleEnd);
const flowEnd = html.indexOf('\nfunction svgFor', flowStart);
if (puzzleEnd < 0 || flowStart < 0 || flowEnd < 0) throw new Error('Could not find gameplay puzzle or flow functions');
const runtimePuzzleSource = html.slice(setupEnd, puzzleEnd);
const runtimeFlowSource = html.slice(flowStart, flowEnd);
const runtimeCampaignSource = campaignSource.replace(/\nLEVELS;$/, '');
const runtimeResults = vm.runInNewContext(`
${runtimeCampaignSource}
const directions = ['N', 'E', 'S', 'W'];
const opposite = { N: 'S', E: 'W', S: 'N', W: 'E' };
let rows = 5, cols = 5, start = 10, goal = 14, goals = [14], sourcePorts = ['E'], goalPorts = { 14: 'S' };
${runtimePuzzleSource}
${runtimeFlowSource}
const gateRulesOk =
  nextFromTile({ kind: "gate", rot: 0, open: false }, "N").length === 0 &&
  nextFromTile({ kind: "gate", rot: 0, open: true }, "N").join() === "S" &&
  nextFromTile({ kind: "gate", rot: 0, open: true }, "S").join() === "N" &&
  nextFromTile({ kind: "gate", rot: 1, open: true }, "W").join() === "E" &&
  nextFromTile({ kind: "valve", rot: 0 }, "S").length === 0;
if (!gateRulesOk) throw new Error("Gate open/closed behavior or one-way valve behavior is incorrect");
LEVELS.map((cfg, index) => {
  levelIndex = index;
  rows = cfg.rows || 5;
  cols = cfg.cols || 5;
  start = cfg.start ?? 10;
  goals = cfg.goals || [cfg.goal ?? 14];
  goal = goals[0];
  sourcePorts = cfg.sourcePorts || ['E'];
  goalPorts = cfg.goalPorts || Object.fromEntries(goals.map(cell => [cell, 'S']));
  sources = cfg.sources?.length ? cfg.sources : [{ cell: start, port: sourcePorts[0], ports: sourcePorts, color: 'aqua' }];
  goalColors = cfg.goalColors || {};
  prisms = cfg.prisms || [];
  tiles = {};
  buildPuzzle(index);
  const initialGatesClosed = Object.values(tiles).filter(tile => tile.kind === 'gate').every(tile => tile.open === false);
  // Wheels: some taps on them, and only on them, must put their pipes right. Pots: the same water must pass them in order.
  const taps = wheelTurns(), onWheel = wheelCells(), wheelsOk = !!taps && (!cfg.wheels?.length || taps.some(Boolean)) && [...onWheel].every(cell => tiles[cell] && !['bridge', 'gate'].includes(tiles[cell].kind));
  (cfg.wheels || []).forEach((wheel, k) => wheel.cells.forEach(cell => { tiles[cell].rot = (tiles[cell].rot + (taps?.[k] || 0)) % 4; }));
  for (const [cell, rotation] of Object.entries(cfg.solution || {})) if (tiles[cell] && !onWheel.has(Number(cell))) tiles[cell].rot = rotation;
  const potsOk = !cfg.pots?.length || potsWatered(cfg.routes[0]) === cfg.pots.length && potsWatered([...cfg.routes[0]].reverse()) < cfg.pots.length;
  for (const tile of Object.values(tiles)) if (tile.kind === 'gate') tile.open = true;
  const flow = flowIsComplete();
  const legacyGateTiles = JSON.parse(JSON.stringify(tiles));
  for (const tile of Object.values(legacyGateTiles)) if (tile.kind === 'gate') delete tile.open;
  const legacyGateMigrationOk = Object.entries(migrateSavedRunTiles(legacyGateTiles, tiles)).filter(([, tile]) => tile.kind === 'gate').every(([cell, tile]) => tile.open === true && tile.rot === tiles[cell].rot);
  const savedTiles = JSON.parse(JSON.stringify(tiles));
  for (const [cell, tile] of Object.entries(savedTiles)) if (tile.kind === 'leak') {
    tile.rot = (tile.rot + 2) % 4;
    tile.sealedRot = (tile.sealedRot + 1) % 4;
  }
  const migrated = migrateSavedRunTiles(savedTiles, tiles);
  const migrationOk = Object.entries(tiles).every(([cell, tile]) => tile.kind !== 'leak'
    ? JSON.stringify(migrated[cell]) === JSON.stringify(savedTiles[cell])
    : migrated[cell].sealedRot === tile.sealedRot && migrated[cell].rot === savedTiles[cell].rot);
  const staleLayoutOk = JSON.stringify(migrateSavedRunTiles({ 999: { kind: 'elbow', rot: 1 } }, tiles)) === JSON.stringify(tiles);
  return { levelNo: index + 1, title: cfg.title, complete: !!flow, migrationOk, initialGatesClosed, legacyGateMigrationOk, staleLayoutOk, wheelsOk, potsOk };
});
`);
for (const result of runtimeResults) {
  if (!result.initialGatesClosed) errors.push(`Level ${result.levelNo} (${result.title}): new sluice gates must start closed`);
  if (!result.legacyGateMigrationOk) errors.push(`Level ${result.levelNo} (${result.title}): old gate saves must remain passable`);
  if (!result.complete) errors.push(`Level ${result.levelNo} (${result.title}): actual gameplay engine cannot complete its generated solution`);
  if (!result.wheelsOk) errors.push(`Level ${result.levelNo} (${result.title}): its wheels cannot put their four pipes right, or start solved`);
  if (!result.potsOk) errors.push(`Level ${result.levelNo} (${result.title}): its numbered pots are not in order along the route`);
  if (!result.staleLayoutOk) errors.push(`Level ${result.levelNo} (${result.title}): a run saved on an older layout must restart on the current board`);
  if (!result.migrationOk) errors.push(`Level ${result.levelNo} (${result.title}): saved-run leak migration did not preserve player tile rotations`);
}

const dirs = ['N', 'E', 'S', 'W'];
const opposite = { N: 'S', E: 'W', S: 'N', W: 'E' };
const rotate = (dir, turns) => dirs[(dirs.indexOf(dir) + turns + 4) % 4];

function validateLevel(cfg, levelNo) {
  const rows = cfg.rows || 5;
  const cols = cfg.cols || 5;
  const goals = cfg.goals || [cfg.goal ?? 14];
  const goalPorts = cfg.goalPorts || Object.fromEntries(goals.map(cell => [cell, 'S']));
  const goalColors = cfg.goalColors || {};
  const prisms = cfg.prisms || [];
  const sources = cfg.sources?.length ? cfg.sources : [{ cell: cfg.start ?? 10, ports: cfg.sourcePorts || ['E'], color: 'aqua' }];
  const routes = cfg.routes || [cfg.path];
  const transitions = new Map();
  const routeInfo = [];
  const prefix = `Level ${levelNo} (${cfg.title || 'untitled'})`;
  const fail = message => errors.push(`${prefix}: ${message}`);
  const dir = (from, to) => {
    if (to === from - cols) return 'N';
    if (to === from + 1 && Math.floor(to / cols) === Math.floor(from / cols)) return 'E';
    if (to === from + cols) return 'S';
    if (to === from - 1 && Math.floor(to / cols) === Math.floor(from / cols)) return 'W';
    return null;
  };
  const sourceAt = cell => sources.find(source => source.cell === cell);
  const axisAt = (route, cell) => {
    const at = route.indexOf(cell);
    if (at <= 0 || at >= route.length - 1) return null;
    const before = route[at - 1] - cell;
    const after = route[at + 1] - cell;
    return before === -after ? (Math.abs(before) === 1 ? 'horizontal' : 'vertical') : null;
  };

  if (!Array.isArray(routes) || !routes.length || routes.some(route => !Array.isArray(route) || route.length < 2)) {
    fail('missing or malformed route data');
    return;
  }
  const routedSources = new Set();
  routes.forEach((route, routeIndex) => {
    const source = sourceAt(route[0]);
    if (!source) fail(`route ${routeIndex + 1} starts at ${route[0]}, not an authored source`);
    else routedSources.add(source.cell);
    if (!goals.includes(route.at(-1))) fail(`route ${routeIndex + 1} ends at ${route.at(-1)}, which is not a goal`);
    const routeColors = [];
    let routeColor = source?.color || 'aqua';
    for (const cell of route) {
      const prism = prisms.find(item => item.cell === cell);
      if (prism) {
        if (routeColor !== prism.from) fail(`route ${routeIndex + 1} sends ${routeColor} water into a ${prism.from} → ${prism.to} prism`);
        else routeColor = prism.to;
      }
      routeColors.push(routeColor);
    }
    if (goals.includes(route.at(-1)) && goalColors[route.at(-1)] && routeColor !== goalColors[route.at(-1)]) {
      fail(`route ${routeIndex + 1} reaches the ${goalColors[route.at(-1)]} fountain with ${routeColor} water`);
    }
    for (let i = 1; i < route.length; i++) {
      const step = dir(route[i - 1], route[i]);
      if (!step) {
        fail(`route ${routeIndex + 1} has nonadjacent cells ${route[i - 1]} → ${route[i]}`);
        continue;
      }
      if (i === 1 && source) {
        const ports = source.ports || [source.port || 'E'];
        if (!ports.includes(step)) fail(`route ${routeIndex + 1} leaves through ${step}, absent from source ports`);
      }
      if (i === route.length - 1 && opposite[step] !== (goalPorts[route[i]] || 'S')) {
        fail(`route ${routeIndex + 1} enters goal ${route[i]} from ${opposite[step]}, expected ${goalPorts[route[i]] || 'S'}`);
      }
    }
    routeInfo.push({ route, source, color: source?.color || 'aqua', cellColors: routeColors });
    for (let i = 1; i < route.length - 1; i++) {
      const cell = route[i];
      const pair = [dir(cell, route[i - 1]), dir(cell, route[i + 1])];
      if (pair.includes(null)) continue;
      if (!transitions.has(cell)) transitions.set(cell, []);
      transitions.get(cell).push({ pair, routeIndex });
    }
  });
  for (const source of sources) if (!routedSources.has(source.cell)) fail(`source ${source.cell} has no authored route`);
  for (const goal of goals) {
    if (!routes.some(route => route.at(-1) === goal)) fail(`goal ${goal} has no authored route`);
  }

  for (let a = 0; a < routeInfo.length; a++) for (let b = a + 1; b < routeInfo.length; b++) {
    const first = routeInfo[a], second = routeInfo[b];
    for (const cell of first.route) if (second.route.includes(cell)) {
      const colorA = first.cellColors[first.route.indexOf(cell)], colorB = second.cellColors[second.route.indexOf(cell)];
      if (colorA === colorB) continue;
      const records = transitions.get(cell) || [];
      const isBridge = (cfg.bridges || []).includes(cell) || records.flatMap(record => record.pair).length >= 4;
      const axisA = axisAt(first.route, cell), axisB = axisAt(second.route, cell);
      if (!isBridge || !axisA || !axisB || axisA === axisB) fail(`different colors meet or mix at cell ${cell}`);
    }
  }

  const tiles = new Map();
  for (const [cell, records] of transitions) {
    const pairs = records.map(record => record.pair);
    const valve = (cfg.valves || []).includes(cell);
    const gate = (cfg.gates || []).includes(cell);
    const leak = (cfg.leaks || []).includes(cell);
    const prism = prisms.some(item => item.cell === cell);
    const splitter = (cfg.splitters || []).includes(cell);
    const bridge = (cfg.bridges || []).includes(cell);
    const ports = [...new Set(pairs.flat())];
    const kind = bridge ? 'bridge' : splitter ? 'splitter' : gate ? 'gate' : valve ? 'valve' : leak ? 'leak' : prism ? 'prism'
      : ports.length === 4 ? 'bridge'
      : (ports.includes('N') && ports.includes('S')) || (ports.includes('E') && ports.includes('W')) ? 'straight' : 'elbow';
    let rotation = 0;
    if (kind === 'valve' || kind === 'gate') {
      rotation = dirs.indexOf(pairs[0][0]);
      for (const [inlet, outlet] of pairs) if (outlet !== opposite[inlet]) fail(`${kind} at ${cell} is asked to turn ${inlet} → ${outlet}`);
    } else if (kind === 'splitter') {
      let solved = false;
      for (let turns = 0; turns < 4; turns++) {
        const inlet = rotate('W', turns);
        const outlets = [rotate('E', turns), rotate('S', turns)];
        if (inlet === pairs[0][0] && outlets.every(out => pairs.some(pair => pair[0] === inlet && pair[1] === out))) {
          rotation = turns;
          solved = true;
          break;
        }
      }
      if (!solved) fail(`splitter at ${cell} cannot serve its authored branches`);
    } else if (kind === 'bridge') {
      for (const [inlet, outlet] of pairs) if (outlet !== opposite[inlet]) fail(`bridge at ${cell} has a turning route ${inlet} → ${outlet}`);
    } else {
      if (kind === 'leak' && pairs.some(([inlet, outlet]) => outlet !== opposite[inlet])) fail(`leak at ${cell} must be a straight pressure joint`);
      const base = kind === 'elbow' ? ['N', 'E'] : ['N', 'S'];
      const solved = Array.from({ length: 4 }, (_, turns) => turns).find(turns => base.every(port => ports.includes(rotate(port, turns))));
      if (solved === undefined) fail(`${kind} at ${cell} cannot serve ports ${ports.join(',')}`);
      else rotation = solved;
    }
    tiles.set(cell, { kind, rotation, sealedRotation: rotation, open: kind === 'gate' });
  }

  const pipePorts = tile => {
    const base = tile.kind === 'elbow' ? ['N', 'E'] : tile.kind === 'splitter' ? ['W', 'E', 'S'] : ['N', 'S'];
    return base.map(port => rotate(port, tile.rotation));
  };
  const nextFromTile = (tile, entry) => {
    if (tile.kind === 'gate') {
      const ports = tile.open ? pipePorts(tile) : [];
      return ports.includes(entry) ? ports.filter(port => port !== entry) : [];
    }
    if (tile.kind === 'valve') return entry === dirs[tile.rotation] ? [dirs[(tile.rotation + 2) % 4]] : [];
    if (tile.kind === 'leak' && tile.rotation !== tile.sealedRotation) return [];
    if (tile.kind === 'splitter') {
      const inlet = rotate('W', tile.rotation);
      return entry === inlet ? [rotate('E', tile.rotation), rotate('S', tile.rotation)] : [];
    }
    if (tile.kind === 'bridge') return [opposite[entry]];
    const ports = pipePorts(tile);
    return ports.includes(entry) ? ports.filter(port => port !== entry) : [];
  };
  const search = (source, target) => {
    const queue = (source.ports || [source.port || 'E']).map(out => ({ at: source.cell, out, color: source.color || 'aqua', seen: new Set([source.cell]) }));
    while (queue.length) {
      const step = queue.shift();
      const next = step.at + (step.out === 'N' ? -cols : step.out === 'S' ? cols : step.out === 'E' ? 1 : -1);
      if (next < 0 || next >= rows * cols || step.out === 'E' && step.at % cols === cols - 1
          || step.out === 'W' && step.at % cols === 0 || step.seen.has(next)) continue;
      const entry = opposite[step.out];
      if (goals.includes(next)) {
        if (next === target && entry === (goalPorts[next] || 'S') && (!goalColors[next] || step.color === goalColors[next])) return true;
        continue;
      }
      const tile = tiles.get(next);
      if (!tile) continue;
      let color = step.color;
      const prism = tile.kind === 'prism' && prisms.find(item => item.cell === next);
      if (prism) {
        if (color !== prism.from) continue;
        color = prism.to;
      }
      for (const out of nextFromTile(tile, entry)) {
        const seen = new Set(step.seen);
        seen.add(next);
        queue.push({ at: next, out, color, seen });
      }
    }
    return false;
  };
  for (const goal of goals) {
    if (!sources.some(source => search(source, goal))) fail(`generated solution does not reach matching goal ${goal} under game flow rules`);
  }
  for (const source of sources) for (const goal of goals) {
    const authored = routes.some(route => route[0] === source.cell && route.at(-1) === goal);
    if (!authored && search(source, goal)) fail(`source ${source.cell} can also feed unintended goal ${goal}`);
  }
}

levels.forEach((cfg, index) => validateLevel(cfg, index + 1));
const countWords = { one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
levels.forEach((cfg, index) => {
  const hint = `${cfg.opening || ''} ${cfg.fail || ''}`.toLowerCase();
  const said = hint.match(/\b(two|three|four|five|six)\s+(?:\w+\s+)?valves\b/); // "one valve on each branch" is per-branch, so only plural counts are checked
  if (said && countWords[said[1]] !== (cfg.valves || []).length) errors.push(`Level ${index + 1} (${cfg.title}): hint says "${said[0]}" but the level has ${(cfg.valves || []).length}`);
});
if (levels.length !== 500) errors.push(`Campaign has ${levels.length} levels, expected 500`);
const checkRange = (from, to, predicate, label) => {
  for (let index = from - 1; index < to; index++) if (!predicate(levels[index])) {
    errors.push(`Level ${index + 1} must include ${label}`);
  }
};
checkRange(101, 112, level => level.time === 60, 'the one-minute time limit');
checkRange(101, 112, level => level.sources?.length === 2 && level.goals.length === 2, 'two colored sources and two fountains');
checkRange(101, 104, level => !(level.bridges || []).length, 'separate introductory color channels');
checkRange(105, 112, level => (level.bridges || []).length <= 1, 'a single non-mixing bridge or a separate-channel round');
checkRange(113, 124, level => (level.gates || []).length > 0, 'at least one sluice gate');
checkRange(125, 136, level => (level.leaks || []).length > 0, 'at least one sealable leak');
checkRange(137, 148, level => level.sources?.length === 2 && (level.gates || []).length > 0 && (level.leaks || []).length > 0, 'colored routes, sluice gates, and leaks together');
checkRange(149, 161, level => level.time === 60, 'one-minute challenges');
checkRange(149, 161, level => level.sources?.length === 2 && level.goals.length === 2, 'two colored sources and matching goals');
checkRange(162, 174, level => (level.gates || []).length > 0, 'at least one sluice gate');
checkRange(175, 187, level => (level.leaks || []).length > 0, 'at least one sealable leak');
checkRange(188, 200, level => level.sources?.length === 2 && (level.gates || []).length > 0 && (level.leaks || []).length > 0, 'combined color, gate, and leak mechanics');
checkRange(201, 212, level => level.prisms?.length > 0 && !level.gates?.length && !level.leaks?.length, 'a simple color-shifting prism introduction');
checkRange(213, 224, level => level.prisms?.length > 0, 'a color-shifting prism with gate introductions');
checkRange(225, 236, level => level.prisms?.length > 0, 'a color-shifting prism with leak introductions');
checkRange(237, 250, level => level.sources?.length === 2 && level.bridges?.length > 0 && level.prisms?.length === 2, 'two prism-shifted colors and a shared crossing');
const extraTime = level => level.pots.length ? 30 : level.wheels.length ? 15 : 0;
for (let n = 251; n <= 500; n++) {
  const level = levels[n - 1], ideas = [level.wheels.length > 0, level.pots.length > 1], last = n % 5;
  if (ideas[0] !== (last === 2)) errors.push(`Level ${n} (${level.title}): turning wheels belong on levels ending in 2 and 7`);
  if (ideas[1] !== (last === 4)) errors.push(`Level ${n} (${level.title}): numbered pots belong on levels ending in 4 and 9`);
  if (last === 0 && n < 500 && (level.valves.length || level.gates.length || level.leaks.length)) errors.push(`Level ${n} (${level.title}): every fifth level is a breather, with no valves, gates or leaks`);
}
checkRange(251, 375, level => level.rows === 7 && level.cols === 7 && level.time === 75 + extraTime(level), 'a 7x7 board with 75 seconds (90 with wheels, 105 with pots)');
checkRange(376, 500, level => level.rows === 8 && level.cols === 7 && level.time === 90 + extraTime(level), 'a 7-wide, 8-tall board with 90 seconds (105 with wheels, 120 with pots)');
if (new Set(levels.map(level => level.title)).size < levels.length - 10) errors.push('Too many repeated level titles');
if (levels.slice(212, 224).filter(level => level.gates?.length).length < 9) errors.push('Levels 213–224 must include at least nine prism-and-gate rounds with lighter rounds between them');
if (levels.slice(224, 236).filter(level => level.leaks?.length).length < 9) errors.push('Levels 225–236 must include at least nine prism-and-leak rounds with lighter rounds between them');
if (levels.slice(236, 250).filter(level => level.gates?.length && level.leaks?.length).length < 10) errors.push('Levels 237–250 must include at least ten full compound rounds with easier color-crossing rounds between them');
if (errors.length) {
  console.error(`Great Flow solvability check failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`Great Flow solvability check passed for all ${levels.length} levels.`);
}
