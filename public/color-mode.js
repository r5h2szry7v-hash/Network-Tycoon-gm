/* Shared colour mode: one setting for every page in the portfolio.
   Load it first thing in <head> (<script src="/color-mode.js"></script>) so pages paint in the right mode;
   scripts/sync-page-includes.py adds it to every page.

   The mode is "dark", "light" or "system" (follow the device). Two stores hold it, and this script keeps
   them in step:
   - network-tycoon-player-preferences-v1 .darkMode (true/false): written by the home page and Network
     Tycoon, and synced with Network Tycoon's cloud save. When set, it wins.
   - portfolio.settings.v1 .appearance.colorMode: the shared shell's setting, synced with the account.
   With neither set, the page follows the device.

   While the page is dark, <html> has the dark-mode class; data-nt-color-mode holds the mode.
   NTColorMode.set(mode) saves a choice for every page; "nt:color-mode" fires on document when it changes.
   Motion: full unless the player picks Reduce motion (.accessibility.motion "reduce"); the device setting is
   not read (Dec 2026). <html data-portfolio-motion> is "full" or "reduce"; NTMotion.set(reduce) saves a choice. */
// Demo mode (?demo=1, used only by growth/scripts/clips/record.mjs to film gameplay clips): this file runs first on every
// page, so it swaps localStorage and sessionStorage for empty in-memory stores before any game reads them. A demo never
// sees or changes a real save, and nothing it does outlives the page. window.NTDemo tells games, analytics and cloud save.
(() => {
  const query = new URLSearchParams(location.search);
  if (query.get("demo") !== "1") return;
  const memory = () => { const m = new Map(); return { getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  try { for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(window, name, { value: memory(), configurable: true }); } catch { return; }
  sessionStorage.setItem("nt-intro-seen", "1");
  window.NTDemo = { level: Math.max(1, Math.floor(Number(query.get("level")) || 1)), theme: query.get("theme") || "", reduced: false };
  document.documentElement.dataset.ntDemo = "1";
})();
(() => {
  const LEGACY = "network-tycoon-player-preferences-v1";
  const SETTINGS = "portfolio.settings.v1";
  const META = "portfolio.settings.meta.v1";
  const MODES = ["system", "light", "dark"];
  const root = document.documentElement;
  const media = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return value && typeof value === "object" && !Array.isArray(value) ? value : null;
    } catch {
      return null;
    }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  // The saved choice: "dark", "light" or "system".
  function mode() {
    const legacy = read(LEGACY)?.darkMode;
    if (typeof legacy === "boolean") return legacy ? "dark" : "light";
    const shared = read(SETTINGS)?.appearance?.colorMode;
    return shared === "dark" || shared === "light" ? shared : "system";
  }
  // Whether that choice means dark on this device right now.
  function isDark(choice = mode()) {
    return choice === "dark" || (choice === "system" && !!media?.matches);
  }

  let last = "";
  function apply() {
    const choice = mode(), dark = isDark(choice), state = choice + ":" + dark;
    root.classList.toggle("dark-mode", dark);
    root.dataset.ntColorMode = choice;
    if (state === last) return;
    last = state;
    document.dispatchEvent(new CustomEvent("nt:color-mode", {detail: {mode: choice, dark}}));
  }

  // Store a choice in both places. options.stamp: false leaves the shell's sync time alone (used when
  // the shell itself is applying settings that came from the account).
  function set(choice, options = {}) {
    if (!MODES.includes(choice)) return;
    const legacy = read(LEGACY) || {};
    if (choice === "system") delete legacy.darkMode;
    else legacy.darkMode = choice === "dark";
    write(LEGACY, legacy);
    const settings = read(SETTINGS) || {schemaVersion: 1};
    if (settings.appearance?.colorMode !== choice) {
      write(SETTINGS, {...settings, appearance: {...(settings.appearance || {}), colorMode: choice}});
      if (options.stamp !== false) write(META, {...(read(META) || {}), updatedAtMs: Date.now()});
    }
    apply();
  }

  window.NTColorMode = {mode, isDark, set, apply};
  apply();
  // A Daily Pack round's motion comes from the shell (window.NTDaily).
  const reduced = () => read(SETTINGS)?.accessibility?.motion === "reduce";
  const motion = () => { if (!window.NTDaily) root.dataset.portfolioMotion = reduced() ? "reduce" : "full"; };
  // A game's Reduce motion switch: saves the choice, then "nt:motion" (the shell syncs it).
  function setMotion(reduce) {
    const settings = read(SETTINGS) || {schemaVersion: 1}, value = reduce ? "reduce" : "full";
    write(SETTINGS, {...settings, accessibility: {...(settings.accessibility || {}), motion: value}});
    write(META, {...(read(META) || {}), updatedAtMs: Date.now()});
    motion();
    document.dispatchEvent(new CustomEvent("nt:motion", {detail: {reduce: !!reduce}}));
  }
  window.NTMotion = {reduced, set: setMotion, apply: motion};
  motion();
  media?.addEventListener?.("change", apply);
  window.addEventListener("storage", event => {
    if (event.key === null || event.key === LEGACY || event.key === SETTINGS) { apply(); motion(); }
  });
})();
