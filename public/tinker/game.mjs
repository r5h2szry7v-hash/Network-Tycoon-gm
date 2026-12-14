// Tinker Factory: the game (loaded by tinker/index.html). Level data, puzzle generators and play all live here;
// scripts and QA tools read this file to run the game's own generators and win checks.
import { mountPortfolioShell } from "../portfolio-shell.js";
const daily = window.NTDaily;
const dailyLevel = daily ? [3, 8, 14, 24, 45, 74, 95][daily.tier] : 0;
const saveKey = daily?.storage("tinkerFactory") ?? "tinkerFactory";

const PARTS = {
  belt: {
    name: "Belt", capability: "Carries the marble straight. Rotate it to send the marble vertically.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="12" width="32" height="16" rx="8" fill="#7cc0ac" stroke="#327968" stroke-width="2.5"/><circle cx="11" cy="20" r="3" fill="#fff"/><circle cx="29" cy="20" r="3" fill="#fff"/><path d="M15 20h9m-3-3 3 3-3 3" fill="none" stroke="#327968" stroke-width="2"/></svg>',
    ports: ["E", "W"]
  },
  ramp: {
    name: "Ramp", capability: "Turns the marble through a right angle. Rotate it to choose the turn.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 31h28L9 10z" fill="#d49a45" stroke="#815c2a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="13" cy="25" r="4" fill="#fff3cb" stroke="#815c2a" stroke-width="2"/></svg>',
    ports: ["W", "N"]
  },
  gear: {
    name: "Gear", capability: "Works only in even pairs on the active route. Gears alternate spin direction, steering the marble at each gear.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M17 3h6l1.3 4.5 3.5 1.5 4.1-2.2 4.2 4.2-2.2 4.1 1.5 3.5L40 20v6l-4.5 1.3-1.5 3.5 2.2 4.1-4.2 4.2-4.1-2.2-3.5 1.5L23 43h-6l-1.3-4.5-3.5-1.5-4.1 2.2-4.2-4.2 2.2-4.1-1.5-3.5L0 26v-6l4.5-1.3L6 15.2l-2.2-4.1L8 6.9l4.1 2.2 3.5-1.5z" transform="translate(2 -2) scale(.88)" fill="#a998d4" stroke="#63508e" stroke-width="2.2"/><circle cx="20" cy="20" r="5" fill="#f7f2ff" stroke="#63508e" stroke-width="2"/></svg>',
    ports: ["N", "E", "S", "W"]
  },
  switch: {
    name: "Switch", capability: "A T-shaped track with three openings. The marble or fuse goes out whichever opening keeps its route going, so a switch can turn a corner or carry straight on. It never splits off a fuse.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M7 29h12l10-18M19 29l10-18M19 29h14" fill="none" stroke="#4d8bc0" stroke-width="3.5" stroke-linecap="round"/><circle cx="7" cy="29" r="3.5" fill="#ffe08d" stroke="#755d2d" stroke-width="2"/><circle cx="29" cy="11" r="3.5" fill="#ffe08d" stroke="#755d2d" stroke-width="2"/><circle cx="33" cy="29" r="3.5" fill="#ffe08d" stroke="#755d2d" stroke-width="2"/></svg>',
    ports: ["W", "N", "E"]
  },
  splitter: { name:"Splitter", capability:"At the fork, sends the marble toward the bell and launches a separate signal fuse along the second branch to a bulb.", symbol:'<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M5 20h13M18 20 31 8M18 20h13" fill="none" stroke="#377f74" stroke-width="4" stroke-linecap="round"/><circle cx="5" cy="20" r="3.5" fill="#fff1bb" stroke="#815c2a" stroke-width="2"/><circle cx="31" cy="8" r="3.5" fill="#ffd36a" stroke="#815c2a" stroke-width="2"/><circle cx="31" cy="20" r="3.5" fill="#fff" stroke="#815c2a" stroke-width="2"/></svg>', ports:["W","E","N"] },
  spring: {
    name: "Spring", capability: "Launches the marble or fuse sideways, left or right, over one square to the next part. Springs always point sideways, so they don't turn.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M4 20h6l4-8 6 16 6-16 4 8h6" fill="none" stroke="#cf7052" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 12v16m32-16v16" stroke="#76564d" stroke-width="2.5" stroke-linecap="round"/></svg>',
    ports: ["E", "W"]
  },
  bridge: {
    name: "Bridge", capability: "Two straight paths cross here. The marble or fuse goes straight across, and a route can cross it again the other way.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><rect x="15" y="3" width="10" height="34" rx="4" fill="#9fb7c9" stroke="#4d6a80" stroke-width="2.2"/><rect x="3" y="14" width="34" height="12" rx="5" fill="#e3c28a" stroke="#8a6a35" stroke-width="2.4"/><path d="M9 20h22" stroke="#8a6a35" stroke-width="2" stroke-dasharray="3 3"/></svg>',
    ports: ["N", "E", "S", "W"]
  },
  // Always bolted down in generated levels. Ports: the stem (W) and two arms (N, S); rotation 0-3 turns it, 4-7 is the
  // same turn with the arrow starting on the other arm.
  flip: {
    name: "Flip switch", capability: "The marble goes the way the arrow points, then the arrow flips to the other side. Coming in from an arm, the marble leaves by the stem, and the arrow still flips. Fuses can't pass it.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M4 20h16M20 36V4" fill="none" stroke="#6f5f9e" stroke-width="5" stroke-linecap="round"/><path class="flip-arrow" d="M20 20V5m-7 7 7-8 7 8" fill="none" stroke="#e0703f" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="20" r="5" fill="#ffe08d" stroke="#755d2d" stroke-width="2"/></svg>',
    ports: ["W", "N", "S"]
  },
  // Always bolted down in generated levels. Ports: the track (W, E) and the magnet's side (N), where a switched-on magnet
  // pulls the marble out. A fuse that reaches it switches it on.
  magnet: {
    name: "Magnet", capability: "A track with a magnet beside it. Switched off, the marble rolls straight through. When a fuse reaches it, the magnet switches on and pulls the marble out toward the magnet. Fuses stop here.", symbol: '<svg class="part-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 27h34" fill="none" stroke="#7c8794" stroke-width="5" stroke-linecap="round"/><path class="magnet-coil" d="M11 21V12a9 9 0 0 1 18 0v9h-5v-9a4 4 0 0 0-8 0v9z" fill="#d9483b" stroke="#7a2a22" stroke-width="2" stroke-linejoin="round"/><path d="M11 21v-4h5v4m8 0v-4h5v4" fill="#e9eef3" stroke="#7a2a22" stroke-width="2" stroke-linejoin="round"/><path d="M20 30v7" stroke="#e0b040" stroke-width="3" stroke-linecap="round"/></svg>',
    ports: ["W", "E", "N"]
  }
};
document.querySelectorAll("[data-tutorial-part-icon]").forEach(node => {
  const part = PARTS[node.dataset.tutorialPartIcon];
  if (part) node.innerHTML = part.symbol;
});
const LEVELS = [
  {
    title: "Bridge the little gap",
    copy: "Connect the marble to the bell. The spring can leap over one empty square.",
    note: "Belts carry straight. Place the spring on the open lane and it will jump one cell.",
    start: 2, goal: 2, walls: [[2, 3]],
    stock: { belt: 3, spring: 1, ramp: 0, gear: 0, switch: 0 }
  },
  {
    title: "Climb to the upper dock",
    copy: "Build a route up from the lower entrance, then turn toward the bell.",
    note: "A ramp joins two sides at a right angle. Tap a placed part to rotate it.",
    start: 4, goal: 2, walls: [[4, 3], [3, 3], [3, 4]],
    stock: { belt: 5, spring: 0, ramp: 2, gear: 0, switch: 0 }
  },
  {
    title: "Switch the marble upstairs",
    copy: "Use the switch to send the marble north, then turn it toward the bell.",
    note: "A switch is a T-shaped track. The marble rolls out whichever opening keeps it going. Tap a placed part to rotate it.",
    start: 4, goal: 2, walls: [[4, 2], [3, 3], [4, 3]],
    stock: { belt: 5, spring: 0, ramp: 1, gear: 0, switch: 1 }
  }
];
const HINT_BLUEPRINTS = [
  [{ index: 10, type: "belt", rotation: 0 }, { index: 11, type: "belt", rotation: 0 }, { index: 12, type: "spring", rotation: 0 }, { index: 14, type: "belt", rotation: 0 }],
  [{ index: 20, type: "belt", rotation: 0 }, { index: 21, type: "ramp", rotation: 0 }, { index: 16, type: "belt", rotation: 1 }, { index: 11, type: "ramp", rotation: 2 }, { index: 12, type: "belt", rotation: 0 }, { index: 13, type: "belt", rotation: 0 }, { index: 14, type: "belt", rotation: 0 }],
  [{ index: 20, type: "belt", rotation: 0 }, { index: 21, type: "switch", rotation: 0 }, { index: 16, type: "belt", rotation: 1 }, { index: 11, type: "ramp", rotation: 2 }, { index: 12, type: "belt", rotation: 0 }, { index: 13, type: "belt", rotation: 0 }, { index: 14, type: "belt", rotation: 0 }]
];
const STORE_OFFERS = {
 belt:{name:"Extra belt",type:"belt",quantity:1,price:3},
 ramp:{name:"Extra ramp",type:"ramp",quantity:1,price:4},
 spring:{name:"Spring",type:"spring",quantity:1,price:3},
 switch:{name:"Switch",type:"switch",quantity:1,price:5},
 gearPair:{name:"Gear pair",type:"gear",quantity:2,price:6},
 bridge:{name:"Bridge",type:"bridge",quantity:1,price:4}
};
// Parts are bought with biscuits, the shared wallet every game uses (window.NTBiscuits, public/treats.js; Dec 2026).
// Wins pay biscuits through that wallet, so Tinker no longer pays its own bolts; old bolts came over once (treats.js).
const bisc = () => window.NTBiscuits?.balance() ?? 0;
// With no earned hints left, a hint costs HINT_BISCUITS, charged only once a step is shown (applyHint).
const HINT_BISCUITS = 8;

for (const type of ["nt:wallet", "nt:treats"]) window.addEventListener(type, () => { for (const id of ["bolt-count", "header-bolt-count", "parts-store-balance"]) { const el = document.getElementById(id); if (el) el.textContent = String(bisc()); } const b = document.getElementById("store-button-balance"); if (b) b.textContent = bisc() + " biscuits"; });
const WORKSHOP_SIZE = 10;
// Levels 1-220 in workshops of ten; past level 220 the Endless sets reuse the themes (THEMES), Flip Works and Magnet Works included.
const WORKSHOPS = [
  { name: "Starter Bench", blurb: "Belts, springs, ramps and switches" },
  { name: "Checkpoint Yard", blurb: "Stars to pass and part limits" },
  { name: "Signal Room", blurb: "Splitters send a fuse to a bulb" },
  { name: "Spring Loft", blurb: "Two bulbs and springy fuses" },
  { name: "Gear Works", blurb: "Gears that work in pairs" },
  { name: "Fuse Lab", blurb: "Light the bulb before the bell" },
  { name: "Repair Shop", blurb: "Finish a half-built machine" },
  { name: "Tunnel Yard", blurb: "Tunnels pop the marble out elsewhere" },
  { name: "Crossroads", blurb: "Bridges let routes cross" },
  { name: "Gatehouse", blurb: "Buttons open gates" },
  { name: "Flip Works", blurb: "Flip switches send the marble round" },
  { name: "Magnet Works", blurb: "A fuse switches on a magnet" },
  { name: "Clockwork", blurb: "Gears and tunnels" },
  { name: "Power Plant", blurb: "Two bulbs and gates" },
  { name: "Spring Garden", blurb: "Springs and bridges" },
  { name: "Old Mill", blurb: "Bolted parts and gears" },
  { name: "Signal Tower", blurb: "Fuse first and tunnels" },
  { name: "Night Shift", blurb: "Gates and bridges" },
  { name: "Junk Yard", blurb: "Bolted parts, tunnels and stars" },
  { name: "Tangle Works", blurb: "Bridges and tunnels" },
  { name: "Grand Repair", blurb: "Bolted parts, gates and bulbs" },
  { name: "Master Machine", blurb: "Everything at once" }
];
// "New in the workshop" cards, shown the first time a puzzle uses each idea. "from" is the first level (index) that
// teaches it, so a player already past that point is not shown the card again.
// Optional badges, one per generated level, never needed to move on. Each can always be earned.
const BADGES = {
  firstTry: { name: "First-try fixer", goal: "solve it on your first Run" },
  noHint: { name: "No hints needed", goal: "solve it without a hint" },
  noStore: { name: "Bench parts only", goal: "solve it without buying a part" }
};
function badgeFor(index) { return index < LEVELS.length ? "" : ["firstTry", "noHint", "noStore"][(index * 7) % 3]; }
const MECHANIC_INTROS = {
  spring: { from: 0, title: "New part: the spring", lines: ["A spring launches the marble over one square, to the next part.", "Springs jump left or right, so the route has to meet them from the side."] },
  ramp: { from: 1, title: "New part: the ramp", lines: ["A ramp turns the marble round a corner.", "Tap a placed ramp to turn it until it points the way you need."] },
  switch: { from: 2, title: "New part: the switch", lines: ["A switch is a T-shaped track with three openings.", "The marble rolls out whichever opening keeps its route going."] },
  star: { from: 10, icon: "★", title: "New: starred squares", lines: ["A star marks a square the marble must roll through.", "Pass every star, in any order, then ring the bell.", "The tray now has a part limit. Fewer parts earn more medals."] },
  splitter: { from: 20, title: "New part: the splitter", lines: ["The splitter sends the marble on to the bell and a glowing fuse down its side path.", "Lead the fuse to the bulb. The bell and the bulb both have to work."] },
  twoBulbs: { from: 30, icon: "💡💡", title: "New: two bulbs", lines: ["Each bulb needs its own splitter and its own fuse.", "Light both bulbs and ring the bell to finish."] },
  gear: { from: 40, title: "New part: gears", lines: ["Gears only work in pairs on the marble's path.", "Each gear spins the other way from the one before, steering the marble."] },
  fuseFirst: { from: 50, icon: "⚡", title: "New: the fuse goes first", lines: ["On these machines the fuse runs before the marble.", "Build both routes as usual; only the order changes."] },
  bolted: { from: 60, icon: "🔩", title: "New: bolted-down parts", lines: ["Some parts are already on the board, bolted in place.", "You can't move or turn them, so fit your parts to the way they point."] },
  tunnel: { from: 70, icon: "● ●", title: "New: tunnels", lines: ["A marble rolling into a tunnel pops out of the matching tunnel.", "It keeps heading the same way. Tunnels can't hold parts."] },
  bridge: { from: 80, title: "New part: the bridge", lines: ["A bridge lets two paths cross. The marble or fuse goes straight across.", "A route can cross the same bridge again the other way."] },
  gate: { from: 90, icon: "🚧", title: "New: buttons and gates", lines: ["A gate stays shut until its button is pressed.", "Roll the marble over the button first, or send the fuse across it. The button needs a part on it."] },
  flip: { from: 100, title: "New part: the flip switch", lines: ["The marble goes the way the arrow points. Then the arrow flips to the other side.", "This one starts pointing the wrong way. Loop the marble round once, and the second time it goes on to the bell.", "Flip switches come bolted down. Fuses can't pass them."] },
  magnet: { from: 110, title: "New part: the magnet", lines: ["A magnet does nothing until a fuse reaches it.", "Switched on, it pulls the marble round the corner, toward the magnet. Switched off, the marble rolls straight on.", "Here the fuse runs first, so send it from a splitter before the magnet."] }
};
// Little machines for the "New in the workshop" cards: each shows one idea, built from real parts and played back from
// the game's own route checks (demoRun). Parts are [square, type, turn, bolted]; "build" parts drop in before each run.
const PART_DEMOS = {
  belt: { size: 3, start: 1, goal: 1, parts: [[3, "belt", 0], [4, "belt", 0], [5, "belt", 0]] },
  spring: { size: 4, start: 1, goal: 1, walls: [[1, 2]], parts: [[4, "belt", 0], [5, "spring", 0], [7, "belt", 0]] },
  ramp: { size: 3, start: 2, goal: 0, parts: [[6, "ramp", 0], [3, "belt", 1], [0, "ramp", 2], [1, "belt", 0], [2, "belt", 0]] },
  switch: { size: 3, start: 2, goal: 0, walls: [[2, 1]], parts: [[6, "switch", 0], [3, "belt", 1], [0, "ramp", 2], [1, "belt", 0], [2, "belt", 0]] },
  star: { size: 3, start: 0, goal: 2, targets: [4], walls: [[0, 2]], parts: [[0, "belt", 0], [1, "ramp", 3], [4, "belt", 1], [7, "ramp", 1], [8, "belt", 0]] },
  splitter: { size: 3, start: 1, goal: 1, bulbs: [2], parts: [[3, "belt", 0], [4, "splitter", 0], [5, "belt", 0], [1, "ramp", 2]] },
  twoBulbs: { size: 4, start: 1, goal: 1, bulbs: [1, 10], parts: [[4, "belt", 0], [5, "splitter", 0], [6, "splitter", 2], [7, "belt", 0]] },
  gear: { size: 3, start: 0, goal: 1, parts: [[0, "gear", 0], [3, "gear", 1], [4, "belt", 0], [5, "belt", 0]] },
  fuseFirst: { size: 3, start: 1, goal: 1, bulbs: [2], fuseFirst: true, parts: [[3, "belt", 0], [4, "splitter", 0], [5, "belt", 0], [1, "ramp", 2]] },
  bolted: { size: 3, start: 2, goal: 0, build: [3, 1, 2], parts: [[6, "ramp", 0, true], [3, "belt", 1], [0, "ramp", 2, true], [1, "belt", 0], [2, "belt", 0]] },
  tunnel: { size: 4, start: 0, goal: 3, tunnels: [[1, 13]], walls: [[1, 1], [2, 1]], parts: [[0, "belt", 0], [14, "belt", 0], [15, "belt", 0]] },
  bridge: { size: 3, start: 1, goal: 2, parts: [[3, "belt", 0], [4, "bridge", 0], [5, "ramp", 0], [2, "ramp", 3], [1, "ramp", 2], [7, "ramp", 1], [8, "belt", 0]] },
  gate: { size: 3, start: 1, goal: 1, gates: [{ gate: 5, button: 3, by: "marble" }], parts: [[3, "belt", 0], [4, "belt", 0], [5, "belt", 0]] },
  flip: { size: 3, start: 1, goal: 2, parts: [[3, "switch", 0], [4, "flip", 0, true], [1, "ramp", 3], [0, "ramp", 2], [7, "ramp", 1], [8, "belt", 0]] },
  magnet: { size: 3, start: 1, goal: 2, fuseFirst: true, magnets: [4], walls: [[1, 2]], parts: [[3, "splitter", 0], [0, "ramp", 2], [1, "ramp", 3], [4, "magnet", 2, true], [7, "ramp", 1], [8, "belt", 0]] }
};
// End of part demos.
const MEDAL_SYMBOL = "⚙";
const DIRS = ["E", "S", "W", "N"];
const VECTORS = { E: [0, 1], S: [1, 0], W: [0, -1], N: [-1, 0] };
const opposite = dir => DIRS[(DIRS.indexOf(dir) + 2) % 4];
const rotate = (dir, turns) => DIRS[(DIRS.indexOf(dir) + turns + 8) % 4];
const app = document.getElementById("tinker-app");
const board = document.getElementById("board");
const partsNode = document.getElementById("parts");
const statusNode = document.getElementById("status");
const runButton = document.getElementById("run-button");
const resetButton = document.getElementById("reset-button");
const removeButton = document.getElementById("remove-button");
const nextButton = document.getElementById("next-button");
let selectedPart = "";
let removeMode = false;
let lastRemoved = null, undoTimer = 0, pressTimer = 0, pressCell = null, pressStart = null, suppressClickUntil = 0;
const HOLD_TO_REMOVE_MS = 420;
const undoToast = document.getElementById("undo-toast");
const phoneLayout = window.matchMedia("(max-width: 600px)");
let running = false;
let solved = [];
let levelIndex = dailyLevel;
let introCueLevel = -1;
let firstPuzzleDemoPlayed = false, firstDemoAfterIntro = false;
let firstPuzzleDemoToken = 0;
function gridSizeForLevel(index) { return index < LEVELS.length ? 5 : slotSpec(index).size; }
function migrateLegacyLayout(layout, size) {
  if (!layout || size <= 5 || typeof layout !== "object") return layout;
  const migrated = {};
  for (const [key, tile] of Object.entries(layout)) {
    const oldIndex = Number(key);
    if (!Number.isInteger(oldIndex) || oldIndex < 0 || oldIndex >= 25) continue;
    migrated[Math.floor(oldIndex / 5) * size + oldIndex % 5] = tile;
  }
  return migrated;
}
let placements = Array(gridSizeForLevel(levelIndex) ** 2).fill(null);
let hasSavedGame = false;
let hintCredits = 0;
let hintStepByLevel = {};
let bolts = 0;
let purchasedByLevel = {};
let purchasedQuantityByLevel = {};
let bestMedalsByLevel = {};
let lastRunMedals = 0;
let workshopRewardsClaimed = [];
let seenMechanics = [];
let endlessSetsCleared = 0;
let levelRuns = 0;
let levelShownAt = Date.now();
let lastWorkshopRewards = [];
let retroWorkshopRewards = [];
let markSolvedMechanicsSeen = false;
let saveNeedsUpgrade = false;
let badgesByLevel = {};
let lastBadge = "";
let soundEnabled = false;
let visualChange = null;
let audioContext = null;
let hintCue = null;
let portfolioShell = null;

try {
  const save = JSON.parse(localStorage.getItem(saveKey) || "null");
  if (save && Number.isInteger(save.levelIndex)) {
    hasSavedGame = true;
    hintCredits = Number.isInteger(save.hintCredits) ? Math.max(0, Math.min(99, save.hintCredits)) : 0;
    hintStepByLevel = save.hintStepByLevel && typeof save.hintStepByLevel === "object" ? save.hintStepByLevel : {};
    bolts = Number.isInteger(save.bolts) ? Math.max(0, Math.min(999999, save.bolts)) : 0;
    purchasedByLevel = save.purchasedByLevel && typeof save.purchasedByLevel === "object" ? Object.fromEntries(Object.entries(save.purchasedByLevel).filter(([key, type]) => Number.isInteger(Number(key)) && Number(key) >= 0 && PARTS[type])) : {};
    purchasedQuantityByLevel = save.purchasedQuantityByLevel && typeof save.purchasedQuantityByLevel === "object" ? Object.fromEntries(Object.entries(save.purchasedQuantityByLevel).filter(([key, quantity]) => Number.isInteger(Number(key)) && Number(key) >= 0 && Number.isInteger(quantity) && quantity >= 1 && quantity <= 2)) : {};
    bestMedalsByLevel = save.bestMedalsByLevel && typeof save.bestMedalsByLevel === "object" ? Object.fromEntries(Object.entries(save.bestMedalsByLevel).filter(([key, value]) => Number.isInteger(Number(key)) && Number(key) >= 0 && Number.isInteger(value) && value >= 1 && value <= 3)) : {};
    soundEnabled = save.soundEnabled === true;
    workshopRewardsClaimed = Array.isArray(save.workshopRewardsClaimed) ? [...new Set(save.workshopRewardsClaimed.filter(n => Number.isInteger(n) && n >= 1))] : [];
    seenMechanics = Array.isArray(save.seenMechanics) ? [...new Set(save.seenMechanics.filter(name => typeof name === "string" && name.length <= 24))].slice(0, 32) : [];
    endlessSetsCleared = Number.isInteger(save.endlessSetsCleared) ? Math.max(0, Math.min(99999, save.endlessSetsCleared)) : 0;
    levelRuns = Number.isInteger(save.levelRuns) ? Math.max(0, Math.min(9999, save.levelRuns)) : 0;
    badgesByLevel = save.badgesByLevel && typeof save.badgesByLevel === "object" ? Object.fromEntries(Object.entries(save.badgesByLevel).filter(([key, value]) => Number.isInteger(Number(key)) && Number(key) >= 0 && value === true)) : {};
    markSolvedMechanicsSeen = !(save.schemaVersion >= 9) || !Array.isArray(save.seenMechanics);
    saveNeedsUpgrade = (save.puzzleGenerationVersion || 1) < 8 || save.schemaVersion !== 9;
    levelIndex = Math.max(0, save.levelIndex);
    placements = Array(gridSizeForLevel(levelIndex) ** 2).fill(null);
    solved = Array.isArray(save.solved) ? save.solved.filter(n => Number.isInteger(n) && n >= 0) : [];
    const saved = save.layouts && save.layouts[levelIndex];
    const generation = save.puzzleGenerationVersion || 1, staleGeneratedLayout = (generation < 2 && levelIndex >= 20) || (generation < 3 && (levelIndex === 2 || levelIndex >= 20)) || (generation < 4 && levelIndex >= LEVELS.length) || (generation < 5 && levelIndex >= 60) || (generation < 6 && levelIndex >= 80) || (generation < 7 && levelIndex >= 100) || (generation < 8 && levelIndex >= 110);
    const activeLayout = staleGeneratedLayout ? null : (save.schemaVersion < 4 ? migrateLegacyLayout(saved, gridSizeForLevel(levelIndex)) : saved);
    if (activeLayout && typeof activeLayout === "object") {
      for (const [key, tile] of Object.entries(activeLayout)) {
        const index = Number(key);
        if (Number.isInteger(index) && index >= 0 && index < placements.length && tile && PARTS[tile.type]) {
          placements[index] = { type: tile.type, rotation: ((Number(tile.rotation) || 0) % 4 + 4) % 4 };
        }
      }
    }
  }
} catch {}

let layouts = {};
try {
  const save = JSON.parse(localStorage.getItem(saveKey) || "null");
  if (save?.layouts && typeof save.layouts === "object") {
    layouts = {...save.layouts};
    if ((save.puzzleGenerationVersion || 1) < 3) {
      // Level 3 and levels 21+ were redesigned; their old part layouts and hint steps no longer fit.
      for (const key of Object.keys(layouts)) if (Number(key) >= 20 || Number(key) === 2) delete layouts[key];
      hintStepByLevel = Object.fromEntries(Object.entries(hintStepByLevel).filter(([key]) => Number(key) < 20 && Number(key) !== 2));
    }
    if ((save.puzzleGenerationVersion || 1) < 4) {
      // Generation 4 redesigned every generated level (4 onward); their old layouts and hint steps no longer fit.
      for (const key of Object.keys(layouts)) if (Number(key) >= LEVELS.length) delete layouts[key];
      hintStepByLevel = Object.fromEntries(Object.entries(hintStepByLevel).filter(([key]) => Number(key) < LEVELS.length));
    }
    if ((save.puzzleGenerationVersion || 1) < 6) {
      // Generation 6 redesigned levels 81 onward (bridges, gates, master workshops).
      for (const key of Object.keys(layouts)) if (Number(key) >= 80) delete layouts[key];
      hintStepByLevel = Object.fromEntries(Object.entries(hintStepByLevel).filter(([key]) => Number(key) < 80));
    }
    if ((save.puzzleGenerationVersion || 1) < 8) {
      // Generation 8 added Magnet Works as workshop 12, so levels 111 onward moved.
      for (const key of Object.keys(layouts)) if (Number(key) >= 110) delete layouts[key];
      hintStepByLevel = Object.fromEntries(Object.entries(hintStepByLevel).filter(([key]) => Number(key) < 110));
    }
    if ((save.puzzleGenerationVersion || 1) < 7) {
      // Generation 7 added Flip Works as workshop 11, so levels 101 onward moved.
      for (const key of Object.keys(layouts)) if (Number(key) >= 100) delete layouts[key];
      hintStepByLevel = Object.fromEntries(Object.entries(hintStepByLevel).filter(([key]) => Number(key) < 100));
    }
    if ((save.puzzleGenerationVersion || 1) < 5) {
      // Generation 5 redesigned levels 61 onward (bolted parts, tunnels, new mixes).
      for (const key of Object.keys(layouts)) if (Number(key) >= 60) delete layouts[key];
      hintStepByLevel = Object.fromEntries(Object.entries(hintStepByLevel).filter(([key]) => Number(key) < 60));
    }
    if (save.schemaVersion < 4) {
      for (const [key, savedLayout] of Object.entries(layouts)) {
        const level = Number(key);
        if (Number.isInteger(level) && level >= 0) layouts[level] = migrateLegacyLayout(savedLayout, gridSizeForLevel(level));
      }
    }
  }
} catch {}

function workshopComplete(w) {
  for (let i = w * WORKSHOP_SIZE; i < (w + 1) * WORKSHOP_SIZE; i++) if (!solved.includes(i)) return false;
  return true;
}
function claimWorkshopRewards() {
  const fresh = [], last = Math.floor(Math.max(levelIndex, 0, ...solved) / WORKSHOP_SIZE);
  for (let w = 0; w <= last; w++) {
    if (workshopRewardsClaimed.includes(w + 1) || !workshopComplete(w)) continue;
    workshopRewardsClaimed.push(w + 1);
    hintCredits = Math.min(99, hintCredits + 1);
    if (w >= WORKSHOPS.length) endlessSetsCleared++;
    fresh.push(w);
  }
  return fresh;
}
function saveGame() {
  hasSavedGame = true;
  const layout = {};
  placements.forEach((tile, index) => { if (tile && !tile.fixed) layout[index] = { type: tile.type, rotation: tile.rotation }; });
  layouts[levelIndex] = layout;
  try {
    localStorage.setItem(saveKey, JSON.stringify({ schemaVersion: 9, puzzleGenerationVersion: 8, levelIndex, solved, layouts, hintCredits, hintStepByLevel, bolts, purchasedByLevel, purchasedQuantityByLevel, bestMedalsByLevel, soundEnabled, workshopRewardsClaimed, seenMechanics, endlessSetsCleared, levelRuns, badgesByLevel }));
  } catch {}
}
// Workshops finished before workshops existed pay out once; saved when the player opens the board.
if (hasSavedGame) retroWorkshopRewards = claimWorkshopRewards();
function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => { state = (state + 0x6D2B79F5) >>> 0; let x = state; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function shuffleWith(items, random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
// ---- Puzzle design (generation version 4): workshops of ten, slot roles, pattern recipes ----
// Every generated puzzle is built from its level number alone, then checked with the game's own win check
// (findPath + findSignalPaths) before it is used; a failed design is thrown away and rebuilt from the next seed.
var puzzleUnderTest = null;
function slotSpec(index) {
  const w = Math.floor(index / 10), k = index % 10;
  const role = k === 0 ? "teach" : k <= 2 ? "practise" : k <= 5 ? "combine" : k === 6 ? "breather" : k <= 8 ? "stretch" : "foreman";
  let spec;
  if (w === 0) {
    // Starter Bench: levels 1-3 are hand-built; 4-10 stay small and have no part limit.
    spec = [null, null, null,
      { size: 5, parts: [6, 8], turns: [1, 3], spare: 2, walls: [2, 3] },
      { size: 5, parts: [7, 9], turns: [2, 4], spare: 2, walls: [2, 4] },
      { size: 6, parts: [8, 11], turns: [2, 4], spare: 2, walls: [3, 5] },
      { size: 5, parts: [5, 7], turns: [1, 2], spare: 2, walls: [0, 2] },
      { size: 6, parts: [9, 12], turns: [3, 5], spare: 1, walls: [4, 6] },
      { size: 6, parts: [10, 13], turns: [3, 6], spare: 1, walls: [4, 7] },
      { size: 6, parts: [10, 12], turns: [4, 6], spare: 1, walls: [5, 7] }][k];
    spec = { ...spec, stars: [0, 0], budget: false };
  } else {
    spec = {
      teach: { size: 5, parts: [5, 8], turns: [w === 2 ? 0 : 1, 2], spare: 2, stars: w === 1 ? [1, 1] : [0, 0], walls: [1, 3] },
      practise: { size: 6, parts: [8, 11], turns: [1, 4], spare: 2, stars: [0, 1], walls: [3, 6] },
      combine: { size: 7, parts: [12, 14], turns: [2, 6], spare: 1, stars: [1, 2], walls: [7, 11] },
      breather: { size: w <= 2 ? 5 : 6, parts: w <= 2 ? [5, 7] : [6, 7], turns: [1, 3], spare: 2, stars: [0, 0], walls: [1, 3] },
      stretch: { size: 7, parts: [14, 16], turns: [3, 7], spare: k === 7 ? 1 : 0, stars: [2, 3], walls: [9, 13] },
      foreman: { size: 7, parts: [15, 17], turns: [4, 8], spare: 0, stars: [3, 3], walls: [11, 15] }
    }[role];
    if (w === 3 && role === "teach") spec = { ...spec, size: 6, parts: [8, 11] }; // two bulbs need a little more room
    // Combine, stretch and foreman machines grow a little with each workshop up to workshop 10, then hold steady.
    const grow = ["combine", "stretch", "foreman"].includes(role) ? Math.round(Math.max(0, Math.min(w, 9) - 1) * .75) : 0;
    spec = { ...spec, parts: [spec.parts[0] + grow, spec.parts[1] + grow], turns: [spec.turns[0], spec.turns[1] + Math.ceil(grow / 2)] };
    spec = { ...spec, budget: role !== "breather" };
  }
  return { ...spec, w, k, role };
}
const PATTERNS = {
  route: { bulbs: 0 }, springHop: { bulbs: 0, marbleSpring: true }, longHaul: { bulbs: 0, extraTurns: 2 },
  sideBranch: { bulbs: 1, fuse: [2, 3], fuseTurns: [1, 1] }, longBranch: { bulbs: 1, fuse: [4, 6], fuseTurns: [2, 3] },
  starThenBulb: { bulbs: 1, fuse: [2, 4], fuseTurns: [1, 2], starsFirst: true },
  twoBulbs: { bulbs: 2, fuse: [2, 3], fuseTurns: [1, 1] }, springFuse: { bulbs: 1, fuse: [4, 5], fuseTurns: [0, 1], fuseSpring: true },
  gearJog: { bulbs: 0, gears: true }, gearSignal: { bulbs: 1, gears: true, fuse: [2, 3], fuseTurns: [1, 1] },
  fuseFirst: { bulbs: 1, fuse: [3, 5], fuseTurns: [1, 2], fuseFirst: true },
  // Recipes that add a new idea on top of a base pattern.
  repairGaps: { base: ["route", "longHaul", "sideBranch", "gearJog"], bolt: [.3, .45] },
  oldMachine: { base: ["route", "sideBranch", "longBranch", "gearSignal"], bolt: [.15, .25], junk: [3, 5] },
  tunnelShortcut: { base: ["route", "springHop", "longHaul", "sideBranch"], tunnels: 1 },
  tunnelDecoy: { base: ["route", "longHaul", "starThenBulb", "sideBranch"], tunnels: 2 },
  loopBridge: { base: ["route", "longHaul", "sideBranch"], loop: true },
  bridgeFuse: { base: ["sideBranch", "longBranch", "starThenBulb"], lessonBase: "sideBranch", crossFuse: true },
  marbleGate: { base: ["route", "longHaul", "sideBranch", "springHop"], gate: "marble" },
  flipLoop: { base: ["route", "longHaul", "sideBranch", "springHop"], lessonBase: "route", flip: true },
  magnetPull: { base: ["route", "longHaul", "sideBranch", "springHop"], lessonBase: "route", magnet: true, fuseFirst: true },
  fuseGate: { base: ["sideBranch", "longBranch"], lessonBase: "sideBranch", gate: "fuse", fuseFirst: true }
};
// Workshops 11 and 12 teach the flip switch and the magnet; master workshops 13-22 each mix two or three ideas. The Endless sets past level 220
// reuse all of these themes.
const THEMES = [
  { name: "Flip Works", patterns: ["flipLoop", "flipLoop@longHaul", "flipLoop@sideBranch", "flipLoop@springHop", "flipLoop@route"], opener: "flipLoop", big: "flipLoop@sideBranch" },
  { name: "Magnet Works", patterns: ["magnetPull", "magnetPull@longHaul", "magnetPull@sideBranch", "magnetPull@springHop", "flipLoop"], opener: "magnetPull", big: "magnetPull@sideBranch" },
  { name: "Clockwork", patterns: ["gearJog", "gearSignal", "tunnelShortcut@gearJog", "tunnelDecoy@gearSignal", "tunnelShortcut"], opener: "gearJog", big: "tunnelDecoy@gearSignal" },
  { name: "Power Plant", patterns: ["twoBulbs", "fuseGate", "marbleGate@twoBulbs", "fuseGate@twoBulbs", "sideBranch"], opener: "sideBranch", big: "fuseGate@twoBulbs" },
  { name: "Spring Garden", patterns: ["springHop", "springFuse", "loopBridge@springHop", "bridgeFuse", "loopBridge"], opener: "springHop", big: "bridgeFuse" },
  { name: "Old Mill", patterns: ["repairGaps@gearJog", "oldMachine@gearSignal", "gearJog", "repairGaps", "gearSignal"], opener: "repairGaps", big: "oldMachine@gearSignal" },
  { name: "Signal Tower", patterns: ["fuseFirst", "tunnelShortcut@sideBranch", "tunnelDecoy@sideBranch", "fuseGate", "longBranch"], opener: "tunnelShortcut", big: "fuseGate" },
  { name: "Night Shift", patterns: ["marbleGate", "fuseGate", "loopBridge", "marbleGate@loopBridge", "bridgeFuse"], opener: "marbleGate", big: "marbleGate@loopBridge" },
  { name: "Junk Yard", patterns: ["oldMachine", "tunnelShortcut", "oldMachine@starThenBulb", "tunnelDecoy", "repairGaps"], opener: "repairGaps", big: "oldMachine@starThenBulb" },
  { name: "Tangle Works", patterns: ["loopBridge", "bridgeFuse", "tunnelShortcut@loopBridge", "tunnelDecoy", "longHaul"], opener: "loopBridge", big: "tunnelShortcut@loopBridge" },
  { name: "Grand Repair", patterns: ["repairGaps@twoBulbs", "oldMachine", "marbleGate@repairGaps", "fuseGate", "twoBulbs"], opener: "repairGaps", big: "marbleGate@repairGaps" },
  { name: "Master Machine", patterns: ["longHaul", "twoBulbs", "springFuse", "gearSignal", "fuseFirst", "oldMachine", "tunnelDecoy", "bridgeFuse", "marbleGate@loopBridge", "fuseGate", "flipLoop@sideBranch", "magnetPull@sideBranch"], opener: "route", big: "fuseGate@twoBulbs" }
];
function themeFor(w) { return w < 22 ? THEMES[w - 10] : THEMES[Math.floor(seededRandom(0xE4D1E55 + w * 31)() * THEMES.length)]; }
function workshopPatterns(w) {
  const random = seededRandom(0x5EED5 + w * 977);
  const pools = [["route", "springHop", "longHaul"], ["route", "springHop", "longHaul"],
    ["route", "springHop", "longHaul", "sideBranch", "longBranch", "starThenBulb"]];
  const signals = [...pools[2], "twoBulbs", "springFuse", "gearJog", "gearSignal", "fuseFirst"];
  const pool = w < 3 ? pools[w] : w === 3 ? [...pools[2], "twoBulbs", "springFuse"] : w === 4 ? [...pools[2], "twoBulbs", "springFuse", "gearJog", "gearSignal"] : w === 5 ? signals
    : w === 6 ? [...signals, "repairGaps", "oldMachine"] : w === 7 ? [...signals, "repairGaps", "oldMachine", "tunnelShortcut", "tunnelDecoy"]
    : w === 8 ? [...signals, "repairGaps", "oldMachine", "tunnelShortcut", "tunnelDecoy", "loopBridge", "bridgeFuse"]
    : w === 9 ? [...signals, "repairGaps", "oldMachine", "tunnelShortcut", "tunnelDecoy", "loopBridge", "bridgeFuse", "marbleGate", "fuseGate"] : themeFor(w).patterns;
  const fresh = [[], ["route", "springHop"], ["sideBranch", "longBranch"], ["twoBulbs", "springFuse"], ["gearJog", "gearSignal"], ["fuseFirst", "fuseFirst"], ["repairGaps", "oldMachine"], ["tunnelShortcut", "tunnelDecoy"], ["loopBridge", "bridgeFuse"], ["marbleGate", "fuseGate"]][w] || [];
  const plan = Array(10).fill(null), count = {};
  const put = (k, name) => { plan[k] = name; count[name] = (count[name] || 0) + 1; };
  if (w >= 1 && w <= 9) {
    put(0, w === 1 ? "route" : fresh[0]); put(1, fresh[0]); put(2, fresh[1]);
    put(6, w === 1 ? "route" : w === 4 ? "gearJog" : w === 6 ? "repairGaps" : w === 7 ? "tunnelShortcut" : w === 8 ? "route" : w === 9 ? "marbleGate" : "sideBranch");
    put(9, w === 1 ? "longHaul" : w === 3 ? "twoBulbs" : w === 4 ? "gearSignal" : w === 5 ? "fuseFirst" : w === 6 ? "oldMachine" : w === 7 ? "tunnelDecoy" : w === 8 ? "bridgeFuse" : w === 9 ? "fuseGate" : "longBranch");
    if (w >= 8) { put(4, fresh[0]); put(7, fresh[1]); } // the new idea in a combine and a stretch slot too
  } else if (w === 0) {
    put(3, "route"); put(4, "springHop"); put(6, "route"); put(9, "longHaul");
  } else {
    // Master workshops and Endless sets: a theme's gentle opener first, a breather, the theme's biggest machine last.
    const theme = themeFor(w);
    put(0, theme.opener); put(6, theme.opener);
    put(9, theme.name === "Master Machine" ? ["fuseGate@twoBulbs", "marbleGate@loopBridge", "tunnelDecoy@gearSignal", "oldMachine@starThenBulb"][Math.floor(random() * 4)] : theme.big);
  }
  for (let k = 0; k < 10; k++) {
    if (plan[k] || (w === 0 && k < 3)) continue;
    const weighted = pool.flatMap(name => fresh.includes(name) ? Array(w >= 8 ? 6 : 3).fill(name) : [name]).filter(name => (count[name] || 0) < 4);
    put(k, weighted[Math.floor(random() * weighted.length)]);
  }
  return plan;
}
const directionBetween = (a, b) => DIRS.find(dir => a.row + VECTORS[dir][0] === b.row && a.col + VECTORS[dir][1] === b.col);
function rotationFor(type, entryDir, exitDir, random) {
  const options = [];
  for (let r = 0; r < 4; r++) { const ports = PARTS[type].ports.map(dir => rotate(dir, r)); if (ports.includes(entryDir) && ports.includes(exitDir)) options.push(r); }
  return options.length ? options[random ? Math.floor(random() * options.length) : 0] : 0;
}
// Random self-avoiding walk that never runs alongside itself (only the previous square may touch the next one).
function walkCells(size, random, { from, firstDirs, length, turns, done, blocked, budget = 4000 }) {
  const path = [from], keyOfCell = cell => cell.row * size + cell.col, used = new Set([keyOfCell(from)]);
  let tries = budget;
  const touches = (cell) => DIRS.some(dir => { const r = cell.row + VECTORS[dir][0], c = cell.col + VECTORS[dir][1]; const key = r * size + c; return used.has(key) && key !== keyOfCell(path[path.length - 1]); });
  function step(previousDir, turnCount) {
    if (--tries < 0) return false;
    const at = path[path.length - 1];
    if (path.length >= length[0] && turnCount >= turns[0] && done(at, path)) return true;
    if (path.length >= length[1]) return false;
    for (const dir of shuffleWith(path.length === 1 ? firstDirs : DIRS, random)) {
      if (previousDir && dir === opposite(previousDir)) continue;
      const next = { row: at.row + VECTORS[dir][0], col: at.col + VECTORS[dir][1] };
      if (next.row < 0 || next.row >= size || next.col < 0 || next.col >= size) continue;
      const key = keyOfCell(next);
      if (used.has(key) || blocked(next) || touches(next)) continue;
      const nextTurns = turnCount + (previousDir && dir !== previousDir ? 1 : 0);
      if (nextTurns > turns[1]) continue;
      used.add(key); path.push(next);
      if (step(dir, nextTurns)) return true;
      path.pop(); used.delete(key);
    }
    return false;
  }
  return step(null, 0) ? path : null;
}
// Fewest squares a route can use between two squares; a spring may hop one square sideways, once per spring
// available, and a tunnel mouth passes the route to the square beyond its partner (mouths are not counted as parts).
function fewestCells(size, from, to, isOpen, hops, mouths = new Map()) {
  const start = from.row * size + from.col, end = to.row * size + to.col, id = (cell, used) => cell * 8 + used;
  const previous = new Map([[id(start, 0), -1]]), through = new Map(), queue = [id(start, 0)];
  let found = -1;
  for (let q = 0; q < queue.length; q++) {
    const state = queue[q], at = state >> 3, used = state & 7;
    if (at === end) { found = state; break; }
    const row = Math.floor(at / size), col = at % size;
    const moves = DIRS.map(dir => [row + VECTORS[dir][0], col + VECTORS[dir][1], used, VECTORS[dir]]);
    if (used < hops) moves.push([row, col + 2, used + 1, null], [row, col - 2, used + 1, null]);
    for (let [r, c, u, step] of moves) {
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      let key = r * size + c, via = null;
      if (mouths.has(key)) {
        if (!step) continue;
        const other = mouths.get(key);
        via = [key, other]; r = Math.floor(other / size) + step[0]; c = other % size + step[1];
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        key = r * size + c;
        if (mouths.has(key)) continue;
      }
      const next = id(key, u);
      if (previous.has(next) || (key !== end && !isOpen(key))) continue;
      previous.set(next, state); if (via) through.set(next, via); queue.push(next);
    }
  }
  if (found < 0) return null;
  const cells = [];
  for (let state = found; state !== -1; state = previous.get(state)) { cells.unshift(state >> 3); if (through.has(state)) cells.unshift(...through.get(state)); }
  return cells;
}
function permutations(items) { return items.length <= 1 ? [items] : items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map(rest => [item, ...rest])); }
// "recipe@base" picks a recipe's base pattern; a recipe's base may itself be a recipe (a bridge loop under a gate, say).
function resolvePattern(name, random, lessonSlot) {
  const [recipeName, forcedBase] = name.split("@"), recipe = PATTERNS[recipeName];
  if (!recipe.base) return recipe;
  const baseName = forcedBase || (lessonSlot ? (recipe.lessonBase || "route") : recipe.base[Math.floor(random() * recipe.base.length)]);
  return { ...resolvePattern(baseName, random, lessonSlot), ...recipe, baseName };
}
function designPuzzle(index, attempt, patternOverride, seedOffset = 0) {
  const spec = slotSpec(index), patternName = patternOverride || workshopPatterns(spec.w)[spec.k];
  const random = seededRandom(0x7C3A91 + index * 7919 + attempt * 104729 + seedOffset);
  const lessonSlot = spec.role === "teach" || spec.role === "breather";
  const recipeName = patternName.split("@")[0], pattern = resolvePattern(patternName, random, lessonSlot), baseName = pattern.baseName || patternName;
  const relax = attempt >= 30 ? 2 : 0;
  const size = spec.size;
  const partsRange = [spec.parts[0] - relax, spec.parts[1] + relax];
  const fuseSpecs = Array.from({ length: pattern.bulbs }, () => {
    const short = spec.role === "teach" || spec.role === "breather";
    const length = short ? [1, 2] : pattern.fuse;
    return { length: length[0] + Math.floor(random() * (length[1] - length[0] + 1)), turns: short ? [0, 1] : pattern.fuseTurns };
  });
  const fuseTotal = fuseSpecs.reduce((sum, f) => sum + f.length + (pattern.fuseSpring ? 1 : 0), 0);
  let marbleTarget = Math.max(size, partsRange[0] + Math.floor(random() * (partsRange[1] - partsRange[0] + 1)) - fuseTotal + (pattern.marbleSpring ? 1 : 0));
  const turns = [Math.max(pattern.gears ? 2 : 0, spec.turns[0] + (pattern.extraTurns || 0)), spec.turns[1] + (pattern.extraTurns || 0) + relax];
  if (pattern.tunnels) marbleTarget += 3; // a tunnel skips a stretch of the route
  if (pattern.loop) marbleTarget = Math.max(size, marbleTarget - 3); // the loop adds three squares
  if (pattern.magnet) marbleTarget = Math.max(size, marbleTarget - 3); // the magnet is bolted, and its fuse takes parts too
  if (pattern.flip) marbleTarget = Math.max(size, marbleTarget - 1); // the flip loop adds two squares; the flip switch is bolted
  if (turns[0] >= 1) marbleTarget = Math.max(marbleTarget, size + 1);
  // The bell row must be reachable in the route length; a straight row cannot hold any turns.
  const reach = Math.max(0, marbleTarget + 1 - size), startRow = Math.floor(random() * size);
  const shifts = Array.from({ length: 2 * reach + 1 }, (_, i) => i - reach).filter(d => startRow + d >= 0 && startRow + d < size && (d !== 0 || turns[0] === 0 || marbleTarget + 1 >= size + 2));
  if (!shifts.length) return null;
  const goalRow = startRow + shifts[Math.floor(random() * shifts.length)];
  const marble = walkCells(size, random, { from: { row: startRow, col: 0 }, firstDirs: ["E", "N", "S"], length: [Math.max(size, marbleTarget - 1), marbleTarget + 1], turns,
    done: at => at.col === size - 1 && at.row === goalRow, blocked: () => false });
  if (!marble) return null;
  const forcedWalls = new Set(), keyAt = cell => cell.row * size + cell.col;
  // A tunnel replaces a stretch of the route: the marble drops into one mouth and comes out of the other,
  // still heading the same way. The skipped stretch is blocked off.
  const tunnels = [];
  if (pattern.tunnels) {
    const spots = [];
    for (let i = 1; i < marble.length - 2; i++) for (let j = i + 3; j <= Math.min(marble.length - 2, i + 7); j++) {
      const dir = directionBetween(marble[i - 1], marble[i]);
      if (dir && dir === directionBetween(marble[j], marble[j + 1])) spots.push([i, j, dir]);
    }
    if (!spots.length) return null;
    const [i, j, dir] = spots[Math.floor(random() * spots.length)];
    marble.slice(i + 1, j).forEach(cell => forcedWalls.add(keyAt(cell)));
    Object.assign(marble[i], { mouth: true, tunnelDir: dir }); Object.assign(marble[j], { mouth: true, mouthB: true, tunnelDir: dir });
    tunnels.push([keyAt(marble[i]), keyAt(marble[j])]);
    marble.splice(i + 1, j - i - 1);
  }
  // A spring on the marble route hops a blocked square on a sideways straight run.
  if (pattern.marbleSpring) {
    const spots = [];
    for (let i = 0; i + 2 < marble.length; i++) {
      const a = marble[i], b = marble[i + 1], c = marble[i + 2], dir = directionBetween(a, b);
      const into = i === 0 ? "E" : directionBetween(marble[i - 1], a);
      if (!a.mouth && !b.mouth && !c.mouth && (dir === "E" || dir === "W") && directionBetween(b, c) === dir && into === dir) spots.push(i);
    }
    if (!spots.length) return null;
    const i = spots[Math.floor(random() * spots.length)];
    forcedWalls.add(keyAt(marble[i + 1])); marble[i].spring = true; marble.splice(i + 1, 1); marble[i + 1].landing = true;
  }
  // A loop-the-loop: the marble goes straight over a bridge, circles round three squares and crosses the bridge
  // again the other way. A star inside the loop makes the circle worth taking.
  let loopStar = null;
  if (pattern.loop) {
    const used = new Set(marble.map(keyAt)), spots = [];
    const plain = cell => !cell.mouth && !cell.spring && !cell.landing;
    const inside = c => c.row >= 0 && c.row < size && c.col >= 0 && c.col < size;
    const step = (c, d) => ({ row: c.row + VECTORS[d][0], col: c.col + VECTORS[d][1] });
    for (let i = 1; i < marble.length - 1; i++) {
      const prev = marble[i - 1], x = marble[i], next = marble[i + 1];
      if (!plain(prev) || !plain(x) || !plain(next)) continue;
      const d1 = directionBetween(prev, x), d2 = directionBetween(x, next);
      if (!d1 || !d2 || d1 === d2) continue;
      const a = step(x, d1), b = step(a, opposite(d2)), c = step(x, opposite(d2));
      if (![a, b, c].every(inside) || [a, b, c].some(cell => used.has(keyAt(cell)) || forcedWalls.has(keyAt(cell)))) continue;
      const touching = cell => DIRS.some(d => { const n = step(cell, d); return inside(n) && used.has(keyAt(n)) && keyAt(n) !== keyAt(x); });
      if ([a, b, c].some(touching)) continue;
      spots.push({ i, a, b, c });
    }
    if (!spots.length) return null;
    const { i, a, b, c } = spots[Math.floor(random() * spots.length)];
    const x = marble[i];
    x.bridge = true; a.loop = b.loop = c.loop = true;
    marble.splice(i + 1, 0, a, b, c, { row: x.row, col: x.col, again: true });
    loopStar = keyAt(b);
  }
  // A flip switch, bolted at a corner of the route, first points the marble off the route into a two-ramp loop. The loop
  // brings it back through a switch the square before, into the flip switch again, which has flipped to point on.
  let flipAt = null, flipOff = null;
  if (pattern.flip) {
    const used = new Set(marble.map(keyAt)), spots = [];
    const plain = cell => !cell.mouth && !cell.spring && !cell.landing && !cell.loop && !cell.bridge && !cell.again;
    const inside = c => c.row >= 0 && c.row < size && c.col >= 0 && c.col < size;
    const step = (c, d) => ({ row: c.row + VECTORS[d][0], col: c.col + VECTORS[d][1] });
    for (let i = 1; i < marble.length - 1; i++) {
      const x = marble[i - 1], f = marble[i], next = marble[i + 1];
      if (!plain(x) || !plain(f) || !plain(next) || (i >= 2 && !plain(marble[i - 2]))) continue;
      const d = directionBetween(x, f), b = directionBetween(f, next), into = i === 1 ? "E" : directionBetween(marble[i - 2], x);
      if (!d || !b || d === b || into !== d) continue;
      const a = opposite(b), l1 = step(f, a), l2 = step(x, a);
      if (![l1, l2].every(inside) || [l1, l2].some(cell => used.has(keyAt(cell)) || forcedWalls.has(keyAt(cell)))) continue;
      const touching = cell => DIRS.some(dir => { const n = step(cell, dir); return inside(n) && used.has(keyAt(n)) && keyAt(n) !== keyAt(x) && keyAt(n) !== keyAt(f); });
      if ([l1, l2].some(touching)) continue;
      spots.push({ i, d, a, l1, l2 });
    }
    if (!spots.length) return null;
    const { i, d, a, l1, l2 } = spots[Math.floor(random() * spots.length)];
    const x = marble[i - 1], f = marble[i];
    x.flipJunction = { d, a }; f.flip = { d, a }; l1.flipLoop = l2.flipLoop = true;
    marble.splice(i + 1, 0, l1, l2, { row: x.row, col: x.col, again: true }, { row: f.row, col: f.col, again: true });
    flipAt = keyAt(f); flipOff = [keyAt(l1), keyAt(l2), keyAt(x)];
  }
  // A magnet, bolted at a corner of the route: the square straight on is blocked, so the marble only turns the corner
  // if a fuse has switched the magnet on. The fuse comes in from behind the magnet (the "wire" square).
  let magnetSite = null;
  if (pattern.magnet) {
    const used = new Set(marble.map(keyAt)), spots = [];
    const plain = cell => !cell.mouth && !cell.spring && !cell.landing && !cell.loop && !cell.bridge && !cell.again && !cell.flip && !cell.flipJunction && !cell.flipLoop;
    const inside = c => c.row >= 0 && c.row < size && c.col >= 0 && c.col < size;
    const step = (c, d) => ({ row: c.row + VECTORS[d][0], col: c.col + VECTORS[d][1] });
    for (let i = 2; i < marble.length - 1; i++) {
      const prev = marble[i - 1], m = marble[i], next = marble[i + 1];
      if (!plain(prev) || !plain(m) || !plain(next)) continue;
      const d = directionBetween(prev, m), b = directionBetween(m, next);
      if (!d || !b || d === b) continue;
      const ahead = step(m, d), wire = step(m, opposite(b));
      // Straight on is blocked, or off the edge of the board (but never out through the bell's opening).
      if (inside(ahead) ? used.has(keyAt(ahead)) || forcedWalls.has(keyAt(ahead)) : d === "E" && m.row === goalRow) continue;
      if (!inside(wire) || used.has(keyAt(wire)) || forcedWalls.has(keyAt(wire))) continue;
      if (DIRS.some(dir => { const n = step(wire, dir); return inside(n) && used.has(keyAt(n)) && keyAt(n) !== keyAt(m); })) continue;
      spots.push({ i, d, b, ahead, wire });
    }
    if (!spots.length) return null;
    const { i, d, b, ahead, wire } = spots[Math.floor(random() * spots.length)];
    marble[i].magnet = { d, b }; if (inside(ahead)) forcedWalls.add(keyAt(ahead));
    magnetSite = { m: marble[i], wire };
  }
  const marbleKeys = new Set(marble.map(keyAt));
  const incomingAt = i => {
    if (i === 0) return "E";
    const cell = marble[i], previous = marble[i - 1];
    if (cell.landing) return cell.col > previous.col ? "E" : "W";
    if (cell.mouthB || previous.mouthB) return (cell.mouthB ? cell : previous).tunnelDir;
    return directionBetween(previous, cell);
  };
  const outgoingAt = i => i === marble.length - 1 ? "E" : incomingAt(i + 1);
  // Fuse branches: a splitter on a straight square of the marble route, a fuse walk to a bulb.
  const fuses = [], near = new Set();
  const markNear = cell => DIRS.forEach(dir => near.add((cell.row + VECTORS[dir][0]) * size + cell.col + VECTORS[dir][1]));
  marble.forEach(markNear);
  for (const fuseSpec of fuseSpecs) {
    const candidates = [];
    marble.forEach((cell, i) => {
      if (i === 0 || i === marble.length - 1 || cell.spring || cell.landing || cell.mouth || cell.loop || cell.bridge || cell.again || cell.flipJunction || cell.flip || cell.flipLoop || cell.magnet || marble[i + 1]?.landing || marble[i + 1]?.again) return;
      const into = incomingAt(i), out = outgoingAt(i);
      if (into !== out || fuses.some(f => Math.abs(f.at - i) < 2)) return;
      for (const side of [rotate(into, 1), rotate(into, 3)]) candidates.push({ i, side });
    });
    let placed = null;
    for (const choice of shuffleWith(candidates, random)) {
      const splitter = marble[choice.i], first = { row: splitter.row + VECTORS[choice.side][0], col: splitter.col + VECTORS[choice.side][1] };
      if (first.row < 0 || first.row >= size || first.col < 0 || first.col >= size) continue;
      const firstKey = keyAt(first);
      if (marbleKeys.has(firstKey) || forcedWalls.has(firstKey) || fuses.some(f => f.keys.has(firstKey) || f.near.has(firstKey))) continue;
      if (DIRS.some(dir => { const r = first.row + VECTORS[dir][0], c = first.col + VECTORS[dir][1]; return marbleKeys.has(r * size + c) && r * size + c !== keyAt(splitter); })) continue;
      if (pattern.crossFuse && !fuses.length) {
        // The fuse crosses the marble route on a bridge: walk to one side of a straight marble square, cross, carry on.
        const inside = c => c.row >= 0 && c.row < size && c.col >= 0 && c.col < size;
        // This fuse has to come close to the marble route to cross it, so it may run beside it.
        const free = key => !marbleKeys.has(key) && !forcedWalls.has(key) && !fuses.some(f => f.keys.has(key) || f.near.has(key));
        const crossings = shuffleWith(marble.map((cell, i) => i).filter(i => i > 0 && i < marble.length - 1 && Math.abs(i - choice.i) >= 2 && !marble[i].flipJunction && !marble[i].flip && !marble[i].flipLoop && !marble[i].magnet && !marble[i].mouth && !marble[i].spring && !marble[i].landing && !marble[i].loop && !marble[i].bridge && !marble[i].again && !marble[i + 1]?.again && incomingAt(i) === outgoingAt(i)), random).slice(0, 6);
        for (const ci of crossings) {
          const x = marble[ci], axis = incomingAt(ci);
          for (const e of shuffleWith([rotate(axis, 1), rotate(axis, 3)], random)) {
            const pCell = { row: x.row - VECTORS[e][0], col: x.col - VECTORS[e][1] }, qCell = { row: x.row + VECTORS[e][0], col: x.col + VECTORS[e][1] };
            if (!inside(pCell) || !inside(qCell) || marbleKeys.has(keyAt(pCell)) || marbleKeys.has(keyAt(qCell)) || forcedWalls.has(keyAt(pCell)) || forcedWalls.has(keyAt(qCell))) continue;
            const lonely = cell => DIRS.every(d => { const k = (cell.row + VECTORS[d][0]) * size + cell.col + VECTORS[d][1]; return !marbleKeys.has(k) || k === keyAt(x) || !inside({ row: cell.row + VECTORS[d][0], col: cell.col + VECTORS[d][1] }); });
            if (!lonely(pCell) || !lonely(qCell)) continue;
            const before = walkCells(size, random, { from: first, firstDirs: DIRS.filter(d => d !== opposite(choice.side)), length: [1, 7], turns: [0, 3],
              done: at => at.row === pCell.row && at.col === pCell.col, blocked: cell => keyAt(cell) !== keyAt(pCell) && !free(keyAt(cell)), budget: 1500 });
            if (!before || before.some(cell => Math.abs(cell.row - qCell.row) + Math.abs(cell.col - qCell.col) <= 1)) continue;
            const beforeKeys = new Set(before.map(keyAt));
            const touchesBefore = cell => DIRS.some(d => beforeKeys.has((cell.row + VECTORS[d][0]) * size + cell.col + VECTORS[d][1]));
            const after = walkCells(size, random, { from: qCell, firstDirs: [e, rotate(e, 1), rotate(e, 3)], length: [2, 3], turns: [0, 1], done: () => true,
              blocked: cell => !free(keyAt(cell)) || beforeKeys.has(keyAt(cell)) || touchesBefore(cell), budget: 800 });
            if (!after || directionBetween(x, qCell) !== e) continue;
            const cells = [...before, { row: x.row, col: x.col, cross: true }, ...after];
            x.bridge = true;
            placed = { at: choice.i, side: choice.side, cells: cells.slice(0, -1), bulb: cells[cells.length - 1], keys: new Set(cells.map(keyAt)), near: new Set(), cross: keyAt(x) };
            cells.forEach(cell => { if (!cell.cross) DIRS.forEach(dir => placed.near.add((cell.row + VECTORS[dir][0]) * size + cell.col + VECTORS[dir][1])); });
            break;
          }
          if (placed) break;
        }
        if (placed) break;
        continue;
      }
      const extra = pattern.fuseSpring ? 1 : 0;
      const cells = walkCells(size, random, { from: first, firstDirs: DIRS.filter(d => d !== opposite(choice.side)), length: [fuseSpec.length + 1 + extra, fuseSpec.length + 1 + extra], turns: fuseSpec.turns,
        done: () => true, blocked: cell => { const key = keyAt(cell); return marbleKeys.has(key) || near.has(key) || forcedWalls.has(key) || fuses.some(f => f.keys.has(key) || f.near.has(key)); }, budget: 1500 });
      if (!cells) continue;
      if (directionBetween(splitter, cells[0]) !== choice.side) continue;
      if (pattern.fuseSpring) {
        const spots = [];
        for (let j = 0; j + 3 < cells.length; j++) {
          const into = j === 0 ? choice.side : directionBetween(cells[j - 1], cells[j]), dir = directionBetween(cells[j], cells[j + 1]);
          if ((dir === "E" || dir === "W") && into === dir && directionBetween(cells[j + 1], cells[j + 2]) === dir) spots.push(j);
        }
        if (!spots.length) continue;
        const j = spots[Math.floor(random() * spots.length)];
        forcedWalls.add(keyAt(cells[j + 1])); cells[j].spring = true; cells.splice(j + 1, 1); cells[j + 1].landing = true;
      }
      const fuseCells = cells.slice(0, -1), bulb = cells[cells.length - 1];
      placed = { at: choice.i, side: choice.side, cells: fuseCells, bulb, keys: new Set(cells.map(keyAt)), near: new Set() };
      cells.forEach(cell => DIRS.forEach(dir => placed.near.add((cell.row + VECTORS[dir][0]) * size + cell.col + VECTORS[dir][1])));
      break;
    }
    if (!placed) return null;
    fuses.push(placed);
  }
  // The magnet's fuse: from a splitter before the magnet, round to the square behind it, then into the magnet.
  if (magnetSite) {
    const { m, wire } = magnetSite, mi = marble.indexOf(m), wireKey = keyAt(wire);
    const taken = key => marbleKeys.has(key) || forcedWalls.has(key) || fuses.some(f => f.keys.has(key) || f.near.has(key));
    const candidates = [];
    marble.forEach((cell, i) => {
      if (i === 0 || i >= mi || cell.spring || cell.landing || cell.mouth || cell.loop || cell.bridge || cell.again || cell.flipJunction || cell.flip || cell.flipLoop || marble[i + 1]?.landing || marble[i + 1]?.again) return;
      const into = incomingAt(i);
      if (into !== outgoingAt(i) || fuses.some(f => Math.abs(f.at - i) < 2)) return;
      for (const side of [rotate(into, 1), rotate(into, 3)]) candidates.push({ i, side });
    });
    let placed = null;
    for (const choice of shuffleWith(candidates, random)) {
      const splitter = marble[choice.i], first = { row: splitter.row + VECTORS[choice.side][0], col: splitter.col + VECTORS[choice.side][1] };
      if (first.row < 0 || first.row >= size || first.col < 0 || first.col >= size) continue;
      const firstKey = keyAt(first);
      if (firstKey !== wireKey && (taken(firstKey) || DIRS.some(dir => { const k = (first.row + VECTORS[dir][0]) * size + first.col + VECTORS[dir][1]; return marbleKeys.has(k) && k !== keyAt(splitter); }))) continue;
      const cells = firstKey === wireKey ? [first] : walkCells(size, random, { from: first, firstDirs: DIRS.filter(d => d !== opposite(choice.side)), length: [2, 9], turns: [0, 3],
        done: at => keyAt(at) === wireKey, blocked: cell => keyAt(cell) !== wireKey && (taken(keyAt(cell)) || near.has(keyAt(cell))), budget: 1500 });
      if (!cells) continue;
      placed = { at: choice.i, side: choice.side, cells, bulb: m, keys: new Set(cells.map(keyAt)), near: new Set(), magnet: true };
      cells.forEach(cell => DIRS.forEach(dir => placed.near.add((cell.row + VECTORS[dir][0]) * size + cell.col + VECTORS[dir][1])));
      break;
    }
    if (!placed) return null;
    fuses.push(placed);
  }
  // Parts along the marble route.
  const solution = [], addPart = (cell, type, rotation) => solution.push({ index: keyAt(cell), type, rotation });
  const turnsOnRoute = [], partAt = [];
  marble.forEach((cell, i) => {
    partAt[i] = solution.length;
    if (cell.mouth || cell.again) return; // tunnel mouths hold no part; a loop crosses its bridge a second time
    if (cell.bridge) { addPart(cell, "bridge", 0); return; }
    if (cell.flipJunction) { const { d, a } = cell.flipJunction; addPart(cell, "switch", [0, 1, 2, 3].find(r => [opposite(d), d, a].every(p => PARTS.switch.ports.map(q => rotate(q, r)).includes(p)))); return; }
    if (cell.flip) { const { d, a } = cell.flip, r = [0, 1, 2, 3].find(t => rotate("W", t) === opposite(d)); addPart(cell, "flip", rotate("N", r) === a ? r : r + 4); return; }
    if (cell.magnet) { const { b } = cell.magnet; addPart(cell, "magnet", [0, 1, 2, 3].find(t => rotate("N", t) === b)); return; }
    if (cell.flipLoop) { addPart(cell, "ramp", rotationFor("ramp", opposite(incomingAt(i)), outgoingAt(i))); return; }
    const into = incomingAt(i), out = outgoingAt(i), fuse = fuses.find(f => f.at === i);
    if (fuse) { addPart(cell, "splitter", [0, 1, 2, 3].find(r => { const ports = PARTS.splitter.ports.map(d => rotate(d, r)); return ports.includes(opposite(into)) && ports.includes(out) && ports.includes(fuse.side); })); return; }
    if (cell.spring) { addPart(cell, "spring", 0); return; }
    if (into === out) { addPart(cell, "belt", into === "N" || into === "S" ? 1 : 0); return; }
    turnsOnRoute.push({ i, sense: out === rotate(into, 1) ? 1 : -1 });
    const useSwitch = spec.w === 0 ? spec.k >= 5 && random() < .25 : random() < .15;
    addPart(cell, useSwitch ? "switch" : "ramp", rotationFor(useSwitch ? "switch" : "ramp", opposite(into), out, random));
  });
  if (pattern.gears) {
    const pairs = [];
    for (let a = 0; a < turnsOnRoute.length; a++) for (let b = a + 1; b < turnsOnRoute.length && b <= a + 2; b++) if (turnsOnRoute[a].sense !== turnsOnRoute[b].sense) pairs.push([turnsOnRoute[a], turnsOnRoute[b]]);
    if (!pairs.length) return null;
    const [first, second] = pairs[Math.floor(random() * pairs.length)];
    solution[partAt[first.i]] = { index: keyAt(marble[first.i]), type: "gear", rotation: first.sense > 0 ? 0 : 1 };
    solution[partAt[second.i]] = { index: keyAt(marble[second.i]), type: "gear", rotation: second.sense > 0 ? 0 : 1 };
  }
  // Parts along each fuse; the intended build puts a switch at the first turn outside the first lessons, but the win check
  // accepts any route that reaches the bulb (requiredSignalParts now only picks the note).
  const lesson = spec.role === "teach" || (spec.role === "breather" && spec.w <= 3);
  const needs = [];
  fuses.forEach(fuse => {
    const path = fuse.cells, need = new Set();
    const into = j => j === 0 ? fuse.side : path[j].landing ? (path[j].col > path[j - 1].col ? "E" : "W") : directionBetween(path[j - 1], path[j]);
    const out = j => { const next = j === path.length - 1 ? fuse.bulb : path[j + 1]; return path[j].spring ? (next.col > path[j].col ? "E" : "W") : directionBetween(path[j], next); };
    const firstTurn = path.findIndex((cell, j) => !cell.spring && into(j) !== out(j));
    const lastPlain = path.map((cell, j) => j).filter(j => !path[j].spring && !path[j].cross).pop();
    const switchAt = lesson ? -1 : firstTurn >= 0 ? firstTurn : lastPlain;
    path.forEach((cell, j) => {
      if (cell.cross) return; // the marble's bridge carries the fuse across
      const type = cell.spring ? "spring" : j === switchAt ? "switch" : into(j) === out(j) ? "belt" : "ramp";
      const rotation = type === "spring" ? 0 : type === "belt" ? (into(j) === "N" || into(j) === "S" ? 1 : 0) : rotationFor(type, opposite(into(j)), out(j), random);
      solution.push({ index: keyAt(cell), type, rotation });
      if (type !== "belt") need.add(type);
    });
    needs.push(need);
  });
  const required = needs.length ? ["switch", "spring", "ramp"].filter(type => needs.every(need => need.has(type))) : [];
  const fuseKeys = new Set(fuses.flatMap(f => f.cells.map(keyAt))), bulbs = fuses.filter(f => !f.magnet).map(f => keyAt(f.bulb));
  // Bolted-down parts: some of the machine is already in place and cannot be moved or turned.
  const bolted = new Set();
  if (pattern.bolt) {
    if (lessonSlot) solution.forEach(part => { if (part.type !== "belt") bolted.add(part.index); }); // lessons: only belts to place
    else {
      const share = pattern.bolt[0] + random() * (pattern.bolt[1] - pattern.bolt[0]);
      const turnsFirst = [...shuffleWith(solution.filter(p => p.type !== "belt"), random), ...shuffleWith(solution.filter(p => p.type === "belt"), random)];
      turnsFirst.slice(0, Math.round(share * solution.length)).forEach(part => bolted.add(part.index));
    }
    if (solution.length - bolted.size < 3) return null;
  }
  if (flipAt != null) bolted.add(flipAt); // the flip switch is always bolted in place
  if (magnetSite) bolted.add(keyAt(magnetSite.m)); // and so is the magnet
  // Buttons and gates: a gate on the marble route stays shut until its button is pressed, by the marble earlier on
  // its route or by a fuse launched from a splitter before the gate.
  const gates = [];
  if (pattern.gate) {
    const partType = i => solution.find(p => p.index === keyAt(marble[i]))?.type;
    const plain = i => i > 0 && i < marble.length - 1 && !marble[i].mouth && !marble[i].again && !marble[i].flipJunction && !marble[i].flip && !marble[i].flipLoop && !marble[i].magnet && !marble[i].bridge && !marble[i].loop && partType(i) !== "splitter" && !bolted.has(keyAt(marble[i]));
    if (pattern.gate === "marble") {
      const options = [];
      for (let b = 1; b < marble.length; b++) for (let g = b + 3; g < marble.length - 1; g++) if (plain(b) && plain(g)) options.push([b, g]);
      if (!options.length) return null;
      const [b, g] = options[Math.floor(random() * options.length)];
      gates.push({ gate: keyAt(marble[g]), button: keyAt(marble[b]), by: "marble" });
    } else {
      if (!fuses.length) return null;
      const fuse = fuses[0], buttons = fuse.cells.filter((cell, j) => j > 0 && !cell.cross && !cell.spring), spots = marble.map((c, i) => i).filter(i => i > fuse.at + 1 && plain(i));
      if (!buttons.length || !spots.length) return null;
      gates.push({ gate: keyAt(marble[spots[Math.floor(random() * spots.length)]]), button: keyAt(buttons[Math.floor(random() * buttons.length)]), by: "fuse" });
    }
  }
  const gateCells = new Set(gates.flatMap(g => [g.gate, g.button]));
  // Starred checkpoints spread along the marble route (before the first splitter for "stars, then a spark").
  const starCount = spec.stars[0] + Math.floor(random() * (spec.stars[1] - spec.stars[0] + 1));
  const starPool = marble.map((cell, i) => i).filter(i => i > 0 && i < marble.length - 1 && !marble[i].mouth && !marble[i].again && !marble[i].flip && !marble[i].flipLoop && !marble[i].magnet && !marble[i].bridge && keyAt(marble[i]) !== loopStar && !gateCells.has(keyAt(marble[i])) && !bolted.has(keyAt(marble[i])) && solution.find(p => p.index === keyAt(marble[i]))?.type !== "splitter" && solution.find(p => p.index === keyAt(marble[i]))?.type !== "gear" && (!pattern.starsFirst || !fuses.length || i < fuses[0].at));
  if (starPool.length < starCount) return null;
  const targets = Array.from({ length: starCount }, (_, s) => starPool[Math.min(starPool.length - 1, Math.floor((s + .5 + (random() - .5) * .5) * starPool.length / starCount))])
    .filter((v, i, list) => list.indexOf(v) === i).map(i => keyAt(marble[i]));
  if (targets.length !== starCount) return null;
  if (loopStar != null) targets.unshift(loopStar); // the loop's star sits inside the circle
  // Tray: the solution's parts plus spares.
  const counts = { belt: 0, ramp: 0, gear: 0, switch: 0, spring: 0 };
  if (spec.w >= 8) counts.bridge = 0;
  if (fuses.length) counts.splitter = 0;
  for (const part of solution) if (!bolted.has(part.index)) counts[part.type]++;
  const spareCount = spec.spare + (relax ? 1 : 0), spares = [];
  for (let s = 0; s < spareCount; s++) {
    const unused = (spec.w >= 8 ? ["switch", "spring", "bridge"] : ["switch", "spring"]).filter(type => !counts[type] && !spares.includes(type));
    spares.push(s === 1 && unused.length && random() < .6 ? unused[Math.floor(random() * unused.length)] : random() < .5 ? "belt" : "ramp");
  }
  const stock = { ...counts };
  for (const type of spares) stock[type]++;
  // Walls: first close every shortcut, so the intended build is the shortest marble route and the shortest fuse,
  // then add clutter up to the slot's wall count.
  const walls = new Set(forcedWalls), protectedCells = new Set([...marbleKeys, ...fuseKeys, ...bulbs]);
  const nearMachine = new Set([...near, ...fuses.flatMap(f => [...f.near])]);
  const spot = () => { const free = Array.from({ length: size * size }, (_, i) => i).filter(i => !protectedCells.has(i) && !walls.has(i) && !nearMachine.has(i)); return free.length ? free[Math.floor(random() * free.length)] : -1; };
  // A second tunnel pair that leads nowhere useful.
  for (let t = tunnels.length; t < (pattern.tunnels || 0); t++) {
    const a = spot(); if (a < 0) return null; protectedCells.add(a);
    const b = spot(); if (b < 0) return null; protectedCells.add(b);
    tunnels.push([a, b]);
  }
  // Old machinery: bolted parts left on the bench away from the route.
  const junk = [];
  if (pattern.junk && !lessonSlot) {
    const count = pattern.junk[0] + Math.floor(random() * (pattern.junk[1] - pattern.junk[0] + 1));
    for (let n = 0; n < count; n++) {
      const at = spot(); if (at < 0) break;
      protectedCells.add(at); [-1, 1, -size, size].forEach(d => nearMachine.add(at + d));
      junk.push({ index: at, type: ["belt", "ramp", "switch"][Math.floor(random() * 3)], rotation: Math.floor(random() * 4) });
    }
  }
  const mouthPair = new Map(tunnels.flatMap(([a, b]) => [[a, b], [b, a]]));
  const marbleSprings = marble.filter(c => c.spring).length, fuseSprings = fuses.reduce((n, f) => n + f.cells.filter(c => c.spring).length, 0);
  const marbleHops = Math.min(7, Math.max(0, stock.spring - fuseSprings)), fuseHops = Math.min(7, Math.max(0, stock.spring - marbleSprings));
  const junkKeys = new Set(junk.map(j => j.index));
  const open = key => !walls.has(key) && !bulbs.includes(key) && !fuseKeys.has(key) && !junkKeys.has(key);
  const startCell = marble[0], endCell = marble[marble.length - 1];
  for (let guard = 0; guard < 40; guard++) {
    let shortcut = null;
    let bestLength = Infinity, bestCells = null;
    const marbleGates = gates.filter(g => g.by === "marble"), waypoints = [...targets, ...gates.map(g => g.gate), ...marbleGates.map(g => g.button)];
    for (const order of permutations(waypoints)) {
      if (marbleGates.some(g => order.indexOf(g.button) > order.indexOf(g.gate))) continue; // a button comes before its gate
      const stops = [startCell, ...order.map(key => ({ row: Math.floor(key / size), col: key % size })), endCell];
      let total = 0, cells = [];
      for (let s = 0; s + 1 < stops.length; s++) { const leg = fewestCells(size, stops[s], stops[s + 1], open, marbleHops, mouthPair); if (!leg) { total = Infinity; break; } total += leg.filter(key => !mouthPair.has(key)).length - (s ? 1 : 0); cells = cells.concat(leg); }
      if (total < bestLength) { bestLength = total; bestCells = cells; }
    }
    if (bestLength < marble.filter(cell => !cell.mouth && !cell.again && !cell.flipLoop).length) shortcut = bestCells; // the flip loop is a detour on purpose
    if (!shortcut) for (const fuse of fuses) {
      const own = new Set(fuse.cells.map(keyAt));
      const fuseOpen = key => !walls.has(key) && !bulbs.includes(key) && (own.has(key) || (!marbleKeys.has(key) && !fuseKeys.has(key))) && !junkKeys.has(key);
      const button = gates.find(g => g.by === "fuse" && own.has(g.button))?.button;
      const toCell = key => ({ row: Math.floor(key / size), col: key % size });
      const legs = button == null ? [fewestCells(size, fuse.cells[0], fuse.bulb, fuseOpen, fuseHops, mouthPair)]
        : [fewestCells(size, fuse.cells[0], toCell(button), fuseOpen, fuseHops, mouthPair), fewestCells(size, toCell(button), fuse.bulb, fuseOpen, fuseHops, mouthPair)];
      if (legs.some(leg => !leg)) continue;
      const leg = legs.flat(), length = legs.reduce((n, l) => n + l.filter(key => !mouthPair.has(key)).length, 0) - (legs.length - 1);
      if (length - 1 < fuse.cells.length) { shortcut = leg; break; }
    }
    if (!shortcut) break;
    const blockable = shortcut.filter(key => !protectedCells.has(key) && !walls.has(key));
    if (!blockable.length) return null;
    walls.add(blockable[Math.floor(random() * blockable.length)]);
    if (guard === 39) return null;
  }
  // Every way to the bell must go through the gate.
  for (const gate of gates) for (let guard = 0; ; guard++) {
    const around = fewestCells(size, startCell, endCell, key => open(key) && key !== gate.gate, marbleHops, mouthPair);
    if (!around) break;
    const blockable = around.filter(key => !protectedCells.has(key) && !walls.has(key));
    if (!blockable.length || guard >= 30) return null;
    walls.add(blockable[Math.floor(random() * blockable.length)]);
  }
  // Every way to the bell must go through the flip switch, and the square its arrow first points to must lead only
  // round the loop, so the loop can't be skipped.
  if (flipAt != null) for (let guard = 0; ; guard++) {
    const [l1, l2, x] = flipOff, cellOf = key => ({ row: Math.floor(key / size), col: key % size });
    const around = fewestCells(size, startCell, endCell, key => open(key) && key !== flipAt, marbleHops, mouthPair)
      || fewestCells(size, cellOf(l1), endCell, key => open(key) && key !== flipAt && key !== l2 && key !== x, marbleHops, mouthPair);
    if (!around) break;
    const blockable = around.filter(key => !protectedCells.has(key) && !walls.has(key));
    if (!blockable.length || guard >= 30) return null;
    walls.add(blockable[Math.floor(random() * blockable.length)]);
  }
  // Every way to the bell must go through the magnet.
  if (magnetSite) for (let guard = 0; ; guard++) {
    const around = fewestCells(size, startCell, endCell, key => open(key) && key !== keyAt(magnetSite.m), marbleHops, mouthPair);
    if (!around) break;
    const blockable = around.filter(key => !protectedCells.has(key) && !walls.has(key));
    if (!blockable.length || guard >= 30) return null;
    walls.add(blockable[Math.floor(random() * blockable.length)]);
  }
  const wallTarget = spec.walls[0] + Math.floor(random() * (spec.walls[1] - spec.walls[0] + 1));
  const free = shuffleWith(Array.from({ length: size * size }, (_, i) => i).filter(i => !protectedCells.has(i) && !walls.has(i)), random);
  while (walls.size < Math.min(wallTarget, 20) && free.length) walls.add(free.pop());
  if (walls.size > 20) return null;
  const idealPartCount = solution.length - bolted.size;
  const sizeOfMachine = pattern.bolt ? solution.length : idealPartCount; // bolted machines are sized by the whole build
  if (sizeOfMachine < partsRange[0] || sizeOfMachine > partsRange[1]) return null;
  // Words for the player.
  const w = spec.w, role = spec.role, bulbsCount = bulbs.length;
  const teachTitles = { 1: "Pass the star", 2: "Meet the splitter", 3: "Two bulbs at once", 4: "A pair of gears", 5: "The fuse goes first", 6: "Finish the machine", 7: "Through the tunnel", 8: "Over the bridge", 9: "Press the button", 10: "Meet the flip switch", 11: "Meet the magnet" };
  const titles = {
    route: ["Wind through the workshop", "Route around the clutter", "Find the open lane", "Thread the workbench"], springHop: ["Hop the gap", "Spring over the crate", "Bounce across"],
    longHaul: ["The long way round", "Snake through the shop", "Twists and turns"], sideBranch: ["Light the little bulb", "A fuse on the side", "Split and shine"],
    longBranch: ["Route to the far bulb", "The long fuse", "Around the corner glow"], starThenBulb: ["Stars, then a spark", "Check in, then light up"],
    twoBulbs: ["Light both bulbs", "Two fuses, one marble", "Double glow"], springFuse: ["Springboard signal", "Hop the fuse across", "Leap to the light"],
    gearJog: ["Gears in step", "A gear pair jog", "Turn, turn back"], gearSignal: ["Gears and a glow", "Geared for light"], fuseFirst: ["Fuse first, then marble", "Spark before the bell", "Light it first"],
    repairGaps: ["Fill the gaps", "Patch the machine", "Missing pieces"], oldMachine: ["Around the old machine", "Mind the old parts", "Workshop leftovers"],
    tunnelShortcut: ["Under the clutter", "Pop out the other side", "Tunnel trick"], tunnelDecoy: ["Pick the right tunnel", "Two tunnels, one way", "Tunnel puzzle"],
    loopBridge: ["Loop the loop", "Cross your own path", "Round and over"], bridgeFuse: ["Over and under", "Cross the fuse", "Bridge the gap"],
    marbleGate: ["Button first", "Open the gate", "Press and pass"], fuseGate: ["Spark the gate", "The fuse opens the way", "Gatekeeper"],
    flipLoop: ["Flip it round", "Round once, then on", "Loop and flip", "Turn the arrow"],
    magnetPull: ["Power the magnet", "Pulled round the corner", "Magnet at the bend", "Switch on the pull"]
  };
  const pick = list => list[Math.floor(random() * list.length)];
  let title = role === "teach" && teachTitles[w] ? teachTitles[w] : role === "breather" ? pick(["A lighter turn at the workbench", "A quick little machine", "Room to breathe"]) : pick(titles[recipeName === "starThenBulb" && !targets.length ? "sideBranch" : recipeName]);
  if (role === "foreman") title = "Foreman's machine: " + title.charAt(0).toLowerCase() + title.slice(1);
  const hasGears = solution.some(p => p.type === "gear"), marbleSpring = marble.some(c => c.spring), fuseSpring = fuses.some(f => f.cells.some(c => c.spring));
  let copy = bulbsCount === 0 ? "Carry the marble from the start to the bell." : bulbsCount === 1 ? "Ring the bell and split off a fuse to light the bulb." : "Ring the bell and send a fuse to each bulb.";
  if (magnetSite) copy += " The magnet is off. Send a fuse to it first, so it pulls the marble round the corner.";
  else if (pattern.fuseFirst) copy += " This time the fuse runs before the marble.";
  if (targets.length) copy += targets.length === 1 ? " Pass the starred square on the way." : " Pass every starred square on the way.";
  if (marbleSpring) copy += " A spring can hop the marble over a blocked square.";
  if (fuseSpring) copy += " The fuse needs a spring to hop its gap.";
  if (hasGears) copy += " Steer with a pair of gears.";
  if (flipAt != null) copy += " The flip switch points the wrong way. Loop the marble round once to flip it.";
  if (bolted.size > (flipAt != null ? 1 : 0) + (magnetSite ? 1 : 0)) copy += " Some parts are bolted down, so build around them.";
  if (tunnels.length) copy += tunnels.length > 1 ? " Only one of the tunnels helps." : " A tunnel carries the marble past the blocked squares.";
  if (solution.some(p => p.type === "bridge")) copy += loopStar != null ? " Loop round to the star and cross your own path on a bridge." : " The fuse crosses the marble's route on a bridge.";
  if (gates.length) copy += gates[0].by === "marble" ? " A gate stays shut until the marble rolls over its button." : " A gate stays shut until the fuse reaches its button.";
  if (spec.budget) copy += spares.length ? " The fewest parts earn three medals." : " Every part in the tray is needed.";
  const notes = [];
  if (hasGears) notes.push("Gears work in pairs: the first turns the marble one way, the next turns it back.");
  if (flipAt != null) notes.push("The marble goes the way the flip switch's arrow points, then the arrow flips. Two ramps and a switch can bring it back round.");
  if (magnetSite) notes.push("The fuse runs first. A splitter before the magnet sends it out of its side. When it reaches the magnet, the magnet pulls the marble toward it. Switched off, the marble rolls straight on.");
  if (bolted.size > (flipAt != null ? 1 : 0) + (magnetSite ? 1 : 0)) notes.push("Bolted parts can't be moved or turned. Fit your parts to the way they point.");
  if (tunnels.length) notes.push("A marble rolling into a tunnel pops out of the matching tunnel, still heading the same way. Tunnels can't hold parts.");
  if (solution.some(p => p.type === "bridge")) notes.push("A bridge carries the marble or fuse straight across, and a route can cross it again the other way.");
  if (gates.length) notes.push(gates[0].by === "marble" ? "The button needs a part on it, and the marble must roll over it before it reaches the gate." : "The fuse runs first. It must cross the button, from a splitter the marble reaches before the gate.");
  if (marbleSpring || fuseSpring) notes.push("A spring works left to right or right to left and jumps exactly one square.");
  if (bulbsCount) notes.push(required.includes("switch") ? "The splitter sends the marble on and the fuse out of its side. Any route that reaches the bulb works: a switch or a ramp can make the fuse's turns." : "The splitter sends the marble on and a fuse out of its side. Lead the fuse to the bulb.");
  if (targets.length) notes.push("Starred squares must be on the marble's route.");
  if (!notes.length) notes.push("Rotate parts to match each turn. The parts guide explains every part.");
  const difficulty = (w <= 1 ? { combine: "Hard", stretch: "Hard", foreman: "Very Hard" } : { practise: "Hard", combine: "Very Hard", stretch: "Very Hard", foreman: "Extremely Hard" })[role] || "";
  const puzzle = {
    size, start: startRow, goal: goalRow, walls: [...walls].map(key => [Math.floor(key / size), key % size]), targets, stock, solution, idealPartCount,
    partBudget: spec.budget ? idealPartCount + spares.length : null, difficulty, title, copy, note: notes.join(" "),
    pattern: patternName, base: baseName, role, workshop: w + 1, gearChallenge: hasGears,
    fixedParts: [...solution.filter(part => bolted.has(part.index)), ...junk], tunnels, gates, ...(magnetSite ? { magnets: [keyAt(magnetSite.m)] } : {})
  };
  if (fuses.length) Object.assign(puzzle, { splitterChallenge: true, signalGoals: bulbs, signalGoal: bulbs[0], signalStart: keyAt(marble[fuses[0].at]), signalDir: fuses[0].side,
    requiredSignalParts: [...new Set(required)], requiredSignalPart: required[0] || "", signalOrder: pattern.fuseFirst ? "fuseFirst" : "marbleFirst", branchChallengeType: patternName });
  return puzzle;
}
// Levels whose first design would repeat a puzzle from the 50 before it start from a later seed
// (found by tools/tinker-factory/qa/tinker_review.js, which checks the repeat rules for levels 1-1000).
var REPEAT_SEED_SHIFTS = {"10":80,"133":80,"216":80,"256":80,"300":80,"336":80,"394":80,"416":80,"537":80,"582":80,"616":80,"636":80,"682":80,"736":80,"796":80,"860":80,"877":80,"886":80,"906":80,"910":80,"956":80,"960":80};
function passesWinCheck(puzzle, index) {
  const keepIndex = levelIndex, keepPlacements = placements;
  try {
    puzzleUnderTest = puzzle; levelIndex = index;
    placements = Array(puzzle.size * puzzle.size).fill(null);
    for (const part of [...(puzzle.fixedParts || []), ...puzzle.solution]) placements[part.index] = { type: part.type, rotation: part.rotation };
    const fixedAt = new Set((puzzle.fixedParts || []).map(part => part.index));
    const enough = Object.entries(puzzle.solution.filter(p => !fixedAt.has(p.index)).reduce((n, p) => ({ ...n, [p.type]: (n[p.type] || 0) + 1 }), {})).every(([type, n]) => (puzzle.stock[type] || 0) >= n);
    const main = findPath();
    return enough && main.success && findSignalPaths(main.path).success;
  } finally { puzzleUnderTest = null; levelIndex = keepIndex; placements = keepPlacements; }
}
// A demo machine as a puzzle, run through findPath and findSignalPaths like a real Run.
function demoPuzzle(spec) {
  const fuses = !!(spec.bulbs || spec.magnets);
  return { size: spec.size, start: spec.start, goal: spec.goal, walls: spec.walls || [], targets: spec.targets || [], tunnels: spec.tunnels || [], gates: spec.gates || [], stock: {}, solution: [],
    fixedParts: [], magnets: spec.magnets || [], ...(fuses ? { splitterChallenge: true, signalGoals: spec.bulbs || [], signalGoal: (spec.bulbs || [])[0], signalOrder: spec.fuseFirst ? "fuseFirst" : "marbleFirst" } : {}) };
}
function demoRun(spec) {
  const keepIndex = levelIndex, keepPlacements = placements, keepPuzzle = puzzleUnderTest;
  try {
    puzzleUnderTest = demoPuzzle(spec);
    placements = Array(spec.size * spec.size).fill(null);
    for (const [index, type, rotation, fixed] of spec.parts) placements[index] = { type, rotation, ...(fixed ? { fixed: true } : {}) };
    const main = findPath(), signals = findSignalPaths(main.path);
    return { ok: main.success && signals.success, main: main.path, signals: signals.paths || [] };
  } finally { puzzleUnderTest = keepPuzzle; levelIndex = keepIndex; placements = keepPlacements; }
}
function tapsToBuild(puzzle) { const fixed = new Set((puzzle.fixedParts || []).map(p => p.index)), parts = (puzzle.solution || []).filter(p => !fixed.has(p.index)); return parts.length + parts.reduce((t, p) => t + (p.type === "belt" ? p.rotation % 2 : p.rotation % 4), 0); }
// How far a design is over its slot's limit within the workshop (0 = fits): the foreman's machine takes at most
// 1.3 times the taps of the workshop's combine puzzles, a breather at most 60% of the workshop's usual part count.
function overWorkshopLimit(puzzle, index) {
  const first = Math.floor(index / 10) * 10;
  if (puzzle.role === "foreman") {
    const combine = [3, 4, 5].map(k => tapsToBuild(puzzleAt(first + k)));
    return Math.max(0, tapsToBuild(puzzle) - 1.3 * combine.reduce((a, b) => a + b) / 3);
  }
  if (puzzle.role === "breather") {
    const parts = [0, 1, 2, 3, 4, 5, 7, 8, 9].map(k => first + k < LEVELS.length ? HINT_BLUEPRINTS[first + k].length : puzzleAt(first + k).idealPartCount);
    return Math.max(0, puzzle.idealPartCount - .6 * parts.reduce((a, b) => a + b) / parts.length);
  }
  return 0;
}
function generatedPuzzle(index) {
  const first = REPEAT_SEED_SHIFTS[index] || 0;
  let closest = null;
  for (let attempt = first; attempt < first + 80; attempt++) {
    const puzzle = designPuzzle(index, attempt);
    if (!puzzle || !passesWinCheck(puzzle, index)) continue;
    const over = overWorkshopLimit(puzzle, index);
    if (!over) return { ...puzzle, attempt };
    if (!closest || over < closest.over) closest = { ...puzzle, attempt, over };
  }
  if (closest) return closest;
  // A recipe that will not fit this slot's size gives way to a winding route of the same size (keeping a flip switch
  // or magnet if the recipe had one).
  const spec = slotSpec(index), recipe = workshopPatterns(spec.w)[spec.k].split("@")[0];
  for (const [n, pattern] of (recipe === "flipLoop" || recipe === "magnetPull" ? [recipe + "@longHaul", "longHaul"] : ["longHaul"]).entries()) for (let attempt = first; attempt < first + 40; attempt++) {
    const puzzle = designPuzzle(index, attempt, pattern);
    if (puzzle && passesWinCheck(puzzle, index)) return { ...puzzle, attempt: attempt + 1000 * (n + 1) };
  }
  return fallbackPuzzle(index);
}
// A plain straight run that always works, used only if every design attempt failed.
function fallbackPuzzle(index) {
  const size = slotSpec(index).size, row = index % size;
  const solution = Array.from({ length: size }, (_, col) => ({ index: row * size + col, type: "belt", rotation: 0 }));
  return { size, start: row, goal: row, walls: [], targets: [], stock: { belt: size + 1, ramp: 1, gear: 0, switch: 0, spring: 0 }, solution, idealPartCount: size, partBudget: null,
    difficulty: "", title: "A quick little machine", copy: "Carry the marble from the start to the bell.", note: "Rotate parts to match each turn.", pattern: "fallback", role: slotSpec(index).role, workshop: Math.floor(index / 10) + 1 };
}
const GENERATED_PUZZLE_CACHE = new Map();
function puzzleAt(index) {
  if (typeof daily !== "undefined" && daily && index === dailyLevel) {
    if (!GENERATED_PUZZLE_CACHE.has(index)) GENERATED_PUZZLE_CACHE.set(index, buildDailyTinker(index));
    return GENERATED_PUZZLE_CACHE.get(index);
  }
  if (LEVELS[index]) return LEVELS[index];
  if (!GENERATED_PUZZLE_CACHE.has(index)) GENERATED_PUZZLE_CACHE.set(index, generatedPuzzle(index));
  return GENERATED_PUZZLE_CACHE.get(index);
}
function buildDailyTinker(index) {
  const recipe = ["route", "springHop", "longHaul", "sideBranch", "fuseFirst", "tunnelShortcut", "fuseGate"][daily.tier];
  const seed = daily.seed("workbench");
  const shape = puzzle => JSON.stringify([puzzle.start, puzzle.goal,
    puzzle.walls.map(cell => cell.join()).sort(), puzzle.solution.map(part => [part.index, part.type, part.rotation]).sort()]);
  const campaignShape = shape(generatedPuzzle(index));
  for (const pattern of [recipe, "longHaul"]) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const puzzle = designPuzzle(index, attempt, pattern, seed);
      if (puzzle && passesWinCheck(puzzle, index) && shape(puzzle) !== campaignShape) return puzzle;
    }
  }
  throw new Error("Unable to certify the daily workbench");
}
function level() { return puzzleUnderTest || puzzleAt(levelIndex); }
function keyOf(row, col) { return row * (puzzleUnderTest?.size || gridSizeForLevel(levelIndex)) + col; }
// Juice (public/juice.js): a placed part lands with a squash and a few sparks. Tinker keeps its own sounds, so the
// shared win and miss cheers skip theirs.
if (window.NTJuice) window.NTJuice.autoSound = false;
function juicePlace(index) {
  const J = window.NTJuice, cell = document.querySelector('.cell[data-index="' + index + '"]');
  if (!J || !cell) return;
  J.press(cell); J.burst(cell, {count: 5, power: 150, size: 6, hue: 40}); J.glow(cell, {hue: 40, small: true});
}
function playTone(kind = "tap") {
  if (!soundEnabled || window.NTJuice?.sound.on()===false) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    const now = audioContext.currentTime;
    const tones = { tap: 440, place: 620, connect: 760, run: 360, hint: 520, win: 880, lift: 560, medal1: 660, medal2: 784, medal3: 988 };
    osc.type = kind === "win" || kind.startsWith("medal") ? "sine" : "triangle";
    osc.frequency.setValueAtTime(tones[kind] || 440, now);
    if (kind === "win") osc.frequency.exponentialRampToValueAtTime(1175, now + .16);
    if (kind === "lift") osc.frequency.exponentialRampToValueAtTime(300, now + .11);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(kind === "win" ? .08 : .035, now + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, now + (kind === "win" ? .28 : .11));
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(now); osc.stop(now + (kind === "win" ? .3 : .12));
  } catch {}
}
function usedCount(type) { return placements.filter(tile => tile?.type === type && !tile.fixed).length; }
function playerPartCount() { return placements.filter(tile => tile && !tile.fixed).length; }
// Bolted-down parts sit on the board from the start and can't be moved, turned or removed; tunnel mouths stay empty.
function syncFixedParts() {
  const current = level();
  for (const part of current.fixedParts || []) placements[part.index] = { type: part.type, rotation: part.rotation, fixed: true };
  for (const [a, b] of current.tunnels || []) { placements[a] = null; placements[b] = null; }
}
const TUNNEL_MARKS = ["●", "■", "▲", "◆"];
function tunnelAt(index) { return (level().tunnels || []).findIndex(pair => pair.includes(index)); }
function partAvailable(type, replacing = null) {
  const stock = (level().stock[type] || 0) + (purchasedByLevel[levelIndex] === type ? (purchasedQuantityByLevel[levelIndex] || 1) : 0);
  const returned = replacing?.type === type ? 1 : 0;
  return stock - usedCount(type) + returned > 0;
}
function setStatus(message, kind = "info") {
  statusNode.textContent = message;
  statusNode.dataset.kind = kind;
}
function portsFor(tile) {
  if (tile.type === "belt") return tile.rotation % 2 ? ["N", "S"] : ["E", "W"];
  if (tile.type === "ramp") return PARTS.ramp.ports.map(dir => rotate(dir, tile.rotation));
  if (tile.type === "switch") return PARTS.switch.ports.map(dir => rotate(dir, tile.rotation));
  if (tile.type === "flip" || tile.type === "magnet") return PARTS[tile.type].ports.map(dir => rotate(dir, tile.rotation % 4));
  return tile.type === "splitter" ? PARTS.splitter.ports.map(dir=>rotate(dir,tile.rotation)) : PARTS[tile.type].ports;
}
// The arm a flip switch's arrow points to first (before anything has rolled through it).
function flipStartArm(tile) { return rotate(tile.rotation >= 4 ? "S" : "N", tile.rotation % 4); }
function outputsFor(tile, travelDir, spinDirection = 0, flipArrow = null, magnetOn = null) {
  const entrySide = opposite(travelDir);
  if (tile.type === "magnet") {
    // Fuses stop at a magnet (magnetOn is null for them). The marble rolls straight along the track, or, once a fuse
    // has switched the magnet on, is pulled out toward the magnet.
    if (magnetOn == null) return [];
    const [trackA, trackB, pull] = portsFor(tile);
    return entrySide === trackA || entrySide === trackB ? [{ dir: magnetOn ? pull : opposite(entrySide), jump: 1 }] : [];
  }
  if (tile.type === "flip") {
    // Only the marble moves a flip switch (fuses stop there): in by the stem it leaves where the arrow points, in by an arm it leaves by the stem.
    if (!flipArrow) return [];
    const [stem, armA, armB] = portsFor(tile);
    return entrySide === stem ? [{ dir: flipArrow, jump: 1 }] : entrySide === armA || entrySide === armB ? [{ dir: stem, jump: 1 }] : [];
  }
  if (tile.type === "spring") {
    const ports = portsFor(tile);
    return ports.includes(entrySide) ? [{ dir: travelDir, jump: 2 }] : [];
  }
  if (tile.type === "bridge") return [{ dir: travelDir, jump: 1 }];
  if (tile.type === "splitter") { const ports=PARTS.splitter.ports.map(dir=>rotate(dir,tile.rotation)); return ports.includes(opposite(travelDir)) ? ports.filter(dir=>dir!==opposite(travelDir)).map(dir=>({dir,jump:1})) : []; }
  if (tile.type === "gear") {
    const spin = spinDirection || (tile.rotation % 2 === 0 ? 1 : -1);
    return [{ dir: rotate(travelDir, spin > 0 ? 1 : 3), jump: 1, spinDirection: spin }];
  }
  const ports = portsFor(tile);
  if (!ports.includes(entrySide)) return [];
  return ports.filter(side => side !== entrySide).map(dir => ({ dir, jump: 1 }));
}
// A marble or fuse moving into a tunnel mouth comes out of the partner mouth, still heading the same way.
// Tunnel mouths the route as built so far comes out of, with the way the marble leaves (a tunnel keeps its direction),
// so the far mouth can show a live arrow while the player builds.
function tunnelExits() {
  const current = level(), out = new Map();
  if (!current.tunnels?.length || running) return out;
  const size = current.size || gridSizeForLevel(levelIndex), path = findPath().path || [];
  const dirBetween = (a, b) => DIRS.find(dir => a.row + VECTORS[dir][0] === b.row && a.col + VECTORS[dir][1] === b.col);
  for (let i = 1; i + 1 < path.length; i++) if (path[i].tunnel && path[i + 1].tunnel) { const dir = dirBetween(path[i - 1], path[i]); if (dir) out.set(path[i + 1].row * size + path[i + 1].col, dir); }
  return out;
}
function throughTunnel(current, size, row, col, dir) {
  if (row < 0 || row >= size || col < 0 || col >= size || !current.tunnels?.length) return null;
  const key = row * size + col, pair = current.tunnels.find(([a, b]) => a === key || b === key);
  if (!pair) return null;
  const other = pair[0] === key ? pair[1] : pair[0], otherRow = Math.floor(other / size), otherCol = other % size;
  return { row: otherRow + VECTORS[dir][0], col: otherCol + VECTORS[dir][1], via: [{ row, col, missing: false, tunnel: true }, { row: otherRow, col: otherCol, missing: false, tunnel: true }] };
}
function findSignalPath(mainPath=[], targetGoal=null, usedSplitters=new Set()) {
 const current=level(); if(!current.splitterChallenge)return {success:true,path:[]};
 const size=current.size, goal=targetGoal==null?current.signalGoal:targetGoal;
 const dirBetween=(a,b)=>DIRS.find(dir=>a.row+VECTORS[dir][0]===b.row&&a.col+VECTORS[dir][1]===b.col);
 let best={success:false,path:[]};
 for(let i=0;i<mainPath.length;i++){
   const point=mainPath[i], tile=placements[keyOf(point.row,point.col)];
   if(!tile || tile.type!=="splitter") continue;
   const splitterIndex=keyOf(point.row,point.col);
   if(usedSplitters.has(splitterIndex))continue;
   const incoming=i===0?"E":dirBetween(mainPath[i-1],point);
   const mainOut=i<mainPath.length-1?dirBetween(point,mainPath[i+1]):"E";
   if(!incoming) continue;
   const spin=tile.type==="gear"?point.spinDirection||0:0;
   for(const out of outputsFor(tile,incoming,spin)){
     if(out.dir===mainOut) continue;
     const vec=VECTORS[out.dir]; let row=point.row+vec[0]*out.jump, col=point.col+vec[1]*out.jump, startPath=[];
     const firstTunnel=throughTunnel(current,size,row,col,out.dir);
     if(firstTunnel){row=firstTunnel.row;col=firstTunnel.col;startPath=firstTunnel.via.map(p=>({...p,signal:true}));}
     if(row<0||row>=size||col<0||col>=size||current.walls.some(w=>w[0]===row&&w[1]===col)) continue;
     const queue=[{row,col,dir:out.dir,path:startPath}], seen=new Set();
     for(let q=0;q<queue.length&&q<size*size*8;q++){
       const st=queue[q],idx=st.row*size+st.col,t=placements[idx],atBulb=idx===goal;
       const path=st.path.concat([{row:st.row,col:st.col,missing:!t&&!atBulb,signal:true}]);
       if(atBulb && gearPairIsValid(path,false) && signalRequiredPartValid(path,goal))return {success:true,path,splitterIndex};
       const sig=idx+","+st.dir;if(seen.has(sig))continue;seen.add(sig);
       if(!t){best={success:false,path,splitterIndex};continue;}
       for(const next of outputsFor(t,st.dir,0)){
         const v=VECTORS[next.dir]; let nr=st.row+v[0]*next.jump,nc=st.col+v[1]*next.jump,through=path;
         const tunnel=throughTunnel(current,size,nr,nc,next.dir);
         if(tunnel){nr=tunnel.row;nc=tunnel.col;through=path.concat(tunnel.via.map(p=>({...p,signal:true})));}
         if(nr<0||nr>=size||nc<0||nc>=size||current.walls.some(w=>w[0]===nr&&w[1]===nc))continue;
         if(!placements[nr*size+nc]){
           const terminal=nr*size+nc===goal;
           if(terminal){
             const completed=through.concat([{row:nr,col:nc,missing:false,signal:true}]);
             if(gearPairIsValid(completed,false)&&signalRequiredPartValid(completed,goal))return {success:true,path:completed,splitterIndex};
           }
           best={success:false,path:through.concat([{row:nr,col:nc,missing:true,signal:true}]),splitterIndex};
           continue;
         }
         queue.push({row:nr,col:nc,dir:next.dir,path:through});
       }
     }
   }
 }
 return best;
}
function findSignalPaths(mainPath=[]) {
 const current=level();
 if(!current.splitterChallenge)return {success:!(current.gates||[]).some(gate=>gate.by==="fuse"),paths:[]};
 // Bulbs, then each switched-on magnet: every one needs its own splitter's fuse.
 const bulbs=(Array.isArray(current.signalGoals)?current.signalGoals:[current.signalGoal]).filter(goal=>goal!=null);
 const goals=[...bulbs,...(mainPath.litMagnets||[])];
 if(!goals.length)return {success:!(current.gates||[]).some(gate=>gate.by==="fuse"),paths:[]};
 // Each bulb needs its own splitter. Try the bulbs in every order (at most 3 bulbs, so 6 orders) so a splitter whose fuse
 // could reach two bulbs doesn't take the one that only another splitter can reach.
 const orders=(list=>{const out=[];const walk=(rest,acc)=>{if(!rest.length){out.push(acc);return;}rest.forEach((g,i)=>walk([...rest.slice(0,i),...rest.slice(i+1)],[...acc,g]));};walk(list,[]);return out;})(goals.map((g,i)=>i));
 let paths=null;
 for(const order of orders){
   const usedSplitters=new Set(),found=[];
   for(const i of order){const f=findSignalPath(mainPath,goals[i],usedSplitters);if(f.success&&f.splitterIndex!=null)usedSplitters.add(f.splitterIndex);found[i]=f;}
   if(!paths||found.every(f=>f.success))paths=found;
   if(found.every(f=>f.success))break;
 }
 // A fuse-button gate opens only if a fuse crosses its button, launched from a splitter the marble reaches before the gate.
 const size=current.size, at=point=>point.row*size+point.col;
 const gateShut=(current.gates||[]).some(gate=>gate.by==="fuse"&&!paths.some(result=>result.success&&result.path.some(point=>at(point)===gate.button)
   &&mainPath.findIndex(point=>at(point)===result.splitterIndex)>=0&&mainPath.findIndex(point=>at(point)===result.splitterIndex)<mainPath.findIndex(point=>at(point)===gate.gate)));
 paths.forEach((result,i)=>{ if(i>=bulbs.length) result.magnet=true; });
 return {success:(paths.length>0||!bulbs.length)&&paths.every(result=>result.success)&&!gateShut,paths,gateShut};
}
function gearPairIsValid(path, requireChallengePair=true) {
 const count=path.reduce((n,point)=>n+(placements[keyOf(point.row,point.col)]?.type==="gear"?1:0),0);
 return requireChallengePair && level().gearChallenge ? count>=2 && count%2===0 : count===0 || (count>=2 && count%2===0);
}
// A fuse lights its bulb whenever it reaches it, whatever parts carry it there. (Levels used to also demand a switch,
// ramp or spring on each fuse; that rejected routes that physically work, so it is no longer checked.)
function signalRequiredPartValid() { return true; }
// The marble's route. A magnet is on when a fuse reaches it from a splitter the marble passes before the magnet; switching
// one on can change the marble's route, so this repeats until the magnets that are on stop changing.
function findPath() {
  const magnets = placements.map((tile, i) => tile?.type === "magnet" ? i : -1).filter(i => i >= 0);
  let lit = new Set(), result = routeSearch(lit);
  for (let round = 0; magnets.length && round < 4; round++) {
    const next = magnetsSwitchedOn(lit, magnets);
    if (next.size === lit.size && [...next].every(i => lit.has(i))) break;
    lit = next; result = routeSearch(lit);
  }
  result.path.litMagnets = lit; result.litMagnets = lit;
  return result;
}
// Magnets a fuse reaches, from a splitter on the marble's way to that magnet (with the magnets already on, on).
function magnetsSwitchedOn(lit, magnets) {
  const on = new Set();
  for (const magnet of magnets) {
    const toMagnet = routeSearch(lit, magnet);
    if (toMagnet.success && findSignalPath(toMagnet.path, magnet).success) on.add(magnet);
  }
  return on;
}
// stopAt: a square to reach instead of the bell (for magnets).
function routeSearch(lit, stopAt = null) {
  const current = level();
  const size = current.size || gridSizeForLevel(levelIndex);
  // Each flip switch is one bit of state: 0 while its arrow is on its starting arm, 1 once it has flipped.
  const flipBit = new Map(placements.map((tile, i) => tile?.type === "flip" ? i : -1).filter(i => i >= 0).slice(0, 8).map((cell, bit) => [cell, bit]));
  const queue = [{ row: current.start, col: 0, dir: "E", gearSpin: 0, flips: 0, path: [] }];
  const seen = new Set();
  // Where a failed run shows the marble stopping: the furthest it actually rolled (the longest route), and of equal
  // routes the one nearest the bell. (Nearest-the-bell alone marked an early corner on routes that wind away first.)
  let best = { path: [], score: Infinity };
  const further = (path, score) => path.length > best.path.length || (path.length === best.path.length && score < best.score);
  const searchLimit = size * size * 12 * (1 << (current.targets?.length || 0)) * (1 << flipBit.size);
  for (let q = 0; q < queue.length && q < searchLimit; q++) {
    const state = queue[q];
    const index = keyOf(state.row, state.col);
    const tile = placements[index];
    const spin = tile?.type === "gear"
      ? (state.gearSpin ? -state.gearSpin : (tile.rotation % 2 === 0 ? 1 : -1))
      : state.gearSpin;
    const bit = flipBit.get(index), flipped = bit != null && (state.flips >> bit) & 1;
    const flipArrow = bit == null ? null : flipped ? (() => { const [, armA, armB] = portsFor(tile), start = flipStartArm(tile); return start === armA ? armB : armA; })() : flipStartArm(tile);
    const flips = bit == null ? state.flips : state.flips ^ (1 << bit);
    const path = state.path.concat([{ row: state.row, col: state.col, missing: !tile, spinDirection: tile?.type === "gear" ? spin : 0, ...(flipArrow ? { flipArrow } : {}) }]);
    if (index === stopAt) return { success: true, path };
    const stateScore = Math.abs(state.row - current.goal) + Math.max(0, size - 1 - state.col);
    if (further(path, stateScore)) best = { path, score: stateScore };
    const checkpointMask = (current.targets || []).reduce((mask, target, i) =>
      path.some(point => point.row * size + point.col === target) ? mask | (1 << i) : mask, 0);
    const buttonMask = (current.gates || []).reduce((mask, gate, i) => path.some(point => point.row * size + point.col === gate.button) ? mask | (1 << i) : mask, 0);
    const signature = state.row + "," + state.col + "," + state.dir + "," + state.gearSpin + "," + checkpointMask + "," + buttonMask + "," + state.flips;
    if (seen.has(signature)) continue;
    seen.add(signature);
    if (!tile) {
      const score = Math.abs(state.row - current.goal) + (size - 1 - state.col);
      if (further(path, score)) best = { path, score };
      continue;
    }
    for (const output of outputsFor(tile, state.dir, spin, flipArrow, tile.type === "magnet" ? lit.has(index) : null)) {
      const vector = VECTORS[output.dir];
      let row = state.row + vector[0] * output.jump;
      let col = state.col + vector[1] * output.jump;
      let routed = path;
      const tunnel = throughTunnel(current, size, row, col, output.dir);
      if (tunnel) { row = tunnel.row; col = tunnel.col; routed = path.concat(tunnel.via); }
      if (output.dir === "E" && row === current.goal && col >= size) {
        const reached = new Set(routed.map(point => point.row * size + point.col));
        if ((current.targets || []).every(target => reached.has(target)) && gearPairIsValid(routed)) return { success: true, path: routed };
      }
      if (row < 0 || row >= size || col < 0 || col >= size) continue;
      if ((output.jump === 1 || tunnel) && current.walls.some(wall => wall[0] === row && wall[1] === col)) continue;
      const nextIndex = keyOf(row, col);
      // A gate stays shut until the marble has rolled over its button (a fuse-button gate is checked with the fuses).
      const closedGate = (current.gates || []).find(gate => gate.gate === nextIndex && gate.by === "marble" && !routed.some(point => point.row * size + point.col === gate.button));
      if (closedGate) continue;
      if (!placements[nextIndex]) {
        const partial = routed.concat([{ row, col, missing: true, spinDirection: 0 }]);
        const score = Math.abs(row - current.goal) + Math.max(0, size - 1 - col);
        if (further(partial, score)) best = { path: partial, score };
        continue;
      }
      queue.push({ row, col, dir: output.dir, gearSpin: spin, flips, path: routed });
    }
  }
  return { success: false, path: best.path };
}
function iconFor(tile) {
  const turn = tile.type === "gear" ? (tile.rotation + 3) % 4 : tile.type === "spring" ? 0 : tile.rotation % 4;
  return '<span class="part-orientation" style="transform:rotate(' + (turn * 90) + 'deg)' + (tile.type === "flip" && tile.rotation >= 4 ? ' scaleY(-1)' : '') + '" aria-hidden="true">' + PARTS[tile.type].symbol + '</span>';
}
function render() {
  syncFixedParts();
  document.getElementById("workshop-line").textContent = workshopLabel(levelIndex);
  document.getElementById("home-workshops-button").hidden = !hasSavedGame;
  app.classList.toggle("remove-mode-active",removeMode);
  app.classList.toggle("is-early-level", levelIndex < 3);
  if (app.dataset.missionLevel !== String(levelIndex)) { app.dataset.missionLevel = String(levelIndex); document.querySelector("#game-screen .mission").classList.remove("is-expanded"); }
  if (lastRemoved && lastRemoved.level !== levelIndex) hideUndo();
  document.getElementById("resume-game-button").disabled = !hasSavedGame;
  document.getElementById("hint-button").disabled = running;
  document.getElementById("hint-button").textContent = hintCredits ? "Use hint · " + hintCredits : "Hint · " + HINT_BISCUITS + " biscuits";
  document.getElementById("hint-count").textContent = String(hintCredits);
  document.getElementById("bolt-count").textContent = String(bisc());
  document.getElementById("header-bolt-count").textContent = String(bisc());
  document.getElementById("store-button-balance").textContent = bisc() + " biscuits";
  document.getElementById("store-button").disabled = running || solved.includes(levelIndex);
  renderPartsStore();
  document.getElementById("help-button").disabled = running;
  document.getElementById("parts-guide-tutorial").disabled = running;
  const current = level();
  const partCount = playerPartCount();
  const budgetReached = current.partBudget != null && partCount >= current.partBudget;
  const budgetNote = document.getElementById("parts-budget-note");
  budgetNote.textContent = current.partBudget == null
    ? "Select a part, then tap a square. Tap a placed part to rotate."
    : "Precision build · " + partCount + " / " + current.partBudget + " parts used" + (current.targets?.length ? " · hit every ★" : "");
  document.getElementById("level-number").textContent = String(levelIndex + 1).padStart(2, "0");
  document.getElementById("mission-level").textContent = String(levelIndex + 1).padStart(2, "0");
  statusNode.dataset.budget = current.partBudget == null ? "" : partCount + "/" + current.partBudget + " parts";
  document.getElementById("mission-title").textContent = current.title;
  document.getElementById("mission-copy").textContent = current.copy;
  const badgeGoal = document.getElementById("badge-goal"), badgeHere = badgeFor(levelIndex);
  badgeGoal.hidden = !badgeHere;
  if (badgeHere) badgeGoal.textContent = (badgesByLevel[levelIndex] ? "🏅 Badge earned: " : "Optional badge · ") + BADGES[badgeHere].name + (badgesByLevel[levelIndex] ? "" : ": " + BADGES[badgeHere].goal + ".");
  document.getElementById("hint").textContent = current.note;
  const difficultyTag = document.getElementById("difficulty-tag");
  difficultyTag.textContent = current.difficulty || "";
  difficultyTag.dataset.level = current.difficulty || "";
  difficultyTag.hidden = !current.difficulty;
  const size = current.size || gridSizeForLevel(levelIndex);
  document.getElementById("board-size").textContent = size + " × " + size + " grid";
  board.replaceChildren();
  board.style.setProperty("--board-min", (size * 46 + 44) + "px");
  const railWidth = window.matchMedia("(max-width: 540px)").matches ? 18 : 26;
  const header = document.createElement("div");
  header.className = "board-head";
  header.append(document.createElement("span"));
  header.style.gridTemplateColumns = `${railWidth}px repeat(${size}, minmax(0, 1fr)) ${railWidth}px`;
  for (let col = 0; col < size; col++) {
    const label = document.createElement("span");
    label.className = "column-label";
    label.textContent = String(col + 1);
    header.append(label);
  }
  header.append(document.createElement("span"));
  board.append(header);

  const exits = tunnelExits();
  for (let row = 0; row < size; row++) {
    const rowNode = document.createElement("div");
    rowNode.className = "board-row";
    rowNode.style.gridTemplateColumns = `${railWidth}px repeat(${size}, minmax(0, 1fr)) ${railWidth}px`;
    const source = document.createElement("span");
    source.className = row === current.start ? "gate entry" : "gate";
    source.textContent = row === current.start ? "▶" : "";
    if (row === current.start) { source.id = "marble-entry"; source.setAttribute("aria-label", "Marble start, entering from the left"); }
    rowNode.append(source);
    for (let col = 0; col < size; col++) {
      const index = keyOf(row, col);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell";
      cell.dataset.index = String(index);
      const wall = current.walls.some(item => item[0] === row && item[1] === col);
      const tile = placements[index];
      if (tile) { cell.dataset.type = tile.type; if (tile.type === "gear") cell.dataset.spinDirection = tile.rotation % 2 ? "ccw" : "cw"; }
      if (hintCue?.index === index) cell.classList.add("hint-target");
      if (removeMode && tile && !tile.fixed) cell.classList.add("remove-target");
      const tunnelNumber = (current.tunnels || []).findIndex(pair => pair.includes(index));
      if (tunnelNumber >= 0) {
        const pair = current.tunnels[tunnelNumber], other = pair[0] === index ? pair[1] : pair[0];
        cell.classList.add("tunnel-cell");
        cell.dataset.tunnel = String(tunnelNumber);
        cell.innerHTML = '<span class="tunnel-mouth" aria-hidden="true">' + TUNNEL_MARKS[tunnelNumber] + '</span>';
        cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", tunnel " + TUNNEL_MARKS[tunnelNumber] + ", comes out at row " + (Math.floor(other / size) + 1) + ", column " + (other % size + 1));
        const outDir = exits.get(index);
        if (outDir) { // the marble pops out here still rolling the way it went in
          cell.classList.add("tunnel-out"); cell.dataset.out = outDir;
          cell.insertAdjacentHTML("beforeend", '<span class="tunnel-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="ta-edge" d="M3 12h14M11 5.5l6.5 6.5-6.5 6.5"/><path d="M3 12h14M11 5.5l6.5 6.5-6.5 6.5"/></svg></span>');
          cell.setAttribute("aria-label", cell.getAttribute("aria-label") + ". Your marble comes out here heading " + ({ N: "up", E: "right", S: "down", W: "left" })[outDir]);
        }
      } else if (wall) {
        cell.classList.add("wall");
        cell.innerHTML = '<svg class="broken-circuit" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 14h9l5 5m12 0 6-5h2M8 34h7l5-5m12 0 7 5h3M24 7v8m0 18v8"/><circle cx="8" cy="14" r="2"/><circle cx="42" cy="14" r="2"/><circle cx="8" cy="34" r="2"/><circle cx="42" cy="34" r="2"/><path class="circuit-break" d="m20 21 3 3-2 3 4 3 3-4-2-3 3-3"/></svg>';
        cell.disabled = true;
        cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", blocked gap");
      } else if (tile?.fixed) {
        cell.classList.add("is-bolted");
        cell.innerHTML = iconFor(tile) + '<span class="bolt-badge" aria-hidden="true">🔩</span>';
        cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", " + PARTS[tile.type].name + (tile.type === "flip" ? ", arrow points " + ({ N: "up", E: "right", S: "down", W: "left" })[flipStartArm(tile)] : tile.type === "magnet" ? ", pulls " + ({ N: "up", E: "right", S: "down", W: "left" })[portsFor(tile)[2]] + " when a fuse switches it on" : "") + ", bolted down");
      } else if (tile) {
        cell.innerHTML = iconFor(tile);
        cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", " + PARTS[tile.type].name + (removeMode ? ". Activate to return it to the tray." : ". Activate to rotate clockwise. Hold, or press Delete, to remove."));
      } else {
        cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", empty");
      }
      if (row === current.start && col === 0) { cell.classList.add("entry-cell"); cell.id = "marble-start-cell"; }
      if (row === current.goal && col === size - 1) { cell.classList.add("exit-cell"); cell.setAttribute("aria-label", (cell.getAttribute("aria-label") || "") + ", bell goal"); }
      const bulbGoals=current.signalGoals||[current.signalGoal]; const bulbNumber=bulbGoals.indexOf(index); if (current.splitterChallenge && bulbNumber>=0) { cell.classList.add("bulb-cell"); cell.setAttribute("aria-label",(cell.getAttribute("aria-label")||"")+", signal bulb target"+(bulbGoals.length>1?" "+(bulbNumber+1)+" of "+bulbGoals.length:"")); const bulb=document.createElement("span"); bulb.className="signal-bulb-marker"; bulb.textContent="💡"; bulb.setAttribute("aria-hidden","true"); cell.append(bulb); }
      const gateHere = (current.gates || []).find(gate => gate.gate === index), buttonHere = (current.gates || []).find(gate => gate.button === index);
      if (gateHere) {
        const g = gateHere.button;
        cell.classList.add("gate-cell");
        cell.insertAdjacentHTML("beforeend", '<span class="gate-badge" aria-hidden="true">🚧</span>');
        cell.setAttribute("aria-label", (cell.getAttribute("aria-label") || "") + ", gate, opens when the " + (gateHere.by === "fuse" ? "fuse" : "marble") + " crosses the button at row " + (Math.floor(g / size) + 1) + ", column " + (g % size + 1));
      }
      if (buttonHere) {
        cell.classList.add("button-cell");
        cell.insertAdjacentHTML("beforeend", '<span class="button-badge" aria-hidden="true"></span>');
        cell.setAttribute("aria-label", (cell.getAttribute("aria-label") || "") + ", gate button");
      }
      const checkpointIndex = (current.targets || []).indexOf(index);
      if (checkpointIndex >= 0) {
        cell.classList.add("checkpoint-cell");
        cell.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", checkpoint " + (checkpointIndex + 1) + (tile ? ", " + PARTS[tile.type].name : ", empty"));
      }
      if (visualChange?.index === index && visualChange.kind === "vacate") cell.insertAdjacentHTML("beforeend", '<span class="vacate-puff" aria-hidden="true"><i></i><i></i><i></i><i></i></span>');
      else if (visualChange?.index === index) cell.classList.add(visualChange.kind === "turn" ? "tile-turn" : "tile-enter");
      rowNode.append(cell);
    }
    const exit = document.createElement("span");
    exit.className = "gate exit";
    exit.textContent = row === current.goal ? "🔔" : "";
    if (row === current.goal) { exit.id = "bell-goal"; exit.setAttribute("aria-label", "Bell exit row"); }
    rowNode.append(exit);
    board.append(rowNode);
  }

  for (let index = 0; index < placements.length; index++) {
    const tile = placements[index];
    if (!tile) continue;
    const row = Math.floor(index / size), col = index % size;
    for (const dir of ["E", "S"]) {
      const nextRow = row + VECTORS[dir][0], nextCol = col + VECTORS[dir][1];
      if (nextRow >= size || nextCol >= size) continue;
      const neighborIndex = keyOf(nextRow, nextCol), neighbor = placements[neighborIndex];
      if (!neighbor || !portsFor(tile).includes(dir) || !portsFor(neighbor).includes(opposite(dir))) continue;
      const link = document.createElement("span");
      link.className = "tile-connector " + (dir === "E" ? "east" : "south");
      link.setAttribute("aria-hidden", "true");
      board.querySelector('.cell[data-index="' + index + '"]').append(link);
    }
  }
  visualChange = null;
  partsNode.replaceChildren();
  Object.entries(PARTS).forEach(([id, part]) => { if(id==="flip" || id==="magnet" || (id==="splitter" && levelIndex<20) || (id==="bridge" && levelIndex<80 && !(current.stock.bridge>0))) return;
    const button = document.createElement("button");
    const count = (current.stock[id] || 0) + (purchasedByLevel[levelIndex] === id ? (purchasedQuantityByLevel[levelIndex] || 1) : 0);
    const available = count - usedCount(id);
    button.type = "button";
    button.className = "part";
    button.dataset.part = id;
    if (hintCue?.type === id && hintCue.index == null) button.classList.add("hint-target");
    button.disabled = available <= 0 || running || budgetReached;
    button.setAttribute("aria-pressed", String(selectedPart === id));
    button.setAttribute("aria-label", part.name + " " + Math.max(0, available) + " available");
    button.innerHTML = part.symbol + '<span>' + part.name + '</span> <span class="part-count">' + Math.max(0, available) + '</span>';
    partsNode.append(button);
  });

  const progress = document.getElementById("progress");
  progress.replaceChildren();
  const medalTotal = Object.values(bestMedalsByLevel).reduce((total, count) => total + count, 0);
  progress.textContent = solved.length + (solved.length === 1 ? " puzzle solved" : " puzzles solved") + (medalTotal ? " · " + medalTotal + " workshop medals" : "");
  progress.setAttribute("aria-label", progress.textContent);
  nextButton.hidden = !solved.includes(levelIndex);
  runButton.disabled = running;
  resetButton.disabled = running;
  removeButton.disabled = running;
  nextButton.disabled = running;
  removeButton.setAttribute("aria-pressed", String(removeMode));
  removeButton.classList.toggle("remove-active",removeMode);
  document.getElementById("remove-button-label").textContent = removeMode ? "Done" : "Remove";
  removeButton.setAttribute("aria-label", removeMode ? "Done removing parts" : "Remove parts");
  fitBoard();
  document.getElementById("selection-help").textContent = removeMode ? "Tap any part marked ✕ to send it back to the tray. Tap Done when you're finished." :
    selectedPart ? PARTS[selectedPart].name + " selected. Tap empty squares to place more; tap placed parts to rotate; tap this part again to stop." : "Tap a part to place it. Tap a placed part to rotate; hold it to remove.";
}
function clearTrace() {
  board.querySelectorAll(".cell").forEach(cell => { cell.classList.remove("is-lit", "is-missing", "failure-stop", "signal-lit", "bulb-lit"); cell.querySelector(".failure-stop-mark")?.remove(); });
}
board.addEventListener("click", event => {
  const cell = event.target.closest(".cell");
  if (!cell || cell.disabled || running) return;
  if (Date.now() < suppressClickUntil) return;
  stopFirstPuzzleDemo();
  const index = Number(cell.dataset.index);
  const existing = placements[index];
  const tunnel = tunnelAt(index);
  if (tunnel >= 0) { setStatus("That's a tunnel mouth. A marble rolling in pops out of the matching " + TUNNEL_MARKS[tunnel] + " tunnel. Tunnels can't hold parts."); return; }
  if (existing?.fixed) { setStatus(existing.type === "magnet" ? "The magnet is bolted down. A fuse switches it on, and then it pulls the marble toward it." : existing.type === "flip" ? "The flip switch is bolted down. The marble goes where its arrow points, then the arrow flips." : "This " + PARTS[existing.type].name.toLowerCase() + " is bolted down. Build around it."); return; }
  if (removeMode) {
    if (existing) { removePart(index); return; }
    removeMode = false;
    render();
    setStatus("Done removing. " + (selectedPart ? "" : "Choose a part from the tray to keep building."));
    return;
  }
  if (existing?.type === "spring") {
    // Springs only ever jump left or right, so turning one would only change its picture.
    hintCue = null;
    visualChange = { index, kind: "turn" };
    playTone("tap");
    render();
    setStatus("Springs always jump left or right, so they don't turn. Point the route at it from the side.");
    return;
  }
  if (existing) {
    existing.rotation = (existing.rotation + 1) % 4;
    hintCue = null;
    visualChange = { index, kind: "turn" };
    playTone("tap");
    clearTrace();
    saveGame();
    render();
    setStatus(PARTS[existing.type].name + " rotated. " + (selectedPart ? PARTS[selectedPart].name + " remains selected for placement." : "Run the machine when ready."));
    return;
  }
  if (selectedPart) {
    if (level().partBudget != null && playerPartCount() >= level().partBudget) {
      setStatus("This precision build has reached its part limit. Remove a part before placing another.", "error");
      return;
    }
    if (!partAvailable(selectedPart, null)) {
      setStatus("You have used every " + PARTS[selectedPart].name.toLowerCase() + ". Remove one from the board first.", "error");
      return;
    }
    const placingType = selectedPart;
    // A part placed on the hinted square goes in turned the way the hint's step needs.
    const hinted = hintCue?.index === index && hintCue.type === placingType;
    placements[index] = { type: placingType, rotation: hinted ? hintCue.rotation || 0 : 0 };
    const remaining = (level().stock[placingType] || 0) - usedCount(placingType);
    if (remaining <= 0) selectedPart = "";
    hintCue = null;
    visualChange = { index, kind: "place" };
    playTone("place");
    clearTrace();
    saveGame();
    render();
    juicePlace(index);
    setStatus(hinted ? PARTS[placingType].name + " placed and turned to match the hint. Run the machine, or keep building." : remaining > 0
      ? PARTS[placingType].name + " placed. Tap another square to place more, or choose another part."
      : "Placed the last " + PARTS[placingType].name.toLowerCase() + ". Choose another part.");
  } else {
    setStatus("Choose a part from the tray first.");
  }
});
partsNode.addEventListener("click", event => {
  const button = event.target.closest(".part");
  if (!button || button.disabled || running) return;
  stopFirstPuzzleDemo();
  selectedPart = selectedPart === button.dataset.part ? "" : button.dataset.part;
  removeMode = false;
  render();
});
removeButton.addEventListener("click", () => {
  if (running) return;
  if (!removeMode && playerPartCount() === 0) {
    setStatus("Nothing to remove yet. Place a part first; later you can hold any part to take it off.");
    return;
  }
  removeMode = !removeMode;
  selectedPart = "";
  render();
  setStatus(removeMode ? "Tap any part marked ✕ to send it back to the tray." : "Done removing.");
});
// Removing a part is instant: the bench updates at once while the part arcs back to its tray slot, so taps never wait on the animation.
function motionReduced() {
  const pref = document.documentElement.dataset.portfolioMotion;
  return pref === "reduce" || (pref !== "full" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function removePart(index) {
  const tile = placements[index];
  if (!tile || tile.fixed || running) return false;
  const from = board.querySelector('.cell[data-index="' + index + '"]')?.getBoundingClientRect();
  placements[index] = null;
  hintCue = null;
  visualChange = { index, kind: "vacate" };
  lastRemoved = { index, level: levelIndex, tile: { type: tile.type, rotation: tile.rotation } };
  if (removeMode && playerPartCount() === 0) removeMode = false;
  playTone("lift");
  try { navigator.vibrate?.(12); } catch {}
  clearTrace();
  saveGame();
  render();
  flyPartToTray(tile, from);
  showUndo(PARTS[tile.type].name + " back in the tray");
  setStatus(PARTS[tile.type].name + " back in the tray." + (removeMode ? " Tap another ✕ part, or Done." : ""));
  return true;
}
function flyPartToTray(tile, from) {
  const slot = partsNode.querySelector('.part[data-part="' + tile.type + '"]');
  const catchIt = () => { if (!slot?.isConnected) return; slot.classList.remove("part-catch"); void slot.offsetWidth; slot.classList.add("part-catch"); };
  if (!from || !slot || motionReduced() || !Element.prototype.animate) { catchIt(); return; }
  const icon = slot.querySelector(".part-icon") || slot;
  const to = icon.getBoundingClientRect();
  const ghost = document.createElement("span");
  ghost.className = "part-ghost";
  ghost.setAttribute("aria-hidden", "true");
  ghost.innerHTML = iconFor(tile);
  Object.assign(ghost.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
  app.append(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const endScale = Math.max(.3, Math.min(1, (to.width * 1.5) / from.width));
  const arc = Math.min(110, 40 + Math.hypot(dx, dy) * .22);
  // Lift and wobble, then a parabola down into the tray slot.
  const frames = [{ transform: "translate(0,0) scale(1) rotate(0deg)", offset: 0 }, { transform: "translate(0,-12px) scale(1.16) rotate(-7deg)", offset: .2 }];
  for (let step = 1; step <= 8; step++) {
    const t = step / 8, lift = 12 * (1 - t);
    const x = dx * t, y = dy * t - arc * 4 * t * (1 - t) - lift, scale = 1.16 + (endScale - 1.16) * t;
    frames.push({ transform: `translate(${x}px,${y}px) scale(${scale}) rotate(${(-7 + 16 * Math.sin(Math.PI * t)).toFixed(1)}deg)`, opacity: t > .85 ? .85 : 1, offset: .2 + .8 * t });
  }
  frames[frames.length - 1].transform = `translate(${dx}px,${dy}px) scale(${endScale}) rotate(0deg)`;
  const flight = ghost.animate(frames, { duration: 560, easing: "cubic-bezier(.4,.05,.45,1)", fill: "forwards" });
  const land = () => { ghost.remove(); catchIt(); };
  flight.onfinish = land;
  flight.oncancel = land;
}
function showUndo(message) {
  document.getElementById("undo-copy").textContent = message;
  undoToast.hidden = false;
  undoToast.style.animation = "none"; void undoToast.offsetWidth; undoToast.style.animation = "";
  window.clearTimeout(undoTimer);
  undoTimer = window.setTimeout(hideUndo, 4500);
}
function hideUndo() {
  window.clearTimeout(undoTimer);
  undoToast.hidden = true;
  lastRemoved = null;
}
document.getElementById("undo-button").addEventListener("click", () => {
  const undo = lastRemoved;
  hideUndo();
  if (!undo || running || undo.level !== levelIndex || placements[undo.index]) return;
  const current = level();
  if ((current.partBudget != null && playerPartCount() >= current.partBudget) || !partAvailable(undo.tile.type, null)) {
    setStatus("No spare " + PARTS[undo.tile.type].name.toLowerCase() + " to put back.", "error");
    return;
  }
  placements[undo.index] = { type: undo.tile.type, rotation: undo.tile.rotation };
  visualChange = { index: undo.index, kind: "place" };
  playTone("place");
  clearTrace();
  saveGame();
  render();
  setStatus(PARTS[undo.tile.type].name + " put back where it was.");
});
// Hold a placed part to remove it, without switching modes. Right-click and Delete do the same.
function cancelPress() {
  window.clearTimeout(pressTimer);
  pressCell?.classList.remove("press-arming");
  pressCell?.querySelector(".press-ring")?.remove();
  pressCell = null; pressStart = null;
}
board.addEventListener("pointerdown", event => {
  cancelPress();
  if (removeMode || running || (event.pointerType === "mouse" && event.button !== 0)) return;
  const cell = event.target.closest(".cell");
  const tile = cell && placements[Number(cell.dataset.index)];
  if (!tile || tile.fixed) return;
  pressCell = cell; pressStart = { x: event.clientX, y: event.clientY };
  pressTimer = window.setTimeout(() => {
    const index = Number(cell.dataset.index);
    cancelPress();
    suppressClickUntil = Date.now() + 700;
    removePart(index);
  }, HOLD_TO_REMOVE_MS);
  // Show the ring only once it's clearly a hold, so ordinary taps stay quiet.
  window.setTimeout(() => {
    if (pressCell !== cell) return;
    cell.classList.add("press-arming");
    const ring = document.createElement("span");
    ring.className = "press-ring"; ring.setAttribute("aria-hidden", "true");
    ring.style.setProperty("--hold", (HOLD_TO_REMOVE_MS - 120) + "ms");
    cell.append(ring);
  }, 120);
});
board.addEventListener("pointermove", event => {
  if (pressStart && Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > 10) cancelPress();
});
["pointerup", "pointercancel", "pointerleave"].forEach(type => board.addEventListener(type, cancelPress));
board.addEventListener("contextmenu", event => {
  const cell = event.target.closest(".cell");
  if (!cell) return;
  event.preventDefault();
  const tile = placements[Number(cell.dataset.index)];
  if (Date.now() < suppressClickUntil || !tile || tile.fixed) { cancelPress(); return; }
  cancelPress();
  suppressClickUntil = Date.now() + 700;
  removePart(Number(cell.dataset.index));
});
board.addEventListener("keydown", event => {
  if (event.key !== "Delete" && event.key !== "Backspace") return;
  const cell = event.target.closest(".cell");
  if (!cell) return;
  event.preventDefault();
  const index = Number(cell.dataset.index);
  if (removePart(index)) board.querySelector('.cell[data-index="' + index + '"]')?.focus();
});
// Phones: keep the docked tray's height in a CSS variable so the board can size to what's left, and open each puzzle with the board in view.
function stickyHeaderHeight() {
  const shell = document.querySelector(".portfolio-shell");
  if (!shell) return 0;
  const position = getComputedStyle(shell).position;
  return position === "sticky" || position === "fixed" ? shell.offsetHeight : 0;
}
// On phones the mission copy is clamped; tapping the card shows all of it.
document.querySelector("#game-screen .mission").addEventListener("click", event => {
  if (!phoneLayout.matches) return;
  const mission = event.currentTarget;
  mission.classList.toggle("is-expanded");
  fitBoard();
});
function syncDockHeight() {
  const dock = document.getElementById("play-dock");
  if (dock.offsetHeight) document.documentElement.style.setProperty("--tinker-dock-h", dock.offsetHeight + "px");
  fitBoard();
}
// The board takes whatever height is left between the sticky site header, the mission card and the dock, but never shrinks squares below a comfortable tap size.
function fitBoard() {
  if (!phoneLayout.matches) { board.style.removeProperty("--board-fit"); return; }
  const dock = document.getElementById("play-dock"), workbench = board.closest(".workbench");
  if (!dock.offsetHeight || !workbench?.offsetHeight) return;
  const chrome = workbench.offsetHeight - board.offsetHeight;
  const room = window.innerHeight - dock.offsetHeight - stickyHeaderHeight() - chrome - 14;
  board.style.setProperty("--board-fit", Math.max(0, Math.round(room + 16)) + "px");
}
if (window.ResizeObserver) new ResizeObserver(syncDockHeight).observe(document.getElementById("play-dock"));
window.addEventListener("resize", syncDockHeight);
function bringBoardIntoView() {
  if (!phoneLayout.matches) return;
  syncDockHeight();
  const top = document.querySelector("#game-screen .workbench").getBoundingClientRect().top + window.scrollY - stickyHeaderHeight() - 6;
  window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
}
function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function playBoardIntro() {
  if (introCueLevel === levelIndex) return;
  introCueLevel = levelIndex;
  const entry = document.getElementById("marble-entry");
  const start = document.getElementById("marble-start-cell");
  const bell = document.getElementById("bell-goal");
  entry?.classList.add("is-intro"); start?.classList.add("is-intro"); bell?.classList.add("is-intro");
  window.setTimeout(() => { entry?.classList.remove("is-intro"); start?.classList.remove("is-intro"); bell?.classList.remove("is-intro"); }, 1700);
}
function stopFirstPuzzleDemo() {
  firstPuzzleDemoToken++;
  document.querySelectorAll(".demo-focus").forEach(node => node.classList.remove("demo-focus"));
  document.getElementById("first-run-demo").hidden = true;
}
async function playFirstPuzzleDemo() {
  if (levelIndex !== 0 || solved.length || firstPuzzleDemoPlayed) return;
  firstPuzzleDemoPlayed = true;
  // A new player gets the shared first-play guide (public/coach.js) in place of this walkthrough: same three steps,
  // but each waits for the player to do it.
  if (!daily && window.NTCoach?.owns("tinker")) {
    window.NTCoach.run("tinker", [{ at: ".part:not(:disabled)", text: "Choose a part from the tray.", until: "tap" }, { at: "#marble-start-cell", text: "Tap an empty square to place it.", until: "tap", pup: "mack" }, { at: "#run-button", text: "Then press Run to test your machine. Ring the bell to win!" }]);
    return;
  }
  const token = ++firstPuzzleDemoToken;
  const reduced = document.documentElement.dataset.portfolioMotion === "reduce";
  const demo = document.getElementById("first-run-demo");
  const number = document.getElementById("demo-step-number");
  const copy = document.getElementById("demo-step-copy");
  const steps = [
    { selector: ".part:not(:disabled)", text: "Choose a part from the tray." },
    { selector: "#marble-start-cell", text: "Tap an empty square to place it." },
    { selector: "#run-button", text: "Run the machine to test your route." }
  ];
  demo.hidden = false;
  await wait(1550);
  for (let i = 0; i < steps.length; i++) {
    if (token !== firstPuzzleDemoToken) return;
    document.querySelectorAll(".demo-focus").forEach(node => node.classList.remove("demo-focus"));
    number.textContent = String(i + 1);
    copy.textContent = steps[i].text;
    document.querySelector(steps[i].selector)?.classList.add("demo-focus");
    await wait(reduced ? 1100 : 1450);
  }
  if (token !== firstPuzzleDemoToken) return;
  document.querySelectorAll(".demo-focus").forEach(node => node.classList.remove("demo-focus"));
  demo.hidden = true;
}
function triggerFailureShake() {
  const motion = document.documentElement.dataset.portfolioMotion;
  if (motion === "reduce" || (motion !== "full" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)) return;
  app.classList.remove("machine-failure-shake");
  void app.offsetWidth;
  app.classList.add("machine-failure-shake");
}
app.addEventListener("animationend", event => {
  if (event.animationName === "machineFailureShake") app.classList.remove("machine-failure-shake");
});
async function runMachine() {
  if (running) return;
  daily?.begin();
  stopFirstPuzzleDemo();
  hideUndo();
  cancelPress();
  running = true;
  clearTrace();
  app.classList.add("machine-running");
  render();
  setStatus("The marble is rolling…");
  playTone("run");
  const current = level();
  levelRuns = Math.min(9999, levelRuns + 1);
  const result = findPath();
  const mainSuccess = result.success;
  const signalValidation = findSignalPaths(result.path);
  result.signalResults = signalValidation.paths;
  result.signalPath = result.signalResults[0]?.path || [];
  result.success = result.success && signalValidation.success;
  result.gateShut = !!signalValidation.gateShut;
  const reduced = document.documentElement.dataset.portfolioMotion === "reduce";
  const animateSignalPaths = async () => {
    for (let signalIndex=0; signalIndex<result.signalResults.length; signalIndex++) {
      const signalResult=result.signalResults[signalIndex];
      if (!signalResult.path?.length) continue;
      setStatus(signalResult.magnet ? "The fuse is running to the magnet to switch it on…" : current.signalGoals?.length>1
        ? "Fuse " + (signalIndex+1) + " of " + result.signalResults.length + " is tracing to its bulb…"
        : current.signalOrder==="fuseFirst" ? "The bulb fuse is running before the marble…" : mainSuccess ? "The marble reached the bell. The signal fuse is running…" : "The signal fuse is running…");
      let fuse=null;
      for(let i=0;i<signalResult.path.length;i++){
        const point=signalResult.path[i], idx=keyOf(point.row,point.col), cell=board.querySelector('[data-index="' + idx + '"]');
        if(cell){cell.classList.add(point.missing?"is-missing":"signal-lit");fuse?.remove();fuse=document.createElement("span");fuse.className="signal-fuse-traveler";fuse.textContent="✦";cell.append(fuse);}
        await wait(reduced?50:260);
        if(point.missing) break;
      }
      fuse?.remove();
    }
  };
  if (current.splitterChallenge && current.signalOrder==="fuseFirst") await animateSignalPaths();
  let previousMarble = null;
  for (let i = 0; i < result.path.length; i++) {
    const point = result.path[i];
    const index = keyOf(point.row, point.col);
    const cell = board.querySelector('.cell[data-index="' + index + '"]');
    if (cell) {
      cell.classList.add(point.missing ? "is-missing" : "is-lit");
      if (point.spinDirection) cell.dataset.spinDirection = point.spinDirection > 0 ? "cw" : "ccw";
      previousMarble?.remove();
      const traveler = document.createElement("span");
      traveler.className = "marble-traveler";
      if (i && Math.abs(keyOf(result.path[i-1].row,result.path[i-1].col)-index)>1) traveler.classList.add("hop");
      traveler.setAttribute("aria-hidden", "true");
      cell.append(traveler);
      previousMarble = traveler;
      if (point.missing) { await wait(reduced ? 80 : 520); break; }
    }
    if (point.missing) continue;
    // A flip switch's arrow swings to its other arm once the marble has gone through.
    if (point.flipArrow && cell) setTimeout(() => cell.classList.toggle("flip-flipped"), reduced ? 0 : 200);
    await wait(i === result.path.length - 1 ? (reduced ? 80 : 520) : (reduced ? 50 : 310));
  }
  previousMarble?.remove();
  if (current.splitterChallenge && current.signalOrder!=="fuseFirst") await animateSignalPaths();
  const firstClear = result.success && !solved.includes(levelIndex);
  const partCount = playerPartCount();
  daily?.report(result.success, Math.max(0, partCount - current.idealPartCount) * 55);
  lastRunMedals = result.success && current.partBudget != null
    ? (partCount <= current.idealPartCount ? 3 : partCount <= current.idealPartCount + 1 ? 2 : 1)
    : 0;
  if (lastRunMedals) bestMedalsByLevel[levelIndex] = Math.max(bestMedalsByLevel[levelIndex] || 0, lastRunMedals);
  if (firstClear) {
    solved = [...solved, levelIndex];
    hintCredits++;
  }
  lastWorkshopRewards = result.success && firstClear ? claimWorkshopRewards() : [];
  const badge = badgeFor(levelIndex);
  const badgeMet = badge === "firstTry" ? levelRuns === 1 : badge === "noHint" ? !(Number(hintStepByLevel[levelIndex]) > 0) : badge === "noStore" ? !purchasedByLevel[levelIndex] : false;
  lastBadge = result.success && badgeMet && !badgesByLevel[levelIndex] ? badge : "";
  if (lastBadge) badgesByLevel[levelIndex] = true;
  saveGame();
  render();
  for (const point of result.path) {
    const routeCell = board.querySelector('.cell[data-index="' + keyOf(point.row, point.col) + '"]');
    if (routeCell) routeCell.classList.add(point.missing ? "is-missing" : "is-lit");
  }
  if (result.success) {
    const bell = document.getElementById("bell-goal");
    bell?.classList.add("is-ringing");
    if(current.splitterChallenge) board.querySelectorAll(".bulb-cell").forEach(bulb=>bulb.classList.add("bulb-lit"));
    setStatus(current.splitterChallenge ? "Bell rung and all signal bulbs lit!" : "The bell is ringing!", "success");
    playTone("win");
    await wait(2000);
    bell?.classList.remove("is-ringing");
    running = false;
    app.classList.remove("machine-running");
    render();
    setStatus("It works!", "success");
    window.ntTrack?.("level_complete", { level: levelIndex + 1, moves: levelRuns, seconds: Math.max(0, Math.round((Date.now() - levelShownAt) / 1000)), kind: firstClear ? "first" : "replay" });
    showVictorySplash(firstClear);
  } else {
    running = false;
    app.classList.remove("machine-running");
    render();
    const failedSignal = result.signalResults?.find(signal=>!signal.success);
    const failurePath = current.splitterChallenge && mainSuccess && failedSignal ? failedSignal.path : result.path;
    const blocked = failurePath[failurePath.length - 1];
    let stoppedTraveler = null;
    if (blocked) {
      const stoppedCell = board.querySelector('.cell[data-index="' + keyOf(blocked.row, blocked.col) + '"]');
      if (stoppedCell) {
        stoppedCell.classList.add("failure-stop");
        stoppedTraveler = document.createElement("span");
        stoppedTraveler.className = "marble-traveler";
        stoppedTraveler.setAttribute("aria-hidden", "true");
        stoppedCell.append(stoppedTraveler);
      }
    }
    const routeGearCount=result.path.reduce((n,point)=>n+(placements[keyOf(point.row,point.col)]?.type==="gear"?1:0),0);
    const gearPairIssue=routeGearCount>0 && (routeGearCount%2!==0 || (current.gearChallenge && routeGearCount<2));
    const signalFailureNumber=result.signalResults?.findIndex(signal=>!signal.success) ?? -1;
    const signalStop = mainSuccess && current.splitterChallenge && signalFailureNumber>=0;
    const blockedLocation=blocked?"at row " + (blocked.row+1) + ", column " + (blocked.col+1):"at the splitter";
    const size = current.size;
    const marbleGateShut = (current.gates || []).some(gate => gate.by === "marble" && blocked && !result.path.some(point => keyOf(point.row, point.col) === gate.button) && Math.abs(blocked.row - Math.floor(gate.gate / size)) + Math.abs(blocked.col - gate.gate % size) <= 1);
    const magnetOff = !mainSuccess && (current.magnets || []).some(m => !result.litMagnets?.has(m) && routeSearch(result.litMagnets || new Set(), m).success); // reached it, but it was off
    const stopCopy = magnetOff
      ? "The magnet was off, so the marble rolled straight on. Send a fuse to the magnet from a splitter before it."
      : result.gateShut
      ? "The gate stayed shut. Send the fuse across the gate's button, from a splitter the marble reaches before the gate."
      : marbleGateShut
      ? "The gate is shut. Roll the marble over its button before it reaches the gate."
      : signalStop
      ? current.signalGoals?.length>1
        ? "The marble reached the bell, but signal fuse " + (signalFailureNumber+1) + " stopped " + blockedLocation + ". Connect each splitter to its own bulb."
        : "The marble reached the bell, but the signal fuse stopped " + blockedLocation + ". Connect the splitter’s second route all the way to the bulb."
      : gearPairIssue
        ? "The gear train needs an even pair of active gears. Add its partner gear or reroute the marble through a complete pair."
        : blocked
          ? "The marble stopped at row " + (blocked.row + 1) + ", column " + (blocked.col + 1) + ". The red, shaking square marks where its route ends. Add or rotate a part there to continue." + (level().targets?.length ? " Make sure it crosses every ★ checkpoint." : "")
          : "The machine needs a connected route. Start with a part at the marble entry.";
    setStatus(stopCopy, "error");
    await wait(reduced ? 0 : 1000);
    triggerFailureShake();
    await wait(reduced ? 0 : 720);
    stoppedTraveler?.remove();
  }
}
runButton.addEventListener("click", runMachine);
resetButton.addEventListener("click", () => {
  if (running) return;
  placements = Array(gridSizeForLevel(levelIndex) ** 2).fill(null);
  selectedPart = "";
  removeMode = false;
  hideUndo();
  clearTrace();
  saveGame();
  render();
  setStatus("Workbench cleared. Build a new route.");
});
document.getElementById("home-button").addEventListener("change", event => {
  const destination = event.currentTarget.value;
  if (!destination) return;
  if (daily) { daily.back(); return; }
  if (destination === "/") { window.location.assign("/"); return; }
  if (running) { event.currentTarget.value = ""; return; }
  document.getElementById("game-screen").hidden = true;
  document.getElementById("home-screen").hidden = false;
  document.getElementById("home-button").hidden = true;
  event.currentTarget.value = "";
  document.getElementById("resume-game-button").disabled = !hasSavedGame;
  document.getElementById("new-game-button").focus();
});
function showGame() {
  levelShownAt = Date.now();
  if (markMechanicsOfSolvedLevelsSeen() || retroWorkshopRewards.length || saveNeedsUpgrade) { saveNeedsUpgrade = false; saveGame(); }
  document.getElementById("home-screen").hidden = true;
  document.getElementById("game-screen").hidden = false;
  document.getElementById("home-button").hidden = false;
  document.getElementById("mission-title").focus({ preventScroll: phoneLayout.matches });
  bringBoardIntoView();
  playBoardIntro();
  if (retroWorkshopRewards.length) {
    const count = retroWorkshopRewards.length;
    document.getElementById("workshop-reward-title").textContent = count === 1 ? "A workshop badge for you" : count + " workshop badges for you";
    document.getElementById("workshop-reward-copy").textContent = "Puzzles now come in workshops of ten, and you have already finished " + (count === 1 ? "one" : count) + ". Your reward: ✦ +" + count + (count === 1 ? " hint." : " hints.");
    retroWorkshopRewards = [];
    render();
    openModal("workshop-reward-modal");
  } else if (maybeShowMechanicIntro()) { firstDemoAfterIntro = true; return; } // level 1: the spring card, then the walkthrough
  playFirstPuzzleDemo();
}
function startNewGame() {
  levelIndex = dailyLevel;
  introCueLevel = -1;
  firstPuzzleDemoPlayed = false;
  stopFirstPuzzleDemo();
  solved = [];
  hintCredits = 0;
  hintStepByLevel = {};
  layouts = {};
  bolts = 0;
  purchasedByLevel = {};
  bestMedalsByLevel = {};
  lastRunMedals = 0;
  workshopRewardsClaimed = [];
  seenMechanics = [];
  endlessSetsCleared = 0;
  levelRuns = 0;
  levelShownAt = Date.now();
  lastWorkshopRewards = [];
  retroWorkshopRewards = [];
  markSolvedMechanicsSeen = false;
  badgesByLevel = {};
  placements = Array(gridSizeForLevel(levelIndex) ** 2).fill(null);
  selectedPart = "";
  removeMode = false;
  clearTrace();
  saveGame();
  render();
  setStatus("Fresh workbench. Place a part to begin.");
  showGame();
}
document.getElementById("new-game-button").addEventListener("click", startNewGame);
document.getElementById("resume-game-button").addEventListener("click", () => { if (hasSavedGame) showGame(); });
const modalFocus = new Map();
function openModal(id) {
  const modal = document.getElementById(id);
  modalFocus.set(id, document.activeElement);
  modal.hidden = false;
  modal.querySelector("button,select")?.focus();
}
function closeModal(id) {
  document.getElementById(id).hidden = true;
  modalFocus.get(id)?.focus?.();
  if (id === "intro-modal" && firstDemoAfterIntro) { firstDemoAfterIntro = false; playFirstPuzzleDemo(); }
}
// Which sides of each square the intended build really uses (from its marble and fuse routes), so a hint can accept a
// different part that does the same job there, such as a switch making the same turn as a ramp.
function blueprintSides(blueprint) {
  const keep = placements, size = gridSizeForLevel(levelIndex), sides = new Map();
  placements = Array(size * size).fill(null);
  for (const part of [...(level().fixedParts || []), ...blueprint]) placements[part.index] = { type: part.type, rotation: part.rotation, fixed: part.fixed };
  try {
    // A fuse's route starts on the square after its splitter, so the splitter goes in front to give that square its entry side.
    const main = findPath(), fuses = main.success ? (findSignalPaths(main.path).paths || []).filter(f => f.splitterIndex != null).map(f => [{ row: Math.floor(f.splitterIndex / size), col: f.splitterIndex % size }, ...f.path]) : [];
    [main.path, ...fuses].forEach((path, route) => path.forEach((point, i) => {
      if (point.tunnel || point.missing) return;
      const key = keyOf(point.row, point.col), set = sides.get(key) || new Set(), prev = path[i - 1], next = path[i + 1];
      // Neighbours on the route are usually adjacent; a spring's landing is two squares on in a straight line.
      const toward = (a, b) => a.row === b.row ? (b.col > a.col ? "E" : "W") : a.col === b.col ? (b.row > a.row ? "S" : "N") : null;
      if (prev) { const d = toward(prev, point); if (d) set.add(opposite(d)); } else if (route === 0) set.add("W");
      if (next) { const d = toward(point, next); if (d) set.add(d); } else if (route === 0) set.add("E");
      sides.set(key, set);
    }));
  } finally { placements = keep; }
  return sides;
}
// A placed part already covers a hint step when it is the same part turned the same way, or a belt, ramp or switch
// that opens every side the intended part uses on that square.
function coversHintStep(existing, step, sides) {
  if (!existing) return false;
  if (existing.type === step.type && (existing.rotation === step.rotation || step.type === "spring")) return true;
  const plain = ["belt", "ramp", "switch"];
  if (existing.fixed || !plain.includes(existing.type) || !plain.includes(step.type)) return false;
  const need = sides.get(step.index);
  return !!need && need.size >= 2 && [...need].every(dir => portsFor(existing).includes(dir));
}
function applyHint() {
  if (running) return;
  const paid = hintCredits < 1;
  if (paid && !window.NTBiscuits?.can(HINT_BISCUITS)) { window.NTBiscuits?.spend(HINT_BISCUITS, "A hint"); return; }
  // The Daily Pack builds its own workbench at a campaign level's number, so it takes its hints from that workbench's own solution.
  const blueprint = (daily ? level().solution : HINT_BLUEPRINTS[levelIndex] || level().solution) || [];
  const size = gridSizeForLevel(levelIndex);
  const sides = blueprintSides(blueprint);
  let cursor = Math.max(0, Number(hintStepByLevel[levelIndex]) || 0);
  while (cursor < blueprint.length) {
    const step = blueprint[cursor];
    const existing = placements[step.index];
    if (coversHintStep(existing, step, sides)) { cursor++; continue; }
    hintStepByLevel[levelIndex] = cursor + 1;
    if (paid) window.NTBiscuits.spend(HINT_BISCUITS, "A hint"); else hintCredits--;
    selectedPart = "";
    removeMode = false;
    if (existing?.type === step.type) {
      const turns = (step.rotation - existing.rotation + 4) % 4;
      hintCue = { index: step.index, type: step.type, rotation: step.rotation };
      render();
      setStatus("Turn the " + PARTS[step.type].name.toLowerCase() + " at row " + (Math.floor(step.index / size) + 1) + ", column " + (step.index % size + 1) + " clockwise " + (turns === 1 ? "once" : turns + " times") + ".");
    } else {
      hintCue = { index: step.index, type: step.type, rotation: step.rotation };
      selectedPart = step.type;
      render();
      setStatus((existing ? "Replace the part" : "Place the " + PARTS[step.type].name.toLowerCase()) + " at row " + (Math.floor(step.index / size) + 1) + ", column " + (step.index % size + 1) + ". It goes in already turned the right way.");
    }
    const companion = window.PortfolioCompanions?.announce(document.getElementById("companion-guide-slot"), {
      pup: "Mack", mood: "think", line: "Let’s work through this next machine step together."
    });
    if (companion) window.setTimeout(() => companion.remove(), 6500);
    saveGame();
    playTone("hint");
    return;
  }
  setStatus("No more hints are mapped for this workbench. Try the parts guide.");
  const companion = window.PortfolioCompanions?.announce(document.getElementById("companion-guide-slot"), {
    pup: "Pooch", mood: "reassure", line: "You’ve used every mapped clue here. The parts guide can help with how each piece works."
  });
  if (companion) window.setTimeout(() => companion.remove(), 6500);
}
// The win card shows what the run earned as things to look at: medals stamp in one by one, reward chips pop and count up, badges unfurl as rosette banners.
const MEDAL_SVG = id => '<svg viewBox="0 0 60 74" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#f2c14e"/><stop offset="1" stop-color="#c98418"/></linearGradient></defs>' +
  '<path class="tail" d="M18 44 12 72l9-6 6 7 5-27z"/><path class="tail b" d="M42 44l6 28-9-6-6 7-5-27z"/>' +
  '<path class="gear-body" fill="url(#' + id + ')" d="M26 3h8l1.6 5.6 4.4 1.9 5.2-2.8 5.6 5.6-2.8 5.2 1.9 4.4L55.5 25v8l-5.6 1.6-1.9 4.4 2.8 5.2-5.6 5.6-5.2-2.8-4.4 1.9L34 54.5h-8l-1.6-5.6-4.4-1.9-5.2 2.8-5.6-5.6 2.8-5.2-1.9-4.4L4.5 33v-8l5.6-1.6 1.9-4.4-2.8-5.2 5.6-5.6 5.2 2.8 4.4-1.9z"/>' +
  '<circle class="gear-core" cx="30" cy="29" r="12"/><path class="gear-star" d="m30 21 2.4 5 5.4.6-4 3.7 1.1 5.3L30 33l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/></svg>';
function countUp(node, to, delayMs) {
  if (motionReduced()) { node.textContent = "+" + to; return; }
  node.textContent = "+0";
  const start = performance.now() + delayMs, span = 520;
  const tick = now => {
    const t = Math.min(1, Math.max(0, (now - start) / span));
    node.textContent = "+" + Math.round(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1 && node.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function rewardChip(kind, icon, amount, label, delay) {
  const chip = document.createElement("div");
  chip.className = "win-chip " + kind;
  chip.style.setProperty("--d", delay + "s");
  chip.innerHTML = '<span class="win-chip-icon" aria-hidden="true">' + icon + '</span><span class="win-chip-copy"><strong></strong><small></small></span>';
  chip.querySelector("small").textContent = label;
  const number = chip.querySelector("strong");
  if (typeof amount === "number") countUp(number, amount, delay * 1000 + 120); else number.textContent = amount;
  return chip;
}
function ribbon(node, eyebrow, title, detail, icon, delay) {
  node.style.setProperty("--d", delay + "s");
  node.innerHTML = '<span class="win-rosette" aria-hidden="true"></span><span class="win-ribbon-copy"><small></small><strong></strong><span></span></span>';
  node.querySelector(".win-rosette").textContent = icon;
  node.querySelector("small").textContent = eyebrow;
  node.querySelector("small").insertAdjacentHTML("beforeend", '<span class="sr-only">: </span>');
  node.querySelector("strong").textContent = title;
  node.querySelector(".win-ribbon-copy > span").textContent = detail;
}
function buildWinRewards(firstClear) {
  const reduced = motionReduced();
  let delay = .25;
  // Medals: only precision builds award them.
  const medals = document.getElementById("win-medals"), row = document.getElementById("win-medal-row");
  medals.hidden = !lastRunMedals;
  row.replaceChildren();
  if (lastRunMedals) {
    const current = level(), used = playerPartCount(), ideal = current.idealPartCount;
    for (let i = 0; i < 3; i++) {
      const medal = document.createElement("span");
      const earned = i < lastRunMedals;
      medal.className = "win-medal " + (earned ? "is-earned" : "is-empty") + (i === 1 ? " center" : "");
      medal.style.setProperty("--d", (delay + i * .28) + "s");
      medal.innerHTML = MEDAL_SVG("medal-gold-" + i);
      row.append(medal);
      if (earned && !reduced) window.setTimeout(() => { if (!document.getElementById("win-modal").hidden) playTone("medal" + (i + 1)); }, (delay + i * .28 + .2) * 1000);
    }
    const caption = document.getElementById("win-medal-caption");
    caption.innerHTML = "";
    const strong = document.createElement("b");
    strong.textContent = lastRunMedals + " of 3 medals";
    caption.append(strong, document.createTextNode(" · " + (lastRunMedals === 3 ? "the leanest build: " + used + " parts" : lastRunMedals === 2 ? "one part over the best build" : "the best build uses " + ideal + " parts")));
    medals.setAttribute("aria-label", lastRunMedals + " of 3 workshop medals");
    medals.setAttribute("role", "img");
    delay += 3 * .28 + .15;
  }
  // Reward chips.
  const rewards = document.getElementById("win-reward");
  rewards.replaceChildren();
  if (firstClear) {
    rewards.append(rewardChip("hint", "✦", 1, "hint", delay));
    rewards.setAttribute("aria-label", "Reward: 1 hint");
    delay += .4;
  } else {
    rewards.append(rewardChip("claimed", "✓", "Clean run", "first-win rewards already claimed", delay));
    rewards.setAttribute("aria-label", "Clean run. First-win rewards were already claimed.");
    delay += .25;
  }
  // Workshop finished and badge banners.
  const workshopLine = document.getElementById("win-workshop");
  workshopLine.hidden = !lastWorkshopRewards.length;
  if (lastWorkshopRewards.length) {
    ribbon(workshopLine, "Workshop complete", lastWorkshopRewards.map(w => workshopTitle(w)).join(" · "), "Bonus: ✦ +" + lastWorkshopRewards.length + " hint", "🏆", delay);
    delay += .2;
  }
  const badgeLine = document.getElementById("win-badge");
  badgeLine.hidden = !lastBadge;
  if (lastBadge) ribbon(badgeLine, "Badge earned", BADGES[lastBadge].name, "You managed to " + BADGES[lastBadge].goal + ".", "🏅", delay);
}
function showVictorySplash(firstClear) {
  const modal = document.getElementById("win-modal");
  buildWinRewards(firstClear);
  const next = document.getElementById("win-next");
  next.hidden = false;
  next.classList.remove("wide");
  const layer = document.getElementById("confetti-layer");
  layer.replaceChildren();
  const colors = ["#f2a43a", "#4c9b7c", "#8671c8", "#e16e58", "#5b9ed0"];
  for (let i = 0; i < 34; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti-piece";
    piece.style.setProperty("--confetti", colors[i % colors.length]);
    piece.style.setProperty("--dx", ((Math.random() - .5) * 480) + "px");
    piece.style.setProperty("--dy", ((Math.random() - .5) * 280) + "px");
    piece.style.setProperty("--spin", ((Math.random() - .5) * 900) + "deg");
    piece.style.setProperty("--delay", (Math.random() * .13) + "s");
    layer.append(piece);
  }
  modalFocus.set("win-modal", document.activeElement);
  modal.hidden = false;
  document.getElementById("win-close").focus();
  window.setTimeout(() => layer.replaceChildren(), 1400);
}
function advancePuzzle() {
  if (daily) { daily.back(); return; }
  if (!solved.includes(levelIndex)) return;
  document.getElementById("win-modal").hidden = true;
  levelIndex++;
  levelRuns = 0;
  levelShownAt = Date.now();
  loadPlacementsFor(levelIndex);
  selectedPart = "";
  removeMode = false;
  hintCue = null;
  clearTrace();
  saveGame();
  render();
  setStatus("A new workbench is ready. Follow the marble from START to the bell.");
  document.getElementById("mission-title").focus({ preventScroll: phoneLayout.matches });
  bringBoardIntoView();
  playBoardIntro();
  maybeShowMechanicIntro();
}
function loadPlacementsFor(index) {
  placements = Array(gridSizeForLevel(index) ** 2).fill(null);
  const saved = layouts[index];
  if (saved && typeof saved === "object") for (const [key, tile] of Object.entries(saved)) {
    const cell = Number(key);
    if (Number.isInteger(cell) && cell >= 0 && cell < placements.length && tile && PARTS[tile.type]) placements[cell] = { type: tile.type, rotation: ((Number(tile.rotation) || 0) % 4 + 4) % 4 };
  }
}
function workshopTitle(w) {
  return w < WORKSHOPS.length ? "Workshop " + (w + 1) + " · " + WORKSHOPS[w].name : "Endless set " + (w - WORKSHOPS.length + 1) + " · " + themeFor(w).name;
}
function workshopLabel(index) {
  return workshopTitle(Math.floor(index / WORKSHOP_SIZE)) + " · " + (index % WORKSHOP_SIZE + 1) + " of " + WORKSHOP_SIZE;
}
function frontierLevel() {
  const done = new Set(solved);
  let next = 0;
  while (done.has(next)) next++;
  return next;
}
function canOpenLevel(index) { return index >= 0 && (solved.includes(index) || index === frontierLevel() || index === levelIndex); }
function goToLevel(index) {
  if (daily && index !== dailyLevel) return;
  if (running || !canOpenLevel(index)) return;
  closeModal("workshops-modal");
  if (index !== levelIndex) {
    saveGame();
    document.getElementById("win-modal").hidden = true;
    levelIndex = index;
    levelRuns = 0;
    levelShownAt = Date.now();
    loadPlacementsFor(levelIndex);
    selectedPart = "";
    removeMode = false;
    hintCue = null;
    clearTrace();
    saveGame();
    render();
    setStatus(solved.includes(levelIndex) ? "A solved machine to tinker with again. Try it with fewer parts." : "Back to your latest workbench.");
  }
  if (document.getElementById("game-screen").hidden) { showGame(); return; }
  document.getElementById("mission-title").focus({ preventScroll: phoneLayout.matches });
  bringBoardIntoView();
  playBoardIntro();
  maybeShowMechanicIntro();
}
function mechanicsAt(index) {
  const puzzle = puzzleAt(index), stock = puzzle.stock || {};
  const has = { star: (puzzle.targets || []).length > 0, twoBulbs: (puzzle.signalGoals || []).length > 1, fuseFirst: puzzle.signalOrder === "fuseFirst", bolted: (puzzle.fixedParts || []).some(p => p.type !== "flip" && p.type !== "magnet"), magnet: (puzzle.magnets || []).length > 0, flip: (puzzle.fixedParts || []).some(p => p.type === "flip"), tunnel: (puzzle.tunnels || []).length > 0, gate: (puzzle.gates || []).length > 0 };
  return Object.keys(MECHANIC_INTROS).filter(name => has[name] ?? (stock[name] || 0) > 0);
}
function markMechanicsOfSolvedLevelsSeen() {
  // A player upgrading from an older save has already met the parts in every puzzle they solved.
  if (!markSolvedMechanicsSeen) return false;
  markSolvedMechanicsSeen = false;
  const furthest = Math.max(-1, ...solved);
  for (const [name, intro] of Object.entries(MECHANIC_INTROS)) if (furthest >= intro.from && !seenMechanics.includes(name)) seenMechanics.push(name);
  return true;
}
// Plays a part demo on a card: draws the little machine, then runs it again and again (the fuse first where the idea
// needs it) until the card closes. With reduced motion it shows the finished run as a still picture.
const DEMO_CELL = 46, DEMO_GAP = 4, DEMO_EDGE = 20;
let demoToken = 0;
function playPartDemo(host, name) {
  const spec = PART_DEMOS[name], token = ++demoToken;
  host.replaceChildren();
  if (!spec) return;
  const n = spec.size, run = demoRun(spec), step = DEMO_CELL + DEMO_GAP, cells = [], edges = [];
  const x = col => col < 0 ? DEMO_EDGE / 2 : col >= n ? DEMO_EDGE + DEMO_GAP + n * step + DEMO_EDGE / 2 : DEMO_EDGE + DEMO_GAP + col * step + DEMO_CELL / 2;
  const grid = document.createElement("div");
  grid.className = "demo-grid"; grid.style.setProperty("--n", n);
  const badge = (cell, cls, text = "") => cell.insertAdjacentHTML("beforeend", '<span class="' + cls + '">' + text + '</span>');
  for (let row = 0; row < n; row++) {
    const entry = document.createElement("span"); entry.className = "demo-edge"; entry.textContent = row === spec.start ? "▶" : ""; grid.append(entry);
    for (let col = 0; col < n; col++) {
      const i = row * n + col, cell = document.createElement("span"), part = spec.parts.find(p => p[0] === i);
      cell.className = "demo-cell";
      if ((spec.walls || []).some(w => w[0] === row && w[1] === col)) cell.classList.add("wall");
      if (part) { cell.innerHTML = iconFor({ type: part[1], rotation: part[2] }); cell.dataset.type = part[1]; if (part[3]) badge(cell, "demo-bolt", "🔩"); }
      if ((spec.bulbs || []).includes(i)) badge(cell, "demo-bulb", "💡");
      if ((spec.targets || []).includes(i)) badge(cell, "demo-star", "★");
      if ((spec.tunnels || []).some(pair => pair.includes(i))) badge(cell, "demo-mouth", "●");
      if ((spec.gates || []).some(g => g.gate === i)) badge(cell, "demo-gate", "🚧");
      if ((spec.gates || []).some(g => g.button === i)) badge(cell, "demo-button");
      cells[i] = cell; grid.append(cell);
    }
    const exit = document.createElement("span"); exit.className = "demo-edge"; exit.textContent = row === spec.goal ? "🔔" : ""; edges[row] = exit; grid.append(exit);
  }
  const marble = document.createElement("span"), spark = document.createElement("span");
  marble.className = "demo-marble"; spark.className = "demo-spark"; spark.textContent = "✦";
  grid.append(marble, spark); host.append(grid);
  const place = (node, row, col, jump) => { if (jump) { node.style.transition = "none"; void node.offsetWidth; } node.style.transform = "translate(" + x(col) + "px," + (row * step + DEMO_CELL / 2) + "px)"; if (jump) { void node.offsetWidth; node.style.transition = ""; } };
  const at = point => point.row * n + point.col;
  const live = () => token === demoToken && host.isConnected && !host.closest(".home-modal")?.hidden;
  const pause = async ms => { await wait(ms); return live(); };
  // One square of a fuse or the marble: light it, and show what the part does there.
  const light = (point, kind) => {
    const cell = cells[at(point)]; if (!cell) return;
    cell.classList.add(kind);
    if (kind === "fuse-lit" && ((spec.bulbs || []).includes(at(point)) || (spec.magnets || []).includes(at(point)))) cell.classList.add("on");
    const gate = (spec.gates || []).find(g => g.button === at(point));
    if (kind === "lit" && gate) { cell.classList.add("pressed"); cells[gate.gate].classList.add("opened"); }
    if (kind === "lit" && point.flipArrow) setTimeout(() => cell.classList.toggle("flipped"), 160);
    if (kind === "lit" && point.spinDirection) cell.dataset.spin = point.spinDirection > 0 ? "cw" : "ccw";
  };
  const fuses = async () => {
    for (const fuse of run.signals) {
      const from = fuse.splitterIndex;
      place(spark, Math.floor(from / n), from % n, true); spark.classList.add("show");
      for (const point of fuse.path) { if (!await pause(230)) return false; place(spark, point.row, point.col); light(point, "fuse-lit"); }
      if (!await pause(230)) return false;
      spark.classList.remove("show");
    }
    return true;
  };
  const roll = async () => {
    place(marble, spec.start, -1, true); marble.classList.add("show");
    for (let k = 0; k < run.main.length; k++) {
      const point = run.main[k], previous = run.main[k - 1];
      if (!await pause(previous?.tunnel && point.tunnel ? 160 : 300)) return false;
      marble.classList.toggle("sunk", !!point.tunnel); // drops into one mouth, pops out after the other
      place(marble, point.row, point.col, previous?.tunnel && point.tunnel);
      if (previous && !point.tunnel && Math.abs(point.row - previous.row) + Math.abs(point.col - previous.col) > 1) { marble.classList.add("hop"); setTimeout(() => marble.classList.remove("hop"), 320); }
      if (!point.tunnel) light(point, "lit");
    }
    if (!await pause(300)) return false;
    place(marble, spec.goal, n); edges[spec.goal].classList.add("ring");
    return true;
  };
  const reset = () => {
    cells.forEach(cell => { cell?.classList.remove("lit", "fuse-lit", "on", "pressed", "opened", "flipped"); if (cell) delete cell.dataset.spin; });
    (spec.build || []).forEach(i => cells[i].classList.add("waiting"));
    edges.forEach(edge => edge.classList.remove("ring")); marble.classList.remove("show", "sunk"); spark.classList.remove("show");
  };
  if (motionReduced()) {
    // A still picture of the finished run.
    run.signals.forEach(fuse => fuse.path.forEach(point => light(point, "fuse-lit")));
    run.main.filter(point => !point.tunnel).forEach(point => { const cell = cells[at(point)]; cell?.classList.add("lit"); const gate = (spec.gates || []).find(g => g.button === at(point)); if (gate) { cell.classList.add("pressed"); cells[gate.gate].classList.add("opened"); } });
    place(marble, spec.goal, n, true); marble.classList.add("show"); edges[spec.goal].classList.add("ring");
    return;
  }
  (async () => {
    reset();
    if (!await pause(450)) return;
    while (live()) {
      reset();
      for (const i of spec.build || []) { if (!await pause(380)) return; cells[i].classList.remove("waiting"); }
      if (spec.fuseFirst && !await fuses()) return;
      if (!await roll()) return;
      if (!spec.fuseFirst && !await fuses()) return;
      if (!await pause(1700)) return;
    }
  })();
}
function maybeShowMechanicIntro() {
  if (document.querySelector(".home-modal:not([hidden])")) return;
  // A card only for an idea the player hasn't met yet (not one from a workshop they have already played past). The Daily
  // Pack skips the cards for the first lessons' parts (ramp, switch).
  const type = mechanicsAt(levelIndex).find(name => !seenMechanics.includes(name) && !solved.some(i => i >= MECHANIC_INTROS[name].from) && !(daily && MECHANIC_INTROS[name].from < LEVELS.length));
  if (!type) return false;
  seenMechanics.push(type);
  saveGame();
  const intro = MECHANIC_INTROS[type];
  document.getElementById("intro-title").textContent = intro.title;
  const icon = document.getElementById("intro-part"), demo = document.getElementById("intro-demo");
  if (intro.icon) icon.textContent = intro.icon; else icon.innerHTML = PARTS[type].symbol;
  const list = document.getElementById("intro-lines");
  list.replaceChildren(...intro.lines.map(text => { const item = document.createElement("li"); item.textContent = text; return item; }));
  icon.hidden = !!PART_DEMOS[type]; demo.hidden = !PART_DEMOS[type];
  openModal("intro-modal");
  playPartDemo(demo, type);
  return true;
}
function renderWorkshops() {
  const list = document.getElementById("workshop-list"), frontier = frontierLevel(), done = new Set(solved);
  const current = Math.floor(levelIndex / WORKSHOP_SIZE), last = Math.max(WORKSHOPS.length - 1, Math.floor(frontier / WORKSHOP_SIZE), current);
  const continueButton = document.getElementById("workshop-continue");
  continueButton.textContent = frontier === levelIndex ? "Back to puzzle " + (frontier + 1) : "Continue: puzzle " + (frontier + 1);
  const earnedCount = workshopRewardsClaimed.length;
  document.getElementById("workshops-eyebrow").textContent = earnedCount ? earnedCount + (earnedCount === 1 ? " badge earned" : " badges earned") : "Your progress";
  list.replaceChildren();
  for (let w = 0; w <= last; w++) {
    const first = w * WORKSHOP_SIZE, info = WORKSHOPS[w] || { name: "Endless set", blurb: themeFor(w).name };
    let solvedCount = 0, medals = 0, badges = 0;
    for (let i = first; i < first + WORKSHOP_SIZE; i++) { if (done.has(i)) solvedCount++; medals += bestMedalsByLevel[i] || 0; if (badgesByLevel[i]) badges++; }
    const unlocked = first <= frontier || first <= levelIndex, complete = solvedCount === WORKSHOP_SIZE;
    let gold = false;
    if (complete) {
      const eligible = Array.from({ length: WORKSHOP_SIZE }, (_, k) => first + k).filter(i => puzzleAt(i).partBudget != null);
      gold = eligible.length > 0 && eligible.every(i => bestMedalsByLevel[i] === 3);
    }
    const card = document.createElement("li");
    card.className = "workshop-card";
    card.dataset.state = !unlocked ? "locked" : w === current ? "current" : complete ? "done" : "open";
    const head = document.createElement("div"); head.className = "workshop-head";
    const badge = document.createElement("span");
    badge.className = "workshop-badge" + (complete ? " earned" : "") + (gold ? " gold" : "");
    badge.textContent = w < WORKSHOPS.length ? String(w + 1) : "∞";
    badge.setAttribute("aria-hidden", "true");
    const copy = document.createElement("div");
    const name = document.createElement("strong"); name.className = "workshop-name";
    name.textContent = w < WORKSHOPS.length ? (w + 1) + ". " + info.name : info.name + " · set " + (w - WORKSHOPS.length + 1);
    const meta = document.createElement("span"); meta.className = "workshop-meta";
    meta.textContent = !unlocked ? "Locked · " + info.blurb : info.blurb + " · " + solvedCount + " of " + WORKSHOP_SIZE + " solved" + (medals ? " · " + medals + " " + MEDAL_SYMBOL : "") + (badges ? " · " + badges + " 🏅" : "") + (complete ? (gold ? " · gold badge" : " · badge earned") : "");
    copy.append(name, meta);
    head.append(badge, copy);
    card.append(head);
    if (unlocked) {
      const toggle = document.createElement("button");
      toggle.type = "button"; toggle.className = "workshop-toggle";
      const grid = document.createElement("div"); grid.className = "workshop-levels"; grid.id = "workshop-levels-" + w;
      const open = w === current;
      grid.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open)); toggle.setAttribute("aria-controls", grid.id);
      toggle.setAttribute("aria-label", (open ? "Hide puzzles in " : "Show puzzles in ") + info.name);
      toggle.textContent = open ? "Hide" : "Puzzles";
      toggle.addEventListener("click", () => {
        const show = grid.hidden; grid.hidden = !show;
        toggle.setAttribute("aria-expanded", String(show)); toggle.textContent = show ? "Hide" : "Puzzles";
        toggle.setAttribute("aria-label", (show ? "Hide puzzles in " : "Show puzzles in ") + info.name);
      });
      head.append(toggle);
      for (let i = first; i < first + WORKSHOP_SIZE; i++) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "workshop-level" + (done.has(i) ? " solved" : "") + (i === levelIndex ? " current" : "");
        const best = bestMedalsByLevel[i] || 0;
        button.innerHTML = "";
        button.append(String(i + 1));
        const note = document.createElement("small");
        note.textContent = done.has(i) ? (best ? MEDAL_SYMBOL.repeat(best) : "✓") : i === frontier ? "next" : "";
        button.append(note);
        button.disabled = !canOpenLevel(i);
        button.setAttribute("aria-label", "Puzzle " + (i + 1) + (done.has(i) ? ", solved" + (best ? ", " + best + " medals" : "") : i === frontier ? ", next to solve" : ", locked") + (i === levelIndex ? ", open now" : ""));
        button.addEventListener("click", () => goToLevel(i));
        grid.append(button);
      }
      card.append(grid);
    }
    list.append(card);
  }
}
function openWorkshops() {
  if (!hasSavedGame) return;
  renderWorkshops();
  openModal("workshops-modal");
}
document.getElementById("settings-button").addEventListener("click", () => openModal("settings-modal"));
document.getElementById("tutorial-button").addEventListener("click", () => openModal("tutorial-modal"));
document.getElementById("hint-button").addEventListener("click", applyHint);
document.getElementById("store-button").addEventListener("click", () => { renderPartsStore(); openModal("parts-store-modal"); });
document.getElementById("help-button").addEventListener("click", () => { closeGuideDemos(); openModal("parts-guide-modal"); });
document.getElementById("parts-guide-tutorial").addEventListener("click", () => { closeModal("parts-guide-modal"); openModal("tutorial-modal"); });
function storeOffersForPuzzle(current) {
  const offers=["belt"];
  if ((current.stock.ramp||0)>0) offers.push("ramp");
  if ((current.stock.spring||0)>0) offers.push("spring");
  if ((current.stock.switch||0)>0) offers.push("switch");
  if ((current.stock.gear||0)>0) offers.push("gearPair");
  if ((current.stock.bridge||0)>0) offers.push("bridge");
  return offers.length>1?offers:["belt","ramp","spring"];
}
function renderPartsStore() {
  const list = document.getElementById("parts-store-list");
  const balance = document.getElementById("parts-store-balance");
  const status = document.getElementById("parts-store-status");
  const purchased = purchasedByLevel[levelIndex] || "";
  const quantity = purchasedQuantityByLevel[levelIndex] || 1;
  balance.textContent = String(bisc());
  list.replaceChildren();
  storeOffersForPuzzle(level()).forEach(offerId => {
    const offer=STORE_OFFERS[offerId], part=PARTS[offer.type];
    const item = document.createElement("li");
    item.className = "parts-store-item";
    const icon = document.createElement("span");
    icon.className = "parts-guide-icon";
    icon.dataset.part = offer.type;
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = part.symbol;
    const copy = document.createElement("div");
    copy.className = "parts-guide-copy";
    const title = document.createElement("strong");
    title.textContent = offer.name;
    const description = document.createElement("p");
    description.textContent = offer.quantity===2 ? "Two gears for a complete alternating gear train." : part.capability;
    copy.append(title, description);
    const buy = document.createElement("button");
    buy.type = "button";
    buy.className = "button store-buy";
    buy.dataset.buyOffer = offerId;
    buy.textContent = purchased ? (purchased===offer.type ? "Bought this round" : "Purchase used") : offer.price + " biscuits";
    buy.disabled = running || solved.includes(levelIndex) || !!purchased || bisc() < offer.price;
    item.append(icon, copy, buy);
    list.append(item);
  });
  if (purchased) {
    const name = quantity===2 ? "Gear pair" : (PARTS[purchased]?.name || "part");
    status.textContent = name + " added to this round’s tray. You can buy one supply per puzzle.";
  } else if (solved.includes(levelIndex)) {
    status.textContent = "This puzzle is complete. Continue to the next round to make a purchase.";
  } else if (running) {
    status.textContent = "The machine is running. Wait for the round to finish before shopping.";
  } else {
    status.textContent = "Choose a useful extra for this puzzle. Every win earns biscuits.";
  }
}
function buyPart(offerId) {
  const offer=STORE_OFFERS[offerId];
  if (!offer || running || solved.includes(levelIndex)) return;
  if (purchasedByLevel[levelIndex]) {
    document.getElementById("parts-store-status").textContent = "You’ve already bought one supply this round.";
    return;
  }
  if (!window.NTBiscuits?.spend(offer.price, offer.name)) {
    document.getElementById("parts-store-status").textContent = "Win more puzzles to earn biscuits for this supply.";
    return;
  }
  purchasedByLevel[levelIndex] = offer.type;
  purchasedQuantityByLevel[levelIndex] = offer.quantity;
  selectedPart = "";
  saveGame();
  render();
  setStatus(offer.name + " bought for this round and added to your tray.", "success");
}
document.getElementById("parts-store-list").addEventListener("click", event => {
  const button = event.target.closest("[data-buy-offer]");
  if (button && !button.disabled) buyPart(button.dataset.buyOffer);
});

function renderPartsGuide() {
  const list=document.getElementById("parts-guide-list");
  list.replaceChildren();
  Object.entries(PARTS).forEach(([id,part])=>{
    const item=document.createElement("li"); item.className="parts-guide-item";
    const icon=document.createElement("span"); icon.className="parts-guide-icon"; icon.dataset.part=id; icon.setAttribute("aria-hidden","true"); icon.innerHTML=part.symbol;
    const copy=document.createElement("div"); copy.className="parts-guide-copy";
    const title=document.createElement("strong"); title.textContent=part.name;
    const description=document.createElement("p"); description.textContent=part.capability;
    copy.append(title,description); item.append(icon,copy);
    if (PART_DEMOS[id]) {
      // "Watch it work": the part's little demo machine, one open at a time.
      const watch=document.createElement("button"); watch.type="button"; watch.className="guide-watch"; watch.textContent="▶ Watch it work"; watch.setAttribute("aria-expanded","false");
      const demo=document.createElement("div"); demo.className="guide-demo"; demo.hidden=true; demo.setAttribute("aria-hidden","true");
      watch.setAttribute("aria-label","Watch the "+part.name.toLowerCase()+" work");
      watch.addEventListener("click",()=>{ const wasOpen=watch.getAttribute("aria-expanded")==="true"; closeGuideDemos(); if(wasOpen) return;
        watch.setAttribute("aria-expanded","true"); watch.textContent="■ Stop"; demo.hidden=false; playPartDemo(demo,id);
        demo.scrollIntoView({block:"nearest",behavior:motionReduced()?"auto":"smooth"}); });
      copy.append(watch); item.append(demo);
    }
    list.append(item);
  });
}
// Closes any open "Watch it work" demo in the parts guide.
function closeGuideDemos() {
  document.querySelectorAll("#parts-guide-list .guide-watch").forEach(button=>{ button.setAttribute("aria-expanded","false"); button.textContent="▶ Watch it work"; });
  document.querySelectorAll("#parts-guide-list .guide-demo").forEach(demo=>{ demo.hidden=true; demo.replaceChildren(); });
}
renderPartsGuide();
document.getElementById("win-close").addEventListener("click", () => closeModal("win-modal"));
document.getElementById("win-next").addEventListener("click", advancePuzzle);
document.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", () => closeModal(button.dataset.closeModal)));
document.querySelectorAll(".home-modal").forEach(modal => modal.addEventListener("click", event => { if (event.target === modal) closeModal(modal.id); }));
document.addEventListener("keydown", event => { if (event.key === "Escape") { const open = document.querySelector(".home-modal:not([hidden])"); if (open) closeModal(open.id); else if (removeMode) { removeMode = false; render(); setStatus("Done removing."); } } });
nextButton.addEventListener("click", advancePuzzle);
document.getElementById("workshops-button").addEventListener("click", openWorkshops);
document.getElementById("home-workshops-button").addEventListener("click", openWorkshops);
document.getElementById("workshop-continue").addEventListener("click", () => goToLevel(frontierLevel()));
document.getElementById("workshop-reward-open").addEventListener("click", () => { closeModal("workshop-reward-modal"); openWorkshops(); });
document.getElementById("pref-follow-device").addEventListener("change", event => {
  portfolioShell.updateSettings({ appearance: { colorMode: event.target.checked ? "system" : (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light") } });
});
document.getElementById("pref-dark-mode").addEventListener("change", event => {
  portfolioShell.updateSettings({ appearance: { colorMode: event.target.checked ? "dark" : "light" } });
});
document.getElementById("pref-ignore-motion").addEventListener("change", event => {
  document.getElementById("pref-reduce-motion").checked = false;
  portfolioShell.updateSettings({ accessibility: { motion: event.target.checked ? "full" : "system" } });
});
document.getElementById("pref-reduce-motion").addEventListener("change", event => {
  document.getElementById("pref-ignore-motion").checked = false;
  portfolioShell.updateSettings({ accessibility: { motion: event.target.checked ? "reduce" : "system" } });
});
document.getElementById("pref-sound").addEventListener("change", event => {
  soundEnabled = event.target.checked;
  saveGame();
  if (soundEnabled) playTone("tap");
});
document.getElementById("pref-scale").addEventListener("change", event => portfolioShell.updateSettings({ accessibility: { textScale: Number(event.target.value) } }));
document.querySelectorAll(".theme-option").forEach(button => button.addEventListener("click", () => portfolioShell.updateSettings({ themeByGame: { tinkerFactory: button.dataset.theme } })));
render();

const themes = [
  { id: "workshop", label: "Workshop", tokens: { "--game-accent": "#c9753d", "--game-accent-2": "#387f74", "--game-accent-ink": "#1d2522" } },
  { id: "orchard", label: "Copper & mint", tokens: { "--game-accent": "#a35f45", "--game-accent-2": "#597f62", "--game-accent-ink": "#ffffff" } },
  { id: "starlit", label: "Starlit violet", tokens: { "--game-accent": "#7764b4", "--game-accent-2": "#528c8d", "--game-accent-ink": "#ffffff" } },
  { id: "ocean", label: "Ocean current", tokens: { "--game-accent": "#2878ae", "--game-accent-2": "#2e9f9c", "--game-accent-ink": "#ffffff" } },
  { id: "lemon", label: "Lemon gear", tokens: { "--game-accent": "#b98915", "--game-accent-2": "#d86b4b", "--game-accent-ink": "#1d2522" } },
  { id: "berry", label: "Berry jam", tokens: { "--game-accent": "#a64f7b", "--game-accent-2": "#7559b1", "--game-accent-ink": "#ffffff" } },
  { id: "meadow", label: "Meadow moss", tokens: { "--game-accent": "#548648", "--game-accent-2": "#398c7d", "--game-accent-ink": "#ffffff" } },
  { id: "skyline", label: "Skyline", tokens: { "--game-accent": "#3974bb", "--game-accent-2": "#8270c6", "--game-accent-ink": "#ffffff" } },
  { id: "ember", label: "Ember glow", tokens: { "--game-accent": "#bf5540", "--game-accent-2": "#d09334", "--game-accent-ink": "#1d2522" } }
];
portfolioShell = await mountPortfolioShell({
  daily,
  gameId: "tinkerFactory",
  storageKeys: ["tinkerFactory"],
  title: "Tinker Factory",
  homeUrl: "/",
  themes,
  inlineSettings: false,
  onSettingsChange(settings) {
    const theme = settings.themeByGame?.tinkerFactory || "workshop";
    document.querySelectorAll(".theme-option").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.theme === theme)));
    const mode = settings.appearance.colorMode;
    document.getElementById("pref-follow-device").checked = mode === "system";
    document.getElementById("pref-dark-mode").checked = mode === "dark" || (mode === "system" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    document.getElementById("pref-ignore-motion").checked = settings.accessibility.motion === "full";
    document.getElementById("pref-reduce-motion").checked = settings.accessibility.motion === "reduce";
    document.getElementById("pref-scale").value = String(settings.accessibility.textScale);
    document.getElementById("pref-sound").checked = soundEnabled;
  }
});
const shellSettingsButton = document.createElement("button");
shellSettingsButton.className = "portfolio-shell__game-settings";
shellSettingsButton.type = "button";
shellSettingsButton.textContent = "Settings";
shellSettingsButton.addEventListener("click", () => openModal("settings-modal"));
const topActions = document.querySelector(".top-actions");
const homeScreenButton = document.getElementById("home-button");
homeScreenButton.className = "portfolio-shell__game-settings home-destination-select";
homeScreenButton.setAttribute("aria-label", "Choose Tinker Factory home or game selector home");
homeScreenButton.hidden = true;
if (topActions) {
  topActions.prepend(shellSettingsButton);
  topActions.insertBefore(homeScreenButton, shellSettingsButton.nextSibling);
}
if (daily) {
  document.getElementById("win-next").textContent = "Daily Pack";
  nextButton.textContent = "Daily Pack";
  document.getElementById("workshops-button").hidden = true;
  levelIndex = dailyLevel;
  if (!hintStepByLevel[levelIndex] && hintCredits < 3) hintCredits = 3; // every daily workbench comes with three free hints
  loadPlacementsFor(levelIndex);
  render();
  showGame();
}
// Every visit lands in play (new look, Dec 2026): a first visit opens puzzle 1 (its new-part card, then the shared
// first-play guide), a returning player their saved puzzle. The menu is behind the home button.
else if (!hasSavedGame) startNewGame();
else showGame();
