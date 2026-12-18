/* App mode (Android app only; the website never loads this file). npm run build:app puts it first in every page's
   <head> in www/, right after Capacitor's core. Inside the app (Capacitor.isNativePlatform()) it switches off what only
   makes sense in a browser (the offline worker and its updater, install prompts), sends the Android back button home,
   and opens links that leave the app's games (feedback, privacy, other sites) in the phone's browser. In a normal
   browser it does nothing, so www/ still plays like the site. Tests switch it on with window.NTAppTest. */
(() => {
  const C = window.Capacitor, native = !!C?.isNativePlatform?.();
  if (!native && !window.NTAppTest) return;
  // Folders of the games bundled in the app (app/games.json, filled in by tools/app/build-app.mjs).
  const GAMES = new Set(__GAMES__), SITE = "https://networktycoongames.com";
  window.NTApp = {native, games: [...GAMES], site: SITE};
  document.documentElement.dataset.ntApp = "android";

  // No offline worker and no update checks: the whole site is already inside the app.
  try { const w = navigator.serviceWorker; if (w) { w.register = () => Promise.reject(new Error("Not used in the app")); w.getRegistration = () => Promise.resolve(undefined); } } catch {}
  window.__portfolioUpdateManagerLoaded = true;
  addEventListener("beforeinstallprompt", e => e.preventDefault());

  // Opens a web address in the phone's browser. Leaving the app's origin is caught natively (Bridge.launchIntent), so a
  // plain navigation is enough; the page stays where it is.
  const openOutside = url => { if (window.NTAppTest) (window.NTAppOpened ||= []).push(String(url)); else location.href = url; };
  window.NTApp.openOutside = openOutside;
  const top = path => path.split("/").filter(Boolean)[0] || "";
  // Where a link should go: "app" (stays in the app), or a web address to open in the browser.
  const route = href => {
    let u; try { u = new URL(href, location.href); } catch { return "app"; }
    if (!/^https?:$/.test(u.protocol)) return "app";
    const ours = u.origin === location.origin, site = /^(www\.)?networktycoongames\.com$/.test(u.hostname);
    if (!ours && !site) return u.href;
    const first = top(u.pathname);
    if (first === "" || first === "index.html" || GAMES.has(first)) return ours ? "app" : u.pathname + u.search + u.hash;
    if (ours && /\.[a-z0-9]+$/i.test(first)) return "app"; // a file of the app's own (an image, a sound)
    return SITE + u.pathname + u.search + u.hash;
  };
  window.NTApp.route = route;
  addEventListener("click", e => {
    const a = e.target.closest?.("a[href]");
    if (!a || e.defaultPrevented || a.hasAttribute("download")) return;
    const to = route(a.href);
    if (to === "app") return;
    e.preventDefault();
    if (to.startsWith("/")) location.href = to; else openOutside(to);
  }, true);

  // Shared links point at the website, not at the app's own https://localhost pages.
  const fix = s => typeof s === "string" ? s.split(location.origin).join(SITE) : s;
  try { const clip = navigator.clipboard; if (clip?.writeText) { const write = clip.writeText.bind(clip); clip.writeText = text => write(fix(text)); } } catch {}
  if (typeof navigator.share === "function") { const share = navigator.share.bind(navigator); navigator.share = data => share(data && {...data, url: fix(data.url), text: fix(data.text)}); }

  // Android back button: from a game back to the home page (from a Daily Pack puzzle back to the pack); on the home
  // page it closes the app.
  if (native) {
    const App = C.Plugins?.App || C.registerPlugin("App");
    App.addListener("backButton", () => {
      const first = top(location.pathname);
      if (first === "" || first === "index.html") App.exitApp();
      else if (first !== "daily" && new URLSearchParams(location.search).has("pack")) location.href = "/daily/";
      else location.href = "/";
    });
  }
})();
