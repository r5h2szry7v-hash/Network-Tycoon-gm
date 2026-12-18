// Tinker Factory (rebuild prototype): the page. A side-view machine on a canvas, a hand of parts to drag into its
// glowing slots, and a Go button that runs the real machine (public/tinker2/rules.js) with sound, dust, sparks and a
// little screen shake. A broken run stops where it broke, marks the spot and Mack says why; the parts stay put, so a
// retry is one tap. Pooch's catch ends a good run. Art is code-drawn stand-ins (glossy toon shading) until the painted
// batch lands. Reduced motion keeps the run (it is the game) but drops shake, slow motion and particles.
(() => {
  "use strict";
  const T = window.TinkerRules, LEVELS = window.TinkerLevels || [], J = () => window.NTJuice, doc = document.documentElement, $ = id => document.getElementById(id);
  const KEY = "tinkerFactory2", track = (e, p) => { try { window.ntTrack?.(e, p); } catch {} };
  const reduced = () => !!J()?.reduced?.() || doc.classList.contains("pref-reduced-motion");
  const sfx = (n, k) => J()?.play?.(n, k);
  const cv = $("scene"), cx = cv.getContext("2d"), stage = $("stage"), slotsEl = $("slots"), handEl = $("hand"), say = $("say"), goBtn = $("btn-go");
  let save = {v: 1, stars: {}, bolts: {}, last: 0};
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}") || {}); } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  const pooch = new Image(); pooch.src = "/images/dog-tan.webp";
  const biscuitImg = new Image(); biscuitImg.src = "/images/brand/biscuit-whole.webp";
  let li = 0, L = null, place = [], phase = "build", mach = null, acc = 0, last = 0, fx = [], shake = 0, flash = {}, trail = [], mark = null, hint = null, hintsUsed = 0, tries = 0, shownAt = 0, won = null, bg = null, view = {s: 1, x: 0, y: 0, w: 0, h: 0, d: 1};
  let drag = null, pick = null, finale = 0;

  // ---- Layout: the world (600 x 900) fits the stage; the slot buttons sit over their slots. ----
  function layout() {
    const r = stage.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1);
    const s = Math.min(r.width / T.W, r.height / T.H); view = {s, x: (r.width - T.W * s) / 2, y: (r.height - T.H * s) / 2, w: r.width, h: r.height, d};
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); bg = null; placeSlotButtons();
  }
  const toScreen = (x, y) => [view.x + x * view.s, view.y + y * view.s];
  const toWorld = (px, py) => { const r = stage.getBoundingClientRect(); return [(px - r.left - view.x) / view.s, (py - r.top - view.y) / view.s]; };
  function placeSlotButtons() { if (!L) return; [...slotsEl.children].forEach((b, i) => { const [x, y] = toScreen(...L.slots[i]), w = T.SLOT * view.s; Object.assign(b.style, {left: x - w / 2 + "px", top: y - w / 2 + "px", width: w + "px", height: w + "px"}); }); }

  // ---- Drawing helpers: glossy toon shading for the stand-in art. ----
  const night = () => doc.classList.contains("dark-mode");
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  // A wooden plank along a solid line: dark outline, warm wood with a light top edge, a soft shadow under it.
  function plank(c, ax, ay, bx, by, th, col) {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), a = Math.atan2(dy, dx); c.save(); c.translate(ax, ay); c.rotate(a);
    c.fillStyle = "#0000002e"; rr(c, -th / 2 + 2, -th / 2 + 7, len + th - 4, th, th / 2); c.fill();
    const g = c.createLinearGradient(0, -th / 2, 0, th / 2); g.addColorStop(0, col[0]); g.addColorStop(.45, col[1]); g.addColorStop(1, col[2]);
    rr(c, -th / 2, -th / 2, len + th, th, th / 2); c.fillStyle = g; c.fill(); c.lineWidth = 2.5; c.strokeStyle = col[3]; c.stroke();
    c.globalAlpha = .55; c.fillStyle = "#fff"; rr(c, 4, -th / 2 + 2.5, len - 8, th * .22, th * .11); c.fill(); c.globalAlpha = 1;
    c.restore();
  }
  const WOOD = ["#f4c27f", "#d9944a", "#a8642b", "#6b3d17"], TEAL = ["#8ff0dc", "#2cc3a8", "#14806f", "#0c4e45"], ORANGE = ["#ffd08a", "#ff9a3d", "#d8641c", "#7a3510"];
  // The garage backdrop, drawn once per size: warm wall, pegboard, a window of light and the floor (night: lamp light).
  function backdrop() {
    const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const g = c.getContext("2d"), dk = night();
    g.scale(view.d, view.d); const W = view.w, H = view.h;
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, dk ? "#1d2440" : "#ffe9cf"); gr.addColorStop(1, dk ? "#141a2e" : "#f6cfa6"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.translate(view.x, view.y); g.scale(view.s, view.s);
    // Pegboard panel with holes.
    gr = g.createLinearGradient(0, 40, 0, 820); gr.addColorStop(0, dk ? "#2c3456" : "#f3cf9f"); gr.addColorStop(1, dk ? "#232a48" : "#e9b983"); g.fillStyle = gr; rr(g, 14, 40, 572, 780, 30); g.fill();
    g.lineWidth = 6; g.strokeStyle = dk ? "#3a4470" : "#c98f55"; g.stroke(); g.fillStyle = dk ? "#1a2040" : "#cf9d68";
    for (let y = 70; y < 810; y += 32) for (let x = 44; x < 570; x += 32) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.fillStyle = dk ? "#ffffff10" : "#ffffff40"; for (let y = 70; y < 810; y += 32) for (let x = 44; x < 570; x += 32) { g.beginPath(); g.arc(x + .8, y + 1.6, 2.2, 0, 7); g.fill(); }
    // Window light (day) or a lamp cone (night).
    if (dk) { gr = g.createRadialGradient(470, 40, 10, 470, 40, 520); gr.addColorStop(0, "#ffd88a55"); gr.addColorStop(1, "#ffd88a00"); g.fillStyle = gr; g.fillRect(0, 0, 600, 900); g.fillStyle = "#ffe2a0"; g.beginPath(); g.ellipse(470, 30, 46, 14, 0, 0, 7); g.fill(); }
    else { gr = g.createLinearGradient(420, 0, 250, 700); gr.addColorStop(0, "#ffffff66"); gr.addColorStop(1, "#ffffff00"); g.fillStyle = gr; g.beginPath(); g.moveTo(430, 0); g.lineTo(560, 0); g.lineTo(380, 900); g.lineTo(160, 900); g.fill(); }
    // Floor boards.
    gr = g.createLinearGradient(0, 840, 0, 900); gr.addColorStop(0, dk ? "#3a2c2a" : "#c98c55"); gr.addColorStop(1, dk ? "#241a1a" : "#a5683a"); g.fillStyle = gr; g.fillRect(-600, 846, 1800, 400);
    g.fillStyle = "#00000022"; g.fillRect(-600, 846, 1800, 5);
    // The fixed machine: shelves and walls as wooden planks.
    for (const s of L.segs || []) plank(g, s[0], s[1], s[2], s[3], 16, WOOD);
    // The start chute: a blue pipe that comes down from the ceiling and bends toward the way the ball rolls.
    const st = L.start, dir = (st.vx || 0) >= 0 ? 1 : -1; g.save(); g.translate(st.x, st.y); g.scale(dir, 1);
    gr = g.createLinearGradient(-48, 0, -4, 0); gr.addColorStop(0, "#245a9e"); gr.addColorStop(.45, "#5fa8f0"); gr.addColorStop(1, "#245a9e");
    g.fillStyle = gr; g.beginPath(); g.moveTo(-48, -st.y - 20); g.lineTo(-48, -10); g.quadraticCurveTo(-48, 22, -14, 22); g.lineTo(4, 22); g.lineTo(4, -22); g.lineTo(-4, -22); g.lineTo(-4, -st.y - 20); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = "#173a66"; g.stroke();
    g.fillStyle = "#3f8fe0"; rr(g, -2, -27, 12, 54, 5); g.fill(); g.stroke(); g.globalAlpha = .45; g.fillStyle = "#fff"; g.fillRect(-40, -st.y, 6, st.y - 14); g.globalAlpha = 1; g.restore();
    g.restore(); return c;
  }
  // Pooch's red bowl, with his name on it.
  function bowl(g, x, y) {
    g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(x, y + 34, 56, 9, 0, 0, 7); g.fill();
    const gr = g.createLinearGradient(0, y - 34, 0, y + 30); gr.addColorStop(0, "#ff8a7a"); gr.addColorStop(.5, "#e4443a"); gr.addColorStop(1, "#9c2420");
    g.beginPath(); g.moveTo(x - 50, y - 30); g.lineTo(x + 50, y - 30); g.lineTo(x + 38, y + 30); g.lineTo(x - 38, y + 30); g.closePath(); g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = "#6b1512"; g.stroke();
    g.fillStyle = "#ffd5cc"; g.beginPath(); g.ellipse(x, y - 30, 50, 8, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#7a1d18"; g.beginPath(); g.ellipse(x, y - 30, 42, 5, 0, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = "400 17px 'Lilita One',sans-serif"; g.textAlign = "center"; g.fillText("POOCH", x, y + 8);
  }
  // One part, drawn around (x, y). ghost = see-through (a dragged part or a hint).
  function drawPart(c, type, flip, x, y, opt = {}) {
    const m = flip ? -1 : 1, hit = opt.hit || 0; c.save(); if (opt.alpha != null) c.globalAlpha = opt.alpha;
    if (type === "ramp") { const sq = 1 + hit * .06; c.translate(x, y); c.scale(sq, 1 / sq); plank(c, -56 * m, -24, 56 * m, 24, 18, TEAL); for (const k of [-.6, .6]) { c.fillStyle = "#e8fff8"; c.beginPath(); c.arc(56 * k * m, 24 * k, 3.4, 0, 7); c.fill(); c.strokeStyle = "#0c4e45"; c.lineWidth = 1.5; c.stroke(); } }
    else if (type === "curve") { c.translate(x, y); c.scale(m, 1); const pts = T.arc(56, -56, 112, 1, 18); c.lineCap = "round"; c.lineJoin = "round";
      const path = () => { c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); };
      c.save(); c.translate(3, 7); path(); c.strokeStyle = "#0000002e"; c.lineWidth = 20; c.stroke(); c.restore();
      path(); c.strokeStyle = ORANGE[3]; c.lineWidth = 21; c.stroke(); path(); c.strokeStyle = ORANGE[2]; c.lineWidth = 16; c.stroke();
      c.save(); c.translate(-1.5, -1.5); path(); c.strokeStyle = ORANGE[1]; c.lineWidth = 11; c.stroke(); c.restore();
      c.save(); c.translate(-3, -3); path(); c.strokeStyle = "#ffffffa0"; c.lineWidth = 3; c.stroke(); c.restore(); }
    else if (type === "bumper") { const r = 22 * (1 + hit * .25); c.translate(x, y);
      c.fillStyle = "#0000002e"; c.beginPath(); c.arc(3, 7, r, 0, 7); c.fill();
      const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, "#ffd0e0"); g.addColorStop(.45, hit ? "#ff6a9a" : "#ff3d6e"); g.addColorStop(1, "#a3123f");
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = "#5e0a24"; c.stroke();
      c.beginPath(); c.arc(0, 0, r * .55, 0, 7); c.strokeStyle = "#ffffffb0"; c.lineWidth = 2.5; c.stroke(); c.fillStyle = "#ffffffc0"; c.beginPath(); c.ellipse(-r * .38, -r * .45, r * .26, r * .14, -.6, 0, 7); c.fill();
      if (hit) { c.globalAlpha *= hit; c.beginPath(); c.arc(0, 0, r * 1.7, 0, 7); c.strokeStyle = "#ffe36b"; c.lineWidth = 4; c.stroke(); } }
    else if (type === "spring") { c.translate(x, y); const sq = 1 - hit * .35; c.fillStyle = "#0000002e"; rr(c, -38, 22, 80, 10, 5); c.fill();
      c.strokeStyle = "#6c7a92"; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(i % 2 ? 22 : -22, 40 - i * (24 * sq + 2) / 6); c.stroke();
      plank(c, -40, 14 + (1 - sq) * 18, 40, 14 + (1 - sq) * 18, 12, ORANGE); }
    c.restore();
  }
  // A placed part's hit glow fades out over a few frames.
  const hitOf = i => Math.max(0, (flash[i] || 0));
  function drawBall(c, b) {
    const sp = Math.hypot(b.vx, b.vy), k = Math.min(.18, sp / 9000), a = Math.atan2(b.vy, b.vx), r = T.R;
    c.save(); c.translate(b.x, b.y); c.fillStyle = "#00000030"; c.beginPath(); c.ellipse(2, r * .9, r * .9, r * .3, 0, 0, 7); c.fill();
    c.rotate(a); c.scale(1 + k, 1 - k); c.rotate(-a);
    const g = c.createRadialGradient(-r * .4, -r * .45, r * .1, 0, 0, r); g.addColorStop(0, "#ffffff"); g.addColorStop(.35, "#c9d6e8"); g.addColorStop(1, "#4f5d78");
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = "#2c3446"; c.stroke(); c.restore();
  }
  // The golden bolt: a bobbing hex nut with a glow.
  function drawBolt(c, x, y, t) {
    const by = y + Math.sin(t * 3) * (reduced() ? 0 : 4); c.save(); c.translate(x, by);
    const gl = c.createRadialGradient(0, 0, 4, 0, 0, 34); gl.addColorStop(0, "#ffe27a88"); gl.addColorStop(1, "#ffe27a00"); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill();
    c.rotate(t * .8); c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } c.closePath();
    const g = c.createLinearGradient(-15, -15, 15, 15); g.addColorStop(0, "#fff3b0"); g.addColorStop(.5, "#ffc23a"); g.addColorStop(1, "#c07a10"); c.fillStyle = g; c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#7a4a06"; c.stroke();
    c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fillStyle = "#7a4a06"; c.fill(); c.restore();
  }
  // Buttons (press a ball onto them), gates (striped bars) and droppers (a hopper holding a ball).
  function drawProps(c, st, t) {
    for (const u of st ? st.buttons : (L.buttons || [])) { c.save(); c.translate(u.x, u.y); c.fillStyle = "#4a3a30"; rr(c, -u.w / 2 - 6, 4, u.w + 12, 12, 5); c.fill(); const dn = u.down ? 6 : 0; const g = c.createLinearGradient(0, -8 + dn, 0, 6); g.addColorStop(0, u.down ? "#8ff0a0" : "#ff9a8a"); g.addColorStop(1, u.down ? "#22a04a" : "#d8322a"); c.fillStyle = g; rr(c, -u.w / 2, -8 + dn, u.w, 12, 6); c.fill(); c.lineWidth = 2; c.strokeStyle = "#3a1a10"; c.stroke(); c.restore(); }
    for (const q of L.gates || []) { const open = st?.world.gates.find(o => o.id === q.id)?.open, k = open ? Math.min(1, (t - (q.t0 ??= t)) * 4) : (q.t0 = undefined, 0); c.save(); c.globalAlpha = 1 - k * .85; c.translate(0, -k * 30); const [ax, ay] = q.a, [bx, by] = q.b; c.lineCap = "round"; c.lineWidth = 14; c.strokeStyle = "#3a2a10"; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([12, 12]); c.lineWidth = 10; c.strokeStyle = "#ffc93a"; c.stroke(); c.lineDashOffset = 12; c.strokeStyle = "#2a2a2a"; c.stroke(); c.setLineDash([]); c.restore(); }
    for (const d of st ? st.droppers : (L.droppers || [])) { c.save(); c.translate(d.x, d.y); c.fillStyle = "#6d7d9a"; rr(c, -26, -34, 52, 26, 8); c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#2c3446"; c.stroke(); if (!d.out) drawBall(c, {x: 0, y: -2, vx: 0, vy: 0}); c.restore(); }
  }
  // Dust puffs, sparks and confetti on the machine's own canvas.
  function puff(x, y, n, col, sp = 90) { if (reduced()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.4 + Math.random()); fx.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 3 + Math.random() * 4, life: .5 + Math.random() * .3, age: 0, col}); } }

  function frame(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
    if (phase === "run" && mach) {
      const b = mach.st.balls.find(o => o.live), g = L.goal, near = b && Math.abs(b.x - g.x) < 90 && b.y > g.y - 170 && b.y < g.y && b.vy > 0;
      acc += dt * (near && !reduced() ? .4 : 1); let n = 0; while (acc >= T.DT && n < 40 && !mach.st.done) { acc -= T.DT; n++; effects(mach.step()); }
      if (mach.st.done) end();
    }
    for (const k in flash) flash[k] = Math.max(0, flash[k] - dt * 4);
    fx = fx.filter(p => (p.age += dt) < p.life); for (const p of fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }
    shake = Math.max(0, shake - dt * 3);
    draw(t); requestAnimationFrame(frame);
  }
  function draw(t) {
    const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); if (!bg) bg = backdrop(); c.drawImage(bg, 0, 0);
    c.setTransform(view.d, 0, 0, view.d, 0, 0); c.translate(view.x, view.y); if (shake) c.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10); c.scale(view.s, view.s);
    const st = mach?.st;
    // Last run's path, faint, while building.
    if (phase !== "run" && trail.length) { c.fillStyle = night() ? "#ffffff30" : "#6b3d1730"; for (const [x, y] of trail) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } }
    for (const [x, y] of L.bumpers || []) drawPart(c, "bumper", false, x, y, {hit: flash.b || 0});
    drawProps(c, st, t);
    // Empty slots glow; the one under a dragged part glows brighter.
    L.slots.forEach(([x, y], i) => { if (place[i]) return; if (phase === "run") return; const hot = drag && drag.slot === i, pulse = reduced() ? .5 : .5 + .5 * Math.sin(t * 3 + i);
      c.save(); c.setLineDash([10, 8]); c.lineWidth = hot ? 5 : 3; c.strokeStyle = hot ? "#ffb02e" : `rgba(255,255,255,${.55 + pulse * .35})`; c.fillStyle = hot ? "#ffd27a55" : `rgba(255,240,200,${.16 + pulse * .12})`; rr(c, x - 52, y - 52, 104, 104, 22); c.fill(); c.stroke(); c.setLineDash([]);
      c.fillStyle = hot ? "#ffb02e" : "#ffffffcc"; c.font = "400 34px 'Lilita One',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("+", x, y + 2); c.restore(); });
    place.forEach((p, i) => { if (p && !(drag && drag.from === i)) drawPart(c, p.type, p.flip, ...L.slots[i], {hit: hitOf(i)}); });
    if (hint && phase === "build" && !place[hint.slot]) drawPart(c, hint.type, hint.flip, ...L.slots[hint.slot], {alpha: .35 + .25 * Math.sin(t * 5)});
    if (L.bolt && !(st?.gotBolt) && !(won && won.bolt)) drawBolt(c, L.bolt.x, L.bolt.y, t);
    // Pooch waits beside his bowl (or peeks over it when walls box it in) and hops on the catch.
    const side = L.pooch === "left" ? -1 : L.pooch === "behind" ? 0 : 1, px = L.goal.x + side * 92 + (side ? 0 : 6), py = L.goal.y + (side ? 36 : -2), hop = finale ? Math.max(0, Math.sin(Math.min(1, (t - finale) * 2.2) * Math.PI)) * 40 : 0;
    if (pooch.complete && pooch.naturalWidth) { const h = side ? 120 : 104, w = h * pooch.naturalWidth / pooch.naturalHeight; c.save(); c.translate(px, py - hop); if (side < 0) c.scale(-1, 1); c.drawImage(pooch, -w / 2, -h, w, h); c.restore(); }
    bowl(c, L.goal.x, L.goal.y);
    if (st) for (const b of st.balls) if (b.live || st.win) drawBall(c, b);
    if (!st && phase !== "run") drawBall(c, {x: L.start.x, y: L.start.y, vx: 0, vy: 0});
    if (finale && biscuitImg.complete) { const k = Math.min(1, (t - finale) * 1.6), bx = L.goal.x + (px - L.goal.x) * k, by = L.goal.y - 40 - Math.sin(k * Math.PI) * 120 + (py - 90 - L.goal.y + 40) * k, s = 44 * (1 - k * .3); c.drawImage(biscuitImg, bx - s / 2, by - s / 2, s, s); }
    for (const p of fx) { c.globalAlpha = 1 - p.age / p.life; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } c.globalAlpha = 1;
    // Where a broken run stopped: a pulsing ring.
    if (mark && phase === "fail") { const k = reduced() ? .5 : (t * 1.4) % 1; c.lineWidth = 4; c.strokeStyle = `rgba(255,90,60,${1 - k})`; c.beginPath(); c.arc(mark.x, mark.y, 18 + k * 30, 0, 7); c.stroke(); c.strokeStyle = "#ff5a3c"; c.beginPath(); c.arc(mark.x, mark.y, 18, 0, 7); c.stroke(); }
    if (drag && drag.moved) { const [wx, wy] = toWorld(drag.px, drag.py - (drag.touch ? 60 : 0)), s = drag.slot != null ? L.slots[drag.slot] : [wx, wy]; drawPart(c, drag.type, drag.flip, s[0], s[1], {alpha: drag.slot != null ? .9 : .7}); }
  }
  // Sound, sparkle and shake for what the machine did this tick.
  let lastLand = 0;
  function effects(ev) {
    for (const e of ev) {
      if (e.k === "part") sfx("coin", e.n + 1);
      else if (e.k === "hit") { flash[e.tag] = 1; if (e.v > 160) puff(e.x, e.y + 10, 5, "#fff3dd"); }
      else if (e.k === "bump") { flash[e.tag] = 1; sfx("pop"); puff(e.x, e.y, 10, "#ffe36b", 160); if (!reduced()) shake = Math.max(shake, .35); }
      else if (e.k === "land") { if (mach.st.t - lastLand > .12) { lastLand = mach.st.t; sfx("tap"); } puff(e.x, e.y + 12, 6, night() ? "#c9c0d8" : "#fff1dc"); if (e.v > 520 && !reduced()) shake = Math.max(shake, .25); }
      else if (e.k === "clack") sfx("flip");
      else if (e.k === "bolt") { sfx("star", 2); puff(e.x, e.y, 16, "#ffd23a", 200); J()?.sparkle?.(pointOf(e.x, e.y)); }
      else if (e.k === "press") sfx("slam");
      else if (e.k === "open" || e.k === "drop") sfx("whoosh");
    }
  }
  const pointOf = (x, y) => { const r = stage.getBoundingClientRect(), [sx, sy] = toScreen(x, y); return {x: r.left + sx, y: r.top + sy}; };

  // ---- Play: Go, the end of a run, the win. ----
  function go() {
    if (phase === "win") return next();
    if (phase === "run") { phase = "build"; mach = null; render(); return; }
    phase = "run"; tries++; mach = T.machine(L, place); acc = 0; mark = null; hint = null; sfx("whoosh"); talk("Here it goes!"); render();
  }
  function end() {
    const st = mach.st; trail = st.trail.slice();
    if (st.win) {
      const r = {win: true, bolt: st.gotBolt, parts: place.filter(Boolean).length, tries}, n = T.stars(L, r), id = L.id; won = r; phase = "win"; finale = performance.now() / 1000;
      const first = !save.stars[id]; save.stars[id] = Math.max(save.stars[id] || 0, n); if (r.bolt) save.bolts[id] = 1; save.last = Math.min(LEVELS.length - 1, li + 1); store();
      sfx("win"); puff(L.goal.x, L.goal.y - 30, 28, "#ffd23a", 260); puff(L.goal.x, L.goal.y - 30, 18, "#7fe0c8", 220); talk("Pooch got a biscuit!");
      track("level_complete", {level: li + 1, moves: r.parts, seconds: Math.max(0, Math.round((Date.now() - shownAt) / 1000)), kind: first ? "first" : "replay"});
      setTimeout(() => winCard(n, r), reduced() ? 400 : 1300);
    } else {
      phase = "fail"; mark = {x: Math.max(30, Math.min(T.W - 30, st.at.x)), y: Math.min(820, st.at.y)}; sfx("miss"); track("level_fail", {level: li + 1});
      talk({fell: "The ball fell off here. Something needs to catch it.", stopped: "The ball ran out of push here.", slow: "Close! It never settled in the bowl. Try another way."}[st.reason] || "Not quite. Try another way.");
    }
    render();
  }
  function talk(text) { say.textContent = text; }
  // The win card: three stars, each with what it was for, then Next.
  function winCard(n, r) {
    const rows = [["Pooch got the biscuit", true], [L.bolt ? "Picked up the golden bolt" : "No bolt on this level", r.bolt || !L.bolt], [r.tries <= T.TRIES ? `Solved in ${r.tries} ${r.tries === 1 ? "try" : "tries"}` : `Solved in ${r.tries} tries (${T.TRIES} or fewer earns this star)`, r.tries <= T.TRIES]];
    sheet(`<p class="tk-kick">Level ${li + 1} cleared</p><h2 id="panel-title">${L.name}</h2><div class="tk-stars">${rows.map(([, ok], i) => `<svg class="${ok ? "got" : ""}" style="--d:${i * .18}s" viewBox="0 0 24 24"><use href="#i-star"/></svg>`).join("")}</div>
      <ul class="tk-why">${rows.map(([t, ok]) => `<li class="${ok ? "ok" : ""}">${t}</li>`).join("")}</ul>
      <div class="tk-row"><button class="tk-btn" id="w-again">Play again</button>${li < LEVELS.length - 1 ? `<button class="tk-btn go" id="w-next">Next level</button>` : `<button class="tk-btn go" id="w-levels">All levels</button>`}</div>`);
    for (let k = 0; k < n; k++) setTimeout(() => sfx("star", k), 300 + k * 180);
    $("w-again").onclick = () => { closeSheet(); load(li); }; ($("w-next") || {}).onclick = () => { closeSheet(); next(); }; ($("w-levels") || {}).onclick = () => levels();
    ($("w-next") || $("w-levels")).focus();
  }
  const next = () => load(Math.min(LEVELS.length - 1, li + 1));
  // The sheet's content is replaced each time, so the save control goes back to its hidden park first.
  const parkSync = () => { const sy = $("tk-sync"), pk = $("tk-sync-park"); if (sy && pk && sy.parentElement !== pk) pk.append(sy); };
  function sheet(html) { parkSync(); $("panel").innerHTML = html; $("sheet").hidden = false; }
  function closeSheet() { $("sheet").hidden = true; parkSync(); }
  const open = i => i === 0 || !!save.stars[LEVELS[i - 1].id] || /[?&]all\b/.test(location.search);
  // The level list: 8 machines in Mack's garage, each with its best stars.
  function levels() {
    sheet(`<p class="tk-kick">Workshop 1</p><h2 id="panel-title">Mack's Garage</h2><div class="tk-lv">${LEVELS.map((v, i) => `<button data-i="${i}" ${open(i) ? "" : "disabled"} class="${i === li ? "here" : ""}"><b>${i + 1}</b><i>${[0, 1, 2].map(k => `<em class="${(save.stars[v.id] || 0) > k ? "got" : ""}"></em>`).join("")}</i></button>`).join("")}</div><div class="tk-row"><button class="tk-btn" id="lv-close">Close</button></div>`);
    $("panel").querySelectorAll("[data-i]").forEach(b => b.onclick = () => { closeSheet(); load(+b.dataset.i); }); $("lv-close").onclick = closeSheet; const sy = $("tk-sync"); if (sy) $("panel").querySelector(".tk-lv").after(sy);
  }

  // ---- The hand and the slots. ----
  const left = type => (L.hand[type] || 0) - place.filter(p => p && p.type === type).length;
  // The hand and the slot buttons are built once per level (rebuilding them mid-tap would swallow the click);
  // render() only updates them.
  function buildControls() {
    const types = T.ORDER.filter(k => L.hand[k]);
    handEl.innerHTML = types.map(k => `<button class="tk-card" data-type="${k}" aria-pressed="false"><canvas width="150" height="96" aria-hidden="true"></canvas><b>${T.PARTS[k].name}</b><i></i></button>`).join("");
    handEl.querySelectorAll(".tk-card").forEach(b => { const k = b.dataset.type, c = b.querySelector("canvas").getContext("2d"), z = {ramp: .55, curve: .42, bumper: 1, spring: .7}[k]; c.scale(z, z); drawPart(c, k, false, 75 / z, (k === "curve" ? 44 : 50) / z);
      b.onpointerdown = e => startDrag(e, k, null); b.onclick = () => { if (drag?.moved) return; pick = pick === k ? null : k; if (pick) talk(`${T.PARTS[k].says} Tap a glowing spot to put it there.`); render(); }; });
    slotsEl.innerHTML = L.slots.map((_, i) => `<button class="tk-slot" data-i="${i}"></button>`).join("");
    slotsEl.querySelectorAll(".tk-slot").forEach(b => { const i = +b.dataset.i; b.onpointerdown = e => { if (place[i]) startDrag(e, place[i].type, i); }; b.onclick = () => tapSlot(i); });
  }
  function render() {
    handEl.querySelectorAll(".tk-card").forEach(b => { const k = b.dataset.type; b.setAttribute("aria-pressed", String(pick === k)); b.disabled = left(k) <= 0 || phase === "run"; b.querySelector("i").textContent = left(k); b.setAttribute("aria-label", `${T.PARTS[k].name}, ${left(k)} left`); });
    slotsEl.querySelectorAll(".tk-slot").forEach(b => { const i = +b.dataset.i, p = place[i]; b.disabled = phase === "run"; b.setAttribute("aria-label", `Spot ${i + 1}: ${p ? T.PARTS[p.type].name + (T.PARTS[p.type].flips ? (p.flip ? ", facing left" : ", facing right") : "") : "empty"}`); });
    placeSlotButtons();
    goBtn.textContent = {run: "Stop", fail: "Try again", win: "Next"}[phase] || "Go!"; goBtn.classList.toggle("long", phase === "fail"); goBtn.classList.toggle("ready", phase === "build" && place.some(Boolean));
    $("tries").textContent = Math.min(tries, 99); $("tries-pill").classList.toggle("over", tries > T.TRIES || (tries === T.TRIES && phase === "fail"));
    $("bolt-chip").hidden = !L.bolt; $("bolt-chip").classList.toggle("got", !!save.bolts[L.id]);
    $("btn-clear").disabled = phase === "run" || !place.some(Boolean); $("btn-hint").disabled = phase === "run";
  }
  // Back to building after a run (parts stay where they are).
  const toBuild = () => { if (phase === "fail" || phase === "win") { phase = "build"; mach = null; mark = null; finale = 0; won = null; } };
  function putPart(i, type, flip = false) { toBuild(); if (place[i]) return false; if (left(type) <= 0) return false; place[i] = {type, flip}; flash[i] = 1; sfx("pop"); puff(...L.slots[i], 8, "#fff3dd", 120); J()?.press?.(slotsEl.children[i]); if (left(type) <= 0 && pick === type) pick = null; if (hint && hint.slot === i) hint = null; render(); return true; }
  function tapSlot(i) {
    if (phase === "run" || drag?.moved) return; toBuild();
    if (!place[i] && pick) { putPart(i, pick); if (!place.some((p, k) => !p && k !== i)) talk("Ready? Press Go!"); return; }
    if (!place[i]) { talk("Drag a part from below onto a glowing spot."); render(); return; }
    const p = place[i]; if (T.PARTS[p.type].flips) { p.flip = !p.flip; sfx("flip"); flash[i] = 1; talk(`${T.PARTS[p.type].name} turned to face ${p.flip ? "left" : "right"}.`); } else { place[i] = null; sfx("tap"); talk(`${T.PARTS[p.type].name} back in the box.`); }
    render();
  }
  // Drag a part from the hand (from = null) or from a slot onto a slot; let go anywhere else to put it back in the box.
  function startDrag(e, type, from) {
    if (phase === "run" || (from == null && left(type) <= 0)) return;
    drag = {type, from, flip: from != null ? place[from].flip : false, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, moved: false, slot: null, touch: e.pointerType === "touch", id: e.pointerId};
    addEventListener("pointermove", moveDrag); addEventListener("pointerup", endDrag); addEventListener("pointercancel", endDrag);
  }
  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.px = e.clientX; drag.py = e.clientY; if (!drag.moved && Math.hypot(drag.px - drag.x0, drag.py - drag.y0) > 10) { drag.moved = true; toBuild(); document.body.classList.add("tk-dragging"); }
    if (!drag.moved) return; const [wx, wy] = toWorld(drag.px, drag.py - (drag.touch ? 60 : 0)); let best = null, bd = 85;
    L.slots.forEach(([x, y], i) => { const d = Math.hypot(x - wx, y - wy); if (d < bd && (!place[i] || i === drag.from)) { bd = d; best = i; } });
    if (best !== drag.slot && best != null) sfx("tap"); drag.slot = best;
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return; removeEventListener("pointermove", moveDrag); removeEventListener("pointerup", endDrag); removeEventListener("pointercancel", endDrag);
    const d = drag; document.body.classList.remove("tk-dragging");
    // The click that follows a drag must not also count as a tap, so the drag clears on the next tick.
    if (d.moved) { if (d.from != null) place[d.from] = null; if (d.slot != null) { putPart(d.slot, d.type, d.flip); onPlaced?.(); } else { sfx("tap"); talk(`${T.PARTS[d.type].name} back in the box.`); } setTimeout(() => { drag = null; render(); }, 0); }
    else drag = null;
  }
  let onPlaced = null;
  // A hint: one part of the stored answer the player doesn't have yet. The first per level is free; more cost 8 biscuits.
  function giveHint() {
    toBuild(); const ans = L.answer || [], miss = ans.map((p, i) => p && !(place[i] && place[i].type === p.type && place[i].flip === p.flip) ? i : -1).filter(i => i >= 0);
    if (!miss.length) { talk("Your parts match the answer. Press Go!"); return render(); }
    if (hintsUsed > 0 && !(window.NTBiscuits?.spend?.(8, "Tinker hint"))) { talk("Another hint costs 8 biscuits. Clear a level to earn more."); return render(); }
    hintsUsed++; const i = miss[0], p = ans[i]; if (place[i] && place[i].type !== p.type) place[i] = null; if (place[i] && place[i].flip !== p.flip) { hint = null; talk(`Tap the ${T.PARTS[p.type].name.toLowerCase()} to turn it around.`); return render(); }
    hint = {slot: i, ...p}; talk(`Try a ${T.PARTS[p.type].name.toLowerCase()} on the glowing spot${T.PARTS[p.type].flips ? `, facing ${p.flip ? "left" : "right"}` : ""}.`); $("hint-n").textContent = "8"; render();
  }
  function load(i) {
    li = Math.max(0, Math.min(LEVELS.length - 1, i)); L = LEVELS[li]; place = Array(L.slots.length).fill(null); phase = "build"; mach = null; trail = []; mark = null; hint = null; hintsUsed = 0; won = null; finale = 0; pick = null; tries = 0; shownAt = Date.now();
    $("level-name").textContent = L.name; $("level-n").textContent = `Level ${li + 1} of ${LEVELS.length}`; $("hint-n").textContent = "free"; talk(L.tip); bg = null; buildControls(); layout(); render(); save.last = li; store();
    track("level_start", {level: li + 1}); guide();
  }
  // The first-level guide (shared NTCoach, shown once): drag the part here, then press Go.
  function guide() {
    if (!window.NTCoach?.owns?.("tinker2") || li !== 0) return;
    window.NTCoach.run("tinker2", [
      {at: () => handEl.querySelector(".tk-card"), text: "Drag the ramp onto the glowing spot.", until: next => { onPlaced = () => { onPlaced = null; next(); }; return () => { onPlaced = null; }; }, to: () => slotsEl.children[0]},
      {at: () => goBtn, text: "Now press Go and watch your machine work!", until: "tap"}
    ]);
  }
  goBtn.onclick = go; $("btn-clear").onclick = () => { toBuild(); place = place.map(() => null); sfx("tap"); talk("All parts back in the box."); render(); }; $("btn-hint").onclick = giveHint; $("btn-levels").onclick = levels;
  $("sheet").addEventListener("click", e => { if (e.target.id === "sheet" && phase !== "win") closeSheet(); }); addEventListener("keydown", e => { if (e.key === "Escape" && !$("sheet").hidden && phase !== "win") closeSheet(); });
  const soundBtn = $("btn-sound"), syncSound = () => soundBtn.setAttribute("aria-pressed", String(J()?.sound?.on?.() !== false)); soundBtn.onclick = () => { J()?.sound?.set?.(!(J()?.sound?.on?.())); syncSound(); }; addEventListener("nt:sound", syncSound); syncSound();
  new ResizeObserver(layout).observe(stage); new MutationObserver(() => { bg = null; }).observe(doc, {attributes: true, attributeFilter: ["class"]});
  document.fonts?.ready?.then(() => { bg = null; });
  load(Math.min(save.last || 0, LEVELS.length - 1)); track("game_start", {}); requestAnimationFrame(frame);
  // Test hooks (Playwright): place a part, run, read the state.
  window.Tinker2 = {put: (i, type, flip = false) => { putPart(i, type, flip); }, go, load, state: () => ({li, phase, place: place.slice(), win: mach?.st.win, reason: mach?.st.reason}), level: () => L};
})();
