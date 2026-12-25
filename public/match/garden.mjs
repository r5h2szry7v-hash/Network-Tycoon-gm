// The garden that remembers: one canvas behind Match Garden's page (index.html, which owns the save and the rules in rules.js). This file only draws:
// the lawn, a plant for every pair ever found, Mack and Pooch in the garden view, and the vines for wrapped cards.
const $ = id => document.getElementById(id), ART = "/match/art/", J = window.NTJuice, {FLOWERS, GARDEN_SIZE, grown} = window.MatchRules;
const still = () => !!J?.reduced?.(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

// One spot for every plant of a lawn, given out in steps so the garden fills in all over. u and v (0 to 1) are across and toward the front.
const SPOTS = (() => { const n = GARDEN_SIZE, rows = 7, cells = Array.from({length: n}, (_, i) => { const row = Math.floor(i * rows / n), first = Math.ceil(row * n / rows), next = Math.ceil((row + 1) * n / rows), k = (i - first + .5) / (next - first); return {u: clamp(k + (row % 2 ? .02 : -.02) + Math.sin(i * 12.9) * .012, .03, .97), v: (row + .5 + Math.sin(i * 7.7) * .22) / rows, s: .92 + Math.sin(i * 4.1) * .1, i}; });
  return cells.map((_, i) => cells[i * 34 % n]); })(); // 34 shares no factor with 77, so every cell is used once
const cv = $("scene"), cx = cv.getContext("2d"), pics = {}, pops = new Map();
let garden, day, W = 0, H = 0, view = 0, goal = 0, dirty = true, box = null, floor = 0, last = 0, grass = false, lawn = 0; // view: 0 the whole garden, 1 around the board
const pic = name => { if (!pics[name]) { const im = pics[name] = new Image(); im.onload = () => { dirty = true; }; im.src = name; } return pics[name].complete && pics[name].naturalWidth ? pics[name] : null; };
// A little mound of soil, painted once: a lit, crumbly heap for each plant to stand in.
const soil = (() => { const c = document.createElement("canvas"); c.width = 160; c.height = 72; const g = c.getContext("2d"), f = g.createRadialGradient(66, 20, 4, 80, 40, 78); f.addColorStop(0, "#b9793f"); f.addColorStop(.5, "#7d4a22"); f.addColorStop(1, "#4b2a12"); g.fillStyle = "#1f3a0a59"; g.beginPath(); g.ellipse(80, 48, 78, 22, 0, 0, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.ellipse(80, 40, 64, 23, 0, 0, 7); g.fill();
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46), x = 80 + Math.cos(a) * r * 56, y = 39 + Math.sin(a) * r * 18, s = 3 + i * 7 % 4; g.fillStyle = "#3f220e8c"; g.beginPath(); g.ellipse(x + 1, y + 1.6, s, s * .7, 0, 0, 7); g.fill(); g.fillStyle = i % 3 ? "#9c6231" : "#c98a4d"; g.beginPath(); g.ellipse(x, y, s * .85, s * .58, 0, 0, 7); g.fill(); } return c; })();
// Where a spot is on the screen in a view: in the garden view the lawn is open; around a board the back rows peek out above it and the front rows below, or to
// its left and right on a wide screen.
function place(c, side) {
  const wide = W > H * 1.05, top = H * .36, deep = mix(.68, 1.12, c.v), full = {x: mix(W * .04, W * .96, c.u), y: mix(top, Math.max(top + 60, floor || H * .8), c.v), s: clamp(W * .15, 54, 88) * deep * c.s}; if (!side || !box) return full;
  if (wide) { const left = c.u < .5, x = left ? mix(20, box.l - 34, c.u * 2) : mix(box.r + 34, W - 20, c.u * 2 - 1); return {x, y: mix(top, H * .95, c.v), s: clamp(W * .06, 44, 70) * deep * c.s}; }
  const cut = 3 / 7, back = c.v < cut, k = back ? c.v / cut : (c.v - cut) / (1 - cut); return {x: full.x, y: back ? mix(Math.min(box.t - 4, box.top + 42), box.t + 8, k) : mix(Math.min(box.b + 34, box.end), box.end + 14, k), s: clamp(W * .125, 42, 60) * mix(.86, 1.1, c.v) * c.s};
}
const at = i => { const c = SPOTS[i % GARDEN_SIZE], a = place(c, false), b = place(c, true); return {x: mix(a.x, b.x, view), y: mix(a.y, b.y, view), s: mix(a.s, b.s, view)}; };
// The lawn has its own canvas, painted once and again only when the window changes, so a frame draws nothing but plants.
function backdrop() {
  const dpr = Math.min(devicePixelRatio || 1, 2), lawn = $("lawn"), cx = lawn.getContext("2d"), im = pic("/images/tycoon2/bg-riverbend.webp"); if (!im) return false; lawn.width = W * dpr; lawn.height = H * dpr; cx.scale(dpr, dpr); const w = Math.max(W > H * 1.05 ? 0 : W, H * im.width / im.height), h = w * im.height / im.width;
  if (w >= W) { cx.drawImage(im, (W - w) / 2, 0, w, h); return true; }
  for (let i = 0, x = (W - w) / 2 - Math.ceil((W - w) / 2 / w) * w; x < W; i++, x += w) { cx.save(); cx.translate(x + w / 2, 0); if (i % 2) cx.scale(-1, 1); cx.drawImage(im, -w / 2 - .5, 0, w + 1, h); cx.restore(); } // a wide screen repeats the lawn, mirrored so the edges meet
  return true;
}
// A picture made ready at the size it is shown at (in steps of 8 pixels), so a frame copies it instead of shrinking the big one again.
const ready = new Map();
function small(name, im, px) { const w = Math.max(8, Math.ceil(px / 8) * 8), key = name + w; let c = ready.get(key); if (!c) { if (ready.size > 260) ready.clear(); c = document.createElement("canvas"); c.width = w; c.height = Math.round(w * im.height / im.width); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height); ready.set(key, c); } return c; }
function draw(t) {
  const dpr = Math.min(devicePixelRatio || 1, 2), calm = still(), moving = Math.abs(goal - view) > .001, night = document.documentElement.classList.contains("dark-mode"), from = lawn * GARDEN_SIZE; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); if (!grass) grass = backdrop();
  const list = Array.from(garden.f.slice(from, from + GARDEN_SIZE), (f, i) => ({i: from + i, art: FLOWERS[f.charCodeAt(0) - 97] || FLOWERS[0], ...at(i)}));
  if (view < .98) { const size = clamp(W * .3, 104, 170), y = mix(H * .36, floor || H * .8, .55); list.push({pup: "/images/companions/mack-wave.webp", x: W / 2 - size * .36, y, s: size}, {pup: "/images/companions/pooch-wave.webp", x: W / 2 + size * .36, y: y + 6, s: size * .94}); }
  for (const p of list.sort((a, b) => a.y - b.y)) {
    if (p.pup) { const im = pic(p.pup); if (!im) continue; const h = p.s, w = h * im.width / im.height; cx.globalAlpha = 1 - view; cx.fillStyle = "#1f3a0a4d"; cx.beginPath(); cx.ellipse(p.x, p.y - h * .03, w * .32, h * .06, 0, 0, 7); cx.fill(); cx.drawImage(im, p.x - w / 2, p.y - h, w, h); cx.globalAlpha = 1; continue; }
    const c = SPOTS[p.i % GARDEN_SIZE], mw = p.s * .92; cx.drawImage(small("soil", soil, mw * dpr), p.x - mw / 2, p.y - mw * .24, mw, mw * .45);
    const from = pops.get(p.i); let k = grown(garden, p.i, day), tilt = calm ? 0 : Math.sin(t / 900 + c.i * 1.7) * .05;
    if (from !== undefined) { const e = (t - from) / 620; if (e < 0) continue; if (e >= 1) pops.delete(p.i); else { k *= 1 - Math.pow(2, -8 * e) * Math.cos(e * 9); tilt += Math.sin(e * 12) * .12 * (1 - e); } }
    const im = pic(ART + "garden/" + p.art + ".webp"); if (!im || k <= 0) continue; const s = p.s * k; cx.save(); cx.translate(p.x, p.y + s * .06); cx.rotate(tilt); cx.drawImage(from !== undefined || moving ? im : small(p.art, im, s * dpr), -s / 2, -s, s, s); cx.restore();
  }
  if (night) { cx.fillStyle = "#0b124a80"; cx.fillRect(0, 0, W, H); if (list.length) for (let i = 0; i < 16; i++) { const a = t / 2600 + i * 2.1, x = W * (.5 + Math.sin(a * .7 + i) * .46), y = H * (.62 + Math.sin(a + i * i) * .27), g = cx.createRadialGradient(x, y, 0, x, y, 11), on = calm ? .8 : .5 + Math.sin(a * 5) * .4; g.addColorStop(0, `rgba(255,246,170,${on})`); g.addColorStop(.3, `rgba(255,226,90,${on * .45})`); g.addColorStop(1, "rgba(255,220,80,0)"); cx.fillStyle = g; cx.fillRect(x - 11, y - 11, 22, 22); } }
}
// About 30 pictures a second while flowers sway; with Reduce motion on, only when something changes.
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) return; const moving = Math.abs(goal - view) > .001; if (moving) view = still() ? goal : view + Math.sign(goal - view) * Math.min(Math.abs(goal - view), clamp((t - last) / 650, 0, .1));
  if (!moving && t - last < 32) return; last = t; if (!dirty && !moving && !pops.size && still()) return; dirty = false; draw(t);
}
// Where the board (or, in the garden view, the menu card) sits, so plants grow around it.
function measure() {
  const on = q => { const e = document.querySelector(q), r = e?.getBoundingClientRect(); return r?.width ? r : null; }, b = on("#board"), hud = on(".hud"), help = on(".helper-panel"), menu = on("#home .hero");
  if (b && hud && help) box = {l: b.left, r: b.right, t: b.top, b: b.bottom, top: hud.bottom, end: help.top}; floor = Math.min(H * .8, menu ? menu.top - 6 : H); dirty = true;
}
function resize() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; grass = false; ready.clear(); measure(); }

// Vines for a wrapped card, painted once: two thick twisting stems with a lit side, and leaves.
const vine = (() => { const c = document.createElement("canvas"); c.width = c.height = 240; const g = c.getContext("2d"); g.lineCap = "round";
  const stem = pts => { for (const [w, col, o] of [[25, "#173f12", 0], [19, "#2f7d22", 0], [11, "#52ad34", -2], [4, "#b6ec7a", -5]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.quadraticCurveTo(pts[i - 1][2] + o, pts[i - 1][3] + o, x + o, y + o) : g.moveTo(x + o, y + o)); g.stroke(); } };
  const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); const f = g.createLinearGradient(0, -20, 0, 20); f.addColorStop(0, "#a5e65a"); f.addColorStop(.5, "#4fae32"); f.addColorStop(1, "#23701f"); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(12, -26, 42, -24, 56, 0); g.bezierCurveTo(42, 22, 12, 22, 0, 0); g.fillStyle = f; g.fill(); g.lineWidth = 5; g.strokeStyle = "#173f12"; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "#d9f7a0"; g.beginPath(); g.moveTo(6, -1); g.quadraticCurveTo(28, -7, 46, -1); g.stroke(); g.restore(); };
  stem([[14, 60, 90, 10], [128, 112, 170, 210], [228, 176]]); stem([[20, 196, 70, 236], [118, 122, 160, 20], [224, 52]]); stem([[60, 14, 20, 110], [92, 226]]);
  [[34, 66, -.9, .9], [96, 74, -.4, .8], [160, 158, .5, .95], [206, 170, -1.2, .8], [66, 200, .7, .85], [140, 84, -1, .9], [200, 62, .6, .8], [40, 130, 2.6, .75], [92, 216, -.5, .8]].forEach(l => leaf(...l)); return c.toDataURL(); })();
document.documentElement.style.setProperty("--vine", `url(${vine})`);

// Start drawing `save` (the page's garden, changed in place when a flower is planted). Returns what the page asks of it.
export function mountGarden(save, today) {
  garden = save; day = today; lawn = Math.floor(Math.max(0, garden.f.length - 1) / GARDEN_SIZE); resize(); addEventListener("resize", resize);
  new MutationObserver(() => { dirty = true; }).observe(document.documentElement, {attributes: true, attributeFilter: ["class", "data-portfolio-motion"]}); const ro = new ResizeObserver(measure); ro.observe($("board")); ro.observe($("home")); requestAnimationFrame(loop);
  const replay = (from, n, wait = 0, step = 45) => { if (still()) return; const t = performance.now() + wait; for (let i = 0; i < n; i++) pops.set(from + i, t + i * step); };
  return {
    // Show the garden with a board on it (true) or on its own; `soon` skips the glide.
    around(board, soon) { goal = board ? 1 : 0; if (soon) view = goal; measure(); },
    // The lawn on show, counted from 0.
    get lawn() { return lawn; }, set lawn(n) { lawn = n; pops.clear(); dirty = true; },
    // Where plant `i` stands now, and the plant popping up there.
    spot(i) { const n = Math.floor(i / GARDEN_SIZE); if (n !== lawn) { lawn = n; dirty = true; } return at(i); }, pop(i) { if (!still()) pops.set(i, performance.now()); dirty = true; },
    replay, wake() { const from = lawn * GARDEN_SIZE; replay(from, Math.min(GARDEN_SIZE, garden.f.length - from), 300, 18); }, state: () => ({lawn, view, W, H, box})
  };
}
