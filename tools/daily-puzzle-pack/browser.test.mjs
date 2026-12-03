// Run against a staged site: DAILY_BASE_URL=http://localhost:3000 node --test browser.test.mjs
// Playwright requires Chromium. Set DAILY_AXE_PATH to include WCAG contrast audits.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import test from "node:test";
import {dailyPuzzle, solveMaze, solveRescue} from "../../public/daily/puzzles.mjs";
import {GAMES, SAVE_KEY} from "../../public/daily/progress.mjs";

const playwright = createRequire(import.meta.url)("playwright");
const engine = process.env.DAILY_BROWSER ?? "chromium";
const launch = () => playwright[engine].launch(engine === "chromium"
  ? {executablePath: process.env.DAILY_CHROME || "/usr/bin/chromium", args: ["--no-sandbox"]} : {});
const base = process.env.DAILY_BASE_URL ?? "http://localhost:3000";
const axePath = process.env.DAILY_AXE_PATH;
const desktop = {width: 1280, height: 920};
const phone = {width: 390, height: 844};
const date = "2026-12-06";

async function open(browser, {viewport = desktop, reducedMotion = "no-preference", dark = false, dateKey = date} = {}) {
  const context = await browser.newContext({viewport, reducedMotion, isMobile: engine !== "firefox" && viewport.width < 500, hasTouch: viewport.width < 500});
  await context.route(/^https:\/\/(www\.googletagmanager\.com|www\.google-analytics\.com|www\.gstatic\.com)(\/|$)/, route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.setFixedTime(new Date(dateKey + "T16:00:00Z"));
  await page.addInitScript(({dark}) => {
    sessionStorage.setItem("nt-intro-seen", "1");
    if (dark) localStorage.setItem("network-tycoon-player-preferences-v1", '{"darkMode":true}');
    window.dailyAnimations = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.closest("#daily-pack")) window.dailyAnimations.push(this.className);
      return animate.apply(this, args);
    };
  }, {dark});
  await page.goto(base + "/", {waitUntil: "domcontentloaded"});
  await page.locator("#daily-open").click();
  await page.waitForSelector('#daily-games [data-game="match"]');
  return {context, page, errors};
}

async function audit(page, name) {
  const sizing = await page.evaluate(() => {
    const pack = document.querySelector("#daily-pack");
    return {
      viewport: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      undersize: [...pack.querySelectorAll("button")].filter(element => {
        const r = element.getBoundingClientRect();
        return r.width && r.height && (r.width < 24 || r.height < 24);
      }).map(element => element.getAttribute("aria-label") ?? element.textContent.trim())
    };
  });
  assert.ok(sizing.scrollWidth <= sizing.viewport + 1, `${name}: horizontal overflow ${JSON.stringify(sizing)}`);
  assert.deepEqual(sizing.undersize, [], `${name}: controls below WCAG 2.5.8 minimum`);
  if (await page.locator(".dp-maze-board").count()) {
    const maze = await page.locator(".dp-maze-board").evaluate(element => {
      const colors = getComputedStyle(element);
      const luminance = color => [0, 2, 4].map(offset => {
        const component = parseInt(color.trim().slice(offset + 1, offset + 3), 16) / 255;
        return component <= .04045 ? component / 12.92 : ((component + .055) / 1.055) ** 2.4;
      }).reduce((sum, component, index) => sum + component * [.2126, .7152, .0722][index], 0);
      const ratio = (foreground, background) => {
        const tones = [foreground, background].map(token => luminance(colors.getPropertyValue(token))).sort((a, b) => a - b);
        return (tones[1] + .05) / (tones[0] + .05);
      };
      return {
        wallPattern: getComputedStyle(element.querySelector(".dp-wall")).backgroundImage,
        wall: ratio("--dp-line", "--dp-surface"),
        patrol: ratio("--dp-negative", "--dp-negative-bg"),
        treats: ratio("--dp-gold", "--dp-gold-bg"),
        exit: ratio("--dp-positive", "--dp-positive-bg")
      };
    });
    assert.match(maze.wallPattern, /repeating-linear-gradient/);
    for (const [marker, contrast] of Object.entries(maze)) {
      if (marker !== "wallPattern") assert.ok(contrast >= 3, `${name}: ${marker} contrast was ${contrast}`);
    }
  }
  if (!axePath) return;
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({path: resolve(axePath)});
  const violations = await page.evaluate(async () => {
    const {violations} = await axe.run("#daily-pack", {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]}});
    return violations.map(violation => [violation.id, violation.nodes.map(node => [node.target, node.failureSummary])]);
  });
  assert.deepEqual(violations, [], `${name}: ${JSON.stringify(violations)}`);
}

const choice = (page, id) => page.locator(`#daily-games [data-game="${id}"]`).click();
const clickCell = (page, cell) => page.locator(`#daily-round [data-cell="${cell}"]`).evaluate(button => button.click());
const submit = page => page.locator('#daily-round [data-command="check"]').click();
const score = (page, key, game) => page.evaluate(({saveKey, key, game}) =>
  JSON.parse(localStorage.getItem(saveKey))?.days[key]?.[game], {saveKey: SAVE_KEY, key, game});
const result = page => page.locator("#daily-result h4");
const noAnimations = async page => {
  assert.equal(await page.locator("#daily-pack").getAttribute("data-motion"), "reduce");
  assert.equal(await page.locator("#daily-pack").evaluate(pack => pack.getAnimations({subtree: true}).length), 0);
  assert.equal(await page.locator(".dp-reaction-bits").count(), 0);
};

async function solve(page, id, key = date) {
  const model = dailyPuzzle(key, id);
  if (id === "match") {
    const skip = page.locator('[data-command="hide"]');
    if (await skip.isVisible()) await skip.click();
    for (const card of new Set(model.cards.map(card => card.id))) {
      const indexes = model.cards.flatMap((entry, index) => entry.id === card ? [index] : []);
      for (const index of indexes) await clickCell(page, index);
    }
  } else if (id === "tinker") {
    for (const [cell, part] of Object.entries(model.solution)) {
      if (model.fixed[cell]) continue;
      await page.locator(`[data-tool="${part.type}"]`).evaluate(button => button.click());
      for (let rotations = 0; rotations <= (part.direction + 3) % 4; rotations++) await clickCell(page, cell);
    }
    await submit(page);
  } else if (id === "flow") {
    for (const cell of model.path.slice(1, -1)) {
      const clicked = await page.locator(`#daily-round [data-cell="${cell}"]`).getAttribute("aria-label");
      assert.ok(clicked);
      for (let i = 0; i < (4 - model.turns[cell]) % 4; i++) await clickCell(page, cell);
    }
    await submit(page);
  } else if (id === "paws") {
    const moves = solveMaze(model);
    // Open with a keyboard move when possible, then exercise the onscreen controls.
    const first = moves[0];
    if (first >= 0) {
      await page.locator("#daily-round-title").focus();
      await page.keyboard.press(["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"][first]);
      moves.shift();
    }
    for (const move of moves) await page.locator(`[data-direction="${move}"]`).evaluate(button => button.click());
  } else {
    for (const cell of solveRescue(model)) await clickCell(page, cell);
  }
  await result(page).waitFor();
  assert.match(await result(page).textContent(), /finish!/);
  assert.equal((await score(page, key, id)).won, true);
}

test("Sunday: solve all five puzzles on a dark phone with system motion reduced", {timeout: 125000}, async () => {
  const browser = await launch();
  try {
    const {context, page, errors} = await open(browser, {viewport: phone, reducedMotion: "reduce", dark: true});
    assert.match(await page.locator("#daily-date").textContent(), /Sunday.*Maximum/);
    assert.equal(await page.locator(".games a.game").count(), 7);
    assert.equal(await page.locator("#daily-leaderboard li").count(), 11);
    await audit(page, "phone dark dashboard");
    await page.locator("#daily-avatar").click();
    assert.equal(await page.locator("#daily-avatar-dialog").evaluate(dialog => dialog.open), true);
    await audit(page, "phone dark avatar dialog");
    await page.getByRole("button", {name: "Kitty", exact: true}).click();
    assert.equal(await page.locator("#daily-avatar img").getAttribute("src"), "/paws/images/cat-black-sleek.webp");
    for (const {id} of GAMES) {
      await choice(page, id);
      await audit(page, `phone dark ${id}`);
      await solve(page, id);
      await noAnimations(page);
      await audit(page, `phone dark ${id} result`);
    }
    assert.match(await page.locator("#daily-summary").textContent(), /5\/5 solved/);
    assert.equal(await page.locator(".dp-streak").allTextContents().then(streaks => streaks.every(text => text === "1-day streak")), true);
    await page.reload({waitUntil: "domcontentloaded"});
    await page.locator("#daily-open").click();
    assert.match(await page.locator("#daily-summary").textContent(), /5\/5 solved/);
    assert.equal(await page.locator("#daily-avatar img").getAttribute("src"), "/paws/images/cat-black-sleek.webp");
    const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
    await choice(page, "flow");
    assert.match(await page.locator("#daily-round").textContent(), /Today’s gold result/);
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY), stored);
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    await browser.close();
  }
});

test("Monday: rank falls and climbs with results, animations honor the override and live system changes", {timeout: 75000}, async () => {
  const browser = await launch();
  try {
    const key = "2026-11-30";
    const {page, errors} = await open(browser, {dateKey: key, reducedMotion: "reduce"});
    assert.match(await page.locator("#daily-date").textContent(), /Monday.*Easy/);
    assert.equal(await page.locator("#daily-pack").getAttribute("data-motion"), "reduce");
    await audit(page, "desktop light dashboard");
    await page.locator("#daily-motion").selectOption("full");
    await choice(page, "tinker");
    await audit(page, "desktop light machine");
    await submit(page);
    await result(page).waitFor();
    assert.match(await page.locator("#daily-rank").textContent(), /^Down/);
    assert.equal(await page.locator(".dp-reaction-bits span").count(), 6);
    assert.equal(await page.locator(".dp-result-mascot").evaluate(node => getComputedStyle(node).animationDuration), "0.63s");
    assert.ok(await page.evaluate(() => window.dailyAnimations.some(name => name.includes("dp-rival"))));
    assert.equal((await score(page, key, "tinker")).won, false);
    await audit(page, "desktop light loss");
    await page.locator('[data-command="retry"]').click();
    await solve(page, "tinker", key);
    assert.match(await page.locator("#daily-rank").textContent(), /^Up/);
    assert.equal((await score(page, key, "tinker")).attempts, 2);
    assert.equal(await page.locator(".dp-reaction-bits span").count(), 14);
    await page.locator("#daily-motion").selectOption("reduce");
    assert.equal(await page.locator("#daily-pack").evaluate(pack => pack.getAnimations({subtree: true}).length), 0);
    await page.emulateMedia({reducedMotion: "no-preference"});
    assert.equal(await page.locator("#daily-pack").getAttribute("data-motion"), "reduce");
    await page.locator("#daily-motion").selectOption("system");
    assert.equal(await page.locator("#daily-pack").getAttribute("data-motion"), "full");
    await page.emulateMedia({reducedMotion: "reduce"});
    await page.waitForFunction(() => document.querySelector("#daily-pack").dataset.motion === "reduce");
    await choice(page, "flow");
    const cell = dailyPuzzle(key, "flow").path[1];
    const tile = page.locator(`[data-cell="${cell}"]`);
    const initial = await tile.getAttribute("aria-label");
    await tile.focus();
    await page.keyboard.press("Enter");
    const changed = await tile.getAttribute("aria-label");
    assert.notEqual(changed, initial);
    await submit(page);
    await result(page).waitFor();
    await noAnimations(page);
    await page.locator('[data-command="retry"]').click();
    assert.equal(await tile.getAttribute("aria-label"), changed);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test("midnight changes the board, retains an existing streak and leaves campaign saves alone", {timeout: 45000}, async () => {
  const browser = await launch();
  try {
    const monday = "2026-11-30";
    const tuesday = "2026-12-01";
    const {page} = await open(browser, {viewport: {width: 320, height: 700}, dateKey: monday, reducedMotion: "reduce"});
    const campaign = '{"sample":"campaign save"}';
    await page.evaluate(value => localStorage.setItem("matchGarden", value), campaign);
    await choice(page, "match");
    await audit(page, "320 px Match Garden");
    await solve(page, "match", monday);
    await page.locator('#daily-result [data-command="leave"]').click();
    await page.clock.setFixedTime(new Date("2026-12-01T05:00:00Z"));
    await page.evaluate(() => dispatchEvent(new Event("focus")));
    assert.match(await page.locator("#daily-date").textContent(), /Tuesday.*Gentle/);
    assert.match(await page.locator("#daily-summary").textContent(), /0\/5 solved/);
    assert.match(await page.locator('[data-game="match"] .dp-streak').textContent(), /1-day streak/);
    await choice(page, "match");
    await solve(page, "match", tuesday);
    assert.match(await page.locator('[data-game="match"] .dp-streak').textContent(), /2-day streak/);
    assert.equal(await page.evaluate(() => localStorage.getItem("matchGarden")), campaign);
  } finally {
    await browser.close();
  }
});
