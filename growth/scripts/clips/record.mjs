// Clip factory, step 1: film each game's demo mode (?demo=1) in Chromium at 1080x1920, with no manual capture.
//
//   node growth/scripts/clips/record.mjs                 this ISO week's clips from growth/clips/plan.json
//   node growth/scripts/clips/record.mjs --week 2026-52  another week
//   node growth/scripts/clips/record.mjs --only flow,paws --out /tmp/clips
//   node growth/scripts/clips/record.mjs --all           every entry in every pool (to check the plan)
//   SITE_URL=https://… node …                            film a deployed site instead of dist/ (built if missing)
//
// For each clip it writes <out>/<id>/raw.mp4 (30 fps, from Chrome's screencast frames at quality 90), hook.png (the hook
// line as a transparent banner) and clip.json (game, hook, caption, landing links, win_at: seconds into raw.mp4 when the
// win card showed). It also writes <out>/endcard.png and <out>/clips.json. Then growth/scripts/clips/finish.sh trims and
// packages each clip. Demo mode never reads or writes real saves (public/color-mode.js), so filming is safe anywhere.
import {spawnSync} from "node:child_process";
import {mkdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {ROOT, siteUrl} from "../../../tests/helpers/site.mjs";

const PLAN = JSON.parse(readFileSync(join(ROOT, "growth/clips/plan.json"), "utf8"));
const VIEW = {width: 432, height: 768, scale: 2.5}; // 1080x1920 device pixels
const CHANNELS = {tiktok: "social", youtube: "video", instagram: "social"}; // utm_medium per video channel, as growth/channels.md
const TAIL_MS = 3200, MAX_MS = 40000, MIN_CLIPS = 5; // fewer clips than MIN_CLIPS fails the week

const args = process.argv.slice(2), opt = name => { const i = args.indexOf("--" + name); return i >= 0 ? args[i + 1] : undefined; };

// The ISO week ("2026-51") holding a date; weekDays gives that week's Monday and a running week number.
export function isoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const year = d.getUTCFullYear(), week = Math.ceil(((d - Date.UTC(year, 0, 1)) / 864e5 + 1) / 7);
  return `${year}-${String(week).padStart(2, "0")}`;
}
function weekDays(week) {
  const [year, n] = week.split("-").map(Number), jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4); monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1) + (n - 1) * 7);
  return {monday, index: year * 53 + n};
}

// The clips for one week: plan.per_game entries from each game's pool, rotating by week, plus that Monday's Daily Pack puzzle
// (the first posting day: the Sunday workflow films the coming week).
export function clipsFor(week, plan = PLAN, all = false) {
  const {monday, index} = weekDays(week), clips = [];
  const links = (landing, campaign) => Object.fromEntries(Object.entries(CHANNELS).map(([source, medium]) =>
    [source, `${plan.site}${landing}?utm_source=${source}&utm_medium=${medium}&utm_campaign=${campaign}`]));
  for (const [game, g] of Object.entries(plan.games)) {
    const picks = all ? g.pool.map((_, i) => i) : [...Array(plan.per_game).keys()].map(k => (index * plan.per_game + k) % g.pool.length);
    for (const i of picks) {
      const e = g.pool[i], q = new URLSearchParams({demo: "1", level: String(e.level), ...(e.theme ? {theme: e.theme} : {})});
      clips.push({id: `${game}-${e.level}${e.theme ? "-" + e.theme : ""}`, game, name: g.name, route: `${g.route}?${q}`, level: e.level, theme: e.theme || null,
        hook: e.hook, caption: e.caption, landing_link: links(g.landing, game)});
    }
  }
  const d = plan.daily, date = monday.toISOString().slice(0, 10), h = d.hooks[index % d.hooks.length];
  clips.push({id: `daily-${date}`, game: "daily", name: d.name, route: `${d.route}?pack=${date}&demo=1`, puzzle_date: date, hook: h.hook, caption: h.caption,
    landing_link: links(d.landing, "daily")});
  return clips;
}

// The hook line as a transparent 1080-wide banner, and the 1080x1920 end card, drawn by the browser in the site's own fonts.
const page = (base, body, css) => `<!doctype html><html><head><meta charset="utf-8"><base href="${base}/"><link rel="stylesheet" href="fonts/fonts.css"><style>html,body{margin:0;background:transparent}${css}</style></head><body>${body}</body></html>`;
const esc = s => s.replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
async function drawHook(browser, base, text, file) {
  const p = await browser.newPage({viewport: {width: 1080, height: 600}});
  await p.goto(base + "/robots.txt"); // same origin as the site, so its fonts load
  await p.setContent(page(base, `<div class="hook"><span>${esc(text)}</span></div>`,
    `.hook{display:flex;justify-content:center;padding:150px 60px 0}.hook span{display:inline-block;max-width:900px;padding:34px 48px 40px;border-radius:48px;background:linear-gradient(180deg,#fffaf0,#ffe6b8);box-shadow:inset 0 -8px 0 #f0b75e,0 18px 40px #3a240a55;color:#3b2408;font:400 76px/1.08 'Lilita One',system-ui,sans-serif;text-align:center;letter-spacing:.5px}`));
  await p.evaluate(() => document.fonts.load("76px 'Lilita One'").then(() => document.fonts.ready));
  const box = await p.locator(".hook").boundingBox();
  await p.screenshot({path: file, omitBackground: true, clip: {x: 0, y: 0, width: 1080, height: Math.ceil(box.y + box.height + 30)}});
  await p.close();
}
async function drawEndCard(browser, base, file) {
  const p = await browser.newPage({viewport: {width: 1080, height: 1920}});
  await p.goto(base + "/robots.txt"); // same origin as the site, so its fonts load
  await p.setContent(page(base, `<main><img class="mark" src="images/brand/biscuit-bitten.webp" alt=""><h1>Play free at</h1><p>networktycoongames.com</p><div class="pups"><img src="images/companions/mack-cheer.webp" alt=""><img src="images/companions/pooch-cheer.webp" alt=""></div></main>`,
    `main{width:1080px;height:1920px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,#fffaf0,#ffe2b2 55%,#f6c27a);font-family:'Lilita One',system-ui,sans-serif;color:#3b2408;text-align:center}.mark{width:460px;height:460px;object-fit:contain;filter:drop-shadow(0 26px 30px #8a5a1060)}h1{margin:40px 0 0;font-weight:400;font-size:96px}p{margin:10px 0 0;padding:18px 40px 26px;border-radius:40px;background:#3b2408;color:#fff4dc;font-size:72px}.pups{display:flex;gap:30px;margin-top:70px}.pups img{width:330px;height:330px;object-fit:contain;filter:drop-shadow(0 18px 18px #5a3a0650)}`));
  await p.evaluate(() => Promise.all([document.fonts.load("96px 'Lilita One'"), ...[...document.images].map(i => i.decode().catch(() => {}))]));
  await p.screenshot({path: file});
  await p.close();
}

// Films one clip: Chrome's screencast frames until the win card has shown for TAIL_MS, then a 30 fps raw.mp4.
// view: the page size and pixel scale to film at (default VIEW, a 1080x1920 phone); also used for portal trailers.
export async function film(browser, base, clip, dir, view = VIEW) {
  const W = Math.round(view.width * view.scale), H = Math.round(view.height * view.scale);
  const context = await browser.newContext({viewport: {width: view.width, height: view.height}, deviceScaleFactor: view.scale, isMobile: view.mobile ?? true, hasTouch: view.mobile ?? true, colorScheme: "light", serviceWorkers: "block"});
  await context.route(url => !url.href.startsWith(base), r => r.abort()); // no Tag Manager or other outside calls
  const p = await context.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message));
  const cdp = await context.newCDPSession(p), frames = [];
  cdp.on("Page.screencastFrame", f => { frames.push({data: f.data, at: f.metadata.timestamp}); cdp.send("Page.screencastFrameAck", {sessionId: f.sessionId}).catch(() => {}); });
  await p.goto(base + clip.route, {waitUntil: "load"});
  await cdp.send("Page.startScreencast", {format: "jpeg", quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1});
  const t0 = Date.now(); let winAt = 0;
  while (Date.now() - t0 < MAX_MS) {
    await p.waitForTimeout(100);
    if (!winAt && await p.evaluate(() => !!document.querySelector(".nt-win-strip"))) winAt = Date.now();
    if (winAt && Date.now() - winAt > TAIL_MS) break;
  }
  await cdp.send("Page.stopScreencast");
  await context.close();
  if (!winAt) throw new Error(`${clip.id}: no win within ${MAX_MS / 1000}s ${errors.join("; ")}`);
  if (frames.length < 30) throw new Error(`${clip.id}: only ${frames.length} frames`);
  // Frames come when the page changes: give each one the time until the next, then let ffmpeg make constant 30 fps.
  const frameDir = join(dir, "frames"); mkdirSync(frameDir, {recursive: true});
  const end = frames.at(-1).at + 0.2, lines = ["ffconcat version 1.0"];
  frames.forEach((f, i) => { const name = `f${String(i).padStart(5, "0")}.jpg`; writeFileSync(join(frameDir, name), Buffer.from(f.data, "base64"));
    lines.push(`file '${name}'`, `duration ${((frames[i + 1]?.at ?? end) - f.at).toFixed(4)}`); });
  lines.push(`file 'f${String(frames.length - 1).padStart(5, "0")}.jpg'`);
  writeFileSync(join(frameDir, "list.ffconcat"), lines.join("\n") + "\n");
  const ff = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(frameDir, "list.ffconcat"),
    "-vf", `fps=30,scale=${W}:${H}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", join(dir, "raw.mp4")], {stdio: "inherit"});
  if (ff.status) throw new Error(`${clip.id}: ffmpeg failed`);
  rmSync(frameDir, {recursive: true, force: true});
  // Screencast timestamps are seconds since the epoch, like Date.now() / 1000.
  return {win_at: Math.max(0, +(winAt / 1000 - frames[0].at).toFixed(2)), seconds: +(end - frames[0].at).toFixed(2), frames: frames.length, errors};
}

async function main() {
  const week = opt("week") || isoWeek(), only = opt("only")?.split(","), out = resolve(opt("out") || join(ROOT, "growth/clips/out", week));
  const clips = clipsFor(week, PLAN, args.includes("--all")).filter(c => !only || only.includes(c.game));
  mkdirSync(out, {recursive: true});
  const base = (await siteUrl()).replace(/\/$/, ""), browser = await chromium.launch();
  try {
    await drawEndCard(browser, base, join(out, "endcard.png"));
    const done = [], skipped = [];
    for (const clip of clips) {
      const dir = join(out, clip.id); mkdirSync(dir, {recursive: true});
      await drawHook(browser, base, clip.hook, join(dir, "hook.png"));
      // A clip that never wins gets a second take (Paws mazes are new each time), then is left out, so the others still post.
      let took = null;
      for (let take = 1; take <= 2 && !took; take++) {
        try { took = await film(browser, base, clip, dir); } catch (e) { console.warn(`::warning::take ${take} of 2 failed: ${e.message}`); }
      }
      if (!took) { rmSync(dir, {recursive: true, force: true}); skipped.push(clip.id); continue; }
      writeFileSync(join(dir, "clip.json"), JSON.stringify({...clip, ...took}, null, 2) + "\n");
      console.log(`${clip.id}: ${took.seconds}s, win at ${took.win_at}s, ${took.frames} frames${took.errors.length ? ", page errors: " + took.errors.join("; ") : ""}`);
      done.push({...clip, ...took});
    }
    if (skipped.length) console.warn(`::warning::Left out after two takes: ${skipped.join(", ")}`);
    if (done.length < Math.min(MIN_CLIPS, clips.length)) throw new Error(`only ${done.length} of ${clips.length} clips filmed`);
    writeFileSync(join(out, "clips.json"), JSON.stringify({week, clips: done}, null, 2) + "\n");
    console.log(`Filmed ${done.length} clips for ${week} in ${out}`);
  } finally { await browser.close(); }
  process.exit(0); // the dist/ server started by siteUrl() would keep node running
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
