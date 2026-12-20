// node --test tools/daily-puzzle-pack/browser.test.mjs   (serves dist/; SITE_URL=<url> tests a running site instead)
// DAILY_AXE_PATH=/path/to/axe.min.js adds an accessibility audit of the dashboard.
import assert from "node:assert/strict";
import test from "node:test";
import {resolve} from "node:path";
import {GAMES, SAVE_KEY, readProgress, recordResult} from "../../public/daily/progress.mjs";
import {flowFixture, pawsFixture, rescueFixture} from "./native-fixtures.mjs";
import {launchBrowser, siteUrl} from "../../tests/helpers/site.mjs";

const base = await siteUrl();
const axePath = process.env.DAILY_AXE_PATH;
const sunday = "2026-12-06", monday = "2026-11-30";
const phone = {width: 390, height: 844};
const desktop = {width: 1280, height: 920};
const campaign = {
  match: "matchGarden", tinker: "tinkerFactory2", paws: "pawprintPursuit",
  flow: "greatFlowExpedition", rescue: "critterRescue.campaignWins"
};
const launch = launchBrowser;

async function frame(browser, {viewport = desktop, reducedMotion = "no-preference", dark = true, date = sunday} = {}) {
  const context = await browser.newContext({viewport, reducedMotion, colorScheme: dark ? "dark" : "light",
    isMobile: viewport.width < 500, hasTouch: viewport.width < 500});
  await context.route(/^https:\/\//, route => route.abort());
  await context.addInitScript(({dark, date, reduce}) => {
    const real = Date;
    const now = real.now.bind(real);
    const initial = now();
    const timestamp = +new real(date + "T16:00:00Z");
    const fixed = () => timestamp + now() - initial;
    window.Date = class extends real {
      constructor(...args) { super(...(args.length ? args : [fixed()])); }
      static now() { return fixed(); }
    };
    sessionStorage.setItem("nt-intro-seen", "1");
    // The device's reduced-motion setting is not read (Dec 2026): a reduced-motion run also picks the pack's Reduced motion.
    if (reduce && !localStorage.getItem("nt-daily-motion-v1")) localStorage.setItem("nt-daily-motion-v1", "reduce");
    if (!localStorage.getItem("network-tycoon-player-preferences-v1")) {
      localStorage.setItem("network-tycoon-player-preferences-v1", JSON.stringify({darkMode: dark}));
    }
    window.rankAnimations = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, timing) {
      if (this.classList?.contains("dp-rival")) window.rankAnimations.push([this.dataset.player, timing.duration]);
      return animate.call(this, frames, timing);
    };
  }, {dark, date, reduce: reducedMotion === "reduce"});
  const page = await context.newPage();
  page.setDefaultTimeout(11000);
  return {context, page};
}

async function dashboard(page) {
  await page.goto(base + "/daily/", {waitUntil: "domcontentloaded"});
  await page.locator("[data-game=match]").waitFor();
}
async function auditDashboard(page, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), label);
  if (!axePath) return;
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({path: resolve(axePath)});
  const violations = await page.evaluate(async () => (await axe.run("#daily-pack", {
    runOnly: {type: "tag", values: ["wcag2a","wcag2aa","wcag21aa","wcag22aa"]}
  })).violations.map(rule=>[rule.id,rule.nodes.map(node=>node.target)]));
  assert.deepEqual(violations, [], label);
}
async function choose(page, game, day) {
  // The Daily "tinker" puzzle is played in the rebuilt Tinker Factory (/tinker2/, Dec 2026).
  await Promise.all([page.waitForURL(base + "/" + ({tinker: "tinker2"}[game] || game) + "/?pack=" + day), page.locator(`[data-game="${game}"]`).click()]);
  await page.waitForFunction(game => document.documentElement.dataset.dailyGame === game, game);
}
async function intoPack(page, locator) {
  await Promise.all([page.waitForURL(url => url.pathname === "/daily/"), locator.click()]);
}
function result(page, day, game) {
  return page.evaluate(({key,day,game}) => JSON.parse(localStorage.getItem(key))?.days[day]?.[game], {key:SAVE_KEY,day,game});
}
const click = locator => locator.evaluate(button => button.click());

async function winMatch(page) {
  const cards = page.locator("#board .card:not(.wildflower)");
  await cards.first().waitFor();
  const faces = await cards.locator(".face.front").evaluateAll(fronts => fronts.map(front => front.dataset.face));
  const pairs = new Map();
  faces.forEach((face,index) => pairs.set(face, [...(pairs.get(face) ?? []), index]));
  assert.ok([...pairs.values()].every(pair=>pair.length===2));
  for (const pair of pairs.values()) for (const index of pair) await click(cards.nth(index));
  await page.getByRole("heading",{name:"Beautifully matched!"}).waitFor();
  await intoPack(page, page.getByRole("button",{name:"Daily Pack",exact:true}));
  return faces;
}

// The day's machine (rules.js daily()): place its stored answer through the page's hooks, press Go, then back to the pack.
async function winTinker(page) {
  await page.waitForFunction(() => window.Tinker2?.state().phase === "build");
  assert.ok(await page.evaluate(() => window.Tinker2.level().spare && window.Tinker2.level().hand[window.Tinker2.level().spare] === 1), "the day's machine has a spare part");
  await page.evaluate(() => window.Tinker2.level().answer.forEach((a, i) => a && window.Tinker2.put(i, a.type, a.flip)));
  await page.locator("#btn-go").click();
  await page.locator("#w-daily").waitFor({timeout: 30000});
  assert.match(await page.locator(".tk-kick").textContent(), /Daily machine/);
  await intoPack(page, page.locator("#w-daily"));
}

async function winFlow(page, date) {
  const {cfg,initial} = flowFixture(date);
  for (const [index, rotation] of Object.entries(cfg.solution)) {
    const tile = initial[index];
    const count = tile.kind === "gate" ? 1 : (rotation - tile.rot + 4) % 4;
    const pipe = page.locator(`.pipe[data-index="${index}"]`);
    for (let turn=0;turn<count;turn++) await click(pipe);
  }
  await page.locator("#test-button").click();
  await page.locator("#result-modal").waitFor({timeout: 18000});
  assert.ok(await page.locator("#hero-scene.world-awake").count());
  assert.match(await page.locator("#result-copy").textContent(), /^Water home in \d+ turns?\.$/);
  await intoPack(page, page.locator("#result-button"));
}

async function winRescue(page, date) {
  const puzzle = rescueFixture(date);
  const cells = page.locator("#board .cell");
  await click(cells.nth(puzzle.start));
  for (const [i, cell] of puzzle.grid.entries()) {
    if (!cell.hazard && i !== puzzle.start) await click(cells.nth(i));
  }
  await page.locator("#winDialog[open]").waitFor({timeout:18000});
  assert.equal(await page.locator("#rescuedAnimals .rescued-animal").count(), 3);
  await intoPack(page, page.locator("#winNext"));
}

// Arrow-key route that wins a Daily Paws maze: each goal item (in Fetch, each toy then back to the
// basket at the start), then the key if a gate guards the exit, then the exit. Cats are treated as
// walls, and the gate stays shut until the key is in hand.
function mazeRoute(model) {
  const key = (x,y) => x + "," + y, cats = new Set(model.cats.map(({x,y})=>key(x,y)));
  const gates = new Set((model.gates ?? []).map(({x,y})=>key(x,y)));
  const goalType = {treats:"treat",toys:"toy",fetch:"toy",bells:"bell"}[model.objective];
  const goals = model.items.filter(([,type])=>type===goalType).map(([cell])=>cell);
  const bed = model.bed ? key(model.bed.x, model.bed.y) : null;
  const targets = model.objective === "fetch" && bed ? goals.flatMap(cell => [cell, bed]) : [...goals];
  const keyCell = model.items.find(([,type])=>type==="key")?.[0];
  if (gates.size && keyCell) targets.push(keyCell);
  targets.push(key(model.exit.x,model.exit.y));
  let from = model.player, hasKey = !gates.size;
  const moves = [];
  for (const goal of targets) {
    const queue = [{...from, moves:[]}], seen = new Set([key(from.x,from.y)]);
    let reached;
    for (const cell of queue) {
      if (key(cell.x,cell.y)===goal) { reached=cell; break; }
      for (const [dx,dy,dir] of [[0,-1,"ArrowUp"],[1,0,"ArrowRight"],[0,1,"ArrowDown"],[-1,0,"ArrowLeft"]]) {
        const x=cell.x+dx,y=cell.y+dy,id=key(x,y);
        if(model.grid[y]?.[x]!==0||cats.has(id)||seen.has(id)||(!hasKey&&gates.has(id))) continue;
        seen.add(id);
        queue.push({x,y,moves:[...cell.moves,dir]});
      }
    }
    if (!reached) return null;
    moves.push(...reached.moves);
    if (goal === keyCell) hasKey = true;
    from=reached;
  }
  return moves;
}

test("home tile opens the Daily Pack with 15 avatars and the native game routes", {timeout:45000}, async () => {
  const browser = await launch();
  try {
    const {page} = await frame(browser,{viewport:phone,reducedMotion:"reduce"});
    await page.goto(base + "/",{waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#all-games .gl-row").count(),8);
    assert.equal(await page.locator("#daily-games").count(),0);
    await intoPack(page, page.locator("#daily-open"));
    const pop = page;
    await pop.locator("#daily-avatar").click();
    assert.equal(await pop.locator("[data-avatar]").count(), 15);
    for (const label of ["Bear","Raccoon","Penguin","Hedgehog"]) await pop.getByRole("button",{name:label,exact:true}).waitFor();
    await pop.getByRole("button",{name:"Penguin",exact:true}).click();
    // Avatars are paintings now (the Match cheerleaders); the emoji is only the fallback.
    await pop.waitForFunction(()=>document.querySelector('[data-player="you"] img')?.getAttribute("src")?.endsWith("/cheer/penguin.webp"));
    await auditDashboard(pop,"dark phone dashboard");
    assert.match(await pop.locator("#daily-date").textContent(),/Sunday.*Maximum/);
    const hrefs = await pop.locator("#daily-games a").evaluateAll(links=>links.map(link=>link.getAttribute("href")));
    assert.deepEqual(hrefs,Object.keys(campaign).map(game=>`/${{tinker:"tinker2"}[game]||game}/?pack=${sunday}`));
  } finally { await browser.close(); }
});

test("native win and loss results animate the leaderboard for 1.7 seconds and persist without campaign writes", {timeout:65000}, async () => {
  const browser = await launch();
  try {
    const {page} = await frame(browser,{dark:false,date:monday});
    await dashboard(page);
    await auditDashboard(page,"light desktop dashboard");
    await page.evaluate(keys=>keys.forEach(key=>localStorage.setItem(key,'{"oldCampaign":true}')),Object.values(campaign));
    assert.equal(await page.locator(".dp-game.is-next").getAttribute("data-game"),"match");
    assert.equal(await page.locator(".dp-streak").count(),0,"no streak chips before a first win");
    await choose(page,"tinker",monday);
    await page.waitForFunction(() => window.Tinker2?.state().phase === "build");
    await page.locator("#btn-go").click();
    await page.waitForFunction(({key,date})=>JSON.parse(localStorage.getItem(key))?.days[date]?.tinker?.won===false,{key:SAVE_KEY,date:monday});
    await intoPack(page,page.getByRole("link",{name:"Back to Daily Pack"}));
    assert.equal(await page.locator("#daily-rank").textContent(),"Solve a puzzle to place.");
    assert.equal(await page.evaluate(()=>window.rankAnimations.length),0,"a missed attempt moves nobody");
    assert.match(await page.locator("[data-game=tinker] .dp-game-detail").textContent(),/Retry available/);
    await choose(page,"match",monday);
    const faces = await winMatch(page);
    assert.equal(faces.length,16);
    assert.match(await page.locator("#daily-rank").textContent(),/^Up/);
    assert.ok((await page.evaluate(()=>window.rankAnimations)).some(([id,ms])=>id==="you"&&ms===1700));
    assert.match(await page.locator("[data-game=match] .dp-streak").textContent(),/1-day/);
    assert.match(await page.locator(".dp-game.is-won[data-game=match] .dp-medal").textContent(),/Gold|Silver|Bronze/);
    assert.equal(await page.locator(".dp-game.is-next").getAttribute("data-game"),"tinker");
    assert.equal((await result(page,monday,"match")).attempts,1);
    await choose(page,"match",monday);
    assert.deepEqual(await winMatch(page),faces);
    assert.equal((await result(page,monday,"match")).attempts,1);
    assert.deepEqual(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),Object.values(campaign)),
      Object.values(campaign).map(()=>'{"oldCampaign":true}'));
  } finally { await browser.close(); }
});

test("Sunday native engines retain dark mode, motion settings, and game-specific interactions", {timeout:105000}, async () => {
  const browser = await launch();
  try {
    const {page} = await frame(browser,{viewport:phone,reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await dashboard(page);
    await choose(page,"match",sunday);
    assert.ok(await page.locator("html.dark-mode.pref-reduced-motion").count());
    assert.equal((await winMatch(page)).length,36);
    assert.equal(await page.evaluate(()=>window.rankAnimations.length),0);
    await choose(page,"tinker",sunday);
    assert.ok(await page.locator('html[data-portfolio-color-mode="dark"][data-portfolio-motion="reduce"]').count());
    await winTinker(page);
    await choose(page,"flow",sunday);
    assert.ok(await page.locator('html[data-portfolio-color-mode="dark"][data-portfolio-motion="reduce"]').count());
    await winFlow(page,sunday);
    await choose(page,"rescue",sunday);
    assert.ok(await page.locator('html.dark-mode[data-motion="off"]').count());
    await winRescue(page,sunday);
    const route=mazeRoute(pawsFixture(sunday,true));
    assert.ok(route?.length);
    await page.clock.install({time:new Date(sunday+"T16:00:00Z")});
    await page.clock.pauseAt(new Date(sunday+"T16:00:01Z"));
    await choose(page,"paws",sunday);
    assert.ok(await page.locator('#maze .actor.dog').count());
    await page.evaluate(moves=>moves.forEach(key=>{
      document.dispatchEvent(new KeyboardEvent("keydown",{key}));
      document.dispatchEvent(new KeyboardEvent("keyup",{key}));
    }),route);
    await page.clock.runFor(6000);
    await page.getByRole("heading",{name:"Pawsome!"}).waitFor();
    await intoPack(page,page.locator("#result-actions").getByRole("button",{name:"Daily Pack",exact:true}));
    assert.match(await page.locator("#daily-summary").textContent(),/5\/5 solved/);
    await page.locator("#daily-completion").waitFor();
    assert.equal(await page.locator("#daily-completion-streak").textContent(), "1 day in a row!");
    assert.equal(await page.locator(".dp-star").evaluate(star => star.getAnimations().length), 0);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});

test("the pack's full-motion override restores native pipe rotation on a reduced-motion device", {timeout:40000}, async () => {
  const browser = await launch();
  try {
    const {page} = await frame(browser,{viewport:phone,reducedMotion:"reduce",date:monday});
    await dashboard(page);
    await page.locator("#daily-motion").selectOption("full");
    assert.equal(await page.locator("#daily-pack").getAttribute("data-motion"),"full");
    await choose(page,"flow",monday);
    await page.locator('html[data-portfolio-motion="full"]').waitFor();
    const animated = await page.locator(".pipe:has(.rotor)").first().evaluate(pipe => {
      pipe.click();
      return pipe.getAnimations({subtree:true}).some(animation=>animation.playState==="running");
    });
    assert.ok(animated);
    await intoPack(page,page.getByRole("link",{name:"Back to Daily Pack"}));
    assert.equal(await page.locator("#daily-motion").inputValue(),"full");
    await page.locator("#daily-motion").selectOption("reduce");
    await page.emulateMedia({reducedMotion:"no-preference"});
    await choose(page,"flow",monday);
    await page.locator('html[data-portfolio-motion="reduce"]').waitFor();
    assert.equal(await page.locator(".pipe").first().evaluate(pipe=>{
      pipe.click();
      return pipe.getAnimations({subtree:true}).length;
    }),0);
  } finally { await browser.close(); }
});

test("a completed pack spins and bursts once when the gold star enters view", {timeout:40000}, async () => {
  const browser = await launch();
  try {
    const {page, context} = await frame(browser, {viewport:phone});
    await dashboard(page);
    const progress = readProgress(null);
    for (const date of ["2026-12-04", "2026-12-05", sunday]) {
      for (const {id} of GAMES) {
        if (date !== sunday || id !== "match") recordResult(progress, date, id, {won:true, cost:0});
      }
    }
    await page.evaluate(({key, value}) => localStorage.setItem(key, JSON.stringify(value)), {key:SAVE_KEY, value:progress});
    await page.reload({waitUntil:"domcontentloaded"});
    await page.locator("[data-game=match]").waitFor();
    await page.locator("#daily-completion").waitFor({state:"hidden"});
    await choose(page, "match", sunday);
    await winMatch(page);
    const award = page.locator("#daily-completion");
    await page.locator("#daily-completion[data-celebrate]").waitFor();
    assert.equal(await page.locator("#daily-completion-streak").textContent(), "3 days in a row!");
    const effects = await award.evaluate(node => node.getAnimations({subtree:true}).map(animation => animation.animationName));
    assert.ok(effects.includes("dp-star-spin"), "the star spins after the fifth win");
    assert.ok(effects.includes("dp-star-burst"), "the sparkles burst with the star");
    await page.locator("#daily-completion[data-celebrate]").waitFor({state:"detached"});
    await auditDashboard(page, "completed dark phone dashboard");
    await page.reload({waitUntil:"domcontentloaded"});
    await award.waitFor();
    assert.equal(await page.locator("#daily-completion-streak").textContent(), "3 days in a row!");
    await award.scrollIntoViewIfNeeded();
    assert.equal(await award.evaluate(node => node.getAnimations({subtree:true}).length), 0);

    const freshPage = await context.newPage();
    await freshPage.setViewportSize({...phone, height:620});
    await dashboard(freshPage);
    const scene = freshPage.locator(".dp-star-scene");
    const animation = freshPage.locator("#daily-completion[data-celebrate]");
    assert.ok(await scene.evaluate(node => node.getBoundingClientRect().top >= innerHeight), "the star starts below the fold");
    assert.equal(await scene.evaluate(node => node.getAnimations({subtree:true}).length), 0);
    assert.equal(await freshPage.evaluate(() => sessionStorage.getItem("nt-daily-star-date")), null);

    await scene.scrollIntoViewIfNeeded();
    await animation.waitFor();
    const burstDistances = await scene.locator(".dp-star-glint").evaluateAll(glints => glints.map(glint => {
      const burst = glint.getAnimations().find(effect => effect.animationName === "dp-star-burst");
      const {delay, duration} = burst.effect.getTiming();
      burst.pause();
      burst.currentTime = delay;
      const start = glint.getBoundingClientRect();
      burst.currentTime = delay + duration;
      const end = glint.getBoundingClientRect();
      burst.cancel();
      return Math.hypot(end.x + end.width / 2 - start.x - start.width / 2,
        end.y + end.height / 2 - start.y - start.height / 2);
    }));
    assert.equal(burstDistances.length, 6);
    assert.ok(burstDistances.every(distance => distance > 65), "each sparkle travels outward from the star");
    await animation.waitFor({state:"detached"});
    await freshPage.evaluate(() => window.scrollTo(0, 0));
    await scene.scrollIntoViewIfNeeded();
    assert.equal(await scene.evaluate(node => node.getAnimations({subtree:true}).length), 0);
  } finally { await browser.close(); }
});

// Twinkle Tangle's knot, solved by dragging lanterns where Mack's hints point.
async function untieKnot(page) {
  const point = p => page.evaluate(([x, y]) => {
    const svg = document.getElementById("board"), pt = svg.createSVGPoint();
    pt.x = x; pt.y = y;
    const q = pt.matrixTransform(svg.getScreenCTM());
    return [q.x, q.y];
  }, p);
  for (let i = 0; i < 40 && !(await page.evaluate(() => window.TwinkleTangle.state().won)); i++) {
    const [from, to] = await page.evaluate(() => {
      const s = window.TwinkleTangle.state(), h = window.TangleRules.hintFor(window.TangleRules.dailyLevel(s.daily), s.pos, []);
      return [s.pos[h.i], h.to];
    });
    const [a, b] = [await point(from), await point(to)];
    await page.mouse.move(...a);
    await page.mouse.down();
    for (let step = 1; step <= 10; step++) await page.mouse.move(a[0] + (b[0] - a[0]) * step / 10, a[1] + (b[1] - a[1]) * step / 10);
    await page.mouse.up();
  }
  await page.locator("#win").waitFor({state: "visible"});
}

test("Twinkle Tangle joins the pack: one Midnight Knot counts for the pack and the festival", {timeout:60000}, async () => {
  const browser = await launch();
  const date = "2026-12-14";
  try {
    const {page} = await frame(browser, {dark:false, date, reducedMotion:"reduce"});
    await page.emulateMedia({reducedMotion:"reduce"});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await dashboard(page);
    assert.equal(await page.locator(".dp-game").count(), 6);
    assert.equal(await page.locator("#daily-tagline").textContent(), "Six fresh puzzles every day.");
    assert.match(await page.locator("#daily-summary").textContent(), /^0\/6 solved/);

    // A brand-new player: the pack's knot opens without the festival's level-5 lock or its map.
    await choose(page, "tangle", date);
    await page.waitForFunction(day => window.TwinkleTangle?.state()?.daily === day, date);
    assert.equal(await page.locator("#levelsBtn").isVisible(), false);
    assert.equal(await page.getByRole("link", {name: "Back to Daily Pack"}).count(), 1);
    await untieKnot(page);
    assert.equal(await page.locator("#nextBtn").textContent(), "Daily Pack");
    assert.equal(await page.locator("#againBtn").isVisible(), false, "one way back to the pack");
    await intoPack(page, page.locator("#nextBtn"));
    const won = await result(page, date, "tangle");
    assert.ok(won.won && ["Gold", "Silver", "Bronze"].includes(won.medal));
    assert.match(await page.locator("#daily-rank").textContent(), /^Up/);
    assert.ok(await page.locator('.dp-game.is-won[data-game="tangle"]').count());
    const festival = await page.evaluate(() => JSON.parse(localStorage.getItem("twinkleTangle")));
    assert.deepEqual([festival.daily.last, festival.daily.streak, festival.level, festival.unlocked], [date, 1, 1, 1],
      "the festival streak counts the night; the seasons are untouched");
    assert.ok(festival.treats > 0);

    // The other door: a festival solve of tonight's knot credits the pack.
    await page.evaluate(key => {
      const progress = JSON.parse(localStorage.getItem(key));
      delete progress.days[Object.keys(progress.days)[0]].tangle;
      localStorage.setItem(key, JSON.stringify(progress));
      const save = JSON.parse(localStorage.getItem("twinkleTangle"));
      Object.assign(save, {unlocked: 10, level: 10, daily: {last: "", streak: 0, best: 1, today: null}});
      localStorage.setItem("twinkleTangle", JSON.stringify(save));
    }, SAVE_KEY);
    await page.goto(base + "/tangle/", {waitUntil: "domcontentloaded"});
    await page.locator("#levelsBtn").click();
    await page.locator("#dailyBtn").click();
    await page.waitForFunction(day => window.TwinkleTangle?.state()?.daily === day, date);
    await untieKnot(page);
    assert.equal(await page.locator("#nextBtn").textContent(), "Back to the festival");
    await page.waitForFunction(({key, day}) => JSON.parse(localStorage.getItem(key))?.days[day]?.tangle?.won === true, {key: SAVE_KEY, day: date});
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test("daily_pack analytics: open once per tab a day, start, solve and the complete that finishes the pack", {timeout:45000}, async () => {
  const browser = await launch();
  try {
    const {context, page} = await frame(browser, {dark:false, date:monday});
    // Yesterday's whole pack and four of today's five games are already solved: Match finishes it.
    const progress = readProgress(null);
    for (const {id} of GAMES.filter(game => !game.since)) {
      recordResult(progress, "2026-11-29", id, {won:true, cost:0});
      if (id !== "match") recordResult(progress, monday, id, {won:true, cost:0});
    }
    await context.addInitScript(({key, saved}) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
      // Keep every daily_pack event across page loads.
      window.dataLayer = [];
      window.dataLayer.push = function (...entries) {
        for (const entry of entries) if (entry.event === "daily_pack") {
          const log = JSON.parse(sessionStorage.getItem("test-events") || "[]");
          log.push(Object.fromEntries(Object.entries(entry).filter(([, value]) => value !== undefined)));
          sessionStorage.setItem("test-events", JSON.stringify(log));
        }
        return Array.prototype.push.apply(this, entries);
      };
    }, {key: SAVE_KEY, saved: JSON.stringify(progress)});
    const events = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("test-events") || "[]"));
    await dashboard(page);
    await choose(page, "match", monday);
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("test-events") || "[]").length === 2);
    await winMatch(page);
    await choose(page, "match", monday);  // solved already: no second start
    await page.waitForTimeout(500);
    await dashboard(page);  // and the same tab, same day: no second open
    await page.waitForTimeout(300);
    const medal = (await result(page, monday, "match")).medal.toLowerCase();
    assert.deepEqual(await events(), [
      {event: "daily_pack", nt_game: "daily", nt_kind: "open", nt_level: 1, nt_streak: 1},
      {event: "daily_pack", nt_game: "match", nt_kind: "start", nt_level: 1},
      {event: "daily_pack", nt_game: "match", nt_kind: "solve", nt_level: 1, nt_attempts: 1, nt_how: medal},
      {event: "daily_pack", nt_game: "match", nt_kind: "complete", nt_level: 1, nt_streak: 2}
    ]);
  } finally { await browser.close(); }
});
