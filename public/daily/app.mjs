import {DAYS, TIERS, dailyPuzzle, dayKey, dayTier} from "./puzzles.mjs";
import {AVATARS, GAMES, SAVE_KEY, dayTotals, leaderboard, readProgress, recordResult, streak} from "./progress.mjs";
import {checkRun, newRun, playCell, playMaze, renderRound} from "./rounds.mjs";

const pack = document.querySelector("#daily-pack");
const panel = pack.querySelector("#daily-panel");
const launcher = pack.querySelector("#daily-open");
const headerDate = pack.querySelector("#daily-date");
const summary = pack.querySelector("#daily-summary");
const games = pack.querySelector("#daily-games");
const roundArea = pack.querySelector("#daily-round");
const results = pack.querySelector("#daily-result");
const board = pack.querySelector("#daily-leaderboard");
const rankSummary = pack.querySelector("#daily-rank");
const avatarDialog = pack.querySelector("#daily-avatar-dialog");
const avatarButton = pack.querySelector("#daily-avatar");
const motionPicker = pack.querySelector("#daily-motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const MOTION_KEY = "nt-daily-motion-v1";
const PORTFOLIO_SETTINGS_KEY = "portfolio.settings.v1";

let progress = readProgress(readStorage(SAVE_KEY));
let calendarDate = dayKey();
let active = null;
let changeCaption = "";
const roundCache = new Map();

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function store(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

async function updateProgress(callback) {
  const update = () => {
    const stored = readStorage(SAVE_KEY);
    if (stored) progress = readProgress(stored);
    const result = callback(progress);
    store(SAVE_KEY, JSON.stringify(progress));
    return result;
  };
  return navigator.locks ? navigator.locks.request(SAVE_KEY, update) : update();
}

function wantsReducedMotion() {
  if (motionPicker.value !== "system") return motionPicker.value === "reduce";
  const shared = readStorage(PORTFOLIO_SETTINGS_KEY);
  try {
    const preference = JSON.parse(shared)?.accessibility?.motion;
    if (preference === "reduce" || preference === "full") return preference === "reduce";
  } catch {}
  return reducedMotion.matches;
}

function applyMotion() {
  const reduce = wantsReducedMotion();
  pack.dataset.motion = reduce ? "reduce" : "full";
  if (reduce) for (const animation of pack.getAnimations({subtree: true})) animation.cancel();
}

function avatarMarkup(avatar) {
  const face = avatar.image ? `<img src="${avatar.image}" alt="" width="40" height="40">` : avatar.icon;
  return `<span class="dp-avatar" aria-hidden="true">${face}</span>`;
}

function currentAvatar() {
  return AVATARS.find(avatar => avatar.id === progress.avatar);
}

function shownDate() {
  return active?.date ?? calendarDate;
}

function moveCaption(previous, current) {
  const change = previous - current;
  if (!change) return `Held at #${current}`;
  return `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} to #${current}`;
}

function renderStatus() {
  const date = shownDate();
  const tier = dayTier(date), totals = dayTotals(progress.days[date]);
  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC", month: "long", day: "numeric"
  }).format(new Date(date + "T12:00:00Z"));
  headerDate.textContent = `${DAYS[tier]}, ${label} · ${TIERS[tier]}`;
  summary.textContent = `${totals.won}/5 solved · ${totals.score.toLocaleString("en-US")} points · ${totals.cookies} ${totals.cookies === 1 ? "cookie" : "cookies"}`;
  avatarButton.innerHTML = avatarMarkup(currentAvatar()) + "<span>Choose avatar</span>";
  games.innerHTML = GAMES.map(game => {
    const result = progress.days[date]?.[game.id];
    const count = streak(progress, date, game.id);
    const selected = active?.game.id === game.id;
    const status = result?.won ? `${result.medal} · ${result.score} points` : result ? "Retry available" : game.detail;
    return `<button type="button" class="dp-game" data-game="${game.id}" aria-pressed="${selected}">
      <span class="dp-game-icon" aria-hidden="true">${game.icon}</span><span class="dp-game-info">
        <strong>${game.name}</strong><span class="dp-game-detail">${status}</span>
        <span class="dp-streak">${count}-day streak</span>
      </span></button>`;
  }).join("");
}

function renderLeaders(previousRank, animate = false) {
  const existing = Object.fromEntries([...board.children].map(row => [row.dataset.player, row.getBoundingClientRect().top]));
  const entries = leaderboard(progress, shownDate());
  const you = entries.find(entry => entry.id === "you");
  board.innerHTML = entries.map(entry => `<li class="dp-rival${entry.cast ? " dp-cast" : ""}${entry.id === "you" ? " is-you" : ""}" data-player="${entry.id}">
    <span class="dp-position">${entry.rank}</span>${avatarMarkup(entry)}<strong>${entry.name}</strong>
    <span class="dp-points">${entry.score.toLocaleString("en-US")}</span></li>`).join("");
  if (previousRank !== undefined) changeCaption = moveCaption(previousRank, you.rank);
  rankSummary.textContent = changeCaption || (dayTotals(progress.days[shownDate()]).played ? `You’re #${you.rank}` : "Play a puzzle to place.");
  if (animate && !wantsReducedMotion()) {
    for (const row of board.children) {
      const distance = existing[row.dataset.player] - row.getBoundingClientRect().top;
      if (distance) row.animate([{transform: `translateY(${distance}px)`}, {transform: "translateY(0)"}],
        {duration: 570, easing: "cubic-bezier(.18,.7,.18,1)"});
    }
    rankSummary.animate([{transform: "scale(.91)"}, {transform: "scale(1.06)", offset: .55}, {transform: "scale(1)"}],
      {duration: 540, easing: "ease-out"});
  }
  return you.rank;
}

function refreshCalendar() {
  const latest = dayKey();
  if (calendarDate === latest) return;
  calendarDate = latest;
  for (const key of roundCache.keys()) {
    if (!key.startsWith(latest) && key !== active?.key) roundCache.delete(key);
  }
  if (!active) {
    changeCaption = "";
    renderStatus();
    if (!panel.hidden) renderLeaders();
  }
}

function togglePanel(open) {
  refreshCalendar();
  panel.hidden = !open;
  launcher.setAttribute("aria-expanded", String(open));
  launcher.querySelector("span").textContent = open ? "Close daily pack" : "Open daily pack";
  if (open) {
    applyMotion();
    renderStatus();
    renderLeaders();
    panel.querySelector("h2").focus({preventScroll: true});
  }
}

function renderActive(focus = "") {
  if (!active) return;
  const {game, puzzle, run, state, date} = active;
  const played = progress.days[date]?.[game.id];
  const isReplay = state === "review";
  roundArea.innerHTML = `<div class="dp-round-head">
    <h3 id="daily-round-title" tabindex="-1"><span aria-hidden="true">${game.icon}</span> ${game.name}</h3>
    ${isReplay ? "" : '<button type="button" class="dp-button dp-back" data-command="leave">Back to pack</button>'}
    </div>`;
  if (isReplay) {
    roundArea.insertAdjacentHTML("beforeend", `<p class="dp-rule">Today’s ${played.medal.toLowerCase()} result earned ${played.score} points and ${played.cookies} ${played.cookies === 1 ? "cookie" : "cookies"}.</p>
      <button type="button" class="dp-button" data-command="leave">Back to pack</button>`);
  } else {
    const disabled = state !== "playing";
    roundArea.insertAdjacentHTML("beforeend", `<div class="dp-play" ${disabled ? "inert" : ""}>${renderRound(game.id, puzzle, run, avatarMarkup(currentAvatar()))}</div>`);
  }
  if (focus) {
    const destination = roundArea.querySelector(focus) ?? roundArea.querySelector("#daily-round-title");
    if (destination && document.activeElement !== destination) destination.focus({preventScroll: true});
  }
}

function keyboardFocus(button) {
  for (const key of ["cell", "tool", "direction", "command"]) {
    if (button.dataset[key] !== undefined) return `[data-${key}="${button.dataset[key]}"]`;
  }
  return "";
}

function clearResult() {
  results.innerHTML = "";
  results.className = "dp-result";
  document.querySelector("#daily-announcement").textContent = "";
}

function showAnnouncement(text) {
  document.querySelector("#daily-announcement").textContent = text;
}

function chooseGame(game, retry = false) {
  if (active?.state === "finishing") return;
  const previousDate = shownDate();
  refreshCalendar();
  if (previousDate !== calendarDate) changeCaption = "";
  if (active?.game === game && active.date === calendarDate && active.state === "playing" && !retry) return;
  clearResult();
  const date = calendarDate;
  const played = progress.days[date]?.[game.id];
  if (played?.won) {
    active = {game, date, state: "review"};
  } else {
    const key = `${date}:${game.id}`;
    try {
      const cached = roundCache.get(key);
      const puzzle = cached?.puzzle ?? dailyPuzzle(date, game.id);
      const run = cached?.run ?? newRun(game.id, puzzle);
      active = {game, date, puzzle, run, state: "playing", key};
      roundCache.set(key, {puzzle, run});
    } catch (error) {
      console.error("Daily puzzle generation failed", error);
      active = null;
      results.textContent = "This puzzle could not load. Try opening it again.";
      return;
    }
  }
  renderStatus();
  renderLeaders();
  renderActive("#daily-round-title");
  roundArea.scrollIntoView({block: "nearest", behavior: "instant"});
  if (active.run?.preview) {
    const opening = active;
    window.setTimeout(() => {
      opening.run.preview = false;
      if (active === opening && active.state === "playing") {
        renderActive(document.activeElement?.dataset.command === "hide" ? "[data-cell]" : "");
      }
    }, active.puzzle.preview * 1000);
  }
}

function leaveRound() {
  if (active?.state === "finishing") return;
  const game = active?.game.id;
  active = null;
  roundArea.innerHTML = "";
  clearResult();
  refreshCalendar();
  renderStatus();
  renderLeaders();
  games.querySelector(`[data-game="${game}"]`)?.focus({preventScroll: true});
}

function animateRoute(round) {
  if (!round.run.path.length || wantsReducedMotion()) return 0;
  const tiles = roundArea.querySelector(".dp-grid")?.children;
  for (const [order, cell] of round.run.path.entries()) {
    tiles?.[cell]?.animate([
      {boxShadow: "inset 0 0 0 3px transparent", transform: "scale(1)"},
      {boxShadow: "inset 0 0 0 3px var(--dp-emphasis)", transform: "scale(.88)", offset: .55},
      {boxShadow: "inset 0 0 0 3px transparent", transform: "scale(1)"}
    ], {duration: 240, delay: order * 38, easing: "ease-out"});
  }
  return Math.min(870, round.run.path.length * 38 + 180);
}

function reaction(round, score, rank, reason) {
  const isWin = score.won;
  const complete = isWin && dayTotals(progress.days[round.date]).won === GAMES.length;
  const title = isWin ? `${score.medal} finish!${complete ? " Pack complete!" : ""}` : "The pets are cheering for another try";
  const message = isWin
    ? `+${score.score} points · +${score.cookies} ${score.cookies === 1 ? "cookie" : "cookies"} · ${streak(progress, round.date, round.game.id)}-day streak`
    : reason;
  const effect = wantsReducedMotion() ? "" : `<div class="dp-reaction-bits" aria-hidden="true">${Array.from({length: isWin ? 14 : 6}, (_, index) =>
    `<span style="--bit:${index};--scatter:${((index % 7) - 3) * 26}px">${isWin ? (index % 3 === 0 ? "★" : "✦") : "·"}</span>`).join("")}</div>`;
  const mascot = AVATARS.find(avatar => avatar.id === (isWin ? "pooch" : "mack"));
  results.className = `dp-result is-${isWin ? "win" : "loss"}`;
  results.innerHTML = `${effect}<div class="dp-result-mascot">${avatarMarkup(mascot)}</div><div class="dp-result-copy">
    <h4 tabindex="-1">${title}</h4><p>${message}</p><p class="dp-result-rank">Leaderboard · ${changeCaption || `#${rank}`}</p>
    <div class="dp-toolbar">${complete ? "" : isWin ? '<button type="button" class="dp-button dp-primary" data-command="next">Next puzzle</button>' :
      '<button type="button" class="dp-button dp-primary" data-command="retry">Try again</button>'}
    <button type="button" class="dp-button" data-command="leave">Back to pack</button></div></div>`;
  results.querySelector("h4").focus({preventScroll: true});
  results.scrollIntoView({block: "nearest", behavior: "instant"});
}

async function finish(outcome) {
  const round = active;
  if (!round || round.state !== "playing") return;
  const previous = leaderboard(progress, round.date).find(entry => entry.id === "you").rank;
  round.state = "finishing";
  renderActive();
  const delay = animateRoute(round);
  const score = await updateProgress(data => recordResult(data, round.date, round.game.id, outcome));
  if (delay && !wantsReducedMotion()) await new Promise(resolve => setTimeout(resolve, delay));
  if (active !== round) return;
  round.state = "result";
  const keepLayout = !score.won && (round.game.id === "flow" || round.game.id === "tinker");
  if (keepLayout) round.run.path = [];
  else roundCache.delete(round.key);
  renderStatus();
  const rank = renderLeaders(previous, true);
  reaction(round, score, rank, outcome.reason);
  showAnnouncement("");
}

function handleRound(button) {
  if (!active || active.state !== "playing") return;
  const {game, puzzle, run} = active;
  const focus = keyboardFocus(button);
  if (button.getAttribute("aria-disabled") === "true") return;
  let outcome;
  if (button.dataset.cell !== undefined) {
    outcome = playCell(game.id, puzzle, run, Number(button.dataset.cell));
  } else if (button.dataset.direction !== undefined) {
    outcome = playMaze(puzzle, run, Number(button.dataset.direction));
  } else if (button.dataset.tool) {
    run.tool = button.dataset.tool;
    run.notice = "";
  } else if (button.dataset.command === "hide") {
    run.preview = false;
  } else if (button.dataset.command === "check") {
    outcome = checkRun(game.id, puzzle, run);
  } else return;
  if (outcome) {
    void finish(outcome);
    return;
  }
  showAnnouncement(run.notice);
  renderActive(button.dataset.command === "hide" ? "[data-cell]" : focus);
  if (game.id === "match" && run.flipped.length === 2) {
    window.setTimeout(() => {
      run.flipped = [];
      if (active?.run === run && active.state === "playing") {
        const current = document.activeElement;
        renderActive(current?.matches("[data-cell]") ? keyboardFocus(current) : "");
      }
    }, 680);
  }
}

pack.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || !pack.contains(button)) return;
  if (button === launcher) return togglePanel(panel.hidden);
  if (button === avatarButton) return avatarDialog.showModal();
  if (button.dataset.avatar) {
    const id = button.dataset.avatar;
    void updateProgress(data => { data.avatar = id; }).then(() => {
      renderStatus();
      if (active?.state === "playing") renderActive();
      renderLeaders();
      for (const option of avatarDialog.querySelectorAll("[data-avatar]")) {
        option.setAttribute("aria-pressed", String(option.dataset.avatar === id));
      }
      avatarDialog.close();
      avatarButton.focus();
    });
    return;
  }
  if (button.dataset.game) return chooseGame(GAMES.find(game => game.id === button.dataset.game));
  if (button.dataset.command === "leave") return leaveRound();
  if (button.dataset.command === "retry" && active?.state === "result") return chooseGame(active.game, true);
  if (button.dataset.command === "next" && active?.state === "result") {
    const index = GAMES.indexOf(active.game);
    const gamesInOrder = [...GAMES.slice(index + 1), ...GAMES.slice(0, index)];
    const next = gamesInOrder.find(game => !progress.days[dayKey()]?.[game.id]?.won);
    return next ? chooseGame(next) : leaveRound();
  }
  if (roundArea.contains(button)) handleRound(button);
});

roundArea.addEventListener("keydown", event => {
  const direction = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(event.key);
  if (direction < 0 || active?.state !== "playing") return;
  if (active.game.id === "paws") {
    event.preventDefault();
    handleRound(roundArea.querySelector(`[data-direction="${direction}"]`));
  } else if (event.target.matches("[data-cell]")) {
    const size = active.puzzle.cols ?? active.puzzle.size;
    const step = [-size, 1, size, -1][direction];
    const origin = Number(event.target.dataset.cell);
    const withinBoard = index => index >= 0 && index < size * (active.puzzle.size ?? Math.ceil(active.puzzle.cards.length / size));
    for (let index = origin + step; withinBoard(index); index += step) {
      if (direction % 2 && Math.floor(index / size) !== Math.floor(origin / size)) break;
      const cell = roundArea.querySelector(`[data-cell="${index}"]`);
      if (!cell) continue;
      event.preventDefault();
      cell.focus({preventScroll: true});
      break;
    }
  }
});

window.addEventListener("storage", event => {
  if (event.key === SAVE_KEY) {
    progress = readProgress(event.newValue);
    renderStatus();
    if (!panel.hidden) renderLeaders();
  }
  if (event.key === MOTION_KEY || event.key === PORTFOLIO_SETTINGS_KEY) {
    if (event.key === MOTION_KEY) motionPicker.value = event.newValue || "system";
    applyMotion();
  }
});

motionPicker.addEventListener("change", () => {
  store(MOTION_KEY, motionPicker.value);
  applyMotion();
});
reducedMotion.addEventListener("change", applyMotion);
window.addEventListener("focus", refreshCalendar);
window.addEventListener("hashchange", () => { if (location.hash === "#daily-pack") togglePanel(true); });
window.setInterval(refreshCalendar, 15000);
motionPicker.value = readStorage(MOTION_KEY) || "system";
if (!motionPicker.value) motionPicker.value = "system";
avatarDialog.querySelector(".dp-avatar-choices").innerHTML = AVATARS.map(avatar =>
  `<button type="button" class="dp-button dp-avatar-option" data-avatar="${avatar.id}" aria-pressed="${avatar.id === progress.avatar}">
    ${avatarMarkup(avatar)}<span>${avatar.name}</span></button>`).join("");
applyMotion();
renderStatus();
if (location.hash === "#daily-pack") togglePanel(true);
