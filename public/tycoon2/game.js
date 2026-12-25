// Network Tycoon 2: the page. Rules live in rules.js (window.NT2Rules) and levels in levels.js
// (window.NT2Levels). This file draws the town as a 2.5D diorama on one canvas (a flat three-quarter view, so every
// tile is the same size and shapes on the town match the cards; buildings with fronts and roofs, soft shadows,
// additive glows), runs the pick / place / undo loop and the Power-on finale at dusk, and adds the juice: poles that
// spring up, chiming homes, rings, sparkles and the shared NTJuice kit for the HUD. Reduced motion keeps every beat
// but swaps big motion for short fades. Test hooks: window.NT2.
(() => {
  "use strict";
  const R = window.NT2Rules, LEVELS = window.NT2Levels || [], J = () => window.NTJuice, doc = document.documentElement, $ = id => document.getElementById(id);
  // posing: a still picture is being drawn (a postcard), so nothing sways or hops.
  let posing = false; let COLS = 7, ROWS = 9; const SAVE_KEY = "networkTycoon2", TAU = Math.PI * 2;
  const reduced = () => posing || doc.classList.contains("pref-reduced-motion") || doc.dataset.portfolioMotion === "reduce";
  const track = (e, p) => { try { window.ntTrack?.(e, p); } catch {} };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const backOut = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 260) : ms));
  // A tween on the next animation frames; resolves when done. Reduced motion shortens it.
  const tween = (ms, f, ease = easeInOut) => new Promise(res => { ms = reduced() ? Math.min(ms, 250) : ms; const t0 = performance.now(); const step = now => { const p = clamp((now - t0) / ms); f(ease(p)); if (p < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });

  // ---------------------------------------------------------------- save
  // The save: best stars per level, wishes granted, the last level played, which tips have been shown, and days: the
  // Town of the Day results by date ({s: stars, w: wish granted, t: lit on its own day}); cards: postcards kept from levels
  // lit in par; pics: the towns whose big picture has been shown. (Version 1 saves were the
  // older day-by-day game; they are left alone and the puzzle starts fresh.)
  function load() { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); if (v && v.v === 2) return Object.assign(blank(), v); } catch {} return blank(); }
  function blank() { return {v: 2, stars: {}, wishes: {}, days: {}, cards: {}, pics: {}, last: null, tips: {}}; }
  let save = load(), s = null;
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

  // ---------------------------------------------------------------- colour
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const css = (c, a = 1) => a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  const GREY = hex("#cdc7bb"), WARM = hex("#ffe08a"), TEAL = hex("#22cbb6"), GOLD = hex("#ffc94a"), PURPLE = hex("#9a6ae0"), CORAL = hex("#e24b4a");
  const WALLS = ["#fff2dc", "#fde0c8", "#e2f0e2", "#ebe3f5", "#fff1b8", "#dcebf5", "#f9d6d0"].map(hex), ROOFS = ["#d8694a", "#c45b44", "#5f7ea8", "#4f9a86", "#b8674a"].map(hex), AWN = ["#e2574c", "#3d8f9f", "#e0a63c", "#7d6bc4"].map(hex);
  // The sky through a day: [time, sky top, horizon, how dark the world is]. 1 is night; 1.15 dawn; 1.3 wraps to 0.
  const SKY = [[0, "#2e82e4", "#b0dcf8", 0], [.55, "#3c80d6", "#cadcec", 0], [.75, "#42428e", "#ff8e5e", .18], [.9, "#1e1e52", "#724872", .6], [1, "#080c22", "#1a2046", .86], [1.15, "#3e62ac", "#fcaa7a", .3], [1.3, "#2e82e4", "#b0dcf8", 0]].map(([t, a, b, n]) => [t, hex(a), hex(b), n]);
  let tod = 0; // time of day
  // In dark mode the town is played at dusk (.86): the day never comes, and a win still runs on into the night and back.
  const dusk = () => !posing && document.documentElement.classList.contains("dark-mode");
  function sky() { const t0 = clamp(tod, 0, 1.3), t = !dusk() ? t0 : t0 > 1 ? lerp(1, .86, (t0 - 1) / .3) : Math.max(t0, .86); let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < t) i++; const a = SKY[i], b = SKY[i + 1], p = (t - a[0]) / (b[0] - a[0] || 1); return {top: mix(a[1], b[1], p), hor: mix(a[2], b[2], p), night: lerp(a[3], b[3], p)}; }

  // ---------------------------------------------------------------- layout and projection
  const canvas = $("scene"); let ctx = canvas.getContext("2d"); // (swapped while a postcard or a town picture is drawn)
  let W = 390, H = 440, dpr = 1;
  const L = {};
  // Fits the board to the stage in a flat three-quarter view: every tile the same size, rows a little shorter than
  // they are wide, buildings rising toward the top of the screen.
  const DEPTH = .74, RISE = .9;
  // Quality: on a device that can't keep up (frames slower than about 35 a second for two seconds), the town is drawn
  // at a lower resolution, without cloud shadows and pollen. busy: when something last moved or the player acted; a
  // still town redraws at half rate to save battery.
  const Q = {low: false, slow: 0, busy: 0, n: 0};
  function layout() {
    const r = canvas.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(200, r.height); dpr = Math.min(Q.low ? 1.25 : 2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); fit();
    cam.fx = cam.tx = W / 2; cam.fy = cam.ty = H / 2; cam.s = cam.ts = 1;
  }
  // Works out the tile size and where the board sits, for a stage W by H.
  function fit() {
    const U = Math.min((W - 16) / COLS, (H - 16) / (ROWS * DEPTH + 1.2 + .42)), boardH = ROWS * DEPTH * U, front = .42 * U, spare = H - (boardH + front + U * 1.2);
    const topY = U * 1.05 + Math.max(0, spare) * .55;
    Object.assign(L, {U, V: DEPTH * U, cx: W / 2, topY, bottomY: topY + boardH, front});
  }
  // World (X across from the middle, Zr rows from the far edge, Y up, all in tiles) to screen [x, y, pixels per tile].
  const P = (X, Zr, Y = 0) => [L.cx + X * L.U, L.topY + Zr * L.V - Y * L.U * RISE, L.U];
  const X0 = c => c - COLS / 2, TX = c => c - COLS / 2 + .5;
  const cam = {fx: 195, fy: 220, s: 1, tx: 195, ty: 220, ts: 1, kick: 0, set: false};
  const unCam = (x, y) => [(x - W / 2) / cam.s + cam.fx, (y - H / 2) / cam.s + cam.fy];
  const toClient = (x, y) => { const r = canvas.getBoundingClientRect(); return {x: r.left + (x - cam.fx) * cam.s + W / 2, y: r.top + (y - cam.fy) * cam.s + H / 2}; };
  // The tile under a point on the canvas (CSS px), or -1.
  function tileAt(sx, sy) { const [x, y] = unCam(sx, sy), c = Math.floor((x - L.cx) / L.U + COLS / 2), r = Math.floor((y - L.topY) / L.V); return c >= 0 && r >= 0 && c < COLS && r < ROWS ? R.idx(c, r) : -1; }

  // ---------------------------------------------------------------- derived state
  // Sets and distances the drawing needs, rebuilt after every change to the town.
  let D = {};
  // look: the tiles as drawn, with a raised bridge as water until it has come down.
  function refresh() { derive(); hud(); }
  function derive() {
    R.use(s); const net = new Set(s.net), {lit, dim} = R.light(s), mark = k => new Set(s.tiles.map((t, i) => k.includes(t) ? i : -1).filter(i => i >= 0));
    D = {net, all: new Set([s.depot, ...s.net]), rnet: mark("ZR"), owned: lit, claimed: mark("h"), towers: new Set(s.towers), boosts: new Set(s.boosts),
      look: s.tiles.map(k => k === "V" ? s.bridge ? "B" : "W" : k), street: mark(s.bridge ? "=BZV" : "=BZ"), dist: R.lineDistance(s), slow: dim, reach: s.L.reach || 0, score: lit.size, total: R.total(s), via: null, ins: new Set(), stands: new Set(), ring: new Set()};
    if (R.special(s)) { const ch = R.chain(s); Object.assign(D, {via: ch.via, ins: ch.ins, stands: ch.stands, ring: ringOf(ch.ins, D.all)}); }
  }
  // The line tiles that go around the tiles inside a loop.
  const ringOf = (ins, own) => new Set([...own].filter(i => [...ins].some(j => Math.max(Math.abs(R.col(i) - R.col(j)), Math.abs(R.row(i) - R.row(j))) === 1)));
  const anim = {bridge: new Map(), stands: new Map(), bloom: new Map(), poles: new Map(), homes: new Map(), claims: new Map(), rpoles: new Map(), hop: new Map()};
  const now = () => performance.now() / 1000;
  // Every building's look, picked from its tile so it never changes.
  const look = i => { const h = (i * 2654435761) >>> 0; return {wall: WALLS[h % WALLS.length], roof: ROOFS[(h >>> 5) % ROOFS.length], awn: AWN[(h >>> 9) % AWN.length], tall: .46 + ((h >>> 13) % 5) * .025, chim: (h >>> 17) % 3 === 0}; };

  // ---------------------------------------------------------------- painted art (art batch 8)
  // design/art/toon-repaint-batch8-nt2.md. List a file here once it is in public/images/tycoon2/ (without .webp);
  // anything not listed is drawn in code. Sizes: each picture's width in tiles, where its feet sit (share of its
  // height from the top), and for line parts where the cable socket is (share of its height from the top).
  const NT2_PAINTED = ["house-a-off", "house-a-on", "house-b-off", "house-b-on", "house-c-off", "house-c-on", "shop-off", "shop-on", "depot", "zoomly-depot", "pole", "pole-on", "zoomly-pole", "tower", "booster", "tree-a", "tree-b",
    "tile-grass-a", "tile-grass-b", "tile-street-straight", "tile-street-cross", "tile-water", "tile-bridge", "board-edge", "fx-spark", "fx-flare", "fx-beam", "fx-ring", "wish-biscuit", "wish-flower-a", "wish-flower-b", "wish-flower-c", "stall-off", "stall-on", "garden-off", "garden-on", "watermill-off", "watermill-on", "watermill-wheel", "inventor-off", "inventor-on", "bridge-up", "bridge-down", "party-bunting", "party-table", "party-balloons",
    ...["two", "three", "four", "corner", "ell", "tee", "zig", "tower", "boost"].map(k => "card-" + k)];
  // plug: where the drop cable meets the wall (share of width, share of height from the top).
  const SP = {"house-a": {w: 1.14, foot: .84, plug: [.27, .7], chim: [.3, .18]}, "house-b": {w: .98, foot: .955, plug: [.2, .74], top: .05, chim: [.27, .065]}, "house-c": {w: 1.08, foot: .8, plug: [.2, .64], top: .13, chim: [.28, .21]}, shop: {w: 1.04, foot: .865, plug: [.14, .66], top: .1, chim: [.27, .14]},
    depot: {w: 1.22, foot: .955, socket: .55}, "zoomly-depot": {w: 1.2, foot: .955}, "tree-a": {w: .86, foot: .86}, "tree-b": {w: .8, foot: .92},
    pole: {w: .5, foot: .9, socket: .185}, "zoomly-pole": {w: .5, foot: .875, socket: .22}, tower: {w: .78, foot: .86, socket: .75}, booster: {w: .56, foot: .92, socket: .2}, stall: {w: 1.12, foot: .97}, garden: {w: 1.04, foot: .985}, watermill: {w: 1.08, foot: .95, chim: [.255, .03]}, inventor: {w: 1.12, foot: .96, chim: [.77, .02]}, "bridge-up": {w: 1.06, foot: .97}};
  // A card picture that arrives after the tray was drawn repaints the cards showing it.
  const ART = {}; for (const n of NT2_PAINTED) { const im = new Image(); im.decoding = "async"; if (n.startsWith("card-")) im.onload = () => document.querySelectorAll(`canvas[data-k="${n.slice(5)}"]`).forEach(cv => cardArt(cv, cv.dataset.k)); im.src = `/images/tycoon2/${n}.webp`; ART[n] = im; }
  const art = n => { const im = ART[n]; return im && im.complete && im.naturalWidth ? im : null; };
  const spec = n => SP[n] || SP[n.replace(/-(on|off)$/, "")] || SP[n.split("-")[0]] || {w: .9, foot: .94};
  // Each town's own colours. Only greens change (hue turned in degrees, saturation and brightness scaled), so soil,
  // water, roads, homes and skies stay as painted: Maple Hollow spring green, Riverbend deep emerald, Tower Hill golden
  // meadow, Lantern Ridge autumn amber, Zoomly's Turf mint. Trees follow their town (autumn orange, Zoomly purple).
  const TINT = {2: {h: 26, s: 1.08, l: .9}, 3: {h: -26, s: .95, l: 1.05}, 4: {h: -46, s: 1.12, l: 1.07}, 5: {h: 42, s: .78, l: 1.08}, 6: {h: -8, s: 1, l: 1.05}};
  const TREE_TINT = {2: {h: 18, s: 1.05, l: .92}, 3: {h: -22, s: 1, l: 1.04}, 4: {h: -66, s: 1.05, l: 1.02}, 5: {h: 168, s: .9, l: 1.05}, 6: {h: -78, s: 1.08, l: 1.04}};
  const tints = {};
  // A copy of a picture with its greens shifted, made once (the pixels are walked in HSV).
  function tint(im, t) { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext("2d", {willReadFrequently: true}); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
    for (let i = 0; i < px.length; i += 4) { if (!px[i + 3]) continue; const r = px[i], gg = px[i + 1], b = px[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn; if (dl < 14) continue;
      let h = mx === r ? (gg - b) / dl + (gg < b ? 6 : 0) : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; h *= 60;
      const w = Math.min(1, Math.max(0, (62 - Math.abs(h - 105)) / 16)); if (!w) continue; // greens only, fading out toward yellow and cyan
      const nh = (h + t.h * w + 360) % 360, sv = Math.min(1, dl / mx * (1 + (t.s - 1) * w)), v = Math.min(255, mx * (1 + (t.l - 1) * w)), C = v * sv, X = C * (1 - Math.abs((nh / 60) % 2 - 1)), m = v - C, k = Math.floor(nh / 60) % 6;
      const [rr, g2, bb] = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][k]; px[i] = rr + m; px[i + 1] = g2 + m; px[i + 2] = bb + m; }
    g.putImageData(d, 0, 0); c.naturalWidth = c.width; c.naturalHeight = c.height; return c; } // sized like the picture it copies
  // A picture in the current town's colours (or as painted where the town keeps them); null until it has loaded.
  const townArt = (n, table = TINT, im = art(n)) => { const t = s && table[s.L.town]; if (!im || !t) return im; const key = n + "@" + s.L.town + (table === TREE_TINT ? "t" : ""); return tints[key] || (tints[key] = tint(im, t)); };
  // The lights-off picture of a home or landmark, made once: colours faded, a little darker and bluer, so a lit one stands
  // out by day and at dusk. (A canvas filter would do it, but iPhones don't have those.)
  const naps = {}; function asleep(n) { const im = art(n); if (!im || naps[n]) return naps[n] || im; const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext("2d", {willReadFrequently: true}); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data; for (let i = 0; i < px.length; i += 4) { if (!px[i + 3]) continue; const m = px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; px[i] = (m + (px[i] - m) * .42) * .74; px[i + 1] = (m + (px[i + 1] - m) * .42) * .78; px[i + 2] = (m + (px[i + 2] - m) * .42) * .9; }
    g.putImageData(d, 0, 0); c.naturalWidth = c.width; c.naturalHeight = c.height; return naps[n] = c; }
  // Each town's painted backdrop (sky, far scenery and meadow), loaded only when that town is played. grass: where
  // its plain meadow starts, as a share of its height; it is lined up just above the board.
  const BG = {1: ["maple-hollow", .25], 2: ["riverbend", .2], 3: ["tower-hill", .25], 4: ["lantern-ridge", .23], 5: ["zoomly-turf", .22], 6: ["cogwheel-meadow", .22]};
  // Dark mode plays under the evening painting of the same place (art batch 28), and by the day one until that has loaded.
  const bgName = town => { const n = "bg-" + BG[town][0]; return dusk() && art(n + "-dusk") ? n + "-dusk" : n; };
  const bgArt = town => { const b = BG[town]; if (!b) return null; for (const n of dusk() ? ["bg-" + b[0] + "-dusk"] : ["bg-" + b[0]]) if (!ART[n]) { const im = new Image(); im.decoding = "async"; im.onerror = () => { if (n.endsWith("-dusk") && !ART["bg-" + b[0]]) { const day = new Image(); day.src = `/images/tycoon2/bg-${b[0]}.webp`; ART["bg-" + b[0]] = day; } }; im.src = `/images/tycoon2/${n}.webp`; ART[n] = im; } const im = art(bgName(town)); return im && [im, b[1]]; };
  // Where a painted picture lands for a tile point: its box on screen [left, top, width, height].
  const spot = (im, n, X, Zr, lift = 0) => { const {w, foot} = spec(n), [x, y, k] = P(X, Zr, lift), pw = w * k, ph = pw * im.naturalHeight / im.naturalWidth; return [x - pw / 2, y - ph * foot, pw, ph]; };
  const blit = (im, box, a = 1) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.drawImage(im, box[0], box[1], box[2], box[3]); ctx.globalAlpha = 1; };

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
    const horizon = L.topY - L.U * .35, bg = s && bgArt(s.L.town);
    // A painted town backdrop, scaled to cover the stage with its meadow starting just above the board. At night the
    // multiply pass darkens it; stars and the moon come out over its sky.
    // On wide screens it is not blown up past 1.8x the size that shows its whole sky: mirrored copies fill the sides
    // and its bottom edge is stretched down to the foot of the stage.
    if (bg) { const [im0, gr] = bg, im = townArt(bgName(s.L.town), TINT, im0), iw = im0.naturalWidth, ih = im0.naturalHeight, k = Math.max(horizon / (gr * ih), Math.min(Math.max(W / iw, H / ih), horizon / (gr * ih) * 1.8)), w = iw * k, h = ih * k, y = horizon - gr * h, x0 = (W - w) / 2, n = Math.ceil(x0 / w);
      for (let j = -n; j <= n; j++) { const x = x0 + j * w; ctx.save(); if (j % 2) { ctx.translate(x + w, 0); ctx.scale(-1, 1); } else ctx.translate(x, 0);
        ctx.drawImage(im, 0, y, w, h); if (y + h < H) ctx.drawImage(im, 0, ih - 4, iw, 4, 0, y + h - 1, w, H - y - h + 2); ctx.restore(); }
      if (sk.night > .2) { for (const [x, sy, p] of STARS) { const a = (sk.night - .2) * (.55 + .45 * Math.sin(t * 2 + p * 9)); ell(x * W, sy * horizon * .8, 1.1, 1.1, `rgba(255,255,240,${a})`); } }
      if (sk.night > .7) { const mx = W * .78, my = horizon * .28; glow(mx, my, L.U * 1.2, [200, 215, 255], .25 * sk.night); ell(mx, my, L.U * .26, L.U * .26, "#eef1ff"); }
      if (sk.night > .01) { ctx.fillStyle = css(sk.top, sk.night * .35); ctx.fillRect(0, 0, W, horizon); }
      return; }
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
  // Painted-look textures, built once from a fixed seed: grass (light and dark dabs plus little blades, see-through so
  // each tile keeps its own tint), asphalt (speckled) and soil (stones and roots). 128 texture pixels span one tile.
  const TEX = (() => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; };
    const dab = (g, x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const wrap = (g, w, h, f) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
    const grass = mk(256, 256, (g, w, h) => { const ds = Array.from({length: 90}, () => [rnd() * w, rnd() * h, 8 + rnd() * 26, rnd() < .5]), bl = Array.from({length: 380}, () => [rnd() * w, rnd() * h, 3 + rnd() * 6, (rnd() - .5) * .9, rnd() < .55]);
      wrap(g, w, h, () => { for (const [x, y, r, lt] of ds) dab(g, x, y, r, lt ? "rgba(240,255,150,.12)" : "rgba(30,100,10,.16)");
        g.lineCap = "round"; for (const [x, y, l, lean, lt] of bl) { g.strokeStyle = lt ? "rgba(200,245,110,.5)" : "rgba(40,120,25,.45)"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * l * .3, y - l * .6, x + lean * l, y - l); g.stroke(); } }); });
    const road = mk(128, 128, (g, w, h) => { g.fillStyle = "#8d94a2"; g.fillRect(0, 0, w, h); const sp = Array.from({length: 700}, () => [rnd() * w, rnd() * h, .6 + rnd() * 1.3, rnd()]), pt = Array.from({length: 14}, () => [rnd() * w, rnd() * h, 6 + rnd() * 16, rnd() < .5]);
      wrap(g, w, h, () => { for (const [x, y, r, lt] of pt) dab(g, x, y, r, lt ? "rgba(255,255,255,.07)" : "rgba(30,35,50,.09)"); for (const [x, y, r, v] of sp) { g.fillStyle = v < .5 ? `rgba(60,65,80,${.25 + v * .3})` : `rgba(230,232,240,${.18 + (v - .5) * .4})`; g.fillRect(x, y, r, r); } }); });
    const soil = mk(256, 64, (g, w, h) => { const st = Array.from({length: 60}, () => [rnd() * w, rnd() * h, 1.5 + rnd() * 5, rnd()]);
      wrap(g, w, h, () => { for (const [x, y, r, v] of st) { g.fillStyle = v < .6 ? `rgba(60,35,18,${.25 + v * .3})` : `rgba(230,190,140,${.2 + (v - .6) * .5})`; g.beginPath(); g.ellipse(x, y, r * 1.3, r, v * 3, 0, Math.PI * 2); g.fill(); } }); });
    return {grass, road, soil}; })();
  const pats = {}; // patterns for the current context, scaled so 128 texture pixels span one tile
  const pat = n => { const p = pats[n] || (pats[n] = ctx.createPattern(TEX[n], "repeat")); p.setTransform(new DOMMatrix().scale(L.U / 128)); return p; };
  // The board: a raised slab of town with an earthy front edge and a soft shadow.
  function drawSlab() {
    const a = P(-COLS / 2, ROWS), b = P(COLS / 2, ROWS), fr = L.front;
    ell((a[0] + b[0]) / 2, a[1] + fr * 1.05, (b[0] - a[0]) * .56, fr * .55, "rgba(30,40,20,.28)");
    // The painted board edge (art batch 9): its scalloped grass lip hangs from the front row, repeated along the board.
    const be = townArt("board-edge"); if (be) { const h = fr * 1.12, w = h * be.naturalWidth / be.naturalHeight, y = a[1] - fr * .06; ctx.save(); ctx.beginPath(); ctx.rect(a[0], y - 2, b[0] - a[0], h + 4); ctx.clip();
      for (let x = a[0]; x < b[0]; x += w - 1) ctx.drawImage(be, x, y, w, h); ctx.restore(); const tl = P(-COLS / 2, 0); fill([tl, P(COLS / 2, 0), b, a], "#4b8a37"); return; }
    fill([a, b, [b[0], b[1] + fr], [a[0], a[1] + fr]], vgrad(a[1], a[1] + fr, "#b07a4a", "#5e3a20")); path([a, b, [b[0], b[1] + fr], [a[0], a[1] + fr]]); ctx.fillStyle = pat("soil"); ctx.fill();
    // Strata: a darker band and a lighter seam, then a soft shade where the grass overhangs.
    ctx.fillStyle = "rgba(70,40,20,.28)"; ctx.fillRect(a[0], a[1] + fr * .58, b[0] - a[0], fr * .42); ctx.fillStyle = "rgba(255,225,180,.16)"; ctx.fillRect(a[0], a[1] + fr * .56, b[0] - a[0], Math.max(1, fr * .04));
    fill([a, b, [b[0], b[1] + fr * .36], [a[0], a[1] + fr * .36]], vgrad(a[1], a[1] + fr * .36, "rgba(40,25,10,.4)", "rgba(40,25,10,0)"));
    fill([a, b, [b[0], b[1] + fr * .16], [a[0], a[1] + fr * .16]], "#5fae3f");
    // A scalloped grass lip hanging over the soil, light on top.
    const sw = L.U * .22; for (let x = a[0]; x < b[0] - 1; x += sw) { const w2 = Math.min(sw, b[0] - x); ctx.beginPath(); ctx.ellipse(x + w2 / 2, a[1] + fr * .16, w2 * .55, fr * .11, 0, 0, Math.PI); ctx.fillStyle = "#4f9a33"; ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,220,.35)"; ctx.fillRect(a[0], a[1], b[0] - a[0], Math.max(1, fr * .035));
    // The tile bed (shows as the grooves between tiles) and a thick soft outline around the board.
    const tl = P(-COLS / 2, 0); fill([tl, P(COLS / 2, 0), b, a], "#4b8a37");
    ctx.lineWidth = Math.max(2.5, L.U * .045); ctx.strokeStyle = "rgba(40,55,25,.55)"; ctx.lineJoin = "round"; path([tl, P(COLS / 2, 0), [b[0], b[1] + fr], [a[0], a[1] + fr]]); ctx.stroke();
  }
  // One chunky tile: a rounded top with a gloss band and a darker front lip, in the toon style.
  // tex: a texture to lay over the top (grass), so every tile has painted-looking dabs and blades.
  function tile(c, r, top, lip, inset = .035, tex = null) {
    const [x0, y0, k] = P(X0(c) + inset, r + inset), [x1, y1] = P(X0(c) + 1 - inset, r + 1 - inset), rad = k * .14, lipH = L.V * .08;
    ctx.fillStyle = lip; ctx.beginPath(); ctx.roundRect(x0, y0 + lipH, x1 - x0, y1 - y0, rad); ctx.fill();
    ctx.fillStyle = vgrad(y0, y1, css(mix(top, [255, 255, 200], .1)), css(mul(top, .93))); ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, rad); ctx.fill();
    if (tex) { ctx.save(); ctx.translate((c * 53 + r * 97) % 128 * k / 128, 0); ctx.fillStyle = pat(tex); ctx.beginPath(); ctx.roundRect(x0 - (c * 53 + r * 97) % 128 * k / 128, y0, x1 - x0, y1 - y0, rad); ctx.fill(); ctx.restore(); }
    // Rim light along the top edge and a soft gloss band, in the toon style.
    const rim = ctx.createLinearGradient(0, y0, 0, y0 + (y1 - y0) * .5); rim.addColorStop(0, "rgba(255,255,220,.5)"); rim.addColorStop(1, "rgba(255,255,235,0)");
    ctx.strokeStyle = rim; ctx.lineWidth = Math.max(1, k * .022); ctx.beginPath(); ctx.roundRect(x0 + .5, y0 + .5, x1 - x0 - 1, y1 - y0 - 1, rad); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.roundRect(x0 + k * .08, y0 + k * .04, x1 - x0 - k * .16, k * .06, k * .03); ctx.fill();
  }
  // Ground: grass in two tones, streets with kerbs, water with a shimmer, bridges, the Depot's yard.
  // Draws part of a painted tile into a cell. Source rows sy..sy+sh (shares of the picture's height) fill the cell from
  // its top share dy for a share dh of its height; turn: quarter turns, made inside the cell so a turned tile still
  // fills it exactly; flip: mirrored left to right.
  function paintCell(im, c, r, {sx = 0, sw = 1, sy = 0, sh = 1, dx = 0, dw = 1, dy = 0, dh = 1, turn = 0, flip = false, ins = 0} = {}) {
    const [x0, y0] = P(X0(c) + ins, r + ins), [x1, y1] = P(X0(c) + 1 - ins, r + 1 - ins), w = x1 - x0, h = y1 - y0, ih = im.naturalHeight;
    ctx.save(); ctx.translate(x0 + w / 2, y0 + h / 2); ctx.scale(w, h); if (turn) ctx.rotate(turn * Math.PI / 2); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, sx * im.naturalWidth, sy * ih, sw * im.naturalWidth, sh * ih, -.5 + dx, -.5 + dy, dw, dh); ctx.restore();
  }
  // The ground from the painted tiles (art batch 9), once they have loaded. Streets use the whole picture: the straight
  // one turned for up-and-down roads, and the crossroads with kerbs added along any closed side for corners, tees and
  // ends. Grass, water and bridges use the top 416 of 440 rows; their front edge is added where the tile in front is a
  // different kind (or the board ends), after every top, so it hangs over the lower ground in front.
  function paintedGround(t) {
    const g0 = townArt("tile-grass-a"), g1 = townArt("tile-grass-b"), st = art("tile-street-straight"), sx = art("tile-street-cross"), wa = art("tile-water"), br = art("tile-bridge"), bd = art("bridge-down") || br; if (!(g0 && g1 && st && sx && wa && br)) return false;
    const TOP = 416 / 440, EDGE = 24 / 416, K = 68 / 440, road = i => i >= 0 && (D.street.has(i) || i === s.depot), swing = i => s.tiles[i] === "V" && anim.bridge.get(i) > t - .75, wet = i => D.look[i] === "W" || swing(i), kind = i => wet(i) ? "w" : D.street.has(i) ? (D.look[i] === "B" ? "b" : "s") : "g", fronts = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = R.idx(c, r), kd = kind(i), h = (i * 2654435761) >>> 0, below = r < ROWS - 1 ? kind(i + COLS) : art("board-edge") ? kind(i) : "edge";
      const E = c < COLS - 1 && road(i + 1), Wd = c > 0 && road(i - 1), N = r > 0 && road(i - COLS), S = r < ROWS - 1 && road(i + COLS), ew = E || Wd, ns = N || S;
      if (kd === "g") { const im = h % 2 ? g1 : g0; paintCell(im, c, r, {sh: TOP, ins: .014, flip: (h >>> 3) % 2}); if (below !== "g") fronts.push([im, c, r, (h >>> 3) % 2]); }
      else if (kd === "w") { paintCell(wa, c, r, {sh: TOP, flip: h % 2}); if (below !== "w" && below !== "b") fronts.push([wa, c, r, false]); }
      // A bridge's deck runs across the water: up and down when the road beside it is above or below (or the water
      // is to its left and right).
      else if (kd === "b") { const flat = j => road(j) && D.look[j] !== "B", side = (c < COLS - 1 && flat(i + 1)) || (c > 0 && flat(i - 1)), wetSide = (c < COLS - 1 && "WB".includes(D.look[i + 1])) || (c > 0 && "WB".includes(D.look[i - 1]));
        const up = ns && !side || wetSide && !side, drop = s.tiles[i] === "V" && bd !== br; paintCell(drop ? bd : br, c, r, {sh: drop ? 1 : TOP, turn: drop ? up ? 0 : 1 : up ? 1 : 0}); if (below !== "w" && below !== "b") fronts.push([br, c, r, false]); }
      else if (ew && !ns) paintCell(st, c, r); else if (ns && !ew) paintCell(st, c, r, {turn: 1});
      else { paintCell(sx, c, r); // corners, tees, crossings and ends: kerbs along the closed sides
        if (!N) paintCell(st, c, r, {sh: K, dh: K}); if (!S) paintCell(st, c, r, {sy: 1 - K, sh: K, dy: 1 - K, dh: K}); if (!E) paintCell(st, c, r, {sh: K, dh: K, turn: 1}); if (!Wd) paintCell(st, c, r, {sh: K, dh: K, turn: 3});
        // On a wide street the diagonal tile is road too, so that corner's kerb stub is paved over.
        for (const [dc, dr, ok] of [[-1, -1, N && Wd], [1, -1, N && E], [-1, 1, S && Wd], [1, 1, S && E]]) if (ok && road(R.idx(c + dc, r + dr))) paintCell(sx, c, r, {sx: .4, sw: .2, sy: .4, sh: .2, dx: dc < 0 ? 0 : 1 - K * 1.25, dw: K * 1.25, dy: dr < 0 ? 0 : 1 - K * 1.25, dh: K * 1.25}); }
      // Living water: soft ripples drifting by and glints that twinkle.
      if (kd === "w" && !reduced()) { const x0 = X0(c); ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = Math.max(1.2, L.U * .02); ctx.lineCap = "round"; const ph = (t * .2 + c * .3 + r * .17) % 1, [x, y, kk] = P(x0 + .2 + ph * .6, r + .5); ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.beginPath(); ctx.moveTo(x - kk * .12, y); ctx.quadraticCurveTo(x, y - kk * .04, x + kk * .12, y); ctx.stroke(); ctx.globalAlpha = 1;
        const tw = Math.max(0, Math.sin(t * 2.2 + i * 1.7)); if (tw > .5) { const [gx, gy, gk] = P(x0 + .25 + (i * 7 % 10) / 20, r + .3 + (i % 5) / 12), rr = gk * .07 * tw; ctx.fillStyle = `rgba(255,255,255,${tw})`; ctx.beginPath(); ctx.moveTo(gx, gy - rr); ctx.lineTo(gx + rr * .25, gy); ctx.lineTo(gx, gy + rr); ctx.lineTo(gx - rr * .25, gy); ctx.closePath(); ctx.moveTo(gx - rr, gy); ctx.lineTo(gx, gy + rr * .25); ctx.lineTo(gx + rr, gy); ctx.lineTo(gx, gy - rr * .25); ctx.fill(); } } }
    for (const [im, c, r, flip] of fronts) paintCell(im, c, r, {sy: TOP, sh: 1 - TOP, dy: 1, dh: EDGE, flip, ins: im === g0 || im === g1 ? .014 : 0});
    return true;
  }
  function drawGround(t) {
    if (!paintedGround(t)) { drawGroundDrawn(t); }
    // Welcome mats at unlit front doors: they glow when a piece is in hand, to show where lines should run.
    const pulse = ghost ? .55 + .45 * Math.sin(t * 6) : 0;
    D.look.forEach((k, i) => { if (!(R.HOMES.has(k) || R.MARKS.has(k)) || D.owned.has(i) || D.stands.has(i) || D.claimed.has(i)) return; const d = R.door(i); if (d < 0 || !R.GROUNDS.has(D.look[d])) return; const c = R.col(d), r = R.row(d);
      fill(gq(X0(c) + .36, r + .02, X0(c) + .64, r + .2), ghost ? `rgba(34,203,182,${.35 + .4 * pulse})` : "rgba(255,240,210,.55)"); });
    // A hint's spot: gold tiles with a dashed edge, for a few seconds.
    if (hint && t < hint.until) for (const i of R.cover(s, hint.kind, hint.rot, hint.at) || []) { const c = R.col(i), r = R.row(i), q = gq(X0(c) + .05, r + .05, X0(c) + .95, r + .95); fill(q, `rgba(255,201,74,${.3 + .2 * Math.sin(t * 6)})`); path(q); ctx.strokeStyle = "#f39a2b"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]); }
    if (R.special(s)) drawChainGround(t);
    drawFoot(t);
  }
  // The ground drawn in code, until the painted tiles load: grass in two tones, streets with kerbs, water with a
  // shimmer, bridges.
  function drawGroundDrawn(t) {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = R.idx(c, r), k = D.look[i], x0 = X0(c), haze = (1 - r / ROWS) * .1;
      let g = (c + r) % 2 ? hex("#86d24c") : hex("#7bc645"); g = mix(g, hex("#c4e870"), haze);
      // Water: a deep-to-bright gradient, drifting ripples and glints that twinkle.
      if (k === "W" || k === "B") { tile(c, r, hex("#5ccaf5"), "#2a74b0", .02);
        ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = Math.max(1.2, L.U * .02); ctx.lineCap = "round"; for (let w = 0; w < 2; w++) { const ph = (t * .25 + w * .5 + c * .3) % 1, [x, y, kk] = P(x0 + .2 + ph * .6, r + .3 + w * .4); ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.beginPath(); ctx.moveTo(x - kk * .12, y); ctx.quadraticCurveTo(x, y - kk * .04, x + kk * .12, y); ctx.stroke(); } ctx.globalAlpha = 1;
        for (let n = 0; n < 2; n++) { const hh = (i * 7 + n * 13) % 10 / 10, tw = Math.max(0, Math.sin(t * 2.2 + i * 1.7 + n * 3)), [x, y, kk] = P(x0 + .2 + hh * .6, r + .25 + ((i + n * 5) % 7) / 10); if (tw > .4) { const rr = kk * .06 * tw; ctx.fillStyle = `rgba(255,255,255,${tw})`; ctx.beginPath(); ctx.moveTo(x, y - rr); ctx.lineTo(x + rr * .25, y); ctx.lineTo(x, y + rr); ctx.lineTo(x - rr * .25, y); ctx.closePath(); ctx.moveTo(x - rr, y); ctx.lineTo(x, y + rr * .25); ctx.lineTo(x + rr, y); ctx.lineTo(x, y - rr * .25); ctx.fill(); } } }
      else tile(c, r, g, css(mul(g, .66)), .035, "grass");
      // Little tufts and flowers on plain grass, fixed per tile.
      if (k === "." && !D.street.has(i)) { const h = (i * 2246822519) >>> 0; for (let f = 0; f < 3; f++) { const fx = x0 + .15 + ((h >>> (f * 5)) % 70) / 100, fz = r + .15 + ((h >>> (f * 5 + 3)) % 70) / 100, [x, y, kk] = P(fx, fz); if ((h >>> f) % 3 === 0) { ell(x, y, kk * .035, kk * .025, ["#fff6c8", "#f6b8cb", "#ffd36b"][f]); } else { ctx.fillStyle = css(mul(g, .82)); ctx.fillRect(x - kk * .03, y - kk * .05, kk * .015, kk * .05); ctx.fillRect(x, y - kk * .06, kk * .015, kk * .06); } } }
    }
    // Streets: kerb first, then road, joined to street neighbours.
    for (const [inset, col] of [[.06, "#c9c2b2"], [.07, "#f3eee2"], [.17, pat("road")]]) for (const i of D.street) { const c = R.col(i), r = R.row(i), x0 = X0(c), on = j => j >= 0 && (D.street.has(j) || j === s.depot);
      fill(gq(x0 + inset, r + inset, x0 + 1 - inset, r + 1 - inset), col);
      if (c > 0 && on(i - 1)) fill(gq(x0, r + inset, x0 + inset + .01, r + 1 - inset), col); if (c < COLS - 1 && on(i + 1)) fill(gq(x0 + 1 - inset - .01, r + inset, x0 + 1, r + 1 - inset), col);
      if (r > 0 && on(i - COLS)) fill(gq(x0 + inset, r, x0 + 1 - inset, r + inset + .01), col); if (r < ROWS - 1 && on(i + COLS)) fill(gq(x0 + inset, r + 1 - inset - .01, x0 + 1 - inset, r + 1), col);
      // Where four street tiles meet (a wide street), fill the corner between them too.
      if (c < COLS - 1 && r < ROWS - 1 && on(i + 1) && on(i + COLS) && on(i + COLS + 1)) fill(gq(x0 + 1 - inset - .01, r + 1 - inset - .01, x0 + 1 + inset + .01, r + 1 + inset + .01), col);
      if (inset > .1 && D.look[i] === "B") { ctx.strokeStyle = "rgba(90,60,30,.5)"; ctx.lineWidth = 1; for (let p = 1; p < 5; p++) { const a = P(x0 + inset, r + p / 5), b = P(x0 + 1 - inset, r + p / 5); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } } }
    // Lane marks: cream dashes down the middle of straight stretches, and a soft sheen on the asphalt.
    for (const i of D.street) { if (D.look[i] === "B") continue; const c = R.col(i), r = R.row(i), x0 = X0(c), on = j => D.street.has(j) || j === s.depot, ew = c > 0 && on(i - 1) && c < COLS - 1 && on(i + 1), ns = r > 0 && on(i - COLS) && r < ROWS - 1 && on(i + COLS);
      if (ew !== ns) { const [cx, cy, k] = P(x0 + .5, r + .5); ctx.fillStyle = "rgba(255,246,214,.85)"; ctx.beginPath(); if (ew) { ctx.roundRect(cx - k * .32, cy - k * .022, k * .2, k * .044, k * .02); ctx.roundRect(cx + k * .12, cy - k * .022, k * .2, k * .044, k * .02); } else { ctx.roundRect(cx - k * .025, cy - L.V * .33, k * .05, L.V * .2, k * .02); ctx.roundRect(cx - k * .025, cy + L.V * .13, k * .05, L.V * .2, k * .02); } ctx.fill(); } }
    for (const i of D.street) if (D.look[i] === "B") { const c = R.col(i), r = R.row(i); fill(gq(X0(c) + .07, r, X0(c) + .17, r + 1, .06), "#a0703f"); fill(gq(X0(c) + .83, r, X0(c) + .93, r + 1, .06), "#a0703f"); }
  }
  // The footprint of the piece in hand, on the ground under it: a soft shadow from the floating piece, then each tile it
  // will take as a bright rounded pad (teal when it fits; coral with a dashed edge when it won't, and a cross on any
  // tile that is taken). It glides and twists with the piece.
  function drawFoot(t) {
    const cells = ghostCells(); if (!cells.length) return; const ox = gv.ax, oz = gv.az, ok = ghost.valid, pulse = .5 + .5 * Math.sin(t * 5);
    ctx.save(); ctx.translate(ox * L.U, oz * L.V);
    if (gv.spin) { const [px, py] = P(gv.px, gv.pz), c = Math.cos(gv.spin), sn = Math.sin(gv.spin); ctx.translate(px, py); ctx.transform(c, sn * L.V / L.U, -sn * L.U / L.V, c, 0, 0); ctx.translate(-px, -py); }
    const pad = (i, ins, dy = 0) => { const c = R.col(i), r = R.row(i), [x0, y0, k] = P(X0(c) + ins, r + ins), [x1, y1] = P(X0(c) + 1 - ins, r + 1 - ins); ctx.beginPath(); ctx.roundRect(x0, y0 + dy, x1 - x0, y1 - y0, k * .16); return k; };
    for (const i of cells) { pad(i, .1, L.U * .06); ctx.fillStyle = "rgba(20,40,30,.22)"; ctx.fill(); }
    for (const i of cells) { const k = pad(i, .05), r = R.row(i), [, y0] = P(0, r), [, y1] = P(0, r + 1);
      const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, ok ? `rgba(120,255,232,${.55 + .15 * pulse})` : `rgba(255,150,140,${.6 + .15 * pulse})`); gr.addColorStop(1, ok ? `rgba(20,190,165,${.45 + .1 * pulse})` : `rgba(226,60,60,${.5 + .1 * pulse})`);
      ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = Math.max(2, k * .045); ctx.strokeStyle = ok ? "rgba(255,255,255,.95)" : "#fff"; if (!ok) { ctx.setLineDash([k * .1, k * .07]); ctx.lineDashOffset = -t * k * .5; } ctx.stroke(); ctx.setLineDash([]);
      // Inner rim light along the top edge, so the pad reads as glass.
      pad(i, .11); ctx.strokeStyle = ok ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.35)"; ctx.lineWidth = Math.max(1, k * .02); ctx.stroke(); }
    ctx.restore();
  }  // Over everything: a red cross badge on each tile the piece can't take (a home, a tree, water, your lines).
  function drawBlocked() {
    if (!ghost || ghost.valid) return; const [ox, oz] = gOff();
    for (const i of ghostCells()) { if (R.open(s, i) && !D.net.has(i)) continue; const [x, y, k] = P(TX(R.col(i)) + ox, R.row(i) + .55 + oz, .35), u = k * .12;
      ctx.fillStyle = "#e24b4a"; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, k * .04); ctx.beginPath(); ctx.arc(x, y, u * 1.55, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.lineCap = "round"; ctx.lineWidth = Math.max(2.5, k * .05); ctx.beginPath(); ctx.moveTo(x - u * .6, y - u * .6); ctx.lineTo(x + u * .6, y + u * .6); ctx.moveTo(x + u * .6, y - u * .6); ctx.lineTo(x - u * .6, y + u * .6); ctx.stroke(); }
  }


  // Sunlight across the board: warm from the far left, a touch cooler toward the near right.
  function boardLight() { const a = P(-COLS / 2, 0), b = P(COLS / 2, ROWS), g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, "rgba(255,230,150,.07)"); g.addColorStop(.55, "rgba(255,230,150,0)"); g.addColorStop(1, "rgba(10,50,60,.12)"); ctx.fillStyle = g; ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  // Soft cloud shadows drifting slowly over the town (none with reduced motion).
  function clouds(t) { if (reduced()) return; const span = COLS + 6;
    for (const [z, sp, sz, ph] of [[.3, .16, 2.4, 0], [.62, .11, 3.1, .55]]) { const X = ((t * sp + ph * span) % span) - span / 2, Z = z * ROWS, [x, y, k] = P(X, Z), rx = k * sz, ry = rx * .5;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, "rgba(20,50,60,.13)"); g.addColorStop(.6, "rgba(20,50,60,.08)"); g.addColorStop(1, "rgba(20,50,60,0)"); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore(); } }
  // Pollen by day and fireflies by night, drifting up over the board and twinkling.
  const MOTES = Array.from({length: 16}, (_, n) => [((n * 7919) % 997) / 997, ((n * 3571) % 991) / 991, .5 + ((n * 131) % 50) / 100]);
  function motes(t, sk) { if (reduced()) return; for (const [u, v, sp] of MOTES) { const X = (u - .5) * COLS + Math.sin(t * .6 + v * 9) * .35, Z = v * ROWS, Y = ((t * .12 * sp + v) % 1) * 1.6 + .1, [x, y, k] = P(X, Z, Y), tw = .5 + .5 * Math.sin(t * 3 + u * 20);
    glow(x, y, k * (.07 + sk.night * .09), sk.night > .4 ? [200, 255, 140] : [255, 250, 210], (.35 + sk.night * .5) * tw * Math.sin(((t * .12 * sp + v) % 1) * Math.PI)); } }
  // Plug points: with a card in hand, every open tile touching your lines shows a pulsing socket ring, drawn on top
  // of everything so buildings never hide it. They fade back once the piece is on the town.
  function plugs(t) {
    if (!ghost) return; { const own = D.all, strong = ghost.at < 0 ? 1 : .45;
      for (let i = 0; i < COLS * ROWS; i++) { if (!R.open(s, i) || D.net.has(i) || !R.around(i).some(j => own.has(j))) continue;
        const X = TX(R.col(i)), Z = R.row(i) + .5, [x, y, k] = P(X, Z), p = .5 + .5 * Math.sin(t * 5 + i * .7), a = strong * (.55 + .35 * p);
        ell(x, y, k * .2, k * .13, `rgba(10,70,62,${.35 * a})`); ctx.lineWidth = Math.max(2, k * .04); ctx.strokeStyle = `rgba(80,240,215,${a})`; ctx.beginPath(); ctx.ellipse(x, y, k * (.17 + .04 * p), k * (.11 + .025 * p), 0, 0, TAU); ctx.stroke();
        ell(x, y, k * .055, k * .04, `rgba(200,255,246,${a})`); } }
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
    const xL = cxw - w, xR = cxw + w, side = null;
    const [sx, sy, k] = P(cxw, (z0 + z1) / 2); ell(sx + k * .08, sy + k * .08, k * .42, k * .2, "rgba(30,40,20,.2)");
    // A connected home sits on a soft teal glow (purple for Zoomly's).
    if (on > .05) { const gc = rival ? PURPLE : slow ? [255, 180, 60] : TEAL; ell(sx, sy + k * .12, k * .5 * on, k * .2 * on, css(gc, .32 * on)); glow(sx, sy + k * .1, k * .6, gc, (.3 - sk.night * .12) * on); }
    // A painted home (art batch 8): the lights-off picture, with the lights-on picture faded in as it lights.
    const base = shop && art("shop-off") ? "shop" : ["house-a", "house-b", "house-c"].filter(n => art(n + "-off"))[(i * 2654435761 >>> 7) % Math.max(1, ["house-a", "house-b", "house-c"].filter(n => art(n + "-off")).length)];
    const offI = base && art(base + "-off"), onI = base && art(base + "-on"); let wallAt = null, roofY = null;
    if (offI) { const box = spot(offI, base, cxw, r + .86, y0), g = 1 + sq * .08; box[1] -= box[3] * (g - 1); box[3] *= g;
      // Unlit homes are asleep, so the moment they light up reads clearly.
      if (on < 1) blit(asleep(base + "-off"), box); if (onI) blit(onI, box, on); else if (on >= 1) blit(offI, box);
      const pl = spec(base).plug || [.27, .7]; wallAt = [box[0] + box[2] * pl[0], box[1] + box[3] * pl[1]]; roofY = box[1] + box[3] * (spec(base).top ?? .18);
      if (lit && on >= 1 && spec(base).chim) smoke(i, box[0] + box[2] * spec(base).chim[0], box[1] + box[3] * spec(base).chim[1], k, (1 - sk.night * .45) * clamp((t - (lt ?? 0)) / 1.2));
      if (rival && on > .1) glow(box[0] + box[2] / 2, box[1] + box[3] * .55, k * .55, PURPLE, .35 * on);
      if (on > .1) glow(box[0] + box[2] / 2, box[1] + box[3] * .6, k * .6, rival ? PURPLE : slow ? [210, 190, 140] : WARM, on * (.14 + sk.night * .42) * (slow ? .5 : 1)); }
    else {
      if (side !== null) { fill([P(side, z1, y0), P(side, z0, y0), P(side, z0, y0 + h), P(side, z1, y0 + h)], css(mul(wall, .7)));
        if (!shop) fill([P(side, z1, y0 + h), P(side, z0, y0 + h), P(side, (z0 + z1) / 2, y0 + h + rh)], css(mul(wall, .66))); }
      const f0 = P(xL, z1, y0), f1 = P(xR, z1, y0), f2 = P(xR, z1, y0 + h), f3 = P(xL, z1, y0 + h); wallAt = [lerp(f0[0], f1[0], .5), lerp(f0[1], f3[1], .82)];
      fill([f0, f1, f2, f3], vgrad(f3[1], f0[1], css(mix(wall, [255, 255, 255], .25)), css(mul(wall, .92))));
      const fx = (a, b) => [lerp(f0[0], f1[0], a), lerp(f0[1], f3[1], b)], fw = f1[0] - f0[0], fh = f0[1] - f3[1];
      // Door and windows.
      const win = rival ? [200, 168, 255] : slow ? [210, 190, 140] : WARM, wcol = lit || rival ? css(mix([90, 101, 119], win, on * (slow ? .55 + .2 * Math.sin(t * 7) : 1))) : "#6b7383";
      const door = fx(.42, .02); ctx.fillStyle = css(mul(shop ? lk.awn : lk.roof, .62)); ctx.fillRect(door[0], door[1] - fh * .48, fw * .16, fh * .48);
      for (const wx of shop ? [.1, .62] : [.12, .66]) { const p = fx(wx, .5); ctx.fillStyle = wcol; ctx.fillRect(p[0], p[1] - fh * .1, fw * (shop ? .28 : .2), fh * .3); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(p[0], p[1] - fh * .1, fw * .05, fh * .3);
        if (on > .1) glow(p[0] + fw * .1, p[1] + fh * .04, k * .3, win, on * (.1 + sk.night * .38) * (slow ? .5 : 1)); }
      if (on > .1) glow(door[0] + fw * .08, door[1] - fh * .5, k * .26, win, on * (.15 + sk.night * .3));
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
    }
    // The drop: a short glossy cable from the pole at the front door to a glowing plug on the house wall.
    if (on > .3 && lit && wallAt && D.net.has(R.door(i))) { const pt2 = poleTop(R.door(i)), [wx, wy] = wallAt, mx = (pt2[0] + wx) / 2, my = (pt2[1] + wy) / 2 + k * .05;
      cable(pt2, [mx, my], [wx, wy], Math.max(1.6, k * .03), "#0b3d36", "#1fae9b"); ctx.fillStyle = "#0b3d36"; ctx.beginPath(); ctx.roundRect(wx - k * .05, wy - k * .035, k * .1, k * .07, k * .02); ctx.fill();
      ctx.fillStyle = "#5ff5df"; ctx.beginPath(); ctx.roundRect(wx - k * .035, wy - k * .022, k * .07, k * .044, k * .015); ctx.fill(); glow(wx, wy, k * .16, TEAL, .7); }
    if (lit && !rival && on > 0) { homeCritter(i, t); fireflies(i, t, sk); }
    // Badges above the roof: a gold star for townsfolk still waiting, Zoomly's flag, the loading ring.
    const bob = Math.sin(t * 3 + i) * (reduced() ? 0 : .03), top = roofY !== null ? [sx, roofY - k * (.14 + bob)] : P(cxw, (z0 + z1) / 2, y0 + h + rh + .22 + bob);
    if (s.L.folk === i && !lit && !rival) { glow(top[0], top[1], k * .4, GOLD, .5); star(top[0], top[1], k * .15, 0); }
    if (rival && on > .2) { const fp = P(cxw + .12, (z0 + z1) / 2, y0 + h + rh); ctx.strokeStyle = "#5b4a6e"; ctx.lineWidth = Math.max(1, k * .02); ctx.beginPath(); ctx.moveTo(fp[0], fp[1]); ctx.lineTo(fp[0], fp[1] - k * .3); ctx.stroke();
      const wv = Math.sin(t * 5 + i) * k * .02; path([[fp[0], fp[1] - k * .3], [fp[0] + k * .2, fp[1] - k * .25 + wv], [fp[0], fp[1] - k * .19]]); ctx.fillStyle = "#9a6ae0"; ctx.fill(); }
    if (slow && lit) { ctx.lineWidth = Math.max(1.5, k * .045); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(top[0], top[1], k * .11, 0, TAU); ctx.stroke(); ctx.strokeStyle = "#ffb43a"; ctx.beginPath(); const a = t * 5; ctx.arc(top[0], top[1], k * .11, a, a + 4); ctx.stroke(); }
  }
  // A small gold star (for townsfolk badges and pickups).
  function star(x, y, r, rot) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = rot - Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = vgrad(y - r, y + r, "#fff3a8", "#f39a2b"); ctx.fill(); ctx.strokeStyle = "#a5600f"; ctx.lineWidth = Math.max(.8, r * .14); ctx.stroke(); }
  // The wish on the town: a half-buried biscuit on its little heap of soil (it bobs and glints), or flowers on the tiles
  // to keep clear. Both go when a line covers the tile and come back with Undo.
  function drawWish(i, t) {
    const w = s.L.wish; if (!w || D.net.has(i)) return; const X = TX(R.col(i)), r = R.row(i);
    if (w.k === "bone" && w.at === i) { const [x, y, k] = P(X, r + .62), im = art("wish-biscuit"), bob = reduced() ? 0 : Math.sin(t * 2.4) * k * .025, sz = k * .62;
      glow(x, y - k * .16, k * .55, GOLD, .32 + (reduced() ? 0 : .12 * Math.sin(t * 2.4))); ell(x, y + k * .06, k * .36, k * .17, "#5d3b20"); ell(x, y + k * .03, k * .33, k * .145, "#8a5a33");
      if (im) { const h = sz * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.beginPath(); ctx.rect(x - k, y - k * 1.2, k * 2, k * 1.26); ctx.clip(); ctx.translate(x, y - h * .3 + bob); ctx.rotate(-.42); ctx.drawImage(im, -sz / 2, -h / 2, sz, h); ctx.restore(); }
      for (const [dx, dy, a] of [[-.2, .05, .1], [.02, .085, .13], [.22, .045, .09]]) ell(x + dx * k, y + dy * k, a * k, a * k * .55, "#74492a"); }
    else if (w.k === "flowers" && w.at.includes(i)) [["a", -.24, .5, .4], ["b", .22, .56, .38], ["c", -.02, .86, .42]].forEach(([n, dx, dz, g], j) => { const im = art("wish-flower-" + "abc"["abc".indexOf(n) + i % 3 - ("abc".indexOf(n) + i % 3 > 2 ? 3 : 0)]); const [x, y, k] = P(X + dx, r + dz), w0 = k * g, h = im ? w0 * im.naturalHeight / im.naturalWidth : 0; ell(x + k * .02, y, w0 * .36, w0 * .15, "rgba(20,50,20,.28)");
      if (im) { ctx.save(); ctx.translate(x, y); ctx.rotate(reduced() ? 0 : Math.sin(t * 1.5 + i + j * 2) * .06); ctx.drawImage(im, -w0 / 2, -h, w0, h); ctx.restore(); } });
  }
  // On the ground of a test town: the row a fireworks stand will light (a gold band with lights running outward from the
  // stand, while a level opens, when the stand is tapped or when the piece in hand would light it), and the tiles inside a
  // loop: a warm glow that breathes while the piece in hand would close it, then a lasting sunny green once it is closed.
  let rowShow = {f: -1, until: 0};
  function drawChainGround(t) {
    const pre = ghost?.pre; const rows = new Set(pre ? pre.stands : []); if (t < rowShow.until) s.tiles.forEach((k, i) => { if (R.MARKS.has(k) && !D.stands.has(i) && (rowShow.f < 0 || rowShow.f === i)) rows.add(i); });
    for (const f of rows) { if (s.tiles[f] !== "F") continue; const r = R.row(f), fc = R.col(f), a = .75 + .25 * Math.sin(t * 6), [x0, y0] = P(X0(0) + .04, r + .1), [x1, y1] = P(X0(COLS - 1) + .96, r + .97), [fx] = P(TX(fc), r), g = ctx.createLinearGradient(x0, 0, x1, 0), m = clamp((fx - x0) / (x1 - x0), .02, .98);
      g.addColorStop(0, `rgba(255,214,90,${.34 * a})`); g.addColorStop(m, `rgba(255,240,170,${.62 * a})`); g.addColorStop(1, `rgba(255,214,90,${.34 * a})`); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, L.U * .2); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${.8 * a})`; ctx.lineWidth = Math.max(2, L.U * .04); ctx.stroke();
      for (const dir of [-1, 1]) for (let j = 0; j < 5; j++) { const d = ((t * 2.4 + j) % 5) * COLS / 6 + .5, X = TX(fc) + dir * d; if (X < X0(0) + .2 || X > X0(COLS - 1) + .8) continue; const [x, y, k] = P(X, r + .86); glow(x, y, k * .22, GOLD, .9); ell(x, y, k * .055, k * .045, "#fff8d8"); } }
    const sunny = (i, a) => { const [x0, y0] = P(X0(R.col(i)), R.row(i)), [x1, y1] = P(X0(R.col(i)) + 1, R.row(i) + 1); ctx.fillStyle = `rgba(255,236,120,${a})`; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); };
    for (const i of D.ins) { const b = anim.bloom.get(i), p = b === undefined ? 1 : clamp((t - b) / .5); if (p > 0) sunny(i, .2 * p + .35 * Math.sin(p * Math.PI)); }
    if (pre) for (const i of pre.ins) sunny(i, .3 + .16 * Math.sin(t * 6));
    // A water wheel about to turn: the raised bridges' tiles glow, so it is plain what will happen.
    if (!s.bridge && [...rows].some(f => s.tiles[f] === "M")) s.tiles.forEach((k, i) => { if (k === "V") sunny(i, .38 + .2 * Math.sin(t * 6)); });
  }
  // Cross-fades a picture's "off" and "on" versions in place, with a squash and stretch as it changes.
  function swapArt(n, i, on, t0, t, foot = .97) {
    const off = art(n + "-off"), lit = art(n + "-on"); if (!off || !lit) return null; const p = !on ? 0 : t0 === undefined ? 1 : clamp((t - t0) / .55), sq = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0, box = spot(off, n, TX(R.col(i)), R.row(i) + foot - .06), g = 1 + sq * .16; box[1] -= box[3] * (g - 1); box[3] *= g;
    if (p < 1) blit(asleep(n + "-off"), box, 1); if (p > 0) blit(lit, box, clamp(p * 1.6)); return {p, box};
  }
  // A fireworks stand: rockets on the counter and gold arrows pointing along its row; lit, its bulbs shine and it sparkles.
  function drawStand(i, t) {
    const [x, y, k] = P(TX(R.col(i)), R.row(i) + .6), a = swapArt("stall", i, D.stands.has(i), anim.stands.get(i), t); if (!a) return; if (a.p > 0) glow(x, y - k * .3, k * 1.1, GOLD, .34 * a.p);
    if (a.p >= .5 && !reduced() && Math.random() < .05) spawn({kind: "spark", X: TX(R.col(i)) + (Math.random() - .5) * .7, Z: R.row(i) + .5, Y: .3 + Math.random() * .7, vY: .4, ttl: .8, size: .06, col: [255, 226, 130]});
  }
  // A water wheel: the mill, with its wheel on the axle in front; once lit the wheel turns and drips.
  function drawMill(i, t) {
    const [x, y, k] = P(TX(R.col(i)), R.row(i) + .6), a = swapArt("watermill", i, D.stands.has(i), anim.stands.get(i), t), wh = art("watermill-wheel"); if (!a) return; if (a.p > 0) glow(x, y - k * .4, k, [130, 220, 255], .3 * a.p); if (a.p >= 1) chimney(i, "watermill", a.box, k);
    if (!wh) return; const t0 = anim.stands.get(i), wx = a.box[0] + a.box[2] * .3, wy = a.box[1] + a.box[3] * .7, w = a.box[2] * .66, turn = a.p > 0 && !reduced() ? (t0 === undefined ? t : t - t0) * 1.5 : 0;
    ctx.save(); ctx.fillStyle = "rgba(40,25,10,.22)"; ctx.beginPath(); ctx.arc(wx + w * .04, wy + w * .06, w * .43, 0, TAU); ctx.arc(wx + w * .04, wy + w * .06, w * .3, 0, TAU, true); ctx.fill(); ctx.translate(wx, wy); ctx.rotate(turn); if (a.p < 1) ctx.filter = `brightness(${.86 + .14 * a.p})`; ctx.drawImage(wh, -w / 2, -w / 2, w, w); ctx.restore();
    if (a.p >= 1 && !reduced() && Math.random() < .12) spawn({kind: "spark", X: TX(R.col(i)) - .5 + Math.random() * .4, Z: R.row(i) + .75, Y: .1 + Math.random() * .3, vX: (Math.random() - .5) * .4, vY: .5, g: -2.2, ttl: .6, size: .05, col: [170, 230, 255]});
  }
  // Smoke from a landmark's own chimney.
  const chimney = (i, n, box, k) => { const c = SP[n].chim; smoke(i, box[0] + box[2] * c[0], box[1] + box[3] * c[1], k, .85); };
  // A raised bridge stands on the far bank between its posts. When a wheel turns, the deck tips toward the player and lands
  // across the water; from then on the ground draws it.
  function drawRaised(i, t) {
    const b = anim.bridge.get(i), p = !s.bridge ? 0 : b === undefined ? 1 : clamp((t - b) / .7), up = art("bridge-up"), down = art("bridge-down"); if (p >= 1 || !up || !down) return; const c = TX(R.col(i)), r = R.row(i), tip = p < .45 ? 1 - easeInOut(p / .45) * .9 : 0;
    if (tip > 0) { const box = spot(up, "bridge-up", c, r + .16), h = box[3] * tip; ell(box[0] + box[2] / 2, box[1] + box[3] * .97, box[2] * .46, L.U * .07, "rgba(10,30,60,.3)"); box[1] += box[3] - h; box[3] = h; blit(up, box); return; }
    const u = (p - .45) / .55, h = u < .75 ? easeInOut(u / .75) : 1 - Math.sin((u - .75) / .25 * Math.PI) * .07, [x0, y0] = P(X0(R.col(i)), r), [x1, y1] = P(X0(R.col(i)) + 1, r + 1); ctx.save(); ctx.shadowColor = "rgba(10,20,50,.45)"; ctx.shadowBlur = L.U * .12; ctx.shadowOffsetY = L.U * .06 * (1 - u); ctx.drawImage(down, x0, y0, x1 - x0, (y1 - y0) * Math.max(.06, h)); ctx.restore();
  }
  // A workshop: dark until it is lit; then its windows glow and sparks fly while it has a piece to give.
  function drawWorkshop(i, t) {
    const [x, y, k] = P(TX(R.col(i)), R.row(i) + .6), on = D.stands.has(i), a = swapArt("inventor", i, on, anim.stands.get(i), t); if (!a) return; if (a.p > 0) glow(x, y - k * .35, k, GOLD, .3 * a.p); if (a.p >= 1) chimney(i, "inventor", a.box, k);
    if (!on) { const bob = reduced() ? 0 : Math.sin(t * 3) * k * .03, im = art("card-" + s.L.gift), w = k * .62; ctx.fillStyle = "rgba(255,253,248,.95)"; ctx.strokeStyle = "#7a3d0c"; ctx.lineWidth = Math.max(1.5, k * .035); ctx.beginPath(); ctx.roundRect(x - w / 2, y - k * 1.42 + bob, w, w * .7, k * .12); ctx.fill(); ctx.stroke(); if (im) { const h = Math.min(w * .6, w * .86 * im.naturalHeight / im.naturalWidth), iw = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - iw / 2, y - k * 1.42 + bob + (w * .7 - h) / 2, iw, h); } }
    else if (s.hand[3] && !reduced() && Math.random() < .06) spawn({kind: "spark", X: TX(R.col(i)) + (Math.random() - .5) * .7, Z: R.row(i) + .5, Y: .4 + Math.random() * .7, vY: .4, ttl: .8, size: .06, col: [255, 226, 130]});
  }
  // A park: a sleepy garden with a dry fountain that bursts into bloom once a loop goes around it.
  function drawPark(i, t) { const [x, y, k] = P(TX(R.col(i)), R.row(i) + .7); const a = swapArt("garden", i, D.ins.has(i), anim.bloom.get(i), t, 1.0); if (a?.p) glow(x, y - k * .2, k * .8, [255, 190, 220], .28 * a.p); }
  // Open grass inside a closed loop grows flowers too.
  function drawBloom(i, t) {
    if (!D.ins.has(i) || s.tiles[i] !== "." && s.tiles[i] !== "=") return; const b = anim.bloom.get(i), p = b === undefined ? 1 : backOut(clamp((t - b) / .5)); if (p <= 0) return;
    ["abc"[i % 3], "abc"[(i + 1) % 3], "abc"[(i + 2) % 3]].forEach((n, j) => { const im = art("wish-flower-" + n), [x, y, k] = P(TX(R.col(i)) + [-.25, .22, .02][j], R.row(i) + [.45, .55, .88][j]), w = k * .36 * p; if (!im || w <= 0) return; const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(x, y); ctx.rotate(reduced() ? 0 : Math.sin(t * 1.6 + i + j * 2) * .07); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); });
  }
  // Who lives in each town: the painted critters from Critter Rescue. One comes out beside each home as it lights.
  const CRITTERS = {1: ["bunny", "squirrel", "hedgehog", "bluebird"], 2: ["turtle", "fox", "bluebird", "snail"], 3: ["owl", "glider", "reindeer", "bunny"], 4: ["fox", "owl", "raccoon", "bat"], 5: ["butterfly", "lizard", "cometkitten", "snail"], 6: ["raccoon", "moonmouse", "mole", "squirrel"]};
  const critterOf = i => { const l = CRITTERS[s.L.town] || CRITTERS[1]; return `/images/rescue/critter-${l[(R.col(i) + R.row(i) * 2 + s.L.n) % l.length]}.webp`; }, PALS = {};
  // A critter's picture (or Mack's and Pooch's), fetched the first time it is needed; null until it is ready.
  const pal = url => { const im = PALS[url] || (PALS[url] = Object.assign(new Image(), {decoding: "async", src: url})); return im.complete && im.naturalWidth ? im : null; };
  // Draws one standing at (x, y), hop pixels off the ground, leaning by tilt, squashed a little as it lands.
  function drawPal(im, x, y, w, hop = 0, tilt = 0, sq = 0) { ell(x, y, w * (.36 - Math.min(.12, hop / w * .3)), w * .09, "rgba(20,30,20,.28)"); const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(x, y - hop); ctx.rotate(tilt); ctx.scale(1 + sq * .12, 1 - sq * .12); ctx.drawImage(im, -w / 2, -h * .96, w, h); ctx.restore(); }
  // The critter at a lit home: it pops out a moment after the lights come on, then gives a little hop now and then.
  function homeCritter(i, t) {
    const im = pal(critterOf(i)), t0 = anim.homes.get(i), p = t0 === undefined ? 1 : clamp((t - t0 - .3) / .45), gone = party ? clamp((t - party.t0) / .3) : 0; if (!im || p <= 0 || gone >= 1) return;
    const [x, y, k] = P(TX(R.col(i)) + .37, R.row(i) + .97), u = (t * .3 + (i * 37 % 100) / 100) % 1, h = reduced() ? 0 : p < 1 ? Math.sin(p * Math.PI) * k * .3 : u < .1 ? Math.abs(Math.sin(u * 10 * TAU)) * k * .09 : 0; drawPal(im, x, y, k * .44 * (reduced() ? 1 : backOut(p)) * (1 - gone), h, 0, p < 1 ? 0 : 1 - Math.min(1, h / (k * .02) + (u < .1 ? 0 : 1)));
  }
  // Soft sprites drawn once: a puff of chimney smoke, and a round glowing bulb in each party colour.
  const soft = (size, stops) => { const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), r = g.createRadialGradient(size * .44, size * .4, 0, size / 2, size / 2, size / 2); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, size, size); return c; };
  const PUFF = soft(64, [[0, "rgba(255,255,255,.95)"], [.45, "rgba(244,246,252,.7)"], [.75, "rgba(214,222,238,.28)"], [1, "rgba(200,210,230,0)"]]), PARTY = ["#ff5d6c", "#ffc531", "#2fd3c0", "#4aa8ff", "#ff8fc4"].map(hex), BULBS = PARTY.map(c => soft(48, [[0, "#fff"], [.2, css(mix(c, [255, 255, 255], .5))], [.36, css(c, .85)], [.5, css(c, .3)], [1, css(c, 0)]]));
  // Smoke drifting up from a lit home's chimney at (x, y). It follows the clock, so nothing has to be kept between frames.
  function smoke(i, x, y, k, a) { if (reduced() || Q.low || a <= 0) return; const t = now(); for (let j = 0; j < 4; j++) { const u = (t * .24 + j / 4 + (i * 29 % 100) / 100) % 1, r = k * (.075 + .17 * u); ctx.globalAlpha = a * Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u); ctx.drawImage(PUFF, x - r + (Math.sin(t * .9 + i + u * 4) * .05 + u * .14) * k, y - r - u * k * .62, r * 2, r * 2); } ctx.globalAlpha = 1; }
  // Fireflies: once the sky darkens, warm lights wander around each lit home.
  function fireflies(i, t, sk) { if (reduced() || Q.low || sk.night < .25) return; for (let j = 0; j < 3; j++) { const q = i * 1.7 + j * 2.1, [x, y, k] = P(TX(R.col(i)) + Math.sin(t * .7 + q) * .55, R.row(i) + .6 + Math.cos(t * .5 + q * 1.3) * .3, .35 + .3 * Math.sin(t * .9 + q * 2)); glow(x, y, k * .13, [255, 236, 130], (.5 + .5 * Math.sin(t * 3 + q * 3)) * sk.night); } }

  // ---------------------------------------------------------------- the street party
  // The last home is lit: flags drop in over the town, coloured bulbs twinkle along every line, and the critters march out
  // to dance with Mack and Pooch around the cake on the lawn in front. A town's last level sends up balloons too. All of it is drawn from
  // the time since party.t0, above the dusk, so it stays bright.
  let party = null; const TABLE = ART["party-table"].src;
  function startParty(homes) { const all = homes.map(critterOf), one = [...new Set(all)], guests = [...one, ...all.filter((u, n) => all.indexOf(u) !== n)].slice(0, 6), half = Math.ceil(guests.length / 2); party = {t0: now(), big: !s.L.day && s.L.n === 8, guests: [...guests.slice(0, half), "/images/companions/mack-cheer.webp", TABLE, "/images/companions/pooch-cheer.webp", ...guests.slice(half)]}; }
  // The painted string of flags, w wide from (x, y), swaying a little, with a bulb twinkling between flags along its curve.
  function bunting(x, y, w, t, shift) {
    const im = art("party-bunting"), still = reduced(); if (!im) return; const h = w * im.naturalHeight / im.naturalWidth * (1 + (still ? 0 : .06 * Math.sin(t * 1.7 + shift))); ctx.drawImage(im, x, y, w, h);
    ctx.globalCompositeOperation = "lighter"; for (let j = 0; j <= 12; j++) { const u = .02 + j / 12 * .96, r = w * .026 * (still ? 1 : .8 + .35 * Math.sin(t * 5 + j * 2.4 + shift)); ctx.drawImage(BULBS[(j + shift) % 5], x + u * w - r, y + h * (.05 + 1.94 * u * (1 - u)) - r, r * 2, r * 2); } ctx.globalCompositeOperation = "source-over";
  }
  function drawParty(t) {
    const a = t - party.t0, still = reduced(), U = L.U, live = !still && phase === "win";
    // Bulbs along the lines, coming on outward from the Depot (the lines' own teal glow is turned down for them).
    ctx.globalCompositeOperation = "lighter"; for (const i of D.all) for (const j of R.around(i)) { if (j < i || !D.all.has(j)) continue; const on = still ? 1 : clamp((a - Math.min(D.dist.get(i) ?? 0, D.dist.get(j) ?? 0) * .07) / .25); if (on <= 0) continue; const p = poleTop(i), q = poleTop(j), sag = p[2] * .2; for (const u of [.25, .5, .75]) { const n = Math.round(i * 3 + j + u * 4), r = p[2] * .2 * on * (still ? 1 : .8 + .35 * Math.sin(t * 6 + n * 1.9)); ctx.drawImage(BULBS[n % 5], lerp(p[0], q[0], u) - r, lerp(p[1], q[1], u) + sag * 4 * u * (1 - u) * .6 - r, r * 2, r * 2); } } ctx.globalCompositeOperation = "source-over";
    const bl = art("party-balloons"); if (live && party.big && !Q.low && bl) for (let j = 0; j < 6; j++) { const b = a - j * .3; if (b < 0) continue; const w = U * (.95 + j % 3 * .14), h = w * bl.naturalHeight / bl.naturalWidth, y = H + 10 - b * (H * .36 + j % 3 * 24); if (y < -h) continue; ctx.save(); ctx.translate((j * 37 + 11) % 100 / 100 * W, y + h); ctx.rotate(Math.sin(t * 1.5 + j * 2) * .12); ctx.drawImage(bl, -w / 2, -h, w, h); ctx.restore(); }
    // Flags across the top, dropping in.
    const drop = still ? 0 : (1 - backOut(clamp(a / .6))) * -U * 2, n = Math.max(1, Math.round(W / (U * 7.5))), fw = (W + 12) / n; for (let j = 0; j < n; j++) bunting(-6 + fw * j, Math.max(4, L.topY - U * 1.05) + drop, fw, t, j * 2);
    // The dancers: they come in from both sides, then hop to the beat, every other one on the off beat.
    const g = party.guests, gw = Math.min(U * 1.02, (Math.min(W, COLS * U * 1.15) - 8) / (g.length * .84)), gy = Math.min(H - 5, L.bottomY + L.front + gw * .86), mid = (g.length - 1) / 2;
    g.forEach((url, j) => { const im = pal(url); if (!im) return; const table = url === TABLE, dog = url.includes("companions"), x1 = W / 2 + (j - mid) * gw * .84, side = j < mid ? -1 : 1, p = still ? 1 : easeOut(clamp((a - Math.abs(j - mid) * .07) / .95)), x = lerp(W / 2 + side * (W / 2 + gw * 2), x1, p), beat = t * 5.4 + (j % 2) * Math.PI / 2, up = still || table ? 0 : Math.abs(Math.sin(beat)); drawPal(im, x, gy, gw * (table || dog ? 1.12 : .92), up * gw * .24, still || table ? 0 : Math.sin(beat) * .1, up < .25 && !table ? (1 - up * 4) * .8 : 0); });
    if (live) for (let j = 0; j < (Q.low ? 24 : 64); j++) { const u = ((j * 0.618) % 1 + a * (.16 + j % 5 * .025)), v = u - (j % 7) * .09 - .5; if (v < -.06 || v > 1.05) continue; const x = ((j * 0.7548) % 1) * W + Math.sin(t * 1.6 + j) * 12, sz = 3.2 + j % 3; ctx.save(); ctx.translate(x, v * H); ctx.rotate(t * 2.2 + j); ctx.scale(1, Math.cos(t * 6 + j * 1.3)); ctx.fillStyle = css(PARTY[j % 5]); ctx.fillRect(-sz, -sz * .55, sz * 2, sz * 1.1); ctx.restore(); }
  }
  // A little party tune.
  function partyTune() { [[0, 0], [2, 1], [4, 2], [7, 3], [4, 4], [7, 5], [9, 6], [10, 8]].forEach(([n, b]) => { note(SCALE[n], {dur: .28, vol: .11, when: b * .155}); note(SCALE[n] / 2, {type: "triangle", dur: .2, vol: .08, when: b * .155}); }); for (let b = 0; b < 9; b += 2) note(110, {type: "triangle", dur: .12, vol: .13, when: b * .155, glide: .6}); }

  // A tree: trunk and three soft round crowns.
  function drawTree(i, t) {
    const pn0 = (i * 40503 >>> 4) % 2 ? "tree-b" : "tree-a", pn = art(pn0) ? pn0 : "tree-a", pim = townArt(pn, TREE_TINT); if (pim) return blit(pim, spot(art(pn), pn, TX(R.col(i)), R.row(i) + .8));
    const c = R.col(i), r = R.row(i), h = (i * 40503) >>> 0, X = TX(c) + ((h % 20) - 10) / 100, Zr = r + .55, [x, y, k] = P(X, Zr), sway = reduced() ? 0 : Math.sin(t * 1.3 + i) * k * .012;
    ell(x + k * .1, y + k * .04, k * .32, k * .12, "rgba(30,40,20,.22)"); ctx.fillStyle = "#7a5233"; ctx.fillRect(x - k * .035, y - k * .3, k * .07, k * .3);
    const green = (h >>> 4) % 2 ? ["#8fcf6c", "#3f8a3e"] : ["#7cc36a", "#2f7a42"];
    for (const [dx, dy, rr] of [[-.13, -.42, .2], [.13, -.44, .19], [0, -.6, .22]]) { const cx = x + dx * k + sway, cy = y + dy * k, g = ctx.createRadialGradient(cx - rr * k * .4, cy - rr * k * .4, 1, cx, cy, rr * k); g.addColorStop(0, green[0]); g.addColorStop(1, green[1]); ell(cx, cy, rr * k, rr * k * .95, g); }
  }
  // A plain box building with a flat roof, a sign and windows: the Depot (teal, with a dish) and Zoomly's (purple).
  function drawDepot(i, t, sk, rival) {
    const c = R.col(i), r = R.row(i), X = TX(c), w = .42, z0 = r + .28, z1 = r + .78, h = .44, roof = rival ? hex("#8e5bd6") : hex("#22b3a0"), wall = rival ? hex("#efe6fb") : hex("#fdf6ea");
    const [sx, sy, k] = P(X, (z0 + z1) / 2), dn = rival ? "zoomly-depot" : "depot", dim = art(dn);
    if (dim) { blit(dim, spot(dim, dn, X, r + .86)); if (!rival) litRing(poleTop(i), "on", t); return; }
    ell(sx + k * .1, sy + k * .1, k * .55, k * .22, "rgba(30,40,20,.22)");
    const xL = X - w, xR = X + w, side = null;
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
    if (!rival) socket(poleTop(i), "on", t);
  }

  // ---------------------------------------------------------------- lines: poles and wires
  const POLE_Z = .3, POLE_H = .62;
  // Where cables attach on a tile: the socket on top of its pole (or the Depot's roof, a booster's lid, a tower's
  // middle), following the painted picture when there is one.
  function poleTop(i, g = 1) {
    const held = ghost && ghost.at >= 0 && !D.all.has(i) && ghostCells().includes(i), gk = held ? R.PIECES[ghost.kind] : {}, o = held ? gOff() : [0, 0], lf = held ? gv.lift : 0;
    const X = TX(R.col(i)) + o[0], Z = R.row(i) + POLE_Z + o[1], rival = D.rnet && D.rnet.has(i) && !D.all.has(i);
    const kind = D.towers && D.towers.has(i) || gk.tower ? "tower" : D.boosts && D.boosts.has(i) || gk.boost ? "booster" : rival ? "zoomly-pole" : "pole";
    if (i !== s.depot) { const im = art(kind); if (im) { const box = spot(im, kind, X, Z, lf), [, , k] = P(X, Z); return [box[0] + box[2] / 2, box[1] + box[3] * spec(kind).socket + box[3] * (1 - g), k]; } }
    if (i === s.depot) { const im = art("depot"); if (im) { const box = spot(im, "depot", X, R.row(i) + .86), [, , k] = P(X, Z); return [box[0] + box[2] / 2, box[1] + box[3] * spec("depot").socket, k]; } return P(X, R.row(i) + .5, .47); }
    return P(X, Z, (kind === "booster" ? .36 : POLE_H) * g + lf);
  }
  // A cable socket: a chunky glossy ring. Grey when empty, teal when signal reaches it, amber past the reach,
  // purple for Zoomly; green or red on the piece in hand.
  const SOCK = {on: ["#8ffcea", "#14a38f", "#0b3d36", TEAL], off: ["#eef1f4", "#9aa3ad", "#4a525c", null], far: ["#ffe2a0", "#e08f1c", "#6a3d07", [255, 180, 60]], rival: ["#e3ccff", "#8e5bd6", "#3a2560", PURPLE], ok: ["#b8fff2", "#22cbb6", "#0b3d36", TEAL], bad: ["#ffc2c0", "#e24b4a", "#6a1414", CORAL]};
  function socket(p, state, t) {
    const [x, y, k] = p, [hi, lo, edge, gl] = SOCK[state], r = Math.max(3, k * .085);
    if (gl) glow(x, y, r * 3.2, gl, state === "on" ? .45 + .15 * Math.sin(t * 4) : .35);
    ell(x, y + r * .25, r * 1.08, r * 1.02, edge); const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, hi); g.addColorStop(1, lo); ell(x, y, r, r * .95, g);
    ell(x, y + r * .05, r * .42, r * .38, edge); ell(x - r * .38, y - r * .42, r * .26, r * .16, "rgba(255,255,255,.75)");
  }
  // A painted socket (the ring in the pole and Depot pictures): it glows when signal reaches it.
  function litRing(p, state, t) {
    const [x, y, k] = p, c = {on: TEAL, far: [255, 180, 60], rival: PURPLE, ok: TEAL, bad: CORAL}[state]; if (!c) return;
    const r = k * .06, pulse = .85 + .15 * Math.sin(t * 4 + x * .01); glow(x, y, k * .4 * pulse, c, state === "on" ? .55 : .4);
    ell(x, y, r * 1.1, r, css(mix(c, [255, 255, 255], .55), .9)); ell(x - r * .3, y - r * .3, r * .4, r * .3, "rgba(255,255,255,.9)");
  }
  // A toon cable: dark outline, coloured body, white gloss line along the top.
  function cable(p, m, q, w, edge, body, alpha = 1) {
    ctx.globalAlpha = alpha; ctx.lineCap = "round";
    for (const [col, lw, dy] of [[edge, w + Math.max(2, w * .9), 0], [body, w, 0], ["rgba(255,255,255,.55)", Math.max(.8, w * .32), -w * .22]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(p[0], p[1] + dy); ctx.quadraticCurveTo(m[0], m[1] + dy, q[0], q[1] + dy); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // Is this tile's socket powered: reached along your lines and, with a signal reach, close enough?
  const sockState = i => { const d = D.dist.get(i); return d === undefined ? "off" : D.reach && d > D.reach && !D.boosts.has(i) ? "far" : "on"; };
  const growOf = (map, i, t) => { const t0 = map.get(i); if (t0 === undefined) return 1; return t < t0 ? 0 : backOut(clamp((t - t0) / .4)); };
  // One pole (yours teal-trimmed, Zoomly's purple), or a tower or booster for those pieces.
  // The look of a piece that won't fit: painted parts turn red.
  const BADF = "grayscale(.6) sepia(.6) hue-rotate(-30deg) saturate(2.5)";
  function drawPole(i, t, sk, rival, ghostA = 0) {
    const g = ghostA ? 1 : growOf(rival ? anim.rpoles : anim.poles, i, t); if (g <= 0) return;
    // The piece in hand floats above its spot and glides with it.
    const c = R.col(i), r = R.row(i), o = ghostA ? gOff() : [0, 0], lf = ghostA ? gv.lift : 0, X = TX(c) + o[0], Zr = r + POLE_Z + o[1], [x, y, k] = P(X, Zr);
    ctx.globalAlpha = ghostA || 1;
    const tint = ghostA ? (ghost.valid ? "#22cbb6" : "#e24b4a") : null;
    const gp = ghostA ? R.PIECES[ghost.kind] : {}, pk = !rival && (gp.tower || !ghostA && D.towers.has(i) ? "tower" : gp.boost || !ghostA && D.boosts.has(i) ? "booster" : null), pim = pk && art(pk);
    ctx.globalAlpha = 1;
    // A painted tower or booster: the tower's beacon blinks and its reach ripples out; a booster pulses.
    if (pim) { const st = ghostA ? (ghost.valid ? "ok" : "bad") : pk === "booster" ? "on" : sockState(i), box = spot(pim, pk, X, Zr, lf); box[1] += box[3] * (1 - g);
      if (!ghostA) { const rp = (t * (pk === "tower" ? .5 : .7) + i * .13) % 1; groundRing(X, pk === "tower" ? r + .5 : Zr, pk === "tower" ? .3 + rp * 1.1 : .2 + rp * .7, pk === "tower" ? `rgba(34,203,182,${.35 * (1 - rp)})` : `rgba(120,255,200,${.4 * (1 - rp)})`, 1.5); }
      ctx.filter = st === "bad" ? BADF : "none"; blit(pim, box, ghostA || 1); ctx.filter = "none";
      if (pk === "tower" && !ghostA) { const bl = .5 + .5 * Math.sin(t * 5 + i); glow(box[0] + box[2] / 2, box[1] + box[3] * .12, k * .55, TEAL, (.3 + sk.night * .6) * bl); }
      if (pk === "booster" && !ghostA) glow(box[0] + box[2] * .53, box[1] + box[3] * .58, k * .35, [255, 220, 90], .25 + sk.night * .4);
      if (g > .9) litRing(poleTop(i), st, t); }
    else if (!rival && D.towers.has(i) || ghost && ghostA && R.PIECES[ghost.kind].tower) { // a lattice tower
      const top = P(X, Zr, 1.25 * g); ell(x + k * .06, y + k * .03, k * .2, k * .07, "rgba(30,40,20,.25)");
      ctx.strokeStyle = tint || "#7d8aa0"; ctx.lineWidth = Math.max(1.2, k * .03); ctx.beginPath(); ctx.moveTo(x - k * .14, y); ctx.lineTo(top[0], top[1]); ctx.lineTo(x + k * .14, y); ctx.stroke();
      for (let b = 1; b < 5; b++) { const yy = lerp(y, top[1], b / 5), half = k * .14 * (1 - b / 5); ctx.beginPath(); ctx.moveTo(top[0] - half, yy); ctx.lineTo(top[0] + half, yy); ctx.stroke(); }
      const bl = .5 + .5 * Math.sin(t * 5 + i); glow(top[0], top[1], k * .5, TEAL, (.35 + sk.night * .6) * bl); ell(top[0], top[1], k * .045, k * .045, "#c8fff6");
      if (!ghostA) { const rp = (t * .5 + i * .13) % 1; groundRing(X, r + .5, .3 + rp * 1.1, `rgba(34,203,182,${.35 * (1 - rp)})`, 1.5); }
      if (g > .9) socket(poleTop(i), ghostA ? (ghost.valid ? "ok" : "bad") : sockState(i), t);
    } else if (!rival && D.boosts.has(i) || ghost && ghostA && R.PIECES[ghost.kind].boost) { // a booster box
      const bw = .17, z0 = Zr - .08, z1 = Zr + .08, bh = .3 * g; fill([P(X - bw, z1), P(X + bw, z1), P(X + bw, z1, bh), P(X - bw, z1, bh)], tint || "#2f8f7f");
      fill([P(X - bw, z0, bh), P(X + bw, z0, bh), P(X + bw, z1, bh), P(X - bw, z1, bh)], tint || "#46c3ad");
      const tp = P(X, Zr, bh + .05), bl = .5 + .5 * Math.sin(t * 6 + i); glow(tp[0], tp[1], k * .55, [120, 255, 200], .4 + .4 * bl); ell(tp[0], tp[1], k * .05, k * .05, "#eafff7");
      if (!ghostA) { const rp = (t * .7 + i * .2) % 1; groundRing(X, Zr, .2 + rp * .7, `rgba(120,255,200,${.4 * (1 - rp)})`, 1.4); }
      if (g > .9) socket(poleTop(i), ghostA ? (ghost.valid ? "ok" : "bad") : "on", t);
    } else if (art("pole")) { const n = rival && art("zoomly-pole") ? "zoomly-pole" : "pole", st = ghostA ? (ghost.valid ? "ok" : "bad") : rival ? "rival" : sockState(i), im = st === "on" && art("pole-on") || art(n), box = spot(im, n, X, Zr, lf); box[1] += box[3] * (1 - g);
      // Zoomly's poles reuse the painted pole in purple until their own picture lands; a piece that won't fit shows red.
      ctx.filter = rival && n === "pole" ? "hue-rotate(95deg) saturate(1.2)" : st === "bad" ? BADF : "none"; blit(im, box, ghostA || 1); ctx.filter = "none";
      if (g > .9) litRing(poleTop(i), st, t);
    } else {
      const top = P(X, Zr, POLE_H * g); ell(x + k * .05, y + k * .02, k * .09, k * .035, "rgba(30,40,20,.25)");
      ctx.strokeStyle = tint || (rival ? "#6f5a86" : "#8b6340"); ctx.lineWidth = Math.max(1.6, k * .05); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.strokeStyle = tint ? "rgba(0,0,0,.35)" : "#5a3d22"; ctx.lineWidth = Math.max(2.4, k * .07); ctx.beginPath(); ctx.moveTo(top[0] - k * .13, top[1] + k * .1); ctx.lineTo(top[0] + k * .13, top[1] + k * .1); ctx.stroke();
      ctx.strokeStyle = tint || "#a67a4c"; ctx.lineWidth = Math.max(1.4, k * .045); ctx.beginPath(); ctx.moveTo(top[0] - k * .12, top[1] + k * .1); ctx.lineTo(top[0] + k * .12, top[1] + k * .1); ctx.stroke();
      for (const sx2 of [-.11, .11]) ell(top[0] + k * sx2, top[1] + k * .07, k * .025, k * .03, "#f4f1ea");
      if (g > .9) socket(top, ghostA ? (ghost.valid ? "ok" : "bad") : rival ? "rival" : sockState(i), t);
    }
    ctx.globalAlpha = 1;
  }
  // A wire between two neighbouring poles, sagging a little, with light flowing outward from the Depot.
  function drawWire(a, b, t, sk, rival, ghostA = 0) {
    const ga = ghostA ? 1 : Math.min(growOf(rival ? anim.rpoles : anim.poles, a, t), growOf(rival ? anim.rpoles : anim.poles, b, t)); if (ga < .9) return;
    const p = poleTop(a), q = poleTop(b), sag = (p[2] + q[2]) * .05, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + sag;
    const da0 = D.dist.get(a), db0 = D.dist.get(b), farW = !rival && !ghostA && D.reach && Math.max(da0 ?? 0, db0 ?? 0) > D.reach;
    const body = ghostA ? (ghost.valid ? "#3fe0ca" : "#f07070") : rival ? "#8e5bd6" : farW ? "#e0a03a" : "#1fae9b", edge = ghostA ? (ghost.valid ? "#0b3d36" : "#6a1414") : rival ? "#3a2560" : farW ? "#6a3d07" : "#0b3d36";
    cable(p, [mx, my + sag], q, Math.max(2, p[2] * .045), edge, body, ghostA || 1);
    if (ghostA) return;
    // Beads of light flowing outward (amber and sluggish when a Speed Wave makes this far stretch slow).
    const da = rival ? 0 : D.dist.get(a) ?? 0, db = rival ? 0 : D.dist.get(b) ?? 0, from = da <= db ? [p, q] : [q, p], far = !rival && D.reach && Math.max(da, db) > D.reach;
    const speed = far ? .35 : 1, col = rival ? PURPLE : far ? [255, 180, 60] : [90, 255, 225];
    for (let n = 0; n < 2; n++) { const u = reduced() ? .5 : (t * speed * .9 + n * .5 - Math.min(da, db) * .22) % 1, uu = u < 0 ? u + 1 : u, A = from[0], B = from[1];
      const x = (1 - uu) * (1 - uu) * A[0] + 2 * (1 - uu) * uu * mx + uu * uu * B[0], y = (1 - uu) * (1 - uu) * A[1] + 2 * (1 - uu) * uu * (my + sag) + uu * uu * B[1];
      glow(x, y, p[2] * .16, col, .55 + sk.night * .45); }
    glow(mx, my, p[2] * .5, col, sk.night * .12);
  }

  // ---------------------------------------------------------------- particles
  const parts = [];
  const spawn = p => { if (parts.length < 400 || p.done) parts.push(Object.assign({t: 0, vX: 0, vZ: 0, vY: 0, g: 0, size: .08, col: [255, 255, 255], ttl: 1}, p)); };
  // A burst of sparkles and a ring on the ground at a tile, in a colour.
  function burstAt(i, col, n = 10, big = 1) { const X = TX(R.col(i)), Z = R.row(i) + .55; spawn({kind: "ring", X, Z, ttl: .7, size: .2, end: .9 * big, col});
    if (reduced()) return; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, sp = (.6 + Math.random() * 1.2) * big; spawn({kind: "spark", X, Z, Y: .4, vX: Math.cos(a) * sp * .5, vZ: Math.sin(a) * sp * .3, vY: 1.2 + Math.random() * 1.4, g: -4, ttl: .7 + Math.random() * .4, size: .05 + Math.random() * .05, col}); } }
  // A pulse of signal racing along a path of points (screen space), with a fading tail; calls done when it arrives.
  const pulse = (pts, ttl, done) => spawn({kind: "pulse", pts, ttl, done, X: 0, Z: 0, Y: 0});
  const along = (pts, u) => { const lens = pts.slice(1).map((q, n) => Math.hypot(q[0] - pts[n][0], q[1] - pts[n][1])), tot = lens.reduce((a, b) => a + b, 0) || 1; let d = clamp(u) * tot, n = 0;
    while (n < lens.length - 1 && d > lens[n]) d -= lens[n++]; const f = lens[n] ? d / lens[n] : 1, a = pts[n], b = pts[n + 1] || a; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
  const radial = (x, y, r, inner, outer, a) => { if (r <= .5 || a <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(inner, a)); g.addColorStop(.35, css(outer, a * .6)); g.addColorStop(1, css(outer, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  const floatText = (i, text, col = [255, 255, 255], Y = 1.1) => spawn({kind: "text", X: TX(R.col(i)), Z: R.row(i) + .5, Y, vY: .7, ttl: 1.1, text, col});
  function drawParts(dt) {
    for (let n = parts.length - 1; n >= 0; n--) { const p = parts[n]; p.t += dt; if (p.t >= p.ttl) { parts.splice(n, 1); if (p.done) { const d = p.done; p.done = null; d(); } continue; } p.X += p.vX * dt; p.Z += p.vZ * dt; p.Y += p.vY * dt; p.vY += p.g * dt;
      const u = p.t / p.ttl, [x, y, k] = P(p.X, p.Z, p.Y || 0);
      const fx = n => art("fx-" + n), tealish = c => c[1] > 150 && c[2] > 150;
      if (p.kind === "spark" && fx("spark") && tealish(p.col)) { ctx.globalCompositeOperation = "lighter"; const r = k * p.size * 2.6 * (1 - u * .5); ctx.globalAlpha = 1 - u; ctx.save(); ctx.translate(x, y); ctx.rotate(p.t * 3); ctx.drawImage(fx("spark"), -r, -r, r * 2, r * 2); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "ring" && fx("ring") && tealish(p.col)) { const rr = lerp(p.size, p.end, easeOut(u)), [rx, ry] = P(p.X, p.Z), im = fx("ring"), bw = 2 * rr * L.U * 256 / 200, bh = 2 * rr * L.V * 256 / 81 * .98; ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - u) * .95; ctx.drawImage(im, rx - bw / 2, ry - bh / 2, bw, bh); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "flash" && fx("flare")) { ctx.globalCompositeOperation = "lighter"; const r = k * (.45 + easeOut(u) * 1.5); ctx.globalAlpha = .75 * (1 - u) * (1 - u); ctx.drawImage(fx("flare"), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "beam" && fx("beam")) { ctx.globalCompositeOperation = "lighter"; const w = k * .55 * (1 - u * .4), h = k * (2.1 + u * .9); ctx.globalAlpha = .8 * (1 - u); ctx.drawImage(fx("beam"), x - w / 2, y - h, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "spark") { ctx.globalCompositeOperation = "lighter"; const r = k * p.size * (1 - u * .6); ctx.fillStyle = css(p.col, 1 - u); ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + p.t * 4, rr = j % 2 ? r * .35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "ring") { groundRing(p.X, p.Z, lerp(p.size, p.end, easeOut(u)), css(p.col, (1 - u) * .9), Math.max(1.5, k * .05 * (1 - u))); }
      else if (p.kind === "puff") { ell(x, y, k * p.size * (1 + u * 2), k * p.size * (1 + u * 2) * .8, css(p.col, .5 * (1 - u))); }
      else if (p.kind === "confetti") { ctx.save(); ctx.translate(x, y); ctx.rotate(p.t * 8 + p.size * 40); ctx.fillStyle = css(p.col, 1 - u * u); ctx.fillRect(-k * .04, -k * .02, k * .08, k * .04); ctx.restore(); }
      else if (p.kind === "heart") { const r = k * .07 * (1 + u * .3); ctx.fillStyle = `rgba(255,110,140,${1 - u})`; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 2, y - r * .4, x - r * .6, y - r * 1.8, x, y - r * .5); ctx.bezierCurveTo(x + r * .6, y - r * 1.8, x + r * 2, y - r * .4, x, y + r); ctx.fill(); }
      else if (p.kind === "text") { const sc = u < .15 ? backOut(u / .15) : 1; ctx.font = `400 ${Math.max(10, k * .34 * sc)}px 'Lilita One',sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = Math.max(2, k * .06); ctx.strokeStyle = `rgba(75,58,47,${1 - u})`; ctx.strokeText(p.text, x, y); ctx.fillStyle = css(p.col, 1 - u); ctx.fillText(p.text, x, y); }
      else if (p.kind === "pulse") { const e = u * u * (3 - 2 * u), k2 = L.U; ctx.globalCompositeOperation = "lighter";
        for (let j = 9; j >= 0; j--) { const [qx, qy] = along(p.pts, e - j * .025); radial(qx, qy, k2 * (.28 - j * .022), [255, 255, 255], [60, 255, 220], (1 - j / 10) * .8); }
        const [hx, hy] = along(p.pts, e), fl = art("fx-flare"); if (fl) { const r = k2 * .5 * (1 + .12 * Math.sin(p.t * 40)); ctx.drawImage(fl, hx - r, hy - r, r * 2, r * 2); } else radial(hx, hy, k2 * .55, [255, 255, 255], [90, 255, 225], .9); ctx.globalCompositeOperation = "source-over"; if (u > .97 && p.done) { const d = p.done; p.done = null; d(); } }
      else if (p.kind === "flash") { ctx.globalCompositeOperation = "lighter"; radial(x, y, k * (.3 + easeOut(u) * 1.3), [255, 255, 240], p.col, (1 - u) * (1 - u)); ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "beam") { ctx.globalCompositeOperation = "lighter"; const w = k * .42 * (1 - u * .5), h = k * (1.6 + u * .8), g = ctx.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, css(p.col, 0)); g.addColorStop(.7, css(p.col, .45 * (1 - u))); g.addColorStop(1, css([255, 255, 255], .7 * (1 - u)));
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
      else if (p.kind === "ember") { ctx.globalCompositeOperation = "lighter"; radial(x, y, k * p.size * (1.5 - u * .5), [255, 255, 245], p.col, (1 - u) * .95); ctx.globalCompositeOperation = "source-over"; ell(x, y, k * p.size * .42 * (1 - u), k * p.size * .42 * (1 - u), css(p.col, 1 - u * .6)); }
      else if (p.kind === "rocket") { ctx.globalCompositeOperation = "lighter"; radial(x, y, k * .34, [255, 255, 255], p.col, .95); ctx.globalCompositeOperation = "source-over"; ell(x, y, k * .06, k * .05, "#fffbe8"); if (!reduced()) for (let j = 0; j < 2; j++) spawn({kind: "spark", X: p.X - p.vX * dt * j * .5, Z: p.Z, Y: p.Y + (Math.random() - .5) * .08, vX: -p.vX * .08, vY: -.2, g: -1.2, ttl: .45, size: .075, col: j ? [255, 240, 190] : p.col}); }
      else if (p.kind === "wrench") { ctx.globalAlpha = 1 - u; star(x, y, k * .14 * (1 + Math.sin(u * Math.PI) * .4), p.t * 6); ctx.globalAlpha = 1; }
    }
  }

  // A closed loop keeps a gold shine that travels round it.
  function loopGlow(t) { let n = 0; for (const i of D.ring) { const b = anim.poles.get(i); if (b !== undefined && t < b + .6) continue; const [x, y, k] = poleTop(i), w = reduced() ? .5 : .5 + .5 * Math.sin(t * 2.6 - (Math.atan2(R.row(i) - ROWS / 2, R.col(i) - COLS / 2) * 2) + n * 0); glow(x, y, k * .42, GOLD, .25 + .5 * w * w); n++; } }

  // ---------------------------------------------------------------- one frame
  let last = now();
  function frame() {
    const t0 = now(), idle = !reduced() && phase === "pick" && !ghost && !parts.length && t0 - Q.busy > 2.5 && Math.abs(cam.kick) < .02;
    if (over || idle && Q.n++ % 2) { requestAnimationFrame(frame); return; }
    const t = t0, dt = Math.min(.05, t - last); last = t;
    if (!idle && !Q.low && s) { Q.slow = lerp(Q.slow, dt > 1 / 35 ? 1 : 0, .03); if (Q.slow > .8) { Q.low = true; cam.set = false; layout(); } }
    if (s && L.U) {
      // Camera: ease toward its target; a placed piece gives it a little kick.
      const e = reduced() ? 1 : 1 - Math.pow(.001, dt); cam.fx = lerp(cam.fx, cam.tx, e); cam.fy = lerp(cam.fy, cam.ty, e); cam.s = lerp(cam.s, cam.ts, e); cam.kick *= Math.pow(.02, dt);
      const sc = cam.s * (1 + cam.kick * .012);
      { const g = reduced() ? 1 : 1 - Math.exp(-dt * 15), f = reduced() ? 1 : 1 - Math.exp(-dt * (gv.drag ? 38 : 16)), a = reduced() ? 1 : 1 - Math.exp(-dt * 26); gv.dx -= gv.dx * g; gv.dz -= gv.dz * g; gv.ax -= gv.ax * a; gv.az -= gv.az * a; gv.spin -= gv.spin * (reduced() ? 1 : 1 - Math.exp(-dt * 13)); gv.fx = lerp(gv.fx, gv.tfx, f); gv.fz = lerp(gv.fz, gv.tfz, f);
        gv.hop = Math.max(0, gv.hop - dt * 3.2); gv.lift = lerp(gv.lift, (gv.drag ? .26 : .12) + (reduced() ? 0 : .03 * Math.sin(t * 3) + Math.sin(gv.hop * Math.PI) * .22 * gv.hop), reduced() ? 1 : 1 - Math.exp(-dt * 14)); }
      paint(t, dt, sc);
    }
    requestAnimationFrame(frame);
  }
  // Draws the town as it stands, at time t, onto the current canvas.
  function paint(t, dt, sc) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (W / 2 - cam.fx * sc), dpr * (H / 2 - cam.fy * sc));
    const sk = sky(); glows.length = 0;
    drawSky(sk, t); drawSlab(); drawGround(t); boardLight();
    // Objects, far rows first; in each row, outer columns first so side faces tuck behind their neighbours.
    const order = [...Array(COLS).keys()], gc = new Set(ghost ? ghostCells() : []), done = new Set();
    for (let r = 0; r < ROWS; r++) { for (const c of order) { const i = R.idx(c, r), k = s.tiles[i];
        if (k === "T") drawTree(i, t); else if (k === "F") drawStand(i, t); else if (k === "M") drawMill(i, t); else if (k === "K") drawWorkshop(i, t); else if (k === "V") drawRaised(i, t); else if (k === "P") drawPark(i, t); else if (R.HOMES.has(k) || k === "h") drawHome(i, t, sk); else if (k === "D") drawDepot(i, t, sk, false); else if (k === "R") drawDepot(i, t, sk, true);
        drawWish(i, t); if (D.ins.size) drawBloom(i, t); const mineHere = D.net.has(i) || i === s.depot, theirs = D.rnet.has(i);
        if (D.net.has(i)) drawPole(i, t, sk, false); if (theirs && k === "Z") drawPole(i, t, sk, true);
        for (const j of R.around(i)) { if (!done.has(j)) continue; if (mineHere && (D.net.has(j) || j === s.depot)) drawWire(j, i, t, sk, false); if (theirs && k === "Z" && D.rnet.has(j)) drawWire(j, i, t, sk, true); }
        done.add(i); }
    }
    if (!Q.low) { clouds(t); motes(t, sk); }
    if (D.ring.size) loopGlow(t);
    plugs(t);
    // The piece in hand, drawn see-through on top, with its wires to the network.
    if (ghost) { const a = .97; for (const i of gc) { for (const j of R.around(i)) if (D.all.has(j) || gc.has(j)) drawWire(j, i, t, sk, false, a); drawPole(i, t, sk, false, a); }
      // Snap: a bright spark where the piece plugs into your lines; if it touches nothing, a red edge and an
      // unplugged mark over it.
      let touch = 0; for (const i of gc) for (const j of R.around(i)) if (D.all.has(j) && !gc.has(j)) { touch++; const p = poleTop(i), q = poleTop(j), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, k = p[2], sp = .8 + .2 * Math.sin(t * 12 + i);
        glow(x, y, k * .5 * sp, [180, 255, 240], .9); ctx.save(); ctx.translate(x, y); ctx.rotate(reduced() ? 0 : t * 2); ctx.fillStyle = "#ffffff"; ctx.beginPath(); for (let n = 0; n < 8; n++) { const ang = n * Math.PI / 4, rr = n % 2 ? k * .03 : k * .1 * sp; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } ctx.fill(); ctx.restore(); }
      drawBlocked(); if (gc.size && !touch) { const cs = [...gc], cx = cs.reduce((v, i) => v + TX(R.col(i)), 0) / cs.length, cz = cs.reduce((v, i) => v + R.row(i), 0) / cs.length + .5, [x, y, k] = P(cx + gOff()[0], cz + gOff()[1], 1.05 + gv.lift), u = k * .13;
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "#6a1414"; ctx.lineWidth = Math.max(2, k * .03); ctx.beginPath(); ctx.arc(x, y, u * 1.5, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#e24b4a"; ctx.lineWidth = Math.max(2, k * .035); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x - u * .9, y + u * .2); ctx.lineTo(x - u * .25, y + u * .2); ctx.moveTo(x - u * .25, y - u * .35); ctx.lineTo(x - u * .25, y + u * .7); ctx.moveTo(x + u * .25, y - u * .35); ctx.lineTo(x + u * .25, y + u * .7); ctx.moveTo(x + u * .25, y + u * .2); ctx.lineTo(x + u * .9, y + u * .2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - u * .9, y - u * .9); ctx.lineTo(x + u * .9, y + u * .9); ctx.stroke(); }
      if (R.PIECES[ghost.kind].tower) for (const i of gc) { const c = R.col(i), r = R.row(i) + gOff()[1]; path(gq(X0(c) - 1 + gOff()[0], r - 1, X0(c) + 2 + gOff()[0], r + 2)); ctx.strokeStyle = `rgba(34,203,182,${.6 + .3 * Math.sin(t * 5)})`; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]); }
      if (ghost.valid) for (const h of ghost.lights) { const [x, y, k] = P(TX(R.col(h)), R.row(h) + .5, .45); glow(x, y, k * .9, TEAL, .45 + .3 * Math.sin(t * 7 + h)); } }
    // Night: multiply the world toward deep blue, then add every glow on top.
    if (sk.night > .01) { ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = css(mix([255, 255, 255], [38, 48, 110], sk.night)); ctx.fillRect(-W, -H, W * 3, H * 3); }
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r, c, a0] of glows) { const a = party && c[0] < 100 && c[2] > 150 ? a0 * .3 : a0, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.globalCompositeOperation = "source-over";
    if (party) drawParty(t);
    if (!posing) drawParts(dt);
    if (ghost && ghost.valid && ghost.lights.length) { const cs = ghostCells(), mid = cs[Math.floor(cs.length / 2)], [x, y, k] = P(TX(R.col(mid)) + gOff()[0], R.row(mid) + .3 + gOff()[1], 1.15 + gv.lift + Math.sin(t * 5) * .05);
      const txt = "+" + ghost.lights.length; ctx.font = `400 ${Math.max(14, k * .42)}px 'Lilita One',sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const tw = ctx.measureText(txt).width + k * .3;
      ctx.fillStyle = "#14937f"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - k * .25, tw, k * .5, k * .25); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(txt, x, y + 1); }
    // A soft vignette.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const vg = ctx.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, H * .85); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(10,15,40,${.18 + sk.night * .25})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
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
    zap: () => { note(1800, {type: "sine", dur: .18, vol: .05, glide: 2.2}); note(90, {type: "triangle", dur: .12, vol: .1, glide: .6}); },
    snap: () => { note(2400, {type: "square", dur: .02, vol: .05}); note(320, {type: "triangle", dur: .09, vol: .18, glide: .5}); },
    combo: n => [0, 2, 4, 7, 9].slice(0, Math.min(5, n + 1)).forEach((d, k) => note(SCALE[Math.min(SCALE.length - 1, d + 3)], {dur: .45, vol: .13, when: .05 + k * .06})),
    fanfare: () => [0, 2, 4, 7].forEach((n, k) => note(SCALE[n], {dur: .5, vol: .16, when: k * .09})),
    street: () => [4, 5, 7, 9, 10].forEach((n, k) => note(SCALE[n], {dur: .4, vol: .13, when: k * .06})),
    night: () => [[261.6, 0], [329.6, .08], [392, .16], [523.3, .3]].forEach(([f, w]) => note(f, {dur: 1.4, vol: .09, when: w})),
    morning: () => [0, 2, 4, 5, 7].forEach((n, k) => note(SCALE[n] / 2, {type: "triangle", dur: .35, vol: .12, when: k * .08})),
    putt: () => note(95 + Math.random() * 15, {type: "triangle", dur: .07, vol: .09}),
    star: n => { note(SCALE[6 + n], {dur: .8, vol: .2}); note(SCALE[6 + n] * 1.5, {dur: .6, vol: .08, when: .05}); }
  };

  // ---------------------------------------------------------------- HUD and talk
  // holding: while a placement plays out, the count and the bar follow the homes as they light, not the final score.
  let shown = 0, holding = false;
  function hud() {
    if (!s) return; const town = R.TOWNS[s.L.town - 1];
    $("town-name").textContent = s.L.demo ? s.L.name : s.L.day ? `${s.L.name} · ${dayWord(s.L.day)}` : `${town.name} · Level ${s.L.n}`; wishChip();
    const lit = holding ? shown : D.score; if (lit !== shown) { J()?.countUp?.($("lit"), shown, lit, 400); if (lit > shown) J()?.hop?.($("lit-pill")); shown = lit; } else $("lit").textContent = lit;
    $("total").textContent = D.total; $("used").textContent = s.used; $("par").textContent = s.L.par; $("reach-wrap").hidden = !s.L.reach; $("reach").textContent = s.L.reach || 0;
    const pp = $("par-pill"); pp.classList.toggle("over", s.used > s.L.par); pp.classList.toggle("at", s.used === s.L.par && !R.done(s));
    $("bar-fill").style.width = (D.total ? lit / D.total * 100 : 0) + "%";
    const hb = $("btn-hint"), left = s.hints ?? R.HINTS; $("hint-n").textContent = left; hb.disabled = phase !== "pick" || left <= 0; hb.setAttribute("aria-label", `Hint, ${left} left in this level`);
    $("btn-undo").disabled = phase !== "pick" || !s.history.length; $("btn-restart").disabled = phase !== "pick" || !s.history.length;
    canvas.setAttribute("aria-label", `${s.L.demo ? s.L.name + ", a demo" : s.L.day ? s.L.name + ", Town of the Day" : town.name + ", level " + s.L.n}. ${lit} of ${D.total} homes lit. ${s.used} pieces used, par ${s.L.par}${s.L.reach ? `, signal reach ${s.L.reach}` : ""}.${s.L.wish ? ` Wish: ${R.wishText(s.L).short}, ${WISH_WORD[R.wishState(s)]}.` : ""}`);
  }
  // The wish chip at the top of the town: its picture, the wish in a few words, and how it stands. Tap it to hear more.
  const WISH_WORD = {met: "granted", open: "still open", lost: "missed, undo to get it back"}, wishPic = w => ({bone: "wish-biscuit", flowers: "wish-flower-a"})[w.k];
  const wishIcon = w => wishPic(w) ? `<img src="/images/tycoon2/${wishPic(w)}.webp" alt="" width="26" height="26">` : `<svg width="24" height="24" aria-hidden="true"><use href="#i-star"/></svg>`;
  let wishWas = null;
  function wishChip() {
    const el = $("wish"), st = R.wishState(s); el.hidden = !st; if (!st) { wishWas = null; return; }
    if (el.dataset.id !== s.L.id) { el.dataset.id = s.L.id; el.innerHTML = `${wishIcon(s.L.wish)}<span>${R.wishText(s.L).short}</span><i aria-hidden="true"></i>`; wishWas = st; }
    el.className = "t2-wish " + st; el.setAttribute("aria-label", `Wish: ${R.wishText(s.L).short}. ${WISH_WORD[st][0].toUpperCase() + WISH_WORD[st].slice(1)}.`);
    if (st !== wishWas && st === "met") { J()?.hop?.(el); J()?.burst?.(el, {count: 10, size: 9}); } wishWas = st;
  }
  // Mack or Pooch says something in the bubble (and hops). Kind "folk" gets a gold edge, "bad" a soft pink one.
  function say(text, who = "mack", kind = "") { const el = $("say"); el.textContent = text; el.className = "t2-say" + (kind ? " " + kind : ""); const pup = $("pup-" + who); pup.classList.remove("hop"); void pup.offsetWidth; pup.classList.add("hop"); }
  // A big word across the scene.
  function banner(text, sub = "") { const b = $("banner"); b.innerHTML = ""; b.append(text); if (sub) { const sm = document.createElement("small"); sm.textContent = sub; b.append(sm); } b.classList.remove("show"); b.classList.toggle("party", !!party); void b.offsetWidth; b.classList.add("show"); }
  const tipOnce = (key, text, who) => { if (save.tips[key]) return false; save.tips[key] = 1; persist(); say(text, who); return true; };
  const cap = t => t[0].toUpperCase() + t.slice(1);

  // ---------------------------------------------------------------- cards
  let phase = "busy", ghost = null, hint = null;
  const ghostCells = () => ghost && ghost.at >= 0 ? R.cover(s, ghost.kind, ghost.rot, ghost.at) || [] : [];
  // Where the piece in hand appears to be: offsets (in tiles) that ease to nothing, so it glides between tiles, leans a
  // little toward the finger while dragged, floats while held, and its footprint twists when it turns.
  // drag: the piece is held (on the town or dragged from a card): it floats right under the finger (fx, fz ease fast
  // toward tfx, tfz) while its footprint (ax, az) snaps from tile to tile; let go and it settles into the footprint.
  const gv = {dx: 0, dz: 0, fx: 0, fz: 0, tfx: 0, tfz: 0, ax: 0, az: 0, spin: 0, lift: 0, hop: 0, px: 0, pz: 0, drag: false};
  const gOff = () => [gv.dx + gv.fx, gv.dz + gv.fz];
  // The piece's top-left tile when its middle cell sits on a tile, kept on the board.
  function anchorFor(kind, rot, tile) { const cells = R.shape(kind, rot), mid = cells[Math.floor(cells.length / 2)], cw = Math.max(...cells.map(c => c[0])), ch = Math.max(...cells.map(c => c[1]));
    return R.idx(clamp(R.col(tile) - mid[0], 0, COLS - 1 - cw), clamp(R.row(tile) - mid[1], 0, ROWS - 1 - ch)); }
  // The tile under the piece's middle cell.
  const midTile = () => { const cells = R.shape(ghost.kind, ghost.rot), m = cells[Math.floor(cells.length / 2)]; return R.idx(R.col(ghost.at) + m[0], R.row(ghost.at) + m[1]); };
  // Starts the glide from the old spot (and the twist, if it turned) to where the piece now is.
  function glide(oldAt, turned) { if (oldAt < 0 || reduced()) return; const ddx = R.col(oldAt) - R.col(ghost.at), ddz = R.row(oldAt) - R.row(ghost.at); gv.ax += ddx; gv.az += ddz;
    if (gv.drag && !turned) { gv.fx += ddx; gv.fz += ddz; } else { gv.dx += ddx; gv.dz += ddz; } if (turned) { gv.spin -= Math.PI / 2; gv.hop = 1; const m = midTile(); gv.px = TX(R.col(m)); gv.pz = R.row(m) + .5; } }
  const DESC = {two: "2 tiles", three: "3 in a row", four: "4 in a row", corner: "Turns a corner", tee: "Splits three ways", ell: "Long bend", zig: "Steps sideways", tower: "Lights 8 around", boost: "Boosts signal"};
  // A piece drawn on its card: raised grass blocks with poles and a glowing wire (or a tower or booster).
  function cardArt(cv, kind) {
    const k = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 100, h = cv.clientHeight || 60; cv.width = w * k; cv.height = h * k; const g = cv.getContext("2d"); g.scale(k, k);
    // The painted card picture (art batch 9), fitted inside the card; the shapes below are drawn only until it loads.
    const pim = art("card-" + kind); if (pim) { const f = Math.min((w - 4) / pim.naturalWidth, (h - 2) / pim.naturalHeight), dw = pim.naturalWidth * f, dh = pim.naturalHeight * f; g.drawImage(pim, (w - dw) / 2, (h - dh) / 2, dw, dh); return; }
    const cells = R.shape(kind, 0), cw = Math.max(...cells.map(c => c[0])) + 1, ch = Math.max(...cells.map(c => c[1])) + 1, u = Math.min((w - 10) / cw, (h - 12) / (ch * .74 + .3)), ox = (w - cw * u) / 2, oy = (h - ch * .74 * u) / 2 + 3;
    const at = (c, r) => [ox + c * u, oy + r * u * .74], one = R.PIECES[kind].tower || R.PIECES[kind].boost;
    for (const [c, r] of cells.slice().sort((a, b) => a[1] - b[1])) { const [x, y] = at(c, r), ww = u - 2, hh = u * .74 - 2;
      g.fillStyle = "#6a4428"; g.fillRect(x + 1, y + 1 + hh * .3, ww, hh); const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, "#8fd16b"); gr.addColorStop(1, "#64ad4a"); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 1, y + 1, ww, hh, 3); g.fill(); }
    const tops = cells.map(([c, r]) => { const [x, y] = at(c + .5, r + .4); return [x, y, x, y - u * (one ? .8 : .5)]; });
    g.lineCap = "round";
    if (!one) { g.shadowColor = "#22cbb6"; g.shadowBlur = 6; g.strokeStyle = "#1fb8a5"; g.lineWidth = 2.2; for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) if (Math.abs(cells[a][0] - cells[b][0]) + Math.abs(cells[a][1] - cells[b][1]) === 1) { const p = tops[a], q = tops[b]; g.beginPath(); g.moveTo(p[2], p[3]); g.quadraticCurveTo((p[2] + q[2]) / 2, (p[3] + q[3]) / 2 + u * .08, q[2], q[3]); g.stroke(); } g.shadowBlur = 0; }
    for (const [x, y, tx, ty] of tops) { if (R.PIECES[kind].tower) { g.strokeStyle = "#7d8aa0"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - u * .16, y); g.lineTo(tx, ty); g.lineTo(x + u * .16, y); g.stroke(); g.shadowColor = "#22cbb6"; g.shadowBlur = 10; g.fillStyle = "#c8fff6"; g.beginPath(); g.arc(tx, ty, 3, 0, TAU); g.fill(); g.shadowBlur = 0;
        g.strokeStyle = "rgba(34,203,182,.75)"; g.setLineDash([3, 3]); g.strokeRect(x - u * .9, y - u * .55, u * 1.8, u * 1.05); g.setLineDash([]); }
      else if (R.PIECES[kind].boost) { g.fillStyle = "#2f8f7f"; g.fillRect(x - u * .2, y - u * .35, u * .4, u * .35); g.fillStyle = "#46c3ad"; g.fillRect(x - u * .2, y - u * .42, u * .4, u * .08); g.shadowColor = "#7affc8"; g.shadowBlur = 12; g.fillStyle = "#eafff7"; g.beginPath(); g.arc(x, y - u * .5, 3.5, 0, TAU); g.fill(); g.shadowBlur = 0; }
      else { g.strokeStyle = "#8b6340"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = "#1fb8a5"; g.lineWidth = 2; g.beginPath(); g.moveTo(tx - u * .12, ty + 2); g.lineTo(tx + u * .12, ty + 2); g.stroke(); } }
  }
  // The hand: three card slots (an empty slot once the deck runs out) and the Next chip.
  // In towns with a workshop a fourth slot shows the bonus piece it will make; gift deals that card in.
  function renderTray(dealt = -1, gift = false) {
    const box = $("cards"); box.innerHTML = ""; turnDeg.fill(0); box.classList.toggle("five", !!s.L.gift);
    s.hand.forEach((kind, n) => { const b = document.createElement("button"); b.className = "t2-card" + (dealt === n || dealt === 9 || gift && n === 3 ? " deal" : "") + (n === 3 ? " bonus" : "");
      if (!kind && n === 3 && ![...D.stands].some(i => s.tiles[i] === "K")) { b.classList.add("t2-giftslot"); b.setAttribute("aria-label", `Bonus piece: ${R.PIECES[s.L.gift].name}. Light the workshop to get it.`); b.innerHTML = `<span class="t2-art"><canvas aria-hidden="true" data-k="${s.L.gift}"></canvas></span><span><b>Bonus</b><small>Workshop</small></span>`;
        b.onclick = () => { if (phase !== "pick") return; rowShow = {f: s.tiles.indexOf("K"), until: now() + 2.5}; say(`Light the workshop and it makes you this ${R.PIECES[s.L.gift].name.toLowerCase()}.`, "pooch"); J()?.hop?.(b); }; box.append(b); requestAnimationFrame(() => cardArt(b.querySelector("canvas"), s.L.gift)); return; }
      if (!kind) { b.disabled = true; b.classList.add("empty"); b.innerHTML = "<span><b>Empty</b><small>No cards left</small></span>"; box.append(b); return; }
      const fits = R.spots(s, kind).length > 0; b.style.animationDelay = (dealt === 9 ? n * 90 : 0) + "ms"; b.setAttribute("aria-pressed", ghost?.slot === n ? "true" : "false"); b.disabled = !fits || phase !== "pick";
      b.innerHTML = `<span class="t2-art"><canvas aria-hidden="true" data-k="${kind}"></canvas></span><span><b>${R.PIECES[kind].name}</b><small>${fits ? DESC[kind] : "No room"}</small></span>`;
      b.onpointerdown = e => cardDown(e, n, b); b.onpointermove = cardMove; b.onpointerup = cardUp; b.onpointercancel = e => { if (cd && e.pointerId === cd.id) { cd = null; chip(null); gv.drag = false; } };
      b.onclick = e => { if (e.detail === 0) tapCard(n); }; box.append(b); requestAnimationFrame(() => cardArt(b.querySelector("canvas"), kind)); });
    // Next: the card that fills the slot you play, and how many are left. Tap it for the whole deck.
    const nx = document.createElement("button"), up = R.next(s), more = Math.max(0, s.deck.length - s.ptr); nx.className = "t2-nextchip"; nx.id = "next-chip";
    // Its name is its visible text, with the next card's name added for screen readers.
    nx.innerHTML = up.length ? `<small>Next</small> <canvas aria-hidden="true" data-k="${up[0]}"></canvas> <small>${more} left</small><span class="sr-only">: ${R.PIECES[up[0]].name}. Tap to see the whole deck in order.</span>` : `<small>Next</small> <span class="none">Deck<br>empty</span>`;
    
    nx.onclick = deckSheet; box.append(nx); if (up.length) requestAnimationFrame(() => cardArt(nx.querySelector("canvas"), up[0]));
    if (dealt >= 0) note(880, {dur: .08, vol: .06});
    buttons(); hud();
  }
  // The deck in order, for planning ahead.
  function deckSheet() {
    const rest = s.deck.slice(s.ptr);
    sheet(`<h2 id="panel-title">Up next</h2><p>${rest.length ? "Cards come in this order. Each one fills the slot you just played." : "The deck is empty. Only the cards in your hand are left."}</p>
      <div class="t2-deck">${rest.map((k, n) => `<div><i>${n + 1}</i><canvas data-k="${k}"></canvas><b>${R.PIECES[k].name}</b></div>`).join("")}</div><div class="t2-row"><button class="t2-btn go" id="d-ok" style="grid-column:1/-1">Back to the town</button></div>`);
    $("panel").querySelectorAll("canvas[data-k]").forEach(cv => requestAnimationFrame(() => cardArt(cv, cv.dataset.k))); $("d-ok").onclick = close;
  }
  function buttons() { const one = ghost && R.shape(ghost.kind).length === 1; $("btn-rotate").disabled = !ghost || one; $("btn-place").disabled = !ghost || !ghost.valid; cardTurn(); }
  // The picked card's picture turns with its piece (always clockwise, a quarter at a time); other cards sit upright.
  const turnDeg = [0, 0, 0, 0];
  function cardTurn() { document.querySelectorAll("#cards .t2-card").forEach((b, k) => { const cv = b.querySelector("canvas"); if (!cv) return;
    if (!ghost || ghost.slot !== k) { if (turnDeg[k]) { turnDeg[k] = 0; cv.style.transform = ""; } return; }
    const cur = ((turnDeg[k] / 90) % 4 + 4) % 4; turnDeg[k] += ((ghost.rot - cur + 4) % 4) * 90; const odd = (turnDeg[k] / 90) % 2, sc = odd ? Math.min(1, cv.clientHeight / Math.max(1, cv.clientWidth)) * 1.05 : 1;
    cv.style.transform = turnDeg[k] ? `rotate(${turnDeg[k]}deg) scale(${sc.toFixed(3)})` : ""; }); }
  // Picks a card. The piece waits in hand until the player taps or drags it onto the town; switching cards keeps the
  // piece where the last one was, so shapes are easy to compare in one place.
  function pick(n) {
    if (phase !== "pick") return; const kind = s.hand[n]; if (!kind || !R.spots(s, kind).length) return;
    const at = ghost && ghost.at >= 0 ? ghost.at : -1; ghost = {slot: n, kind, rot: hint && hint.kind === kind ? hint.rot : 0, at: -1, valid: false, lights: []}; if (at >= 0) moveGhost(at, true); else buttons();
    J()?.play?.("tap"); sfx.turn(); document.querySelectorAll(".t2-card").forEach((b, k) => b.setAttribute("aria-pressed", k === n ? "true" : "false"));
    if (ghost.at < 0 && !tipOnce("drag", "Now tap the town where it should go. Drag to slide it, tap it to turn it, then press Place.", "pooch")) say(R.PIECES[kind].name + ": tap the town to put it down.", "pooch");
    if (R.PIECES[kind].tower) tipOnce("tower", "A tower lights the homes in the eight tiles around it. No front door needed!", "mack");
    if (R.PIECES[kind].boost) tipOnce("boost", "A booster starts the signal fresh, as if the Depot were right there.", "pooch");
  }
  function check() { if (ghost.at < 0) { ghost.valid = false; ghost.lights = []; ghost.pre = null; buttons(); return; } ghost.valid = R.canPlace(s, ghost.kind, ghost.rot, ghost.at); ghost.lights = ghost.valid ? R.wouldLight(s, ghost.kind, ghost.rot, ghost.at) : []; ghost.pre = null;
    if (ghost.valid && R.special(s)) { const cells = ghostCells(), ch = R.chain(s, [...s.net, ...cells], R.PIECES[ghost.kind].tower ? [...s.towers, ...cells] : s.towers); ghost.pre = {stands: [...ch.stands].filter(i => !D.stands.has(i)), ins: [...ch.ins].filter(i => !D.ins.has(i) && !D.all.has(i))}; }
    buttons(); }
  // Moves the ghost so its middle sits on a tile (or its top-left, asIs), nudged to stay on the board.
  function moveGhost(tile, asIs = false) {
    if (!ghost || tile < 0) return; const cells = R.shape(ghost.kind, ghost.rot), cw = Math.max(...cells.map(c => c[0])), ch = Math.max(...cells.map(c => c[1]));
    const at = asIs ? R.idx(clamp(R.col(tile), 0, COLS - 1 - cw), clamp(R.row(tile), 0, ROWS - 1 - ch)) : anchorFor(ghost.kind, ghost.rot, tile);
    if (at !== ghost.at) { const first = ghost.at < 0, old = ghost.at; ghost.at = at; glide(old); check(); if (first) { sfx.thunk(0); cam.kick = .4; gv.hop = 1; } else sfx.tick(); }
  }
  // Turns the piece about its middle cell. On the town it skips the ways that won't fit there (when any way fits).
  function rotate() { if (!ghost || R.shape(ghost.kind).length === 1) return; if (ghost.at < 0) { ghost.rot = (ghost.rot + 1) % 4; sfx.turn(); cardTurn(); return; }
    const m = midTile(), old = ghost.at, ways = [1, 2, 3, 4].map(k => (ghost.rot + k) % 4).map(r => [r, anchorFor(ghost.kind, r, m)]), ok = ways.find(([r, a]) => R.canPlace(s, ghost.kind, r, a)) || ways[0];
    [ghost.rot, ghost.at] = ok; glide(old, true); check(); sfx.turn(); J()?.press?.($("btn-rotate")); }
  // After a drag ends on a spot where the piece won't fit, it turns itself to a way that does fit there (the one that
  // lights the most homes), if there is one.
  function fitTurn() { if (!ghost || ghost.at < 0 || ghost.valid || R.shape(ghost.kind).length === 1) return; const m = midTile(), old = ghost.at;
    const best = [1, 2, 3].map(k => (ghost.rot + k) % 4).map(r => [r, anchorFor(ghost.kind, r, m)]).filter(([r, a]) => R.canPlace(s, ghost.kind, r, a)).sort((a, b) => R.wouldLight(s, ghost.kind, b[0], b[1]).length - R.wouldLight(s, ghost.kind, a[0], a[1]).length)[0];
    if (!best) return; [ghost.rot, ghost.at] = best; glide(old, true); check(); sfx.turn(); }

  // ---------------------------------------------------------------- hints and the first-round guide
  // A hint: the next move of an answer in par from here (the stored answer while the player follows it, else the
  // solver). If no answer is left from here, it says so and points at Undo. Three per level.
  function showHint() {
    if (phase !== "pick") return; const left = s.hints ?? R.HINTS; if (left <= 0) { sfx.nope(); say("No hints left in this level. You've got this!", "mack"); return; }
    const onTrack = s.history.every((h, k) => s.L.sol[k] && h.slot === s.L.sol[k][0] && h.rot === s.L.sol[k][1] && h.at === s.L.sol[k][2]);
    let move = onTrack && s.L.sol[s.history.length]; if (!move) { const found = R.solve(s, 40); move = found && found[0]; R.use(s); }
    if (!move) { sfx.nope(); J()?.shake?.($("btn-undo")); say(R.special(s) ? "I can't spot a way from here. Undo a piece or two and try another way." : "From here, these cards can't reach every home. Undo a piece or two and try another way.", "mack", "bad"); return; }
    const [slot, rot, at] = move; s.hints = left - 1; hint = {kind: s.hand[slot], rot, at, until: now() + 9}; ghost = null; pick(slot); ghost.rot = rot; ghost.at = -1; check();
    const lights = R.wouldLight(s, hint.kind, rot, at).length;
    say(`Try the ${R.PIECES[hint.kind].name} on the gold tiles${lights ? `: it lights ${lights} home${lights > 1 ? "s" : ""}` : ". It sets up the next piece"}. Tap there, then Place.`, "mack");
    J()?.play?.("shine"); J()?.glow?.($("btn-hint"), {small: true}); hud();
  }
  // Puts the invisible guide target over tiles, so the shared guide can ring them on the town.
  function target(tiles) {
    const el = $("t2-target"), st = $("stage").getBoundingClientRect(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const i of [].concat(tiles)) { const c = R.col(i), r = R.row(i); for (const [X, Z] of [[X0(c), r], [X0(c) + 1, r], [X0(c), r + 1], [X0(c) + 1, r + 1]]) { const [x, y] = P(X, Z), p = toClient(x, y); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } }
    Object.assign(el.style, {left: x0 - st.left + "px", top: y0 - st.top + "px", width: x1 - x0 + "px", height: y1 - y0 + "px"}); return el;
  }
  // The first-level guide (shared NTCoach, shown once): the goal, front doors, pick, tap the town, Place.
  function guide() {
    if (!window.NTCoach?.owns("tycoon2") || s.L.id !== "1-1" || s.history.length) return;
    const [slot, rot, at] = s.L.sol[0], kind = s.hand[slot], cells = R.cover(s, kind, rot, at); save.tips.drag = 1;
    const home = s.tiles.findIndex((k, h) => R.HOMES.has(k) && cells.includes(R.door(h))), door = home >= 0 ? R.door(home) : at;
    window.NTCoach.run("tycoon2", [
      {at: "#lit-pill", text: "Your goal: light every home in town. Then the whole street glows.", pup: "pooch"},
      {at: () => target(home >= 0 ? [home, door] : door), text: "A home lights up when a line runs past its front door, the side with the welcome mat.", pup: "mack", pad: 4},
      {at: () => document.querySelectorAll(".t2-card")[slot], text: "Pick this card.", until: "tap", pup: "pooch"},
      {at: () => target(cells), text: "Now tap the town right here to put it down.", pad: 4, pup: "mack",
        until: next => { if (ghost) ghost.rot = rot; hint = {kind, rot, at, until: now() + 600}; const id = setInterval(() => { if (ghost && ghost.valid && ghost.at === at) { clearInterval(id); next(); } }, 120); return () => clearInterval(id); }},
      {at: "#btn-place", text: "Pieces must touch the Depot or your other lines. Press Place!", until: "tap", pup: "pooch"}
    ]);
  }
  // The second half, after the first piece lands: par, the Next chip, Undo and hints.
  function guideMore(tries = 0) {
    if (!window.NTCoach?.owns("tycoon2more") || s.L.town !== 1) return;
    if (window.NTCoach.owns("tycoon2")) { if (tries < 20) setTimeout(() => guideMore(tries + 1), 500); return; }
    window.NTCoach.run("tycoon2more", [
      {at: "#par-pill", text: "Par is the fewest pieces this town can be lit with. Match it for three stars.", pup: "pooch"},
      {at: "#next-chip", text: "This is the next card in the deck. It fills the slot you play. Tap it to see the whole deck in order.", pup: "mack"},
      {at: "#btn-undo", text: "Undo is free, as often as you like. Try ideas!", pup: "pooch"},
      {at: "#btn-hint", text: "Stuck? The bulb shows a good next move. Three per level.", pup: "mack"}
    ], {delay: 900});
  }

  // ---------------------------------------------------------------- placing and undo
  const LIT_LINES = ["Look at them glow!", "Lights on!", "Hello, neighbours!", "The street is waking up!"], NONE_LINES = ["No homes yet. Lines light homes they pass at the front door.", "That one sets things up. Front doors are where the welcome mats are."];
  const pickLine = a => a[Math.floor(Math.random() * a.length)];
  async function placeNow() {
    if (phase !== "pick" || !ghost) return;
    if (!ghost.valid) { sfx.nope(); J()?.shake?.($("btn-place")); say(R.cover(s, ghost.kind, ghost.rot, ghost.at)?.some(i => !R.open(s, i) || D.net.has(i)) ? R.cover(s, ghost.kind, ghost.rot, ghost.at).some(i => s.tiles[i] === "V" && !s.bridge) ? "That bridge is up. Light the water wheel to drop it." : "Pieces go on open ground: grass, streets and bridges." : "It needs to touch your lines. Start from the Depot!", "pooch"); return; }
    const {slot, rot, at} = ghost; ghost = null; hint = null; phase = "busy"; const before = D.score, wish = R.wishState(s), empty = !s.hand[3], res = R.place(s, slot, rot, at); res.gift = empty && !!s.hand[3]; res.wish = wish; persist();
    $("cards").classList.add("busy"); buttons(); await celebrate(res, before); $("cards").classList.remove("busy");
    if (res.done) return finale();
    phase = "pick"; renderTray(slot, res.gift); guideMore();
    if (res.stuck) { say(s.hand.every(k => !k) ? "Out of cards, and some homes are still dark. Undo and try another way!" : "No room for these cards. Undo a piece and try another way.", "mack", "bad"); J()?.glow?.($("btn-undo"), {small: true}); }
    else if (s.used === s.L.par && !res.done) say("That's par used up. You can still light the town, for one or two stars.", "mack");
  }
  // The tiles a home's signal runs through: from the Depot along your lines to the pole at its front door (or to the
  // tower that lights it), by the shortest way.
  function signalPath(h) {
    const d = R.door(h), goal = new Set(D.all.has(d) ? [d] : [...D.towers].filter(tw => Math.abs(R.col(tw) - R.col(h)) <= 1 && Math.abs(R.row(tw) - R.row(h)) <= 1)), from = new Map([[s.depot, -1]]), q = [s.depot];
    while (q.length) { const i = q.shift(); if (goal.has(i)) { const out = []; for (let j = i; j >= 0; j = from.get(j)) out.unshift(j); return out; } for (const j of R.around(i)) if (D.all.has(j) && !from.has(j)) { from.set(j, i); q.push(j); } }
    return [s.depot];
  }
  // The juice for one placement: poles spring up one by one, then each new home pops, chimes higher and floats a +1.
  async function celebrate(res, before) {
    const was = {stands: D.stands, ins: D.ins}, had = s.history[s.history.length - 1].bridge, t = now(), order = res.cells.slice().sort((a, b) => Math.min(...R.around(a).map(j => D.all.has(j) ? 0 : 9)) - Math.min(...R.around(b).map(j => D.all.has(j) ? 0 : 9)));
    order.forEach((i, n) => { anim.poles.set(i, t + n * .09); setTimeout(() => { sfx.thunk(n); for (let k = 0; k < 5 && !reduced(); k++) spawn({kind: "puff", X: TX(R.col(i)) + (Math.random() - .5) * .3, Z: R.row(i) + POLE_Z + .05, Y: .02, vX: (Math.random() - .5) * .6, vY: .25, ttl: .6, size: .06, col: [235, 220, 190]}); }, n * 90); });
    for (const h of res.lit) anim.homes.set(h, Infinity); // new homes wait, dark, for their pulse to arrive
    holding = true; shown = before; refresh(); $("lit").textContent = before; cam.kick = 1;
    const newStands = [...D.stands].filter(i => !was.stands.has(i)), newIns = [...D.ins].filter(i => !was.ins.has(i)), direct = i => !D.via || D.via.get(i)?.k === "line"; for (const i of newStands) anim.stands.set(i, Infinity); for (const i of newIns) anim.bloom.set(i, Infinity); if (s.bridge && !had) s.tiles.forEach((k, i) => { if (k === "V") anim.bridge.set(i, Infinity); });
    // Snap sparks where the new piece plugs into the lines that were already there.
    setTimeout(() => { let n = 0; for (const i of res.cells) for (const j of R.around(i)) if (D.all.has(j) && !res.cells.includes(j)) { const a = poleTop(i), b = poleTop(j), X = ((a[0] + b[0]) / 2 - L.cx) / L.U, Zr = ((a[1] + b[1]) / 2 - L.topY) / L.V;
      spawn({kind: "flash", X, Z: Zr, Y: 0, ttl: .3, col: [120, 255, 230]}); for (let k = 0; k < 8 && !reduced(); k++) { const ang = Math.random() * TAU; spawn({kind: "spark", X, Z: Zr, Y: 0, vX: Math.cos(ang) * 1.4, vZ: Math.sin(ang), vY: .8 + Math.random(), g: -5, ttl: .45, size: .04, col: [255, 255, 255]}); } n++; } if (n) sfx.snap(); }, order.length * 90 + 60);
    await wait(order.length * 90 + 200);
    // Then the signal races out from the Depot along the cables; each home lights up the moment its pulse arrives.
    const lit = [...res.lit, ...newStands].filter(direct).map(h => [h, signalPath(h)]).sort((a, b) => a[1].length - b[1].length); let got = 0;
    const lightUp = h => { const n = got++, X = TX(R.col(h)), Z = R.row(h) + .55; anim.homes.set(h, now()); cam.kick = Math.min(2.2, cam.kick + .7);
      spawn({kind: "flash", X, Z, Y: .45, ttl: .5, col: [90, 255, 225]}); if (!reduced()) spawn({kind: "beam", X, Z, Y: .2, ttl: .7, col: [120, 255, 230]});
      burstAt(h, TEAL, 14, 1.2); burstAt(h, GOLD, 6, .9); floatText(h, "+1", [255, 245, 200], 1.35); sfx.chime(n); sfx.zap();
      shown = before + n + 1; J()?.countUp?.($("lit"), before + n, shown, 200); $("bar-fill").style.width = shown / D.total * 100 + "%"; J()?.hop?.($("lit-pill")); };
    const standUp = f => { anim.stands.set(f, now()); cam.kick = 1.6; burstAt(f, GOLD, 16, 1.3); sfx.fanfare(); }, arrive = i => R.MARKS.has(s.tiles[i]) ? standUp(i) : lightUp(i);
    if (lit.length) sfx.zap();
    await Promise.all(lit.map(([h, path], n) => new Promise(ok => { const pts = path.map(i => poleTop(i).slice(0, 2)), [hx, hy] = P(TX(R.col(h)), R.row(h) + .55, .45); pts.push([hx, hy]);
      if (reduced() || pts.length < 2) return setTimeout(() => { arrive(h); ok(); }, n * 140);
      let once = false; const fire = () => { if (once) return; once = true; arrive(h); ok(); }, ttl = clamp(pts.length * .075, .35, .9);
      setTimeout(() => pulse(pts, ttl, fire), n * 110); setTimeout(fire, n * 110 + ttl * 1000 + 700); })));
    if (newIns.length) await loopParty(newIns, arrive);
    for (const f of newStands.sort((a, b) => D.via.get(a).wave - D.via.get(b).wave)) if (s.tiles[f] === "M") await dropBridges(f, had); else if (s.tiles[f] === "K") await makePiece(f); else await launch(f, res.lit.concat(newStands).filter(i => D.via.get(i).from === f), arrive);
    holding = false; shown = D.score; hud(); const many = res.lit.length, chained = newStands.length + (newIns.length ? 1 : 0);
    if (many >= 2 || chained) { sfx.combo(Math.max(2, many)); J()?.praise?.(chained >= 2 ? "Chain reaction!" : newIns.length && !newStands.length ? "In full bloom!" : newStands.some(i => s.tiles[i] === "M") ? "Bridge down!" : newStands.some(i => s.tiles[i] === "K") ? "Bonus piece!" : many >= 4 ? "Amazing!" : many === 3 ? "Triple!" : many === 2 ? "Double!" : "Whoosh!", toClient(W / 2, H * .35)); }
    if (res.folk) { const h = s.L.folk; sfx.fanfare(); for (let k = 0; k < 24 && !reduced(); k++) spawn({kind: "confetti", X: TX(R.col(h)), Z: R.row(h) + .5, Y: 1, vX: (Math.random() - .5) * 2, vZ: (Math.random() - .5), vY: 1.5 + Math.random() * 2, g: -3.5, ttl: 1.6, size: Math.random(), col: [[255, 201, 74], [34, 203, 182], [246, 184, 203], [124, 107, 196]][k % 4]});
      burstAt(h, GOLD, 14, 1.4); say(R.FOLKS[res.folk].line, "pooch", "folk"); await wait(700); }
    else if (newStands.some(i => s.tiles[i] === "M")) say("The wheel is turning and the bridge is down. Now your lines can cross!", "mack");
    else if (newStands.some(i => s.tiles[i] === "K")) say(`The workshop made you a bonus piece: ${R.PIECES[s.L.gift].name.toLowerCase()}. It\u2019s in your hand.`, "pooch");
    else if (lit.length) say(pickLine(LIT_LINES), lit.length > 2 ? "pooch" : "mack");
    else if (!res.done && !demo) say(NONE_LINES[Math.min(1, (save.tips.none = (save.tips.none || 0) + 1) - 1)], "mack");
    // The wish: a cheer when this piece grants it, a gentle word when it takes it away.
    const ws = R.wishState(s), w = s.L.wish; if (w && ws !== res.wish && ws !== "open" && !(w.k === "flowers" && ws === "met")) {
      if (ws === "met") { sfx.fanfare(); if (w.k === "bone") { burstAt(w.at, GOLD, 18, 1.4); floatText(w.at, "Woof!", [255, 236, 170], 1.2); } say(w.k === "bone" ? "You dug up the biscuit! Wish granted." : "Wish granted!", "pooch", "folk"); if (!res.done) await wait(500); }
      else if (!res.done) { say(w.k === "flowers" ? "Oh, the flowers! Undo to save them, or carry on and just light the town." : "The wish slipped by. Undo to try for it, or carry on and just light the town.", "mack"); J()?.glow?.($("btn-undo"), {small: true}); } }
    if (res.lost.length) say("Careful: that pulled the signal too far. Some homes went dim.", "mack", "bad");
    refresh();
  }
  // A loop closes: light races all the way round it, then everything inside bursts into bloom from the middle out and the
  // homes in there light up.
  async function loopParty(ins, arrive) {
    const mx = ins.reduce((a, i) => a + R.col(i), 0) / ins.length, my = ins.reduce((a, i) => a + R.row(i), 0) / ins.length, ring = [...ringOf(new Set(ins), D.all)].sort((a, b) => Math.atan2(R.row(a) - my, R.col(a) - mx) - Math.atan2(R.row(b) - my, R.col(b) - mx)), pts = ring.map(i => poleTop(i).slice(0, 2)); pts.push(pts[0]);
    if (!reduced()) { pulse(pts, .85); setTimeout(() => pulse(pts, .85), 160); ring.forEach((i, n) => setTimeout(() => { note(SCALE[Math.min(SCALE.length - 1, Math.floor(n * 10 / ring.length))], {dur: .16, vol: .09}); burstAt(i, GOLD, 3, .6); }, n / ring.length * 800)); } await wait(900);
    cam.kick = 2.2; sfx.street(); const far = i => Math.hypot(R.col(i) - mx, R.row(i) - my), order = ins.slice().sort((a, b) => far(a) - far(b));
    for (const i of order) { anim.bloom.set(i, now()); for (let k = 0; k < 9 && !reduced(); k++) { const a = Math.random() * TAU; spawn({kind: "confetti", X: TX(R.col(i)), Z: R.row(i) + .5, Y: .3, vX: Math.cos(a) * .9, vZ: Math.sin(a) * .5, vY: 1.2 + Math.random() * 1.2, g: -2.4, ttl: 1.3, size: Math.random(), col: [[255, 150, 190], [255, 214, 90], [255, 255, 255], [190, 150, 255]][k % 4]}); }
      if (D.via.get(i)?.k === "loop") arrive(i); await wait(110); }
    await wait(260);
  }
  // A water wheel starts to turn: water rushes over it, then every raised bridge swings down with a splash.
  async function dropBridges(f, had) {
    note(180, {type: "triangle", dur: .5, vol: .12, glide: 1.6}); for (let k = 0; k < 18 && !reduced(); k++) setTimeout(() => spawn({kind: "spark", X: TX(R.col(f)) - .4 + Math.random() * .5, Z: R.row(f) + .7, Y: .2 + Math.random() * .5, vX: (Math.random() - .5) * 1.2, vY: 1 + Math.random(), g: -4, ttl: .7, size: .07, col: [170, 230, 255]}), k * 25); await wait(450); if (had) return;
    const vs = s.tiles.map((k, i) => k === "V" ? i : -1).filter(i => i >= 0); vs.forEach((i, n) => setTimeout(() => anim.bridge.set(i, now()), n * 160)); await wait(600 + vs.length * 160 - 160); cam.kick = 2; note(90, {type: "triangle", dur: .25, vol: .22, glide: .6}); sfx.snap();
    for (const i of vs) for (let k = 0; k < 14 && !reduced(); k++) { const a = Math.random() * TAU; spawn({kind: "spark", X: TX(R.col(i)) + Math.cos(a) * .4, Z: R.row(i) + .5 + Math.sin(a) * .3, Y: .05, vX: Math.cos(a) * 1.1, vZ: Math.sin(a) * .5, vY: 1.4 + Math.random(), g: -5, ttl: .6, size: .07, col: [200, 240, 255]}); } await wait(300);
  }
  // A workshop opens: hammering, sparks, and its bonus piece flies out to the fourth slot of the hand.
  async function makePiece(f) {
    for (let n = 0; n < 3; n++) { note(700 + n * 160, {type: "square", dur: .05, vol: .05}); burstAt(f, GOLD, 8, 1.1); cam.kick = 1; await wait(150); }
    const src = document.querySelector(".t2-giftslot canvas"), slot = src?.closest(".t2-card"); if (!slot || reduced()) return; const [px, py] = P(TX(R.col(f)), R.row(f) + .5, .7), a = toClient(px, py), b = slot.getBoundingClientRect(), fly = document.createElement("canvas"); fly.width = src.width; fly.height = src.height; fly.getContext("2d").drawImage(src, 0, 0); fly.className = "t2-fly"; fly.style.width = src.clientWidth + "px"; document.body.append(fly); const dx = b.left + b.width / 2 - src.clientWidth / 2, dy = b.top + b.height / 2 - src.clientHeight / 2, sx = a.x - src.clientWidth / 2, sy = a.y - src.clientHeight / 2;
    await tween(620, p => { fly.style.transform = `translate(${lerp(sx, dx, p)}px,${lerp(sy, dy, p) - Math.sin(p * Math.PI) * 70}px) scale(${1 + Math.sin(p * Math.PI) * .5})`; }); fly.remove(); sfx.fanfare(); J()?.burst?.(slot, {count: 12, size: 9});
  }
  // A fireworks stand goes off: a rocket flies each way along its row and bursts over every home it lights as it passes.
  async function launch(f, hits, arrive) {
    const fc = R.col(f), r = R.row(f), SP = 5.2, COLORS = [[255, 120, 120], [255, 205, 80], [110, 200, 255], [190, 140, 255], [120, 240, 170]]; await wait(200); note(300, {type: "sawtooth", dur: .5, vol: .05, glide: 3.4}); note(1500, {dur: .45, vol: .04, glide: 1.8});
    for (const dir of [-1, 1]) { const reach = dir < 0 ? fc : COLS - 1 - fc; if (!reach || reduced()) continue; spawn({kind: "rocket", X: TX(fc), Z: r + .5, Y: 1.1, vX: dir * SP, vY: .25, ttl: (reach + .4) / SP, col: COLORS[dir < 0 ? 0 : 2]}); }
    const boom = (i, n) => { const c = COLORS[n % COLORS.length], X = TX(R.col(i)), Z = r + .5; spawn({kind: "flash", X, Z, Y: 1.2, ttl: .4, col: c}); for (let k = 0; k < 22 && !reduced(); k++) { const a = k / 22 * TAU, v = 1.1 + (k % 3) * .45; spawn({kind: "ember", X, Z, Y: 1.2, vX: Math.cos(a) * v, vY: Math.sin(a) * v + .3, g: -1.8, ttl: .9, size: .11, col: k % 4 ? c : [255, 255, 230]}); } note(110, {type: "triangle", dur: .22, vol: .2, glide: .5}); note(2600 + n * 200, {type: "square", dur: .05, vol: .025}); arrive(i); };
    const sorted = hits.sort((a, b) => Math.abs(R.col(a) - fc) - Math.abs(R.col(b) - fc)); await Promise.all(sorted.map((i, n) => new Promise(ok => setTimeout(() => { boom(i, n); ok(); }, reduced() ? n * 90 : Math.abs(R.col(i) - fc) / SP * 1000)))); await wait(sorted.length ? 420 : 500);
  }
  function undoNow() {
    if (phase !== "pick" || !s.history.length) return; const r = R.undo(s); ghost = null; hint = null;
    for (const i of r.cells) { anim.poles.delete(i); burstAt(i, [235, 220, 190], 4, .5); }
    D.owned.forEach(h => { if (!R.lit(s).has(h)) anim.homes.delete(h); }); refresh(); for (const i of [...anim.stands.keys()]) if (!D.stands.has(i)) anim.stands.delete(i); for (const i of [...anim.bloom.keys()]) if (!D.ins.has(i)) anim.bloom.delete(i); shown = D.score; J()?.play?.("flip"); J()?.press?.($("btn-undo")); persist(); if (!s.bridge) anim.bridge.clear(); renderTray(9); say("Taken back. Try another way!", "pooch");
  }
  function restart() { if (phase !== "pick" || !s.history.length) return; J()?.play?.("whoosh"); startLevel(s.L, true); say("Fresh start. Same cards, same order.", "pooch"); }

  // ---------------------------------------------------------------- the finale and results
  // Every home is lit: dusk falls, the signal runs out from the Depot along the lines and each home switches on.
  async function finale() {
    phase = "win"; renderTray(); ghost = null; J()?.play?.("whoosh"); ["/images/companions/mack-cheer.webp", "/images/companions/pooch-cheer.webp", TABLE].forEach(pal);
    await tween(1400, p => { tod = lerp(0, .9, p); });
    const d = R.lineDistance(s), order = [...R.lit(s)].sort((a, b) => (d.get(R.door(a)) ?? 0) - (d.get(R.door(b)) ?? 0));
    sfx.night(); for (let n = 0; n < order.length; n++) { const h = order[n]; anim.hop.set(h, now()); burstAt(h, [255, 230, 150], 8); spawn({kind: "heart", X: TX(R.col(h)), Z: R.row(h) + .5, Y: .9, vY: .6, ttl: 1.2}); note(SCALE[(n + 2) % SCALE.length], {dur: .3, vol: .1}); await wait(110); }
    // The street party. Lit fireworks stands, and every town's last level, add a few bursts high over the roofs. Tap to skip it.
    startParty(order); partyTune(); const here = s, from = D.stands.size ? [...D.stands] : party.big ? [Math.floor(COLS / 2)] : [];
    if (from.length && !reduced()) for (let n = 0; n < 7; n++) setTimeout(() => { if (s !== here || !party) return; const f = from[n % from.length], X = clamp(TX(R.col(f)) + (Math.random() - .5) * 3, X0(0) + .6, -X0(0) - .6), c = [[255, 120, 120], [255, 205, 80], [110, 200, 255], [190, 140, 255]][n % 4], Y = 1.6 + Math.random() * 1.2; spawn({kind: "flash", X, Z: R.row(f), Y, ttl: .5, col: c}); for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, v = 1.2 + (k % 3) * .5; spawn({kind: "ember", X, Z: R.row(f), Y, vX: Math.cos(a) * v, vY: Math.sin(a) * v, g: -1.3, ttl: 1.2, size: .12, col: c}); } note(100, {type: "triangle", dur: .25, vol: .16, glide: .5}); }, n * 230);
    banner("Town lit!", s.used <= s.L.par ? "In par!" : `${s.used} pieces · par ${s.L.par}`); J()?.play?.("win");
    await Promise.race([wait(3000), new Promise(ok => { party.skip = ok; })]); results();
  }
  function starRow(n, cls) { return `<div class="${cls}">${[0, 1, 2].map(k => `<span class="${k < n ? "got" : ""}" style="animation-delay:${.25 + k * .35}s"><svg width="100%" height="100%"><use href="#i-star"/></svg></span>`).join("")}</div>`; }
  function results() {
    phase = "results"; const n = R.stars(s), L = s.L, id = L.id, granted = R.wishState(s) === "met", nextL = L.day ? null : LEVELS[LEVELS.findIndex(l => l.id === id) + 1], town = R.TOWNS.find(tn => tn.id === L.town);
    // Keep the best stars and any wish granted, now or before. A whole town lit, and five daily towns in a week, pay a bonus.
    const wasOpen = dailyOpen(), weekWas = L.day ? weekCount(L.day) : 0; let news = "", card = "", due = 0;
    if (L.day) { const d = save.days[L.day] || {}; save.days[L.day] = {s: Math.max(d.s || 0, n), w: d.w || granted ? 1 : 0, t: d.t || (L.day === today() ? 1 : 0)}; const old = Object.keys(save.days).sort(); while (old.length > 400) delete save.days[old.shift()]; }
    else { save.stars[id] = Math.max(save.stars[id] || 0, n); if (granted) save.wishes[id] = 1; if (n === 3) card = keepCard(L, granted); if (townFull(L.town) && !save.pics[L.town]) due = save.pics[L.town] = L.town; }
    persist(); const week = L.day ? weekCount(L.day) : 0, had = L.day ? save.days[L.day].w : save.wishes[id];
    track("level_complete", {level: levelNo(L), moves: s.used, kind: n === 3 ? "par" : "over", how: (s.hints ?? R.HINTS) < R.HINTS ? "hint" : "solo", mode: L.day ? "daily" : "town", goal: granted ? "wish-" + L.wish.k : undefined,
      wish: granted ? 1 : 0, town: !L.day && townFull(L.town) ? L.town : 0, week: week >= WEEK_GOAL ? Math.floor(dayNo(L.day) / 7) + 1 : 0});
    if (due) news = `${town.name} is all lit!`; else if (!wasOpen && dailyOpen()) news = "New: a Town of the Day, every day!";
    else if (L.day) { const r = run(); news = weekWas < WEEK_GOAL && week >= WEEK_GOAL ? `${WEEK_GOAL} towns this week!` : L.day === today() && r > 1 ? `${r} days in a row` : `${Math.min(week, WEEK_GOAL)} of ${WEEK_GOAL} this week`; } news ||= card;
    const title = n === 3 ? granted ? "Par and the wish. Perfect!" : L.wish ? "Lit in par!" : "In par. Perfect!" : n === 2 ? "Lit, one over par" : "Every home is lit!";
    const line = n === 3 ? `${s.used} ${s.used === 1 ? "piece" : "pieces"}, par ${L.par}.` : `${s.used} pieces. Par is ${L.par}: try again for ${n === 2 ? "the third star" : "more stars"}.`;
    const wish = L.wish ? `<p class="t2-wishrow ${granted ? "met" : ""}">${wishIcon(L.wish)}<span>${granted ? "Wish granted!" : had ? "Wish granted before" : `Still to do: ${R.wishText(L).short}`}</span></p>` : "";
    sheet(`<div class="t2-cheer nt-wc-art"><img src="/images/companions/mack-cheer.webp" alt="">${n === 3 && !L.day ? `<button type="button" class="t2-wincard" data-card="${id}" aria-label="See your postcard"><span class="t2-pc"></span></button>` : ""}<img src="/images/companions/pooch-cheer.webp" alt=""></div><p class="nt-wc-kicker">${L.day ? `${L.name} · ${dayWord(L.day)}` : `${town.name} · Level ${L.n}`}</p><h2 class="nt-wc-title" id="panel-title">${title}</h2>${starRow(n, "t2-bigstars nt-wc-stars")}<p class="nt-wc-line">${line}</p>${wish}${news ? `<p class="nt-wc-extra">${news}</p>` : ""}
      <div class="t2-row nt-wc-actions"><button class="t2-btn nt-candy cream" id="r-again">Play again</button><button class="t2-btn go nt-candy green" id="r-next">${nextL ? "Next level" : "All towns"}</button></div>`, true);
    $("r-again").onclick = () => { close(); startLevel(L, true); };
    $("r-next").onclick = () => { close(); if (nextL) startLevel(nextL); else { startLevel(firstOpen(), true); levels(); } };
    const cardBtn = $("panel").querySelector(".t2-wincard"); if (cardBtn) { cardBtn.onclick = () => viewCard(id); fillCards(); }
    // A town just lit from end to end shows its picture first, over this card. The card's light rays wait until it is uncovered: they are
    // drawn above everything, so they would show its outline through the picture.
    (due ? townPicture(due) : wait(60)).then(() => { if ($("sheet").hidden) return; if (due) J()?.spotlight?.($("panel")); for (let k = 0; k < n; k++) setTimeout(() => sfx.star(k), 250 + k * 350); if (n) J()?.burst?.({x: innerWidth / 2, y: innerHeight * .35}, {big: true, count: 18, size: 12}); });
    say(n === 3 ? "Best. Town. Ever!" : "We did it! Want to try for more stars?", n === 3 ? "pooch" : "mack"); townDot();
  }

  // ---------------------------------------------------------------- town pictures and postcards
  // Draws onto another canvas with everything above: the stage, the town and every running animation are put aside, f draws
  // w by h units of picture (px real pixels per unit), then the game goes back exactly as it was.
  function onto(c, w, h, px, f) {
    const kept = {ctx, W, H, dpr, L: {...L}, cam: {...cam}, s, D, COLS, ROWS, ghost, party, tod, posing, anim: {...anim}};
    try { ctx = c.getContext("2d"); W = w; H = h; dpr = px; ghost = null; party = null; glows.length = 0; for (const k in anim) anim[k] = new Map(); return f(); }
    finally { ({ctx, W, H, dpr, s, D, COLS, ROWS, ghost, party, tod, posing} = kept); Object.assign(L, kept.L); Object.assign(cam, kept.cam); Object.assign(anim, kept.anim); glows.length = 0; if (s) R.use(s); }
  }
  // Waits until pictures are ready to draw (up to 4 seconds, then draws with what it has). list: functions that return a
  // picture, or null while it loads.
  async function ready(list) { for (let n = 0; n < 80 && !list.every(f => f()); n++) await new Promise(ok => setTimeout(ok, 50)); }
  const CHEER = ["/images/companions/mack-cheer.webp", "/images/companions/pooch-cheer.webp"], townPals = town => CRITTERS[town].map(n => `/images/rescue/critter-${n}.webp`);

  // --- A town's big picture. Its whole street at dusk: one home for each of its levels, dark until the lights run up the
  // road to its landmark, then fireworks, flags and a crowd. All of it is drawn from the time t since it opened.
  const LANDMARK = {1: "stall", 2: "watermill", 3: "tower", 4: "garden", 5: "zoomly-depot", 6: "inventor"}, HOMES = ["house-a", "house-b", "shop", "house-c", "house-b", "house-a", "house-c", "shop"], LIT_AT = n => 1.1 + n * .34, STAR_AT = LIT_AT(8) + .25;
  const pictureArt = town => [() => bgArt(town), ...[...new Set(HOMES)].flatMap(n => [() => art(n + "-off"), () => art(n + "-on")]), () => art("pole"), () => art("tree-a"), () => art("tree-b"), () => art("party-bunting"), () => art(LANDMARK[town]) || art(LANDMARK[town] + "-on"), ...[...CHEER, ...townPals(town)].map(u => () => pal(u))];
  // One building at (x, y), w wide: its dark picture with the lit one fading in over it, a hop and a warm glow.
  function sceneHouse(n, x, y, w, p, hop = 0) {
    const off = art(n + "-off") || art(n), on = art(n + "-on") || off; if (!off) return; const {foot} = spec(n), h = w * off.naturalHeight / off.naturalWidth, up = hop * w * .12, sq = 1 + hop * .05, box = [x - w / 2 / sq, y - h * foot * sq - up, w / sq, h * sq];
    ell(x, y - w * .02, w * .5, w * .13, "rgba(20,35,15,.3)"); if (p < 1) blit(off, box); if (p > 0) { blit(on, box, p); glow(x, y - w * .3, w * .78, [255, 206, 110], .4 * p); }
    if (n === "watermill" && art("watermill-wheel")) { const d = w * .66; ctx.save(); ctx.translate(box[0] + box[2] * .3, box[1] + box[3] * .7); ctx.rotate(p > 0 && !reduced() ? now() * 1.2 : 0); ctx.drawImage(art("watermill-wheel"), -d / 2, -d / 2, d, d); ctx.restore(); }
  }
  // A firework: a ring of glowing dots that spreads, sinks and fades. u: 0 to 1 through its life.
  function sceneBurst(x, y, r, u, c) {
    if (u <= 0 || u >= 1) return; const e = easeOut(u), a = 1 - u * u; ctx.globalAlpha = a; if (u < .2) { const q = r * .5 * (1 - u * 4); if (q > 0) ctx.drawImage(BULBS[c], x - q, y - q, q * 2, q * 2); }
    for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 14; k++) { const g = (k + ring * .5) / 14 * TAU, d = r * e * (1 - ring * .3), z = r * .13 * (1 - u * .55); ctx.drawImage(BULBS[(c + ring) % 5], x + Math.cos(g) * d - z, y + Math.sin(g) * d + r * .3 * u * u - z, z * 2, z * 2); } ctx.globalAlpha = 1;
  }
  function townScene(town, t, foot) {
    s = {L: {town, n: 8}}; const still = reduced(), wide = W > H * 1.1, hor = H * (wide ? .36 : .31), base = H - foot, U = Math.min(W * .37, (base - hor) * (wide ? .5 : .37)); if (still) t = 99;
    tod = lerp(.72, .93, easeInOut(clamp(t / 2))); const sk = sky(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); L.U = U; L.topY = hor + U * .35; drawSky(sk, still ? 0 : t);
    // Depth: z runs from 0 at the far end of the road to 1 at the front. The road bends gently on its way.
    const Y = z => lerp(hor + U * .2, base, Math.pow(z, 1.35)), K = z => U * lerp(.36, 1, Math.pow(z, 1.2)), C = z => W / 2 + Math.sin(z * 3.6 + town) * U * .16 * (1 - z), rw = z => K(z) * .3, zs = [...Array(25).keys()].map(k => k / 24 * 1.25);
    // The meadow: painted grass, with wildflowers scattered over it.
    ctx.globalAlpha = .75; ctx.fillStyle = pat("grass"); ctx.fillRect(0, hor + U * .3, W, H); ctx.globalAlpha = 1; for (let j = 0; j < 46; j++) { const z = .1 + (j * .618) % 1 * 1.05, x = (j * .7548) % 1 * W, im = art("wish-flower-" + "abc"[j % 3]), w = K(z) * .17; if (im && Math.abs(x - C(z)) > rw(z) * 1.5) ctx.drawImage(im, x - w / 2, Y(z) - w, w, w * im.naturalHeight / im.naturalWidth); }
    const strip = (m, col, dy = 0) => { ctx.beginPath(); zs.forEach((z, k) => ctx[k ? "lineTo" : "moveTo"](C(z) - rw(z) * m, Y(z) + dy)); [...zs].reverse().forEach(z => ctx.lineTo(C(z) + rw(z) * m, Y(z) + dy)); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    strip(1.32, "#00000022", U * .02); strip(1.22, vgrad(hor, base, "#d9cba6", "#f0e2bd")); strip(1, vgrad(hor, base, "#8a8f9f", "#a3a8b8")); ctx.save(); zs.forEach((z, k) => { if (k % 2 || k > 22) return; const a = Y(z), b = Y(z + .026), w0 = rw(z) * .07; ctx.fillStyle = "#fff6d8d0"; ctx.beginPath(); ctx.moveTo(C(z) - w0, a); ctx.lineTo(C(z) + w0, a); ctx.lineTo(C(z + .026) + w0 * 1.1, b); ctx.lineTo(C(z + .026) - w0 * 1.1, b); ctx.fill(); }); ctx.restore();
    // Far to near: trees at the back, the landmark at the end of the road, then the homes in pairs with lamps between them.
    const lift = at => clamp((t - at) / .3), hop = at => still ? 0 : Math.sin(clamp((t - at) / .5) * Math.PI), tree = (n, x, y, w) => { const im = townArt(n, TREE_TINT); if (!im) return; const h = w * art(n).naturalHeight / art(n).naturalWidth; ell(x, y, w * .36, w * .1, "rgba(20,35,15,.25)"); ctx.drawImage(im, x - w / 2, y - h * spec(n).foot, w, h); };
    const reach = Math.max(1, W / (U * 2.7)), far = Math.min(W * .46, U * 2.6); for (let k = 0; k < 7; k++) { const x = C(0) + (k - 3) / 3 * far; if (Math.abs(k - 3) > .5) tree(k % 2 ? "tree-a" : "tree-b", x, Y(.05) + (k * 7 % 3) * U * .03, U * .42); }
    const lm = LANDMARK[town], lz = .13; sceneHouse(lm, C(lz), Y(lz), U * (lm === "tower" ? .62 : .84), lift(STAR_AT), hop(STAR_AT)); if (t > STAR_AT) glow(C(lz), Y(lz) - U * .35, U * 1.2, GOLD, .16 * lift(STAR_AT));
    const lamps = [[], []], folk = []; [.27, .47, .7, .97].forEach((z, row) => { const k = K(z), side = m => C(z) + m * k * (.36 + .53 * lerp(1, reach, .55)), y = Y(z);
      for (const m of [-1, 1]) { const n = (3 - row) * 2 + (m > 0 ? 1 : 0), at = LIT_AT(n), x = side(m); if (reach > 1.25) { tree((row + (m > 0)) % 2 ? "tree-a" : "tree-b", x + m * k * .92, y - k * .12, k * .74); if (reach > 1.7) tree(row % 2 ? "tree-b" : "tree-a", x + m * k * 1.65, y - k * .2, k * .66); }
        sceneHouse(HOMES[n], x, y, k * .98, lift(at), hop(at)); const pz = z + .015, px = C(pz) + m * (rw(pz) * 1.3), po = art("pole"); if (po) { const w = k * .4, h = w * po.naturalHeight / po.naturalWidth; ctx.drawImage(po, px - w / 2, Y(pz) - h * SP.pole.foot, w, h); lamps[m > 0 ? 1 : 0].push([px, Y(pz) - h * (SP.pole.foot - SP.pole.socket), k, at]); }
        const who = pal(townPals(town)[(n + row) % 4]); if (who && t > at + .25 && row < 3) folk.push([who, x - m * k * .08, y + k * .13, k * .34 * (still ? 1 : backOut(clamp((t - at - .25) / .4))), still ? 0 : Math.abs(Math.sin(t * 4 + n)) * k * .06]); } });
    // Dusk falls over all of it, then the light: warm windows, and coloured bulbs along the wires.
    ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = css(mix([255, 255, 255], [54, 58, 128], sk.night * .92)); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r, c, a] of glows) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); } glows.length = 0;
    lamps.forEach((l, m) => l.forEach((p, k) => { const on = lift(p[3]), q = l[k - 1]; const r0 = p[2] * .16 * on; if (r0 > 0) ctx.drawImage(BULBS[1], p[0] - r0, p[1] - r0, r0 * 2, r0 * 2); if (!q) return; ctx.globalCompositeOperation = "source-over"; const sag = p[2] * .16; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + sag * 2, p[0], p[1]); ctx.strokeStyle = "#20264c"; ctx.lineWidth = Math.max(1, p[2] * .015); ctx.stroke(); ctx.globalCompositeOperation = "lighter";
      for (let j = 1; j < 6 && on > 0; j++) { const u = j / 6, r = lerp(q[2], p[2], u) * .085 * on * (still ? 1 : .8 + .3 * Math.sin(t * 5 + j * 2 + k + m * 3)); ctx.drawImage(BULBS[(j + k + m) % 5], lerp(q[0], p[0], u) - r, lerp(q[1], p[1], u) + sag * 4 * u * (1 - u) - r, r * 2, r * 2); } }));
    ctx.globalCompositeOperation = "source-over"; for (const f of folk) drawPal(...f); ctx.globalCompositeOperation = "lighter";
    // Fireworks over the landmark, on and on.
    if (t > STAR_AT) for (let j = 0; j < 5; j++) { const v = still ? .42 : ((t - STAR_AT) / 2.6 - j * .2), n = Math.floor(v); if (v < 0) continue; const q = j * 7 + n * 3; sceneBurst(W * (.14 + (q * .618) % 1 * .72), hor * (.28 + (q * .414) % 1 * .5), U * (.34 + q % 3 * .1), still ? .3 + j * .08 : v - n, q % 5); }
    ctx.globalCompositeOperation = "source-over"; const a = t - STAR_AT, drop = still ? 0 : (1 - backOut(clamp((t - .2) / .7))) * -U, bn = Math.max(1, Math.round(W / 420)), fw = (W + 12) / bn; for (let j = 0; j < bn; j++) bunting(-6 + fw * j, 6 + drop, fw, t, j * 2);
    // Mack, Pooch and the neighbors come down to the front.
    const g = [...townPals(town).slice(0, 2), ...CHEER, ...townPals(town).slice(2)], gw = Math.min(U * .62, W / (g.length * .9)); if (a > 0) g.forEach((u, j) => { const im = pal(u), dog = u.includes("companions"), m = j - 2.5; if (!im) return; const p = still ? 1 : easeOut(clamp((a - Math.abs(m) * .08) / .8)), beat = t * 5.4 + j % 2 * Math.PI / 2, up = still ? 0 : Math.abs(Math.sin(beat)); drawPal(im, W / 2 + m * gw * .82, lerp(H + gw, base + gw * (foot ? .4 : -.06), p), gw * (dog ? 1.2 : .9), up * gw * .2, still ? 0 : Math.sin(beat) * .08); });
    if (a > 0 && !still) for (let j = 0; j < 44; j++) { const v = (a * (.12 + j % 5 * .02) + (j * .618) % 1) % 1.1 - .05; if (a < 6 && v > a * .4) continue; ctx.save(); ctx.translate((j * .7548) % 1 * W + Math.sin(t * 1.6 + j) * 12, v * H); ctx.rotate(t * 2 + j); ctx.scale(1, Math.cos(t * 5 + j * 1.3)); ctx.fillStyle = css(PARTY[j % 5]); ctx.fillRect(-4, -2.2, 8, 4.4); ctx.restore(); }
  }

  // --- The full-screen layer for a town's picture or one big postcard. It lies over any open sheet, which waits under it.
  let over = null;
  function overlay(cls, label, html) { over?.close(); const el = document.createElement("div"), from = document.activeElement; el.className = "t2-over " + cls; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", label); el.innerHTML = html; $("sheet").inert = true; document.body.append(el);
    const me = over = {el, done: null, close() { if (over !== me) return; over = null; el.remove(); $("sheet").inert = false; if (from?.isConnected) from.focus({preventScroll: true}); me.done?.(); }}; el.addEventListener("keydown", e => { if (e.key === "Tab") { const b = [...el.querySelectorAll("button")].filter(x => x.offsetParent !== null), k = b.indexOf(document.activeElement); e.preventDefault(); b[(k + (e.shiftKey ? b.length - 1 : 1)) % b.length]?.focus(); } }); return me; }
  // Plays a town's picture. Resolves when the player goes on. A tap before the end skips ahead to all the lights on.
  async function townPicture(town) {
    const tn = R.TOWNS[town - 1], o = overlay("t2-scene", `${tn.name} is all lit`, `<canvas aria-hidden="true"></canvas><div class="t2-scene-foot"><h2 class="t2-scene-name">${tn.name}<small>is all lit!</small></h2><button class="t2-btn go" type="button">Continue</button></div>`), c = o.el.querySelector("canvas"), foot = o.el.querySelector(".t2-scene-foot"), go = o.el.querySelector("button");
    const gone = new Promise(ok => { o.done = ok; }); go.onclick = () => o.close(); go.focus(); await ready(pictureArt(town)); if (over !== o) return; let t0 = now(), rung = 0, showed = false;
    c.onclick = () => { if (now() - t0 < STAR_AT) { t0 = now() - STAR_AT; rung = 9; } }; sfx.night();
    const step = () => { if (over !== o) return; const t = now() - t0, w = innerWidth, h = innerHeight, px = Math.min(Q.low ? 1 : 2, devicePixelRatio || 1); if (c.width !== Math.round(w * px) || c.height !== Math.round(h * px)) { c.width = Math.round(w * px); c.height = Math.round(h * px); }
      while (rung < 8 && t > LIT_AT(rung)) { note(SCALE[[0, 2, 4, 5, 7, 8, 9, 10][rung]], {dur: .4, vol: .13}); rung++; }
      if (!showed && (t > STAR_AT || reduced())) { showed = true; foot.classList.add("show"); J()?.play?.("win"); sfx.fanfare(); for (const d of [0, 500, 1040]) setTimeout(() => { if (over === o) note(100, {type: "triangle", dur: .25, vol: .16, glide: .5}); }, d); }
      onto(c, w, h, px, () => townScene(town, t, Math.min(150, h * .22))); if (!reduced()) requestAnimationFrame(step); }; step(); await gone;
  }

  // --- Postcards. Lighting a level in par keeps the player's own town, saved as the moves that built it and drawn again
  // whenever it is wanted. A granted wish adds a gold seal. save.cards: {id: {m: [[hand slot, turn, tile], ...], w: seal}}.
  const lvl = id => LEVELS.find(l => l.id === id);
  function keepCard(L0, granted) { const old = save.cards[L0.id]; if (old && (old.w || !granted)) return ""; save.cards[L0.id] = {m: s.history.map(h => [h.slot, h.rot, h.at]), w: granted ? 1 : 0}; delete CARDS[L0.id]; return old ? "Gold seal added!" : "New postcard!"; }
  // The town as the player built it, or null if those moves no longer light it. A level tuned since keeps its earlier versions
  // (was), so older postcards still draw the town they were won in.
  function replay(L0, moves) { for (const old of [{}, ...(L0.was || [])]) { const st = R.start({...L0, ...old}); if (moves.every(m => R.place(st, ...m)) && R.done(st)) return st; } return null; }
  const cardArtReady = L0 => [() => bgArt(L0.town), () => art("depot"), () => art("pole-on"), () => art("tile-grass-a"), () => art("party-bunting"), () => art("party-table"), () => art("wish-biscuit"), ...["a", "b", "c"].map(n => () => art(`house-${n}-on`)), () => art("shop-on"), ...[...CHEER, ...townPals(L0.town)].map(u => () => pal(u))];
  // Draws one postcard, w pixels wide (five high for every four wide).
  function drawCard(L0, w) {
    const kept = s, st = replay(L0, save.cards[L0.id].m); if (kept) R.use(kept); if (!st) return null; const c = document.createElement("canvas"), k = w / 600, inner = document.createElement("canvas"); c.width = w; c.height = Math.round(w * 1.25); inner.width = Math.round(548 * k); inner.height = Math.round(604 * k);
    onto(inner, 392, 432, inner.width / 392, () => { posing = true; s = R.use(st); COLS = s.cols; ROWS = s.rows; tod = .82; Object.assign(cam, {fx: W / 2, fy: H / 2, s: 1, kick: 0}); fit(); derive(); startParty([...R.lit(s)]); party.t0 -= 9; paint(now(), 0, 1); });
    const g = c.getContext("2d"); g.scale(k, k); g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(0, 0, 600, 750, 20); g.fill(); const sh = g.createLinearGradient(0, 0, 600, 750); sh.addColorStop(0, "#ffffff"); sh.addColorStop(1, "#f3e2c3"); g.fillStyle = sh; g.beginPath(); g.roundRect(5, 5, 590, 740, 16); g.fill();
    g.save(); g.beginPath(); g.roundRect(26, 26, 548, 604, 10); g.clip(); g.drawImage(inner, 26, 26, 548, 604); g.restore(); g.strokeStyle = "#5b3b1a40"; g.lineWidth = 3; g.beginPath(); g.roundRect(26, 26, 548, 604, 10); g.stroke();
    g.fillStyle = "#5b3310"; g.textBaseline = "middle"; g.font = "400 46px 'Lilita One',sans-serif"; g.fillText(R.TOWNS[L0.town - 1].name, 32, 673); g.fillStyle = "#8a6236"; g.font = "700 27px 'Outfit',sans-serif"; g.fillText(`Level ${L0.n} \u00b7 ${st.used} ${st.used === 1 ? "piece" : "pieces"} \u00b7 In par`, 33, 716);
    if (save.cards[L0.id].w) { const x = 508, y = 652, im = art("wish-biscuit"); g.save(); g.shadowColor = "#3a220a70"; g.shadowBlur = 12 * k; g.shadowOffsetY = 5 * k; g.beginPath(); for (let j = 0; j <= 48; j++) { const a = j / 48 * TAU, r = 62 + (j % 2 ? 0 : 7); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } const gd = g.createRadialGradient(x - 20, y - 26, 6, x, y, 72); gd.addColorStop(0, "#fff3b8"); gd.addColorStop(.5, "#ffcb3d"); gd.addColorStop(1, "#d98a12"); g.fillStyle = gd; g.fill(); g.restore(); g.strokeStyle = "#a86208"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 50, 0, TAU); g.stroke(); if (im) { const iw = 74, ih = iw * im.naturalHeight / im.naturalWidth; g.drawImage(im, x - iw / 2, y - ih / 2, iw, ih); } }
    return c;
  }
  // A small postcard for the album and the win card, drawn once and kept.
  const CARDS = {}, small = async L0 => { await ready(cardArtReady(L0)); return CARDS[L0.id] ||= drawCard(L0, 300); };
  // Fills every empty picture frame in the open sheet, one at a time so the page stays smooth.
  async function fillCards() { for (const b of $("panel").querySelectorAll("[data-card],[data-pic]")) { if (!b.isConnected) return; const slot = b.querySelector(".t2-pc"); if (!slot || slot.firstChild) continue; const c = b.dataset.card ? await small(lvl(b.dataset.card)) : await smallPicture(+b.dataset.pic); if (!b.isConnected) return; if (c) slot.replaceChildren(c); else { b.disabled = true; b.classList.add("none"); } await new Promise(requestAnimationFrame); } }
  const PICS = {}, smallPicture = async town => { await ready(pictureArt(town)); if (!PICS[town]) { const c = document.createElement("canvas"); c.width = 300; c.height = 375; onto(c, 400, 500, .75, () => { posing = true; townScene(town, 99, 0); }); PICS[town] = c; } return PICS[town]; };
  // One postcard, big, with Save picture (the phone's share sheet, or a download).
  async function viewCard(id) {
    const L0 = lvl(id), tn = R.TOWNS[L0.town - 1], o = overlay("t2-cardview", `Postcard: ${tn.name}, level ${L0.n}`, `<div class="t2-bigcard"></div><div class="t2-row"><button class="t2-btn" type="button" data-save>Save picture</button><button class="t2-btn go" type="button" data-close>Close</button></div>`); o.el.querySelector("[data-close]").onclick = () => o.close(); o.el.onclick = e => { if (e.target === o.el) o.close(); }; o.el.querySelector("[data-close]").focus(); J()?.play?.("whoosh");
    await ready(cardArtReady(L0)); if (over !== o) return; const c = drawCard(L0, 900), sv = o.el.querySelector("[data-save]"); if (!c) return o.close(); c.setAttribute("role", "img"); c.setAttribute("aria-label", `${tn.name}, level ${L0.n}, every home lit`); o.el.querySelector(".t2-bigcard").append(c);
    const blob = await new Promise(ok => c.toBlob(ok, "image/png")); if (!blob || window.Capacitor?.isNativePlatform?.()) { sv.hidden = true; return; } // the app's share sheet takes links only
    sv.onclick = async () => { const file = new File([blob], `postcard-${tn.name.toLowerCase().replace(/[^a-z]+/g, "-")}-${L0.n}.png`, {type: "image/png"}); if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({files: [file]})) { try { await navigator.share({files: [file]}); } catch {} return; } const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  }
  const cardCount = () => LEVELS.filter(l => save.cards[l.id]).length;
  // The album: every town that is open, with its eight postcards and, once it is all lit, its big picture.
  function album() {
    const html = R.TOWNS.map(tn => { const ls = LEVELS.filter(l => l.town === tn.id); if (!isOpen(ls[0].id)) return ""; const n = ls.filter(l => save.cards[l.id]).length;
      return `<section class="t2-al"><h3>${tn.name}<small>${n} of ${ls.length}</small></h3><div class="t2-pcs">${ls.map(l => save.cards[l.id] ? `<button type="button" data-card="${l.id}" aria-label="Level ${l.n} postcard${save.cards[l.id].w ? ", gold seal" : ""}"><span class="t2-pc"></span></button>` : `<button type="button" class="none" data-play="${l.id}" ${isOpen(l.id) ? "" : "disabled"} aria-label="Level ${l.n}, no postcard yet. Play it"><b>${l.n}</b><small>${!isOpen(l.id) ? "Not open yet" : save.stars[l.id] === 3 ? "Light it once more" : "Light it in par"}</small></button>`).join("")}${townFull(tn.id) ? `<button type="button" class="t2-pic" data-pic="${tn.id}" aria-label="${tn.name}, all lit. Watch it again"><span class="t2-pc"></span><i>All lit!</i></button>` : `<button type="button" class="none" disabled aria-label="The town picture: light every level"><b>\u2605</b><small>Light the whole town</small></button>`}</div></section>`; }).join("");
    sheet(`<h2 id="panel-title">Postcards</h2><p>${cardCount()} of ${LEVELS.length} collected. Light a level in par to keep its postcard. Grant the wish too for a gold seal.</p>${html}<div class="t2-row"><button class="t2-btn go" id="al-back" style="grid-column:1/-1">Back to Towns</button></div>`);
    $("al-back").onclick = levels; $("panel").querySelectorAll("[data-card]").forEach(b => b.onclick = () => viewCard(b.dataset.card)); $("panel").querySelectorAll("[data-pic]").forEach(b => b.onclick = () => townPicture(+b.dataset.pic)); $("panel").querySelectorAll("[data-play]").forEach(b => b.onclick = () => { close(); startLevel(b.dataset.play); }); fillCards();
  }

  // ---------------------------------------------------------------- Town of the Day
  // One extra town a day, the same for everyone, from a pool built and checked ahead of time (daily.js, fetched the first
  // time it is needed). It opens after level 1-4. This week's earlier towns stay open to catch up on; five in a week pay
  // a bonus. Missing a day never takes anything away. Dates are the player's own, written YYYY-MM-DD.
  const WEEK_GOAL = 5, DAILY_AFTER = "1-4", ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, today = () => ymd(new Date());
  // Whole days since the pool's first Monday, and the date some days away from another.
  const utc = key => Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 864e5, dayNo = key => utc(key) - utc("2026-12-21"), shift = (key, n) => new Date((utc(key) + n) * 864e5).toISOString().slice(0, 10);
  const monday = key => shift(key, -(((dayNo(key) % 7) + 7) % 7)), weekOf = key => [0, 1, 2, 3, 4, 5, 6].map(n => shift(monday(key), n)), weekCount = key => weekOf(key).filter(k => save.days[k]?.s).length;
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], dayWord = key => key === today() ? "Today" : DAYS[((dayNo(key) % 7) + 7) % 7];
  const dailyOpen = () => (save.stars[DAILY_AFTER] || 0) > 0;
  // Days in a row, each lit on its own day, up to today (or yesterday, while today's is still waiting).
  function run() { let k = today(), n = 0; if (!save.days[k]?.t) k = shift(k, -1); while (save.days[k]?.t) { n++; k = shift(k, -1); } return n; }
  let pool = null; const loadDaily = () => pool ||= new Promise((ok, no) => { if (window.NT2Daily) return ok(window.NT2Daily); const el = document.createElement("script"); el.src = "/tycoon2/daily.js"; el.onload = () => ok(window.NT2Daily); el.onerror = () => { pool = null; el.remove(); no(new Error("daily towns")); }; document.head.append(el); });
  const dailyLevel = key => { const P0 = window.NT2Daily.towns, n = P0.length; return {...P0[((dayNo(key) % n) + n) % n], id: "day-" + key, day: key, n: 0}; };
  const levelNo = L => L.day ? 1000 + dayNo(L.day) : LEVELS.findIndex(l => l.id === L.id) + 1;
  const townFull = id => LEVELS.every(l => l.town !== id || save.stars[l.id]);
  // A small dot on the Towns button while today's town is waiting.
  const townDot = () => { const on = dailyOpen() && !save.days[today()]?.s, b = $("btn-towns"); b.classList.toggle("dot", on); b.title = on ? "Towns. Today\u2019s town is waiting" : "Towns"; };

  // The save-across-devices control lives in the Towns sheet; every other sheet puts it back in its hidden slot first.
  // `win` dresses the sheet as the shared win card (juice.css .nt-wc).
  const parkSync = () => { const sy = $("t2-sync"), pk = $("t2-sync-park"); if (sy && pk && sy.parentElement !== pk) pk.append(sy); };
  function sheet(html, win = false) { parkSync(); const sh = $("sheet"); $("panel").innerHTML = html; $("panel").classList.toggle("cheer", html.includes("t2-cheer")); $("panel").classList.toggle("nt-wc", win); $("panel").scrollTop = 0; sh.hidden = false; setTimeout(() => ($("panel").querySelector(".go") || $("panel").querySelector("button"))?.focus({preventScroll: true}), 50); }
  function close() { $("sheet").hidden = true; parkSync(); }
  // A level is open once the one before it has a star (the first is always open).
  // On a pull request's preview site every level is open, so a new town can be tried without playing up to it.
  const PREVIEW = /--pr\d+-[^.]*\.web\.app$/.test(location.hostname);
  const isOpen = id => { if (PREVIEW) return true; const k = LEVELS.findIndex(l => l.id === id); return k <= 0 || (save.stars[LEVELS[k - 1].id] || 0) > 0; };
  // The Towns screen: the Town of the Day with its week on top, then every town as a painted banner that starts at dusk and
  // brightens as its levels are lit. Towns still ahead show as one line, so the list stays short.
  const bgCss = town => `background-image:url(/images/tycoon2/bg-${BG[town][0]}.webp)`;
  function dailyCard() {
    if (!dailyOpen()) return `<section class="t2-dt locked"><div class="t2-dt-in"><small>Town of the Day</small><b>A new town every day</b><p>Light level 4 of Maple Hollow to open it.</p></div></section>`;
    if (!window.NT2Daily) return `<section class="t2-dt locked"><div class="t2-dt-in"><small>Town of the Day</small><b>${pool === false ? "Can\u2019t reach today\u2019s town" : "Fetching today\u2019s town\u2026"}</b><p>${pool === false ? "Check your connection and open Towns again." : "One moment."}</p></div></section>`;
    const k = today(), L = dailyLevel(k), d = save.days[k], got = weekCount(k), r = run();
    return `<section class="t2-dt ${d ? "lit" : ""}"><div class="t2-dt-bg" style="${bgCss(L.town)}"></div><div class="t2-dt-in"><small>Town of the Day${r > 1 ? ` \u00b7 ${r} days in a row` : ""}</small><b>${L.name}</b><p>${R.wishText(L).short} \u00b7 Par ${L.par}</p>
      <button class="t2-btn go" id="d-play">${d ? "Play again" : "Light it up"}</button></div>
      <div class="t2-week" role="group" aria-label="This week">${weekOf(k).map((key, n) => { const x = save.days[key], ahead = key > k; return `<button data-day="${key}" ${ahead ? "disabled" : ""} class="${x ? "got" : ""} ${key === k ? "now" : ""}" aria-label="${DAYS[n]}${x ? `, lit, ${x.s} stars${x.w ? ", wish granted" : ""}` : ahead ? ", not yet" : ", waiting"}"><small>${DAYS[n][0]}</small>${x ? `<svg width="22" height="22" aria-hidden="true"><use href="#i-star"/></svg>` : "<i></i>"}</button>`; }).join("")}</div>
      <p class="t2-weekline">${got >= WEEK_GOAL ? `${got} towns lit this week. Lovely!` : `${got} of ${WEEK_GOAL} this week for 15 bonus biscuits`}</p></section>`;
  }
  function levels() {
    if (dailyOpen() && !window.NT2Daily) loadDaily().then(() => { if (!$("sheet").hidden && $("panel").querySelector(".t2-dt")) levels(); }, () => { if (!$("sheet").hidden && $("panel").querySelector(".t2-dt")) { pool = false; levels(); pool = null; } });
    const rows = R.TOWNS.map((tn, k) => { const ls = LEVELS.filter(l => l.town === tn.id), got = ls.reduce((a, l) => a + (save.stars[l.id] || 0), 0), lit = ls.filter(l => save.stars[l.id]).length, wl = ls.filter(l => l.wish), wg = wl.filter(l => save.wishes[l.id]).length;
      if (!isOpen(ls[0].id)) return `<section class="t2-tl shut"><div class="t2-tb" style="--lit:0"><div class="t2-tb-bg" style="${bgCss(tn.id)}"></div><h3>${tn.name}</h3><small>Light all of ${R.TOWNS[k - 1].name} to open</small></div></section>`;
      return `<section class="t2-tl" data-town="${tn.id}"><div class="t2-tb" style="--lit:${(lit / ls.length).toFixed(2)}"><div class="t2-tb-bg" style="${bgCss(tn.id)}"></div><h3>${tn.name}</h3><small>${lit === ls.length ? "All lit" : `${lit} of ${ls.length} lit`}</small><span class="t2-tally"><svg width="18" height="18" aria-hidden="true"><use href="#i-star"/></svg>${got}/${ls.length * 3}<img src="/images/tycoon2/wish-biscuit.webp" alt="wishes" width="20" height="16">${wg}/${wl.length}</span></div><p>${tn.idea}</p>${tn.id === DEMO.town ? `<button class="t2-btn t2-watch" id="t-demo">Watch how loops work</button>` : ""}<div class="t2-lv">${ls.map(l => { const st = save.stars[l.id] || 0, open = isOpen(l.id), w = save.wishes[l.id];
        return `<button data-id="${l.id}" ${open ? "" : "disabled"} class="${s && s.L.id === l.id ? "here" : ""} ${w ? "wished" : ""}" aria-label="Level ${l.n}${open ? `, ${st} stars${w ? ", wish granted" : ""}` : ", locked"}"><b>${l.n}</b><i>${[0, 1, 2].map(k => `<em class="${k < st ? "got" : ""}"></em>`).join("")}</i></button>`; }).join("")}</div></section>`; }).join("");
    sheet(`<h2 id="panel-title">Towns</h2>${dailyCard()}<button type="button" class="t2-btn t2-albtn" id="t-album"><span aria-hidden="true"></span>Postcards<small>${cardCount()} of ${LEVELS.length}</small></button><div class="t2-towns">${rows}</div><div class="t2-row"><button class="t2-btn go" id="t-keep" style="grid-column:1/-1">Keep playing</button></div>`);
    const sy = $("t2-sync"); if (sy) $("panel").querySelector(".t2-towns").after(sy);
    $("panel").querySelectorAll(".t2-lv button").forEach(b => b.onclick = () => { close(); startLevel(b.dataset.id); });
    $("panel").querySelectorAll("[data-day]").forEach(b => b.onclick = () => { close(); startLevel(dailyLevel(b.dataset.day)); }); if ($("d-play")) $("d-play").onclick = () => { close(); startLevel(dailyLevel(today())); };
    $("t-album").onclick = album; $("t-keep").onclick = close; if ($("t-demo")) $("t-demo").onclick = replayDemo;
  }
  function help() {
    sheet(`<h2 id="panel-title">How to play</h2><ul class="t2-help"><li><b>1</b>Pick one of your three cards. The Next chip shows the card that comes after it; tap it to see the whole deck.</li><li><b>2</b>Tap the town to put the piece down, then drag to slide it. Tap it or press Turn to turn it: it skips the ways that don't fit. Press Place when it glows teal. It has to touch your lines.</li>
      <li><b>3</b>A home lights up when a line runs past its front door (the side facing you). A tower lights the homes in the eight tiles around it.</li><li><b>4</b>Light every home to clear the level. Use no more pieces than par for three stars and a postcard of your town, kept under Towns.</li>
      <li><b>5</b>Undo and Restart are free. The cards always come in the same order, so every level has a best answer.</li><li><b>6</b>Most towns make a wish: dig up a biscuit, keep the flowers, and more. It's a bonus, and it can always be done in par.</li><li><b>7</b>There's a new Town of the Day every day, under Towns.</li><li><b>8</b>Some buildings do more when you light them. A fireworks stand lights its whole row, a water wheel drops the bridge, and a workshop makes you a bonus piece. Tap one to see what it does.</li></ul>${s.L.map.includes("P") && !demo ? `<button class="t2-btn t2-watch" id="h-demo">Watch how loops work</button>` : ""}<div class="t2-row"><button class="t2-btn go" id="h-ok" style="grid-column:1/-1">Let's play</button></div>`);
    $("h-ok").onclick = close; if ($("h-demo")) $("h-demo").onclick = replayDemo;
  }

  // ---------------------------------------------------------------- the loop demo
  // A little town that plays itself, shown once before the first town with a park: neither front door can be reached, the line
  // goes round piece by piece, the last gap is pointed out while nothing happens yet, then it closes and everything inside
  // lights up. It is not the answer to any real town. The player can skip it, watch it again from the end, from How to play or
  // from the Towns screen. moves: hand slot, turn, tile.
  const DEMO = {id: "loop-demo", demo: true, town: 4, n: 0, name: "How loops work", cols: 6, rows: 5, map: "T....T/..HH../..PP../T.D..T/======", deck: ["corner", "corner", "corner", "two"], reach: 0, par: 4, folk: -1, sol: [[0, 1, 15], [1, 0, 3], [2, 3, 1], [0, 1, 13]]};
  let demo = null;
  const needsDemo = L => L.map.includes("P") && !save.tips.loopdemo;
  // Puts a town on the board with nothing animating: a fresh one, or one the player had going.
  function setTown(st) { s = R.use(st); COLS = s.cols; ROWS = s.rows; ghost = null; hint = null; for (const m of Object.values(anim)) m.clear(); parts.length = 0; party = null; shown = 0; tod = 0; cam.set = false; layout(); refresh(); }
  // Swaps the buttons under the cards: Skip while it plays, nothing while the loop closes, then Watch again and Your turn.
  function demoRow(mode) { $("tray").classList.toggle("demo", !!mode); $("cards").inert = !!mode; $("actions").hidden = !!mode; $("demo-row").hidden = !mode; $("demo-skip").hidden = mode !== "play"; $("demo-again").hidden = $("demo-go").hidden = mode !== "end"; if (mode === "end") $("demo-go").focus({preventScroll: true}); }
  // Plays the demo, then calls after(next): next is a level the player chose from the Towns screen meanwhile, if any.
  async function loopDemo(after) {
    if (demo) return; const run = demo = {skip: false, again: false, next: null, wake: null}, hold = ms => run.skip ? Promise.resolve() : new Promise(ok => { const id = ms && setTimeout(ok, ms); run.wake = () => { clearTimeout(id); ok(); }; }); phase = "demo";
    const show = async (move, look) => { const [slot, rot, at] = move; ghost = {slot, kind: s.hand[slot], rot, at: -1, valid: false, lights: []}; renderTray(); moveGhost(at, true); await hold(look); };
    const put = async ([slot, rot, at]) => { const before = D.score, res = R.place(s, slot, rot, at); ghost = null; hint = null; renderTray(); await celebrate(res, before); };
    do { run.again = false; setTown(R.start(DEMO)); demoRow("play"); renderTray(); const [a, b, c, last] = DEMO.sol;
      // On a first visit the pictures may still be loading: give them a moment, so the demo isn't missed.
      for (let n = 0; n < 40 && !run.skip && !(art("garden-off") && art("house-a-off") && art("pole")); n++) await hold(100);
      banner("Loops", "Watch this!"); say("Flowers block both front doors. No line can reach them.", "mack"); await hold(3400);
      if (!run.skip) say("So run your line all the way around them.", "pooch");
      for (const m of [a, b, c]) { if (run.skip) break; await show(m, 850); if (!run.skip) await put(m); }
      if (!run.skip) { hint = {kind: "two", rot: last[1], at: last[2], until: now() + 60}; say("One gap left, so nothing lights up yet.", "mack"); await hold(2800); }
      if (!run.skip) { say("Close the gap\u2026", "pooch"); await show(last, 1500); }
      if (!run.skip) { demoRow("close"); await put(last); say("The loop is closed! Everything inside lights up.", "pooch", "folk"); if (!run.skip) { demoRow("end"); await hold(0); } }
    } while (run.again && !run.skip);
    demo = null; demoRow(""); save.tips.loopdemo = 1; persist(); after(run.next);
  }
  const demoEnd = again => { if (!demo) return; demo.again = again; if (!again) demo.skip = true; demo.wake?.(); };
  $("demo-skip").onclick = $("demo-go").onclick = () => demoEnd(false); $("demo-again").onclick = () => demoEnd(true);
  // Watch it again from a menu: the town being played waits, and comes back just as it was.
  function replayDemo() { const back = s; close(); if (phase !== "pick") return; loopDemo(next => { if (next) return startLevel(...next); setTown(back); phase = "pick"; renderTray(9); say("Back to your town. Try a loop of your own!", "pooch"); }); }

  // ---------------------------------------------------------------- starting
  // Opens a level (an id, or a level such as a daily town): the town, the first three cards dealt in, and the town's new idea on its first level.
  function startLevel(id, again = false) {
    if (demo) { demo.next = [id, again]; demoEnd(false); return; }
    const lv = typeof id === "object" ? id : LEVELS.find(l => l.id === id) || LEVELS[0]; if (needsDemo(lv)) { loopDemo(next => startLevel(...(next || [id, again]))); return; }
    setTown(R.start(lv)); if (!lv.day) save.last = lv.id; persist(); townDot();
    phase = "pick"; renderTray(9); track("level_start", {level: levelNo(lv), mode: lv.day ? "daily" : "town"});
    rowShow = {f: -1, until: again ? 0 : now() + 3.2}; const back = !again && !lv.day && !save.tips.rebuilt && Object.keys(save.stars).length; if (!lv.day && !save.tips.rebuilt) { save.tips.rebuilt = 1; persist(); }
    if (!again && lv.day) { banner(lv.name, "Town of the Day"); say(R.wishText(lv).long, "pooch"); }
    else if (!again) { banner(lv.n === 1 ? R.TOWNS[lv.town - 1].name : `Level ${lv.n}`, lv.n === 1 ? "A new town" : `Par ${lv.par}`); say(back ? "The towns are rebuilt, with something new in each. Your stars are all safe!" : lv.say ? lv.say : lv.n === 1 ? R.TOWNS[lv.town - 1].idea : lv.wish ? R.wishText(lv).long : `Light all ${D.total} homes. Par is ${lv.par}.`, lv.wish ? "pooch" : "mack"); }
    if (lv.wish && !again && !back && !save.tips.wish) tipOnce("wish", `Bonus wish! ${R.wishText(lv).long}`, "pooch");
    if (lv.reach && !save.tips.reach) tipOnce("reach", `Signal reach ${lv.reach}: a home only lights if its door is at most ${lv.reach} poles from the Depot or a booster.`, "pooch");
    if (lv.map.includes("Z") && lv.say) save.tips.zoomly = 1; else if (lv.map.includes("Z") && !back) tipOnce("zoomly", "Zoomly's purple lines block those tiles, and their homes are already taken. Find a way around!", "mack");
    guide();
  }
  // Where to start on load: the last level played, or the first one without a star.
  const firstOpen = () => (LEVELS.find(l => !save.stars[l.id] && isOpen(l.id)) || LEVELS[LEVELS.length - 1]).id;

  // ---------------------------------------------------------------- input
  let down = null;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // While dragging on a touch screen the piece rides a little above the finger (a tap puts it right under it).
  const aim = (e, [x, y]) => tileAt(x, y - (e.pointerType === "touch" ? L.U * .55 : 0));
  // Is a tile inside the box around some tiles (a tap anywhere on a hint's shape, its gaps included)?
  const near = (tiles, t) => t >= 0 && tiles.length && R.col(t) >= Math.min(...tiles.map(R.col)) && R.col(t) <= Math.max(...tiles.map(R.col)) && R.row(t) >= Math.min(...tiles.map(R.row)) && R.row(t) <= Math.max(...tiles.map(R.row));
  // Floats the held piece to the finger: the offset (tiles) from its snapped spot to the point the finger aims at.
  function floatTo(e, p) { if (!ghost || ghost.at < 0) return; const [x, y] = unCam(p[0], p[1] - (e.pointerType === "touch" ? L.U * .55 : 0)), m = midTile();
    gv.drag = true; gv.tfx = clamp((x - L.cx) / L.U - TX(R.col(m)), -1.5, 1.5); gv.tfz = clamp((y - L.topY) / L.V - R.row(m) - .5, -1.5, 1.5); }
  for (const ev of ["pointerdown", "pointermove", "keydown"]) document.addEventListener(ev, () => { Q.busy = now(); }, {capture: true, passive: true});
  canvas.addEventListener("pointerdown", e => { if (phase === "win") party?.skip?.(); if (phase !== "pick") return; const p = pos(e), tile = aim(e, p), raw = tileAt(...p); canvas.setPointerCapture?.(e.pointerId);
    if (raw >= 0 && R.MARKS.has(s.tiles[raw]) && !D.stands.has(raw)) { rowShow = {f: raw, until: now() + 2.5}; if (!ghost) { say({F: "Light this stand and its rockets light every home in the row.", M: "Light this water wheel and it drops the bridge.", K: `Light this workshop and it makes you a bonus piece: ${R.PIECES[s.L.gift]?.name.toLowerCase()}.`}[s.tiles[raw]], "mack"); return; } }
    if (!ghost && raw >= 0 && s.tiles[raw] === "V" && !s.bridge) { rowShow = {f: s.tiles.indexOf("M"), until: now() + 2.5}; say("This bridge is up. Light the water wheel to drop it.", "mack"); return; }
    if (!ghost && raw >= 0 && s.tiles[raw] === "P" && !D.ins.has(raw)) { say("Run your line all the way around, and everything inside lights up.", "pooch"); return; }
    if (!ghost) { if (raw >= 0 && s.L.folk === raw) say(`${cap(R.FOLKS[s.L.folkName].name)} lives here. Light this home to help!`, "pooch"); else if (raw >= 0) say("Pick a card first.", "mack"); return; }
    down = {tile: raw, on: ghostCells().includes(raw), moved: false, t: performance.now()};
    // Tapping a hint's gold tiles with its card in hand puts the piece exactly there.
    if (!down.on && hint && now() < hint.until && ghost.kind === hint.kind && near(R.cover(s, hint.kind, hint.rot, hint.at) || [], raw)) { ghost.rot = hint.rot; ghost.at = hint.at; check(); sfx.thunk(0); cam.kick = .4; down.moved = true; return; }
    if (!down.on) { moveGhost(raw >= 0 ? raw : tile); down.moved = true; } });
  canvas.addEventListener("pointermove", e => { if (!down || !ghost) return; const p = pos(e), tile = aim(e, p); if (tile >= 0 && tile !== down.tile) { down.moved = true; moveGhost(tile); down.tile = tile; }
    // The piece rides right under the finger; its footprint shows the tiles it will take.
    if (down.moved) for (const ce of e.getCoalescedEvents?.() || [e]) floatTo(e, pos(ce)); });
  const letGo = () => { gv.drag = false; gv.tfx = gv.tfz = 0; if (down && ghost && down.on && !down.moved && performance.now() - down.t < 450) rotate(); else if (down && down.moved) fitTurn(); down = null; };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", () => { gv.drag = false; gv.tfx = gv.tfz = 0; down = null; });
  // Cards: tap to pick, tap the picked card again to turn it, or press and drag it straight onto the town. Over the
  // tray a little card rides under the finger; on the town the piece itself takes over.
  let cd = null;
  const tapCard = n => { if (ghost && ghost.slot === n) rotate(); else pick(n); };
  const chipEl = (() => { const d = document.createElement("div"); d.className = "t2-chip"; d.setAttribute("aria-hidden", "true"); d.append(document.createElement("canvas")); document.body.append(d); return d; })();
  function chip(n) { if (n === null) { chipEl.classList.remove("on"); return; } const src = document.querySelectorAll("#cards .t2-card canvas")[n], cv = chipEl.firstChild; if (!src) return;
    cv.width = src.width; cv.height = src.height; cv.style.width = src.clientWidth + "px"; cv.style.height = src.clientHeight + "px"; cv.style.marginLeft = -src.clientWidth / 2 + "px"; cv.style.marginTop = -src.clientHeight * 1.35 - 22 + "px"; cv.getContext("2d").drawImage(src, 0, 0); cv.style.transform = `${src.style.transform} scale(1.6)`; }
  function cardDown(e, n, b) { if (phase !== "pick" || b.disabled || e.button > 0) return; cd = {n, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId}; b.setPointerCapture?.(e.pointerId); }
  function cardMove(e) {
    if (!cd || e.pointerId !== cd.id) return; if (!cd.moved && Math.hypot(e.clientX - cd.x, e.clientY - cd.y) < 8) return;
    if (!cd.moved) { cd.moved = true; if (!ghost || ghost.slot !== cd.n) pick(cd.n); if (!ghost) { cd = null; return; } chip(cd.n); }
    const r = canvas.getBoundingClientRect(), last = (e.getCoalescedEvents?.() || []).slice(-1)[0] || e, p = [last.clientX - r.left, last.clientY - r.top], tile = aim(e, p), on = tile >= 0 && p[0] >= 0 && p[1] >= 0 && p[0] <= r.width && p[1] <= r.height;
    chipEl.style.transform = `translate(${last.clientX}px,${last.clientY}px)`; chipEl.classList.toggle("on", !on);
    if (on) { const first = ghost.at < 0; moveGhost(tile); floatTo(e, p); if (first) { gv.fx = gv.tfx; gv.fz = gv.tfz; gv.ax = gv.az = 0; } }
    else if (ghost.at >= 0) { ghost.at = -1; gv.drag = false; check(); }
  }
  function cardUp(e) { if (!cd || e.pointerId !== cd.id) return; const c = cd; cd = null; chip(null); if (!c.moved) { tapCard(c.n); return; }
    gv.drag = false; gv.tfx = gv.tfz = 0; if (ghost && ghost.at >= 0) { fitTurn(); gv.hop = 1; sfx.thunk(1); cam.kick = .5; } else if (ghost) say("Drop it on the town, or tap the town where it should go.", "pooch"); }
  canvas.tabIndex = 0;
  // The tray pop-out (public/pop-out.js): a picked card's piece springs out of it.
  window.NTPopOut?.watch($("cards"), ".t2-card", ".t2-art");
  document.addEventListener("keydown", e => { if (over) { if (e.key === "Escape") over.close(); return; } if (!$("sheet").hidden) { if (e.key === "Escape" && phase !== "results") close(); return; } if (phase !== "pick") return;
    if (["1", "2", "3", "4"].includes(e.key)) pick(+e.key - 1); else if ((e.key === "z" || e.key === "u") && !ghost) undoNow();
    else if (ghost && e.key.startsWith("Arrow")) { e.preventDefault(); if (ghost.at < 0) { moveGhost(s.depot - COLS, true); return; } const c = R.col(ghost.at) + (e.key === "ArrowRight") - (e.key === "ArrowLeft"), r = R.row(ghost.at) + (e.key === "ArrowDown") - (e.key === "ArrowUp"); if (c >= 0 && r >= 0 && c < COLS && r < ROWS) { moveGhost(R.idx(c, r), true); } }
    else if (ghost && (e.key === "r" || e.key === "R" || e.key === " ")) { e.preventDefault(); rotate(); } else if (ghost && e.key === "Enter") placeNow(); else if (e.key === "Escape" && ghost) { ghost = null; renderTray(); } });
  $("btn-rotate").onclick = rotate; $("btn-place").onclick = () => { J()?.press?.($("btn-place")); placeNow(); };
  $("btn-undo").onclick = undoNow; $("btn-restart").onclick = restart; $("btn-hint").onclick = showHint; $("btn-towns").onclick = levels; $("wish").onclick = () => { const st = R.wishState(s); if (st) say(st === "met" ? "Wish granted! Now light the rest." : st === "lost" ? "The wish slipped by. Undo gets it back." : R.wishText(s.L).long, "pooch", st === "met" ? "folk" : ""); }; $("btn-help").onclick = help;
  $("sheet").addEventListener("click", e => { if (e.target === $("sheet") && phase !== "results") close(); });
  addEventListener("resize", () => { cam.set = false; layout(); }); if (window.ResizeObserver) new ResizeObserver(() => { cam.set = false; layout(); }).observe(canvas);

  // ---------------------------------------------------------------- go
  requestAnimationFrame(frame);
  track("game_start", {});
  // /tycoon2/?today (home's Today card) opens the Town of the Day once it is unlocked.
  const begin = () => startLevel(save.last && isOpen(save.last) ? save.last : firstOpen(), false);
  if (new URLSearchParams(location.search).has("today") && dailyOpen()) loadDaily().then(() => startLevel(dailyLevel(today())), begin); else begin();
  // Test hooks: the level and phase, put the piece in hand at a tile, and the rest of the loop.
  window.NT2 = {album, viewCard, townPicture, over: () => over, save: () => save, anim, party: () => party, move: t => moveGhost(t), gv: () => gv, put: (at, rot = 0) => { if (!ghost) return false; ghost.rot = rot; ghost.at = at; check(); return ghost.valid; }, state: () => s, phase: () => phase, ghost: () => ghost, D: () => D, pick, rotate, place: placeNow, undo: undoNow, restart, hint: showHint, demo: () => demo, start: startLevel, levels: () => LEVELS, daily: key => loadDaily().then(() => startLevel(dailyLevel(key || today()))), run, today, setTod: v => { tod = v; }, tileAt, P: (c, r) => P(TX(c), r + .5)};
})();
