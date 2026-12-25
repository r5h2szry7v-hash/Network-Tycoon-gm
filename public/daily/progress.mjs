import {dayTier, offsetDay, seededRandom, shuffled} from "./puzzles.mjs";
// What a pack solve pays in biscuits; must match PACK_SOLVE and PACK_GOLD in public/treats.js (not imported: that module
// would start paying wins on this page too). tests/treats.test.mjs checks they match.
export const PACK_SOLVE = 10, PACK_GOLD = 5;

export const SAVE_KEY = "nt-daily-puzzle-pack-v1";
export const CLOUD_ID = "dailyPuzzlePack";
// The one list of Daily games (each id names its picture in /images/game-icons.svg). native.js and service-worker.js keep their own copy of the ids
// (they are classic scripts); puzzles.test.mjs checks they match. A game added later carries
// `since` (its first pack date) so that earlier days, which never offered it, still count as complete.
export const GAMES = [
  {id: "match", name: "Match Garden", detail: "Find matching cards"},
  {id: "tinker", name: "Tinker Factory", detail: "Build a chain-reaction machine", route: "tinker2"},
  {id: "paws", name: "Pawprint Pursuit", detail: "Collect treats and escape"},
  {id: "flow", name: "Great Flow Expedition", detail: "Connect the water route"},
  {id: "rescue", name: "Critter Rescue", detail: "Read clues and clear a trail"},
  // The Midnight Knot, the same night's puzzle as in the game when your date and the pack's agree.
  {id: "tangle", name: "Twinkle Tangle", detail: "Untie the Midnight Knot", since: "2026-12-07"},
  // One star puzzle a day (draw every line once, in one path), made from the pack's seed: easy Monday, hardest Sunday.
  {id: "starlight", name: "Starlight Tracer", detail: "Draw every star line in one path", since: "2026-12-21"}
];

const CAST = [
  {id: "mack", name: "Mack", image: "/daily/art/mack.webp"},
  {id: "pooch", name: "Pooch", image: "/daily/art/pooch.webp"},
  {id: "kitty", name: "Kitty", image: "/paws/images/cat-black-sleek.webp"},
  {id: "kitn", name: "Kit’n", image: "/paws/images/cat-black-fluffy.webp"},
  {id: "westley", name: "Westley", image: "/paws/images/cat-gray.webp"}
];
export const AVATARS = [
  {id: "fox", name: "Fox", icon: "🦊", image: "/match/art/cheer/fox.webp"}, {id: "frog", name: "Frog", icon: "🐸", image: "/match/art/cheer/frog.webp"},
  {id: "owl", name: "Owl", icon: "🦉", image: "/match/art/cheer/owl.webp"}, {id: "bee", name: "Bee", icon: "🐝", image: "/match/art/cheer/bee.webp"},
  {id: "rabbit", name: "Rabbit", icon: "🐰", image: "/match/art/cheer/bunny.webp"}, {id: "otter", name: "Otter", icon: "🦦", image: "/match/art/cheer/otter.webp"},
  {id: "bear", name: "Bear", icon: "🐻", image: "/match/art/cheer/bear.webp"}, {id: "penguin", name: "Penguin", icon: "🐧", image: "/match/art/cheer/penguin.webp"},
  {id: "hedgehog", name: "Hedgehog", icon: "🦔", image: "/daily/art/hedgehog.webp"}, {id: "raccoon", name: "Raccoon", icon: "🦝", image: "/match/art/cheer/raccoon.webp"},
  ...CAST
];
// Guests: [name, emoji, painting]; the emoji shows if the painting can't load (offline before Match art is cached).
const GUESTS = [
  ["Luna Steps", "🌙", "/match/art/weather/moon.webp"], ["Bolt Button", "🔩", "/match/art/robots/bolt.webp"], ["Little Fern", "🌿", "/match/art/dinosaurs/fern.webp"], ["Nimbus", "☁️", "/match/art/weather/cloud.webp"],
  ["Maple Dash", "🍁", "/daily/art/maple.webp"], ["Pebble Pie", "🪨", "/match/art/dinosaurs/boulder.webp"], ["Pocket Rocket", "🚀", "/match/art/space/rocket.webp"], ["Berry Scout", "🍓", "/match/art/garden/strawberry.webp"],
  ["Bluebell", "🪻", "/daily/art/bluebell.webp"], ["Moon Moth", "🦋", "/match/art/woodland/butterfly.webp"], ["Acorn Ace", "🌰", "/match/art/dinosaurs/nut.webp"], ["Starling", "⭐", "/match/art/space/star.webp"],
  ["River Skip", "🐟", "/match/art/ocean/fish.webp"], ["Tilly Treetop", "🦉", "/match/art/woodland/owl.webp"], ["Waffle Whisk", "🧇", "/match/art/treats/waffle.webp"], ["Sunny Button", "🌻", "/match/art/garden/sunflower.webp"]
];

export function readProgress(raw) {
  try {
    const value = JSON.parse(raw);
    if (value?.days && typeof value.days === "object" && !Array.isArray(value.days)) {
      if (!AVATARS.some(avatar => avatar.id === value.avatar)) value.avatar = AVATARS[0].id;
      return value;
    }
  } catch {}
  return {avatar: AVATARS[0].id, days: {}};
}

export function mergeProgress(device, account) {
  const deviceTime = Number(device.avatarUpdatedAt) || 0;
  const accountTime = Number(account.avatarUpdatedAt) || 0;
  const useDeviceAvatar = deviceTime > accountTime ||
    (!deviceTime && !accountTime && account.avatar === AVATARS[0].id);
  const merged = {avatar: useDeviceAvatar ? device.avatar : account.avatar, days: {}};
  const avatarTime = Math.max(deviceTime, accountTime);
  if (avatarTime) merged.avatarUpdatedAt = avatarTime;
  const dates = new Set([...Object.keys(device.days), ...Object.keys(account.days)]);
  for (const date of [...dates].sort()) {
    const day = {};
    for (const {id} of GAMES) {
      const local = device.days[date]?.[id], remote = account.days[date]?.[id];
      if (!local || !remote) {
        if (local || remote) day[id] = local || remote;
        continue;
      }
      // Preserve wins and keep one award per puzzle. Keep the larger retry
      // count for unsolved puzzles without counting shared attempts twice.
      const preferLocal = local.won !== remote.won ? local.won :
        local.score !== remote.score ? local.score > remote.score :
        local.won ? local.attempts < remote.attempts : local.attempts > remote.attempts;
      day[id] = preferLocal ? local : remote;
    }
    if (Object.keys(day).length) merged.days[date] = day;
  }
  return merged;
}

export function recordResult(progress, date, game, {won, cost}) {
  const day = progress.days[date] ??= {};
  const previous = day[game];
  if (previous?.won) return previous;
  const attempts = (previous?.attempts ?? 0) + 1;
  const score = won ? Math.max(330, 1000 - Math.min(390, Math.max(0, cost)) - (attempts - 1) * 110) : 0;
  const medal = !won ? null : score >= 900 ? "Gold" : score >= 700 ? "Silver" : "Bronze";
  // The biscuits this solve paid into the shared wallet (public/treats.js pays them from the daily_pack event).
  const biscuits = won ? PACK_SOLVE + (medal === "Gold" ? PACK_GOLD : 0) : 0;
  return day[game] = {attempts, won, score, medal, biscuits};
}

// The analytics events (docs/analytics/README.md, daily_pack) for a result recordResult just saved:
// solve or miss, then complete when it finished the pack. Each entry is [event name, params].
export function resultEvents(progress, date, game, result) {
  const level = dayTier(date) + 1;
  const events = [["daily_pack", {
    kind: result.won ? "solve" : "miss", level, attempts: result.attempts, how: result.medal?.toLowerCase()
  }]];
  if (result.won && gamesOn(date).some(({id}) => id === game) && packStreak(progress, date) > 0) {
    events.push(["daily_pack", {kind: "complete", level, streak: packStreak(progress, date)}]);
  }
  return events;
}

// The games in the pack on `date`.
export function gamesOn(date) {
  return GAMES.filter(game => !game.since || game.since <= date);
}

export function streak(progress, date, game) {
  let cursor = progress.days[date]?.[game]?.won ? date : offsetDay(date, -1);
  let count = 0;
  while (progress.days[cursor]?.[game]?.won) {
    count++;
    cursor = offsetDay(cursor, -1);
  }
  return count;
}

// Days in a row with the whole pack solved. Each Monday-to-Sunday week allows one rest day: a missed day after a
// solved day keeps the streak (it doesn't add to it). The first day counted must be solved, unless restStart is
// set: callers pass yesterday with restStart while today's pack is unfinished, so yesterday may be the rest day.
export function packStreak(progress, date, {restStart = false} = {}) {
  const solved = day => gamesOn(day).every(({id}) => progress.days[day]?.[id]?.won === true);
  const week = day => offsetDay(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
  const rested = new Set();
  let count = 0;
  for (let cursor = date, first = true; ; cursor = offsetDay(cursor, -1), first = false) {
    if (solved(cursor)) { count++; continue; }
    if ((first && !restStart) || rested.has(week(cursor)) || !solved(offsetDay(cursor, -1))) break;
    rested.add(week(cursor));
  }
  return count;
}

// How a day before today went, for the week strip: "solved" (the whole pack), "part", "missed", or "" for days before
// the player's first puzzle, which aren't theirs to miss.
export function dayState(progress, date) {
  const games = gamesOn(date), won = games.filter(({id}) => progress.days[date]?.[id]?.won).length;
  if (won) return won === games.length ? "solved" : "part";
  return Object.entries(progress.days).some(([day, results]) => day <= date && Object.keys(results || {}).length) ? "missed" : "";
}

export function dayTotals(day) {
  return GAMES.reduce((total, {id}) => {
    const result = day?.[id];
    if (!result) return total;
    total.played++;
    total.won += Number(result.won);
    total.score += result.score;
    // Days saved before biscuits (Dec 2026) stored medal "cookies" instead; count them at today's rate.
    total.biscuits += result.biscuits ?? (result.won ? PACK_SOLVE + (result.medal === "Gold" ? PACK_GOLD : 0) : 0);
    return total;
  }, {played: 0, won: 0, score: 0, biscuits: 0});
}

export function leaderboard(progress, date) {
  const random = seededRandom("nt-daily-rivals-v1:" + date);
  const guests = shuffled(GUESTS, random).slice(0, 5)
    .map(([name, icon, image]) => ({id: name, name, icon, image}));
  const day = progress.days[date];
  const avatar = AVATARS.find(entry => entry.id === progress.avatar) ?? AVATARS[0];
  const rivals = [...CAST, ...guests].map((entry, index) => {
    const ability = [0.86, 0.75, 0.79, 0.72, 0.68][index] ?? (0.37 + random() * 0.49);
    let score = 0;
    // Rivals finish the puzzles you have solved, so a missed attempt never costs you places.
    for (const {id} of GAMES) {
      const round = 0.75 + random() * 0.50;
      if (day?.[id]?.won) score += Math.min(985, Math.round(1000 * ability * round));
    }
    return {...entry, score, cast: index < CAST.length, tie: random()};
  });
  return [...rivals, {...avatar, id: "you", name: "You", score: dayTotals(day).score, tie: 0.5}]
    .sort((left, right) => right.score - left.score || right.tie - left.tie)
    .map((entry, index) => ({...entry, rank: index + 1}));
}
