// The Daily Pack's stamp page: a month of paw stamps read from the days already saved (progress.mjs). A day with any
// puzzle solved gets a stamp, a full pack a gold one. STAMP_GOAL stamps in a month give one of the closet's holiday
// pieces the player missed. Nothing new to earn or spend: it reuses the pack's days and the closet (public/closet.js).
import {SAVE_KEY, fullPack, gamesOn} from "./progress.mjs";
import {ITEMS, giftNow, itemSrc, readCloset} from "../closet.js";

export const STAMP_GOAL = 20;
const STAMPS = {paw: "/daily/art/stamp-paw.webp", full: "/daily/art/stamp-full.webp"};
const HOLIDAY = ITEMS.filter(item => item.month), pad = n => String(n).padStart(2, "0");

// One month ("YYYY-MM") as its days: each with its date and stamp, "full", "paw" or "". lead is the number of empty
// squares before the 1st in a Monday-first grid.
export function monthPage(progress, month) {
  const [year, number] = month.split("-").map(Number), length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const days = Array.from({length}, (_, i) => {
    const date = `${month}-${pad(i + 1)}`, any = gamesOn(date).some(({id}) => progress.days[date]?.[id]?.won);
    return {date, stamp: !any ? "" : fullPack(progress, date) ? "full" : "paw"};
  });
  return {month, days, lead: (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7, count: days.filter(day => day.stamp).length};
}

// The months the player can turn back to: every month with a saved day, and this one. Oldest first.
export function months(progress, today) {
  return [...new Set([...Object.keys(progress.days).map(date => date.slice(0, 7)), today.slice(0, 7)])].filter(month => month <= today.slice(0, 7)).sort();
}

// The holiday piece a filled `month` gives: the latest one missed, counting back from the month before. The month's own
// piece comes last, because it is free in the closet all month. Undefined when the player owns them all.
export function prizeFor(month, owned) {
  const now = Number(month.slice(5)), back = item => (now - item.month + 12) % 12 || 12;
  return HOLIDAY.filter(item => !owned[item.id]).sort((a, b) => back(a) - back(b))[0];
}

// Gives the piece for each filled month that hasn't had one yet, writing it in progress.gifts ({month: piece id}).
// give(id) puts a piece in the closet. Returns the pieces given now.
export function settleStamps(progress, today, owned, give) {
  const fresh = [], have = {...owned};
  for (const month of months(progress, today)) {
    if (progress.gifts?.[month] || monthPage(progress, month).count < STAMP_GOAL) continue;
    const item = prizeFor(month, have);
    if (!item) break;
    have[item.id] = 1;
    (progress.gifts ??= {})[month] = item.id;
    give(item.id);
    fresh.push({month, item});
  }
  return fresh;
}

const monthName = (month, options = {month: "long"}) => new Intl.DateTimeFormat("en-US", {timeZone: "UTC", ...options}).format(new Date(month + "-15T12:00:00Z"));

// Draws the page into `box`; the arrows turn to other months. load and save read and write the pack's progress.
let shown = "";
export async function showStamps(box, today, {load, save, turn = 0}) {
  let progress = load(), fresh = [];
  const settle = () => { progress = load(); fresh = settleStamps(progress, today, readCloset().owned, giftNow); if (fresh.length) save(progress); };
  if (navigator.locks) await navigator.locks.request(SAVE_KEY, settle); else settle();
  for (const {month} of fresh) window.ntTrack?.("goal_reached", {goal: "stamps-" + Number(month.slice(5))});
  const all = months(progress, today), at = Math.max(0, Math.min(all.length - 1, (all.includes(shown) ? all.indexOf(shown) : all.length - 1) + turn));
  shown = fresh.length ? fresh.at(-1).month : all[at];
  const page = monthPage(progress, shown), index = all.indexOf(shown), won = ITEMS.find(item => item.id === progress.gifts?.[shown]), prize = won || prizeFor(shown, readCloset().owned);
  const name = monthName(shown), left = STAMP_GOAL - page.count, full = page.days.filter(day => day.stamp === "full").length, now = shown === today.slice(0, 7);
  const line = won ? `${name} filled! The ${won.name} is in your closet.` : left <= 0 ? `${name} filled! You have every holiday piece.` :
    !now ? `${page.count} stamp${page.count === 1 ? "" : "s"} in ${name}.` : prize ? `${left} more for the ${prize.name}.` : `${left} more to fill ${name}.`;
  box.hidden = false;
  box.innerHTML = `<div class="dp-month-head"><button type="button" data-turn="-1" aria-label="Earlier month"${index ? "" : " disabled"}>‹</button><h3 id="daily-month-title">${monthName(shown, {month: "long", year: "numeric"})}</h3><button type="button" data-turn="1" aria-label="Later month"${index < all.length - 1 ? "" : " disabled"}>›</button></div>
    <div class="dp-month-grid" role="img" aria-label="${page.count} day${page.count === 1 ? "" : "s"} stamped in ${name}, ${full} of them full packs">${'<i class="is-empty"></i>'.repeat(page.lead)}${page.days.map(({date, stamp}) => `<i class="${stamp ? "is-stamped" : ""}${date === today ? " is-today" : ""}">${stamp ? `<img src="${STAMPS[stamp]}" alt="" width="40" height="40">` : Number(date.slice(8))}</i>`).join("")}</div>
    <div class="dp-month-prize">${prize && (won || now) ? `<img src="${itemSrc(prize.id)}" alt="" width="75" height="45">` : ""}<p role="status"><b>${Math.min(page.count, STAMP_GOAL)} of ${STAMP_GOAL} stamps</b>${line}</p></div>`;
  box.querySelectorAll("[data-turn]").forEach(button => button.addEventListener("click", async () => {
    await showStamps(box, today, {load, save, turn: Number(button.dataset.turn)});
    const again = box.querySelector(`[data-turn="${button.dataset.turn}"]`);
    (again.disabled ? box.querySelector("[data-turn]:enabled") : again)?.focus();
  }));
  if (fresh.length) window.NTJuice?.burst?.(box.querySelector(".dp-month-prize"), {big: true, count: 18});
}
