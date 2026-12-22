/* global document, Image -- used inside the browser page */
// The Starry parade art (home story chapter 6), made from Gary's painted float (batch 19) and the spring town (garden.mjs):
// the float's eight build steps fitted for the map, each house hung with the float's own stars and bulbs, with its striped
// lamps at the steps, and the four backdrops at sunset and under a sky full of stars.
//   node tools/town-art/parade.mjs <folder>     <folder> holds float-1.webp to float-8.webp (art branch, toon-festival/)
//                                               writes public/images/town/parade/
import {createRequire} from "node:module";
import {STEPS, SWAG} from "./ledges.mjs";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
const require = createRequire(import.meta.url), {chromium} = require("playwright");
const TOWN = new URL("../../public/images/town/", import.meta.url).pathname, OUT = TOWN + "parade/", ART = process.argv[2]; if (!ART) throw Error("Give the folder with float-1.webp to float-8.webp");
const file = f => "data:image/webp;base64," + readFileSync(f).toString("base64"), GAMES = ["starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"], VIEWS = ["tall-day", "tall-night", "wide-day", "wide-night"];
const shots = Object.fromEntries([...VIEWS.map(n => [n, file(TOWN + "spring/backdrop-" + n + ".webp")]), ...GAMES.map(g => [g, file(TOWN + g + "-on.webp")]), ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => ["float-" + n, file(ART + "/float-" + n + ".webp")])]);
const browser = await chromium.launch(), page = await browser.newPage();
const pics = await page.evaluate(async ([shots, GAMES, VIEWS, STEPS, SWAG]) => {
  let seed = 6; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }), im = {}; for (const [n, s] of Object.entries(shots)) im[n] = await load(s);
  const out = {}, save = (n, c, q = .84) => { out[n] = c.toDataURL("image/webp", q); };
  for (let n = 1; n <= 8; n++) { const c = canvas(640, 640), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im["float-" + n], 0, 0, 640, 640); save("float-" + n, c, .86); }
  // Pieces cut from the painting: the star, a bulb (its other colours are hue turns) and a striped lamp.
  const cut = (n, x0, y0, w, h, round, filter) => { const c = canvas(w, h), x = c.getContext("2d"); if (round) { x.beginPath(); x.arc(w / 2, h / 2, round, 0, 7); x.clip(); } if (filter) x.filter = filter; x.drawImage(im[n], -x0, -y0); return c; };
  const star = cut("float-8", 488, 14, 232, 192), lamp = cut("float-5", 88, 232, 146, 352), bulbs = ["none", "hue-rotate(45deg) brightness(1.35)", "hue-rotate(205deg) brightness(1.1)", "hue-rotate(115deg) brightness(1.15)", "hue-rotate(-50deg) brightness(1.15)"].map(f => cut("float-6", 214, 346, 60, 60, 28, f));
  lamp.getContext("2d").clearRect(0, 218, 40, 200); lamp.getContext("2d").clearRect(104, 218, 60, 200); // only the pole below the lantern, not the wagon behind it
  const glow = (c, x, y, r, a, col = "255,214,110") => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // ---- Each house dressed for the parade: a cord of bulbs with a star at every other dip, and a lamp each side of the steps. ----
  for (const id of GAMES) {
    const c = canvas(1024, 1536), x = c.getContext("2d", {willReadFrequently: true}); x.imageSmoothingQuality = "high"; x.drawImage(im[id], 0, 0, 1024, 1536); const a = x.getImageData(0, 0, 1024, 1536).data; x.clearRect(0, 0, 1024, 1536);
    const foot = q => { for (let y = 1535; y > 900; y--) if (a[(y * 1024 + Math.round(q)) * 4 + 3] > 200) return y; return 0; };
    let k = id.length; for (const line of SWAG[id]) {
      const pts = []; for (let i = 0; i < line.length - 1; i++) { const [p1, p2] = [line[i], line[i + 1]], n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 46)); for (let j = 0; j < n; j++) { const t = j / n; pts.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t + Math.sin(t * Math.PI) * 16]); } } pts.push(line[line.length - 1]);
      x.lineJoin = "round"; for (const [w, col] of [[9, "#4a2413"], [5, "#f2d9a8"]]) { x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.lineWidth = w; x.strokeStyle = col; x.stroke(); }
      pts.forEach(([px, py], i) => { if (i % 3 === 1) return; glow(x, px, py + 18, 44, .4); x.drawImage(bulbs[k++ % 5], px - 21, py - 3, 42, 42); });
      pts.forEach(([px, py], i) => { if (i % 3 !== 1) return; glow(x, px, py + 14, 92, .6); x.drawImage(star, px - 52, py - 30, 104, 86); });
    }
    for (const q of [STEPS[id][0] - 34, STEPS[id][1] + 38]) { const y = foot(q) + 8, s = x.createRadialGradient(q, y, 0, q, y, 60); s.addColorStop(0, "#28143c80"); s.addColorStop(1, "#28143c00"); x.save(); x.translate(0, y * .7); x.scale(1, .3); x.fillStyle = s; x.fillRect(q - 60, y - 60, 120, 120); x.restore(); glow(x, q, y - 262, 120, .5); x.drawImage(lamp, q - 66, y - 318, 132, 318); }
    save(id, c, .82);
  }
  // ---- The backdrops: by day the sun is setting, by night the Milky Way is out. ----
  const st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), SKY = [[0, [44, 30, 112]], [.32, [112, 56, 168]], [.62, [226, 92, 150]], [.85, [255, 150, 110]], [1, [255, 206, 128]]], sky = t => { let i = 1; while (i < SKY.length - 1 && t > SKY[i][0]) i++; const [a, p] = SKY[i - 1], [b, q] = SKY[i]; return mix(p, q, Math.min(1, Math.max(0, (t - a) / (b - a)))); };
  const lattice = {}, cell = (i, j) => lattice[i * 999 + j] ??= rnd(), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = st(0, 1, x - i), v = st(0, 1, y - j); return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v; };
  for (const name of VIEWS) {
    const [shape, time] = name.split("-"), w = im[name].naturalWidth, h = im[name].naturalHeight, c = canvas(w, h), x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(im[name], 0, 0); const d = x.getImageData(0, 0, w, h), a = d.data, H = h * (shape === "tall" ? .335 : .39), clear = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
      const i = (y * w + q) * 4, r = a[i], g = a[i + 1], b = a[i + 2], up = 1 - st(H * .94, H * 1.06, y);
      if (time === "day") {
        const blue = up * st(40, 95, b - r) * st(4, 30, b - g) * (1 - st(105, 165, r)), cloud = up * (1 - blue) * st(105, 170, r) * st(-14, 6, b - r), l = (r * .3 + g * .59 + b * .11) / 255, s = sky(y / H);
        const ground = [Math.min(255, r * .98 + 12), g * .78 + 6, b * .82 + 26], cl = mix([190, 110, 176], [255, 226, 206], st(.62, .98, l)); let p = mix(ground, cl, cloud); p = mix(p, s, blue); for (let k = 0; k < 3; k++) a[i + k] = p[k]; clear[y * w + q] = blue * 255;
      } else {
        const dark = up * st(30, 62, b - r) * (1 - st(95, 150, g)) * st(8, 40, b - g); clear[y * w + q] = dark * 255;
        const band = Math.exp(-(((y / H - .38 - (q / w - .5) * -.62 - (noise(q / w * 6, 3) - .5) * .16) / .2) ** 2)), n = noise(q / w * 14, y / w * 14) * .6 + noise(q / w * 38, y / w * 38) * .4, k = dark * band * (.35 + .9 * n); a[i] = Math.min(255, r + 118 * k * (.6 + .8 * noise(q / w * 5 + 40, y / w * 5))); a[i + 1] = Math.min(255, g + 66 * k); a[i + 2] = Math.min(255, b + 120 * k);
      }
    }
    x.putImageData(d, 0, 0); seed = 91;
    for (let i = 0; i < (shape === "tall" ? 260 : 460) * (time === "day" ? .4 : 1); i++) { const q = rnd() * w, y = rnd() ** (time === "day" ? 1.8 : 1.1) * H * (time === "day" ? .62 : .95), s = rnd(), big = s > .93; if (clear[Math.round(y) * w + Math.round(q)] < 170) continue; const r = big ? 9 + rnd() * 9 : 1 + s * 1.8; x.globalAlpha = time === "day" ? .85 * (1 - y / H) : 1; glow(x, q, y, r * (big ? 1.3 : 3), big ? .5 : .55, "255,240,214"); x.fillStyle = "#fffaf0"; x.beginPath(); if (big) { x.moveTo(q, y - r); x.quadraticCurveTo(q, y, q + r, y); x.quadraticCurveTo(q, y, q, y + r); x.quadraticCurveTo(q, y, q - r, y); x.quadraticCurveTo(q, y, q, y - r); } else x.arc(q, y, r, 0, 7); x.fill(); }
    x.globalAlpha = 1; save("backdrop-" + name, c, .82);
  }
  return out;
}, [shots, GAMES, VIEWS, STEPS, SWAG]);
mkdirSync(OUT, {recursive: true}); for (const [n, d] of Object.entries(pics)) writeFileSync(OUT + n + ".webp", Buffer.from(d.split(",")[1], "base64"));
await browser.close();
