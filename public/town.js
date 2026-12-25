// Mack and Pooch's town (engagement roadmap Phase 5): the home page's rendered 2.5D town, one building per game.
// Buildings light up as the player plays: a porch lamp after a first visit, glowing windows after a few cleared
// levels, and festival lights once a game is well loved. Drawn on a canvas at up to 3x with lighting, texture
// and the painted key art on each building's sign; real links sit over each building for taps and keyboards.
// Progress is read on this device only (nt-visits-<game> from analytics.js, cleared levels from nt-treats).

import {NEIGHBORS} from "./story-lines.js";
import {LAST, gameWins, goalText, readRoad, roadState, storyDone, visiting, writeRoad} from "./road.js";
const GAMES = {
  tycoon2: {name: "Network Tycoon 2", short: "Tycoon 2", href: "/tycoon2/", art: "/images/key-art/tycoon2.webp", wall: ["#c9744f", "#9a4f35"], roof: ["#4b5d7a", "#2f3c55"], w: 150, h: 230, d: 60, kind: "tower", save: "networkTycoon2"},
  flow: {name: "Great Flow", short: "Flow", href: "/flow/", art: "/flow/assets/toon/menu-hero.webp", wall: ["#e9dcc2", "#bfae8c"], roof: ["#3f8f8a", "#22615e"], w: 170, h: 130, d: 56, kind: "tank", save: "greatFlowExpedition"},
  paws: {name: "Pawprint Pursuit", short: "Paws", href: "/paws/", art: "/images/key-art/paws.webp", wall: ["#f2c879", "#c99542"], roof: ["#c5483d", "#8e2c25"], w: 160, h: 120, d: 54, kind: "gable", save: "pawprintPursuit"},
  match: {name: "Match Garden", short: "Match", href: "/match/", art: "/images/key-art/match.webp", wall: ["#f3e6ee", "#cdb3c4"], roof: ["#5e9e62", "#3b7140"], w: 170, h: 118, d: 54, kind: "awning", save: "matchGarden"},
  rescue: {name: "Critter Rescue", short: "Rescue", href: "/rescue/", art: "/images/key-art/rescue.webp", wall: ["#9c6a43", "#6e4528"], roof: ["#3d5a45", "#25392b"], w: 160, h: 118, d: 54, kind: "cabin", save: "critterRescue.campaignWins"},
  starlight: {name: "Starlight Tracer", short: "Starlight", href: "/starlight/", art: "/images/key-art/starlight.webp", wall: ["#dfe3f2", "#a9b0cc"], roof: ["#7c87b5", "#4d5683"], w: 150, h: 120, d: 54, kind: "dome", save: "starlightTracer"},
  tangle: {name: "Twinkle Tangle", short: "Tangle", href: "/tangle/", art: "/images/key-art/tangle.webp", wall: ["#8e6ab8", "#64468c"], roof: ["#e0a63c", "#aa7420"], w: 165, h: 128, d: 54, kind: "hall", save: "twinkleTangle"},
  tinker: {name: "Tinker Factory", short: "Tinker", href: "/tinker2/", art: "/images/key-art/tinker.webp", wall: ["#8fa6a0", "#627a74"], roof: ["#7a5a3a", "#523a22"], w: 165, h: 126, d: 56, kind: "factory", save: "tinkerFactory"}
};
// Two layouts in virtual units: [game, x of the front-left ground corner, ground y, scale]. Back rows first.
// Each lists the storybook trail too: a start point, waypoints ([x, y]) and stops (game ids, at each door) in road order.
const LAYOUTS = {
  wide: {W: 1200, H: 640, horizon: 250, snowman: [600, 318, 124], bed: [600, 338, 150], float: [600, 344, 172], stage: [600, 352, 206], crowd: [600, 362, 30, 50], pups: [600, 305, 150], walker: 118, lamps: [], frontLamps: [[304, 582], [603, 582], [901, 582]], spots: [["tycoon2", 40, 300, .9], ["tangle", 250, 300, .9], ["rescue", 790, 300, .9], ["tinker", 1000, 300, .9], ["starlight", 26, 576, 1.12], ["paws", 322, 576, 1.12], ["flow", 624, 576, 1.12], ["match", 920, 576, 1.12]],
    trail: [[18, 612], "starlight", "paws", "flow", "match", [1128, 606], [1184, 500], [1176, 372], "tinker", "rescue", [600, 336], "tangle", "tycoon2"]},
  tall: {W: 600, H: 820, horizon: 175, snowman: [300, 492, 168], bed: [300, 490, 170], float: [300, 496, 186], stage: [300, 496, 216], crowd: [300, 520, 27, 50], pups: [300, 470, 132], walker: 126, lamps: [[222, 585], [380, 585]], spots: [["rescue", 18, 260, .68], ["tangle", 222, 260, .68], ["tycoon2", 420, 260, .68], ["tinker", 14, 520, .78], ["match", 400, 520, .78], ["starlight", 8, 790, .86], ["paws", 205, 790, .86], ["flow", 404, 790, .86]],
    trail: [[18, 814], "starlight", "paws", "flow", [566, 808], [592, 690], [584, 570], "match", [270, 548], "tinker", [22, 500], [12, 362], [26, 292], "rescue", "tangle", "tycoon2"]}
};
// The towns of the story. A chapter (public/road.js) names its place, and chapters that name none are in the home town. Every place has
// the same eight games in the same two layouts; what changes is its folder of pictures (the four backdrops, each house off and on, and
// the scenes), where its chimneys smoke ([x, y] in a house's 1024 x 1536 picture), and away from home the first chapter there (its houses
// stay dark until their stop in it is done) and code, the file that draws what moves there: under(c, s) the trail, over(c, s) the houses.
export const PLACES = {
  town: {dir: "/images/town/", chimneys: {paws: [650, 610], match: [330, 640], rescue: [698, 605]}},
  harbor: {dir: "/images/harbor/", chimneys: {}, first: 8, code: () => import("./harbor.js"), sea: true}, // sea: boats pass behind the houses
  mountain: {dir: "/images/mountain/", chimneys: {paws: [671, 712], match: [312, 589], tinker: [669, 589], flow: [474, 600], rescue: [517, 790]}, first: 15, code: () => import("./mountain.js"), snowy: true} // snowy: dents in the snow for the trail, and a house still under it has another outline than the lit one
};
const nameOf = p => Object.keys(PLACES).find(n => PLACES[n] === p), placeOf = view => PLACES[view?.ch.place] || PLACES.town;
const OX = .62, OY = -.4; // oblique depth: up and to the right, like Network Tycoon's map
// Painted pieces (spec: design/art/town-art-spec.md: four backdrops and each building with lights off and on, in /images/town/).
// On since Gary's painted set landed (Dec 2026); the code-drawn town still shows while a picture loads, and offline.
const PAINTED = true;
const TIER_TEXT = ["new to you", "visited", "lit up", "fully lit"];
const motionOK = () => document.documentElement.dataset.portfolioMotion !== "reduce";

// How lit each building is, 0 to 3, from this device's visits and cleared levels (nothing is sent).
export function townProgress(store = localStorage) {
  const read = key => { try { return JSON.parse(store.getItem(key) || "null"); } catch { return null; } };
  const wins = gameWins(store);
  const out = {};
  for (const [id, g] of Object.entries(GAMES)) {
    const visits = read("nt-visits-" + id), clears = wins[id] || 0;
    const days = visits && Number.isInteger(visits.first) && Number.isInteger(visits.last) ? visits.last - visits.first : 0;
    const seen = !!visits || store.getItem(g.save) !== null;
    out[id] = !seen && !clears ? 0 : clears >= 10 || days >= 7 ? 3 : clears >= 3 || days >= 2 ? 2 : 1;
  }
  return out;
}

// A small tile of soft grain, used as a pattern so walls, roofs and ground read as painted surfaces.
function grainTile(size = 96, strength = 34) {
  const t = document.createElement("canvas"); t.width = t.height = size;
  const c = t.getContext("2d"), img = c.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = Math.random() * strength; }
  c.putImageData(img, 0, 0); return t;
}
// Brick, plank and shingle tiles: drawn once with light and shade, then repeated.
function surfaceTile(kind) {
  const t = document.createElement("canvas"), c = t.getContext("2d");
  if (kind === "brick") { t.width = 40; t.height = 20; c.fillStyle = "#0000"; for (let r = 0; r < 2; r++) for (let i = -1; i < 2; i++) { const x = i * 20 + (r ? 10 : 0), y = r * 10; c.fillStyle = "#ffffff16"; c.fillRect(x + 1, y + 1, 18, 3); c.fillStyle = "#0000002a"; c.fillRect(x, y + 8, 20, 2); c.fillRect(x + 18, y, 2, 10); } }
  else if (kind === "plank") { t.width = 60; t.height = 14; c.fillStyle = "#00000030"; c.fillRect(0, 12, 60, 2); c.fillStyle = "#ffffff18"; c.fillRect(0, 0, 60, 2); c.fillStyle = "#0000001c"; c.fillRect(38, 2, 1.5, 10); }
  else { t.width = 24; t.height = 14; for (let r = 0; r < 2; r++) for (let i = -1; i < 2; i++) { const x = i * 12 + (r ? 6 : 0), y = r * 7; const g = c.createLinearGradient(0, y, 0, y + 7); g.addColorStop(0, "#ffffff22"); g.addColorStop(1, "#00000038"); c.fillStyle = g; c.beginPath(); c.roundRect(x + .5, y, 11, 7, [0, 0, 5, 5]); c.fill(); } }
  return t;
}

// Fills the current path with a two-stop gradient, then grain and an optional surface pattern on top.
function paint(c, x0, y0, x1, y1, from, to, tex) {
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, from); g.addColorStop(1, to);
  c.fillStyle = g; c.fill();
  for (const p of tex) { if (!p) continue; c.save(); c.clip(); c.fillStyle = p; c.globalAlpha = 1; c.fill(); c.restore(); }
}
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); }
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

// The sky, hills, trees and the cobbled square. Evening gold by day, a moonlit night in dark mode.
function drawBackdrop(c, L, night, T) {
  const {W, H, horizon} = L;
  let g = c.createLinearGradient(0, 0, 0, horizon + 60);
  (night ? [["#070d26", 0], ["#18214a", .6], ["#3a3466", 1]] : [["#6688cc", 0], ["#c9a9c4", .5], ["#ffc98f", .85], ["#ffe2b0", 1]]).forEach(([col, s]) => g.addColorStop(s, col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // The sun or moon, with a wide soft glow.
  const sx = W * .82, sy = horizon * (night ? .38 : .7);
  g = c.createRadialGradient(sx, sy, 4, sx, sy, W * .35); g.addColorStop(0, night ? "#fff7da66" : "#fff1c8cc"); g.addColorStop(1, "#fff0");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.beginPath(); c.arc(sx, sy, night ? 26 : 34, 0, 7); g = c.createRadialGradient(sx - 8, sy - 8, 2, sx, sy, 36); g.addColorStop(0, "#fffdf2"); g.addColorStop(1, night ? "#e9e2c4" : "#ffd98c"); c.fillStyle = g; c.fill();
  if (night) { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { c.globalAlpha = .3 + r() * .7; c.fillStyle = "#fff"; c.beginPath(); c.arc(r() * W, r() * horizon, r() * 1.4 + .3, 0, 7); c.fill(); } c.globalAlpha = 1; }
  // Soft clouds: stacked blurred blobs.
  c.save(); c.filter = "blur(10px)"; for (const [x, y, s] of [[.18, .3, 1], [.55, .2, .8], [.4, .5, .7]]) { c.fillStyle = night ? "#5c63a044" : "#ffffffaa"; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(W * x + k * 34 * s, horizon * y + (k % 2) * 8, 46 * s, 18 * s, 0, 0, 7); c.fill(); } } c.restore();
  // Two hill layers with atmospheric fade.
  const hill = (base, amp, seed) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, base - Math.sin(x / W * 5 + seed) * amp - Math.sin(x / W * 13 + seed * 2) * amp * .3); c.lineTo(W, H); c.closePath(); };
  hill(horizon + 10, 26, 1); paint(c, 0, horizon - 30, 0, horizon + 80, night ? "#2a3a5c" : "#8fb59b", night ? "#1b2a40" : "#6f9a7f", [T.grain]);
  // Far-off rooftops on the ridge, softened by distance.
  { let q = 21; const rr = () => (q = q * 16807 % 2147483647) / 2147483647; c.save(); c.globalAlpha = night ? .55 : .4; for (let x = 10; x < W; x += 34 + rr() * 50) { const bw = 18 + rr() * 22, bh = 12 + rr() * 16, by = horizon + 26 - Math.sin(x / W * 5 + 1) * 26; c.fillStyle = night ? "#2f3c66" : "#a7a7c4"; c.fillRect(x, by - bh, bw, bh + 10); c.beginPath(); c.moveTo(x - 3, by - bh); c.lineTo(x + bw / 2, by - bh - 10); c.lineTo(x + bw + 3, by - bh); c.fill(); if (night && rr() > .4) { c.fillStyle = "#ffd27a"; c.fillRect(x + bw * .3, by - bh + 5, 3, 4); } } c.restore(); }
  hill(horizon + 55, 18, 4); paint(c, 0, horizon + 20, 0, horizon + 140, night ? "#22402f" : "#79ad6a", night ? "#173022" : "#5b8f50", [T.grain]);
  // Round shaded trees along the ridge.
  let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const x = r() * W, y = horizon + 34 + r() * 36, rad = 12 + r() * 18; tree(c, x, y, rad, night); }
  if (!night) { c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const a = Math.PI * (.62 + i * .07); g = c.createLinearGradient(sx, sy, sx + Math.cos(a) * W, sy + Math.sin(a) * W); g.addColorStop(0, "#ffe6b018"); g.addColorStop(1, "#ffe6b000"); c.fillStyle = g; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - .025) * W, sy + Math.sin(a - .025) * W); c.lineTo(sx + Math.cos(a + .025) * W, sy + Math.sin(a + .025) * W); c.fill(); } c.restore(); }
  // The town square: cobbles in perspective, lit from the sky.
  const top = horizon + 60;
  c.beginPath(); c.rect(0, top, W, H - top);
  paint(c, 0, top, 0, H, night ? "#3a3a4e" : "#d9c6a2", night ? "#262636" : "#b49a74", [T.grain, T.cobble]);
  // A wide stone path from the middle of town toward the viewer.
  poly(c, [[W * .44, top], [W * .56, top], [W * .78, H], [W * .22, H]]); c.save(); c.globalAlpha = .45; paint(c, 0, top, 0, H, night ? "#5a5a70" : "#f3e3c3", night ? "#3c3c50" : "#d8c29a", [T.grain]); c.restore();
  g = c.createLinearGradient(0, top, 0, top + 40); g.addColorStop(0, night ? "#173022" : "#5b8f50"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.fillRect(0, top, W, 40);
}
// A rounded tree: a dark crown, a lit side and a highlight, with a small trunk.
function tree(c, x, y, rad, night) {
  c.fillStyle = night ? "#2b1d14" : "#6b4a2e"; c.fillRect(x - 2, y, 4, rad * .7);
  let g = c.createRadialGradient(x - rad * .35, y - rad * .45, rad * .1, x, y - rad * .2, rad * 1.1);
  g.addColorStop(0, night ? "#4f7a5c" : "#b5dc87"); g.addColorStop(.55, night ? "#24493a" : "#5f9a4c"); g.addColorStop(1, night ? "#10281e" : "#2f5e33");
  c.fillStyle = g; c.beginPath(); c.arc(x, y - rad * .2, rad, 0, 7); c.fill();
}

// One building: contact shadow, side and front walls, the roof for its kind, windows, door, lamp and painted sign.
// Light sources are pushed to `glows` and added in one pass afterwards so they bloom over everything.
function drawBuilding(c, id, x, y, sc, tier, night, T, img, glows) {
  const g0 = GAMES[id], w = g0.w * sc, h = g0.h * sc, d = g0.d * sc, dx = d * OX, dy = d * OY, lit = tier >= 2;
  const dim = tier === 0 ? .18 : 0, wall0 = mix(g0.wall[0], night ? "#1a1f36" : "#3a3550", dim + (night ? .35 : .05)), wall1 = mix(g0.wall[1], night ? "#0d1022" : "#2a2440", dim + (night ? .4 : .08));
  const tex = g0.kind === "tower" ? T.brick : g0.kind === "cabin" ? T.plank : T.plaster, sun = night ? "#b9c6ff" : "#ffd9a0";
  // Ground shadow: the sun or moon is on the right, so the shadow falls to the front-left, darkest at the wall.
  c.save(); c.filter = `blur(${5 * sc}px)`; c.fillStyle = night ? "#000a" : "#3a200a5c"; poly(c, [[x + 4 * sc, y], [x + w + dx, y + dy], [x + w + dx - 30 * sc, y + dy + 26 * sc], [x - 34 * sc, y + 22 * sc]]); c.fill(); c.restore();
  // Side wall: it faces the light, so it carries the warm rim light (cool moonlight at night).
  poly(c, [[x + w, y], [x + w + dx, y + dy], [x + w + dx, y - h + dy], [x + w, y - h]]);
  paint(c, x + w, 0, x + w + dx, 0, mix(wall0, sun, night ? .08 : .22), mix(wall1, sun, night ? .04 : .1), [T.grain, tex]);
  // Front wall: in soft shade from the left, with ambient shade at the base and a sunlit right edge.
  poly(c, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]]);
  paint(c, 0, y - h, 0, y, mix(wall0, "#000000", .06), mix(wall1, "#000000", .1), [T.grain, tex]);
  let g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "#1a103038"); g.addColorStop(.7, "#1a103000"); g.addColorStop(1, night ? "#b9c6ff1a" : "#ffe2b033"); c.fillStyle = g; c.fill();
  g = c.createLinearGradient(0, y - 26 * sc, 0, y); g.addColorStop(0, "#0000"); g.addColorStop(1, "#00000048"); c.fillStyle = g; c.fillRect(x, y - 26 * sc, w + .5, 26 * sc);
  // Foundation stones, corner trim catching the light, and the soffit shadow under the roof.
  c.beginPath(); c.rect(x - 2 * sc, y - 9 * sc, w + 2 * sc, 9 * sc); paint(c, 0, y - 9 * sc, 0, y, night ? "#5c5e6e" : "#b8ad9c", night ? "#3a3b48" : "#857a6a", [T.grain, T.cobble]);
  poly(c, [[x + w, y - 9 * sc], [x + w + dx, y + dy - 9 * sc], [x + w + dx, y + dy], [x + w, y]]); paint(c, x + w, 0, x + w + dx, 0, night ? "#6a6c7e" : "#cfc4b2", night ? "#4a4b5a" : "#a3977f", [T.grain]);
  c.fillStyle = night ? "#c9d2ff40" : "#fff2d870"; c.fillRect(x + w - 2.5 * sc, y - h, 2.5 * sc, h - 9 * sc);
  c.fillStyle = "#00000026"; c.fillRect(x, y - h, 3 * sc, h - 9 * sc);
  g = c.createLinearGradient(0, y - h, 0, y - h + 14 * sc); g.addColorStop(0, "#00000050"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.fillRect(x, y - h, w, 14 * sc);
  roof(c, g0, x, y, w, h, dx, dy, sc, night, dim, T);
  // Windows: two rows (more on the tower); warm and glowing when lit, cool glass with a reflection when not.
  const rows = g0.kind === "tower" ? 4 : 1, cols = g0.kind === "tower" ? 3 : 2, ww = 22 * sc, wh = 26 * sc;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const wx = g0.kind === "tower" ? x + w * (k + .5) / cols - ww / 2 : (k ? x + w - 16 * sc - ww : x + 16 * sc), wy = g0.kind === "tower" ? y - h + 22 * sc + r * 46 * sc : y - h * .62;
    const on = lit || (tier === 1 && (r + k) % 3 === 0);
    c.beginPath(); c.roundRect(wx, wy, ww, wh, [ww / 2, ww / 2, 2 * sc, 2 * sc]);
    g = c.createLinearGradient(wx, wy, wx + ww, wy + wh);
    if (on) { g.addColorStop(0, "#fff3c4"); g.addColorStop(1, "#ffb04a"); glows.push([wx + ww / 2, wy + wh / 2, 34 * sc, "#ffc35a", night ? .55 : .3, r * 3 + k]); }
    else { g.addColorStop(0, night ? "#2c3a66" : "#9fc2e6"); g.addColorStop(.5, night ? "#18203d" : "#5f7fa8"); g.addColorStop(1, night ? "#101629" : "#3e5a80"); }
    c.fillStyle = g; c.fill(); c.lineWidth = 2.2 * sc; c.strokeStyle = mix(g0.wall[1], "#ffffff", .5); c.stroke();
    c.beginPath(); c.moveTo(wx + ww / 2, wy + 2 * sc); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * .55); c.lineTo(wx + ww, wy + wh * .55); c.lineWidth = 1.4 * sc; c.stroke();
    if (on) { c.fillStyle = "#c2552c55"; c.beginPath(); c.moveTo(wx + 2 * sc, wy + 4 * sc); c.quadraticCurveTo(wx + ww * .3, wy + wh * .5, wx + 2 * sc, wy + wh - 1 * sc); c.lineTo(wx + 2 * sc, wy + 4 * sc); c.fill(); }
    if (g0.kind !== "tower") {
      const sh = mix(g0.roof[0], "#000000", night ? .45 : .1); for (const sx of [wx - 9 * sc, wx + ww + 2 * sc]) { c.beginPath(); c.roundRect(sx, wy + 2 * sc, 7 * sc, wh - 2 * sc, 1.5 * sc); const gs = c.createLinearGradient(sx, 0, sx + 7 * sc, 0); gs.addColorStop(0, mix(sh, "#ffffff", .15)); gs.addColorStop(1, sh); c.fillStyle = gs; c.fill(); c.fillStyle = "#0000002a"; for (let k = 1; k < 4; k++) c.fillRect(sx + 1 * sc, wy + 2 * sc + k * (wh - 2 * sc) / 4, 5 * sc, .9 * sc); }
      c.fillStyle = "#5c3b22"; c.fillRect(wx - 3 * sc, wy + wh, ww + 6 * sc, 4 * sc); c.fillStyle = "#ffffff30"; c.fillRect(wx - 3 * sc, wy + wh, ww + 6 * sc, 1 * sc); if (g0.kind === "awning") flowerBox(c, wx, wy + wh + 4 * sc, ww, sc); }
  }
  // Door with an arched top, a step and a brass knob.
  const dw = 30 * sc, dh = 44 * sc, ddx = x + w / 2 - dw / 2;
  c.beginPath(); c.roundRect(ddx, y - dh, dw, dh, [dw / 2, dw / 2, 0, 0]);
  g = c.createLinearGradient(ddx, 0, ddx + dw, 0); g.addColorStop(0, "#6b4226"); g.addColorStop(1, "#3f2614"); c.fillStyle = g; c.fill();
  c.lineWidth = 3 * sc; c.strokeStyle = mix(g0.wall[1], "#ffffff", .35); c.stroke(); c.fillStyle = "#00000030"; c.fillRect(ddx + dw / 2 - .6 * sc, y - dh + 12 * sc, 1.2 * sc, dh - 12 * sc);
  c.beginPath(); c.arc(ddx + dw / 2, y - dh + dw / 2, dw / 2 - 5 * sc, Math.PI, 0); c.fillStyle = lit ? "#ffd27a" : night ? "#1c2440" : "#7f9cc2"; c.fill();
  c.fillStyle = "#f3c86b"; c.beginPath(); c.arc(ddx + dw * .78, y - dh * .45, 1.8 * sc, 0, 7); c.fill();
  for (const bx of [x + 9 * sc, x + w - 9 * sc]) { const br = 10 * sc, by = y - 4 * sc, gb = c.createRadialGradient(bx + br * .35, by - br * .5, 1, bx, by, br * 1.1); gb.addColorStop(0, night ? "#5b8a6a" : "#b8e08a"); gb.addColorStop(.6, night ? "#24452f" : "#4f8a40"); gb.addColorStop(1, night ? "#0f2418" : "#2a5228"); c.fillStyle = gb; c.beginPath(); c.arc(bx, by, br, Math.PI, 0); c.lineTo(bx + br, y + 1 * sc); c.lineTo(bx - br, y + 1 * sc); c.fill(); }
  c.fillStyle = night ? "#55555f" : "#a59a8a"; c.fillRect(ddx - 4 * sc, y - 3 * sc, dw + 8 * sc, 4 * sc);
  // Porch lamp: on once the game has been visited.
  const lx = ddx + dw + 9 * sc, ly = y - dh * .8;
  c.fillStyle = "#2b2b33"; c.fillRect(lx - 1 * sc, ly - 6 * sc, 2 * sc, 6 * sc);
  c.beginPath(); c.roundRect(lx - 4 * sc, ly, 8 * sc, 10 * sc, 2 * sc); c.fillStyle = tier ? "#ffe39a" : "#55606e"; c.fill();
  if (tier) glows.push([lx, ly + 5 * sc, 40 * sc, "#ffd27a", night ? .7 : .35, 99]);
  // The painted sign: the game's key art in a gold-rimmed medallion above the door.
  const r0 = 25 * sc, cx = x + w / 2, sy2 = y - dh - r0 - (g0.kind === "tower" ? 8 : 6) * sc;
  c.save(); c.shadowColor = "#0007"; c.shadowBlur = 6 * sc; c.shadowOffsetY = 3 * sc; c.beginPath(); c.arc(cx, sy2, r0 + 3 * sc, 0, 7);
  g = c.createLinearGradient(cx - r0, sy2 - r0, cx + r0, sy2 + r0); g.addColorStop(0, "#ffe6a3"); g.addColorStop(.5, "#c99332"); g.addColorStop(1, "#7d5418"); c.fillStyle = g; c.fill(); c.restore();
  if (img?.complete && img.naturalWidth) {
    c.save(); c.beginPath(); c.arc(cx, sy2, r0, 0, 7); c.clip(); if (tier === 0) c.filter = "grayscale(.7) brightness(.75)";
    const ih = img.naturalHeight, iw = img.naturalWidth, side = Math.min(iw, ih) * .78; c.drawImage(img, (iw - side) / 2, (ih - side) / 2 - ih * .04, side, side, cx - r0, sy2 - r0, r0 * 2, r0 * 2);
    c.filter = "none"; g = c.createRadialGradient(cx - r0 * .4, sy2 - r0 * .5, 1, cx, sy2, r0); g.addColorStop(0, "#ffffff40"); g.addColorStop(.6, "#fff0"); g.addColorStop(1, "#0000004d"); c.fillStyle = g; c.fill(); c.restore();
  }
  if (lit) glows.push([cx, sy2, 46 * sc, "#ffe7a6", night ? .35 : .18, 98]);
  // Festival lights along the roofline once a game is well loved.
  if (tier >= 3) for (let i = 0; i <= 8; i++) { const t = i / 8, bx = x + w * t, by = y - h + 6 * sc + Math.sin(t * Math.PI) * 9 * sc, col = ["#ff8b8b", "#ffe07a", "#8fe3ff", "#b9ff9c"][i % 4]; c.fillStyle = col; c.beginPath(); c.arc(bx, by, 2.6 * sc, 0, 7); c.fill(); glows.push([bx, by, 8 * sc, col, .55, i]); }
}
// Roofs and rooftop details for each kind of building.
function roof(c, g0, x, y, w, h, dx, dy, sc, night, dim, T) {
  const r0 = mix(g0.roof[0], night ? "#101426" : "#302a44", dim + (night ? .3 : 0)), r1 = mix(g0.roof[1], night ? "#080a16" : "#1e1a2e", dim + (night ? .35 : 0)), ov = 8 * sc, top = y - h;
  if (["gable", "cabin", "hall", "awning", "factory"].includes(g0.kind)) {
    const rh = (g0.kind === "hall" ? 70 : g0.kind === "factory" ? 44 : 58) * sc, apex = [x + w / 2, top - rh];
    poly(c, [[x + w + ov, top], [x + w + ov + dx, top + dy], [apex[0] + dx, apex[1] + dy], apex]);
    paint(c, x + w, top, apex[0] + dx, apex[1] + dy, r0, r1, [T.grain, T.shingle]);
    poly(c, [[x - ov, top], [x + w + ov, top], apex]);
    paint(c, 0, apex[1], 0, top, mix(g0.wall[0], "#000000", .12 + dim), mix(g0.wall[1], "#000000", .2 + dim), [T.grain]);
    c.lineWidth = 5 * sc; c.lineCap = "round"; c.strokeStyle = r1; c.beginPath(); c.moveTo(x - ov, top + 2 * sc); c.lineTo(apex[0], apex[1]); c.lineTo(x + w + ov, top + 2 * sc); c.stroke();
    c.strokeStyle = "#ffffff38"; c.lineWidth = 1.5 * sc; c.beginPath(); c.moveTo(apex[0], apex[1]); c.lineTo(apex[0] + dx, apex[1] + dy); c.stroke();
    if (g0.kind === "factory") { const cx = x + w * .78 + dx * .6, cy = top + dy * .6 - 10 * sc; c.beginPath(); c.rect(cx - 8 * sc, cy - 46 * sc, 16 * sc, 46 * sc); paint(c, cx - 8 * sc, 0, cx + 8 * sc, 0, "#8a5a3c", "#4e3020", [T.grain, T.brick]); gear(c, x + w / 2, top - rh * .42, 13 * sc, night); }
    if (g0.kind === "awning") { for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x + i * w / 7, top + 6 * sc); c.lineTo(x + (i + 1) * w / 7, top + 6 * sc); c.lineTo(x + (i + .5) * w / 7, top + 18 * sc); c.closePath(); c.fillStyle = i % 2 ? "#fff6ef" : "#e46d8e"; c.fill(); } }
    if (g0.kind === "hall") { c.fillStyle = "#ffe07a"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 4 * sc : 9 * sc; c.lineTo(apex[0] + Math.cos(a) * rr, apex[1] - 8 * sc + Math.sin(a) * rr); } c.fill(); }
    return;
  }
  // Flat roofs: a lit top face and a parapet, then the tower's mast, the tank or the dome.
  poly(c, [[x, top], [x + w, top], [x + w + dx, top + dy], [x + dx, top + dy]]);
  paint(c, x, top, x + dx, top + dy, r0, r1, [T.grain]);
  c.fillStyle = mix(r1, "#000000", .2); c.fillRect(x - 3 * sc, top - 6 * sc, w + 6 * sc, 7 * sc);
  if (g0.kind === "tower") { const mx = x + w * .5 + dx * .5, my = top + dy * .5; c.strokeStyle = night ? "#9aa3b8" : "#5b6478"; c.lineWidth = 3 * sc; c.beginPath(); c.moveTo(mx - 14 * sc, my); c.lineTo(mx, my - 80 * sc); c.lineTo(mx + 14 * sc, my); c.moveTo(mx - 9 * sc, my - 26 * sc); c.lineTo(mx + 9 * sc, my - 26 * sc); c.moveTo(mx - 5 * sc, my - 52 * sc); c.lineTo(mx + 5 * sc, my - 52 * sc); c.stroke(); for (const rr of [14, 24]) { c.strokeStyle = "#ffffff55"; c.lineWidth = 1.5 * sc; c.beginPath(); c.arc(mx, my - 80 * sc, rr * sc, -2.4, -.7); c.stroke(); } }
  if (g0.kind === "tank") { const tx = x + w * .62 + dx * .5, ty = top + dy * .5, tr = 26 * sc; c.strokeStyle = "#5b4a3a"; c.lineWidth = 3 * sc; c.beginPath(); c.moveTo(tx - tr * .7, ty); c.lineTo(tx - tr * .7, ty - 26 * sc); c.moveTo(tx + tr * .7, ty); c.lineTo(tx + tr * .7, ty - 26 * sc); c.stroke(); c.beginPath(); c.rect(tx - tr, ty - 70 * sc, tr * 2, 44 * sc); paint(c, tx - tr, 0, tx + tr, 0, "#7cc6d6", "#2f7d95", [T.plank]); c.beginPath(); c.ellipse(tx, ty - 70 * sc, tr, 8 * sc, 0, 0, 7); c.fillStyle = "#a7e2ec"; c.fill(); c.beginPath(); c.moveTo(tx - tr - 4 * sc, ty - 70 * sc); c.lineTo(tx, ty - 92 * sc); c.lineTo(tx + tr + 4 * sc, ty - 70 * sc); c.closePath(); c.fillStyle = mix(g0.roof[1], "#000000", night ? .4 : 0); c.fill(); }
  if (g0.kind === "dome") { const cx = x + w * .5 + dx * .5, cy = top + dy * .5, rr = w * .42; c.beginPath(); c.arc(cx, cy, rr, Math.PI, 0); c.closePath(); const g = c.createRadialGradient(cx - rr * .4, cy - rr * .7, 2, cx, cy, rr * 1.2); g.addColorStop(0, night ? "#c9d1ff" : "#ffffff"); g.addColorStop(.5, r0); g.addColorStop(1, r1); c.fillStyle = g; c.fill(); c.fillStyle = night ? "#0b0f22" : "#2c3355"; c.beginPath(); c.moveTo(cx - 5 * sc, cy); c.lineTo(cx - 5 * sc, cy - rr * .92); c.lineTo(cx + 5 * sc, cy - rr * .92); c.lineTo(cx + 5 * sc, cy); c.fill(); c.strokeStyle = "#c9a14a"; c.lineWidth = 5 * sc; c.lineCap = "round"; c.beginPath(); c.moveTo(cx, cy - rr * .6); c.lineTo(cx + rr * .55, cy - rr * 1.15); c.stroke(); }
}
// A brass gear with a lit edge (Tinker's sign of the trade).
function gear(c, x, y, r, night) {
  c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, rr = i % 2 ? r : r * 1.28; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
  const g = c.createRadialGradient(x - r * .4, y - r * .4, 1, x, y, r * 1.3); g.addColorStop(0, "#fff0b8"); g.addColorStop(.5, night ? "#a7832f" : "#d9a640"); g.addColorStop(1, "#6e4b12"); c.fillStyle = g; c.fill();
  c.beginPath(); c.arc(x, y, r * .35, 0, 7); c.fillStyle = "#4b3410"; c.fill();
}
// A window box with small shaded flowers.
function flowerBox(c, x, y, w, sc) {
  c.fillStyle = "#7a4e2c"; c.fillRect(x - 2 * sc, y, w + 4 * sc, 6 * sc);
  for (let i = 0; i < 5; i++) { const fx = x + (i + .5) * w / 5, fy = y - 2 * sc, col = ["#ff7aa2", "#ffd65a", "#c38cff"][i % 3]; const g = c.createRadialGradient(fx - 1, fy - 1, .5, fx, fy, 4 * sc); g.addColorStop(0, "#fff"); g.addColorStop(.3, col); g.addColorStop(1, mix(col, "#000000", .3)); c.fillStyle = g; c.beginPath(); c.arc(fx, fy, 3.6 * sc, 0, 7); c.fill(); }
}

// A painted building (art spec: 1024 x 1536, transparent): the building spans x 102 to 922 and its ground line
// is y 1480. The lights-off picture is drawn, then the lights-on picture over it as the player progresses (alone: only one of the two).
function drawPaintedBuilding(c, id, x, y, sc, tier, night, imgs, glows, scene, alone) {
  const g0 = GAMES[id], fw = (g0.w + g0.d * OX) * sc, k = fw / 820, w = 1024 * k, h = 1536 * k, x0 = x - 102 * k, y0 = y - 1480 * k, off = imgs[id + "-off"], on = imgs[id + "-on"];
  if (tier === 0) c.filter = "saturate(.6) brightness(.85)";
  if (!tier || !alone) c.drawImage(off, x0, y0, w, h); c.filter = "none";
  if (tier) { c.globalAlpha = tier === 1 ? .45 : 1; c.drawImage(on, x0, y0, w, h); c.globalAlpha = 1; }
  for (const look of scene ? scene.wear(id).split("+") : []) { const wear = imgs[look + "-" + id]; if (!ready(wear)) continue; if (night) c.filter = scene.id === "snow" ? "brightness(.8) saturate(1.5)" : look === "parade" ? "none" : "brightness(.8)"; c.drawImage(wear, x0, y0, w, h); c.filter = "none"; } // snow on the roof and at the walls, flowers, or flowers and lights
  if (tier >= 2) glows.push([x + fw / 2, y - g0.h * sc * .5, fw * .6, "#ffc35a", night ? .35 : .18, x]);
}
// The painted backdrop: one per layout (wide 2400 x 1280, tall 1200 x 1640, both at 2x the layout), drawn edge to edge.
function drawPaintedBackdrop(c, L, img) { c.drawImage(img, 0, 0, L.W, L.H); }
const ready = im => im?.complete && im.naturalWidth > 0;

// Draws the whole town into an offscreen canvas; the animation pass only adds glow and fireflies on top.
function renderStatic(L, tiers, night, scale, imgs, done, box, scene, land) {
  const cv = document.createElement("canvas"); cv.width = Math.round(box.VW * scale); cv.height = Math.round(box.VH * scale);
  const c = cv.getContext("2d"); c.scale(scale, scale);
  const plain = "backdrop-" + (L === LAYOUTS.tall ? "tall" : "wide") + "-" + (night ? "night" : "day"), dressed = scene && imgs[scene.sky + "-" + plain], bd = ready(dressed) ? dressed : imgs[plain];
  const sky = extend(c, L, box, ready(bd) ? bd : null, night, ready(dressed) && scene.sky === "parade"); c.translate(box.ox, box.oy);
  const glows = [], T = {grain: c.createPattern(grainTile(), "repeat"), plaster: c.createPattern(grainTile(160, 22), "repeat"), brick: c.createPattern(surfaceTile("brick"), "repeat"), plank: c.createPattern(surfaceTile("plank"), "repeat"), shingle: c.createPattern(surfaceTile("shingle"), "repeat"), cobble: c.createPattern(cobbleTile(night), "repeat")};
  const backdrop = bd;
  if (ready(backdrop)) drawPaintedBackdrop(c, L, backdrop); else drawBackdrop(c, L, night, T);
  if (box.oy > 0 && sky.startsWith("rgb")) { const f = c.createLinearGradient(0, 0, 0, L.H * .14); f.addColorStop(0, sky); f.addColorStop(1, sky.replace("rgb", "rgba").replace(")", ",0)")); c.fillStyle = f; c.fillRect(0, 0, L.W, L.H * .14); } // the painted sky fades into the colour above it
  drawTrail(c, L, done, night, scene?.id === "snow" || land?.snowy);
  const building = (id, x, y, sc) => ready(imgs[id + "-off"]) && ready(imgs[id + "-on"]) ? drawPaintedBuilding(c, id, x, y, sc, tiers[id], night, imgs, glows, scene, land?.snowy) : drawBuilding(c, id, x, y, sc, tiers[id], night, T, imgs[id], glows);
  const spots = L.spots.slice().sort((a, b) => a[2] - b[2]);
  const back = spots.filter(s => s[2] < L.pups[1] + 20), front = spots.filter(s => s[2] >= L.pups[1] + 20);
  for (const [id, x, y, sc] of back) building(id, x, y, sc);
  if (!ready(backdrop)) hedge(c, L, back[0]?.[2] || L.horizon + 60, night);
  if (scene?.id !== "festival") for (const [x, y] of L.lamps) lamp(c, x, y, night, glows);
  for (const [id, x, y, sc] of front) building(id, x, y, sc);
  for (const [x, y] of L.frontLamps || []) lamp(c, x, y, night, glows);
  light(c, L, night, box);
  // By the sea: the houses once more on their own, so boats in the bay pass behind them.
  // On the mountain: only the rows in front of the square, as they look now, so the pond and the cable car station stand behind them.
  let cover = null; if (land?.snowy) { cover = document.createElement("canvas"); cover.width = cv.width; cover.height = cv.height; const m = cover.getContext("2d"); m.scale(scale, scale); m.translate(box.ox, box.oy); for (const [id, x, y, sc] of front) if (ready(imgs[id + "-off"]) && ready(imgs[id + "-on"])) drawPaintedBuilding(m, id, x, y, sc, tiers[id], night, imgs, [], null, true); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-in"; m.drawImage(cv, 0, 0); }
  if (land?.sea) { cover = document.createElement("canvas"); cover.width = cv.width; cover.height = cv.height; const m = cover.getContext("2d"); m.scale(scale, scale); m.translate(box.ox, box.oy); for (const [id, x, y, sc] of spots) if (ready(imgs[id + "-off"])) drawPaintedBuilding(m, id, x, y, sc, 1, night, imgs, []); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-in"; m.drawImage(cv, 0, 0); }
  return {cv, glows, cover};
}
// The map fills the whole home screen: the town keeps its layout in the middle, and the space around it continues the
// painted scene: the sky's own colour fades up above it, the ground is mirrored below it, the sides are mirrored.
function extend(c, L, {VW, VH, ox, oy}, img, night, dusk) {
  let sky = night ? "#1a2350" : "#7fb8ec";
  if (img) { try { const t = document.createElement("canvas"); t.width = t.height = 1; const x = t.getContext("2d", {willReadFrequently: true}); x.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * .03, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; sky = `rgb(${d[0]},${d[1]},${d[2]})`; } catch {} }
  const g = c.createLinearGradient(0, 0, 0, oy + 4); g.addColorStop(0, night ? "#0b1030" : dusk ? "#1b1250" : "#5f9fe0"); g.addColorStop(1, sky); c.fillStyle = g; c.fillRect(0, 0, VW, oy + 4);
  c.fillStyle = night ? "#262636" : "#c9a27a"; c.fillRect(0, oy + L.H - 4, VW, VH - oy - L.H + 4);
  if (!img) return sky; const iw = img.naturalWidth, ih = img.naturalHeight, e = VH - oy - L.H, s = ox;
  if (e > 0) { c.save(); c.translate(ox, oy + L.H); c.scale(1, -1); const h = Math.min(e, L.H * .45); c.drawImage(img, 0, ih * (1 - h / L.H), iw, ih * h / L.H, 0, -h, L.W, h); c.restore(); }
  if (s > 0) for (const side of [0, 1]) { c.save(); c.translate(side ? ox + L.W : ox, oy); c.scale(-1, 1); const w = Math.min(s, L.W * .45); c.drawImage(img, side ? iw * (1 - w / L.W) : 0, 0, iw * w / L.W, ih, side ? -w : 0, 0, w, L.H); c.restore(); }
  return sky;
}
// A row of shaded bushes along the back row's ground line, with gaps where the buildings' doors are.
function hedge(c, L, y, night) {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let x = -10; x < L.W + 10; x += 22 + r() * 14) {
    if (L.spots.some(([id, bx, by, sc]) => by === y && Math.abs(x - (bx + GAMES[id].w * sc / 2)) < 26 * sc)) continue;
    const rad = 9 + r() * 8, cy = y + 6;
    const g = c.createRadialGradient(x - rad * .35, cy - rad * .5, 1, x, cy, rad * 1.1); g.addColorStop(0, night ? "#4b7558" : "#a9d67c"); g.addColorStop(.6, night ? "#22442f" : "#5a9446"); g.addColorStop(1, night ? "#0f2418" : "#2e5a2e");
    c.fillStyle = g; c.beginPath(); c.arc(x, cy, rad, Math.PI, 0); c.lineTo(x + rad, cy + 4); c.lineTo(x - rad, cy + 4); c.fill();
  }
}
// An iron street lamp; it glows softly by day and brightly at night.
function lamp(c, x, y, night, glows) {
  c.save(); c.filter = "blur(3px)"; c.fillStyle = "#0004"; c.beginPath(); c.ellipse(x, y, 12, 3, 0, 0, 7); c.fill(); c.restore();
  let g = c.createLinearGradient(x - 3, 0, x + 3, 0); g.addColorStop(0, "#5a5f6e"); g.addColorStop(1, "#22252e"); c.fillStyle = g; c.fillRect(x - 2.5, y - 78, 5, 78); c.fillRect(x - 6, y - 4, 12, 4);
  c.beginPath(); c.moveTo(x - 9, y - 80); c.lineTo(x + 9, y - 80); c.lineTo(x + 6, y - 98); c.lineTo(x - 6, y - 98); c.closePath();
  g = c.createLinearGradient(0, y - 98, 0, y - 80); g.addColorStop(0, "#fff7cf"); g.addColorStop(1, "#ffbf5a"); c.fillStyle = g; c.fill();
  c.fillStyle = "#2a2d36"; c.beginPath(); c.moveTo(x - 11, y - 98); c.lineTo(x + 11, y - 98); c.lineTo(x, y - 108); c.closePath(); c.fill(); c.fillRect(x - 10, y - 81, 20, 3);
  glows.push([x, y - 89, night ? 70 : 40, "#ffd27a", night ? .6 : .3, x]);
}
// Scene light: a warm wash from the sun or moon and a soft vignette, so the town sits in one light.
function light(c, L, night, box) {
  const {W, H} = L, all = () => c.fillRect(-box.ox, -box.oy, box.VW, box.VH); // the whole view, so the sky above the painting has no seam
  c.save(); c.globalCompositeOperation = "soft-light";
  let g = c.createRadialGradient(W * .82, L.horizon * .6, 10, W * .7, H * .4, W * .9); g.addColorStop(0, night ? "#9fb0ff66" : "#ffd89acc"); g.addColorStop(1, night ? "#00001466" : "#40204066");
  c.fillStyle = g; all(); c.restore();
  g = c.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .45, W / 2, H * .5, Math.max(W, H) * .75); g.addColorStop(0, "#0000"); g.addColorStop(1, night ? "#00000080" : "#2a140a40");
  c.fillStyle = g; all();
}
// Cobblestones: rounded stones with a lit top edge, drawn once.
function cobbleTile(night) {
  const t = document.createElement("canvas"); t.width = 48; t.height = 24; const c = t.getContext("2d");
  for (const [x, y, w] of [[1, 1, 21], [24, 1, 22], [-11, 13, 21], [12, 13, 22], [36, 13, 22]]) { c.beginPath(); c.roundRect(x, y, w, 10, 5); c.fillStyle = night ? "#ffffff0a" : "#ffffff1c"; c.fill(); c.strokeStyle = night ? "#00000033" : "#5a442a26"; c.lineWidth = 1.2; c.stroke(); }
  return t;
}
// The storybook trail (the home road, public/road.js): the start, waypoints and doors of a layout smoothed into one
// path (Catmull-Rom), sampled every few units, with the distance along it of each stop's door. Cached per layout.
const doorOf = (L, id) => { const p = L.spots.find(q => q[0] === id); return p && [p[1] + GAMES[id].w * p[3] / 2, p[2] + 10 * p[3]]; };
function trailOf(L) {
  if (L.path) return L.path;
  const P = L.trail.map(p => typeof p === "string" ? doorOf(L, p) : p), pts = [], at = {};
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, n = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 6));
    if (typeof L.trail[i] === "string") at[L.trail[i]] = pts.length;
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3); pts.push([f(0), f(1)]); }
  }
  pts.push(P[P.length - 1]); at[L.trail[L.trail.length - 1]] = pts.length - 1;
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (L.path = {pts, d, len: d[d.length - 1], stop: Object.fromEntries(Object.entries(at).map(([id, i]) => [id, d[i]])), k: L.W < 900 ? .85 : 1});
}
// A point on the trail and its heading, `dist` units from the start.
function along(T, dist) { dist = Math.max(0, Math.min(T.len, dist)); let lo = 0, hi = T.d.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.d[m] < dist) lo = m; else hi = m; } const a = T.pts[lo], b = T.pts[hi], k = (dist - T.d[lo]) / ((T.d[hi] - T.d[lo]) || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
// A pawprint path (main pad and four toes, toes pointing up, about 9 units wide) at the origin.
function pawPath(c) { c.beginPath(); c.moveTo(0, 4.6); c.bezierCurveTo(-2.9, 4.6, -4.3, 3.3, -3.9, 1.5); c.bezierCurveTo(-3.5, -.3, -1.6, -.7, 0, -.7); c.bezierCurveTo(1.6, -.7, 3.5, -.3, 3.9, 1.5); c.bezierCurveTo(4.3, 3.3, 2.9, 4.6, 0, 4.6); c.closePath(); for (const [tx, ty, r] of [[-3.7, -2, -.4], [-1.35, -4, -.12], [1.35, -4, .12], [3.7, -2, .4]]) { c.moveTo(tx + 1.3, ty); c.ellipse(tx, ty, 1.3, 1.65, r, 0, 7); } }
// Paw sprites, painted once at high resolution and stamped along the trail: "gold" is a glossy candy-gold print with a
// dark rim, a lit top and a specular shine; "dent" is a print pressed into the ground (dark hollow, lit lower lip), in a
// day or night tint; "halo" is a soft warm glow laid under gold prints as light.
const PAW_SPRITES = {};
function pawSprite(kind) {
  if (PAW_SPRITES[kind]) return PAW_SPRITES[kind]; const N = 96, cv = document.createElement("canvas"); cv.width = cv.height = N; const c = cv.getContext("2d"); c.translate(N / 2, N / 2); c.scale(N / 13, N / 13);
  if (kind === "halo") { const g = c.createRadialGradient(0, 0, 0, 0, 0, 6.4); g.addColorStop(0, "rgba(255,214,90,.75)"); g.addColorStop(.45, "rgba(255,180,40,.3)"); g.addColorStop(1, "rgba(255,170,30,0)"); c.fillStyle = g; c.fillRect(-6.5, -6.5, 13, 13); }
  else if (kind === "gold") {
    c.save(); c.translate(.25, .7); pawPath(c); c.filter = "blur(.5px)"; c.fillStyle = "rgba(70,30,0,.45)"; c.fill(); c.restore(); // contact shadow
    pawPath(c); c.lineJoin = "round"; c.lineWidth = 1.1; c.strokeStyle = "#7a3a06"; c.stroke(); // thick soft outline
    const g = c.createLinearGradient(-2, -5.5, 2, 4.8); g.addColorStop(0, "#fff3b0"); g.addColorStop(.35, "#ffd34d"); g.addColorStop(.75, "#f5a41c"); g.addColorStop(1, "#d97a06"); c.fillStyle = g; c.fill();
    c.save(); pawPath(c); c.clip(); c.lineWidth = .9; c.strokeStyle = "rgba(255,120,0,.55)"; c.translate(.35, .45); pawPath(c); c.stroke(); c.restore(); // warm rim light on the lower edge
    c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.ellipse(-1.2, .6, 1.5, .6, -.35, 0, 7); for (const [tx, ty] of [[-3.95, -2.45], [-1.55, -4.55], [1.15, -4.55], [3.45, -2.45]]) { c.moveTo(tx + .45, ty); c.ellipse(tx, ty, .45, .3, -.4, 0, 7); } c.fill(); // glossy shine
  } else {
    const night = kind === "dent-night", snow = kind.startsWith("dent-snow"), tint = (a, b) => { c.fillStyle = kind === "dent-snow-night" ? b : a; };
    if (snow) { // a print in fresh snow: a pushed-up rim catching the light, blue shade in the hollow
      c.save(); c.translate(.1, .6); c.lineJoin = "round"; pawPath(c); c.lineWidth = 1.3; c.strokeStyle = kind === "dent-snow" ? "rgba(255,255,255,.95)" : "rgba(214,228,255,.55)"; c.stroke(); c.restore();
      pawPath(c); tint("rgba(98,138,204,.85)", "rgba(28,42,100,.85)"); c.fill(); c.save(); pawPath(c); c.clip(); c.translate(0, 1); pawPath(c); tint("rgba(160,192,238,.9)", "rgba(66,88,160,.8)"); c.fill(); c.restore(); return (PAW_SPRITES[kind] = cv);
    }
    c.save(); c.translate(0, .55); pawPath(c); c.fillStyle = night ? "rgba(190,175,240,.38)" : "rgba(255,244,214,.75)"; c.fill(); c.restore(); // lit lower lip
    pawPath(c); c.fillStyle = night ? "rgba(18,12,40,.7)" : "rgba(120,52,14,.62)"; c.fill();
    c.save(); pawPath(c); c.clip(); c.translate(0, .9); pawPath(c); c.fillStyle = night ? "rgba(60,48,100,.55)" : "rgba(170,105,55,.55)"; c.fill(); c.restore(); // soft floor of the hollow
  }
  return (PAW_SPRITES[kind] = cv);
}
// Where the pawprints fall along the trail: a walking gait, left and right feet in turn, each a little off the centre
// line and turned slightly out. Cached per layout.
const pawSize = T => T.k < 1 ? 30 : 22; // a print's width in layout units: about 20 CSS pixels on a phone and on a desktop
function pawSteps(T) { if (T.steps) return T.steps; const out = [], s = pawSize(T), stride = s * 1.55; for (let d = s * .6, i = 0; d < T.len - s * .3; d += stride, i++) { const [x, y, a] = along(T, d), side = i % 2 ? 1 : -1; out.push({d, x: x - Math.sin(a) * side * s * .36, y: y + Math.cos(a) * side * s * .36, a: a + side * .14, i}); } return (T.steps = out); }
// Stamps one paw sprite on the ground: squashed a little for the town's downward view, `s` the print's width, `a` its
// heading, `pop` a scale for pops (1 at rest).
function stampPaw(c, sprite, p, s, alpha = 1, pop = 1) { if (alpha <= 0 || pop <= 0) return; c.save(); c.globalAlpha = Math.min(1, alpha); c.translate(p.x, p.y); c.scale(1, .78); c.rotate(p.a + Math.PI / 2); c.scale(pop, pop); c.drawImage(sprite, -s / 2, -s / 2, s, s); c.restore(); }
// Draws the trail under the buildings: no painted road, just pawprints. Prints pressed into the ground mark the way
// ahead; as far as Mack and Pooch have walked (`done`, a distance) they shine as glossy gold.
function drawTrail(c, L, done, night, snow) {
  if (!L.trail) return; const T = trailOf(L), s = pawSize(T), dent = pawSprite("dent" + (snow ? "-snow" : "") + (night ? "-night" : "")), gold = pawSprite("gold");
  for (const p of pawSteps(T)) stampPaw(c, p.d <= done ? gold : dent, p, p.d <= done ? s * 1.08 : s, p.d <= done ? 1 : night ? .85 : .8);
}
// A four-point sparkle, added as light.
function twinkle(c, x, y, r, a, col = "255,246,200") {
  if (r <= 0 || a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r * 1.4); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  c.fillStyle = `rgba(255,255,240,${a})`; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
}
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// A roof-top anchor for a building in layout units.
function roofTop(L, id) { const spot = L.spots.find(s => s[0] === id); if (!spot) return null; const [, x, y, sc] = spot, g = GAMES[id]; return [x + (g.w + g.d * OX) * sc / 2, y - g.h * sc * (id === "tycoon2" ? 1.08 : 1.15)]; }
// Draws the network wires: a soft sagging cable from each wired building to the Tycoon tower, glowing gold, with bright
// pulses running toward the tower (still when motion is reduced, so `now` is 0).
function drawWires(c, L, wired, now, night) {
  const hub = roofTop(L, "tycoon2"); if (!hub || !wired.length) return;
  c.save(); c.lineCap = "round";
  for (const [i, id] of wired.entries()) {
    const a = roofTop(L, id); if (!a) continue; const dx = a[0] - hub[0], mx = (a[0] + hub[0]) / 2 + (dx < 0 ? -1 : 1) * Math.max(0, 150 - Math.abs(dx)) * 1.3, my = Math.min(a[1], hub[1]) - 40 - Math.abs(a[0] - hub[0]) * .08;
    const path = () => { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, hub[0], hub[1]); };
    path(); c.strokeStyle = night ? "#ffcf4d33" : "#ffb32a2a"; c.lineWidth = 6; c.stroke();
    path(); c.strokeStyle = night ? "#ffe28a99" : "#ffd04a99"; c.lineWidth = 1.8; c.stroke();
    for (const [x, y] of [a, hub]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = "#fff4c2"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#b8791a"; c.stroke(); }
    if (now) { c.globalCompositeOperation = "lighter"; for (let k = 0; k < 2; k++) { const t = (now / 1700 + i * .37 + k * .5) % 1, u = 1 - t, px = u * u * a[0] + 2 * u * t * mx + t * t * hub[0], py = u * u * a[1] + 2 * u * t * my + t * t * hub[1], g = c.createRadialGradient(px, py, 0, px, py, 14); g.addColorStop(0, "#fffbe8"); g.addColorStop(.4, "#ffd257cc"); g.addColorStop(1, "#ffd25700"); c.fillStyle = g; c.fillRect(px - 14, py - 14, 28, 28); } c.globalCompositeOperation = "source-over"; }
  }
  c.restore();
}
// Chapter prizes, drawn over the town once won: lantern strings between neighbouring roofs (chapter 1), bunting
// flags between the lanterns (chapter 2), fireworks in the sky (chapter 3), the northern lights (chapter 4, drawAurora: every night, and by day in the snow) and flower
// garlands along the strings (chapter 5, with drawPetals). They sway and burst while motion is on.
const LANTERN = ["#ff6b5a", "#ffc93a", "#ff9a3a", "#7fd8ff"], FLAG = ["#ff5a7a", "#ffd23a", "#4ac8ff", "#7be06a", "#b07aff"], FIRE = ["255,130,160", "255,220,100", "130,215,255", "160,255,150", "215,160,255"];
function strings(L) { const rows = {}, out = []; for (const p of L.spots) (rows[p[2]] ||= []).push(p); for (const r of Object.values(rows)) { r.sort((a, b) => a[1] - b[1]); for (let i = 0; i < r.length - 1; i++) out.push([roofTop(L, r[i][0]), roofTop(L, r[i + 1][0])]); } return out; }
function drawPrizes(c, L, won, t, night, bits) {
  if (!won) return; const k = trailOf(L).k;
  for (const [si, [a, b]] of strings(L).entries()) {
    const mx = (a[0] + b[0]) / 2, my = Math.max(a[1], b[1]) + 22 + Math.abs(b[0] - a[0]) * .07, q = u => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * my + u * u * b[1]];
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b[0], b[1]); c.strokeStyle = night ? "#ffffff66" : "#5a3a1a99"; c.lineWidth = 1.5; c.stroke();
    if (won >= 5 && ready(bits)) { const m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (9 * k)); if (night) c.filter = "brightness(.8)"; for (const leaf of [1, 0]) for (let i = 1; i < m; i++) { const [x, y] = q(i / m), r = (leaf ? 10 : i % 3 ? 5 : 7.5) * k; if (!leaf && i % 2) continue; c.save(); c.translate(x, y + (leaf ? 2 * k : (hash(i + si * 9) - .5) * 5 * k)); c.rotate(leaf ? (i % 2 ? .7 : -.7) : Math.sin(t * 1.5 + i) * .15 + i); c.drawImage(bits, leaf ? 0 : 96 * (1 + (i / 2 + si) % 5 | 0), 0, 96, 96, -r, -r, r * 2, r * 2); c.restore(); } c.filter = "none"; }
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (won >= 2 ? 20 : 34)));
    for (let i = 1; i < n; i++) { const [x0, y] = q(i / n), sway = Math.sin(t * 2.1 + i * .9 + si) * 2.6 * k, x = x0 + sway;
      if (won >= 2 && i % 2) { c.fillStyle = FLAG[(i + si) % 5]; c.beginPath(); c.moveTo(x0 - 6.5 * k, y); c.lineTo(x0 + 6.5 * k, y); c.lineTo(x + sway, y + 16 * k); c.closePath(); c.fill(); c.fillStyle = "#ffffff55"; c.beginPath(); c.moveTo(x0 - 6.5 * k, y); c.lineTo(x0, y); c.lineTo(x + sway * .5, y + 9 * k); c.fill(); continue; }
      const ly = y + 8 * k, col = LANTERN[(i + si) % 4], g = c.createRadialGradient(x, ly, 0, x, ly, 22 * k); g.addColorStop(0, col + (night ? "b0" : "70")); g.addColorStop(1, col + "00");
      c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(x - 22 * k, ly - 22 * k, 44 * k, 44 * k); c.globalCompositeOperation = "source-over";
      c.strokeStyle = "#5a3a1a"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.lineTo(x, ly - 7 * k); c.stroke();
      c.fillStyle = col; c.beginPath(); c.roundRect(x - 5.5 * k, ly - 6.5 * k, 11 * k, 14 * k, 5 * k); c.fill(); c.fillStyle = "#fff9"; c.fillRect(x - 3 * k, ly - 4 * k, 2.2 * k, 9 * k); c.fillStyle = "#4a2e12"; c.fillRect(x - 3.5 * k, ly - 8.5 * k, 7 * k, 2.6 * k); c.fillRect(x - 3 * k, ly + 7 * k, 6 * k, 2 * k);
    }
  }
  if (won >= 3) drawBursts(c, L, t, k, won);
}
// Fireworks over the roofs, more of them from the Grand Festival on.
function drawBursts(c, L, t, k, won) {
  if (!t) return; c.globalCompositeOperation = "lighter";
  for (const lag of won >= 7 ? [0, .23, .47, .71] : [0, .47]) { const cyc = t / 1.9 + lag, b = Math.floor(cyc), age = (cyc - b) * 1.9; if (age > 1.35) continue; const cx = L.W * (.12 + .76 * hash(b + lag * 7)), cy = L.horizon * (.28 + .42 * hash(b * 3 + lag)), col = FIRE[Math.floor(hash(b * 5 + lag) * 5)], sp = 1 - Math.exp(-age * 3.2), fade = 1 - age / 1.35;
    if (age < .12) twinkle(c, cx, cy, 16 * k, 1 - age / .12, col);
    for (let i = 0; i < 22; i++) { const an = i / 22 * Math.PI * 2; twinkle(c, cx + Math.cos(an) * 66 * k * sp, cy + Math.sin(an) * 66 * k * sp + 24 * age * age, 2.6 * k * fade + 1.2, fade, col); } }
  c.globalCompositeOperation = "source-over";
}
// Northern lights (chapter 4's prize): slow curtains of green, teal and pink across the top of the sky, added as light. Each
// is a row of soft upright rays whose foot follows a wave; stronger at night, a pastel shimmer by day.
let rays = null;
function drawAurora(c, L, box, t, night) {
  if (!rays) rays = ["90,255,170", "80,220,255", "255,120,220"].map(col => { const r = document.createElement("canvas"); r.width = 32; r.height = 128; const x = r.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.62, `rgba(${col},.5)`); g.addColorStop(.9, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 32, 128); const m = x.createLinearGradient(0, 0, 32, 0); m.addColorStop(0, "#0000"); m.addColorStop(.5, "#000"); m.addColorStop(1, "#0000"); x.globalCompositeOperation = "destination-in"; x.fillStyle = m; x.fillRect(0, 0, 32, 128); return r; });
  const top = -box.oy, room = L.horizon * .62 + box.oy, w = box.VW, n = 46; c.save(); c.globalCompositeOperation = night ? "lighter" : "source-over";
  for (const [k, ray] of rays.entries()) for (let i = 0; i <= n; i++) {
    const u = i / n, x = -box.ox + u * w, foot = top + room * (.62 + k * .13 + .13 * Math.sin(u * 5.2 + t * .22 + k * 1.9) + .05 * Math.sin(u * 13 - t * .4 + k)), h = room * (.5 + .14 * Math.sin(u * 9 + t * .35 + k * 2.3)), a = (night ? .5 : .34) * (.45 + .55 * Math.sin(u * 7.3 - t * .5 + k * 2.1) ** 2) * Math.sin(Math.min(1, u * 5, (1 - u) * 5) * Math.PI / 2) * (.75 + .25 * Math.sin(i * 2.7 + t * 1.3));
    c.globalAlpha = Math.max(0, a); c.drawImage(ray, x - w / n * 1.7, foot - h, w / n * 3.4, h);
  }
  c.restore();
}
// Falling snow over the whole view: soft round flakes, near ones bigger and faster, swaying as they come down.
let flake = null;
function drawSnowfall(c, box, t, k) {
  if (!flake) { flake = document.createElement("canvas"); flake.width = flake.height = 32; const x = flake.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "#fff"); g.addColorStop(.45, "#fffffff0"); g.addColorStop(1, "#fff0"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  for (let i = 0; i < 90; i++) { const near = hash(i * 3 + 1) ** 2, r = (2.2 + near * 5.2) * k, sp = 24 + near * 46, y = (hash(i * 7 + 2) * (box.VH + 30) + t * sp) % (box.VH + 30) - 15, x = (hash(i * 5 + 3) * box.VW + Math.sin(t * .6 + i) * 16 + t * 7) % box.VW; c.globalAlpha = .55 + near * .4; c.drawImage(flake, x - box.ox - r, y - box.oy - r, r * 2, r * 2); }
  c.globalAlpha = 1;
}
// Blossom petals on the breeze (chapter 5's prize, and a few while it lasts): each tumbles as it drifts down and across.
function drawPetals(c, box, t, k, bits, n, night) {
  if (!ready(bits)) return; c.save(); if (night) c.globalAlpha = .75;
  for (let i = 0; i < n; i++) { const near = hash(i * 3 + 1), r = (4.5 + near * 5) * k, H = box.VH + 40, W = box.VW + 40, y = (hash(i * 7 + 2) * H + t * (15 + near * 20)) % H - 20, x = (hash(i * 5 + 3) * W + t * (12 + near * 12) + Math.sin(t * .8 + i) * 22) % W - 20; c.save(); c.translate(x - box.ox, y - box.oy); c.rotate(t * (.5 + near) + i); c.scale(1, .35 + .65 * Math.abs(Math.sin(t * 1.4 + i * 2))); c.drawImage(bits, 576 + i % 3 * 96, 0, 96, 96, -r, -r, r * 2, r * 2); c.restore(); }
  c.restore();
}
// A butterfly that loops round a house in bloom, wings beating.
function drawButterfly(c, L, id, im, t, i, night) {
  const s = L.spots.find(p => p[0] === id); if (!s || !ready(im)) return; const g = GAMES[id], w = (g.w + g.d * OX) * s[3], h = g.h * s[3], u = t * .55 + i * 1.9, r = 9.5 * trailOf(L).k + 1.5, x = s[1] + w * (.5 + .52 * Math.sin(u)), y = s[2] - h * (.42 + .3 * Math.sin(u * 1.7 + i)) + Math.sin(t * 5 + i) * 2;
  c.save(); if (night) c.filter = "brightness(.85)"; c.translate(x, y); c.rotate(Math.cos(u) * .3); c.scale(.45 + .55 * Math.abs(Math.sin(t * 7 + i * 2)), 1); c.drawImage(im, -r, -r, r * 2, r * 2); c.restore();
}
// Chimneys (in each house's 1024 x 1536 picture) that smoke in the snow once their stop is done.
function drawSmoke(c, L, id, t, night, chimneys, big = 1) {
  const s = L.spots.find(p => p[0] === id), at = chimneys[id]; if (!s || !at) return; const g = GAMES[id], k = (g.w + g.d * OX) * s[3] / 820, x = s[1] + (at[0] - 102) * k, y = s[2] + (at[1] - 1480) * k;
  for (let i = 0; i < 5; i++) { const ph = (t * .16 + i / 5 + hash(at[0])) % 1, r = (14 + ph * 52) * k * 1.5 * big, px = x + (Math.sin(ph * 5 + i) * 14 + ph * 46) * k * big, py = y - ph * 230 * k * big, gr = c.createRadialGradient(px - r * .25, py - r * .3, 0, px, py, r); gr.addColorStop(0, night ? "#d5def8" : "#ffffff"); if (big > 1) gr.addColorStop(.5, night ? "#b9c6eecc" : "#f3f7ffd9"); gr.addColorStop(1, night ? "#8a98cc00" : "#dfe8f800"); c.globalAlpha = Math.min(1, ph * 6) * Math.min(1, (1 - ph) * (big > 1 ? 1.25 : .85)); c.fillStyle = gr; c.fillRect(px - r, py - r, r * 2, r * 2); }
  c.globalAlpha = 1;
}
// The finished float `s` seconds into its ride: it joins the trail by the square, then goes round and round it, Pip and Bruno
// waving from the stage, golden sparks behind the wheels. At the end of the trail it slips out of sight and comes round again.
function drawFloat(c, L, imgs, night, s, k) {
  const T = trailOf(L), [sx, sy] = L.float; if (!T.gate) { let best = 1e9; for (let d = 0; d < T.len; d += 6) { const [x, y] = along(T, d), q = Math.hypot(x - sx, y - sy); if (q < best) { best = q; T.gate = d; } } }
  const lap = T.len + 160 * k, raw = (T.gate + s * 46 * k) % lap, d = Math.min(raw, T.len), [x, y0, a] = along(T, d), S = L.walker * 1.12, y = y0 + 6 * k, flip = Math.cos(a) > .15;
  const fade = Math.min(1, s / 1.2, raw / (60 * k), Math.max(0, (T.len - raw) / (60 * k))), bob = Math.sin(s * 7) * .7 * k; if (fade <= 0) return;
  c.save(); c.globalAlpha = fade; c.translate(x, y); const g = c.createRadialGradient(0, 0, 0, 0, 0, S * .5); g.addColorStop(0, "#1c103c90"); g.addColorStop(1, "#1c103c00"); c.save(); c.scale(1, .2); c.fillStyle = g; c.fillRect(-S / 2, -S / 2, S, S); c.restore();
  if (flip) c.scale(-1, 1); c.rotate(Math.sin(s * 3.1) * .012); c.filter = night ? "brightness(.95)" : "none"; c.drawImage(imgs["float-8"], -S / 2, -S * .985 + bob, S, S);
  for (const [n, px, ph] of [["bruno", -.125, 0], ["pip-cheer", .125, 1.6]]) { const im = imgs[n], z = S * (n === "bruno" ? .3 : .34), hop = Math.abs(Math.sin(s * 4 + ph)) * 5 * k; if (!ready(im)) continue; c.drawImage(im, px * S - z / 2 + S * .02, -S * .985 + S * .56 - z - hop + bob, z, z); }
  c.filter = "none"; c.globalCompositeOperation = "lighter"; const h = c.createRadialGradient(0, -S * .9, 0, 0, -S * .9, S * .3); h.addColorStop(0, "#ffe08a88"); h.addColorStop(1, "#ffe08a00"); c.fillStyle = h; c.fillRect(-S * .3, -S * 1.2, S * .6, S * .6);
  for (let i = 0; i < 7; i++) { const u = (s * .7 + i / 7) % 1; twinkle(c, S * (.42 + u * .45), -S * (.06 + hash(i) * .3 + u * .12), 6 * k * Math.sin(u * Math.PI), Math.sin(u * Math.PI)); } c.restore();
}
// The festival crowd (chapter 7): the neighbors whose stops are done, dancing in front of the stage, each to their own beat.
function drawCrowd(c, L, imgs, night, who, t, k) {
  const [cx, cy, gap, size] = L.crowd;
  for (const [i, id] of who.entries()) { const im = imgs["dance-" + id]; if (!ready(im)) continue; const side = i % 2 ? 1 : -1, slot = side * (Math.floor(i / 2) + .5), x = cx + slot * gap * 1.02, y = cy + (3.5 - Math.abs(slot)) * 3.4 * k, z = size * (id === "paws" ? 1.12 : id === "rescue" ? .84 : 1), b = t ? Math.sin(t * 4.6 + i * 1.3) : 0, hop = Math.max(0, b) * 7 * k;
    c.save(); c.translate(x, y); c.fillStyle = night ? "#0008" : "#2a1a0a59"; c.beginPath(); c.ellipse(0, 0, z * .4 * (1 - hop / 60), z * .09, 0, 0, 7); c.fill(); c.translate(0, -hop + 2 * k); c.rotate(t ? Math.sin(t * 2.3 + i * 1.3) * .1 : 0); c.scale(1 - b * .03, 1 + b * .04); if (night) c.filter = "brightness(.92)"; c.drawImage(im, -z / 2, -z, z, z); c.restore(); }
}
// Music rising from the bandstand once the instruments are in: gold notes that sway up and fade.
let notes = null;
function drawMusic(c, x, y, h, t) {
  if (!notes) notes = ["♪", "♫"].map(ch => { const n = document.createElement("canvas"); n.width = n.height = 64; const q = n.getContext("2d"), g = q.createLinearGradient(0, 8, 0, 56); g.addColorStop(0, "#fff6c4"); g.addColorStop(.5, "#ffc928"); g.addColorStop(1, "#f08a10"); q.font = "bold 50px system-ui,sans-serif"; q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; q.lineWidth = 9; q.strokeStyle = "#5a2a08"; q.strokeText(ch, 32, 34); q.fillStyle = g; q.fillText(ch, 32, 34); return n; });
  for (let i = 0; i < 6; i++) { const u = (t * .26 + i / 6) % 1, r = h * .062, s = i % 2 ? 1 : -1; c.save(); c.globalAlpha = Math.sin(u * Math.PI); c.translate(x + s * h * (.3 + u * .34) + Math.sin(t * 2 + i * 2) * h * .03, y - h * (.3 + u * .75)); c.rotate(Math.sin(t * 2.4 + i) * .25); c.drawImage(notes[i % 2], -r, -r, r * 2, r * 2); c.restore(); }
}
// The festival sky (chapter 7, and its prize): hot-air balloons drifting over by day, paper lanterns floating up by night.
function drawFestivalSky(c, L, box, t, k, im, night, won) {
  if (!ready(im)) return; const W = box.VW, top = -box.oy, room = L.horizon + box.oy;
  if (!night) return void Array.from({length: won ? 3 : 1}, (_, i) => { const h = [104, 74, 58][i] * k, x0 = L === LAYOUTS.wide ? box.ox + 170 : 0, x = x0 + (W * [.16, .78, .5][i] + t * [5, 3.4, 2.4][i] * k) % (W - x0 + h * 2) - h, a = x0 ? Math.min(1, Math.max(0, (x - x0) / h)) : 1, y = top + room * [.4, .3, .52][i] + Math.sin(t * .6 + i * 2) * 5 * k; c.globalAlpha = a; c.drawImage(im, i * 240, 0, 240, 320, x - box.ox - h * .375, y - h / 2, h * .75, h); c.globalAlpha = 1; }); // on the wide map they come out from behind the tower
  c.save(); for (let i = 0; i < (won ? 18 : 6); i++) { const near = hash(i * 3 + 5), h = (13 + near * 20) * k, H = room * 1.15, y = top + H - (hash(i * 7 + 3) * H + t * (5 + near * 8) * k) % H, x = hash(i * 5 + 9) * W - box.ox + Math.sin(t * .4 + i * 2) * 12 * k, a = Math.min(1, (y - top + h) / (50 * k), (top + H - y) / (60 * k)); if (a <= 0) continue;
    c.globalAlpha = a; c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(x, y, 0, x, y, h * 1.5); g.addColorStop(0, "#ffa94088"); g.addColorStop(1, "#ffa94000"); c.fillStyle = g; c.fillRect(x - h * 1.5, y - h * 1.5, h * 3, h * 3); c.globalCompositeOperation = "source-over"; c.save(); c.translate(x, y); c.rotate(Math.sin(t * .7 + i) * .09); c.drawImage(im, 720, 0, 240, 320, -h * .375, -h / 2, h * .75, h); c.restore(); }
  c.restore();
}
// Shooting stars over the parade: one every couple of seconds, streaking down across the sky.
function drawShootingStars(c, L, box, t, k) {
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (const lag of [0, .55]) { const cyc = t / 3.1 + lag, n = Math.floor(cyc), u = (cyc - n) * 3.4; if (u > 1) continue; const x = -box.ox + box.VW * (.25 + .75 * hash(n * 3 + lag)), y = -box.oy + (L.horizon * .5 + box.oy) * hash(n * 7 + lag), q = u * 190 * k, hx = x - q, hy = y + q * .42, l = 70 * k * Math.sin(u * Math.PI), g = c.createLinearGradient(hx, hy, hx + l, hy - l * .42); g.addColorStop(0, `rgba(255,250,225,${Math.sin(u * Math.PI)})`); g.addColorStop(1, "rgba(255,214,140,0)"); c.strokeStyle = g; c.lineWidth = 2.6 * k; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + l, hy - l * .42); c.stroke(); twinkle(c, hx, hy, 8 * k * Math.sin(u * Math.PI), Math.sin(u * Math.PI)); }
  c.restore();
}
// Mack and Pooch on the trail, `w.d` along it: a soft shadow, a hop in each step while they walk (facing the way they
// go), a little bounce now and then while they wait at the next stop, and cheering poses when they arrive.
function drawWalker(c, L, imgs, night, w, t) {
  const T = trailOf(L), S = L.walker * (L === LAYOUTS.tall ? 1 : 1), [x0, y, a] = along(T, w.d), x = Math.max(S * .5, Math.min(L.W - S * .5, x0)), flip = w.moving && Math.cos(a) < -.2;
  c.save(); c.filter = "blur(4px)"; c.fillStyle = night ? "#0009" : "#2a1a0a55"; c.beginPath(); c.ellipse(x, y, S * .5, S * .09, 0, 0, 7); c.fill(); c.restore();
  for (const [key, off, ph] of [["mack", -.24, 0], ["pooch", .24, 1.7]]) {
    const pose = w.cheer ? "cheer" : "wave", im = ready(imgs[key + "-" + pose]) ? imgs[key + "-" + pose] : imgs[key]; if (!ready(im)) continue;
    const hop = (w.moving ? Math.abs(Math.sin(w.d / 15 + ph)) * 10 : t ? Math.max(0, Math.sin(t * 2.3 + ph)) ** 14 * 11 : 0) * T.k, sz = S * .64, px = x + off * S - sz / 2, py = y - sz * .96 - hop;
    c.save(); if (flip) { c.translate(x * 2, 0); c.scale(-1, 1); } if (night) c.filter = "brightness(.86) saturate(.92)";
    c.drawImage(im, px, py, sz, sz); c.filter = "none"; if (dressing && imgs["wear-" + key]) dressing.drawWorn(c, key + "-" + (im === imgs[key] ? "wave" : pose), px, py, sz, imgs["wear-" + key]); if (dressing && imgs["hat-" + key]) dressing.drawWorn(c, key + "-" + (im === imgs[key] ? "wave" : pose), px, py, sz, imgs["hat-" + key], true); c.restore();
  }
}
// Mack and Pooch dancing on the festival stage, feet at (x, y), each `z` tall, in whatever they wear.
function drawPups(c, x, y, z, imgs, night, t) {
  for (const [n, side] of [["mack", -1], ["pooch", 1]]) { const im = imgs[n + "-cheer"]; if (!ready(im)) continue; const px = x + side * z * .52, hop = t ? Math.abs(Math.sin(t * 3.4 + side)) * z * .08 : 0; c.save(); c.fillStyle = "#2a100066"; c.beginPath(); c.ellipse(px, y, z * .32, z * .06, 0, 0, 7); c.fill(); c.translate(px, y - hop); c.rotate(t ? Math.sin(t * 2.6 + side) * .07 : 0); if (night) c.filter = "brightness(.95)"; c.drawImage(im, -z / 2, -z * .96, z, z); c.filter = "none"; if (dressing && imgs["wear-" + n]) dressing.drawWorn(c, n + "-cheer", -z / 2, -z * .96, z, imgs["wear-" + n]); if (dressing && imgs["hat-" + n]) dressing.drawWorn(c, n + "-cheer", -z / 2, -z * .96, z, imgs["hat-" + n], true); c.restore(); }
}
// Mack and Pooch's closet (public/closet.js), loaded only when it is open: what each pup wears in town.
let dressing = null;
const STATE_TEXT = {done: "Done", next: "Up next, Mack and Pooch are waiting here", open: "Open now", later: "Later on the trail"};

// Mounts the town into `root` (a section holding .town-stage with a canvas and links).
export function mountTown(root) {
  const stage = root.querySelector(".town-stage"), canvas = stage.querySelector("canvas"), c = canvas.getContext("2d");
  const imgs = {}; let built = null, layoutKey = "", raf = 0, visible = false, last = 0, pop = null, view = null, walk = null, plan = null, fade = null, man = {n: -1, t0: 0};
  const load = (key, src) => { const im = new Image(); im.decoding = "async"; im.onload = im.onerror = () => schedule(); im.src = src; imgs[key] = im; };
  for (const [id, g] of Object.entries(GAMES)) load(id, g.art);
  // The pictures of the place the current chapter is in; moving on to another place lets go of the last one's.
  let place = null, extra = null; const settle = () => {
    const p = placeOf(view); if (p === place) return; root.dataset.place = nameOf(p); extra = null; p.code?.().then(m => { if (place === p) { extra = m; schedule(); } }).catch(() => {}); if (place) for (const [key, im] of Object.entries(imgs)) if (im.src.includes(place.dir)) delete imgs[key]; place = p; if (!PAINTED) return;
    for (const id of Object.keys(GAMES)) for (const state of ["off", "on"]) load(id + "-" + state, p.dir + id + "-" + state + ".webp"); for (const f of ["wide", "tall"]) for (const t of ["day", "night"]) load("backdrop-" + f + "-" + t, p.dir + "backdrop-" + f + "-" + t + ".webp"); };
  load("mack", "/images/companions/mack-wave.webp"); load("pooch", "/images/companions/pooch-wave.webp"); load("mack-cheer", "/images/companions/mack-cheer.webp"); load("pooch-cheer", "/images/companions/pooch-cheer.webp");
  let prized = null; const prizes = () => { if (dressing && prized) dressing.givePrizes(Object.keys(prized).filter(n => /^\d+$/.test(n)).map(Number)); };
  // The pups wear their closet picks; a change in the closet redraws the town.
  const dress = () => { if (!dressing) return; for (const pup of ["mack", "pooch"]) for (const [slot, item] of [["wear-", dressing.wornBy(pup)], ["hat-", dressing.hatOn(pup)]]) if (item) load(slot + pup, dressing.itemSrc(item.id)); else delete imgs[slot + pup]; schedule(); };
  import("./treats.js").then(t => t.closetLive() && import("./closet.js")).then(m => { if (m) { dressing = m; dress(); addEventListener("nt:closet", dress); prizes(); } }).catch(() => {});
  let pending = 0;
  const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => build()); };
  // The road as the map shows it (public/road.js): the chapter on the trail, the stop Mack and Pooch stand before
  // (pos; the chapter's length once they reach the tower), the first stop not yet done (target) and chapters won.
  const roadView = () => { try { const st = roadState(); const away = LAST[visiting()]; if (away) { const ch = st.chapters[away - 1], n = ch.stops.length; return {st, ch, target: n, pos: n, won: away}; } const ch = st.current, target = ch.complete ? ch.stops.length : ch.stops.findIndex(s => !s.done); return {st, ch, target, pos: target, won: st.chapters.filter(x => x.complete).length}; } catch { return null; } };
  const stateOf = (v, i) => { const s = v.ch.stops[i]; return s.done && (i < v.pos || i >= v.target) ? "done" : i === v.pos ? "next" : i < v.target || v.ch.open.some(o => o.game === s.game) ? "open" : "later"; };
  const finished = v => v.ch.stops.filter((s, i) => stateOf(v, i) === "done").map(s => s.game);
  // What a place's own drawing file (public/harbor.js, public/mountain.js) needs to know to draw a frame.
  const sceneView = (v, now, t, k) => ({L: built.L, tall: built.L === LAYOUTS.tall, box: built.box, t, now, night: built.night, k, ch: v.ch, won: v.won, lit: v.st.chapters[19]?.complete, line: v.st.chapters[20]?.complete, done: finished(v), smoke: (id, night) => drawSmoke(c, built.L, id, t, night, place.chimneys, 1.7), snow: () => drawSnowfall(c, built.box, t, k), next: v.ch.stops[v.pos]?.game, cover: built.cover, spots: built.L.spots.map(([id, x, y, sc]) => { const g = GAMES[id], w = (g.w + g.d * OX) * sc, h = g.h * sc * (id === "tycoon2" ? 1.1 : 1.35); return [id, x + w / 2, y - h * .46, w, h]; }), image: name => { want(name, name); return ready(imgs[name]) ? imgs[name] : null; }});
  const approach = (L, v, i) => { const T = trailOf(L); return i >= v.ch.stops.length ? T.len : T.stop[v.ch.stops[i].game] - 46 * T.k; };
  // The stop badge on a house (its mark drawn by CSS from data-n, so the link's text stays its name): a gold check once done, a glowing number up next or open, a quiet number later.
  const setStop = (a, v, i) => { const s = v.ch.stops[i], st = stateOf(v, i); a.dataset.stop = st; a.querySelector(".town-stop").dataset.n = st === "done" ? "✓" : String(s.n); a.setAttribute("aria-label", a.dataset.name + ". Trail stop " + s.n + ": " + (st === "done" ? s.how : goalText(s)) + ". " + STATE_TEXT[st] + "."); };
  // The season (a chapter's scene, public/road.js): the town wears snow for all of Snow day (chapter 4), spring for the Garden party
  // (chapter 5), a starry evening for the parade (chapter 6), and for the Grand Festival (chapter 7) spring by day and the parade's
  // sky by night. Its pictures are fetched only then: the backdrop
  // in use and a layer for each house. Snow lies on every house; flowers cover a house once its stop is done; stars and lamps replace the flowers; at the festival a house has both.
  const want = (key, src) => { if (!imgs[key]) load(key, place.dir + src + ".webp"); };
  const wrap = (L, night) => {
    const id = place === PLACES.town ? view?.ch.scene : "", fest = id === "festival", sky = fest ? night ? "parade" : "spring" : id; if (!id) return null; const b = "backdrop-" + (L === LAYOUTS.tall ? "tall" : "wide") + "-" + (night ? "night" : "day"), done = view.ch.stops.filter((s, i) => stateOf(view, i) === "done").map(s => s.game);
    const wear = g => fest ? done.includes(g) ? "spring+parade" : "parade" : id === "snow" || done.includes(g) ? id : id === "parade" ? "spring" : "", all = [[sky, b], ...Object.keys(GAMES).flatMap(g => fest ? [["parade", g], ["spring", g]] : id === "parade" ? [[id, g], ["spring", g]] : [[id, g]])]; for (const [d, n] of all) want(d + "-" + n, d + "/" + n);
    return all.every(([d, n]) => ready(imgs[d + "-" + n])) ? {id, sky, key: sky + id + Object.keys(GAMES).map(wear).join(), wear} : null;
  };
  // What grows in the square, a piece for each stop done: the snowman, the festival flower bed, the parade float or the bandstand. A new piece arrives with a springy squash.
  const drawGrowing = (L, now, night, moving) => {
    const [file, spot] = {snow: ["snow/snowman-", "snowman"], spring: ["spring/bed-", "bed"], parade: ["parade/float-", "float"], festival: ["festival/stage-", "stage"]}[view.ch.scene], bed = spot !== "snowman", place = L[spot], pic = n => spot + "-" + n;
    const n = view.ch.stops.filter((s, i) => stateOf(view, i) === "done").length; if (!n) return void (man = {n, t0: 0});
    if (n !== man.n) { if (man.n >= 0 && n > man.n && moving) { man = {n, t0: now, was: man.n}; const j = J(); if (j) { const [x, y, h] = place, p = client(L, [x, y - h * .5]); setTimeout(() => { j.burst(p, {count: 12, size: 8}); j.play("pop"); }, 380); } } else man = {n, t0: 0}; }
    want(pic(n), file + n); const a = man.t0 ? (now - man.t0) / 1000 : 9; let im = imgs[pic(n)]; if (!ready(im) || a < .38) im = imgs[pic(man.was ?? n)]; if (!ready(im)) return;
    const [x, y, h] = place, w = bed ? h : h * .75, b = a > .38 && a < 1.5 ? Math.exp(-(a - .38) * 4.5) * Math.cos((a - .38) * 15) * .16 : 0, lean = moving ? Math.sin(now / 1400) * (spot === "bed" ? .012 : spot === "snowman" ? .008 : 0) : 0;
    c.save(); c.translate(x, y); c.transform(1 + b, 0, lean, 1 - b, 0, 0); c.filter = night ? spot === "float" || spot === "stage" ? "brightness(.93)" : "brightness(.84) saturate(1.15)" : "brightness(1.07)"; if (spot === "float" || spot === "stage") { const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .5); g.addColorStop(0, "#1c103c88"); g.addColorStop(1, "#1c103c00"); c.save(); c.translate(0, -h * .05); c.scale(1, .22); c.fillStyle = g; c.fillRect(-w / 2, -w / 2, w, w); c.restore(); } c.drawImage(im, -w / 2, -h, w, h); c.restore();
    if (moving && view.ch.complete) for (let i = 0; i < 3; i++) { const ph = (now / 2600 + i / 3) % 1; c.globalCompositeOperation = "lighter"; twinkle(c, x + (hash(i + 4) - .5) * w * .9, y - h * (.35 + .6 * hash(i * 3)), 7 * Math.sin(ph * Math.PI), Math.sin(ph * Math.PI)); c.globalCompositeOperation = "source-over"; }
  };
  // The parade (chapter 6's prize): from the next chapter on the float rolls round the trail with Pip and Bruno on board, whenever
  // Mack and Pooch are standing still. Still pictures leave it out.
  let roll = null; const rolling = (v, now, moving) => {
    if (!moving || walk || plan || v.won < 6) { roll = null; return false; }
    want("float-8", "parade/float-8"); want("pip-cheer", "festival/pip-cheer"); if (!imgs.bruno) load("bruno", NEIGHBORS.tycoon2.img); roll ||= {t0: now + 1500}; return now >= roll.t0 && ready(imgs["float-8"]);
  };
  // Once the festival is complete Mack and Pooch leave the trail for the stage.
  const onStage = v => !walk && !plan && v.ch.scene === "festival" && v.ch.complete;
  // Today's favor, fetched only once the story is done: its neighbor looks out over their house, asking.
  let thread = null; if (readRoad().paid[LAST.mountain]) import("./golden-line.js").then(m => { thread = m.goldenLine; schedule(); }).catch(() => {}); // the golden line reaches the home town once the whole story is over
  let favor = null; if (storyDone()) import("./favors.js").then(m => { favor = m.favorToday(); layoutKey = ""; schedule(); }).catch(() => {});
  // Builds the links for the current layout, sized in percent so they track the canvas.
  const links = (L, tiers, {VW, VH, ox, oy}) => {
    stage.querySelectorAll(".town-door").forEach(a => a.remove()); const asking = place === PLACES.town && view?.ch.complete && favor && !favor.done ? favor : null;
    for (const [id, x, y, sc] of L.spots) {
      const g = GAMES[id], w = g.w * sc + g.d * sc * OX, h = g.h * sc + 70 * sc, below = 30 * sc, a = document.createElement("a");
      a.className = "town-door" + (tiers[id] ? "" : " is-new"); a.href = g.href; a.dataset.game = id;
      a.dataset.name = (g.name.includes(g.short) ? g.name : g.short + ", " + g.name) + ", " + TIER_TEXT[tiers[id]]; a.setAttribute("aria-label", a.dataset.name); // the name starts with what the sign shows
      Object.assign(a.style, {left: ((x + ox) / VW * 100) + "%", top: ((y - h + oy) / VH * 100) + "%", width: (w / VW * 100) + "%", height: (Math.min(h + below, L.H - y + h) / VH * 100) + "%"});
      a.innerHTML = `<span class="town-stop" aria-hidden="true"></span><span class="town-name">${g.short}<i class="town-pips" aria-hidden="true">${[1, 2, 3].map(n => `<b class="${tiers[id] >= n ? "on" : ""}"></b>`).join("")}</i></span>`;
      const i = view ? view.ch.stops.findIndex(s => s.game === id) : -1; if (i >= 0) setStop(a, view, i); else a.querySelector(".town-stop").remove();
      if (asking?.game === id) { a.classList.add("is-asking"); a.insertAdjacentHTML("beforeend", `<span class="town-ask" aria-hidden="true"><img src="${NEIGHBORS[id].img}" alt=""></span>`); a.setAttribute("aria-label", `${a.dataset.name}. ${NEIGHBORS[id].name} asks for a favor: ${asking.text}.`); } // today's favor (public/favors.js)
      a.addEventListener("click", e => tapDoor(e, a, id));
      stage.append(a);
    }
    const n = Object.values(tiers).filter(Boolean).length, note = root.querySelector(".town-note");
    if (note) note.textContent = n ? `${n} of 8 buildings lit. Follow the trail, or tap any house to play.` : "Follow the trail from house to house, or tap any house to play.";
  };
  // A tap on a building (feel kit, public/juice.js): the building springs up, sparkles burst and a pop plays, then the
  // game opens a moment later. Modified clicks, reduced motion and pages without the kit open the game straight away.
  const tapDoor = (e, a, id) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const J = window.NTJuice; if (!J) return;
    // A ripple of light rolls out across the ground from the door, a soft puff of stars lifts off the roof and a few
    // twinkles linger, while the building itself squashes and springs (drawPop).
    const r = a.getBoundingClientRect(), d = built && doorOf(built.L, id), door = d ? client(built.L, d) : {x: r.left + r.width / 2, y: r.bottom - r.height * .1}; J.play("pop");
    J.ring?.(door, {r: Math.max(64, r.width * .62), r0: 8, squash: .34, ttl: .8, echo: true}); J.burst({x: r.left + r.width / 2, y: r.top + r.height * .35}, {count: 8, power: 210, size: 8}); J.sparkle?.(a, {count: 6, size: 8, over: .5});
    if (J.reduced()) return;
    e.preventDefault(); pop = {id, t0: performance.now()}; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    setTimeout(() => location.assign(a.href), 380);
  };
  // Draws the tapped building again over the town, scaled up from its base with a springy wobble (never below full
  // size, so the still picture underneath stays hidden).
  const drawPop = (now, L, night) => {
    const k = (now - pop.t0) / 460, spot = L.spots.find(s => s[0] === pop.id); if (k >= 1 || !spot) { pop = null; return; }
    // A smooth spring: a quick wide squash (k < .14), a tall stretch up, then a damped settle that never dips below 0.
    const [id, x, y, sc] = spot, g = GAMES[id], fw = (g.w + g.d * OX) * sc, sq = k < .14 ? Math.sin(k / .14 * Math.PI) * .07 : 0, u = Math.max(0, k - .1), a = Math.max(0, Math.sin(Math.min(1, u / .22) * Math.PI / 2) * Math.exp(-4.2 * Math.max(0, u - .22)) * Math.cos(Math.max(0, u - .22) * 11)) * .11;
    if (!(ready(imgs[id + "-off"]) && ready(imgs[id + "-on"]))) return;
    c.save(); c.translate(x + fw / 2, y); c.scale(1 + a * .55 + sq, 1 + a * 1.25); c.translate(-(x + fw / 2), -y); if ("filter" in c) c.filter = `brightness(${1 + .22 * Math.exp(-5 * k)})`;
    drawPaintedBuilding(c, id, x, y, sc, built.lit[id], night, imgs, [], built.scene, place.snowy); c.restore();
  };
  // Renders the town for the current width, theme and progress.
  const build = () => {
    // The stage is the whole home screen: a tall town for portrait screens, a wide one otherwise, centered in a view box
    // (VW x VH layout units) shaped like the stage.
    const sw = stage.clientWidth || 1200, sh = stage.clientHeight || 640, L = sw / sh < 1.05 ? LAYOUTS.tall : LAYOUTS.wide, night = document.documentElement.classList.contains("dark-mode"), tiers = townProgress();
    const asp = sw / sh, VW = Math.max(L.W, L.H * asp), VH = Math.max(L.H, L.W / asp), box = {VW, VH, ox: (VW - L.W) / 2, oy: (VH - L.H) * .42}; // a little more room below, for the Play button
    const dpr = Math.min(3, window.devicePixelRatio || 1), scale = Math.min(sw * dpr / VW, 2400 / VW); stage.dataset.layout = L === LAYOUTS.tall ? "tall" : "wide";
    if (!view) view = roadView();
    settle();
    canvas.width = Math.round(VW * scale); canvas.height = Math.round(VH * scale);
    // Away from home the houses are dark, in the fog or under the snow, until their own stop is done, whatever has been played before.
    const bay = place !== PLACES.town, lit = bay ? Object.fromEntries(Object.keys(GAMES).map(g => [g, view.ch.n > place.first || finished(view).includes(g) ? 3 : 0])) : tiers;
    const done = view ? approach(L, view, view.pos) : 0, scene = wrap(L, night), was = built, look = scene?.key || (bay ? JSON.stringify(lit) : undefined);
    built = {...renderStatic(L, lit, night, scale, imgs, done, box, scene, place), bay, look, lit, L, scale, night, tiers, done, box, scene, snow: scene?.id === "snow", spring: scene?.id === "spring", parade: scene?.id === "parade", fest: scene?.id === "festival"};
    if (was && was.look !== look && was.L === L && was.night === night && motionOK()) fade = {cv: was.cv, t0: performance.now()}; // the season settles over the town, and each house bursts into flower
    if (fade && (fade.cv.width !== built.cv.width || fade.cv.height !== built.cv.height)) fade = null;
    const key = Math.round(VW) + "x" + Math.round(VH) + (L === LAYOUTS.tall) + JSON.stringify(tiers) + (view ? view.ch.n + "-" + view.pos + "-" + view.target : ""); if (key !== layoutKey) { layoutKey = key; links(L, tiers, box); }
    frame(performance.now(), true);
  };
  // Client position of a layout point, for the feel kit's bursts.
  const client = (L, [x, y]) => { const r = stage.getBoundingClientRect(), b = built.box; return {x: r.left + (x + b.ox) / b.VW * r.width, y: r.top + (y + b.oy) / b.VH * r.height}; };
  // One frame: the static town, then pulsing light blooms and fireflies, the trail's moving light, the next stop's
  // glow, twinkles over finished houses, the chapter prizes and Mack and Pooch (still frames when motion is reduced).
  const frame = (now, force) => {
    if (!built) return;
    if (!force && !pop && !walk && now - last < 45) { raf = requestAnimationFrame(frame); return; }
    last = now; const {cv, glows, L, scale, night} = built, moving = motionOK(), t = moving ? now / 1000 : 0, T = trailOf(L), k = T.k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); if (fade) { const a = 1 - (now - fade.t0) / 2200; if (a > 0) { c.globalAlpha = Math.min(1, a); c.drawImage(fade.cv, 0, 0); c.globalAlpha = 1; } else fade = null; } c.setTransform(scale, 0, 0, scale, built.box.ox * scale, built.box.oy * scale);
    const bay = built.bay && extra && view ? sceneView(view, now, t, k) : null; if (bay) extra.under(c, bay);
    c.globalCompositeOperation = "lighter";
    for (const [x, y, r, col, a, seed] of glows) { const p = a * (moving ? .85 + .15 * Math.sin(t * 2 + seed) : 1), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col + Math.round(p * 255).toString(16).padStart(2, "0")); g.addColorStop(1, col + "00"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    if (!built.snow && !built.bay && (night || moving)) for (let i = 0; i < 14; i++) { const fx = (i * 97 % L.W) + Math.sin(t * .7 + i) * 18, fy = L.horizon + 70 + (i * 53 % (L.H - L.horizon - 90)) + Math.cos(t * .9 + i * 2) * 10, fa = (night ? .8 : .35) * (.5 + .5 * Math.sin(t * 3 + i * 1.7)); const g = c.createRadialGradient(fx, fy, 0, fx, fy, 7); g.addColorStop(0, "#fff6a8" + Math.round(fa * 255).toString(16).padStart(2, "0")); g.addColorStop(1, "#fff6a800"); c.fillStyle = g; c.fillRect(fx - 7, fy - 7, 14, 14); }
    if (moving) for (let i = 0; i < 9; i++) { const ph = (t / 3.4 + hash(i)) % 1; twinkle(c, L.W * hash(i * 7 + Math.floor(t / 3.4 + hash(i))), L.horizon * (.15 + .7 * hash(i * 3 + 1)), 5 * k * Math.sin(ph * Math.PI), .9 * Math.sin(ph * Math.PI)); } // sky glints
    const v = view, wd = walk ? walk.d : v ? approach(L, v, v.pos) : 0;
    if (v) {
      // The pawprint trail comes alive. While the pups walk, a fresh gold print pops up behind them at every step with a
      // puff of dust and a glint. Standing still, light runs along the gold prints behind them, and a line of glowing
      // prints steps out one by one ahead of them, past the house they wait at to the stop after, then fades and starts again.
      const steps = pawSteps(T), ps = pawSize(T), gold = pawSprite("gold"), halo = pawSprite("halo"), nextD = !walk && v.pos + 1 < v.ch.stops.length ? T.stop[v.ch.stops[v.pos + 1].game] : 0; // ahead: on to the stop after the one they wait at
      if (moving) { const sh = (t * 260 * k) % (wd + 300 * k) - 150 * k; for (const p of steps) { if (p.d > wd) break; const near = 1 - Math.abs(p.d - sh) / (90 * k); if (near > 0) stampPaw(c, halo, p, ps * 2, near * (night ? 1 : .8)); else if (night) stampPaw(c, halo, p, ps * 1.6, .28); } }
      else if (night) for (const p of steps) { if (p.d > wd) break; stampPaw(c, halo, p, ps * 1.6, .28); }
      const ahead = nextD > wd + 10 ? steps.filter(p => p.d > wd && p.d < nextD - 8 * k) : [], gap = .2, cyc = ahead.length * gap + 1.6;
      if (ahead.length) for (const [j, p] of ahead.entries()) { const age = moving ? (t % cyc) - j * gap : 1; if (age < 0) continue; const f = moving ? Math.max(0, 1 - Math.max(0, age - .5) / 1.1) : .55; stampPaw(c, halo, p, ps * 1.8, f * .9); }
      if (walk && wd > built.done) for (const p of steps) { if (p.d <= built.done) continue; if (p.d > wd) break; const age = (wd - p.d) / (ps * 1.55); if (age < 1.2) stampPaw(c, halo, p, ps * 2.4 * (1 - age / 1.2 * .5), 1 - age / 1.2); }
      c.globalCompositeOperation = "source-over";
      if (ahead.length) for (const [j, p] of ahead.entries()) { const age = moving ? (t % cyc) - j * gap : 1; if (age < 0) continue; const f = moving ? Math.max(0, 1 - Math.max(0, age - .5) / 1.1) : .5, pop = moving ? (age < .25 ? Math.sin(age / .25 * Math.PI / 2) * 1.25 : 1 + .25 * Math.max(0, 1 - (age - .25) / .2)) : 1; stampPaw(c, gold, p, ps, f, pop); }
      if (walk && wd > built.done) for (const p of steps) { if (p.d <= built.done) continue; if (p.d > wd) break; const age = (wd - p.d) / (ps * 1.55); if (age < .9) { c.save(); c.globalAlpha = (1 - age / .9) * .5; c.fillStyle = night ? "#cfc6f0" : "#e9cfa4"; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(p.x + (hash(p.i * 3 + q) - .5) * 16 * k * (1 + age), p.y - (2 + age * 8 + q * 2) * k, (2.5 + age * 4) * k, 0, 7); c.fill(); } c.restore(); } stampPaw(c, gold, p, ps * 1.08, 1, age < .35 ? Math.sin(Math.min(1, age / .25) * Math.PI / 2) * (1.3 - Math.max(0, age - .25) * 3) : 1); }
      c.globalCompositeOperation = "lighter";
      if (walk && wd > built.done) for (let i = 0; i < 4; i++) { const [x, y] = along(T, wd - 10 - hash(i + Math.floor(now / 90)) * 50); twinkle(c, x + (hash(i * 9 + Math.floor(now / 90)) - .5) * 26, y - hash(i * 5 + Math.floor(now / 90)) * 24, 5 * k, .8); }
      // The next stop glows: soft waves of light roll out on the ground at its door and sparkles rise from it.
      const next = !walk && v.pos < v.ch.stops.length ? doorOf(L, v.ch.stops[v.pos].game) : null;
      if (next) { const [x, y] = next; for (const q of [0, .5]) { const ph = moving ? (t * .55 + q) % 1 : .35 + q * .3, e = 1 - Math.pow(1 - ph, 3), rx = (14 + e * 50) * k, w = (14 - ph * 8) * k, f = Math.sin(Math.min(1, ph / .15) * Math.PI / 2) * Math.pow(1 - ph, 1.3); c.save(); c.translate(x, y); c.scale(1, .3); const gr = c.createRadialGradient(0, 0, Math.max(0, rx - w), 0, 0, rx + w * .4); gr.addColorStop(0, "rgba(255,214,90,0)"); gr.addColorStop(.55, `rgba(255,214,90,${.45 * f})`); gr.addColorStop(.8, `rgba(255,246,206,${.8 * f})`); gr.addColorStop(1, "rgba(255,214,90,0)"); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, rx + w * .4, 0, 7); c.fill(); c.restore(); }
        const g = c.createRadialGradient(x, y - 30 * k, 0, x, y - 30 * k, 70 * k); g.addColorStop(0, "#ffe08a66"); g.addColorStop(1, "#ffe08a00"); c.fillStyle = g; c.fillRect(x - 70 * k, y - 100 * k, 140 * k, 140 * k);
        if (moving) for (let i = 0; i < 6; i++) { const ph = (t * .55 + i / 6) % 1; twinkle(c, x + Math.sin(i * 2.4 + t * 1.3) * 26 * k, y - ph * 90 * k, 5.5 * k * Math.sin(ph * Math.PI), Math.sin(ph * Math.PI)); } }
      // Twinkles wink over every house whose stop is done.
      if (moving) v.ch.stops.forEach((s, i) => { if (stateOf(v, i) !== "done") return; const sp = L.spots.find(p => p[0] === s.game); if (!sp) return; const g = GAMES[s.game], fw = (g.w + g.d * OX) * sp[3], ht = g.h * sp[3]; for (let j = 0; j < 2; j++) { const cyc = t / 2.3 + hash(i * 4 + j), n = Math.floor(cyc), ph = cyc - n; if (ph < .4) twinkle(c, sp[1] + fw * (.1 + .8 * hash(n * 13 + i + j)), sp[2] - ht * (.15 + .9 * hash(n * 7 + j * 3 + i)), 8 * k * Math.sin(ph / .4 * Math.PI), Math.sin(ph / .4 * Math.PI)); } });
    }
    c.globalCompositeOperation = "source-over";
    const inTown = !built.bay; if (v && inTown && v.won >= 4 && (night || built.snow)) drawAurora(c, L, built.box, t, night);
    if (v && inTown && v.won >= 5) want("bits", "spring/bits"); if (v && inTown) drawPrizes(c, L, v.won, t, night, imgs.bits);
    if (v && built.snow) { if (moving) v.ch.stops.forEach((s, i) => { if (stateOf(v, i) === "done") drawSmoke(c, L, s.game, t, night, place.chimneys); }); drawGrowing(L, now, night, moving); }
    if (v && built.parade) { if (moving) drawShootingStars(c, L, built.box, t, k); drawGrowing(L, now, night, moving); }
    if (v && built.fest) {
      const out = v.ch.stops.filter((s, i) => stateOf(v, i) === "done").map(s => s.game), [x, y, h] = L.stage; want("sky", "festival/sky"); drawFestivalSky(c, L, built.box, t, k, imgs.sky, night, v.won >= 7); if (night && moving) drawShootingStars(c, L, built.box, t, k);
      for (const id of out) if (!imgs["dance-" + id]) load("dance-" + id, NEIGHBORS[id].img); drawGrowing(L, now, night, moving); if (moving && out.length >= 6) drawMusic(c, x, y, h, t); if (onStage(v)) drawPups(c, x, y - h * .1, h * .34, imgs, night, t); drawCrowd(c, L, imgs, night, out, t, k);
    }
    if (v && built.spring) { want("bits", "spring/bits"); if (!imgs.butterfly) load("butterfly", "/match/art/cheer/butterfly.webp"); drawGrowing(L, now, night, moving); if (moving) v.ch.stops.forEach((s, i) => { if (stateOf(v, i) === "done") drawButterfly(c, L, s.game, imgs.butterfly, t, i, night); }); }
    drawWires(c, L, v ? ((inTown ? v.won : v.won >= place.first) ? Object.keys(GAMES).filter(g => g !== "tycoon2") : v.ch.stops.filter((s, i) => s.game !== "tycoon2" && stateOf(v, i) === "done").map(s => s.game)) : [], moving ? now : 0, night);
    if (thread && inTown && v) { const [x, y] = roofTop(L, "tycoon2"); thread(c, [[x, y], [built.box.VW - built.box.ox + 50, L.horizon * .42]], t, L === LAYOUTS.tall ? .8 : 1, {night, rise: L === LAYOUTS.tall ? .14 : .035}); }
    if (bay) { extra.over(c, bay); if (night && view.won >= LAST[nameOf(place)]) drawBursts(c, L, t, k, 7); }
    if (v) { if (walk) step(now, L); if (inTown && rolling(v, now, moving)) drawFloat(c, L, imgs, night, (now - roll.t0) / 1000, k); if (!onStage(v)) drawWalker(c, L, imgs, night, {d: walk ? walk.d : wd, moving: !!walk && walk.d < walk.d1 && now > walk.t0, cheer: walk?.cheer || (!walk && v.pos >= v.ch.stops.length)}, t); }
    if (pop) drawPop(now, L, night);
    if (built.snow) drawSnowfall(c, built.box, t, k); else if (moving && v && inTown && (built.spring || v.won >= 5)) drawPetals(c, built.box, t, k, imgs.bits, v.won >= 5 ? 34 : 12, night);
    if ((moving || pop || walk) && visible) raf = requestAnimationFrame(frame);
  };
  // ---- The walk: Mack and Pooch go from where they were last shown to the next stop, cheering at each house cleared
  // on the way (a burst at the door, its badge turning gold, Treats flying to the chapter banner). ----
  const J = () => window.NTJuice, el = id => document.getElementById(id);
  const doorLink = id => stage.querySelector(`.town-door[data-game="${id}"]`);
  // A stop cleared on screen: the badge flips to a gold check with sparkles, a chime, and a few Treats fly up.
  const cheerStop = (L, i, n) => {
    const s = view.ch.stops[i], a = doorLink(s.game), j = J(); if (a) setStop(a, view, i); if (built.bay) schedule(); if (!j) return;
    const p = client(L, doorOf(L, s.game)); j.burst(p, {count: 16}); j.ring?.(p, {r: 70}); j.play("match", n); const b = a?.querySelector(".town-stop"); if (b) { j.popIn(b); j.glow?.(b, {small: true}); }
    if (el("road-treats")) j.fly(b || p, el("road-treats"), {count: 3});
  };
  // Moves the walk on: eases along the trail, cheers each house as the pups reach its door, and ends the leg.
  const step = (now, L) => {
    const w = walk, k = Math.min(1, Math.max(0, (now - w.t0) / w.dur)), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; w.d = w.d0 + (w.d1 - w.d0) * e;
    const T = trailOf(L); while (w.next < w.leg.to && w.d >= T.stop[view.ch.stops[w.next].game] - 6) { view.pos = w.next + 1; if (view.ch.stops[w.next].done) cheerStop(L, w.next, w.cheered++); w.next++; }
    if (k >= 1 && !w.ended) { w.ended = true; view.pos = w.leg.to; w.cheer = true; setTimeout(() => { walk = null; schedule(); legDone(w.leg); }, 700); }
  };
  const startLeg = leg => { view = {...view, ch: leg.ch, target: leg.to, pos: leg.from, won: leg.won}; schedule(); const L = built.L; requestAnimationFrame(() => { const d0 = approach(L, view, leg.from), d1 = approach(L, view, leg.to); walk = {leg, d: d0, d0, d1, t0: performance.now() + 350, dur: Math.max(1100, Math.min(6000, Math.abs(d1 - d0) / (230 * trailOf(L).k) * 1000)), next: leg.from, cheered: 0}; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }); };
  // After a leg: a chapter fanfare at the tower (then the next chapter's banner and a fresh lap), or the final cheer.
  const legDone = leg => {
    const j = J(), L = built.L, rest = plan.legs.slice(plan.legs.indexOf(leg) + 1);
    if (leg.to >= leg.ch.stops.length && leg.ch.complete && j) { const p = client(L, doorOf(L, "tycoon2")); j.play("win"); j.burst(p, {big: true, count: 24, size: 12}); j.ring?.(p, {r: 120}); j.praise("Chapter complete!", el("road-title") || p); view = {...view, won: leg.won + 1}; schedule(); }
    if (rest.length) return setTimeout(() => { const nx = rest[0]; setBanner(nx.ch); const b = el("road"); if (j && b) { j.popIn(b); j.sparkle?.(b, {count: 10}); j.praise("Chapter " + nx.ch.n + "!", b); } startLeg(nx); }, 1900);
    finish();
  };
  const setBanner = ch => { if (el("road-kicker")) el("road-kicker").textContent = "Chapter " + ch.n + (ch.complete ? " · complete" : ""); if (el("road-title")) el("road-title").textContent = ch.title; };
  // The end of the show: praise for what was cleared and the Treats counter rolling up to the new total.
  const finish = () => {
    const j = J(), pay = window.__ntRoadPay, n = plan?.cheers || 0; plan = null; writeRoad({...readRoad(), at: view.ch.n + "-" + view.target}); told(1500);
    if (!j || !pay) return; window.__ntRoadPay = null;
    if (n) j.praise(n > 1 ? n + " stops cleared!" : "Stop cleared!", el("road-title"));
    setTimeout(() => j.countUp(el("road-treats-n"), pay.from, pay.to, 900), 500);
  };
  // The pups have arrived: the page may now tell the story (public/story.js) if a chapter just opened or ended.
  // A finished chapter's prize pieces (the marshal collars, chapter 7) go into the closet and onto the pups first.
  const told = ms => setTimeout(() => { prized = readRoad().paid; prizes(); window.__ntRoadReady = true; dispatchEvent(new Event("nt:road-ready")); }, ms);
  // Plans the walk from the saved spot (road.at) to the first stop not yet done, across a finished chapter if need be.
  const planWalk = () => {
    const v = roadView(); if (!v) return; if (visiting()) { view = v; return; } const m = /^(\d+)-(\d+)$/.exec(readRoad().at), from = m ? {n: +m[1], p: +m[2]} : {n: v.ch.n, p: 0}, legs = [];
    if (from.n < v.ch.n && v.st.chapters[from.n - 1]) {
      const old = v.st.chapters[from.n - 1], n = old.stops.length, moved = old.place !== v.ch.place; if (from.p < n) legs.push({ch: old, from: from.p, to: n, won: from.n - 1});
      if (!(moved && from.p < n) && (v.target || !moved)) legs.push({ch: v.ch, from: 0, to: v.target, won: v.won}); // a chapter in another town waits for the train (index.html), after the ending has been told
    }
    else if (from.n === v.ch.n && from.p < v.target) legs.push({ch: v.ch, from: from.p, to: v.target, won: v.won});
    view = v; if (!legs.length || !motionOK() || !J()) { if (window.__ntRoadPay && J()) { plan = {legs: []}; return; } writeRoad({...readRoad(), at: v.ch.n + "-" + v.target}); told(900); return; }
    view = {...v, ch: legs[0].ch, target: legs[0].to, pos: legs[0].from, won: legs[0].won}; if (legs[0].ch !== v.ch) setBanner(legs[0].ch);
    plan = {legs, cheers: legs.reduce((n, l) => n + l.ch.stops.slice(l.from, l.to).filter(s => s.done).length, 0)};
  };
  const go = () => { if (!plan || walk || plan.started) return; plan.started = true; if (plan.legs.length) startLeg(plan.legs[0]); else finish(); };
  new ResizeObserver(() => schedule()).observe(stage);
  new MutationObserver(() => schedule()).observe(document.documentElement, {attributes: true, attributeFilter: ["class", "data-portfolio-motion"]});
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; cancelAnimationFrame(raf); if (visible) { raf = requestAnimationFrame(frame); if (plan && !plan.started) setTimeout(go, 500); } }, {threshold: .45}).observe(stage);
  addEventListener("storage", () => { if (!walk) { view = null; schedule(); } });
  planWalk();
  build();
  root.classList.add("is-ready");
}
