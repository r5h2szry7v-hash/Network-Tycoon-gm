// Storybook arrival (new look, Dec 2026): opening a game from the journey map plays a short arrival in the home
// screen's look. The painted town fades in, the game's house drops onto its spot and its windows light up, a cream
// ribbon pops in with the game's name and a one-line goal, sparkles burst, then the view swoops in through the door
// and the game is ready. About 1.9 s; a tap anywhere skips it. Played once per game per visit (30 minutes),
// never with Reduce Motion, and not under automation unless the page has ?entry (so tests start straight in play).
const GAMES = {flow: ["Great Flow Expedition", "Turn the pipes, then let the water flow."], paws: ["Pawprint Pursuit", "Grab every treat, then find the way out."], match: ["Match Garden", "Find the pairs to make the garden bloom."], rescue: ["Critter Rescue", "Read the clues and clear a safe trail."], starlight: ["Starlight Tracer", "Trace the stars to light up the sky."], tangle: ["Twinkle Tangle", "Untangle the lights so no strands cross."], tinker: ["Tinker Factory", "Build a machine that rolls the marble home."], tinker2: ["Tinker Factory", "Drop in the parts, press Go, roll a biscuit to Pooch."], tycoon2: ["Network Tycoon 2", "Run lines past front doors. Light up every home."]};
// The town house each game's arrival shows, where its picture's name differs from the game's folder (/tinker2/ lives in the tinker house).
const HOUSE = {tinker2: "tinker"};
const GAP = 18e5, CSS = `.nt-entry{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;background:#8fd0ff url(/images/town/backdrop-tall-day.webp) center 30%/cover;cursor:pointer;animation:nt-entry-in .25s ease-out both}
@media (min-aspect-ratio:1/1){.nt-entry{background-image:url(/images/town/backdrop-wide-day.webp)}}
html.dark-mode .nt-entry{background-color:#1c1838;background-image:url(/images/town/backdrop-tall-night.webp)}
@media (min-aspect-ratio:1/1){html.dark-mode .nt-entry{background-image:url(/images/town/backdrop-wide-night.webp)}}
.nt-entry::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,#fff8d066,#0000 55%),linear-gradient(#0000 55%,#2a1a0a55)}
.nt-entry-stage{position:relative;display:flex;flex-direction:column;align-items:center;margin-top:-4vh;animation:nt-entry-zoom .5s cubic-bezier(.5,0,.8,.4) 1.45s forwards}
.nt-entry-house{position:relative;height:min(38vh,300px);animation:nt-entry-drop .7s cubic-bezier(.3,1.4,.5,1) .05s both}
.nt-entry-house img{display:block;height:100%;width:auto;filter:drop-shadow(0 14px 14px #2a1a0a66) saturate(.75) brightness(.9);animation:nt-entry-lit .35s ease-out .7s forwards}
.nt-entry-ribbon{position:relative;margin-top:-18px;padding:10px 28px 12px;border:3px solid #fff;border-radius:20px;background:linear-gradient(180deg,#fffdf6,#ffe7bd);box-shadow:inset 0 -4px 0 #e2ad5c,0 8px 20px #2a1a0a66;text-align:center;color:#4a2c0c;animation:nt-entry-pop .45s cubic-bezier(.3,1.6,.5,1) .55s both}
.nt-entry-ribbon::before,.nt-entry-ribbon::after{content:"";position:absolute;top:14px;width:26px;height:36px;background:linear-gradient(180deg,#ff8a5c,#e0592e);z-index:-1}
.nt-entry-ribbon::before{left:-18px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,34% 50%)}.nt-entry-ribbon::after{right:-18px;clip-path:polygon(0 0,100% 0,66% 50%,100% 100%,0 100%)}
.nt-entry-ribbon b{display:block;font:400 clamp(1.5rem,7vw,2.2rem)/1.05 'Lilita One',Outfit,system-ui,sans-serif;letter-spacing:.01em}
.nt-entry-ribbon span{display:block;margin-top:4px;font:700 .9rem/1.3 'DM Sans',system-ui,sans-serif;color:#8a5a22}
html.dark-mode .nt-entry-ribbon{border-color:#ffffff59;background:linear-gradient(180deg,#3d3656,#29233a);box-shadow:inset 0 -4px 0 #15111f,0 8px 20px #0009;color:#fff1da}html.dark-mode .nt-entry-ribbon span{color:#e3d2bd}
.nt-entry.is-out{animation:nt-entry-out .3s ease-in forwards}
@keyframes nt-entry-in{from{opacity:0}}@keyframes nt-entry-out{to{opacity:0}}
@keyframes nt-entry-drop{0%{transform:translateY(-70vh) scale(.8)}60%{transform:translateY(0) scale(1.06,.92)}80%{transform:translateY(-10px) scale(.98,1.03)}100%{transform:none}}
@keyframes nt-entry-lit{to{filter:drop-shadow(0 14px 14px #2a1a0a66) drop-shadow(0 0 22px #ffd65a)}}
@keyframes nt-entry-pop{0%{transform:scale(0)}70%{transform:scale(1.08)}100%{transform:none}}
@keyframes nt-entry-zoom{to{transform:scale(3.2) translateY(6%);opacity:0}}`;

// Plays the arrival for this game unless it already played within 30 minutes (or Reduce Motion / automation says not to).
export function playEntry(game) {
  const info = GAMES[game], url = new URLSearchParams(location.search), key = "nt-entry-" + game;
  if (!info || document.querySelector(".nt-entry")) return;
  const forced = url.has("entry"), reduce = document.documentElement.dataset.portfolioMotion === "reduce";
  let last = 0; try { last = +sessionStorage.getItem(key) || 0; } catch {}
  if (!forced && (navigator.webdriver || window.NTDemo || window.NTPortal || reduce || Date.now() - last < GAP)) return;
  try { sessionStorage.setItem(key, String(Date.now())); } catch {}
  const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
  const wrap = document.createElement("div"); wrap.className = "nt-entry"; wrap.setAttribute("role", "status"); wrap.setAttribute("aria-label", info[0]);
  wrap.innerHTML = `<div class="nt-entry-stage" aria-hidden="true"><div class="nt-entry-house"><img src="/images/town/thumb/${HOUSE[game] || game}-on.webp" alt="" width="200" height="300"></div><div class="nt-entry-ribbon"><b>${info[0]}</b><span>${info[1]}</span></div></div>`;
  document.body.append(wrap);
  const J = window.NTJuice, house = wrap.querySelector(".nt-entry-house");
  let done = false;
  const end = () => { if (done) return; done = true; wrap.classList.add("is-out"); setTimeout(() => { wrap.remove(); style.remove(); }, 300); };
  setTimeout(() => { if (!done && J) { J.burst?.(house, {count: 14}); J.sparkle?.(house); J.play?.("pop"); } }, 720);
  setTimeout(end, 1900);
  wrap.addEventListener("pointerdown", end);
  addEventListener("keydown", end, {once: true});
}
