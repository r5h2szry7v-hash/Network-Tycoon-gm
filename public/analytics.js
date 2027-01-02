/* Network Tycoon Games — shared analytics events for Google Tag Manager (GTM-TS2V39LR → GA4 G-7KFBVB9P6D).
   Loaded synchronously at the top of <head>, before the Tag Manager snippet, so the opt-out below
   takes effect before Google Analytics loads.

   Events pushed to window.dataLayer (each sets every nt_* key so values never leak between events):
     game_start      first time a game is started in this page visit        nt_game, nt_level
     level_complete  a level is won (Starlight: a shape traced)            nt_game, nt_level, nt_moves, nt_seconds
                     (Twinkle Tangle adds nt_paws, nt_par and nt_kind: first or replay)
     level_start     Twinkle Tangle: first lantern touched on a level        nt_game, nt_level, nt_par
     hint_used       Twinkle Tangle: Mack's hint shown                       nt_game, nt_level, nt_kind (lantern or bow), nt_how (level or daily)
     daily_played    Twinkle Tangle Midnight Knot: started, solved or replayed  nt_game, nt_kind (start, complete, replay), nt_streak;
                     on complete/replay also nt_moves, nt_seconds, nt_paws, nt_par
     daily_pack      Daily Puzzle Pack: open (the pack page, once per tab a day), start (an unsolved pack game opened), solve,
                     miss, complete (the solve that finished the pack). nt_kind, nt_level (pack difficulty 1-7); nt_game is
                     "daily" on open, else the game; solve/miss: nt_attempts; solve: nt_how (gold, silver or bronze); start: nt_how home;
                     open/complete: nt_streak (days in a row with a puzzle solved); reminder (the daily reminder's switch): nt_how
                     (on, off, blocked or install)
     outfit_bought   Twinkle Tangle wardrobe purchase                       nt_game, nt_kind (outfit id), nt_how (mack or pooch)
     session_end     the page is hidden or closed after play               nt_game, nt_session_seconds (visible seconds)
     return_visit    a player opens a game on a later calendar day         nt_game, nt_days_since_first, nt_days_since_last
     share           a successful navigator.share() call                   nt_game, nt_method
     share_click     a Share button tapped (before the player picks where)  nt_game, nt_kind (win, page or daily)
     first_win       the first level won in a game on this device          nt_game, nt_level, nt_seconds, nt_utm_*
     game_start and first_win also carry nt_utm_source, nt_utm_medium and nt_utm_campaign from the last tagged link
     that brought this device here (kept 30 days in localStorage "nt-utm").
     month_reached   Network Tycoon reaches month 1, 2, 3, 6, 12, 18, 24, 36, 48, 60, 84, 120, then every 60
                                                                           nt_game, nt_month, nt_scenario, nt_mode, nt_stage
     career_stage    Network Tycoon company promoted (stage 1-4)          nt_game, nt_stage, nt_month, nt_scenario, nt_mode
     goal_reached    Network Tycoon story chapter, victory track or CEO challenge completed
                                                                           nt_game, nt_goal, nt_month, nt_scenario, nt_mode, nt_stage
     bankruptcy      Network Tycoon company goes bankrupt                 nt_game, nt_month, nt_scenario, nt_mode, nt_stage
     year_plan       Network Tycoon yearly plan picked (fork in the road)  nt_game, nt_year, nt_plan, nt_month, nt_scenario, nt_mode, nt_stage
     Network Tycoon road + Depot (each also sends nt_month, nt_scenario, nt_mode, nt_stage):
     depot_visit     left the Depot for the road                          nt_seconds (time at the Depot), nt_changes (plan lines)
     depot_room      a Depot room opened                                  nt_kind (build, money, people, company)
     road_choice     a tray choice handled                                nt_kind (choice type), nt_how (player opened it, or mack defaulted it)
     road_action     a road action card button used                       nt_kind (decide, fix, tuneup, wrench, rival, build, room, depot)
     road_find       a roadside sparkle collected                         nt_kind (wrench, marketing, repair, cash)
     story_tip       a Story guide tip dismissed                          nt_kind (tip id, chapter number dropped)
     rival_campaign  The Rival Returns: herald, start, spread, answer, end  nt_kind (that step), nt_how (end only: beaten or left)
     speed_wave      a Speed Wave is announced or arrives                  nt_kind (herald, or the wave: game-night, movie-marathon, smart-home)
     garage          a vehicle bought or picked in the Garage              nt_kind (vehicle id), nt_how (buy or drive)
   Every page (site health):
     js_error        an uncaught error or unhandled promise rejection from the site's own code
                                                                           nt_kind (error or rejection), nt_message, nt_source (GA4 parameter: error_source)
     web_vital       sent once when the page is first hidden: LCP, CLS and INP as the player saw them
                                                                           nt_kind (LCP, CLS or INP), nt_metric_value, nt_how (good, needs-improvement, poor)

   Games call window.ntTrack(eventName, params). Unknown event names are ignored.
   Players can turn analytics off on /privacy/; a browser Global Privacy Control signal does the same. */
(() => {
  const MEASUREMENT_ID = "G-7KFBVB9P6D";
  const OPT_OUT_KEY = "nt-analytics-off";
  const EVENTS = ["game_start", "level_start", "level_complete", "level_fail", "session_end", "return_visit", "share", "month_reached", "career_stage", "goal_reached", "bankruptcy", "year_plan",
    "depot_visit", "depot_room", "road_choice", "road_action", "road_find", "story_tip", "rival_campaign", "garage", "speed_wave",
    "hint_used", "daily_played", "outfit_bought", "js_error", "web_vital", "daily_pack", "stop_shown", "stop_choice", "act_complete", "region_open", "journal_open", "stop_puzzle", "share_click", "first_win"];
  const PARAMS = ["game", "level", "moves", "seconds", "session_seconds", "days_since_first", "days_since_last", "method", "month", "stage", "goal", "scenario", "mode", "year", "plan", "kind", "how", "changes",
    "metric_value", "message", "source", "paws", "par", "streak", "attempts", "lane", "choice", "utm_source", "utm_medium", "utm_campaign"];
  // Games that call ntTrack("game_start") themselves at the real start of play.
  // Every other game page counts its first tap or key press as the start. The Daily Pack page is a menu,
  // not a game: it never sends game_start (the games it opens do), only daily_pack.
  const EXPLICIT_START = ["flow", "match", "paws", "tangle", "daily"];

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
    remove(key) { try { localStorage.removeItem(key); } catch {} }
  };
  const optedOut = () => !!window.NTDemo || !!window.NTPortal || store.get(OPT_OUT_KEY) === "1" || navigator.globalPrivacyControl === true; // demo clips are never counted
  if (optedOut()) window["ga-disable-" + MEASUREMENT_ID] = true;

  const game = location.pathname.split("/").filter(Boolean)[0] || "home";
  const isGamePage = !["home", "privacy", "feedback", "offline.html", "play"].includes(game);

  // Attribution: the utm_source, utm_medium and utm_campaign of the last tagged link that opened the site, kept for
  // 30 days so a player who taps a link today and wins tomorrow is still counted. Values are cut to 40 safe characters.
  const UTM_KEY = "nt-utm", UTM_DAYS = 30;
  const cleanUtm = value => String(value || "").toLowerCase().replace(/[^a-z0-9_.-]+/g, "_").slice(0, 40);
  const utm = (() => {
    let saved = null;
    try {
      const query = new URLSearchParams(location.search), fresh = {};
      for (const key of ["utm_source", "utm_medium", "utm_campaign"]) if (query.get(key)) fresh[key] = cleanUtm(query.get(key));
      if (Object.keys(fresh).length) { store.set(UTM_KEY, JSON.stringify({ ...fresh, at: Date.now() })); return fresh; }
      saved = JSON.parse(store.get(UTM_KEY) || "null");
    } catch {}
    if (!saved || !(Date.now() - saved.at < UTM_DAYS * 864e5)) return {};
    const rest = { ...saved };
    delete rest.at;
    return rest;
  })();
  window.ntUtm = () => ({ ...utm });

  // first_win: the first level a player wins in each game on this device, kept in localStorage "nt-first-win".
  // Players who already played a game before this shipped (2026-12-17) are marked without sending, so old saves
  // don't count as new wins.
  const FIRST_WIN_KEY = "nt-first-win", FIRST_WIN_SINCE = Math.floor(Date.UTC(2026, 11, 17) / 864e5);
  const firstSeen = (() => { try { return JSON.parse(store.get("nt-visits-" + game) || "null")?.first; } catch { return undefined; } })();
  let startedAt = 0;
  const noteFirstWin = params => {
    let wins = {};
    try { wins = JSON.parse(store.get(FIRST_WIN_KEY) || "{}") || {}; } catch {}
    if (wins[game]) return null;
    wins[game] = Date.now();
    store.set(FIRST_WIN_KEY, JSON.stringify(wins));
    if (Number.isInteger(firstSeen) && firstSeen < FIRST_WIN_SINCE) return null;
    return { level: params.level, seconds: startedAt ? Math.round((Date.now() - startedAt) / 1000) : undefined };
  };
  window.dataLayer = window.dataLayer || [];

  let started = false;
  let visibleSince = 0;
  const track = (event, params = {}) => {
    // Wins also pay Treats (public/treats.js) and misses show the shared try-again strip, so announce them before the analytics opt-out check.
    if (["level_complete", "daily_pack", "goal_reached", "level_fail"].includes(event)) {
      try { window.dispatchEvent(new CustomEvent("nt:progress", { detail: { event, game, params: { ...params } } })); } catch {}
    }
    const firstWin = event === "level_complete" && isGamePage ? noteFirstWin(params) : null;
    if (!EVENTS.includes(event) || optedOut()) return;
    if (event === "game_start") {
      if (started) return;
      started = true;
      visibleSince = visibleSince || Date.now();
      startedAt = startedAt || Date.now();
    }
    if (event === "game_start" || event === "first_win") params = { ...utm, ...params };
    const entry = { event };
    for (const key of PARAMS) entry["nt_" + key] = undefined;
    entry.nt_game = game;
    for (const [key, value] of Object.entries(params)) {
      if (PARAMS.includes(key) && key !== "game" && value !== undefined && value !== null && value !== "") entry["nt_" + key] = value;
    }
    window.dataLayer.push(entry);
    if (firstWin) track("first_win", firstWin);
  };
  window.ntTrack = track;

  // js_error: uncaught errors and unhandled rejections from this site's scripts (not other sites' or
  // browser extensions'), at most 5 different ones per page visit. The message is cut to 100 characters
  // with quoted text and addresses removed, since a message can repeat what a player typed (a company
  // name, say); the source is the file (without its content hash) and line.
  const reported = new Set();
  const cleanMessage = text => String(text ?? "").replace(/(["'`])(?:(?!\1)[^\n]){1,200}\1/g, "$1…$1")
    .replace(/https?:\/\/\S+/g, "…").replace(/\s+/g, " ").trim().slice(0, 100);
  const sourceOf = (file, line, message) => {
    // Another site's script gives only "Script error." with no file; code added to the page at run time
    // also has no file, and counts as the page's.
    if (!file) return /^Script error\.?$/.test(String(message)) ? null : location.pathname;
    try {
      const url = new URL(file, location.href);
      if (url.origin !== location.origin) return null;
      return url.pathname.replace(/\.v-[0-9a-f]{10}(?=\.)/, "") + (line ? ":" + line : "");
    } catch { return null; }
  };
  const reportError = (kind, message, file, line) => {
    const source = sourceOf(file, line, message);
    const text = cleanMessage(message);
    const key = kind + text + source;
    if (!source || reported.has(key) || reported.size >= 5) return;
    reported.add(key);
    track("js_error", { kind, message: text, source });
  };
  addEventListener("error", event => reportError("error", event.message, event.filename, event.lineno));
  addEventListener("unhandledrejection", event => {
    const reason = event.reason;
    const at = String(reason?.stack ?? "").match(/((?:https?:)?\/\/[^\s()]+?):(\d+):\d+/);
    reportError("rejection", reason?.message ?? reason, at ? at[1] : location.href, at ? Number(at[2]) : 0);
  });

  // web_vital: Largest Contentful Paint, Cumulative Layout Shift and Interaction to Next Paint, measured
  // with the browser's own performance entries (as Google's web-vitals library does) and sent once, the
  // first time the page is hidden. Values: LCP and INP in milliseconds, CLS in thousandths.
  if ("PerformanceObserver" in window && document.visibilityState !== "hidden") {
    const vitals = {};
    const observe = (type, onEntry, options = {}) => {
      try { new PerformanceObserver(list => list.getEntries().forEach(onEntry)).observe({ type, buffered: true, ...options }); }
      catch {}
    };
    observe("largest-contentful-paint", entry => { vitals.LCP = entry.startTime; });
    if (PerformanceObserver.supportedEntryTypes?.includes("layout-shift")) vitals.CLS = 0;
    let windowValue = 0, windowStart = 0, lastShift = 0;
    observe("layout-shift", entry => {
      if (entry.hadRecentInput) return;
      if (windowValue && entry.startTime - lastShift < 1000 && entry.startTime - windowStart < 5000) windowValue += entry.value;
      else { windowValue = entry.value; windowStart = entry.startTime; }
      lastShift = entry.startTime;
      vitals.CLS = Math.max(vitals.CLS ?? 0, windowValue);
    });
    const interactions = new Map();
    const noteInteraction = entry => {
      if (entry.interactionId) interactions.set(entry.interactionId, Math.max(interactions.get(entry.interactionId) ?? 0, entry.duration));
    };
    observe("event", noteInteraction, { durationThreshold: 40 });
    observe("first-input", noteInteraction);
    const LIMITS = { LCP: [2500, 4000], CLS: [100, 250], INP: [200, 500] };
    let sent = false;
    const sendVitals = event => {
      if (sent || (event.type === "visibilitychange" && document.visibilityState !== "hidden")) return;
      sent = true;
      if (interactions.size) {
        // INP: the slowest interaction, ignoring one per 50 on long visits.
        const slowest = [...interactions.values()].sort((a, b) => b - a);
        vitals.INP = slowest[Math.min(slowest.length - 1, Math.floor(slowest.length / 50))];
      }
      if (vitals.CLS !== undefined) vitals.CLS *= 1000;
      for (const [kind, raw] of Object.entries(vitals)) {
        const value = Math.round(raw);
        const [good, poor] = LIMITS[kind];
        track("web_vital", { kind, metric_value: value, how: value <= good ? "good" : value <= poor ? "needs-improvement" : "poor" });
      }
    };
    document.addEventListener("visibilitychange", sendVitals);
    addEventListener("pagehide", sendVitals);  // Safari can close a page without a visibilitychange
  }

  window.ntAnalytics = {
    isOff: optedOut,
    gpc: () => navigator.globalPrivacyControl === true,
    setOff(off) {
      if (off) { store.set(OPT_OUT_KEY, "1"); window["ga-disable-" + MEASUREMENT_ID] = true; }
      else { store.remove(OPT_OUT_KEY); if (navigator.globalPrivacyControl !== true) window["ga-disable-" + MEASUREMENT_ID] = false; }
    }
  };

  // share: count successful native shares from any game.
  if (typeof navigator.share === "function") {
    const nativeShare = navigator.share.bind(navigator);
    navigator.share = data => nativeShare(data).then(result => { const kind = window.ntShareKind?.(); track("share", kind ? { method: "native", kind } : { method: "native" }); return result; });
  }

  if (!isGamePage) return;

  // The home page's "Welcome back" card opens the last game played. Kept on this device only; nothing is sent.
  if (["tycoon2", "paws", "flow", "match", "tinker", "tinker2", "rescue", "starlight", "tangle"].includes(game)) store.set("nt-last-game", JSON.stringify({ game, at: Date.now() }));

  // return_visit: per game, keyed on the player's local calendar day.
  const dayNumber = date => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  const today = dayNumber(new Date());
  const visitKey = "nt-visits-" + game;
  let visits = null;
  try { visits = JSON.parse(store.get(visitKey) || "null"); } catch {}
  const returning = visits && Number.isInteger(visits.first) && Number.isInteger(visits.last) && today > visits.last;
  const daysSinceFirst = returning ? today - visits.first : 0;
  const daysSinceLast = returning ? today - visits.last : 0;
  store.set(visitKey, JSON.stringify({ first: visits && Number.isInteger(visits.first) ? visits.first : today, last: today }));
  // Wait until after the Tag Manager snippet has queued its own start event.
  const afterLoad = fn => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn, { once: true }) : setTimeout(fn, 0);
  if (returning) afterLoad(() => track("return_visit", { days_since_first: daysSinceFirst, days_since_last: daysSinceLast }));

  // game_start fallback for games without their own hook.
  if (!EXPLICIT_START.includes(game)) {
    const firstInput = event => {
      if (event.target?.closest?.("a[href='/'], a[href^='/feedback'], a[href^='/privacy']")) return;
      ["pointerdown", "keydown"].forEach(type => removeEventListener(type, firstInput, true));
      track("game_start");
    };
    ["pointerdown", "keydown"].forEach(type => addEventListener(type, firstInput, true));
  }

  // session_end: visible play time since game_start (or since the player came back), sent when the page is hidden.
  const endSegment = () => {
    if (!started || !visibleSince) return;
    const seconds = Math.round((Date.now() - visibleSince) / 1000);
    visibleSince = 0;
    if (seconds >= 5) track("session_end", { session_seconds: seconds });
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") endSegment();
    else if (started) visibleSince = Date.now();
  });
  addEventListener("pagehide", endSegment);

})();
