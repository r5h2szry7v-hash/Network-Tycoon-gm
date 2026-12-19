// The old tracing game's steps from tests/play.test.mjs (removed Dec 19 2026 when Starlight became one-line puzzles).
// They need that file's open() helper and the old page in public/starlight/ to run again.

async function traceShape(page) {
  const points = await page.evaluate(() => {
    const guide = document.getElementById("guidePath"), m = guide.getScreenCTM(), length = guide.getTotalLength(), out = [];
    for (let i = 0; i <= 120; i++) {
      const p = guide.getPointAtLength(length * i / 120);
      out.push({x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f});
    }
    return out;
  });
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(p.x, p.y, {steps: 2});
  await page.mouse.up();
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById("nextBtn").click());
  await page.waitForTimeout(500);
}

// Shape 142 with every pack from the start is the Crescent Moon, a star picture that ends where it starts.
const allPacks = {highestLevel: 200, picturesFrom: 2, packStarts: {"more-constellations": 42, "ocean-friends": 82, "space-travel": 122}};
for (const [from, unlock, extra] of [[1, ""], [12, "Comet Dust palette and Aurora starfield unlocked"], [140, ""], [142, "", allPacks]]) {
  test(`Starlight: tracing shape ${from} moves on to shape ${from + 1}${unlock ? " and unlocks new looks" : ""}${extra ? " (a picture that ends at its first star)" : ""}`, async () => {
    const save = {level: from, highestLevel: from, ...extra};
    // A sharp phone screen: there a touch on the first star of a closed picture used to land on its last.
    const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify(save)}, extra ? {deviceScaleFactor: 2} : {});
    try {
      await page.evaluate(() => document.getElementById("traceStart").click());
      await page.waitForTimeout(1500);
      assert.equal(await page.locator("#levelText").textContent(), `Shape ${from}`);
      await traceShape(page);
      assert.equal(await page.locator("#levelText").textContent(), `Shape ${from + 1}`);
      assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("starlightTracer"))).highestLevel, Math.max(from + 1, save.highestLevel));
      if (unlock) assert.ok((await page.locator("body").textContent()).includes(unlock));
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}

test("Starlight: the tracing screen, settings and Your Sky have no serious accessibility issues or errors", async () => {
  const {readFileSync} = await import("node:fs");
  const AXE = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  const save = {level: 60, highestLevel: 60, picturesFrom: 2, music: false, unlockSeen: 60, keepsakes: [{text: "AMY"}, {season: "pumpkin", key: "pumpkin:2026"}]};
  const {context, page, errors} = await open("/starlight/", {starlightTracer: JSON.stringify(save)}, {isMobile: true, hasTouch: true});
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
  const serious = async where => {
    await page.addScriptTag({content: AXE});
    const found = await page.evaluate(async () => (await axe.run(document, {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]}}))
      .violations.filter(v => v.impact === "serious" || v.impact === "critical").map(v => `${v.id} at ${v.nodes[0].target.join(" ")}`));
    assert.deepEqual(found, [], `${where}: serious accessibility issues`);
  };
  try {
    await page.waitForTimeout(400); // every visit opens in play
    await serious("tracing screen");
    await page.click("#settingsOpen");
    await page.waitForTimeout(400);
    await serious("settings");
    await page.click("#settingsClose");
    await page.click("#mapOpen");
    await page.waitForSelector(".at-region");
    await serious("Sky Atlas");
    await page.click("#mapSkyTab");
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(".sky-keepsake").count(), 2, "both keepsakes are in Your Sky");
    await serious("Your Sky");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});


// Traces the current Starlight shape with the mouse; at each index in `slipAt` the pointer jumps far off the glow,
// lifts and starts again on the line; at each index in `liftAt` the finger just lifts and touches down again.
async function traceWithSlips(page, slipAt = [], liftAt = []) {
  const points = await page.evaluate(() => {
    const guide = document.getElementById("guidePath"), m = guide.getScreenCTM(), length = guide.getTotalLength(), out = [];
    for (let i = 0; i <= 120; i++) { const p = guide.getPointAtLength(length * i / 120); out.push({x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f}); }
    return out;
  });
  const box = await page.locator("#board").boundingBox();
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const [i, p] of points.slice(1).entries()) {
    await page.mouse.move(p.x, p.y, {steps: 2});
    if (slipAt.includes(i)) {
      await page.mouse.move(p.x, p.y < box.y + box.height / 2 ? p.y + 150 : p.y - 150, {steps: 3});
      await page.mouse.up();
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
    }
    if (liftAt.includes(i)) { await page.mouse.up(); await page.mouse.down(); }
  }
  await page.mouse.up();
  await page.waitForTimeout(3600);
}

test("Starlight: a clean trace earns 3 stars and Treats; three slips off the glow miss the shape", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify({level: 20, highestLevel: 20, picturesFrom: 500})});
  try {
    await page.evaluate(() => document.getElementById("traceStart").click());
    await page.waitForTimeout(1500);
    assert.equal(await page.isVisible("#sparks"), true, "shape 20 gives sparks");
    await traceWithSlips(page);
    assert.equal(await page.getAttribute("#gradeStars", "aria-label"), "3 of 3 stars");
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("starlightTracer"))).stars, {20: 3});
    assert.ok(await page.isVisible("#completion .nt-win-strip"), "the shared win strip shows the Treats");
    await page.evaluate(() => document.getElementById("nextBtn").click());
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#levelText").textContent(), "Shape 21");
    await traceWithSlips(page, [30, 60, 90]);
    assert.equal(await page.textContent("#completionTitle"), "The glow slipped away");
    assert.equal(await page.getAttribute("#sparks", "aria-label"), "0 sparks left");
    assert.ok(await page.isVisible("#completion .nt-oops-strip"), "the shared try-again strip shows");
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("starlightTracer"))).stars[21], undefined);
    await page.click("#nextBtn");
    await page.waitForTimeout(400);
    assert.equal(await page.getAttribute("#sparks", "aria-label"), "3 sparks left", "Try again starts the shape over");
    assert.equal(await page.locator("#levelText").textContent(), "Shape 21");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Starlight twists: Memory hides the path once tracing starts; One stroke charges a spark for lifting", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify({level: 15, highestLevel: 45, picturesFrom: 500})});
  try {
    await page.evaluate(() => document.getElementById("traceStart").click());
    await page.waitForTimeout(1500);
    assert.match(await page.textContent("#twistBadge"), /^Memory /);
    const start = await page.evaluate(() => { const g = document.getElementById("guidePath"), p = g.getPointAtLength(0), m = g.getScreenCTM(); return {x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f}; });
    assert.equal(await page.$eval("#guidePath", el => getComputedStyle(el).opacity), "1");
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.waitForTimeout(1200);
    assert.equal(await page.$eval("#guidePath", el => getComputedStyle(el).opacity), "0", "the path hides once tracing starts");
    await page.mouse.up();
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  // Shape 45 is the first One stroke shape: a lift partway costs a spark, and the trace still finishes.
  const second = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify({level: 45, highestLevel: 45, picturesFrom: 500})});
  try {
    await second.page.evaluate(() => document.getElementById("traceStart").click());
    await second.page.waitForTimeout(1500);
    assert.match(await second.page.textContent("#twistBadge"), /^One stroke /);
    await traceWithSlips(second.page, [], [50]);
    assert.equal(await second.page.getAttribute("#sparks", "aria-label"), "2 sparks left");
    assert.equal(await second.page.getAttribute("#gradeStars", "aria-label"), "2 of 3 stars");
    assert.deepEqual(second.errors, []);
  } finally { await second.context.close(); }
});

test("Star Puzzles: a wrong start is caught, Undo fixes it, and drawing every line solves the picture", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify({level: 3, highestLevel: 3})});
  try {
    await page.evaluate(() => document.getElementById("traceStart").click());
    await page.waitForTimeout(1000);
    await page.click("#puzzlesOpen");
    await page.waitForSelector("#puzzleScreen:not([hidden]) #pzSvg");
    assert.equal(await page.textContent("#pzTitle"), "The Little Tent");
    const star = async i => { const r = await page.locator(`[data-star="${i}"] .pz-core`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const drag = async stars => { let [x, y] = await star(stars[0]); await page.mouse.move(x, y); await page.mouse.down(); for (const i of stars.slice(1)) { [x, y] = await star(i); await page.mouse.move(x, y, {steps: 6}); } await page.mouse.up(); };
    // Star 0 has two lines: starting there and going 0 → 3 → 2 leaves lines that can't all be reached.
    await drag([0, 3, 1, 2, 0]);
    assert.match(await page.textContent("#pzTip"), /can't be finished|Stuck/);
    await page.click("#pzRestart");
    const path = await page.evaluate(() => window.StarlightPuzzles.solve(window.StarlightPuzzles.puzzleAt(1)));
    await drag(path);
    await page.waitForSelector("#puzzleWin:not([hidden])");
    assert.equal(await page.getAttribute("#pzGrade", "aria-label"), "2 of 3 stars", "a restart costs the third star");
    assert.ok(await page.locator("#pzArt canvas").count(), "the solved picture is painted");
    // The win strip is added once the shared Treats code has loaded, so wait for it rather than checking at once.
    await page.waitForSelector("#puzzleWin .nt-win-strip", {state: "visible", timeout: 10000});
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("starlightTracer"))).puzzles, {level: 2, stars: {1: 2}});
    await page.click("#pzNextBtn");
    assert.equal(await page.textContent("#pzTitle"), "The Kite");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Star Puzzles: the line follows the finger part-way along a line, and a fast swipe can't skip a star", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify({level: 3, highestLevel: 3})});
  try {
    await page.evaluate(() => document.getElementById("traceStart").click());
    await page.waitForTimeout(1000);
    await page.click("#puzzlesOpen");
    await page.waitForSelector("#puzzleScreen:not([hidden]) #pzSvg");
    const star = async i => { const r = await page.locator(`[data-star="${i}"] .pz-core`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const path = await page.evaluate(() => window.StarlightPuzzles.solve(window.StarlightPuzzles.puzzleAt(1)));
    const [ax, ay] = await star(path[0]), [bx, by] = await star(path[1]);
    await page.mouse.move(ax, ay); await page.mouse.down();
    await page.mouse.move(ax + (bx - ax) / 2, ay + (by - ay) / 2, {steps: 8});
    await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => document.getElementById("pzLive").classList.contains("on")), "the live line shows while drawing");
    const fill = await page.evaluate(() => { const l = document.querySelector(".pz-fill"); return Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value); });
    assert.ok(fill > 30, `the glowing line grows along the line being drawn (${fill})`);
    // The rest in one jump per star: every star on the way still counts.
    for (const i of path.slice(1)) { const [x, y] = await star(i); await page.mouse.move(x, y, {steps: 1}); }
    await page.mouse.up();
    await page.waitForSelector("#puzzleWin:not([hidden])");
    assert.equal(await page.getAttribute("#pzGrade", "aria-label"), "3 of 3 stars");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Sky Atlas: finished regions pay once and show their constellation; a constellation lists its shapes to trace again", async () => {
  const stars = Object.fromEntries(Array.from({length: 46}, (_, i) => [i + 1, 3]));
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1", starlightTracer: JSON.stringify({level: 47, highestLevel: 47, unlockSeen: 47, stars})});
  try {
    await page.evaluate(() => document.getElementById("traceStart").click());
    await page.waitForTimeout(800);
    await page.click("#mapOpen");
    await page.waitForSelector(".at-region");
    assert.equal(await page.locator(".at-region").count(), 6);
    assert.equal(await page.locator(".at-region.done").count(), 2, "Harbor Sky and Northern Lights are finished");
    const saved = await page.evaluate(() => ({claims: JSON.parse(localStorage.getItem("starlightTracer")).atlasClaims, closet: JSON.parse(localStorage.getItem("nt-closet") || "{}").owned}));
    assert.deepEqual(saved.claims, {1: 1, 2: 1});
    assert.deepEqual(saved.closet, {"bandana-starry": 1}, "Northern Lights gives the Starry night bandana");
    // Opening again pays nothing new.
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total);
    await page.click("#mapClose");
    await page.click("#mapOpen");
    await page.waitForSelector(".at-region");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("nt-treats")).total), before);
    await page.locator('.at-region[data-region="1"] .at-slot').first().click();
    assert.equal(await page.locator('.at-region[data-region="1"] .at-chip').count(), 5);
    await page.locator('.at-region[data-region="1"] .at-chip').nth(2).click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#levelText").textContent(), "Shape 3");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});


// Starlight: the candy class on Next shape once overrode its display:none, so the button sat on the board before a
// shape was traced. It stays hidden until the shape is done.
test("Starlight: Next shape stays hidden until the shape is traced", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1"});
  try {
    assert.equal(await page.isVisible("#nextBtn"), false);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Starlight: pressing Next shape once jumped it sideways (the press squash replaced its centring transform), so on a
// phone the finger lifted off beside it and the tap was lost. The button stays put while it squashes.
test("Starlight: Next shape stays under the finger while it is pressed", async () => {
  const {context, page, errors} = await open("/starlight/", {starlightTutorialSeen: "1"}, {isMobile: true, hasTouch: true});
  try {
    const moved = await page.evaluate(async () => { const b = document.getElementById("nextBtn"); b.classList.add("show"); const mid = () => { const r = b.getBoundingClientRect(); return r.left + r.width / 2; }, x0 = mid(); b.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, clientX: x0, clientY: 10})); let most = 0; for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 40)); most = Math.max(most, Math.abs(mid() - x0)); } return {most, x0, vw: innerWidth}; });
    assert.ok(moved.most < 3, `Next shape moved ${moved.most}px while pressed`);
    assert.ok(Math.abs(moved.x0 - moved.vw / 2) < 30, "Next shape is centred on the board");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

