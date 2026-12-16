#!/usr/bin/env node
// Listing art for the portals: each game's cover in every size a portal asks for, made from the game's own painted
// art with its title set in the site's title font (Lilita One). Only the title is written on a cover (CrazyGames rule).
//
//   node growth/scripts/portals/covers.mjs [--game flow,match,paws]
//
// Writes growth/portals/<game>/covers/<name>.jpg (or .png where itch.io wants PNG). Great Flow has no painted key art,
// so its cover is a solved board, filmed crisp at 3x from the portal build's demo mode, standing in its painted garden
// with Pooch cheering beside it. Needs dist-portals/ built first (node growth/scripts/portals/build.mjs).
import {createServer} from "node:http";
import {mkdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {extname, join, normalize} from "node:path";
import {chromium} from "playwright";

const ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const games = opt("--game", "flow,match,paws").split(",");
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2"};

// Every size each portal asks for. CrazyGames: landscape 1920x1080, portrait 800x1200, square 800x800, plus the first
// frames of the two preview videos (1920x1080 and 1080x1620). itch.io: a 630x500 cover (PNG; it shows 315x250).
export const SIZES = {
  "crazygames-landscape": [1920, 1080], "crazygames-portrait": [800, 1200], "crazygames-square": [800, 800],
  "video-first-frame-landscape": [1920, 1080], "video-first-frame-portrait": [1080, 1620],
  "itch-cover": [630, 500]
};

// Serves public/ (art and fonts) and /board.png (Flow's filmed board) on one origin, so the page can use them.
function serve(extra) {
  return new Promise(done => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (extra[path]) { res.writeHead(200, {"content-type": TYPES[extname(path)]}); return res.end(extra[path]); }
      const file = normalize(join(ROOT, "public", path));
      try { if (!statSync(file).isFile()) throw 0; res.writeHead(200, {"content-type": TYPES[extname(file)] || "application/octet-stream"}); res.end(readFileSync(file)); }
      catch { res.writeHead(404); res.end(); }
    });
    server.listen(0, "127.0.0.1", () => done(server));
  });
}

// The title: chunky cream letters with a toffee outline and a soft drop, like the site's headings. Size in px.
const TITLE = `font-family:'Lilita One';color:#fff7e2;-webkit-text-stroke:var(--s) #5a2d0c;paint-order:stroke fill;text-shadow:0 calc(var(--s)*.9) 0 #5a2d0c,0 calc(var(--s)*1.6) calc(var(--s)*2) #2a120466;letter-spacing:.01em;line-height:.92;text-align:center;margin:0`;

// One cover. w,h: pixel size; art: how the painted picture fills it; title: lines and where they sit.
function coverHtml(game, w, h) {
  const tall = h > w * 1.2, square = !tall && h > w * .85, small = w < 700;
  const s = Math.round(Math.min(w, h) * (small ? .012 : .011));
  const T = {flow: ["Great Flow", "Expedition"], match: ["Match", "Garden"], paws: ["Pawprint", "Pursuit"]}[game];
  const fs = Math.round(Math.min(w * (tall ? .17 : square ? .15 : .085), h * (tall ? .11 : .15)) * (small ? 1.25 : 1));
  const title = `<h1 style="${TITLE};--s:${s}px;font-size:${fs}px;position:absolute;left:0;right:0;${game === "paws" && !tall ? "top:4%" : "top:5%"}">${T.join("<br>")}</h1>`;
  let scene;
  if (game === "match") scene = `<img src="/images/key-art/match.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${tall ? "38% 50%" : square ? "40% 50%" : "50% 60%"}">`;
  else if (game === "paws") scene = `<img src="/images/key-art/paws.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${tall ? "62% 50%" : square ? "60% 50%" : "50% 55%"}">`;
  else {
    // Flow: the garden, softly out of focus behind a crisp, tilted, glowing board, with Pooch cheering at its side.
    const board = Math.round(Math.min(w * (tall ? .78 : square ? .62 : .36), h * (tall ? .46 : square ? .55 : .62)));
    scene = `<img src="/flow/assets/toon/menu-hero.webp" style="position:absolute;inset:-3%;width:106%;height:106%;object-fit:cover;filter:blur(${Math.round(w / 260)}px) saturate(1.12) brightness(1.03)">
      <div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 62%,#fff8d066,transparent 60%)"></div>
      <div style="position:absolute;left:50%;top:${tall ? 61 : square ? 64 : 64}%;width:${board}px;height:${board}px;transform:translate(-50%,-50%) perspective(${board * 3}px) rotateX(14deg) rotateZ(-4deg);filter:drop-shadow(0 ${board / 22}px ${board / 18}px #0b3d3399) drop-shadow(0 0 ${board / 12}px #7ff3ff88)"><img src="/board.png" style="width:100%;height:100%;border-radius:${board / 20}px"></div>
      <img src="/images/companions/pooch-cheer.webp" style="position:absolute;width:${Math.round(board * (tall ? .5 : .62))}px;${tall ? "left:-2%;bottom:-1%" : "left:" + (square ? "-4%" : "12%") + ";bottom:-2%"};filter:drop-shadow(0 8px 10px #0004)">
      <img src="/images/companions/mack-wave.webp" style="position:absolute;width:${Math.round(board * (tall ? .5 : .62))}px;${tall ? "right:-2%;bottom:-1%" : "right:" + (square ? "-4%" : "12%") + ";bottom:-2%"};filter:drop-shadow(0 8px 10px #0004)">`;
  }
  const veil = `<div style="position:absolute;inset:0 0 auto;height:${tall ? 34 : 42}%;background:linear-gradient(#2a12043d,transparent)"></div>`;
  return `<!doctype html><html><head><link rel="stylesheet" href="/fonts/fonts.css"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#7fcf8a}</style></head><body><div style="position:relative;width:${w}px;height:${h}px;overflow:hidden">${scene}${veil}${title}</div></body></html>`;
}

// Films a solved Great Flow board from the portal build's demo (water running through every pipe) at 3x.
async function flowBoard(browser) {
  const files = await new Promise(done => {
    const s = createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, "http://x").pathname); const f = normalize(join(ROOT, "dist-portals", p.endsWith("/") ? p + "index.html" : p)); try { res.writeHead(200, {"content-type": TYPES[extname(f)] || "application/octet-stream"}); res.end(readFileSync(f)); } catch { res.writeHead(404); res.end(); } });
    s.listen(0, "127.0.0.1", () => done(s));
  });
  const page = await browser.newPage({viewport: {width: 430, height: 900}, deviceScaleFactor: 3});
  await page.goto(`http://127.0.0.1:${files.address().port}/flow/crazygames/index.html?demo=1&level=3`);
  await page.locator(".nt-win-strip").first().waitFor({state: "visible", timeout: 45000});
  await page.addStyleTag({content: "dialog,[role=dialog],.nt-win-strip,.juice-burst{display:none!important}"});
  await page.waitForTimeout(400);
  const shot = await page.locator("#pipe-grid").screenshot();
  await page.close(); files.close();
  return shot;
}

const browser = await chromium.launch();
const extra = {};
if (games.includes("flow")) extra["/board.png"] = await flowBoard(browser);
const server = await serve(extra), base = `http://127.0.0.1:${server.address().port}`;
for (const game of games) {
  const out = join(ROOT, "growth/portals", game, "covers");
  mkdirSync(out, {recursive: true});
  for (const [name, [w, h]] of Object.entries(SIZES)) {
    const page = await browser.newPage({viewport: {width: w, height: h}});
    await page.route(base + "/cover.html", r => r.fulfill({contentType: "text/html", body: coverHtml(game, w, h)}));
    await page.goto(base + "/cover.html");
    await page.evaluate(() => document.fonts.load("400 40px 'Lilita One'")); await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth));
    const png = name.startsWith("itch");
    const file = join(out, `${name}.${png ? "png" : "jpg"}`);
    writeFileSync(file, await page.screenshot(png ? {type: "png"} : {type: "jpeg", quality: 90}));
    console.log(`${file.replace(ROOT, "")}: ${w}x${h}`);
    await page.close();
  }
}
await browser.close(); server.close();
