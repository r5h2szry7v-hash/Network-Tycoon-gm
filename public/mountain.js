// Kettle Peak on the map (home story chapters 15 on, design/mountain-story.md): what moves in the third town. Fetched by public/town.js only
// when the story is there. The view and the houses are painted; the falling snow, the sparkle on it, the chimney smoke and the cable cars' ride are drawn here.
//   under(c, s)   under the trail: sparkling snow (chapter 15's prize), the frozen pond with its ice sculptures (17) and Ember under the quilt
//                 (18), the beacon on the summit (20), the sled race (19's prize), the great tree (21), the cable car station, a painted step a stop
//                 (16), then the nearer houses in front of them again
//   over(c, s)    over the houses: a flurry when one is dug out, chimney smoke, the sleds parked at their doors (19), the cable cars (16's prize), the
//                 summit's beam and the lighthouse answering it (20's), the golden line (21's), Ember on the wing (18's) and the snowfall
// s: as in harbor.js, with smoke(id, night) and snow() from town.js.
import {goldenLine} from "./golden-line.js";
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, clamp = v => Math.max(0, Math.min(1, v));
const finished = (s, n) => s.won >= n || s.ch.n === n && s.done.length >= s.ch.stops.length;
const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,248,214,${a})`); g.addColorStop(.25, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
// Pictures shaded for the night once, in blue with their lamps still warm.
const SPRITES = {};
function pic(s, name) {
  const im = s.image(name); if (!im || !s.night) return im; if (SPRITES[name]) return SPRITES[name];
  const v = document.createElement("canvas"); v.width = im.naturalWidth; v.height = im.naturalHeight; const x = v.getContext("2d"); x.filter = "brightness(.78) saturate(1.05)"; x.drawImage(im, 0, 0); x.filter = "none"; x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(38,52,150,.18)"; x.fillRect(0, 0, v.width, v.height);
  return (SPRITES[name] = v);
}
// Where the station stands ([x, ground y, width]), the middle of its wheel in the picture, and where the rope goes: up to the flat-topped peak.
const STATION = {wide: [650, 352, 148], tall: [252, 604, 168]}, WHEEL = [.5, .2], TOP = {wide: [741, 170], tall: [168, 125]};
const spotOf = s => { const [x, y, w] = STATION[s.tall ? "tall" : "wide"], h = w * 488 / 392; return {x, y, w, h, hub: [x + (WHEEL[0] - .5) * w, y - h * (1 - WHEEL[1])], top: TOP[s.tall ? "tall" : "wide"]}; };

// Glints on the snow: small crossed sparks that come and go all over the ground.
function sparkle(c, s) {
  if (!finished(s, 15) || !s.t) return; c.save(); c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) { const ph = s.t * (.35 + hash(i) * .4) + hash(i * 3), n = Math.floor(ph), a = Math.sin((ph - n) * Math.PI) ** 3, x = -s.box.ox + hash(i * 11 + n * 7) * s.box.VW, y = s.L.horizon + 34 + hash(i * 5 + n * 3) * (s.box.VH - s.box.oy - s.L.horizon - 40), r = (3.5 + hash(i * 2) * 5.5) * s.k * a; if (r < .4) continue;
    const col = s.night ? "190,215,255" : ["255,255,255", "255,236,170", "190,232,255"][i % 3], g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a * .9})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = 1.1 * s.k; c.beginPath(); c.moveTo(x - r * 1.5, y); c.lineTo(x + r * 1.5, y); c.moveTo(x, y - r * 1.5); c.lineTo(x, y + r * 1.5); c.stroke(); }
  c.restore();
}
// The station: a painted step a stop. A new part drops onto the last with a small bounce.
const built = {n: -1, t0: 0};
function station(c, s) {
  if (s.ch.n < 16) return; const n = finished(s, 16) ? 8 : s.done.length; if (n !== built.n) { built.t0 = built.n >= 0 && n > built.n && s.t ? s.now : 0; built.n = n; } if (!n) return;
  const {x, y, w, h} = spotOf(s), q = built.t0 ? clamp((s.now - built.t0) / 620) : 1, im = pic(s, "station/" + n), was = q < 1 && n > 1 ? pic(s, "station/" + (n - 1)) : null;
  c.save(); c.translate(x, y - h * .06); c.scale(1, .2); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .6); g.addColorStop(0, s.night ? "rgba(6,12,52,.6)" : "rgba(40,60,130,.42)"); g.addColorStop(1, "rgba(40,60,130,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  if (was) c.drawImage(was, x - w / 2, y - h, w, h);
  if (im) { const e = 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2; c.save(); c.globalAlpha = clamp(q * 2); c.drawImage(im, x - w / 2, y - h - (1 - e) * h * .16, w, h); c.restore(); }
  if (s.night && n > 5) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y - h * .42, w * .5, "255,190,96", .34 + .05 * Math.sin(s.t * 2)); c.restore(); }
}
// The ride: two ropes sag from the wheel up to the peak, one car going up and others coming down, smaller the further they are.
function cars(c, s) {
  if (!finished(s, 16)) return; const {hub: [x0, y0], w, top: [x1, y1]} = spotOf(s), im = pic(s, "cable-car"), sag = 26 * s.k;
  const at = (u, side) => { const e = 1 - (1 - u) ** 1.7, far = 1 - e * .8; return [x0 + (x1 - x0) * e + side * w * .16 * far, y0 + (y1 - y0) * e + Math.sin(e * Math.PI) * sag, far]; };
  c.save(); c.lineCap = "round";
  for (const side of [-1, 1]) for (const [col, lw] of [[s.night ? "#0b1236cc" : "#2b3558b0", 2.2], [s.night ? "#9fb4ee" : "#eef4ff", .8]]) { c.strokeStyle = col; c.lineWidth = lw * s.k; c.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = at(i / 24, side); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  if (im) { const all = [0, 1, 2, 3].map(i => { const side = i % 2 ? 1 : -1, p = ((s.t || 6) / 26 + i / 4 + (i % 2) * .13) % 1; return [side < 0 ? p : 1 - p, side, i, Math.min(1, p * 14, (1 - p) * 14)]; }).sort((a, b) => b[0] - a[0]);
    for (const [u, side, i, a] of all) { const [x, y, far] = at(u, side), cw = w * .31 * far, ch = cw * im.height / im.width, sway = s.t ? Math.sin(s.t * 1.5 + i * 2) * .05 : 0; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(sway); c.drawImage(im, -cw / 2, -ch * .03, cw, ch); if (s.night) { c.globalCompositeOperation = "lighter"; glow(c, 0, ch * .6, cw * 1.5, "255,196,96", .75); } c.restore(); } }
  c.restore();
}
// A house dug out of the snow: it bursts off in a flurry of powder.
const dug = {}; let looked = 0;
function flurry(c, s) {
  if (s.ch.n !== 15) return;
  for (const [id, x, y, w, h] of s.spots) { if (!s.done.includes(id)) { delete dug[id]; continue; } dug[id] ??= looked && s.t ? s.now : -1e9; const age = (s.now - dug[id]) / 1000; if (age > 1.9) continue;
    for (let i = 0; i < 34; i++) { const an = hash(i * 7) * Math.PI * 2, v = .35 + hash(i * 3) * .9, u = age * (.8 + hash(i) * .5), px = x + Math.cos(an) * w * (.3 + v * u * .8), py = y + Math.sin(an) * h * .38 - h * v * u * .7 + h * 1.1 * u * u, r = (5 + hash(i * 5) * 13) * s.k * (1 + age * .7), a = clamp(1.5 - age * .85) * .9; const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.5, `rgba(${s.night ? "190,208,250" : "236,245,255"},${a * .7})`); g.addColorStop(1, "rgba(225,238,255,0)"); c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2); } }
  looked = 1;
}
// The frozen pond: [x, y, width, height] of the painted ice (on the tall map it lies over the painted pond), and where the eight sculptures stand
// round it, in the order they arrive: [x, ground y]. Those behind the middle of the pond are drawn before it.
const POND = {
  wide: {at: [440, 396, 256, 100], tall: 60, ice: [[396, 349], [458, 342], [522, 352], [292, 384], [586, 398], [284, 432], [318, 462], [566, 458]]},
  tall: {at: [301, 361, 226, 124], tall: 64, ice: [[178, 330], [240, 304], [366, 304], [430, 330], [158, 378], [448, 380], [186, 430], [418, 432]]}
};
const pops = {}; let seen = 0; // when each new piece arrived, for a small springy landing
const pop = (key, s) => { pops[key] ??= seen && s.t ? s.now : -1e9; const u = clamp((s.now - pops[key]) / 700); return !s.t || u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; };
function stand(c, s, name, x, y, h, q) {
  const im = pic(s, name); if (!im || q <= 0) return; const w = h * im.width / im.height; c.save(); c.translate(x, y); c.save(); c.scale(1, .18); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .62); g.addColorStop(0, "rgba(30,50,120,.4)"); g.addColorStop(1, "rgba(30,50,120,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  c.scale(1 + (1 - q) * .3, q); c.drawImage(im, -w / 2, -h, w, h); c.restore();
}
// The neighbors on their skates (chapter 17's prize): round and round, near side to the right, far side to the left, each over a faint reflection.
const SKATERS = [["ermine", .82], ["red-panda", .98], ["yak", 1.05], ["moose", 1.18]];
const skaters = (c, s, [px, py, pw, ph], size) => finished(s, 17) ? SKATERS.map(([n, k], i) => {
  const a = (s.t || 4) * .34 + i * Math.PI / 2 + Math.sin((s.t || 0) * .5 + i) * .16, x = px + Math.cos(a) * pw * .37, y = py + 2 - Math.sin(a) * ph * .28, right = Math.sin(a) < 0, far = 1 + .16 * -Math.sin(a);
  return [y, () => { const im = pic(s, "skate/" + n); if (!im) return; const h = size * k * far, w = h * im.width / im.height, turn = Math.min(1, Math.abs(Math.sin(a)) * 3 + .25); c.save(); c.translate(x, y); c.scale((right ? 1 : -1) * turn, 1); c.save(); c.globalAlpha = .2; c.scale(1, -.4); c.drawImage(im, -w / 2, -h, w, h); c.restore(); c.rotate(.05 + (s.t ? Math.sin(s.t * 2.4 + i) * .05 : 0)); c.drawImage(im, -w / 2, -h, w, h); c.restore(); }];
}) : [];
// Somebody is snoring: soft letters that rise and fade.
function snore(c, s, x, y, z, a) {
  if (!s.t) return; c.save(); c.font = `400 ${z}px 'Lilita One', system-ui, sans-serif`; c.textAlign = "center"; c.lineJoin = "round";
  for (let i = 0; i < 3; i++) { const ph = (s.t / 4.2 + i / 3) % 1; c.save(); c.globalAlpha = a * Math.sin(ph * Math.PI); c.translate(x + Math.sin(ph * 5 + i) * z * .4 + ph * z * 1.1, y - ph * z * 3.2); c.rotate(-.2 + ph * .35); c.scale(.55 + ph * .65, .55 + ph * .65); c.strokeStyle = "#24407ecc"; c.lineWidth = z * .2; c.strokeText("z", 0, 0); c.fillStyle = "#fff"; c.fillText("z", 0, 0); c.restore(); }
  c.restore();
}
function pond(c, s) {
  if (s.ch.n < 17) return; const p = POND[s.tall ? "tall" : "wide"], [x, y, w, h] = p.at, im = pic(s, "pond-ice"), n = finished(s, 17) ? 8 : s.done.length, asleep = s.ch.n === 18 && !finished(s, 18);
  const ice = p.ice.slice(0, n).map(([ix, iy], i) => [iy, () => { const g = s.ch.n > 17 || s.won >= 17 ? ORDER[i] : s.done[i]; stand(c, s, "ice/" + g, ix, iy, p.tall, pop("ice" + i, s)); if (s.night) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, ix, iy - p.tall * .55, p.tall * .75, "90,215,255", .42 + .1 * Math.sin(s.t * 1.3 + i)); c.restore(); } }]).sort((a, b) => a[0] - b[0]);
  for (const [iy, draw] of ice) if (iy < y) draw();
  if (im) c.drawImage(im, x - w / 2, y - h / 2, w, h);
  if (s.ch.n === 17 && !finished(s, 17)) { const a = Math.min(.55, .12 + s.done.length * .055) * (.65 + .35 * Math.sin(s.t * 1.5)); c.save(); c.translate(x, y); c.scale(1, h / w); c.globalCompositeOperation = "lighter"; glow(c, 0, 0, w * .36, "255,120,90", a); c.restore(); } // something warm under the ice, breathing
  const on = asleep ? [] : skaters(c, s, p.at, p.tall * 1.02); // nobody skates while Ember sleeps in the middle
  if (asleep) on.push([y + 3, () => ember(c, s, x, y + h * .2, w * (s.tall ? .66 : .56))]);
  on.sort((a, b) => a[0] - b[0]).forEach(o => o[1]());
  if (s.ch.n === 17 && s.done.length > 2) snore(c, s, x, y - h * .1, 17 * Math.max(1, s.k), .8);
  for (const [iy, draw] of ice) if (iy >= y) draw();
  seen = 1;
}
const ORDER = ["starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"];
// Ember asleep on the ice, breathing slowly. A new square lands on the quilt with each stop.
function ember(c, s, x, y, w) {
  const n = s.done.length, q = pop("quilt" + n, s), im = pic(s, "ember/quilt-" + n), was = n && q < 1 ? pic(s, "ember/quilt-" + (n - 1)) : null; if (!im) return; const h = w * im.height / im.width, br = s.t ? Math.sin(s.t * 1.5) * .018 : 0;
  c.save(); c.translate(x, y); c.save(); c.scale(1, .2); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .6); g.addColorStop(0, "rgba(24,40,110,.55)"); g.addColorStop(1, "rgba(24,40,110,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); c.scale(1 - br * .4, 1 + br);
  if (was) c.drawImage(was, -w / 2, -h, w, h); c.globalAlpha = clamp(q * 2); c.drawImage(im, -w / 2, -h - (1 - q) * h * .3, w, h); c.restore(); snore(c, s, x - w * .1, y - h * .8, 16 * Math.max(1, s.k), .95);
}
// Ember awake: big lazy loops across the sky, wings beating, with a puff of golden sparks now and then.
function flying(c, s) {
  if (!finished(s, 18)) return; const L = s.L, t = s.t || 3, u = t * .21, R = L.W * .4, X = v => L.W / 2 + Math.cos(v) * R, Y = v => L.horizon * (s.tall ? .3 : .42) + Math.sin(v * 2) * L.horizon * (s.tall ? .24 : .26), x = X(u), y = Y(u), dx = X(u + .02) - x, dy = Y(u + .02) - y, w = (s.tall ? 104 : 118) * (1 + .12 * Math.sin(u)), right = dx > 0, near = Math.min(1, Math.abs(dx) / (R * .02) * 2.2 + .2);
  const im = pic(s, "ember/fly-" + (s.t && Math.sin(s.t * 9) < 0 ? 2 : 1)); if (!im) { pic(s, "ember/fly-2"); return; } pic(s, "ember/fly-2"); const h = w * im.height / im.width;
  if (s.t) { c.save(); c.globalCompositeOperation = "lighter"; for (let i = 1; i < 12; i++) { const v = u - i * .035, a = (1 - i / 12) * .6; glow(c, X(v) + (hash(i + Math.floor(s.t * 5)) - .5) * 10, Y(v) + (hash(i * 3) - .5) * 12, 5 * s.k * (1.3 - i / 12), "255,170,70", a); } c.restore(); }
  c.save(); c.translate(x, y + (s.t ? Math.sin(s.t * 9) * 2.5 : 0)); c.scale((right ? 1 : -1) * near, 1); c.rotate(Math.atan2(dy, Math.abs(dx)) * .45); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
  const puff = (t / 7) % 1; if (s.t && puff < .16) { const a = 1 - puff / .16; c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 9; i++) glow(c, x + (right ? 1 : -1) * (w * .42 + (puff * 420 + i * 5) * hash(i + 2)), y - h * .06 + (hash(i * 5) - .5) * puff * 190, (5 + hash(i) * 9) * s.k, "255,140,50", a); c.restore(); }
}
// Chapter 19: each stop parks that neighbor's sled at the door, freshly waxed. When all eight are ready they race for good: down from the summit,
// small and far away, then round the back of the village and past the pond at full tilt, throwing up snow. RUN: the far slope's bends, and the near lane's height.
const RUN = {wide: {far: [[768, 172], [742, 204], [772, 240], [706, 266], [600, 280], [462, 293]], lane: 338, w: 86, park: 74}, tall: {far: [[176, 130], [200, 150], [162, 172], [208, 196], [150, 212]], lane: 298, w: 74, park: 62}};
const curve = (pts, u) => { const n = pts.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, P = j => pts[Math.max(0, Math.min(n, j))], q = k => .5 * (2 * P(i)[k] + (P(i + 1)[k] - P(i - 1)[k]) * t + (2 * P(i - 1)[k] - 5 * P(i)[k] + 4 * P(i + 1)[k] - P(i + 2)[k]) * t * t + (3 * P(i)[k] - P(i - 1)[k] - 3 * P(i + 1)[k] + P(i + 2)[k]) * t ** 3); return [q(0), q(1)]; };
function sled(c, s, g, x, y, w, right, tilt = 0) { const im = pic(s, "sled/" + g); if (!im) return; const h = w * im.height / im.width; c.save(); c.translate(x, y); c.scale(right ? 1 : -1, 1); c.rotate(tilt); c.drawImage(im, -w / 2, -h, w, h); c.restore(); }
function powder(c, s, x, y, r, dir, seed) { for (let i = 0; i < 7; i++) { const ph = (s.t * 2.1 + hash(seed + i * 3)) % 1, a = (1 - ph) * .85, px = x - dir * (r * .5 + ph * r * 2.1), py = y - Math.sin(ph * 2.6) * r * (.35 + hash(i + seed) * .6), q = r * (.2 + ph * .42), g = c.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, `rgba(${s.night ? "170,195,250" : "214,232,255"},0)`); c.fillStyle = g; c.fillRect(px - q, py - q, q * 2, q * 2); } }
function race(c, s) {
  if (!finished(s, 19)) return; const R = RUN[s.tall ? "tall" : "wide"], now = s.t || 17.6, lap = 26, far = [], near = [];
  for (const [i, g] of ORDER.entries()) {
    const p = (now / lap + 1 - i * .021 - .012 * Math.sin(now * .23 + i * 2.4)) % 1; // the order changes as they go
    if (p < .4) { const u = (p / .4) ** 1.25, [x, y] = curve(R.far, u), [x2, y2] = curve(R.far, u + .02), k = .2 + .26 * u; far.push([y, () => { c.save(); c.globalAlpha = Math.min(1, u * 14, (1 - u) * 10); if (s.t) powder(c, s, x, y, R.w * k * .34, Math.sign(x2 - x) || 1, i * 9); sled(c, s, g, x, y, R.w * k, x2 >= x, Math.max(-.4, Math.min(.5, Math.atan2(y2 - y, Math.abs(x2 - x) + .01) * .5))); c.restore(); }]); }
    else if (p > .5 && p < .86) { const u = (p - .5) / .36, x = -s.box.ox - 90 + u * (s.box.VW + 180), hop = s.t ? Math.abs(Math.sin(s.t * 7 + i * 1.7)) * 3.5 : 0, y = R.lane + (i % 3 - 1) * 7; near.push([y, () => { if (s.t) powder(c, s, x - R.w * .1, y, R.w * .34, 1, i * 9); sled(c, s, g, x, y - hop, R.w, true, s.t ? Math.sin(s.t * 7 + i) * .035 : 0); }]); }
  }
  c.save(); for (const list of [far, near]) list.sort((a, b) => a[0] - b[0]).forEach(o => o[1]()); c.restore();
}
function parked(c, s) {
  if (s.ch.n !== 19 || finished(s, 19)) return; const R = RUN[s.tall ? "tall" : "wide"];
  for (const [id, x, y, w, h] of s.spots) if (s.done.includes(id)) { const q = pop("sled" + id, s), foot = y + h * .46 + 7; c.save(); c.translate(Math.min(x + w * .42, s.L.W - R.park * .5), foot); c.save(); c.scale(1, .16); const g = c.createRadialGradient(0, 0, 0, 0, 0, R.park * .62); g.addColorStop(0, "rgba(24,40,110,.45)"); g.addColorStop(1, "rgba(24,40,110,0)"); c.fillStyle = g; c.fillRect(-R.park, -R.park, R.park * 2, R.park * 2); c.restore(); c.translate(-(1 - q) * 60, 0); c.globalAlpha = clamp(q * 3); sled(c, s, id, 0, 0, R.park, true); c.restore(); }
}
// Chapter 20: the beacon on the summit, a part a stop: [x, ground y, height]. SEA: the notch between the peaks where the bay shows, far below.
const SUMMIT = {wide: [750, 180, 104], tall: [170, 137, 88]}, SEA = {wide: [494, 266], tall: [409, 190]}, FIRE = .475;
const fireAt = s => { const [x, y, h] = SUMMIT[s.tall ? "tall" : "wide"]; return [x, y - h * FIRE]; };
function beacon(c, s) {
  if (s.ch.n < 20) return; const n = finished(s, 20) ? 8 : s.done.length; if (!n) return; const [x, y, h] = SUMMIT[s.tall ? "tall" : "wide"], im = pic(s, "beacon/" + n), q = pop("beacon" + n, s), was = q < 1 && n > 1 ? pic(s, "beacon/" + (n - 1)) : null; if (!im) return; const w = h * im.width / im.height;
  if (was) c.drawImage(was, x - w / 2, y - h, w, h); c.save(); c.globalAlpha = clamp(q * 2); c.drawImage(im, x - w / 2, y - h - (1 - q) * h * .2, w, h); c.restore(); if (!finished(s, 20)) return;
  // The fire in its bowl: tongues of flame that lick up and lean about, brightest at the root.
  const [fx, fy] = fireAt(s), t = s.t || 1; c.save(); c.globalCompositeOperation = "lighter"; glow(c, fx, fy - h * .04, h * (s.night ? .95 : .6), "255,176,70", (s.night ? .8 : .6) * (.92 + .08 * Math.sin(t * 7)));
  c.globalCompositeOperation = "source-over"; for (const [m, tall, col] of [[1, .235, "#ff7a1c"], [.72, .185, "#ffb52e"], [.42, .12, "#fff3b0"]]) for (const j of [-1, 1, 0]) { const fw = h * .075 * m, fh = h * tall * (j ? .68 : 1) * (.88 + .12 * Math.sin(t * (9 + j) + j * 2)), bx = fx + j * h * .042 * m, lean = Math.sin(t * 5.2 + j * 1.9) * h * .022, by = fy + h * .045; c.fillStyle = col; c.beginPath(); c.moveTo(bx - fw * .7, by); c.bezierCurveTo(bx - fw * 1.3, by - fh * .45, bx - fw * .1 + lean, by - fh * .6, bx + lean, by - fh); c.bezierCurveTo(bx + fw * .2 + lean, by - fh * .6, bx + fw * 1.3, by - fh * .4, bx + fw * .7, by); c.closePath(); c.fill(); }
  c.globalCompositeOperation = "lighter"; if (s.t) for (let i = 0; i < 7; i++) { const ph = (t * .7 + hash(i)) % 1; glow(c, fx + Math.sin(ph * 6 + i) * h * .08, fy - h * .1 - ph * h * .75, h * .035 * (1 - ph * .6), "255,150,50", 1 - ph); } c.restore();
}
// The summit's beam sweeps over the village by night. Far below, between the peaks, the harbor's lighthouse turns and blinks back: once, then twice.
function beams(c, s) {
  if (!finished(s, 20)) return; const [x, y] = fireAt(s), [hx, hy] = SEA[s.tall ? "tall" : "wide"], h = SUMMIT[s.tall ? "tall" : "wide"][2]; c.save(); c.globalCompositeOperation = "lighter";
  if (s.night) for (const side of [0, Math.PI]) { const a = (s.t ? s.t * .3 : .6) + side, dx = Math.cos(a), near = Math.sin(a), len = s.box.VW * Math.abs(dx) + h * .3, ex = x + Math.sign(dx) * len, ey = y + near * h * .7, wide = h * (.2 + .3 * Math.abs(dx) + .3 * Math.max(0, near)), al = .3 + .16 * near, g = c.createLinearGradient(x, y, ex, ey); g.addColorStop(0, `rgba(255,232,170,${al})`); g.addColorStop(.35, `rgba(255,214,130,${al * .45})`); g.addColorStop(1, "rgba(255,210,120,0)"); c.fillStyle = g; for (const k of [1, .55]) { c.beginPath(); c.moveTo(x, y - 3); c.lineTo(ex, ey - wide * k); c.lineTo(ex, ey + wide * k); c.lineTo(x, y + 3); c.closePath(); c.fill(); } }
  const u = s.t % 5, on = !s.t || s.line || u < .5 || u > 1.1 && u < 1.4 || u > 1.7 && u < 2; glow(c, hx, hy, (on ? 25 : 9) * (s.tall ? .9 : 1.1), "255,204,96", on ? 1 : .55); if (on) { const g = c.createLinearGradient(hx - 40, 0, hx + 40, 0); g.addColorStop(0, "rgba(255,226,150,0)"); g.addColorStop(.5, "rgba(255,240,190,.9)"); g.addColorStop(1, "rgba(255,226,150,0)"); c.fillStyle = g; c.fillRect(hx - 40, hy - 1.1, 80, 2.2); }
  c.restore(); if (finished(s, 21)) goldenLine(c, [[x, y - h * .1], [hx, hy]], s.t, s.tall ? .8 : 1, {night: s.night, rise: s.tall ? .3 : .22});
}
// Chapter 21: the great tree, something new on it with every stop: [x, ground y, height]. Its bulbs twinkle once they are on.
const TREE = {wide: [586, 572, 214], tall: [382, 612, 196]};
function tree(c, s) {
  if (s.ch.n < 21) return; const n = finished(s, 21) ? 8 : s.done.length, [x, y, h] = TREE[s.tall ? "tall" : "wide"]; if (!n) return; const q = pop("tree" + n, s), im = pic(s, "tree/" + n); if (!im) return; const w = h * im.width / im.height;
  c.save(); c.translate(x, y - h * .02); c.scale(1, .2); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .55); g.addColorStop(0, "rgba(20,24,80,.5)"); g.addColorStop(1, "rgba(20,24,80,0)"); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  if (n > 1 && s.night) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x, y - h * .45, h * .62, "255,190,96", .42); c.restore(); }
  c.save(); c.translate(x, y); c.scale(1 + (1 - q) * .16, 1 - (1 - q) * .1); c.drawImage(im, -w / 2, -h, w, h); c.restore();
  c.save(); c.globalCompositeOperation = "lighter"; if (n > 1) for (let i = 0; i < 22; i++) { const v = .2 + hash(i * 3) * .58, a = s.t ? Math.max(0, Math.sin(s.t * (1.2 + hash(i)) + i * 2.3)) ** 2 : .4; glow(c, x + (hash(i * 7) - .5) * w * .92 * v, y - h * (.99 - v), h * .04, ["255,196,90", "255,120,90", "120,210,255"][i % 3], a * .9); }
  if (n > 7) { const r = h * (.17 + (s.t ? .02 * Math.sin(s.t * 2.6) : 0)); glow(c, x, y - h * .935, r, "255,206,90", .95); } c.restore();
}
export function under(c, s) { c.imageSmoothingQuality = "high"; sparkle(c, s); beacon(c, s); race(c, s); pond(c, s); if (s.tall) tree(c, s); station(c, s); if (s.cover && s.ch.n > 15) c.drawImage(s.cover, -s.box.ox, -s.box.oy, s.box.VW, s.box.VH); }
export function over(c, s) { if (s.t && finished(s, 15)) for (const id of ["paws", "match", "tinker", "flow", "rescue"]) s.smoke(id, s.night); parked(c, s); if (!s.tall) tree(c, s); cars(c, s); beams(c, s); flying(c, s); flurry(c, s); s.snow(); }
