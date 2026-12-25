// "A garden that remembers" (/match/garden.html): a small, unlisted test for Match Garden. Rules are in garden-rules.mjs. This file draws the garden (one
// canvas behind the page), deals the cards as buttons and moves between two views: the garden, and a board with the garden grown around it.
import {LEVELS, deal, turn, pairsOf, plant, grown, spotId} from "./garden-rules.mjs";
const $ = id => document.getElementById(id), ART = "/match/art/", KEY = "matchGardenTest", J = window.NTJuice, q = new URLSearchParams(location.search);
const still = () => !!J?.reduced?.(), wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
// Today as a day number, in the player's own time. ?grow=2 pretends two days have passed, to see the garden grown.
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) + (Number(q.get("grow")) || 0); };
let garden = (() => { try { const g = JSON.parse(localStorage.getItem(KEY)); return g?.plants && g.done ? g : null; } catch { return null; } })() || {plants: {}, done: {}};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(garden)); } catch {} };
const count = () => Object.keys(garden.plants).length;

// ---- The garden ----
// One spot for every pair of every board, spread so each board fills in all over the garden. u and v (0 to 1) are across and toward the front.
const SPOTS = (() => { const ids = LEVELS.flatMap((lv, i) => Array.from({length: pairsOf(lv)}, (_, p) => spotId(i + 1, p))), n = ids.length, rows = 7, out = {};
  const cells = Array.from({length: n}, (_, i) => { const row = Math.floor(i * rows / n), first = Math.ceil(row * n / rows), next = Math.ceil((row + 1) * n / rows), k = (i - first + .5) / (next - first); return {u: clamp(k + (row % 2 ? .02 : -.02) + Math.sin(i * 12.9) * .012, .03, .97), v: (row + .5 + Math.sin(i * 7.7) * .22) / rows, s: .92 + Math.sin(i * 4.1) * .1, i}; });
  ids.forEach((id, i) => { out[id] = cells[i * 34 % n]; }); return out; })(); // 34 shares no factor with 77, so every cell is used once
const cv = $("scene"), cx = cv.getContext("2d"), pics = {}, pops = new Map();
let W = 0, H = 0, view = 0, goal = 0, dirty = true, box = null, last = 0, grass = false; // view: 0 the whole garden, 1 around the board
const pic = name => { if (!pics[name]) { const im = pics[name] = new Image(); im.onload = () => { dirty = true; }; im.src = name; } return pics[name].complete && pics[name].naturalWidth ? pics[name] : null; };
// A little mound of soil, painted once: a lit, crumbly heap for each plant to stand in.
const soil = (() => { const c = document.createElement("canvas"); c.width = 160; c.height = 72; const g = c.getContext("2d"), f = g.createRadialGradient(66, 20, 4, 80, 40, 78); f.addColorStop(0, "#b9793f"); f.addColorStop(.5, "#7d4a22"); f.addColorStop(1, "#4b2a12"); g.fillStyle = "#1f3a0a59"; g.beginPath(); g.ellipse(80, 48, 78, 22, 0, 0, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.ellipse(80, 40, 64, 23, 0, 0, 7); g.fill();
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46), x = 80 + Math.cos(a) * r * 56, y = 39 + Math.sin(a) * r * 18, s = 3 + i * 7 % 4; g.fillStyle = "#3f220e8c"; g.beginPath(); g.ellipse(x + 1, y + 1.6, s, s * .7, 0, 0, 7); g.fill(); g.fillStyle = i % 3 ? "#9c6231" : "#c98a4d"; g.beginPath(); g.ellipse(x, y, s * .85, s * .58, 0, 0, 7); g.fill(); } return c; })();
// Where a spot is on the screen in a view: in the garden view the lawn is open; around a board the back rows sit above it and the front rows below, or to
// its left and right on a wide screen.
function place(id, side) {
  const c = SPOTS[id], wide = W > H * 1.05, top = H * .36, deep = mix(.68, 1.12, c.v), full = {x: mix(W * .04, W * .96, c.u), y: mix(top, H * (wide ? .8 : .78), c.v), s: clamp(W * .15, 54, 88) * deep * c.s}; if (!side || !box) return full;
  if (wide) { const left = c.u < .5, x = left ? mix(20, box.l - 34, c.u * 2) : mix(box.r + 34, W - 20, c.u * 2 - 1); return {x, y: mix(top, H * .95, c.v), s: clamp(W * .06, 44, 70) * deep * c.s}; }
  const cut = 3 / 7, back = c.v < cut, k = back ? c.v / cut : (c.v - cut) / (1 - cut); return {x: full.x, y: back ? mix(box.t - Math.min(70, box.t - box.top - 34), box.t + 4, k) : mix(box.b + 34, H - 12, k), s: clamp(W * .125, 42, 60) * mix(.86, 1.1, c.v) * c.s};
}
export const spotAt = id => { const a = place(id, false), b = place(id, true); return {x: mix(a.x, b.x, view), y: mix(a.y, b.y, view), s: mix(a.s, b.s, view)}; };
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
  const dpr = Math.min(devicePixelRatio || 1, 2), day = today(), calm = still(), moving = Math.abs(goal - view) > .001, night = document.documentElement.classList.contains("dark-mode"); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); if (!grass) grass = backdrop();
  const list = Object.keys(SPOTS).filter(id => garden.plants[id] || level && playing && id.startsWith(level + "-")).map(id => ({id, ...spotAt(id)}));
  if (view < .98) { const size = clamp(W * .3, 104, 170), y = H * .6; list.push({pup: "/images/companions/mack-wave.webp", x: W / 2 - size * .36, y, s: size}, {pup: "/images/companions/pooch-wave.webp", x: W / 2 + size * .36, y: y + 6, s: size * .94}); }
  for (const p of list.sort((a, b) => a.y - b.y)) {
    if (p.pup) { const im = pic(p.pup); if (!im) continue; const h = p.s, w = h * im.width / im.height; cx.globalAlpha = 1 - view; cx.fillStyle = "#1f3a0a4d"; cx.beginPath(); cx.ellipse(p.x, p.y - h * .03, w * .32, h * .06, 0, 0, 7); cx.fill(); cx.drawImage(im, p.x - w / 2, p.y - h, w, h); cx.globalAlpha = 1; continue; }
    const it = garden.plants[p.id], c = SPOTS[p.id], mw = p.s * .92; cx.drawImage(small("soil", soil, mw * dpr), p.x - mw / 2, p.y - mw * .24, mw, mw * .45); if (!it) continue;
    const from = pops.get(p.id); let k = grown(it[1], day), tilt = calm ? 0 : Math.sin(t / 900 + c.i * 1.7) * .05;
    if (from) { const e = (t - from) / 620; if (e < 0) continue; if (e >= 1) pops.delete(p.id); else { k *= 1 - Math.pow(2, -8 * e) * Math.cos(e * 9); tilt += Math.sin(e * 12) * .12 * (1 - e); } }
    const im = pic(ART + "garden/" + it[0] + ".webp"); if (!im || k <= 0) continue; const s = p.s * k; cx.save(); cx.translate(p.x, p.y + s * .06); cx.rotate(tilt); cx.drawImage(from || moving ? im : small(it[0], im, s * dpr), -s / 2, -s, s, s); cx.restore();
  }
  if (night) { cx.fillStyle = "#0b124a80"; cx.fillRect(0, 0, W, H); if (count()) for (let i = 0; i < 16; i++) { const a = t / 2600 + i * 2.1, x = W * (.5 + Math.sin(a * .7 + i) * .46), y = H * (.62 + Math.sin(a + i * i) * .27), g = cx.createRadialGradient(x, y, 0, x, y, 11), on = calm ? .8 : .5 + Math.sin(a * 5) * .4; g.addColorStop(0, `rgba(255,246,170,${on})`); g.addColorStop(.3, `rgba(255,226,90,${on * .45})`); g.addColorStop(1, "rgba(255,220,80,0)"); cx.fillStyle = g; cx.fillRect(x - 11, y - 11, 22, 22); } }
}
// About 30 pictures a second while flowers sway; with Reduce motion on, only when something changes.
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) return; const moving = Math.abs(goal - view) > .001; if (moving) view = still() ? goal : view + Math.sign(goal - view) * Math.min(Math.abs(goal - view), clamp((t - last) / 650, 0, .1));
  if (!moving && t - last < 32) return; last = t; if (!dirty && !moving && !pops.size && still()) return; dirty = false; draw(t);
}
function resize() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; grass = false; ready.clear(); if (playing) lay(); dirty = true; }

// ---- The board ----
let level = 1, playing = false, cards = [], els = [], first = -1, busy = false, petals = 0, found = 0, cell = null, round = 0;
const lv = () => LEVELS[level - 1], say = text => { $("say").textContent = text; };
// Vines for a wrapped card, painted once: two thick twisting stems with a lit side, and leaves.
const vine = (() => { const c = document.createElement("canvas"); c.width = c.height = 240; const g = c.getContext("2d"); g.lineCap = "round";
  const stem = pts => { for (const [w, col, o] of [[25, "#173f12", 0], [19, "#2f7d22", 0], [11, "#52ad34", -2], [4, "#b6ec7a", -5]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.quadraticCurveTo(pts[i - 1][2] + o, pts[i - 1][3] + o, x + o, y + o) : g.moveTo(x + o, y + o)); g.stroke(); } };
  const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); const f = g.createLinearGradient(0, -20, 0, 20); f.addColorStop(0, "#a5e65a"); f.addColorStop(.5, "#4fae32"); f.addColorStop(1, "#23701f"); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(12, -26, 42, -24, 56, 0); g.bezierCurveTo(42, 22, 12, 22, 0, 0); g.fillStyle = f; g.fill(); g.lineWidth = 5; g.strokeStyle = "#173f12"; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "#d9f7a0"; g.beginPath(); g.moveTo(6, -1); g.quadraticCurveTo(28, -7, 46, -1); g.stroke(); g.restore(); };
  stem([[14, 60, 90, 10], [128, 112, 170, 210], [228, 176]]); stem([[20, 196, 70, 236], [118, 122, 160, 20], [224, 52]]); stem([[60, 14, 20, 110], [92, 226]]);
  [[34, 66, -.9, .9], [96, 74, -.4, .8], [160, 158, .5, .95], [206, 170, -1.2, .8], [66, 200, .7, .85], [140, 84, -1, .9], [200, 62, .6, .8], [40, 130, 2.6, .75], [92, 216, -.5, .8]].forEach(l => leaf(...l)); return c.toDataURL(); })();
document.documentElement.style.setProperty("--vine", `url(${vine})`);
// The card back the player chose in Match Garden.
document.documentElement.style.setProperty("--back", `url(${ART}backs/${(() => { try { return /^[a-z-]+$/.exec(JSON.parse(localStorage.getItem("matchGarden"))?.back || "")?.[0]; } catch { return null; } })() || "garden-daisy"}.webp)`);
// The flower that counts misses on a careful board: it starts whole and drops a petal for each miss with a card already seen.
function flower(all, left, falling = 0) {
  const g = $("petals").getContext("2d"), w = clamp(150 / all, 19, 34); g.clearRect(0, 0, 156, 156);
  for (let i = 0; i < all; i++) { const drop = i === left ? falling : 0; if (i > left || i === left && !falling) continue; g.save(); g.globalAlpha = drop ? 1 - drop : 1; g.translate(78, 78 + drop * 60); g.rotate(i / all * Math.PI * 2 + drop * 1.5); const f = g.createRadialGradient(-w * .3, -52, 3, 0, -40, 44); f.addColorStop(0, "#fff"); f.addColorStop(.55, "#ff9fcb"); f.addColorStop(1, "#e2478f"); g.fillStyle = f; g.strokeStyle = "#7c1747"; g.lineWidth = all > 6 ? 3 : 4.5; g.beginPath(); g.ellipse(0, -42, w * .8, 30, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
  const f = g.createRadialGradient(68, 66, 3, 78, 78, 28); f.addColorStop(0, "#fff3a6"); f.addColorStop(.5, "#ffc62e"); f.addColorStop(1, "#d98509"); g.fillStyle = f; g.strokeStyle = "#7a4207"; g.lineWidth = 5; g.beginPath(); g.arc(78, 78, 27, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#5a2f04"; g.font = "400 34px 'Lilita One',Outfit,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(left, 78, 81);
  $("petals").setAttribute("aria-label", left + (left === 1 ? " petal" : " petals") + " left");
}
function dropPetal() { const all = lv().petals, left = petals, t0 = performance.now(); if (still()) return flower(all, left); const step = t => { const k = Math.min(1, (t - t0) / 600); if (petals !== left) return; flower(all, left, k < 1 ? k : 0); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
// The board takes the biggest cards that fit and leaves room for flowers above and below it (left and right on a wide screen).
function lay() {
  const {cols, rows} = lv(), r = $("space").getBoundingClientRect(), wide = W > H * 1.05, gap = 7, w0 = (Math.min(r.width, wide ? W * .5 : 460) - gap * (cols - 1)) / cols, bed = wide ? 6 : Math.max(56, Math.min(r.height * .2, (r.height - Math.min(w0, 104) * 1.08 * rows - gap * rows) / 2)), h0 = (r.height - bed * (wide ? 2 : 2.05) - gap * (rows - 1)) / rows, w = Math.min(w0, h0 / 1.08, 104), h = w * 1.08;
  const bw = w * cols + gap * (cols - 1), bh = h * rows + gap * (rows - 1), l = (r.width - bw) / 2, t = (r.height - bh) * (wide ? .5 : .46); Object.assign($("board").style, {left: l + "px", top: t + "px", width: bw + "px", height: bh + "px"}); $("board").style.setProperty("--w", w + "px"); $("board").style.setProperty("--h", h + "px"); cell = {w: w + gap, h: h + gap};
  box = {l: r.left + l, r: r.left + l + bw, t: r.top + t, b: r.top + t + bh, top: r.top}; els.forEach((el, i) => el && put(el, i)); dirty = true;
}
const xy = at => [at % lv().cols * cell.w, Math.floor(at / lv().cols) * cell.h];
function put(el, at) { const [x, y] = xy(at); el.style.setProperty("--x", x + "px"); el.style.setProperty("--y", y + "px"); el.dataset.at = at; }
const nameOf = c => c.art.split("/")[1].replace(/-face$/, "").replace(/-/g, " ");
function label(at) { const c = cards[at], el = els[at], spot = `Row ${Math.floor(at / lv().cols) + 1}, card ${at % lv().cols + 1}: `; el.setAttribute("aria-label", spot + (c.matched ? "matched" : c.vine ? "wrapped in vines" : el.classList.contains("up") ? nameOf(c) : "face down")); }
function start(n = level) {
  level = n; round++; playing = true; busy = false; first = -1; found = 0; cards = deal(level); petals = lv().petals || 0; $("cover").hidden = true; $("pick").hidden = true; $("petals").hidden = !petals; if (petals) flower(petals, petals); $("where").textContent = "Test board " + level; say(lv().tip);
  $("board").innerHTML = cards.map(c => `<button type="button" class="gc${c.vine ? " wrapped" : ""}"><span><i></i><i><img src="${ART + c.art}.webp" alt="" draggable="false"></i></span>${c.vine ? "<b></b>" : ""}</button>`).join(""); els = [...$("board").children]; lay(); els.forEach((el, at) => { label(at); el.onclick = () => tap(Number(el.dataset.at)); J?.popIn(el.firstChild, Math.min(at * 26, 560)); });
  $("board").classList.remove("away"); goal = 1; J?.play("whoosh");
}
async function tap(at) {
  const c = cards[at], el = els[at], mine = round; if (!playing || busy || !c || c.matched || at === first) return;
  if (c.vine) { J?.shake(el); J?.play("miss"); say("The vines hold this card. Match one right beside it."); return; }
  el.classList.add("up"); label(at); J?.play("flip"); if (first < 0) { first = at; return; }
  const a = first; first = -1; busy = true; const old = els[a], r = turn(lv(), cards, a, at);
  await wait(r.hit ? 340 : 740); if (mine !== round) return;
  if (r.hit) { await grow(a, at, r.freed); if (mine !== round) return; busy = false; if (found === pairsOf(lv())) win(); return; }
  J?.play("miss"); J?.shake(old); J?.shake(el); if (r.petal) { petals--; dropPetal(); say(petals ? `You had seen one of those. ${petals === 1 ? "One petal" : petals + " petals"} left.` : "The last petal fell."); }
  await wait(260); if (mine !== round) return; old.classList.remove("up"); el.classList.remove("up"); label(a); label(at); if (lv().petals && !petals) return lose();
  if (r.swap) { await wait(140); if (mine !== round) return; await breeze(...r.swap); if (mine !== round) return; }
  busy = false;
}
// A pair found: its flower flies from the two cards to a spot in the garden and pops up there; vines beside it let go.
async function grow(a, b, free) {
  const c = cards[a], pair = [els[a], els[b]], id = spotId(level, found); found++; J?.play("match", Math.min(found - 1, 5)); pair.forEach(el => { J?.burst(el, {count: 8, hue: 90}); }); if (c.says) say(c.says[0].toUpperCase() + c.says.slice(1) + "!"); else if (found === 1 && level === 1) say("It is growing in your garden.");
  const to = spotAt(id), ra = pair[0].getBoundingClientRect(), rb = pair[1].getBoundingClientRect(), x = (ra.left + ra.right + rb.left + rb.right) / 4, y = (ra.top + ra.bottom + rb.top + rb.bottom) / 4; pair.forEach(el => el.classList.add("gone")); label(a); label(b);
  const nth = found - 1, land = () => { plant(garden, level, nth, c.plant, today()); pops.set(id, performance.now()); save(); dirty = true; J?.burst({x: to.x, y: to.y - to.s * .4}, {count: 7, hue: 110}); J?.play("pop"); };
  if (still()) land(); else { const im = new Image(); im.src = ART + "garden/" + c.plant + ".webp"; im.className = "fly"; document.body.append(im); const up = Math.min(y, to.y) - 90, at = (px, py, s, r = 0) => `translate(${px - 32}px,${py - 32}px) scale(${s}) rotate(${r}deg)`; const fly = im.animate([{transform: at(x, y, .3), opacity: 0}, {transform: at(x, y - 24, 1.5), opacity: 1, offset: .3, easing: "ease-in-out"}, {transform: at((x + to.x) / 2, up, 1.2, 14), offset: .65}, {transform: at(to.x, to.y - to.s / 2, to.s / 64, 0)}], {duration: 760, easing: "ease-out"}); fly.finished.catch(() => {}).then(() => { im.remove(); land(); }); }
  if (free.length) { await wait(180); for (const f of free) { const at = cards.indexOf(f), el = els[at], v = el.querySelector("b"); el.classList.remove("wrapped"); J?.burst(el, {count: 8, hue: 105}); if (v) { const an = v.animate(still() ? [{opacity: 1}, {opacity: 0}] : [{scale: 1, opacity: 1}, {scale: 1.12, opacity: 1, offset: .3}, {scale: 1.5, rotate: "14deg", opacity: 0}], {duration: 460, easing: "ease-in", fill: "forwards"}); an.finished.catch(() => {}).then(() => v.remove()); } label(at); } J?.play("shine"); if (level === 6 && found < 4) say("The vines let go!"); }
  await wait(found === pairsOf(lv()) ? 900 : 200);
}
// The breeze: a gust crosses the board, and the two cards lift off, pass each other in opposite curves and settle, slowly enough to follow.
async function breeze(a, b) {
  const x = els[a], y = els[b]; [els[a], els[b]] = [y, x]; const [ax, ay] = xy(a), [bx, by] = xy(b), dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, bend = Math.min(60, len * .35), nx = -dy / len * bend, ny = dx / len * bend, calm = still(), ms = 1050; J?.play("whoosh");
  const go = (el, fx, fy, tx, ty, s) => { el.style.zIndex = 2; const mid = calm ? "" : " scale(1.14)", p = (k, lift) => `translate(${mix(fx, tx, k) + nx * s * Math.sin(k * Math.PI)}px,${mix(fy, ty, k) + ny * s * Math.sin(k * Math.PI)}px)${lift ? mid : ""}`; return el.animate([{transform: p(0)}, ...[.15, .3, .5, .7, .85].map(k => ({transform: p(k, 1)})), {transform: p(1)}], {duration: ms, easing: "ease-in-out"}).finished.catch(() => {}).then(() => { el.style.zIndex = ""; }); };
  if (!calm) $("wind").animate([{transform: `translate(${box.l - 190}px,${(box.t + box.b) / 2 - 130}px) rotate(-6deg)`, opacity: 0}, {opacity: .9, offset: .25}, {opacity: .9, offset: .7}, {transform: `translate(${box.r}px,${(box.t + box.b) / 2 - 70}px) rotate(8deg)`, opacity: 0}], {duration: ms, easing: "ease-in-out"});
  const done = Promise.all([go(x, ax, ay, bx, by, 1), go(y, bx, by, ax, ay, -1)]); put(x, b); put(y, a); await done; label(a); label(b);
}

// ---- Between boards ----
// The shared win and try-again cards (juice.css .nt-wc).
function card(html, oops) { const c = $("cover"); c.innerHTML = `<div class="nt-wc${oops ? " oops" : ""}" role="dialog" aria-modal="true" aria-labelledby="wc-title">${html}</div>`; c.hidden = false; c.querySelector(".green").focus({preventScroll: true}); c.querySelector(".cream").onclick = home; }
async function win() {
  const mine = round; playing = false; garden.done[level] = (garden.done[level] || 0) + 1; save(); $("board").classList.add("away"); $("petals").hidden = true; goal = 0; J?.play("win"); say("Look at it grow!");
  await wait(still() ? 100 : 750); if (mine !== round) return; const t = performance.now(); if (!still()) Array.from({length: pairsOf(lv())}, (_, p) => pops.set(spotId(level, p), t + p * 45)); await wait(still() ? 900 : 1700); if (mine !== round) return;
  const n = pairsOf(lv()), more = level < LEVELS.length; card(`<div class="nt-wc-art"><img src="/images/companions/${level % 2 ? "pooch" : "mack"}-cheer.webp" alt=""></div><p class="nt-wc-kicker">Board ${level} · ${lv().name}</p><h2 class="nt-wc-title" id="wc-title">Your garden grew!</h2><p class="nt-wc-line">${n} flowers from this board, ${count()} in your garden. They will be bigger tomorrow.</p><div class="nt-wc-actions"><button type="button" class="nt-candy cream">Garden</button><button type="button" class="nt-candy green">${more ? "Next board" : "Play again"}</button></div>`);
  $("cover").querySelector(".green").onclick = () => start(more ? level + 1 : level);
}
async function lose() {
  const mine = round; playing = false; await wait(700); if (mine !== round) return; card(`<div class="nt-wc-art nt-oops-strip"><img src="/images/companions/pooch-oops.webp" alt=""></div><p class="nt-wc-kicker">Board ${level} · ${lv().name}</p><h2 class="nt-wc-title" id="wc-title">The last petal fell</h2><p class="nt-wc-line">${found ? `The ${found === 1 ? "flower" : found + " flowers"} you planted will stay.` : "Every new card is a free look."} Turn a new card first, then the one you remember.</p><div class="nt-wc-actions"><button type="button" class="nt-candy cream">Garden</button><button type="button" class="nt-candy green">Try again</button></div>`, true);
  $("cover").querySelector(".green").onclick = () => start(level);
}
// The garden on its own, with the eight boards to pick from. All are open: this is a test.
function home(hello) {
  round++; if (playing || hello !== true) level = garden.done[level] && level < LEVELS.length ? level + 1 : level; playing = false; $("cover").hidden = true; $("board").classList.add("away"); $("petals").hidden = true; $("pick").hidden = false; $("where").textContent = "Garden test"; goal = 0; dirty = true; show();
  const n = count(), all = Object.keys(SPOTS).length; if (hello !== true) say(n ? `${n} of ${all} flowers in your garden.` : "Find pairs and grow a garden.");
}
function show() { $("levels").innerHTML = LEVELS.map((l, i) => `<button type="button" aria-pressed="${i + 1 === level}" aria-label="Board ${i + 1}, ${l.name}${garden.done[i + 1] ? ", done" : ""}">${i + 1}${garden.done[i + 1] ? `<img src="${ART}garden/${["daisy", "tulip", "rose", "sunflower"][i % 4]}.webp" alt="">` : ""}</button>`).join(""); [...$("levels").children].forEach((b, i) => { b.onclick = () => { level = i + 1; J?.play("tap"); show(); $("levels").children[i].focus({preventScroll: true}); say(LEVELS[i].tip); }; }); $("go").textContent = "Play " + LEVELS[level - 1].name; }
$("go").onclick = () => start(level);

level = LEVELS.findIndex((l, i) => !garden.done[i + 1]) + 1 || LEVELS.length; const away = count() && garden.day && today() > garden.day; garden.day = Math.max(garden.day || 0, today()); if (count()) save();
addEventListener("resize", resize); new MutationObserver(() => { dirty = true; }).observe(document.documentElement, {attributes: true, attributeFilter: ["class", "data-portfolio-motion"]}); new ResizeObserver(() => { if (playing) lay(); }).observe($("space")); resize(); home(true);
if (away) { say("Welcome back! Your garden grew while you were away."); const t = performance.now(); if (!still()) Object.keys(garden.plants).forEach((id, i) => pops.set(id, t + 300 + i * 18)); } else if (count()) say(`${count()} of ${Object.keys(SPOTS).length} flowers in your garden.`);
requestAnimationFrame(loop);
window.GardenTest = {start, home: () => home(), again: () => start(level), state: () => ({level, playing, busy, petals, found, cards: cards.map(c => ({...c})), garden, view})};
