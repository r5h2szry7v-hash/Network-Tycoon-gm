// Content-hashed code (scripts/hash_assets.py): pages load name.v-<hash>.js copies, which are cached for a
// year and answered by the service worker without asking the network.
//
//   node --test tests/caching.test.mjs   (serves dist/, building it if missing)
import assert from "node:assert/strict";
import test from "node:test";
import {launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();
const PAGES = ["/", "/daily/", "/tycoon/", "/paws/", "/flow/", "/match/", "/tinker/", "/tinker2/", "/rescue/", "/starlight/", "/tangle/", "/tycoon2/"];
const HASHED = /\.v-[0-9a-f]{10}\.(?:js|mjs|css)$/;

let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => { await browser?.close(); });

test("every page loads its own code under hashed names", {timeout: 60000}, async () => {
  for (const route of PAGES) {
    const context = await browser.newContext({serviceWorkers: "block"});
    await context.route(/^https:\/\//, r => r.abort());
    const page = await context.newPage();
    const plain = [];
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.origin === new URL(base).origin && /\.(?:js|mjs|css)$/.test(url.pathname) && !HASHED.test(url.pathname)
          && url.pathname !== "/service-worker.js") plain.push(url.pathname);
    });
    await page.goto(base + route, {waitUntil: "load"});
    await page.waitForTimeout(300);
    assert.deepEqual(plain, [], `${route} loaded code without a content hash`);
    await context.close();
  }
});

test("hashed code is immutable for a year; pages and unhashed code are revalidated", async () => {
  const html = await (await fetch(base + "/tycoon/")).text();
  const hashed = html.match(/\/tycoon\/js\/app\.v-[0-9a-f]{10}\.js/)?.[0];
  assert.ok(hashed, "the Tycoon page names its hashed app.js");
  const cache = async path => (await fetch(base + path, {method: "HEAD"})).headers.get("cache-control");
  assert.equal(await cache(hashed), "public, max-age=31536000, immutable");
  assert.match(await cache("/tycoon/"), /no-cache/);
  assert.match(await cache("/"), /no-cache/);
  assert.match(await cache("/tycoon/js/app.js"), /no-cache/, "the unhashed original stays for older pages");
});

test("on a return visit the service worker answers hashed code without the network", {timeout: 60000}, async () => {
  const context = await browser.newContext();
  await context.route(/^https:\/\//, r => r.abort());
  const page = await context.newPage();
  await page.goto(base + "/tinker2/", {waitUntil: "load"});
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({waitUntil: "load"});
  await page.waitForFunction(async () => !!await caches.match("/tinker2/"));
  const fromNetwork = [];
  context.on("request", request => {
    if (request.serviceWorker() && HASHED.test(new URL(request.url()).pathname)) fromNetwork.push(request.url());
  });
  await page.reload({waitUntil: "load"});
  await page.waitForTimeout(500);
  const loaded = await page.evaluate(() => performance.getEntriesByType("resource").map(e => e.name).filter(n => /\.v-[0-9a-f]{10}\./.test(n)));
  assert.ok(loaded.length > 3, "the page loaded hashed code");
  assert.deepEqual(fromNetwork, [], "hashed code came from the service worker's cache");
  // A hashed name this release no longer has (a page open across a deploy) falls back to the original.
  const stale = await page.evaluate(async () => (await fetch("/update-manager.v-0000000000.js")).status);
  assert.equal(stale, 200);
  await context.close();
});
