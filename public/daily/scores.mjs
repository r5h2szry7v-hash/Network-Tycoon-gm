// The Daily Pack page's week strip and scores panel, from the player's own saved days (progress.mjs).
import {dayTier, offsetDay} from "./puzzles.mjs";
import {dayTotals, gamesOn} from "./progress.mjs";

// How a day before today went, for the week strip: "solved" (the whole pack), "part", "missed", or "" for days before
// the player's first puzzle, which aren't theirs to miss.
export function dayState(progress, date) {
  const games = gamesOn(date), won = games.filter(({id}) => progress.days[date]?.[id]?.won).length;
  if (won) return won === games.length ? "solved" : "part";
  return Object.entries(progress.days).some(([day, results]) => day <= date && Object.keys(results || {}).length) ? "missed" : "";
}

// The player's own scores, all from the saved days: today, the best day before today, this week and last week (Monday to
// Sunday), and every medal won.
export function records(progress, date) {
  const total = day => dayTotals(progress.days[day]).score, monday = offsetDay(date, -dayTier(date));
  const week = start => [0, 1, 2, 3, 4, 5, 6].reduce((sum, n) => sum + total(offsetDay(start, n)), 0);
  const best = Object.keys(progress.days).filter(day => day < date).sort()
    .reduce((top, day) => total(day) > top.score ? {date: day, score: total(day)} : top, {date: "", score: 0});
  const medals = {Gold: 0, Silver: 0, Bronze: 0};
  for (const day of Object.values(progress.days)) for (const result of Object.values(day || {})) if (result?.medal in medals) medals[result.medal]++;
  return {today: total(date), best, week: week(monday), lastWeek: week(offsetDay(monday, -7)), medals};
}
