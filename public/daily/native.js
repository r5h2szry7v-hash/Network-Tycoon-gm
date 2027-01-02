// Loaded before the standalone engines. Campaign URLs receive no Daily mode object.
(() => {
  const date = new URLSearchParams(location.search).get("pack");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) return;
  const utc = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(+utc) || utc.toISOString().slice(0, 10) !== date) return;
  // The rebuilt Tinker Factory (/tinker2/, Dec 2026) plays the Daily "tinker" puzzle, so its results keep the same id.
  const game = {tinker2: "tinker"}[location.pathname.split("/")[1]] || location.pathname.split("/")[1];
  // The Daily game ids; progress.mjs GAMES is the full list, and puzzles.test.mjs keeps the two in step.
  if (!["match", "tinker", "paws", "flow", "rescue", "tangle", "starlight"].includes(game)) return;

  const root = document.documentElement;
  let resultPending = Promise.resolve();
  let reported = false;
  function local(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function parse(key) {
    try { return JSON.parse(local(key)); } catch { return null; }
  }
  const settings = parse("portfolio.settings.v1");
  const motion = local("nt-daily-motion-v1");
  // "reduce" or "full": the pack's own Motion choice, else the shared one. Never the device's setting (Dec 2026).
  const preference = (motion && motion !== "system" ? motion : settings?.accessibility?.motion) === "reduce" ? "reduce" : "full";
  // color-mode.js loads first on every game page and owns the colour setting.
  const colorMode = window.NTColorMode?.mode() ?? "system";
  const dark = window.NTColorMode?.isDark(colorMode) ?? matchMedia("(prefers-color-scheme: dark)").matches;

  function seed(salt = "") {
    let hash = 2166136261;
    for (const character of `nt-native-v1:${date}:${game}:${salt}`) {
      hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
    }
    return hash >>> 0;
  }
  function random(salt) {
    let state = seed(salt);
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let mixed = Math.imul(state ^ (state >>> 15), state | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(items, rng) {
    const values = [...items];
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  }

  window.NTDaily = {
    date, game, dark, colorMode, motion: preference, seed, random, shuffle,
    tier: (utc.getUTCDay() + 6) % 7,
    storage(key) { return `nt-daily-native:${game}:${date}:${key}`; },
    view() { return "/daily/"; },
    begin() { reported = false; },
    report(won, cost = 0) {
      if (reported) return;
      reported = true;
      resultPending = resultPending.then(async () => {
        const {SAVE_KEY, readProgress, recordResult, resultEvents} = await import("/daily/progress.mjs");
        const save = () => {
          const progress = readProgress(local(SAVE_KEY));
          if (progress.days[date]?.[game]?.won) return;
          const result = recordResult(progress, date, game, {won, cost});
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch {}
          for (const [name, params] of resultEvents(progress, date, game, result)) window.ntTrack?.(name, params);
          // With the daily reminder on, a puzzle solved today means no reminder today.
          if (won && local("nt-reminder") && date === new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York"}).format()) import("/daily/remind-note.mjs").then(({notePlayed}) => notePlayed(date)).catch(() => {});
          try {
            sessionStorage.setItem("nt-daily-result", JSON.stringify({date, game, result}));
          } catch {}
        };
        if (navigator.locks) await navigator.locks.request(SAVE_KEY, save);
        else save();
      }).catch(error => console.error("The Daily result could not be saved.", error));
    },
    back() { void resultPending.finally(() => location.assign("/daily/")); }
  };
  root.dataset.dailyGame = game;
  root.classList.toggle("dark-mode", dark);
  import("/cloud-save.js?v=portfolio-cloud-v1")
    .then(({startCloudSync}) => startCloudSync("dailyPuzzlePack", {showAccount: false})).catch(() => {});
  // daily_pack start: this pack game was opened and isn't solved yet (analytics.js loads after this file); how is "home"
  // when the home screen's Today card opened it.
  document.addEventListener("DOMContentLoaded", () => {
    import("/daily/progress.mjs").then(({SAVE_KEY, readProgress}) => {
      if (!readProgress(local(SAVE_KEY)).days[date]?.[game]?.won) {
        window.ntTrack?.("daily_pack", {kind: "start", level: window.NTDaily.tier + 1, how: new URLSearchParams(location.search).get("from") === "home" ? "home" : undefined});
      }
    }).catch(() => {});
  });
  document.addEventListener("DOMContentLoaded", () => {
    for (const home of document.querySelectorAll('a[href="/"]:not([data-nt-share])')) {
      home.href = "/daily/";
      home.setAttribute("aria-label", "Back to Daily Pack");
      // An icon-only link (data-daily-icon) keeps its picture and gets the name as a tooltip.
      if (home.hasAttribute("data-daily-icon")) home.title = "Back to Daily Pack";
      else home.textContent = "← Daily Pack";
    }
  });
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href="/daily/"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.NTDaily.back();
  });
})();
