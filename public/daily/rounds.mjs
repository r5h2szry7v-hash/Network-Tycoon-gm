import {
  ARROWS, DIRECTIONS, mazeCats, moveMaze, pipePorts, rescuedCritters, rescueFlood,
  traceFlow, traceMachine
} from "./puzzles.mjs";

const makeGrid = (columns, content, extra = "") => `<div class="dp-grid ${extra}" style="--cols:${columns}">${content.join("")}</div>`;
const tile = (index, label, body, classes = "", attributes = "") =>
  `<button type="button" class="dp-cell ${classes}" data-cell="${index}" aria-label="${label}" ${attributes}>${body}</button>`;
const cellName = (index, cols) => `Row ${Math.floor(index / cols) + 1}, column ${index % cols + 1}`;
const photo = (icon, label) => `<span class="dp-symbol" role="img" aria-label="${label}">${icon}</span>`;
const note = text => `<p class="dp-rule">${text}</p>`;
const meter = text => `<p class="dp-meter">${text}</p>`;
const submit = (label) => `<button type="button" class="dp-button dp-primary" data-command="check">${label}</button>`;

function matchView(puzzle, run) {
  const cards = puzzle.cards.map((card, index) => {
    const matched = run.matched.has(card.id);
    const open = matched || run.flipped.includes(index) || run.preview;
    const side = card.side ? "bloom" : "seed";
    const name = open ? `${card.name} ${side}${matched ? ", matched" : ""}` : `Hidden card ${index + 1}`;
    return tile(index, name, open ? `<span aria-hidden="true">${card.icon}<small>${side}</small></span>` : "<span aria-hidden=\"true\">✦</span>",
      `dp-card ${matched ? "is-matched" : open ? "is-open" : ""}`,
      matched || open || run.flipped.length === 2 ? 'aria-disabled="true"' : "");
  });
  const preview = run.preview ? '<button type="button" class="dp-button" data-command="hide">Hide cards now</button>' : "";
  return note("Flip cards to match each seed with its bloom. Every two flips use one turn.") +
    meter(run.preview ? "Take a quick look at the garden." : `${run.matched.size}/${puzzle.pairs} pairs · ${puzzle.turns - run.turns} turns left`) +
    makeGrid(puzzle.cols, cards, "dp-memory") + preview;
}

function flowView(puzzle, run) {
  const cells = puzzle.tiles.map((mask, index) => {
    const name = cellName(index, puzzle.size);
    const wet = run.path.includes(index) ? "is-lit" : "";
    if (index === puzzle.start || index === puzzle.goal) {
      const source = index === puzzle.start;
      const port = source ? puzzle.sourcePort : puzzle.goalPort;
      return `<div class="dp-cell dp-endpoint ${wet}" role="img" aria-label="${name}: ${source ? "water source" : "goal"}, opens ${DIRECTIONS[port]}">
        ${pipeGraphic([port])}<span aria-hidden="true" class="dp-endcap">${source ? "💧" : "🌱"}</span></div>`;
    }
    if (!mask) return '<span class="dp-cell dp-wall" aria-hidden="true"></span>';
    const ports = pipePorts(mask, run.turns[index]);
    const relay = puzzle.relays.includes(index);
    return tile(index, `${name}: ${relay ? "star relay" : "pipe"}, ${ports.map(port => DIRECTIONS[port]).join(" and ")}`,
      pipeGraphic(ports) + (relay ? '<span class="dp-relay" aria-hidden="true">★</span>' : ""),
      `dp-pipe ${wet}`);
  });
  return note("Tap pipes to rotate them. Send water from the drop through every star relay to the sprout.") +
    meter(`${puzzle.relays.length} star ${puzzle.relays.length === 1 ? "relay" : "relays"} · ${run.actions} rotations`) +
    makeGrid(puzzle.size, cells, "dp-flow-grid") + submit("Test the flow");
}

function pipeGraphic(ports) {
  return '<span class="dp-pipe-center" aria-hidden="true"></span>' +
    ports.map(port => `<span class="dp-pipe-arm dp-port-${port}" aria-hidden="true"></span>`).join("");
}

function tinkerView(puzzle, run) {
  const partsLeft = stockLeft(puzzle, run);
  const tools = [
    ["belt", "Belt", partsLeft.belt], ["spring", "Spring", partsLeft.spring],
    ["rotate", "Rotate", "↻"], ["remove", "Remove", "×"]
  ];
  const tray = `<div class="dp-toolbar" role="group" aria-label="Machine tools">${tools.map(([id, name, value]) =>
    `<button type="button" class="dp-button" data-tool="${id}" aria-pressed="${run.tool === id}">${name} <span>${value}</span></button>`).join("")}</div>`;
  const cells = Array.from({length: puzzle.size ** 2}, (_, index) => {
    const name = cellName(index, puzzle.size);
    const part = puzzle.fixed[index] ?? run.placed[index];
    const visited = run.path.includes(index) ? "is-lit" : "";
    const fuel = puzzle.fuel.includes(index);
    if (index === puzzle.start || index === puzzle.goal) {
      const start = index === puzzle.start;
      return `<div class="dp-cell dp-endpoint ${visited}" role="img" aria-label="${name}: ${start ? "marble rolls " + DIRECTIONS[puzzle.entry] : "bell"}">
        <span aria-hidden="true">${start ? "●" + ARROWS[puzzle.entry] : "🔔"}</span></div>`;
    }
    if (puzzle.walls.includes(index) || puzzle.gaps.includes(index)) {
      const gap = puzzle.gaps.includes(index);
      return `<span class="dp-cell dp-wall ${gap ? "dp-gap" : ""}" role="img" aria-label="${name}: ${gap ? "spring gap" : "block"}"><span aria-hidden="true">${gap ? "╳" : "▪"}</span></span>`;
    }
    const partName = part ? `${puzzle.fixed[index] ? "fixed " : ""}${part.type} pointing ${DIRECTIONS[part.direction]}` : "empty";
    const icon = part ? `<span class="dp-machine-mark" aria-hidden="true">${ARROWS[part.direction]}${part.type === "spring" ? "²" : ""}</span>` : "<span aria-hidden=\"true\">·</span>";
    return tile(index, `${name}: ${partName}${fuel ? ", gold checkpoint" : ""}`,
      icon + (fuel ? '<span class="dp-relay" aria-hidden="true">★</span>' : ""),
      `dp-machine ${part ? "has-part" : ""} ${visited}`,
      puzzle.fixed[index] ? 'aria-disabled="true"' : "");
  });
  return note("Place belts to move one square or springs to jump two. Rotate parts to guide the marble over every star and ring the bell.") +
    tray + makeGrid(puzzle.size, cells, "dp-machine-grid") + submit("Run the machine");
}

export function stockLeft(puzzle, run) {
  const stock = {...puzzle.stock};
  for (const part of Object.values(run.placed)) stock[part.type]--;
  return stock;
}

function pawsView(puzzle, run, avatar) {
  const cats = mazeCats(puzzle, run.beat);
  const cells = puzzle.open.map((open, index) => {
    if (!open) return '<span class="dp-maze-cell dp-wall"></span>';
    if (index === run.position) return `<span class="dp-maze-cell dp-runner">${avatar}</span>`;
    const cat = cats.indexOf(index);
    if (cat >= 0) return `<span class="dp-maze-cell dp-patrol"><img alt="" src="${CAT_IMAGES[cat]}"></span>`;
    const treat = puzzle.treats.indexOf(index);
    if (treat >= 0 && !(run.treats & (1 << treat))) return '<span class="dp-maze-cell dp-treat">◆</span>';
    if (index === puzzle.goal) return '<span class="dp-maze-cell dp-exit">⚑</span>';
    return '<span class="dp-maze-cell"></span>';
  });
  const controls = [0, 3, -1, 1, 2].map(direction =>
    `<button type="button" class="dp-button dp-dpad-${direction < 0 ? "wait" : direction}" data-direction="${direction}" aria-label="${direction < 0 ? "Wait one turn" : "Move " + DIRECTIONS[direction]}">${direction < 0 ? "Wait" : ARROWS[direction]}</button>`).join("");
  const collected = run.treats.toString(2).replaceAll("0", "").length;
  return note("Collect every treat, then reach the flag. Cats move with each step. Use the arrows or wait for an opening.") +
    meter(`${collected}/${puzzle.treats.length} treats · ${run.lives} ${run.lives === 1 ? "life" : "lives"} · ${puzzle.steps - run.actions} steps left`) +
    `<p class="dp-sr-only" aria-live="polite">${cellName(run.position, puzzle.size)}. ${collected} treats collected.
      Cats at ${cats.map(cell => cellName(cell, puzzle.size)).join("; ")}.</p>` +
    `<div aria-hidden="true">${makeGrid(puzzle.size, cells, "dp-maze-board")}</div><div class="dp-dpad" role="group" aria-label="Maze controls">${controls}</div>`;
}
const CAT_IMAGES = ["/paws/images/cat-black-sleek.webp", "/paws/images/cat-black-fluffy.webp", "/paws/images/cat-gray.webp"];

function rescueView(puzzle, run) {
  const guided = rescuedCritters(puzzle, run.opened);
  const rows = puzzle.rowTotals.flatMap((rowTotal, row) => {
    const cells = Array.from({length: puzzle.size}, (_, col) => {
      const index = row * puzzle.size + col, name = cellName(index, puzzle.size);
      const open = run.opened.has(index), flag = run.flagged.has(index), bumped = run.bumped.has(index);
      if (bumped) return tile(index, `${name}: hazard`, "⚠", "is-hazard", 'aria-disabled="true"');
      if (!open) return tile(index, `${name}: ${flag ? "flagged" : "covered"}`, flag ? "⚑" : "·", flag ? "is-flagged" : "");
      const critter = puzzle.critters.indexOf(index);
      const icon = index === puzzle.home ? photo("🏠", "Home") :
        critter >= 0 ? photo(["🦊", "🐰", "🦔"][critter], guided.includes(index) ? "Critter rescued" : "Critter waiting") : "";
      return tile(index, `${name}: ${puzzle.clues[index]} nearby hazards${index === puzzle.home ? ", home" : ""}${critter >= 0 ? guided.includes(index) ? ", critter rescued" : ", critter waiting" : ""}`,
        icon + `<span class="dp-clue">${puzzle.clues[index]}</span>`, `is-open ${guided.includes(index) ? "is-lit" : ""}`, 'aria-disabled="true"');
    });
    return [`<span class="dp-row-total" role="img" aria-label="Row ${row + 1}: ${rowTotal} hazards"><span aria-hidden="true">⚑ ${rowTotal}</span></span>`, ...cells];
  });
  return note("Numbers count nearby hazards, including diagonals. The flag gutter gives each row’s total. Reveal a connected trail from home to all three critters.") +
    meter(`${guided.length}/3 critters home · ${run.lives} ${run.lives === 1 ? "life" : "lives"}`) +
    `<div class="dp-toolbar" role="group" aria-label="Rescue tools">
      <button type="button" class="dp-button" data-tool="reveal" aria-pressed="${run.tool === "reveal"}">Reveal</button>
      <button type="button" class="dp-button" data-tool="flag" aria-pressed="${run.tool === "flag"}">Flag</button></div>` +
    makeGrid(puzzle.size, rows, "dp-rescue-grid");
}

const views = {match: matchView, tinker: tinkerView, paws: pawsView, flow: flowView, rescue: rescueView};

export function renderRound(game, puzzle, run, avatar) {
  return views[game](puzzle, run, avatar);
}

export function newRun(game, puzzle) {
  const common = {actions: 0, path: [], notice: ""};
  switch (game) {
    case "match": return {...common, matched: new Set(), flipped: [], turns: 0, preview: puzzle.preview > 0};
    case "flow": return {...common, turns: [...puzzle.turns]};
    case "tinker": return {...common, tool: "belt", placed: {}};
    case "paws": return {...common, position: puzzle.start, beat: 0, treats: 0, lives: puzzle.tier < 4 ? 3 : 2, catches: 0};
    case "rescue": return {...common, opened: new Set(puzzle.initial), flagged: new Set(), bumped: new Set(),
      tool: "reveal", lives: puzzle.tier < 4 ? 3 : 2, misses: 0};
  }
}

export function playCell(game, puzzle, run, index) {
  run.notice = "";
  if (game === "match") {
    const card = puzzle.cards[index];
    if (run.preview || run.flipped.length === 2 || run.flipped.includes(index) || run.matched.has(card.id)) return;
    run.flipped.push(index);
    if (run.flipped.length < 2) return;
    run.turns++;
    if (card.id === puzzle.cards[run.flipped[0]].id) {
      run.matched.add(card.id);
      run.flipped = [];
      run.notice = `${card.name} pair!`;
      if (run.matched.size === puzzle.pairs) return {won: true, cost: (run.turns - puzzle.pairs) * 28};
    } else {
      run.notice = "Different cards. Try another pair.";
    }
    if (run.turns === puzzle.turns) return {won: false, reason: "You ran out of turns before all the seeds bloomed."};
  } else if (game === "flow") {
    run.turns[index] = (run.turns[index] + 1) % 4;
    run.actions++;
  } else if (game === "tinker") {
    const part = run.placed[index];
    if (run.tool === "rotate") {
      if (part) part.direction = (part.direction + 1) % 4;
      else run.notice = "Place a part first.";
    } else if (run.tool === "remove") {
      delete run.placed[index];
    } else if (part?.type === run.tool) {
      part.direction = (part.direction + 1) % 4;
    } else if (stockLeft(puzzle, run)[run.tool] > 0) {
      run.placed[index] = {type: run.tool, direction: 1};
    } else {
      run.notice = "That part is out of stock. Remove one to use it again.";
    }
  } else if (game === "rescue") {
    if (run.tool === "flag") {
      if (run.flagged.has(index)) run.flagged.delete(index);
      else run.flagged.add(index);
    } else if (run.flagged.has(index)) {
      run.notice = "Remove the flag before revealing this square.";
    } else {
      run.actions++;
      if (puzzle.hazards.includes(index)) {
        run.bumped.add(index);
        run.lives--;
        run.misses++;
        run.notice = "Hazard spotted. The critters are safe while you find another path.";
        if (!run.lives) return {won: false, reason: "The trail ran out of lives. Try flagging the hazards first."};
      } else {
        for (const cell of rescueFlood(puzzle, index, run.opened, run.flagged)) run.opened.add(cell);
        if (rescuedCritters(puzzle, run.opened).length === 3) {
          return {won: true, cost: Math.max(0, run.actions - puzzle.goalMoves) * 15 + run.misses * 100};
        }
      }
    }
  }
}

export function playMaze(puzzle, run, direction) {
  const next = moveMaze(puzzle, run, direction);
  if (!next) {
    run.notice = "A hedge blocks that direction.";
    return;
  }
  Object.assign(run, next);
  run.actions++;
  run.notice = next.caught ? "A cat tagged you! Back to the start with your treats." : "";
  if (next.caught) {
    run.lives--;
    run.catches++;
  }
  if (next.won) return {won: true, cost: Math.max(0, run.actions - puzzle.goalSteps) * 7 + run.catches * 70};
  if (!run.lives || run.actions >= puzzle.steps) {
    const reason = run.lives ? "You ran out of steps. Look for a shorter treat trail." : "The cat crew caught you. Use Wait to let them pass.";
    return {won: false, reason};
  }
}

export function checkRun(game, puzzle, run) {
  if (game === "flow") {
    const result = traceFlow(puzzle, run.turns);
    run.path = result.visited;
    const par = puzzle.path.slice(1, -1).reduce((total, cell) =>
      total + (puzzle.tiles[cell] === 5 || puzzle.tiles[cell] === 10
        ? puzzle.turns[cell] % 2 : (4 - puzzle.turns[cell]) % 4), 0);
    return result.won ? {won: true, cost: Math.max(0, run.actions - par) * 14} :
      {won: false, reason: "The sprout needs water through every star relay. Look for a break in the pipes."};
  }
  const result = traceMachine(puzzle, run.placed);
  run.path = result.visited;
  const par = Object.keys(puzzle.solution).length - Object.keys(puzzle.fixed).length;
  return result.won ? {won: true, cost: Math.max(0, Object.keys(run.placed).length - par) * 60} :
    {won: false, reason: "Guide the marble through each star checkpoint and all the way to the bell."};
}
