import {readFileSync} from "node:fs";
import {createContext, runInContext} from "node:vm";
import {createFlowDaily} from "../../public/daily/flow-config.mjs";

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

const matchHtml = source("public/match/index.html");
const matchContext = createContext({});
runInContext([
  section(matchHtml, "const categories=", "\n// The colourless decks"),
  section(matchHtml, "function dailyMatchDeck", "\nconst $=")
].join("\n"), matchContext);
export function matchFixture(date) {
  return matchContext.dailyMatchDeck(nativeMode("match", date));
}

const flowHtml = source("public/flow/index.html");
const flowContext = createContext({
  createFlowDaily,
  day: null
});
runInContext([
  section(flowHtml, "const LEVELS=", "\nfunction buildPuzzle"),
  section(flowHtml, "function buildPuzzle", "\nfunction levelTimeLimit"),
  section(flowHtml, "function pipePorts", "\nfunction svgFor"),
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

const tinkerHtml = source("public/tinker/index.html");
const tinkerContext = createContext({daily: null, document: {querySelectorAll: () => []}, window: {}});
runInContext([
  section(tinkerHtml, "const PARTS", "const HINT_BLUEPRINTS"),
  section(tinkerHtml, "const HINT_BLUEPRINTS", "const STORE_OFFERS"),
  section(tinkerHtml, "const DIRS = ", "const app = document"),
  "let levelIndex=0; let placements=[]; let dailyLevel;",
  section(tinkerHtml, "function gridSizeForLevel", "function migrateLegacyLayout"),
  section(tinkerHtml, "function seededRandom", "\nfunction playTone"),
  section(tinkerHtml, "function portsFor", "\nfunction iconFor"),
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

const pawsHtml = source("public/paws/index.html");
const pawsContext = createContext({
  daily: null, mobile: true, matchMedia: () => ({matches: pawsContext.mobile})
});
runInContext([
  section(pawsHtml, "const CAT_NAMES =", "\n"),
  section(pawsHtml, "const START =", "\n"),
  `const key=(x,y)=>x+','+y;
  let level, width, height, grid, player, exit, items, objective, required, collected, cats, boardNeedsBuild;`,
  section(pawsHtml, "function dimensions()", "function objectiveText"),
  `function generate() {
    level=[1,3,5,7,10,13,16][daily.tier];
    buildMaze();
    return {level,width,height,grid,player,exit,items:[...items],objective,required,
      cats:cats.map(({x,y,id})=>({x,y,id}))};
  }`
].join("\n"), pawsContext);
export function pawsFixture(date, mobile) {
  pawsContext.daily = nativeMode("paws", date);
  pawsContext.mobile = mobile;
  return pawsContext.generate();
}

const rescueHtml = source("public/rescue/index.html");
const rescueContext = createContext({packDaily: null});
runInContext([
  "const dailyMode=true,activeTwist=()=>null,dailyDateKey=()=>packDaily.date;let grid,size,hazardTotal,worldKey,animals,rngState,dailyStartIndex;",
  section(rescueHtml, "function seedDailyRandom", "function isWorldUnlocked"),
  section(rescueHtml, "function neighborsFor", "function chooseTrailHazards"),
  `function generate() {
    size=[6,6,8,8,8,10,10][packDaily.tier];
    hazardTotal=[4,6,8,10,12,16,19][packDaily.tier];
    if(!buildPackRescue())return null;
    return {size,start:dailyStartIndex,hazardTotal,grid,animals,solvable:solveWithDeductions(grid,dailyStartIndex).solved};
  }`
].join("\n"), rescueContext);
export function rescueFixture(date) {
  rescueContext.packDaily = nativeMode("rescue", date);
  return rescueContext.generate();
}
