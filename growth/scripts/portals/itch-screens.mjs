#!/usr/bin/env node
// itch.io screenshots: real frames from each game's itch build, at the size the itch page embeds it.
//
//   node growth/scripts/portals/itch-screens.mjs [--game flow,match,paws]
//
// itch.io takes screenshots of any size and suggests 3 to 5 (itch.io/docs/creators/getting-started). These are 4:3,
// the 960x720 embed set in growth/portals/<game>/itch.md, filmed at 2x (1920x1440 JPEG at quality 90):
//   1 the first screen, 2 a level in play, 3 the win card (both from the build's demo mode, ?demo=1),
//   4 a level in play on a phone (390x844 at 2x, portrait, as itch's "Mobile friendly" fullscreen shows it).
// The small "More games" link is hidden in the shots so they show only the game.
// Writes growth/portals/<game>/screenshots/itch-<n>.jpg. Needs dist-portals/ built first (build.mjs).
import {createServer} from "node:http";
import {mkdirSync, readFileSync, statSync} from "node:fs";
import {extname, join, normalize} from "node:path";
import {chromium} from "playwright";
import {GAMES} from "./build.mjs";

const ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const games = opt("--game", Object.keys(GAMES).join(",")).split(",");
// The demo level each game films best on (the same as check.mjs) and how long into the demo a level looks "in play".
const DEMO = {flow: {level: 3, mid: 2200}, match: {level: 2, mid: 2600}, paws: {level: 1, mid: 3200}};
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json", ".mp3": "audio/mpeg"};
const HIDE = "a[data-nt-out]{display:none!important}";

// A plain static server for dist-portals/.
function serve(dir) {
  return new Promise(done => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname), file = normalize(join(dir, path.endsWith("/") ? path + "index.html" : path));
      try { if (!file.startsWith(dir) || !statSync(file).isFile()) throw 0; res.writeHead(200, {"content-type": TYPES[extname(file)] || "application/octet-stream"}); res.end(readFileSync(file)); }
      catch { res.writeHead(404); res.end(); }
    });
    server.listen(0, "127.0.0.1", () => done(server));
  });
}

const server = await serve(join(ROOT, "dist-portals")), port = server.address().port;
const browser = await chromium.launch();
// Opens the game's itch build in a fresh browser and returns the page once the game is up.
async function open(game, query, size) {
  const context = await browser.newContext({viewport: size.viewport, deviceScaleFactor: 2, isMobile: !!size.mobile, hasTouch: !!size.mobile});
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/${game}/itch/index.html${query}`);
  await page.waitForURL(`**/${game}/itch/${game}/index.html*`);
  await page.addStyleTag({content: HIDE});
  return {page, context};
}
const DESKTOP = {viewport: {width: 960, height: 720}}, PHONE = {viewport: {width: 390, height: 844}, mobile: true};

for (const game of games) {
  const out = join(ROOT, "growth/portals", game, "screenshots"), d = DEMO[game], demo = `?demo=1&level=${d.level}`;
  mkdirSync(out, {recursive: true});
  let {page, context} = await open(game, "", DESKTOP);
  await page.waitForTimeout(3500); await page.screenshot({path: join(out, "itch-1.jpg"), quality: 90}); await context.close();
  ({page, context} = await open(game, demo, DESKTOP));
  await page.waitForTimeout(d.mid); await page.screenshot({path: join(out, "itch-2.jpg"), quality: 90});
  await page.locator(".nt-win-strip").first().waitFor({state: "visible", timeout: 45000});
  await page.waitForTimeout(2600); await page.screenshot({path: join(out, "itch-3.jpg"), quality: 90}); await context.close();
  ({page, context} = await open(game, demo, PHONE));
  await page.waitForTimeout(d.mid); await page.screenshot({path: join(out, "itch-4.jpg"), quality: 90}); await context.close();
  console.log(`growth/portals/${game}/screenshots/: itch-1.jpg to itch-4.jpg`);
}
await browser.close(); server.close();
