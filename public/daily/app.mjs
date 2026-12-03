import {DAYS, TIERS, dayKey, dayTier} from "./puzzles.mjs";
import {AVATARS, CLOUD_ID, GAMES, SAVE_KEY, dayTotals, leaderboard, packStreak, readProgress, streak} from "./progress.mjs";

const pack = document.querySelector("#daily-pack");
const avatarDialog = pack.querySelector("#daily-avatar-dialog");
const avatarButton = pack.querySelector("#daily-avatar");
const board = pack.querySelector("#daily-leaderboard");
const rankSummary = pack.querySelector("#daily-rank");
const motionPicker = pack.querySelector("#daily-motion");
const completion = pack.querySelector("#daily-completion");
const completionStreak = pack.querySelector("#daily-completion-streak");
const starScene = completion.querySelector(".dp-star-scene");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const MOTION_KEY = "nt-daily-motion-v1";
const CELEBRATION_KEY = "nt-daily-star-date";
const SETTINGS_KEY = "portfolio.settings.v1";
const THEME_KEY = "network-tycoon-player-preferences-v1";
const RANK_DURATION = 1700;
let calendarDate = dayKey();
let celebratedDate;

function local(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savedObject(key) {
  try { return JSON.parse(local(key)); } catch { return null; }
}

function wantsReducedMotion() {
  const preference = motionPicker.value === "system" ? savedObject(SETTINGS_KEY)?.accessibility?.motion : motionPicker.value;
  if (preference === "reduce" || preference === "full") return preference === "reduce";
  return reducedMotion.matches;
}

function applyMotion() {
  const reduce = wantsReducedMotion();
  pack.dataset.motion = reduce ? "reduce" : "full";
  if (reduce) {
    completion.removeAttribute("data-celebrate");
    for (const animation of pack.getAnimations({subtree: true})) animation.cancel();
  }
}

function applyTheme() {
  const dark = savedObject(THEME_KEY)?.darkMode;
  const mode = savedObject(SETTINGS_KEY)?.appearance?.colorMode;
  document.documentElement.classList.toggle("dark-mode",
    typeof dark === "boolean" ? dark : mode === "dark" ||
      (mode !== "light" && matchMedia("(prefers-color-scheme: dark)").matches));
}

function avatarMarkup(avatar) {
  const face = avatar.image ? `<img src="${avatar.image}" alt="" width="40" height="40">` : avatar.icon;
  return `<span class="dp-avatar" aria-hidden="true">${face}</span>`;
}

function renderStatus(progress) {
  const date = calendarDate, tier = dayTier(date), totals = dayTotals(progress.days[date]);
  const label = new Intl.DateTimeFormat("en-US", {timeZone: "UTC", month: "long", day: "numeric"})
    .format(new Date(date + "T12:00:00Z"));
  pack.querySelector("#daily-date").textContent = `${DAYS[tier]}, ${label} · ${TIERS[tier]}`;
  pack.querySelector("#daily-summary").textContent = `${totals.won}/5 solved · ${totals.score.toLocaleString("en-US")} points · ${totals.cookies} ${totals.cookies === 1 ? "cookie" : "cookies"}`;
  avatarButton.innerHTML = avatarMarkup(AVATARS.find(avatar => avatar.id === progress.avatar)) + "<span>Choose avatar</span>";
  pack.querySelector("#daily-games").innerHTML = GAMES.map(game => {
    const result = progress.days[date]?.[game.id], count = streak(progress, date, game.id);
    const status = result?.won ? `${result.medal} · ${result.score} points` : result ? "Retry available" : game.detail;
    return `<a class="dp-game" data-game="${game.id}" href="/${game.id}/?pack=${date}">
      <span class="dp-game-icon" aria-hidden="true">${game.icon}</span><span class="dp-game-info">
        <strong>${game.name}</strong><span class="dp-game-detail">${status}</span>
        <span class="dp-streak">${count}-day streak</span>
      </span></a>`;
  }).join("");
  avatarDialog.querySelector(".dp-avatar-choices").innerHTML = AVATARS.map(avatar =>
    `<button type="button" class="dp-button dp-avatar-option" data-avatar="${avatar.id}" aria-pressed="${avatar.id === progress.avatar}">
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
  const caption = `${days} ${days === 1 ? "day" : "days"} in a row!`;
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

function renderLeaders(entries) {
  board.innerHTML = entries.map(entry => `<li class="dp-rival${entry.cast ? " dp-cast" : ""}${entry.id === "you" ? " is-you" : ""}" data-player="${entry.id}">
    <span class="dp-position">${entry.rank}</span>${avatarMarkup(entry)}<strong>${entry.name}</strong>
    <span class="dp-points">${entry.score.toLocaleString("en-US")}</span></li>`).join("");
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
  const previous = Object.fromEntries([...board.children].map(row => [row.dataset.player, row.offsetTop]));
  renderLeaders(entries);
  for (const row of board.children) {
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
  const game = GAMES.find(game => game.id === latest.game);
  if (!game) return;
  const won = latest.result.won;
  const pet = AVATARS.find(avatar => avatar.id === (won ? "pooch" : "mack"));
  result.className = `dp-result is-${won ? "win" : "loss"}`;
  result.innerHTML = `<div class="dp-result-mascot">${avatarMarkup(pet)}</div><div class="dp-result-copy">
    <h4>${game.name} · ${won ? latest.result.medal + " finish!" : "Try again any time today"}</h4>
    <p>${won ? `+${latest.result.score} points · +${latest.result.cookies} cookies` : "The pets are cheering for you."}</p>
    <p class="dp-result-rank">Leaderboard · ${rankText}</p></div>`;
}

function render({consumeResult = false} = {}) {
  const progress = readProgress(local(SAVE_KEY));
  calendarDate = dayKey();
  renderStatus(progress);
  renderCompletion(progress);
  const entries = leaderboard(progress, calendarDate), player = entries.find(entry => entry.id === "you");
  let latest;
  if (consumeResult) {
    try {
      latest = JSON.parse(sessionStorage.getItem("nt-daily-result"));
      sessionStorage.removeItem("nt-daily-result");
    } catch {}
  }
  if (latest?.date === calendarDate) {
    const previous = latest.before.find(entry => entry.id === "you").rank;
    rankSummary.textContent = place(previous, player.rank);
    if (rankSummary.getBoundingClientRect().top > innerHeight * .6) {
      const destination = completion.hidden ? rankSummary.closest(".dp-leaders") : completion;
      destination.scrollIntoView({block: "start", behavior: "instant"});
    }
    animateLeaderboard(latest.before, entries);
    showResult(latest, rankSummary.textContent);
  } else {
    renderLeaders(entries);
    rankSummary.textContent = dayTotals(progress.days[calendarDate]).played ? `You’re #${player.rank}` : "Play a puzzle to place.";
  }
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
avatarButton.addEventListener("click", () => avatarDialog.showModal());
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
window.addEventListener("storage", event => {
  if (event.key === SAVE_KEY) render();
  if (event.key === THEME_KEY || event.key === SETTINGS_KEY) applyTheme();
  if (event.key === MOTION_KEY) motionPicker.value = event.newValue || "system";
  if (event.key === MOTION_KEY || event.key === SETTINGS_KEY) applyMotion();
});
window.addEventListener("daily:cloud-restore", () => render());
reducedMotion.addEventListener("change", applyMotion);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
window.addEventListener("pageshow", event => { if (event.persisted) render({consumeResult: true}); });
window.setInterval(() => {
  if (calendarDate !== dayKey()) {
    pack.querySelector("#daily-result").replaceChildren();
    render();
  }
}, 15000);
applyTheme();
applyMotion();
render({consumeResult: true});
import("/cloud-save.js?v=portfolio-cloud-v1").then(({startCloudSync}) => startCloudSync(CLOUD_ID)).catch(() => {});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js", {scope: "/"}).catch(() => {}));
}
