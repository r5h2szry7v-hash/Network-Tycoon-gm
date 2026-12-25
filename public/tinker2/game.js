// Tinker Factory (rebuild prototype): the page. A side-view machine on a canvas, a hand of parts to drag into its
// glowing slots, and a Go button that runs the real machine (public/tinker2/rules.js) with sound, dust, sparks and a
// little screen shake. A broken run stops where it broke, marks the spot and Mack says why; the parts stay put, so a
// retry is one tap. Pooch's catch ends a good run. Art is code-drawn stand-ins (glossy toon shading) until the painted
// batch lands. Reduced motion keeps the run (it is the game) but drops shake, slow motion and particles.
(() => {
  "use strict";
  // Played from the Daily Puzzle Pack (/tinker2/?pack=DATE, public/daily/native.js): one machine for the day, picked by
  // rules.js daily() from the date, with its own save so the workshop progress is left alone.
  const daily = window.NTDaily || null, ALL = window.TinkerLevels || [];
  // ?try plays the level being made in the level workbench (/tinker2/editor.html), with a save of its own.
  const trying = !daily && /[?&]try\b/.test(location.search) ? (() => { try { const v = JSON.parse(localStorage.getItem("nt-tinker2-try") || "null"); return v?.segs && v.slots ? v : null; } catch { return null; } })() : null;
  // Build your own (build.mjs, loaded only when asked for): ?build is the player's own wall, and ?m=CODE is a machine a friend shared. Both report and pay
  // nothing, like the workbench. A link that is not a machine that works opens the game as usual, with a word about it.
  const T = window.TinkerRules, MINE = "nt-tinker2-mine", query = new URLSearchParams(location.search), code = !daily && !trying ? query.get("m") : null, friend = code ? T.readMachine(code) : null, shared = friend && !T.madeProblem(friend) ? T.makeLevel(friend) : null;
  const making = !daily && !trying && !shared && query.has("build") ? {level: null} : null, guest = trying || shared || making;
  const LEVELS = daily && ALL.length ? [T.daily(ALL, daily.tier, daily.random("level")(), daily.random("spare")())] : trying ? [trying] : shared ? [shared] : making ? [making.level = T.makeLevel({start: {x: 70, y: 190, vx: 90}, goal: {x: 480, y: 790}, pooch: "left", bolt: null, segs: [], parts: []})] : ALL, J = () => window.NTJuice, doc = document.documentElement, $ = id => document.getElementById(id);
  const KEY = daily ? daily.storage("tinkerFactory2") : guest ? "nt-tinker2-try-save" : "tinkerFactory2", track = (e, p) => { if (guest) return; try { window.ntTrack?.(e, p); } catch {} }; // a workbench test play reports nothing and pays nothing
  const reduced = () => !!J()?.reduced?.() || doc.classList.contains("pref-reduced-motion");
  const sfx = (n, k) => J()?.play?.(n, k);
  // The workshop's own sounds (juice pass, Dec 2026): one small WebAudio voice per kind of part, through the shared mixer
  // and the shared sound switch. boing = spring or trampoline, ding = bumper, clunk = seesaw, clack = domino, tick = gear,
  // whirr = fan, puff = balloon pop, creak = bucket lift, rattle = belt.
  const noiseBuf = {}, part = (name, k = 1) => { try { if (localStorage.getItem("nt-sound") === "off") return; } catch {} const m = J()?.mixer?.(); if (!m) return; const a = m.ctx, t0 = a.currentTime;
    const osc = (type, f0, f1, dur, vol, at = 0, vib = 0) => { const o = a.createOscillator(), g = a.createGain(), t = t0 + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib; lg.gain.value = f0 * .08; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); } g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * k, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(m.out); o.start(t); o.stop(t + dur + .02); };
    const hiss = (dur, f, q, vol, at = 0) => { const sr = a.sampleRate, b = noiseBuf[sr] || (noiseBuf[sr] = (() => { const nb = a.createBuffer(1, sr * .5, sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; })()), s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t = t0 + at; s.buffer = b; fl.type = "bandpass"; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * k, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(m.out); s.start(t); s.stop(t + dur + .02); };
    ({boing: () => { osc("sine", 180, 520, .28, .5, 0, 22); osc("triangle", 90, 260, .2, .2); },
      ding: () => { osc("sine", 1320, 1300, .35, .32); osc("sine", 2650, 2600, .18, .1); },
      clunk: () => { osc("triangle", 150, 70, .16, .5); hiss(.05, 900, 2, .25); },
      clack: () => { hiss(.035, 2600, 6, .45); osc("square", 820, 600, .03, .06); },
      tick: () => { for (let i = 0; i < 3; i++) hiss(.02, 3400, 9, .3, i * .045); },
      whirr: () => { hiss(.45, 600, 1.2, .18); osc("sawtooth", 95, 120, .45, .04); },
      puff: () => { hiss(.12, 1800, .8, .6); osc("sine", 300, 90, .12, .3); },
      creak: () => { osc("sawtooth", 140, 220, .3, .05, 0, 9); hiss(.25, 1200, 4, .08); },
      rattle: () => { for (let i = 0; i < 4; i++) hiss(.018, 2000 + i * 150, 7, .2, i * .03); }})[name]?.(); };
  const cv = $("scene"), cx = cv.getContext("2d"), stage = $("stage"), slotsEl = $("slots"), handEl = $("hand"), say = $("say"), goBtn = $("btn-go");
  let save = {v: 1, stars: {}, bolts: {}, last: 0};
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}") || {}); } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  const pooch = new Image(); pooch.src = "/images/dog-tan.webp";
  const biscuitImg = new Image(); biscuitImg.src = "/images/brand/biscuit-whole.webp";
  // Gary's painted pieces (art batch 10, public/tinker2/art/): each one replaces its code-drawn stand-in once it loads,
  // so the code art stays as the fallback. A newly loaded picture redraws the room and the hand.
  const ART = {}, art = k => { const i = ART[k]; return i && i.complete && i.naturalWidth ? i : null; }; let artDirty = false;
  function loadArt(keys) { for (const k of keys) if (k && !ART[k]) { const i = ART[k] = new Image(); i.decoding = "async"; i.onload = () => { bg = null; artDirty = true; }; i.src = `/tinker2/art/${k}.webp`; } }
  loadArt(["plank", "ramp", "curve", "bumper", "bumper-hit", "ball", "pipe", "bowl", "bolt", "button-up", "button-down", "lid", "hopper", "pooch-catch", "domino", "seesaw", "spring", "trampoline", "fan", "pin", "balloon", "bucket", "pulley", "gear", "conveyor", "switch"]);
  let li = 0, L = null, place = [], phase = "build", mach = null, acc = 0, last = 0, fx = [], shake = 0, flash = {}, trail = [], mark = null, hint = null, hintsUsed = 0, tries = 0, shownAt = 0, won = null, bg = null, view = {s: 1, x: 0, y: 0, w: 0, h: 0, d: 1};
  let drag = null, pick = null, finale = 0, zoom = 1, zoomTo = 1;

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
    // The painted shelf board in three pieces (two ends kept, the middle stretched) so long walls keep round ends.
    const pk = col === WOOD && art("plank"); if (pk) { const h = th * 1.3, e = 96 * h / 128, L2 = len + th; c.drawImage(pk, 0, 0, 96, 128, -th / 2, -h / 2, e, h); c.drawImage(pk, 96, 0, 832, 128, -th / 2 + e, -h / 2, Math.max(0, L2 - 2 * e), h); c.drawImage(pk, 928, 0, 96, 128, -th / 2 + L2 - e, -h / 2, e, h); c.restore(); return; }
    c.fillStyle = "#0000002e"; rr(c, -th / 2 + 2, -th / 2 + 7, len + th - 4, th, th / 2); c.fill();
    const g = c.createLinearGradient(0, -th / 2, 0, th / 2); g.addColorStop(0, col[0]); g.addColorStop(.45, col[1]); g.addColorStop(1, col[2]);
    rr(c, -th / 2, -th / 2, len + th, th, th / 2); c.fillStyle = g; c.fill(); c.lineWidth = 2.5; c.strokeStyle = col[3]; c.stroke();
    c.globalAlpha = .55; c.fillStyle = "#fff"; rr(c, 4, -th / 2 + 2.5, len - 8, th * .22, th * .11); c.fill(); c.globalAlpha = 1;
    c.restore();
  }
  const WOOD = ["#f4c27f", "#d9944a", "#a8642b", "#6b3d17"], TEAL = ["#8ff0dc", "#2cc3a8", "#14806f", "#0c4e45"], ORANGE = ["#ffd08a", "#ff9a3d", "#d8641c", "#7a3510"];
  // The workshops: each a room with its own wall colours and panel (code-drawn until the painted rooms land).
  const ROOMS = {1: {name: "Mack's Garage", wall: ["#ffe9cf", "#f6cfa6", "#1d2440", "#141a2e"], panel: ["#f3cf9f", "#e9b983", "#2c3456", "#232a48"], rim: ["#c98f55", "#3a4470"], dot: ["#cf9d68", "#1a2040"], kind: "peg", art: "bg-garage"},
    2: {name: "The Toy Shelf", wall: ["#efe4ff", "#d9c8f5", "#221d40", "#17132e"], panel: ["#f7d9b0", "#e8bd86", "#3a2f52", "#2c2442"], rim: ["#b07a48", "#4a3d6a"], dot: ["#c6a0ec", "#6a5a9a"], kind: "shelf", art: "bg-toyshelf"},
    3: {name: "The Backyard", wall: ["#bfe6ff", "#e8f7ff", "#16294a", "#0f1d36"], panel: ["#f2d3a2", "#ddb27a", "#3b3a4e", "#2c2b3e"], rim: ["#a8743f", "#4a4a66"], dot: ["#ffffff", "#7a86b8"], kind: "fence", art: "bg-backyard"},
    4: {name: "The Attic", wall: ["#e6efd8", "#c9dbb4", "#1d2a30", "#141e24"], panel: ["#d9e6c4", "#bcd2a2", "#2a3a40", "#1f2c32"], rim: ["#9a7448", "#4a5a60"], dot: ["#a8bf8a", "#3a4a50"], kind: "shelf", art: "bg-attic"},
    5: {name: "Mack's Workshop", wall: ["#ffd9c0", "#f0b896", "#2a1d30", "#1d1424"], panel: ["#f6c7a4", "#e4a47c", "#3e2e48", "#30223a"], rim: ["#a8603a", "#5a4068"], dot: ["#d88a5c", "#5a4068"], kind: "peg", art: "bg-workshop"},
    // Workshop 6 (Dec 2026): the finale mixes parts from every room. Painted backdrop bg-tower (art batch 11).
    6: {name: "The Clock Tower", wall: ["#dfe9ff", "#bccdf2", "#1a1f3c", "#11152c"], panel: ["#f1dcb6", "#dcbf8e", "#343a5c", "#272c48"], rim: ["#9c7a4a", "#4a5078"], dot: ["#a9b8de", "#4a5584"], kind: "shelf", art: "bg-tower"}};
  const room = () => ROOMS[L.room || 1] || ROOMS[1];
  // The room backdrop, drawn once per size: the wall, its panel, a window of light and the floor (night: lamp light).
  function backdrop() {
    const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const g = c.getContext("2d"), dk = night();
    g.scale(view.d, view.d); const W = view.w, H = view.h;
    const R0 = room(), n = dk ? 2 : 0;
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, R0.wall[n]); gr.addColorStop(1, R0.wall[n + 1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.translate(view.x, view.y); g.scale(view.s, view.s);
    // The painted room fills the world. On screens wider or taller than the machine, a soft blurred copy of it fills
    // the rest (where the browser can blur; otherwise the plain wall colour stays). Without it, the code-drawn room below.
    const bgi = art(R0.art + (dk ? "-night" : ""));
    if (bgi) { const x0 = -view.x / view.s, x1 = (W - view.x) / view.s, y0 = -view.y / view.s, y1 = (H - view.y) / view.s;
      if ((x0 < -2 || x1 > 602 || y0 < -2 || y1 > 902) && "filter" in g) { const k = Math.max((x1 - x0) / 600, (y1 - y0) / 900) * 1.1, cx0 = 300 - 300 * k, cy0 = 450 - 450 * k; g.save(); g.filter = "blur(22px) brightness(.92)"; g.drawImage(bgi, cx0, cy0, 600 * k, 900 * k); g.restore();
        const sh = g.createLinearGradient(-30, 0, 0, 0); sh.addColorStop(0, "#0000"); sh.addColorStop(1, "#0003"); g.fillStyle = sh; g.fillRect(-30, 0, 30, 900); g.save(); g.translate(600, 0); g.scale(-1, 1); g.fillRect(-30, 0, 30, 900); g.restore(); }
      g.drawImage(bgi, 0, 0, 600, 900); }
    else {
    // Wallpaper stars around the toy shelf.
    if (R0.kind === "shelf") { g.fillStyle = R0.dot[dk ? 1 : 0]; g.globalAlpha = .5; for (let y = -200; y < 1100; y += 70) for (let x = -300; x < 900; x += 70) { const ox = (y / 70) % 2 ? 35 : 0; g.save(); g.translate(x + ox, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * .6283, q = i % 2 ? 3 : 7; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.restore(); } g.globalAlpha = 1; }
    // Soft clouds (or stars at night) in the backyard sky.
    if (R0.kind === "fence") { g.fillStyle = dk ? "#ffffff" : "#ffffff"; for (const [x, y, r] of dk ? [] : [[90, 20, 26], [130, 12, 34], [175, 22, 24], [420, 30, 22], [460, 18, 30], [500, 28, 22]]) { g.globalAlpha = .9; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      if (dk) { g.globalAlpha = .7; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 137) % 900 - 150, (i * 61) % 60 + 4, 1.6, 0, 7); g.fill(); } } g.globalAlpha = 1; }
    // The panel the machine hangs on: a pegboard in the garage, the back of a wooden shelf unit in the toy room.
    gr = g.createLinearGradient(0, 40, 0, 820); gr.addColorStop(0, R0.panel[n]); gr.addColorStop(1, R0.panel[n + 1]); g.fillStyle = gr; rr(g, 14, 40, 572, 780, 30); g.fill();
    g.lineWidth = 6; g.strokeStyle = R0.rim[dk ? 1 : 0]; g.stroke(); g.fillStyle = R0.dot[dk ? 1 : 0];
    if (R0.kind === "peg") { for (let y = 70; y < 810; y += 32) for (let x = 44; x < 570; x += 32) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
      g.fillStyle = dk ? "#ffffff10" : "#ffffff40"; for (let y = 70; y < 810; y += 32) for (let x = 44; x < 570; x += 32) { g.beginPath(); g.arc(x + .8, y + 1.6, 2.2, 0, 7); g.fill(); } }
    else if (R0.kind === "fence") { g.globalAlpha = .4; g.strokeStyle = R0.rim[dk ? 1 : 0]; g.lineWidth = 3; for (let x = 66; x < 580; x += 52) { g.beginPath(); g.moveTo(x, 46); g.lineTo(x, 814); g.stroke(); } g.lineWidth = 2; for (const y of [200, 620]) { g.beginPath(); g.moveTo(20, y); g.lineTo(580, y); g.stroke(); }
      g.globalAlpha = 1; const fl = dk ? ["#8a7fb0", "#6f8ab8"] : ["#ff7aa8", "#ffd23a", "#ff9a3d", "#b07aff"]; for (let x = 34; x < 580; x += 46) { g.fillStyle = dk ? "#2e5a3a" : "#5fbf5a"; g.fillRect(x - 1.5, 800, 3, 16); g.fillStyle = fl[(x / 46 | 0) % fl.length]; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.2566) * 5, 798 + Math.sin(i * 1.2566) * 5, 4, 0, 7); g.fill(); } g.fillStyle = "#fff3b0"; g.beginPath(); g.arc(x, 798, 3, 0, 7); g.fill(); } }
    else { g.globalAlpha = .35; g.strokeStyle = R0.rim[dk ? 1 : 0]; g.lineWidth = 2; for (let x = 60; x < 580; x += 58) { g.beginPath(); g.moveTo(x, 46); g.lineTo(x, 814); g.stroke(); } g.globalAlpha = 1; }
    // Window light (day) or a lamp cone (night).
    if (dk) { gr = g.createRadialGradient(470, 40, 10, 470, 40, 520); gr.addColorStop(0, "#ffd88a55"); gr.addColorStop(1, "#ffd88a00"); g.fillStyle = gr; g.fillRect(0, 0, 600, 900); g.fillStyle = "#ffe2a0"; g.beginPath(); g.ellipse(470, 30, 46, 14, 0, 0, 7); g.fill(); }
    else { gr = g.createLinearGradient(420, 0, 250, 700); gr.addColorStop(0, "#ffffff66"); gr.addColorStop(1, "#ffffff00"); g.fillStyle = gr; g.beginPath(); g.moveTo(430, 0); g.lineTo(560, 0); g.lineTo(380, 900); g.lineTo(160, 900); g.fill(); }
    // Floor boards.
    gr = g.createLinearGradient(0, 840, 0, 900); gr.addColorStop(0, dk ? "#3a2c2a" : "#c98c55"); gr.addColorStop(1, dk ? "#241a1a" : "#a5683a"); g.fillStyle = gr; g.fillRect(-600, 846, 1800, 400);
    g.fillStyle = "#00000022"; g.fillRect(-600, 846, 1800, 5);
    }
    // The fixed machine: shelves and walls as wooden planks.
    for (const s of L.segs || []) plank(g, s[0], s[1], s[2], s[3], 16, WOOD);
    // The start chute: a blue pipe that comes down from the ceiling and bends toward the way the ball rolls.
    const st = L.start, dir = (st.vx || 0) >= 0 ? 1 : -1; if (!st.balloon) { g.save(); g.translate(st.x, st.y); g.scale(dir, 1); const pp = art("pipe");
    // The painted pipe: its straight top part stretched up to the ceiling, then the bend with the spout around the ball.
    if (pp) { const w = 76.8, h = 230.4, x0 = -70, y0 = -194, top = -st.y - 40; if (top < y0 + 60) g.drawImage(pp, 0, 90, 256, 200, x0, top, w, y0 + 60 - top); g.drawImage(pp, x0, y0, w, h); g.restore(); }
    else {
    gr = g.createLinearGradient(-48, 0, -4, 0); gr.addColorStop(0, "#245a9e"); gr.addColorStop(.45, "#5fa8f0"); gr.addColorStop(1, "#245a9e");
    g.fillStyle = gr; g.beginPath(); g.moveTo(-48, -st.y - 20); g.lineTo(-48, -10); g.quadraticCurveTo(-48, 22, -14, 22); g.lineTo(4, 22); g.lineTo(4, -22); g.lineTo(-4, -22); g.lineTo(-4, -st.y - 20); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = "#173a66"; g.stroke();
    g.fillStyle = "#3f8fe0"; rr(g, -2, -27, 12, 54, 5); g.fill(); g.stroke(); g.globalAlpha = .45; g.fillStyle = "#fff"; g.fillRect(-40, -st.y, 6, st.y - 14); g.globalAlpha = 1; g.restore(); } }
    g.restore(); return c;
  }
  // Pooch's red bowl, with his name on it, leaning by q.a around the base edge it stands on (q = the machine's bowl).
  // Its shadow stays on the floor, right under its foot.
  function bowl(g, x, y, q) {
    g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(x, y + 22, 50, 8, 0, 0, 7); g.fill();
    g.save(); if (q?.a) { g.translate(q.px, q.py); g.rotate(q.a); g.translate(-q.px, -q.py); } bowlFace(g, x, y); g.restore();
  }
  function bowlFace(g, x, y) {
    const bw = art("bowl"); if (bw) { g.drawImage(bw, x - 56, y - 44, 112, 70); return; }
    const gr = g.createLinearGradient(0, y - 34, 0, y + 30); gr.addColorStop(0, "#ff8a7a"); gr.addColorStop(.5, "#e4443a"); gr.addColorStop(1, "#9c2420");
    g.beginPath(); g.moveTo(x - 50, y - 30); g.lineTo(x + 50, y - 30); g.lineTo(x + 38, y + 30); g.lineTo(x - 38, y + 30); g.closePath(); g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = "#6b1512"; g.stroke();
    g.fillStyle = "#ffd5cc"; g.beginPath(); g.ellipse(x, y - 30, 50, 8, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#7a1d18"; g.beginPath(); g.ellipse(x, y - 30, 42, 5, 0, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = "400 17px 'Lilita One',sans-serif"; g.textAlign = "center"; g.fillText("POOCH", x, y + 8);
  }
  // One part, drawn around (x, y). ghost = see-through (a dragged part or a hint).
  function drawPart(c, type, flip, x, y, opt = {}) {
    const m = flip ? -1 : 1, hit = opt.hit || 0; c.save(); if (opt.alpha != null) c.globalAlpha = opt.alpha;
    const im = art(type === "bumper" && hit > .3 ? "bumper-hit" : type);
    if (im && type === "ramp") { const sq = 1 + hit * .06; c.translate(x, y); c.scale(sq * m, 1 / sq); c.rotate(Math.atan2(48, 112)); c.drawImage(im, -66, -14, 132, 28); }
    else if (im && type === "curve") { c.translate(x, y); c.scale(m, 1); c.drawImage(im, -97.5, -56, 153.5, 153.5); }
    else if (im && type === "bumper") { const r = 29 * (1 + hit * .2); c.translate(x, y); c.drawImage(im, -r, -r, 2 * r, 2 * r); }
    else if (im && type === "spring") { c.translate(x, y); const sq = 1 - hit * .35; c.drawImage(im, -42, 6 + (1 - sq) * 20, 84, 62 - (1 - sq) * 20); }
    else if (im && type === "trampoline") { c.translate(x, y); c.scale(m, 1); c.rotate(Math.atan2(40, 88)); c.drawImage(im, -54, -7 + hit * 4, 108, 34); }
    else if (im && type === "fan") { c.translate(x, y); c.scale(m, 1); const on = opt.on !== false;
      if (on && opt.air) { c.lineCap = "round"; for (let i = 0; i < 6; i++) { const k = ((opt.t || 0) * .9 + i / 6) % 1, ly = (i % 3 - 1) * 30 + Math.sin(k * 6 + i) * 4; c.globalAlpha = (opt.alpha ?? 1) * .5 * (1 - k); c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.beginPath(); c.moveTo(56 + k * 180, ly); c.lineTo(56 + k * 180 + 40, ly); c.stroke(); } c.globalAlpha = opt.alpha ?? 1; }
      if (!on) c.filter = "grayscale(1) brightness(.8)"; c.drawImage(im, -21.6, -38.4, 76.8, 76.8); c.filter = "none"; }
    else if (type === "gear") { c.translate(x, y); c.rotate(opt.a || 0); const r = T.GR + 4;
      if (im) c.drawImage(im, -r, -r, 2 * r, 2 * r); else { c.fillStyle = "#8a4fd8"; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r - 10 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.fillStyle = "#fff3dc"; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); } }
    else if (type === "conveyor") { c.translate(x, y); const on = opt.on !== false; if (!on) c.filter = "grayscale(1) brightness(.85)";
      const hw = (opt.len || 58) + 6; // a longer belt keeps its round ends and stretches in the middle
      if (im) { c.drawImage(im, 0, 0, 160, 160, -hw, -13, 27, 27); c.drawImage(im, 160, 0, 448, 160, 27 - hw, -13, 2 * hw - 54, 27); c.drawImage(im, 608, 0, 160, 160, hw - 27, -13, 27, 27); } else { c.fillStyle = "#2c2c34"; rr(c, -hw, -12, 2 * hw, 24, 12); c.fill(); } c.filter = "none";
      // Little arrows riding the belt show which way it runs.
      if (on) { c.fillStyle = "#ffd23a"; const off = ((opt.t || 0) * 60 % 30) * m; for (let k = -4; k <= 4; k++) { const ax = k * 24 + off; if (Math.abs(ax) > hw - 18) continue; c.beginPath(); c.moveTo(ax + 5 * m, -1); c.lineTo(ax - 3 * m, -5); c.lineTo(ax - 3 * m, 3); c.fill(); } } }
    else if (type === "pin") { c.translate(x, y); c.scale(-m, 1); if (im) c.drawImage(im, -36, -20, 72, 40);
      else { c.fillStyle = "#c9ced8"; c.beginPath(); c.moveTo(-34, 0); c.lineTo(-6, -3); c.lineTo(-6, 3); c.fill(); const g = c.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, "#ffe08a"); g.addColorStop(1, "#b07a10"); c.fillStyle = g; rr(c, -8, -8, 22, 16, 5); c.fill(); rr(c, 12, -16, 10, 32, 5); c.fill(); } }
    else if (type === "ramp") { const sq = 1 + hit * .06; c.translate(x, y); c.scale(sq, 1 / sq); plank(c, -56 * m, -24, 56 * m, 24, 18, TEAL); for (const k of [-.6, .6]) { c.fillStyle = "#e8fff8"; c.beginPath(); c.arc(56 * k * m, 24 * k, 3.4, 0, 7); c.fill(); c.strokeStyle = "#0c4e45"; c.lineWidth = 1.5; c.stroke(); } }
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
    else if (type === "seesaw") { const k = opt.k ?? (flip ? -T.KS : T.KS), [sn, cs] = T.rot(T.TS * k / T.KS), a = Math.atan2(sn, cs); c.translate(x, y + 10);
      c.fillStyle = "#0000002e"; c.beginPath(); c.moveTo(-18, 48); c.lineTo(26, 48); c.lineTo(4, 8); c.fill();
      const g = c.createLinearGradient(0, 0, 0, 44); g.addColorStop(0, "#ff8a7a"); g.addColorStop(1, "#b8302a"); c.fillStyle = g; c.beginPath(); c.moveTo(-22, 44); c.lineTo(22, 44); c.lineTo(0, 2); c.closePath(); c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#6b1512"; c.stroke();
      const ss = art("seesaw"); if (ss) { c.drawImage(ss, 299, 108, 170, 68, -30, 2, 60, 24); c.rotate(a); for (const e of [-84, 84]) { c.fillStyle = TEAL[2]; rr(c, e - 4, -16, 8, 18, 4); c.fill(); c.strokeStyle = TEAL[3]; c.lineWidth = 2; c.stroke(); } c.drawImage(ss, 0, 18, 768, 92, -90, -10, 180, 21.5); c.restore(); return; }
      c.rotate(a); for (const e of [-84, 84]) { c.fillStyle = TEAL[2]; rr(c, e - 4, -16, 8, 18, 4); c.fill(); c.strokeStyle = TEAL[3]; c.lineWidth = 2; c.stroke(); } plank(c, -84, 0, 84, 0, 16, TEAL); c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.strokeStyle = "#7a4a06"; c.lineWidth = 1.5; c.stroke(); }
    else if (type === "spring") { c.translate(x, y); const sq = 1 - hit * .35; c.fillStyle = "#0000002e"; rr(c, -38, 22, 80, 10, 5); c.fill();
      c.strokeStyle = "#6c7a92"; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(i % 2 ? 22 : -22, 40 - i * (24 * sq + 2) / 6); c.stroke();
      plank(c, -40, 14 + (1 - sq) * 18, 40, 14 + (1 - sq) * 18, 12, ORANGE); }
    else if (type === "trampoline") { c.translate(x, y); c.scale(m, 1); const sag = hit * 8;
      // Two red legs down to little feet, then the stretchy blue mat along the slope, dipping when hit.
      c.fillStyle = "#0000002e"; rr(c, -40, 40, 86, 8, 4); c.fill(); c.lineCap = "round"; c.strokeStyle = "#8e1d1a"; c.lineWidth = 8; for (const [ax, ay] of [[-40, -18], [40, 18]]) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax * .8, 40); c.stroke(); }
      c.strokeStyle = "#e0453a"; c.lineWidth = 5; for (const [ax, ay] of [[-40, -18], [40, 18]]) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax * .8, 40); c.stroke(); }
      const mat = () => { c.beginPath(); c.moveTo(-46, -21); c.quadraticCurveTo(sag * .45, sag, 46, 21); };
      mat(); c.strokeStyle = "#1c3f8a"; c.lineWidth = 13; c.stroke(); mat(); c.strokeStyle = "#3f7fe8"; c.lineWidth = 9; c.stroke(); c.save(); c.translate(-1, -3); mat(); c.strokeStyle = "#a8d0ff"; c.lineWidth = 2.5; c.stroke(); c.restore();
      for (const [ax, ay] of [[-46, -21], [46, 21]]) { c.fillStyle = "#e0453a"; c.beginPath(); c.arc(ax, ay, 6.5, 0, 7); c.fill(); c.strokeStyle = "#6b1512"; c.lineWidth = 2; c.stroke(); } }
    else if (type === "fan") { c.translate(x, y); c.scale(m, 1); const on = opt.on !== false, spin = on ? (opt.t || 0) * 18 : 0;
      // Moving air: soft streaks drifting out of the fan's face while it runs.
      if (on && opt.air) { c.lineCap = "round"; for (let i = 0; i < 6; i++) { const k = ((opt.t || 0) * .9 + i / 6) % 1, ly = (i % 3 - 1) * 30 + Math.sin(k * 6 + i) * 4; c.globalAlpha = (opt.alpha ?? 1) * .5 * (1 - k); c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.beginPath(); c.moveTo(30 + k * 200, ly); c.lineTo(30 + k * 200 + 40, ly); c.stroke(); } c.globalAlpha = opt.alpha ?? 1; }
      c.fillStyle = "#0000002e"; rr(c, -20, -26, 48, 66, 12); c.fill();
      const g = c.createLinearGradient(0, -32, 0, 32); g.addColorStop(0, on ? "#8fe39a" : "#b9c4b9"); g.addColorStop(1, on ? "#2c9a46" : "#6f7d72"); c.fillStyle = g; rr(c, -24, -32, 44, 64, 12); c.fill(); c.lineWidth = 3; c.strokeStyle = on ? "#145c28" : "#3f4a42"; c.stroke();
      // The blades seen from the side: a hub with three blades whose edges grow and shrink as they turn.
      c.fillStyle = "#e9fff0"; for (let i = 0; i < 3; i++) { const a = spin + i * 2.094, h = 24 * Math.cos(a); c.globalAlpha = (opt.alpha ?? 1) * (.55 + .45 * Math.abs(Math.sin(a))); rr(c, 16, Math.min(0, h) - 2, 10, Math.abs(h) + 4, 4); c.fill(); } c.globalAlpha = opt.alpha ?? 1;
      c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(20, 0, 6, 0, 7); c.fill(); c.strokeStyle = "#7a4a06"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#ffffff80"; rr(c, -18, -27, 26, 8, 4); c.fill(); }
    c.restore();
  }
  // A domino: a tall cream tile with dots, standing on its foot or partway through its fall.
  function drawDomino(c, d) {
    const sg = T.dominoSeg(d), a = Math.atan2(sg.by - sg.ay, sg.bx - sg.ax); c.save(); c.translate(sg.ax - d.dir * 7, sg.ay); c.rotate(a);
    const dm = art("domino"); if (dm) { c.rotate(Math.PI / 2); c.drawImage(dm, -11, -T.DH, 22, T.DH); c.restore(); return; }
    c.fillStyle = "#0000002a"; rr(c, 2, -3, T.DH, 16, 5); c.fill();
    const g = c.createLinearGradient(0, -7, 0, 7); g.addColorStop(0, "#fffdf3"); g.addColorStop(1, "#e6d3a8"); c.fillStyle = g; rr(c, 0, -7, T.DH, 14, 5); c.fill(); c.lineWidth = 2; c.strokeStyle = "#5a4025"; c.stroke();
    c.fillStyle = "#3b2a1a"; for (const k of [.25, .5, .75]) { c.beginPath(); c.arc(T.DH * k, 0, 2.6, 0, 7); c.fill(); } c.restore();
  }
  // A placed part's hit glow fades out over a few frames.
  const hitOf = i => Math.max(0, (flash[i] || 0));
  function drawBall(c, b) {
    const sp = Math.hypot(b.vx, b.vy), k = Math.min(.18, sp / 9000), a = Math.atan2(b.vy, b.vx), r = T.R;
    c.save(); c.translate(b.x, b.y); c.fillStyle = "#00000030"; c.beginPath(); c.ellipse(2, r * .9, r * .9, r * .3, 0, 0, 7); c.fill();
    c.rotate(a); c.scale(1 + k, 1 - k); c.rotate(-a); const bi = art("ball"); if (bi) { c.drawImage(bi, -r - 1, -r - 1, 2 * r + 2, 2 * r + 2); c.restore(); return; }
    const g = c.createRadialGradient(-r * .4, -r * .45, r * .1, 0, 0, r); g.addColorStop(0, "#ffffff"); g.addColorStop(.35, "#c9d6e8"); g.addColorStop(1, "#4f5d78");
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = "#2c3446"; c.stroke(); c.restore();
  }
  // The golden bolt: a bobbing hex nut with a glow.
  function drawBolt(c, x, y, t) {
    const by = y + Math.sin(t * 3) * (reduced() ? 0 : 4); c.save(); c.translate(x, by);
    const gl = c.createRadialGradient(0, 0, 4, 0, 0, 34); gl.addColorStop(0, "#ffe27a88"); gl.addColorStop(1, "#ffe27a00"); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill();
    const bo = art("bolt"); if (bo) { c.rotate(Math.sin(t * 2) * .25); c.drawImage(bo, -21, -21, 42, 42); c.restore(); return; }
    c.rotate(t * .8); c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } c.closePath();
    const g = c.createLinearGradient(-15, -15, 15, 15); g.addColorStop(0, "#fff3b0"); g.addColorStop(.5, "#ffc23a"); g.addColorStop(1, "#c07a10"); c.fillStyle = g; c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#7a4a06"; c.stroke();
    c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fillStyle = "#7a4a06"; c.fill(); c.restore();
  }
  // The gears' starting angles, so their teeth sit in each other's gaps (8 teeth, one every 45 degrees): worked out from
  // each lid's or belt's gear outwards, then from the motors, through every gear whose rim meets the last one.
  function meshPhases(gears) {
    const ph = new Map(), todo = [], step = Math.PI / 4; for (const root of [...gears.filter(q => q.opens), ...gears]) { if (ph.has(root)) continue; ph.set(root, 0); todo.push(root);
      while (todo.length) { const a = todo.shift(); for (const o of gears) if (!ph.has(o) && Math.hypot(a.x - o.x, a.y - o.y) <= a.r + o.r + 6) { const f = Math.atan2(o.y - a.y, o.x - a.x); ph.set(o, (2 * f + Math.PI + step / 2 - ph.get(a)) % step); todo.push(o); } } }
    return ph;
  }
  // A lid: the striped bar with a row of teeth cut from the painted gear, so it plainly fits the gear that pushes it. It
  // rides on two little wheels beside the bowl. A gap between teeth waits under the gear, one tooth every eighth turn.
  function drawLid(c, q) {
    const slid = q.dir * T.GS * q.k / T.GK, x0 = Math.min(q.a[0], q.b[0]) + slid - 8, x1 = Math.max(q.a[0], q.b[0]) + slid + 8, y = q.a[1] + 8, gx = (L.gears || []).find(o => o.opens === q.id)?.x, tooth = art("gear"), wheel = art("pulley"), lid = art("lid"), P = T.GR * Math.PI / 4;
    if (gx != null) { for (const x of [gx, gx + q.dir * 104]) { c.save(); c.translate(x, y + 26); if (wheel) { c.scale(1, -1); c.drawImage(wheel, -17, -17, 34, 34); } else { c.fillStyle = "#d8a832"; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); } c.restore(); }
      for (let x = gx + slid + P / 2 - P * 12; x < x1 - 12; x += P) if (x > x0 + 12) { if (tooth) c.drawImage(tooth, 142, 0, 100, 60, x - 14, y - 22, 28, 17); else { c.fillStyle = "#8a4fd8"; rr(c, x - 9, y - 21, 18, 16, 4); c.fill(); } } }
    // The painted stripes: both round ends kept, whole stripes repeated between them.
    const s = 20 / 96, e = 60 * s; c.fillStyle = "#00000026"; rr(c, x0 + 2, y - 3, x1 - x0 - 4, 18, 9); c.fill();
    if (!lid) { c.fillStyle = "#ffc93a"; rr(c, x0, y - 9, x1 - x0, 18, 9); c.fill(); c.lineWidth = 3; c.strokeStyle = "#2a2a2a"; c.stroke(); return; }
    const mid = x1 - x0 - 2 * e, n = Math.max(1, Math.round(mid / (392 * s))), w = mid / n; for (let i = 0; i < n; i++) c.drawImage(lid, 60, 0, 392, 96, x0 + e + i * w - .3, y - 10, w + .6, 20);
    c.drawImage(lid, 0, 0, 60, 96, x0, y - 10, e, 20); c.drawImage(lid, 452, 0, 60, 96, x1 - e, y - 10, e, 20);
  }
  // The rubber band from a gear's hub to the near wheel of the belt it runs; its light stitches travel with the turn.
  function driveBand(c, q, blt) {
    const side = Math.sign(q.x - blt.x) || 1, bx = blt.x + side * ((blt.len || 58) - 8), by = blt.y, f = Math.atan2(by - q.y, bx - q.x), r1 = 15, r2 = 9, nx = -Math.sin(f), ny = Math.cos(f), go = (q.spin || 1) * q.turn * r1 / T.GR;
    const path = () => { c.beginPath(); c.arc(q.x, q.y, r1, f + Math.PI / 2, f - Math.PI / 2); c.lineTo(bx - nx * r2, by - ny * r2); c.arc(bx, by, r2, f - Math.PI / 2, f + Math.PI / 2); c.closePath(); };
    c.save(); c.lineJoin = "round"; path(); c.strokeStyle = "#1a1016"; c.lineWidth = 9; c.stroke(); path(); c.strokeStyle = "#5a4650"; c.lineWidth = 5; c.stroke(); path(); c.setLineDash([7, 11]); c.lineDashOffset = -go; c.strokeStyle = q.on ? "#ffd23a" : "#a8929c"; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
    for (const [x, y, r] of [[q.x, q.y, r1 - 4], [bx, by, r2 - 3]]) { const g = c.createRadialGradient(x - r * .4, y - r * .5, 1, x, y, r); g.addColorStop(0, "#fff0b8"); g.addColorStop(.5, "#e0a830"); g.addColorStop(1, "#8a5a10"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    c.restore();
  }
  // Buttons (press a ball onto them), lids (toothed bars) and droppers (a hopper holding a ball).
  function drawProps(c, st, t) {
    for (const u of st ? st.buttons : (L.buttons || [])) { c.save(); c.translate(u.x, u.y); const sw = u.kind === "switch" && art("switch"); if (sw) { c.save(); c.translate(0, -12); if (u.down) c.scale(1, -1); c.drawImage(sw, -21, -28, 42, 56); c.restore(); c.restore(); continue; } const bi = art(u.down ? "button-down" : "button-up"); if (bi) { const w2 = u.w + 18, h = w2 / 2; c.drawImage(bi, -w2 / 2, 17 - h, w2, h); c.restore(); continue; } c.fillStyle = "#4a3a30"; rr(c, -u.w / 2 - 6, 4, u.w + 12, 12, 5); c.fill(); const dn = u.down ? 6 : 0; const g = c.createLinearGradient(0, -8 + dn, 0, 6); g.addColorStop(0, u.down ? "#8ff0a0" : "#ff9a8a"); g.addColorStop(1, u.down ? "#22a04a" : "#d8322a"); c.fillStyle = g; rr(c, -u.w / 2, -8 + dn, u.w, 12, 6); c.fill(); c.lineWidth = 2; c.strokeStyle = "#3a1a10"; c.stroke(); c.restore(); }
    for (const q of (st ? st.world : preview)?.gates || []) drawLid(c, q);
    for (const d of st ? st.droppers : (L.droppers || [])) { c.save(); c.translate(d.x, d.y); const hp = art("hopper"); if (hp) { if (!d.out) drawBall(c, {x: 0, y: -24, vx: 0, vy: 0}); c.drawImage(hp, -34, -44, 68, 51); c.restore(); continue; } c.fillStyle = "#6d7d9a"; rr(c, -26, -34, 52, 26, 8); c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#2c3446"; c.stroke(); if (!d.out) drawBall(c, {x: 0, y: -2, vx: 0, vy: 0}); c.restore(); }
  }
  // Dust puffs, sparks and confetti on the machine's own canvas.
  // The win's confetti: paper flakes that flutter as they fall (none under reduced motion).
  function confetti(x, y) { if (reduced()) return; const cols = ["#ff5a5f", "#ffd23a", "#3fc6ff", "#7fe07a", "#c77dff", "#ff9f40"]; for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 260 + Math.random() * 320; fx.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 4, col: cols[i % cols.length], age: 0, life: 1.4 + Math.random() * .8, rect: true, spin: 4 + Math.random() * 8}); } }
  function puff(x, y, n, col, sp = 90) { if (reduced()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.4 + Math.random()); fx.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 3 + Math.random() * 4, life: .5 + Math.random() * .3, age: 0, col}); } }

  function frame(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
    if (phase === "run" && mach) {
      const b = mach.st.balls.find(o => o.live), g = L.goal, near = b && Math.abs(b.x - g.x) < 90 && b.y > g.y - 170 && b.y < g.y && b.vy > 0;
      zoomTo = near && !reduced() ? 1.22 : 1; acc += dt * (near && !reduced() ? .3 : 1); let n = 0; while (acc >= T.DT && n < 40 && !mach.st.done) { acc -= T.DT; n++; effects(mach.step()); }
      if (mach.st.done) end();
    }
    // The run is over, but the bowl rocks itself still and a caught ball settles in it.
    else if (mach) { acc += dt; while (acc >= T.DT) { acc -= T.DT; effects(mach.settle()); } }
    for (const k in flash) flash[k] = Math.max(0, flash[k] - dt * 4);
    fx = fx.filter(p => (p.age += dt) < p.life); for (const p of fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; if (p.rect) { p.vx *= .97; p.vy = Math.min(p.vy, 130); } }
    shake = Math.max(0, shake - dt * 3);
    // The win camera: eases in on the bowl for the slow-motion catch, holds for the hop, then eases back out.
    if (phase !== "run" && !(finale && t - finale < 1.1)) zoomTo = 1; zoom += (zoomTo - zoom) * Math.min(1, dt * 5);
    if (artDirty && L) { artDirty = false; paintCards(); }
    draw(t); requestAnimationFrame(frame);
  }
  function draw(t) {
    const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); if (!bg) bg = backdrop(); c.drawImage(bg, 0, 0);
    c.setTransform(view.d, 0, 0, view.d, 0, 0); c.translate(view.x, view.y); if (shake) c.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10); c.scale(view.s, view.s);
    if (zoom > 1.001) { const gx = L.goal.x, gy = L.goal.y - 60; c.translate(gx, gy); c.scale(zoom, zoom); c.translate(-gx, -gy); }
    const st = mach?.st;
    // Last run's path, faint, while building.
    if (phase !== "run" && trail.length) { c.fillStyle = night() ? "#ffffff30" : "#6b3d1730"; for (const [x, y] of trail) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } }
    for (const [x, y] of L.bumpers || []) drawPart(c, "bumper", false, x, y, {hit: flash.b || 0});
    const wd = st ? st.world : preview;
    for (const d of wd?.dominoes || []) drawDomino(c, d);
    for (const q of wd?.seesaws || []) if (!(drag && drag.from === q.tag)) drawPart(c, "seesaw", false, q.x, q.y - 10, {k: q.k});
    // Bucket lifts: the pulley wheel up top, ropes down to the bucket and the platform, which ride with the run.
    for (const q of wd?.lifts || []) { const a = q.at, top = Math.min(q.bucket[1], q.plat[1] - q.dy) - 90, pl = art("pulley"), bk = art("bucket");
      c.strokeStyle = "#7a5a32"; c.lineWidth = 3; c.beginPath(); c.moveTo(a.bx, a.by - 40); c.lineTo(a.bx, top); c.lineTo(a.px, top); c.lineTo(a.px, a.py); c.stroke();
      for (const x of [a.bx, a.px]) { if (pl) c.drawImage(pl, x - 26, top - 26, 52, 52); else { c.fillStyle = "#d8a832"; c.beginPath(); c.arc(x, top, 18, 0, 7); c.fill(); } }
      if (bk) c.drawImage(bk, a.bx - 40, a.by - 66, 80, 80); else { c.fillStyle = "#9aa6b8"; rr(c, a.bx - 30, a.by - 34, 60, 48, 8); c.fill(); }
      plank(c, a.px - a.w * a.cs, a.py - a.w * a.sn, a.px + a.w * a.cs, a.py + a.w * a.sn, 14, TEAL); }
    for (const [x, y, d] of L.pins || []) drawPart(c, "pin", (d || 1) < 0, x, y);
    // The level's belts, and its gears: a driver sits on a little motor; a gear that runs a belt turns it with a drive band.
    for (const q of L.belts || []) { const on = !q.id || !!st?.world.segs.find(sg => sg.belt && sg.id === q.id && !sg.off); drawPart(c, "conveyor", (q.dir || 1) < 0, q.x, q.y, {on, len: q.len, t: phase === "run" ? t : 0}); }
    const ph = meshPhases(wd?.gears || []), turned = q => (ph.get(q) || 0) + (q.spin || 1) * q.turn / T.GR;
    for (const q of wd?.gears || []) { if (q.tag !== "g") continue; drawPart(c, "gear", false, q.x, q.y, {a: turned(q)});
      const dr = q.drops && L.droppers?.find(o => o.id === q.drops); if (dr) { c.save(); c.setLineDash([6, 8]); c.strokeStyle = q.on ? "#ffd23a" : "#6b4a2a88"; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(dr.x, dr.y); c.stroke(); c.restore(); }
      const blt = q.powers && q.powers !== q.id && L.belts?.find(o => o.id === q.powers); if (blt) driveBand(c, q, blt);
      // The motor: a grey box on the driver's hub with a light that turns green when it runs.
      if (q.drive) { c.fillStyle = "#3a4458"; rr(c, q.x - 17, q.y - 17, 34, 34, 9); c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#1d2230"; c.stroke(); c.fillStyle = q.on ? "#7dff9a" : "#ff6a6a"; c.beginPath(); c.arc(q.x, q.y, 6, 0, 7); c.fill(); } }
    for (const f of wd?.fans || []) if (f.tag === "f") drawPart(c, "fan", f.dir < 0, f.x, f.y, {on: f.on, air: f.on && phase === "run", t});
    drawProps(c, st, t);
    // Empty slots glow; the one under a dragged part glows brighter.
    L.slots.forEach(([x, y], i) => { if (place[i]) return; if (phase === "run") return; const hot = drag && drag.slot === i, pulse = reduced() ? .5 : .5 + .5 * Math.sin(t * 3 + i);
      c.save(); c.setLineDash([10, 8]); c.lineWidth = hot ? 5 : 3; c.strokeStyle = hot ? "#ffb02e" : `rgba(255,255,255,${.55 + pulse * .35})`; c.fillStyle = hot ? "#ffd27a55" : `rgba(255,240,200,${.16 + pulse * .12})`; rr(c, x - 52, y - 52, 104, 104, 22); c.fill(); c.stroke(); c.setLineDash([]);
      c.fillStyle = hot ? "#ffb02e" : "#ffffffcc"; c.font = "400 34px 'Lilita One',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("+", x, y + 2); c.restore(); });
    place.forEach((p, i) => { if (!p || p.type === "seesaw" || (drag && drag.from === i)) return; const gq = p.type === "gear" && wd?.gears.find(q => q.tag === i); const sq = reduced() ? 0 : Math.sin(hitOf(i) * Math.PI) * .2, [sx, sy] = L.slots[i];
      // Squash and stretch: a part pops when it lands in its spot and when the ball hits it.
      c.save(); c.translate(sx, sy); c.scale(1 + sq, 1 - sq * .7); c.translate(-sx, -sy); drawPart(c, p.type, p.flip, sx, sy, {hit: hitOf(i), air: phase === "run", t: phase === "run" ? t : 0, a: gq ? turned(gq) : 0}); c.restore(); });
    if (hint && phase === "build" && !place[hint.slot]) drawPart(c, hint.type, hint.flip, ...L.slots[hint.slot], {alpha: .35 + .25 * Math.sin(t * 5)});
    if (L.bolt && !(st?.gotBolt) && !(won && won.bolt)) drawBolt(c, L.bolt.x, L.bolt.y, t);
    // Pooch waits beside his bowl (or peeks over it when walls box it in) and hops on the catch.
    const side = L.pooch === "left" ? -1 : L.pooch === "behind" ? 0 : 1, px = L.goal.x + side * 92 + (side ? 0 : 6), py = L.goal.y + (side ? 36 : -2), hk = finale && !reduced() ? (t - finale) * 2.4 : 9, hop = hk < 2 ? Math.abs(Math.sin(hk * Math.PI)) * (hk < 1 ? 52 : 22) : 0, land = hk < 2.3 ? Math.max(0, 1 - Math.min(Math.abs(hk - 1), Math.abs(hk - 2)) * 6) * .14 : 0;
    const pc = finale && art("pooch-catch"); if (pc) { const h = 130; c.save(); c.translate(px, py - hop); c.scale(1 + land, 1 - land); if (side < 0) c.scale(-1, 1); c.drawImage(pc, -h / 2, -h, h, h); c.restore(); }
    else if (pooch.complete && pooch.naturalWidth) { const h = side ? 120 : 104, w = h * pooch.naturalWidth / pooch.naturalHeight; c.save(); c.translate(px, py - hop); c.scale(1 + land, 1 - land); if (side < 0) c.scale(-1, 1); c.drawImage(pooch, -w / 2, -h, w, h); c.restore(); }
    // The bowl goes in front of a ball that is over its opening, so the ball drops into it; a ball outside it (or knocking its rim from the side) stays in front.
    const inBowl = b => Math.abs(b.x - L.goal.x) < 44 && b.y < L.goal.y + 30;
    if (st) for (const b of st.balls) if ((b.live || st.win) && inBowl(b)) rolling(c, b);
    bowl(c, L.goal.x, L.goal.y, wd?.bowl);
    // Balloons on their strings (before Go they wait where the level puts them).
    const bl = art("balloon"), bls = st ? st.world.balloons : (preview?.balloons || []);
    for (const q of bls) { if (!q.live) continue; const bob = phase === "run" || reduced() ? 0 : Math.sin(t * 2 + q.x) * 3, x = q.x, y = q.y + bob;
      c.strokeStyle = "#5a4a3a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + (bl ? 58 : T.BR)); c.quadraticCurveTo(x + (bl ? 2 : 6), y + T.BR + T.BT / 2 + (bl ? 14 : 0), x, y + T.BR + T.BT - 12); c.stroke();
      if (bl) c.drawImage(bl, x - 30, y - 30, 60, 90); else { const g = c.createRadialGradient(x - 9, y - 10, 3, x, y, T.BR); g.addColorStop(0, "#ffb0b0"); g.addColorStop(1, "#d8202a"); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, T.BR - 2, T.BR + 2, 0, 0, 7); c.fill(); } }
    if (st) for (const b of st.balls) if ((b.live || st.win) && !inBowl(b)) rolling(c, b);
    if (!st && phase !== "run") { drawBall(c, {x: L.start.x, y: L.start.y, vx: 0, vy: 0}); for (const [x, y] of L.balls || []) drawBall(c, {x, y, vx: 0, vy: 0}); }
    if (finale && biscuitImg.complete) { const k = Math.min(1, (t - finale) * 1.6), bx = L.goal.x + (px - L.goal.x) * k, by = L.goal.y - 40 - Math.sin(k * Math.PI) * 120 + (py - 90 - L.goal.y + 40) * k, s = 44 * (1 - k * .3); c.drawImage(biscuitImg, bx - s / 2, by - s / 2, s, s); }
    for (const p of fx) { c.globalAlpha = 1 - p.age / p.life; c.fillStyle = p.col; if (p.rect) { c.save(); c.translate(p.x, p.y); c.rotate(p.age * p.spin); c.scale(1, Math.cos(p.age * p.spin * 1.7)); c.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); c.restore(); } else { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } } c.globalAlpha = 1;
    // Where a broken run stopped: a pulsing ring.
    if (mark && phase === "fail") { const k = reduced() ? .5 : (t * 1.4) % 1; c.lineWidth = 4; c.strokeStyle = `rgba(255,90,60,${1 - k})`; c.beginPath(); c.arc(mark.x, mark.y, 18 + k * 30, 0, 7); c.stroke(); c.strokeStyle = "#ff5a3c"; c.beginPath(); c.arc(mark.x, mark.y, 18, 0, 7); c.stroke(); }
    if (drag && drag.moved) { const [wx, wy] = toWorld(drag.px, drag.py - (drag.touch ? 60 : 0)), s = drag.slot != null ? L.slots[drag.slot] : [wx, wy]; drawPart(c, drag.type, drag.flip, s[0], s[1], {alpha: drag.slot != null ? .9 : .7}); }
  }
  // A ball in a run: a fast one leaves a short fading streak.
  function rolling(c, b) {
    const tr = b._tr || (b._tr = []); if (phase === "run") { tr.push([b.x, b.y]); if (tr.length > 9) tr.shift(); }
    if (!reduced() && Math.hypot(b.vx, b.vy) > 380) tr.forEach(([x, y], k) => { c.globalAlpha = (k + 1) / tr.length * .28; c.fillStyle = "#fff6e0"; c.beginPath(); c.arc(x, y, T.R * (.45 + .5 * k / tr.length), 0, 7); c.fill(); }); c.globalAlpha = 1; drawBall(c, b);
  }
  // Sound, sparkle and shake for what the machine did this tick.
  let lastLand = 0;
  function effects(ev) {
    for (const e of ev) {
      if (e.k === "part") sfx("coin", e.n + 1);
      else if (e.k === "hit") { flash[e.tag] = 1; if (e.v > 160) puff(e.x, e.y + 10, 5, "#fff3dd"); const ty = place[e.tag]?.type; if (ty === "conveyor") part("rattle", .8); else if (ty === "seesaw") part("clunk"); }
      else if (e.k === "bump") { flash[e.tag] = 1; part("ding"); puff(e.x, e.y, 10, "#ffe36b", 160); if (!reduced()) shake = Math.max(shake, .35); }
      else if (e.k === "land") { if (mach.st.t - lastLand > .12) { lastLand = mach.st.t; sfx("tap"); } puff(e.x, e.y + 12, 6, night() ? "#c9c0d8" : "#fff1dc"); if (e.v > 520 && !reduced()) shake = Math.max(shake, .25); }
      else if (e.k === "bowl") { if (mach.st.t - lastLand > .12) { lastLand = mach.st.t; part("clunk"); } puff(e.x, e.y + 10, 6, "#ffe0d0", 120); }
      else if (e.k === "rock") { if (e.v > .5) part("clack", .6); }
      else if (e.k === "clack") sfx("flip");
      else if (e.k === "bolt") { sfx("star", 2); puff(e.x, e.y, 16, "#ffd23a", 200); J()?.sparkle?.(pointOf(e.x, e.y)); }
      else if (e.k === "press") sfx("slam");
      else if (e.k === "open" || e.k === "drop") sfx("whoosh");
      else if (e.k === "domino") part("clack", Math.max(.5, 1 - e.n * .08));
      else if (e.k === "thud") { puff(e.x, e.y - 4, 4, "#fff1dc"); }
      else if (e.k === "tip") { part("clunk"); if (!reduced()) shake = Math.max(shake, .3); }
      else if (e.k === "pop") { part("puff"); puff(e.x, e.y, 16, "#ff6a6a", 220); if (!reduced()) shake = Math.max(shake, .3); }
      else if (e.k === "boing") { if (mach.st.t - lastLand > .12) { lastLand = mach.st.t; part("boing"); } puff(e.x, e.y, 8, "#ffe9a8", 150); if (!reduced()) shake = Math.max(shake, .2); }
      else if (e.k === "lift") part("creak");
      else if (e.k === "tooth") part("tick", .7);
      else if (e.k === "clunk") { part("clunk"); if (!reduced()) shake = Math.max(shake, .2); }
      else if (e.k === "gear") { part("tick"); puff(e.x, e.y, 6, "#e0c8ff", 120); }
      else if (e.k === "blow") { if (mach.st.t - lastLand > .12) { lastLand = mach.st.t; sfx("whoosh"); } puff(e.x, e.y, 4, "#ffffff", 120); }
      else if (e.k === "fan") { part("whirr"); puff(e.x, e.y, 8, "#bff5c8", 140); }
      else if (e.k === "fling") { sfx("whoosh"); puff(e.x, e.y + 10, 10, "#fff1dc", 160); }
    }
  }
  const pointOf = (x, y) => { const r = stage.getBoundingClientRect(), [sx, sy] = toScreen(x, y); return {x: r.left + sx, y: r.top + sy}; };

  // ---- Play: Go, the end of a run, the win. ----
  function go() {
    if (phase === "win") return daily ? daily.back() : trying ? location.assign("/tinker2/editor.html") : making ? making.wall() : shared ? location.assign("/tinker2/?build") : next();
    if (phase === "run") { phase = "build"; mach = null; render(); return; }
    phase = "run"; tries++; daily?.begin(); mach = T.machine(L, place); acc = 0; mark = null; hint = null; sfx("whoosh"); talk("Here it goes!"); render();
  }
  function end() {
    const st = mach.st; trail = st.trail.slice();
    if (st.win) {
      const r = {win: true, bolt: st.gotBolt, parts: place.filter(Boolean).length, tries}, n = T.stars(L, r), id = L.id; won = r; phase = "win"; finale = performance.now() / 1000;
      const first = !save.stars[id]; save.stars[id] = Math.max(save.stars[id] || 0, n); if (r.bolt) save.bolts[id] = 1; save.last = Math.min(LEVELS.length - 1, li + 1); store();
      sfx("win"); confetti(L.goal.x, L.goal.y - 40); J()?.ring?.(pointOf(L.goal.x, L.goal.y - 20)); if (!reduced()) shake = Math.max(shake, .3); puff(L.goal.x, L.goal.y - 30, 28, "#ffd23a", 260); puff(L.goal.x, L.goal.y - 30, 18, "#7fe0c8", 220); talk("Pooch got a biscuit!");
      track("level_complete", {level: li + 1, moves: r.parts, seconds: Math.max(0, Math.round((Date.now() - shownAt) / 1000)), kind: first ? "first" : "replay", how: hintsUsed ? "hint" : "solo", attempts: tries});
      daily?.report(true, hintsUsed * 110); setTimeout(() => making ? making.won() : winCard(n, r), reduced() ? 400 : 1300);
    } else {
      phase = "fail"; mark = {x: Math.max(30, Math.min(T.W - 30, st.at.x)), y: Math.min(820, st.at.y)}; sfx("miss"); track("level_fail", {level: li + 1}); daily?.report(false);
      talk({fell: "The ball fell off here. Something needs to catch it.", stopped: "The ball ran out of push here.", slow: "Close! It never settled in the bowl. Try another way.", floated: "The balloon floated away with the ball. Pop it first!", stuck: "The balloon is stuck up there with the ball. Pop it!"}[st.reason] || "Not quite. Try another way.");
    }
    render();
  }
  function talk(text) { say.textContent = text; }
  // The win card in the shared layout (juice.css .nt-wc): Pooch with the biscuit, where it was, the stars, and one line
  // that says how it went or how to earn the star still missing.
  function winCard(n, r) {
    const bolt = r.bolt || !L.bolt, quick = r.tries <= T.TRIES, room = (ROOMS[L.room || 1] || ROOMS[1]).name;
    const line = !bolt ? "Grab the golden bolt for another star." : !quick ? `Solve it in ${T.TRIES} tries for another star.` : `Solved in ${r.tries} ${r.tries === 1 ? "try" : "tries"}.`;
    sheet(`<div class="tk-cheer nt-wc-art"><img src="/tinker2/art/pooch-catch.webp" alt="Pooch with the biscuit"></div><p class="tk-kick nt-wc-kicker">${daily ? "Daily machine" : shared ? "A friend's machine" : `${room} · Level ${inRoom(L)[0]}`}</p><h2 class="nt-wc-title" id="panel-title">${n === 3 ? "Perfect machine!" : "Machine works!"}</h2><div class="tk-stars nt-wc-stars" role="img" aria-label="${n} of 3 stars">${[true, bolt, quick].map((ok, i) => `<svg class="${ok ? "got" : ""}" style="--d:${i * .18}s" viewBox="0 0 24 24"><use href="#i-star"/></svg>`).join("")}</div><p class="nt-wc-line">${line}</p>
      <div class="tk-row nt-wc-actions">${daily ? "" : `<button class="tk-btn nt-candy cream" id="w-again">Play again</button>`}${daily ? `<button class="tk-btn go nt-candy green" id="w-daily">Daily Pack</button>` : trying ? `<button class="tk-btn go nt-candy green" id="w-bench">Workbench</button>` : shared ? `<button class="tk-btn go nt-candy green" id="w-build">Build your own</button>` : li < LEVELS.length - 1 ? `<button class="tk-btn go nt-candy green" id="w-next">Next level</button>` : `<button class="tk-btn go nt-candy green" id="w-levels">All levels</button>`}</div>`, true);
    for (let k = 0; k < n; k++) setTimeout(() => sfx("star", k), 300 + k * 180);
    ($("w-again") || {}).onclick = () => { closeSheet(); load(li); }; ($("w-next") || {}).onclick = () => { closeSheet(); next(); }; ($("w-levels") || {}).onclick = () => levels(); ($("w-daily") || {}).onclick = () => daily.back(); ($("w-bench") || {}).onclick = () => location.assign("/tinker2/editor.html"); ($("w-build") || {}).onclick = () => location.assign("/tinker2/?build");
    ($("w-daily") || $("w-bench") || $("w-build") || $("w-next") || $("w-levels")).focus();
  }
  const next = () => load(Math.min(LEVELS.length - 1, li + 1));
  // The sheet's content is replaced each time, so the save control goes back to its hidden park first.
  const parkSync = () => { const sy = $("tk-sync"), pk = $("tk-sync-park"); if (sy && pk && sy.parentElement !== pk) pk.append(sy); };
  function sheet(html, win = false) { parkSync(); $("panel").innerHTML = html; $("panel").classList.toggle("nt-wc", win); $("sheet").hidden = false; }
  function closeSheet() { $("sheet").hidden = true; parkSync(); }
  const open = i => i === 0 || !!save.stars[LEVELS[i - 1].id] || /[?&]all\b/.test(location.search);
  // The level list: each workshop's machines, with their best stars.
  const inRoom = (v, i) => [LEVELS.filter(o => (o.room || 1) === (v.room || 1)).indexOf(v) + 1, LEVELS.filter(o => (o.room || 1) === (v.room || 1)).length];
  function levels() {
    const rooms = [...new Set(LEVELS.map(v => v.room || 1))];
    sheet(`<h2 id="panel-title">Workshops</h2>${rooms.map(rm => `<p class="tk-kick">Workshop ${rm} · ${(ROOMS[rm] || ROOMS[1]).name}</p><div class="tk-lv">${LEVELS.map((v, i) => (v.room || 1) !== rm ? "" : `<button data-i="${i}" ${open(i) ? "" : "disabled"} class="${i === li ? "here" : ""}" aria-label="${(ROOMS[rm] || ROOMS[1]).name} level ${inRoom(v)[0]}"><b>${inRoom(v)[0]}</b><i>${[0, 1, 2].map(k => `<em class="${(save.stars[v.id] || 0) > k ? "got" : ""}"></em>`).join("")}</i></button>`).join("")}</div>`).join("")}<div class="tk-row"><button class="tk-btn go" id="lv-build">Build your own</button><button class="tk-btn" id="lv-close">Close</button></div>`);
    $("panel").querySelectorAll("[data-i]").forEach(b => b.onclick = () => { closeSheet(); load(+b.dataset.i); }); $("lv-close").onclick = closeSheet; $("lv-build").onclick = () => location.assign("/tinker2/?build"); const sy = $("tk-sync"); if (sy) $("panel").querySelector(".tk-lv").after(sy);
  }

  // ---- The hand and the slots. ----
  const left = type => (L.hand[type] || 0) - place.filter(p => p && p.type === type).length;
  // The hand and the slot buttons are built once per level (rebuilding them mid-tap would swallow the click);
  // render() only updates them.
  // Each hand card's little picture of its part (painted again when a painted picture arrives).
  function paintCards() { handEl.querySelectorAll(".tk-card").forEach(b => { const k = b.dataset.type, cv2 = b.querySelector("canvas"), c = cv2.getContext("2d"), z = {ramp: .55, curve: .42, bumper: 1, spring: .7, seesaw: .48, trampoline: .62, fan: .85, pin: .9, gear: .62, conveyor: .55}[k]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv2.width, cv2.height); c.scale(z, z); drawPart(c, k, false, 75 / z, (k === "curve" ? 44 : k === "seesaw" ? 30 : k === "fan" ? 46 : 50) / z); }); }
  function buildControls() {
    const types = T.ORDER.filter(k => L.hand[k]);
    handEl.innerHTML = types.map(k => `<button class="tk-card" data-type="${k}" aria-pressed="false"><canvas width="150" height="96" aria-hidden="true"></canvas><b>${T.PARTS[k].name}</b> <i></i><span class="sr-only"> left</span></button>`).join("");
    paintCards(); handEl.querySelectorAll(".tk-card").forEach(b => { const k = b.dataset.type;
      b.onpointerdown = e => startDrag(e, k, null); b.onclick = () => { if (drag?.moved) return; pick = pick === k ? null : k; if (pick) talk(`${T.PARTS[k].says} Tap a glowing spot to put it there.`); render(); }; });
    slotsEl.innerHTML = L.slots.map((_, i) => `<button class="tk-slot" data-i="${i}"></button>`).join("");
    slotsEl.querySelectorAll(".tk-slot").forEach(b => { const i = +b.dataset.i; b.onpointerdown = e => { if (place[i]) startDrag(e, place[i].type, i); }; b.onclick = () => tapSlot(i); });
  }
  let preview = null;
  function render() {
    if (L) preview = T.build(L, place);
    handEl.querySelectorAll(".tk-card").forEach(b => { const k = b.dataset.type; b.setAttribute("aria-pressed", String(pick === k)); b.disabled = left(k) <= 0 || phase === "run"; b.querySelector("i").textContent = left(k); });
    slotsEl.querySelectorAll(".tk-slot").forEach(b => { const i = +b.dataset.i, p = place[i]; b.disabled = phase === "run"; b.setAttribute("aria-label", `Spot ${i + 1}: ${p ? T.PARTS[p.type].name + (T.PARTS[p.type].flips ? (p.flip ? ", facing left" : ", facing right") : "") : "empty"}`); });
    placeSlotButtons();
    goBtn.textContent = {run: "Stop", fail: "Try again", win: daily || guest ? "Done" : "Next"}[phase] || "Go!"; goBtn.classList.toggle("long", phase === "fail"); goBtn.classList.toggle("ready", phase === "build" && place.some(Boolean));
    $("tries").textContent = Math.min(tries, 99); $("tries-pill").classList.toggle("over", tries > T.TRIES || (tries === T.TRIES && phase === "fail"));
    $("bolt-chip").hidden = !L.bolt; $("bolt-chip").classList.toggle("got", !!save.bolts[L.id]);
    $("btn-clear").disabled = phase === "run" || !place.some(Boolean); $("btn-hint").disabled = phase === "run"; making?.render?.();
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
    if (!drag || e.pointerId !== drag.id) return; drag.px = e.clientX; drag.py = e.clientY; if (!drag.moved && Math.hypot(drag.px - drag.x0, drag.py - drag.y0) > 10) { drag.moved = true; toBuild(); document.body.classList.add("tk-dragging"); if (drag.from == null && pick !== drag.type) window.NTPopOut?.pop(handEl.querySelector(`.tk-card[data-type="${drag.type}"]`)); }
    if (!drag.moved) return; const [wx, wy] = toWorld(drag.px, drag.py - (drag.touch ? 60 : 0)); let best = null, bd = 85;
    L.slots.forEach(([x, y], i) => { const d = Math.hypot(x - wx, y - wy); if (d < bd && (!place[i] || i === drag.from)) { bd = d; best = i; } });
    if (best !== drag.slot && best != null) sfx("tap"); drag.slot = best;
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return; removeEventListener("pointermove", moveDrag); removeEventListener("pointerup", endDrag); removeEventListener("pointercancel", endDrag);
    const d = drag; document.body.classList.remove("tk-dragging");
    // The click that follows a drag must not also count as a tap, so the drag clears on the next tick.
    if (d.moved) { if (d.from != null) place[d.from] = null; if (d.slot != null) { putPart(d.slot, d.type, d.flip); onPlaced?.(); } else { sfx("tap"); talk(`${T.PARTS[d.type].name} back in the box.`); } setTimeout(() => { drag = null; render(); handEl.querySelectorAll(".tk-card:not([aria-pressed=true])").forEach(b => window.NTPopOut?.settle(b)); }, 0); }
    else drag = null;
  }
  let onPlaced = null;
  // A hint: one part of the stored answer the player doesn't have yet. The first per level is free; more cost 8 biscuits.
  function giveHint() {
    toBuild(); const ans = L.answer || [], miss = ans.map((p, i) => p && !(place[i] && place[i].type === p.type && place[i].flip === p.flip) ? i : -1).filter(i => i >= 0);
    if (!miss.length) { talk("Your parts match the answer. Press Go!"); return render(); }
    if (hintsUsed > 0 && !(window.NTBiscuits?.spend?.(8, "Tinker hint"))) { talk("Another hint costs 8 biscuits. Clear a level to earn more."); return render(); }
    hintsUsed++; const i = miss[0], p = ans[i]; if (place[i] && place[i].type !== p.type) place[i] = null; if (place[i] && place[i].flip !== p.flip) { hint = null; talk(`Tap the ${T.PARTS[p.type].name.toLowerCase()} to turn it around.`); return render(); }
    hint = {slot: i, ...p}; talk(`Try a ${T.PARTS[p.type].name.toLowerCase()} on the glowing spot${T.PARTS[p.type].flips ? `, facing ${p.flip ? "left" : "right"}` : ""}.`); $("hint-n").textContent = "8"; $("btn-hint").setAttribute("aria-label", "Hint, 8 biscuits"); render();
  }
  function load(i) {
    { const R0 = ROOMS[LEVELS[i]?.room || 1] || ROOMS[1]; if (R0.art) loadArt([R0.art, R0.art + "-night"]); }
    li = Math.max(0, Math.min(LEVELS.length - 1, i)); L = LEVELS[li]; place = Array(L.slots.length).fill(null); phase = "build"; mach = null; trail = []; mark = null; hint = null; hintsUsed = 0; won = null; finale = 0; pick = null; tries = 0; fx = []; zoom = zoomTo = 1; shownAt = Date.now();
    $("level-name").textContent = making ? "Build your own" : shared ? "Put the parts back" : L.name; const [ri, rn] = inRoom(L); $("room-name").textContent = shared || making ? "Workshop" : room().name; $("level-n").textContent = daily ? "Daily machine" : shared ? "A friend's machine" : trying || making ? "Your machine" : `Level ${ri} of ${rn}`; $("hint-n").textContent = "free"; $("btn-hint").setAttribute("aria-label", "Hint, free"); talk(daily ? `Today's machine. One part in the box is a spare you won't need. ${L.tip}` : L.tip); bg = null; buildControls(); layout(); render(); save.last = li; store();
    track("level_start", {level: li + 1}); guide();
  }
  // The first-level guide (shared NTCoach, shown once): drag the part here, then press Go.
  function guide() {
    if (daily || guest || !window.NTCoach?.owns?.("tinker2") || li !== 0) return;
    window.NTCoach.run("tinker2", [
      {at: () => handEl.querySelector(".tk-card"), text: "Drag the ramp onto the glowing spot.", until: next => { onPlaced = () => { onPlaced = null; next(); }; return () => { onPlaced = null; }; }, to: () => slotsEl.children[0]},
      {at: () => goBtn, text: "Now press Go and watch your machine work!", until: "tap"}
    ]);
  }
  // The tray pop-out (public/pop-out.js): a picked part springs out of its card.
  const popWatch = () => window.NTPopOut?.watch(handEl, ".tk-card", "canvas"); if (window.NTPopOut) popWatch(); else addEventListener("load", popWatch, {once: true});
  goBtn.onclick = go; $("btn-clear").onclick = () => { toBuild(); place = place.map(() => null); sfx("tap"); talk("All parts back in the box."); render(); }; $("btn-hint").onclick = giveHint; $("btn-levels").onclick = levels; if (daily || trying) $("btn-levels").disabled = true; if (shared || making) $("btn-levels").onclick = () => location.assign("/tinker2/");
  $("sheet").addEventListener("click", e => { if (e.target.id === "sheet" && phase !== "win") closeSheet(); }); addEventListener("keydown", e => { if (e.key === "Escape" && !$("sheet").hidden && phase !== "win") closeSheet(); });
  new ResizeObserver(() => { layout(); if (L) draw(last / 1000); }).observe(stage); /* resizing clears the canvas, so paint it again at once: no blank flash */ new MutationObserver(() => { bg = null; }).observe(doc, {attributes: true, attributeFilter: ["class"]});
  document.fonts?.ready?.then(() => { bg = null; });
  load(guest ? 0 : Math.min(save.last || 0, LEVELS.length - 1)); if (code && !shared) talk("That machine link is broken. Here is one of Mack's instead."); track("game_start", {}); requestAnimationFrame(frame);
  // What the builder needs from this page: the drawing, the wall's layout and the run.
  if (making) import("/tinker2/build.mjs").then(m => m.startBuilding({T, KEY: MINE, making, stage, slotsEl, handEl, goBtn, view: () => view, toScreen, toWorld, drawPart, plank: (c, ...a) => plank(c, ...a, WOOD), drawBolt, sfx, talk, sheet, closeSheet, puff, phase: () => phase, toBuild,
    // Put the player's machine on the wall as the level, its parts in place.
    show(L1) { L = LEVELS[0] = L1; place = L1.answer.map(p => ({...p})); trail = []; mark = null; won = null; finale = 0; bg = null; render(); }, repaint() { bg = null; }}));
  // Test hooks (Playwright): place a part, run, read the state.
  window.Tinker2 = {put: (i, type, flip = false) => { putPart(i, type, flip); }, go, load, state: () => ({li, phase, place: place.slice(), win: mach?.st.win, reason: mach?.st.reason}), level: () => L, levels: LEVELS, at: pointOf};
})();
