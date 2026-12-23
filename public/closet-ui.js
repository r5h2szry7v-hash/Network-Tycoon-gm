// The closet dialog (public/closet.js holds the rules and saves): pick Mack or Pooch, see them dressed in their
// waving pose, buy pieces with Treats and put them on or take them off. Opened from the Treats pill on game pages
// and from the "Dress up" button by the home page town. Loaded only when opened, so pages stay light.
import {ITEMS, MONTHS, PUPS, buyNow, dressUp, freeNow, itemSrc, readCloset, saveCloset, shelf, slotOf, wear} from "./closet.js";
import {treatsTotal} from "./treats.js";

let dialog = null, pup = "mack", opener = null;

// Opens the closet (building it the first time). Focus goes back to `from` when it closes.
export function openCloset(from) {
  opener = from || document.activeElement;
  if (!dialog) build();
  render();
  dialog.showModal();
  dialog.querySelector(".ntc-pup[aria-pressed=true]")?.focus();
}

// Builds the dialog and its styles once.
function build() {
  const style = document.createElement("style");
  style.id = "nt-closet-styles";
  style.textContent = CSS;
  document.head.append(style);
  dialog = document.createElement("dialog");
  dialog.className = "nt-closet";
  dialog.setAttribute("aria-labelledby", "ntc-title");
  dialog.innerHTML = `<div class="ntc-top"><h2 id="ntc-title">Mack and Pooch’s closet</h2><button type="button" class="ntc-close" aria-label="Close the closet">✕</button></div>
<p class="ntc-wallet"><span aria-hidden="true">🦴</span> <b id="ntc-balance">0</b> biscuits to spend</p>
<div class="ntc-stage"><img class="ntc-pose" id="ntc-pose" alt="" width="800" height="800"><div class="ntc-pups" role="group" aria-label="Who to dress up">${Object.entries(PUPS).map(([id, name]) => `<button type="button" class="ntc-pup" data-pup="${id}" aria-pressed="false">${name}</button>`).join("")}</div></div>
<p class="ntc-status" role="status" aria-live="polite"></p>
<ul class="ntc-grid" aria-label="Things to wear"></ul>
<p class="ntc-tip">Win levels in any game to earn more biscuits.</p>`;
  document.body.append(dialog);
  dialog.querySelector(".ntc-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => opener?.focus?.());
  dialog.querySelectorAll(".ntc-pup").forEach(b => b.addEventListener("click", () => { pup = b.dataset.pup; say(""); render(); }));
  dialog.querySelector(".ntc-grid").addEventListener("click", e => { const b = e.target.closest("button[data-id]"); if (b) choose(b.dataset.id); });
}

// One tap on a piece: buy it (and put it on), put it on, or take it off.
function choose(id) {
  const item = ITEMS.find(i => i.id === id), name = PUPS[pup], closet = readCloset();
  if (!closet.owned[id]) {
    const r = buyNow(id, pup);
    if (r.ok) say(r.free ? `Free this month! ${name} is wearing the ${item.name.toLowerCase()}. It's yours to keep.` : `${name} is wearing the ${item.name.toLowerCase()}. Looking sharp!`);
    else if (r.reason === "short") say(`${r.need} more biscuits for the ${item.name.toLowerCase()}. Win a level or two!`);
    else if (r.reason === "prize") say(`The ${item.name.toLowerCase()} is a prize. Finish chapter ${item.prize} of the home story to win it!`);
  } else {
    const next = wear(closet, pup, id);
    saveCloset(next);
    say(next.wear[slotOf(pup, item)] ? `${name} put on the ${item.name.toLowerCase()}.` : `${name} took off the ${item.name.toLowerCase()}.`);
  }
  render();
  dialog.querySelector(`button[data-id="${id}"]`)?.focus();
}

const say = text => { dialog.querySelector(".ntc-status").textContent = text; };

// Redraws the balance, the dressed pose and every piece's button for the chosen pup.
function render() {
  const closet = readCloset(), have = treatsTotal(), name = PUPS[pup];
  dialog.querySelector("#ntc-balance").textContent = have;
  dialog.querySelectorAll(".ntc-pup").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pup === pup)));
  const pose = dialog.querySelector("#ntc-pose");
  pose.setAttribute("src", `/images/companions/${pup}-wave.webp`); pose.alt = `${name} waving`; delete pose.dataset.alt;
  dressUp(pose);
  dialog.querySelector(".ntc-grid").innerHTML = shelf().map(item => {
    const owned = closet.owned[item.id], on = closet.wear[slotOf(pup, item)] === item.id, free = !owned && freeNow(item), prize = !owned && item.prize, short = !owned && !free && (prize || have < item.price);
    const when = item.month && !owned && !free ? `<span class="ntc-when">Free in ${MONTHS[item.month - 1]}</span>` : "";
    const label = on ? "Wearing · take off" : owned ? "Put on" : free ? "🎁 Free this month" : prize ? "🏅 Story prize" : `🦴 ${item.price}`;
    const aria = on ? `${item.name}, ${name} is wearing it. Take it off` : owned ? `${item.name}. Put it on ${name}` : prize ? `${item.name}, a prize for finishing chapter ${prize} of the home story` : free ? `${item.name}, free this month. Get it for ${name}` : `${item.name}, ${item.price} biscuits${item.month ? ", free in " + MONTHS[item.month - 1] : ""}.${short ? " Not enough biscuits yet." : " Buy it for " + name}`;
    return `<li><button type="button" class="ntc-item${on ? " on" : ""}${owned ? " owned" : ""}${free ? " free" : ""}${short ? " short" : ""}" data-id="${item.id}" aria-label="${aria}"${short ? ' aria-disabled="true"' : ""}><img src="${itemSrc(item.id)}" alt="" width="600" height="${item.tall ? 560 : item.hat ? 450 : 360}"><span class="ntc-name">${item.name}</span><span class="ntc-price">${label}</span>${when}</button></li>`;
  }).join("");
}

const CSS = ".nt-closet{width:min(560px,calc(100vw - 20px));max-height:calc(100dvh - 20px - 2 * max(env(safe-area-inset-top,0px),env(safe-area-inset-bottom,0px)));padding:0;border:0;border-radius:26px;background:radial-gradient(120% 60% at 50% 0,#fff8ea,#f6ead2);color:#3a2a14;box-shadow:0 30px 70px #2a1a0a66;font:500 15px/1.35 'DM Sans',system-ui,sans-serif;overflow:auto}.nt-closet::backdrop{background:#2a1a0a8c;backdrop-filter:blur(3px)}.ntc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 16px 0 20px}.ntc-top h2{margin:0;font:800 1.3rem/1.15 Outfit,system-ui,sans-serif}.ntc-close{width:44px;height:44px;flex:none;border:0;border-radius:50%;background:#fff;color:#3a2a14;font:700 18px system-ui;box-shadow:0 2px 8px #2a1a0a26;cursor:pointer}.ntc-wallet{margin:4px 20px 0;font-weight:700;opacity:.85}.ntc-wallet b{font-variant-numeric:tabular-nums}.ntc-stage{position:relative;margin:10px 16px 0;padding:24px 0 0;border-radius:22px;background:radial-gradient(70% 70% at 50% 40%,#fffdf6,#f2dcb2 75%,#e2c38c);box-shadow:inset 0 -10px 24px #a8783a33,inset 0 1px 0 #fff;text-align:center;overflow:hidden}.ntc-stage::after{content:'';position:absolute;left:22%;right:22%;bottom:52px;height:18px;border-radius:50%;background:#6a4a1c33;filter:blur(6px)}.ntc-stage .nt-dress,.ntc-pose{position:relative;z-index:1;width:min(250px,60vw);height:auto;filter:drop-shadow(0 8px 10px #5a3a0a40)}.ntc-pups{position:relative;z-index:2;display:flex;justify-content:center;gap:8px;padding:6px 10px 12px}.ntc-pup{min-width:96px;min-height:44px;border:0;border-radius:999px;background:#fffaf0;color:#5a3a06;font:800 15px/1 'DM Sans',system-ui,sans-serif;box-shadow:inset 0 -2px 0 #e2c38c,0 2px 6px #5a3a0a26;cursor:pointer}.ntc-pup[aria-pressed=true]{background:linear-gradient(180deg,#ffcf6a,#f0a52a);color:#3a2206;box-shadow:inset 0 1px 0 #fff8,inset 0 -3px 0 #c47c12,0 4px 10px #c47c1240}.ntc-status{min-height:1.35em;margin:10px 20px 0;font-weight:700;text-align:center}.ntc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px;margin:8px 16px 0;padding:0;list-style:none}.ntc-item{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;min-height:44px;padding:8px 6px 10px;border:2px solid transparent;border-radius:18px;background:linear-gradient(180deg,#fffdf8,#f7ecd8);color:inherit;font:inherit;box-shadow:inset 0 -3px 0 #e8d3ac,0 3px 8px #5a3a0a1f;cursor:pointer}.ntc-item img{width:100%;height:auto;filter:drop-shadow(0 3px 3px #5a3a0a33)}.ntc-name{font-weight:800;font-size:.86rem;line-height:1.15;text-align:center}.ntc-price{margin-top:3px;padding:3px 10px;border-radius:999px;background:#ffe4a6;color:#5a3a06;font-weight:900;font-size:.82rem;font-variant-numeric:tabular-nums}.ntc-item.owned .ntc-price{background:#e5f1dc;color:#2f5a1c}.ntc-item.on{border-color:#f0a52a;background:linear-gradient(180deg,#fff6dc,#ffe7b0)}.ntc-item.on .ntc-price{background:#f0a52a;color:#3a2206}.ntc-item.short{opacity:.62}.ntc-item.free{border-color:#e0457b;background:linear-gradient(180deg,#fff2f6,#ffdbe6)}.ntc-item.free .ntc-price{background:#e0457b;color:#fff}.ntc-when{margin-top:3px;font-size:.74rem;font-weight:700;color:#a0335e}.ntc-item:focus-visible,.ntc-pup:focus-visible,.ntc-close:focus-visible{outline:3px solid #5b8def;outline-offset:2px}.ntc-tip{margin:12px 20px 18px;font-size:.88rem;text-align:center;opacity:.75}html.dark-mode .nt-closet{background:radial-gradient(120% 60% at 50% 0,#33281a,#211a12);color:#f3ead8}html.dark-mode .ntc-close{background:#3a3024;color:#f3ead8}html.dark-mode .ntc-stage{background:radial-gradient(70% 70% at 50% 40%,#4a3a22,#2e2416 75%,#241b10);box-shadow:inset 0 -10px 24px #0006,inset 0 1px 0 #ffffff14}html.dark-mode .ntc-pup{background:#3a3024;color:#ffe1a0;box-shadow:inset 0 -2px 0 #1f170c}html.dark-mode .ntc-pup[aria-pressed=true]{background:linear-gradient(180deg,#ffcf6a,#f0a52a);color:#3a2206}html.dark-mode .ntc-item{background:linear-gradient(180deg,#3a3024,#2c241a);box-shadow:inset 0 -3px 0 #1f170c,0 3px 8px #0005}html.dark-mode .ntc-price{background:#5a4318;color:#ffe1a0}html.dark-mode .ntc-item.owned .ntc-price{background:#28401c;color:#cdeab8}html.dark-mode .ntc-item.on{border-color:#f0a52a;background:linear-gradient(180deg,#4d3a19,#33260f)}html.dark-mode .ntc-item.on .ntc-price{background:#f0a52a;color:#3a2206}html.dark-mode .ntc-item.free{border-color:#ff7aa8;background:linear-gradient(180deg,#4a2433,#331822)}html.dark-mode .ntc-when{color:#ffa6c6}";
