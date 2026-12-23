// The golden line (home story chapter 21's prize): one thread of light from the summit of Kettle Peak to the harbor's lighthouse and on to the home
// town's tower. Every place on the map draws its own stretch of it (public/mountain.js, harbor.js, town.js), and the story's last page draws it whole.
//   goldenLine(c, points, t, k, {rise, grow, night})   c: canvas; points: [[x, y], …] from light to light; t: seconds, 0 for a still picture; k: size;
//                                                      rise: how high each arc bows, as a share of its length; grow: 0 to 1, how far along it has come
const bend = ([x0, y0], [x1, y1], rise) => { const d = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - d * rise * 2; return u => { const v = 1 - u; return [v * v * x0 + 2 * v * u * mx + u * u * x1, v * v * y0 + 2 * v * u * my + u * u * y1]; }; };
const dot = (c, x, y, r, col, a) => { if (r <= 0 || a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,252,228,${a})`); g.addColorStop(.3, `rgba(${col},${a * .55})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const hash = n => { const v = Math.sin(n * 91.7 + 47.3) * 43758.5453; return v - Math.floor(v); };
export function goldenLine(c, points, t, k, {rise = .16, grow = 1, night = true} = {}) {
  const arcs = points.slice(1).map((p, i) => bend(points[i], p, rise)), N = arcs.length, at = u => { const i = Math.min(N - 1, Math.floor(u * N)); return arcs[i](Math.min(1, u * N - i)); }, steps = 40 * N, end = Math.max(0, Math.min(1, grow));
  c.save(); c.lineCap = c.lineJoin = "round"; c.beginPath(); for (let i = 0; i <= steps * end; i++) { const [x, y] = at(i / steps); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  if (!night) { c.strokeStyle = "rgba(176,96,8,.34)"; c.lineWidth = 6 * k; c.stroke(); } // a warm edge, so that it shows on a bright sky
  c.globalCompositeOperation = night ? "lighter" : "source-over"; for (const [w, col] of night ? [[13, "rgba(255,170,50,.10)"], [6.5, "rgba(255,190,70,.24)"], [2.4, "rgba(255,238,170,.85)"]] : [[8, "rgba(255,206,84,.30)"], [3.6, "rgba(255,204,64,.95)"], [1.4, "rgba(255,252,226,1)"]]) { c.strokeStyle = col; c.lineWidth = w * k; c.stroke(); }
  c.globalCompositeOperation = "lighter";
  // Light runs along it both ways, and small sparks hang about the thread.
  if (t) for (let j = 0; j < 2 * N; j++) { const p = (t * .16 / N * 1.6 + j / (2 * N)) % 1, u = j % 2 ? 1 - p : p; for (let i = 0; i < 9; i++) { const q = u + (j % 2 ? 1 : -1) * i * .012 / N; if (q < 0 || q > end) continue; const [x, y] = at(q); dot(c, x, y, (12 - i * 1.1) * k, "255,190,70", (1 - i / 9) * .8); } }
  for (let i = 0; i < 12 * N; i++) { const ph = t ? t * .5 + hash(i) : .5, n = Math.floor(ph), a = Math.sin((ph - n) * Math.PI), u = hash(i * 7 + n * 3); if (u > end) continue; const [x, y] = at(u); dot(c, x + (hash(i * 3 + n) - .5) * 16 * k, y + (hash(i * 5 + n) - .5) * 16 * k + (ph - n) * 9 * k, 4.4 * k * a, "255,206,96", a); }
  if (grow >= 1) for (const [x, y] of points) dot(c, x, y, (24 + (t ? Math.sin(t * 2.2 + x) * 3 : 0)) * k, "255,196,84", .8); else dot(c, ...at(end), 26 * k, "255,196,84", 1);
  c.restore();
}
