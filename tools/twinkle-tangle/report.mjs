// Twinkle Tangle difficulty curve: lanterns, starting crossings and par for all 120 levels, as one
// self-contained page (three charts sharing the level axis, plus the full table).
//
//   node tools/twinkle-tangle/report.mjs      write design/twinkle-tangle-difficulty.html
//
// It reads the shipped level files, so it shows exactly what players get.
import {mkdirSync, writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "design", "twinkle-tangle-difficulty.html");
const require = createRequire(import.meta.url);
const R = require(join(ROOT, "public", "tangle", "rules.js"));
const levels = R.SEASONS.flatMap(season => require(join(ROOT, "public", season.file)));

const MECHANIC_NAMES = {fixed: "fixed lanterns", colors: "two light colours", obstacles: "obstacles", stretch: "stretch limit", knots: "bow knots"};
// The level where each idea first turns up (hooks come back now and then later on).
const firstOf = {};
levels.forEach(l => l.mechanics.forEach(m => { firstOf[m] ??= l.n; }));
const intros = levels.filter(l => l.mechanics.some(m => firstOf[m] === l.n));
const relief = new Set(levels.filter((l, i) => i > 0 && l.lanterns < levels[i - 1].lanterns && l.crossings < levels[i - 1].crossings).map(l => l.n));

// Layout, in SVG units (the page scales it to fit).
const W = 960, LEFT = 44, RIGHT = 12, PLOT = W - LEFT - RIGHT, SLOT = PLOT / levels.length, BAR = Math.min(24, SLOT - 2);
const x = n => LEFT + (n - 1) * SLOT + (SLOT - BAR) / 2;
const panels = [
  {key: "lanterns", title: "Lanterns", note: "how many lanterns are on the board", max: 16, ticks: [0, 4, 8, 12, 16]},
  {key: "crossings", title: "Crossings at the start", note: "how tangled each level begins", max: 20, ticks: [0, 5, 10, 15, 20]},
  {key: "par", title: "Par (moves for 3 paws)", note: "the solver's estimate plus spare moves for big boards", max: 14, ticks: [0, 7, 14]}
];
const H = 150, TOP = 8, AXIS = 22;

function column(level, value, max) {
  const h = Math.max(1, (value / max) * H), y = TOP + H - h, r = Math.min(2, BAR / 2, h);
  // Rounded data end, square at the baseline.
  return `<path class="bar${relief.has(level.n) ? " relief" : ""}" d="M${x(level.n).toFixed(1)} ${TOP + H}V${(y + r).toFixed(1)}q0 -${r} ${r} -${r}h${(BAR - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V${TOP + H}Z"/>`;
}

function panel(p) {
  const grid = p.ticks.map(t => {
    const y = TOP + H - (t / p.max) * H;
    return `<line class="grid" x1="${LEFT}" x2="${W - RIGHT}" y1="${y}" y2="${y}"/><text class="tick" x="${LEFT - 6}" y="${y + 4}" text-anchor="end">${t}</text>`;
  }).join("");
  const seasons = R.SEASONS.map((s, i) => i % 2 ? `<rect class="band" x="${LEFT + (s.from - 1) * SLOT}" y="${TOP}" width="${30 * SLOT}" height="${H}"/>` : "").join("");
  const labels = levels.filter(l => l.n % 10 === 0 || l.n === 1).map(l => `<text class="tick" x="${(x(l.n) + BAR / 2).toFixed(1)}" y="${TOP + H + 15}" text-anchor="middle">${l.n}</text>`).join("");
  return `<figure class="panel"><figcaption><strong>${p.title}</strong> <span>${p.note}</span></figcaption>
<svg viewBox="0 0 ${W} ${TOP + H + AXIS}" role="img" aria-label="${p.title} for levels 1 to ${levels.length}; values are in the table below">
${seasons}${grid}<g class="bars">${levels.map(l => column(l, l[p.key], p.max)).join("")}</g>
<line class="base" x1="${LEFT}" x2="${W - RIGHT}" y1="${TOP + H}" y2="${TOP + H}"/>${labels}
<line class="cross" x1="0" x2="0" y1="${TOP}" y2="${TOP + H}" hidden/></svg></figure>`;
}

const seasonAxis = `<svg viewBox="0 0 ${W} 34" class="seasons" aria-hidden="true">${R.SEASONS.map(s => {
  const mid = LEFT + ((s.from + s.to) / 2 - 1) * SLOT + SLOT / 2;
  return `<text x="${mid.toFixed(1)}" y="14" text-anchor="middle" class="season">${s.name}</text><text x="${mid.toFixed(1)}" y="29" text-anchor="middle" class="tick">levels ${s.from}–${s.to}</text>`;
}).join("")}</svg>`;
const introAxis = `<svg viewBox="0 0 ${W} 50" class="intros" aria-label="Levels that bring in a new idea">${intros.map((l, k) => {
  const cx = x(l.n) + BAR / 2, names = l.mechanics.filter(m => firstOf[m] === l.n).map(m => MECHANIC_NAMES[m]).join(", ");
  return `<path class="intro" d="M${cx.toFixed(1)} 2l5 8h-10z"/><text class="tick" x="${cx.toFixed(1)}" y="${24 + (k % 2) * 14}" text-anchor="${l.n > 100 ? "end" : "middle"}">${l.n}: ${names}</text>`;
}).join("")}</svg>`;

const bySeason = R.SEASONS.map(s => {
  const list = levels.filter(l => l.season === s.id), avg = k => (list.reduce((sum, l) => sum + l[k], 0) / list.length).toFixed(1);
  return `<tr><th scope="row">${s.name}</th><td>${s.from}–${s.to}</td><td>${Math.min(...list.map(l => l.lanterns))}–${Math.max(...list.map(l => l.lanterns))}</td><td>${avg("lanterns")}</td><td>${avg("crossings")}</td><td>${avg("par")}</td></tr>`;
}).join("");
const rows = levels.map(l => `<tr><td>${l.n}</td><td>${l.name}</td><td>${R.seasonOf(l.n).name}</td><td>${l.lanterns}</td><td>${l.edges.length}</td><td>${l.crossings}</td><td>${l.par}</td><td>${l.mechanics.map(m => MECHANIC_NAMES[m]).join(", ") || "—"}${relief.has(l.n) ? " · relief" : ""}</td></tr>`).join("\n");

const data = JSON.stringify(levels.map(l => ({n: l.n, name: l.name, season: R.seasonOf(l.n).name, lanterns: l.lanterns, crossings: l.crossings, par: l.par, relief: relief.has(l.n)})));

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Twinkle Tangle difficulty curve</title>
<style>
.viz-root{color-scheme:light;--surface-1:#ffffff;--surface-2:#f6f6f6;--text-primary:#191919;--text-secondary:#666666;--grid:#e6e6e6;--series-1:#257de0;--series-1-soft:#84b9f3;--accent:#f47230}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#222222;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333333;--series-1:#338ced;--series-1-soft:#1757ac;--accent:#e76624}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#222222;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333333;--series-1:#338ced;--series-1-soft:#1757ac;--accent:#e76624}
body{margin:0}
.viz-root{min-height:100vh;background:var(--surface-1);color:var(--text-primary);font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;padding:20px clamp(12px,3vw,32px) 40px;box-sizing:border-box}
.wrap{max-width:1000px;margin:0 auto}
h1{font-size:1.5em;margin:0 0 4px}
h2{font-size:1.1em;margin:28px 0 8px}
p.lede{margin:0 0 14px;color:var(--text-secondary);max-width:70ch}
.key{display:flex;flex-wrap:wrap;gap:16px;margin:0 0 10px;font-size:.88em;color:var(--text-secondary)}
.key span{display:inline-flex;align-items:center;gap:6px}
.key i{display:inline-block;width:10px;height:12px;border-radius:2px 2px 0 0}
.chart{position:relative}
figure{margin:0}
figcaption{font-size:.92em;margin:10px 0 2px 44px}
figcaption span{color:var(--text-secondary)}
svg{display:block;width:100%;height:auto;overflow:visible}
.grid,.base{stroke:var(--grid);stroke-width:1}
.base{stroke:var(--text-secondary);stroke-opacity:.5}
.band{fill:var(--surface-2)}
.tick{fill:var(--text-secondary);font-size:11px}
.season{fill:var(--text-primary);font-size:13px;font-weight:650}
.bar{fill:var(--series-1)}
.bar.relief{fill:var(--series-1-soft)}
.bar.on{fill:var(--text-primary)}
.intro{fill:var(--accent)}
.cross{stroke:var(--text-primary);stroke-width:1;stroke-opacity:.35}
.tip{position:absolute;pointer-events:none;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--grid);border-radius:8px;box-shadow:0 6px 20px #0003;padding:8px 10px;font-size:.85em;min-width:150px;z-index:2}
.tip b{font-size:1.1em}
.tip .row{display:flex;justify-content:space-between;gap:12px}
.tip .row span{color:var(--text-secondary)}
.tip .name{color:var(--text-secondary);margin-bottom:4px}
table{border-collapse:collapse;font-size:.88em;width:100%}
th,td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--grid)}
td:nth-child(n+4),th:nth-child(n+4){text-align:right;font-variant-numeric:tabular-nums}
.levels td:last-child,.levels th:last-child{text-align:left}
details summary{cursor:pointer;font-weight:650;margin:24px 0 8px}
.hit{fill:transparent}
</style>
</head>
<body>
<main class="viz-root"><div class="wrap">
<h1>Twinkle Tangle difficulty curve</h1>
<p class="lede">All ${levels.length} levels as shipped. Each block of ten climbs, drops back for a relief level (lighter bars), then climbs again from a higher floor. Each new idea arrives on a smaller board (orange markers). Built by <code>tools/twinkle-tangle/report.mjs</code> from the level files.</p>
<div class="key"><span><i style="background:var(--series-1)"></i>Level</span><span><i style="background:var(--series-1-soft)"></i>Relief level (smaller and less tangled than the one before)</span><span><svg width="12" height="10" viewBox="0 0 12 10" style="display:inline;width:12px"><path class="intro" d="M6 0l5 8H1z"/></svg>New idea starts</span></div>
<div class="chart" id="chart">
${seasonAxis}
${panels.map(panel).join("\n")}
${introAxis}
<div class="tip" id="tip" hidden></div>
</div>
<h2>By season</h2>
<table><thead><tr><th scope="col">Season</th><th scope="col">Levels</th><th scope="col">Lanterns</th><th scope="col">Avg lanterns</th><th scope="col">Avg crossings</th><th scope="col">Avg par</th></tr></thead><tbody>${bySeason}</tbody></table>
<details><summary>Every level (table view)</summary>
<table class="levels"><thead><tr><th scope="col">Level</th><th scope="col">Name</th><th scope="col">Season</th><th scope="col">Lanterns</th><th scope="col">Strands</th><th scope="col">Crossings</th><th scope="col">Par</th><th scope="col">Ideas</th></tr></thead>
<tbody>
${rows}
</tbody></table></details>
</div></main>
<script>
(function(){
var data=${data},W=${W},LEFT=${LEFT},SLOT=${SLOT},chart=document.getElementById("chart"),tip=document.getElementById("tip");
var svgs=[].slice.call(chart.querySelectorAll(".panel svg")),on=-1;
function show(i,clientX){
  if(i<0||i>=data.length){hide();return}
  var d=data[i];
  if(on!==i){
    svgs.forEach(function(s){var bars=s.querySelectorAll(".bar");if(on>=0)bars[on].classList.remove("on");bars[i].classList.add("on");
      var c=s.querySelector(".cross"),cx=LEFT+(i+.5)*SLOT;c.setAttribute("x1",cx);c.setAttribute("x2",cx);c.removeAttribute("hidden")});
    on=i;
    tip.textContent="";
    var head=document.createElement("div");head.className="name";head.textContent="Level "+d.n+" · "+d.name+" · "+d.season+(d.relief?" · relief":"");tip.appendChild(head);
    [["lanterns","Lanterns"],["crossings","Crossings"],["par","Par"]].forEach(function(r){
      var row=document.createElement("div");row.className="row";var b=document.createElement("b");b.textContent=d[r[0]];var s=document.createElement("span");s.textContent=r[1];row.appendChild(s);row.appendChild(b);tip.appendChild(row)});
  }
  tip.hidden=false;
  var box=chart.getBoundingClientRect(),px=clientX-box.left,w=tip.offsetWidth;
  tip.style.left=Math.max(0,Math.min(box.width-w,px+14>box.width-w?px-w-14:px+14))+"px";tip.style.top="40px";
}
function hide(){tip.hidden=true;svgs.forEach(function(s){var c=s.querySelector(".cross");c.setAttribute("hidden","");if(on>=0)s.querySelectorAll(".bar")[on].classList.remove("on")});on=-1}
chart.addEventListener("pointermove",function(e){
  var s=svgs[0].getBoundingClientRect(),u=(e.clientX-s.left)/s.width*W;
  show(Math.floor((u-LEFT)/SLOT),e.clientX);
});
chart.addEventListener("pointerleave",hide);
// Keyboard: arrow keys step through levels.
chart.tabIndex=0;chart.setAttribute("aria-label","Difficulty chart. Use the left and right arrow keys to read each level.");
chart.addEventListener("keydown",function(e){
  if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;e.preventDefault();
  var i=Math.max(0,Math.min(data.length-1,(on<0?0:on+(e.key==="ArrowRight"?1:-1))));
  var s=svgs[0].getBoundingClientRect();show(i,s.left+(LEFT+(i+.5)*SLOT)/W*s.width);
});
chart.addEventListener("blur",hide);
})();
</script>
</body>
</html>
`;

mkdirSync(dirname(OUT), {recursive: true});
writeFileSync(OUT, html);
console.log("Wrote " + OUT.slice(ROOT.length + 1));
