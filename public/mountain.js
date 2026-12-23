// Kettle Peak on the map (home story chapters 15 on, design/mountain-story.md): what moves in the third town. Fetched by public/town.js only
// when the story is there. The view and the houses are painted; the falling snow, the sparkle on it, the chimney smoke and the cable cars' ride are drawn here.
//   under(c, s)   under the trail: sparkling snow (chapter 15's prize), the frozen pond with its ice sculptures (17) and Ember under the quilt
//                 (18), the cable car station, a painted step a stop (16), then the nearer houses in front of them again
//   over(c, s)    over the houses: a flurry when one is dug out, chimney smoke, the cable cars (chapter 16's prize), Ember on the wing (18's) and the snowfall
// s: as in harbor.js, with smoke(id, night) and snow() from town.js.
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
const STATION = {wide: [650, 352, 148], tall: [278, 604, 168]}, WHEEL = [.5, .2], TOP = {wide: [741, 170], tall: [168, 125]};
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
export function under(c, s) { c.imageSmoothingQuality = "high"; sparkle(c, s); pond(c, s); station(c, s); if (s.cover && s.ch.n > 15) c.drawImage(s.cover, -s.box.ox, -s.box.oy, s.box.VW, s.box.VH); }
export function over(c, s) { if (s.t && finished(s, 15)) for (const id of ["paws", "match", "tinker", "flow", "rescue"]) s.smoke(id, s.night); cars(c, s); flying(c, s); flurry(c, s); s.snow(); }
