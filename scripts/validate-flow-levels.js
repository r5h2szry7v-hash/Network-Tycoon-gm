#!/usr/bin/env node
// Release gate for Great Flow Expedition puzzle data. Confirms every authored
// route is legal, tile mechanics can implement its turns, and solved tiles pass
// the same directed-flow rules used by the game.
const fs = require('node:fs');
const vm = require('node:vm');
const file = 'public/flow/index.html';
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
const dirs = ['N', 'E', 'S', 'W'];
const opposite = { N: 'S', E: 'W', S: 'N', W: 'E' };
const errors = [];
const rotate = (dir, turns) => dirs[(dirs.indexOf(dir) + turns + 4) % 4];

function validateLevel(cfg, levelNo) {
  const rows = cfg.rows || 5;
  const cols = cfg.cols || 5;
  const start = cfg.start ?? 10;
  const goals = cfg.goals || [cfg.goal ?? 14];
  const routes = cfg.routes || [cfg.path];
  const sourcePorts = cfg.sourcePorts || ['E'];
  const goalPorts = cfg.goalPorts || Object.fromEntries(goals.map(cell => [cell, 'S']));
  const transitions = new Map();
  const prefix = `Level ${levelNo} (${cfg.title || 'untitled'})`;
  const fail = message => errors.push(`${prefix}: ${message}`);
  const dir = (from, to) => {
    if (to === from - cols) return 'N';
    if (to === from + 1 && Math.floor(to / cols) === Math.floor(from / cols)) return 'E';
    if (to === from + cols) return 'S';
    if (to === from - 1 && Math.floor(to / cols) === Math.floor(from / cols)) return 'W';
    return null;
  };
  if (!Array.isArray(routes) || !routes.length || routes.some(route => !Array.isArray(route) || route.length < 2)) {
    fail('missing or malformed route data');
    return;
  }

  routes.forEach((route, routeIndex) => {
    if (route[0] !== start) fail(`route ${routeIndex + 1} starts at ${route[0]}, not source ${start}`);
    if (!goals.includes(route.at(-1))) fail(`route ${routeIndex + 1} ends at ${route.at(-1)}, which is not a goal`);
    for (let i = 1; i < route.length; i++) {
      const step = dir(route[i - 1], route[i]);
      if (!step) {
        fail(`route ${routeIndex + 1} has nonadjacent cells ${route[i - 1]} → ${route[i]}`);
        continue;
      }
      if (i === 1 && !sourcePorts.includes(step)) fail(`route ${routeIndex + 1} leaves through ${step}, absent from source ports`);
      if (i === route.length - 1 && opposite[step] !== (goalPorts[route[i]] || 'S')) {
        fail(`route ${routeIndex + 1} enters goal ${route[i]} from ${opposite[step]}, expected ${goalPorts[route[i]] || 'S'}`);
      }
    }
    for (let i = 1; i < route.length - 1; i++) {
      const cell = route[i];
      const pair = [dir(cell, route[i - 1]), dir(cell, route[i + 1])];
      if (pair.includes(null)) continue;
      if (!transitions.has(cell)) transitions.set(cell, []);
      transitions.get(cell).push(pair);
    }
  });
  for (const goal of goals) {
    if (!routes.some(route => route.at(-1) === goal)) fail(`goal ${goal} has no authored route`);
  }

  const tiles = new Map();
  for (const [cell, pairs] of transitions) {
    const isValve = (cfg.valves || []).includes(cell);
    const isSplitter = (cfg.splitters || []).includes(cell);
    const isBridge = (cfg.bridges || []).includes(cell);
    const ports = [...new Set(pairs.flat())];
    const kind = isBridge ? 'bridge' : isSplitter ? 'splitter' : isValve ? 'valve'
      : ports.length === 4 ? 'bridge'
      : ports.includes('N') && ports.includes('S') || ports.includes('E') && ports.includes('W') ? 'straight' : 'elbow';
    let rotation = 0;

    if (kind === 'valve') {
      rotation = dirs.indexOf(pairs[0][0]);
      for (const [inlet, outlet] of pairs) {
        if (outlet !== opposite[inlet]) fail(`valve at ${cell} is asked to turn ${inlet} → ${outlet}`);
      }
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
      if (!solved) fail(`splitter at ${cell} cannot serve its authored branches ${JSON.stringify(pairs)}`);
    } else if (kind === 'bridge') {
      for (const [inlet, outlet] of pairs) {
        if (outlet !== opposite[inlet]) fail(`bridge at ${cell} has a turning route ${inlet} → ${outlet}`);
      }
    } else {
      const base = kind === 'straight' ? ['N', 'S'] : ['N', 'E'];
      const solved = Array.from({ length: 4 }, (_, turns) => turns).find(turns => base.every(port => ports.includes(rotate(port, turns))));
      if (solved === undefined) fail(`${kind} at ${cell} cannot serve ports ${ports.join(',')}`);
      else rotation = solved;
    }
    tiles.set(cell, { kind, rotation });
  }

  const pipePorts = tile => {
    const base = tile.kind === 'elbow' ? ['N', 'E'] : tile.kind === 'splitter' ? ['W', 'E', 'S'] : ['N', 'S'];
    return base.map(port => rotate(port, tile.rotation));
  };
  const nextFromTile = (tile, entry) => {
    if (tile.kind === 'valve') return entry === dirs[tile.rotation] ? [dirs[(tile.rotation + 2) % 4]] : [];
    if (tile.kind === 'splitter') {
      const inlet = rotate('W', tile.rotation);
      return entry === inlet ? [rotate('E', tile.rotation), rotate('S', tile.rotation)] : [];
    }
    if (tile.kind === 'bridge') return [opposite[entry]];
    const ports = pipePorts(tile);
    return ports.includes(entry) ? ports.filter(port => port !== entry) : [];
  };
  for (const goal of goals) {
    const queue = sourcePorts.map(out => ({ at: start, out, seen: new Set([start]) }));
    let reached = false;
    while (queue.length && !reached) {
      const step = queue.shift();
      const next = step.at + (step.out === 'N' ? -cols : step.out === 'S' ? cols : step.out === 'E' ? 1 : -1);
      if (next < 0 || next >= rows * cols || step.out === 'E' && step.at % cols === cols - 1
          || step.out === 'W' && step.at % cols === 0 || step.seen.has(next)) continue;
      const entry = opposite[step.out];
      if (next === goal) {
        if (entry === (goalPorts[goal] || 'S')) reached = true;
        continue;
      }
      const tile = tiles.get(next);
      if (!tile) continue;
      for (const out of nextFromTile(tile, entry)) {
        const seen = new Set(step.seen);
        seen.add(next);
        queue.push({ at: next, out, seen });
      }
    }
    if (!reached) fail(`generated solution does not reach goal ${goal} under game flow rules`);
  }
}

levels.forEach(validateLevel);
if (errors.length) {
  console.error(`Great Flow solvability check failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`Great Flow solvability check passed for all ${levels.length} levels.`);
}
