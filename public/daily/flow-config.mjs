// The native Flow engine builds and verifies the tiles from a campaign-shaped route.
export function createFlowDaily(daily, campaign) {
  const tier = daily.tier;
  const cols = [5, 5, 6, 6, 6, 7, 7][tier];
  const rows = [5, 5, 5, 6, 6, 7, 8][tier];
  const length = 8 + tier * 2;
  const steps = [[0, -1, "N"], [1, 0, "E"], [0, 1, "S"], [-1, 0, "W"]];
  const cells = Array.from({length: rows * cols}, (_, i) => i);
  const port = (from, to) => steps.find(([x, y]) => to - from === y * cols + x)[2];
  const usedRoutes = new Set(campaign.filter(level => (level.cols ?? 5) === cols && (level.rows ?? 5) === rows)
    .flatMap(level => level.routes ?? [level.path]).filter(Boolean)
    .flatMap(path => [path.join(), [...path].reverse().join()]));
  for (let attempt = 0; attempt < 70; attempt++) {
    const random = daily.random("route-" + attempt);
    const path = [Math.floor(random() * cells.length)], used = new Set(path);
    let tries = 0;
    function extend() {
      if (path.length === length) return !usedRoutes.has(path.join());
      if (++tries > 2500) return false;
      const current = path.at(-1), cx = current % cols, cy = Math.floor(current / cols);
      for (const [dx, dy] of daily.shuffle(steps, random)) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
        const cell = y * cols + x;
        if (used.has(cell)) continue;
        path.push(cell);
        used.add(cell);
        if (extend()) return true;
        path.pop();
        used.delete(cell);
      }
      return false;
    }
    if (!extend()) continue;
    const start = path[0], goal = path.at(-1);
    const straight = daily.shuffle(path.slice(1, -1).filter((cell, i) => cell - path[i] === path[i + 2] - cell), random);
    const valves = straight.slice(0, Math.floor(tier / 2));
    const gates = tier >= 5 ? straight.filter(cell => !valves.includes(cell)).slice(0, tier - 4) : [];
    const offRoute = daily.shuffle(cells.filter(cell => !used.has(cell)), random);
    const decoys = offRoute.slice(0, Math.min(offRoute.length, 4 + tier * 4))
      .map(cell => [cell, random() < .5 ? "elbow" : "straight", Math.floor(random() * 4)]);
    const art = campaign[(daily.seed("illustration") % (campaign.length - 1)) + 1];
    const {location, flow, flows, bannerArt, palette, sky, water, accent} = art;
    return {
      location, flow, flows, bannerArt, palette, sky, water, accent, title: "Daily Expedition",
      time: [115, 105, 95, 86, 77, 68, 60][tier], reward: 50, rows, cols, start, goal, path,
      sourcePorts: [port(start, path[1])], goalPorts: {[goal]: port(goal, path.at(-2))}, decoys, valves, gates,
      opening: "The fountain is waiting. Turn the pipes to bring this place back to life.",
      win: "The water is flowing again!",
      fail: "Every good route starts with the next connection."
    };
  }
  throw new Error("Unable to build a new daily Flow route");
}
