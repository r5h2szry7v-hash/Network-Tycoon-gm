import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {createContext, runInContext} from "node:vm";
import {createFlowDaily} from "../../public/daily/flow-config.mjs";
import * as pawsEngine from "../../public/paws/engine.mjs";

const source = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const bridge = source("public/daily/native.js");
function section(html, from, to) {
  const start = html.indexOf(from);
  const end = html.indexOf(to, start + from.length);
  if (start < 0 || end < 0) throw new Error("Missing native fixture section " + from);
  return html.slice(start, end);
}
export function nativeMode(game, date) {
  const context = createContext({
    location: {pathname: "/" + game + "/", search: "?pack=" + date},
    document: {documentElement: {dataset: {}, classList: {toggle() {}}}, addEventListener() {}},
    window: {}, URLSearchParams, matchMedia: () => ({matches: false})
  });
  runInContext(bridge, context);
  return context.window.NTDaily;
}

// Match Garden's rules live in public/match/rules.js; the page calls them the same way.
const matchRules = createRequire(import.meta.url)("../../public/match/rules.js");
export function matchFixture(date) {
  return matchRules.dailyMatchDeck(nativeMode("match", date));
}

const flowSource = source("public/flow/game.mjs");
const flowContext = createContext({
  createFlowDaily,
  day: null
});
runInContext([
  section(flowSource, "const LEVELS=", "\nfunction buildPuzzle"),
  section(flowSource, "function buildPuzzle", "\nfunction levelTimeLimit"),
  section(flowSource, "function wheelCells", "\nfunction svgFor"),
  `const directions=['N','E','S','W'],opposite={N:'S',E:'W',S:'N',W:'E'};
  let rows,cols,start,goal,goals,sourcePorts,goalPorts;
  function generate() {
    const cfg = createFlowDaily(day, LEVELS);
    rows=cfg.rows; cols=cfg.cols; start=cfg.start; goal=cfg.goal; goals=[goal];
    sourcePorts=cfg.sourcePorts; goalPorts=cfg.goalPorts;
    sources=[{cell:start,port:sourcePorts[0],ports:sourcePorts,color:'aqua'}]; goalColors={}; prisms=[]; tiles={};
    levelIndex=LEVELS.length; LEVELS.push(cfg);
    try {
      buildPuzzle(levelIndex);
      const initial = JSON.parse(JSON.stringify(tiles));
      const startsSolved=!!flowIsComplete();
      for(const [cell,rot] of Object.entries(cfg.solution)){tiles[cell].rot=rot;if(tiles[cell].kind==='gate')tiles[cell].open=true}
      return {cfg,initial,startsSolved,solvable:!!flowIsComplete()};
    } finally {LEVELS.pop()}
  }`
].join("\n"), flowContext);
export function flowFixture(date) {
  flowContext.day = nativeMode("flow", date);
  return flowContext.generate();
}

const tinkerSource = source("public/tinker/game.mjs");
const tinkerContext = createContext({daily: null, document: {querySelectorAll: () => []}, window: {}});
runInContext([
  section(tinkerSource, "const PARTS", "const HINT_BLUEPRINTS"),
  section(tinkerSource, "const HINT_BLUEPRINTS", "const STORE_OFFERS"),
  section(tinkerSource, "const DIRS = ", "const app = document"),
  "let levelIndex=0; let placements=[]; let dailyLevel;",
  section(tinkerSource, "function gridSizeForLevel", "function migrateLegacyLayout"),
  section(tinkerSource, "function seededRandom", "\nfunction playTone"),
  section(tinkerSource, "function portsFor", "\nfunction iconFor"),
  `function generate() {
    levelIndex=dailyLevel=[3,8,14,24,45,74,95][daily.tier];
    GENERATED_PUZZLE_CACHE.delete(dailyLevel);
    const puzzle=level();
    return {puzzle, solvable:passesWinCheck(puzzle,levelIndex)};
  }`
].join("\n"), tinkerContext);
export function tinkerFixture(date) {
  tinkerContext.daily = nativeMode("tinker", date);
  return tinkerContext.generate();
}

// Pawprint Pursuit's maze rules live in public/paws/engine.mjs; the page calls them the same way.
const PAWS_DAILY_LEVELS = [1, 4, 9, 13, 18, 26, 34];
export function pawsFixture(date, mobile) {
  const daily = nativeMode("paws", date);
  const level = PAWS_DAILY_LEVELS[daily.tier];
  const cfg = pawsEngine.levelConfig(level, {phone: mobile});
  const m = pawsEngine.generateMaze(cfg, daily.random("maze"));
  return {level, width: cfg.width, height: cfg.height, grid: m.grid, player: m.start, exit: m.exit,
    items: [...m.items], objective: cfg.objective, required: m.required,
    gates: m.gates.map(({x, y}) => ({x, y})), bed: m.bed,
    cats: m.cats.map(({x, y, id}) => ({x, y, id}))};
}

const rescueRules = createRequire(import.meta.url)("../../public/rescue/rules.js");
// The same steps as the page's buildPackRescue: try camp tiles in the Daily's order, each with its own seed.
export function rescueFixture(date) {
  const daily = nativeMode("rescue", date), size = [6, 6, 8, 8, 8, 10, 10][daily.tier],
    hazardTotal = [4, 6, 8, 10, 12, 16, 19][daily.tier], starts = [];
  for (let row = 1; row < size - 1; row++) for (let col = 1; col < size - 1; col++) starts.push(row * size + col);
  for (const start of daily.shuffle(starts, daily.random("camp"))) {
    const board = rescueRules.generateBoard({n: size, hazards: hazardTotal, firstIndex: start,
      random: rescueRules.dailyRandom(`pack-native-v1:${daily.date}:${start}`)});
    if (board) return {size, start, hazardTotal, grid: board.cells, animals: board.animals,
      solvable: rescueRules.solveWithDeductions(board.cells, start, size).solved};
  }
  return null;
}
