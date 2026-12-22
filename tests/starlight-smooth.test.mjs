// Starlight Tracer smoothness (Dec 2026 rebuild): solve three puzzles by scripted touch drags on a 390 x 844 phone,
// once with the CPU slowed 4x and once at full speed, recording every animation frame, long tasks and how far the live
// line's end sits from the finger. Prints a frame-timing report (copied into each Starlight PR).
//   node --test tests/starlight-smooth.test.mjs   (serves dist/, building it if missing)
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";
import {solutionPoints, touchpad} from "./helpers/starlight.mjs";

const base = await siteUrl();
let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))] : 0; };

// Plays puzzles 1 to 3 (the third with one fast swipe per line) and returns the numbers for the play windows only:
// from the first touch until the win card is up.
async function play(throttle) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 3, serviceWorkers: "block"});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(() => {
    sessionStorage.setItem("nt-intro-seen", "1");
    window.__slPerf = {frames: [], gap: [], px: 0, py: 0};
    window.__slWatch = {on: false, frames: [], long: []};
    new PerformanceObserver(list => { for (const e of list.getEntries()) if (window.__slWatch.on) window.__slWatch.long.push(Math.round(e.duration)); }).observe({type: "longtask", buffered: false});
    const loop = t => { if (window.__slWatch.on) window.__slWatch.frames.push(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base + "/starlight/", {waitUntil: "load"});
  await page.waitForTimeout(1200);
  const cdp = await context.newCDPSession(page);
  if (throttle) await cdp.send("Emulation.setCPUThrottlingRate", {rate: throttle});
  const t = await touchpad(context, page), out = {intervals: [], long: [], gap: []};
  try {
    for (const n of [1, 2, 3]) {
      if (n > 1) { await page.evaluate(n => window.StarlightGame.show(n), n); await page.waitForTimeout(300); await page.waitForFunction(() => !document.getElementById("board").getAnimations().length); }
      const pts = await solutionPoints(page);
      if (process.env.SL_DEBUG) console.log(n, await page.evaluate(p => { const e = document.elementFromPoint(p.x, p.y); return e.tagName + "#" + e.id + " board " + JSON.stringify(document.getElementById("board").getBoundingClientRect()) + " say " + JSON.stringify(document.getElementById("say").getBoundingClientRect()) + document.getElementById("board").style.transform + getComputedStyle(document.getElementById("board")).transform; }, pts[0]));
      await page.evaluate(() => { window.__slWatch.frames = []; window.__slWatch.long = []; window.__slPerf.gap = []; window.__slWatch.on = true; });
      await t.drag(pts, n === 3 ? {steps: 2, wait: 8} : {steps: 10, wait: 8});
      // Wait inside the page: page.waitForSelector would first load Playwright's own script into it, about 30 ms of work at
      // 4x slowdown in the middle of the frames being measured.
      const shown = await page.evaluate(() => new Promise(done => { const t0 = performance.now(), look = () => document.querySelector("#win.show") ? setTimeout(() => done(true), 700) : performance.now() - t0 > 8000 ? done(false) : setTimeout(look, 50); look(); }));
      if (!shown) throw new Error("puzzle " + n + " " + JSON.stringify(await page.evaluate(() => window.StarlightGame.state())) + " " + JSON.stringify(pts));
      const got = await page.evaluate(() => { window.__slWatch.on = false; const f = window.__slWatch.frames; return {intervals: f.slice(1).map((x, i) => x - f[i]), long: window.__slWatch.long, gap: window.__slPerf.gap}; });
      out.intervals.push(...got.intervals); out.long.push(...got.long); out.gap.push(...got.gap);
      assert.equal((await page.evaluate(() => window.StarlightGame.state())).solved, true, "puzzle " + n + " solved");
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  return out;
}

test("Starlight stays smooth: frame timing at 4x CPU slowdown and at full speed, no long tasks, line glued to the finger", {timeout: 120000}, async () => {
  const slow = await play(4), fast = await play(0);
  const report = {
    "4x CPU: frames": slow.intervals.length, "4x CPU: p95 interval ms": +pct(slow.intervals, 95).toFixed(1), "4x CPU: frames over 34 ms": slow.intervals.filter(x => x > 34).length,
    "full speed: frames": fast.intervals.length, "full speed: p99 interval ms": +pct(fast.intervals, 99).toFixed(1),
    "long tasks (>50 ms), first touch to win card": slow.long.length + fast.long.length,
    "line end vs finger, max board units": +Math.max(0, ...slow.gap, ...fast.gap).toFixed(2), "line samples": slow.gap.length + fast.gap.length};
  console.log("Starlight frame-timing report\n" + Object.entries(report).map(([k, v]) => `  ${k}: ${v}`).join("\n"));
  assert.ok(slow.intervals.length > 60 && fast.intervals.length > 60, "enough frames measured");
  assert.ok(report["4x CPU: p95 interval ms"] <= 18, "p95 at 4x slowdown");
  assert.equal(report["4x CPU: frames over 34 ms"], 0, "no frame over 34 ms at 4x slowdown");
  assert.ok(report["full speed: p99 interval ms"] <= 17, "p99 at full speed");
  assert.equal(report["long tasks (>50 ms), first touch to win card"], 0, "no long tasks while playing");
  assert.ok(report["line samples"] > 50, "the live line was drawn while dragging");
  assert.ok(report["line end vs finger, max board units"] <= 1, "the line end stays on the finger");
});
