// Juice: the shared feel kit (new-look roadmap, phase 1). Squash-and-bounce taps, glossy star and sparkle bursts,
// Treats that fly into the wallet, pop-in praise, a rolling counter and soft synthesized sounds, so every page answers
// a tap the same way. One fixed canvas draws the particles and sleeps when nothing moves. Reduced motion swaps big motion
// for short fades; the sound switch (localStorage "nt-sound" = "off") mutes everything. Plain script: window.NTJuice.
(() => {
  if (window.NTJuice) return;
  const doc = document.documentElement, TAU = Math.PI * 2;
  // Reduced motion: the portfolio setting first, then a game's own class, then the device.
  const reduced = () => doc.dataset.portfolioMotion === "reduce" || doc.classList.contains("pref-reduced-motion") || (doc.dataset.portfolioMotion !== "full" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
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
    whoosh: () => tone("sawtooth", 180, 900, .18, .05)
  };
  const play = (name, n) => { if (!soundOn()) return; try { SOUNDS[name]?.(n); } catch {} };

  // ---- Particles: one fixed canvas over the page. ----
  let cv = null, cx = null, parts = [], raf = 0, last = 0;
  const canvas = () => { if (!cv) { cv = document.createElement("canvas"); cv.className = "nt-juice-canvas"; cv.setAttribute("aria-hidden", "true"); Object.assign(cv.style, {position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "2147483000"}); document.body.append(cv); cx = cv.getContext("2d"); } const d = Math.min(3, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx.setTransform(d, 0, 0, d, 0, 0); return cx; };
  // A glossy cartoon star: a warm gradient body, a dark outline and a white shine.
  const star = (c, r, hue) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .48 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); const g = c.createRadialGradient(-r * .25, -r * .35, r * .1, 0, 0, r * 1.1); g.addColorStop(0, `hsl(${hue} 100% 86%)`); g.addColorStop(.55, `hsl(${hue} 98% 58%)`); g.addColorStop(1, `hsl(${hue - 14} 92% 42%)`); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.2, r * .16); c.lineJoin = "round"; c.strokeStyle = `hsl(${hue - 20} 80% 24% / .9)`; c.stroke(); c.beginPath(); c.ellipse(-r * .22, -r * .38, r * .2, r * .1, -.5, 0, TAU); c.fillStyle = "#fffd"; c.fill(); };
  // A glossy dog-treat bone, the Treats icon in flight.
  const bone = (c, r) => { c.beginPath(); const w = r * .95, k = r * .36; for (const [x, y] of [[-w, -k], [-w, k], [w, -k], [w, k]]) { c.moveTo(x + k, y); c.arc(x, y, k, 0, TAU); } c.rect(-w, -k * .75, w * 2, k * 1.5); const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, "#fff1cf"); g.addColorStop(.5, "#f2c27a"); g.addColorStop(1, "#c98a3c"); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.2, r * .13); c.strokeStyle = "#6b3f12dd"; c.stroke(); c.beginPath(); c.ellipse(-r * .2, -k * .55, r * .45, k * .22, 0, 0, TAU); c.fillStyle = "#fffc"; c.fill(); };
  const draw = p => { const c = cx, a = Math.max(0, Math.min(1, p.life / p.fade)); c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.s, p.s);
    if (p.kind === "star") star(c, p.r, p.hue); else if (p.kind === "bone") bone(c, p.r);
    else if (p.kind === "confetti") { c.fillStyle = p.color; c.beginPath(); c.roundRect(-p.r, -p.r * .45, p.r * 2, p.r * .9 * Math.abs(Math.cos(p.flip)), p.r * .3); c.fill(); }
    else { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(0, 0, 0, 0, 0, p.r); g.addColorStop(0, "#fffbe8"); g.addColorStop(.35, p.color); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); }
    c.restore(); };
  // Steps every particle (physics or a flight path), draws it, and stops the loop once all are gone.
  const tick = now => { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const c = canvas(); c.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => { if (p.delay > 0) { p.delay -= dt; return true; } p.age += dt;
      if (p.path) { const k = Math.min(1, p.age / p.dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, to = point(p.path.to); const u = 1 - e; p.x = u * u * p.path.x0 + 2 * u * e * p.path.cx + e * e * to.x; p.y = u * u * p.path.y0 + 2 * u * e * p.path.cy + e * e * to.y; p.s = 1 + Math.sin(k * Math.PI) * .45 - k * .35; p.rot = Math.sin(k * 9) * .25; p.life = 1; if (k >= 1) { p.done?.(); return false; } }
      else { p.vy += p.g * dt; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; p.flip += dt * 9; p.life -= dt; p.s = p.age < .12 ? .4 + p.age / .12 * .6 : p.s; if (p.life <= 0) return false; }
      draw(p); return true; });
    if (parts.length) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; c.clearRect(0, 0, innerWidth, innerHeight); } };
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
      add({kind, x: x0, y: y0, r: kind === "bone" ? 13 : 12, s: 1, delay: i * .07, dur: .62 + Math.random() * .16, path: {x0, y0, cx: cxp, cy: cyp, to}, done: () => { opt.onEach?.(i); if (to.getBoundingClientRect) hop(to); play("coin", i); if (i === n - 1) { burst(to, {count: 6, power: 160, size: 6}); opt.onDone?.(); } }}); }
    run(); };

  // ---- Element motion (Web Animations, so no CSS is needed in each game). ----
  const anim = (el, frames, ms, easing = "cubic-bezier(.2,1.4,.4,1)") => { if (!el?.animate || reduced()) return null; try { return el.animate(frames, {duration: ms, easing}); } catch { return null; } };
  // Squash on press, then spring back a little past full size.
  const press = el => anim(el, [{transform: "scale(1)"}, {transform: "scale(.9,.86)", offset: .25}, {transform: "scale(1.06,1.08)", offset: .6}, {transform: "scale(1)"}], 340, "ease-out");
  const hop = el => anim(el, [{transform: "translateY(0) scale(1)"}, {transform: "translateY(-5px) scale(1.14)", offset: .4}, {transform: "translateY(0) scale(1)"}], 320);
  const shake = (el, px = 7) => anim(el, [0, -px, px, -px * .6, px * .4, 0].map(x => ({transform: `translateX(${x}px)`})), 300, "ease-out");
  // Pops an element into view with an overshoot (win stars, badges, new buttons).
  const popIn = (el, delay = 0) => { if (!el?.animate || reduced()) return; el.animate([{transform: "scale(.2) rotate(-25deg)", opacity: 0}, {transform: "scale(1.35) rotate(8deg)", opacity: 1, offset: .55}, {transform: "scale(.92) rotate(-2deg)", offset: .8}, {transform: "scale(1) rotate(0)", opacity: 1}], {duration: 560, delay, easing: "ease-out", fill: "backwards"}); };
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
  document.addEventListener("pointerdown", e => { const b = e.target.closest?.(".nt-candy"); if (b && !b.disabled) { press(b); play("tap"); } }, {passive: true});

  // Wins and misses any game reports (analytics.js sends "nt:progress" even with analytics off): a fanfare with a big
  // burst, or a soft "oops". A page that stages its own win sets NTJuice.auto = false; one with its own win sounds sets
  // NTJuice.autoSound = false and keeps just the burst.
  const CHEER = ["level_complete", "goal_reached", "career_stage"];
  window.addEventListener("nt:progress", e => { const api = window.NTJuice, k = e.detail?.event; if (!api || api.auto === false) return;
    if (CHEER.includes(k)) setTimeout(() => { if (api.autoSound !== false) play("win"); burst({x: innerWidth / 2, y: innerHeight * .4}, {big: true, count: 16, size: 11}); }, 260);
    else if (k === "level_fail" && api.autoSound !== false) play("miss"); });

  window.NTJuice = {burst, fly, press, hop, shake, popIn, countUp, praise, play, sound: {on: soundOn, set: setSound}, reduced, auto: true, autoSound: true};
})();
