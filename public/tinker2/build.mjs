// Build your own (Tinker Factory, /tinker2/?build): the player's own wall. Loaded by game.js, which draws the machine and runs it; this file moves the pieces
// about, keeps the machine on this device and makes the link for a friend. The rules for what a machine may be are in rules.js (MAKE, packMachine, readMachine).
const NAMES = {start: "Ball", goal: "Bowl", bolt: "Golden bolt", seg: "Shelf"};
export function startBuilding(G) {
  const {T, stage, handEl} = G, {MAKE} = T, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), snap = v => Math.round(v / 10) * 10, copy = m => JSON.parse(JSON.stringify(m));
  const FIRST = {start: {x: 70, y: 190, vx: 90}, goal: {x: 480, y: 790}, pooch: "left", bolt: null, segs: [[40, 210, 200, 240]], parts: []};
  let M = copy(FIRST), past = [], drag = null, over = null, chosen = null;
  try { M = T.readMachine(localStorage.getItem(G.KEY), true) || M; } catch {}
  const keep = () => { try { localStorage.setItem(G.KEY, T.packMachine(M)); } catch {} };
  const remember = was => { past.push(was); if (past.length > 40) past.shift(); };
  const show = () => G.show(T.makeLevel(M));

  // ---- The pieces on the wall: each is a button over its picture, so it can be dragged, tapped or moved with the arrow keys. ----
  const cv = document.createElement("canvas"), layer = document.createElement("div"); cv.className = "mk-over"; layer.className = "mk-layer"; layer.setAttribute("role", "group"); layer.setAttribute("aria-label", "Your machine"); stage.append(cv, layer);
  // Every handle: what it moves and where it is. A shelf has three: its two ends and its middle.
  const handles = () => [{k: "goal", x: M.goal.x, y: M.goal.y - 10, w: 100}, ...M.segs.flatMap((s, i) => [{k: "seg", i, end: 2, x: (s[0] + s[2]) / 2, y: (s[1] + s[3]) / 2, w: 60}]), ...M.parts.map((p, i) => ({k: "part", i, x: p.x, y: p.y, w: 104})), {k: "start", x: M.start.x, y: M.start.y, w: 70}, ...(M.bolt ? [{k: "bolt", ...M.bolt, w: 60}] : []), ...M.segs.flatMap((s, i) => [0, 1].map(end => ({k: "seg", i, end, x: s[end * 2], y: s[end * 2 + 1], w: 52})))];
  const same = (a, b) => a && b && a.k === b.k && a.i === b.i && a.end === b.end;
  const label = h => h.k === "part" ? T.PARTS[M.parts[h.i].type].name + (T.PARTS[M.parts[h.i].type].flips ? M.parts[h.i].flip ? ", facing left" : ", facing right" : "") : h.k === "seg" ? `Shelf ${h.i + 1}${h.end < 2 ? ", " + ["first", "second"][h.end] + " end" : ""}` : NAMES[h.k];
  function render() {
    if (drag) return; const v = G.view(), hs = handles(), run = G.phase() === "run"; layer.hidden = run;
    while (layer.children.length < hs.length) { const b = document.createElement("button"); b.type = "button"; b.className = "mk-grip"; layer.append(b); b.onpointerdown = e => grab(e, b.h); b.onclick = e => { if (e.detail === 0) tap(b.h); }; b.onkeydown = e => key(e, b.h); b.onfocus = () => { chosen = b.h; paint(); }; }
    while (layer.children.length > hs.length) layer.lastChild.remove();
    hs.forEach((h, n) => { const b = layer.children[n], [x, y] = G.toScreen(h.x, h.y), w = Math.max(h.end < 2 ? 32 : 40, h.w * v.s); b.h = h; b.classList.toggle("end", h.end < 2); b.setAttribute("aria-label", label(h)); Object.assign(b.style, {left: x - w / 2 + "px", top: y - w / 2 + "px", width: w + "px", height: w + "px"}); });
    cards(); paint();
  }
  // The layer over the machine: a shelf being dragged (the wall behind is painted again only when it is let go), and a glow around the chosen piece.
  function paint() {
    const v = G.view(), c = cv.getContext("2d"), w = Math.round(v.w * v.d), h = Math.round(v.h * v.d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); if (G.phase() === "run") return;
    c.setTransform(v.d * v.s, 0, 0, v.d * v.s, v.x * v.d, v.y * v.d);
    if (drag?.h.k === "seg" && drag.moved) G.plank(c, ...M.segs[drag.h.i], 16);
    const at = drag?.h || chosen, h1 = at && handles().find(q => same(q, at)); if (h1 && h1.k !== "seg") { c.strokeStyle = "#ffb02e"; c.lineWidth = 4; c.setLineDash([10, 8]); c.beginPath(); c.arc(h1.x, h1.y, h1.w / 2 + 4, 0, 7); c.stroke(); }
  }

  // ---- Moving, turning and putting away ----
  // Move a piece to (x, y), kept on the wall. A shelf's end moves alone; its middle takes the whole shelf along.
  function move(h, x, y) {
    x = snap(x); y = snap(y); if (h.k === "part") Object.assign(M.parts[h.i], {x: clamp(x, 60, 540), y: clamp(y, 160, 780)}); else if (h.k === "start") Object.assign(M.start, {x: clamp(x, 40, 560), y: clamp(y, 130, 500)}); else if (h.k === "goal") Object.assign(M.goal, {x: clamp(x, 70, 530), y: clamp(y, 500, 800)}); else if (h.k === "bolt") M.bolt = {x: clamp(x, 40, 560), y: clamp(y, 160, 800)};
    else { const s = M.segs[h.i]; if (h.end < 2) { s[h.end * 2] = clamp(x, 20, 580); s[h.end * 2 + 1] = clamp(y, 100, 830); return; }
      const dx = s[2] - s[0], dy = s[3] - s[1], ax = clamp(snap(x - dx / 2), 20 - Math.min(0, dx), 580 - Math.max(0, dx)), ay = clamp(snap(y - dy / 2), 100 - Math.min(0, dy), 830 - Math.max(0, dy)); M.segs[h.i] = [ax, ay, ax + dx, ay + dy]; }
  }
  // Is the piece somewhere it can stay? Parts keep a little room between them so a friend can tap each spot; a shelf needs some length.
  const fits = h => h.k === "part" ? M.parts.every((p, i) => i === h.i || Math.hypot(p.x - M.parts[h.i].x, p.y - M.parts[h.i].y) >= MAKE.gap) : h.k !== "seg" || Math.hypot(M.segs[h.i][0] - M.segs[h.i][2], M.segs[h.i][1] - M.segs[h.i][3]) >= 40;
  const canGo = h => h.k === "part" || h.k === "seg" || h.k === "bolt";
  function putAway(h) { if (h.k === "part") M.parts.splice(h.i, 1); else if (h.k === "seg") M.segs.splice(h.i, 1); else if (h.k === "bolt") M.bolt = null; chosen = null; }
  // A tap turns a piece: a part faces the other way, a shelf slopes the other way, the ball rolls right, left or drops, and Pooch changes places.
  function tap(h) {
    if (!h || G.phase() === "run") return; const was = copy(M); G.toBuild(); chosen = h;
    if (h.k === "part") { const p = M.parts[h.i], d = T.PARTS[p.type]; if (!d.flips) return G.talk(d.says); p.flip = !p.flip; G.talk(`${d.name} turned to face ${p.flip ? "left" : "right"}.`); }
    else if (h.k === "seg") { const [a, b, c, d] = M.segs[h.i]; M.segs[h.i] = b === d ? [a, clamp(b - 20, 100, 830), c, clamp(d + 20, 100, 830)] : [a, d, c, b]; G.talk("Shelf tipped the other way. Drag an end to stretch it."); }
    else if (h.k === "start") { M.start.vx = {90: -90, "-90": 0, 0: 90}[M.start.vx]; G.talk({90: "The ball rolls out to the right.", "-90": "The ball rolls out to the left.", 0: "The ball drops straight down."}[M.start.vx]); }
    else if (h.k === "goal") { M.pooch = {left: "right", right: "behind", behind: "left"}[M.pooch]; G.talk("Pooch found a new spot."); } else return G.talk("The ball has to touch the golden bolt on its way.");
    G.sfx("flip"); remember(was); keep(); show();
  }
  function key(e, h) {
    const by = {ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10]}[e.key], was = copy(M); if (G.phase() === "run") return;
    if ((e.key === "Delete" || e.key === "Backspace") && canGo(h)) { e.preventDefault(); putAway(h); G.sfx("tap"); G.talk("Back in the box."); } else if (by) { e.preventDefault(); const q = handles().find(o => same(o, h)); move(h, q.x + by[0], (h.k === "goal" ? q.y + 10 : q.y) + by[1]); if (!fits(h)) { M = was; return; } } else return;
    G.toBuild(); remember(was); keep(); show();
  }
  function grab(e, h, fresh = null) {
    if (G.phase() === "run" || drag) return; e.preventDefault(); const [wx, wy] = G.toWorld(e.clientX, e.clientY), q = handles().find(o => same(o, h)); chosen = h;
    drag = {h, id: e.pointerId, x0: e.clientX, y0: e.clientY, was: fresh || copy(M), fresh: !!fresh, moved: false, dx: fresh ? 0 : q.x - wx, dy: fresh ? (e.pointerType === "touch" ? -50 : 0) : (h.k === "goal" ? M.goal.y : q.y) - wy}; addEventListener("pointermove", dragged); addEventListener("pointerup", dropped); addEventListener("pointercancel", dropped); paint();
  }
  function dragged(e) {
    if (e.pointerId !== drag.id) return; const d = drag; if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return; const first = !d.moved; d.moved = true; if (first) G.toBuild();
    const [x, y] = G.toWorld(e.clientX, e.clientY); move(d.h, x + d.dx, y + d.dy); over = canGo(d.h) && e.clientY > stage.getBoundingClientRect().bottom + 6; handEl.classList.toggle("bin", !!over);
    if (d.h.k !== "seg") show(); else if (first) { const s = M.segs; M.segs = s.filter((_, i) => i !== d.h.i); show(); M.segs = s; } paint();
  }
  function dropped(e) {
    if (e.pointerId !== drag.id) return; const d = drag; drag = null; removeEventListener("pointermove", dragged); removeEventListener("pointerup", dropped); removeEventListener("pointercancel", dropped); handEl.classList.remove("bin");
    if (!d.moved) { if (d.fresh) { settle(d.h); G.sfx("pop"); remember(d.was); keep(); show(); } else tap(d.h); return; }
    if (over) { putAway(d.h); G.sfx("tap"); G.talk("Back in the box."); } else if (!fits(d.h)) { M = d.was; G.sfx("miss"); G.talk(d.h.k === "seg" ? "That shelf is too short. Stretch it a bit." : "Too close together. Give each part a little room."); show(); return; } else G.sfx("pop");
    over = null; remember(d.was); keep(); show();
  }

  // ---- The box of pieces ----
  const KINDS = ["seg", ...MAKE.kinds, "bolt"], left = k => k === "seg" ? MAKE.shelves - M.segs.length : k === "bolt" ? M.bolt ? 0 : 1 : MAKE.parts - M.parts.length;
  handEl.classList.add("mk-hand"); handEl.setAttribute("aria-label", "Pieces to build with"); handEl.innerHTML = KINDS.map(k => `<button type="button" class="mk-card" data-kind="${k}"><canvas width="150" height="96" aria-hidden="true"></canvas><b>${k === "seg" ? "Shelf" : k === "bolt" ? "Bolt" : T.PARTS[k].name}</b></button>`).join("");
  let pressed = 0; handEl.querySelectorAll(".mk-card").forEach(b => { const k = b.dataset.kind; let sx = 0, sy = 0, id = null, from = 0;
    // A drag upward takes a piece out of the box; a sideways one scrolls the box; a tap puts the piece on the wall.
    b.onpointerdown = e => { sx = e.clientX; sy = e.clientY; id = e.pointerId; from = handEl.scrollLeft; }; b.onpointermove = e => { if (e.pointerId !== id) return; if (e.pointerType === "mouse" && Math.abs(e.clientX - sx) > 8) { handEl.scrollLeft = from + sx - e.clientX; pressed = Date.now(); } if (sy - e.clientY < 12 || Math.abs(e.clientX - sx) > sy - e.clientY) return; id = null; pressed = Date.now(); if (left(k) > 0) grab(e, ...add(k)); }; b.onpointerup = b.onpointercancel = () => { id = null; };
    b.onclick = () => { if (Date.now() - pressed < 400 || G.phase() === "run") return; if (left(k) <= 0) return G.talk(full(k)); const [h, was] = add(k); settle(h); chosen = h; G.sfx("pop"); remember(was); keep(); show(); G.talk(k === "seg" ? "Drag the shelf where you want it. Tap it to tip it, and drag an end to stretch it." : k === "bolt" ? "Drag the bolt somewhere the ball will pass." : `${T.PARTS[k].says}`); }; });
  handEl.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { handEl.scrollLeft += e.deltaY; e.preventDefault(); } }, {passive: false}); // a mouse has no sideways swipe
  const full = k => k === "seg" ? `${MAKE.shelves} shelves is the most a wall can hold.` : k === "bolt" ? "One golden bolt is enough." : `${MAKE.parts} parts is the most a friend can carry.`;
  // Put a new piece in the machine; returns its handle and the machine as it was.
  function add(k) { const was = copy(M); G.toBuild(); if (k === "seg") { M.segs.push([240, 420, 360, 460]); return [{k: "seg", i: M.segs.length - 1, end: 2}, was]; } if (k === "bolt") { M.bolt = {x: 300, y: 560}; return [{k: "bolt"}, was]; } M.parts.push({type: k, flip: false, x: 300, y: 420}); return [{k: "part", i: M.parts.length - 1}, was]; }
  // Find an open place for a piece that was tapped, not dragged.
  function settle(h) { const busy = handles().filter(q => !(q.k === h.k && q.i === h.i)), spots = []; for (let y = 320; y <= 700; y += 60) for (let x = 120; x <= 480; x += 60) spots.push([x, y, Math.min(...busy.map(q => Math.hypot(q.x - x, q.y - y)))]); const [x, y] = spots.find(s => s[2] >= 130) || spots.sort((a, b) => b[2] - a[2])[0]; move(h, x, y); }
  function cards() { handEl.querySelectorAll(".mk-card").forEach(b => { const none = left(b.dataset.kind) <= 0; b.classList.toggle("none", none); b.setAttribute("aria-disabled", String(none)); b.disabled = G.phase() === "run"; }); }
  function pictures() { const Z = {ramp: .55, curve: .42, bumper: 1, spring: .7, trampoline: .62, fan: .85, conveyor: .55}; handEl.querySelectorAll(".mk-card").forEach(b => { const k = b.dataset.kind, c = b.firstChild.getContext("2d"), z = Z[k] || 1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 150, 96); if (k === "seg") return G.plank(c, 24, 40, 126, 60, 20); if (k === "bolt") { c.scale(1.5, 1.5); return G.drawBolt(c, 50, 33, 0); } c.scale(z, z); G.drawPart(c, k, false, 75 / z, (k === "curve" ? 44 : k === "fan" ? 46 : 50) / z); }); }
  pictures(); for (const ms of [400, 1200, 3000]) setTimeout(pictures, ms); // again as the painted pieces arrive

  // ---- The buttons that mean something else here: undo, start over ----
  const undo = $("btn-hint"), clear = $("btn-clear"); undo.setAttribute("aria-label", "Undo"); undo.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>'; clear.setAttribute("aria-label", "Start a new machine"); clear.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>';
  undo.onclick = () => { if (!past.length || G.phase() === "run") return; M = past.pop(); chosen = null; G.toBuild(); G.sfx("tap"); keep(); show(); }; clear.onclick = () => { if (G.phase() === "run") return; remember(copy(M)); M = copy(FIRST); chosen = null; G.toBuild(); G.sfx("tap"); keep(); show(); G.talk("A clean wall. Undo brings the last machine back."); };

  // ---- A run that wins ----
  const ASK = {parts: ["It rolls!", "Now add a part or two for a friend to work out."], easy: ["It rolls!", "It works with no parts at all, so there is nothing to work out yet. Move something so the parts are needed."], bolt: ["So close!", "The ball reached the bowl but missed the golden bolt. Move the bolt onto its path."], fails: ["Try once more", "Press Go again to check your machine."]};
  G.making.won = () => { const why = T.madeProblem(M), n = M.parts.length;
    G.sheet(`<div class="tk-cheer nt-wc-art"><img src="/tinker2/art/pooch-catch.webp" alt="Pooch with the biscuit"></div><p class="tk-kick nt-wc-kicker">Your machine</p><h2 class="nt-wc-title" id="panel-title">${why ? ASK[why][0] : "Your machine works!"}</h2><p class="nt-wc-line">${why ? ASK[why][1] : `Send it to a friend. They get the wall with ${n === 1 ? "the part" : `all ${n} parts`} back in the box.`}</p><div class="tk-row nt-wc-actions"><button class="tk-btn nt-candy ${why ? "green" : "cream"}" id="w-keep">Keep building</button>${why ? "" : `<button class="tk-btn go nt-candy green" id="w-share" data-nt-share data-nt-share-kind="machine" data-nt-share-text="I built a machine in Tinker Factory. Can you make it work?" data-nt-share-extra="m=${T.packMachine(M)}">Share it</button>`}</div>`, true);
    $("w-keep").onclick = G.making.wall; ($("w-share") || $("w-keep")).focus(); };
  G.making.wall = () => { G.closeSheet(); G.toBuild(); show(); };
  G.making.render = () => { render(); $("btn-hint").disabled = G.phase() === "run" || !past.length; $("btn-clear").disabled = G.phase() === "run"; };
  document.body.classList.add("mk"); show(); G.talk(M.parts.length ? "Welcome back! Your machine is just as you left it." : "Your own wall! Drag pieces up from the box, then press Go to try it.");
  window.TinkerBuild = {machine: () => copy(M), set(m) { M = copy(m); keep(); show(); }};
}
