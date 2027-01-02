// The daily reminder's sender (workers/reminders/worker.mjs), against SQLite standing in for Cloudflare's D1.
import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import * as worker from "../workers/reminders/worker.mjs";

const {handle, pushAddress, sendDue} = worker, BATCH = 40; // BATCH as in worker.mjs

const APPLE = "https://web.push.apple.com/abc", GOOGLE = "https://fcm.googleapis.com/fcm/send/abc", NY = "America/New_York";
const SIX_PM = new Date("2027-01-04T23:05:00Z"); // 6:05 PM Eastern, 3:05 PM Pacific

function database() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync(new URL("../workers/reminders/schema.sql", import.meta.url), "utf8"));
  const prepare = (query, args = []) => ({
    bind: (...next) => prepare(query, next), first: async () => sql.prepare(query).get(...args) ?? null,
    all: async () => ({results: sql.prepare(query).all(...args)}), run: async () => sql.prepare(query).run(...args)
  });
  return {prepare, batch: list => Promise.all(list.map(statement => statement.run())), rows: () => sql.prepare("SELECT * FROM reminders ORDER BY endpoint").all().map(row => ({...row}))};
}
const post = (db, path, body, {origin = "https://networktycoongames.com", now = SIX_PM} = {}) =>
  handle(new Request("https://reminders.networktycoongames.com" + path, {method: "POST", body: JSON.stringify(body), headers: {Origin: origin}}), db, now);
function pusher(status = 201) { const calls = []; return {calls, send: async (url, options) => { calls.push({url, ...options}); return {status: typeof status === "function" ? status(url) : status}; }}; }

test("a reminder goes out once, in the chosen hour of the player's own time zone", async () => {
  const db = database(), push = pusher();
  assert.equal((await post(db, "/on", {endpoint: APPLE, hour: 18, tz: NY})).status, 200);
  assert.equal((await post(db, "/on", {endpoint: GOOGLE, hour: 18, tz: "America/Los_Angeles"})).status, 200);
  assert.deepEqual(await sendDue(db, {now: SIX_PM, send: push.send}), {sent: 1, gone: 0, failed: 0});
  assert.equal(push.calls[0].url, APPLE);
  assert.equal(push.calls[0].body, undefined, "the push carries nothing");
  await sendDue(db, {now: new Date(+SIX_PM + 3e5), send: push.send});
  assert.equal(push.calls.length, 1, "not twice in a day");
  await sendDue(db, {now: new Date(+SIX_PM + 3 * 36e5), send: push.send});
  assert.deepEqual(push.calls.map(call => call.url), [APPLE, GOOGLE]);
  await sendDue(db, {now: new Date(+SIX_PM + 864e5), send: push.send});
  assert.equal(push.calls.length, 3, "again the next day");
});

test("no reminder on a day the player has already solved a puzzle, or after it is turned off", async () => {
  const db = database(), push = pusher();
  await post(db, "/on", {endpoint: APPLE, hour: 18, tz: NY});
  await post(db, "/played", {endpoint: APPLE});
  await post(db, "/on", {endpoint: APPLE, hour: 18, tz: NY});
  await sendDue(db, {now: SIX_PM, send: push.send});
  assert.equal(push.calls.length, 0);
  await sendDue(db, {now: new Date(+SIX_PM + 864e5), send: push.send});
  assert.equal(push.calls.length, 1);
  await post(db, "/off", {endpoint: APPLE});
  assert.deepEqual(db.rows(), []);
});

test("the signature is one a push service accepts, and the key stays the same", async () => {
  const db = database(), push = pusher();
  const key = async () => (await (await handle(new Request("https://r/key", {headers: {Origin: "https://networktycoongames.com"}}), db)).json()).key;
  const pub = await key();
  assert.equal(await key(), pub);
  await post(db, "/on", {endpoint: APPLE, hour: 18, tz: NY});
  await sendDue(db, {now: SIX_PM, send: push.send});
  const [, head, claims, signature, k] = push.calls[0].headers.Authorization.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/);
  assert.equal(k, pub);
  const said = JSON.parse(Buffer.from(claims, "base64url"));
  assert.equal(said.aud, "https://web.push.apple.com");
  assert.ok(said.exp > SIX_PM / 1000 && said.exp <= SIX_PM / 1000 + 86400);
  const verifier = await crypto.subtle.importKey("raw", Buffer.from(pub, "base64url"), {name: "ECDSA", namedCurve: "P-256"}, false, ["verify"]);
  assert.ok(await crypto.subtle.verify({name: "ECDSA", hash: "SHA-256"}, verifier, Buffer.from(signature, "base64url"), Buffer.from(`${head}.${claims}`)));
});

test("dead addresses are forgotten, and a failed send is tried again", async () => {
  const db = database();
  await post(db, "/on", {endpoint: APPLE, hour: 18, tz: NY});
  await post(db, "/on", {endpoint: GOOGLE, hour: 18, tz: NY});
  assert.deepEqual(await sendDue(db, {now: SIX_PM, send: pusher(url => url === APPLE ? 410 : 500).send}), {sent: 0, gone: 1, failed: 1});
  assert.deepEqual(db.rows().map(row => [row.endpoint, row.sent]), [[GOOGLE, ""]]);
  assert.equal((await sendDue(db, {now: SIX_PM, send: pusher().send})).sent, 1);
});

test("a run sends at most one batch, and the next run sends the rest", async () => {
  const db = database(), push = pusher();
  for (let i = 0; i < BATCH + 5; i++) await post(db, "/on", {endpoint: APPLE + i, hour: 18, tz: NY});
  assert.equal((await sendDue(db, {now: SIX_PM, send: push.send})).sent, BATCH);
  assert.equal((await sendDue(db, {now: SIX_PM, send: push.send})).sent, 5);
});

test("the Worker exports only functions and its handlers, or Cloudflare refuses it", () => {
  for (const [name, value] of Object.entries(worker)) if (name !== "default") assert.equal(typeof value, "function", name);
  assert.deepEqual(Object.keys(worker.default), ["fetch", "scheduled"]);
});

test("only our pages, real push services and sensible times are accepted", async () => {
  const db = database(), good = {endpoint: APPLE, hour: 18, tz: NY};
  assert.equal((await post(db, "/on", good, {origin: "https://example.com"})).status, 403);
  assert.equal((await post(db, "/on", good, {origin: "https://network-tycoon-gm--pr9-abc.web.app"})).status, 200);
  for (const bad of ["http://web.push.apple.com/a", "https://example.com/a", "https://push.apple.com.example.com/", "https://web.push.apple.com:8443/a", "", null]) assert.equal(pushAddress(bad), null, String(bad));
  for (const change of [{hour: 3}, {hour: "18"}, {tz: "Mars/Base"}, {tz: 5}, {endpoint: "https://example.com/"}]) assert.equal((await post(db, "/on", {...good, ...change})).status, 400, JSON.stringify(change));
});
