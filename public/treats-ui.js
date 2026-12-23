// Treats celebrations, loaded by portfolio-shell.js on a page's first payout (public/treats.js pays them):
// a short "+N Treats" note under the top bar, the shared win strip in the game's own win card, and the try-again strip after a miss.
import {closetLive} from "./treats.js";
let note = null, timer = 0, styled = false;

// Dresses the strip's painted pup in what it wears from the closet (public/closet.js), when the closet is open.
const dress = strip => { const img = strip.querySelector("img"); if (img && closetLive()) import("./closet.js").then(m => m.dressUp(img)).catch(() => {}); };

// Shows the note (a polite live region) and the win strip for one payout. `win` ({event, level, daily}) lets the
// strip offer a Share line for a cleared level.
export function celebrate(amount, total, win = {}) {
  addStyles();
  if (!note) {
    note = document.createElement("div");
    note.className = "nt-treats-note";
    note.id = "nt-treats-note";
    note.setAttribute("role", "status");
    note.setAttribute("aria-live", "polite");
    document.body.append(note);
  }
  note.textContent = win.text || "+" + amount + (amount === 1 ? " biscuit" : " biscuits") + (win.note ? " " + win.note : "") + " 🦴";
  // A win in a game with a win card says it once, on the card's biscuit strip; the note is for everything else.
  const onCard = !win.note && !win.text && WIN_CARDS[location.pathname.split("/").filter(Boolean)[0]];
  if (!onCard) note.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => note.classList.remove("show"), 2600);
  if (!win.note && !win.text) showWinStrip(amount, win); // a gift (like Tangle's treats coming over) is just the note
}

// The note for a helper the player can't afford yet (window.NTBiscuits.spend in treats.js): how many more biscuits it
// needs and how to earn them. Shares the payout note's spot, look and live region.
export function shortNote(need, what = "") {
  celebrate(0, 0, {text: (what ? what + ": " : "") + need + " more " + (need === 1 ? "biscuit" : "biscuits") + " needed. Win a level to earn more."});
}

// Adds the shared styles once: the Treats note, the win strip and the try-again strip.
function addStyles() {
  if (styled) return;
  styled = true;
  const style = document.createElement("style");
  style.id = "nt-treats-styles";
  style.textContent = ".nt-win-bone{display:inline-block;width:16px;height:16px;vertical-align:-3px}.nt-treats-note{position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));z-index:2000;transform:translate(-50%,-12px);opacity:0;pointer-events:none;padding:10px 16px;border-radius:999px;background:linear-gradient(180deg,#fff4d6,#ffd98a);color:#5a3a06;font:900 15px/1.2 system-ui,sans-serif;box-shadow:inset 0 1px 0 #fffc,0 10px 26px #5a3a0640;transition:opacity .25s,transform .25s}.nt-treats-note.show{opacity:1;transform:translate(-50%,0)}html.dark-mode .nt-treats-note{background:linear-gradient(180deg,#4a3515,#33240d);color:#ffe1a0}.nt-win-strip{display:flex;align-items:center;justify-content:center;gap:8px;margin:2px auto 0;padding:5px 6px 5px 12px;width:max-content;max-width:100%;border-radius:999px;background:linear-gradient(180deg,#fff6dc,#ffe3a6);box-shadow:inset 0 1px 0 #fffc,inset 0 -3px 0 #e2b25c,0 4px 12px #8a5a1022;color:#5a3a06;text-align:left;font:900 17px/1 system-ui,sans-serif}.nt-win-strip .nt-win-bone{width:30px;height:30px;vertical-align:middle;filter:drop-shadow(0 2px 2px #5a3a0640);animation:ntPupCheer .7s cubic-bezier(.3,1.5,.5,1) both}.nt-win-strip:not(:has(.nt-win-share)){padding-right:16px}.nt-win-treats{white-space:nowrap}@keyframes ntPupCheer{0%{transform:translateY(10px) scale(.6);opacity:0}60%{transform:translateY(-4px) scale(1.1) rotate(-8deg);opacity:1}100%{transform:none}}html.dark-mode .nt-win-strip,.night .nt-win-strip{background:linear-gradient(180deg,#5a4520,#3d2d10);box-shadow:inset 0 1px 0 #ffffff1c,inset 0 -3px 0 #1f1607,0 4px 12px #0005;color:#ffe1a0}.nt-win-share{display:inline-flex;align-items:center;gap:5px;min-height:40px;margin-left:4px;padding:0 14px;border:0;border-radius:999px;background:#fffaf0;color:#5a3a06;font:800 14px/1 system-ui,sans-serif;box-shadow:inset 0 -2px 0 #e9c47a,0 2px 6px #8a5a1026;cursor:pointer}.nt-win-share svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.nt-win-share:focus-visible{outline:3px solid #5b8def;outline-offset:2px}html.dark-mode .nt-win-share{background:#5a4318;color:#ffe1a0;box-shadow:inset 0 -2px 0 #2a1f0b}html[data-portfolio-motion=reduce] .nt-win-strip .nt-win-bone{animation:none}html[data-portfolio-motion=reduce] .nt-treats-note{transition:none}" + OOPS_CSS;
  document.head.append(style);
}

// Each game's own win card, where the shared win strip goes.
const WIN_CARDS = {flow: "#result-dialog", paws: "#result-dialog", rescue: "#winDialog .win-card", tinker: "#win-modal .completion-card", tinker2: "#panel.nt-wc", tycoon2: "#panel.nt-wc", tangle: "#win", match: "#modal.nt-wc", starlight: "#win.show"};

// The shared win strip: the biscuits just earned (and Share, for a numbered level), just above the buttons of the
// game's own win card (the unified card in juice.css), or at the top of an older card. Wins are announced just before most cards open, so it waits up to 8 s for the card to show.
// The visible card around a win card's content: the nearest box with rounded corners and a background of its own.
const panel = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (parseFloat(cs.borderTopLeftRadius) > 8 && (cs.backgroundImage !== "none" || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor))) return n; } return el; };

function showWinStrip(amount, win = {}) {
  const selector = WIN_CARDS[location.pathname.split("/").filter(Boolean)[0]];
  if (!selector) return;
  const visible = el => el && (el.open || el.offsetParent !== null || el.getClientRects().length > 0) && !el.closest("[hidden]");
  const place = () => {
    const card = [...document.querySelectorAll(selector)].find(visible); // a selector may list more than one win card
    if (!card) return false;
    card.querySelectorAll(".nt-win-strip,.nt-oops-strip").forEach(el => el.remove());
    const strip = document.createElement("div");
    strip.className = "nt-win-strip";
    strip.innerHTML = `<img class="nt-win-bone" src="/images/icons/treat.webp" width="30" height="30" alt=""><span class="nt-win-treats"><b>+${amount}</b> ${amount === 1 ? "biscuit" : "biscuits"}</span>`;
    const text = shareLine(win);
    if (text) { const b = document.createElement("button"); b.type = "button"; b.className = "nt-win-share"; b.dataset.ntShare = ""; b.dataset.ntShareText = text; b.dataset.ntShareKind = "win"; b.setAttribute("aria-label", "Share this win"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Share'; strip.append(b); }
    const actions = card.querySelector(".nt-wc-actions"); // a unified win card (juice.css): just above its buttons
    if (actions) actions.before(strip); else card.prepend(strip);
    setTimeout(() => window.NTJuice?.spotlight(panel(card)), 280); // light rays and sparkle around the win card
    return true;
  };
  if (place()) return;
  const watcher = new MutationObserver(() => { if (place()) { watcher.disconnect(); clearTimeout(stop); } });
  watcher.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open", "class", "style"] });
  const stop = setTimeout(() => watcher.disconnect(), 8000);
}


// The words a player shares after clearing a numbered level (Daily Pack wins have their own share grid).
const GAME_NAMES = {flow: "Great Flow Expedition", paws: "Pawprint Pursuit", rescue: "Critter Rescue", tinker: "Tinker Factory", tinker2: "Tinker Factory", tycoon2: "Network Tycoon 2", tangle: "Twinkle Tangle", match: "Match Garden", starlight: "Starlight Tracer"};
function shareLine({event, level, daily} = {}) {
  const game = GAME_NAMES[location.pathname.split("/").filter(Boolean)[0]], n = Math.floor(Number(level));
  if (event !== "level_complete" || daily || !game || !(n > 0)) return "";
  if (n >= 1000 && game === GAME_NAMES.tycoon2) return `I just lit a Town of the Day in ${game}! Everyone gets the same town. Mack and Pooch say it's your turn.`; // daily towns report 1000 + the day
  if (n >= 5000) return `I just solved Star Puzzle ${n - 5000} in ${game}! Mack and Pooch say it's your turn.`; // Starlight's Star Puzzles report 5000 + n
  if (game === GAME_NAMES.rescue) return `I just brought three critters home in ${game}! Mack and Pooch say it's your turn.`; // its numbers are world and trail in one
  return `I just cleared level ${n} in ${game}! Mack and Pooch say it's your turn.`;
}

// Each game's own try-again card (the card shown after a missed level).
const FAIL_CARDS = {flow: "#result-dialog", paws: "#result-dialog", rescue: "#hazardDialog .hazard-result", match: ".modal.round-result .win-copy"};
const OOPS = [["Mack", "/images/companions/mack-oops.webp"], ["Pooch", "/images/companions/pooch-oops.webp"]];
const OOPS_LINES = ["So close! The next try is the one.", "Shake it off. You've got this!", "Every try teaches you something.", "Deep breath. Let's go again!"];
const OOPS_CSS = ".nt-oops-strip{display:flex;align-items:center;gap:10px;margin:0 auto 10px;padding:6px 14px 6px 6px;width:max-content;max-width:100%;border-radius:18px;background:radial-gradient(circle at 22% 40%,#f3f6ff,#dfe7fb 72%);box-shadow:inset 0 1px 0 #fffc,inset 0 -3px 0 #b9c7ea,0 6px 16px #2a3d7a1f;color:#2c3c66;text-align:left;font:800 14px/1.25 system-ui,sans-serif}.nt-oops-pup{width:62px;height:62px;flex:none;object-fit:contain;filter:drop-shadow(0 5px 5px #2a3d7a40);transform-origin:50% 100%;animation:ntPupOops .8s cubic-bezier(.3,1.4,.5,1) both}.nt-oops-strip span{max-width:21ch}@keyframes ntPupOops{0%{transform:translateY(14px) scale(.8);opacity:0}55%{transform:rotate(4deg);opacity:1}80%{transform:rotate(-2deg)}100%{transform:none}}html.dark-mode .nt-oops-strip{background:radial-gradient(circle at 22% 40%,#2e3a5c,#1f2842 72%);box-shadow:inset 0 1px 0 #ffffff1a,inset 0 -3px 0 #141b2e,0 6px 16px #0005;color:#dfe7ff}html[data-portfolio-motion=reduce] .nt-oops-pup{animation:none}.hazard-result:has(.nt-oops-strip) .hazard-sad,#result-dialog:has(.nt-oops-strip) .dialog-pets,.round-result:has(.nt-oops-strip) .win-emoji{display:none}";

// The shared try-again strip: a painted Mack or Pooch "oops" pose and one kind line, at the top of the game's own
// try-again card. Misses are announced as the card opens, so it waits briefly for the card to show.
export function tryAgain() {
  const selector = FAIL_CARDS[location.pathname.split("/").filter(Boolean)[0]];
  if (!selector) return;
  addStyles();
  const visible = el => el && (el.open || el.offsetParent !== null || el.getClientRects().length > 0) && !el.closest("[hidden]");
  const place = () => {
    const card = document.querySelector(selector);
    if (!visible(card)) return false;
    card.querySelectorAll(".nt-win-strip,.nt-oops-strip").forEach(el => el.remove());
    const [name, src] = OOPS[Math.floor(Math.random() * OOPS.length)];
    const strip = document.createElement("div");
    strip.className = "nt-oops-strip";
    strip.innerHTML = `<img class="nt-oops-pup" src="${src}" width="800" height="800" alt="${name}, cheering you on"><span>${OOPS_LINES[Math.floor(Math.random() * OOPS_LINES.length)]}</span>`;
    card.prepend(strip);
    dress(strip);
    setTimeout(() => window.NTJuice?.soothe(panel(card)), 280); // a soft blue glow, never red
    return true;
  };
  if (place()) return;
  const watcher = new MutationObserver(() => { if (place()) { watcher.disconnect(); clearTimeout(stop); } });
  watcher.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open", "class", "style"] });
  const stop = setTimeout(() => watcher.disconnect(), 5000);
}
