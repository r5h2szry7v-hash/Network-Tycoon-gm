// CrazyGames Full Launch only: wires the HTML5 SDK v3 into a portal build. build.mjs --full puts it in the page right
// after https://sdk.crazygames.com/crazygames-sdk-v3.js and before the game. Never part of a Basic Launch build.
//
// It needs no change to the games. They already call window.ntTrack("game_start" | "level_complete" | "level_fail")
// (public/analytics.js); this file listens to those calls and turns them into SDK calls:
//   - loadingStart() at once, loadingStop() when the page has loaded;
//   - gameplayStart() when a level starts, gameplayStop() when it is won or lost (Flow: only when the hearts run out,
//     since a missed Flow! with hearts left goes straight back into the level);
//   - a midgame ad after every 3rd level won, on the win card. Never during a level: if the player is already back in
//     a level when the ad would start, it waits for the next win. CrazyGames itself spaces midgames 3 minutes apart;
//   - a rewarded ad for a hint, offered on the "missed" screen only: a hint's worth of biscuits (Flow's lightbulb 5,
//     Match's hint 4, Paws' Splash 5), at most once every 5 minutes and 3 times a day, never when the wallet's daily
//     gift cap would swallow the reward or an adblocker is on. Biscuits are also earned by winning, so the ad is never
//     the only way to a hint;
//   - game audio is muted while an ad plays and whenever CrazyGames' muteAudio setting is on.
// Outside CrazyGames (any environment but "crazygames" or "local") it does nothing and the game plays as usual.
// Docs: docs.crazygames.com/sdk/intro/, /sdk/game/, /sdk/video-ads/, /requirements/ads/
(() => {
const GAME = (window.NTPortalPath || location.pathname).split("/").filter(Boolean)[0] || "";
const HINT = {flow: [5, "a lightbulb hint"], match: [4, "a hint"], paws: [5, "a Splash"]}[GAME] || [5, "a hint"];
const MIDGAME_EVERY = 3, OFFER_GAP = 5 * 60e3, OFFERS_PER_DAY = 3, GIFT_DAILY_CAP = 20, BREAK_DELAY = 1500;
const SDK = window.CrazyGames && window.CrazyGames.SDK;
const day = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

// The SDK once it's ready, or null outside CrazyGames. init() needs the page's body, so it starts once the page is
// parsed; off CrazyGames it can take up to 7 s, so the game never waits on it.
const parsed = new Promise(r => document.body ? r() : addEventListener("DOMContentLoaded", r, {once: true}));
const ready = SDK ? parsed.then(() => SDK.init()).then(() => ["crazygames", "local"].includes(SDK.environment) ? SDK : null, () => null) : Promise.resolve(null);
const use = fn => ready.then(s => { if (s) try { return fn(s); } catch {} });
use(s => s.game.loadingStart());
addEventListener("load", () => use(s => s.game.loadingStop()));

// Audio: every AudioContext the games make is tracked, so all sound can be held while muted for any reason ("ad",
// "sdk"). A game resuming its context while muted is remembered and done once the mute lifts.
const muted = new Set(), contexts = new Set(), wants = new WeakMap();
const Native = window.AudioContext || window.webkitAudioContext;
if (Native) {
  class Held extends Native {
    constructor(...a) { super(...a); contexts.add(this); wants.set(this, true); if (muted.size) super.suspend().catch(() => {}); }
    resume() { wants.set(this, true); return muted.size ? Promise.resolve() : super.resume(); }
    suspend() { wants.set(this, false); return super.suspend(); }
  }
  window.AudioContext = Held; if (window.webkitAudioContext) window.webkitAudioContext = Held;
}
function mute(reason, on) {
  const was = muted.size > 0; on ? muted.add(reason) : muted.delete(reason);
  const now = muted.size > 0; if (was === now) return;
  for (const c of contexts) (now ? Native.prototype.suspend : wants.get(c) ? Native.prototype.resume : null)?.call(c).catch(() => {});
  document.querySelectorAll("audio,video").forEach(m => { m.muted = now; });
}
use(s => { const apply = st => mute("sdk", !!(st && st.muteAudio)); apply(s.game.settings); s.game.addSettingsChangeListener(apply); });

// One video ad. Resolves true only if it played to the end (adError, unfilled, cooldown or no SDK: false).
// The screen is blocked from the request until the ad ends, so the game can't move on underneath it.
function ad(type) {
  return ready.then(s => {
    if (!s) return false;
    const shield = block();
    return new Promise(done => { try { s.ad.requestAd(type, {adStarted: () => { mute("ad", true); shield.firstChild.style.display = "none"; }, adFinished: () => done(true), adError: () => done(false)}); } catch { done(false); } })
      .finally(() => { mute("ad", false); shield.remove(); });
  });
}
// A full-screen layer that takes every tap while an ad is requested or playing.
function block() {
  const el = document.createElement("div");
  el.setAttribute("aria-busy", "true");
  el.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:#1c1a2e66;display:grid;place-items:center;touch-action:none";
  el.innerHTML = '<div style="width:40px;height:40px;border-radius:50%;border:5px solid #fff8;border-top-color:#fff;animation:ntcg-spin 1s linear infinite"></div><style>@keyframes ntcg-spin{to{transform:rotate(1turn)}}html[data-portfolio-motion=reduce] [aria-busy] div{animation:none}</style>';
  for (const t of ["pointerdown", "pointerup", "click", "keydown", "touchstart"]) el.addEventListener(t, e => { e.stopPropagation(); e.preventDefault(); }, true);
  document.body.append(el);
  return el;
}

// Game events, read from the games' own ntTrack calls. analytics.js sets window.ntTrack later; the setter keeps
// its function and every call goes through here first.
let realTrack = null, inLevel = false, wins = 0, owed = false, busy = false;
Object.defineProperty(window, "ntTrack", {configurable: true, get: () => track, set: f => { realTrack = f; }});
function track(event, params = {}) { try { onEvent(event, params || {}); } catch {} return realTrack ? realTrack(event, params) : undefined; }
function onEvent(event, p) {
  // Start and stop only on a real change: a game may announce the same level twice (Match does on its first round).
  if (event === "game_start") { document.getElementById("ntcg-offer")?.remove(); if (!inLevel) use(s => s.game.gameplayStart()); inLevel = true; return; } // the offer never stays up into a level
  if (event === "level_complete") {
    if (inLevel) use(s => s.game.gameplayStop()); inLevel = false;
    if (++wins % MIDGAME_EVERY === 0) owed = true;
    if (owed) setTimeout(midgame, BREAK_DELAY);
    return;
  }
  if (event === "level_fail") {
    if (GAME === "flow" && p.kind !== "out") return; // hearts left: the level goes on
    if (inLevel) use(s => s.game.gameplayStop()); inLevel = false;
    setTimeout(offerHint, BREAK_DELAY);
  }
}

// The midgame ad, on the win card. Skipped (and kept owed for the next win) if the player is already in a new level.
function midgame() {
  if (inLevel || busy || !owed) return;
  owed = false; busy = true;
  ad("midgame").finally(() => { busy = false; });
}

// The rewarded offer on the "missed" screen: watch an ad, get a hint's worth of biscuits. Both buttons look the same.
async function offerHint() {
  const s = await ready;
  if (!s || inLevel || busy || !window.NTBiscuits || document.getElementById("ntcg-offer")) return;
  const seen = read("ntcg-offers", {day: "", n: 0, at: 0}), today = day(), n = seen.day === today ? seen.n : 0;
  const wallet = read("nt-treats", {}), gifted = wallet && wallet.day && wallet.day.date === today ? wallet.day.gift || 0 : 0;
  if (n >= OFFERS_PER_DAY || Date.now() - seen.at < OFFER_GAP || gifted + HINT[0] > GIFT_DAILY_CAP) return;
  try { if (await s.ad.hasAdblock()) return; } catch { return; }
  if (inLevel) return;
  try { localStorage.setItem("ntcg-offers", JSON.stringify({day: today, n: n + 1, at: Date.now()})); } catch {}
  const box = document.createElement("div");
  box.id = "ntcg-offer"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Free hint");
  // A slim bar along the top: the game's own "missed" card keeps its Try again button at the bottom, clear of it.
  box.style.cssText = "position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483500;width:min(96vw,560px);box-sizing:border-box;padding:8px 10px;border-radius:14px;background:#fffdf6;color:#3a2a10;box-shadow:0 6px 20px #0004;font:600 14px/1.3 system-ui,sans-serif;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;text-align:center";
  const btn = "flex:0 0 112px;min-height:40px;border:0;border-radius:10px;background:#ffe6a8;color:#3a2a10;font:700 14px system-ui,sans-serif;cursor:pointer";
  box.innerHTML = `<p style="margin:0;flex:1 1 260px">Watch a short ad for <b>${HINT[0]} biscuits</b>, enough for ${HINT[1]}?</p><button type="button" data-go style="${btn}">&#9654; Watch ad</button><button type="button" data-no style="${btn}">No thanks</button><p role="status" aria-live="polite" style="margin:0;flex:1 1 100%;font-size:13px"></p>`;
  const say = box.querySelector("[role=status]"), close = () => box.remove();
  box.querySelector("[data-no]").onclick = close;
  box.querySelector("[data-go]").onclick = async () => {
    busy = true; box.querySelectorAll("button").forEach(b => { b.disabled = true; });
    const ok = await ad("rewarded"); busy = false;
    const got = ok ? window.NTBiscuits.gift(HINT[0], "ad") : 0;
    say.textContent = got ? `+${got} biscuits! Spend them on ${HINT[1]} when you need one.` : "No ad right now. Try again a bit later.";
    box.querySelector("[data-go]").remove(); box.querySelector("p").remove(); const no = box.querySelector("[data-no]"); no.disabled = false; no.textContent = "OK";
    setTimeout(close, 4000);
  };
  document.body.append(box);
}
})();
