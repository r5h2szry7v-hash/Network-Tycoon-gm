import {DAYS, TIERS, dayKey, dayTier, offsetDay} from "./puzzles.mjs";
import {AVATARS, CLOUD_ID, SAVE_KEY, dayState, dayTotals, gamesOn, leaderboard, packStreak, readProgress, streak} from "./progress.mjs";

const pack = document.querySelector("#daily-pack");
const avatarDialog = pack.querySelector("#daily-avatar-dialog");
const avatarButton = pack.querySelector("#daily-avatar");
const leaders = pack.querySelector(".dp-leaders");
const board = pack.querySelector("#daily-leaderboard");
const leadersToggle = pack.querySelector("#daily-leaders-toggle");
const rankSummary = pack.querySelector("#daily-rank");
const motionPicker = pack.querySelector("#daily-motion");
const completion = pack.querySelector("#daily-completion");
const completionStreak = pack.querySelector("#daily-completion-streak");
const starScene = completion.querySelector(".dp-star-scene");
const shareButton = pack.querySelector("#daily-share");
const MEDAL_EMOJI = {Gold: "🥇", Silver: "🥈", Bronze: "🥉"};
const MOTION_KEY = "nt-daily-motion-v1";
const CELEBRATION_KEY = "nt-daily-star-date";
const SETTINGS_KEY = "portfolio.settings.v1";
const RANK_DURATION = 1700;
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

  // A whole-pack streak still alive from yesterday shows before today's pack is done.
  const atRisk = totals.won < games.length ? packStreak(progress, offsetDay(date, -1), {restStart: true}) : 0;
  const packNote = pack.querySelector("#daily-pack-streak");
  packNote.hidden = !atRisk;
  packNote.textContent = atRisk ? `${atRisk}-day pack streak · finish all ${games.length} today to keep it (one rest day a week is free)` : "";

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
  const days = packStreak(progress, calendarDate);
  completion.hidden = days === 0;
  if (!days) {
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

// On a phone the board shows the top three and the players either side of you, unless expanded.
function renderLeaders(entries) {
  const you = entries.find(entry => entry.id === "you").rank;
  const near = entry => entry.rank <= 3 || Math.abs(entry.rank - you) <= 1;
  board.innerHTML = entries.map(entry => `<li class="dp-rival${entry.cast ? " dp-cast" : ""}${entry.id === "you" ? " is-you" : ""}${near(entry) ? "" : " is-far"}" data-player="${entry.id}">
    <span class="dp-position">${entry.rank}</span>${avatarMarkup(entry)}<strong>${entry.name}</strong>
    <span class="dp-points">${entry.score.toLocaleString("en-US")}</span></li>`).join("");
  leadersToggle.hidden = entries.every(near);
}

function positions() {
  return Object.fromEntries([...board.children].filter(row => row.offsetParent).map(row => [row.dataset.player, row.offsetTop]));
}

function place(previous, current) {
  const change = previous - current;
  return change ? `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} to #${current}` : `Held at #${current}`;
}

function animateLeaderboard(old, entries) {
  const player = entries.find(entry => entry.id === "you");
  if (wantsReducedMotion()) {
    renderLeaders(entries);
    return;
  }
  renderLeaders(old);
  const previous = positions();
  renderLeaders(entries);
  for (const row of board.children) {
    // Rows hidden before or after (on a phone) have no place to slide from or to.
    if (!(row.dataset.player in previous) || !row.offsetParent) continue;
    const distance = previous[row.dataset.player] - row.offsetTop;
    if (!distance) continue;
    row.animate([{transform: `translateY(${distance}px)`}, {transform: "translateY(0)"}],
      {duration: RANK_DURATION, easing: row.dataset.player === player.id ? "cubic-bezier(.2,.6,.25,1)" : "ease-in-out"});
  }
  rankSummary.animate([
    {transform: "scale(.94)"}, {transform: "scale(1.06)", offset: .6}, {transform: "scale(1)"}
  ], {duration: RANK_DURATION, easing: "ease-out"});
}

function showResult(latest, rankText) {
  const result = pack.querySelector("#daily-result");
  const game = gamesOn(calendarDate).find(game => game.id === latest.game);
  if (!game) return;
  const won = latest.result.won;
  const pet = AVATARS.find(avatar => avatar.id === (won ? "pooch" : "mack"));
  result.className = `dp-result is-${won ? "win" : "loss"}`;
  result.innerHTML = `<div class="dp-result-mascot">${avatarMarkup(pet)}</div><div class="dp-result-copy">
    <h4>${game.name} · ${won ? latest.result.medal + " finish!" : "Try again any time today"}</h4>
    <p>${won ? `+${latest.result.score} points · +${latest.result.biscuits ?? 0} biscuits` : "The pets are cheering for you."}</p>
    <p class="dp-result-rank">Leaderboard · ${rankText}</p></div>`;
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
// streak is the pack streak as it stands: through today if it's solved, else through yesterday.
function trackOpen() {
  const key = "nt-daily-opened";
  try {
    if (sessionStorage.getItem(key) === calendarDate) return;
    sessionStorage.setItem(key, calendarDate);
  } catch {}
  const progress = readProgress(local(SAVE_KEY));
  const streak = packStreak(progress, calendarDate) || packStreak(progress, offsetDay(calendarDate, -1), {restStart: true});
  // how says which home button opened the pack: "home" (the Daily Pack card that leads home on return visits) or "hud"
  // (the Daily button in the top corner). Left out for any other way in.
  const from = new URLSearchParams(location.search).get("from"), how = ["home", "hud"].includes(from) ? from : undefined;
  window.ntTrack?.("daily_pack", {kind: "open", how, level: dayTier(calendarDate) + 1, streak});
}

function render({consumeResult = false} = {}) {
  const progress = readProgress(local(SAVE_KEY));
  calendarDate = dayKey();
  renderStatus(progress);
  renderCountdown();
  renderCompletion(progress);
  if (avatarDialog.open) renderAvatarChoices();
  const entries = leaderboard(progress, calendarDate), player = entries.find(entry => entry.id === "you");
  let latest;
  if (consumeResult) {
    try {
      latest = JSON.parse(sessionStorage.getItem("nt-daily-result"));
      sessionStorage.removeItem("nt-daily-result");
    } catch {}
  }
  const placed = dayTotals(progress.days[calendarDate]).won > 0;
  if (latest?.date === calendarDate) {
    const previous = latest.before.find(entry => entry.id === "you").rank;
    rankSummary.textContent = placed ? place(previous, player.rank) : "Solve a puzzle to place.";
    if (rankSummary.getBoundingClientRect().top > innerHeight * .6) {
      const destination = completion.hidden ? leaders : completion;
      destination.scrollIntoView({block: "start", behavior: "instant"});
    }
    animateLeaderboard(latest.before, entries);
    showResult(latest, rankSummary.textContent);
  } else {
    renderLeaders(entries);
    rankSummary.textContent = placed ? `You’re #${player.rank}` : "Solve a puzzle to place.";
  }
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
leadersToggle.addEventListener("click", () => {
  const expanded = leaders.classList.toggle("is-expanded");
  leadersToggle.setAttribute("aria-expanded", expanded);
  leadersToggle.textContent = expanded ? "Show fewer" : "Show the whole board";
});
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
import("/cloud-save.js?v=portfolio-cloud-v1").then(({startCloudSync}) => startCloudSync(CLOUD_ID)).catch(() => {});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js", {scope: "/"}).catch(() => {}));
}
