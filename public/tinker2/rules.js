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
    fan: {name: "Fan", flips: true, says: "Blows a ball along in front of it. Tap it to face the other way."},
    pin: {name: "Pin", flips: true, says: "Pops a balloon that floats into its point. Tap it to point the other way."},
    gear: {name: "Gear", flips: false, says: "Passes a turn along to every gear it touches."},
    conveyor: {name: "Conveyor", flips: true, says: "A moving belt that carries a ball along. Tap it to run the other way."}
  };
  const ORDER = ["ramp", "curve", "bumper", "seesaw", "spring", "trampoline", "fan", "pin", "gear", "conveyor"];
  // Gears (radius GR) turn together when their rims meet; a belt carries a ball at BELT pixels a second.
  const GR = 46, BELT = 280;
  // A lid is a toothed bar over the bowl: once it is let go (by a gear or a button) it slides GS pixels to one side over
  // GK ticks. A gear that works it sits with its teeth in the bar's teeth, so its rim and the bar move the same way.
  const GS = 108, GK = 190;
  // Balloons rise toward BUP pixels a second carrying the ball tied under them, sliding along any sloped shelf they
  // float into (BR = balloon radius, BT = string length).
  // A bucket lift lowers its bucket and raises its platform by dy over LK ticks, then tips the platform over LD ticks.
  const BUP = 150, BR = 26, BT = 48, LK = 240, LD = 48;
  // A fan's air: FA is its push (pixels a second, every second) at the fan, fading to 40% at the end of its reach.
  const FA = 2400, FAN = {len: 260, h: 56};
  // Pooch's bowl rocks like a real one: it stands on a small foot (BASE = half its width, FOOT = how far down it is), a
  // knock outside the foot tips it onto that edge, and it falls back (BFALL) and over to the other edge, losing a bit
  // each time (BLOSS), until it is still. BMU is how easily a ball turns it, LEAN the furthest it tips (radians).
  const BASE = 18, FOOT = 20, BFALL = 13, BLOSS = .76, BMU = .00016, LEAN = .32;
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
    else if (type === "gear") out.gears = [{x, y, r: GR, tag}], out.circles.push({x, y, r: GR - 6, kick: 0, tag});
    else if (type === "conveyor") { const b = seg(x - 58, y, x + 58, y, 0, .0002, tag); b.belt = m * BELT; out.segs.push(b); }
    else if (type === "pin") out.segs.push(seg(x - 30 * m, y, x + 18 * m, y, .2, .0003, tag)), out.pins = [{x: x + 34 * m, y, tag}];
    return out;
  }
  // A fan facing dir (1 right, -1 left): a solid box 44 x 64 around (x, y) and the air in front of it.
  const fan = (x, y, dir, tag, on, id = null, len = FAN.len) => ({x, y, dir, len, h: FAN.h, on, id, tag, body: poly([[x - 22, y - 32], [x + 22, y - 32], [x + 22, y + 32], [x - 22, y + 32], [x - 22, y - 32]], .2, .0003, tag)});
  // A bucket lift's moving pieces right now: the bucket (two sides and a floor) lowered by its progress, and the
  // platform raised by the same amount, then tipping toward q.dump once it is up.
  function liftSegs(q) { const off = q.dy * q.k / LK, bx = q.bucket[0], by = q.bucket[1] + off, [px, py] = [q.plat[0], q.plat[1] - off], w = q.w || 50, [sn, cs] = rot(.22 * q.j / LD * (q.dump || 1));
    q.segs = [seg(bx - 32, by - 34, bx - 26, by + 14, .1), seg(bx - 26, by + 14, bx + 26, by + 14, 0, .02), seg(bx + 26, by + 14, bx + 32, by - 34, .1), seg(px - w * cs, py - w * sn, px + w * cs, py + w * sn, .1, .0003, "l")]; q.at = {bx, by, px, py, sn, cs, w}; }
  // A seesaw on its pivot: tilt 1 has the right end down, -1 the left end down.
  const seesaw = (x, y, tilt, tag) => ({x, y, half: 84, k: tilt * KS, to: tilt * KS, tag, flung: new Set()});
  // The board's current line: the pivot plus and minus half its length along the tilt.
  function seesawSeg(q) { const [sn, cs] = rot(TS * q.k / KS); return seg(q.x - q.half * cs, q.y - q.half * sn, q.x + q.half * cs, q.y + q.half * sn, .15, .0003, q.tag); }
  // The board and a short lip standing up at each end, so a ball resting on the low end stays there.
  function seesawSegs(q) { const b = seesawSeg(q), nx = b.uy * 14, ny = -b.ux * 14; return [b, seg(b.ax, b.ay, b.ax + nx, b.ay + ny, .2, .0003, q.tag), seg(b.bx, b.by, b.bx + nx, b.by + ny, .2, .0003, q.tag)]; }
  // A standing or falling domino: from its foot (on the falling side) up to its tip.
  function dominoSeg(d) { const [sn, cs] = rot(d.k / KD); return seg(d.x, d.y, d.x + d.dir * DH * sn, d.y - DH * cs, .2, .0003, "d"); }
  // The bowl's solid pieces right now: two sides with a lip each and a floor, turned by its lean around the base edge it stands on.
  function bowlSegs(q) { const px = q.x + (q.a < 0 ? -BASE : BASE), py = q.y + FOOT, [sn, cs] = rot(q.a / 2), at = (x, y) => { const dx = q.x + x - px, dy = q.y + y - py; return [px + dx * cs - dy * sn, py + dx * sn + dy * cs]; };
    const line = (ax, ay, bx, by, e, f) => seg(...at(ax, ay), ...at(bx, by), e, f); q.px = px; q.py = py;
    q.segs = [line(-44, -34, -34, 16, .15), line(-34, 16, 34, 16, 0, .02), line(34, 16, 44, -34, .15), line(-54, -32, -44, -35, .25), line(44, -35, 54, -32, .25)]; return q; }
  // The bowl standing still. A wall close by leaves it less room to lean that way (room = [left, right]).
  function bowl(L) { const g = L.goal, room = [LEAN, LEAN];
    for (const [ax, ay, bx, by] of L.segs || []) { const y = g.y - 34; if ((ay - y) * (by - y) > 0 || ay === by) continue; const d = ax + (bx - ax) * (y - ay) / (by - ay) - g.x, i = d < 0 ? 0 : 1; room[i] = Math.max(.05, Math.min(room[i], (Math.abs(d) - 62) / 54)); }
    return bowlSegs({x: g.x, y: g.y, a: 0, w: 0, room}); }
  // Everything solid in a level with these parts placed: placement[i] is null or {type, flip} for slot i.
  function build(L, placement = []) {
    const segs = (L.segs || []).map(s => seg(...s)), circles = (L.bumpers || []).map(([x, y]) => ({x, y, r: 20, kick: 430, tag: "b"}));
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (!p) return; const s = partShape(p.type, p.flip, x, y, i); segs.push(...s.segs); circles.push(...s.circles); });
    const seesaws = (L.seesaws || []).map(q => seesaw(q.x, q.y, q.tilt, "s"));
    // Fans fixed in the level (on, or off until a button powers them) and fans the player placed (always on).
    const fans = (L.fans || []).map(q => fan(q.x, q.y, q.dir || 1, "f", !q.id, q.id || null, q.len)); for (const f of fans) segs.push(...f.body);
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (p && p.type === "fan") fans.push(partShape(p.type, p.flip, x, y, i).fans[0]); });
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (p && p.type === "seesaw") seesaws.push(...partShape(p.type, p.flip, x, y, i).seesaws); });
    const dominoes = []; for (const row of L.dominoes || []) for (let i = 0; i < row.n; i++) dominoes.push({x: row.x + row.dir * i * row.gap, y: row.y, dir: row.dir, gap: row.gap, k: 0, falling: false, row: dominoes.length - i, last: i === row.n - 1});
    const gates = (L.gates || []).map(q => ({id: q.id, a: q.a, b: q.b, dir: q.dir || 1, open: false, k: 0, s: seg(q.a[0], q.a[1], q.b[0], q.b[1], .2)}));
    // Pins (their points pop balloons), balloons with the ball tied under them, and bucket lifts.
    const pins = (L.pins || []).map(([x, y, d]) => ({x: x + 34 * (d || 1), y, tag: "p"})); for (const [x, y, d] of L.pins || []) segs.push(seg(x - 30 * (d || 1), y, x + 18 * (d || 1), y, .2));
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (p && p.type === "pin") pins.push(...partShape(p.type, p.flip, x, y, i).pins); });
    const balloons = (L.balloons || []).map(([x, y], i) => ({x, y, i, vx: 0, vy: 0, live: true, stuck: false, still: 0}));
    if (L.start.balloon) balloons.unshift({x: L.start.x, y: L.start.y - BR - BT, i: -1, vx: 0, vy: 0, live: true, stuck: false, still: 0, start: true});
    const lifts = (L.lifts || []).map(q => ({...q, k: 0, j: 0, on: false, segs: []})); for (const q of lifts) liftSegs(q);
    // Gears: the level's own (a driver turns once a button powers it, or from the start; an output gear does its job
    // when the turn reaches it) and the ones placed. Belts in the level wait for power too unless they have no id.
    const gears = (L.gears || []).map(q => ({...q, r: q.r || GR, tag: "g", on: false})); for (const q of gears) circles.push({x: q.x, y: q.y, r: q.r - 6, kick: 0, tag: "g"});
    (L.slots || []).forEach(([x, y], i) => { const p = placement[i]; if (p && p.type === "gear") gears.push({...partShape("gear", false, x, y, i).gears[0], on: false}); });
    for (const q of gears) q.turn = 0; // how far its rim has travelled, in pixels
    for (const q of gears) q.powered = q.drive && !q.id;
    for (const q of L.belts || []) { const b = seg(q.x - (q.len || 58), q.y, q.x + (q.len || 58), q.y, 0, .0002, "c"); b.belt = (q.dir || 1) * BELT; b.id = q.id || null; b.off = !!q.id; segs.push(b); }
    return {bowl: bowl(L), segs, circles, gates, seesaws, dominoes, fans, pins, balloons, lifts, gears};
  }
  // A running machine. step() moves it on by one tick (1/240 s) and returns what happened in it, for sound and sparkle.
  function machine(L, placement = []) {
    const world = build(L, placement), balls = [{x: L.start.x, y: L.start.y, vx: L.start.vx || 0, vy: L.start.vy || 0, live: true, still: 0, id: 0}];
    // Resting balls sleep (never "stop") until something sets them moving.
    for (const [x, y] of L.balls || []) balls.push({x, y, vx: 0, vy: 0, live: true, still: 0, id: balls.length, asleep: true});
    // A ball tied under each balloon rides it up until the balloon pops.
    for (const q of world.balloons) { if (q.start) { q.ball = 0; balls[0].tied = q; continue; } q.ball = balls.length; balls.push({x: q.x, y: q.y + BR + BT, vx: 0, vy: 0, live: true, still: 0, id: balls.length, tied: q}); }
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
      if (s.belt && !s.off) { const vt = b.vx * s.ux + b.vy * s.uy, dv = (s.belt - vt) * .12; b.vx += s.ux * dv; b.vy += s.uy * dv; b.asleep = false; return -vn; }
      const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, k = vt * s.f * 10; b.vx -= tx * k; b.vy -= ty * k; return -vn;
    };
    // The bowl gives way as the ball knocks it: the push is shared between them by where it lands. Outside the base it
    // tips the bowl onto that edge; over the base it does not. Returns the speed of the knock.
    const hitBowl = (b, s) => { const q = world.bowl;
      let t = (b.x - s.ax) * s.ux + (b.y - s.ay) * s.uy; t = t < 0 ? 0 : t > s.len ? s.len : t;
      const cx = s.ax + s.ux * t, cy = s.ay + s.uy * t, ex = b.x - cx, ey = b.y - cy, d2 = ex * ex + ey * ey; if (d2 >= R * R || d2 < 1e-9) return 0;
      const d = Math.sqrt(d2), nx = ex / d, ny = ey / d; b.x += nx * (R - d); b.y += ny * (R - d);
      // How hard a push here turns the bowl about its left or right base edge (0 = it only presses it down).
      const turn = px => (cy - q.py) * nx - (cx - px) * ny, still = !q.a && !q.w, r = turn(q.x + BASE), l = turn(q.x - BASE), px = still ? (r > 0 ? q.x + BASE : q.x - BASE) : q.x + (q.a || q.w) / Math.abs(q.a || q.w) * BASE, arm = still ? (r > 0 ? r : l < 0 ? l : 0) : turn(px);
      const vn = (b.vx + q.w * (cy - q.py)) * nx + (b.vy - q.w * (cx - px)) * ny; if (vn >= 0) return 0;
      const push = (1 + (-vn > 60 ? s.e : 0)) * -vn / (1 + BMU * arm * arm); b.vx += nx * push; b.vy += ny * push; q.w = Math.max(-3, Math.min(3, q.w + BMU * arm * push));
      const k = (b.vy * nx - b.vx * ny) * s.f * 10; b.vx += ny * k; b.vy -= nx * k; return -vn;
    };
    // One tick of rocking: it falls back toward flat, knocks down on its base and carries on over the other edge, softer.
    function rock(ev) { const q = world.bowl; if (!q.a && !q.w) return;
      const s = (q.a || q.w) > 0 ? 1 : -1; q.w -= s * BFALL * DT; const a = q.a + q.w * DT, max = q.room[s < 0 ? 0 : 1];
      if (a * s <= 0) { const v = Math.abs(q.w); if (!q.a || v < .3) q.a = q.w = 0; else { q.a = a; q.w *= BLOSS; ev.push({k: "rock", x: q.x - s * BASE, y: q.y + FOOT, v}); } }
      else if (a * s > max) { q.a = s * max; q.w *= -.4; } else q.a = a;
      bowlSegs(q); }
    // A round bumper throws the ball away from its centre, at least as fast as its kick.
    const hitCircle = (b, c) => {
      const ex = b.x - c.x, ey = b.y - c.y, rr = R + c.r, d2 = ex * ex + ey * ey; if (d2 >= rr * rr) return 0;
      const d = Math.sqrt(d2) || 1, nx = ex / d, ny = ey / d; b.x = c.x + nx * rr; b.y = c.y + ny * rr;
      const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0; const out = Math.max(-vn * .9, c.kick); b.vx += nx * (out - vn); b.vy += ny * (out - vn); return out;
    };
    // A pressed button opens its gate or lets its dropper's ball out.
    function press(u, ev) { u.down = true; ev.push({k: "press", x: u.x, y: u.y}); if (u.opens) for (const q of world.gates) if (q.id === u.opens) q.open = true, ev.push({k: "open", id: q.id}); if (u.powers) { for (const f of world.fans) if (f.id === u.powers && !f.on) f.on = true, ev.push({k: "fan", x: f.x, y: f.y}); for (const q of world.gears) if (q.id === u.powers) q.powered = true; for (const sg of world.segs) if (sg.belt && sg.id === u.powers) sg.off = false; gearsTurn(ev); } if (u.drops) for (const d of droppers) if (d.id === u.drops && !d.out) { d.out = true; balls.push({x: d.x, y: d.y, vx: d.vx || 0, vy: 0, live: true, still: 0, id: balls.length}); ev.push({k: "drop", x: d.x, y: d.y}); } }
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
      // Balloons float up until a shelf stops them or a pin's point pops them (dropping their ball); one that floats off the top is gone.
      for (const q of world.balloons) { if (!q.live) continue; const b = balls[q.ball];
        for (const p of world.pins) if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < (BR + 3) ** 2) { q.live = false; ev.push({k: "pop", x: q.x, y: q.y, tag: p.tag}); if (p.tag !== "p") touch(p.tag, 300, b, ev); b.tied = null; b.vx = q.vx; b.vy = q.vy; break; }
        if (!q.live) continue; q.vy += (-BUP - q.vy) * 4 * DT; q.vx *= 1 - 1.5 * DT; blow(q, ev, .22); q.x += q.vx * DT; q.y += q.vy * DT;
        for (const sg of world.segs.concat(world.gates.map(o => o.s))) { let t = (q.x - sg.ax) * sg.ux + (q.y - sg.ay) * sg.uy; t = t < 0 ? 0 : t > sg.len ? sg.len : t; let ex = q.x - sg.ax - sg.ux * t, ey = q.y - sg.ay - sg.uy * t; const d2 = ex * ex + ey * ey; if (d2 >= BR * BR) continue;
          const d = Math.sqrt(d2) || 1, nx = ex / d, ny = ey / d; q.x += nx * (BR - d); q.y += ny * (BR - d); const vn = q.vx * nx + q.vy * ny; if (vn < 0) { q.vx -= vn * nx; q.vy -= vn * ny; } }
        q.still = Math.abs(q.vx) + Math.abs(q.vy) < 6 ? q.still + DT : 0; q.stuck = q.still > .4;
        if (q.y < -80) { q.live = false; b.live = false; b.lost = "floated"; b.at = {x: q.x, y: 30}; ev.push({k: "lost", ball: b.id}); } }
      // A ball sitting in a lift's bucket starts it: the bucket sinks, the platform rises, then tips.
      for (const q of world.lifts) { if (!q.on) { const {bx, by} = q.at; if (balls.some(b => b.live && !b.tied && Math.abs(b.x - bx) < 26 && b.y > by - 30 && b.y < by + 14)) { q.on = true; ev.push({k: "lift", x: bx, y: by}); } continue; }
        if (q.k < LK) q.k++; else if (q.j < LD) { q.j++; if (q.j === 1) ev.push({k: "tip", x: q.plat[0], y: q.plat[1] - q.dy}); } else continue; liftSegs(q); }
    }
    function step() {
      if (st.done) return [];
      const ev = []; if (!st.geared) { st.geared = true; gearsTurn(ev); } st.t += DT; parts(ev); slide(ev); rock(ev);
      for (const b of balls) {
        if (!b.live) continue;
        if (b.tied) { const q = b.tied; b.x = q.x; b.y = q.y + BR + BT; b.vx = q.vx; b.vy = q.vy; continue; }
        b.vy += G * DT; blow(b, ev); const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
        b.x += b.vx * DT; b.y += b.vy * DT;
        for (const s of world.segs) { const v = hitSeg(b, s); if (v > 0 && s.tag !== null) touch(s.tag, v, b, ev); else if (v > 140) ev.push({k: "land", x: b.x, y: b.y, v}); }
        for (const s of world.bowl.segs) { const v = hitBowl(b, s); if (v > 140) ev.push({k: "bowl", x: b.x, y: b.y, v}); }
        for (const q of world.lifts) for (const sg of q.segs) { const v = hitSeg(b, sg); if (v > 140) ev.push({k: "land", x: b.x, y: b.y, v}); }
        // A loose ball bumping a balloon bounces off it softly.
        for (const q of world.balloons) if (q.live) { const ex = b.x - q.x, ey = b.y - q.y, rr = R + BR, d2 = ex * ex + ey * ey; if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1, nx = ex / d, ny = ey / d; b.x = q.x + nx * rr; b.y = q.y + ny * rr; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; ev.push({k: "boing", x: q.x, y: q.y}); } } }
        for (const q of world.gates) { const v = hitSeg(b, q.s); if (v > 140) ev.push({k: "land", x: b.x, y: b.y, v}); }
        for (const d of world.dominoes) { const v = hitSeg(b, dominoSeg(d)); if (!v) continue; if (!d.falling) { if (v > 40) { d.falling = true; ev.push({k: "domino", x: d.x, y: d.y - DH / 2, n: 0}); } } else if (d.k < KD) b.vx = d.dir * Math.max(d.dir * b.vx, 160); }
        for (const q of world.seesaws) { if (q.flung.has(b.id)) continue; const [sg, ...lips] = seesawSegs(q); for (const lp of lips) hitSeg(b, lp); const v = hitSeg(b, sg); if (!v) continue; if (q.tag !== "s") touch(q.tag, v, b, ev); const high = q.k > 0 ? -1 : 1; if (q.k === q.to && v > 110 && Math.sign(b.x - q.x) === high && Math.abs(b.x - q.x) > 20) { q.to = -q.to; ev.push({k: "tip", x: q.x, y: q.y}); } }
        for (const c of world.circles) { const v = hitCircle(b, c); if (v > 0) { if (c.tag !== "b") touch(c.tag, v, b, ev); ev.push({k: "bump", x: c.x, y: c.y, tag: c.tag}); } }
        for (const o of balls) if (o !== b && o.live && o.id > b.id) { const ex = o.x - b.x, ey = o.y - b.y, d2 = ex * ex + ey * ey; if (d2 < 4 * R * R) { const d = Math.sqrt(d2) || 1, nx = ex / d, ny = ey / d, push = (2 * R - d) / 2; b.x -= nx * push; b.y -= ny * push; o.x += nx * push; o.y += ny * push; const vn = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny; if (vn < 0) { b.asleep = o.asleep = false; b.vx += vn * nx * .95; b.vy += vn * ny * .95; o.vx -= vn * nx * .95; o.vy -= vn * ny * .95; ev.push({k: "clack", x: b.x + nx * R, y: b.y + ny * R, v: -vn}); } } }
        if (st.bolt && !st.gotBolt && (b.x - L.bolt.x) ** 2 + (b.y - L.bolt.y) ** 2 < boltR2) { st.gotBolt = true; ev.push({k: "bolt", x: L.bolt.x, y: L.bolt.y}); }
        for (const u of buttons) if (!u.down && Math.abs(b.x - u.x) < u.w / 2 + 4 && b.y > u.y - R - 8 && b.y < u.y + 10) press(u, ev);
        if (Math.abs(b.x - g.x) < 34 && b.y > g.y - 20 && b.y < g.y + 30) { st.win = st.done = true; st.caught = b; st.at = {x: b.x, y: b.y}; ev.push({k: "goal", x: g.x, y: g.y}); return ev; }
        if (b.asleep) { if (b.y > H + 60) b.live = false; if (Math.abs(b.vx) + Math.abs(b.vy) > 260) b.asleep = false; else continue; }
        b.still = Math.abs(b.vx) + Math.abs(b.vy) < 9 ? b.still + DT : 0;
        if (b.y > H + 60 || b.x < -60 || b.x > W + 60) { b.live = false; b.lost = "fell"; b.at = {x: Math.max(20, Math.min(W - 20, b.x)), y: Math.min(H - 20, b.y)}; ev.push({k: "lost", ball: b.id}); }
        else if (b.still > 1.1) { b.live = false; b.lost = "stopped"; b.at = {x: b.x, y: b.y}; ev.push({k: "lost", ball: b.id}); }
      }
      if (Math.round(st.t / DT) % 12 === 0) for (const b of balls) if (b.live) st.trail.push([Math.round(b.x), Math.round(b.y)]);
      const moving = world.dominoes.some(d => d.falling && d.k < KD) || world.seesaws.some(q => q.k !== q.to) || world.balloons.some(q => q.live && !q.stuck) || world.lifts.some(q => q.on && (q.k < LK || q.j < LD)) || world.gates.some(q => q.open && q.k < GK);
      if ((!moving && !balls.some(b => b.live && !b.asleep && !(b.tied && b.tied.stuck))) || st.t > LIMIT) { st.done = true; const last = balls.filter(b => b.lost).pop() || balls[0]; st.reason = st.t > LIMIT ? "slow" : last.lost || (balls.some(b => b.live && b.tied) ? "stuck" : "stopped"); st.at = last.at || {x: last.x, y: last.y}; }
      return ev;
    }
    // After the run is over (it changes nothing about the result): the gears finish their turn, the bowl rocks itself still and a caught ball drops
    // the rest of the way in and settles with it.
    function settle() { const ev = []; if (!st.done) return ev; slide(ev); rock(ev);
      if (st.win) { const b = st.caught; b.vy += G * DT; b.vx = Math.max(-420, Math.min(420, b.vx)); b.vy = Math.max(-60, Math.min(420, b.vy)); b.x += b.vx * DT; b.y += b.vy * DT;
        for (const s of world.bowl.segs) hitBowl(b, s); b.x = Math.max(g.x - 34, Math.min(g.x + 34, b.x)); b.y = Math.max(g.y - 20, Math.min(g.y + 6, b.y)); }
      return ev; }
    // One tick of sliding lids and turning gears. The gears that work a lid turn exactly as far as it slides ("tooth" for
    // each tooth that passes) and stop with it when it is wide open ("clunk"); the others keep turning at the same speed.
    function slide(ev) { const v = GS / GK, P = GR * .7854;
      for (const q of world.gears) if (q.on && !(q.gate && q.gate.k >= GK)) q.turn += v;
      for (const q of world.gates) { if (!q.open || q.k >= GK) continue; q.k++; const d = v * q.k; q.s = seg(q.a[0] + q.dir * d, q.a[1], q.b[0] + q.dir * d, q.b[1], .2);
        const at = {x: (q.s.ax + q.s.bx) / 2, y: q.s.ay}; if (q.k === GK) ev.push({k: "clunk", ...at}); else if (Math.floor(d / P) > Math.floor((d - v) / P)) ev.push({k: "tooth", ...at}); } }
    // The turn spreads from every powered driver through gears whose rims meet; an output gear it reaches opens its
    // gate, lets out its ball or powers its fan or belt, once. Gears next to each other turn opposite ways (spin); the
    // motor runs whichever way makes the last gear push its lid open, or its belt along, the right way.
    function gearsTurn(ev) { const G2 = world.gears, seen = new Set(), todo = []; for (const m of G2) if (m.powered && !seen.has(m)) { const train = [m]; m.spin = 1; seen.add(m); todo.push(m);
      while (todo.length) { const a = todo.shift(); for (const o of G2) if (!seen.has(o) && (a.x - o.x) ** 2 + (a.y - o.y) ** 2 <= (a.r + o.r + 6) ** 2) { o.spin = -a.spin; seen.add(o); todo.push(o); train.push(o); } }
      const out = train.find(q => q.opens) || train.find(q => q.powers && q.powers !== q.id); if (!out) continue;
      const gate = world.gates.find(q => q.id === out.opens), belt = world.segs.find(q => q.belt && q.id && q.id === out.powers), want = gate ? gate.dir * (out.y < gate.a[1] ? -1 : 1) : belt ? Math.sign(belt.belt) : out.spin;
      for (const q of train) { if (want !== out.spin) q.flip = true; if (gate) q.gate = gate; } for (const q of train) if (q.flip) { q.spin = -q.spin; q.flip = false; } }
      for (const q of G2) { const was = q.on; q.on = seen.has(q); if (q.on && !was) { ev.push({k: "gear", x: q.x, y: q.y, tag: q.tag}); if (q.tag !== "g" && balls[0]) touch(q.tag, 200, balls[0], ev); if (q.opens || q.drops || q.powers) press({x: q.x, y: q.y, opens: q.opens, drops: q.drops, powers: q.powers === q.id ? null : q.powers}, ev); } } }
    // Running fans push a ball in their air sideways, harder close up (k: a balloon feels a little of it). The first gust a ball meets from a fan sends "blow".
    function blow(b, ev, k = 1) { for (const f of world.fans) { if (!f.on) continue; const dx = (b.x - f.x) * f.dir - 22; if (dx < 0 || dx > f.len || Math.abs(b.y - f.y) > f.h) continue;
      b.vx += f.dir * FA * k * (1 - .6 * dx / f.len) * DT; b.asleep = false; const key = "fan" + f.x + "," + f.y; if (!b[key]) { b[key] = 1; if (f.tag !== "f") touch(f.tag, 200, b, ev); ev.push({k: "blow", x: b.x, y: b.y, tag: f.tag}); } } }
    // A part the ball reached for the first time sends a "part" event (the rising note); every hit sends "hit".
    function touch(tag, v, b, ev) { if (!st.touched.has(tag)) { st.touched.add(tag); ev.push({k: "part", tag, n: st.touched.size}); } ev.push({k: "hit", tag, v, x: b.x, y: b.y}); }
    return {st, step, settle};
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
  // The Daily Pack machine (Dec 2026): Monday (tier 0) to Sunday (tier 6) climbs through the workshops, rnd (0..1, from
  // the date) picks one of that day's levels, and one spare part the level doesn't need joins the hand as a red herring.
  // A spare part only adds choices, so the stored answer still wins.
  const DAILY_POOLS = [["1-3", "1-4", "1-5", "1-6", "1-7", "1-8"], ["2-1", "2-2", "2-3", "2-4", "2-5", "2-6"], ["3-1", "3-2", "3-3", "3-4", "3-5", "3-6"], ["4-1", "4-2", "4-3", "4-4", "4-5"], ["5-1", "5-2", "5-3", "5-4", "5-5"], ["2-7", "2-8", "3-7", "4-6", "4-7", "6-2", "6-3", "6-4", "6-5"], ["3-8", "4-8", "5-6", "5-7", "5-8", "6-6", "6-7", "6-8"]];
  function daily(levels, tier, rnd, rnd2) { const ids = DAILY_POOLS[Math.max(0, Math.min(6, tier | 0))], pool = levels.filter(L => ids.includes(L.id)), L0 = pool[Math.floor(rnd * pool.length) % pool.length];
    const spare = ORDER.filter(k => !L0.hand[k]), extra = spare[Math.floor(rnd2 * spare.length) % spare.length], hand = {...L0.hand}; if (extra) hand[extra] = 1;
    return {...L0, hand, from: L0.id, id: "daily", spare: extra}; }
  // Build your own (Dec 2026, public/tinker2/build.mjs): a player's machine is shelves, up to MAKE.parts parts, and maybe a golden bolt. A friend gets
  // it with the parts back in the box. The link holds positions and part kinds only, no words: "1_ball_bowl_bolt_shelves_parts", whole numbers in
  // tens of pixels with dots between them and dashes between things. Which way each part faced is in it too, so a link can prove its machine works.
  const MAKE = {parts: 5, shelves: 8, gap: 96, kinds: ["ramp", "curve", "bumper", "spring", "trampoline", "fan", "conveyor"]}, SITS = ["left", "right", "behind"];
  // A player's machine {start, goal, pooch, segs, bolt, parts: [{type, flip, x, y}]} as a level.
  const makeLevel = m => { const hand = {}; for (const p of m.parts) hand[p.type] = (hand[p.type] || 0) + 1; return {id: "made", name: "A friend's machine", tip: "A friend built this one. Can you put the parts back?", room: 1, start: m.start, goal: m.goal, pooch: m.pooch, ...(m.bolt ? {bolt: m.bolt} : {}), segs: m.segs, slots: m.parts.map(p => [p.x, p.y]), hand, answer: m.parts.map(({type, flip}) => ({type, flip: !!flip}))}; };
  const packMachine = m => { const t = v => Math.round(v / 10); return ["1", [t(m.start.x), t(m.start.y), (Math.sign(m.start.vx) + 1)].join("."), [t(m.goal.x), t(m.goal.y), SITS.indexOf(m.pooch)].join("."), m.bolt ? t(m.bolt.x) + "." + t(m.bolt.y) : "", m.segs.map(s => s.map(t).join(".")).join("-"), m.parts.map(p => [MAKE.kinds.indexOf(p.type), t(p.x), t(p.y), p.flip ? 1 : 0].join(".")).join("-")].join("_"); };
  // Reads a link's machine, or null when anything in it is not a machine the builder could have made.
  function readMachine(code, any = false) { // any: a machine still being built, with no parts yet, is fine
    if (typeof code !== "string" || code.length > 400 || !/^1(_[\d.-]*){5}$/.test(code)) return null; const [, a, b, c, d, e] = code.split("_");
    const nums = (s, n) => { const v = s.split("."); return v.length === n && v.every(q => /^\d{1,2}$/.test(q)) ? v.map(Number) : null; }, list = (s, n) => s ? s.split("-").map(q => nums(q, n)) : [], inside = (x, y) => x >= 2 && x <= 58 && y >= 9 && y <= 83;
    const st = nums(a, 3), go = nums(b, 3), bo = c ? nums(c, 2) : [], segs = list(d, 4), parts = list(e, 4);
    if (!st || !go || !bo || segs.some(s => !s) || parts.some(p => !p) || (!parts.length && !any) || parts.length > MAKE.parts || segs.length > MAKE.shelves || st[2] > 2 || go[2] > 2) return null;
    if (![st, go, ...(c ? [bo] : [])].every(p => inside(p[0], p[1])) || segs.some(s => !inside(s[0], s[1]) || !inside(s[2], s[3]) || Math.hypot(s[0] - s[2], s[1] - s[3]) < 4) || parts.some(p => !MAKE.kinds[p[0]] || p[3] > 1 || !inside(p[1], p[2]))) return null;
    if (parts.some((p, i) => parts.some((q, j) => j < i && Math.hypot(p[1] - q[1], p[2] - q[2]) * 10 < MAKE.gap))) return null;
    return {start: {x: st[0] * 10, y: st[1] * 10, vx: (st[2] - 1) * 90}, goal: {x: go[0] * 10, y: go[1] * 10}, pooch: SITS[go[2]], bolt: c ? {x: bo[0] * 10, y: bo[1] * 10} : null, segs: segs.map(s => s.map(v => v * 10)), parts: parts.map(([k, x, y, f]) => ({type: MAKE.kinds[k], x: x * 10, y: y * 10, flip: !!f}))};
  }
  // Is this machine ready to share? "" when it is, else what is missing: "parts", "easy" (it works with no parts), "fails" or "bolt" (never picked up).
  function madeProblem(m) { if (!m.parts.length) return "parts"; const L = makeLevel(m), r = run(L, L.answer); return !r.win ? "fails" : L.bolt && !r.bolt ? "bolt" : run(L, L.slots.map(() => null)).win ? "easy" : ""; }
  const api = {MAKE, makeLevel, packMachine, readMachine, madeProblem, W, H, R, SLOT, DT, PARTS, ORDER, KD, KS, TS, DH, FA, FAN, BUP, BR, BT, LK, LD, GR, GS, GK, BELT, BASE, FOOT, rot, arc, partShape, seesawSeg, seesawSegs, dominoSeg, build, machine, run, stars, placements, solve, TRIES, DAILY_POOLS, daily};
  if (typeof module === "object" && module.exports) module.exports = api; else root.TinkerRules = api;
})(typeof window !== "undefined" ? window : globalThis);
