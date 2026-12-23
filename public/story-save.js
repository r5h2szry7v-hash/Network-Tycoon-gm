// The home story in the player's account (Dec 2026): the road (nt-road), the biscuit wallet (nt-treats) and the closet (nt-closet) saved
// together as one cloud save, "homeStory". Unlike a game's save, two devices never compete: their progress is merged, so nobody is
// asked which copy to keep and nothing won is lost. public/cloud-save.js does the talking to Firestore; everything here is pure.
// Biscuits are added up per device: each device writes only what it earned and spent itself (by), and shows the sum of them all. What it
// already took in from the others is remembered in LINK_KEY, so merging again, or twice after a dropped connection, changes nothing.
import {CHAPTERS, ROAD_KEY, readRoad} from "./road.js";
import {TREATS_KEY, normalizeWallet} from "./treats.js";
import {CLOSET_KEY, SLOTS, normalizeCloset} from "./closet.js";

export const STORY_ID = "homeStory", STORY_KEYS = [ROAD_KEY, TREATS_KEY, CLOSET_KEY], LINK_KEY = "nt-story-link";

const parse = text => { try { return JSON.parse(text || "null"); } catch { return null; } };
const whole = n => Math.max(0, Math.floor(Number(n) || 0));
const road = text => readRoad({getItem: () => text ?? null});
// This device's own note: its id, the biscuits taken in from other devices, and the outfit at the last merge.
export function readLink(text, make = () => "d" + Math.random().toString(36).slice(2, 12)) {
  const l = parse(text) || {}; return {device: /^d[a-z0-9]{4,16}$/.test(l.device) ? l.device : make(), total: whole(l.total), spent: whole(l.spent), wear: l.wear && typeof l.wear === "object" ? l.wear : null};
}
// The further of two spots on the trail ("<chapter>-<stop>").
const further = (a, b) => { const at = s => { const [n, p] = String(s || "0-0").split("-").map(Number); return n * 100 + p; }; return at(a) >= at(b) ? a : b; };
// Two roads as one: every stop paid or scene seen on either, the higher count of each feat, the newer favor day.
export function mergeRoad(a, b) {
  const feats = {...a.feats}; for (const [k, n] of Object.entries(b.feats)) feats[k] = Math.max(feats[k] || 0, n);
  let favor = a.favor || b.favor; if (a.favor && b.favor) { const x = a.favor, y = b.favor, [late, more] = [x.day >= y.day ? x : y, x.done >= y.done ? x : y]; favor = {day: late.day, count: x.day === y.day ? Math.max(x.count, y.count) : late.count, done: more.done, owed: x.done === y.done ? Math.min(x.owed, y.owed) : more.owed}; }
  return {v: 2, paid: {...a.paid, ...b.paid}, at: further(a.at, b.at), feats, seen: {...a.seen, ...b.seen}, ...(favor ? {favor} : {})};
}
// An account copy made safe to use, whatever was stored.
function readAccount(text) {
  const s = parse(text) || {}, by = {}; for (const [id, x] of Object.entries(s.by && typeof s.by === "object" ? s.by : {})) if (/^d[a-z0-9]{4,16}$/.test(id)) by[id] = [whole(x?.[0]), whole(x?.[1])];
  return {road: road(JSON.stringify(s.road || null)), wallet: normalizeWallet(s.wallet), closet: normalizeCloset(s.closet), worn: !!s.closet, by};
}
// Merges this device ({[key]: text}) with the account's copy (text). keep = false starts from the account alone (this device belonged to
// somebody else). Returns the account's new text, what this device should now hold, and its link note.
export function mergeStory(device, account, link, keep = true) {
  const acc = readAccount(account), mine = normalizeWallet(parse(keep ? device[TREATS_KEY] : null)), was = acc.by[link.device] || [0, 0];
  const own = keep ? [Math.max(was[0], mine.total - link.total), Math.max(was[1], mine.spent - link.spent)] : was;
  const by = {...acc.by}; if (own[0] || own[1]) by[link.device] = own; const sum = i => Object.values(by).reduce((n, x) => n + x[i], 0), total = sum(0), spent = Math.min(total, sum(1));
  const a = mine.day, b = acc.wallet.day, day = a.date === b.date ? {date: a.date, repeat: Math.max(a.repeat, b.repeat), gift: Math.max(a.gift, b.gift), ...(a.night || b.night ? {night: 1} : {})} : a.date > b.date ? a : b;
  const wallet = {v: 1, total, spent, cleared: {...acc.wallet.cleared, ...mine.cleared}, day, imported: {...acc.wallet.imported, ...mine.imported}};
  // The outfit: this device's when it changed since the last merge, or when the account has none; otherwise the account's.
  const dressed = keep ? parse(device[CLOSET_KEY]) : null, c = normalizeCloset(dressed), changed = p => dressed && link.wear && (c.wear[p] || "") !== (link.wear[p] || "");
  const wear = Object.fromEntries(SLOTS.map(p => [p, !acc.worn || changed(p) ? c.wear[p] : acc.closet.wear[p]])), closet = normalizeCloset({owned: {...acc.closet.owned, ...c.owned}, wear});
  const way = mergeRoad(road(keep ? device[ROAD_KEY] : null), acc.road), order = o => Object.fromEntries(Object.entries(o).sort(([x], [y]) => x < y ? -1 : 1));
  way.paid = order(way.paid); way.feats = order(way.feats); way.seen = order(way.seen); wallet.cleared = order(wallet.cleared); wallet.imported = order(wallet.imported); closet.owned = order(closet.owned); // one order everywhere, so equal progress is equal text
  return {account: JSON.stringify({v: 1, road: way, wallet, closet, by: order(by)}), local: {[ROAD_KEY]: JSON.stringify(way), [TREATS_KEY]: JSON.stringify(wallet), [CLOSET_KEY]: JSON.stringify(closet)}, link: JSON.stringify({device: link.device, total: total - (by[link.device]?.[0] || 0), spent: Math.max(0, spent - (by[link.device]?.[1] || 0)), wear: closet.wear})};
}
// Whether there is anything worth saving yet: a biscuit, a stop or an outfit.
export const hasStory = device => normalizeWallet(parse(device[TREATS_KEY])).total > 0 || Object.keys(road(device[ROAD_KEY]).paid).length > 0 || Object.keys(normalizeCloset(parse(device[CLOSET_KEY])).owned).length > 0;
// Whether two roads show the same map (the page only needs a fresh start when they don't).
export const sameMap = (a, b) => { const k = t => { const r = road(t); return CHAPTERS.map(c => (r.paid[c.n] ? "x" : c.stops.map(s => (r.paid[c.n + "-" + s.game] ? 1 : 0) + ":" + (r.feats[c.n + "-" + s.game] || 0) + (s.steep ? "+" + (r.feats[c.n + "-" + s.game + "-s"] || 0) : "")).join())).join("|") + (r.favor ? r.favor.day + r.favor.count + "/" + r.favor.done : ""); }; return k(a) === k(b); };
// The biscuits to show for a wallet's text.
export const storyBalance = text => { const w = normalizeWallet(parse(text)); return Math.max(0, w.total - w.spent); };
