// The calendar and versioned seed are shared by all five Daily editions.
// Changing a generator incompatibly requires a new seed version.
const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"
});
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const TIERS = ["Easy", "Gentle", "Steady", "Tricky", "Tough", "Expert", "Maximum"];

export function dayKey(date = new Date()) {
  const parts = Object.fromEntries(calendar.formatToParts(date).map(({type, value}) => [type, value]));
  return [parts.year, parts.month, parts.day].join("-");
}

export function offsetDay(key, days) {
  const date = new Date(key + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayTier(key) {
  return (new Date(key + "T12:00:00Z").getUTCDay() + 6) % 7;
}

export function seededRandom(key) {
  let state = 2166136261;
  for (const char of key) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, random) {
  const values = [...list];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
