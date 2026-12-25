// Chapter goal cleared, in the game (Gary, Dec 13): the moment a win clears this game's stop on the storybook road, a
// celebration plays over the game. A sunburst spins up, the game's house drops in and lights up, a ribbon says which
// stop was cleared (or that the whole chapter is done), the chapter's stop dots fill with the new one popping in, and
// stars, confetti and a chime go off. Then two choices: "Back to the map" (home, where the Treats are paid and Mack
// and Pooch walk on) or "Keep playing". Each stop cheers once (localStorage nt-road-cheered). Never in the Daily Pack.
import {NEIGHBORS, SAYS, neighbors} from "./story-lines.js";
import {CHAPTER_STOPS, FAVOR_TREATS, roadState, readRoad, GAME_NAMES, CHAPTER_TREATS} from "./road.js";

const KEY = "nt-road-cheered";
const CSS = `.nt-stop{position:fixed;inset:0;z-index:2147482500;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:16px;background:radial-gradient(circle at 50% 42%,#3a215e99,#12082acc);font-family:'DM Sans',system-ui,sans-serif;animation:nt-stop-in .3s ease-out both}
.nt-stop-rays{position:absolute;left:50%;top:38%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;background:repeating-conic-gradient(from 0deg,#ffe58a40 0 9deg,#0000 9deg 20deg);-webkit-mask:radial-gradient(circle,#000 0,#0000 55%);mask:radial-gradient(circle,#000 0,#0000 55%);animation:nt-stop-spin 14s linear infinite,nt-stop-in .8s ease-out both;pointer-events:none}
.nt-stop,.nt-stop *{box-sizing:border-box}
.nt-stop-card{position:relative;width:min(100%,400px);padding:96px 20px 20px;border:4px solid #fff;border-radius:32px;background:linear-gradient(180deg,#fffdf6,#ffeccb);box-shadow:inset 0 -6px 0 #e8b86a,0 18px 40px #0009;text-align:center;color:#4a2c0c;animation:nt-stop-pop .55s cubic-bezier(.3,1.5,.5,1) .1s both}
.nt-stop-house{position:absolute;left:50%;top:-92px;height:170px;margin-left:-60px;width:120px;object-fit:contain;filter:drop-shadow(0 12px 12px #2a1a0a66) saturate(.6) brightness(.85);animation:nt-stop-drop .7s cubic-bezier(.3,1.4,.5,1) .25s both,nt-stop-lit .5s ease-out .95s forwards}
.nt-stop-ribbon{position:relative;display:inline-block;margin:0 0 6px;padding:8px 22px 10px;border:3px solid #fff;border-radius:16px;background:linear-gradient(180deg,#ffb347,#f07a1a);color:#fff;font:400 clamp(1.4rem,6.4vw,1.9rem)/1.05 'Lilita One',Outfit,system-ui,sans-serif;text-shadow:0 2px 0 #a8460a;box-shadow:inset 0 -4px 0 #c45a10,0 6px 14px #2a1a0a40;animation:nt-stop-pop .45s cubic-bezier(.3,1.6,.5,1) .55s both}
.nt-stop.is-chapter .nt-stop-ribbon{background:linear-gradient(180deg,#8ef06a,#2fbf4a);text-shadow:0 2px 0 #0d5a1f;box-shadow:inset 0 -4px 0 #16802c,0 6px 14px #2a1a0a40}
.nt-stop-goal{margin:8px 0 0;font:800 1.02rem/1.35 'DM Sans',system-ui,sans-serif}.nt-stop-goal::before{content:"✓ ";color:#2fbf4a}
.nt-stop-dots{display:flex;justify-content:center;gap:7px;margin:14px 0 6px}.nt-stop-dots i{width:16px;height:16px;border-radius:50%;background:#ecd8b4;box-shadow:inset 0 2px 3px #0002}
.nt-stop-dots i.on{background:radial-gradient(circle at 35% 30%,#fff6c4,#ffc928 45%,#e59a00);box-shadow:0 0 8px #ffcf4a}.nt-stop-dots i.new{animation:nt-stop-dot .6s cubic-bezier(.3,1.8,.5,1) 1.1s both}
.nt-stop-note{margin:4px 0 14px;font:700 .92rem/1.35 'DM Sans',system-ui,sans-serif;color:#8a5a22}.nt-stop-note b{color:#d0602a}.nt-stop-steep{display:inline-block;margin:8px 0 0;padding:5px 14px 6px;border-radius:999px;background:linear-gradient(180deg,#7cc4ff,#2f7fe0);box-shadow:inset 0 -3px 0 #1c5db0;color:#fff;font:400 1rem/1 'Lilita One',Outfit,system-ui,sans-serif;text-shadow:0 1px 0 #1c4f96}
.nt-stop-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.nt-stop-row .nt-candy{flex:1 1 140px;min-height:52px!important;padding-left:.8em!important;padding-right:.8em!important;white-space:nowrap;font-size:1.05rem!important}
.nt-stop-row>*{animation:nt-stop-pop .4s cubic-bezier(.3,1.6,.5,1) both}.nt-stop-row>:nth-child(1){animation-delay:1.25s}.nt-stop-row>:nth-child(2){animation-delay:1.35s}
html.dark-mode .nt-stop-card{border-color:#ffffff59;background:linear-gradient(180deg,#3d3656,#29233a);box-shadow:inset 0 -6px 0 #15111f,0 18px 40px #000b;color:#fff1da}html.dark-mode .nt-stop-note{color:#e3d2bd}html.dark-mode .nt-stop-note b{color:#ffb27a}html.dark-mode .nt-stop-dots i:not(.on){background:#5a5070}
.nt-stop-say{display:flex;align-items:center;gap:10px;margin:12px 0 4px;padding:9px 12px;border-radius:18px;background:#fff;box-shadow:inset 0 -3px 0 #f0dcb4;text-align:left;font:700 .92rem/1.35 'DM Sans',system-ui,sans-serif;color:#5a3a16}.nt-stop-say img{width:54px;height:54px;object-fit:contain;flex:none}.nt-stop-say b{display:block;color:#c0521c}html.dark-mode .nt-stop-say{background:#ffffff14;box-shadow:none;color:#f4e6d2}html.dark-mode .nt-stop-say b{color:#ffb27a}
.nt-stop.is-out{animation:nt-stop-out .25s ease-in forwards}
@keyframes nt-stop-in{from{opacity:0}}@keyframes nt-stop-out{to{opacity:0}}@keyframes nt-stop-spin{to{transform:rotate(1turn)}}
@keyframes nt-stop-pop{0%{transform:scale(.3);opacity:0}70%{transform:scale(1.06)}100%{transform:none;opacity:1}}
@keyframes nt-stop-drop{0%{transform:translateY(-60vh) scale(.8)}60%{transform:translateY(0) scale(1.08,.9)}80%{transform:translateY(-8px) scale(.98,1.03)}100%{transform:none}}
@keyframes nt-stop-lit{to{filter:drop-shadow(0 12px 12px #2a1a0a66) drop-shadow(0 0 26px #ffd65a)}}
@keyframes nt-stop-dot{0%{transform:scale(0)}60%{transform:scale(1.7)}100%{transform:none}}
html[data-portfolio-motion=reduce] .nt-stop,html[data-portfolio-motion=reduce] .nt-stop *,html.pref-reduced-motion .nt-stop,html.pref-reduced-motion .nt-stop *{animation:none!important}`;

const readCheered = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };

// After a win in `game`: if that win cleared this game's stop in the current chapter (not yet paid on the map and not
// yet cheered), plays the celebration once. Called by treats.js a beat after the win, so the game's own win shows first.
export function check(game) {
  // Automated browsers skip it unless the page has ?road, so tests that win levels keep playing undisturbed.
  if (window.NTDaily || document.querySelector(".nt-stop") || (navigator.webdriver && !new URLSearchParams(location.search).has("road"))) return false;
  game = game === "tinker2" ? "tinker" : game; // the new Tinker Factory reports its own name; the road has one Tinker house
  const state = roadState(), road = readRoad(), cheered = readCheered(), fresh = s => s.game === game && s.done && !road.paid[s.id] && !cheered[s.id];
  const ch = state.chapters.slice(0, state.chapters.indexOf(state.current) + 1).find(c => c.stops.some(fresh)), stop = ch?.stops.find(fresh);
  if (!stop) return false;
  const whole = ch.complete && !road.paid[ch.n] && !cheered["c" + ch.n]; if (whole) cheered["c" + ch.n] = 1; // the stop that finishes the chapter; the ones after it are a bonus
  cheered[stop.id] = 1; try { localStorage.setItem(KEY, JSON.stringify(cheered)); } catch {}
  // Story three's lines are in their own file, fetched only once somebody is there.
  (ch.n > 14 ? import("./story-three.js").then(m => m.SAYS_THREE) : Promise.resolve(SAYS)).catch(() => ({})).then(says => show(ch, stop, whole, says[ch.n]?.[stop.game]));
  return true;
}

// A feat that counted but hasn't cleared the stop yet (chapter 4 on): a small note at the top with the count so far. On a stop with two
// ways up, the way this win moved leads (up: the steep one) and the other's count stands under it.
export function tally(id, up) {
  if (document.querySelector(".nt-stop,.nt-tally") || (navigator.webdriver && !new URLSearchParams(location.search).has("road"))) return;
  const ch = roadState().chapters.find(c => c.stops.some(s => s.id === id)), s = ch?.stops.find(s => s.id === id); if (!s || s.done) return;
  note(`<img src="/images/${ch.place || "town"}/thumb/${s.game}-on.webp" alt=""><span>${up ? `<b>Steep path: ${s.steep.count} of ${s.steep.need}</b>${s.steep.text}<small>Gentle path: ${s.count} of ${s.need}</small>` : `<b>${s.count} of ${s.need}</b>${s.text}${s.steep ? `<small>Steep path: ${s.steep.count} of ${s.steep.need}</small>` : ""}`}</span>`, s.steep ? 4600 : 3800); window.NTJuice?.play?.("star", s.count);
}
// Today's favor (public/favors.js), moved on or done by this win: the neighbor says thank you and the biscuits wait on the map.
export function favor(f) {
  if (document.querySelector(".nt-stop,.nt-tally") || (navigator.webdriver && !new URLSearchParams(location.search).has("road"))) return;
  const who = NEIGHBORS[f.game]; note(`<img class="who" src="${who.img}" alt=""><span><b>${f.done ? `Favor done! +${FAVOR_TREATS} on the map` : `${f.count} of ${f.need} for ${who.name.split(" ")[0]}`}</b>${f.done ? `“${f.thanks}”` : f.text}</span>`, f.done ? 6500 : 3800);
  const J = window.NTJuice; J?.play?.(f.done ? "win" : "star", f.count); if (f.done) J?.burst?.({x: innerWidth / 2, y: 110}, {count: 16, size: 9});
}
// The small card both use: slides in at the top, stays for `ms`, never takes a tap.
function note(html, ms = 3800) {
  const n = document.createElement("div"); n.className = "nt-tally"; n.setAttribute("role", "status");
  n.innerHTML = `<style>.nt-tally{position:fixed;z-index:2147482400;left:50%;top:calc(env(safe-area-inset-top) + 64px);box-sizing:border-box;display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100vw - 24px);padding:7px 16px 9px 8px;border:3px solid #fff;border-radius:20px;background:linear-gradient(180deg,#fffdf6,#ffeccb);box-shadow:inset 0 -4px 0 #e8b86a,0 10px 24px #2a1a0a59;color:#4a2c0c;font:700 .9rem/1.25 'DM Sans',system-ui,sans-serif;pointer-events:none;transform:translateX(-50%);animation:nt-tally var(--ms) ease both}.nt-tally img.who{width:54px;height:54px}.nt-tally img{width:34px;height:48px;object-fit:contain}.nt-tally small{display:block;margin-top:2px;font:700 .78rem/1.2 'DM Sans',system-ui,sans-serif;color:#7a4d1c}html.dark-mode .nt-tally small{color:#e3d2bd}.nt-tally b{display:block;font:400 1.15rem/1.1 'Lilita One',Outfit,system-ui,sans-serif;color:#d0602a}html.dark-mode .nt-tally{border-color:#ffffff59;background:linear-gradient(180deg,#3d3656,#29233a);box-shadow:inset 0 -4px 0 #15111f,0 10px 24px #000a;color:#fff1da}html.dark-mode .nt-tally b{color:#ffb27a}@keyframes nt-tally{0%{opacity:0;transform:translate(-50%,-30px) scale(.8)}9%{opacity:1;transform:translate(-50%,4px) scale(1.04)}13%,88%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-16px)}}</style>${html}`; n.style.setProperty("--ms", ms + "ms");
  document.body.append(n); setTimeout(() => n.remove(), ms);
}

// Plays the celebration for `stop` of chapter `ch`.
function show(ch, stop, whole, says) {
  const J = window.NTJuice, style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
  const who = neighbors(ch)[stop.game], next = !ch.complete && ch.stops.find(s => !s.done), left = ch.stops.length - ch.done;
  const wrap = document.createElement("div"); wrap.className = "nt-stop" + (whole ? " is-chapter" : "");
  wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "nt-stop-title");
  wrap.innerHTML = `<div class="nt-stop-rays" aria-hidden="true"></div><div class="nt-stop-card"><img class="nt-stop-house" src="/images/${ch.place || "town"}/thumb/${stop.game}-on.webp" alt="" width="120" height="170">
<h2 class="nt-stop-ribbon" id="nt-stop-title">${whole ? `Chapter ${ch.n} complete!` : ch.complete ? "Bonus stop cleared!" : `Stop ${stop.n} cleared!`}</h2>
${stop.steep?.done ? `<p class="nt-stop-steep">The steep path!</p>` : ""}<p class="nt-stop-goal">${stop.how}</p><div class="nt-stop-dots" aria-label="${ch.done} stops done in chapter ${ch.n}, ${CHAPTER_STOPS} finish it">${ch.stops.map(s => `<i class="${s.done ? "on" : ""}${s.id === stop.id ? " new" : ""}"></i>`).join("")}</div>${says ? `<p class="nt-stop-say"><img src="${who.img}" alt=""><span><b>${who.name}</b>${says}</span></p>` : ""}
<p class="nt-stop-note" role="status"><b>+${stop.pays + (whole ? CHAPTER_TREATS : 0)} biscuits</b> waiting on the map.${whole ? ` ${ch.prize}!${left ? ` ${left === 1 ? "One bonus stop stays" : left + " bonus stops stay"} open.` : ""}` : next ? ` Next stop: ${GAME_NAMES[next.game]}.` : ""}</p>
<div class="nt-stop-row"><a class="nt-candy green" href="/" id="nt-stop-map">Back to the map</a><button class="nt-candy cream" type="button" id="nt-stop-stay">Keep playing</button></div></div>`;
  document.body.append(wrap);
  const card = wrap.querySelector(".nt-stop-card"), house = wrap.querySelector(".nt-stop-house"), stay = wrap.querySelector("#nt-stop-stay");
  const center = el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
  setTimeout(() => { J?.play?.("shine"); J?.burst?.(center(house), {big: true, count: 18, size: 11}); J?.sparkle?.(center(house), {count: 10}); }, 950);
  setTimeout(() => { J?.play?.("win"); J?.spotlight?.(card); const d = wrap.querySelector(".nt-stop-dots i.new"); if (d) J?.burst?.(center(d), {count: 8, size: 7}); }, 1150);
  if (whole) setTimeout(() => J?.burst?.({x: innerWidth / 2, y: innerHeight * .3}, {big: true, count: 24, size: 12}), 1500);
  const close = () => { wrap.classList.add("is-out"); setTimeout(() => { wrap.remove(); style.remove(); }, 260); removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") close(); };
  stay.onclick = close; addEventListener("keydown", esc);
  setTimeout(() => wrap.querySelector("#nt-stop-map").focus({preventScroll: true}), 1300);
}
