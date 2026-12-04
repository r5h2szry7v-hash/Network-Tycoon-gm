// Plays Pawprint Pursuit headlessly with the game's own rules (public/paws/engine.mjs).
// Usage: node tools/paws-sim/difficulty-sim.mjs [runsPerLevel=120] [phone|desktop]
// Bots:
//   careful  — perfect reactions, avoids cells next to awake cats, uses Splash/Squeak when a cat is within 2 tiles
//   human    — like careful but reacts to where cats were 300 ms ago and fumbles 4% of steps
//   careless — ignores cats and helpers entirely: measures whether the cats matter at all
import * as E from "../../public/paws/engine.mjs";
const { key, DIRS } = E;
const D4 = Object.values(DIRS);
const R = Math.random, rand = n => Math.floor(R() * n);

export function play(level, { phone = true, bot = "careful", limitMs = 240000 } = {}) {
  const cfg = E.levelConfig(level, { phone }), m = E.generateMaze(cfg, R), parMs = E.parTime(m);
  const careless = bot === "careless", human = bot === "human", helpers = !careless;
  const lag = human ? 300 : 0, slip = human ? 0.04 : 0;
  const houses = new Set(m.doghouses.map(d => key(d.x, d.y))), gates = new Set(m.gates.map(g => key(g.x, g.y)));
  let p = { ...m.start }, facing = "right", lives = 3, got = 0, t = 0, nextP = 0, nextTick = 0, zoomUntil = 0, lockUntil = 0;
  let bucket = helpers, toy = helpers, toyUntil = 0, toyT = null, catches = 0, playMs = 0, rushUntil = 0, hasKey = !m.gates.length, carrying = null, spots = 0;
  const cats = m.cats.map((c, i) => ({ ...c, stun: 0, next: 900 + i * 260, spottedUntil: 0 }));
  const history = [];
  const seenCats = () => { if (!lag) return cats; for (let i = history.length - 1; i >= 0; i--) if (history[i].t <= t - lag) return history[i].cats; return history[0]?.cats || cats; };
  const hit = () => {
    lives--; catches++; if (lives <= 0) return true;
    if (carrying) { m.items.set(carrying, "toy"); carrying = null; }
    lockUntil = t + 2400; p = { ...m.start };
    const d = E.distancesFrom(m.grid, p);
    const far = [...d.entries()].filter(([k, v]) => v >= 6 && !m.items.has(k) && !houses.has(k)).sort((a, b) => b[1] - a[1]);
    cats.forEach((c, i) => { const s = far[i * 4] || far[0]; [c.x, c.y] = s[0].split(",").map(Number); c.lastX = c.x; c.lastY = c.y; c.stun = 0; c.spottedUntil = 0; c.next = lockUntil + 900 + i * 280; });
    return false;
  };
  while (t < limitMs) {
    if (t >= nextTick) {
      nextTick += 50;
      if (t >= lockUntil) {
        playMs += 50;
        if (toyT && t >= toyUntil) toyT = null;
        const phase = E.catPhase(cfg, playMs), hidden = houses.has(key(p.x, p.y));
        const waypoints = cfg.stealth ? [...[...m.items].filter(([, v]) => E.isGoal(v) || v === "key").map(([k]) => { const [x, y] = k.split(",").map(Number); return { x, y }; }), m.exit] : null;
        for (const c of cats) {
          if (cfg.stealth && !toyT && E.canSee(m.grid, c, p, houses)) { if (t >= c.spottedUntil) spots++; c.spottedUntil = t + E.SPOTTED_MS; }
          if ((!toyT && t < c.stun) || t < c.next) continue;
          const move = E.chooseCatMove(c, { grid: m.grid, player: p, facing, phase, toyTarget: toyT, random: R, blocked: houses, hidden, rush: t < rushUntil, spotted: t < c.spottedUntil, waypoints, others: cats.filter(o => o !== c) });
          c.next = t + cfg.stepMs * move.pace; c.lastX = c.x; c.lastY = c.y; c.x = move.x; c.y = move.y;
          if (!toyT && c.x === p.x && c.y === p.y) { if (hit()) return { won: false, t, catches, spots }; break; }
        }
        if (lag) { history.push({ t, cats: cats.map(c => ({ ...c })) }); if (history.length > 40) history.shift(); }
      }
    }
    if (t >= nextP && t >= lockUntil) {
      nextP = t + (t < zoomUntil ? E.ZOOM_STEP_MS : E.PLAYER_STEP_MS);
      const seen = seenCats();
      const near = Math.min(...seen.map(c => Math.abs(c.x - p.x) + Math.abs(c.y - p.y)));
      if (helpers && !toyT && near <= 2) {
        if (toy) { toy = false; const d = E.distancesFrom(m.grid, p); const c = [...d.entries()].filter(([, v]) => v >= 4).sort((a, b) => b[1] - a[1]).slice(0, 5); const [x, y] = c[rand(c.length)][0].split(",").map(Number); toyT = { x, y }; toyUntil = t + E.TOY_MS; }
        else if (bucket) { bucket = false; const d = E.distancesFrom(m.grid, p); const c = [...d.entries()].filter(([k, v]) => v >= 7 && !houses.has(k)).sort(() => R() - .5); cats.forEach((cat, i) => { if (c[i]) { [cat.x, cat.y] = c[i][0].split(",").map(Number); cat.stun = t + E.SPLASH_MS; cat.next = t + E.SPLASH_MS + 300; cat.spottedUntil = 0; } }); }
      }
      const danger = new Set(hasKey ? [] : gates);
      if (!careless && !toyT) for (const c of seen) {
        if (t < c.stun) continue;
        danger.add(key(c.x, c.y)); for (const [dx, dy] of D4) danger.add(key(c.x + dx, c.y + dy));
      }
      const watched = new Set(danger);
      if (!careless && !toyT && cfg.stealth) for (const c of seen) if (t >= c.stun && t >= c.spottedUntil) for (const q of E.sightCells(m.grid, c, houses)) watched.add(key(q.x, q.y));
      if (careless && !hasKey) for (const g of gates) danger.add(g);
      let targets;
      if (got >= m.required) targets = hasKey ? [key(m.exit.x, m.exit.y)] : [...m.items].filter(([, v]) => v === "key").map(([k]) => k);
      else if (m.bed && carrying) targets = [key(m.bed.x, m.bed.y)];
      else targets = [...m.items].filter(([, v]) => E.isGoal(v)).map(([k]) => k);
      // Prefer a route no patrolling cat can see; if every route is watched, just avoid the cats.
      let d = E.distancesFrom(m.grid, p, watched), best = null;
      for (const k of targets) if (d.has(k) && (best === null || d.get(k) < d.get(best))) best = k;
      if (best === null && watched.size > danger.size) { d = E.distancesFrom(m.grid, p, danger); for (const k of targets) if (d.has(k) && (best === null || d.get(k) < d.get(best))) best = k; }
      let nxt = null;
      if (best) { let k = best; while (d.prev.get(k) && d.prev.get(k) !== key(p.x, p.y)) k = d.prev.get(k); if (k !== key(p.x, p.y)) nxt = k; }
      if (!nxt) { let bs = -1; for (const [dx, dy] of D4) { const nx = p.x + dx, ny = p.y + dy, k = key(nx, ny); if (m.grid[ny][nx] || (!hasKey && gates.has(k))) continue; const s = Math.min(...seen.map(c => Math.abs(c.x - nx) + Math.abs(c.y - ny))); if (s > bs) { bs = s; nxt = k; } } }
      if (slip && R() < slip) { const o = D4.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).filter(q => !m.grid[q.y][q.x] && (hasKey || !gates.has(key(q.x, q.y)))); const q = o[rand(o.length)]; if (q) nxt = key(q.x, q.y); }
      if (nxt) {
        const [nx, ny] = nxt.split(",").map(Number);
        facing = nx > p.x ? "right" : nx < p.x ? "left" : ny > p.y ? "down" : "up";
        p = { x: nx, y: ny };
        const it = m.items.get(nxt);
        if (it && !(it === "toy" && m.bed && carrying)) {
          m.items.delete(nxt);
          if (it === "toy" && m.bed) carrying = nxt;
          else if (E.isGoal(it)) { got++; if (it === "bell" && cfg.bellsWake) rushUntil = t + E.BELL_RUSH_MS; }
          else if (it === "key") hasKey = true;
          else if (it === "zoom") zoomUntil = t + E.ZOOM_MS;
          else if (it === "squeak") cats.forEach(c => c.stun = t + E.FREEZE_MS);
          else if (it === "magnet") for (const [k, v] of [...m.items]) { if (v !== "treat") continue; const [ix, iy] = k.split(",").map(Number); if (Math.abs(ix - p.x) + Math.abs(iy - p.y) <= 5) { m.items.delete(k); got++; } }
        }
        if (m.bed && carrying && p.x === m.bed.x && p.y === m.bed.y) { carrying = null; got++; }
        if (p.x === m.exit.x && p.y === m.exit.y && got >= m.required && hasKey) return { won: true, t, catches, spots, stars: E.starsFor({ lives, playMs, parMs }), biscuits: E.biscuitsFor({ collected: got, lives, playMs, parMs }) };
        const c = cats.find(c => c.x === p.x && c.y === p.y);
        if (c && !toyT && t >= c.stun) { if (hit()) return { won: false, t, catches, spots }; }
      }
    }
    t += 5;
  }
  return { won: false, t, catches, spots, timeout: true, debug: { got, required: m.required, p, hasKey, carrying, left: [...m.items].filter(([, v]) => E.isGoal(v)).map(([k]) => k), cats: cats.map(c => [c.x, c.y, c.role]), stunned: cats.map(c => c.stun > t) } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const N = +process.argv[2] || 120, phone = (process.argv[3] || "phone") === "phone";
  console.log(`${phone ? "Phone" : "Desktop"} mazes, ${N} runs per level per bot`);
  console.log("lvl chapter   m  size  cats step | careful win% s  ♥lost | human win% ♥lost ★avg par% 🦴avg | careless win% ♥lost");
  const levels = process.argv[4] ? process.argv[4].split(",").map(Number) : [1, 4, 8, 9, 11, 16, 17, 18, 24, 25, 26, 27, 32, 33, 34, 35, 40, 42, 48];
  for (const level of levels) {
    const cfg = E.levelConfig(level, { phone });
    const row = ["careful", "human", "careless"].map(bot => { const r = Array.from({ length: N }, () => play(level, { phone, bot })); const w = r.filter(x => x.won); return { timeouts: r.filter(x => x.timeout).length, win: 100 * w.length / N, stars: w.reduce((s, x) => s + x.stars, 0) / Math.max(1, w.length), par: 100 * w.filter(x => x.stars === 3 || (x.stars === 2 && x.catches)).length / Math.max(1, w.length), bis: w.reduce((s, x) => s + x.biscuits, 0) / Math.max(1, w.length), sec: w.reduce((s, x) => s + x.t, 0) / Math.max(1, w.length) / 1000, lost: r.reduce((s, x) => s + x.catches, 0) / N }; });
    console.log(`${String(level).padStart(3)} ${cfg.chapter.name.padEnd(9)} ${cfg.maze} ${cfg.objective.padEnd(6)}${cfg.gate ? "🗝" : " "}${cfg.stealth ? "👁" : " "} ${cfg.width}x${cfg.height} ${cfg.cats.length}  ${cfg.stepMs} | ${row[0].win.toFixed(0).padStart(3)} ${row[0].sec.toFixed(0).padStart(3)}  ${row[0].lost.toFixed(2)} | ${row[1].win.toFixed(0).padStart(3)} ${row[1].lost.toFixed(2)} ${row[1].stars.toFixed(1)} ${row[1].par.toFixed(0).padStart(3)} ${row[1].bis.toFixed(0).padStart(3)} | ${row[2].win.toFixed(0).padStart(3)} ${row[2].lost.toFixed(2)}`);
  }
}
