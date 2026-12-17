// Network Tycoon 2 (preview): the page. The rules live in rules.js (window.NT2Rules); this file draws the town as a
// 2.5D diorama on one canvas (perspective board, buildings with side faces toward the vanishing point, day-to-night
// light, additive glows), runs the pick / place / drive / night / morning loop, and adds the juice: poles that spring
// up, chiming homes, rings, sparkles, a camera that follows the truck, banners and the shared NTJuice kit for the
// HUD. Reduced motion keeps every beat but swaps big motion for short fades. Test hooks: window.NT2.
(() => {
  "use strict";
  const R = window.NT2Rules, J = () => window.NTJuice, doc = document.documentElement, $ = id => document.getElementById(id);
  const {COLS, ROWS} = R, SAVE_KEY = "networkTycoon2", TAU = Math.PI * 2;
  const reduced = () => doc.classList.contains("pref-reduced-motion") || doc.dataset.portfolioMotion === "reduce";
  const track = (e, p) => { try { window.ntTrack?.(e, p); } catch {} };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const backOut = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 260) : ms));
  // A tween on the next animation frames; resolves when done. Reduced motion shortens it.
  const tween = (ms, f, ease = easeInOut) => new Promise(res => { ms = reduced() ? Math.min(ms, 250) : ms; const t0 = performance.now(); const step = now => { const p = clamp((now - t0) / ms); f(ease(p)); if (p < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });

  // ---------------------------------------------------------------- save
  // The save: towns unlocked, best stars per town, how many endless towns played, and the town in progress.
  function load() { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); if (v && v.v === 1) return Object.assign({unlocked: 1, best: {}, endless: 0, run: null, tips: {}}, v); } catch {} return {v: 1, unlocked: 1, best: {}, endless: 0, run: null, tips: {}}; }
  let save = load(), s = null;
  const persist = () => { try { save.run = s; localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

  // ---------------------------------------------------------------- colour
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const css = (c, a = 1) => a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  const GREY = hex("#cdc7bb"), WARM = hex("#ffe08a"), TEAL = hex("#22cbb6"), GOLD = hex("#ffc94a"), PURPLE = hex("#9a6ae0");
  const WALLS = ["#fff2dc", "#fde0c8", "#e2f0e2", "#ebe3f5", "#fff1b8", "#dcebf5", "#f9d6d0"].map(hex), ROOFS = ["#d8694a", "#c45b44", "#5f7ea8", "#4f9a86", "#b8674a"].map(hex), AWN = ["#e2574c", "#3d8f9f", "#e0a63c", "#7d6bc4"].map(hex);
  // The sky through a day: [time, sky top, horizon, how dark the world is]. 1 is night; 1.15 dawn; 1.3 wraps to 0.
  const SKY = [[0, "#2e82e4", "#b0dcf8", 0], [.55, "#3c80d6", "#cadcec", 0], [.75, "#42428e", "#ff8e5e", .18], [.9, "#1e1e52", "#724872", .6], [1, "#080c22", "#1a2046", .86], [1.15, "#3e62ac", "#fcaa7a", .3], [1.3, "#2e82e4", "#b0dcf8", 0]].map(([t, a, b, n]) => [t, hex(a), hex(b), n]);
  let tod = 0; // time of day
  function sky() { const t = clamp(tod, 0, 1.3); let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < t) i++; const a = SKY[i], b = SKY[i + 1], p = (t - a[0]) / (b[0] - a[0] || 1); return {top: mix(a[1], b[1], p), hor: mix(a[2], b[2], p), night: lerp(a[3], b[3], p)}; }

  // ---------------------------------------------------------------- layout and projection
  const canvas = $("scene"), ctx = canvas.getContext("2d");
  let W = 390, H = 440, dpr = 1;
  const L = {};
  // Fits the board to the stage: perspective rows (far rows narrower), near tiles about two thirds as tall as wide.
  function layout() {
    const r = canvas.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(200, r.height); dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const ZN = 1, ZF = 1.42, dz = (ZF - ZN) / ROWS;
    // Tiles tilt toward the viewer as far as the stage's height allows (two thirds to nine tenths as tall as wide).
    const per = (1 - 1 / ZF) / (1 - 1 / (1 + dz)), fit = (U, a) => { const G = a * U / (1 - 1 / (1 + dz)); return {G, boardH: G * (1 - 1 / ZF), front: .4 * U, top: 1.05 * U}; };
    let U = (W - 12) / COLS; const a = clamp((H * .94 - 1.45 * U - 8) / (U * per), .62, .9); let f = fit(U, a); const need = f.top + f.boardH + f.front + 8; if (need > H) { U *= H / need; f = fit(U, a); }
    const spare = H - (f.top + f.boardH + f.front + 8), bottomY = H - 4 - f.front - spare * .4;
    Object.assign(L, {ZN, ZF, dz, U, G: f.G, hz: bottomY - f.G, cx: W / 2, bottomY, topY: bottomY - f.boardH, front: f.front});
    if (!cam.set) { cam.fx = cam.tx = W / 2; cam.fy = cam.ty = H / 2; }
  }
  const zOf = Zr => L.ZN + (ROWS - Zr) * L.dz;
  // World (X across from the middle, Zr rows from the far edge, Y up, all in tiles) to screen [x, y, pixels per tile].
  const P = (X, Zr, Y = 0) => { const z = zOf(Zr), k = L.U / z; return [L.cx + X * k, L.hz + L.G / z - Y * k, k]; };
  const X0 = c => c - COLS / 2, TX = c => c - COLS / 2 + .5;
  const cam = {fx: 195, fy: 220, s: 1, tx: 195, ty: 220, ts: 1, kick: 0, set: false};
  const unCam = (x, y) => [(x - W / 2) / cam.s + cam.fx, (y - H / 2) / cam.s + cam.fy];
  const toClient = (x, y) => { const r = canvas.getBoundingClientRect(); return {x: r.left + (x - cam.fx) * cam.s + W / 2, y: r.top + (y - cam.fy) * cam.s + H / 2}; };
  // The tile under a point on the canvas (CSS px), or -1.
  function tileAt(sx, sy) { const [x, y] = unCam(sx, sy); if (y <= L.hz + 1) return -1; const z = L.G / (y - L.hz), Zr = ROWS - (z - L.ZN) / L.dz, X = (x - L.cx) * z / L.U, c = Math.floor(X + COLS / 2), r = Math.floor(Zr); return c >= 0 && r >= 0 && c < COLS && r < ROWS ? R.idx(c, r) : -1; }

  // ---------------------------------------------------------------- derived state
  // Sets and distances the drawing needs, rebuilt after every change to the town.
  let D = {};
  function refresh() {
    const net = new Set(s.net), dist = R.lineDistance(s);
    D = {net, all: new Set([s.depot, ...s.net]), rnet: new Set(s.rivalNet), owned: new Set(s.owned), claimed: new Set(s.claimed), towers: new Set(s.towers), boosts: new Set(s.boosts),
      street: new Set(s.street || []), dist, slow: new Set(R.slowHomes(s)), wave: R.waveOn(s), score: R.score(s), total: R.totalHomes(s)};
    hud();
  }
  const anim = {poles: new Map(), homes: new Map(), claims: new Map(), rpoles: new Map(), hop: new Map()};
  const now = () => performance.now() / 1000;
  // Every building's look, picked from its tile so it never changes.
  const look = i => { const h = (i * 2654435761) >>> 0; return {wall: WALLS[h % WALLS.length], roof: ROOFS[(h >>> 5) % ROOFS.length], awn: AWN[(h >>> 9) % AWN.length], tall: .46 + ((h >>> 13) % 5) * .025, chim: (h >>> 17) % 3 === 0}; };

  // ---------------------------------------------------------------- drawing helpers
  const path = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
  const fill = (pts, f) => { path(pts); ctx.fillStyle = f; ctx.fill(); };
  const vgrad = (y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  // A quad on the ground: tile-space corners.
  const gq = (x0, z0, x1, z1, y = 0) => [P(x0, z0, y), P(x1, z0, y), P(x1, z1, y), P(x0, z1, y)];
  const ell = (x, y, rx, ry, f) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); ctx.fillStyle = f; ctx.fill(); };
  // A circle lying on the ground, drawn through the perspective (for rings and tower range).
  function groundRing(X, Zr, r, stroke, width) { ctx.beginPath(); for (let k = 0; k <= 28; k++) { const a = k / 28 * TAU, [x, y] = P(X + Math.cos(a) * r, Zr + Math.sin(a) * r * .98); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  const glows = [];
  // Queues an additive glow for the light pass.
  const glow = (x, y, r, c, a) => { if (a > .01 && r > .5) glows.push([x, y, r, c, a]); };

  // ---------------------------------------------------------------- scene: sky, far hills, the board
  const STARS = Array.from({length: 46}, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 1000) / 1000 * .5, ((i * 31) % 10) / 10]);
  const CLOUDS = [[.1, .12, 1], [.55, .07, .8], [.85, .17, 1.2]];
  function drawSky(sk, t) {
    const horizon = L.topY - L.U * .35;
    ctx.fillStyle = vgrad(0, horizon, css(sk.top), css(sk.hor)); ctx.fillRect(-W, -H, W * 3, horizon + H);
    if (sk.night > .2) for (const [x, y, p] of STARS) { const a = (sk.night - .2) * (.55 + .45 * Math.sin(t * 2 + p * 9)); ell(x * W, y * horizon, 1.1, 1.1, `rgba(255,255,240,${a})`); }
    // Sun or moon, travelling with the time of day.
    const day = clamp(tod <= 1 ? tod : (tod - 1.3)), sx = lerp(W * .82, W * .12, day), sy = horizon * (.25 + .55 * Math.sin(day * Math.PI * .5 + .2) * (day > .7 ? 1.2 : .8));
    if (sk.night < .7) { glow(sx, sy, L.U * 1.6, [255, 210, 120], .35 * (1 - sk.night)); ell(sx, sy, L.U * .32, L.U * .32, vgrad(sy - L.U * .3, sy + L.U * .3, "#fff7c2", day > .65 ? "#ff9a4a" : "#ffd35a")); }
    else { const mx = W * .78, my = horizon * .28; glow(mx, my, L.U * 1.2, [200, 215, 255], .25 * sk.night); ell(mx, my, L.U * .26, L.U * .26, "#eef1ff"); ell(mx + L.U * .1, my - L.U * .05, L.U * .22, L.U * .22, css(sk.top)); }
    // Soft clouds drifting.
    for (const [x0, y0, sc] of CLOUDS) { const x = ((x0 * W + t * 6 * sc) % (W + 160)) - 80, y = y0 * horizon + 10, k = L.U * .5 * sc, c = css(mix([255, 255, 255], sk.hor, .25 + sk.night * .5), .85 - sk.night * .4);
      ell(x, y, k * 1.1, k * .42, c); ell(x + k * .7, y - k * .2, k * .8, k * .48, c); ell(x - k * .7, y + k * .02, k * .7, k * .32, c); }
    // Two hazy hill ranges, then the meadow the board sits on.
    const haze = mix(sk.hor, sk.top, .12);
    for (const [k, amp, col, off] of [[.9, .5, mix(hex("#7fae8a"), haze, .55), 0], [1.4, .35, mix(hex("#6aa86a"), haze, .3), 2]]) {
      ctx.beginPath(); ctx.moveTo(-10, horizon + 6); for (let x = -10; x <= W + 10; x += 8) ctx.lineTo(x, horizon - L.U * amp * (.55 + .45 * Math.sin(x / W * 6 * k + off) * Math.sin(x / W * 2.3 + off))); ctx.lineTo(W + 10, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.fillStyle = css(col); ctx.fill(); }
    ctx.fillStyle = vgrad(horizon, H, css(mix(hex("#86bd62"), haze, .25)), css(hex("#5f9a48"))); ctx.fillRect(-W, horizon, W * 3, H * 2);
  }
  // The board: a raised slab of town with an earthy front edge and a soft shadow.
  function drawSlab() {
    const a = P(-COLS / 2, ROWS), b = P(COLS / 2, ROWS), fr = L.front;
    ell((a[0] + b[0]) / 2, a[1] + fr * 1.05, (b[0] - a[0]) * .56, fr * .55, "rgba(30,40,20,.28)");
    fill([a, b, [b[0], b[1] + fr], [a[0], a[1] + fr]], vgrad(a[1], a[1] + fr, "#a8774c", "#6a4428"));
    ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.fillRect(a[0], a[1] + fr * .45, b[0] - a[0], 1.5);
    fill([a, b, [b[0], b[1] + fr * .16], [a[0], a[1] + fr * .16]], "#5fa043");
    const tl = P(-COLS / 2, 0), tr = P(COLS / 2, 0); ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.lineTo(tr[0], tr[1]); ctx.stroke();
  }
  // Ground: grass in two tones, streets with kerbs, water with a shimmer, bridges, the Depot's yard.
  function drawGround(t) {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = R.idx(c, r), k = s.tiles[i], x0 = X0(c), haze = (1 - r / ROWS) * .14;
      let g = (c + r) % 2 ? hex("#7cc35c") : hex("#73b955"); g = mix(g, hex("#a9d6c4"), haze);
      if (k === "W" || k === "B") { fill(gq(x0, r, x0 + 1, r + 1), vgrad(P(0, r)[1], P(0, r + 1)[1], "#4aa6e0", "#3b8fd0"));
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.2; for (let w = 0; w < 2; w++) { const ph = (t * .25 + w * .5 + c * .3) % 1, [x, y, kk] = P(x0 + .2 + ph * .6, r + .3 + w * .4); ctx.beginPath(); ctx.moveTo(x - kk * .12, y); ctx.quadraticCurveTo(x, y - kk * .04, x + kk * .12, y); ctx.stroke(); } }
      else fill(gq(x0, r, x0 + 1, r + 1), css(g));
      // Little tufts and flowers on plain grass, fixed per tile.
      if (k === "." && !D.street.has(i)) { const h = (i * 2246822519) >>> 0; for (let f = 0; f < 3; f++) { const fx = x0 + .15 + ((h >>> (f * 5)) % 70) / 100, fz = r + .15 + ((h >>> (f * 5 + 3)) % 70) / 100, [x, y, kk] = P(fx, fz); if ((h >>> f) % 3 === 0) { ell(x, y, kk * .035, kk * .025, ["#fff6c8", "#f6b8cb", "#ffd36b"][f]); } else { ctx.fillStyle = css(mul(g, .82)); ctx.fillRect(x - kk * .03, y - kk * .05, kk * .015, kk * .05); ctx.fillRect(x, y - kk * .06, kk * .015, kk * .06); } } }
    }
    // Streets: kerb first, then road, joined to street neighbours.
    for (const [inset, col] of [[.07, "#e3ded2"], [.17, "#9fa3ad"]]) for (const i of D.street) { const c = R.col(i), r = R.row(i), x0 = X0(c), on = j => j >= 0 && (D.street.has(j) || j === s.depot);
      fill(gq(x0 + inset, r + inset, x0 + 1 - inset, r + 1 - inset), col);
      if (c > 0 && on(i - 1)) fill(gq(x0, r + inset, x0 + inset + .01, r + 1 - inset), col); if (c < COLS - 1 && on(i + 1)) fill(gq(x0 + 1 - inset - .01, r + inset, x0 + 1, r + 1 - inset), col);
      if (r > 0 && on(i - COLS)) fill(gq(x0 + inset, r, x0 + 1 - inset, r + inset + .01), col); if (r < ROWS - 1 && on(i + COLS)) fill(gq(x0 + inset, r + 1 - inset - .01, x0 + 1 - inset, r + 1), col);
      if (inset > .1 && s.tiles[i] === "B") { ctx.strokeStyle = "rgba(90,60,30,.5)"; ctx.lineWidth = 1; for (let p = 1; p < 5; p++) { const a = P(x0 + inset, r + p / 5), b = P(x0 + 1 - inset, r + p / 5); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } } }
    for (const i of D.street) if (s.tiles[i] === "B") { const c = R.col(i), r = R.row(i); fill(gq(X0(c) + .07, r, X0(c) + .17, r + 1, .06), "#a0703f"); fill(gq(X0(c) + .83, r, X0(c) + .93, r + 1, .06), "#a0703f"); }
    // Welcome mats at unlit front doors: they glow when a piece is in hand, to show where lines should run.
    const pulse = ghost ? .55 + .45 * Math.sin(t * 6) : 0;
    s.tiles.forEach((k, i) => { if (!R.HOMES.has(k) || D.owned.has(i) || D.claimed.has(i)) return; const d = R.door(i); if (d < 0) return; const c = R.col(d), r = R.row(d);
      fill(gq(X0(c) + .36, r + .02, X0(c) + .64, r + .2), ghost ? `rgba(34,203,182,${.35 + .4 * pulse})` : "rgba(255,240,210,.55)"); });
    // A hint's spot: gold tiles with a dashed edge, for a few seconds.
    if (hint && t < hint.until) for (const i of R.cover(hint.kind, hint.rot, hint.at) || []) { const c = R.col(i), r = R.row(i), q = gq(X0(c) + .05, r + .05, X0(c) + .95, r + .95); fill(q, `rgba(255,201,74,${.3 + .2 * Math.sin(t * 6)})`); path(q); ctx.strokeStyle = "#f39a2b"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]); }
    // The ghost piece's tiles.
    if (ghost) for (const i of ghostCells()) { const c = R.col(i), r = R.row(i); fill(gq(X0(c) + .04, r + .04, X0(c) + .96, r + .96), ghost.valid ? `rgba(34,203,182,${.28 + .12 * Math.sin(t * 8)})` : "rgba(226,75,74,.32)"); }
  }

  // ---------------------------------------------------------------- buildings
  // A home: walls, a side face turned toward the middle, a gable roof, door and windows. Unlit homes are washed out;
  // lit ones glow warm (more so at night); Zoomly's homes glow purple and fly a flag; slow homes show a loading ring.
  function drawHome(i, t, sk) {
    const c = R.col(i), r = R.row(i), lk = look(i), shop = s.tiles[i] === "S", lit = D.owned.has(i), rival = D.claimed.has(i), slow = D.slow.has(i);
    const lt = anim.homes.get(i), ct = anim.claims.get(i), pt = lt ?? ct, pop = pt !== undefined ? clamp((t - pt) / .45) : 1, sq = pop < 1 ? Math.sin(pop * Math.PI) : 0;
    const hop = anim.hop.get(i), hp = hop !== undefined ? clamp((t - hop) / .4) : 1, lift = hp < 1 ? Math.sin(hp * Math.PI) * .12 : 0;
    const on = lit || rival ? clamp(pop * 1.4) : 0, wash = lit || rival ? .55 * (1 - on) + .0 : .58;
    const wall = mix(lk.wall, GREY, wash), roof = mix(shop ? lk.awn : lk.roof, GREY, wash);
    const cxw = TX(c), w = .33 * (1 - sq * .08), z0 = r + .2, z1 = r + .76, h = (shop ? .5 : lk.tall) * (1 + sq * .16), rh = shop ? 0 : .3, y0 = lift;
    const xL = cxw - w, xR = cxw + w, side = cxw < -.01 ? xR : cxw > .01 ? xL : null;
    const [sx, sy, k] = P(cxw, (z0 + z1) / 2); ell(sx + k * .08, sy + k * .08, k * .42, k * .2, "rgba(30,40,20,.2)");
    // A connected home sits on a soft teal glow (purple for Zoomly's).
    if (on > .05) { const gc = rival ? PURPLE : slow ? [255, 180, 60] : TEAL; ell(sx, sy + k * .12, k * .5 * on, k * .2 * on, css(gc, .32 * on)); glow(sx, sy + k * .1, k * .6, gc, (.3 - sk.night * .12) * on); }
    if (side !== null) { fill([P(side, z1, y0), P(side, z0, y0), P(side, z0, y0 + h), P(side, z1, y0 + h)], css(mul(wall, .7)));
      if (!shop) fill([P(side, z1, y0 + h), P(side, z0, y0 + h), P(side, (z0 + z1) / 2, y0 + h + rh)], css(mul(wall, .66))); }
    const f0 = P(xL, z1, y0), f1 = P(xR, z1, y0), f2 = P(xR, z1, y0 + h), f3 = P(xL, z1, y0 + h);
    fill([f0, f1, f2, f3], vgrad(f3[1], f0[1], css(mix(wall, [255, 255, 255], .25)), css(mul(wall, .92))));
    const fx = (a, b) => [lerp(f0[0], f1[0], a), lerp(f0[1], f3[1], b)], fw = f1[0] - f0[0], fh = f0[1] - f3[1];
    // Door and windows.
    const win = rival ? [200, 168, 255] : slow ? [210, 190, 140] : WARM, wcol = lit || rival ? css(mix([90, 101, 119], win, on * (slow ? .55 + .2 * Math.sin(t * 7) : 1))) : "#6b7383";
    const door = fx(.42, .02); ctx.fillStyle = css(mul(shop ? lk.awn : lk.roof, .62)); ctx.fillRect(door[0], door[1] - fh * .48, fw * .16, fh * .48);
    for (const wx of shop ? [.1, .62] : [.12, .66]) { const p = fx(wx, .5); ctx.fillStyle = wcol; ctx.fillRect(p[0], p[1] - fh * .1, fw * (shop ? .28 : .2), fh * .3); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(p[0], p[1] - fh * .1, fw * .05, fh * .3);
      if (on > .1) glow(p[0] + fw * .1, p[1] + fh * .04, k * .3, win, on * (.1 + sk.night * .38) * (slow ? .5 : 1)); }
    if (on > .1) glow(door[0] + fw * .08, door[1] - fh * .5, k * .26, win, on * (.15 + sk.night * .3));
    // The drop: a thin wire from the pole at the front door up to the house.
    if (on > .3 && lit && D.net.has(R.door(i))) { const pt2 = poleTop(R.door(i)), wy = lerp(f0[1], f3[1], .82), wx = lerp(f0[0], f1[0], .5); ctx.strokeStyle = "#13584f"; ctx.lineWidth = Math.max(1, k * .018); ctx.beginPath(); ctx.moveTo(pt2[0], pt2[1]); ctx.quadraticCurveTo((pt2[0] + wx) / 2, (pt2[1] + wy) / 2 + k * .05, wx, wy); ctx.stroke(); glow(wx, wy, k * .12, TEAL, .6); }
    if (shop) { // flat roof with an awning
      fill([P(xL - .02, z0, y0 + h), P(xR + .02, z0, y0 + h), P(xR + .02, z1, y0 + h), P(xL - .02, z1, y0 + h)], css(mul(roof, .95)));
      const a0 = P(xL - .03, z1 + .02, y0 + h * .78), a1 = P(xR + .03, z1 + .02, y0 + h * .78), a2 = P(xR + .03, z1 + .14, y0 + h * .58), a3 = P(xL - .03, z1 + .14, y0 + h * .58);
      fill([a0, a1, a2, a3], css(roof)); ctx.fillStyle = "rgba(255,255,255,.75)"; for (let st = 0; st < 5; st += 2) { const p = st / 5, q = (st + 1) / 5; path([[lerp(a0[0], a1[0], p), lerp(a0[1], a1[1], p)], [lerp(a0[0], a1[0], q), lerp(a0[1], a1[1], q)], [lerp(a3[0], a2[0], q), lerp(a3[1], a2[1], q)], [lerp(a3[0], a2[0], p), lerp(a3[1], a2[1], p)]]); ctx.fill(); }
    } else {
      const zm = (z0 + z1) / 2, o = .05, ridge = y0 + h + rh;
      fill([P(xL - o, z0 - o, y0 + h), P(xR + o, z0 - o, y0 + h), P(xR + o, zm, ridge), P(xL - o, zm, ridge)], css(mul(roof, .78)));
      if (lk.chim) { const cx0 = xL + .1; fill([P(cx0, zm - .05, ridge - .05), P(cx0 + .09, zm - .05, ridge - .05), P(cx0 + .09, zm - .05, ridge + .14), P(cx0, zm - .05, ridge + .14)], css(mul(mix(hex("#b25b3e"), GREY, wash), .9)));
        if (on > .5 && !reduced() && Math.random() < .03) spawn({kind: "puff", X: cx0 + .05, Z: zm - .05, Y: ridge + .16, vY: .35, vX: .08, ttl: 1.6, size: .07, col: [240, 240, 240]}); }
      const r0 = P(xL - o, z1 + o, y0 + h), r1 = P(xR + o, z1 + o, y0 + h), r2 = P(xR + o, zm, ridge), r3 = P(xL - o, zm, ridge);
      fill([r0, r1, r2, r3], vgrad(r3[1], r0[1], css(mix(roof, [255, 255, 255], .18)), css(mul(roof, .9))));
      ctx.strokeStyle = css(mul(roof, .6)); ctx.lineWidth = Math.max(1, k * .02); ctx.beginPath(); ctx.moveTo(r0[0], r0[1]); ctx.lineTo(r1[0], r1[1]); ctx.stroke();
    }
    // Badges above the roof: a gold star for townsfolk still waiting, Zoomly's flag, the loading ring.
    const top = P(cxw, (z0 + z1) / 2, y0 + h + rh + .22 + Math.sin(t * 3 + i) * (reduced() ? 0 : .03));
    if (s.folks[i] && !lit && !rival) { glow(top[0], top[1], k * .4, GOLD, .5); star(top[0], top[1], k * .15, 0); }
    if (rival && on > .2) { const fp = P(cxw + .12, (z0 + z1) / 2, y0 + h + rh); ctx.strokeStyle = "#5b4a6e"; ctx.lineWidth = Math.max(1, k * .02); ctx.beginPath(); ctx.moveTo(fp[0], fp[1]); ctx.lineTo(fp[0], fp[1] - k * .3); ctx.stroke();
      const wv = Math.sin(t * 5 + i) * k * .02; path([[fp[0], fp[1] - k * .3], [fp[0] + k * .2, fp[1] - k * .25 + wv], [fp[0], fp[1] - k * .19]]); ctx.fillStyle = "#9a6ae0"; ctx.fill(); }
    if (slow && lit) { ctx.lineWidth = Math.max(1.5, k * .045); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(top[0], top[1], k * .11, 0, TAU); ctx.stroke(); ctx.strokeStyle = "#ffb43a"; ctx.beginPath(); const a = t * 5; ctx.arc(top[0], top[1], k * .11, a, a + 4); ctx.stroke(); }
  }
  // A small gold star (for townsfolk badges and pickups).
  function star(x, y, r, rot) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = rot - Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = vgrad(y - r, y + r, "#fff3a8", "#f39a2b"); ctx.fill(); ctx.strokeStyle = "#a5600f"; ctx.lineWidth = Math.max(.8, r * .14); ctx.stroke(); }
  // A tree: trunk and three soft round crowns.
  function drawTree(i, t) {
    const c = R.col(i), r = R.row(i), h = (i * 40503) >>> 0, X = TX(c) + ((h % 20) - 10) / 100, Zr = r + .55, [x, y, k] = P(X, Zr), sway = reduced() ? 0 : Math.sin(t * 1.3 + i) * k * .012;
    ell(x + k * .1, y + k * .04, k * .32, k * .12, "rgba(30,40,20,.22)"); ctx.fillStyle = "#7a5233"; ctx.fillRect(x - k * .035, y - k * .3, k * .07, k * .3);
    const green = (h >>> 4) % 2 ? ["#8fcf6c", "#3f8a3e"] : ["#7cc36a", "#2f7a42"];
    for (const [dx, dy, rr] of [[-.13, -.42, .2], [.13, -.44, .19], [0, -.6, .22]]) { const cx = x + dx * k + sway, cy = y + dy * k, g = ctx.createRadialGradient(cx - rr * k * .4, cy - rr * k * .4, 1, cx, cy, rr * k); g.addColorStop(0, green[0]); g.addColorStop(1, green[1]); ell(cx, cy, rr * k, rr * k * .95, g); }
  }
  // A plain box building with a flat roof, a sign and windows: the Depot (teal, with a dish) and Zoomly's (purple).
  function drawDepot(i, t, sk, rival) {
    const c = R.col(i), r = R.row(i), X = TX(c), w = .42, z0 = r + .1, z1 = r + .7, h = .62, roof = rival ? hex("#8e5bd6") : hex("#22b3a0"), wall = rival ? hex("#efe6fb") : hex("#fdf6ea");
    const [sx, sy, k] = P(X, (z0 + z1) / 2); ell(sx + k * .1, sy + k * .1, k * .55, k * .22, "rgba(30,40,20,.22)");
    const xL = X - w, xR = X + w, side = X < -.01 ? xR : X > .01 ? xL : null;
    if (side !== null) fill([P(side, z1), P(side, z0), P(side, z0, h), P(side, z1, h)], css(mul(wall, .7)));
    const f0 = P(xL, z1), f1 = P(xR, z1), f3 = P(xL, z1, h); fill([f0, f1, P(xR, z1, h), f3], vgrad(f3[1], f0[1], css(wall), css(mul(wall, .9))));
    fill([P(xL - .03, z0, h), P(xR + .03, z0, h), P(xR + .03, z1 + .03, h), P(xL - .03, z1 + .03, h)], css(roof));
    fill([P(xL - .03, z1 + .03, h), P(xR + .03, z1 + .03, h), P(xR + .03, z1 + .03, h - .07), P(xL - .03, z1 + .03, h - .07)], css(mul(roof, .75)));
    const fw = f1[0] - f0[0], fh = f0[1] - f3[1]; // garage door
    const gd = [lerp(f0[0], f1[0], .18), f0[1]]; ctx.fillStyle = rival ? "#7c6596" : "#7d8794"; ctx.fillRect(gd[0], gd[1] - fh * .55, fw * .4, fh * .55); ctx.fillStyle = "rgba(255,255,255,.2)"; for (let b = 1; b < 4; b++) ctx.fillRect(gd[0], gd[1] - fh * .55 * b / 4, fw * .4, 1);
    const wn = [lerp(f0[0], f1[0], .66), f0[1] - fh * .52]; ctx.fillStyle = css(mix([110, 120, 140], WARM, .85)); ctx.fillRect(wn[0], wn[1], fw * .2, fh * .26); glow(wn[0] + fw * .1, wn[1] + fh * .13, k * .5, rival ? PURPLE : WARM, .15 + sk.night * .7);
    // Sign on the roof edge.
    const sg = P(X, z1 + .03, h + .1); ctx.font = `400 ${Math.max(8, k * .15)}px 'Lilita One',sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const tw = ctx.measureText(rival ? "ZOOMLY" : "DEPOT").width + k * .14; ctx.fillStyle = rival ? "#5b2fa0" : "#0f6f62"; ctx.beginPath(); ctx.roundRect(sg[0] - tw / 2, sg[1] - k * .1, tw, k * .2, k * .05); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(rival ? "ZOOMLY" : "DEPOT", sg[0], sg[1] + k * .005);
    // A dish or antenna on the roof, with a blinking light.
    const dp = P(X + (rival ? .25 : -.22), (z0 + z1) / 2, h); if (!rival) { ctx.fillStyle = "#c8ccd4"; ctx.fillRect(dp[0] - 1, dp[1] - k * .12, 2, k * .12); ell(dp[0], dp[1] - k * .16, k * .12, k * .07, vgrad(dp[1] - k * .23, dp[1] - k * .09, "#fff", "#aab2bd")); }
    else { ctx.strokeStyle = "#6c5a80"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(dp[0], dp[1]); ctx.lineTo(dp[0], dp[1] - k * .35); ctx.stroke(); }
    const blink = .5 + .5 * Math.sin(t * 4 + (rival ? 1 : 0)); glow(dp[0], dp[1] - k * (rival ? .36 : .24), k * .25, rival ? PURPLE : TEAL, blink * (.4 + sk.night * .6));
    ell(dp[0], dp[1] - k * (rival ? .36 : .24), k * .03, k * .03, rival ? "#e1c8ff" : "#c8fff6");
  }

  // ---------------------------------------------------------------- lines: poles and wires
  const POLE_Z = .3, POLE_H = .62;
  const poleTop = (i, g = 1) => P(TX(R.col(i)), R.row(i) + POLE_Z, (i === s.depot ? .62 : POLE_H) * g);
  const growOf = (map, i, t) => { const t0 = map.get(i); if (t0 === undefined) return 1; return t < t0 ? 0 : backOut(clamp((t - t0) / .4)); };
  // One pole (yours teal-trimmed, Zoomly's purple), or a tower or booster for those pieces.
  function drawPole(i, t, sk, rival, ghostA = 0) {
    const g = ghostA ? 1 : growOf(rival ? anim.rpoles : anim.poles, i, t); if (g <= 0) return;
    const c = R.col(i), r = R.row(i), X = TX(c), Zr = r + POLE_Z, [x, y, k] = P(X, Zr);
    ctx.globalAlpha = ghostA || 1;
    const tint = ghostA ? (ghost.valid ? "#22cbb6" : "#e24b4a") : null;
    if (!rival && D.towers.has(i) || ghost && ghostA && R.PIECES[ghost.kind].tower) { // a lattice tower
      const top = P(X, Zr, 1.25 * g); ell(x + k * .06, y + k * .03, k * .2, k * .07, "rgba(30,40,20,.25)");
      ctx.strokeStyle = tint || "#7d8aa0"; ctx.lineWidth = Math.max(1.2, k * .03); ctx.beginPath(); ctx.moveTo(x - k * .14, y); ctx.lineTo(top[0], top[1]); ctx.lineTo(x + k * .14, y); ctx.stroke();
      for (let b = 1; b < 5; b++) { const yy = lerp(y, top[1], b / 5), half = k * .14 * (1 - b / 5); ctx.beginPath(); ctx.moveTo(top[0] - half, yy); ctx.lineTo(top[0] + half, yy); ctx.stroke(); }
      const bl = .5 + .5 * Math.sin(t * 5 + i); glow(top[0], top[1], k * .5, TEAL, (.35 + sk.night * .6) * bl); ell(top[0], top[1], k * .045, k * .045, "#c8fff6");
      if (!ghostA) { const rp = (t * .5 + i * .13) % 1; groundRing(X, r + .5, .3 + rp * 1.1, `rgba(34,203,182,${.35 * (1 - rp)})`, 1.5); }
    } else if (!rival && D.boosts.has(i) || ghost && ghostA && R.PIECES[ghost.kind].boost) { // a booster box
      const bw = .17, z0 = Zr - .08, z1 = Zr + .08, bh = .3 * g; fill([P(X - bw, z1), P(X + bw, z1), P(X + bw, z1, bh), P(X - bw, z1, bh)], tint || "#2f8f7f");
      fill([P(X - bw, z0, bh), P(X + bw, z0, bh), P(X + bw, z1, bh), P(X - bw, z1, bh)], tint || "#46c3ad");
      const tp = P(X, Zr, bh + .05), bl = .5 + .5 * Math.sin(t * 6 + i); glow(tp[0], tp[1], k * .55, [120, 255, 200], .4 + .4 * bl); ell(tp[0], tp[1], k * .05, k * .05, "#eafff7");
      if (!ghostA) { const rp = (t * .7 + i * .2) % 1; groundRing(X, Zr, .2 + rp * .7, `rgba(120,255,200,${.4 * (1 - rp)})`, 1.4); }
    } else {
      const top = P(X, Zr, POLE_H * g); ell(x + k * .05, y + k * .02, k * .09, k * .035, "rgba(30,40,20,.25)");
      ctx.strokeStyle = tint || (rival ? "#6f5a86" : "#8b6340"); ctx.lineWidth = Math.max(1.6, k * .05); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.strokeStyle = tint || (rival ? "#8e5bd6" : "#1fb8a5"); ctx.lineWidth = Math.max(1.4, k * .035); ctx.beginPath(); ctx.moveTo(top[0] - k * .1, top[1] + k * .04); ctx.lineTo(top[0] + k * .1, top[1] + k * .04); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // A wire between two neighbouring poles, sagging a little, with light flowing outward from the Depot.
  function drawWire(a, b, t, sk, rival, ghostA = 0) {
    const ga = ghostA ? 1 : Math.min(growOf(rival ? anim.rpoles : anim.poles, a, t), growOf(rival ? anim.rpoles : anim.poles, b, t)); if (ga < .9) return;
    const p = poleTop(a), q = poleTop(b), sag = (p[2] + q[2]) * .05, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + sag;
    ctx.globalAlpha = ghostA || 1; ctx.strokeStyle = ghostA ? (ghost.valid ? "#22cbb6" : "#e24b4a") : rival ? "#5b3f86" : "#13584f"; ctx.lineWidth = Math.max(1.2, p[2] * .028);
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(mx, my + sag, q[0], q[1]); ctx.stroke(); ctx.globalAlpha = 1;
    if (ghostA) return;
    // Beads of light flowing outward (amber and sluggish when a Speed Wave makes this far stretch slow).
    const da = rival ? 0 : D.dist.get(a) ?? 0, db = rival ? 0 : D.dist.get(b) ?? 0, from = da <= db ? [p, q] : [q, p], far = !rival && D.wave && Math.max(da, db) > R.SLOW_DIST;
    const speed = far ? .35 : 1, col = rival ? PURPLE : far ? [255, 180, 60] : [90, 255, 225];
    for (let n = 0; n < 2; n++) { const u = reduced() ? .5 : (t * speed * .9 + n * .5 - Math.min(da, db) * .22) % 1, uu = u < 0 ? u + 1 : u, A = from[0], B = from[1];
      const x = (1 - uu) * (1 - uu) * A[0] + 2 * (1 - uu) * uu * mx + uu * uu * B[0], y = (1 - uu) * (1 - uu) * A[1] + 2 * (1 - uu) * uu * (my + sag) + uu * uu * B[1];
      glow(x, y, p[2] * .16, col, .55 + sk.night * .45); }
    glow(mx, my, p[2] * .5, col, sk.night * .12);
  }

  // ---------------------------------------------------------------- the truck
  const imgs = {mack: new Image(), pooch: new Image()}; imgs.mack.src = "/images/dog-dark.webp"; imgs.pooch.src = "/images/dog-tan.webp";
  const truck = {X: 0, Z: 0, dir: 1, on: false, bounce: 0};
  // The service truck from the side, Mack and Pooch riding in the back. Scaled by distance, flipped to face its way.
  function drawTruck(X, Zr, dir, t, sk) {
    const [x, y, k] = P(X, Zr), w = .64 * k, h = .26 * k, bob = reduced() ? 0 : Math.abs(Math.sin(t * 16)) * k * .015 * (truck.on ? 1 : .2);
    ell(x, y, w * .6, h * .28, "rgba(20,25,20,.28)");
    ctx.save(); ctx.translate(x, y - k * .06 - bob); ctx.scale(dir, 1);
    for (const [img, dx, s2] of [[imgs.mack, -.34, .3], [imgs.pooch, -.1, .27]]) if (img.complete && img.naturalWidth) { const ih = k * s2, iw = ih * img.naturalWidth / img.naturalHeight; ctx.save(); ctx.scale(dir, 1); ctx.drawImage(img, dir * (w * dx) - iw / 2, -h * .62 - ih * .82 + Math.sin(t * 6 + dx * 9) * k * .01, iw, ih); ctx.restore(); }
    ctx.fillStyle = vgrad(-h * .7, 0, "#ffffff", "#dde5ea"); ctx.beginPath(); ctx.roundRect(-w / 2, -h * .7, w * .62, h * .7, k * .04); ctx.fill();
    ctx.fillStyle = "#1fb8a5"; ctx.fillRect(-w / 2, -h * .38, w * .62, h * .14);
    ctx.fillStyle = vgrad(-h * 1.15, 0, "#ffffff", "#d5dee4"); ctx.beginPath(); ctx.roundRect(w * .1, -h * 1.15, w * .4, h * 1.15, [k * .08, k * .12, k * .03, k * .03]); ctx.fill();
    ctx.fillStyle = "#9fd8f2"; ctx.beginPath(); ctx.roundRect(w * .22, -h * 1.02, w * .22, h * .42, k * .03); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(w * .25, -h * .98, w * .04, h * .34);
    ctx.fillStyle = "#1fb8a5"; ctx.fillRect(w * .1, -h * .38, w * .4, h * .14);
    for (const wx of [-.3, .3]) { ell(wx * w, 0, k * .085, k * .085, "#2d2f36"); ell(wx * w, 0, k * .04, k * .04, "#c8ccd4"); }
    ctx.restore();
    const hl = [x + dir * w * .5, y - k * .1]; glow(hl[0], hl[1], k * .5, [255, 240, 190], sk.night * .9); glow(x - dir * w * .5, y - k * .1, k * .18, [255, 80, 70], sk.night * .6);
  }

  // ---------------------------------------------------------------- particles
  const parts = [];
  const spawn = p => { if (parts.length < 400) parts.push(Object.assign({t: 0, vX: 0, vZ: 0, vY: 0, g: 0, size: .08, col: [255, 255, 255], ttl: 1}, p)); };
  // A burst of sparkles and a ring on the ground at a tile, in a colour.
  function burstAt(i, col, n = 10, big = 1) { const X = TX(R.col(i)), Z = R.row(i) + .55; spawn({kind: "ring", X, Z, ttl: .7, size: .2, end: .9 * big, col});
    if (reduced()) return; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, sp = (.6 + Math.random() * 1.2) * big; spawn({kind: "spark", X, Z, Y: .4, vX: Math.cos(a) * sp * .5, vZ: Math.sin(a) * sp * .3, vY: 1.2 + Math.random() * 1.4, g: -4, ttl: .7 + Math.random() * .4, size: .05 + Math.random() * .05, col}); } }
  const floatText = (i, text, col = [255, 255, 255], Y = 1.1) => spawn({kind: "text", X: TX(R.col(i)), Z: R.row(i) + .5, Y, vY: .7, ttl: 1.1, text, col});
  function drawParts(dt) {
    for (let n = parts.length - 1; n >= 0; n--) { const p = parts[n]; p.t += dt; if (p.t >= p.ttl) { parts.splice(n, 1); continue; } p.X += p.vX * dt; p.Z += p.vZ * dt; p.Y += p.vY * dt; p.vY += p.g * dt;
      const u = p.t / p.ttl, [x, y, k] = P(p.X, p.Z, p.Y || 0);
      if (p.kind === "spark") { ctx.globalCompositeOperation = "lighter"; const r = k * p.size * (1 - u * .6); ctx.fillStyle = css(p.col, 1 - u); ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + p.t * 4, rr = j % 2 ? r * .35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "ring") { groundRing(p.X, p.Z, lerp(p.size, p.end, easeOut(u)), css(p.col, (1 - u) * .9), Math.max(1.5, k * .05 * (1 - u))); }
      else if (p.kind === "puff") { ell(x, y, k * p.size * (1 + u * 2), k * p.size * (1 + u * 2) * .8, css(p.col, .5 * (1 - u))); }
      else if (p.kind === "confetti") { ctx.save(); ctx.translate(x, y); ctx.rotate(p.t * 8 + p.size * 40); ctx.fillStyle = css(p.col, 1 - u * u); ctx.fillRect(-k * .04, -k * .02, k * .08, k * .04); ctx.restore(); }
      else if (p.kind === "heart") { const r = k * .07 * (1 + u * .3); ctx.fillStyle = `rgba(255,110,140,${1 - u})`; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 2, y - r * .4, x - r * .6, y - r * 1.8, x, y - r * .5); ctx.bezierCurveTo(x + r * .6, y - r * 1.8, x + r * 2, y - r * .4, x, y + r); ctx.fill(); }
      else if (p.kind === "text") { const sc = u < .15 ? backOut(u / .15) : 1; ctx.font = `400 ${Math.max(10, k * .34 * sc)}px 'Lilita One',sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = Math.max(2, k * .06); ctx.strokeStyle = `rgba(75,58,47,${1 - u})`; ctx.strokeText(p.text, x, y); ctx.fillStyle = css(p.col, 1 - u); ctx.fillText(p.text, x, y); }
      else if (p.kind === "wrench") { ctx.globalAlpha = 1 - u; star(x, y, k * .14 * (1 + Math.sin(u * Math.PI) * .4), p.t * 6); ctx.globalAlpha = 1; }
    }
  }

  // ---------------------------------------------------------------- one frame
  let last = now(), pickup = -1;
  function frame() {
    const t = now(), dt = Math.min(.05, t - last); last = t;
    if (s && L.U) {
      // Camera: ease toward its target; a placed piece gives it a little kick.
      const e = reduced() ? 1 : 1 - Math.pow(.001, dt); cam.fx = lerp(cam.fx, cam.tx, e); cam.fy = lerp(cam.fy, cam.ty, e); cam.s = lerp(cam.s, cam.ts, e); cam.kick *= Math.pow(.02, dt);
      const sc = cam.s * (1 + cam.kick * .02);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (W / 2 - cam.fx * sc), dpr * (H / 2 - cam.fy * sc));
      const sk = sky(); glows.length = 0;
      drawSky(sk, t); drawSlab(); drawGround(t);
      // Objects, far rows first; in each row, outer columns first so side faces tuck behind their neighbours.
      const order = [0, 6, 1, 5, 2, 4, 3], gc = new Set(ghost ? ghostCells() : []), done = new Set(), truckRow = truck.on ? Math.floor(truck.Z - .3) : ROWS - 1;
      for (let r = 0; r < ROWS; r++) { for (const c of order) { const i = R.idx(c, r), k = s.tiles[i];
          if (k === "T") drawTree(i, t); else if (R.HOMES.has(k)) drawHome(i, t, sk); else if (k === "D") drawDepot(i, t, sk, false); else if (k === "R") drawDepot(i, t, sk, true);
          const mineHere = D.net.has(i) || i === s.depot, theirs = D.rnet.has(i);
          if (D.net.has(i)) drawPole(i, t, sk, false); if (theirs && i !== s.rival) drawPole(i, t, sk, true);
          for (const j of R.around(i)) { if (!done.has(j)) continue; if (mineHere && (D.net.has(j) || j === s.depot)) drawWire(j, i, t, sk, false); if (theirs && D.rnet.has(j)) drawWire(j, i, t, sk, true); }
          done.add(i); }
        if (r === truckRow) drawTruck(truck.on ? truck.X : TX(R.col(s.depot)) + 1.05, truck.on ? truck.Z : R.row(s.depot) + .62, truck.on ? truck.dir : -1, t, sk);
        if (pickup >= 0 && R.row(pickup) === r) { const [x, y, k] = P(TX(R.col(pickup)), R.row(pickup) + .55, .45 + Math.sin(t * 4) * .06); glow(x, y, k * .5, GOLD, .6); star(x, y, k * .16, t * 1.5); }
      }
      // The piece in hand, drawn see-through on top, with its wires to the network.
      if (ghost) { const a = .55 + .25 * Math.sin(t * 7); for (const i of gc) { for (const j of R.around(i)) if (D.all.has(j) || gc.has(j)) drawWire(j, i, t, sk, false, a); drawPole(i, t, sk, false, a); }
        if (R.PIECES[ghost.kind].tower) for (const i of gc) { const c = R.col(i), r = R.row(i); path(gq(X0(c) - 1, r - 1, X0(c) + 2, r + 2)); ctx.strokeStyle = `rgba(34,203,182,${.6 + .3 * Math.sin(t * 5)})`; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]); }
        if (ghost.valid) for (const h of ghost.lights) { const [x, y, k] = P(TX(R.col(h)), R.row(h) + .5, .45); glow(x, y, k * .9, TEAL, .45 + .3 * Math.sin(t * 7 + h)); } }
      // Night: multiply the world toward deep blue, then add every glow on top.
      if (sk.night > .01) { ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = css(mix([255, 255, 255], [38, 48, 110], sk.night)); ctx.fillRect(-W, -H, W * 3, H * 3); }
      ctx.globalCompositeOperation = "lighter";
      for (const [x, y, r, c, a] of glows) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
      ctx.globalCompositeOperation = "source-over";
      drawParts(dt);
      if (ghost && ghost.valid && ghost.lights.length) { const cs = ghostCells(), mid = cs[Math.floor(cs.length / 2)], [x, y, k] = P(TX(R.col(mid)), R.row(mid) + .3, 1.15 + Math.sin(t * 5) * .05);
        const txt = "+" + ghost.lights.length; ctx.font = `400 ${Math.max(14, k * .42)}px 'Lilita One',sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const tw = ctx.measureText(txt).width + k * .3;
        ctx.fillStyle = "#14937f"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - k * .25, tw, k * .5, k * .25); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(txt, x, y + 1); }
      // A soft vignette.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const vg = ctx.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, H * .85); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(10,15,40,${.18 + sk.night * .25})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      $("day").classList.toggle("night", sk.night > .5);
    }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- sound
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093];
  // One synth note through the shared mixer (muted with the shared Sound switch).
  function note(f, {type = "sine", dur = .3, vol = .22, when = 0, glide = 1} = {}) { const j = J(); if (!j?.sound?.on() || navigator.userActivation && !navigator.userActivation.hasBeenActive) return; const m = j.mixer?.(); if (!m) return; const a = m.ctx, t0 = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (glide !== 1) o.frequency.exponentialRampToValueAtTime(f * glide, t0 + dur * .85); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g); g.connect(m.out); o.start(t0); o.stop(t0 + dur + .05); }
  const sfx = {
    thunk: n => { note(180 + n * 26, {type: "triangle", dur: .14, vol: .3, glide: .55}); note(900 + n * 80, {dur: .05, vol: .08}); },
    chime: n => { const f = SCALE[Math.min(n, SCALE.length - 1)]; note(f, {dur: .55, vol: .2}); note(f * 2.01, {dur: .3, vol: .06}); },
    tick: () => note(1400, {type: "square", dur: .025, vol: .035}),
    turn: () => note(620, {type: "triangle", dur: .09, vol: .14, glide: 1.4}),
    nope: () => note(200, {type: "triangle", dur: .16, vol: .16, glide: .7}),
    rival: () => { note(330, {type: "sawtooth", dur: .28, vol: .06, glide: .6}); note(165, {type: "triangle", dur: .3, vol: .12, glide: .7}); },
    fanfare: () => [0, 2, 4, 7].forEach((n, k) => note(SCALE[n], {dur: .5, vol: .16, when: k * .09})),
    street: () => [4, 5, 7, 9, 10].forEach((n, k) => note(SCALE[n], {dur: .4, vol: .13, when: k * .06})),
    night: () => [[261.6, 0], [329.6, .08], [392, .16], [523.3, .3]].forEach(([f, w]) => note(f, {dur: 1.4, vol: .09, when: w})),
    morning: () => [0, 2, 4, 5, 7].forEach((n, k) => note(SCALE[n] / 2, {type: "triangle", dur: .35, vol: .12, when: k * .08})),
    putt: () => note(95 + Math.random() * 15, {type: "triangle", dur: .07, vol: .09}),
    star: n => { note(SCALE[6 + n], {dur: .8, vol: .2}); note(SCALE[6 + n] * 1.5, {dur: .6, vol: .08, when: .05}); }
  };

  // ---------------------------------------------------------------- HUD and talk
  let shown = 0, starsShown = 0;
  function hud() {
    const def = R.seasonDef(s.season); $("town-name").textContent = s.season ? def.name : "Endless town " + (save.endless || 1);
    $("day-text").textContent = "Day " + s.day; $("day-of").textContent = "of " + def.days; $("total").textContent = D.total; $("wr").textContent = s.wrenches;
    const lit = D.score; if (lit !== shown) { J()?.countUp?.($("lit"), shown, lit, 500); if (lit > shown) J()?.hop?.($("lit-pill")); shown = lit; } else $("lit").textContent = lit;
    const bar = $("bar"), max = D.total; $("bar-fill").style.width = Math.min(100, lit / max * 100) + "%";
    if (bar.querySelectorAll(".t2-star").length !== 3) { bar.querySelectorAll(".t2-star").forEach(n => n.remove()); def.stars.forEach((n, k) => { const st = document.createElement("span"); st.className = "t2-star"; st.style.left = (n / max * 100) + "%"; st.innerHTML = '<svg><use href="#i-star"/></svg>'; st.dataset.k = k; bar.append(st); }); }
    const got = def.stars.filter(n => lit >= n).length; bar.querySelectorAll(".t2-star").forEach((st, k) => { st.style.left = (def.stars[k] / max * 100) + "%"; st.classList.toggle("got", k < got); });
    if (got > starsShown) { const st = bar.querySelectorAll(".t2-star")[got - 1]; sfx.star(got); J()?.popIn?.(st); J()?.burst?.(st, {count: 12, size: 9}); }
    starsShown = got;
    canvas.setAttribute("aria-label", `${$("town-name").textContent}. Day ${s.day} of ${def.days}. ${lit} of ${D.total} homes lit${s.claimed.length ? `, ${s.claimed.length} went to Zoomly` : ""}.`);
    const sw = $("btn-swap"), stuck = s.hand.length && s.hand.every(k => !R.spots(s, k).length); $("swap-label").textContent = stuck ? "Free swap" : "Swap " + R.REROLL_COST;
    sw.disabled = phase !== "pick" || !(stuck || s.wrenches >= R.REROLL_COST);
    if ($("today")) strip();
    const hb = $("btn-hint"), left = s.hints ?? R.HINTS; $("hint-n").textContent = left; hb.disabled = phase !== "pick" || left <= 0; hb.setAttribute("aria-label", `Hint, ${left} left this town`);
  }
  // Mack or Pooch says something in the bubble (and hops). Kind "folk" gets a gold edge, "bad" a soft pink one.
  function say(text, who = "mack", kind = "") { const el = $("say"); el.textContent = text; el.className = "t2-say" + (kind ? " " + kind : ""); const pup = $("pup-" + who); pup.classList.remove("hop"); void pup.offsetWidth; pup.classList.add("hop"); }
  // A big word across the scene.
  function banner(text, sub = "") { const b = $("banner"); b.innerHTML = ""; b.append(text); if (sub) { const sm = document.createElement("small"); sm.textContent = sub; b.append(sm); } b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); }
  const tipOnce = (key, text, who) => { if (save.tips[key]) return false; save.tips[key] = 1; say(text, who); return true; };

  // ---------------------------------------------------------------- cards
  let phase = "busy", ghost = null, hint = null;
  const ghostCells = () => ghost && ghost.at >= 0 ? R.cover(ghost.kind, ghost.rot, ghost.at) || [] : [];
  const DESC = {two: "2 tiles", three: "3 in a row", corner: "Turns a corner", tee: "Splits three ways", ell: "Long bend", zig: "Steps sideways", tower: "Lights homes nearby", boost: "Far homes go fast"};
  // A piece drawn on its card: raised grass blocks with poles and a glowing wire (or a tower or booster).
  function cardArt(cv, kind) {
    const k = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 100, h = cv.clientHeight || 60; cv.width = w * k; cv.height = h * k; const g = cv.getContext("2d"); g.scale(k, k);
    const cells = R.shape(kind, 0), cw = Math.max(...cells.map(c => c[0])) + 1, ch = Math.max(...cells.map(c => c[1])) + 1, u = Math.min((w - 12) / (cw + ch * .35), (h - 14) / (ch * .62 + .5)), ox = (w - (cw + ch * .3) * u) / 2 + ch * .3 * u, oy = (h - ch * .62 * u) / 2 + 4;
    const at = (c, r) => [ox + c * u - r * u * .3, oy + r * u * .62];
    const one = R.PIECES[kind].tower || R.PIECES[kind].boost;
    for (const [c, r] of cells.slice().sort((a, b) => a[1] - b[1])) { const [x, y] = at(c, r), pts = [[x, y], [x + u, y], [x + u - u * .3, y + u * .62], [x - u * .3, y + u * .62]];
      g.fillStyle = "#6a4428"; g.beginPath(); pts.forEach(([a, b], n) => n ? g.lineTo(a, b + u * .14) : g.moveTo(a, b + u * .14)); g.closePath(); g.fill();
      const gr = g.createLinearGradient(0, y, 0, y + u * .62); gr.addColorStop(0, "#8fd16b"); gr.addColorStop(1, "#64ad4a"); g.fillStyle = gr; g.beginPath(); pts.forEach(([a, b], n) => n ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); }
    const tops = cells.map(([c, r]) => { const [x, y] = at(c + .5, r + .5); return [x, y, x, y - u * (one ? .9 : .55)]; });
    g.lineCap = "round";
    if (!one) { g.shadowColor = "#22cbb6"; g.shadowBlur = 6; g.strokeStyle = "#1fb8a5"; g.lineWidth = 2.2; for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) if (Math.abs(cells[a][0] - cells[b][0]) + Math.abs(cells[a][1] - cells[b][1]) === 1) { const p = tops[a], q = tops[b]; g.beginPath(); g.moveTo(p[2], p[3]); g.quadraticCurveTo((p[2] + q[2]) / 2, (p[3] + q[3]) / 2 + u * .08, q[2], q[3]); g.stroke(); } g.shadowBlur = 0; }
    for (const [x, y, tx, ty] of tops) { if (R.PIECES[kind].tower) { g.strokeStyle = "#7d8aa0"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - u * .16, y); g.lineTo(tx, ty); g.lineTo(x + u * .16, y); g.stroke(); g.shadowColor = "#22cbb6"; g.shadowBlur = 10; g.fillStyle = "#c8fff6"; g.beginPath(); g.arc(tx, ty, 3, 0, TAU); g.fill(); g.shadowBlur = 0;
        g.strokeStyle = "rgba(34,203,182,.7)"; g.lineWidth = 1.5; for (const rr of [.5, .8]) { g.beginPath(); g.ellipse(x, y, u * rr * 1.2, u * rr * .5, 0, 0, TAU); g.stroke(); } }
      else if (R.PIECES[kind].boost) { g.fillStyle = "#2f8f7f"; g.fillRect(x - u * .2, y - u * .35, u * .4, u * .35); g.fillStyle = "#46c3ad"; g.fillRect(x - u * .2, y - u * .42, u * .4, u * .08); g.shadowColor = "#7affc8"; g.shadowBlur = 12; g.fillStyle = "#eafff7"; g.beginPath(); g.arc(x, y - u * .5, 3.5, 0, TAU); g.fill(); g.shadowBlur = 0; }
      else { g.strokeStyle = "#8b6340"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = "#1fb8a5"; g.lineWidth = 2; g.beginPath(); g.moveTo(tx - u * .12, ty + 2); g.lineTo(tx + u * .12, ty + 2); g.stroke(); } }
  }
  // Shows the hand as three cards (flying in when freshly dealt), or the Drive button once the day's picks are done.
  function renderTray(dealt = false) {
    const box = $("cards"), acts = $("actions"); box.innerHTML = ""; if (s) strip(dealt);
    if (phase === "ready") { acts.hidden = true; const b = document.createElement("button"); b.className = "t2-drive"; b.id = "btn-drive"; b.innerHTML = '<img src="/images/dog-tan.webp" alt="">Drive!'; b.onclick = drive; box.append(b); J()?.popIn?.(b); return; }
    if (phase !== "pick") { acts.hidden = true; const p = document.createElement("div"); p.className = "t2-wait"; p.innerHTML = phase === "drive" ? '<span><img src="/images/dog-dark.webp" alt=""> On the road…</span>' : ""; box.append(p); return; }
    acts.hidden = false;
    s.hand.forEach((kind, n) => { const b = document.createElement("button"), fits = R.spots(s, kind).length > 0; b.className = "t2-card" + (dealt ? " deal" : ""); b.style.animationDelay = (n * 90) + "ms"; b.setAttribute("aria-pressed", ghost?.card === n ? "true" : "false"); b.disabled = !fits;
      b.setAttribute("aria-label", `${R.PIECES[kind].name}: ${fits ? DESC[kind] : "no room"}`); b.innerHTML = `<canvas aria-hidden="true"></canvas><span><b>${R.PIECES[kind].name}</b><small>${fits ? DESC[kind] : "No room"}</small></span>`;
      b.onclick = () => pick(n); box.append(b); requestAnimationFrame(() => cardArt(b.querySelector("canvas"), kind)); });
    if (dealt) note(880, {dur: .08, vol: .06});
    buttons(); hud();
  }
  // The strip above the cards: today's pieces (used, left, bought), the next hand, and the +1 piece button.
  function strip(dealt = false) {
    const total = R.picksToday(s), td = $("today"); td.innerHTML = Array.from({length: total}, (_, k) => `<i class="${k < s.pick ? "used" : k >= R.PICKS_PER_DAY ? "bonus" : ""}"></i>`).join("");
    td.setAttribute("aria-label", `${Math.max(0, total - s.pick)} of ${total} pieces left today`);
    const mm = $("minis"), key = (s.next || []).join(","); if (mm.dataset.key !== key || dealt) { mm.dataset.key = key; mm.innerHTML = "";
      if (s.next && s.next.length) for (const kind of s.next) { const cv = document.createElement("canvas"); cv.title = R.PIECES[kind].name; if (dealt) cv.className = "new"; mm.append(cv); requestAnimationFrame(() => cardArt(cv, kind)); }
      else mm.textContent = s.done ? "" : s.day >= R.seasonDef(s.season).days ? "Last piece of the town" : "New cards tomorrow"; mm.setAttribute("aria-label", s.next?.length ? "Next cards: " + s.next.map(k => R.PIECES[k].name).join(", ") : mm.textContent); }
    const ex = $("btn-extra"), can = (phase === "pick" || phase === "ready") && !s.done && s.wrenches >= R.EXTRA_COST && !R.full(s); ex.disabled = !can; ex.classList.toggle("can", can && phase === "ready"); $("extra-cost").textContent = R.EXTRA_COST;
    ex.setAttribute("aria-label", `Buy one more piece today for ${R.EXTRA_COST} wrenches`);
  }
  // Spends wrenches on one more piece today (from the Drive button too, which reopens the cards).
  function buyExtra() {
    if (!(phase === "pick" || phase === "ready") || !R.buyExtra(s)) { sfx.nope(); J()?.shake?.($("btn-extra")); say(`An extra piece costs ${R.EXTRA_COST} wrenches. Light whole streets and townsfolk to earn them.`, "mack"); return; }
    J()?.press?.($("btn-extra")); J()?.play?.("shine"); J()?.burst?.($("btn-extra"), {count: 10, size: 8}); hud();
    if (phase === "ready") { phase = "pick"; R.deal(s); } persist(); renderTray(true); say("One more piece today. Make it count!", "pooch");
  }
  function buttons() { const one = ghost && R.shape(ghost.kind).length === 1; $("btn-rotate").disabled = !ghost || one; $("btn-place").disabled = !ghost || !ghost.valid; }
  // Picks a card. The piece waits in hand until the player taps or drags it onto the town (the game never chooses the
  // spot). Switching cards keeps the piece where the last one was, so shapes are easy to compare in one place.
  function pick(n) {
    if (phase !== "pick") return; const kind = s.hand[n]; if (!kind || !R.spots(s, kind).length) return;
    const at = ghost && ghost.at >= 0 ? ghost.at : -1; ghost = {card: n, kind, rot: 0, at: -1, valid: false, lights: []}; if (at >= 0) moveGhost(at, true); else buttons();
    J()?.play?.("tap"); sfx.turn();
    document.querySelectorAll(".t2-card").forEach((b, k) => b.setAttribute("aria-pressed", k === n ? "true" : "false"));
    if (ghost.at < 0 && !tipOnce("drag", "Now tap the town where it should go. Drag to slide it, tap it to turn it, then press Place.", "pooch")) say(R.PIECES[kind].name + ": tap the town to put it down.", "pooch");
    if (R.PIECES[kind].tower) tipOnce("tower", "A tower lights the homes in the eight tiles around it. No front door needed!", "mack");
    if (R.PIECES[kind].boost) tipOnce("boost", "A booster makes lines fast again, as if the Depot were right there.", "pooch");
  }
  function check() { if (ghost.at < 0) { ghost.valid = false; ghost.lights = []; buttons(); return; } ghost.valid = R.canPlace(s, ghost.kind, ghost.rot, ghost.at); ghost.lights = ghost.valid ? R.wouldLight(s, ghost.kind, ghost.rot, ghost.at) : []; buttons(); }
  // Moves the ghost so its middle sits on a tile, nudged to stay on the board.
  function moveGhost(tile, asIs = false) {
    if (!ghost || tile < 0) return; if (asIs) { const sh = R.shape(ghost.kind, ghost.rot), cw = Math.max(...sh.map(c => c[0])), ch = Math.max(...sh.map(c => c[1])); ghost.at = R.idx(clamp(R.col(tile), 0, COLS - 1 - cw), clamp(R.row(tile), 0, ROWS - 1 - ch)); check(); return; }
    const cells = R.shape(ghost.kind, ghost.rot), mid = cells[Math.floor(cells.length / 2)], cw = Math.max(...cells.map(c => c[0])), ch = Math.max(...cells.map(c => c[1]));
    const c = clamp(R.col(tile) - mid[0], 0, COLS - 1 - cw), r = clamp(R.row(tile) - mid[1], 0, ROWS - 1 - ch), at = R.idx(c, r);
    if (at !== ghost.at) { const first = ghost.at < 0; ghost.at = at; check(); if (first) { sfx.thunk(0); cam.kick = .4; } else sfx.tick(); }
  }
  function rotate() { if (!ghost || R.shape(ghost.kind).length === 1) return; ghost.rot = (ghost.rot + 1) % 4; if (ghost.at < 0) { sfx.turn(); return; } const cells = R.shape(ghost.kind, ghost.rot), cw = Math.max(...cells.map(c => c[0])), ch = Math.max(...cells.map(c => c[1]));
    ghost.at = R.idx(clamp(R.col(ghost.at), 0, COLS - 1 - cw), clamp(R.row(ghost.at), 0, ROWS - 1 - ch)); check(); sfx.turn(); J()?.press?.($("btn-rotate")); }

  // ---------------------------------------------------------------- hints and the first-round guide
  // A hint: picks the card the planner likes, lights its spot in gold, and Mack says why. Three per town.
  function showHint() {
    if (phase !== "pick") return; const left = s.hints ?? R.HINTS; if (left <= 0) { sfx.nope(); say("No hints left in this town. You've got this!", "mack"); return; }
    const m = R.bestMove(s); if (!m) { say("Nothing fits these cards. Try a swap!", "mack"); return; }
    s.hints = left - 1; pick(m.card); ghost.rot = m.rot; ghost.at = -1; check(); hint = {kind: m.kind, rot: m.rot, at: m.at, until: now() + 9};
    const what = [m.lit ? `lights ${m.lit} home${m.lit > 1 ? "s" : ""}` : "", m.streets ? "finishes a whole street" : "", m.folks.length ? `reaches ${R.FOLKS[m.folks[0]].name}` : ""].filter(Boolean);
    say(`Try the ${R.PIECES[m.kind].name} on the gold tiles: it ${what.length ? what.join(" and ") : "gets your lines closer to more homes"}. Tap there, then Place.`, "mack");
    J()?.play?.("shine"); J()?.glow?.($("btn-hint"), {small: true}); persist(); hud();
  }
  // Puts the invisible guide target over a tile (or a block of tiles), so the shared guide can ring it on the town.
  function target(tiles) {
    const el = $("t2-target"), st = $("stage").getBoundingClientRect(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const i of [].concat(tiles)) { const c = R.col(i), r = R.row(i); for (const [X, Z] of [[X0(c), r], [X0(c) + 1, r], [X0(c), r + 1], [X0(c) + 1, r + 1]]) { const [x, y] = P(X, Z), p = toClient(x, y); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } }
    Object.assign(el.style, {left: x0 - st.left + "px", top: y0 - st.top + "px", width: x1 - x0 + "px", height: y1 - y0 + "px"}); return el;
  }
  // The first-round guide (shared NTCoach, shown once): the goal, front doors, pick, tap the town, place.
  function guide() {
    if (!window.NTCoach?.owns("tycoon2") || s.season !== 1 || s.day !== 1 || s.pick) return;
    const m = R.bestMove(s); if (!m) return; save.tips.drag = 1;
    const lit = R.cover(m.kind, m.rot, m.at).map(i => s.tiles.findIndex((k, h) => R.HOMES.has(k) && R.door(h) === i)).find(h => h >= 0);
    const door = lit !== undefined ? R.door(lit) : m.at, cells = R.cover(m.kind, m.rot, m.at);
    window.NTCoach.run("tycoon2", [
      {at: "#lit-pill", text: "Your goal: light up the town. Every home you light counts, and enough of them earn three stars.", pup: "pooch"},
      {at: () => target(lit !== undefined ? [lit, door] : door), text: "A home lights up when your line runs past its front door, the side with the welcome mat.", pup: "mack", pad: 4},
      {at: () => document.querySelectorAll(".t2-card")[m.card], text: "Pick this card.", until: "tap", pup: "pooch"},
      {at: () => target(cells), text: "Now tap the town right here to put it down.", pad: 4, pup: "mack",
        until: next => { if (ghost) ghost.rot = m.rot; hint = {kind: m.kind, rot: m.rot, at: m.at, until: now() + 600}; const id = setInterval(() => { if (ghost && ghost.valid && ghost.at === m.at) { clearInterval(id); next(); } }, 120); return () => clearInterval(id); }},
      {at: "#btn-place", text: "Pieces must touch the Depot or your other lines. Press Place!", until: "tap", pup: "pooch"}
    ]);
  }
  // The second half, after the first piece lands: pieces per day, the next hand, hints and wrenches.
  function guideMore(tries = 0) {
    if (!window.NTCoach?.owns("tycoon2more") || s.season !== 1) return;
    // Waits for the first half to finish its closing cheer (or gives up if it never ran).
    if (window.NTCoach.owns("tycoon2")) { if (tries < 20) setTimeout(() => guideMore(tries + 1), 500); return; }
    window.NTCoach.run("tycoon2more", [
      {at: "#today", text: "You get two pieces a day, never enough for every home. The dots show what's left, and Next shows the cards coming.", pup: "pooch"},
      {at: "#btn-hint", text: "Stuck? The bulb shows a good move. You get three in each town.", pup: "mack"},
      {at: ".t2-wr", text: "Light a whole street, or a home with a gold star, to earn wrenches. They swap cards or buy one more piece.", pup: "pooch"}
    ], {delay: 900});
  }

  // ---------------------------------------------------------------- placing
  async function placeNow() {
    if (phase !== "pick" || !ghost) return;
    if (!ghost.valid) { sfx.nope(); J()?.shake?.($("btn-place")); say(R.cover(ghost.kind, ghost.rot, ghost.at)?.some(i => !R.GROUNDS.has(s.tiles[i]) || D.net.has(i) || D.rnet.has(i)) ? "Pieces go on open ground, streets and bridges." : "It needs to touch your lines. Start from the Depot!", "pooch"); return; }
    const {kind, rot, at} = ghost; ghost = null; hint = null; phase = "busy"; const lightsBefore = D.score; const res = R.place(s, kind, rot, at); persist();
    $("cards").classList.add("busy"); buttons(); await celebrate(res, lightsBefore); $("cards").classList.remove("busy");
    // Nothing left to do today (every home decided, or the town is full): straight to the drive.
    if (!res.endOfDay && (R.allDecided(s) || R.full(s))) { s.pick = R.picksToday(s); res.endOfDay = true; persist(); say(R.allDecided(s) ? "Every home is taken care of. Let's drive!" : "The town is full. Let's drive!", "pooch"); await wait(400); }
    if (res.endOfDay) { phase = "ready"; renderTray(); if (!tipOnce("drive", `That's today's pieces. Hop in and drive, or spend ${R.EXTRA_COST} wrenches on one more piece.`, "pooch")) say(pickLine(DRIVE_LINES), "pooch"); }
    else { phase = "pick"; R.deal(s); persist(); renderTray(true); guideMore(); if (R.full(s)) { s.pick = R.picksToday(s); phase = "ready"; persist(); renderTray(); say("The town is full. Let's drive!", "pooch"); } }
  }
  const LIT_LINES = ["Look at them glow!", "Lights on!", "The street is waking up!", "Hello, neighbours!"], NONE_LINES = ["No homes yet. Run lines past front doors, the side that faces you.", "Getting closer! Front doors are where the welcome mats are."], DRIVE_LINES = ["Truck's warm. Let's go!", "Road trip time!", "Seat belts on, Mack!"];
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const pickLine = a => a[Math.floor(Math.random() * a.length)];
  // The juice for one placement: poles spring up one by one, then each new home pops, chimes higher and floats a +1.
  async function celebrate(res, before) {
    const t = now(), order = res.cells.slice().sort((a, b) => Math.min(...R.around(a).map(j => D.all.has(j) ? 0 : 9)) - Math.min(...R.around(b).map(j => D.all.has(j) ? 0 : 9)));
    order.forEach((i, n) => { anim.poles.set(i, t + n * .09); setTimeout(() => { sfx.thunk(n); for (let k = 0; k < 5 && !reduced(); k++) spawn({kind: "puff", X: TX(R.col(i)) + (Math.random() - .5) * .3, Z: R.row(i) + POLE_Z + .05, Y: .02, vX: (Math.random() - .5) * .6, vY: .25, ttl: .6, size: .06, col: [235, 220, 190]}); }, n * 90); });
    refresh(); shown = before; $("lit").textContent = before; cam.kick = 1;
    await wait(order.length * 90 + 220);
    const lit = res.lit.slice().sort((a, b) => Math.min(...res.cells.map(c => R.dist(c, a))) - Math.min(...res.cells.map(c => R.dist(c, b))));
    for (let n = 0; n < lit.length; n++) { const h = lit[n]; anim.homes.set(h, now()); burstAt(h, TEAL, 10); floatText(h, "+1", [255, 245, 200]); sfx.chime(n); shown = before + n; J()?.countUp?.($("lit"), before + n, before + n + 1, 200); J()?.hop?.($("lit-pill")); await wait(150); }
    shown = D.score; hud();
    if (lit.length >= 5) { J()?.praise?.("Amazing!", toClient(W / 2, H * .35)); J()?.play?.("win"); } else if (lit.length >= 3) { J()?.praise?.(lit.length === 3 ? "Nice!" : "Great!", toClient(W / 2, H * .35)); }
    if (res.folks.length) { for (const f of res.folks) { const h = lit.find(i => s.folks[i] === f); sfx.fanfare(); for (let k = 0; k < 24 && !reduced(); k++) spawn({kind: "confetti", X: TX(R.col(h)), Z: R.row(h) + .5, Y: 1, vX: (Math.random() - .5) * 2, vZ: (Math.random() - .5), vY: 1.5 + Math.random() * 2, g: -3.5, ttl: 1.6, size: Math.random(), col: [[255, 201, 74], [34, 203, 182], [246, 184, 203], [124, 107, 196]][k % 4]});
        burstAt(h, GOLD, 14, 1.4); floatText(h, `+${R.FOLK_WRENCHES} wrenches`, [255, 220, 120], 1.5); const [fx, fy] = P(TX(R.col(h)), R.row(h) + .5, .8); J()?.fly?.(toClient(fx, fy), $("wr").parentElement, {kind: "star", count: 2}); say(R.FOLKS[f].line, "pooch", "folk"); await wait(900); } }
    else if (lit.length) say(pickLine(LIT_LINES), lit.length > 2 ? "pooch" : "mack");
    else if (!res.streets.length) say(NONE_LINES[Math.min(1, (save.tips.none = (save.tips.none || 0) + 1) - 1)], "mack");
    for (const g of res.streets) { sfx.street(); g.forEach((h, k) => setTimeout(() => { burstAt(h, GOLD, 6); anim.hop.set(h, now()); }, k * 80)); say(`Whole street lit! +${R.STREET_WRENCHES} wrenches`, "mack", "folk");
      const mid = g[Math.floor(g.length / 2)], [x, y] = P(TX(R.col(mid)), R.row(mid) + .5, .6); J()?.fly?.(toClient(x, y), $("wr").parentElement, {kind: "star", count: 2}); await wait(700); }
    refresh();
  }

  // ---------------------------------------------------------------- the drive, night and morning
  // A path along the player's own lines from one tile to another (breadth first), as tile indexes.
  function route(from, to) { const own = D.all, prev = new Map([[from, -1]]), q = [from]; while (q.length) { const i = q.shift(); if (i === to) break; for (const j of R.around(i)) if (own.has(j) && !prev.has(j)) { prev.set(j, i); q.push(j); } } if (!prev.has(to)) return [from]; const out = []; for (let i = to; i >= 0; i = prev.get(i)) out.unshift(i); return out; }
  async function drive() {
    if (phase !== "ready") return; phase = "drive"; renderTray(); J()?.play?.("whoosh");
    const today = s.log.filter(e => e.day === s.day).flatMap(e => R.cover(e.kind, e.rot, e.at)), lights = new Set(s.log.filter(e => e.day === s.day).length ? s.owned : []);
    let stops = today.slice(), at = s.depot, tiles = [s.depot]; while (stops.length) { stops.sort((a, b) => R.dist(at, a) - R.dist(at, b)); const nx = stops.shift(), seg = route(at, nx); tiles.push(...seg.slice(1)); at = nx; stops = stops.filter(i => !tiles.includes(i)); if (tiles.length > 40) break; }
    const rand = R.rng(s.seed + s.day * 17); pickup = today.length ? today[Math.floor(rand() * today.length)] : -1;
    const pts = tiles.map(i => [TX(R.col(i)), R.row(i) + .62]); pts.unshift([TX(R.col(s.depot)) + 1.05, R.row(s.depot) + .62]);
    truck.on = true; truck.X = pts[0][0]; truck.Z = pts[0][1]; truck.dir = -1;
    const segs = []; let total = 0; for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); segs.push(d); total += d; }
    const ms = clamp(total / 2.6 * 1000, 1800, 8000), tod0 = tod; let lastTile = -1, putt = 0, waved = new Set();
    if (!reduced()) cam.ts = 1.28;
    await tween(ms, p => { let d = p * total, k = 0; while (k < segs.length - 1 && d > segs[k]) { d -= segs[k]; k++; } const a = pts[k], b = pts[k + 1] || a, u = segs[k] ? clamp(d / segs[k]) : 1;
      const nx = lerp(a[0], b[0], u), nz = lerp(a[1], b[1], u); if (Math.abs(b[0] - a[0]) > .01) truck.dir = b[0] > a[0] ? 1 : -1; truck.X = nx; truck.Z = nz; tod = lerp(tod0, .86, p);
      const [sx, sy] = P(nx, nz, .3); cam.tx = sx; cam.ty = sy - L.U * .2;
      if (performance.now() - putt > 170) { putt = performance.now(); sfx.putt(); if (!reduced()) spawn({kind: "puff", X: nx - truck.dir * .3, Z: nz, Y: .05, vX: -truck.dir * .3, vY: .2, ttl: .6, size: .05, col: [230, 225, 210]}); }
      const tile = tiles[Math.min(tiles.length - 1, k + (u > .5 ? 1 : 0))]; if (tile !== lastTile) { lastTile = tile;
        s.tiles.forEach((kk, h) => { if (R.HOMES.has(kk) && R.door(h) === tile && lights.has(h) && !waved.has(h)) { waved.add(h); anim.hop.set(h, now()); spawn({kind: "heart", X: TX(R.col(h)), Z: R.row(h) + .5, Y: .9, vY: .6, ttl: 1.2}); note(SCALE[(waved.size + 3) % SCALE.length], {dur: .25, vol: .08}); } });
        if (tile === pickup) { pickup = -1; s.wrenches++; burstAt(tile, GOLD, 14); spawn({kind: "wrench", X: TX(R.col(tile)), Z: R.row(tile) + .5, Y: .5, vY: 1.6, ttl: .9}); floatText(tile, "+1 wrench", [255, 220, 120], 1); sfx.street(); const [x, y] = P(TX(R.col(tile)), R.row(tile) + .5, .5); J()?.fly?.(toClient(x, y), $("wr").parentElement, {kind: "star", count: 1}); hud(); } } }, t => t);
    pickup = -1; cam.ts = 1; cam.tx = W / 2; cam.ty = H / 2;
    await tween(1000, p => { tod = lerp(.86, 1, p); });
    truck.on = false; sfx.night();
    s.owned.forEach((h, n) => setTimeout(() => { if (!reduced()) spawn({kind: "spark", X: TX(R.col(h)), Z: R.row(h) + .5, Y: .55, vY: .4, ttl: .8, size: .07, col: [255, 230, 150]}); }, n * 40));
    banner("Night falls", `${D.score} homes shining`);
    await wait(1300);
    // Zoomly's turn.
    const res = R.endDay(s); persist();
    if (res.rival.cells.length) { const t0 = now(); res.rival.cells.forEach((i, n) => { anim.rpoles.set(i, t0 + n * .35); setTimeout(() => { sfx.rival(); burstAt(i, PURPLE, 6, .7); }, n * 350); });
      refresh(); await wait(res.rival.cells.length * 350 + 300);
      for (const h of res.rival.claimed) { anim.claims.set(h, now()); burstAt(h, PURPLE, 10); floatText(h, "Zoomly!", [215, 190, 255]); sfx.rival(); await wait(260); }
      if (res.rival.claimed.length) { const names = res.rival.claimed.filter(h => s.folks[h]).map(h => R.FOLKS[s.folks[h]].name); say(names.length ? `Oh no, Zoomly reached ${names[0]} first!` : `Zoomly reached ${res.rival.claimed.length} home${res.rival.claimed.length > 1 ? "s" : ""} first. Let's be quicker!`, "mack", "bad"); }
      else say("Zoomly is creeping closer. Get to the homes first!", "mack", "bad");
      refresh(); await wait(1200);
    }
    if (res.done) return finish();
    // Morning.
    sfx.morning(); await tween(1200, p => { tod = lerp(1, 1.3, p); }); tod = 0;
    refresh(); const def = R.seasonDef(s.season);
    if (res.wave) { banner("Speed Wave!", "Movie night! Far homes go slow."); J()?.play?.("slam"); await wait(500); const slow = D.slow.size; say(slow ? `Everyone's streaming! ${slow} home${slow > 1 ? "s are" : " is"} too far down the line and went slow. A booster fixes that.` : `Everyone's streaming, and your lines keep up. No slow homes! Keep new lines within ${R.SLOW_DIST} poles of the Depot or a booster.`, "pooch", slow ? "bad" : "folk"); D.slow.forEach(h => { burstAt(h, [255, 180, 60], 6); floatText(h, "Slow!", [255, 210, 140]); }); }
    else if (def.rival && s.day === 2) { banner("Zoomly is here!", "They grow every night"); sfx.rival(); say("Zoomly's van just rolled in. Tonight they start running lines. Homes they reach first are theirs!", "mack", "bad"); }
    else { banner("Day " + s.day, s.day === def.days ? "Last day!" : `${def.days - s.day + 1} days to go`); if (def.waves.includes(s.day + 1)) say("Mack heard a Speed Wave is coming tomorrow. Boosters are in the deck!", "mack"); else say(s.day === def.days ? "Last day. Make it count!" : "Good morning! Fresh pieces.", "pooch"); }
    phase = "pick"; R.deal(s); persist(); renderTray(true);
  }

  // ---------------------------------------------------------------- season end and towns
  function starRow(n, cls) { return `<div class="${cls}">${[0, 1, 2].map(k => `<span class="${k < n ? "got" : ""}" style="animation-delay:${.25 + k * .35}s"><svg width="100%" height="100%"><use href="#i-star"/></svg></span>`).join("")}</div>`; }
  function finish() {
    phase = "results"; renderTray(); const n = R.stars(s), def = R.seasonDef(s.season), key = s.season || "endless", prev = save.best[key] || 0;
    save.best[key] = Math.max(prev, n); if (s.season && n >= 1) save.unlocked = Math.max(save.unlocked, s.season + 1); if (!s.season) save.endless = (save.endless || 1) + 1; persist();
    track("level_complete", {level: s.season || 100, moves: D.score, kind: s.season ? "town" : "endless"});
    const met = Object.entries(s.folks).filter(([h]) => D.owned.has(+h)).map(([, f]) => R.FOLKS[f].name);
    const next = s.season && s.season < R.SEASONS.length ? R.SEASONS[s.season] : null, title = n === 3 ? `${def.name} is glowing!` : n ? `${def.name} lit up!` : `${def.name} needs you`;
    sheet(`<div class="t2-cheer" aria-hidden="true"><img src="/images/companions/mack-cheer.webp" alt=""><img src="/images/companions/pooch-cheer.webp" alt=""></div><h2 id="panel-title">${s.season ? title : "Endless town done!"}</h2>${starRow(n, "t2-bigstars")}<p>${n === 3 ? "Every star! Mack and Pooch are doing zoomies." : n ? `${def.stars[Math.min(2, n)] - D.score > 0 ? `${def.stars[n] - D.score} more home${def.stars[n] - D.score > 1 ? "s" : ""} for the next star.` : ""}` : `Light ${def.stars[0]} homes for a star.`}</p>
      <div class="t2-result"><div><b>${D.score}</b>homes lit</div>${def.rival ? `<div><b>${s.claimed.length}</b>to Zoomly</div>` : ""}<div><b>${s.wrenches}</b>wrenches</div></div>${met.length ? `<p>You helped ${met.join(" and ")}!</p>` : ""}
      <div class="t2-row"><button class="t2-btn" id="r-again">Play again</button><button class="t2-btn go" id="r-next">${next && n >= 1 ? "Next town" : !s.season || save.unlocked > R.SEASONS.length ? "New town" : "Towns"}</button></div>`);
    $("r-again").onclick = () => { close(); startSeason(s.season); };
    $("r-next").onclick = () => { close(); if (next && n >= 1) startSeason(next.id); else if (!s.season || save.unlocked > R.SEASONS.length) startSeason(0); else towns(); };
    setTimeout(() => { for (let k = 0; k < n; k++) setTimeout(() => sfx.star(k), 250 + k * 350); if (n) { J()?.burst?.({x: innerWidth / 2, y: innerHeight * .35}, {big: true, count: 18, size: 12}); } }, 60);
    say(n === 3 ? "Best. Town. Ever!" : n ? "We did it! Want another go?" : "Let's try again. Aim for the front doors!", n ? "pooch" : "mack");
  }
  function sheet(html) { const sh = $("sheet"); $("panel").innerHTML = html; sh.hidden = false; setTimeout(() => ($("panel").querySelector(".go") || $("panel").querySelector("button"))?.focus(), 50); }
  function close() { $("sheet").hidden = true; }
  function towns() {
    const rows = R.SEASONS.map(d => { const open = save.unlocked >= d.id; return `<button class="t2-town" data-s="${d.id}" ${open ? "" : "disabled"}><span class="n">${d.id}</span><span><b>${d.name}</b><small>${open ? d.intro : "Earn a star in the town before"}</small></span>${starRow(save.best[d.id] || 0, "st")}</button>`; }).join("");
    const endless = save.unlocked > R.SEASONS.length;
    sheet(`<h2 id="panel-title">Towns</h2><p>Each town adds one new idea.</p><div class="t2-towns">${rows}<button class="t2-town" data-s="0" ${endless ? "" : "disabled"}><span class="n">∞</span><span><b>Endless towns</b><small>${endless ? "A brand new town every time" : "Finish Hilltop Heights first"}</small></span></button></div>
      <div class="t2-row">${s && !s.done ? '<button class="t2-btn go" id="t-keep" style="grid-column:1/-1">Keep playing</button>' : ""}</div>`);
    $("panel").querySelectorAll(".t2-town").forEach(b => b.onclick = () => { close(); startSeason(+b.dataset.s); });
    $("t-keep") && ($("t-keep").onclick = close);
  }
  function help() {
    sheet(`<h2 id="panel-title">How to play</h2><ul class="t2-help"><li><b>1</b>Pick one of the three cards. You can see the next three coming.</li><li><b>2</b>Tap the town to put it down. Drag to slide it, tap it to turn it, then press Place. It has to touch your lines.</li>
      <li><b>3</b>A home lights up when a line runs past its front door (the side facing you). A tower lights the homes in the eight tiles around it.</li><li><b>4</b>You get two pieces a day, and never enough for every home, so choose your streets. Then drive the truck. At night Zoomly grows too, and homes they reach first are theirs.</li>
      <li><b>5</b>Whole streets and townsfolk earn wrenches. Spend them to swap cards or buy one more piece today.</li><li><b>6</b>Speed Waves make far homes slow. A booster makes lines fast again.</li></ul><div class="t2-row"><button class="t2-btn go" id="h-ok" style="grid-column:1/-1">Let's play</button></div>`);
    $("h-ok").onclick = close;
  }

  // ---------------------------------------------------------------- starting
  // Starts a town fresh: dawn over the board, the town's name, its one new idea, and the first hand.
  async function startSeason(n) {
    const seed = n ? undefined : 5000 + (save.endless || 1) * 37; s = R.newSeason(n, seed); ghost = null; pickup = -1; for (const m of Object.values(anim)) m.clear(); parts.length = 0; shown = 0; starsShown = 0;
    $("bar").querySelectorAll(".t2-star").forEach(e => e.remove()); refresh(); persist(); phase = "busy"; renderTray();
    track("level_start", {level: n || 100}); tod = 1;
    const def = R.seasonDef(n); sfx.morning(); banner(n ? def.name : "A new town", n ? `Town ${n}` : "Endless");
    await tween(1300, p => { tod = lerp(1, 1.3, p); }); tod = 0;
    say(def.intro, "mack"); phase = "pick"; R.deal(s); persist(); renderTray(true); guide();
  }
  // Picks up a town left part-way: everything already built is shown finished.
  function resume() {
    s = save.run; refresh(); shown = D.score; starsShown = R.stars(s); tod = 0; hud();
    if (s.pick >= R.picksToday(s)) { phase = "ready"; say("Welcome back! The truck's ready.", "pooch"); }
    else { phase = "pick"; if (!s.hand.length) R.deal(s); say("Welcome back! Let's keep going.", "pooch"); }
    renderTray(true);
  }

  // ---------------------------------------------------------------- input
  let down = null;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // Fingers cover what they touch, so while dragging on a touch screen the piece rides a little above the finger
  // (a tap puts it right where the finger lands).
  const aim = (e, [x, y]) => tileAt(x, y - (e.pointerType === "touch" ? L.U * .55 : 0));
  canvas.addEventListener("pointerdown", e => { if (phase !== "pick") return; const p = pos(e), tile = aim(e, p), raw = tileAt(...p); canvas.setPointerCapture?.(e.pointerId);
    if (!ghost) { if (raw >= 0 && R.HOMES.has(s.tiles[raw]) && s.folks[raw]) say(`${cap(R.FOLKS[s.folks[raw]].name)} lives here. Light this home to help!`, "pooch"); else if (raw >= 0) say("Pick a piece from the cards first.", "mack"); return; }
    down = {tile: raw, on: ghostCells().includes(raw), moved: false, t: performance.now()};
    // Tapping a hint's gold tiles with its card in hand puts the piece exactly there.
    if (!down.on && hint && now() < hint.until && ghost.kind === hint.kind && (R.cover(hint.kind, hint.rot, hint.at) || []).includes(raw)) { ghost.rot = hint.rot; ghost.at = hint.at; check(); sfx.thunk(0); cam.kick = .4; down.moved = true; return; }
    if (!down.on) { moveGhost(raw >= 0 ? raw : tile); down.moved = true; } });
  canvas.addEventListener("pointermove", e => { if (!down || !ghost) return; const tile = aim(e, pos(e)); if (tile >= 0 && tile !== down.tile) { down.moved = true; moveGhost(tile); down.tile = tile; } });
  canvas.addEventListener("pointerup", () => { if (down && ghost && down.on && !down.moved && performance.now() - down.t < 450) rotate(); down = null; });
  canvas.addEventListener("pointercancel", () => { down = null; });
  canvas.tabIndex = 0;
  document.addEventListener("keydown", e => { if (!$("sheet").hidden) { if (e.key === "Escape") close(); return; } if (phase !== "pick") { if (phase === "ready" && e.key === "Enter") drive(); return; }
    if (["1", "2", "3"].includes(e.key)) pick(+e.key - 1); else if (ghost && e.key.startsWith("Arrow")) { e.preventDefault(); if (ghost.at < 0) { moveGhost(s.depot - COLS, true); sfx.tick(); return; } const c = R.col(ghost.at) + (e.key === "ArrowRight") - (e.key === "ArrowLeft"), r = R.row(ghost.at) + (e.key === "ArrowDown") - (e.key === "ArrowUp"); if (c >= 0 && r >= 0 && c < COLS && r < ROWS) { ghost.at = R.idx(c, r); const cv = R.cover(ghost.kind, ghost.rot, ghost.at); if (!cv) { ghost.at = R.idx(clamp(c - 1, 0, COLS - 1), clamp(r - 1, 0, ROWS - 1)); } check(); sfx.tick(); } }
    else if (ghost && (e.key === "r" || e.key === "R" || e.key === " ")) { e.preventDefault(); rotate(); } else if (ghost && e.key === "Enter") placeNow(); });
  $("btn-rotate").onclick = rotate; $("btn-place").onclick = () => { J()?.press?.($("btn-place")); placeNow(); };
  $("btn-swap").onclick = () => { if (phase !== "pick") return; if (R.reroll(s)) { ghost = null; J()?.play?.("flip"); persist(); renderTray(true); hud(); say("Fresh cards!", "pooch"); } };
  $("btn-extra").onclick = buyExtra; $("btn-hint").onclick = showHint; $("btn-towns").onclick = towns; $("btn-help").onclick = help;
  $("sheet").addEventListener("click", e => { if (e.target === $("sheet") && phase !== "results") close(); });
  const soundBtn = $("btn-sound"), syncSound = () => soundBtn.setAttribute("aria-pressed", J()?.sound?.on() !== false ? "true" : "false");
  soundBtn.onclick = () => { J()?.sound?.set(!(J()?.sound?.on())); syncSound(); }; window.addEventListener("nt:sound", syncSound); syncSound();
  addEventListener("resize", () => { cam.set = false; layout(); }); if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(canvas);

  // ---------------------------------------------------------------- go
  layout(); requestAnimationFrame(frame);
  track("game_start", {});
  if (save.run && !save.run.done && save.run.tiles) resume(); else if (save.run && save.run.done) { startSeason(Math.min(save.unlocked, R.SEASONS.length)); } else startSeason(1);
  // Test hooks: the town and phase, put the piece in hand at a tile, and the rest of the loop.
  window.NT2 = {put: (at, rot = 0) => { if (!ghost) return false; ghost.rot = rot; ghost.at = at; check(); return ghost.valid; }, buyExtra, state: () => s, phase: () => phase, ghost: () => ghost, D: () => D, pick, rotate, place: placeNow, drive, setTod: v => { tod = v; }, start: startSeason, tileAt, P: (c, r) => P(TX(c), r + .5)};
})();
