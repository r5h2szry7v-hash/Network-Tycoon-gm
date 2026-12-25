import { initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  isSignInWithEmailLink,
  linkWithRedirect,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailLink,
  signInWithRedirect,
  signOut
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";
import { CLOUD_ID as DAILY_ID, SAVE_KEY as DAILY_KEY, mergeProgress, readProgress } from "./daily/progress.mjs";
import { LINK_KEY, STORY_ID, hasStory, mergeStory, readLink, sameMap, storyBalance } from "./story-save.js";

const firebaseConfig = {
  apiKey: "AIzaSyBhsKlogLmtsL92MvrCWV8ER4IA4hJ-pKk",
  // Sign-in redirects must stay on the page's own domain (Safari and Chrome block cross-site auth storage).
  // Firebase Hosting serves /__/auth/ on every connected domain; preview channels use the default one.
  authDomain: ["networktycoongames.com", "www.networktycoongames.com"].includes(location.hostname) ? location.hostname : "network-tycoon-gm.web.app",
  projectId: "network-tycoon-gm",
  storageBucket: "network-tycoon-gm.firebasestorage.app",
  messagingSenderId: "948292690047",
  appId: "1:948292690047:web:88608b2a151682ca7f9f4a"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const gameStorage = {
  networkTycoon: [
    "network-tycoon-prototype-v2",
    "network-tycoon-appearance-v1",
    "network-tycoon-player-preferences-v1",
    "network-tycoon-player-legacy-v1"
  ],
  // Every ID here must also be allowed by firestore.rules; the portfolio page
  // syncs each one. Preview games register their own keys at runtime instead.
  matchGarden: ["matchGarden"],
  greatFlowExpedition: ["greatFlowExpedition"],
  starlightTracer: ["starlightTracer"],
  twinkleTangle: ["twinkleTangle"],
  tinkerFactory: ["tinkerFactory"],
  tinkerFactory2: ["tinkerFactory2"],
  networkTycoon2: ["networkTycoon2"],
  pawprintPursuit: ["pawprintPursuit"],
  critterRescue: [
    "critterRescue.campaignWins",
    "critterRescue.trails",
    "critterRescue.play",
    "critterRescue.difficultyWinsBySize",
    "critterRescue.difficultyWins",
    "critterRescue.collection",
    "critterRescue.dailyBest",
    "critterRescue.motion",
    "critterRescue.tutorialSeen",
    "critterRescue.sound",
    "critterRescue.darkMode",
    "critterRescue.avatar",
    "critterRescue.cluePalette",
    "critterRescue.boardSize",
    "critterRescue.palette"
  ],
  // The home story, the biscuit wallet and the closet: merged, never chosen between (public/story-save.js).
  homeStory: ["nt-road", "nt-treats", "nt-closet"],
  [DAILY_ID]: [DAILY_KEY]
};
function registerCloudSaveGame(id, keys) {
  if (!/^[a-z][A-Za-z0-9-]{1,39}$/.test(String(id))) throw new Error("Invalid cloud-save game ID.");
  const normalized = Array.isArray(keys) ? [...new Set(keys.filter(key =>
    typeof key === "string" && key.length > 0 && key.length <= 160))] : [];
  if (!normalized.length) throw new Error("At least one local storage key is required.");
  gameStorage[id] = normalized;
}
const emailKey = "firebaseCloudPendingEmail";
const pendingProviderKey = "firebaseCloudPendingProvider";
const pendingProviderSignInKey = "firebaseCloudProviderSignIn";
const existingAccountCodes = ["auth/credential-already-in-use", "auth/account-exists-with-different-credential", "auth/email-already-in-use"];
const isExistingAccountError = error => existingAccountCodes.includes(error?.code);
const secondPassMessage = "That Google account already has saved games, and we could not switch to it automatically. Choose Google once more to sign in to it. Your progress on this device stays here while we check which save to use.";
let gameId = null;
let portfolioMode = false;
let showAccountControl = true;
let activeUid = null;
let ready = false;
let suppress = false;
let dirtyDuringBoot = false;
let syncTimer = 0;
let syncQueue = Promise.resolve();
let button = null;
let modal = null;
let statusText = "";
let onlineRetryInstalled = false;
let cloudStartId = null;
let cloudStartPromise = null;
let storageWatcherInstalled = false;
// A cloud save that would replace the running game is held here instead of reloading
// mid-play. Uploads for a held game pause so neither copy is overwritten before the
// player chooses. Keyed by game ID: { uid, cloud, cloudTime }.
const heldCloudSaves = new Map();
let flowRestoreObserver = null;
let playerInteracted = false;
// Set just before a restore reload: the game's own unload save must not overwrite
// the restored copy with the progress that was in memory.
let reloadingForRestore = null;
let promptNode = null;

const metaKey = id => "__firebaseCloudMeta_" + id;
const saveRef = (uid, id) => doc(db, "users", uid, "saves", id);

function parseMeta(id) {
  try { return JSON.parse(localStorage.getItem(metaKey(id)) || "null") || {}; }
  catch { return {}; }
}
function putMeta(id, value) {
  try { localStorage.setItem(metaKey(id), JSON.stringify(value)); } catch {}
}
function localPayload(id) {
  const out = {};
  for (const key of gameStorage[id] || []) {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) out[key] = value;
    } catch {}
  }
  return out;
}
function hasPayload(payload) { return Object.keys(payload || {}).length > 0; }
function greatFlowProgressLevel(payload) {
  try {
    const save = JSON.parse(payload?.greatFlowExpedition || "null");
    if (!save || typeof save !== "object") return -1;
    return Math.max(
      Number.isFinite(Number(save.levelIndex)) ? Number(save.levelIndex) : 0,
      Number.isFinite(Number(save.unlockedLevel)) ? Number(save.unlockedLevel) : 0,
      Number.isFinite(Number(save.run?.levelIndex)) ? Number(save.run.levelIndex) : 0
    );
  } catch { return -1; }
}
// The save that is further along wins; a level's stars are the best of both copies.
function keepFlowStars(winner, other) {
  try {
    const save = JSON.parse(winner.greatFlowExpedition), stars = { ...save.stars };
    for (const [level, n] of Object.entries(JSON.parse(other.greatFlowExpedition)?.stars || {})) stars[level] = Math.max(stars[level] || 0, Number(n) || 0);
    return Object.keys(stars).length ? { ...winner, greatFlowExpedition: JSON.stringify({ ...save, stars }) } : winner;
  } catch { return winner; }
}
function equalPayload(a, b) {
  const ak = Object.keys(a || {}).sort(), bk = Object.keys(b || {}).sort();
  return ak.length === bk.length && ak.every((key, i) => key === bk[i] && a[key] === b[key]);
}
function setLocalPayload(id, payload) {
  suppress = true;
  try {
    for (const key of gameStorage[id] || []) {
      if (Object.prototype.hasOwnProperty.call(payload || {}, key)) {
        localStorage.setItem(key, String(payload[key]));
      } else {
        localStorage.removeItem(key);
      }
    }
  } finally { suppress = false; }
}
function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/operation-not-allowed": "That sign-in method is not enabled in Firebase yet.",
    "auth/unauthorized-domain": "Add this website domain under Firebase Authentication → Settings → Authorized domains.",
    "auth/invalid-action-code": "This email sign-in link expired or was already used. Request a new link.",
    "permission-denied": "Firestore rules are not allowing this save yet.",
    "auth/email-already-in-use": "An account already uses this email. Sign in with its existing provider instead of creating another account.",
    "auth/credential-already-in-use": "That Google account already has saved games. Choose Google once more to sign in to it and sync your saves.",
    "auth/account-exists-with-different-credential": "This email already belongs to an account using a different sign-in method. Use that existing method to continue."
  };
  return messages[code] || error?.message || "The cloud save could not be completed.";
}
function restoreReloadKey(uid, id) { return `__firebaseCloudRestoreReload:${id}:${uid}`; }
function clearRestoreReload(uid, id) {
  try { sessionStorage.removeItem(restoreReloadKey(uid, id)); } catch {}
}
function setStatus(message) {
  statusText = message;
  const node = modal?.querySelector("[data-cloud-status]");
  if (node) node.textContent = message;
  updateButton();
}
function updateButton() {
  if (!button) return;
  const user = auth.currentUser;
  const linked = !!user && !user.isAnonymous;
  const shortLabel = linked ? "☁ Synced" : "☁ Log in";
  if (button) {
    const label = button.querySelector("[data-cloud-label]");
    if (label) label.textContent = shortLabel;
    button.setAttribute("aria-label", linked ? "Cloud account settings" : "Log in to sync your progress across devices");
    if (statusText) button.title = statusText;
  }
  document.querySelectorAll(".nt-sync").forEach(control => {
    const name = user?.displayName || user?.email || "";
    control.classList.toggle("is-linked", linked);
    control.querySelector("[data-nt-sync-icon]").innerHTML = linked ? LINKED_ICON : SYNC_ICON;
    control.querySelector("[data-nt-sync-title]").textContent = linked ? "Synced across devices" : "Save across devices";
    control.querySelector("[data-nt-sync-status]").textContent = linked ? (name ? "Signed in · " + name : "Signed in to your account") : "Guest · saved on this device only";
  });
  document.querySelectorAll("[data-cloud-login]").forEach(entry => {
    if (entry.classList.contains("nt-sync")) {
      entry.setAttribute("aria-label", linked ? "Account and sync settings" : "Save your progress across devices");
      if (statusText) entry.title = statusText;
      return;
    }
    const label = entry.querySelector("[data-cloud-label]");
    if (label) label.textContent = linked ? "☁ Account synced" : "☁ Log in to sync";
    entry.setAttribute("aria-label", linked ? "Cloud account settings" : "Log in to sync your progress across devices");
    if (statusText) entry.title = statusText;
  });
  if (modal) {
    const name = user?.displayName || user?.email || (linked ? "Linked account" : "Guest");
    const account = modal.querySelector("[data-cloud-account]");
    if (account) account.textContent = name + (linked ? " · linked" : " · this device");
    const signout = modal.querySelector("[data-cloud-signout]");
    if (signout) signout.hidden = !linked;
  }
}
function mountStyles() {
  if (document.getElementById("firebase-cloud-styles")) return;
  const style = document.createElement("style");
  style.id = "firebase-cloud-styles";
  style.textContent = `
.cloud-account-button{border:1px solid #d6e7e1;background:#f7fffb;color:#146b62;border-radius:999px;padding:9px 13px;font:800 12px/1.15 system-ui,sans-serif;white-space:nowrap;cursor:pointer;box-shadow:0 4px 12px #123b3514;transition:transform .16s,box-shadow .16s}
.cloud-account-button:hover{transform:translateY(-1px);box-shadow:0 7px 16px #123b3520}.cloud-home-login{border:1px solid #b8ddd0!important;border-radius:999px!important;background:#effaf5!important;color:#126e61!important;padding:9px 13px!important;font:800 12px/1.15 system-ui,sans-serif!important;white-space:nowrap;box-shadow:0 4px 12px #123b3514;font-weight:900!important}.cloud-account-button:focus-visible,.cloud-home-login:focus-visible,.cloud-card button:focus-visible,.cloud-card input:focus-visible{outline:3px solid #8e7bf2;outline-offset:2px}
.cloud-overlay{position:fixed;inset:0;z-index:10000;background:#102937b8;display:grid;place-items:center;padding:calc(18px + env(safe-area-inset-top,0px)) 18px calc(18px + env(safe-area-inset-bottom,0px));backdrop-filter:blur(5px);font-family:system-ui,sans-serif}
.cloud-card{width:min(100%,430px);background:#fff;border:1px solid #e1e7e9;border-radius:22px;padding:23px;box-shadow:0 25px 80px #061c2b55;color:#183847}
.cloud-card h2{font:850 24px/1.05 system-ui,sans-serif;margin:0 0 9px;letter-spacing:-.04em}
.cloud-card p{color:#627984;font-size:14px;line-height:1.5;margin:8px 0 14px}
.cloud-account-name{display:inline-flex;align-items:center;gap:7px;border-radius:99px;background:#eff8f3;color:#267665;padding:7px 11px;font-size:12px;font-weight:800;margin-bottom:7px}
.cloud-provider-list{display:grid;gap:9px;margin-top:13px}
.cloud-card button{border:1px solid #d6e1e4;background:#f7faf9;color:#203d48;border-radius:12px;padding:12px 14px;font:800 14px system-ui,sans-serif;cursor:pointer;text-align:left}
.cloud-card button:hover{background:#eef7f4;border-color:#9fcbc0}
.cloud-card .cloud-primary{background:#158777;color:white;border-color:#158777}.cloud-card .cloud-primary:hover{background:#0f766a}
.cloud-card .cloud-signout{border-color:#f1d5d2;color:#99473f;background:#fff8f7;text-align:center}
.cloud-card button:disabled{opacity:.58;cursor:not-allowed}
.cloud-card .cloud-cancel{background:transparent;border-color:transparent;color:#617680;text-align:center;width:100%;margin-top:8px}
.cloud-email-field{width:100%;border:1px solid #cddadd;border-radius:11px;padding:12px;font:15px system-ui,sans-serif;margin:4px 0 2px}
.cloud-status{min-height:20px;color:#42776f;font-size:12px;line-height:1.45;margin-top:8px}
.cloud-conflict-actions{display:grid;gap:9px;margin-top:16px}
button.nt-sync.nt-sync{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;max-width:340px;min-height:56px;margin:14px auto 0;padding:8px 12px 8px 8px;border:1px solid #d5e3e6;border-radius:16px;background:#fffffff0;color:#183847;font:600 1rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left;text-transform:none;letter-spacing:0;cursor:pointer;box-shadow:0 1px 0 #1838470f,0 6px 18px #1838470f;-webkit-tap-highlight-color:transparent;transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease}
button.nt-sync.nt-sync:hover{transform:translateY(-1px);border-color:#9fcbc0;box-shadow:0 2px 0 #1838470f,0 10px 22px #18384718}
button.nt-sync.nt-sync:active{transform:translateY(0)}
button.nt-sync.nt-sync:focus-visible{outline:3px solid #2aa58f;outline-offset:3px}
.nt-sync .nt-sync__icon{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(145deg,#2bb39b,#178a7a);color:#fff;box-shadow:inset 0 -2px 0 #0000001f}
.nt-sync.is-linked .nt-sync__icon{background:linear-gradient(145deg,#e9f8f2,#d3f0e5);color:#fff}
.nt-sync.is-linked .nt-sync__icon svg path:first-child{fill:#2bb39b}
.nt-sync .nt-sync__text{display:grid;gap:2px;flex:1;min-width:0}
.nt-sync .nt-sync__title{font-weight:800;font-size:.9375rem;color:inherit}
.nt-sync .nt-sync__status{font-weight:600;font-size:.78rem;color:#5b7480;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nt-sync .nt-sync__chev{flex:none;font-size:1.5rem;line-height:1;color:#8aa2ab;margin-right:2px}
button.nt-sync.nt-sync--dark{background:#ffffff12;border-color:#ffffff2e;color:#f2f7fb;box-shadow:none}
button.nt-sync.nt-sync--dark:hover{border-color:#ffffff55;box-shadow:none}
.nt-sync--dark .nt-sync__status{color:#b7c6d3}.nt-sync--dark .nt-sync__chev{color:#9fb3c4}
html[data-portfolio-motion=reduce] button.nt-sync.nt-sync{transition:none}html[data-portfolio-motion=reduce] button.nt-sync.nt-sync:hover{transform:none}
html[data-portfolio-motion=reduce] button.nt-sync.nt-sync{transition:none}html[data-portfolio-motion=reduce] button.nt-sync.nt-sync:hover{transform:none}

.cloud-prompt{position:fixed;inset:auto;margin:0;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:10001;width:min(calc(100% - 24px),420px);background:#fff;border:1px solid #d6e1e4;border-radius:18px;padding:16px 16px 10px;box-shadow:0 18px 50px #061c2b40;color:#183847;font-family:system-ui,sans-serif}
.cloud-prompt h2{font:850 18px/1.15 system-ui,sans-serif;margin:0 0 6px}
.cloud-prompt p{color:#4f6670;font-size:14px;line-height:1.45;margin:0 0 12px}
.cloud-prompt-actions{display:grid;gap:8px}
.cloud-prompt button{min-height:44px;border:1px solid #d6e1e4;background:#f7faf9;color:#203d48;border-radius:12px;padding:10px 14px;font:800 14px system-ui,sans-serif;cursor:pointer}
.cloud-prompt .cloud-primary{background:#158777;color:#fff;border-color:#158777}
.cloud-prompt .cloud-prompt-later{display:block;width:100%;background:transparent;border-color:transparent;color:#617680;margin-top:4px}
.cloud-prompt button:disabled{opacity:.58;cursor:not-allowed}
@media(max-width:650px){.cloud-account-button{padding:8px 9px;font-size:11px}.cloud-home-login{padding:8px 9px!important;font-size:11px!important}.cloud-account-button [data-cloud-long]{display:none}.cloud-card{padding:20px}.cloud-overlay{padding:12px}}
`;
  document.head.appendChild(style);
}
// One shared "Save across devices" control, rendered into each page's
// [data-cloud-slot] so every game shows the same design in the same place.
const SYNC_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7.5 19a5 5 0 0 1-.9-9.92 6 6 0 0 1 11.5 1.3A4.3 4.3 0 0 1 17.7 19Z"/></svg>';
const LINKED_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7.5 19a5 5 0 0 1-.9-9.92 6 6 0 0 1 11.5 1.3A4.3 4.3 0 0 1 17.7 19Z"/><path d="m9.2 13.6 2 2 3.9-4.1" fill="none" stroke="#178a7a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function renderSyncSlots() {
  document.querySelectorAll("[data-cloud-slot]").forEach(slot => {
    if (slot.querySelector(".nt-sync")) return;
    const control = document.createElement("button");
    control.type = "button";
    control.className = "nt-sync";
    control.setAttribute("data-cloud-login", "");
    control.innerHTML = '<span class="nt-sync__icon" data-nt-sync-icon>' + SYNC_ICON + '</span><span class="nt-sync__text"><span class="nt-sync__title" data-nt-sync-title>Save across devices</span><span class="nt-sync__status" data-nt-sync-status>Guest · saved on this device only</span></span><span class="nt-sync__chev" aria-hidden="true">›</span>';
    slot.appendChild(control);
  });
  applySyncTone();
}
function isDarkBehind(node) {
  for (let el = node; el && el.nodeType === 1; el = el.parentElement) {
    const color = getComputedStyle(el).backgroundColor;
    const match = color.match(/[\d.]+/g);
    if (!match || match.length < 3) continue;
    const scale = color.startsWith("color(") ? 255 : 1; // color(srgb …) channels run 0–1
    const [r, g, b] = match.slice(0, 3).map(n => Number(n) * scale);
    const a = match.length > 3 ? Number(match[3]) : 1;
    if (a < 0.5) continue;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.42;
  }
  return matchMedia?.("(prefers-color-scheme: dark)").matches && document.documentElement.dataset.portfolioColorMode === "dark";
}
function applySyncTone() {
  document.querySelectorAll(".nt-sync").forEach(control => {
    const slot = control.parentElement;
    if (!slot || !slot.offsetParent) return; // measure once it is on screen
    control.classList.toggle("nt-sync--dark", isDarkBehind(slot));
  });
}
function watchSyncTone() {
  if (watchSyncTone.installed) return;
  watchSyncTone.installed = true;
  let queued = 0;
  const queue = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(applySyncTone); };
  new MutationObserver(queue).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "hidden", "data-portfolio-color-mode", "data-theme", "style"] });
  matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", queue);
  document.addEventListener("portfolio:settings", queue);
}
function ensureButton() {
  if (!showAccountControl || button || (!gameId && !portfolioMode)) return;
  mountStyles();
  renderSyncSlots();
  watchSyncTone();
  button = document.querySelector("[data-cloud-login]");
  if (button) {
    if (!button.classList.contains("nt-sync")) button.classList.add("cloud-account-button");
  } else {
    button = document.createElement("button");
    button.type = "button";
    button.className = "cloud-account-button";
    button.innerHTML = '<span data-cloud-label>☁ Log in</span>';
    button.addEventListener("click", openAccountModal);
    const target = document.querySelector(".top-actions");
    if (target) target.appendChild(button);
    else {
      button.style.position = "fixed";
      button.style.right = "14px";
      button.style.bottom = "calc(14px + env(safe-area-inset-bottom))";
      button.style.zIndex = "500";
      document.body.appendChild(button);
    }
  }
  document.querySelectorAll("[data-cloud-login]").forEach(entry => {
    if (entry.dataset.cloudBound) return;
    entry.dataset.cloudBound = "true";
    entry.addEventListener("click", openAccountModal);
  });
  updateButton();
}
function showChoice(title, message, choices) {
  return new Promise(resolve => {
    mountStyles();
    const overlay = document.createElement("div");
    overlay.className = "cloud-overlay";
    overlay.innerHTML = '<section class="cloud-card" role="dialog" aria-modal="true"></section>';
    const card = overlay.firstElementChild;
    card.setAttribute("aria-label", title);
    card.innerHTML = `<h2>${title}</h2><p>${message}</p><div class="cloud-conflict-actions"></div>`;
    const actions = card.querySelector(".cloud-conflict-actions");
    for (const choice of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = choice.label;
      if (choice.primary) b.className = "cloud-primary";
      b.onclick = () => { overlay.remove(); resolve(choice.value); };
      actions.appendChild(b);
    }
    document.body.appendChild(overlay);
  });
}
function cloudDocument(id, payload, modifiedAtMs = Date.now()) {
  return {
    schemaVersion: 1,
    gameId: id,
    payload,
    updatedAtMs: modifiedAtMs,
    updatedAt: serverTimestamp()
  };
}
async function writeCloud(uid, id, payload) {
  const modifiedAtMs = Date.now();
  await setDoc(saveRef(uid, id), cloudDocument(id, payload, modifiedAtMs));
  putMeta(id, { ownerUid: uid, modifiedAtMs, syncedCloudMs: modifiedAtMs });
  clearRestoreReload(uid, id);
  setStatus("Progress synced to your account.");
}
function mergeDailyPayload(device, account) {
  const local = device[DAILY_KEY], remote = account[DAILY_KEY];
  if (typeof local !== "string" && typeof remote !== "string") return {};
  return { [DAILY_KEY]: JSON.stringify(mergeProgress(readProgress(local), readProgress(remote))) };
}
async function syncDaily(uid) {
  const user = auth.currentUser;
  if (user?.uid !== uid) return;
  const meta = parseMeta(DAILY_ID);
  let keepDevice = true;
  if (meta.ownerUid && meta.ownerUid !== uid && meta.ownerAnonymous === false && hasPayload(localPayload(DAILY_ID))) {
    if (user.isAnonymous || !showAccountControl) return;
    keepDevice = await showChoice(
      "Which Daily Pack progress should be used?",
      "This device has Daily Pack progress from another account.",
      [
        { label: "Use this account’s progress", value: "account", primary: true },
        { label: "Merge this device’s progress", value: "merge" }
      ]
    ) === "merge";
  }
  if (auth.currentUser?.uid !== uid) return;
  const ref = saveRef(uid, DAILY_ID);
  // Retry against the latest cloud copy if another device commits first.
  const synced = await runTransaction(db, async transaction => {
    const snap = await transaction.get(ref);
    if (auth.currentUser?.uid !== uid) return {};
    const cloud = snap.data()?.payload || {};
    const device = keepDevice ? localPayload(DAILY_ID) : {};
    const merged = mergeDailyPayload(device, cloud);
    if (!equalPayload(merged, cloud)) transaction.set(ref, cloudDocument(DAILY_ID, merged));
    return merged;
  });
  const apply = () => {
    if (auth.currentUser?.uid !== uid) return;
    // A puzzle can finish while Firestore is responding. Preserve that
    // local result and let the storage watcher's queued sync upload it.
    const device = localPayload(DAILY_ID);
    const merged = mergeDailyPayload(keepDevice ? device : {}, synced);
    if (!equalPayload(merged, device)) {
      setLocalPayload(DAILY_ID, merged);
      window.dispatchEvent(new Event("daily:cloud-restore"));
    }
    putMeta(DAILY_ID, { ownerUid: uid, ownerAnonymous: user.isAnonymous });
    setStatus("Daily Pack progress synced.");
  };
  if (navigator.locks) await navigator.locks.request(DAILY_KEY, apply);
  else apply();
}
// The home story merges like the Daily Pack: read the account, add this device's part, write both. Runs when the home page opens or
// comes back to the front, on a visit to a game, and after a win, so a biscuit won on a phone is there on the laptop.
async function syncStory(uid) {
  const user = auth.currentUser;
  if (user?.uid !== uid) return;
  const meta = parseMeta(STORY_ID);
  const foreign = meta.ownerUid && meta.ownerUid !== uid && meta.ownerAnonymous === false && hasStory(localPayload(STORY_ID));
  let keepDevice = true;
  if (foreign) {
    // Signed out, or on a game page: leave this device alone until its player chooses on the home page.
    if (user.isAnonymous || !showAccountControl || !portfolioMode) return;
    keepDevice = await showChoice(
      "Which town should be used?",
      "This device has a town and biscuits from another account.",
      [
        { label: "Use this account’s town", value: "account", primary: true },
        { label: "Add this device’s progress to it", value: "merge" }
      ]
    ) === "merge";
  }
  if (auth.currentUser?.uid !== uid) return;
  const link = () => { const note = readLink(localStorage.getItem(LINK_KEY)); if (!localStorage.getItem(LINK_KEY)) localStorage.setItem(LINK_KEY, JSON.stringify(note)); return note; };
  link(); // the device's id has to be kept before its biscuits are written under it
  if (readLink(localStorage.getItem(LINK_KEY)).device !== link().device) return; // storage is blocked: every visit would count as a new device
  const ref = saveRef(uid, STORY_ID);
  const synced = await runTransaction(db, async transaction => {
    const snap = await transaction.get(ref);
    if (auth.currentUser?.uid !== uid) return "";
    const account = snap.data()?.payload?.story || "", device = localPayload(STORY_ID);
    if (!account && (!keepDevice || !hasStory(device))) return "";
    const merged = mergeStory(device, account, link(), keepDevice).account;
    if (merged !== account) transaction.set(ref, cloudDocument(STORY_ID, { story: merged }));
    return merged;
  });
  const apply = () => {
    if (auth.currentUser?.uid !== uid) return;
    if (!synced && keepDevice) return;
    // A level can be won while Firestore is answering: merge again with what the device holds now.
    const device = localPayload(STORY_ID), next = mergeStory(device, synced, link(), keepDevice);
    localStorage.setItem(LINK_KEY, next.link);
    if (!equalPayload(next.local, device)) {
      setLocalPayload(STORY_ID, next.local);
      window.dispatchEvent(new CustomEvent("nt:wallet", { detail: { total: storyBalance(next.local["nt-treats"]) } }));
      window.dispatchEvent(new CustomEvent("nt:closet", { detail: JSON.parse(next.local["nt-closet"]) }));
      if (!sameMap(device["nt-road"], next.local["nt-road"])) window.dispatchEvent(new Event("story:cloud-restore"));
    }
    putMeta(STORY_ID, { ownerUid: uid, ownerAnonymous: user.isAnonymous });
  };
  if (navigator.locks) await navigator.locks.request(STORY_ID, apply);
  else apply();
}
async function restoreCloud(uid, id, payload, timestampMs, { force = false } = {}) {
  const nextPayload = payload || {};
  if (!force && id === gameId && isGameplayActive(id)) {
    holdForPlayer(uid, id, nextPayload, timestampMs);
    return;
  }
  heldCloudSaves.delete(id);
  let reloadAlreadyUsed = false;
  try { reloadAlreadyUsed = sessionStorage.getItem(restoreReloadKey(uid, id)) === "1"; } catch {}
  setLocalPayload(id, nextPayload);
  const restoredPayload = localPayload(id);
  if (!equalPayload(restoredPayload, nextPayload)) {
    setStatus("Your cloud save is safe, but this browser could not keep its device copy. Check site storage settings, then open account settings to try again.");
    return;
  }
  const restoredAt = Number(timestampMs) || Date.now();
  putMeta(id, { ownerUid: uid, modifiedAtMs: restoredAt, syncedCloudMs: restoredAt });
  setStatus("Cloud progress restored.");
  if (id === gameId) {
    // The games read localStorage during startup. Reload once to apply the
    // restored save, then stop if a browser fails to retain that copy.
    if (reloadAlreadyUsed) {
      setStatus("The cloud save is safe, but this browser did not finish loading its restored copy. Check site storage settings, then reload once.");
      return;
    }
    try { sessionStorage.setItem(restoreReloadKey(uid, id), "1"); }
    catch {
      setStatus("The cloud save is safe, but this browser blocked the one-time restore reload. Check site storage settings, then reload once.");
      return;
    }
    reloadingForRestore = id;
    window.location.reload();
  }
}
async function syncGameInternal(uid, id) {
  if (!uid || !id) return;
  if (id === DAILY_ID) return syncDaily(uid);
  if (id === STORY_ID) return syncStory(uid);
  if (heldCloudSaves.has(id)) {
    setStatus("Saved on this device. Choose which progress to keep to resume cloud sync.");
    return;
  }
  const local = localPayload(id);
  const meta = parseMeta(id);
  const snap = await getDoc(saveRef(uid, id));
  if (!snap.exists()) {
    if (hasPayload(local)) await writeCloud(uid, id, local);
    else setStatus("Guest progress is saving on this device.");
    return;
  }
  const remote = snap.data();
  const cloud = remote?.payload && typeof remote.payload === "object" ? remote.payload : {};
  const cloudTime = Number(remote.updatedAtMs) || remote.updatedAt?.toMillis?.() || 0;
  if (!hasPayload(local)) {
    await restoreCloud(uid, id, cloud, cloudTime);
    return;
  }
  if (id === "greatFlowExpedition") {
    const localLevel = greatFlowProgressLevel(local);
    const cloudLevel = greatFlowProgressLevel(cloud);
    if (localLevel !== cloudLevel) {
      if (localLevel > cloudLevel) await writeCloud(uid, id, keepFlowStars(local, cloud));
      else await restoreCloud(uid, id, keepFlowStars(cloud, local), cloudTime);
      return;
    }
  }
  if (equalPayload(local, cloud)) {
    clearRestoreReload(uid, id);
    putMeta(id, { ownerUid: uid, modifiedAtMs: Math.max(meta.modifiedAtMs || 0, cloudTime), syncedCloudMs: cloudTime });
    setStatus("Progress is synced.");
    return;
  }
  if (meta.ownerUid === uid) {
    // Three-way compare against the cloud copy this device last matched. Saves from
    // before syncedCloudMs existed fall back to the older timestamp rule.
    const modified = Number(meta.modifiedAtMs) || 0;
    const synced = Number.isFinite(Number(meta.syncedCloudMs)) ? Number(meta.syncedCloudMs) : Math.min(modified, cloudTime);
    const cloudChanged = cloudTime > synced;
    const deviceChanged = modified > synced;
    if (!cloudChanged) await writeCloud(uid, id, local);
    else if (!deviceChanged || (cloudTime > modified && !isGameplayActive(id))) await restoreCloud(uid, id, cloud, cloudTime);
    else await resolveConflict(uid, id, local, cloud, cloudTime);
    return;
  }
  await resolveConflict(uid, id, local, cloud, cloudTime);
}
async function resolveConflict(uid, id, local, cloud, cloudTime) {
  if (id === gameId && isGameplayActive(id)) {
    holdForPlayer(uid, id, cloud, cloudTime);
    return;
  }
  const useDevice = await showChoice(
    "Choose the save to keep",
    "This browser has a different copy from your Google account. Use the account save to continue progress from another device, or keep this browser's copy and sync it to your account.",
    [
      { label: "Use Google account progress", value: "cloud", primary: true },
      { label: "Keep this device's progress", value: "device" }
    ]
  );
  if (useDevice === "device") await writeCloud(uid, id, localPayload(id));
  else await restoreCloud(uid, id, cloud, cloudTime, { force: true });
}
function syncGame(uid, id) {
  const task = syncQueue.then(() => syncGameInternal(uid, id));
  syncQueue = task.catch(() => {});
  return task;
}
async function syncScope(uid) {
  if (!uid) return;
  if (!portfolioMode) {
    const game = syncGame(uid, gameId);
    syncGame(uid, STORY_ID).catch(error => console.warn("Cloud save could not sync the home story:", error));
    return game;
  }
  // Sync each game independently so one rejected or failed save cannot stop
  // the games after it from syncing.
  const ids = Object.keys(gameStorage);
  const failures = [];
  for (const id of ids) {
    try {
      await syncGame(uid, id);
    } catch (error) {
      failures.push(error);
      console.warn(`Cloud save could not sync ${id}:`, error);
    }
  }
  if (!failures.length) {
    setStatus("Your game portfolio is synced.");
    return;
  }
  if (failures.length === ids.length) throw failures[0];
  setStatus(`Synced ${ids.length - failures.length} of ${ids.length} games. The rest are saved on this device and will retry.`);
}
async function getInitialUser() {
  if (auth.currentUser) return auth.currentUser;
  return await new Promise(resolve => {
    let done = false;
    let unsubscribe = () => {};
    const finish = user => {
      if (done) return;
      done = true;
      unsubscribe();
      resolve(user);
    };
    unsubscribe = onAuthStateChanged(auth, user => finish(user), () => finish(null));
    setTimeout(() => finish(auth.currentUser), 4000);
  });
}
async function completeEmailLink() {
  if (!isSignInWithEmailLink(auth, window.location.href)) return false;
  let email = localStorage.getItem(emailKey);
  if (!email) email = window.prompt("Enter the email address where you received the sign-in link:");
  if (!email) return true;
  await signInWithEmailLink(auth, email, window.location.href);
  localStorage.removeItem(emailKey);
  history.replaceState({}, document.title, location.pathname);
  return true;
}
// True once the player is playing, so a cloud restore must not reload the page.
// Great Flow has a home screen that is safe to reload; on every other game page the
// first tap or key press (outside the cloud-save UI) counts as play.
function isGameplayActive(id) {
  if (!id || id !== gameId) return false;
  if (id === "greatFlowExpedition" && document.getElementById("game-home")) return isGreatFlowGameplayActive();
  return playerInteracted;
}
function watchPlayerInteraction() {
  if (watchPlayerInteraction.installed) return;
  watchPlayerInteraction.installed = true;
  const mark = event => {
    if (event.target?.closest?.(".cloud-overlay,.cloud-prompt,.cloud-account-button,[data-cloud-login]")) return;
    playerInteracted = true;
  };
  window.addEventListener("pointerdown", mark, { capture: true, passive: true });
  window.addEventListener("keydown", mark, { capture: true, passive: true });
}
function holdForPlayer(uid, id, cloud, cloudTime) {
  heldCloudSaves.set(id, { uid, cloud, cloudTime });
  if (id === "greatFlowExpedition" && document.getElementById("game-home")) {
    setStatus("Cloud progress is ready. You can choose which progress to keep when you return to Great Flow home.");
    return;
  }
  setStatus("Newer progress is in your account. Choose which progress to keep.");
  showCloudPrompt(id);
}
function releaseHold(id) {
  heldCloudSaves.delete(id);
  promptNode?.remove();
  promptNode = null;
}
function showCloudPrompt(id) {
  mountStyles();
  promptNode?.remove();
  const node = document.createElement("section");
  node.className = "cloud-prompt";
  node.setAttribute("role", "dialog");
  node.setAttribute("aria-labelledby", "cloud-prompt-title");
  node.innerHTML = `<h2 id="cloud-prompt-title">Newer progress found</h2>
    <p>Your account has progress saved from another device. Load it now (this reopens the game), or keep playing with this device's progress.</p>
    <div class="cloud-prompt-actions">
      <button type="button" class="cloud-primary" data-cloud-load>Load account progress</button>
      <button type="button" data-cloud-keep>Keep this device's progress</button>
    </div>
    <button type="button" class="cloud-prompt-later" data-cloud-later aria-label="Decide later">Decide later</button>`;
  const run = async (button, task) => {
    node.querySelectorAll("button").forEach(entry => { entry.disabled = true; });
    try { await task(); }
    catch (error) {
      console.warn("Cloud save choice could not be applied:", error);
      setStatus(friendlyError(error));
      node.querySelectorAll("button").forEach(entry => { entry.disabled = false; });
    }
  };
  node.querySelector("[data-cloud-load]").onclick = event => run(event.currentTarget, async () => {
    const held = heldCloudSaves.get(id);
    if (!held) return releaseHold(id);
    releaseHold(id);
    await restoreCloud(held.uid, id, held.cloud, held.cloudTime, { force: true });
  });
  node.querySelector("[data-cloud-keep]").onclick = event => run(event.currentTarget, async () => {
    const held = heldCloudSaves.get(id);
    releaseHold(id);
    if (held) await writeCloud(held.uid, id, localPayload(id));
  });
  node.querySelector("[data-cloud-later]").onclick = () => {
    node.remove();
    if (promptNode === node) promptNode = null;
  };
  document.body.appendChild(node);
  // Top layer when supported, so no game dialog or overlay can cover the choice.
  if (typeof node.showPopover === "function") {
    node.setAttribute("popover", "manual");
    try { node.showPopover(); } catch {}
  }
  promptNode = node;
}
function isGreatFlowGameplayActive() {
  const home = document.getElementById("game-home");
  const game = document.getElementById("flow-app");
  return !!home && !!game && home.hidden && !game.hidden;
}
function watchDeferredCloudRestore(id) {
  if (id !== "greatFlowExpedition" || flowRestoreObserver || typeof MutationObserver === "undefined") return;
  const home = document.getElementById("game-home");
  const game = document.getElementById("flow-app");
  if (!home || !game) return;
  const applyWhenSafe = () => {
    if (isGreatFlowGameplayActive()) return;
    const pending = heldCloudSaves.get(id);
    if (!pending || auth.currentUser?.uid !== pending.uid) return;
    heldCloudSaves.delete(id);
    syncGame(pending.uid, id).catch(error => {
      heldCloudSaves.set(id, pending);
      console.warn("Deferred cloud progress could not be applied:", error);
      setStatus("Cloud progress is ready. It will retry when you return to Great Flow home.");
    });
  };
  flowRestoreObserver = new MutationObserver(applyWhenSafe);
  flowRestoreObserver.observe(home, { attributes: true, attributeFilter: ["hidden"] });
  flowRestoreObserver.observe(game, { attributes: true, attributeFilter: ["hidden"] });
}
const pendingSyncs = new Set();
function installStorageWatcher() {
  if (storageWatcherInstalled) return;
  storageWatcherInstalled = true;
  const originalGet = Storage.prototype.getItem;
  const originalSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    const changedKey = String(key);
    if (reloadingForRestore && this === localStorage && !suppress && (gameStorage[reloadingForRestore] || []).includes(changedKey)) return;
    const previousValue = this === localStorage ? originalGet.call(this, changedKey) : null;
    const nextValue = String(value);
    originalSet.call(this, key, value);
    const changedGame = Object.keys(gameStorage).find(id => gameStorage[id].includes(changedKey));
    if (this !== localStorage || suppress || !changedGame || (!portfolioMode && changedGame !== gameId && changedGame !== STORY_ID) || previousValue === nextValue) return;
    // Timestamp campaign saves for conflict resolution. Daily Pack merges
    // individual results and keeps its last confirmed account owner.
    if (changedGame !== DAILY_ID && changedGame !== STORY_ID) {
      const meta = parseMeta(changedGame);
      putMeta(changedGame, { ...meta, ownerUid: auth.currentUser?.uid || meta.ownerUid || null, modifiedAtMs: Date.now() });
    }
    if (!ready) { dirtyDuringBoot = true; return; }
    if (heldCloudSaves.has(changedGame)) return;
    // A win writes the game's save and the biscuit wallet together, so every changed save waits its turn here.
    pendingSyncs.add(changedGame);
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncTimer = 0;
      const user = auth.currentUser, ids = [...pendingSyncs];
      pendingSyncs.clear();
      if (user) for (const id of ids) syncGame(user.uid, id).catch(error => {
        console.warn("Cloud save could not sync:", error);
        setStatus("Saved on this device. Cloud sync will retry when available.");
      });
    }, 900);
  };
  document.addEventListener("visibilitychange", () => {
    if (!ready || !auth.currentUser || (!gameId && !portfolioMode)) return;
    if (document.visibilityState === "hidden") {
      const hasPendingSave = !!syncTimer;
      if (hasPendingSave) {
        clearTimeout(syncTimer);
        syncTimer = 0;
        pendingSyncs.clear();
        syncScope(auth.currentUser.uid).catch(error => {
          console.warn("Cloud save could not flush before backgrounding:", error);
          setStatus("Saved on this device. Cloud sync will retry when available.");
        });
      }
      return;
    }
    if (document.visibilityState === "visible") syncScope(auth.currentUser.uid).catch(error => {
      console.warn("Cloud save could not refresh on return:", error);
      setStatus("Local progress is safe. Cloud sync will retry when available.");
    });
  });
}
function openAccountModal() {
  mountStyles();
  if (modal) modal.remove();
  const overlay = document.createElement("div");
  overlay.className = "cloud-overlay";
  overlay.innerHTML = `
    <section class="cloud-card" role="dialog" aria-modal="true" aria-labelledby="cloud-title">
      <h2 id="cloud-title">${portfolioMode ? "Sync your game portfolio" : "Save across devices"}</h2>
      <p>${portfolioMode ? "Sync your town, biscuits, eight games and Daily Puzzle Pack with one account." : "Guest play keeps progress on this device. Link an account to continue the same games on another device."}</p>
      <div class="cloud-account-name" data-cloud-account>Guest · this device</div>
      <div class="cloud-provider-list">
        <button type="button" class="cloud-primary" data-provider="google">Continue with Google</button>
        <input class="cloud-email-field" type="email" inputmode="email" autocomplete="email" placeholder="Email address" aria-label="Email address">
        <button type="button" data-provider="email">Email me a sign-in link</button>
        <button type="button" class="cloud-signout" data-cloud-signout hidden>Sign out of account</button>
      </div>
      <div class="cloud-status" data-cloud-status aria-live="polite"></div>
      <button type="button" class="cloud-cancel" data-cloud-close>Close</button>
    </section>`;
  modal = overlay;
  document.body.appendChild(overlay);
  overlay.querySelector("[data-cloud-close]").onclick = () => { overlay.remove(); modal = null; };
  overlay.addEventListener("click", e => { if (e.target === overlay) { overlay.remove(); modal = null; } });
  overlay.querySelector('[data-provider="google"]').onclick = () => connectProvider("google.com");
  overlay.querySelector('[data-provider="email"]').onclick = sendEmailLink;
  overlay.querySelector("[data-cloud-signout]").onclick = async () => {
    try {
      const signedOutName = auth.currentUser?.displayName || auth.currentUser?.email || "your account";
      await signOut(auth);
      const result = await signInAnonymously(auth);
      activeUid = result.user.uid;
      await syncScope(result.user.uid);
      setStatus(`Signed out of ${signedOutName}. You are now playing as a guest on this device.`);
      updateButton();
    } catch (error) { setStatus(friendlyError(error)); }
  };
  updateButton();
  if (statusText) setStatus(statusText);
}
async function connectProvider(id) {
  if (id !== "google.com") return;
  let current = auth.currentUser;
  if (!current) current = (await signInAnonymously(auth)).user;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  if (current.providerData.some(p => p.providerId === id)) {
    setStatus("Google is already linked to this account.");
    return;
  }
  const signInExisting = localStorage.getItem(pendingProviderSignInKey) === id;
  localStorage.removeItem(pendingProviderSignInKey);
  localStorage.setItem(pendingProviderKey, id);
  setStatus("Opening Google sign-in securely… This page will return here when you finish.");
  try {
    if (signInExisting) await signInWithRedirect(auth, provider);
    else await linkWithRedirect(current, provider);
  } catch (error) {
    localStorage.removeItem(pendingProviderKey);
    if (isExistingAccountError(error) && !signInExisting) {
      localStorage.setItem(pendingProviderSignInKey, id);
      setStatus(secondPassMessage);
    } else {
      setStatus(friendlyError(error));
    }
  }
}
async function sendEmailLink() {
  const input = modal?.querySelector(".cloud-email-field");
  const email = input?.value?.trim();
  if (!email) { setStatus("Enter your email address first."); input?.focus(); return; }
  try {
    localStorage.setItem(emailKey, email);
    await sendSignInLinkToEmail(auth, email, {
      url: location.origin + location.pathname,
      handleCodeInApp: true
    });
    setStatus("Check your email. Open the link on this device to carry over its guest save.");
  } catch (error) { setStatus(friendlyError(error)); }
}
function startCloudSync(id, { showAccount = true } = {}) {
  if (window.NTDemo || window.NTPortal) return Promise.resolve(); // demo clips and portal builds (?demo=1) never sign in or touch a cloud save
  if (cloudStartPromise && cloudStartId === id) return cloudStartPromise;
  cloudStartId = id;
  showAccountControl = showAccount;
  cloudStartPromise = startCloudSyncInternal(id);
  cloudStartPromise.catch(() => {
    if (cloudStartId === id) {
      cloudStartId = null;
      cloudStartPromise = null;
    }
  });
  return cloudStartPromise;
}
async function startCloudSyncInternal(id) {
  portfolioMode = id === "portfolio";
  gameId = gameStorage[id] ? id : null;
  watchDeferredCloudRestore(gameId);
  if (gameId) watchPlayerInteraction();
  if (!onlineRetryInstalled) {
    onlineRetryInstalled = true;
    window.addEventListener("online", async () => {
      if (!ready || (!gameId && !portfolioMode)) return;
      try {
        const user = auth.currentUser || (await signInAnonymously(auth)).user;
        activeUid = user?.uid || null;
        if (user) await syncScope(user.uid);
        updateButton();
      } catch (error) {
        console.warn("Cloud sync could not resume after reconnecting:", error);
        setStatus("Local progress is safe. Cloud sync will retry when available.");
      }
    });
  }
  ensureButton();
  installStorageWatcher();
  let redirectResult = null;
  let redirectError = null;
  try { redirectResult = await getRedirectResult(auth); }
  catch (error) { redirectError = error; }
  // A guest who picks a Google account that already has saves cannot be linked to it.
  // The error still carries that Google sign-in, so switch to the existing account now
  // instead of sending the player through Google a second time.
  if (redirectError && isExistingAccountError(redirectError) && localStorage.getItem(pendingProviderKey) === "google.com") {
    const credential = GoogleAuthProvider.credentialFromError(redirectError);
    if (credential) {
      try {
        redirectResult = await signInWithCredential(auth, credential);
        redirectError = null;
        localStorage.removeItem(pendingProviderKey);
        localStorage.removeItem(pendingProviderSignInKey);
      } catch (error) {
        console.warn("Could not switch to the existing Google account:", error);
      }
    }
  }
  let user = await getInitialUser();
  try {
    const completedLink = await completeEmailLink();
    if (completedLink) user = await getInitialUser();
    if (!user) user = (await signInAnonymously(auth)).user;
    activeUid = user?.uid || null;
    if (user && (gameId || portfolioMode)) {
      try { await syncScope(user.uid); }
      catch (error) {
        console.warn("Cloud save unavailable; local save remains active:", error);
        setStatus("Local save is active. Cloud sync needs Firebase Auth and Firestore rules.");
      }
    }
    if (redirectResult?.user) {
      localStorage.removeItem(pendingProviderKey);
      localStorage.removeItem(pendingProviderSignInKey);
      setStatus("Google sign-in complete. Your progress is syncing.");
    } else if (redirectError) {
      const pendingProvider = localStorage.getItem(pendingProviderKey);
      if (pendingProvider && isExistingAccountError(redirectError)) {
        localStorage.setItem(pendingProviderSignInKey, pendingProvider);
        setStatus(secondPassMessage);
      } else {
        setStatus(friendlyError(redirectError));
      }
      localStorage.removeItem(pendingProviderKey);
    }
  } catch (error) {
    console.warn("Firebase sign-in could not start:", error);
    setStatus(friendlyError(error));
  }
  ready = true;
  if (dirtyDuringBoot && auth.currentUser && (gameId || portfolioMode)) {
    dirtyDuringBoot = false;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncScope(auth.currentUser.uid)
      .catch(() => setStatus("Saved on this device. Cloud sync will retry when available.")), 500);
  }
  updateButton();
  if (redirectError && showAccountControl) openAccountModal();
  onAuthStateChanged(auth, async next => {
    updateButton();
    if (!ready || !next || next.uid === activeUid) return;
    activeUid = next.uid;
    if (gameId || portfolioMode) {
      try { await syncScope(next.uid); }
      catch (error) { setStatus(friendlyError(error)); }
    }
  });
  return auth.currentUser;
}
export { startCloudSync, registerCloudSaveGame };
