// The home screen's Today card: the streak and one suggested puzzle, from the pack's saved days (progress.mjs).
import {offsetDay} from "./puzzles.mjs";
import {gamesOn, packStreak} from "./progress.mjs";

// The streak to show today: through today once a puzzle is solved (safe), else the one a solve today would carry on.
export function liveStreak(progress, today) {
  const days = packStreak(progress, today);
  return days ? {days, safe: true} : {days: packStreak(progress, offsetDay(today, -1), {restStart: true}), safe: false};
}

// The one puzzle to suggest today: unsolved, a different game to start with each day, and first of all one the player
// has solved in a pack before. Nothing once the pack is done.
export function suggest(progress, date) {
  const games = gamesOn(date), start = Math.round(Date.parse(date + "T12:00:00Z") / 864e5) % games.length;
  const open = [...games.slice(start), ...games.slice(0, start)].filter(({id}) => !progress.days[date]?.[id]?.won);
  const known = new Set(Object.values(progress.days).flatMap(day => Object.keys(day || {}).filter(id => day[id]?.won)));
  return open.find(({id}) => known.has(id)) ?? open[0];
}
