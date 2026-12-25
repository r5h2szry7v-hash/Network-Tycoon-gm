// firestore.rules against the Firestore emulator: players reach only their own saves and settings, and
// only in the shape public/cloud-save.js and public/portfolio-shell.js write.
//
//   npm run test:rules   (starts the emulator with a pinned firebase-tools; needs Java)
import assert from "node:assert/strict";
import {existsSync, readdirSync, readFileSync} from "node:fs";
import test from "node:test";
import {assertFails, assertSucceeds, initializeTestEnvironment} from "@firebase/rules-unit-testing";
import {deleteDoc, doc, getDoc, getDocs, collection, serverTimestamp, setDoc} from "firebase/firestore";

const root = new URL("..", import.meta.url);
const rules = readFileSync(new URL("firestore.rules", root), "utf8");
const cloudSave = readFileSync(new URL("public/cloud-save.js", root), "utf8");
const dailyId = readFileSync(new URL("public/daily/progress.mjs", root), "utf8").match(/CLOUD_ID\s*=\s*"(\w+)"/)?.[1];

// The same document cloud-save.js writes (cloudDocument) and the portfolio shell's settings.
const save = (gameId, extra = {}) => ({schemaVersion: 1, gameId, payload: {key: "value"}, updatedAtMs: 1764900000000,
  updatedAt: serverTimestamp(), ...extra});
const settings = (extra = {}) => ({schemaVersion: 1, settings: {colorMode: "dark"}, updatedAtMs: 1764900000000,
  updatedAt: serverTimestamp(), ...extra});

let env;
test.before(async () => {
  env = await initializeTestEnvironment({projectId: "demo-network-tycoon", firestore: {rules}});
});
test.after(async () => { await env?.cleanup(); });
test.beforeEach(async () => { await env.clearFirestore(); });

const as = uid => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const seed = (path, data) => env.withSecurityRulesDisabled(context => setDoc(doc(context.firestore(), path), data));

test("every game cloud-save.js syncs is allowed by the rules, and no other", () => {
  const block = cloudSave.match(/const gameStorage = \{([\s\S]*?)\n\};/)[1];
  const synced = [...block.matchAll(/^ {2}(\w+):/gm)].map(m => m[1]).concat(dailyId).sort();
  for (const list of rules.matchAll(/gameId in \[([^\]]+)\]/g)) {
    const allowed = [...list[1].matchAll(/'(\w+)'/g)].map(m => m[1]).sort();
    assert.deepEqual(allowed, synced);
  }
});

// A game page can also hand cloud-save.js its own ID and keys (Network Tycoon 2 and the new Tinker Factory do). The rules must know
// that ID too, or signed-in saves are refused and only the player's device keeps them.
test("every game page that offers account saving uses an ID the rules allow", () => {
  const allowed = new Set([...rules.match(/gameId in \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1])), offered = [];
  for (const dir of readdirSync(new URL("public/", root))) {
    const page = new URL(`public/${dir}/index.html`, root);
    if (existsSync(page)) for (const m of readFileSync(page, "utf8").matchAll(/mountPortfolioShell\(\{[^}]*?\bgameId:\s*"(\w+)"/g)) offered.push(m[1]);
  }
  assert.ok(offered.includes("networkTycoon2") && offered.includes("tinkerFactory2"), "the pages were read");
  assert.deepEqual(offered.filter(id => !allowed.has(id)), []);
});

test("a player can write, read and delete their own save for every game", async () => {
  const ids = [...rules.match(/gameId in \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  const db = as("alice");
  for (const id of ids) {
    await assertSucceeds(setDoc(doc(db, `users/alice/saves/${id}`), save(id)));
    await assertSucceeds(getDoc(doc(db, `users/alice/saves/${id}`)));
  }
  await assertSucceeds(deleteDoc(doc(db, "users/alice/saves/matchGarden")));
});

test("nobody else can read, write, list or delete a player's saves", async () => {
  await seed("users/alice/saves/matchGarden", save("matchGarden"));
  for (const db of [as("bob"), as(null)]) {
    await assertFails(getDoc(doc(db, "users/alice/saves/matchGarden")));
    await assertFails(setDoc(doc(db, "users/alice/saves/matchGarden"), save("matchGarden")));
    await assertFails(deleteDoc(doc(db, "users/alice/saves/matchGarden")));
  }
  await assertFails(getDocs(collection(as("alice"), "users/alice/saves")));  // not even the owner can list
});

test("saves must have exactly the expected shape", async () => {
  const db = as("alice");
  const path = "users/alice/saves/matchGarden";
  await assertFails(setDoc(doc(db, "users/alice/saves/someOtherGame"), save("someOtherGame")));
  await assertFails(setDoc(doc(db, path), save("tinkerFactory")));            // gameId must match the path
  await assertFails(setDoc(doc(db, path), save("matchGarden", {schemaVersion: 2})));
  await assertFails(setDoc(doc(db, path), save("matchGarden", {payload: "not a map"})));
  await assertFails(setDoc(doc(db, path), save("matchGarden", {updatedAtMs: "today"})));
  await assertFails(setDoc(doc(db, path), save("matchGarden", {updatedAtMs: 1.5})));
  await assertFails(setDoc(doc(db, path), save("matchGarden", {email: "player@example.com"})));  // no extra fields
  await assertSucceeds(setDoc(doc(db, path), save("matchGarden")));
});

test("portfolio settings: owner only, one document, expected shape", async () => {
  const db = as("alice");
  await assertSucceeds(setDoc(doc(db, "users/alice/settings/portfolio"), settings()));
  await assertSucceeds(getDoc(doc(db, "users/alice/settings/portfolio")));
  await assertFails(setDoc(doc(db, "users/alice/settings/other"), settings()));
  await assertFails(setDoc(doc(db, "users/alice/settings/portfolio"), settings({settings: "dark"})));
  await assertFails(setDoc(doc(db, "users/alice/settings/portfolio"), settings({extra: true})));
  await assertFails(getDocs(collection(db, "users/alice/settings")));
  for (const other of [as("bob"), as(null)]) {
    await assertFails(getDoc(doc(other, "users/alice/settings/portfolio")));
    await assertFails(setDoc(doc(other, "users/alice/settings/portfolio"), settings()));
  }
  await assertSucceeds(deleteDoc(doc(db, "users/alice/settings/portfolio")));
});

test("everything outside saves and settings is closed", async () => {
  const db = as("alice");
  await assertFails(setDoc(doc(db, "users/alice"), {name: "Alice"}));
  await assertFails(getDoc(doc(db, "users/alice")));
  await assertFails(setDoc(doc(db, "leaderboard/today"), {score: 1}));
  await assertFails(getDocs(collection(db, "users")));
});
