// Critter Rescue's trail map: one page per world, with its twelve trails as stepping stones winding up its painted
// backdrop to the world's home. Opened from the trail button; the page (index.html) owns the save and starts the trail.
(root => {
  // Where the twelve stones sit on the map, in percent: four rows of three, winding from the bottom to the top.
  const SPOTS = Array.from({length: 12}, (_, i) => { const row = Math.floor(i / 3), k = i % 3, side = row % 2 ? 2 - k : k; return {x: 20 + side * 30 + (row % 2 ? -2 : 2), y: 87 - row * 21 - k * 3.2 + (k === 1 ? 2.4 : 0)}; });
  const HOME = {x: 50, y: 9};
  // The winding path through every stone and on to the home, as one smooth curve.
  function road() {
    const pts = [...SPOTS, HOME]; let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i - 1] || pts[i], a = pts[i], b = pts[i + 1], q = pts[i + 2] || b; d += `C${a.x + (b.x - p.x) / 6} ${a.y + (b.y - p.y) / 6} ${b.x - (q.x - a.x) / 6} ${b.y - (q.y - a.y) / 6} ${b.x} ${b.y}`; }
    return d;
  }
  const time = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

  // Opens the map on `world`. `onTrail(world, number)` and `onFree(world)` start play once the map has closed.
  function open({dialog, worlds, twists, order, save, current, world, worldOpen, trailOpen, pic, onTrail, onFree}) {
    const L = root.RescueLevels, close = () => dialog.close();
    // Each stone: its number, its stars once cleared (a gold stone with a gold paw for all three), or a lock look while it waits its turn.
    const stone = (w, t) => {
      const done = save.done[w][t], can = trailOpen(w, t), here = current?.world === w && current.trail === t, {x, y} = SPOTS[t - 1], {n} = L.trail(w, t);
      const label = `Trail ${t}, ${n} by ${n}` + (done ? `, cleared with ${done.stars} of 3 stars${done.gold ? " and a gold paw" : ""}${done.best ? `, best time ${time(done.best)}` : ""}` : can ? "" : ", locked") + (here ? ", you are here" : "");
      return `<button type="button" class="map-stone${done ? " done" : ""}${done?.gold ? " gold" : ""}${here ? " here" : ""}" style="left:${x}%;top:${y}%" data-trail="${t}" aria-label="${label}"${can ? "" : " disabled"}><b>${t}</b>${done?.gold ? '<img class="map-paw" src="/images/rescue/gold-paw.webp" alt="">' : ""}${done ? `<i aria-hidden="true">${[1, 2, 3].map(n => `<s${n <= done.stars ? "" : ' class="off"'}>★</s>`).join("")}</i>` : ""}</button>`;
    };
    function show(w) {
      const at = order.indexOf(w), info = worlds[w], isOpen = worldOpen(w), done = L.cleared(save, w), before = worlds[order[at - 1]], stars = Object.values(save.done[w]).reduce((n, d) => n + d.stars, 0);
      dialog.innerHTML = `<div class="dialog-inner map-card" data-map-world="${w}"><button type="button" class="map-close" aria-label="Close the map">✕</button>
<div class="map-head"><button type="button" class="map-turn" data-turn="-1" aria-label="Previous world"${at ? "" : " disabled"}>‹</button><div><h2 id="mapTitle" tabindex="-1">${info.name}</h2><p>World ${at + 1} of ${order.length} · ${done ? `<span class="map-stars" aria-label="${stars} of ${L.COUNT * 3} stars">★ ${stars}/${L.COUNT * 3}</span>` : `${L.COUNT} trails`}</p></div><button type="button" class="map-turn" data-turn="1" aria-label="Next world"${at < order.length - 1 ? "" : " disabled"}>›</button></div>
<div class="map-land${isOpen ? "" : " locked"}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="edge" d="${road()}"/><path class="dirt" d="${road()}"/><path class="steps" d="${road()}"/></svg><span class="map-home" style="left:${HOME.x}%;top:${HOME.y}%">${pic(info.exitIcon)}</span>${isOpen ? Array.from({length: L.COUNT}, (_, i) => stone(w, i + 1)).join("") : `<p class="map-lock">Clear ${L.OPEN_AT} trails in ${before.name} to open ${info.name}.</p>`}</div>
<p class="map-twist"><b>${twists[w].name}.</b> ${twists[w].text}</p>
<button type="button" class="secondary map-free"${isOpen ? "" : " disabled"}>Free trails: any size, no end</button></div>`;
      dialog.querySelector(".map-close").addEventListener("click", close);
      dialog.querySelectorAll(".map-turn").forEach(b => b.addEventListener("click", () => { show(order[at + Number(b.dataset.turn)]); dialog.querySelector("#mapTitle").focus(); }));
      dialog.querySelectorAll(".map-stone").forEach(b => b.addEventListener("click", () => { close(); onTrail(w, Number(b.dataset.trail)); }));
      dialog.querySelector(".map-free").addEventListener("click", () => { close(); onFree(w); });
    }
    dialog.onclick = e => { if (e.target === dialog) close(); };
    show(world);
    if (!dialog.open) dialog.showModal();
    (dialog.querySelector(".map-stone.here") || dialog.querySelector(".map-close")).focus();
  }
  root.RescueMap = {open};
})(window);
