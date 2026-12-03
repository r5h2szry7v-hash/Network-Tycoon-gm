/* Network Tycoon Games — shared analytics events for Google Tag Manager (GTM-TS2V39LR → GA4 G-7KFBVB9P6D).
   Loaded synchronously at the top of <head>, before the Tag Manager snippet, so the opt-out below
   takes effect before Google Analytics loads.

   Events pushed to window.dataLayer (each sets every nt_* key so values never leak between events):
     game_start      first time a game is started in this page visit        nt_game, nt_level
     level_complete  a level is won                                        nt_game, nt_level, nt_moves, nt_seconds
     session_end     the page is hidden or closed after play               nt_game, nt_session_seconds (visible seconds)
     return_visit    a player opens a game on a later calendar day         nt_game, nt_days_since_first, nt_days_since_last
     share           a successful navigator.share() call                   nt_game, nt_method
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

   Games call window.ntTrack(eventName, params). Unknown event names are ignored.
   Players can turn analytics off on /privacy/; a browser Global Privacy Control signal does the same. */
(() => {
  const MEASUREMENT_ID = "G-7KFBVB9P6D";
  const OPT_OUT_KEY = "nt-analytics-off";
  const EVENTS = ["game_start", "level_complete", "session_end", "return_visit", "share", "month_reached", "career_stage", "goal_reached", "bankruptcy", "year_plan",
    "depot_visit", "depot_room", "road_choice", "road_action", "road_find", "story_tip", "rival_campaign", "garage", "speed_wave"];
  const PARAMS = ["game", "level", "moves", "seconds", "session_seconds", "days_since_first", "days_since_last", "method", "month", "stage", "goal", "scenario", "mode", "year", "plan", "kind", "how", "changes"];
  // Games that call ntTrack("game_start") themselves at the real start of play.
  // Every other game page counts its first tap or key press as the start.
  const EXPLICIT_START = ["flow", "match", "paws"];

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
    remove(key) { try { localStorage.removeItem(key); } catch {} }
  };
  const optedOut = () => store.get(OPT_OUT_KEY) === "1" || navigator.globalPrivacyControl === true;
  if (optedOut()) window["ga-disable-" + MEASUREMENT_ID] = true;

  const game = location.pathname.split("/").filter(Boolean)[0] || "home";
  const isGamePage = !["home", "privacy", "feedback", "offline.html"].includes(game);
  window.dataLayer = window.dataLayer || [];

  let started = false;
  let visibleSince = 0;
  const track = (event, params = {}) => {
    if (!EVENTS.includes(event) || optedOut()) return;
    if (event === "game_start") {
      if (started) return;
      started = true;
      visibleSince = visibleSince || Date.now();
    }
    const entry = { event };
    for (const key of PARAMS) entry["nt_" + key] = undefined;
    entry.nt_game = game;
    for (const [key, value] of Object.entries(params)) {
      if (PARAMS.includes(key) && key !== "game" && value !== undefined && value !== null && value !== "") entry["nt_" + key] = value;
    }
    window.dataLayer.push(entry);
  };
  window.ntTrack = track;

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
    navigator.share = data => nativeShare(data).then(result => { track("share", { method: "native" }); return result; });
  }

  if (!isGamePage) return;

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
