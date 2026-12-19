// Starlight Tracer test helpers: real touch input through the DevTools protocol (so the page gets Pointer Events from
// touches, as on a phone), and the stars of a solution in screen pixels.
//   const t = await touchpad(context, page); await t.drag(points, {steps, wait}); await t.tap(x, y)

// The screen points of a full solution from the current puzzle state (rules.js solve), star by star.
export const solutionPoints = page => page.evaluate(() => {
  const G = window.StarlightGame, s = G.solution(), P = G.puzzle(), L = window.StarlightRules.compile(P);
  let at = s.start; const stars = [at];
  for (const k of s.lines) { const l = L[k]; at = l.a === at ? l.b : l.a; stars.push(at); }
  return stars.map(i => G.toScreen(i));
});

export async function touchpad(context, page) {
  const cdp = await context.newCDPSession(page);
  const send = (type, pts) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: pts});
  // A drag through the points: touch down on the first, `steps` moves per leg (each waiting `wait` ms), then lift.
  async function drag(points, {steps = 8, wait = 16, lift = true} = {}) {
    await send("touchStart", [{x: points[0].x, y: points[0].y}]);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      for (let s = 1; s <= steps; s++) {
        await send("touchMove", [{x: a.x + (b.x - a.x) * s / steps, y: a.y + (b.y - a.y) * s / steps}]);
        if (wait) await page.waitForTimeout(wait);
      }
    }
    if (lift) await send("touchEnd", []);
  }
  const tap = async (x, y) => { await send("touchStart", [{x, y}]); await send("touchEnd", []); };
  return {drag, tap, send};
}
