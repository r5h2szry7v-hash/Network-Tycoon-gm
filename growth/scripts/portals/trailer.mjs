#!/usr/bin/env node
// Portal preview videos ("trailers"): real play, filmed from each portal build's demo mode with the clip factory's
// recorder (growth/scripts/clips/record.mjs), in the two shapes CrazyGames asks for. Its rules, followed here:
// 15-20 seconds, under 50 MB, landscape 1920x1080 and portrait 1080x1620 (2:3), no sound, no words or logos laid on
// top, no black bars, no mouse pointer, and the static cover as the first frame.
//
//   node growth/scripts/portals/trailer.mjs [--game flow,match,paws]
//
// Each trailer: the cover for 1.2 s, then two levels, each ending on its win (the last ~8 s of each run).
// Writes growth/portals/<game>/trailer-landscape.mp4 and trailer-portrait.mp4. Needs dist-portals/ and the covers.
import {spawnSync} from "node:child_process";
import {createServer} from "node:http";
import {existsSync, mkdirSync, readFileSync, rmSync, statSync} from "node:fs";
import {extname, join, normalize} from "node:path";
import {chromium} from "playwright";
import {film} from "../clips/record.mjs";

const ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const games = opt("--game", "flow,match,paws").split(",");
// Two runs per game: different places, themes and mazes, each solved by the game's own demo.
const RUNS = {flow: ["level=51", "level=101"], match: ["level=2&theme=ocean", "level=4&theme=space"], paws: ["level=2", "level=9"]};
// Page sizes filmed: a 1280x720 desktop for landscape, a 432x648 phone for portrait.
const SHAPES = {landscape: {width: 1280, height: 720, scale: 1.5, mobile: false}, portrait: {width: 432, height: 648, scale: 2.5, mobile: true}};
const COVER_S = 1.2, FADE_S = .35, RUN_MAX = 8.4, AFTER_WIN = 1.8;
// Seconds of celebration a game plays before its win card (Paws: the "Hooray!" pup). The first run cuts away early
// in it, so the trailer stays mostly play; the last run ends on the win card.
const CHEER = {flow: 0, match: 0, paws: 2.6};
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2"};

const server = await new Promise(done => {
  const s = createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, "http://x").pathname); const f = normalize(join(ROOT, "dist-portals", p)); try { if (!statSync(f).isFile()) throw 0; res.writeHead(200, {"content-type": TYPES[extname(f)] || "application/octet-stream"}); res.end(readFileSync(f)); } catch { res.writeHead(404); res.end(); } });
  s.listen(0, "127.0.0.1", () => done(s));
});
const base = `http://127.0.0.1:${server.address().port}`;
const ff = a => { const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...a], {stdio: "inherit"}); if (r.status) throw new Error("ffmpeg failed"); };
const browser = await chromium.launch();
try {
  for (const game of games) for (const [shape, view] of Object.entries(SHAPES)) {
    const W = view.width * view.scale, H = view.height * view.scale, work = join(ROOT, "dist-portals/trailers", game, shape);
    rmSync(work, {recursive: true, force: true}); mkdirSync(work, {recursive: true});
    const cover = join(ROOT, "growth/portals", game, "covers", `video-first-frame-${shape}.jpg`);
    if (!existsSync(cover)) throw new Error(`missing ${cover}: run covers.mjs first`);
    // Film both runs, then keep the stretch that ends just after each win.
    const parts = [];
    for (const [i, q] of RUNS[game].entries()) {
      const dir = join(work, "run" + i); mkdirSync(dir, {recursive: true});
      const took = await film(browser, base, {id: `${game}-${shape}-${i}`, route: `/${game}/crazygames/${game}/index.html?demo=1&${q}`}, dir, view);
      const last = i === RUNS[game].length - 1, end = Math.min(took.seconds, last ? took.win_at + AFTER_WIN : took.win_at - CHEER[game] + .9), start = Math.max(0, end - RUN_MAX);
      parts.push({file: join(dir, "raw.mp4"), start, len: end - start});
    }
    // Cover, then run 1, then run 2, joined with short cross-fades. Silent, H.264, plays as it downloads.
    const total = COVER_S + parts.reduce((t, p) => t + p.len, 0) - 2 * FADE_S;
    const pad = Math.max(0, 15 - total); // a short run: hold the last win a little longer
    const out = join(ROOT, "growth/portals", game, `trailer-${shape}.mp4`);
    ff(["-loop", "1", "-t", String(COVER_S), "-i", cover,
      ...parts.flatMap(p => ["-ss", p.start.toFixed(2), "-t", p.len.toFixed(2), "-i", p.file]),
      "-filter_complex",
      `[0:v]scale=${W}:${H},setsar=1,fps=30,format=yuv420p,settb=AVTB[c];` +
      parts.map((p, i) => `[${i + 1}:v]scale=${W}:${H},setsar=1,fps=30,format=yuv420p,settb=AVTB${i === parts.length - 1 && pad ? `,tpad=stop_mode=clone:stop_duration=${pad.toFixed(2)}` : ""}[v${i}]`).join(";") + ";" +
      `[c][v0]xfade=transition=fade:duration=${FADE_S}:offset=${(COVER_S - FADE_S).toFixed(2)}[a];` +
      `[a][v1]xfade=transition=fade:duration=${FADE_S}:offset=${(COVER_S + parts[0].len - 2 * FADE_S).toFixed(2)}[v]`,
      "-map", "[v]", "-an", "-t", "20", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);
    const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height", "-of", "csv=p=0", out], {encoding: "utf8"}).stdout.trim().replace(/\n/g, " ");
    console.log(`${out.replace(ROOT, "")}: ${probe} (${(statSync(out).size / 1048576).toFixed(1)} MB)`);
  }
} finally { await browser.close(); server.close(); }
process.exit(0);
