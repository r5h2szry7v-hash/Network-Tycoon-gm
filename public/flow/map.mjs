// Great Flow's expedition map (Dec 26 2026): what a player's wins leave behind. Each of the ten lands (fifty levels) is its own
// painting, dry and faded at first, with one long pipe winding down it and a thirsty flower at every level. A cleared level
// carries the water on to its flower, which blooms for good, and the color comes back to the land as far as the water has
// reached. It is drawn from the levels already saved, so every old win counts. It is also the level list: tap a flower to play it again.
const NAMES = ["The Gardens", "The Harbor", "The Moonlit Marsh", "The Old Mill", "The Cloud Isles", "The Crystal Caverns", "The Jungle", "The Icefalls", "The Canyon", "The Crown"];
const ART = ["gardens", "harbor", "marsh", "mill", "clouds", "caverns", "jungle", "icefalls", "canyon", "crown"], DARK_ALREADY = [2, 5, 9];
const COLS = 5, ROWS = 10, SIZE = COLS * ROWS, TOON = "/flow/assets/toon/", two = n => String(n + 1).padStart(2, "0");
export const landName = page => NAMES[page];
export const LAND = SIZE;

// Where level n of a land sits: rows run right, then left, so the pipe never lifts off.
const spot = n => { const row = Math.floor(n / COLS), c = n % COLS; return {row, col: row % 2 ? COLS - 1 - c : c}; };
// The pipe piece under level n: a straight one, or an elbow where a row turns down. The first comes in from the spring above, the last runs out below.
function pipe(n) { const right = spot(n).row % 2 === 0, first = n % COLS === 0, last = n % COLS === COLS - 1; if (!first && !last) return ["s", 90]; return ["e", first ? (right ? 0 : 270) : (right ? 180 : 90)]; }
// The middle of the pipe as one line in a 500 by 1000 drawing, with round corners.
const LINE = (() => { let d = "M50 -60"; for (let r = 0; r < ROWS; r++) { const y = r * 100 + 50, a = r % 2 ? 450 : 50, b = 500 - a, s = r % 2 ? -1 : 1; d += `V${y - 20}Q${a} ${y} ${a + 20 * s} ${y}H${b - 20 * s}Q${b} ${y} ${b} ${y + 20}`; } return d + "V1080"; })();
// How far along the line (0 to 1) the water stands once it has reached level n's flower.
const along = (path, n) => { if (n < 0) return 0; const {row, col} = spot(n), x = col * 100 + 50, y = row * 100 + 50, all = path.getTotalLength(), near = 110 + n * 100; let best = 0, off = 1e9; for (let s = Math.max(0, near - 160); s < near + 60; s += 4) { const p = path.getPointAtLength(s), d = Math.hypot(p.x - x, p.y - y); if (d < off) { off = d; best = s; } } return best / all; };
const water = (row, rows) => `<svg class="fm-water" viewBox="0 ${row * 100} 500 ${rows * 100}" aria-hidden="true"><path class="bed" d="${LINE}"/>${["deep", "blue", "light"].map(c => `<path class="run ${c}" d="${LINE}" pathLength="1"/>`).join("")}</svg>`;
// One level's square: its pipe, its flower (a dry bud until cleared) with the number on the pot, and its stars.
// The number is drawn by CSS: the button's own label says it, and the win card's strip is one button whose words are its label.
function square(from, n, level, tag) {
  const {done, stars, open, here} = level(from + n), [shape, turn] = pipe(n), {row, col} = spot(n), i = from + n;
  const label = `Level ${i + 1}` + (!open ? ", locked" : stars ? `, ${stars} of 3 stars` : done ? ", cleared, no stars yet" : "");
  return `<${tag} class="fm-spot${done ? " done" : ""}${here ? " here" : ""}" style="grid-area:${row + 1}/${col + 1}"${tag === "button" ? ` type="button" data-level="${i}" aria-label="${label}"${open ? "" : " disabled"}${here ? ' aria-current="true"' : ""}` : ""}><img class="fm-pipe" src="${TOON}pipe-${two(from / SIZE)}-${shape}.webp" alt="" style="rotate:${turn}deg"><img class="fm-bud" src="${TOON}goal-bud.webp" alt=""><img class="fm-bloom" src="${TOON}goal-bloom.webp" alt=""><b data-n="${i + 1}"></b><i aria-hidden="true"><u>${"★".repeat(stars)}</u>${done ? "★".repeat(3 - stars) : ""}</i></${tag}>`;
}
const painting = page => `${TOON}region-${two(page)}-${ART[page]}${document.documentElement.classList.contains("dark-mode") && !DARK_ALREADY.includes(page) ? "-night" : ""}.webp`;
const setWater = (root, share) => root.querySelectorAll(".run").forEach(p => { p.style.strokeDashoffset = 1 - share; });
// The last cleared level of a land (its place in the land), or -1; and how many are cleared.
function reach(page, level) { let last = -1, count = 0; for (let n = 0; n < SIZE; n++) if (level(page * SIZE + n).done) { last = n; count++; } return {last, count}; }
export const cleared = (page, level) => reach(page, level).count;

// Draws one land into `grid`. `level(i)` gives {done, stars, open, here} for a level.
export function drawLand(grid, page, level) {
  const from = page * SIZE, {last, count} = reach(page, level), full = count === SIZE;
  grid.className = "fm-land" + (full ? " full" : ""); grid.style.setProperty("--art", `url("${painting(page)}")`);
  grid.innerHTML = `<span class="fm-paint dry" aria-hidden="true"></span><span class="fm-paint wet" aria-hidden="true"></span><img class="fm-spring" src="${TOON}source-spring.webp" alt=""><div class="fm-grid">${water(0, ROWS)}${Array.from({length: SIZE}, (_, n) => square(from, n, level, "button")).join("")}</div>`;
  const path = grid.querySelector(".bed"); setWater(grid, full ? 1 : along(path, last));
  // Color returns from the top of the picture down to the row the water has reached.
  grid.style.setProperty("--wet", (full ? 999 : last < 0 ? -20 : 36 + (spot(last).row + 1) * 20) + "cqw");
  grid.style.setProperty("--foot", page === 1 ? 41 : 33); // how much of the picture's foot keeps its shape, in hundredths (the harbor's boats stand tall)
  return count;
}

// The win card's strip: this level's row of the map. On a first clear the water runs on to its flower and the flower opens.
export function drawStrip(node, i, level, fresh, calm) { // returns how many flowers of the land are in bloom
  const page = Math.floor(i / SIZE), from = page * SIZE, n = i - from, {row} = spot(n), {last} = reach(page, level), J = window.NTJuice;
  node.style.setProperty("--art", `url("${painting(page)}")`); node.hidden = false; node.setAttribute("aria-label", `Open the map: ${cleared(page, level)} of ${SIZE} flowers in bloom in ${NAMES[page]}`);
  node.innerHTML = `<span class="fm-grid">${water(row, 1)}${Array.from({length: COLS}, (_, k) => square(from, row * COLS + k, level, "span").replace(/grid-area:\d+/, "grid-area:1")).join("")}</span>`;
  const path = node.querySelector(".bed"), me = node.querySelector(".fm-spot.here"); if (!fresh || calm) { setWater(node, along(path, last)); return cleared(page, level); }
  me.classList.remove("done"); setWater(node, along(path, n - 1)); void node.offsetWidth; node.classList.add("running");
  setTimeout(() => { if (me.isConnected) setWater(node, along(path, n)); }, 700);
  setTimeout(() => { if (!me.isConnected || !node.offsetParent) return; me.classList.add("done", "pop"); node.classList.remove("running"); J?.play("match", 4); J?.burst(me, {count: 14, power: 260, size: 8, hue: 330}); }, 1500);
  return cleared(page, level);
}
