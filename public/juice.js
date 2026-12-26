// Juice: the shared feel kit (new-look roadmap, phase 1). Squash-and-bounce taps, glossy star and sparkle bursts,
// Treats that fly into the wallet, pop-in praise, a rolling counter and soft synthesized sounds, so every page answers
// a tap the same way. One fixed canvas draws the particles and sleeps when nothing moves. Reduced motion swaps big motion
// for short fades; the sound switch (localStorage "nt-sound" = "off") mutes everything. Plain script: window.NTJuice.
(() => {
  if (window.NTJuice) return;
  const doc = document.documentElement, TAU = Math.PI * 2;
  // Reduced motion: the portfolio setting, or a game's own class. The device's setting is not read (Dec 2026).
  const reduced = () => doc.dataset.portfolioMotion === "reduce" || doc.classList.contains("pref-reduced-motion");
  const soundOn = () => { try { return localStorage.getItem("nt-sound") !== "off"; } catch { return true; } };
  // Saves the sound switch and tells every listener (the shell's menu, the home page's button).
  const setSound = on => { try { localStorage.setItem("nt-sound", on ? "on" : "off"); } catch {} window.dispatchEvent(new CustomEvent("nt:sound", {detail: {on}})); if (on) play("pop"); };
  const center = el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
  const point = p => p && p.getBoundingClientRect ? center(p) : p || {x: innerWidth / 2, y: innerHeight / 2};

  // ---- Sound: tiny WebAudio voices, no files to download. ----
  let ac = null, master = null;
  const audio = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.gain.value = .32; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); } if (ac.state === "suspended") ac.resume().catch(() => {}); return ac; };
  // One voice: an oscillator with a pitch glide and a quick pluck envelope.
  const tone = (type, f0, f1, dur, vol = .5, when = 0) => { const a = audio(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .8); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02); };
  // A bell: a sine with a soft overtone, for chimes and stars.
  const bell = (f, when = 0, vol = .45, dur = .5) => { tone("sine", f, f, dur, vol, when); tone("sine", f * 2.01, f * 2.01, dur * .5, vol * .25, when); };
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98];
  const SOUNDS = {
    tap: () => tone("sine", 520, 820, .07, .35),
    pop: () => tone("sine", 380, 1250, .11, .4),
    flip: () => { tone("triangle", 330, 210, .09, .3); tone("sine", 900, 1300, .05, .08, .01); },
    match: n => { const i = Math.min(n | 0, 5); bell(SCALE[i], 0, .4); bell(SCALE[i + 2], .07, .4); bell(SCALE[i + 4], .14, .3, .7); },
    miss: () => { tone("triangle", 260, 175, .22, .28); tone("sine", 130, 95, .22, .18); },
    coin: n => { const f = SCALE[Math.min(n | 0, 8)] * 2; tone("square", f, f, .06, .06); bell(f, .03, .25, .25); },
    star: n => { bell(SCALE[(n | 0) * 2 % 9], 0, .5, .6); tone("sine", 2400, 3200, .12, .06, .02); },
    win: () => [0, 2, 4, 5].forEach((i, k) => bell(SCALE[i], k * .09, .42, k === 3 ? .9 : .35)),
    whoosh: () => tone("sawtooth", 180, 900, .18, .05),
    slam: () => { tone("sine", 170, 46, .22, .6); tone("triangle", 1500, 420, .045, .14); tone("square", 90, 60, .08, .06, .01); },
    shine: () => [4, 6, 7, 8].forEach((i, k) => bell(SCALE[i] * 2, k * .055, .14, .4))
  };
  const play = (name, n) => { if (!soundOn()) return; try { SOUNDS[name]?.(n); } catch {} };
  // Phones (iOS above all) only let audio start inside a tap: the first tap or key press wakes the sound engine with a
  // silent blip, so sounds that come later from timers (a pup arriving, the soundtrack) are heard too.
  const unlock = () => { if (!soundOn()) return; const a = audio(); if (!a) return; try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); } catch {} if (a.state === "running") { removeEventListener("pointerdown", unlock, true); removeEventListener("keydown", unlock, true); } };
  addEventListener("pointerdown", unlock, true); addEventListener("keydown", unlock, true);
  // The shared mixer for longer sounds (the home soundtrack, public/music.js): the audio context and the master volume.
  const mixer = () => { const a = audio(); return a ? {ctx: a, out: master} : null; };

  // ---- Particles: one fixed canvas over the page. ----
  let cv = null, cx = null, parts = [], raf = 0, last = 0, over = null;
  // An open dialog sits above everything else on the page, so while one is up the canvas joins it there as a popover (or a win card would hide its own burst).
  const lift = () => { const top = cv.showPopover ? document.querySelector("dialog:modal") : null; if (top === over) return; over = top; cv.removeAttribute("popover"); if (top) { cv.popover = "manual"; cv.showPopover(); } };
  const canvas = () => { if (!cv) { cv = document.createElement("canvas"); cv.className = "nt-juice-canvas"; cv.setAttribute("aria-hidden", "true"); Object.assign(cv.style, {position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "2147483000", margin: "0", padding: "0", border: "0", background: "none"}); document.body.append(cv); cx = cv.getContext("2d"); } cv.style.display = ""; lift(); const d = Math.min(3, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx.setTransform(d, 0, 0, d, 0, 0); return cx; };
  // A glossy cartoon star: a warm gradient body, a dark outline and a white shine.
  const star = (c, r, hue) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .48 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); const g = c.createRadialGradient(-r * .25, -r * .35, r * .1, 0, 0, r * 1.1); g.addColorStop(0, `hsl(${hue} 100% 86%)`); g.addColorStop(.55, `hsl(${hue} 98% 58%)`); g.addColorStop(1, `hsl(${hue - 14} 92% 42%)`); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.2, r * .16); c.lineJoin = "round"; c.strokeStyle = `hsl(${hue - 20} 80% 24% / .9)`; c.stroke(); c.beginPath(); c.ellipse(-r * .22, -r * .38, r * .2, r * .1, -.5, 0, TAU); c.fillStyle = "#fffd"; c.fill(); };
  // A glossy dog-treat bone, the Treats icon in flight.
  const bone = (c, r) => { c.beginPath(); const w = r * .95, k = r * .36; for (const [x, y] of [[-w, -k], [-w, k], [w, -k], [w, k]]) { c.moveTo(x + k, y); c.arc(x, y, k, 0, TAU); } c.rect(-w, -k * .75, w * 2, k * 1.5); const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, "#fff1cf"); g.addColorStop(.5, "#f2c27a"); g.addColorStop(1, "#c98a3c"); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.2, r * .13); c.strokeStyle = "#6b3f12dd"; c.stroke(); c.beginPath(); c.ellipse(-r * .2, -k * .55, r * .45, k * .22, 0, 0, TAU); c.fillStyle = "#fffc"; c.fill(); };
  // Rounded box of an element on screen (its own corner radius), and a clip to everything outside it, so light can
  // shine around a card from the top layer without washing over the card itself.
  const box = el => { const r = el.getBoundingClientRect(); let rad = 16; try { rad = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, r.width / 2, r.height / 2); } catch {} return {x: r.left, y: r.top, w: r.width, h: r.height, rad, cx: r.left + r.width / 2, cy: r.top + r.height / 2}; };
  const around = (c, b) => { c.beginPath(); c.rect(0, 0, innerWidth, innerHeight); c.roundRect(b.x, b.y, b.w, b.h, b.rad); c.clip("evenodd"); };
  // Fade in fast, hold, fade out slow: the light curve of every glow effect (k runs 0 to 1).
  const env = k => Math.min(1, k / .12) * Math.min(1, (1 - k) / .4);
  // The cinematic layer: light rays turning behind a card, a soft halo around an element, a light sweep across it,
  // a shock ring and lens-flare twinkles. All add light ("lighter"), so they glow on any background.
  const fx = p => { const c = cx, k = Math.min(1, p.age / p.ttl), a = env(k); if (p.el && !p.el.isConnected) return; c.save(); c.globalCompositeOperation = "lighter";
    if (p.kind === "rays" || p.kind === "halo") { const b = box(p.el); if (!b.w) return c.restore(); around(c, b);
      if (p.kind === "rays") { const R = Math.hypot(innerWidth, innerHeight) * .8, n = 14, rot = p.age * .32, g = c.createRadialGradient(b.cx, b.cy, Math.min(b.w, b.h) * .25, b.cx, b.cy, R); g.addColorStop(0, `hsl(${p.hue} 100% 72% / ${.5 * a})`); g.addColorStop(.45, `hsl(${p.hue} 100% 62% / ${.16 * a})`); g.addColorStop(1, `hsl(${p.hue} 100% 60% / 0)`); c.fillStyle = g; c.beginPath(); for (let i = 0; i < n; i++) { const a0 = rot + i / n * TAU; c.moveTo(b.cx, b.cy); c.arc(b.cx, b.cy, R, a0, a0 + TAU / n * .4); c.closePath(); } c.fill(); }
      c.shadowColor = `hsl(${p.hue} 100% 66% / ${.85 * a})`; c.shadowBlur = p.blur || 34; c.fillStyle = `hsl(${p.hue} 100% 70% / ${.5 * a})`; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, b.rad); c.fill(); c.fill(); }
    else if (p.kind === "vignette") { const b = box(p.el); if (!b.w) return c.restore(); around(c, b); const R = Math.hypot(innerWidth, innerHeight) / 2, g = c.createRadialGradient(b.cx, b.cy, Math.max(b.w, b.h) * .55, b.cx, b.cy, R * 1.15);
      c.globalCompositeOperation = "source-over"; g.addColorStop(0, "#0000"); g.addColorStop(1, `rgb(12 6 30 / ${.42 * a})`); c.fillStyle = g; c.fillRect(0, 0, innerWidth, innerHeight);
      c.globalCompositeOperation = "lighter"; const w = c.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, R); w.addColorStop(0, `hsl(${p.hue} 100% 70% / ${.22 * a})`); w.addColorStop(1, `hsl(${p.hue} 100% 60% / 0)`); c.fillStyle = w; c.fillRect(0, 0, innerWidth, innerHeight); }
    else if (p.kind === "glint") { const b = box(p.el); if (!b.w) return c.restore(); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, b.rad); c.clip(); const e = 1 - Math.pow(1 - k, 2), w = Math.max(30, b.w * .28), x = b.x - w * 2 + (b.w + w * 4) * e, g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, "#fff0"); g.addColorStop(.5, `rgb(255 255 255 / ${.55 * Math.sin(k * Math.PI)})`); g.addColorStop(1, "#fff0"); c.fillStyle = g; c.transform(1, 0, -.35, 1, b.cy * .35, 0); c.fillRect(b.x - w * 3, b.y, b.w + w * 6, b.h); }
    // The ring is a soft wave of light, not a drawn line (painted over, not added, so it reads on pale ground too): a quick bloom in the middle, then a feathered band that glides
    // out and thins as it slows (ease-out), fading from warm white at its leading edge. `squash` flattens it onto the ground.
    else if (p.kind === "ring") { const e = 1 - Math.pow(1 - k, 4), r = p.r0 + (p.r - p.r0) * e, f = Math.pow(1 - k, 1.4) * (p.a ?? 1), w = Math.max(5, (p.r - p.r0) * .34) * (1 - k * .55), o = r + w * .4; c.globalCompositeOperation = "source-over"; c.translate(p.x, p.y); c.scale(1, p.squash || 1);
      if (k < .35) { const q = (1 - k / .35) * (p.a ?? 1), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `hsl(${p.hue} 100% 96% / ${.55 * q})`); g.addColorStop(1, `hsl(${p.hue} 100% 70% / 0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
      const g = c.createRadialGradient(0, 0, Math.max(0, r - w), 0, 0, o); g.addColorStop(0, `hsl(${p.hue} 100% 66% / 0)`); g.addColorStop(.5, `hsl(${p.hue} 100% 64% / ${.38 * f})`); g.addColorStop(.8, `hsl(${p.hue} 100% 97% / ${.85 * f})`); g.addColorStop(1, `hsl(${p.hue} 100% 80% / 0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, o, 0, TAU); c.fill(); }
    else { const t = Math.sin(k * Math.PI), r = p.r * t; c.translate(p.x, p.y); c.rotate(p.rot + p.age * .8); const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.7); g.addColorStop(0, "#fffef6"); g.addColorStop(.25, `hsl(${p.hue} 100% 75% / .8)`); g.addColorStop(1, `hsl(${p.hue} 100% 60% / 0)`); c.fillStyle = g; c.fillRect(-r * 1.7, -r * 1.7, r * 3.4, r * 3.4); c.fillStyle = "#fffdf0"; for (const [l, q] of [[r * 2.3, 0], [r * 1.5, Math.PI / 2]]) { c.rotate(q); c.beginPath(); c.moveTo(0, -l); c.lineTo(r * .13, 0); c.lineTo(0, l); c.lineTo(-r * .13, 0); c.fill(); } }
    c.restore(); };
  const FX = ["rays", "halo", "glint", "ring", "twinkle", "vignette"];
  const draw = p => { if (FX.includes(p.kind)) return fx(p); const c = cx, a = Math.max(0, Math.min(1, p.life / p.fade)); c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.s, p.s);
    if (p.kind === "star") star(c, p.r, p.hue); else if (p.kind === "bone") bone(c, p.r);
    else if (p.kind === "confetti") { c.fillStyle = p.color; c.beginPath(); c.roundRect(-p.r, -p.r * .45, p.r * 2, p.r * .9 * Math.abs(Math.cos(p.flip)), p.r * .3); c.fill(); }
    else { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(0, 0, 0, 0, 0, p.r); g.addColorStop(0, "#fffbe8"); g.addColorStop(.35, p.color); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); }
    c.restore(); };
  // Steps every particle (physics or a flight path), draws it, and stops the loop once all are gone.
  const tick = now => { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const c = canvas(), born = []; c.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => { if (p.delay > 0) { p.delay -= dt; return true; } p.age += dt;
      if (p.ttl) { if (p.age >= p.ttl) return false; draw(p); return true; }
      if (p.path && Math.random() < .6) born.push({kind: "spark", x: p.x, y: p.y, vx: (Math.random() - .5) * 40, vy: 30, g: 120, r: 7 + Math.random() * 4, s: 1, life: .32, fade: .32, color: "#ffcf5a"});
      if (p.path) { const k = Math.min(1, p.age / p.dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, to = point(p.path.to); const u = 1 - e; p.x = u * u * p.path.x0 + 2 * u * e * p.path.cx + e * e * to.x; p.y = u * u * p.path.y0 + 2 * u * e * p.path.cy + e * e * to.y; p.s = 1 + Math.sin(k * Math.PI) * .45 - k * .35; p.rot = Math.sin(k * 9) * .25; p.life = 1; if (k >= 1) { p.done?.(); return false; } }
      else { p.vy += p.g * dt; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; p.flip += dt * 9; p.life -= dt; p.s = p.age < .12 ? .4 + p.age / .12 * .6 : p.s; if (p.life <= 0) return false; }
      draw(p); return true; });
    born.forEach(add);
    if (parts.length) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; c.clearRect(0, 0, innerWidth, innerHeight); cv.style.display = "none"; over = null; cv.removeAttribute("popover"); } }; // an empty full-screen layer still costs every frame
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const add = p => { parts.push(Object.assign({x: 0, y: 0, vx: 0, vy: 0, g: 900, drag: .985, rot: 0, spin: 0, flip: 0, s: .4, r: 10, life: 1, fade: .35, age: 0, delay: 0, hue: 46, color: "#ffd257"}, p)); };
  const CONFETTI = ["#ff5d73", "#ffb636", "#45c4ff", "#7ee06a", "#b57bff", "#ff8fd0"];
  // A burst at a point or element: glossy stars and glowing sparks fly out and fall; `big` adds confetti.
  // Reduced motion keeps a few sparks that only fade.
  const burst = (at, opt = {}) => { const {x, y} = point(at), n = opt.count ?? 12, hue = opt.hue ?? 46, calm = reduced();
    if (calm) { for (let i = 0; i < 4; i++) add({kind: "spark", x: x + (i % 2 ? 14 : -14), y: y + (i < 2 ? -10 : 10), g: 0, s: 1, r: 16, life: .5, fade: .5, color: "#ffe27a"}); run(); return; }
    for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .5, v = (opt.power ?? 330) * (.55 + Math.random() * .6); add({kind: i % 3 === 2 ? "spark" : "star", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, r: (opt.size ?? 9) * (.7 + Math.random() * .6), spin: (Math.random() - .5) * 10, life: .7 + Math.random() * .4, hue: hue + (Math.random() - .5) * 16, color: "#ffd86b"}); }
    if (opt.big) for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 420 + Math.random() * 380; add({kind: "confetti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: .975, r: 6 + Math.random() * 4, spin: (Math.random() - .5) * 12, life: 1.4 + Math.random() * .6, fade: .5, color: CONFETTI[i % CONFETTI.length]}); }
    run(); };
  // Sends `count` sprites (Treats bones or stars) from one place to another along a soft arc. Each arrival bumps the
  // target and calls onEach(i); onDone runs after the last one. Reduced motion skips the flight.
  const fly = (from, to, opt = {}) => { const n = Math.max(1, Math.min(opt.count ?? 6, 12)), a = point(from), kind = opt.kind || "bone";
    if (reduced() || !to) { for (let i = 0; i < n; i++) opt.onEach?.(i); opt.onDone?.(); return; }
    for (let i = 0; i < n; i++) { const x0 = a.x + (Math.random() - .5) * 60, y0 = a.y + (Math.random() - .5) * 40, b = point(to), cxp = (x0 + b.x) / 2 + (Math.random() - .5) * 160, cyp = Math.min(y0, b.y) - 80 - Math.random() * 90;
      add({kind, x: x0, y: y0, r: kind === "bone" ? 13 : 12, s: 1, delay: i * .07, dur: .62 + Math.random() * .16, path: {x0, y0, cx: cxp, cy: cyp, to}, done: () => { opt.onEach?.(i); if (to.getBoundingClientRect) hop(to); play("coin", i); if (i === n - 1) { burst(to, {count: 6, power: 160, size: 6}); if (to.getBoundingClientRect) glow(to, {small: true}); opt.onDone?.(); } }}); }
    run(); };

  // ---- Glow and sparkle: the cinematic light kit. Reduced motion keeps a short, still halo and no moving light. ----
  const at = (el, o = {}) => ({el, hue: 46, ...o});
  // Lens-flare twinkles that wink on and off over an element or point, spread across its box.
  const sparkle = (where, opt = {}) => { if (reduced()) return; const el = where?.getBoundingClientRect ? where : null, b = el ? box(el) : {...point(where), w: 60, h: 60}; const x0 = el ? b.x : b.x - 30, y0 = el ? b.y : b.y - 30, n = opt.count ?? 8, over = opt.over ?? .9;
    for (let i = 0; i < n; i++) add({kind: "twinkle", x: x0 + Math.random() * b.w, y: y0 + Math.random() * b.h, r: (opt.size ?? 9) * (.6 + Math.random() * .7), rot: Math.random(), hue: opt.hue ?? 46, ttl: .45 + Math.random() * .35, delay: Math.random() * over});
    run(); };
  // An expanding wave of light from an element's middle or a point; `echo` sends a fainter second wave after it and
  // `squash` (0-1) lays it flat on the ground.
  const ring = (where, opt = {}) => { if (reduced()) return; const {x, y} = point(where), el = where?.getBoundingClientRect ? where : null, size = el ? Math.max(el.getBoundingClientRect().width, el.getBoundingClientRect().height) : 60; const r = opt.r ?? size * .9 + 30, r0 = opt.r0 ?? Math.min(size * .3, r * .25), base = {kind: "ring", x, y, r0, r, hue: opt.hue ?? 46, ttl: opt.ttl ?? .6, delay: opt.delay ?? 0, squash: opt.squash}; add(base); if (opt.echo) add({...base, r: r * 1.25, r0: r0 * .6, ttl: base.ttl * 1.2, delay: base.delay + .12, a: .55}); run(); };
  // A light sweep across an element (a card, a button, a counter), clipped to its rounded corners.
  const glint = (el, opt = {}) => { if (!el?.getBoundingClientRect || reduced()) return; add({...at(el), kind: "glint", ttl: opt.ttl ?? .75, delay: opt.delay ?? 0}); run(); };
  // A soft halo of light around an element that swells and fades, with a ring and a few twinkles: "this just shone".
  const glow = (el, opt = {}) => { if (!el?.getBoundingClientRect) return; add({...at(el, {hue: opt.hue ?? 46}), kind: "halo", blur: opt.small ? 18 : 30, ttl: reduced() ? .5 : opt.ttl ?? .8}); if (!opt.small) { ring(el, {hue: opt.hue}); sparkle(el, {count: 4, hue: opt.hue, over: .3}); } run(); };
  // A miss: a soft blue halo breathes around the try-again card and a few cool twinkles drift by. Gentle, never red.
  const soothe = (el, opt = {}) => { if (!el?.getBoundingClientRect) return; add({...at(el, {hue: opt.hue ?? 205}), kind: "halo", blur: 26, ttl: reduced() ? .6 : 1.5}); sparkle(el, {count: 6, size: 8, hue: opt.hue ?? 205, over: 1.1}); run(); };
  // The win moment: light rays turn behind the card, a golden halo rims it, a light sweep crosses it, the earned
  // stars and the main button twinkle, then a shower of sparkles. Plays at most once every 3 s per card.
  const spotlighted = new WeakMap(); // card -> time lit, so a reused dialog can shine again later
  const spotlight = (el, opt = {}) => { if (!el?.getBoundingClientRect || el.closest("[inert]") || performance.now() - (spotlighted.get(el) ?? -1e9) < 3000) return; spotlighted.set(el, performance.now()); const hue = opt.hue ?? 46;
    if (reduced()) { add({...at(el, {hue}), kind: "halo", ttl: 1.2}); run(); return; }
    add({...at(el, {hue}), kind: "vignette", ttl: (opt.ttl ?? 3.2) + .4}); add({...at(el, {hue}), kind: "rays", ttl: opt.ttl ?? 3.2}); add({...at(el, {hue}), kind: "halo", ttl: 1.6, delay: .1}); ring(el, {hue, ttl: .8}); glint(el, {delay: .45, ttl: .9});
    if (opt.sound !== false) setTimeout(() => play("shine"), 380);
    setTimeout(() => { if (!el.isConnected) return; sparkle(el, {count: 16, size: 11, over: 1.6}); el.querySelectorAll(".nt-win-treats,.earned,.nt-candy.green,[class*=star].on,.primary").forEach((n, i) => { glint(n, {delay: .2 + i * .12}); sparkle(n, {count: 3, size: 8, over: .4}); }); }, 500); run(); };

  // ---- Element motion (Web Animations, so no CSS is needed in each game). They move the separate scale, translate and
  // rotate properties, never `transform`, so a button centred with transform: translate(-50%) stays put under the finger.
  const anim = (el, frames, ms, easing = "cubic-bezier(.2,1.4,.4,1)") => { if (!el?.animate || reduced()) return null; try { return el.animate(frames, {duration: ms, easing}); } catch { return null; } };
  // Squash on press, then spring back a little past full size.
  const press = el => anim(el, [{scale: "1"}, {scale: ".94 .9", offset: .25}, {scale: "1.05 1.07", offset: .6}, {scale: "1"}], 340, "ease-out");
  const hop = el => anim(el, [{translate: "0 0", scale: "1"}, {translate: "0 -5px", scale: "1.14", offset: .4}, {translate: "0 0", scale: "1"}], 320);
  const shake = (el, px = 7) => anim(el, [0, -px, px, -px * .6, px * .4, 0].map(x => ({translate: `${x}px 0`})), 300, "ease-out");
  // Pops an element into view with an overshoot (win stars, badges, new buttons).
  const popIn = (el, delay = 0) => { if (!el?.animate || reduced()) return; el.animate([{scale: ".2", rotate: "-25deg", opacity: 0}, {scale: "1.35", rotate: "8deg", opacity: 1, offset: .55}, {scale: ".92", rotate: "-2deg", offset: .8}, {scale: "1", rotate: "0deg", opacity: 1}], {duration: 560, delay, easing: "ease-out", fill: "backwards"}); };
  // Rolls a number up to its new value; the final value is always set.
  // A newer count on the same element cancels the older one.
  const counting = new WeakMap();
  const countUp = (el, from, to, ms = 900) => { if (!el) return; from = +from || 0; to = +to || 0; const id = {}; counting.set(el, id); if (reduced() || from === to) { el.textContent = String(to); return; } const t0 = performance.now(), step = now => { if (counting.get(el) !== id) return; const k = Math.min(1, (now - t0) / ms), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = String(v); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = String(to); }; requestAnimationFrame(step); };
  // Big bubbly praise ("Great!") that springs in over a spot and floats away. Decorative: games keep their own live text.
  const praise = (text, at, opt = {}) => { document.querySelectorAll(".nt-juice-praise").forEach(n => n.remove()); const {x, y} = point(at), el = document.createElement("div"); el.className = "nt-juice-praise"; el.setAttribute("aria-hidden", "true"); el.textContent = text; el.style.left = x + "px"; el.style.top = y + "px"; if (opt.hue != null) el.style.setProperty("--h", opt.hue); document.body.append(el); const done = () => el.remove();
    if (reduced()) { el.animate?.([{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .8}, {opacity: 0}], {duration: 900}); setTimeout(done, 900); return; }
    el.animate([{transform: "translate(-50%,-50%) scale(.2) rotate(-12deg)", opacity: 0}, {transform: "translate(-50%,-50%) scale(1.3) rotate(4deg)", opacity: 1, offset: .22}, {transform: "translate(-50%,-50%) scale(1) rotate(-2deg)", opacity: 1, offset: .36}, {transform: "translate(-50%,-80%) scale(1)", opacity: 1, offset: .75}, {transform: "translate(-50%,-120%) scale(.9)", opacity: 0}], {duration: 1150, easing: "ease-out"}).onfinish = done; setTimeout(done, 1500); };

  // Shared styles live in juice.css; pages link it in <head>, and this adds it for any page that forgot.
  if (!document.querySelector('link[href^="/juice"][href$=".css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/juice.css"; (document.head || doc).append(l); }

  // Every tap on a candy button squashes it and clicks.
  document.addEventListener("pointerdown", e => { const b = e.target.closest?.(".nt-candy"); if (b && !b.disabled) { press(b); play("tap"); ring({x: e.clientX, y: e.clientY}, {r: 46, ttl: .4}); sparkle({x: e.clientX, y: e.clientY}, {count: 3, size: 7, over: .15}); } }, {passive: true});

  // Wins and misses any game reports (analytics.js sends "nt:progress" even with analytics off): a fanfare with a big
  // burst, or a soft "oops". A page that stages its own win sets NTJuice.auto = false; one with its own win sounds sets
  // NTJuice.autoSound = false and keeps just the burst.
  const CHEER = ["level_complete", "goal_reached", "career_stage"];
  window.addEventListener("nt:progress", e => { const api = window.NTJuice, k = e.detail?.event; if (!api || api.auto === false) return;
    if (CHEER.includes(k)) setTimeout(() => { if (api.autoSound !== false) play("win"); burst({x: innerWidth / 2, y: innerHeight * .4}, {big: true, count: 16, size: 11}); }, 260);
    else if (k === "level_fail" && api.autoSound !== false) play("miss"); });

  // The shared first-play guide (public/coach.js), fetched only for a player who hasn't seen this game's yet.
  // owns(game) is true while that guide will run, so a game can skip its own older first-time hints.
  const coachKey = g => "nt-coach-" + g;
  window.NTCoach = {owns: g => { try { return !window.NTDemo && (!navigator.webdriver || new URLSearchParams(location.search).has("coach")) && !localStorage.getItem(coachKey(g)); } catch { return false; } },
    run: (g, steps, opt) => window.NTCoach.owns(g) || opt?.replay ? import("/coach.js").then(m => m.run(g, steps, opt)).catch(() => false) : Promise.resolve(false),
    reset: g => { try { localStorage.removeItem(coachKey(g)); } catch {} }};

  // A win that clears this game's stop on the storybook road gets its own celebration (public/stop-cleared.js), a beat
  // after the game's win card appears. Loaded from here, not treats.js, so the modules don't import each other in a loop.
  window.addEventListener("nt:treats", e => { const d = e.detail || {}; if (d.daily || !d.game || window.NTDaily || window.NTPortal || location.pathname.startsWith("/daily")) return; setTimeout(() => import("/stop-cleared.js").then(m => m.check(d.game)).catch(() => {}), 1500); });
  // The home story's feats (public/road.js recordFeat, from chapter 4): once chapter 3 is paid, every win is also offered to the
  // open chapter. road.js is fetched ahead of the first win, so a page that leaves right after one still counts it. A win
  // that moves a stop on brings the same celebration, or a small count. Here for the same reason: no import loop with treats.js.
  // Once the home town's story is done, wins count for the daily favor too (public/favors.js); a win that moves both shows a finished stop first, else the favor.
  let road = null, favors = null; const story = () => { try { return !!JSON.parse(localStorage.getItem("nt-road") || "null")?.paid?.["3"]; } catch { return false; } };
  const fetchRoad = () => import("/road.js").then(async m => { if (m.storyDone()) favors = await import("/favors.js"); return (road = m); }), feat = (m, d) => { const f = favors?.recordFavor(d), r = m.recordFeat(d), s = r?.done ? r : f || r; if (s && !window.NTDaily && !window.NTPortal) setTimeout(() => import("/stop-cleared.js").then(m => s.favor ? m.favor(s) : m.check(d.game) || m.tally(s.id, s.up)).catch(() => {}), 1500); };
  if (location.pathname !== "/" && story()) fetchRoad().catch(() => {});
  window.addEventListener("nt:progress", e => { const d = e.detail || {}; if (!["level_complete", "daily_pack"].includes(d.event) || !story()) return; if (road) feat(road, d); else fetchRoad().then(m => feat(m, d)).catch(() => {}); });

  // The scroll hint (public/scroll-hint.js): a small "More" pill where a page or panel hides more below the fold. Fetched after load.
  const hintLoad = () => setTimeout(() => import("/scroll-hint.js").catch(() => {}), 600);
  if (document.readyState === "complete") hintLoad(); else addEventListener("load", hintLoad, {once: true});

  window.NTJuice = {burst, fly, press, hop, shake, popIn, countUp, praise, play, sparkle, ring, glint, glow, spotlight, soothe, sound: {on: soundOn, set: setSound}, mixer, reduced, auto: true, autoSound: true};
})();
