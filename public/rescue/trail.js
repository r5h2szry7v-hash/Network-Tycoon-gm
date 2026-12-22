// The cleared trail: when camp and home join up, paw prints walk the route from camp to home, left and right, each one
// pressed down with a puff in the world's own style (fireflies, bubbles, leaves or stars). On a win the three critters
// hop back to camp first, then waddle home in single file, leaving the prints, and slip in at the home tile. It is one
// canvas laid inside the board, over the tiles but under the camp and the home tile. Plain script: window.RescueTrail.
(root => {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const STRIDE = .52, GATHER = 620; // tiles between prints; ms for the critters to hop back to camp
  // Each world's print colors (taken in turn), and what puffs up as a print lands.
  const WORLDS = {
    moon: {faces: ["#7c4dea"], bit: "firefly"},
    reef: {faces: ["#0d8fd0"], bit: "bubble"},
    autumn: {faces: ["#e2570f"], bit: "leaf"},
    cloud: {faces: ["#f2557f", "#f58a1f", "#2fae66", "#2f8fe8", "#8a5cf0"], bit: "star"},
    snow: {faces: ["#2f86e0"], bit: "bubble"},
    cave: {faces: ["#a03ae0", "#e0409a"], bit: "star"},
    dune: {faces: ["#d9790f"], bit: "firefly"},
    star: {faces: ["#4b5bf0", "#c04be0"], bit: "star"}
  };
  let now = null; // the trail on screen, or null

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
  // The point at distance s along the trail.
  function at(trail, s) { const L = trail.line; let i = L.findIndex(p => p.s >= s); if (i < 0) i = L.length - 1; const b = L[i], a = L[i - 1] || b, k = b.s > a.s ? clamp((s - a.s) / (b.s - a.s)) : 1; return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: b.a, s}; }
  // One flying bit in the world's style.
  function bit(c, p, look) {
    const a = clamp(p.life / (p.ttl * .5)), r = p.r; c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot);
    if (look.bit === "bubble") { c.fillStyle = "rgba(150,235,255,.35)"; c.strokeStyle = "#f2feff"; c.lineWidth = Math.max(1, r * .2); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-r * .35, -r * .35, r * .24, 0, TAU); c.fill(); }
    else if (look.bit === "leaf") { c.scale(1, .35 + .65 * Math.abs(Math.cos(p.rot * 1.7))); c.fillStyle = p.tint; c.strokeStyle = "#6b2405"; c.lineWidth = Math.max(.8, r * .14); c.beginPath(); c.moveTo(-r * 1.3, 0); c.quadraticCurveTo(0, -r * 1.15, r * 1.3, 0); c.quadraticCurveTo(0, r * 1.15, -r * 1.3, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-r * 1.3, 0); c.lineTo(r * .8, 0); c.stroke(); }
    else if (look.bit === "star") { c.fillStyle = p.tint; c.strokeStyle = "#fff"; c.lineWidth = Math.max(1, r * .2); c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, d = i % 2 ? r * .5 : r * 1.1; c.lineTo(Math.sin(q) * d, -Math.cos(q) * d); } c.closePath(); c.stroke(); c.fill(); }
    else { const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.2); g.addColorStop(0, "#fffef0"); g.addColorStop(.28, "#ffe873"); g.addColorStop(.5, "rgba(255,190,40,.45)"); g.addColorStop(1, "rgba(255,170,20,0)"); c.fillStyle = g; c.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4); }
    c.restore();
  }
  // Throws n bits off the trail at p.
  function shed(trail, p, n, power = 1) { const T = trail.tile, tints = trail.look.bit === "star" ? trail.look.faces : ["#ff9b2e", "#e8501a", "#ffc941", "#c93a14"]; for (let i = 0; i < n && trail.bits.length < 130; i++) { const a = rnd(0, TAU), v = T * rnd(.5, 2.1) * power, ttl = rnd(.55, 1.1); trail.bits.push({x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - T * .5, r: T * rnd(.055, .12), rot: a, spin: rnd(-6, 6), ttl, life: ttl, tint: tints[Math.random() * tints.length | 0]}); } }

  // One paw print, painted once at size and reused: a soft shadow, a white edge so it reads on any tile, a dark rim and
  // rounded pads (a three-lobed heel and four toes) lit from the top left.
  function printArt(face, r) {
    const cv = document.createElement("canvas"), size = Math.ceil(r * 3), c = cv.getContext("2d"), dark = n => `color-mix(in srgb, ${face} ${n}%, #1a0b33)`;
    cv.width = cv.height = size; c.translate(size / 2, size / 2 - r * .06); c.scale(r, r); c.lineJoin = "round";
    const heel = new Path2D("M0 -.08C.4 -.08 .46 .24 .62 .42C.84 .7 .58 .92 .32 .82C.14 .75 -.14 .75 -.32 .82C-.58 .92 -.84 .7 -.62 .42C-.46 .24 -.4 -.08 0 -.08Z"), pads = [{path: heel, x: 0, y: .38, w: .66, h: .5, t: 0}];
    for (const [x, y, t] of [[-.86, -.2, -.42], [-.33, -.72, -.12], [.33, -.72, .12], [.86, -.2, .42]]) { const path = new Path2D(); path.ellipse(x, y, .23, .33, t, 0, TAU); pads.push({path, x, y, w: .23, h: .33, t}); }
    const edge = (color, width) => { c.strokeStyle = color; c.lineWidth = width; for (const p of pads) c.stroke(p.path); };
    c.save(); c.shadowColor = "rgba(20,8,40,.5)"; c.shadowBlur = r * .16; c.shadowOffsetY = r * .1; edge("#fff", .27); c.restore(); edge("#fff", .27); edge(dark(48), .13);
    for (const {path, x, y, w, h, t} of pads) { const g = c.createRadialGradient(x - w * .3, y - h * .5, w * .08, x, y, Math.max(w, h) * 1.25); g.addColorStop(0, `color-mix(in srgb, ${face} 50%, #fff)`); g.addColorStop(.4, face); g.addColorStop(1, dark(68)); c.fillStyle = g; c.fill(path); c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(x - w * .26, y - h * .5, w * .28, h * .13, t - .35, 0, TAU); c.fill(); }
    return cv;
  }

  // Draws one critter with its feet at (x, y): a ground shadow, then its painting, squashed and tilted.
  function critter(trail, img, x, y, {lift = 0, tilt = 0, squash = 1, size = 1, alpha = 1}) { const {c, tile: T} = trail, d = T * 1.02 * size, w = img.naturalWidth || 1, h = img.naturalHeight || 1, k = d / Math.max(w, h); if (!img.naturalWidth || alpha <= 0) return; c.save(); c.globalAlpha = alpha; c.fillStyle = `rgba(20,8,40,${.34 * (1 - clamp(lift / T) * .6)})`; c.beginPath(); c.ellipse(x, y, d * .34, d * .1, 0, 0, TAU); c.fill(); c.translate(x, y - lift); c.rotate(tilt); c.scale(2 - squash, squash); c.drawImage(img, -w * k / 2, -h * k + d * .05, w * k, h * k); c.restore(); }

  // Draws one frame at t ms: the prints laid so far, the critters, then the flying bits.
  function draw(trail, t, dt) {
    const {c, tile: T, look, len, plan, calm} = trail, walk = t - plan.lead - plan.gather, s = calm ? len : clamp(walk / plan.run) * len, fade = trail.fadeAt ? clamp((performance.now() - trail.fadeAt) / trail.fadeMs) : 0;
    c.setTransform(trail.dpr, 0, 0, trail.dpr, 0, trail.top * trail.dpr); c.clearRect(0, -trail.top, trail.w, trail.h + trail.top);
    if (!calm && t >= plan.lead && !trail.begun) { trail.begun = true; trail.onGather?.(); }
    while (walk >= 0 && trail.step < trail.stops.length && s >= trail.stops[trail.step] - .5) { const i = trail.step++; if (!calm) trail.onStep?.(trail.route[i], i, trail.route.length); }
    // Prints: each drops in big, presses down and settles; while they wait, a ripple runs through them toward home.
    for (const p of trail.prints) { if (walk < 0 && !calm || p.s > s) break; if (p.age === undefined) { p.age = calm ? 9 : 0; if (!calm) { shed(trail, p, 2, .55); trail.onPrint?.(); } } p.age += dt;
      const k = clamp(p.age / .24), settle = p.age > .24 ? 1 + .1 * Math.exp(-(p.age - .24) * 14) * Math.sin((p.age - .24) * 34) : 1.95 - 1.07 * k * k + .12 * k, lap = calm || t < plan.home + 250 ? 0 : ((t - plan.home - 250) / 900 % 1.3) * len - p.s, swell = lap ? 1 + .22 * Math.exp(-((lap / T) ** 2) * 3) : 1, size = trail.art[p.look].width / trail.dpr * settle * swell;
      c.save(); c.globalAlpha = clamp(k * 2.5) * clamp(1 - (fade * 1.7 - p.s / len * .7)); c.translate(p.x, p.y); c.rotate(p.a + Math.PI / 2); c.drawImage(trail.art[p.look], -size / 2, -size / 2, size, size); c.restore(); }
    // Critters: an arc from each one's own tile back to camp, then a waddle along the trail, in at home.
    if (trail.walkers.length && t >= plan.lead) { const camp = trail.line[0]; let safe = 0;
      const seen = trail.walkers.map((w, i) => { const hop = clamp((t - plan.lead - i * 90) / 430), go = (walk - i * plan.gap) / plan.run;
        if (go <= 0) return {w, x: w.x + (camp.x - w.x) * hop, y: w.y + (camp.y - w.y) * hop + T * .34, lift: Math.sin(hop * Math.PI) * T * .8, tilt: Math.sin(hop * Math.PI) * (camp.x < w.x ? -.25 : .25), size: 1 - hop * .3, alpha: hop >= 1 ? 0 : 1};
        if (go >= 1) { safe++; if (i >= trail.safe) { trail.safe = i + 1; trail.onArrive?.(i, trail.walkers.length); } return null; }
        const d = go * len, p = at(trail, d), beat = d / (T * STRIDE) * Math.PI, up = Math.abs(Math.sin(beat)), near = clamp(d / (T * .5)), left = clamp((len - d) / (T * .6)); return {w, x: p.x, y: p.y + T * .34 * (.4 + .6 * left), lift: up * T * .13, tilt: Math.sin(beat) * .15 + Math.cos(p.a) * .05, squash: .9 + up * .13, size: (.7 + .3 * near) * (.45 + .55 * left), alpha: 1}; });
      for (const q of seen.filter(Boolean).sort((a, b) => a.y - b.y)) critter(trail, q.w.img, q.x, q.y, q);
      if (safe === trail.walkers.length) land(trail); }
    else if (calm || walk >= plan.run) land(trail);
    trail.bits = trail.bits.filter(p => (p.life -= dt) > 0); for (const p of trail.bits) { p.vx *= 1 - 1.8 * dt; p.vy += T * (look.bit === "leaf" ? 2 : look.bit === "star" ? 2.4 : -.9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; bit(c, p, look); }
  }
  // The trail has reached home (and everyone walking it is in): told once.
  function land(trail) { if (trail.home) return; trail.home = true; trail.onHome?.(); }
  // Runs a frame, and takes the trail away once it has faded.
  function tick(time) { const trail = now; if (!trail) return; trail.t0 ??= time; const t = time - trail.t0, dt = Math.min(.05, (t - (trail.last ?? t)) / 1000); trail.last = t; draw(trail, t, dt); if (now !== trail) return; if (trail.fadeAt && performance.now() - trail.fadeAt >= trail.fadeMs) return stop(); trail.raf = requestAnimationFrame(tick); }

  // The timing of a walk over `steps` tiles by `walkers` critters (0: prints alone): `lead` ms of waiting, `gather` for
  // the hop back to camp, `run` from camp to home, `gap` between critters, and `home`, when it is all done.
  function plan({steps, walkers = 0, lead = 0, calm = false}) { if (calm) return {lead: 0, gather: 0, run: 0, gap: 0, home: 0}; const run = clamp(steps * 320, 1000, 2900), gap = run / Math.max(1, steps) * 1.02, gather = walkers ? GATHER : 0; return {lead, gather, run, gap, home: lead + gather + run + Math.max(0, walkers - 1) * gap}; }
  // Walks the trail over `route` (tile indexes, camp first) to a plan(), and leaves the prints until fade() or stop().
  // `walkers` are the tiles whose critters walk home. onGather() as they set off for camp, onPrint() per print,
  // onStep(tile, step, count) per tile reached, onArrive(n, count) per critter home, onHome() at the end. `calm`
  // (reduced motion) shows the finished prints, still, at once.
  function play({board, route, world, plan, walkers = [], calm = false, onGather, onPrint, onStep, onArrive, onHome}) {
    stop(); if (route.length < 2) { onGather?.(); onHome?.(); return; }
    const box = board.getBoundingClientRect(), middle = i => { const r = board.children[i].getBoundingClientRect(); return {x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top}; }, pts = route.map(middle), tile = board.children[route[0]].offsetWidth, canvas = document.createElement("canvas"), dpr = Math.min(3, root.devicePixelRatio || 1), top = Math.round(tile * .8), look = WORLDS[world] || WORLDS.moon;
    // The canvas reaches above the board, so a critter hopping on the top row keeps its head.
    canvas.className = "trail-walk"; canvas.setAttribute("aria-hidden", "true"); canvas.style.top = -top + "px"; canvas.style.height = box.height + top + "px"; canvas.width = Math.round(box.width * dpr); canvas.height = Math.round((box.height + top) * dpr);
    const line = trace(pts, tile), len = line[line.length - 1].s, stops = pts.map(p => line.reduce((best, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best).s), prints = [];
    now = {board, route, canvas, c: canvas.getContext("2d"), dpr, top, w: box.width, h: box.height, tile, line, len, stops, look, plan, calm, prints, onGather, onPrint, onStep, onArrive, onHome, step: 0, safe: 0, home: false, begun: false, bits: [], art: look.faces.map(f => printArt(f, tile * .205 * dpr)), walkers: walkers.map(i => ({...middle(i), img: board.children[i].querySelector(".animal-emoji img")})).filter(w => w.img)};
    for (let d = tile * .62, n = 0; d < len - tile * .62; d += tile * STRIDE, n++) { const p = at(now, d), side = (n % 2 ? 1 : -1) * tile * .2; prints.push({x: p.x - Math.sin(p.a) * side, y: p.y + Math.cos(p.a) * side, a: p.a, s: d, look: n % look.faces.length}); }
    attach(); now.raf = requestAnimationFrame(tick);
  }
  // Puts the trail back after the board redraws its tiles.
  function attach() { if (!now) return; now.board.append(now.canvas); for (const i of now.route) now.board.children[i]?.classList.add("on-route"); }
  // Fades the prints out over `ms`, camp end first, so the clues under them can be read again.
  function fade(ms = 500) { if (now && !now.fadeAt) { now.fadeAt = performance.now(); now.fadeMs = ms; } }
  // Takes the trail away at once.
  function stop() { if (!now) return; cancelAnimationFrame(now.raf); now.canvas.remove(); for (const i of now.route) now.board.children[i]?.classList.remove("on-route"); now = null; }
  root.RescueTrail = {plan, play, attach, fade, stop};
})(window);
