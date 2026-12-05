/* global module */
// Critter Rescue's board rules: clues, the deduction solver and the board generator. The page, the Daily
// puzzle fixtures and tests/rescue-rules.test.mjs all run this file. Boards are flat arrays of n*n cells;
// `random` is a function returning a number in [0, 1), so Daily boards can be seeded.
(function (root) {
  "use strict";

  // Board sizes. A size's first ten wins ramp from introHazards to maxHazards; after that rounds
  // alternate between maxHazards and hazards. The Daily uses hazards.
  const levels = {
    6: {hazards: 5, introHazards: 3, maxHazards: 7, label: "Cozy"},
    8: {hazards: 11, introHazards: 6, maxHazards: 14, label: "Wander"},
    10: {hazards: 18, introHazards: 11, maxHazards: 22, label: "Explore"}
  };
  const RAMP_ROUNDS = 10;
  function trailHazards(level, wins) {
    if (wins < RAMP_ROUNDS) {
      return wins < 5 ? Math.round(level.introHazards + (level.hazards - level.introHazards) * (wins / 4))
        : level.hazards + Math.floor((level.maxHazards - level.hazards) * (wins - 5) / 5);
    }
    return (wins - RAMP_ROUNDS) % 2 === 0 ? level.maxHazards : level.hazards;
  }

  function neighborsFor(index, n) {
    const r = Math.floor(index / n), col = index % n, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = col + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
    }
    return out;
  }
  function countAdjacentHazards(cells, index, n) {
    return neighborsFor(index, n).reduce((count, j) => count + (cells[j].hazard ? 1 : 0), 0);
  }
  function recalc(cells, n) {
    for (let i = 0; i < cells.length; i++) cells[i].count = countAdjacentHazards(cells, i, n);
  }
  function clueCountsAreConsistent(cells, n) {
    return cells.every((cell, index) => cell.count === countAdjacentHazards(cells, index, n));
  }

  // Can the whole board be cleared from startIndex by logic alone, never guessing? Uses single clues and
  // pairs of clues whose unknown cells nest. firstSafe is the first cell proven safe (the page's hint).
  function solveWithDeductions(cells, startIndex, n, initialOpen, initialKnown) {
    recalc(cells, n);
    const total = cells.length, opened = initialOpen ? initialOpen.slice() : Array(total).fill(false),
      known = initialKnown ? initialKnown.slice() : Array(total).fill(false),
      safeTotal = cells.filter(x => !x.hazard).length;
    let firstSafe = null, failed = false;
    function flood(start) {
      const q = [start];
      while (q.length) {
        const i = q.pop();
        if (opened[i] || known[i] || cells[i].hazard) continue;
        opened[i] = true;
        if (cells[i].count === 0) for (const j of neighborsFor(i, n)) if (!opened[j] && !known[j] && !cells[j].hazard) q.push(j);
      }
    }
    if (startIndex !== null && startIndex !== undefined) flood(startIndex);
    for (let pass = 0; pass < total + 2; pass++) {
      const constraints = [];
      for (let i = 0; i < total; i++) if (opened[i] && cells[i].count > 0) {
        const around = neighborsFor(i, n), unknown = around.filter(j => !opened[j] && !known[j]),
          need = cells[i].count - around.filter(j => known[j]).length;
        if (need < 0 || need > unknown.length) { failed = true; break; }
        if (unknown.length) constraints.push({cells: unknown, need});
      }
      if (failed) break;
      const safes = new Set(), mines = new Set();
      for (const x of constraints) {
        if (x.need === 0) x.cells.forEach(i => safes.add(i));
        else if (x.need === x.cells.length) x.cells.forEach(i => mines.add(i));
      }
      for (let a = 0; a < constraints.length; a++) for (let b = 0; b < constraints.length; b++) {
        if (a === b) continue;
        const A = constraints[a], B = constraints[b];
        if (A.cells.length > B.cells.length || !A.cells.every(i => B.cells.includes(i))) continue;
        const diff = B.cells.filter(i => !A.cells.includes(i)), need = B.need - A.need;
        if (!diff.length) continue;
        if (need === 0) diff.forEach(i => safes.add(i));
        else if (need === diff.length) diff.forEach(i => mines.add(i));
      }
      for (const i of safes) if (cells[i].hazard) failed = true;
      for (const i of mines) if (!cells[i].hazard) failed = true;
      if (failed) break;
      if (firstSafe === null) {
        for (const i of safes) { if (!cells[i].hazard && !opened[i]) { firstSafe = i; break; } }
      }
      let changed = false;
      for (const i of mines) if (!known[i]) { known[i] = true; changed = true; }
      for (const i of safes) if (!opened[i] && !known[i] && !cells[i].hazard) {
        const before = opened[i]; flood(i); if (opened[i] !== before) changed = true;
      }
      const openedCount = opened.reduce((a, v) => a + (v ? 1 : 0), 0);
      if (openedCount === safeTotal) return {solved: true, firstSafe};
      if (!changed) break;
    }
    return {solved: !failed && opened.reduce((a, v) => a + (v ? 1 : 0), 0) === safeTotal, firstSafe};
  }

  // Three friends on blank tiles, each in a different open clearing, as far apart as possible.
  function spacedAnimalSlots(cells, reachable, gateIndex, n, firstIndex, random) {
    const unseen = new Set([...reachable].filter(i => i !== gateIndex && i !== firstIndex && !cells[i].hazard && cells[i].count === 0)),
      components = [];
    while (unseen.size) {
      const first = unseen.values().next().value, component = [], queue = [first];
      unseen.delete(first);
      for (let cursor = 0; cursor < queue.length; cursor++) {
        const i = queue[cursor]; component.push(i);
        for (const next of neighborsFor(i, n)) if (unseen.has(next)) { unseen.delete(next); queue.push(next); }
      }
      components.push(component);
    }
    if (components.length < 3) return null;
    const available = new Set(components.map((_, i) => i)), chosen = [];
    while (chosen.length < 3) {
      let best = -1, options = [];
      for (const componentIndex of available) for (const index of components[componentIndex]) {
        const r = Math.floor(index / n), c = index % n;
        const spread = chosen.length ? Math.min(...chosen.map(other => {
          const rr = Math.floor(other / n), cc = other % n; return Math.abs(r - rr) + Math.abs(c - cc);
        })) : Infinity;
        if (spread > best) { best = spread; options = [{componentIndex, index}]; }
        else if (spread === best) options.push({componentIndex, index});
      }
      const pick = options[Math.floor(random() * options.length)];
      chosen.push(pick.index); available.delete(pick.componentIndex);
    }
    return chosen;
  }
  // Every safe cell reachable from startIndex by stepping between safe cells.
  function safeTrailCells(cells, startIndex, n) {
    const reached = new Set([startIndex]), queue = [startIndex];
    for (let cursor = 0; cursor < queue.length; cursor++) for (const next of neighborsFor(queue[cursor], n)) {
      if (!cells[next].hazard && !reached.has(next)) { reached.add(next); queue.push(next); }
    }
    return reached;
  }
  // Home goes in the corner (or, for Autumn, the edge middle) farthest from the first step.
  function gateForStart(startIndex, n, edgeMiddle, random) {
    const mid = Math.floor(n / 2), corners = edgeMiddle ? [mid, mid * n, mid * n + n - 1, (n - 1) * n + mid] : [0, n - 1, (n - 1) * n, n * n - 1],
      row = Math.floor(startIndex / n), col = startIndex % n;
    const distance = index => { const r = Math.floor(index / n), c = index % n; return Math.abs(row - r) + Math.abs(col - c); };
    const farthest = Math.max(...corners.map(distance)), choices = corners.filter(index => distance(index) === farthest);
    return choices[Math.floor(random() * choices.length)];
  }
  // Tide pools (Reef): each new danger joins an existing pool most of the time.
  function placePooledHazards(cells, positions, n, hazardTotal, random) {
    const free = new Set(positions), placed = [];
    while (placed.length < hazardTotal && free.size) {
      let pick = null;
      if (placed.length && random() < 0.72) {
        const near = [...new Set(placed.flatMap(i => neighborsFor(i, n)))].filter(i => free.has(i));
        if (near.length) pick = near[Math.floor(random() * near.length)];
      }
      if (pick === null) { const all = [...free]; pick = all[Math.floor(random() * all.length)]; }
      free.delete(pick); placed.push(pick); cells[pick].hazard = true;
    }
  }
  // Firefly glow (Moon): one safe numbered tile well away from the start, opened after the first step.
  function markFirefly(cells, start, n, animalSlots, random) {
    const clearing = new Set([start]), queue = [start];
    for (let c = 0; c < queue.length; c++) {
      const i = queue[c];
      if (cells[i].count !== 0) continue;
      for (const j of neighborsFor(i, n)) if (!cells[j].hazard && !clearing.has(j)) { clearing.add(j); queue.push(j); }
    }
    const r0 = Math.floor(start / n), c0 = start % n,
      options = cells.map((cell, i) => i).filter(i => !cells[i].hazard && !cells[i].gate && !animalSlots.includes(i) &&
        !clearing.has(i) && cells[i].count > 0 && cells[i].count <= 3 &&
        Math.abs(Math.floor(i / n) - r0) + Math.abs(i % n - c0) >= Math.ceil(n / 2));
    if (!options.length) return false;
    cells[options[Math.floor(random() * options.length)]].firefly = true;
    return true;
  }
  const blankCell = () => ({hazard: false, open: false, marked: false, count: 0, animal: null, gate: false});

  // A board that is safe at firstIndex, has a safe trail to home, three friends, and can be cleared by
  // logic alone. Returns {cells, animals} (animals are cell indexes), or null after 1800 tries.
  function generateBoard({n, hazards, firstIndex, twist = null, random}) {
    const total = n * n, gateIndex = gateForStart(firstIndex, n, twist === "autumn", random);
    for (let attempt = 0; attempt < 1800; attempt++) {
      const cells = Array.from({length: total}, blankCell);
      cells[gateIndex].gate = true;
      const positions = [];
      for (let i = 0; i < total; i++) if (i !== firstIndex && i !== gateIndex) positions.push(i);
      for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1)); [positions[i], positions[j]] = [positions[j], positions[i]];
      }
      if (twist === "reef" && attempt < 1200) placePooledHazards(cells, positions, n, hazards, random);
      else for (let i = 0; i < hazards; i++) cells[positions[i]].hazard = true;
      recalc(cells, n);
      if (!clueCountsAreConsistent(cells, n)) continue;
      const reachable = safeTrailCells(cells, firstIndex, n);
      if (!reachable.has(gateIndex) || !solveWithDeductions(cells, firstIndex, n).solved) continue;
      const animals = spacedAnimalSlots(cells, reachable, gateIndex, n, firstIndex, random);
      if (!animals) continue;
      if (twist === "moon" && !markFirefly(cells, firstIndex, n, animals, random)) continue;
      animals.forEach((i, k) => { cells[i].animal = k; });
      return {cells, animals};
    }
    return null;
  }

  // The Daily trail's seeded random (FNV-1a seed, xorshift32), the same numbers every player gets.
  function dailyRandom(key) {
    let h = 2166136261;
    for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    let state = (h >>> 0) || 1;
    return () => {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  const api = {levels, trailHazards, neighborsFor, countAdjacentHazards, recalc, clueCountsAreConsistent, solveWithDeductions,
    spacedAnimalSlots, safeTrailCells, gateForStart, placePooledHazards, markFirefly, generateBoard, dailyRandom};
  root.RescueRules = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
