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
    ".portfolio-shell{position:sticky;top:0;z-index:1000;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;padding:calc(6px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) 6px calc(12px + env(safe-area-inset-left,0px));font:600 calc(14px * var(--portfolio-text-scale,1))/1.2 system-ui,sans-serif;}",
    ".portfolio-shell__brand{display:flex;align-items:center;gap:9px;min-width:0}.portfolio-shell__home{display:grid;place-items:center;flex:none;width:44px;height:44px;text-decoration:none;transition:transform .16s,background .16s}.portfolio-shell__home:hover{transform:translateY(-1px)}.portfolio-shell__home svg,.portfolio-shell__toggle svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}",
    ".portfolio-shell__toggle{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0!important;cursor:pointer;transition:transform .16s,background .16s,box-shadow .16s}.portfolio-shell__toggle:hover{transform:rotate(12deg)}",
    ".portfolio-shell__actions{position:absolute;top:calc(100% + 7px);right:8px;z-index:1001;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:8px;width:min(340px,calc(100vw - 16px));max-height:min(70dvh,460px);overflow:auto;padding:12px;}.portfolio-shell__actions[hidden]{display:none}.portfolio-shell__actions:not([hidden]){animation:portfolioPanelBounce .48s cubic-bezier(.18,.9,.28,1.18) both}@keyframes portfolioPanelBounce{0%{opacity:0;transform:translateY(-12px) scale(.86)}64%{opacity:1;transform:translateY(3px) scale(1.025)}84%{transform:translateY(-1px) scale(.995)}100%{opacity:1;transform:translateY(0) scale(1)}}",
    ".portfolio-shell__setting{display:grid;gap:4px;min-width:0;font-size:.76em;font-weight:800}.portfolio-shell__feedback{align-self:end;justify-self:start;padding:6px 2px;color:inherit;font-size:.78em;font-weight:800;text-decoration:underline;text-underline-offset:3px}.portfolio-shell__setting span{opacity:.74}.portfolio-shell select,.portfolio-shell button{min-height:36px;border:1px solid color-mix(in srgb,CanvasText 18%,transparent);border-radius:10px;padding:6px 9px;background:Canvas;color:CanvasText;font:inherit}.portfolio-shell select{width:100%;min-width:0}.portfolio-shell__status{grid-column:1/-1;padding-top:2px;font-size:.76em;opacity:.72;overflow-wrap:anywhere}.portfolio-shell__game-settings{font-weight:800;white-space:nowrap}",
    ".portfolio-shell select:focus-visible,.portfolio-shell button:focus-visible,.portfolio-shell a:focus-visible{outline:3px solid #5b8def;outline-offset:2px}.portfolio-shell__actions .cloud-account-button{grid-column:1/-1;justify-self:stretch;min-height:36px;padding:8px 12px;border-radius:11px;font:800 12px/1.15 system-ui,sans-serif}",
    "html[data-portfolio-motion=reduce] *,html[data-portfolio-motion=reduce] *::before,html[data-portfolio-motion=reduce] *::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}",
    ".portfolio-shell__tools{display:flex;align-items:center;gap:8px;flex:none}.portfolio-shell__treats{display:inline-flex;align-items:center;gap:5px;min-height:36px;padding:0 11px 0 9px;border-radius:999px;background:linear-gradient(180deg,#fff4d6,#ffe2a6);color:#5a3a06;box-shadow:inset 0 1px 0 #fffb,inset 0 -2px 0 #e9b95c,0 2px 6px #8a5a1033;font-weight:900;font-variant-numeric:tabular-nums}button.portfolio-shell__treats{position:relative;border:0;font:inherit;font-weight:900;cursor:pointer}button.portfolio-shell__treats::after{content:'';position:absolute;inset:-4px -2px}button.portfolio-shell__treats:focus-visible{outline:3px solid #5b8def;outline-offset:2px}.portfolio-shell__treat-icon{display:block;width:22px;height:22px;object-fit:contain;filter:drop-shadow(0 1px 1px #7a4a0844)}.portfolio-shell__treats.hop{animation:ntTreatHop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes ntTreatHop{40%{transform:translateY(-4px) scale(1.08)}}html.dark-mode .portfolio-shell__treats{background:linear-gradient(180deg,#4a3515,#3a2a10);color:#ffe1a0;box-shadow:inset 0 1px 0 #ffffff1f,inset 0 -2px 0 #24190a,0 2px 6px #0006}html[data-portfolio-motion=reduce] .portfolio-shell__treats.hop{animation:none}",
    "@media(max-width:420px){.portfolio-shell{padding:calc(6px + env(safe-area-inset-top,0px)) calc(9px + env(safe-area-inset-right,0px)) 6px calc(9px + env(safe-area-inset-left,0px));gap:7px}.portfolio-shell__brand{gap:7px}.portfolio-shell__actions{right:7px;padding:10px;gap:7px}}",
    // New look (Dec 2026): the bar matches the home screen. Cream candy bar, candy circle Home and settings buttons, the game name in the chunky title font.
    ".portfolio-shell{background:var(--bar-bg,linear-gradient(180deg,#fffdf6,#ffefd2));color:var(--bar-ink,#4a2c0c);border-bottom:0;box-shadow:inset 0 -4px 0 var(--bar-edge,#f0c98a),0 6px 16px #2a1a0a2e}.portfolio-shell__home,.portfolio-shell__toggle{border:2.5px solid #fff!important;border-radius:50%!important;background:var(--bar-btn,linear-gradient(180deg,#fffdf6,#ffe7bd))!important;color:var(--bar-btn-ink,#4a2c0c)!important;box-shadow:inset 0 2px 0 #ffffff80,inset 0 -4px 0 var(--bar-btn-edge,#e2ad5c),0 3px 8px #2a1a0a40!important}.portfolio-shell__home:hover,.portfolio-shell__toggle:hover{filter:brightness(1.04)}.portfolio-shell__home:active,.portfolio-shell__toggle:active{transform:translateY(2px)}.portfolio-shell__home svg,.portfolio-shell__toggle svg{width:22px;height:22px;stroke-width:2.2}.portfolio-shell__treats{min-height:40px;border:2.5px solid #fff;box-shadow:inset 0 1px 0 #fffb,inset 0 -3px 0 #e9b95c,0 3px 8px #2a1a0a33}.portfolio-shell__actions{border:3px solid #fff;border-radius:22px;background:linear-gradient(180deg,#fffdf6,#fff0d4);color:#4a2c0c;box-shadow:inset 0 -5px 0 #f0c98a,0 14px 38px #2a1a0a4d}html.dark-mode .portfolio-shell{background:var(--bar-bg,linear-gradient(180deg,#2f2945,#241f36));color:var(--bar-ink,#fff1da);box-shadow:inset 0 -4px 0 var(--bar-edge,#15111f),0 6px 16px #0008}html.dark-mode .portfolio-shell__home,html.dark-mode .portfolio-shell__toggle{border-color:#ffffff59!important;background:linear-gradient(180deg,#3d3656,#29233a)!important;color:#fff1da!important;box-shadow:inset 0 2px 0 #ffffff26,inset 0 -4px 0 #15111f,0 3px 8px #0009!important}html.dark-mode .portfolio-shell__actions{border-color:#ffffff40;background:linear-gradient(180deg,#2f2945,#241f36);color:#fff1da;box-shadow:0 14px 38px #000a}",
    // One top bar (Dec 2026): Home, the game's name over its level, biscuits, menu, always in that order and one height. A game colours it with --bar-bg, --bar-ink, --bar-edge and --bar-name.
    ".portfolio-shell{box-sizing:border-box;flex:none;width:100%;z-index:var(--bar-z,1000)}.portfolio-shell__brand{flex:1}.portfolio-shell .portfolio-shell__name{position:relative;display:grid;gap:3px;min-width:0;min-height:44px;align-content:center;justify-items:start;padding:0 8px 0 0;border:0;background:none;box-shadow:none;color:inherit;text-align:left}.portfolio-shell__title{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:400 1.14em/1.1 'Lilita One',Outfit,system-ui,sans-serif;letter-spacing:.01em;color:var(--bar-name,inherit)}.portfolio-shell__sub{max-width:100%;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 .82em/1.15 'DM Sans',system-ui,sans-serif;opacity:.86}.portfolio-shell__sub:empty{display:none}button.portfolio-shell__name:enabled{cursor:pointer}button.portfolio-shell__name:disabled{opacity:1}button.portfolio-shell__name .portfolio-shell__sub{padding-right:15px}button.portfolio-shell__name:enabled .portfolio-shell__sub::after{content:'';position:absolute;width:6px;height:6px;margin:.08em 0 0 7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}",
    // A phone held sideways: a slimmer bar leaves the height to the board (--bar-h: what a game takes off for it).
    "@media(orientation:landscape) and (max-height:499px){:root{--bar-h:48px}.portfolio-shell{min-height:48px;padding-top:calc(1px + env(safe-area-inset-top,0px));padding-bottom:3px}}",
    ".portfolio-shell__tiles{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.portfolio-shell .portfolio-shell__tiles>button{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:7px;min-height:46px;padding:4px 10px;border:2.5px solid #fff;border-radius:14px;background:linear-gradient(180deg,#fffdf6,#ffe7bd);color:#4a2c0c;box-shadow:inset 0 -4px 0 #e2ad5c,0 3px 8px #2a1a0a33;font:400 15px/1.1 'Lilita One',Outfit,system-ui,sans-serif;text-align:center;cursor:pointer}.portfolio-shell .portfolio-shell__tiles>[hidden]{display:none}.portfolio-shell__tiles>div{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:.8em}.portfolio-shell .portfolio-shell__tiles>button:only-child{grid-column:1/-1}.portfolio-shell__tiles img{width:24px;height:24px;object-fit:contain}.portfolio-shell__tiles svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}html.dark-mode .portfolio-shell .portfolio-shell__tiles>button{border-color:#ffffff59;background:linear-gradient(180deg,#4b4268,#332b4a);color:#fff1da;box-shadow:inset 0 -4px 0 #1c1730,0 3px 8px #0006}",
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
  // The name block: the game's name over its level (options.sub, an element of the page kept up to date by the game). With
  // options.map, the game's own level-map button becomes the block, so a tap on the level opens the map.
  const pick = q => typeof q === "string" ? document.querySelector(q) : q;
  const map = showBar && !daily && pick(options.map), name = map || element("div");
  if (map) { map.querySelectorAll("svg,img").forEach(el => el.remove()); map.title ||= map.getAttribute("aria-label") || ""; map.removeAttribute("aria-label"); }
  name.className = "portfolio-shell__name";
  name.prepend(element("span", { className: "portfolio-shell__title" }, options.title || gameId));
  const sub = showBar && pick(options.sub);
  if (sub) { sub.className = "portfolio-shell__sub"; sub.hidden = false; name.children[0].after(sub); }
  brand.append(name);
  // A line too long for the bar loses its least useful words, never its level number: first "of 12", then the level's own
  // name (its third part), then the word Level or Trail.
  if (sub) {
    const text = document.createRange(), wide = () => { text.selectNodeContents(sub); return text.getBoundingClientRect().width > sub.clientWidth - parseFloat(getComputedStyle(sub).paddingRight) + .5; };
    const fit = () => { const part = sub.lastElementChild || sub; for (const [from, to] of [[/ of \d+$/, ""], [/^(.+? · .+?) · .+$/, "$1"], [/(^| · )(Level|Trail) (?=\d+$)/, "$1"]]) if (from.test(part.textContent) && wide()) part.textContent = part.textContent.replace(from, to); };
    new MutationObserver(fit).observe(sub, { childList: true, characterData: true, subtree: true }); new ResizeObserver(fit).observe(sub);
  }
  const settingsToggle = element("button", { className: "portfolio-shell__toggle", type: "button", "aria-label": "Open menu", "aria-expanded": "false", "aria-controls": "portfolio-shell-actions", title: "Menu" });
  settingsToggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
  const actions = element("div", { className: "portfolio-shell__actions top-actions", id: "portfolio-shell-actions", role: "region", "aria-label": "Menu" });
  actions.hidden = true;

  // The game's own controls (options.menu): its buttons move into the top of the menu and keep their ids and handlers;
  // {label, run} makes a new one. Each closes the menu.
  const tiles = element("div", { className: "portfolio-shell__tiles" });
  for (const item of showBar && options.menu || []) {
    const own = item?.run ? null : pick(item), tile = own || element("button", { type: "button" }, item?.label);
    if (!tile) continue;
    if (item.run) tile.addEventListener("click", item.run);
    if (own && !own.textContent.trim()) own.append(own.getAttribute("aria-label"));
    if (tile.tagName === "BUTTON") tile.addEventListener("click", () => setSettingsOpen(false));
    tiles.append(tile);
  }
  if (tiles.children.length) actions.append(tiles);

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
    // The Theme picker shows only when the game passes themes (an empty one read as broken).
    if (themes.length) themeSelect = addSelect("Theme", "Game theme", themes.map(theme => [theme.id, theme.label]));
    modeSelect = addSelect("Color", "Color mode", [["system", "Device color mode"], ["light", "Light"], ["dark", "Dark"]]);
    motionSelect = addSelect("Motion", "Motion preference", [["full", "Full motion"], ["reduce", "Reduce motion"]]);
    scaleSelect = addSelect("Text", "Text size", [["0.9", "90%"], ["1", "100%"], ["1.1", "110%"], ["1.25", "125%"]]);
    // Sound for pages with the shared feel kit (public/juice.js): on by default, one switch for the whole site.
    if (window.NTJuice) { const soundSelect = addSelect("Sound", "Sound effects", [["on", "Sound on"], ["off", "Sound off"]]); soundSelect.value = window.NTJuice.sound.on() ? "on" : "off"; soundSelect.addEventListener("change", () => window.NTJuice.sound.set(soundSelect.value === "on")); window.addEventListener("nt:sound", e => { soundSelect.value = e.detail?.on ? "on" : "off"; }); }
  }
  // Music for the games that had none (public/game-music.js), with a switch of its own kept for the whole site
  // ("nt-music"). It starts after the first tap, and stops with the Sound switch, in the background and on leaving.
  // Automated test browsers skip it unless ?music.
  const song = location.pathname.split("/")[1];
  if (window.NTJuice && /^(flow|match|rescue|tangle|tycoon2|tinker2)$/.test(song)) {
    const on = () => { try { return localStorage.getItem("nt-music") !== "off"; } catch { return true; } }, want = () => on() && window.NTJuice.sound.on() && !document.hidden && (!navigator.webdriver || location.search.includes("music"));
    let music = null; const sync = () => { if (want()) (music ? Promise.resolve(music) : import("/game-music.js")).then(m => { music = m; if (want()) m.start(song); }).catch(() => {}); else music?.stop(document.hidden); };
    const pick = addSelect("Music", "Music", [["on", "Music on"], ["off", "Music off"]]); pick.value = on() ? "on" : "off"; pick.addEventListener("change", () => { try { localStorage.setItem("nt-music", pick.value); } catch {} sync(); });
    addEventListener("click", () => { setTimeout(sync, 60); window.addEventListener("nt:sound", sync); document.addEventListener("visibilitychange", sync); }, { once: true, capture: true }); addEventListener("pagehide", () => music?.stop(true));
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
  if (showBar) { pick(options.replace)?.style.setProperty("display", "none", "important"); host.prepend(shell); }
  // Storybook arrival from the journey map (public/game-entry.js): fetched only when it may play.
  if (!portal && (!navigator.webdriver || new URLSearchParams(location.search).has("entry"))) import("./game-entry.js").then(m => m.playEntry(gameSlug)).catch(() => {});
  mountTreatsNote(showBar ? treats : null, treatsCount);

  const setSettingsOpen = open => {
    actions.hidden = !open;
    settingsToggle.setAttribute("aria-expanded", String(open));
    settingsToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    settingsToggle.title = open ? "Close menu" : "Menu";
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

