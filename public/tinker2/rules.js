/* global module */
// Tinker Factory (rebuild prototype): the machine, kept pure so the level tool and tests run it in Node.
// A level is a side-view contraption in a 600 x 900 world (y runs down). Most of it is built: shelves, walls, bumpers,
// buttons that open gates or drop a second ball, a golden bolt to collect and Pooch's bowl at the end. A few empty
// slots wait for the parts in the player's hand. Press Go and balls roll for real: a small home-made physics step
// (gravity, bounce, rolling friction) at a fixed 240 steps a second. No trigonometry runs inside the step and arcs are
// built from a rational formula, so the same placement gives the same result on every device.
// Win: a ball drops into the bowl. Stars: one for the win, one for the golden bolt, one for solving it in 3 tries (presses
// of Go) or fewer. The solver here tries every way to place the hand, for the stored answer and par (fewest parts). Loaded as window.TinkerRules, or with require().
(function (root) {
  "use strict";
  const W = 600, H = 900, R = 14, G = 980, DT = 1 / 240, MAXV = 1700, LIMIT = 16, SLOT = 120;
  // The parts the player places. Each is built around its slot's centre; flip mirrors it left to right.
  const PARTS = {
    ramp: {name: "Ramp", flips: true, says: "Rolls the ball downhill. Tap it to face the other way."},
    curve: {name: "Curve", flips: true, says: "Catches a falling ball and sends it sideways."},
    bumper: {name: "Bumper", flips: false, says: "Bounces the ball away hard."},
    spring: {name: "Spring", flips: false, says: "Throws a ball that lands on it high into the air."},
    seesaw: {name: "Seesaw", flips: true, says: "Drop a ball on the high end and the other end flings up. Tap it to tip the other way."},
    trampoline: {name: "Trampoline", flips: true, says: "Bounces a ball up and off to one side. Tap it to face the other way."},
    fan: {name: "Fan", flips: true, says: "Blows a ball along in front of it. Tap it to face the other way."}
  };
  const ORDER = ["ramp", "curve", "bumper", "seesaw", "spring", "trampoline", "fan"];
  // A fan's air: FA is its push (pixels a second, every second) at the fan, fading to 40% at the end of its reach.
  const FA = 2400, FAN = {len: 260, h: 56};
  // Turning without trigonometry: the rational formula gives [sin, cos] of the angle 2 * atan(t) (t = 1 is 90 degrees).
  const rot = t => { const d = 1 + t * t; return [2 * t / d, (1 - t * t) / d]; };
  // Dominoes fall over KD ticks; a seesaw tips between -KS and KS ticks (TS sets its tilt, about 20 degrees).
  const KD = 40, KS = 16, TS = .18, DH = 64;
  // A quarter circle from angle a to b (quadrants 0 to 3 of 90 degrees, y down) as straight pieces, built with the
  // rational circle formula (no Math.sin or Math.cos).
  const arc = (cx, cy, r, quad, n) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, d = 1 + t * t, u = (1 - t * t) / d, v = 2 * t / d; const [x, y] = [[u, v], [-v, u], [-u, -v], [v, -u]][quad]; pts.push([cx + r * x, cy + r * y]); } return pts; };
  const poly = (pts, e, f, tag) => pts.slice(1).map((p, i) => seg(pts[i][0], pts[i][1], p[0], p[1], e, f, tag));
  // A straight solid piece with its direction and length worked out once.
  function seg(ax, ay, bx, by, e = .25, f = .00015, tag = null) { const dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy); return {ax, ay, bx, by, ux: dx / len, uy: dy / len, len, e, f, tag}; }
  // The solid pieces of one placed part, around its slot (x, y). tag = the slot number, for hit effects.
  function partShape(type, flip, x, y, tag) {
    const m = flip ? -1 : 1, out = {segs: [], circles: []};
    if (type === "ramp") out.segs.push(seg(x - 56 * m, y - 24, x + 56 * m, y + 24, .2, .00015, tag));
    else if (type === "curve") out.segs.push(...poly(arc(x + 56 * m, y - 56, 112, 1, 10).map(([px, py]) => [x + (px - x) * m, py]), .1, .0001, tag));
    else if (type === "bumper") out.circles.push({x, y, r: 22, kick: 470, tag});
    else if (type === "spring") out.segs.push(seg(x - 40, y + 14, x + 40, y + 14, 0, .0002, tag)), out.segs[0].spring = 760;
    else if (type === "seesaw") out.seesaws = [seesaw(x, y + 10, flip ? -1 : 1, tag)];
    else if (type === "trampoline") out.segs.push(seg(x - 44 * m, y - 20, x + 44 * m, y + 20, 0, .0002, tag)), out.segs[0].spring = 700;
    else if (type === "fan") { const f = fan(x, y, m, tag, true); out.fans = [f]; out.segs.push(...f.body); }
    return out;
  }
  // A fan facing dir (1 right, -1 left): a solid box 44 x 64 around (x, y) and the air in front of it.
  const fan = (x, y, dir, tag, on, id = null, len = FAN.len) => ({x, y, dir, len, h: FAN.h, on, id, tag, body: poly([[x - 22, y - 32], [x + 22, y - 32], [x + 22, y + 32], [x - 22, y + 32], [x - 22, y - 32]], .2, .0003, tag)});
  // A seesaw on its pivot: tilt 1 has the right end down, -1 the left end down.
  const seesaw = (x, y, tilt, tag) => ({x, y, half: 84, k: tilt * KS, to: tilt * KS, tag, flung: new Set()});
  // The board's current line: the pivot plus and minus half its length along the tilt.
  function seesawSeg(q) { const [sn, cs] = rot(TS * q.k / KS); return seg(q.x - q.half * cs, q.y - q.half * sn, q.x + q.half * cs, q.y + q.half * sn, .15, .0003, q.tag); }
  // The board and a short lip standing up at each end, so a ball resting on the low end stays there.
  function seesawSegs(q) { const b = seesawSeg(q), nx = b.uy * 14, ny = -b.ux * 14; return [b, seg(b.ax, b.ay, b.ax + nx, b.ay + ny, .2, .0003, q.tag), seg(b.bx, b.by, b.bx + nx, b.by + ny, .2, .0003, q.tag)]; }
  // A standing or falling domino: from its foot (on the falling side) up to its tip.
  function dominoSeg(d) { const [sn, cs] = rot(d.k / KD); return seg(d.x, d.y, d.x + d.dir * DH * sn, d.y - DH * cs, .2, .0003, "d"); }
  // Everything solid in a level with these parts placed: placement[i] is null or {type, flip} for slot i.
  function build(L, placement = []) {
    const segs = (L.segs || []).map(s => seg(...s)), circles = (L.bumpers || []).map(([x, y]) => ({x, y, r: 20, kick: 430, tag: "b"})), g = L.goal;
    segs.push(seg(g.x - 44, g.y - 34, g.x - 34, g.y + 26, .15), seg(g.x - 34, g.y + 26, g.x + 34, g.y + 26, 0, .02), seg(g.x + 34, g.y + 26, g.x + 44, g.y - 34, .15));
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (!p) return; const s = partShape(p.type, p.flip, x, y, i); segs.push(...s.segs); circles.push(...s.circles); });
    const seesaws = (L.seesaws || []).map(q => seesaw(q.x, q.y, q.tilt, "s"));
    // Fans fixed in the level (on, or off until a button powers them) and fans the player placed (always on).
    const fans = (L.fans || []).map(q => fan(q.x, q.y, q.dir || 1, "f", !q.id, q.id || null, q.len)); for (const f of fans) segs.push(...f.body);
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (p && p.type === "fan") fans.push(partShape(p.type, p.flip, x, y, i).fans[0]); });
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (p && p.type === "seesaw") seesaws.push(...partShape(p.type, p.flip, x, y, i).seesaws); });
    const dominoes = []; for (const row of L.dominoes || []) for (let i = 0; i < row.n; i++) dominoes.push({x: row.x + row.dir * i * row.gap, y: row.y, dir: row.dir, gap: row.gap, k: 0, falling: false, row: dominoes.length - i, last: i === row.n - 1});
    const gates = (L.gates || []).map(q => ({id: q.id, open: false, s: seg(q.a[0], q.a[1], q.b[0], q.b[1], .2)}));
    return {segs, circles, gates, seesaws, dominoes, fans};
  }
  // A running machine. step() moves it on by one tick (1/240 s) and returns what happened in it, for sound and sparkle.
  function machine(L, placement = []) {
    const world = build(L, placement), balls = [{x: L.start.x, y: L.start.y, vx: L.start.vx || 0, vy: L.start.vy || 0, live: true, still: 0, id: 0}];
    // Resting balls sleep (never "stop") until something sets them moving.
    for (const [x, y] of L.balls || []) balls.push({x, y, vx: 0, vy: 0, live: true, still: 0, id: balls.length, asleep: true});
    const droppers = (L.droppers || []).map(d => ({...d, out: false})), buttons = (L.buttons || []).map(b => ({...b, down: false}));
    const st = {t: 0, balls, world, droppers, buttons, bolt: !!L.bolt, gotBolt: false, done: false, win: false, reason: "", at: null, touched: new Set(), trail: []};
    const boltR2 = (R + 18) ** 2, g = L.goal;
    // One solid line pushes a ball out and bounces it. Returns the speed it hit with (for effects).
    const hitSeg = (b, s) => {
      let t = (b.x - s.ax) * s.ux + (b.y - s.ay) * s.uy; t = t < 0 ? 0 : t > s.len ? s.len : t;
      const px = s.ax + s.ux * t, py = s.ay + s.uy * t; let ex = b.x - px, ey = b.y - py; const d2 = ex * ex + ey * ey; if (d2 >= R * R) return 0;
      let d = Math.sqrt(d2); if (d < 1e-6) { ex = -s.uy; ey = s.ux; d = 1; } const nx = ex / d, ny = ey / d; b.x += nx * (R - d); b.y += ny * (R - d);
      const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
      if (s.spring) { b.vx -= vn * nx; b.vy -= vn * ny; b.vx += nx * s.spring; b.vy += ny * s.spring; return -vn + 1000; }
      const e = -vn > 60 ? s.e : 0; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, k = vt * s.f * 10; b.vx -= tx * k; b.vy -= ty * k; return -vn;
    };
    // A round bumper throws the ball away from its centre, at least as fast as its kick.
    const hitCircle = (b, c) => {
      const ex = b.x - c.x, ey = b.y - c.y, rr = R + c.r, d2 = ex * ex + ey * ey; if (d2 >= rr * rr) return 0;
      const d = Math.sqrt(d2) || 1, nx = ex / d, ny = ey / d; b.x = c.x + nx * rr; b.y = c.y + ny * rr;
      const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0; const out = Math.max(-vn * .9, c.kick); b.vx += nx * (out - vn); b.vy += ny * (out - vn); return out;
    };
    // A pressed button opens its gate or lets its dropper's ball out.
    function press(u, ev) { u.down = true; ev.push({k: "press", x: u.x, y: u.y}); if (u.opens) for (const q of world.gates) if (q.id === u.opens) q.open = true, ev.push({k: "open", id: q.id}); if (u.powers) for (const f of world.fans) if (f.id === u.powers && !f.on) f.on = true, ev.push({k: "fan", x: f.x, y: f.y}); if (u.drops) for (const d of droppers) if (d.id === u.drops && !d.out) { d.out = true; balls.push({x: d.x, y: d.y, vx: d.vx || 0, vy: 0, live: true, still: 0, id: balls.length}); ev.push({k: "drop", x: d.x, y: d.y}); } }
    // Moving parts first: falling dominoes knock the next one and the last presses what it lands on; seesaws tip and
    // fling a ball lying on the end that rises.
    function parts(ev) {
      const D = world.dominoes;
      D.forEach((d, i) => { if (!d.falling || d.k >= KD) return; d.k++; const [sn] = rot(d.k / KD), n = D[i + 1];
        if (!d.last && n && !n.falling && DH * sn >= d.gap - 6) { n.falling = true; ev.push({k: "domino", x: n.x, y: n.y - DH / 2, n: i + 1}); }
        if (d.k === KD) { ev.push({k: "thud", x: d.x + d.dir * DH, y: d.y}); if (d.last) { const tx = d.x + d.dir * DH; for (const u of buttons) if (!u.down && Math.abs(tx - u.x) < u.w / 2 + 16 && Math.abs(d.y - u.y) < 30) press(u, ev); for (const b of balls) if (b.live && Math.abs(b.x - tx) < 40 && Math.abs(b.y - d.y + R) < 30) { b.vx += d.dir * 260; b.asleep = false; } } } });
      for (const q of world.seesaws) { if (q.k === q.to) continue; const dir = Math.sign(q.to - q.k); q.k += dir * Math.min(2, Math.abs(q.to - q.k));
        if (!q.flung.size) { const sg = seesawSeg(q); for (const b of balls) { if (!b.live) continue; const side = Math.sign(b.x - q.x); if (side !== -dir) continue; let t = (b.x - sg.ax) * sg.ux + (b.y - sg.ay) * sg.uy; t = Math.max(0, Math.min(sg.len, t)); const px = sg.ax + sg.ux * t, py = sg.ay + sg.uy * t; if ((b.x - px) ** 2 + (b.y - py) ** 2 < (R + 4) ** 2) { const reach = Math.abs(b.x - q.x) / q.half, nx = sg.uy, ny = -sg.ux, up = ny < 0 ? 1 : -1; b.vx += nx * up * 900 * reach; b.vy += ny * up * 900 * reach; b.asleep = false; q.flung.add(b.id); ev.push({k: "fling", x: b.x, y: b.y}); } } }
        if (q.k === q.to) q.wait = 36; }
      for (const q of world.seesaws) if (q.k === q.to && q.flung.size && --q.wait <= 0) q.flung.clear();
    }
    function step() {
      if (st.done) return [];
      const ev = []; st.t += DT; parts(ev);
      for (const b of balls) {
        if (!b.live) continue;
        b.vy += G * DT; blow(b, ev); const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
        b.x += b.vx * DT; b.y += b.vy * DT;
        for (const s of world.segs) { const v = hitSeg(b, s); if (v > 0 && s.tag !== null) touch(s.tag, v, b, ev); else if (v > 140) ev.push({k: "land", x: b.x, y: b.y, v}); }
        for (const q of world.gates) if (!q.open) { const v = hitSeg(b, q.s); if (v > 140) ev.push({k: "land", x: b.x, y: b.y, v}); }
        for (const d of world.dominoes) { const v = hitSeg(b, dominoSeg(d)); if (!v) continue; if (!d.falling) { if (v > 40) { d.falling = true; ev.push({k: "domino", x: d.x, y: d.y - DH / 2, n: 0}); } } else if (d.k < KD) b.vx = d.dir * Math.max(d.dir * b.vx, 160); }
        for (const q of world.seesaws) { if (q.flung.has(b.id)) continue; const [sg, ...lips] = seesawSegs(q); for (const lp of lips) hitSeg(b, lp); const v = hitSeg(b, sg); if (!v) continue; if (q.tag !== "s") touch(q.tag, v, b, ev); const high = q.k > 0 ? -1 : 1; if (q.k === q.to && v > 110 && Math.sign(b.x - q.x) === high && Math.abs(b.x - q.x) > 20) { q.to = -q.to; ev.push({k: "tip", x: q.x, y: q.y}); } }
        for (const c of world.circles) { const v = hitCircle(b, c); if (v > 0) { if (c.tag !== "b") touch(c.tag, v, b, ev); ev.push({k: "bump", x: c.x, y: c.y, tag: c.tag}); } }
        for (const o of balls) if (o !== b && o.live && o.id > b.id) { const ex = o.x - b.x, ey = o.y - b.y, d2 = ex * ex + ey * ey; if (d2 < 4 * R * R) { const d = Math.sqrt(d2) || 1, nx = ex / d, ny = ey / d, push = (2 * R - d) / 2; b.x -= nx * push; b.y -= ny * push; o.x += nx * push; o.y += ny * push; const vn = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny; if (vn < 0) { b.asleep = o.asleep = false; b.vx += vn * nx * .95; b.vy += vn * ny * .95; o.vx -= vn * nx * .95; o.vy -= vn * ny * .95; ev.push({k: "clack", x: b.x + nx * R, y: b.y + ny * R, v: -vn}); } } }
        if (st.bolt && !st.gotBolt && (b.x - L.bolt.x) ** 2 + (b.y - L.bolt.y) ** 2 < boltR2) { st.gotBolt = true; ev.push({k: "bolt", x: L.bolt.x, y: L.bolt.y}); }
        for (const u of buttons) if (!u.down && Math.abs(b.x - u.x) < u.w / 2 + 4 && b.y > u.y - R - 8 && b.y < u.y + 10) press(u, ev);
        if (Math.abs(b.x - g.x) < 34 && b.y > g.y - 20 && b.y < g.y + 30) { st.win = st.done = true; st.at = {x: b.x, y: b.y}; ev.push({k: "goal", x: g.x, y: g.y}); return ev; }
        if (b.asleep) { if (b.y > H + 60) b.live = false; if (Math.abs(b.vx) + Math.abs(b.vy) > 260) b.asleep = false; else continue; }
        b.still = Math.abs(b.vx) + Math.abs(b.vy) < 9 ? b.still + DT : 0;
        if (b.y > H + 60 || b.x < -60 || b.x > W + 60) { b.live = false; b.lost = "fell"; b.at = {x: Math.max(20, Math.min(W - 20, b.x)), y: Math.min(H - 20, b.y)}; ev.push({k: "lost", ball: b.id}); }
        else if (b.still > 1.1) { b.live = false; b.lost = "stopped"; b.at = {x: b.x, y: b.y}; ev.push({k: "lost", ball: b.id}); }
      }
      if (Math.round(st.t / DT) % 12 === 0) for (const b of balls) if (b.live) st.trail.push([Math.round(b.x), Math.round(b.y)]);
      const moving = world.dominoes.some(d => d.falling && d.k < KD) || world.seesaws.some(q => q.k !== q.to);
      if ((!moving && !balls.some(b => b.live && !b.asleep)) || st.t > LIMIT) { st.done = true; const last = balls.filter(b => b.lost).pop() || balls[0]; st.reason = st.t > LIMIT ? "slow" : last.lost; st.at = last.at || {x: last.x, y: last.y}; }
      return ev;
    }
    // Running fans push a ball in their air sideways, harder close up. The first gust a ball meets from a fan sends "blow".
    function blow(b, ev) { for (const f of world.fans) { if (!f.on) continue; const dx = (b.x - f.x) * f.dir - 22; if (dx < 0 || dx > f.len || Math.abs(b.y - f.y) > f.h) continue;
      b.vx += f.dir * FA * (1 - .6 * dx / f.len) * DT; b.asleep = false; const key = "fan" + f.x + "," + f.y; if (!b[key]) { b[key] = 1; if (f.tag !== "f") touch(f.tag, 200, b, ev); ev.push({k: "blow", x: b.x, y: b.y, tag: f.tag}); } } }
    // A part the ball reached for the first time sends a "part" event (the rising note); every hit sends "hit".
    function touch(tag, v, b, ev) { if (!st.touched.has(tag)) { st.touched.add(tag); ev.push({k: "part", tag, n: st.touched.size}); } ev.push({k: "hit", tag, v, x: b.x, y: b.y}); }
    return {st, step};
  }
  // Runs a machine to the end without drawing it.
  function run(L, placement) { const m = machine(L, placement); while (!m.st.done) m.step(); const s = m.st; return {win: s.win, bolt: s.gotBolt, t: s.t, reason: s.reason, at: s.at, parts: placement.filter(Boolean).length}; }
  // Stars for a finished level: 1 for the win, +1 for the bolt (or no bolt on the level), +1 for winning within TRIES
  // presses of Go (r.tries, counting the winning one).
  const TRIES = 3, stars = (L, r) => r.win ? 1 + (r.bolt || !L.bolt ? 1 : 0) + ((r.tries || 1) <= TRIES ? 1 : 0) : 0;
  // Every way to place the hand: each slot stays empty or takes one part left in the hand, facing either way.
  function placements(L) {
    const out = [], hand = {...L.hand}, n = L.slots.length, cur = Array(n).fill(null);
    const go = i => { if (i === n) { out.push(cur.slice()); return; } go(i + 1); for (const type of ORDER) if (hand[type] > 0) { hand[type]--; for (const flip of PARTS[type].flips ? [false, true] : [false]) { cur[i] = {type, flip}; go(i + 1); } cur[i] = null; hand[type]++; } };
    go(0); return out;
  }
  // The solver: runs every placement and keeps the winners, fewest parts first (bolt runs before others).
  function solve(L) { const all = placements(L), wins = []; for (const p of all) { const r = run(L, p); if (r.win) wins.push({p, parts: r.parts, bolt: r.bolt}); } wins.sort((a, b) => a.parts - b.parts || b.bolt - a.bolt); return {total: all.length, wins, par: wins.length ? wins[0].parts : null}; }
  const api = {W, H, R, SLOT, DT, PARTS, ORDER, KD, KS, TS, DH, FA, FAN, rot, arc, partShape, seesawSeg, seesawSegs, dominoSeg, build, machine, run, stars, placements, solve, TRIES};
  if (typeof module === "object" && module.exports) module.exports = api; else root.TinkerRules = api;
})(typeof window !== "undefined" ? window : globalThis);
