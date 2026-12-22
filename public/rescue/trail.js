// The cleared trail: when camp and home join up, a glossy painted road pours along the route from camp to home behind a
// ball of light. Paw prints stamp down on it, sparks in the world's own style fly off (fireflies, bubbles, leaves or
// stars), and once it lands the whole road swells and light runs along it until fade(). It is one canvas laid inside the
// board, over the tiles but under the critters, the camp and the home tile. Plain script: window.RescueTrail.
(root => {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
  // Each world's road: dark rim, side, face and lit middle, the paw prints, the glow (r,g,b), and what flies off it.
  const WORLDS = {
    moon: {rim: "#35186f", side: "#d97a00", face: "#ffbe1a", core: "#fff0a3", paw: "#8d4a00", glow: "255,190,50", bit: "firefly"},
    reef: {rim: "#062f57", side: "#0a7fc4", face: "#22c3ee", core: "#c6fbff", paw: "#075a8c", glow: "70,220,255", bit: "bubble"},
    autumn: {rim: "#541c06", side: "#cf3f0c", face: "#ff8420", core: "#ffdf85", paw: "#7c2a06", glow: "255,140,40", bit: "leaf"},
    cloud: {rim: "#3b2790", bands: ["#ff5f7e", "#ffa53a", "#ffe14d", "#5fdc86", "#4db8ff"], paw: "#3b2790", glow: "255,170,235", bit: "star"}
  };
  let now = null; // the road on screen, or null

  // Turns tile centres into an evenly sampled line with rounded corners: points with x, y, direction a and distance s.
  function trace(pts, tile) {
    const raw = [pts[0]], step = tile / 14;
    const line = to => { const from = raw[raw.length - 1], n = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / step)); for (let i = 1; i <= n; i++) raw.push({x: from.x + (to.x - from.x) * i / n, y: from.y + (to.y - from.y) * i / n}); };
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], toward = q => { const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, r = Math.min(tile * .42, d / 2); return {x: p.x + (q.x - p.x) / d * r, y: p.y + (q.y - p.y) / d * r}; }, a = toward(pts[i - 1]), b = toward(pts[i + 1]);
      line(a); for (let k = 1; k <= 10; k++) { const t = k / 10, u = 1 - t; raw.push({x: u * u * a.x + 2 * u * t * p.x + t * t * b.x, y: u * u * a.y + 2 * u * t * p.y + t * t * b.y}); }
    }
    if (pts.length > 1) line(pts[pts.length - 1]);
    let s = 0; return raw.map((p, i) => { const q = raw[i - 1] || p, r = raw[i + 1] || p; s += Math.hypot(p.x - q.x, p.y - q.y); return {x: p.x, y: p.y, s, a: Math.atan2(r.y - q.y, r.x - q.x)}; });
  }
  // The point at distance s along the road.
  function at(road, s) { const L = road.line; let i = L.findIndex(p => p.s >= s); if (i < 0) i = L.length - 1; const b = L[i], a = L[i - 1] || b, k = b.s > a.s ? clamp((s - a.s) / (b.s - a.s)) : 1; return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: b.a, s}; }
  // Traces the stretch from s0 to s1, shifted sideways by `off`, ready to stroke.
  function stretch(c, road, s0, s1, off = 0) { c.beginPath(); for (const p of [at(road, s0), ...road.line.filter(p => p.s > s0 && p.s < s1), at(road, s1)]) c.lineTo(p.x - Math.sin(p.a) * off, p.y + Math.cos(p.a) * off); }

  // The road surface up to distance s: shadow and glow on the ground, dark rim, rounded glossy body, highlight.
  function surface(c, road, s, w) {
    const k = road.look, lay = (color, width, dx = 0, dy = 0) => { c.save(); c.translate(dx, dy); c.strokeStyle = color; c.lineWidth = width; c.stroke(); c.restore(); };
    stretch(c, road, 0, s);
    lay(`rgba(${k.glow},.2)`, w * 1.95); lay(`rgba(${k.glow},.32)`, w * 1.6); lay("rgba(8,4,28,.5)", w * 1.2, 0, w * .17); lay(k.rim, w * 1.22);
    if (k.bands) { const n = k.bands.length, b = w / n; k.bands.forEach((color, i) => { stretch(c, road, 0, s, (i - (n - 1) / 2) * b); lay(color, b + 1); }); stretch(c, road, 0, s); lay("rgba(255,255,255,.22)", w * .34, -w * .08, -w * .1); }
    else { lay(k.side, w); lay(k.face, w * .84, 0, -w * .05); lay(k.core, w * .4, -w * .03, -w * .09); }
    lay("rgba(255,255,255,.8)", w * .075, -w * .24, -w * .25);
  }
  // One paw print, pads pointing the way home.
  function paw(c, x, y, a, r, color) { c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.scale(r, r); c.fillStyle = color; c.beginPath(); c.ellipse(0, .38, .62, .5, 0, 0, TAU); for (const [px, py, t] of [[-.78, -.22, -.4], [-.29, -.68, -.12], [.29, -.68, .12], [.78, -.22, .4]]) { c.moveTo(px + .25, py); c.ellipse(px, py, .25, .34, t, 0, TAU); } c.fill(); c.restore(); }
  // One flying bit in the world's style.
  function bit(c, p, look) {
    const a = clamp(p.life / (p.ttl * .5)), r = p.r; c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot);
    if (look.bit === "bubble") { c.fillStyle = "rgba(150,235,255,.35)"; c.strokeStyle = "#f2feff"; c.lineWidth = Math.max(1, r * .2); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-r * .35, -r * .35, r * .24, 0, TAU); c.fill(); }
    else if (look.bit === "leaf") { c.scale(1, .35 + .65 * Math.abs(Math.cos(p.rot * 1.7))); c.fillStyle = p.tint; c.strokeStyle = "#6b2405"; c.lineWidth = Math.max(.8, r * .14); c.beginPath(); c.moveTo(-r * 1.3, 0); c.quadraticCurveTo(0, -r * 1.15, r * 1.3, 0); c.quadraticCurveTo(0, r * 1.15, -r * 1.3, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-r * 1.3, 0); c.lineTo(r * .8, 0); c.stroke(); }
    else if (look.bit === "star") { c.fillStyle = p.tint; c.strokeStyle = "#fff"; c.lineWidth = Math.max(1, r * .2); c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, d = i % 2 ? r * .5 : r * 1.1; c.lineTo(Math.sin(q) * d, -Math.cos(q) * d); } c.closePath(); c.stroke(); c.fill(); }
    else { const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.2); g.addColorStop(0, "#fffef0"); g.addColorStop(.28, "#ffe873"); g.addColorStop(.5, "rgba(255,190,40,.45)"); g.addColorStop(1, "rgba(255,170,20,0)"); c.fillStyle = g; c.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4); }
    c.restore();
  }
  // Throws n bits off the road at p.
  function shed(road, p, n, power = 1) { const T = road.tile, tints = road.look.bands || ["#ff9b2e", "#e8501a", "#ffc941", "#c93a14"]; for (let i = 0; i < n && road.bits.length < 130; i++) { const a = rnd(0, TAU), v = T * rnd(.5, 2.1) * power, ttl = rnd(.55, 1.1); road.bits.push({x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - T * .5, r: T * rnd(.055, .12), rot: a, spin: rnd(-6, 6), ttl, life: ttl, tint: tints[Math.random() * tints.length | 0]}); } }

  // Draws one frame: road, paw prints, running light, the ball of light, then the flying bits.
  function draw(road, t, dt) {
    const {c, tile: T, look, len, calm} = road, run = calm ? 1 : clamp((t - road.lead) / road.run), s = len * (run * .45 + (run * run * (3 - 2 * run)) * .55), since = t - road.lead - road.run;
    c.setTransform(road.dpr, 0, 0, road.dpr, 0, 0); c.clearRect(0, 0, road.w, road.h); c.lineCap = c.lineJoin = "round";
    if (!calm && t < road.lead) return;
    while (road.step < road.stops.length && s >= road.stops[road.step] - .5) { const i = road.step++; if (!calm) { shed(road, at(road, road.stops[i]), 7); road.onStep?.(road.route[i], i, road.route.length); } }
    if (run >= 1 && !road.home) { road.home = true; if (!calm) for (const d of road.stops) shed(road, at(road, d), 5, 1.2); road.onHome?.(); }
    const swell = calm || since < 0 ? 0 : Math.sin(clamp(since / 420) * Math.PI) * .3 - Math.sin(clamp((since - 420) / 240) * Math.PI) * .07, w = T * .58 * (1 + swell);
    surface(c, road, Math.max(s, .01), w);
    for (let d = T * .72, side = 1; d < len - T * .5; d += T * .44, side = -side) { if (d > s) break; const age = calm ? 1 : (road.stamped[side * d] = (road.stamped[side * d] || 0) + dt) / .26, pop = age >= 1 ? 1 : .3 + 1.25 * Math.sin(age * Math.PI * .72), p = at(road, d); paw(c, p.x - Math.sin(p.a) * side * w * .19, p.y + Math.cos(p.a) * side * w * .19, p.a, T * .115 * pop, look.paw); }
    if (!calm) {
      const shine = (head, tail, alpha) => { for (let i = 1; i <= 4; i++) { stretch(c, road, clamp(head - tail * i / 4, 0, len), clamp(head, 0, len)); c.strokeStyle = `rgba(255,255,255,${alpha})`; c.lineWidth = w * (1.02 - i * .15); c.stroke(); } };
      if (run < 1) shine(s, T * 1.5, .3);
      else { if (since < 380) { stretch(c, road, 0, len); c.strokeStyle = `rgba(255,255,255,${.85 * (1 - since / 380)})`; c.lineWidth = w; c.stroke(); }
        const lap = (since - 250) / 850; if (lap > 0) shine((lap % 1) * (len + T * 1.2), T * 1.1, .2); if (!road.fadeAt && Math.random() < dt * 26) shed(road, at(road, Math.random() * len), 1, .55); }
      if (run < 1 || since < 160) { const p = at(road, s), k = run < 1 ? 1 : 1 - since / 160, R = T * (.95 + .1 * Math.sin(t / 45)) * k, g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); g.addColorStop(0, "#fff"); g.addColorStop(.26, "#fffdf0"); g.addColorStop(.45, `rgba(${look.glow},.75)`); g.addColorStop(1, `rgba(${look.glow},0)`); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, Math.max(0, R), 0, TAU); c.fill();
        c.save(); c.translate(p.x, p.y); c.rotate(t / 260); c.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(0, -R * .95); c.lineTo(R * .1, 0); c.lineTo(-R * .1, 0); c.fill(); } c.restore(); if (run < 1 && Math.random() < dt * 60) shed(road, p, 1, .7); }
    }
    road.bits = road.bits.filter(p => (p.life -= dt) > 0); for (const p of road.bits) { p.vx *= 1 - 1.8 * dt; p.vy += T * (look.bit === "leaf" ? 2 : look.bit === "star" ? 2.4 : -.9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; bit(c, p, look); }
  }
  // Runs a frame and, while fading, dims the canvas until it is gone.
  function tick(time) { const road = now; if (!road) return; road.t0 ??= time; const t = time - road.t0, dt = Math.min(.05, (t - (road.last ?? t)) / 1000); road.last = t; draw(road, t, dt); if (now !== road) return;
    if (road.fadeAt) { const left = 1 - (time - road.fadeAt) / road.fadeMs; if (left <= 0) return stop(); road.canvas.style.opacity = left; }
    road.raf = requestAnimationFrame(tick); }

  // Lays the road over `route` (tile indexes, camp first). It waits `lead` ms, takes `run` ms to reach home, and stays
  // until fade() or stop(). onStep(tile, step, count) runs as it reaches each tile, onHome() as it lands. `calm`
  // (reduced motion) shows the finished road, still, at once.
  function play({board, route, world, lead = 0, run = 1200, calm = false, onStep, onHome}) {
    stop(); if (route.length < 2) { onHome?.(); return; }
    const box = board.getBoundingClientRect(), pts = route.map(i => { const r = board.children[i].getBoundingClientRect(); return {x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top}; }), tile = board.children[route[0]].offsetWidth, canvas = document.createElement("canvas"), dpr = Math.min(2, root.devicePixelRatio || 1);
    canvas.className = "trail-road"; canvas.setAttribute("aria-hidden", "true"); canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
    const line = trace(pts, tile), stops = pts.map(p => line.reduce((best, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best).s);
    now = {board, route, canvas, c: canvas.getContext("2d"), dpr, w: box.width, h: box.height, tile, line, len: line[line.length - 1].s, stops, look: WORLDS[world] || WORLDS.moon, lead, run, calm, onStep, onHome, step: 0, home: false, bits: [], stamped: {}};
    attach(); now.raf = requestAnimationFrame(tick);
  }
  // Puts the road back after the board redraws its tiles.
  function attach() { if (!now) return; now.board.append(now.canvas); for (const i of now.route) now.board.children[i]?.classList.add("on-route"); }
  // Fades the road out over `ms`, so the clues under it can be read again.
  function fade(ms = 500) { if (now && !now.fadeAt) { now.fadeAt = performance.now(); now.fadeMs = ms; } }
  // Takes the road away at once.
  function stop() { if (!now) return; cancelAnimationFrame(now.raf); now.canvas.remove(); for (const i of now.route) now.board.children[i]?.classList.remove("on-route"); now = null; }
  root.RescueTrail = {play, attach, fade, stop};
})(window);
