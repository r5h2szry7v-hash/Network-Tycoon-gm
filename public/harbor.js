// Pip's harbor on the map (home story chapters 8 to 14, design/harbor-story.md): what moves in the second town. Fetched by public/town.js
// only when the story is there. The view and houses are painted; the light on the water, the fog, the boats' bobbing, the lighthouse beam, the swinging bell, the waving flags and the gulls are drawn here.
//   under(c, s)         under the trail: glints on the sea, the fog bank far out, the boats, then the houses in front of them again
//   over(c, s)          over the houses, all three of these:
//   paintFog(c, s)       the fog of chapter 8, open round every house whose stop is done
//   paintGulls(c, s)    the chapter 8 prize
//   paintBeam(c, s)     the chapter 10 prize
// Each chapter adds its own piece: fog 8, boats 9, lighthouse 10, market 11, coral, glowing sea and whale 12, ship 13, regatta 14.
// s: {L, tall, box, t (seconds, 0 when still), now, night, k, done (ids of finished stops), ch, won, next (id), spots, image(name), cover}
import {goldenLine} from "./golden-line.js";
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - (1 - clamp(v)) ** 3;
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// The sea on each layout: its top and bottom edge, where the sun or moon stands over it, and the eight berths in the order the boats come
// home: [boat, x, waterline y, width, faces right]. On the tall map the first four moor in the little basin, the rest in the bay.
const SEA = {
  wide: {top: 221, bottom: 280, sun: 1074, berths: [["fishing", 590, 263, 92], ["row", 506, 273, 58, 1], ["sail", 690, 269, 84], ["tug", 448, 255, 60, 1], ["sail", 640, 239, 42, 1], ["row", 232, 271, 52], ["tug", 548, 238, 46], ["fishing", 984, 266, 62, 1]]},
  tall: {top: 164, bottom: 199, sun: 548, basin: [305, 357, 92, 40], berths: [["fishing", 340, 385, 72], ["row", 266, 352, 50, 1], ["sail", 330, 346, 50], ["tug", 264, 383, 60, 1], ["sail", 170, 188, 40], ["tug", 366, 186, 40, 1], ["fishing", 208, 195, 46, 1], ["row", 400, 195, 36]]}
};
const SPRITES = {}; // pictures made once: night boats, fog, a gull's wing beats

// Light on the water: short bright dashes that come and go, thick under the sun or the moon.
function glints(c, s, sea) {
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; const h = sea.bottom - sea.top;
  for (let i = 0; i < 70; i++) {
    const path = i % 2, ph = s.t * (.35 + hash(i) * .5) + hash(i * 3), n = Math.floor(ph), u = ph - n, v = hash(i * 7 + n * 5), y = sea.top + 3 + v * (h - 6), x = path ? sea.sun + (hash(i * 11 + n) - .5) * (24 + v * 70) * s.k : -s.box.ox + hash(i * 13 + n * 3) * s.box.VW, w = (3 + v * 9) * s.k, a = Math.sin(u * Math.PI) * (path ? .8 : .42);
    c.strokeStyle = s.night ? `rgba(190,212,255,${a * .75})` : `rgba(255,252,225,${a})`; c.lineWidth = (1 + v * 1.1) * s.k; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 1.4 * s.k, x + w, y); c.stroke();
  }
  if (sea.basin) { const [bx, by, rx, ry] = sea.basin; for (let i = 0; i < 12; i++) { const ph = s.t * (.3 + hash(i + 80) * .3) + hash(i + 40), n = Math.floor(ph), a = Math.sin((ph - n) * Math.PI), an = hash(i * 5 + n) * 6.28, r = Math.sqrt(hash(i * 9 + n * 7)) * .86, x = bx + Math.cos(an) * rx * r, y = by + Math.sin(an) * ry * r; c.strokeStyle = s.night ? `rgba(170,215,255,${a * .5})` : `rgba(240,255,255,${a * .6})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 6, y); c.quadraticCurveTo(x, y - 2, x + 6, y); c.stroke(); } }
  c.restore();
}
// A picture by its path (or a boat by its name), as painted, or turned; the night one is shaded blue with its lamps still warm.
function boatPic(s, name, night, flip) {
  const key = name + (night ? "-n" : "") + (flip ? "-f" : ""), im = s.image(LAMPS[name] ? "boats/" + name : name); if (SPRITES[key]) return SPRITES[key]; if (!im) return null;
  const v = canvas(im.naturalWidth, im.naturalHeight), x = v.getContext("2d"); if (flip) { x.translate(v.width, 0); x.scale(-1, 1); } if (night) x.filter = "brightness(.74) saturate(1.05)"; x.drawImage(im, 0, 0); x.filter = "none";
  if (night) { x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(38,52,150,.2)"; x.fillRect(0, 0, v.width, v.height); }
  return (SPRITES[key] = v);
}
const LAMPS = {fishing: [.035, .33], row: [.21, .22], tug: [.36, .32], sail: [.4, .83]}; // where each boat's light shines at night, in its picture
// The boats already home, each riding the swell on its own beat over a rippling reflection. One that has just come home glides in out of the haze.
const home = {n: -1, t0: 0};
function boats(c, s, sea, count) {
  if (home.n < 0 || count < home.n || !s.t) home.n = count; else if (count > home.n) { home.n = count; home.t0 = s.now; }
  const race = finished(s, 14) && s.t, order = sea.berths.slice(0, count).map((b, i) => [...b.slice(0, 4), b[4] || 0, i]).sort((a, b) => a[2] - b[2]);
  for (const [name, x0, y0, w, flip, i] of order) {
    const im = boatPic(s, name, s.night, flip); if (!im) continue; const q = i === count - 1 && home.t0 ? ease((s.now - home.t0) / 2600) : 1, inBasin = sea.basin && y0 > sea.bottom + 20, from = inBasin ? 0 : (flip ? -1 : 1) * 120 * s.k;
    // On regatta night the boats in the bay sail laps: the near lane one way, the far lane the other.
    const lap = race && !inBasin, span = s.box.VW + 160, x = lap ? ((x0 + s.box.ox + 80 + (flip ? 1 : -1) * s.t * (9 + (i % 4) * 1.6) * s.k) % span + span) % span - s.box.ox - 80 : x0 + from * (1 - q), bob = s.t ? Math.sin(s.t * 1.15 + i * 1.7) * w * .014 : 0, tilt = s.t ? Math.sin(s.t * .9 + i * 2.3) * .022 : 0, h = w * im.height / im.width, sink = h * .085;
    c.save(); c.globalAlpha = q;
    c.save(); c.beginPath(); if (inBasin) c.ellipse(sea.basin[0], sea.basin[1], sea.basin[2], sea.basin[3], 0, 0, 7); else c.rect(-s.box.ox, sea.top, s.box.VW, sea.bottom - sea.top + 3); c.clip(); // the reflection stays on the water
    c.translate(x, y0); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .56); g.addColorStop(0, s.night ? "rgba(4,10,44,.6)" : "rgba(0,60,90,.5)"); g.addColorStop(1, "rgba(0,50,80,0)"); c.save(); c.scale(1, .16); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
    c.globalAlpha = q * .3; for (let r = 0; r < 6; r++) { const sh = im.height * .5 / 6; c.drawImage(im, 0, im.height - (r + 1) * sh - im.height * .08, im.width, sh, -w / 2 + (s.t ? Math.sin(s.t * 2.2 + r * 1.3 + i) * w * .012 * (r + 1) * .5 : 0), r * h * .05, w, h * .056); } c.restore();
    c.translate(x, y0 + bob); c.rotate(tilt); c.beginPath(); c.rect(-w, -h * 1.3, w * 2, h * 1.3 - .5); c.clip(); c.drawImage(im, -w / 2, -h + sink, w, h); c.restore();
    c.save(); c.globalAlpha = q; c.strokeStyle = s.night ? "rgba(190,215,255,.5)" : "rgba(255,255,255,.85)"; c.lineCap = "round"; c.lineWidth = Math.max(1, w * .018); c.beginPath(); for (let j = 0; j <= 10; j++) { const u = j / 10, px = x - w * .4 + u * w * .8, py = y0 + Math.sin(u * 9 + s.t * 2.4 + i) * w * .008; if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
    if (s.night) { const [lx, ly] = LAMPS[name], gx = x + (flip ? .5 - lx : lx - .5) * w, gy = y0 + bob - h + sink + ly * h, r = w * .5; c.globalCompositeOperation = "lighter"; const l = c.createRadialGradient(gx, gy, 0, gx, gy, r); l.addColorStop(0, "rgba(255,226,140,.85)"); l.addColorStop(.25, "rgba(255,180,70,.36)"); l.addColorStop(1, "rgba(255,150,40,0)"); c.fillStyle = l; c.fillRect(gx - r, gy - r, r * 2, r * 2); }
    if (finished(s, 14)) { const col = ["#ff5a4a", "#ffc93a", "#3f9bff", "#ff6ab8"][i % 4], lx = x + (flip ? -1 : 1) * w * .18, ly = y0 + bob - h * .62; c.globalCompositeOperation = "source-over"; const r = Math.max(3.2, w * .06), g = c.createRadialGradient(lx - r * .3, ly - r * .4, 0, lx, ly, r * 1.1); g.addColorStop(0, "#fff"); g.addColorStop(.35, col); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.ellipse(lx, ly, r, r * 1.08, 0, 0, 7); c.fill(); c.strokeStyle = "#3a2030aa"; c.lineWidth = 1; c.stroke(); if (s.night) { c.globalCompositeOperation = "lighter"; glow(c, lx, ly, r * 5, "255,190,120", .7); } }
    c.restore();
  }
}
// One soft bank of fog, made once from layered noise: lit from above, blue-grey below, ragged at its edge.
function fogSprite(night) {
  const key = "fog" + night; if (SPRITES[key]) return SPRITES[key]; const N = 160, v = canvas(N, N), x = v.getContext("2d"), d = x.createImageData(N, N), lat = (a, b, m) => hash((a % m) * 57.3 + (b % m) * 131.9 + m);
  const noise = (px, py, f) => { const u = px * f, w = py * f, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b); return (lat(i, j, f) * (1 - sa) + lat(i + 1, j, f) * sa) * (1 - sb) + (lat(i, j + 1, f) * (1 - sa) + lat(i + 1, j + 1, f) * sa) * sb; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, w = j / N, n = noise(u, w, 4) * .5 + noise(u, w, 9) * .3 + noise(u, w, 19) * .2, r = Math.hypot(u - .5, (w - .5) * 1.12) * 2, a = clamp((1 - r) * 1.7 - (1 - n) * .55), lit = clamp(1.05 - w * .75 + (n - .5) * .7), o = (j * N + i) * 4, mix = (p, q) => p + (q - p) * lit;
    d.data[o] = night ? mix(52, 142) : mix(184, 255); d.data[o + 1] = night ? mix(64, 160) : mix(203, 255); d.data[o + 2] = night ? mix(112, 214) : mix(224, 255); d.data[o + 3] = 255 * a * a * (3 - 2 * a); }
  x.putImageData(d, 0, 0); return (SPRITES[key] = v);
}
const opened = {}; let layer = null, wasDone = null, gone = 0;
// Fog over the harbor: slow banks sliding past each other on a small canvas, with a hole melted round each finished house (it widens when
// a stop has just been cleared) and a thin place at the next one, so the way on can be seen. When the chapter ends it all rolls away.
function paintFog(c, s) {
  const {VW, VH, ox, oy} = s.box; if (s.ch.n !== 8) { gone = 0; return; }
  if (!wasDone) { for (const id of s.done) opened[id] = -1e9; if (s.done.length >= s.ch.stops.length) gone = -1e9; } wasDone = s.done; for (const id of s.done) opened[id] ??= s.now;
  if (s.done.length >= s.ch.stops.length) gone ||= s.now + 600; const lift = gone ? s.t ? clamp((s.now - gone) / 4200) : 1 : 0; if (lift >= 1) return;
  const q = .3, W = Math.round(VW * q), H = Math.round(VH * q); if (!layer || layer.width !== W || layer.height !== H) layer = canvas(W, H); const x = layer.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.scale(q, q); x.translate(ox, oy);
  const top = s.L.horizon - 175 * s.k, tone = s.night ? "74,90,146" : "222,233,245", g = x.createLinearGradient(0, top - 60, 0, s.L.H); g.addColorStop(0, `rgba(${tone},0)`); g.addColorStop(.2, `rgba(${tone},.8)`); g.addColorStop(.45, `rgba(${tone},.62)`); g.addColorStop(1, `rgba(${tone},.5)`); x.fillStyle = g; x.fillRect(-ox, -oy, VW, VH);
  const im = fogSprite(s.night ? 1 : 0), rows = 6, cols = Math.ceil(VW / 230) + 1;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const n = r * 17 + i, size = (300 + hash(n) * 170) * (s.tall ? .9 : 1), span = cols * 230, y = top + 40 + r * (s.L.H - top + 40) / rows + Math.sin(s.t * .2 + n) * 10, px = ((i * 230 + hash(n * 3) * 160 + s.t * (r % 2 ? 9 : -7) * (.6 + hash(n + 2))) % span + span) % span - ox - 130; x.globalAlpha = .74 + .22 * Math.sin(s.t * .3 + n * 1.9); x.drawImage(im, px - size / 2, y - size * .34, size, size * .68); }
  x.globalCompositeOperation = "destination-out"; x.globalAlpha = 1;
  for (const [id, hx, hy, hw, hh] of s.spots) { const at = opened[id], open = at !== undefined && s.done.includes(id) ? ease((s.now - at) / 1900) : 0, a = open || (id === s.next ? .5 : .12), r = Math.max(hw, hh) * (open ? .35 + .62 * open : .62); x.save(); x.translate(hx, hy); x.scale(Math.min(1.15, hw / hh + .32), 1); const m = x.createRadialGradient(0, 0, r * .25, 0, 0, r); m.addColorStop(0, `rgba(0,0,0,${a})`); m.addColorStop(.6, `rgba(0,0,0,${a * .85})`); m.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = m; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
  c.save(); c.globalAlpha = (1 - lift) * (.96 - s.done.length * .035); c.imageSmoothingQuality = "high"; c.drawImage(layer, -ox - lift * 120, -oy, VW, VH); c.restore();
}
// A gull seen from the side, its wings at `beat` (-1 down, 1 up): a rounded white body, grey wings with dark tips.
function gull(beat) {
  const key = "gull" + beat; if (SPRITES[key]) return SPRITES[key]; const v = canvas(160, 128), x = v.getContext("2d"), b = beat / 3; x.translate(80, 70); x.lineJoin = "round";
  const wing = (far, dx) => { const up = -46 * b - 10; x.beginPath(); x.moveTo(-10 + dx, -4); x.quadraticCurveTo(-14 + dx, up * .75 - 8, 20 + dx, up - 6); x.quadraticCurveTo(38 + dx, up - 2, 52 + dx, up * .92 + 6); x.quadraticCurveTo(26 + dx, up * .6 + 8, 14 + dx, 3); x.closePath(); const g = x.createLinearGradient(0, 0, 52 + dx, up); g.addColorStop(0, far ? "#aab6c8" : "#e8eef7"); g.addColorStop(.62, far ? "#8795ac" : "#aebbd0"); g.addColorStop(.8, "#3b4254"); x.fillStyle = g; x.fill(); x.lineWidth = 2.5; x.strokeStyle = "#39405466"; x.stroke(); };
  wing(1, 6); x.beginPath(); x.moveTo(38, 2); x.quadraticCurveTo(8, 16, -26, 4); x.quadraticCurveTo(-44, 0, -42, -7); x.quadraticCurveTo(-36, -15, -24, -10); x.quadraticCurveTo(4, -14, 40, -3); x.closePath(); let g = x.createLinearGradient(0, -14, 0, 12); g.addColorStop(0, "#fff"); g.addColorStop(.55, "#f3f7fd"); g.addColorStop(1, "#a9b8d2"); x.fillStyle = g; x.fill(); x.lineWidth = 2.5; x.strokeStyle = "#39405466"; x.stroke();
  x.beginPath(); x.moveTo(-41, -9); x.quadraticCurveTo(-52, -7, -55, -2); x.quadraticCurveTo(-48, -1, -41, -3); x.closePath(); g = x.createLinearGradient(0, -9, 0, 0); g.addColorStop(0, "#ffc94a"); g.addColorStop(1, "#f08a1c"); x.fillStyle = g; x.fill(); x.fillStyle = "#20263a"; x.beginPath(); x.arc(-34, -8, 2.3, 0, 7); x.fill(); wing(0, 0); return (SPRITES[key] = v);
}
// Gulls over the bay (chapter 8's prize): they flap a few times, glide, and wheel slowly from side to side.
function paintGulls(c, s) {
  if (!(s.won >= 8 || s.ch.n === 8 && s.done.length >= s.ch.stops.length) || s.night && !s.t) return; const top = -s.box.oy, room = s.L.horizon + s.box.oy;
  for (let i = 0; i < (s.night ? 2 : 5); i++) { const u = s.t * (.05 + hash(i) * .025) + i * 1.31, x = s.L.W * (.5 + .56 * Math.sin(u)), y = top + room * (.42 + .3 * hash(i * 5 + 1)) + Math.sin(s.t * .7 + i * 2) * 9 * s.k, right = Math.cos(u) > 0, size = (24 + hash(i * 3) * 18) * s.k, ph = (s.t * .28 + hash(i + 9)) % 1, beat = ph < .5 ? Math.round(Math.sin(ph * 2 * Math.PI * 5) * 3) : 1;
    c.save(); c.translate(x, y); c.rotate(Math.sin(s.t * .7 + i * 2 + 1.2) * .1 * (right ? -1 : 1)); if (right) c.scale(-1, 1); if (s.night) c.globalAlpha = .75; c.drawImage(gull(beat), -size, -size * .87, size * 2, size * 1.6); c.restore(); }
}
// How far a piece that has just been earned has popped into place: 0 to 1 with a little bounce. What was there at the first look just stands.
const born = {}; let looked = 0;
const pop = (key, s) => { born[key] ??= looked && s.t ? s.now : -1e9; const u = (s.now - born[key]) / 700; return u >= 1 || !s.t ? 1 : u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; };
// A picture standing on the ground at (x, y), h tall, with a soft shadow under it.
function stand(c, s, name, x, y, h, q = 1, shade = .4) {
  const im = boatPic(s, name, s.night, 0); if (!im || q <= 0) return 0; const w = h * im.width / im.height; c.save(); c.translate(x, y);
  if (shade) { c.save(); c.scale(1, .17); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .62); g.addColorStop(0, `rgba(30,16,50,${shade})`); g.addColorStop(.6, `rgba(30,16,50,${shade * .7})`); g.addColorStop(1, "rgba(30,16,50,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); }
  c.scale(1 + (1 - q) * .3, q); c.drawImage(im, -w / 2, -h, w, h); c.restore(); return w;
}
const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,248,214,${a})`); g.addColorStop(.25, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
// The lighthouse on its rock in the bay: [x, waterline y, height]. LAMP is where its lamp sits, measured up from the rock.
const TOWER = {wide: [742, 247, 178], tall: [180, 201, 196]}, LAMP = .757;
// Whether a chapter is over, so its prize shows.
const finished = (s, n) => s.won >= n || s.ch.n === n && s.done.length >= s.ch.stops.length;
const litUp = s => finished(s, 10);
// It grows by one painted step a stop. Before the first, its rock is only a shape in the last of the fog.
function lighthouse(c, s) {
  if (s.ch.n < 10) return; const [x, y, h] = TOWER[s.tall ? "tall" : "wide"], n = s.done.length, lit = litUp(s), step = lit ? "lit" : Math.max(1, n), q = lit || n ? pop("tower" + step, s) : 1, w = h * .58;
  const pic = boatPic(s, "lighthouse/" + step, s.night, 0); if (!pic) return;
  c.save(); c.translate(x, y); c.scale(1, .14); const g = c.createRadialGradient(0, 0, w * .2, 0, 0, w * .66); g.addColorStop(0, s.night ? "rgba(4,10,44,.7)" : "rgba(0,60,90,.6)"); g.addColorStop(1, "rgba(0,50,80,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  if (q < 1 && step > 1 && !lit) stand(c, s, "lighthouse/" + (step - 1), x, y + h * .02, h * boatPicRatio(s, step - 1), 1, 0);
  c.save(); c.beginPath(); c.rect(x - w, y - h * 1.3, w * 2, h * 1.3 + h * .012); c.clip(); c.globalAlpha = clamp(q * 1.6); const ph = h * pic.height / 480, pw = ph * pic.width / pic.height; c.drawImage(pic, x - pw / 2, y - ph + h * .02 - (1 - q) * h * .12, pw, ph); c.restore();
  c.strokeStyle = s.night ? "rgba(190,215,255,.5)" : "rgba(255,255,255,.85)"; c.lineCap = "round"; c.lineWidth = Math.max(1.2, w * .016); c.beginPath(); for (let j = 0; j <= 16; j++) { const u = j / 16, px = x - w * .5 + u * w, py = y + h * .008 + Math.sin(u * 14 + s.t * 2) * 1.2 + Math.sin(u * Math.PI) * h * .012; if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
  if (lit) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y - h * LAMP, h * (s.night ? .34 : .2), "255,196,84", (s.night ? .95 : .5) * (.92 + .08 * Math.sin(s.t * 3))); c.restore(); }
  else if (n < 3) { const im = fogSprite(s.night ? 1 : 0), a = [.95, .55, .25][n]; c.save(); for (let i = 0; i < 5; i++) { const fw = w * (1.5 + hash(i) * .6); c.globalAlpha = a * (.75 + .25 * Math.sin(s.t * .4 + i * 2)); c.drawImage(im, x - fw / 2 + (hash(i + 5) - .5) * w * .8 + Math.sin(s.t * .22 + i) * 8, y - fw * (.34 + hash(i + 3) * .16), fw, fw * .5); } c.restore(); }
}
const boatPicRatio = (s, n) => { const im = boatPic(s, "lighthouse/" + n, s.night, 0); return im ? im.height / 480 : 1; };
// The beam: two arms of light turning with the lamp. Each is long when it points along the picture and flares as it swings past the viewer.
function paintBeam(c, s) {
  if (s.ch.n < 10 || !litUp(s) || !s.night) return; const [x, y, h] = TOWER[s.tall ? "tall" : "wide"], ly = y - h * LAMP, turn = s.t ? s.t * .42 : .5, far = s.box.VW * 1.1; c.save(); c.globalCompositeOperation = "lighter";
  for (const side of [0, Math.PI]) { const a = turn + side, dx = Math.cos(a), near = Math.sin(a), len = far * Math.abs(dx) + h * .3, ex = x + Math.sign(dx) * len, ey = ly + near * h * .55, wide = h * (.16 + .2 * Math.abs(dx) + .3 * Math.max(0, near)), al = .34 + .2 * near, g = c.createLinearGradient(x, ly, ex, ey); g.addColorStop(0, `rgba(255,240,186,${al})`); g.addColorStop(.35, `rgba(255,226,150,${al * .45})`); g.addColorStop(1, "rgba(255,220,140,0)"); c.fillStyle = g; for (const k of [1, .55]) { c.beginPath(); c.moveTo(x, ly - 3); c.lineTo(ex, ey - wide * k); c.lineTo(ex, ey + wide * k); c.lineTo(x, ly + 3); c.closePath(); c.fill(); } if (near > .55) glow(c, x, ly, h * 1.1 * (near - .55), "255,214,120", .8); }
  c.restore();
}
// Market day: a stall for each stop on the pier and the square, [x, ground y] by game, the bell among them, and the flags once all are open: [left, top, width, how deep they hang], over the bay or over the square.
const MARKET = {
  wide: {size: 70, bell: [599, 388, 104], late: [599, 398, 96], yard: [599, 400, 250, 226], flags: [390, 158, 424, .9], at: {starlight: [246, 408], paws: [322, 408], flow: [554, 414], match: [642, 414], tinker: [882, 410], rescue: [874, 574], tangle: [568, 574], tycoon2: [262, 574]}},
  tall: {size: 65, bell: [278, 486, 88], late: [278, 596, 100], yard: [278, 604, 232, 222], flags: [104, 372, 356, .72], at: {starlight: [196, 484], paws: [360, 484], flow: [190, 552], match: [278, 556], tinker: [366, 552], rescue: [196, 620], tangle: [278, 624], tycoon2: [360, 620]}}
};
const BELL = [.67, .657]; // the hook's height in the bell's frame, and how tall the bell and its rope are
function market(c, s) {
  if (s.ch.n < 11) return; const m = MARKET[s.tall ? "tall" : "wide"], all = finished(s, 11), busy = s.ch.n > 12, [bx, by, bh] = busy ? m.late : m.bell; // from chapter 13 the ship, then the arch, stands where the market was
  // The bell hangs in its frame and swings, hard for a moment after a stall opens.
  const rung = Math.max(...Object.keys(born).filter(k => k.startsWith("stall")).map(k => born[k]), -1e9), hard = s.t ? Math.exp(-Math.max(0, s.now - rung) / 1600) : 0, sway = s.t ? Math.sin(s.t * (2.2 + hard * 4)) * (.035 + hard * .3) : 0, items = s.ch.n === 13 ? [] : [[by, () => { stand(c, s, "bell-frame", bx, by, bh); const b = boatPic(s, "bell-ring", s.night, 0); if (b) { const h = bh * BELL[1]; c.save(); c.translate(bx, by - bh * BELL[0]); c.rotate(sway); c.drawImage(b, -h * b.width / b.height / 2, -h * .015, h * b.width / b.height, h); c.restore(); } }]];
  for (const [game, [x, y]] of Object.entries(m.at)) if (!(busy && s.tall) && (all || s.done.includes(game))) items.push([y, () => { stand(c, s, "stalls/" + game, x, y, m.size, pop("stall" + game, s)); if (s.night) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y - m.size * .5, m.size * .6, "255,186,90", .55); c.restore(); } }]);
  if (busy) items.push([m.yard[1], () => yard(c, s, m.yard)]);
  items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
}
// The market's flags, cut in upright strips so the breeze can run along them.
function flags(c, s) {
  if (!finished(s, 11) || s.tall && s.ch.n > 12) return; const im = boatPic(s, "flags", s.night, 0); if (!im) return;
  { const [x, y, w, f] = MARKET[s.tall ? "tall" : "wide"].flags, h = w * im.height / im.width * f, n = 48, sw = im.width / n; for (let i = 0; i < n; i++) { const u = i / n, pin = Math.sin(u * Math.PI), dy = s.t ? Math.sin(s.t * 2.1 - u * 9) * pin * w * .009 : 0, st = s.t ? 1 + Math.sin(s.t * 2.6 - u * 12) * pin * .05 : 1; c.drawImage(im, i * sw, 0, sw, im.height, x + u * w, y + dy, w / n + .6, h * st); } }
}
// The square from chapter 13 on: the ship on its stand, then the finish-line arch, each a painted step a stop. A new part drops in over the last.
function yard(c, s, [x, y, shipW, archW]) {
  const arch = s.ch.n > 13, n = Math.min(8, finished(s, s.ch.n) ? 8 : s.done.length), dir = arch ? "arch/" : "ship/", w = arch ? archW : shipW; if (!n) return;
  const q = pop(dir + n, s), size = im => w * im.height / im.width, now = boatPic(s, dir + n, s.night, 0), was = n > 1 && q < 1 ? boatPic(s, dir + (n - 1), s.night, 0) : null; if (was) stand(c, s, dir + (n - 1), x, y, size(was));
  if (now) { c.save(); c.globalAlpha = clamp(q * 1.6); c.translate(0, -(1 - Math.min(1, q)) * 30); stand(c, s, dir + n, x, y, size(now), n === 1 ? q : 1, was ? 0 : .4); c.restore(); }
  if (arch && n > 6 && s.night) { c.save(); c.globalCompositeOperation = "lighter"; for (const [i, u] of [-.2, -.065, .075, .21].entries()) glow(c, x + u * w, y - w * .57, w * .13, ["255,110,90", "255,210,90", "90,170,255", "255,130,210"][i], .8 + .15 * Math.sin(s.t * 2 + i)); c.restore(); }
}
// The coral garden: tide pools round the basin on the tall map, along the pier on the wide one. [x, y, height] in the order they grow.
const CORAL = {
  wide: [[424, 291, 44], [760, 291, 46], [500, 293, 38], [700, 294, 38], [222, 291, 40], [976, 291, 46], [560, 294, 36], [640, 294, 38]],
  tall: [[180, 398, 50], [436, 352, 48], [168, 350, 44], [404, 330, 42], [204, 322, 44], [472, 334, 46], [150, 324, 38], [252, 318, 36]]
}, SHINE = ["255,90,150", "200,90,255", "70,240,220", "255,160,70", "170,255,80", "70,170,255", "255,200,70", "230,150,255"];
function coral(c, s) {
  if (s.ch.n < 12) return; const all = finished(s, 12), n = all ? 8 : s.done.length;
  CORAL[s.tall ? "tall" : "wide"].slice(0, n).map((p, i) => [...p, i]).sort((a, b) => a[1] - b[1]).forEach(([x, y, h, i]) => { const beat = .8 + .2 * Math.sin(s.t * 1.3 + i * 1.9), q = pop("coral" + i, s); stand(c, s, "coral/coral-" + (i + 1), x, y, h, q, .3); c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y - h * .55, h * (s.night ? 1.15 : .7), SHINE[i], (s.night ? .8 : .22) * beat * clamp(q)); c.restore(); });
}
// The glowing tide: blue light in the water that brightens with every coral. At night it runs in slow bands and rings; by day it is only a shimmer.
function tide(c, s, sea) {
  if (s.ch.n < 12) return; const a = (finished(s, 12) ? 1 : s.done.length / 8 * .8) * (s.night ? 1 : .3); if (!a) return; c.save(); c.globalCompositeOperation = "lighter";
  const x0 = -s.box.ox, W = s.box.VW, g = c.createLinearGradient(0, sea.top, 0, sea.bottom); g.addColorStop(0, `rgba(0,120,255,${.1 * a})`); g.addColorStop(1, `rgba(0,220,255,${.42 * a})`); c.fillStyle = g; c.fillRect(x0, sea.top, W, sea.bottom - sea.top + 2);
  for (let i = 0; i < 26; i++) { const v = hash(i * 5 + 2), y = sea.top + 4 + v * (sea.bottom - sea.top - 6), w = (26 + hash(i) * 60) * s.k * (.5 + v), x = x0 + ((hash(i * 9) * W + s.t * (4 + hash(i + 4) * 7)) % (W + w * 2)) - w, al = a * (.3 + .3 * Math.sin(s.t * .9 + i * 2.1)); if (al <= 0) continue; const h = c.createRadialGradient(0, 0, 0, 0, 0, w); h.addColorStop(0, `rgba(120,250,255,${al})`); h.addColorStop(1, "rgba(30,160,255,0)"); c.save(); c.translate(x, y); c.scale(1, .07); c.fillStyle = h; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); }
  if (sea.basin) { const [bx, by, rx, ry] = sea.basin; c.save(); c.translate(bx, by); c.scale(1, ry / rx); const b = c.createRadialGradient(0, 0, 0, 0, 0, rx); b.addColorStop(0, `rgba(60,230,255,${.5 * a})`); b.addColorStop(.8, `rgba(0,170,255,${.34 * a})`); b.addColorStop(1, "rgba(0,150,255,0)"); c.fillStyle = b; c.fillRect(-rx, -rx, rx * 2, rx * 2); if (s.t) for (const o of [0, .5]) { const u = (s.t * .16 + o) % 1; c.strokeStyle = `rgba(170,250,255,${a * .5 * (1 - u)})`; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, rx * .9 * u, 0, 7); c.stroke(); } c.restore(); }
  c.restore();
}
// Melody the whale (chapter 12's prize): she comes up in the bay, puffs, hums a while and goes down with a wave of her tail.
const WHALE = {wide: [506, 251, 132], tall: [378, 190, 82]};
function whale(c, s, sea) {
  if (!finished(s, 12)) return; const [x, y, w] = WHALE[s.tall ? "tall" : "wide"], cyc = s.t ? s.t % 17 : 3, tail = cyc > 8.6, u = tail ? (cyc - 8.6) / 3 : cyc / 8.2; if (u >= 1) return;
  const im = boatPic(s, tail ? "whale-tail" : "whale-side", s.night, 0); if (!im) return; const wide = tail ? w * .5 : w, h = wide * im.height / im.width, up = ease(Math.min(1, u * (tail ? 3 : 5))) * ease(Math.min(1, (1 - u) * (tail ? 3 : 5))), px = tail ? x + w * .28 : x - (s.t ? u * w * .12 : 0), bob = s.t ? Math.sin(s.t * 1.4) * h * .02 : 0;
  c.save(); c.beginPath(); c.rect(px - wide, y - h * 1.2, wide * 2, h * 1.2); c.clip(); c.translate(px, y + h * (1 - up) + bob); if (tail) c.rotate(Math.sin(u * 9) * .12); c.drawImage(im, -wide / 2, -h * .97, wide, h); c.restore();
  if (!tail && s.t && u > .16 && u < .52) for (let i = 0; i < 16; i++) { const v = (s.t * .9 + hash(i)) % 1, side = (hash(i * 3) - .5) * 2, dx = px - w * .1 + side * v * w * .15, dy = y - h * .98 - Math.sin(v * Math.PI) * h * (.4 + hash(i * 7) * .3), r = (1.4 + hash(i * 5) * 2.4) * s.k, g = c.createRadialGradient(dx - r * .3, dy - r * .3, 0, dx, dy, r); g.addColorStop(0, "#fff"); g.addColorStop(1, `rgba(150,225,255,${.8 * (1 - v * .6)})`); c.fillStyle = g; c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill(); }
  c.strokeStyle = s.night ? "rgba(160,245,255,.7)" : "rgba(255,255,255,.9)"; c.lineCap = "round"; for (const [k, l] of [[.5, 2], [.64, 1.2]]) { c.lineWidth = l * s.k; c.beginPath(); c.ellipse(px, y, wide * k * up, wide * k * .07 * up, 0, 0, 7); c.stroke(); }
}
// The Golden Biscuit under sail (chapter 13's prize), crossing the bay one way and then back.
function sailing(c, s, sea) {
  if (!finished(s, 13)) return; const w = s.tall ? 118 : 138, y = s.tall ? 195 : 262, span = s.box.VW + w * 2, u = s.t ? (s.t * 15 * s.k / span + .55) % 2 : .55, right = u > 1, x = right ? -s.box.ox - w + (u - 1) * span : -s.box.ox + s.box.VW + w - u * span, im = boatPic(s, "ship/sailing", s.night, right); if (!im) return; const h = w * im.height / im.width;
  c.save(); c.translate(x, y); c.scale(1, .13); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .55); g.addColorStop(0, s.night ? "rgba(4,10,44,.65)" : "rgba(0,60,90,.55)"); g.addColorStop(1, "rgba(0,50,80,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  c.save(); c.translate(x, y + (s.t ? Math.sin(s.t * 1.1) * h * .012 : 0)); c.rotate(s.t ? Math.sin(s.t * .8) * .02 : 0); c.beginPath(); c.rect(-w, -h * 1.2, w * 2, h * 1.2); c.clip(); c.drawImage(im, -w / 2, -h * .93, w, h); c.restore();
  c.strokeStyle = s.night ? "rgba(170,240,255,.6)" : "rgba(255,255,255,.9)"; c.lineWidth = 1.6 * s.k; c.lineCap = "round"; c.beginPath(); for (let j = 0; j <= 12; j++) { const v = j / 12, px = x - w * .34 + v * w * .66, py = y + Math.sin(v * 10 + s.t * 2.6) * 1.1; if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
  if (s.night) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x + (right ? -1 : 1) * w * .4, y - h * .43, w * .24, "255,190,90", .9); glow(c, x, y - h * .16, w * .3, "255,190,90", .4); c.restore(); }
}
// The snowy mountain far off, from chapter 14 on. When the regatta is over, somebody up there blinks a lamp: once, then twice.
function mountain(c, s, sea) {
  if (s.ch.n < 14) return; const [x, w] = s.tall ? [384, 150] : [604, 250], im = boatPic(s, "mountain", s.night, 0); if (!im) return; const h = w * im.height / im.width, y = sea.top + h * .06; c.save(); c.beginPath(); c.rect(x - w, y - h * 1.2, w * 2, sea.top - y + h * 1.2); c.clip(); c.globalAlpha = s.night ? .8 : .72; c.drawImage(im, x - w / 2, y - h, w, h); c.restore();
  if (s.lit) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x - w * .02, y - h * .93, w * (.2 + (s.t ? .015 * Math.sin(s.t * 2.4) : 0)), "255,190,80", 1); c.restore(); return; } // the summit light, once chapter 20 is done
  if (!finished(s, 14)) return; const u = s.t % 5, on = !s.t || u < .35 || u > 1 && u < 1.25 || u > 1.5 && u < 1.75; if (on) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x + w * .15, y - h * .7, w * .15, "255,200,90", 1); c.restore(); }
}
export function under(c, s) {
  const sea = SEA[s.tall ? "tall" : "wide"], count = s.ch.n > 9 || s.won >= 9 ? 8 : s.ch.n === 9 ? s.done.length : 0; if (s.t) glints(c, s, sea);
  // Chapter 9: one last bank lies along the horizon, a little thinner with every boat that finds its way in.
  if (s.ch.n === 9) { const im = fogSprite(s.night ? 1 : 0), a = .85 - count * .06; c.save(); for (let i = 0; i < 12; i++) { const w = (190 + hash(i) * 90) * s.k, span = s.box.VW + 260, x = (hash(i * 7) * span + s.t * (3 + hash(i) * 3)) % span - s.box.ox - 130; c.globalAlpha = a * (.6 + .3 * Math.sin(s.t * .25 + i)); c.drawImage(im, x - w / 2, sea.top - w * .17, w, w * .3); } c.restore(); }
  mountain(c, s, sea); tide(c, s, sea); lighthouse(c, s); if (!s.tall) flags(c, s); whale(c, s, sea); sailing(c, s, sea); boats(c, s, sea, count); coral(c, s); market(c, s); if (s.cover) c.drawImage(s.cover, -s.box.ox, -s.box.oy, s.box.VW, s.box.VH); if (s.tall) flags(c, s); looked = 1;
}
// The golden line (chapter 21's prize): from the summit far off to the lighthouse, and on over the rooftops toward the home town.
function line(c, s) {
  if (!s.line) return; const [x, y, h] = TOWER[s.tall ? "tall" : "wide"], [mx, mw] = s.tall ? [384, 150] : [604, 250], sea = SEA[s.tall ? "tall" : "wide"];
  goldenLine(c, [[mx - mw * .02, sea.top - mw * .56], [x, y - h * LAMP], [-s.box.ox - 40, s.tall ? 60 : 96]], s.t, s.tall ? .8 : 1, {night: s.night, rise: .12});
}
export function over(c, s) { paintGulls(c, s); paintFog(c, s); paintBeam(c, s); line(c, s); }
