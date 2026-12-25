#!/usr/bin/env node
// Builds the Android app's web files: npm run build:app, then npx cap sync android.
//
// Output: www/ (gitignored), which Capacitor copies into the app. It holds only what the app needs, copied from public/:
//   - the home page, the shared files (scripts, fonts, icons, images) and the game folders listed in app/games.json;
//   - not the retired games, the search landing pages, social images, the offline worker or the install manifest.
// Every page gets four scripts first in its <head>: Capacitor's core, app-mode.js, storage-bridge.js and app-feel.js
// (haptics, background pause, bar colours; all in app/web/).
// They act only inside the app (Capacitor.isNativePlatform()), so public/ and the website are never changed.
// In www/ only:
//   - the home page's game list shows just the games in app/games.json;
//   - cloud-save.js is a do-nothing stand-in (Google and email sign-in can't run in a WebView);
//   - viewport-fit=cover is dropped, so Android keeps pages clear of the status and navigation bars;
//   - /feedback/ is a small page that opens the website in the phone's browser; /privacy/ ships in the app (app/games.json "pages").
// Last, it checks that every file a page names is in www/ and lists anything still loaded from the internet.
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from "node:fs";
import {dirname, join, posix, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PUBLIC = join(ROOT, "public"), WWW = join(ROOT, "www"), APP = join(ROOT, "app");
const SITE = "https://networktycoongames.com";
const {games, pages = []} = JSON.parse(readFileSync(join(APP, "games.json"), "utf8"));
// Game folders (listed on home) and other in-app pages (privacy); both copied and kept inside the app.
const DIRS = games.map(g => g.dir), INAPP = [...DIRS, ...pages];

// Folders every game shares. Any other top-level folder is a page of its own and ships only if app/games.json lists it.
const SHARED_DIRS = new Set(["fonts", "icons", "images"]);
// Site files the app never needs: the offline worker and its pages, the install manifest, search files, and the
// retired Network Tycoon's helpers and art (firebase.json leaves those off the website too).
const SKIP = new Set(["service-worker.js", "offline.html", "404.html", "manifest.webmanifest", "robots.txt", "sitemap.xml",
  "tycoon-companions.js", "map-touch-pan.js", "images/tycoon", "images/key-art/tycoon.webp",
  "images/companions/mack-rig.svg", "images/companions/pooch-rig.svg", "tinker2/editor.html", "match/garden.html", "match/garden.mjs", "match/garden-rules.mjs"]);
const TEXT = /\.(html|js|mjs|css|svg|json|webmanifest)$/;

// The scripts every app page loads first (before color-mode.js reads any saved setting).
const HEAD = '<script src="/app/capacitor.js"></script><script src="/app/app-mode.js"></script><script src="/app/storage-bridge.js"></script><script src="/app/app-feel.js"></script>';

function copyPublic() {
  rmSync(WWW, {recursive: true, force: true});
  mkdirSync(WWW, {recursive: true});
  for (const name of readdirSync(PUBLIC)) {
    const src = join(PUBLIC, name);
    if (statSync(src).isDirectory() && !SHARED_DIRS.has(name) && !INAPP.includes(name)) continue;
    if (SKIP.has(name)) continue;
    cpSync(src, join(WWW, name), {recursive: true, filter: s => !SKIP.has(relative(PUBLIC, s).split("\\").join("/"))});
  }
  for (const dir of INAPP) if (!existsSync(join(WWW, dir, "index.html"))) throw new Error(`app/games.json: public/${dir}/index.html not found`);
}

// The app's own scripts, and Capacitor's core as a plain script (window.Capacitor) since the site has no bundler.
function addAppScripts() {
  mkdirSync(join(WWW, "app"), {recursive: true});
  cpSync(join(ROOT, "node_modules/@capacitor/core/dist/capacitor.js"), join(WWW, "app/capacitor.js"));
  writeFileSync(join(WWW, "app/app-mode.js"), readFileSync(join(APP, "web/app-mode.js"), "utf8").replace("__GAMES__", JSON.stringify(INAPP)));
  cpSync(join(APP, "web/storage-bridge.js"), join(WWW, "app/storage-bridge.js"));
  cpSync(join(APP, "web/app-feel.js"), join(WWW, "app/app-feel.js"));
  cpSync(join(APP, "web/cloud-save.js"), join(WWW, "cloud-save.js"));
}

// A page that opens the website's version of itself in the phone's browser, with a way back to the games.
const outsidePage = (path, title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;padding:24px;text-align:center;font:600 1.05rem/1.45 'DM Sans',system-ui,sans-serif;background:#fff8ec;color:#3a2410}a{display:inline-block;padding:.7em 1.4em;border-radius:999px;background:#2f8dff;color:#fff;text-decoration:none;font-weight:800}a.back{background:none;color:#2f6b62}</style></head>
<body><main><h1 style="font-size:1.4rem">${title}</h1><p role="status">Opening in your browser…</p><p><a id="open" href="${SITE}${path}">Open ${title.toLowerCase()}</a></p><p><a class="back" href="/">Back to the games</a></p></main>
<script>document.getElementById("open").href = "${SITE}${path}" + location.search; setTimeout(() => window.NTApp?.openOutside(document.getElementById("open").href), 300);</script></body></html>`;

function addOutsidePages() {
  for (const [dir, title] of [["feedback", "Send feedback"]]) {
    mkdirSync(join(WWW, dir), {recursive: true});
    writeFileSync(join(WWW, dir, "index.html"), outsidePage(`/${dir}/`, title).replace("<head>", "<head>" + HEAD));
  }
}

function htmlFiles(dir = WWW) {
  return readdirSync(dir, {withFileTypes: true, recursive: true}).filter(e => e.isFile() && e.name.endsWith(".html")).map(e => join(e.parentPath, e.name));
}

function rewritePages() {
  for (const file of htmlFiles()) {
    if (file.includes(`${join(WWW, "feedback")}`)) continue;
    let html = readFileSync(file, "utf8");
    if (!/<head>/i.test(html)) continue;
    html = html.replace(/<head>/i, m => m + HEAD)
      .replace(/,\s*viewport-fit=cover/g, "")
      .replace(/<link rel="manifest"[^>]*>/g, "");
    if (file === join(WWW, "index.html")) html = homeList(html);
    writeFileSync(file, html);
  }
}

// The home page's game list keeps only the games in the app.
function homeList(html) {
  return html.replace(/<a class="gl-row [^"]*" href="\/([^/"]+)\/"[\s\S]*?<\/a>\n?/g, (row, dir) => DIRS.includes(dir) ? row : "");
}

// Every local file a text file names (the SKIP files are left out on purpose: app-mode.js turns off the worker) (absolute /x or relative ./x, ../x), like the portal builds' closure check.
const EXT = "js|mjs|css|webp|png|jpg|jpeg|svg|json|woff2?|mp3|ogg|wav|m4a|txt|ico|gif";
function check() {
  const missing = new Map(), online = new Map();
  for (const e of readdirSync(WWW, {withFileTypes: true, recursive: true})) {
    if (!e.isFile() || !TEXT.test(e.name)) continue;
    const file = join(e.parentPath, e.name), site = "/" + relative(WWW, file).split("\\").join("/");
    const text = readFileSync(file, "utf8");
    for (const [, p] of text.matchAll(new RegExp(`["'\`(=]\\s*((?:\\.{1,2}/|/)[A-Za-z0-9_\\-./]+?\\.(?:${EXT}))(?=[?#"'\`)\\s])`, "g"))) {
      if (p.startsWith("//")) continue;
      const path = p.startsWith("/") ? p : posix.normalize(posix.join(posix.dirname(site), p));
      if (!existsSync(join(WWW, path)) && !existsSync(join(PUBLIC, path))) continue; // not a real file reference
      if (!existsSync(join(WWW, path)) && !SKIP.has(path.slice(1))) (missing.get(path) || missing.set(path, new Set()).get(path)).add(site);
    }
    // Code or styles loaded from another site (links people tap are fine: those open the browser).
    for (const [, url] of text.matchAll(/(?:\bsrc=["']|\bimport\s*\(\s*["']|\bfrom\s*["']|url\(\s*["']?|\.src\s*=\s*["'])(https?:\/\/[^"')\s]+)/g)) {
      const host = new URL(url).host;
      (online.get(host) || online.set(host, new Set()).get(host)).add(site);
    }
  }
  return {missing, online};
}

function size(dir) {
  let count = 0, bytes = 0;
  for (const e of readdirSync(dir, {withFileTypes: true, recursive: true})) if (e.isFile()) { count++; bytes += statSync(join(e.parentPath, e.name)).size; }
  return {count, bytes};
}

copyPublic();
addAppScripts();
addOutsidePages();
rewritePages();
const {missing, online} = check();
const {count, bytes} = size(WWW);
console.log(`www/: ${games.length} games (${games.map(g => g.name).join(", ")}), ${count} files, ${(bytes / 1048576).toFixed(1)} MB`);
for (const [host, files] of online) console.log(`  needs the internet: ${host} (${[...files].slice(0, 4).join(", ")}${files.size > 4 ? ", …" : ""})`);
if (missing.size) {
  for (const [path, files] of missing) console.error(`  missing from www/: ${path} (named in ${[...files].slice(0, 3).join(", ")})`);
  process.exit(1);
}
