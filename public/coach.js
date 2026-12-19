// First-play guide (new look, Dec 2026): the one way every game teaches itself to a new player. Instead of a rules
// card, a painted pup in a candy speech card says one short thing at a time, the rest of the screen dims, a glowing
// ring and a tapping hand point at the very thing to touch, and the step moves on as soon as the player does it (or
// taps "Got it"). Each step ends with a sparkle and a chime, and the last one with a cheer. Shown once per game
// (localStorage nt-coach-<game>); "Skip" ends it for good. It waits for the storybook arrival and any open dialog.
// Games call it through juice.js (NTCoach.run(game, steps)), which loads this file only for players who need it.
// opt: {kick: the card's small heading ("How to play"), once: mark it seen as it shows, done: the last word, replay, delay}.
// A step: {at: selector | () => element, text, until: "ok" | "tap" | "drag" | (next => cleanup), to: selector | () => element | {x, y}}.
const CSS = `.ntc{position:fixed;inset:0;z-index:2147482000;pointer-events:none;font-family:'DM Sans',system-ui,sans-serif}
.ntc-shade{position:fixed;inset:0;background:#1a0f2e59;opacity:0;transition:opacity .3s}.ntc.has-shade .ntc-shade{opacity:1}.ntc.has-spot .ntc-shade{opacity:0}
.ntc-spot{position:fixed;left:0;top:0;border-radius:18px;box-shadow:0 0 0 3px #ffe17a,0 0 22px 6px #ffd65acc,0 0 0 200vmax #1a0f2e59;opacity:0;transition:opacity .3s,width .35s cubic-bezier(.3,1.3,.5,1),height .35s cubic-bezier(.3,1.3,.5,1),transform .35s cubic-bezier(.3,1.3,.5,1)}
.ntc.has-spot .ntc-spot{opacity:1;animation:ntc-glow 1.4s ease-in-out infinite}
.ntc-hand{position:fixed;left:0;top:0;width:76px;height:76px;margin:-2px 0 0 -24px;opacity:0;filter:drop-shadow(0 6px 6px #2a1a0a66);transition:opacity .25s}.ntc-hand img{display:block;width:76px;height:76px}
.ntc.has-spot .ntc-hand{opacity:1}.ntc-hand i{display:block;transform-origin:30% 5%;animation:ntc-tap 1.1s ease-in-out infinite}
.ntc-hand b{position:absolute;left:24px;top:2px;width:44px;height:44px;margin:-22px;border-radius:50%;border:3px solid #fff;opacity:0;animation:ntc-ripple 1.1s ease-out infinite}
.ntc.is-drag .ntc-hand i{animation:none}.ntc.is-drag .ntc-hand b{display:none}
.ntc-card{position:fixed;left:50%;width:min(92vw,430px);display:flex;align-items:flex-end;gap:10px;padding:12px 14px 12px 10px;border:3px solid #fff;border-radius:24px;background:linear-gradient(180deg,#fffdf6,#ffeccb);box-shadow:inset 0 -4px 0 #e8b86a,0 10px 26px #2a1a0a59;color:#4a2c0c;pointer-events:auto;transform:translateX(-50%);animation:ntc-pop .45s cubic-bezier(.3,1.5,.5,1) both}
.ntc-card.is-top{top:calc(env(safe-area-inset-top,0px) + 66px)}.ntc-card.is-bottom{bottom:calc(env(safe-area-inset-bottom,0px) + 14px)}
.ntc-card::after{content:"";position:absolute;left:var(--tail,50%);width:22px;height:22px;margin-left:-11px;background:inherit;border:inherit;border-width:0 3px 3px 0;transform:rotate(45deg);box-shadow:4px 4px 0 -1px #e8b86a}
.ntc-card.is-top::after{bottom:-13px}.ntc-card.is-bottom::after{top:-13px;transform:rotate(225deg);box-shadow:none;background:#fffdf6}.ntc-card.no-tail::after{display:none}
.ntc-pup{flex:0 0 auto;width:74px;height:74px;margin:-30px 0 -4px -4px;object-fit:contain;filter:drop-shadow(0 4px 4px #2a1a0a40);animation:ntc-bob 2.4s ease-in-out infinite}
.ntc-body{flex:1;min-width:0}.ntc-kick{display:flex;justify-content:space-between;font:400 .82rem/1 'Lilita One',Outfit,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#d0602a}
.ntc-text{margin:5px 0 8px;font:800 1.02rem/1.32 'DM Sans',system-ui,sans-serif}
.ntc-row{display:flex;align-items:center;gap:10px}.ntc-dots{flex:1;display:flex;gap:5px}.ntc-dots i{width:8px;height:8px;border-radius:50%;background:#e8cfa4}.ntc-dots i.on{background:#ff8a3d;box-shadow:0 0 6px #ffb070}
.ntc-skip{min-height:44px;padding:0 8px;border:0;background:none;color:#8a5a22;font:700 .88rem 'DM Sans',system-ui,sans-serif;text-decoration:underline;cursor:pointer}
.ntc-ok{min-height:44px!important;font:400 1rem 'Lilita One',Outfit,system-ui,sans-serif!important}.ntc-ok[hidden]{display:none!important}
.ntc-card.is-done .ntc-skip{visibility:hidden}.ntc-card.is-done .ntc-text{font:400 1.3rem/1.2 'Lilita One',Outfit,system-ui,sans-serif;color:#2f8f3a}
html.dark-mode .ntc-card{border-color:#ffffff59;background:linear-gradient(180deg,#3d3656,#29233a);box-shadow:inset 0 -4px 0 #15111f,0 10px 26px #0009;color:#fff1da}
html.dark-mode .ntc-card.is-bottom::after{background:#3d3656}html.dark-mode .ntc-kick{color:#ffb27a}html.dark-mode .ntc-skip{color:#e3d2bd}html.dark-mode .ntc-dots i{background:#5a5070}html.dark-mode .ntc-card.is-done .ntc-text{color:#8be08f}
.ntc.is-out{opacity:0;transition:opacity .3s}
@keyframes ntc-pop{0%{transform:translateX(-50%) scale(.4);opacity:0}70%{transform:translateX(-50%) scale(1.05)}100%{transform:translateX(-50%)}}
@keyframes ntc-glow{50%{box-shadow:0 0 0 4px #fff3b0,0 0 34px 12px #ffd65ae6,0 0 0 200vmax #1a0f2e59}}
@keyframes ntc-tap{0%,100%{transform:translateY(8px)}45%{transform:translateY(-6px) rotate(-6deg)}60%{transform:translateY(10px) scale(.92)}}
@keyframes ntc-ripple{55%{opacity:0;transform:scale(.4)}62%{opacity:.9}100%{opacity:0;transform:scale(1.6)}}
@keyframes ntc-bob{50%{transform:translateY(-4px) rotate(-3deg)}}
html[data-portfolio-motion=reduce] .ntc *,html.pref-reduced-motion .ntc *{animation:none!important;transition:none!important}`;

const key = game => "nt-coach-" + game;
const J = () => window.NTJuice;
const find = at => typeof at === "function" ? at() : at ? document.querySelector(at) : null;
const shown = el => { if (!el || !el.isConnected) return null; const r = el.getBoundingClientRect(); return r.width || r.height ? r : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// True when this player still needs the guide for this game (the game then skips its own older first-time hints).
// Automated browsers never get it unless the page has ?coach, so tests start in play as before.
export function owns(game) { try { return !window.NTDemo && (!navigator.webdriver || new URLSearchParams(location.search).has("coach")) && !localStorage.getItem(key(game)); } catch { return false; } }

let running = null;
// Runs the guide once for a new player of this game; resolves true when it finished, false when skipped or not needed.
export async function run(game, steps, opt = {}) {
  if (running || !steps?.length || (!opt.replay && !owns(game))) return false;
  running = game;
  // Let the storybook arrival and any dialog the game opened first (a level card, a new-part card) finish.
  const blocked = () => document.querySelector(".nt-entry") || [...document.querySelectorAll("dialog[open], .home-modal:not([hidden]), [role=dialog][aria-modal=true]")].some(d => d.getClientRects().length && getComputedStyle(d).visibility !== "hidden");
  for (let i = 0; i < 240 && blocked(); i++) await wait(250);
  await wait(opt.delay ?? 350);
  // opt.once marks the guide seen as it starts, for a guide whose last step leaves the page (home's Play button).
  if (opt.once) try { localStorage.setItem(key(game), String(Date.now())); } catch {}
  const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
  const root = document.createElement("div"); root.className = "ntc";
  root.innerHTML = `<div class="ntc-shade"></div><div class="ntc-spot"></div><div class="ntc-hand" aria-hidden="true"><b></b><i><img src="/images/companions/paw-point.webp" alt="" width="76" height="76"></i></div>
<div class="ntc-card" role="dialog" aria-label="${opt.kick || "How to play"}"><img class="ntc-pup" alt="" width="74" height="74"><div class="ntc-body"><div class="ntc-kick"><span>${opt.kick || "How to play"}</span><span class="ntc-n"></span></div>
<p class="ntc-text" role="status" aria-live="polite"></p><div class="ntc-row"><button class="ntc-skip" type="button">Skip</button><span class="ntc-dots" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</span><button class="ntc-ok nt-candy green" type="button">Got it</button></div></div></div>`;
  document.body.append(root);
  const $ = s => root.querySelector(s), spot = $(".ntc-spot"), hand = $(".ntc-hand"), card = $(".ntc-card"), ok = $(".ntc-ok"), pup = $(".ntc-pup");
  let step = null, cleanup = null, raf = 0, t0 = 0, resolveStep = null, skipped = false;
  const motion = !J()?.reduced?.();
  // Keeps the ring, the hand and the card on the target as the page moves (boards re-lay, phones scroll).
  const track = now => {
    const el = find(step?.at), r = shown(el);
    root.classList.toggle("has-spot", !!r); root.classList.toggle("has-shade", !r);
    if (r) {
      const pad = step.pad ?? 8, w = r.width + pad * 2, h = r.height + pad * 2;
      spot.style.width = w + "px"; spot.style.height = h + "px"; spot.style.transform = `translate(${r.left - pad}px,${r.top - pad}px)`;
      let hx = r.left + r.width / 2, hy = r.top + r.height / 2;
      if (step.until === "drag") { const to = typeof step.to === "object" && "x" in step.to ? step.to : shown(find(step.to)), tx = to ? (to.left ?? to.x) + (to.width || 0) / 2 : hx + 60, ty = to ? (to.top ?? to.y) + (to.height || 0) / 2 : hy; const k = motion ? Math.min(1, ((now - t0) % 1800) / 1300) : 0, e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; hx += (tx - hx) * e; hy += (ty - hy) * e; }
      hand.style.transform = `translate(${hx}px,${hy}px)`;
      const top = r.top + r.height / 2 > innerHeight * .52; card.classList.toggle("is-top", top); card.classList.toggle("is-bottom", !top); card.classList.remove("no-tail");
      card.style.setProperty("--tail", Math.max(30, Math.min(card.offsetWidth - 30, r.left + r.width / 2 - card.getBoundingClientRect().left)) + "px");
    } else { card.classList.add("is-bottom", "no-tail"); card.classList.remove("is-top"); }
    raf = requestAnimationFrame(track);
  };
  const finish = () => { cancelAnimationFrame(raf); cleanup?.(); root.classList.add("is-out"); setTimeout(() => { root.remove(); style.remove(); }, 320); try { localStorage.setItem(key(game), String(Date.now())); } catch {} running = null; };
  $(".ntc-skip").onclick = () => { skipped = true; resolveStep?.(); };
  ok.onclick = () => resolveStep?.();
  raf = requestAnimationFrame(track);
  for (let i = 0; i < steps.length && !skipped; i++) {
    step = steps[i]; t0 = performance.now();
    $(".ntc-n").textContent = steps.length > 1 ? `${i + 1} of ${steps.length}` : "";
    $(".ntc-text").textContent = step.text;
    root.querySelectorAll(".ntc-dots i").forEach((d, k) => d.classList.toggle("on", k <= i));
    pup.src = `/images/companions/${step.pup || (i % 2 ? "mack" : "pooch")}-explain.webp`;
    root.classList.toggle("is-drag", step.until === "drag");
    ok.hidden = !!step.until && step.until !== "ok";
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
    if (i) J()?.play?.("pop");
    await new Promise(resolve => {
      resolveStep = resolve;
      // A press counts when it lands on the target (or, for a selector, on any element it matches) or inside its glow ring.
      const inTarget = e => { if (typeof step.at === "string" && e.target.closest?.(step.at)) return true; const r = shown(find(step.at)), p = step.pad ?? 8; return !!r && e.clientX >= r.left - p && e.clientX <= r.right + p && e.clientY >= r.top - p && e.clientY <= r.bottom + p; };
      if (typeof step.until === "function") cleanup = step.until(resolve);
      else if (step.until === "tap") { const on = e => { if (inTarget(e)) setTimeout(resolve, 60); }; document.addEventListener("pointerdown", on, true); cleanup = () => document.removeEventListener("pointerdown", on, true); }
      else if (step.until === "drag") { let down = false; const d = e => { down = inTarget(e); }, u = () => { if (down) setTimeout(resolve, 120); down = false; }; document.addEventListener("pointerdown", d, true); document.addEventListener("pointerup", u, true); cleanup = () => { document.removeEventListener("pointerdown", d, true); document.removeEventListener("pointerup", u, true); }; }
      else cleanup = null;
    });
    cleanup?.(); cleanup = null; resolveStep = null;
    if (skipped) break;
    const r = shown(find(step.at)); if (r) { J()?.burst?.({x: r.left + r.width / 2, y: r.top + r.height / 2}, {count: 10, size: 8}); J()?.sparkle?.({x: r.left + r.width / 2, y: r.top + r.height / 2}, {count: 6}); }
    J()?.play?.("star", i);
    await wait(step.after ?? 380);
  }
  if (!skipped) {
    // The last word: a cheer from the pup, then the guide steps aside.
    step = null; ok.hidden = true; card.classList.add("is-done"); $(".ntc-text").textContent = opt.done || "You've got it. Have fun!"; $(".ntc-n").textContent = ""; pup.src = "/images/companions/pooch-cheer.webp";
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; J()?.play?.("shine");
    const c = card.getBoundingClientRect(); J()?.burst?.({x: c.left + c.width / 2, y: c.top}, {big: true, count: 14, size: 10});
    await new Promise(r => { const t = setTimeout(r, 1600); card.addEventListener("pointerdown", () => { clearTimeout(t); r(); }, {once: true}); });
  }
  finish();
  return !skipped;
}
