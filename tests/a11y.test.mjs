// Accessibility check with axe-core: every page, light and dark, on a phone. Fails on a serious or critical
// issue (WCAG 2.x A and AA rules) that is not in tests/a11y-baseline.json, the issues each page had when
// the check was added. Fix one and the test tells you to drop it from the baseline, so the list only shrinks.
//
//   node --test tests/a11y.test.mjs                       (serves dist/, building it if missing)
//   A11Y_UPDATE=1 node --test tests/a11y.test.mjs         rewrite the baseline from what the pages have now
import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";
import test from "node:test";
import {ROOT, launchBrowser, siteUrl} from "./helpers/site.mjs";

const base = await siteUrl();
const PAGES = ["/", "/daily/", "/tycoon/", "/paws/", "/flow/", "/match/", "/tinker/", "/tinker2/", "/rescue/", "/starlight/", "/tangle/", "/tycoon2/", "/privacy/"];
const BASELINE = `${ROOT}/tests/a11y-baseline.json`;
const AXE = readFileSync(`${ROOT}/node_modules/axe-core/axe.min.js`, "utf8");
const update = process.env.A11Y_UPDATE === "1";
const baseline = update ? {} : JSON.parse(readFileSync(BASELINE, "utf8"));

let browser;
test.before(async () => { browser = await launchBrowser(); });
test.after(async () => {
  await browser?.close();
  if (update) writeFileSync(BASELINE, JSON.stringify(baseline, null, 2) + "\n");
});

async function issues(route, colorScheme) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true,
    colorScheme, serviceWorkers: "block"});
  await context.route(/^https:\/\//, r => r.abort());
  await context.addInitScript(() => sessionStorage.setItem("nt-intro-seen", "1"));
  const page = await context.newPage();
  try {
    await page.goto(base + route, {waitUntil: "load"});
    await page.waitForTimeout(400);
    await page.addScriptTag({content: AXE});
    const found = await page.evaluate(async () => {
      const result = await axe.run(document, {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]}});
      return result.violations.filter(v => v.impact === "serious" || v.impact === "critical")
        .map(v => ({id: v.id, where: v.nodes.slice(0, 3).map(n => n.target.join(" ")).join(" | ")}));
    });
    return found;
  } finally { await context.close(); }
}

for (const route of PAGES) {
  test(`${route} has no new serious accessibility issues`, {timeout: 60000}, async () => {
    const found = {};
    for (const scheme of ["light", "dark"]) {
      for (const issue of await issues(route, scheme)) found[`${scheme}: ${issue.id}`] = issue.where;
    }
    const ids = Object.keys(found).sort();
    if (update) { baseline[route] = ids; return; }
    const known = baseline[route] ?? [];
    const fresh = ids.filter(id => !known.includes(id));
    const fixed = known.filter(id => !ids.includes(id));
    assert.deepEqual(fresh.map(id => `${id} at ${found[id]}`), [], `${route}: new serious accessibility issues`);
    assert.deepEqual(fixed, [], `${route}: fixed, so remove from tests/a11y-baseline.json`);
  });
}
