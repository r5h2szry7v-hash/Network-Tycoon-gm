import { closetLive, treatsTotal } from "./treats.js";
const SETTINGS_KEY = "portfolio.settings.v1";
const SETTINGS_META_KEY = "portfolio.settings.meta.v1";
let CLOUD = null;
let cloudPromise = null;

function loadCloudServices() {
  if (CLOUD) return Promise.resolve(CLOUD);
  if (cloudPromise) return cloudPromise;
  cloudPromise = Promise.all([
    import("https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js"),
    import("./cloud-save.js?v=portfolio-cloud-v1")
  ]).then(([appSdk, authSdk, storeSdk, saveSdk]) => {
    const app = appSdk.getApp();
    CLOUD = {
      AUTH: authSdk.getAuth(app),
      DB: storeSdk.getFirestore(app),
      doc: storeSdk.doc,
      getDoc: storeSdk.getDoc,
      serverTimestamp: storeSdk.serverTimestamp,
      setDoc: storeSdk.setDoc,
      onAuthStateChanged: authSdk.onAuthStateChanged,
      registerCloudSaveGame: saveSdk.registerCloudSaveGame,
      startCloudSync: saveSdk.startCloudSync
    };
    return CLOUD;
  }).catch(error => {
    cloudPromise = null;
    throw error;
  });
  return cloudPromise;
}
let activeThemeTokens = new Set();

function normalizeSettings(input) {
  const value = input && typeof input === "object" ? input : {};
  const appearance = value.appearance && typeof value.appearance === "object" ? value.appearance : {};
  const accessibility = value.accessibility && typeof value.accessibility === "object" ? value.accessibility : {};
  // Motion is "full" or "reduce". The device's reduced-motion setting is not read (Dec 2026), so the old default "system" is full motion.
  const motion = accessibility.motion === "reduce" ? "reduce" : "full";
  const colorMode = ["system", "light", "dark"].includes(appearance.colorMode) ? appearance.colorMode : "system";
  const scale = Number(accessibility.textScale);
  const themeByGame = value.themeByGame && typeof value.themeByGame === "object" ? value.themeByGame : {};
  return {
    schemaVersion: 1,
    themeByGame: Object.fromEntries(Object.entries(themeByGame).filter(([key, theme]) =>
      /^[a-z][A-Za-z0-9-]{1,39}$/.test(key) && typeof theme === "string" && theme.length <= 48)),
    appearance: { colorMode },
    accessibility: { motion, textScale: Number.isFinite(scale) ? Math.min(1.25, Math.max(0.9, scale)) : 1 }
  };
}

function readLocalSettings() {
  try {
    const value = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    const meta = JSON.parse(localStorage.getItem(SETTINGS_META_KEY) || "null") || {};
    return { settings: normalizeSettings(value), updatedAtMs: Number(meta.updatedAtMs) || 0, ownerUid: meta.ownerUid || null, exists: !!value };
  } catch {
    return { settings: normalizeSettings(null), updatedAtMs: 0, ownerUid: null, exists: false };
  }
}

function writeLocalSettings(settings, ownerUid, updatedAtMs) {
  const normalized = normalizeSettings(settings);
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
    localStorage.setItem(SETTINGS_META_KEY, JSON.stringify({ ownerUid: ownerUid || null, updatedAtMs: updatedAtMs || Date.now() }));
  } catch {}
  return normalized;
}

function settingsRef(uid) {
  return CLOUD.doc(CLOUD.DB, "users", uid, "settings", "portfolio");
}

function applySettings(settings, gameId, themes) {
  const root = document.documentElement;
  const themeList = Array.isArray(themes) ? themes : [];
  const selectedTheme = themeList.find(theme => theme.id === settings.themeByGame[gameId]) || themeList[0] || null;
  root.dataset.portfolioColorMode = settings.appearance.colorMode;
  root.style.colorScheme = settings.appearance.colorMode === "system" ? "light dark" : settings.appearance.colorMode;
  // A Daily Pack round brings its own motion.
  root.dataset.portfolioMotion = (window.NTDaily?.motion || settings.accessibility.motion) === "reduce" ? "reduce" : "full";
  root.style.setProperty("--portfolio-text-scale", String(settings.accessibility.textScale));
  for (const name of activeThemeTokens) root.style.removeProperty(name);
  activeThemeTokens = new Set();
  if (selectedTheme) {
    root.dataset.portfolioTheme = selectedTheme.id;
    for (const [name, value] of Object.entries(selectedTheme.tokens || {})) {
      if (/^--[a-z0-9-]+$/i.test(name) && typeof value === "string" && value.length <= 80) {
        root.style.setProperty(name, value);
        activeThemeTokens.add(name);
      }
    }
  }
}

function installStyles() {
  if (document.getElementById("portfolio-shell-styles")) return;
  const style = document.createElement("style");
  style.id = "portfolio-shell-styles";
  style.textContent = [
    ".portfolio-shell{position:sticky;top:0;z-index:1000;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;padding:calc(6px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) 6px calc(12px + env(safe-area-inset-left,0px));background:color-mix(in srgb,Canvas 94%,transparent);color:CanvasText;border-bottom:1px solid color-mix(in srgb,CanvasText 12%,transparent);font:600 calc(14px * var(--portfolio-text-scale,1))/1.2 system-ui,sans-serif;backdrop-filter:blur(14px)}",
    ".portfolio-shell__brand{display:flex;align-items:center;gap:9px;min-width:0}.portfolio-shell__home{display:grid;place-items:center;flex:none;width:44px;height:44px;border:1px solid color-mix(in srgb,CanvasText 14%,transparent);border-radius:11px;background:color-mix(in srgb,#70c9a2 16%,Canvas);color:CanvasText;text-decoration:none;transition:transform .16s,background .16s}.portfolio-shell__home:hover{transform:translateY(-1px);background:color-mix(in srgb,#70c9a2 28%,Canvas)}.portfolio-shell__home svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.portfolio-shell__title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.78;font-size:.92em;font-weight:750}",
    ".portfolio-shell__toggle{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0!important;border-radius:12px!important;background:color-mix(in srgb,#76bde2 18%,Canvas)!important;border-color:color-mix(in srgb,#39799a 24%,CanvasText)!important;cursor:pointer;transition:transform .16s,background .16s,box-shadow .16s}.portfolio-shell__toggle:hover{transform:rotate(12deg);background:color-mix(in srgb,#76bde2 30%,Canvas)!important;box-shadow:0 3px 10px #183d4a1c}.portfolio-shell__toggle svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.portfolio-shell__toggle[aria-expanded=true]{background:color-mix(in srgb,#70c9a2 28%,Canvas)!important}",
    ".portfolio-shell__actions{position:absolute;top:calc(100% + 7px);right:8px;z-index:1001;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:8px;width:min(340px,calc(100vw - 16px));max-height:min(70dvh,460px);overflow:auto;padding:12px;border:1px solid color-mix(in srgb,#9c82ff 28%,CanvasText);border-radius:17px;background:linear-gradient(135deg,color-mix(in srgb,#fff0a8 22%,Canvas),color-mix(in srgb,#e7e0ff 32%,Canvas) 56%,color-mix(in srgb,#d9f9ff 35%,Canvas));color:CanvasText;box-shadow:0 14px 38px #493e8433;backdrop-filter:blur(18px)}.portfolio-shell__actions[hidden]{display:none}.portfolio-shell__actions:not([hidden]){animation:portfolioPanelBounce .48s cubic-bezier(.18,.9,.28,1.18) both}@keyframes portfolioPanelBounce{0%{opacity:0;transform:translateY(-12px) scale(.86)}64%{opacity:1;transform:translateY(3px) scale(1.025)}84%{transform:translateY(-1px) scale(.995)}100%{opacity:1;transform:translateY(0) scale(1)}}",
    ".portfolio-shell__setting{display:grid;gap:4px;min-width:0;font-size:.76em;font-weight:800}.portfolio-shell__feedback{align-self:end;justify-self:start;padding:6px 2px;color:inherit;font-size:.78em;font-weight:800;text-decoration:underline;text-underline-offset:3px}.portfolio-shell__setting span{opacity:.74}.portfolio-shell select,.portfolio-shell button{min-height:36px;border:1px solid color-mix(in srgb,CanvasText 18%,transparent);border-radius:10px;padding:6px 9px;background:Canvas;color:CanvasText;font:inherit}.portfolio-shell select{width:100%;min-width:0}.portfolio-shell__status{grid-column:1/-1;padding-top:2px;font-size:.76em;opacity:.72;overflow-wrap:anywhere}.portfolio-shell__game-settings{font-weight:800;white-space:nowrap}.portfolio-shell .portfolio-shell__game-open{grid-column:1/-1;min-height:44px;border:2.5px solid #fff;border-radius:14px;background:linear-gradient(180deg,#b58cff,#7c4ddb);color:#fff;font-weight:800;box-shadow:inset 0 -4px 0 #5a32a8,0 3px 8px #2a1a0a33}",
    ".portfolio-shell select:focus-visible,.portfolio-shell button:focus-visible,.portfolio-shell a:focus-visible{outline:3px solid #5b8def;outline-offset:2px}.portfolio-shell__actions .cloud-account-button{grid-column:1/-1;justify-self:stretch;min-height:36px;padding:8px 12px;border-radius:11px;font:800 12px/1.15 system-ui,sans-serif}",
    "html[data-portfolio-motion=reduce] *,html[data-portfolio-motion=reduce] *::before,html[data-portfolio-motion=reduce] *::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}",
    ".portfolio-shell__tools{display:flex;align-items:center;gap:8px;flex:none}.portfolio-shell__treats{display:inline-flex;align-items:center;gap:5px;min-height:36px;padding:0 11px 0 9px;border-radius:999px;background:linear-gradient(180deg,#fff4d6,#ffe2a6);color:#5a3a06;box-shadow:inset 0 1px 0 #fffb,inset 0 -2px 0 #e9b95c,0 2px 6px #8a5a1033;font-weight:900;font-variant-numeric:tabular-nums}button.portfolio-shell__treats{position:relative;border:0;font:inherit;font-weight:900;cursor:pointer}button.portfolio-shell__treats::after{content:'';position:absolute;inset:-4px -2px}button.portfolio-shell__treats:focus-visible{outline:3px solid #5b8def;outline-offset:2px}.portfolio-shell__treat-icon{display:block;width:22px;height:22px;object-fit:contain;filter:drop-shadow(0 1px 1px #7a4a0844)}.portfolio-shell__treats.hop{animation:ntTreatHop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes ntTreatHop{40%{transform:translateY(-4px) scale(1.08)}}html.dark-mode .portfolio-shell__treats{background:linear-gradient(180deg,#4a3515,#3a2a10);color:#ffe1a0;box-shadow:inset 0 1px 0 #ffffff1f,inset 0 -2px 0 #24190a,0 2px 6px #0006}html[data-portfolio-motion=reduce] .portfolio-shell__treats.hop{animation:none}",
    "@media(max-width:420px){.portfolio-shell{padding:calc(6px + env(safe-area-inset-top,0px)) calc(9px + env(safe-area-inset-right,0px)) 6px calc(9px + env(safe-area-inset-left,0px));gap:7px}.portfolio-shell__brand{gap:7px}.portfolio-shell__title{max-width:calc(100vw - 190px);font-size:.86em}.portfolio-shell__actions{right:7px;padding:10px;gap:7px}}",
    // New look (Dec 2026): the bar matches the home screen. Cream candy bar, candy circle Home and settings buttons, the game name in the chunky title font.
    ".portfolio-shell{background:linear-gradient(180deg,#fffdf6f0,#ffefd2f0);color:#4a2c0c;border-bottom:0;box-shadow:inset 0 -4px 0 #f0c98a,0 6px 16px #2a1a0a2e}.portfolio-shell__home,.portfolio-shell__toggle{border:2.5px solid #fff!important;border-radius:50%!important;background:linear-gradient(180deg,#fffdf6,#ffe7bd)!important;color:#4a2c0c!important;box-shadow:inset 0 2px 0 #fff,inset 0 -4px 0 #e2ad5c,0 3px 8px #2a1a0a40!important}.portfolio-shell__home:hover,.portfolio-shell__toggle:hover{background:linear-gradient(180deg,#fffef9,#ffefcf)!important}.portfolio-shell__home:active,.portfolio-shell__toggle:active{transform:translateY(2px)}.portfolio-shell__home svg,.portfolio-shell__toggle svg{width:22px;height:22px;stroke-width:2.2}.portfolio-shell__title{opacity:1;font:400 1.22em/1.1 'Lilita One',Outfit,system-ui,sans-serif;letter-spacing:.01em;color:#4a2c0c}.portfolio-shell__treats{min-height:40px;border:2.5px solid #fff;box-shadow:inset 0 1px 0 #fffb,inset 0 -3px 0 #e9b95c,0 3px 8px #2a1a0a33}.portfolio-shell__actions{border:3px solid #fff;border-radius:22px;background:linear-gradient(180deg,#fffdf6,#fff0d4);color:#4a2c0c;box-shadow:inset 0 -5px 0 #f0c98a,0 14px 38px #2a1a0a4d}html.dark-mode .portfolio-shell{background:linear-gradient(180deg,#2f2945f0,#241f36f0);color:#fff1da;box-shadow:inset 0 -4px 0 #15111f,0 6px 16px #0008}html.dark-mode .portfolio-shell__home,html.dark-mode .portfolio-shell__toggle{border-color:#ffffff59!important;background:linear-gradient(180deg,#3d3656,#29233a)!important;color:#fff1da!important;box-shadow:inset 0 2px 0 #ffffff26,inset 0 -4px 0 #15111f,0 3px 8px #0009!important}html.dark-mode .portfolio-shell__title{color:#fff1da}html.dark-mode .portfolio-shell__actions{border-color:#ffffff40;background:linear-gradient(180deg,#2f2945,#241f36);color:#fff1da;box-shadow:0 14px 38px #000a}",
  ].join("");
  document.head.appendChild(style);
}
// The "+N Treats" note and the win strip live in treats-ui.js, fetched on the first payout so pages stay light.
function mountTreatsNote(pill, count) {
  const label = total => total + " biscuits" + (pill?.tagName === "BUTTON" ? ". Open Mack and Pooch's closet" : "");
  if (pill) pill.setAttribute("aria-label", label(count.textContent));
  let ui = null, roll = 0;
  // Sets the number now, stopping any roll-up still running (public/juice.js).
  const setCount = total => { roll++; if (window.NTJuice) window.NTJuice.countUp(count, total, total); else count.textContent = String(total); };
  // A closet buy spends Treats: show the new balance.
  window.addEventListener("nt:wallet", event => { const total = event.detail?.total ?? 0; setCount(total); if (pill) pill.setAttribute("aria-label", label(total)); });
  window.addEventListener("nt:treats", event => {
    const { amount, total, ...win } = event.detail || {};
    // With the feel kit (public/juice.js), the Treats fly up into the pill and the number rolls up as they land.
    // A newer payout wins: an older flight that lands late doesn't roll the number back.
    const J = window.NTJuice, before = Number(count.textContent) || 0, turn = ++roll;
    if (pill) pill.setAttribute("aria-label", label(total));
    if (J && pill && amount > 0) J.fly({x: innerWidth / 2, y: innerHeight * .55}, pill, {count: Math.min(8, Math.ceil(amount / 2)), onDone: () => { if (turn === roll) J.countUp(count, Number(count.textContent) || before, total, 700); }});
    else { setCount(total); if (pill) { pill.classList.remove("hop"); void pill.offsetWidth; pill.classList.add("hop"); } }
    (ui ||= import("./treats-ui.js")).then(m => m.celebrate(amount, total, win)).catch(() => {});
  });
  // A helper the wallet can't cover yet (window.NTBiscuits.spend): a note says how many more biscuits it needs.
  window.addEventListener("nt:short", event => { const { need = 0, what = "" } = event.detail || {}; if (pill) { pill.classList.remove("hop"); void pill.offsetWidth; pill.classList.add("hop"); } (ui ||= import("./treats-ui.js")).then(m => m.shortNote(need, what)).catch(() => {}); });
  // A missed level shows Mack or Pooch's painted "oops" pose in the game's own try-again card.
  // A win clears it, since Flow and Paws reuse one dialog for wins and misses.
  window.addEventListener("nt:progress", event => {
    const kind = event.detail?.event;
    if (kind === "level_fail") (ui ||= import("./treats-ui.js")).then(m => m.tryAgain()).catch(() => {});
    else if (kind === "level_complete") document.querySelectorAll(".nt-oops-strip").forEach(el => el.remove());
  });
}

function element(tag, attrs = {}, text = "") {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "className") node.className = value;
    else if (key === "value") node.value = value;
    else if (key.startsWith("aria-") || key.startsWith("data-") || ["href", "type", "title", "role", "src", "alt", "width", "height"].includes(key)) node.setAttribute(key, String(value));
  }
  if (text) node.textContent = text;
  return node;
}

async function syncSettings(uid, local, publish) {
  if (!uid) return;
  const ref = settingsRef(uid);
  const snap = await CLOUD.getDoc(ref);
  if (!snap.exists()) {
    if (local.exists) {
      await CLOUD.setDoc(ref, { schemaVersion: 1, settings: local.settings, updatedAtMs: local.updatedAtMs || Date.now(), updatedAt: CLOUD.serverTimestamp() });
    }
    publish(local.settings);
    return;
  }
  const remote = snap.data();
  const remoteSettings = normalizeSettings(remote.settings);
  const remoteTime = Number(remote.updatedAtMs) || remote.updatedAt?.toMillis?.() || 0;
  if (!local.exists || local.ownerUid !== uid || remoteTime >= local.updatedAtMs) {
    publish(writeLocalSettings(remoteSettings, uid, remoteTime));
  } else {
    await CLOUD.setDoc(ref, { schemaVersion: 1, settings: local.settings, updatedAtMs: local.updatedAtMs, updatedAt: CLOUD.serverTimestamp() });
    publish(local.settings);
  }
}

export async function mountPortfolioShell(options = {}) {
  const gameId = String(options.gameId || "");
  if (!/^[a-z][A-Za-z0-9-]{1,39}$/.test(gameId)) throw new Error("A valid portfolio gameId is required.");
  const host = options.mount || document.body;
  const daily = options.daily;
  const themes = Array.isArray(options.themes) ? options.themes.filter(theme =>
    theme && /^[a-z][a-z0-9-]{0,47}$/.test(theme.id) && typeof theme.label === "string") : [];
  // bar: false mounts the shell without its top bar, for games that keep their own header: shared
  // settings and cloud sync only.
  const showBar = options.bar !== false;
  if (showBar) installStyles();

  const shell = element("header", { className: "portfolio-shell", "aria-label": "Game portfolio bar" });
  const brand = element("div", { className: "portfolio-shell__brand" });
  const home = element("a", { className: "portfolio-shell__home", href: daily ? daily.view() : options.homeUrl || "/", "aria-label": daily ? "Back to Daily Pack" : "Game portfolio", title: daily ? "Back to Daily Pack" : "Game portfolio" });
  home.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 3.8l8.5 6.7v8.2a1.4 1.4 0 0 1-1.4 1.4h-4.3v-6.3H9.2v6.3H4.9a1.4 1.4 0 0 1-1.4-1.4z"/></svg>';
  brand.append(home);
  brand.append(element("span", { className: "portfolio-shell__title" }, options.title || gameId));
  const settingsToggle = element("button", { className: "portfolio-shell__toggle", type: "button", "aria-label": "Open appearance and sync settings", "aria-expanded": "false", "aria-controls": "portfolio-shell-actions", title: "Appearance and sync settings" });
  settingsToggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="m19.4 13.4 1.1.8-1.6 2.8-1.3-.6a7.8 7.8 0 0 1-1.6.9l-.2 1.4h-3.3l-.2-1.4a7.8 7.8 0 0 1-1.6-.9l-1.3.6-1.6-2.8 1.1-.8a7.5 7.5 0 0 1 0-1.8l-1.1-.8 1.6-2.8 1.3.6a7.8 7.8 0 0 1 1.6-.9l.2-1.4h3.3l.2 1.4a7.8 7.8 0 0 1 1.6.9l1.3-.6 1.6 2.8-1.1.8a7.5 7.5 0 0 1 0 1.8Z"/></svg>';
  const actions = element("div", { className: "portfolio-shell__actions top-actions", id: "portfolio-shell-actions", role: "region", "aria-label": "Appearance and sync settings" });
  actions.hidden = true;

  const addSelect = (caption, label, choices) => {
    const wrapper = element("label", { className: "portfolio-shell__setting" });
    wrapper.append(element("span", {}, caption));
    const select = element("select", { "aria-label": label });
    for (const [value, text] of choices) select.append(element("option", { value }, text));
    wrapper.append(select);
    actions.append(wrapper);
    return select;
  };

  let themeSelect = null, modeSelect = null, motionSelect = null, scaleSelect = null;
  if (options.inlineSettings !== false) {
    // A game's own settings (options.gameSettings = {label, open}) get a button at the top of the panel.
    if (options.gameSettings && typeof options.gameSettings.open === "function") { const gameBtn = element("button", { className: "portfolio-shell__game-open", type: "button" }, options.gameSettings.label || "Game settings"); gameBtn.addEventListener("click", () => { actions.hidden = true; settingsToggle.setAttribute("aria-expanded", "false"); options.gameSettings.open(); }); actions.append(gameBtn); }
    // The Theme picker shows only when the game passes themes (an empty one read as broken).
    if (themes.length) themeSelect = addSelect("Theme", "Game theme", themes.map(theme => [theme.id, theme.label]));
    modeSelect = addSelect("Color", "Color mode", [["system", "Device color mode"], ["light", "Light"], ["dark", "Dark"]]);
    motionSelect = addSelect("Motion", "Motion preference", [["full", "Full motion"], ["reduce", "Reduce motion"]]);
    scaleSelect = addSelect("Text", "Text size", [["0.9", "90%"], ["1", "100%"], ["1.1", "110%"], ["1.25", "125%"]]);
    // Sound for pages with the shared feel kit (public/juice.js): on by default, one switch for the whole site.
    if (window.NTJuice) { const soundSelect = addSelect("Sound", "Sound effects", [["on", "Sound on"], ["off", "Sound off"]]); soundSelect.value = window.NTJuice.sound.on() ? "on" : "off"; soundSelect.addEventListener("change", () => window.NTJuice.sound.set(soundSelect.value === "on")); window.addEventListener("nt:sound", e => { soundSelect.value = e.detail?.on ? "on" : "off"; }); }
  }
  const status = element("span", { className: "portfolio-shell__status", role: "status", "aria-live": "polite" }, "Device settings");
  actions.append(status);
  const gameSlug = location.pathname.split("/").filter(Boolean)[0] || "home";
  // A portal build (growth/scripts/portals/build.mjs sets window.NTPortal) links nowhere outside the game: no home, feedback, privacy or share.
  const portal = !!window.NTPortal;
  if (portal) home.hidden = true;
  if (!portal) {
    actions.append(element("a", { className: "portfolio-shell__feedback", href: "/feedback/?game=" + encodeURIComponent(gameSlug) }, "Send feedback"));
    actions.append(element("a", { className: "portfolio-shell__feedback", href: "/privacy/" }, "Privacy"));
    actions.append(element("a", { className: "portfolio-shell__feedback", href: location.pathname, role: "button", "data-nt-share": "", "aria-label": "Share this game" }, "Share"));
  }
  // Treats wallet: the shared reward (public/treats.js). The bar shows the total; each payout pops a short note.
  // With Mack and Pooch's closet open (closetLive), the pill is a button that opens it (public/closet-ui.js).
  const closet = closetLive();
  const treats = closet ? element("button", { type: "button", className: "portfolio-shell__treats", title: "Spend biscuits in Mack and Pooch's closet" }) : element("span", { className: "portfolio-shell__treats", role: "img", title: "Biscuits: earned in every game", "aria-label": "Biscuits" });
  if (closet) treats.addEventListener("click", () => import("./closet-ui.js").then(m => m.openCloset(treats)).catch(() => {}));
  const treatsCount = element("b", {}, String(treatsTotal()));
  treats.append(element("img", { className: "portfolio-shell__treat-icon", src: "/images/icons/treat.webp", alt: "", width: "22", height: "22" }), treatsCount);
  const tools = element("div", { className: "portfolio-shell__tools" });
  tools.append(treats, settingsToggle);
  shell.append(brand, tools, actions);
  if (showBar) host.prepend(shell);
  // Storybook arrival from the journey map (public/game-entry.js): fetched only when it may play.
  if (!portal && (!navigator.webdriver || new URLSearchParams(location.search).has("entry"))) import("./game-entry.js").then(m => m.playEntry(gameSlug)).catch(() => {});
  mountTreatsNote(showBar ? treats : null, treatsCount);

  const setSettingsOpen = open => {
    actions.hidden = !open;
    settingsToggle.setAttribute("aria-expanded", String(open));
    settingsToggle.setAttribute("aria-label", open ? "Close appearance and sync settings" : "Open appearance and sync settings");
    settingsToggle.title = open ? "Close settings" : "Appearance and sync settings";
  };
  settingsToggle.addEventListener("click", () => setSettingsOpen(actions.hidden));
  const outsideClose = event => { if (!shell.contains(event.target)) setSettingsOpen(false); };
  const escapeClose = event => { if (event.key === "Escape" && !actions.hidden) { setSettingsOpen(false); settingsToggle.focus(); } };
  if (showBar) {
    document.addEventListener("pointerdown", outsideClose);
    document.addEventListener("keydown", escapeClose);
  }

  let current = readLocalSettings().settings;
  // Colour mode is shared with pages outside the shell through public/color-mode.js: start from its answer.
  const colorMode = daily ? null : window.NTColorMode;
  if (colorMode) current = normalizeSettings({ ...current, appearance: { ...current.appearance, colorMode: colorMode.mode() } });
  if (daily) current = normalizeSettings({
    ...current,
    appearance: {...current.appearance, colorMode: daily.colorMode},
    accessibility: {...current.accessibility, motion: daily.motion}
  });
  let disposed = false;
  let authUnsubscribe = () => {};
  let cloudConnected = false;
  let cloudConnectPromise = null;
  const publish = next => {
    current = normalizeSettings(next);
    applySettings(current, gameId, themes);
    if (colorMode) {
      // The shell may have stored the new mode already; set() also updates the other store and the page.
      if (colorMode.mode() !== current.appearance.colorMode) colorMode.set(current.appearance.colorMode, { stamp: false });
      else colorMode.apply();
    }
    if (themeSelect) themeSelect.value = themes.find(theme => theme.id === current.themeByGame[gameId])?.id || themes[0]?.id || "";
    if (modeSelect) modeSelect.value = current.appearance.colorMode;
    if (motionSelect) motionSelect.value = current.accessibility.motion;
    if (scaleSelect) scaleSelect.value = String(current.accessibility.textScale);
    document.dispatchEvent(new CustomEvent("portfolio:settings", { detail: { gameId, settings: current } }));
    if (typeof options.onSettingsChange === "function") options.onSettingsChange(current);
  };

  const save = async patch => {
    const next = normalizeSettings({
      ...current,
      ...patch,
      themeByGame: { ...current.themeByGame, ...(patch.themeByGame || {}) },
      appearance: { ...current.appearance, ...(patch.appearance || {}) },
      accessibility: { ...current.accessibility, ...(patch.accessibility || {}) }
    });
    if (daily) {
      publish(next);
      return current;
    }
    const updatedAtMs = Date.now();
    const user = CLOUD?.AUTH.currentUser || null;
    current = writeLocalSettings(next, user?.uid || null, updatedAtMs);
    publish(current);
    if (!CLOUD || !user) { status.textContent = navigator.onLine === false ? "Saved offline; sync resumes online" : "Saved on this device"; return current; }
    try {
      await CLOUD.setDoc(settingsRef(user.uid), { schemaVersion: 1, settings: current, updatedAtMs, updatedAt: CLOUD.serverTimestamp() });
      localStorage.setItem(SETTINGS_META_KEY, JSON.stringify({ ownerUid: user.uid, updatedAtMs }));
      status.textContent = user.isAnonymous ? "Saved to this guest session" : "Settings synced";
    } catch (error) {
      status.textContent = "Saved on this device; sync will retry when available";
      console.warn("Portfolio settings could not sync:", error);
    }
    return current;
  };

  if (themeSelect) themeSelect.addEventListener("change", () => save({ themeByGame: { [gameId]: themeSelect.value } }));
  if (modeSelect) modeSelect.addEventListener("change", () => save({ appearance: { colorMode: modeSelect.value } }));
  if (motionSelect) motionSelect.addEventListener("change", () => save({ accessibility: { motion: motionSelect.value } }));
  if (scaleSelect) scaleSelect.addEventListener("change", () => save({ accessibility: { textScale: Number(scaleSelect.value) } }));
  publish(current);
  // A colour choice made on another page or tab (public/color-mode.js) reaches this game too.
  const colorModeChanged = event => {
    const mode = event.detail?.mode;
    if (mode && mode !== current.appearance.colorMode) publish({ ...current, appearance: { ...current.appearance, colorMode: mode } });
  };
  if (colorMode) document.addEventListener("nt:color-mode", colorModeChanged);
  // A game's own Reduce motion switch (NTMotion, color-mode.js) is saved like the menu's.
  const motionChanged = event => { const motion = event.detail?.reduce ? "reduce" : "full"; if (motion !== current.accessibility.motion) void save({ accessibility: { motion } }); };
  if (!daily) document.addEventListener("nt:motion", motionChanged);

  const connectCloud = () => {
    if (disposed || cloudConnected) return Promise.resolve();
    if (cloudConnectPromise) return cloudConnectPromise;
    cloudConnectPromise = (async () => {
      const cloud = await loadCloudServices();
      if (options.storageKeys) cloud.registerCloudSaveGame(gameId, options.storageKeys);
      await cloud.startCloudSync(gameId);
      if (disposed) return;
      cloudConnected = true;
      authUnsubscribe = cloud.onAuthStateChanged(cloud.AUTH, async user => {
        if (!user || disposed) return;
        status.textContent = "Syncing settings…";
        try {
          await syncSettings(user.uid, readLocalSettings(), publish);
          if (!disposed) status.textContent = user.isAnonymous ? "Guest settings saved" : "Settings synced";
        } catch (error) {
          if (!disposed) status.textContent = "Settings stay on this device";
          console.warn("Portfolio settings could not load:", error);
        }
      });
    })().catch(error => {
      cloudConnectPromise = null;
      if (!disposed) status.textContent = navigator.onLine === false ? "Offline play ready; sync resumes online" : "Local play is ready; cloud sync is unavailable";
      console.warn("Portfolio cloud services could not start:", error);
    });
    return cloudConnectPromise;
  };
  const onlineHandler = () => { void connectCloud(); };
  // Portal builds keep everything on the device: no Firebase sign-in or cloud sync.
  if (!daily && !portal) {
    window.addEventListener("online", onlineHandler);
    void connectCloud();
  }

  return {
    getSettings: () => JSON.parse(JSON.stringify(current)),
    updateSettings: save,
    dispose() {
      disposed = true;
      document.removeEventListener("nt:color-mode", colorModeChanged);
      document.removeEventListener("nt:motion", motionChanged);
      authUnsubscribe();
      window.removeEventListener("online", onlineHandler);
      document.removeEventListener("pointerdown", outsideClose);
      document.removeEventListener("keydown", escapeClose);
      shell.remove();
    }
  };
}

