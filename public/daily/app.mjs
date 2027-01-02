import {DAYS, TIERS, dayKey, dayTier, offsetDay} from "./puzzles.mjs";
import {AVATARS, CLOUD_ID, SAVE_KEY, dayTotals, fullPack, gamesOn, packStreak, readProgress, streak} from "./progress.mjs";
import {dayState, records} from "./scores.mjs";
import {liveStreak} from "./today.mjs";

const pack = document.querySelector("#daily-pack");
const avatarDialog = pack.querySelector("#daily-avatar-dialog");
const avatarButton = pack.querySelector("#daily-avatar");
const scores = pack.querySelector(".dp-scores");
const scoreLine = pack.querySelector("#daily-score-line");
const motionPicker = pack.querySelector("#daily-motion");
const completion = pack.querySelector("#daily-completion");
const completionStreak = pack.querySelector("#daily-completion-streak");
const starScene = completion.querySelector(".dp-star-scene");
const shareButton = pack.querySelector("#daily-share");
const MEDAL_EMOJI = {Gold: "🥇", Silver: "🥈", Bronze: "🥉"};
const MOTION_KEY = "nt-daily-motion-v1";
const CELEBRATION_KEY = "nt-daily-star-date";
const SETTINGS_KEY = "portfolio.settings.v1";
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const eastern = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric"
});
let calendarDate = dayKey();
let celebratedDate;

function local(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savedObject(key) {
  try { return JSON.parse(local(key)); } catch { return null; }
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function wantsReducedMotion() {
  const preference = motionPicker.value === "system" ? savedObject(SETTINGS_KEY)?.accessibility?.motion : motionPicker.value;
  // Full motion unless the player chose Reduced, here or in a game's menu (the device's setting is not read).
  return preference === "reduce";
}

function applyMotion() {
  const reduce = wantsReducedMotion();
  pack.dataset.motion = reduce ? "reduce" : "full";
  if (reduce) {
    completion.removeAttribute("data-celebrate");
    for (const animation of pack.getAnimations({subtree: true})) animation.cancel();
  }
}

function avatarMarkup(avatar) {
  // Paintings first; a face with an emoji falls back to it if the picture can't load.
  const face = avatar.image ? `<img src="${avatar.image}" alt="" width="40" height="40"${avatar.icon ? ` onerror="this.replaceWith(${JSON.stringify(avatar.icon).replace(/"/g, "&quot;")})"` : ""}>` : avatar.icon;
  return `<span class="dp-avatar" aria-hidden="true">${face}</span>`;
}

// Milliseconds until the next midnight Eastern, when a new pack starts.
function untilNextPack(now = new Date()) {
  const parts = Object.fromEntries(eastern.formatToParts(now).map(({type, value}) => [type, Number(value)]));
  const elapsed = ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1000 + now.getMilliseconds();
  return 864e5 - elapsed;
}

function renderCountdown() {
  const minutes = Math.ceil(untilNextPack() / 60000);
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  const wait = minutes <= 1 ? "under a minute" : hours ? `${hours} h ${rest} min` : `${rest} min`;
  pack.querySelector("#daily-next").textContent = `New puzzles in ${wait}`;
}

function renderStatus(progress) {
  const date = calendarDate, tier = dayTier(date), games = gamesOn(date), totals = dayTotals(progress.days[date]);
  const label = new Intl.DateTimeFormat("en-US", {timeZone: "UTC", month: "long", day: "numeric"})
    .format(new Date(date + "T12:00:00Z"));
  pack.querySelector("#daily-tagline").textContent = `${NUMBERS[games.length] ?? games.length} fresh puzzles every day.`;
  pack.querySelector("#daily-completion-title").textContent = `All ${games.length} puzzles solved`;
  pack.querySelector("#daily-date").textContent = `${DAYS[tier]}, ${label} · ${TIERS[tier]}`;
  // The week, told as it went: solved, partly solved or missed. Today and the days ahead have nothing to report yet.
  pack.querySelector("#daily-week").innerHTML = DAYS.map((day, index) => {
    const state = index < tier ? dayState(progress, offsetDay(date, index - tier)) : index === tier ? "today" : "";
    const said = {solved: "solved", part: "partly solved", missed: "missed", today: "today"}[state] ?? (index < tier ? "before you joined" : "coming up");
    return `<li class="${state && "is-" + state}"><span aria-hidden="true">${state === "solved" ? "✓" : day[0]}</span><span class="dp-sr">${day}: ${said}</span></li>`;
  }).join("");
  shareButton.hidden = !Object.keys(progress.days[date] || {}).length;
  pack.querySelector("#daily-summary").textContent = `${totals.won}/${games.length} solved · ${totals.score.toLocaleString("en-US")} points · ${plural(totals.biscuits, "biscuit")}`;

  // The streak, and what keeps it: any one puzzle. The full-pack card says it instead once all are solved.
  const {days, safe} = liveStreak(progress, date), packNote = pack.querySelector("#daily-pack-streak");
  packNote.hidden = !days || fullPack(progress, date);
  packNote.textContent = !days ? "" : safe ? `${days}-day streak, safe for today. Solve all ${games.length} for the full pack!` : `${days}-day streak · solve any puzzle today to keep it (one rest day a week is free)`;

  avatarButton.innerHTML = avatarMarkup(AVATARS.find(avatar => avatar.id === progress.avatar)) + `<span class="dp-avatar-long">Choose avatar</span><span class="dp-avatar-short" aria-hidden="true">Avatar</span>`;
  const next = games.find(game => !progress.days[date]?.[game.id]?.won);
  renderGo(next, progress.days[date]?.[next?.id]);
  pack.querySelector("#daily-games").innerHTML = games.map((game, index) => {
    const result = progress.days[date]?.[game.id], count = streak(progress, date, game.id);
    const state = result?.won ? "is-won" : game === next ? "is-next" : "";
    const detail = result?.won ? `${result.score} points` : result ? "Retry available" : game.detail;
    const badge = result?.won ? `<span class="dp-medal is-${result.medal.toLowerCase()}"><span aria-hidden="true">✓ </span>${result.medal}</span>` :
      game === next ? `<span class="dp-up-next">Up next</span>` : "";
    return `<a class="dp-game ${state}" style="--i:${index}" data-game="${game.id}" href="/${game.route || game.id}/?pack=${date}">
      <span class="dp-house" aria-hidden="true"><img src="/images/town/thumb/${game.id}-${result?.won ? "on" : "off"}.webp" alt="" width="200" height="300" decoding="async"></span><span class="dp-game-info">
        <strong>${game.name}</strong><span class="dp-game-detail">${detail}</span>
        ${count ? `<span class="dp-streak">${count}-day streak</span>` : ""}
      </span>${badge}</a>`;
  }).join("");
}

// The big green button at the bottom, like the home screen's: it opens the next unsolved puzzle, and hides once all are solved.
function renderGo(next, tried) {
  const bar = pack.querySelector("#daily-go-bar");
  bar.hidden = !next;
  if (!next) return;
  pack.querySelector("#daily-go").href = `/${next.route || next.id}/?pack=${calendarDate}`;
  pack.querySelector("#daily-go-text").textContent = `${tried ? "Try again:" : "Play"} ${next.name}`;
}

function renderAvatarChoices() {
  const chosen = readProgress(local(SAVE_KEY)).avatar;
  avatarDialog.querySelector(".dp-avatar-choices").innerHTML = AVATARS.map(avatar =>
    `<button type="button" class="dp-button dp-avatar-option" data-avatar="${avatar.id}" aria-pressed="${avatar.id === chosen}">
      ${avatarMarkup(avatar)}<span>${avatar.name}</span></button>`).join("");
}

function renderCompletion(progress) {
  const full = fullPack(progress, calendarDate), days = packStreak(progress, calendarDate);
  completion.hidden = !full;
  if (!full) {
    completion.removeAttribute("data-celebrate");
    completionStreak.textContent = "";
    return;
  }
  const caption = `${plural(days, "day")} in a row!`;
  if (completionStreak.textContent !== caption) completionStreak.textContent = caption;
}

function celebrateCompletion() {
  if (celebratedDate === calendarDate) return;
  celebratedDate = calendarDate;
  try {
    if (sessionStorage.getItem(CELEBRATION_KEY) === calendarDate) return;
    sessionStorage.setItem(CELEBRATION_KEY, calendarDate);
  } catch {}
  if (!wantsReducedMotion()) completion.setAttribute("data-celebrate", "");
}

// The player's own scores: today against their best day, this week against last week, and the medals won so far.
function renderScores(progress) {
  const {today, best, week, lastWeek, medals} = records(progress, calendarDate), points = n => n.toLocaleString("en-US");
  const on = best.date && new Intl.DateTimeFormat("en-US", {timeZone: "UTC", month: "short", day: "numeric"}).format(new Date(best.date + "T12:00:00Z"));
  scoreLine.textContent = !today ? "Solve a puzzle to start today’s score." : !best.score ? "Your first day of scores. Off to a good start!" :
    today > best.score ? "Your best day yet!" : today === best.score ? "Level with your best day!" : `${points(best.score - today)} more points beats your best day.`;
  const rows = [["Today", points(today)], [`Best day${on ? ` · ${on}` : ""}`, best.score ? points(best.score) : "–"], ["This week", points(week)], ["Last week", points(lastWeek)]];
  pack.querySelector("#daily-scores").innerHTML = rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("");
  pack.querySelector("#daily-medals").innerHTML = Object.entries(medals).map(([name, count]) => `<li><span class="dp-coin is-${name.toLowerCase()}" aria-hidden="true"></span>${count} <span>${name}</span></li>`).join("");
}

function showResult(latest) {
  const result = pack.querySelector("#daily-result");
  const game = gamesOn(calendarDate).find(game => game.id === latest.game);
  if (!game) return;
  const won = latest.result.won;
  const pet = AVATARS.find(avatar => avatar.id === (won ? "pooch" : "mack"));
  result.className = `dp-result is-${won ? "win" : "loss"}`;
  result.innerHTML = `<div class="dp-result-mascot">${avatarMarkup(pet)}</div><div class="dp-result-copy">
    <h4>${game.name} · ${won ? latest.result.medal + " finish!" : "Try again any time today"}</h4>
    <p>${won ? `+${latest.result.score} points · +${latest.result.biscuits ?? 0} biscuits` : "The pets are cheering for you."}</p>
    <p class="dp-result-score">${scoreLine.textContent}</p></div>`;
}

// Today's result as a short emoji grid (one square per pack game, in pack order) that players can paste anywhere.
function resultText(progress, date = calendarDate) {
  const games = gamesOn(date), day = progress.days[date] || {}, totals = dayTotals(day), tier = dayTier(date);
  const label = new Intl.DateTimeFormat("en-US", {timeZone: "UTC", weekday: "short", month: "short", day: "numeric"}).format(new Date(date + "T12:00:00Z"));
  const grid = games.map(game => { const r = day[game.id]; return r?.won ? MEDAL_EMOJI[r.medal] || "✅" : r ? "🟨" : "⬜"; }).join("");
  const days = packStreak(progress, date);
  return [`Daily Puzzle Pack · ${label} · ${TIERS[tier]}`, `${grid} ${totals.won}/${games.length}`, days > 1 ? `🔥 ${days} days in a row` : "", "Can you match it? 🐾"].filter(Boolean).join("\n");
}

// Opens the share sheet with today's grid, or copies it with the link where sharing isn't available.
async function shareResult() {
  const progress = readProgress(local(SAVE_KEY)), text = resultText(progress);
  const url = new URL("/daily/", location.origin);
  url.search = "utm_source=share&utm_medium=player&utm_campaign=daily";
  window.ntTrack?.("share_click", {kind: "daily"});
  const track = how => window.ntTrack?.("daily_pack", {kind: "share", how, level: dayTier(calendarDate) + 1, streak: packStreak(progress, calendarDate)});
  if (typeof navigator.share === "function") {
    try { await navigator.share({text, url: url.toString()}); track("native"); return; } catch (error) { if (error?.name === "AbortError") return; }
  }
  try {
    await navigator.clipboard.writeText(text + "\n" + url);
    track("copy");
    const status = pack.querySelector("#daily-share-status");
    status.textContent = "Copied! Paste it to a friend.";
    setTimeout(() => { status.textContent = ""; }, 3000);
  } catch {}
}

// daily_pack open: once per tab per pack day, so coming back from each game doesn't count again.
// streak is the streak as it stands: through today once a puzzle is solved, else through yesterday.
function trackOpen() {
  const key = "nt-daily-opened";
  try {
    if (sessionStorage.getItem(key) === calendarDate) return;
    sessionStorage.setItem(key, calendarDate);
  } catch {}
  const progress = readProgress(local(SAVE_KEY));
  const streak = liveStreak(progress, calendarDate).days;
  // how says which home button opened the pack: "home" (the Daily Pack card that leads home on return visits) or "hud"
  // (the Daily button in the top corner), or "reminder" (the daily reminder's notification). Left out for any other way in.
  const from = new URLSearchParams(location.search).get("from"), how = ["home", "hud", "reminder"].includes(from) ? from : undefined;
  window.ntTrack?.("daily_pack", {kind: "open", how, level: dayTier(calendarDate) + 1, streak});
}

// The month's stamp page (stamps.mjs), fetched after the puzzles are on screen.
function renderMonth() {
  import("./stamps.mjs").then(({showStamps}) => showStamps(pack.querySelector("#daily-month"), calendarDate, {
    load: () => readProgress(local(SAVE_KEY)),
    save: progress => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch {} }
  })).catch(() => {});
}

// The optional daily reminder (reminder.mjs): its switch, and word that today needs no reminder once a puzzle is solved.
function noteSolved(progress = readProgress(local(SAVE_KEY))) {
  if (local("nt-reminder") && dayTotals(progress.days[calendarDate]).won) import("./remind-note.mjs").then(({notePlayed}) => notePlayed(calendarDate)).catch(() => {});
}
function renderReminder() {
  const card = pack.querySelector("#daily-remind");
  card.addEventListener("reminder:on", () => noteSolved());
  import("./reminder.mjs").then(({showReminder}) => showReminder(card, how => window.ntTrack?.("daily_pack", {kind: "reminder", how}))).catch(() => {});
}

function render({consumeResult = false} = {}) {
  const progress = readProgress(local(SAVE_KEY));
  calendarDate = dayKey();
  renderStatus(progress);
  renderCountdown();
  renderCompletion(progress);
  if (avatarDialog.open) renderAvatarChoices();
  renderScores(progress);
  renderMonth();
  noteSolved(progress);
  let latest;
  if (consumeResult) {
    try {
      latest = JSON.parse(sessionStorage.getItem("nt-daily-result"));
      sessionStorage.removeItem("nt-daily-result");
    } catch {}
  }
  if (latest?.date !== calendarDate) return;
  if (scores.getBoundingClientRect().top > innerHeight * .6) (completion.hidden ? scores : completion).scrollIntoView({block: "start", behavior: "instant"});
  showResult(latest);
}

// Once a minute (and on midnight Eastern exactly), refresh the countdown and start a new day's pack.
let clock;
function tick() {
  clearTimeout(clock);
  if (calendarDate !== dayKey()) {
    pack.querySelector("#daily-result").replaceChildren();
    render();
  } else {
    renderCountdown();
  }
  const toMinute = 60000 - Date.now() % 60000;
  clock = setTimeout(tick, Math.min(toMinute, untilNextPack() + 250));
}

const starVisibility = .65;
new IntersectionObserver(entries => {
  if (!completion.hidden && entries.some(entry => entry.intersectionRatio >= starVisibility)) {
    celebrateCompletion();
  }
}, {threshold: starVisibility}).observe(starScene);
completion.addEventListener("animationend", event => {
  if (event.animationName === "dp-star-spin") completion.removeAttribute("data-celebrate");
});
shareButton.addEventListener("click", shareResult);
avatarButton.addEventListener("click", () => {
  renderAvatarChoices();
  avatarDialog.showModal();
});
avatarDialog.addEventListener("click", async event => {
  const option = event.target.closest("[data-avatar]");
  if (!option) return;
  const save = () => {
    const progress = readProgress(local(SAVE_KEY));
    progress.avatar = option.dataset.avatar;
    progress.avatarUpdatedAt = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch {}
  };
  if (navigator.locks) await navigator.locks.request(SAVE_KEY, save);
  else save();
  avatarDialog.close();
  render();
  avatarButton.focus();
});
motionPicker.value = local(MOTION_KEY) || "system";
if (!motionPicker.value) motionPicker.value = "system";
motionPicker.addEventListener("change", () => {
  try { localStorage.setItem(MOTION_KEY, motionPicker.value); } catch {}
  applyMotion();
});
// Colour mode is color-mode.js's job (loaded in the head); it follows other tabs and the device.
window.addEventListener("storage", event => {
  if (event.key === SAVE_KEY) render();
  if (event.key === MOTION_KEY) motionPicker.value = event.newValue || "system";
  if (event.key === MOTION_KEY || event.key === SETTINGS_KEY) applyMotion();
});
window.addEventListener("daily:cloud-restore", () => render());
window.addEventListener("pageshow", event => { if (event.persisted) render({consumeResult: true}); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
applyMotion();
render({consumeResult: true});
tick();
trackOpen();
renderReminder();
import("/cloud-save.js?v=portfolio-cloud-v1").then(({startCloudSync}) => startCloudSync(CLOUD_ID)).catch(() => {});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js", {scope: "/"}).catch(() => {}));
}
