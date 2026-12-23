// Kettle Peak on the map (home story chapters 15 on, design/mountain-story.md): what moves in the third town. Fetched by public/town.js only
// when the story is there. The view and the houses are painted; the falling snow, the sparkle on it, the chimney smoke and the cable cars' ride are drawn here.
//   under(c, s)   under the trail: sparkling snow (chapter 15's prize), then the cable car station, a painted step a stop (chapter 16)
//   over(c, s)    over the houses: a flurry when one is dug out, chimney smoke, the cable cars (chapter 16's prize) and the snowfall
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
const STATION = {wide: [537, 392, 164], tall: [278, 604, 168]}, WHEEL = [.5, .2], TOP = {wide: [741, 170], tall: [168, 125]};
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
export function under(c, s) { sparkle(c, s); station(c, s); }
export function over(c, s) { if (s.t && finished(s, 15)) for (const id of ["paws", "match", "tinker", "flow", "rescue"]) s.smoke(id, s.night); cars(c, s); flurry(c, s); s.snow(); }
