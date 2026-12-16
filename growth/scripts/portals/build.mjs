#!/usr/bin/env node
// Portal builds: packages Great Flow Expedition, Match Garden and Pawprint Pursuit for web game portals.
//
//   node growth/scripts/portals/build.mjs                    every game, every target
//   node growth/scripts/portals/build.mjs --target crazygames --game flow
//   node growth/scripts/portals/build.mjs --full             CrazyGames Full Launch build (SDK wired in; not for Basic Launch)
//
// Output: dist-portals/<game>/<target>/ (index.html at its root) and dist-portals/<game>/<game>-<target>.zip.
// Each build is the live game page and the files it really loads, copied from public/ with:
//   - every site path made relative, so the game runs from any folder on the portal's own servers;
//   - no service worker, install prompt, Google Tag Manager, cloud save, share, feedback or "all games" links;
//   - saves kept under their own prefix (ntcg: or ntitch:) so they never mix with another game's on the same portal;
//   - JS and CSS minified, nothing loaded from another site.
// The games know they're in a portal build by window.NTPortal (set first thing in the page, see SHIM below).
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from "node:fs";
import {dirname, join, posix, relative, resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {transform} from "esbuild";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const PUBLIC = join(ROOT, "public");
const OUT = join(ROOT, "dist-portals");

// css: fixes for the short landscape frames portals show on desktop (CrazyGames' smallest is 821x462). The site is
// built for full browser windows, so in a frame like that Flow's Flow! button and Match's last row fell off the bottom.
const LANDSCAPE = "@media (orientation:landscape) and (min-width:700px)";
export const GAMES = {
  flow: {title: "Great Flow Expedition", slug: "great-flow-expedition", bg: "#dff4ef",
    css: "@media (orientation:landscape) and (max-height:700px){.board-wrap{width:min(100%,calc(100dvh - 252px))!important}}"},
  match: {title: "Match Garden", slug: "match-garden", bg: "#fff6e3",
    // The page has no viewport units, so zooming it out fits it; below 900px wide the board keeps the desktop cap.
    // Zoomed, its win card's height cap (in unzoomed pixels) cut off the Next round button: lift the cap. The confetti
    // canvas (juice.js, 100vw x 100vh) shrank with the page into the top-left corner: zoom it back to the full frame.
    css: `${LANDSCAPE} and (max-height:820px){html{zoom:.9}#modal{max-height:none!important}.nt-juice-canvas{zoom:calc(1/.9)}}${LANDSCAPE} and (max-height:760px){html{zoom:.84}.nt-juice-canvas{zoom:calc(1/.84)}}${LANDSCAPE} and (max-height:640px){html{zoom:.64}.nt-juice-canvas{zoom:calc(1/.64)}}${LANDSCAPE} and (max-height:480px){html{zoom:.56}.nt-juice-canvas{zoom:calc(1/.56)}}` +
      `${LANDSCAPE} and (max-width:899px){#board{--board-gap:12px;max-width:max(360px,calc(var(--cols,4) * ((100svh - var(--board-top,340px) - 64px - (var(--rows,4) - 1) * var(--board-gap)) / (var(--rows,4) * 1.06)) + (var(--cols,4) - 1) * var(--board-gap)));margin-inline:auto;gap:var(--board-gap)}}`},
  // In a short frame the win card's cast picture pushed Next maze below the fold.
  paws: {title: "Pawprint Pursuit", slug: "pawprint-pursuit", bg: "#f3ecdf", css: "@media (orientation:landscape) and (max-height:600px){#result-cast{display:none!important}}"}
};
export const TARGETS = {
  crazygames: {prefix: "ntcg:", moreGames: false},
  itch: {prefix: "ntitch:", moreGames: true}
};

// Site files a portal build never ships: the offline worker and its updater, the install manifest, sharing, feedback,
// cloud save, the Daily Pack hook, the storybook arrival and the road celebration (both link back to the site's map).
const SKIP = new Set(["/service-worker.js", "/update-manager.js", "/manifest.webmanifest", "/offline.html", "/share.js",
  "/feedback-link.js", "/cloud-save.js", "/daily/native.js", "/game-entry.js", "/stop-cleared.js", "/version.js",
  "/__precache-meta.js", "/icons/apple-touch-icon-v8.png"]);
// Folders read through computed names (coach.js builds `/images/companions/${pup}-${pose}.webp`): shipped whole.
const WHOLE_DIRS = ["/images/companions/"];
const TOP = readdirSync(PUBLIC).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const TEXT = /\.(html|js|mjs|css|svg|json)$/;
const EXT = "js|mjs|css|webp|png|jpg|jpeg|svg|json|woff2|mp3|ogg|wav|m4a|txt|ico|gif";

// Every file path a text file mentions, absolute (/x) or relative (./x, ../x). A relative one is tried against the
// file's own folder and the page's folder, since a module import and an image src resolve from different places.
function mentions(text, file, page) {
  const found = new Set();
  for (const [, p] of text.matchAll(new RegExp(`["'\`(=]\\s*((?:\\.{1,2}/|/)[A-Za-z0-9_\\-./]+?\\.(?:${EXT}))(?=[?#"'\`)\\s])`, "g"))) {
    if (p.startsWith("//")) continue;
    if (p.startsWith("/")) found.add(p);
    else for (const base of [posix.dirname(file), posix.dirname(page)]) found.add(posix.normalize(posix.join(base, p)));
  }
  return [...found].filter(p => existsSync(join(PUBLIC, p)) && statSync(join(PUBLIC, p)).isFile());
}

// The files the game page loads: the page, then whatever it and each file after it mention, minus SKIP.
function closure(game) {
  const page = `/${game}/index.html`, seen = new Set(), todo = [page];
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file) || SKIP.has(file)) continue;
    seen.add(file);
    if (TEXT.test(file)) for (const p of mentions(readFileSync(join(PUBLIC, file), "utf8"), file, page)) todo.push(p);
  }
  for (const dir of WHOLE_DIRS) if ([...seen].some(f => f.startsWith(dir))) for (const n of readdirSync(join(PUBLIC, dir))) seen.add(dir + n);
  return [...seen].sort();
}

// A site path as seen from a folder inside the build ("/juice.js" from "/flow" is "../juice.js").
const rel = (fromDir, p) => { const r = posix.relative(fromDir, p); return r.startsWith(".") ? r : "./" + r; };

// Makes one file's site paths relative. Module imports resolve from the file itself; every other string (img src,
// fetch, CSS in the page) resolves from the page, which always sits one folder down (<game>/index.html), so "../".
// CSS and SVG files resolve from themselves. location.pathname reads as the site path, so the games still know
// which game they are (window.NTPortalPath).
function relink(text, file) {
  const dir = posix.dirname(file);
  if (/\.(css|svg)$/.test(file)) return text.replace(new RegExp(`(url\\(\\s*["']?|["'])/(${TOP})(?=[/.?#"'\`)\\s])`, "g"), (m, pre, top) => pre + rel(dir, "/" + top));
  text = text.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\/[^"']+)\2/g, (m, pre, q, p) => pre + q + (p.startsWith("//") ? p : rel(file.endsWith(".html") ? dir : dir, p)) + q);
  text = text.replace(new RegExp(`(["'\`(]|url\\(\\s*)/(${TOP})(?=[/.?#"'\`)\\s])`, "g"), (m, pre, top) => pre + "../" + top);
  return text.replace(/\blocation\.pathname\b/g, "(window.NTPortalPath||location.pathname)");
}

// Runs first in the page, before color-mode.js: marks the build, keeps saves under the portal's prefix, stops any
// link from leaving the game, and turns off text selection and the long-press menu (CrazyGames asks for both).
const shim = (game, target) => `<script>(()=>{const P=${JSON.stringify(TARGETS[target].prefix)};window.NTPortal=${JSON.stringify(target)};window.NTPortalPath="/${game}/";document.documentElement.dataset.ntPortal=${JSON.stringify(target)};
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>{m.delete(k)},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}};
/* One store's keys under the prefix: the game sees only its own keys, without the prefix. */
const wrap=s=>{const own=()=>{const a=[];for(let i=0;i<s.length;i++){const k=s.key(i);if(k&&k.startsWith(P))a.push(k.slice(P.length))}return a};return{getItem:k=>s.getItem(P+k),setItem:(k,v)=>s.setItem(P+k,String(v)),removeItem:k=>s.removeItem(P+k),clear:()=>own().forEach(k=>s.removeItem(P+k)),key:i=>own()[i]??null,get length(){return own().length}}};
for(const n of["localStorage","sessionStorage"]){let s;try{s=window[n];s.setItem(P+"t","1");s.removeItem(P+"t");s=wrap(s)}catch{s=mem()}try{Object.defineProperty(window,n,{value:s,configurable:true})}catch{}}
/* No offline worker and no install prompt: the portal is the game's home. */
try{const w=navigator.serviceWorker;if(w)w.register=()=>Promise.reject(new Error("portal build"))}catch{}addEventListener("beforeinstallprompt",e=>e.preventDefault());
/* No way out of the game: links to other pages do nothing. */
addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(!a||a.dataset.ntOut!==undefined)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname!==location.pathname)e.preventDefault()},true);
})()</script><style>html[data-nt-portal] .home-network-home,html[data-nt-portal] a[href="/"],html[data-nt-portal] a[href="../"],html[data-nt-portal] .portfolio-shell__home,html[data-nt-portal] [data-nt-share],html[data-nt-portal] [data-feedback-added]+a{display:none!important}html[data-nt-portal] body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}${GAMES[game].css}</style>`;

// itch.io only: a small "More games" link to the site, tagged so GA4 counts it.
const moreGames = game => `<a data-nt-out href="https://networktycoongames.com/?utm_source=itch&amp;utm_medium=portal&amp;utm_campaign=${game}" target="_blank" rel="noopener" style="position:fixed;right:max(8px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));z-index:900;padding:3px 8px;border-radius:999px;background:#fffdf6d9;color:#4a2c0c;font:700 11px/1.3 system-ui,sans-serif;text-decoration:none;box-shadow:0 1px 4px #0003">More games at networktycoongames.com</a>`;

// The game page, cleaned of everything that belongs to the site rather than the game.
function page(html, game, target, full) {
  html = html
    .replace(/<!-- Google Tag Manager -->[\s\S]*?<!-- End Google Tag Manager -->\s*/g, "")
    .replace(/<noscript><iframe src="https:\/\/www\.googletagmanager\.com[\s\S]*?<\/noscript>/g, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
    .replace(/<link rel="(?:manifest|apple-touch-icon|canonical)"[^>]*>/g, "")
    .replace(/<meta (?:property="og:|name="twitter:|name="apple-mobile-web-app)[^>]*>/g, "")
    .replace(/<script src="\/(?:daily\/native|feedback-link|share|update-manager)\.js"[^>]*><\/script>/g, "")
    .replace(/<link rel="modulepreload" href="\/daily\/[^"]*">/g, "")
    .replace(/if \("serviceWorker" in navigator\) \{\s*window\.addEventListener\("load", \(\) => navigator\.serviceWorker\.register\([^\n]*\n\}/g, "");
  if (/googletagmanager|feedback-link|share\.js|update-manager|serviceWorker\.register\("\/service-worker/.test(html.replace(/<script type="module" src[^>]*>/g, ""))) throw new Error(`${game}: site-only code left in the page`);
  html = relink(html, `/${game}/index.html`);
  const extra = full ? `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script><script src="../portal-crazygames.js"></script>` : "";
  html = html.replace(/<head>/, "<head>" + shim(game, target) + extra);
  if (TARGETS[target].moreGames) html = html.replace(/<\/body>/, moreGames(game) + "</body>");
  return html;
}

// The zip's own index.html: opens the game page inside the same folder, keeping any query (?demo=1 for trailers).
const entry = (game, bg) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${GAMES[game].title}</title><style>html,body{margin:0;height:100%;background:${bg}}</style><script>location.replace("${game}/index.html"+location.search+location.hash)</script></head><body></body></html>`;

async function minify(text, file) {
  if (/\.(js|mjs)$/.test(file)) return (await transform(text, {loader: "js", minify: true, legalComments: "none", target: "es2022"})).code;
  if (file.endsWith(".css")) return (await transform(text, {loader: "css", minify: true})).code;
  return text;
}

export async function build(game, target, {full = false} = {}) {
  if (full && target !== "crazygames") throw new Error("--full is for CrazyGames only");
  const name = full ? "crazygames-full" : target, dir = join(OUT, game, name);
  rmSync(dir, {recursive: true, force: true});
  const files = closure(game);
  for (const file of files) {
    const src = join(PUBLIC, file), dest = join(dir, file);
    mkdirSync(dirname(dest), {recursive: true});
    if (!TEXT.test(file)) { cpSync(src, dest); continue; }
    let text = readFileSync(src, "utf8");
    text = file === `/${game}/index.html` ? page(text, game, target, full) : relink(text, file);
    writeFileSync(dest, await minify(text, file));
  }
  if (full) writeFileSync(join(dir, "portal-crazygames.js"), await minify(readFileSync(join(ROOT, "growth/scripts/portals/crazygames-full.js"), "utf8"), "x.js"));
  writeFileSync(join(dir, "index.html"), entry(game, GAMES[game].bg));
  const zip = join(OUT, game, `${game}-${name}.zip`);
  rmSync(zip, {force: true});
  execFileSync("zip", ["-qrX9", zip, "."], {cwd: dir});
  const size = listSize(dir);
  return {game, target: name, dir: relative(ROOT, dir), zip: relative(ROOT, zip), files: size.count, bytes: size.bytes, zipBytes: statSync(zip).size};
}

function listSize(dir) {
  let count = 0, bytes = 0;
  for (const e of readdirSync(dir, {withFileTypes: true, recursive: true})) if (e.isFile()) { count++; bytes += statSync(join(e.parentPath, e.name)).size; }
  return {count, bytes};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
  const full = args.includes("--full");
  const games = (opt("--game") || Object.keys(GAMES).join(",")).split(",");
  const targets = full ? ["crazygames"] : (opt("--target") || Object.keys(TARGETS).join(",")).split(",");
  for (const g of games) for (const t of targets) {
    if (!GAMES[g] || !TARGETS[t]) throw new Error(`unknown game or target: ${g} ${t}`);
    const r = await build(g, t, {full});
    console.log(`${r.zip}: ${r.files} files, ${(r.bytes / 1048576).toFixed(2)} MB unpacked, ${(r.zipBytes / 1048576).toFixed(2)} MB zipped`);
  }
}
