/* App mode (Android app only; the website never loads this file). npm run build:app puts it first in every page's
   <head> in www/, right after Capacitor's core. Inside the app (Capacitor.isNativePlatform()) it switches off what only
   makes sense in a browser (the offline worker and its updater, install prompts), sends the Android back button home,
   and opens links that leave the app's games (feedback, privacy, other sites) in the phone's browser. In a normal
   browser it does nothing, so www/ still plays like the site. Tests switch it on with window.NTAppTest. */
(() => {
  const C = window.Capacitor, native = !!C?.isNativePlatform?.();
  if (!native && !window.NTAppTest) return;
  // Folders bundled in the app: the games plus in-app pages such as privacy (app/games.json, filled in by tools/app/build-app.mjs).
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

  // Shared links point at the website, not at the app's own pages (https://app.networktycoongames.com, served from the app).
  const fix = s => typeof s === "string" ? s.split(location.origin).join(SITE) : s;
  try { const clip = navigator.clipboard; if (clip?.writeText) { const write = clip.writeText.bind(clip); clip.writeText = text => write(fix(text)); } } catch {}
  // Share opens Android's own share sheet (Capacitor Share; the WebView has no navigator.share). A player who backs
  // out gets an AbortError, as in a browser, so pages don't fall back to copying the link.
  const Share = native ? (C.Plugins?.Share || C.registerPlugin("Share")) : null;
  const sheet = Share ? data => Share.share({title: data?.title, text: data?.text, url: data?.url, dialogTitle: "Share"}).then(() => undefined, e => { throw /cancel/i.test(e?.message || "") ? new DOMException("Share canceled", "AbortError") : e; }) : navigator.share?.bind(navigator);
  if (sheet) navigator.share = data => sheet(data && {...data, url: fix(data.url), text: fix(data.text)});

  // Android back button: first it closes whatever is open on top (a dialog, a menu, the games list), the way Escape
  // or its own close button would; with nothing open it goes from a game back to the home page (from a Daily Pack
  // puzzle back to the pack), and on the home page it closes the app.
  const shown = el => !!el && !el.closest("[hidden]") && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const layers = () => [...document.querySelectorAll("dialog[open], details.gl-more[open], [role=dialog], [aria-modal=true]")].filter(shown);
  // Only buttons that just dismiss (never OK or Done, which might confirm something like starting over).
  const CLOSE = /^(close|cancel|back|not now|later|no thanks|got it|×|✕|x)$/i;
  // Closes the top open layer; false when nothing was open.
  const closeTop = () => {
    const top = layers().pop(); if (!top) return false;
    if (top.matches("details")) { top.open = false; return true; }
    const esc = {key: "Escape", code: "Escape", keyCode: 27, bubbles: true, cancelable: true};
    (document.activeElement && top.contains(document.activeElement) ? document.activeElement : top).dispatchEvent(new KeyboardEvent("keydown", esc));
    if (top.matches("dialog[open]")) top.close?.();
    if (shown(top) && layers().includes(top)) {
      const button = [...top.querySelectorAll("button, [role=button], a")].find(b => shown(b) && (CLOSE.test((b.getAttribute("aria-label") || b.textContent || "").trim()) || /close|dismiss|cancel/i.test(b.className + " " + b.id)));
      if (button) button.click(); else return false;
    }
    return true;
  };
  const back = () => {
    if (closeTop()) return "closed";
    const first = top(location.pathname);
    if (first === "" || first === "index.html") return "exit";
    location.href = first !== "daily" && new URLSearchParams(location.search).has("pack") ? "/daily/" : "/";
    return "home";
  };
  window.NTApp.back = back;
  if (native) {
    const App = C.Plugins?.App || C.registerPlugin("App");
    App.addListener("backButton", () => { if (back() === "exit") App.exitApp(); });
  }
})();
