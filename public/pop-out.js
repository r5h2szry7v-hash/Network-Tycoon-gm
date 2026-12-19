// The tray pop-out (Dec 2026), shared by Tinker Factory and Network Tycoon 2: when a card in a part tray is picked, it
// squashes down, springs up and settles a little higher, while its picture jumps out of the card, wobbles and stays
// poking out above it; a soft light burst and a few sparkles go off behind it, with a bright pluck. Deselecting lets the
// picture sink back in. Each game marks the picked card with aria-pressed="true"; watch(tray, cardSelector, artSelector)
// does the rest. pop(card) plays it by hand (Tinker's drag from the tray). Reduced motion keeps the raised, popped-out
// look and drops the bounce, burst and sparkles.
(() => {
  "use strict";
  if (window.NTPopOut) return;
  const J = () => window.NTJuice, reduced = () => !!J()?.reduced?.() || document.documentElement.matches("[data-portfolio-motion=reduce],.pref-reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = `.nt-pop-card{z-index:3}
.nt-pop-card.nt-pop-go{animation:nt-pop-card .52s cubic-bezier(.3,1.4,.5,1) both}
.nt-pop-art{transition:transform .22s cubic-bezier(.3,1.3,.5,1),filter .22s;transform-origin:50% 100%;position:relative;z-index:2}
.nt-pop-card .nt-pop-art{transform:translateY(-4px) scale(1.12);filter:drop-shadow(0 6px 5px #0004)}
.nt-pop-card.nt-pop-go .nt-pop-art{animation:nt-pop-art .6s cubic-bezier(.3,1.5,.5,1) both}
.nt-pop-burst{position:absolute;left:50%;top:42%;width:120%;aspect-ratio:1;border-radius:50%;pointer-events:none;z-index:0;transform:translate(-50%,-50%) scale(.3);background:radial-gradient(circle,#fff8d6 0,#ffd56acc 30%,#ffb03a55 52%,#ffb03a00 70%);animation:nt-pop-burst .5s ease-out forwards}
@keyframes nt-pop-card{0%{transform:translateY(0) scale(1)}16%{transform:translateY(3px) scale(1.07,.86)}42%{transform:translateY(-16px) scale(.95,1.1)}68%{transform:translateY(-4px) scale(1.04,.97)}100%{transform:translateY(-6px) scale(1)}}
@keyframes nt-pop-art{0%{transform:none}18%{transform:translateY(4px) scale(.9,.84)}46%{transform:translateY(-26px) scale(1.42) rotate(-7deg)}70%{transform:translateY(-1px) scale(1.06,1.2) rotate(4deg)}86%{transform:translateY(-6px) scale(1.16,1.08) rotate(-1deg)}100%{transform:translateY(-4px) scale(1.12)}}
@keyframes nt-pop-burst{0%{opacity:.95;transform:translate(-50%,-50%) scale(.3)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}}
:is([data-portfolio-motion=reduce],.pref-reduced-motion) .nt-pop-card.nt-pop-go,:is([data-portfolio-motion=reduce],.pref-reduced-motion) .nt-pop-card.nt-pop-go .nt-pop-art{animation:none}
@media (prefers-reduced-motion:reduce){.nt-pop-card.nt-pop-go,.nt-pop-card.nt-pop-go .nt-pop-art{animation:none}}`;
  const style = document.createElement("style"); style.textContent = css; document.head.append(style);
  // The pluck: a quick rising "bloop" with a breath of air, through the shared mixer and the shared sound switch.
  function pluck() { try { if (localStorage.getItem("nt-sound") === "off") return; } catch {} const m = J()?.mixer?.(); if (!m) return; const a = m.ctx, t = a.currentTime;
    const voice = (type, f0, f1, dur, vol, at = 0) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur * .7); g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur); o.connect(g); g.connect(m.out); o.start(t + at); o.stop(t + at + dur + .02); };
    voice("sine", 330, 980, .16, .42); voice("triangle", 660, 1960, .1, .12, .015); voice("sine", 1568, 1568, .22, .1, .07); }
  // Plays the pop on one card: restart the keyframes, add a light burst behind it, sparkles and the pluck.
  function pop(card, art) {
    if (!card) return; const pic = art || card.querySelector(".nt-pop-art") || card.querySelector("canvas,img"); if (pic) pic.classList.add("nt-pop-art"); card.classList.add("nt-pop-card");
    pluck(); if (reduced()) return;
    card.classList.remove("nt-pop-go"); void card.offsetWidth; card.classList.add("nt-pop-go");
    const burst = document.createElement("span"); burst.className = "nt-pop-burst"; burst.setAttribute("aria-hidden", "true"); card.prepend(burst); burst.addEventListener("animationend", () => burst.remove(), {once: true}); setTimeout(() => burst.remove(), 900);
    J()?.sparkle?.(card, {count: 7}); }
  // Lets a card's picture sink back in once it is no longer picked.
  function settle(card) { card.classList.remove("nt-pop-card", "nt-pop-go"); }
  // Watches a tray: a card that turns aria-pressed="true" pops; one that turns it off settles. A card that is drawn
  // already picked (the tray was rebuilt) shows the popped-out look without playing it again.
  function watch(tray, cardSel, artSel = "canvas") {
    if (!tray || tray.__ntPop) return; tray.__ntPop = true;
    const mark = c => { const a = c.querySelector(artSel); if (a) a.classList.add("nt-pop-art"); if (c.getAttribute("aria-pressed") === "true") c.classList.add("nt-pop-card"); };
    new MutationObserver(list => { for (const r of list) {
      if (r.type === "childList") { for (const n of r.addedNodes) if (n.nodeType === 1 && n.matches(cardSel)) mark(n); continue; }
      const c = r.target; if (!c.matches?.(cardSel)) continue; const on = c.getAttribute("aria-pressed") === "true", was = r.oldValue === "true";
      if (on && !was) pop(c, c.querySelector(artSel)); else if (!on && was) settle(c); } }).observe(tray, {subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed"], attributeOldValue: true});
    tray.querySelectorAll(cardSel).forEach(mark); }
  window.NTPopOut = {pop, settle, watch};
})();
