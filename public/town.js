// Mack and Pooch's town (engagement roadmap Phase 5): the home page's rendered 2.5D town, one building per game.
// Buildings light up as the player plays: a porch lamp after a first visit, glowing windows after a few cleared
// levels, and festival lights once a game is well loved. Drawn on a canvas at up to 3x with lighting, texture
// and the painted key art on each building's sign; real links sit over each building for taps and keyboards.
// Progress is read on this device only (nt-visits-<game> from analytics.js, cleared levels from nt-treats).

import {roadState} from "./road.js";
const GAMES = {
  tycoon: {name: "Network Tycoon", short: "Tycoon", href: "/tycoon/", art: "/images/key-art/tycoon.webp", wall: ["#c9744f", "#9a4f35"], roof: ["#4b5d7a", "#2f3c55"], w: 150, h: 230, d: 60, kind: "tower", save: "networkTycoon"},
  flow: {name: "Great Flow", short: "Flow", href: "/flow/", art: "/flow/assets/intro-garden-v2.webp", wall: ["#e9dcc2", "#bfae8c"], roof: ["#3f8f8a", "#22615e"], w: 170, h: 130, d: 56, kind: "tank", save: "greatFlowExpedition"},
  paws: {name: "Pawprint Pursuit", short: "Paws", href: "/paws/", art: "/images/key-art/paws.webp", wall: ["#f2c879", "#c99542"], roof: ["#c5483d", "#8e2c25"], w: 160, h: 120, d: 54, kind: "gable", save: "pawprintPursuit"},
  match: {name: "Match Garden", short: "Match", href: "/match/", art: "/images/key-art/match.webp", wall: ["#f3e6ee", "#cdb3c4"], roof: ["#5e9e62", "#3b7140"], w: 170, h: 118, d: 54, kind: "awning", save: "matchGarden"},
  rescue: {name: "Critter Rescue", short: "Rescue", href: "/rescue/", art: "/images/key-art/rescue.webp", wall: ["#9c6a43", "#6e4528"], roof: ["#3d5a45", "#25392b"], w: 160, h: 118, d: 54, kind: "cabin", save: "critterRescue.campaignWins"},
  starlight: {name: "Starlight Tracer", short: "Starlight", href: "/starlight/", art: "/images/key-art/starlight.webp", wall: ["#dfe3f2", "#a9b0cc"], roof: ["#7c87b5", "#4d5683"], w: 150, h: 120, d: 54, kind: "dome", save: "starlightTracer"},
  tangle: {name: "Twinkle Tangle", short: "Tangle", href: "/tangle/", art: "/images/key-art/tangle.webp", wall: ["#8e6ab8", "#64468c"], roof: ["#e0a63c", "#aa7420"], w: 165, h: 128, d: 54, kind: "hall", save: "twinkleTangle"},
  tinker: {name: "Tinker Factory", short: "Tinker", href: "/tinker/", art: "/images/key-art/tinker.webp", wall: ["#8fa6a0", "#627a74"], roof: ["#7a5a3a", "#523a22"], w: 165, h: 126, d: 56, kind: "factory", save: "tinkerFactory"}
};
// Two layouts in virtual units: [game, x of the front-left ground corner, ground y, scale]. Back rows first.
const LAYOUTS = {
  wide: {W: 1200, H: 640, horizon: 250, pups: [600, 305, 150], lamps: [], frontLamps: [[304, 582], [603, 582], [901, 582]], spots: [["starlight", 40, 300, .9], ["tycoon", 250, 300, .9], ["tangle", 790, 300, .9], ["rescue", 1000, 300, .9], ["paws", 26, 576, 1.12], ["flow", 322, 576, 1.12], ["match", 624, 576, 1.12], ["tinker", 920, 576, 1.12]]},
  tall: {W: 600, H: 820, horizon: 175, pups: [300, 470, 132], lamps: [[222, 585], [380, 585]], spots: [["starlight", 18, 260, .68], ["tycoon", 222, 260, .68], ["tangle", 420, 260, .68], ["rescue", 14, 520, .78], ["match", 400, 520, .78], ["paws", 8, 790, .86], ["flow", 205, 790, .86], ["tinker", 404, 790, .86]]}
};
const OX = .62, OY = -.4; // oblique depth: up and to the right, like Network Tycoon's map
// Painted pieces (spec: design/art/town-art-spec.md: four backdrops and each building with lights off and on, in /images/town/).
// On since Gary's painted set landed (Dec 2026); the code-drawn town still shows while a picture loads, and offline.
const PAINTED = true;
const TIER_TEXT = ["new to you", "visited", "lit up", "fully lit"];
const motionOK = () => document.documentElement.dataset.portfolioMotion === "full" || (document.documentElement.dataset.portfolioMotion !== "reduce" && !matchMedia("(prefers-reduced-motion: reduce)").matches);

// How lit each building is, 0 to 3, from this device's visits and cleared levels (nothing is sent).
export function townProgress(store = localStorage) {
  const read = key => { try { return JSON.parse(store.getItem(key) || "null"); } catch { return null; } };
  const cleared = Object.keys(read("nt-treats")?.cleared || {});
  const out = {};
  for (const [id, g] of Object.entries(GAMES)) {
    const visits = read("nt-visits-" + id), clears = cleared.filter(k => k.startsWith(id + ":")).length;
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
// is y 1480. The lights-off picture is drawn, then the lights-on picture over it as the player progresses.
function drawPaintedBuilding(c, id, x, y, sc, tier, night, imgs, glows) {
  const g0 = GAMES[id], fw = (g0.w + g0.d * OX) * sc, k = fw / 820, w = 1024 * k, h = 1536 * k, x0 = x - 102 * k, y0 = y - 1480 * k, off = imgs[id + "-off"], on = imgs[id + "-on"];
  if (tier === 0) c.filter = "saturate(.6) brightness(.85)";
  c.drawImage(off, x0, y0, w, h); c.filter = "none";
  if (tier) { c.globalAlpha = tier === 1 ? .45 : 1; c.drawImage(on, x0, y0, w, h); c.globalAlpha = 1; }
  if (tier >= 2) glows.push([x + fw / 2, y - g0.h * sc * .5, fw * .6, "#ffc35a", night ? .35 : .18, x]);
}
// The painted backdrop: one per layout (wide 2400 x 1280, tall 1200 x 1640, both at 2x the layout), drawn edge to edge.
function drawPaintedBackdrop(c, L, img) { c.drawImage(img, 0, 0, L.W, L.H); }
const ready = im => im?.complete && im.naturalWidth > 0;

// Draws the whole town into an offscreen canvas; the animation pass only adds glow and fireflies on top.
function renderStatic(L, tiers, night, scale, imgs) {
  const cv = document.createElement("canvas"); cv.width = Math.round(L.W * scale); cv.height = Math.round(L.H * scale);
  const c = cv.getContext("2d"); c.scale(scale, scale);
  const glows = [], T = {grain: c.createPattern(grainTile(), "repeat"), plaster: c.createPattern(grainTile(160, 22), "repeat"), brick: c.createPattern(surfaceTile("brick"), "repeat"), plank: c.createPattern(surfaceTile("plank"), "repeat"), shingle: c.createPattern(surfaceTile("shingle"), "repeat"), cobble: c.createPattern(cobbleTile(night), "repeat")};
  const backdrop = imgs["backdrop-" + (L === LAYOUTS.tall ? "tall" : "wide") + "-" + (night ? "night" : "day")];
  if (ready(backdrop)) drawPaintedBackdrop(c, L, backdrop); else drawBackdrop(c, L, night, T);
  const building = (id, x, y, sc) => ready(imgs[id + "-off"]) && ready(imgs[id + "-on"]) ? drawPaintedBuilding(c, id, x, y, sc, tiers[id], night, imgs, glows) : drawBuilding(c, id, x, y, sc, tiers[id], night, T, imgs[id], glows);
  const spots = L.spots.slice().sort((a, b) => a[2] - b[2]);
  const back = spots.filter(s => s[2] < L.pups[1] + 20), front = spots.filter(s => s[2] >= L.pups[1] + 20);
  for (const [id, x, y, sc] of back) building(id, x, y, sc);
  if (!ready(backdrop)) hedge(c, L, back[0]?.[2] || L.horizon + 60, night);
  pups(c, L, imgs, night);
  for (const [x, y] of L.lamps) lamp(c, x, y, night, glows);
  for (const [id, x, y, sc] of front) building(id, x, y, sc);
  for (const [x, y] of L.frontLamps || []) lamp(c, x, y, night, glows);
  light(c, L, night);
  return {cv, glows};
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
function light(c, L, night) {
  const {W, H} = L;
  c.save(); c.globalCompositeOperation = "soft-light";
  let g = c.createRadialGradient(W * .82, L.horizon * .6, 10, W * .7, H * .4, W * .9); g.addColorStop(0, night ? "#9fb0ff66" : "#ffd89acc"); g.addColorStop(1, night ? "#00001466" : "#40204066");
  c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  g = c.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .45, W / 2, H * .5, Math.max(W, H) * .75); g.addColorStop(0, "#0000"); g.addColorStop(1, night ? "#00000080" : "#2a140a40");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
// Cobblestones: rounded stones with a lit top edge, drawn once.
function cobbleTile(night) {
  const t = document.createElement("canvas"); t.width = 48; t.height = 24; const c = t.getContext("2d");
  for (const [x, y, w] of [[1, 1, 21], [24, 1, 22], [-11, 13, 21], [12, 13, 22], [36, 13, 22]]) { c.beginPath(); c.roundRect(x, y, w, 10, 5); c.fillStyle = night ? "#ffffff0a" : "#ffffff1c"; c.fill(); c.strokeStyle = night ? "#00000033" : "#5a442a26"; c.lineWidth = 1.2; c.stroke(); }
  return t;
}
// Mack and Pooch, painted, waving from the middle of town with a soft shadow under them.
function pups(c, L, imgs, night) {
  const [cx, gy, size] = L.pups;
  c.save(); c.filter = "blur(5px)"; c.fillStyle = night ? "#0008" : "#2a1a0a44"; c.beginPath(); c.ellipse(cx, gy, size * .95, size * .13, 0, 0, 7); c.fill(); c.restore();
  for (const [key, off] of [["mack", -.5], ["pooch", .5]]) { const im = imgs[key]; if (im?.complete && im.naturalWidth) { if (night) c.filter = "brightness(.82) saturate(.9)"; const x = cx + off * size * .95 - size / 2, y = gy - size * .97; c.drawImage(im, x, y, size, size); if (dressing && imgs["wear-" + key]) dressing.drawWorn(c, key + "-wave", x, y, size, imgs["wear-" + key]); c.filter = "none"; } }
}
// The road (public/road.js) in town: which buildings have a stop up next (a bobbing flag on the door) and which have
// cleared their stop in the current chapter (a glowing network wire from the roof to the Tycoon tower).
function townRoad() { try { const ch = roadState().current; return {open: ch.open.map(s => s.game), wired: ch.stops.filter(s => s.done && s.game !== "tycoon").map(s => s.game)}; } catch { return {open: [], wired: []}; } }
// A roof-top anchor for a building in layout units.
function roofTop(L, id) { const spot = L.spots.find(s => s[0] === id); if (!spot) return null; const [, x, y, sc] = spot, g = GAMES[id]; return [x + (g.w + g.d * OX) * sc / 2, y - g.h * sc * (id === "tycoon" ? 1.08 : 1.15)]; }
// Draws the network wires: a soft sagging cable from each wired building to the Tycoon tower, glowing gold, with bright
// pulses running toward the tower (still when motion is reduced, so `now` is 0).
function drawWires(c, L, wired, now, night) {
  const hub = roofTop(L, "tycoon"); if (!hub || !wired.length) return;
  c.save(); c.lineCap = "round";
  for (const [i, id] of wired.entries()) {
    const a = roofTop(L, id); if (!a) continue; const dx = a[0] - hub[0], mx = (a[0] + hub[0]) / 2 + (dx < 0 ? -1 : 1) * Math.max(0, 150 - Math.abs(dx)) * 1.3, my = Math.min(a[1], hub[1]) - 40 - Math.abs(a[0] - hub[0]) * .08;
    const path = () => { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, hub[0], hub[1]); };
    path(); c.strokeStyle = night ? "#ffcf4d66" : "#ffb32a55"; c.lineWidth = 9; c.stroke();
    path(); c.strokeStyle = night ? "#ffe28a" : "#ffd04a"; c.lineWidth = 3.2; c.stroke();
    path(); c.strokeStyle = "#fffbe6"; c.lineWidth = 1.1; c.stroke();
    for (const [x, y] of [a, hub]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = "#fff4c2"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#b8791a"; c.stroke(); }
    if (now) { c.globalCompositeOperation = "lighter"; for (let k = 0; k < 2; k++) { const t = (now / 1700 + i * .37 + k * .5) % 1, u = 1 - t, px = u * u * a[0] + 2 * u * t * mx + t * t * hub[0], py = u * u * a[1] + 2 * u * t * my + t * t * hub[1], g = c.createRadialGradient(px, py, 0, px, py, 14); g.addColorStop(0, "#fffbe8"); g.addColorStop(.4, "#ffd257cc"); g.addColorStop(1, "#ffd25700"); c.fillStyle = g; c.fillRect(px - 14, py - 14, 28, 28); } c.globalCompositeOperation = "source-over"; }
  }
  c.restore();
}
// Mack and Pooch's closet (public/closet.js), loaded only when it is open: what each pup wears in town.
let dressing = null;

// Mounts the town into `root` (a section holding .town-stage with a canvas and links).
export function mountTown(root) {
  const stage = root.querySelector(".town-stage"), canvas = stage.querySelector("canvas"), c = canvas.getContext("2d");
  const imgs = {}; let built = null, layoutKey = "", raf = 0, visible = false, last = 0, pop = null;
  const load = (key, src) => { const im = new Image(); im.decoding = "async"; im.onload = im.onerror = () => schedule(); im.src = src; imgs[key] = im; };
  for (const [id, g] of Object.entries(GAMES)) load(id, g.art);
  if (PAINTED) { for (const id of Object.keys(GAMES)) for (const state of ["off", "on"]) load(id + "-" + state, "/images/town/" + id + "-" + state + ".webp"); for (const f of ["wide", "tall"]) for (const t of ["day", "night"]) load("backdrop-" + f + "-" + t, "/images/town/backdrop-" + f + "-" + t + ".webp"); }
  load("mack", "/images/companions/mack-wave.webp"); load("pooch", "/images/companions/pooch-wave.webp");
  // The pups wear their closet picks; a change in the closet redraws the town.
  const dress = () => { if (!dressing) return; for (const pup of ["mack", "pooch"]) { const item = dressing.wornBy(pup); if (item) load("wear-" + pup, dressing.itemSrc(item.id)); else delete imgs["wear-" + pup]; } schedule(); };
  import("./treats.js").then(t => t.closetLive() && import("./closet.js")).then(m => { if (m) { dressing = m; dress(); addEventListener("nt:closet", dress); } }).catch(() => {});
  let pending = 0;
  const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => build()); };
  // Builds the links for the current layout, sized in percent so they track the canvas.
  const links = (L, tiers, road) => {
    stage.querySelectorAll(".town-door").forEach(a => a.remove());
    for (const [id, x, y, sc] of L.spots) {
      const g = GAMES[id], w = g.w * sc + g.d * sc * OX, h = g.h * sc + 70 * sc, below = 30 * sc, a = document.createElement("a");
      a.className = "town-door" + (tiers[id] ? "" : " is-new"); a.href = g.href; a.dataset.game = id;
      a.setAttribute("aria-label", (g.name.includes(g.short) ? g.name : g.short + ", " + g.name) + ", " + TIER_TEXT[tiers[id]] + (road.open.includes(id) ? ", a road stop is up next here" : "")); // the name starts with what the sign shows
      Object.assign(a.style, {left: (x / L.W * 100) + "%", top: ((y - h) / L.H * 100) + "%", width: (w / L.W * 100) + "%", height: (Math.min(h + below, L.H - y + h) / L.H * 100) + "%"});
      if (road.open.includes(id)) a.insertAdjacentHTML("beforeend", '<span class="town-stop-flag" aria-hidden="true">!</span>');
      a.innerHTML += `<span class="town-name">${g.short}<i class="town-pips" aria-hidden="true">${[1, 2, 3].map(n => `<b class="${tiers[id] >= n ? "on" : ""}"></b>`).join("")}</i></span>`;
      a.addEventListener("click", e => tapDoor(e, a, id));
      stage.append(a);
    }
    const n = Object.values(tiers).filter(Boolean).length, note = root.querySelector(".town-note");
    if (note) note.textContent = n ? `${n} of 8 buildings lit. Play a game to light up more of the town.` : "Every game you play lights up a building. Tap one to start.";
  };
  // A tap on a building (feel kit, public/juice.js): the building springs up, sparkles burst and a pop plays, then the
  // game opens a moment later. Modified clicks, reduced motion and pages without the kit open the game straight away.
  const tapDoor = (e, a, id) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const J = window.NTJuice; if (!J) return;
    const r = a.getBoundingClientRect(); J.play("pop"); const p = {x: r.left + r.width / 2, y: r.top + r.height * .4}; J.burst(p, {count: 14}); J.ring?.(p, {r: Math.max(70, r.width * .6)}); J.sparkle?.(a, {count: 5, over: .4});
    if (J.reduced()) return;
    e.preventDefault(); pop = {id, t0: performance.now()}; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    setTimeout(() => location.assign(a.href), 320);
  };
  // Draws the tapped building again over the town, scaled up from its base with a springy wobble (never below full
  // size, so the still picture underneath stays hidden).
  const drawPop = (now, L, night) => {
    const k = (now - pop.t0) / 420, spot = L.spots.find(s => s[0] === pop.id); if (k >= 1 || !spot) { pop = null; return; }
    const [id, x, y, sc] = spot, g = GAMES[id], fw = (g.w + g.d * OX) * sc, a = Math.abs(Math.sin(k * Math.PI * 2.5)) * Math.exp(-2.6 * k) * .12;
    if (!(ready(imgs[id + "-off"]) && ready(imgs[id + "-on"]))) return;
    c.save(); c.translate(x + fw / 2, y); c.scale(1 + a * .7, 1 + a * 1.2); c.translate(-(x + fw / 2), -y);
    drawPaintedBuilding(c, id, x, y, sc, built.tiers[id], night, imgs, []); c.restore();
  };
  // Renders the town for the current width, theme and progress.
  const build = () => {
    const L = stage.clientWidth < 640 ? LAYOUTS.tall : LAYOUTS.wide, night = document.documentElement.classList.contains("dark-mode"), tiers = townProgress();
    const cssW = stage.clientWidth || L.W, dpr = Math.min(3, window.devicePixelRatio || 1), scale = Math.min(cssW * dpr / L.W, 2400 / L.W);
    stage.style.aspectRatio = L.W + " / " + L.H; stage.dataset.layout = L === LAYOUTS.tall ? "tall" : "wide";
    canvas.width = Math.round(L.W * scale); canvas.height = Math.round(L.H * scale);
    built = {...renderStatic(L, tiers, night, scale, imgs), L, scale, night, tiers};
    const road = townRoad(), key = (L === LAYOUTS.tall) + JSON.stringify(tiers) + JSON.stringify(road); built.road = road; if (key !== layoutKey) { layoutKey = key; links(L, tiers, road); }
    frame(performance.now(), true);
  };
  // One frame: the static town, then pulsing light blooms and fireflies (still frames when motion is reduced).
  const frame = (now, force) => {
    if (!built) return;
    if (!force && !pop && now - last < 45) { raf = requestAnimationFrame(frame); return; }
    last = now; const {cv, glows, L, scale, night} = built, moving = motionOK(), t = moving ? now / 1000 : 0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); c.setTransform(scale, 0, 0, scale, 0, 0);
    c.globalCompositeOperation = "lighter";
    for (const [x, y, r, col, a, seed] of glows) { const p = a * (moving ? .85 + .15 * Math.sin(t * 2 + seed) : 1), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col + Math.round(p * 255).toString(16).padStart(2, "0")); g.addColorStop(1, col + "00"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    if (night || moving) for (let i = 0; i < 14; i++) { const fx = (i * 97 % L.W) + Math.sin(t * .7 + i) * 18, fy = L.horizon + 70 + (i * 53 % (L.H - L.horizon - 90)) + Math.cos(t * .9 + i * 2) * 10, fa = (night ? .8 : .35) * (.5 + .5 * Math.sin(t * 3 + i * 1.7)); const g = c.createRadialGradient(fx, fy, 0, fx, fy, 7); g.addColorStop(0, "#fff6a8" + Math.round(fa * 255).toString(16).padStart(2, "0")); g.addColorStop(1, "#fff6a800"); c.fillStyle = g; c.fillRect(fx - 7, fy - 7, 14, 14); }
    c.globalCompositeOperation = "source-over";
    drawWires(c, L, built.road.wired, moving ? now : 0, night);
    if (pop) drawPop(now, L, night);
    if ((moving || pop) && visible) raf = requestAnimationFrame(frame);
  };
  new ResizeObserver(() => schedule()).observe(stage);
  new MutationObserver(() => schedule()).observe(document.documentElement, {attributes: true, attributeFilter: ["class", "data-portfolio-motion"]});
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(frame); }).observe(stage);
  addEventListener("storage", () => schedule());
  build();
  root.classList.add("is-ready");
}
