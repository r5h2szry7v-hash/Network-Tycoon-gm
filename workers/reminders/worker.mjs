// The Daily Puzzle Pack's reminder sender: a small Cloudflare Worker with a D1 database (README.md has the setup).
// Players switch a reminder on at /daily/ (public/daily/reminder.mjs). This keeps the push address their browser made, the
// hour they chose and their time zone, and nothing else: no name, no account, no scores. Every five minutes it sends an
// empty push to whoever is due; the words shown are in public/service-worker.js. Empty pushes need no encryption, so one
// signature per push service covers a whole run, well inside the free plan's limits.
const SITE = "https://networktycoongames.com";
const ORIGINS = [/^https:\/\/(www\.)?networktycoongames\.com$/, /^https:\/\/network-tycoon-gm(--[a-z0-9-]+)?\.web\.app$/];
// Only real push services, so the Worker can't be made to call any other address.
const SERVICES = [/^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
// Not exported: Cloudflare refuses a Worker whose named exports aren't functions.
const FIRST_HOUR = 7, LAST_HOUR = 21, BATCH = 40, MOST = 5000;

const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const text = value => new TextEncoder().encode(value);

// The date (YYYY-MM-DD) and hour on the clock in a time zone; throws for a zone that doesn't exist.
export function clock(tz, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit"}).formatToParts(now).map(({type, value}) => [type, value]));
  return {day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour)};
}
// A push address we would send to, or null.
export function pushAddress(value) {
  if (typeof value !== "string" || value.length > 1000) return null;
  try { const url = new URL(value); return url.protocol === "https:" && !url.port && !url.username && SERVICES.some(service => service.test(url.hostname)) ? url.href : null; } catch { return null; }
}

// The sender's signing key, made here the first time it is needed and kept in the database, so no one ever handles it.
async function signingKey(db) {
  const read = () => db.prepare("SELECT pub, jwk FROM keys WHERE id = 1").first();
  let row = await read();
  if (!row) {
    const pair = await crypto.subtle.generateKey({name: "ECDSA", namedCurve: "P-256"}, true, ["sign", "verify"]);
    const pub = b64(await crypto.subtle.exportKey("raw", pair.publicKey)), jwk = JSON.stringify(await crypto.subtle.exportKey("jwk", pair.privateKey));
    await db.prepare("INSERT OR IGNORE INTO keys (id, pub, jwk) VALUES (1, ?, ?)").bind(pub, jwk).run();
    row = await read();
  }
  return row;
}
// The Authorization header (VAPID, RFC 8292) for one push service.
async function authorization(row, audience, now) {
  const key = await crypto.subtle.importKey("jwk", JSON.parse(row.jwk), {name: "ECDSA", namedCurve: "P-256"}, false, ["sign"]);
  const head = b64(text(JSON.stringify({typ: "JWT", alg: "ES256"}))), claims = b64(text(JSON.stringify({aud: audience, exp: Math.floor(now / 1000) + 12 * 3600, sub: SITE})));
  const signature = await crypto.subtle.sign({name: "ECDSA", hash: "SHA-256"}, key, text(`${head}.${claims}`));
  return `vapid t=${head}.${claims}.${b64(signature)}, k=${row.pub}`;
}

// One run: everyone whose chosen hour it is now, who hasn't been reminded today or solved a puzzle in today's pack (packs
// turn over at midnight Eastern). At most BATCH a run; the rest are picked up by the next runs within the hour.
export async function sendDue(db, {now = new Date(), send = fetch} = {}) {
  const pack = clock("America/New_York", now).day, due = [];
  for (const {tz} of (await db.prepare("SELECT DISTINCT tz FROM reminders").all()).results) {
    if (due.length >= BATCH) break;
    const {day, hour} = clock(tz, now);
    if (hour < FIRST_HOUR || hour > LAST_HOUR) continue;
    const rows = await db.prepare("SELECT endpoint FROM reminders WHERE tz = ? AND hour = ? AND sent <> ? AND played <> ? LIMIT ?").bind(tz, hour, day, pack, BATCH - due.length).all();
    due.push(...rows.results.map(({endpoint}) => ({endpoint, day})));
  }
  const count = {sent: 0, gone: 0, failed: 0};
  if (!due.length) return count;
  const key = await signingKey(db), passes = new Map();
  for (const {endpoint} of due) { const {origin} = new URL(endpoint); if (!passes.has(origin)) passes.set(origin, await authorization(key, origin, +now)); }
  const after = await Promise.all(due.map(async ({endpoint, day}) => {
    let status = 0;
    try { status = (await send(endpoint, {method: "POST", redirect: "manual", headers: {Authorization: passes.get(new URL(endpoint).origin), TTL: "14400", Urgency: "normal", Topic: "daily-reminder"}})).status; } catch {}
    // 404 and 410: the player removed the app or blocked notifications, so the address is forgotten.
    if (status === 404 || status === 410) { count.gone++; return db.prepare("DELETE FROM reminders WHERE endpoint = ?").bind(endpoint); }
    if (status >= 200 && status < 300) { count.sent++; return db.prepare("UPDATE reminders SET sent = ? WHERE endpoint = ?").bind(day, endpoint); }
    count.failed++; console.warn("push failed", new URL(endpoint).hostname, status); return null;
  }));
  const writes = after.filter(Boolean);
  if (writes.length) await db.batch(writes);
  return count;
}

// GET /key; POST /on {endpoint, hour, tz}; POST /played {endpoint}; POST /off {endpoint}. Bodies are JSON sent as plain text.
export async function handle(request, db, now = new Date()) {
  const origin = request.headers.get("Origin") || "", allowed = ORIGINS.some(ours => ours.test(origin));
  const reply = (status, body) => new Response(JSON.stringify(body), {status, headers: {"Content-Type": "application/json", "Cache-Control": "no-store", Vary: "Origin", ...(allowed ? {"Access-Control-Allow-Origin": origin} : {})}});
  const {pathname} = new URL(request.url);
  if (!allowed) return reply(403, {error: "origin"});
  if (request.method === "GET" && pathname === "/key") return reply(200, {key: (await signingKey(db)).pub});
  if (request.method !== "POST") return reply(404, {error: "not found"});
  let body; try { const raw = await request.text(); body = raw.length < 2000 ? JSON.parse(raw) : null; } catch {}
  const endpoint = pushAddress(body?.endpoint);
  if (!endpoint) return reply(400, {error: "endpoint"});
  if (pathname === "/off") { await db.prepare("DELETE FROM reminders WHERE endpoint = ?").bind(endpoint).run(); return reply(200, {ok: true}); }
  if (pathname === "/played") { await db.prepare("UPDATE reminders SET played = ? WHERE endpoint = ?").bind(clock("America/New_York", now).day, endpoint).run(); return reply(200, {ok: true}); }
  if (pathname !== "/on") return reply(404, {error: "not found"});
  const {hour, tz} = body;
  if (!Number.isInteger(hour) || hour < FIRST_HOUR || hour > LAST_HOUR) return reply(400, {error: "hour"});
  try { if (typeof tz !== "string" || tz.length > 64) throw 0; clock(tz, now); } catch { return reply(400, {error: "tz"}); }
  if ((await db.prepare("SELECT COUNT(*) AS n FROM reminders WHERE endpoint <> ?").bind(endpoint).first()).n >= MOST) return reply(503, {error: "full"});
  await db.prepare("INSERT INTO reminders (endpoint, hour, tz) VALUES (?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET hour = excluded.hour, tz = excluded.tz").bind(endpoint, hour, tz).run();
  return reply(200, {ok: true});
}

export default {
  fetch: (request, env) => handle(request, env.DB),
  scheduled: async (event, env) => { const count = await sendDue(env.DB); if (count.sent || count.gone || count.failed) console.log("reminders", JSON.stringify(count)); }
};
