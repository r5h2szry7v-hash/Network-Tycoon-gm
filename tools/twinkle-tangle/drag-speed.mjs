// How smooth a drag is on a slow phone: opens a level in Chromium at phone size with the CPU slowed down,
// holds a lantern and moves it once a frame for 150 frames, and prints the time between frames.
// 16.7 ms is 60 frames a second; 33 ms is 30.
//
//   node tools/twinkle-tangle/drag-speed.mjs [level=120] [cpu slowdown=6] [full|light] [runs=3]
//
// Serves dist/ (building it if missing) the same way the browser tests do, or uses SITE_URL. Headless
// Chromium paints in software, so compare runs with each other rather than with a real phone.
/* global window, document, PointerEvent, requestAnimationFrame -- run inside the page by page.evaluate */
import {launchBrowser, siteUrl} from "../../tests/helpers/site.mjs";

const [level = 120, rate = 6, effects = "full", runs = 3] = process.argv.slice(2).map((v, i) => (i === 2 ? v : Number(v)));
const base = await siteUrl();
const browser = await launchBrowser();
const seasons = ["spring", "summer", "autumn", "winter"];
const save = {v: 2, level, unlocked: level, best: {}, introSeen: true, seasonsSeen: seasons, effects,
  ideasSeen: ["fixed", "colors", "obstacles", "stretch", "knots"]};
const results = [];
for (let run = 0; run < runs; run++) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 3, serviceWorkers: "block"});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(save => {
    sessionStorage.setItem("nt-intro-seen", "1");
    localStorage.setItem("twinkleTangle", save);
  }, JSON.stringify(save));
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await page.goto(base + "/tangle/");
  await page.waitForFunction(n => window.TwinkleTangle?.state()?.level === n, level);
  await page.waitForTimeout(300);
  await cdp.send("Emulation.setCPUThrottlingRate", {rate});
  const frames = await page.evaluate(n => new Promise(done => {
    const state = window.TwinkleTangle.state(), fixed = window.TangleRules.getLevel(n).fixed || [];
    const i = state.pos.findIndex((_, k) => !fixed.includes(k));
    const svg = document.getElementById("board"), lantern = document.querySelector(`#lanterns [data-i="${i}"]`);
    const toScreen = ([x, y]) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; };
    const send = (type, x, y, target) => target.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: y, pointerId: 7, pointerType: "touch", isPrimary: true}));
    const [x0, y0] = toScreen(state.pos[i]), out = [];
    send("pointerdown", x0, y0, lantern);
    let k = 0, last = performance.now();
    requestAnimationFrame(function step(t) {
      out.push(t - last); last = t; k++;
      send("pointermove", x0 + Math.sin(k / 8) * 120, y0 + Math.cos(k / 11) * 90, svg);
      if (k < 150) requestAnimationFrame(step);
      else { send("pointerup", 0, 0, svg); done(out.slice(3)); }
    });
  }), level);
  results.push(frames.reduce((a, b) => a + b, 0) / frames.length);
  frames.sort((a, b) => a - b);
  console.log(`run ${run + 1}: average ${results.at(-1).toFixed(1)} ms, median ${frames[frames.length >> 1].toFixed(1)}, slowest 10% ${frames[Math.floor(frames.length * 0.9)].toFixed(1)}`);
  await context.close();
}
console.log(`Level ${level}, CPU ${rate}x slower, ${effects} effects: ${(results.reduce((a, b) => a + b, 0) / results.length).toFixed(1)} ms a frame on average`);
await browser.close();
process.exit(0);
