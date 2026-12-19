/* App feel (Android app only; the website never loads this file). npm run build:app puts it in every page's <head> in
   www/, after app-mode.js. Inside the app it adds:
   - haptics: a light tap on button presses and game taps, a happy buzz on a win and a soft one on a miss, through
     Capacitor Haptics. Players switch them off with the Vibration button on the home page (localStorage nt-haptics);
   - quiet in the background: music and sounds pause when the app is closed or the screen locks, and carry on after;
   - app manners: no pull-down bounce, no text selection or long-press menu outside text boxes;
   - system bars in each page's own colour (its theme-color), with dark or light icons to match;
   - the brand intro at most once a day.
   Tests switch it on with window.NTAppTest and read what it would do from window.NTAppFeel. */
(() => {
  const C = window.Capacitor, native = !!C?.isNativePlatform?.();
  if (!native && !window.NTAppTest) return;
  const plugin = name => native ? (C.Plugins?.[name] || C.registerPlugin(name)) : null;
  const Haptics = plugin("Haptics"), Bars = plugin("AppBars"), App = plugin("App");
  const log = window.NTAppFeel = {haptics: [], bars: [], paused: 0};
  const quiet = p => { p?.catch?.(() => {}); };

  // Haptics. One buzz at most every 60 ms, so a burst of sounds doesn't rattle the phone.
  const KEY = "nt-haptics";
  const hapticsOn = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
  let last = 0;
  // kind: "tap" (light), "thud" (medium), "win" (success) or "miss" (warning).
  const buzz = kind => {
    const now = Date.now(); if (!hapticsOn() || now - last < (kind === "win" || kind === "miss" ? 0 : 60)) return; last = now;
    log.haptics.push(kind);
    if (!Haptics) return;
    if (kind === "win") quiet(Haptics.notification({type: "SUCCESS"}));
    else if (kind === "miss") quiet(Haptics.notification({type: "WARNING"}));
    else quiet(Haptics.impact({style: kind === "thud" ? "MEDIUM" : "LIGHT"}));
  };
  window.NTHaptics = {buzz, on: hapticsOn, set: on => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {} if (on) buzz("tap"); }};
  // Each shared sound (juice.js) gets a buzz to match.
  const FEEL = {tap: "tap", pop: "tap", flip: "tap", coin: "tap", star: "tap", shine: "tap", match: "thud", slam: "thud", win: "win", miss: "miss"};
  const wrapJuice = () => {
    const J = window.NTJuice; if (!J || J.play.ntFeel) return;
    const play = J.play; J.play = (name, n) => { if (FEEL[name]) buzz(FEEL[name]); return play(name, n); }; J.play.ntFeel = true;
  };
  document.addEventListener("DOMContentLoaded", wrapJuice); addEventListener("load", wrapJuice);
  // Candy buttons, and wins and misses any game reports (the same signals juice.js plays its own sounds on).
  document.addEventListener("pointerdown", e => { const b = e.target.closest?.(".nt-candy, button, [role=button], .hud-btn"); if (b && !b.disabled) buzz("tap"); }, {passive: true, capture: true});
  addEventListener("nt:progress", e => { const k = e.detail?.event; if (["level_complete", "goal_reached", "career_stage"].includes(k)) buzz("win"); else if (k === "level_fail") buzz("miss"); });

  // Quiet in the background. Every Web Audio context and media element a page makes is remembered, so all of them can
  // be paused when the app leaves the screen and restarted (only those that were playing) when it comes back.
  const contexts = new Set(), media = new Set();
  for (const name of ["AudioContext", "webkitAudioContext"]) {
    const Base = window[name]; if (!Base || Base.ntFeel) continue;
    const Tracked = class extends Base { constructor(...a) { super(...a); contexts.add(this); } }; Tracked.ntFeel = true;
    try { window[name] = Tracked; } catch {}
  }
  const mediaPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { media.add(this); return mediaPlay.apply(this, a); };
  let held = null;
  const sleep = () => {
    if (held) return; held = {contexts: [], media: []}; log.paused++;
    for (const c of contexts) if (c.state === "running") { held.contexts.push(c); quiet(c.suspend()); }
    for (const m of media) if (!m.paused) { held.media.push(m); m.pause(); }
  };
  const wake = () => {
    if (!held) return; const h = held; held = null;
    for (const c of h.contexts) quiet(c.resume());
    for (const m of h.media) quiet(m.play());
  };
  document.addEventListener("visibilitychange", () => document.hidden ? sleep() : wake());
  if (App) App.addListener("appStateChange", s => s.isActive ? wake() : sleep());
  window.NTAppFeel.sleep = sleep; window.NTAppFeel.wake = wake;

  // App manners. Text boxes keep selection and their menu.
  const css = document.createElement("style");
  css.textContent = "html,body{overscroll-behavior:none}html[data-nt-app] body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}html[data-nt-app] :is(input,textarea,[contenteditable]){-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}#town-buzz.is-muted>span{filter:saturate(.35) opacity(.8)}#town-buzz.is-muted::after{content:\"\";position:absolute;left:18%;right:18%;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:#e0443e;box-shadow:0 0 0 2px #fff;transform:rotate(-40deg)}";
  document.documentElement.dataset.ntApp ||= "android";
  (document.head || document.documentElement).append(css);
  addEventListener("contextmenu", e => { if (!e.target.closest?.("input,textarea,[contenteditable]")) e.preventDefault(); }, true);

  // System bars in the page's colour: its <meta name=theme-color> (color-mode.js keeps it in step with dark mode),
  // or the page background when there is none. Light colours get dark icons.
  const rgb = c => { const d = document.createElement("i"); d.style.color = c; document.documentElement.append(d); const m = getComputedStyle(d).color.match(/[\d.]+/g); d.remove(); return m ? m.slice(0, 3).map(Number) : null; };
  const hex = v => "#" + v.map(n => Math.round(n).toString(16).padStart(2, "0")).join("");
  let shown = "";
  const paint = () => {
    const meta = [...document.querySelectorAll('meta[name="theme-color"]')].find(m => !m.media || matchMedia(m.media).matches);
    let c = meta?.content && rgb(meta.content);
    if (!c) { const bg = getComputedStyle(document.body || document.documentElement).backgroundColor; const v = bg.match(/[\d.]+/g); c = v && (v[3] === undefined || +v[3] > .5) ? v.slice(0, 3).map(Number) : [7, 26, 54]; }
    const color = hex(c), light = (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255 > .6, key = color + light;
    if (key === shown) return; shown = key; log.bars.push({color, light});
    if (Bars) quiet(Bars.setColor({color, light}));
  };
  const watch = () => { paint(); new MutationObserver(paint).observe(document.head, {subtree: true, attributes: true, attributeFilter: ["content"], childList: true}); new MutationObserver(paint).observe(document.documentElement, {attributes: true, attributeFilter: ["class"]}); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
  addEventListener("pageshow", paint);
  if (App) App.addListener("resume", () => { shown = ""; paint(); });

  // The brand intro plays at most once a day in the app (the website plays it after 30 minutes away, index.html
  // nt-intro-at): on a later launch the same day, the home page is told it just played.
  // Runs on load and before the home page's own check when the app comes back to the screen.
  const introOnceADay = () => { try {
    const day = new Date().toDateString();
    if (localStorage.getItem("nt-app-intro-day") === day) localStorage.setItem("nt-intro-at", String(Date.now()));
    else localStorage.setItem("nt-app-intro-day", day);
  } catch {} };
  if (/^\/(index\.html)?$/.test(location.pathname)) { introOnceADay(); document.addEventListener("visibilitychange", () => { if (!document.hidden) introOnceADay(); }); }

  // The Vibration switch on the home page, beside the sound button, in the same candy style.
  const homeSwitch = () => {
    const sound = document.getElementById("town-sound"); if (!sound || document.getElementById("town-buzz")) return;
    const b = sound.cloneNode(false); b.id = "town-buzz"; b.title = "Vibration on or off"; b.setAttribute("aria-label", "Vibration");
    b.innerHTML = '<span aria-hidden="true" style="font-size:1.55rem;line-height:1">📳</span>';
    const show = () => { const on = hapticsOn(); b.setAttribute("aria-pressed", String(on)); b.classList.toggle("is-muted", !on); };
    b.addEventListener("click", () => { window.NTHaptics.set(!hapticsOn()); show(); });
    show(); sound.after(b);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", homeSwitch); else homeSwitch();
})();
