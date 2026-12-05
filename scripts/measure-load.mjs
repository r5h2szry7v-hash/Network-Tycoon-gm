// First-load timing for a page of the built site, on a phone with a slow network and CPU.
//
//   node scripts/measure-load.mjs [/tycoon/] [--runs 5] [--fast] [--repeat [--no-sw]]
//
// Serves dist/ (building it if missing) or uses SITE_URL. Each run is a cold visit: empty cache and no
// service worker. With --repeat, each run is a return visit instead: the page is opened once, its
// service worker installs the offline copy, and the second visit is measured. --no-sw blocks the
// service worker, so the return visit has only the browser's HTTP cache. Throttling follows
// Lighthouse's mobile profile (150 ms round trip, 1.6 Mbps down, 4x CPU slowdown); --fast turns it off. Reports the median of each figure:
//   bytes       bytes over the network (compressed), all requests up to "ready"
//   dcl         DOMContentLoaded
//   fcp         first contentful paint
//   ready       for /tycoon/: the moment the game wires up its New Game button (the page is usable);
//               for other pages: the load event
import {launchBrowser, siteUrl} from "../tests/helpers/site.mjs";

const args = process.argv.slice(2);
const route = args.find(a => a.startsWith("/")) ?? "/tycoon/";
const runs = Number(args[args.indexOf("--runs") + 1]) || 5;
const fast = args.includes("--fast");
const repeat = args.includes("--repeat");
const noSw = args.includes("--no-sw");
const readyId = route.startsWith("/tycoon/") ? "home-new" : null;

const base = await siteUrl();
const browser = await launchBrowser();
const results = [];
try {
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true,
      serviceWorkers: repeat && !noSw ? "allow" : "block"});
    await context.addInitScript(id => {
      sessionStorage.setItem("nt-intro-seen", "1");
      window.__ready = null;
      if (!id) { addEventListener("load", () => { window.__ready = performance.now(); }); return; }
      const add = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (type, ...rest) {
        if (type === "click" && this.id === id && window.__ready === null) window.__ready = performance.now();
        return add.call(this, type, ...rest);
      };
    }, readyId);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    // Keep the site offline from third parties (fonts CDN, analytics). Not page.route: routing turns off
    // the browser's HTTP cache, which return visits need.
    await cdp.send("Network.setBlockedURLs", {urls: ["https://*"]});
    if (repeat) {
      await page.goto(base + route, {waitUntil: "load", timeout: 120000});
      if (!noSw) await page.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(r, 3000))));
      await page.goto("about:blank");
    } else {
      await cdp.send("Network.setCacheDisabled", {cacheDisabled: true});
    }
    if (!fast) {
      await cdp.send("Network.emulateNetworkConditions", {offline: false, latency: 150,
        downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8});
      await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4});
    }
    let bytes = 0;
    cdp.on("Network.loadingFinished", e => { bytes += e.encodedDataLength; });
    await page.goto(base + route, {waitUntil: "load", timeout: 120000});
    await page.waitForFunction(() => window.__ready !== null, null, {timeout: 120000});
    const t = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const fcp = performance.getEntriesByName("first-contentful-paint")[0];
      return {dcl: nav.domContentLoadedEventEnd, fcp: fcp?.startTime ?? NaN, ready: window.__ready};
    });
    results.push({bytes, ...t});
    await context.close();
  }
} finally { await browser.close(); }

const median = key => { const v = results.map(r => r[key]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
console.log(`${route} ${fast ? "unthrottled" : "slow 4G, 4x CPU"}, median of ${runs} ${repeat ? (noSw ? "return visits, HTTP cache only" : "return visits") : "cold loads"}`);
console.log(`  bytes ${Math.round(median("bytes") / 1024)} KB   dcl ${Math.round(median("dcl"))} ms   ` +
  `fcp ${Math.round(median("fcp"))} ms   ready ${Math.round(median("ready"))} ms`);
process.exit(0);
