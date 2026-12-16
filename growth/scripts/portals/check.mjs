#!/usr/bin/env node
// Plays each portal build inside an iframe, the way a portal shows it, and fails on anything a portal would reject.
//
//   node growth/scripts/portals/check.mjs [--target crazygames|itch|crazygames-full] [--game flow,match,paws] [--shots <dir>]
//
// The build is served on one origin (127.0.0.1) and framed by a page on another (localhost), like a portal's CDN.
// Two sizes: a phone (390x844, the game fills the screen) and a desktop (1280x800, the game in a 907x510 frame, one
// of CrazyGames' common sizes). For each it checks:
//   - a fresh load: nothing is fetched from another site, nothing is missing, no script errors, no link out of the
//     game is showing (itch's one "More games" link aside), and every save sits under the portal's prefix;
//   - a demo run (?demo=1) plays a level to the win screen.
// Screenshots of both go to --shots (default dist-portals/screens).
import {createServer} from "node:http";
import {mkdirSync, readFileSync, statSync} from "node:fs";
import {extname, join, normalize} from "node:path";
import {chromium} from "playwright";
import {GAMES, TARGETS} from "./build.mjs";

const ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const target = opt("--target", "crazygames"), games = opt("--game", Object.keys(GAMES).join(",")).split(",");
const shots = opt("--shots", join(ROOT, "dist-portals/screens"));
const prefix = TARGETS[target.replace("-full", "")].prefix;
const DEMO = {flow: 3, match: 2, paws: 1};
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json", ".mp3": "audio/mpeg"};

// A plain static server for dist-portals/, plus /probe.html: a bare page on the game's origin to read raw storage.
function serve(dir) {
  return new Promise(done => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (path === "/probe.html") { res.writeHead(200, {"content-type": "text/html"}); return res.end("<!doctype html><title>probe</title>"); }
      const file = normalize(join(dir, path.endsWith("/") ? path + "index.html" : path));
      try { if (!file.startsWith(dir) || !statSync(file).isFile()) throw 0; res.writeHead(200, {"content-type": TYPES[extname(file)] || "application/octet-stream"}); res.end(readFileSync(file)); }
      catch { res.writeHead(404); res.end("missing"); }
    });
    server.listen(0, "127.0.0.1", () => done(server));
  });
}
// The portal's own page: just the frame, sized like the portal shows it.
function host(src, w, h) {
  return createServer((req, res) => { res.writeHead(200, {"content-type": "text/html"}); res.end(`<!doctype html><style>html,body{margin:0;height:100%;background:#1c1a2e;display:grid;place-items:center}iframe{border:0;width:${w};height:${h}}</style><iframe src="${src}" allow="autoplay; fullscreen; gamepad" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-pointer-lock"></iframe>`); });
}

const SIZES = [{name: "phone", viewport: {width: 390, height: 844}, frame: ["100vw", "100vh"], mobile: true}, {name: "desktop", viewport: {width: 1280, height: 800}, frame: ["907px", "510px"], mobile: false}];
const files = await serve(join(ROOT, "dist-portals"));
const gamePort = files.address().port;
const browser = await chromium.launch();
mkdirSync(shots, {recursive: true});
let failed = 0;
const fail = (what, why) => { failed++; console.log(`  FAIL ${what}: ${why}`); };

for (const game of games) for (const size of SIZES) {
  const label = `${game} ${target} ${size.name}`;
  for (const demo of [false, true]) {
    const src = `http://127.0.0.1:${gamePort}/${game}/${target}/index.html${demo ? `?demo=1&level=${DEMO[game]}` : ""}`;
    const site = host(src, ...size.frame); await new Promise(r => site.listen(0, "localhost", r));
    const context = await browser.newContext({viewport: size.viewport, isMobile: size.mobile, hasTouch: size.mobile, deviceScaleFactor: 1});
    const page = await context.newPage(), problems = [];
    // The Full Launch build may load CrazyGames' own SDK (and whatever it loads from CrazyGames); nothing else.
    const sdkHost = h => target === "crazygames-full" && (h === "crazygames.com" || h.endsWith(".crazygames.com"));
    page.on("request", r => { const u = new URL(r.url()); if (!/^(data|blob):/.test(r.url()) && u.port !== String(gamePort) && u.port !== String(site.address().port) && !sdkHost(u.hostname)) problems.push("fetches another site: " + r.url()); });
    page.on("response", r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    page.on("pageerror", e => problems.push("script error: " + e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|Blocked autofocusing/.test(m.text())) problems.push("console error: " + m.text()); });
    await page.goto(`http://localhost:${site.address().port}/`);
    const frame = () => page.frames().find(f => f.url().includes(`/${game}/${target}/${game}/`));
    for (let i = 0; i < 100 && !frame(); i++) await page.waitForTimeout(100);
    const f = frame();
    if (!f) { fail(label, "the game page never opened"); await context.close(); site.close(); continue; }
    if (!demo) {
      await page.waitForTimeout(3500);
      // Links that would leave the game and can be seen.
      const out = await f.evaluate(() => [...document.querySelectorAll("a[href]")].filter(a => { const r = a.getBoundingClientRect(), s = getComputedStyle(a); if (!r.width || !r.height || s.visibility === "hidden" || s.display === "none" || a.closest("[hidden],dialog:not([open])")) return false; const u = new URL(a.href, location.href); return u.origin !== location.origin || u.pathname !== location.pathname; }).map(a => (a.dataset.ntOut !== undefined ? "[more-games] " : "") + a.textContent.trim().slice(0, 40) + " -> " + a.getAttribute("href")));
      const allowed = target === "itch" ? 1 : 0, moreGames = out.filter(t => t.startsWith("[more-games]"));
      if (out.length - moreGames.length > 0 || moreGames.length > allowed) fail(label, "links out of the game: " + out.join(" | "));
      await page.screenshot({path: join(shots, `${game}-${target}-${size.name}-start.png`)});
      // Play a little so the game saves, then read the origin's raw storage from a bare page.
      await f.locator("body").click({position: {x: 5, y: 5}}).catch(() => {});
      await page.waitForTimeout(800);
      const probe = await context.newPage(); await probe.goto(`http://127.0.0.1:${gamePort}/probe.html`);
      const keys = await probe.evaluate(() => Object.keys(localStorage)); await probe.close();
      const loose = keys.filter(k => !k.startsWith(prefix));
      if (loose.length) fail(label, "saves outside the prefix: " + loose.join(", "));
      if (!keys.length) fail(label, "nothing saved at all (expected the game's settings or progress)");
      console.log(`  ${label}: ${keys.length} saved keys, all under ${prefix}`);
    } else {
      const won = await f.locator(".nt-win-strip").first().waitFor({state: "visible", timeout: 45000}).then(() => true, () => false);
      if (!won) fail(label, "the demo didn't reach the win screen");
      await page.waitForTimeout(1200);
      await page.screenshot({path: join(shots, `${game}-${target}-${size.name}-win.png`)});
    }
    for (const p of [...new Set(problems)]) fail(label + (demo ? " demo" : ""), p);
    await context.close(); site.close();
  }
  console.log(`${label}: checked`);
}
await browser.close(); files.close();
console.log(failed ? `${failed} problem(s)` : "All portal checks passed");
process.exit(failed ? 1 : 0);
