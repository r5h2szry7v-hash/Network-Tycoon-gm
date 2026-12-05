// Shared setup for browser tests: a served build of the site and a Chromium to drive it.
//
//   siteUrl()        SITE_URL if set (for example a preview channel); otherwise dist/ served by
//                    scripts/serve_dist.py on a free port, building dist/ first if it is missing.
//   launchBrowser()  Playwright's Chromium, or the binary in CHROME_PATH.
import {spawn, spawnSync} from "node:child_process";
import {existsSync} from "node:fs";
import {createServer} from "node:net";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const {chromium} = createRequire(import.meta.url)("playwright");

let served;

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const {port} = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(url, child, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`serve_dist.py exited with ${child.exitCode}`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

export async function siteUrl() {
  const fromEnv = process.env.SITE_URL ?? process.env.DAILY_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  served ??= (async () => {
    if (!existsSync(join(ROOT, "dist", "index.html"))) {
      const build = spawnSync("python3", ["scripts/build_site.py", "--skip-source-checks"], {cwd: ROOT, stdio: "inherit"});
      if (build.status) throw new Error("scripts/build_site.py failed");
    }
    const port = await freePort();
    const child = spawn("python3", ["scripts/serve_dist.py", "--port", String(port)], {cwd: ROOT, stdio: "ignore"});
    child.unref();
    process.on("exit", () => child.kill());
    const url = `http://localhost:${port}`;
    await waitFor(url + "/", child);
    return url;
  })();
  return served;
}

export function launchBrowser() {
  const executablePath = process.env.CHROME_PATH ?? process.env.DAILY_CHROME;
  return chromium.launch(executablePath ? {executablePath} : {});
}
