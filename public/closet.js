// Mack and Pooch's closet (design/portfolio-engagement-roadmap.md, Phase 3c): the one place Treats are spent.
// A player buys a neck piece once (bandana, bow tie, scarf or medal) and puts it on Mack, Pooch or both; it then shows
// wherever their painted poses appear: the win strip, the try-again strip, the Welcome back card and the town.
// Saved in localStorage "nt-closet" as {owned:{id:1}, wear:{mack:id, pooch:id}}. The dialog lives in closet-ui.js.
import {closetLive, normalizeWallet, readWallet, spend, writeWallet} from "./treats.js";
export {CLOSET_LIVE, closetLive} from "./treats.js";

export const CLOSET_KEY = "nt-closet";

// Each piece is one transparent 600x360 picture, /images/closet/<id>.webp (spec: design/art/closet-art-spec.md).
export const ITEMS = [
  {id: "bandana-cherry", name: "Cherry bandana", price: 60},
  {id: "bandana-ocean", name: "Ocean bandana", price: 60},
  {id: "bowtie-scarlet", name: "Scarlet bow tie", price: 80},
  {id: "bandana-sunflower", name: "Sunflower plaid", price: 90},
  {id: "bowtie-polka", name: "Polka-dot bow tie", price: 110},
  {id: "bandana-starry", name: "Starry night bandana", price: 140},
  {id: "scarf-cozy", name: "Cozy striped scarf", price: 160},
  {id: "medal-star", name: "Gold star medal", price: 250},
  {id: "bib-checkers", name: "Snack-time bib", price: 70},
  {id: "bowtie-peppermint", name: "Peppermint bow tie", price: 90},
  {id: "tie-depot", name: "Depot boss tie", price: 120},
  {id: "bandana-rainbow", name: "Rainbow bandana", price: 130},
  {id: "lei-flowers", name: "Flower lei", price: 150},
  {id: "ruff-clown", name: "Party ruff", price: 180},
  {id: "pendant-biscuit", name: "Golden biscuit pendant", price: 400},
  // Holiday pieces: free to claim during their month (1 = January), kept forever, and the price shown at other times.
  {id: "scarf-newyear", name: "New Year party scarf", price: 120, month: 1},
  {id: "bowtie-hearts", name: "Sweetheart bow tie", price: 100, month: 2},
  {id: "bandana-shamrock", name: "Lucky clover bandana", price: 100, month: 3},
  {id: "collar-blossom", name: "Spring blossom collar", price: 110, month: 4},
  {id: "bandana-fireworks", name: "Fireworks bandana", price: 110, month: 7},
  {id: "collar-pumpkin", name: "Pumpkin patch collar", price: 120, month: 10},
  {id: "scarf-harvest", name: "Harvest scarf", price: 120, month: 11},
  {id: "collar-jingle", name: "Jingle bell collar", price: 130, month: 12},
  // Prize pieces: never sold. prize is the home story chapter that gives them (public/road.js), pup who wears each one first.
  {id: "collar-marshal", name: "Blue marshal collar", price: 0, prize: 7, pup: "mack"},
  {id: "collar-marshal-ruby", name: "Ruby marshal collar", price: 0, prize: 7, pup: "pooch"}
];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// A holiday piece is free while its month is on (the player's own clock); everything else costs its price.
export const freeNow = (item, date = new Date()) => !!item?.month && item.month === date.getMonth() + 1;
export const priceOf = (item, date = new Date()) => freeNow(item, date) ? 0 : item.price;
// The pieces in closet order, with this month's free holiday piece moved to the front so players see it first.
export const shelf = (date = new Date()) => [...ITEMS.filter(i => freeNow(i, date)), ...ITEMS.filter(i => !freeNow(i, date))];
export const PUPS = {mack: "Mack", pooch: "Pooch"};
const BY_ID = Object.fromEntries(ITEMS.map(item => [item.id, item]));
export const itemSrc = id => "/images/closet/" + id + ".webp";

// Where a piece sits on each pose: neck centre x, y, neck width and tilt in degrees, in the pose picture's own pixels
// (800x800 painted poses unless a box width and height follow: the 240x240 guide poses, the 480x599 peeking SVG pups).
// Every piece is drawn with its neck line across y=90 from x=60 to x=540 (480 px), so it scales to the width.
export const ANCHORS = {
  "mack-cheer": [330, 265, 150, -12], "mack-oops": [300, 335, 180, 4], "mack-wave": [300, 315, 165, -6],
  "pooch-cheer": [290, 250, 140, -6], "pooch-oops": [350, 300, 160, 0], "pooch-wave": [330, 300, 145, 3],
  "mack-explain": [125, 142, 90, 0, 240, 240], "pooch-explain": [125, 136, 85, -3, 240, 240],
  "mack-peek": [239, 390, 210, 0, 480, 512], "pooch-peek": [212, 400, 190, 4, 480, 571]
};

// A clean closet, or a stored one repaired: unknown pieces dropped, and a pup only wears a piece that is owned.
export function normalizeCloset(value) {const v=value&&typeof value==="object"?value:{};const owned=Object.fromEntries(Object.keys(v.owned&&typeof v.owned==="object"?v.owned:{}).filter(id=>BY_ID[id]&&v.owned[id]===1).map(id=>[id,1]));const wear={};for(const pup of Object.keys(PUPS)){const id=v.wear?.[pup];wear[pup]=typeof id==="string"&&owned[id]?id:"";}return {v:1,owned,wear};}

// Buying a piece: takes its price from the wallet, adds it to the closet and puts it on `pup`. Pure.
// Returns ok false with reason "owned", "unknown" or "short" (and the biscuits still needed) when it can't.
// A holiday piece in its month costs nothing (free:true in the result).
export function buy(closet, wallet, id, pup, date = new Date()) {const c=normalizeCloset(closet),item=BY_ID[id];if(!item)return {ok:false,reason:"unknown",closet:c,wallet};if(c.owned[id])return {ok:false,reason:"owned",closet:c,wallet};if(item.prize)return {ok:false,reason:"prize",closet:c,wallet};const cost=priceOf(item,date);const r=cost?spend(wallet,cost):{ok:true,wallet:normalizeWallet(wallet)};if(!r.ok)return {ok:false,reason:"short",need:cost-(r.wallet.total-r.wallet.spent),closet:c,wallet:r.wallet};c.owned[id]=1;if(PUPS[pup])c.wear[pup]=id;return {ok:true,free:!cost,closet:c,wallet:r.wallet};}

// Puts an owned piece on a pup, or takes it off when `id` is empty or already worn. Pure.
// A piece given as a prize (Starlight's Sky Atlas): owned for free, worn by nobody until chosen. Pure.
export function gift(closet, id) {const c=normalizeCloset(closet);if(BY_ID[id])c.owned[id]=1;return c;}
export function wear(closet, pup, id) {const c=normalizeCloset(closet);if(!PUPS[pup])return c;c.wear[pup]=!id||c.wear[pup]===id||!c.owned[id]?"":id;return c;}

const store = typeof localStorage === "undefined" ? null : localStorage;
const get = key => { try { return store?.getItem(key) ?? null; } catch { return null; } };
export function readCloset() { try { return normalizeCloset(JSON.parse(get(CLOSET_KEY) || "null")); } catch { return normalizeCloset(null); } }
// Saves the closet and tells the page, so every pose on screen changes clothes at once.
export function saveCloset(c) { try { store.setItem(CLOSET_KEY, JSON.stringify(c)); } catch {} window.dispatchEvent(new CustomEvent("nt:closet", {detail: c})); }
// Buys from the saved closet and wallet, saving both. Returns the same result as buy().
export function buyNow(id, pup) { const r = buy(readCloset(), readWallet(), id, pup); if (r.ok) { writeWallet(r.wallet); saveCloset(r.closet); } return r; }
// What a pup has on right now (an ITEMS entry), or null.
// Gives a prize piece and saves the closet.
// Gives the pieces a finished home story chapter earns, each put on its pup the moment it arrives. Returns how many were new.
export function givePrizes(chapters) { let c = readCloset(), n = 0; for (const i of ITEMS) if (i.prize && chapters.includes(i.prize) && !c.owned[i.id]) { c = gift(c, i.id); c.wear[i.pup] = i.id; n++; } if (n) saveCloset(c); return n; }
export function giftNow(id) { const c = gift(readCloset(), id); saveCloset(c); return c; }
export function wornBy(pup) { if (!closetLive()) return null; return BY_ID[readCloset().wear[pup]] || null; }

// Where the piece goes over a pose, in percent of the pose's square box, plus its tilt.
export function placement(pose) {
  const a = ANCHORS[pose]; if (!a) return null;
  const [cx, cy, neck, tilt, bw = 800, bh = 800] = a, k = neck / 480, w = 600 * k, h = 360 * k, X = 100 / bw, Y = 100 / bh;
  return {left: (cx - 300 * k) * X, top: (cy - 90 * k) * Y, width: w * X, height: h * Y, originX: 300 / 6, originY: 90 / 3.6, tilt};
}

// Dresses a painted pose <img> (src /images/companions/<pup>-<pose>.webp) in what that pup wears. The image moves
// into a wrapper that takes over its classes, so the pose's own size and animation carry the piece along.
// Calling it again (say after the closet changes) swaps or removes the piece.
export function dressUp(img) {
  const m = /\/(mack|pooch)(?:-(cheer|oops|wave|explain)\.webp|(?:-still)?\.svg)/.exec(img?.getAttribute("src") || "");
  if (!m) return;
  const pose = m[1] + "-" + (m[2] || "peek"), item = wornBy(m[1]), p = placement(pose);
  let wrap = img.parentElement?.classList.contains("nt-dress") ? img.parentElement : null;
  if (!item) { if (wrap) { wrap.querySelector(".nt-dress-piece")?.remove(); if (img.dataset.alt) img.alt = img.dataset.alt; } return; }
  if (!wrap) {
    // A picture not on screen yet (a closed dialog, a hidden panel) has no size to keep: dress it once it shows.
    if (!img.offsetWidth) { if (!img.ntWait && typeof ResizeObserver === "function") { img.ntWait = new ResizeObserver(() => { if (!img.offsetWidth) return; img.ntWait.disconnect(); img.ntWait = null; dressUp(img); }); img.ntWait.observe(img); } return; }
    // Pictures sized by a page rule like ".card img" lose it inside the wrap, so the wrap keeps the size, bob and shadow the picture had.
    const box = {width: img.offsetWidth, height: img.offsetHeight}, cs = getComputedStyle(img), anim = cs.animationName !== "none" ? cs.animation : "", shade = cs.filter !== "none" ? cs.filter : "";
    const pos = cs.position, placed = /absolute|fixed/.test(pos), at = placed ? {top: cs.top, right: cs.right, bottom: cs.bottom, left: cs.left} : null;
    wrap = document.createElement("span"); wrap.className = "nt-dress " + img.className; img.className = ""; img.before(wrap); wrap.append(img);
    Object.assign(wrap.style, {display: "inline-block", lineHeight: "0"});
    Object.assign(img.style, {width: "100%", height: "100%", objectFit: "contain", display: "block", position: "static", animation: "none", filter: "none"});
    const ws = getComputedStyle(wrap);
    if (ws.position === "static") Object.assign(wrap.style, placed ? {position: pos, ...at} : {position: "relative"});
    const now = {width: wrap.offsetWidth, height: wrap.offsetHeight};
    if (box.width && (Math.abs(now.width - box.width) > 1 || Math.abs(now.height - box.height) > 1)) Object.assign(wrap.style, {width: box.width + "px", height: box.height + "px", flex: "none"});
    if (anim && ws.animationName === "none") wrap.style.animation = anim;
    if (shade && ws.filter === "none") wrap.style.filter = shade;
  }
  let piece = wrap.querySelector(".nt-dress-piece");
  if (!piece) { piece = document.createElement("img"); piece.className = "nt-dress-piece"; piece.alt = ""; piece.decoding = "async"; wrap.append(piece); }
  piece.src = itemSrc(item.id);
  const f = fitBox(img, pose);
  Object.assign(piece.style, {position: "absolute", left: f.x + p.left * f.sx + "%", top: f.y + p.top * f.sy + "%", width: p.width * f.sx + "%", height: p.height * f.sy + "%", transformOrigin: p.originX + "% " + p.originY + "%", transform: "rotate(" + p.tilt + "deg)", pointerEvents: "none"});
  const who = PUPS[m[1]];
  if (img.alt) { img.dataset.alt ||= img.alt; img.alt = img.dataset.alt.replace(new RegExp("^" + who), who + " in the " + item.name.toLowerCase()); }
}

// Where the pose really sits inside its box (object-fit: contain leaves bands when the box is a different shape), in percent.
function fitBox(img, pose) {const a=ANCHORS[pose],bw=a[4]||800,bh=a[5]||800,W=img.clientWidth,H=img.clientHeight;if(!W||!H)return {x:0,y:0,sx:1,sy:1};const s=Math.min(W/bw,H/bh),w=bw*s/W,h=bh*s/H;return {x:(1-w)*50,y:(1-h)*50,sx:w,sy:h};}
export function drawWorn(c, pose, x, y, size, pieceImg) {
  const p = placement(pose); if (!p || !pieceImg?.complete || !pieceImg.naturalWidth) return;
  const s = size / 100, ox = x + (p.left + p.width * p.originX / 100) * s, oy = y + (p.top + p.height * p.originY / 100) * s;
  c.save(); c.translate(ox, oy); c.rotate(p.tilt * Math.PI / 180); c.drawImage(pieceImg, -p.width * p.originX / 100 * s, -p.height * p.originY / 100 * s, p.width * s, p.height * s); c.restore();
}
