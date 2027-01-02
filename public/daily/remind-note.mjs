// The daily reminder's saved state and its messages to the sender: the small part every pack game loads (reminder.mjs has the switch).
export const SENDER = "https://reminders.networktycoongames.com";
const KEY = "nt-reminder";

// This device's reminder, {endpoint, hour, tz, played}, or null while it is off.
export function saved() { try { const r = JSON.parse(localStorage.getItem(KEY)); return r?.endpoint ? r : null; } catch { return null; } }
export function keep(reminder) { try { if (reminder) localStorage.setItem(KEY, JSON.stringify(reminder)); else localStorage.removeItem(KEY); } catch {} }
// Plain text keeps it a simple request, so it can still go out while the page is closing.
export async function tell(path, body) {
  const reply = await fetch(SENDER + path, {method: "POST", body: JSON.stringify(body), keepalive: true});
  if (!reply.ok) throw new Error(`Reminder sender: ${reply.status}`);
}
// A puzzle was solved in today's pack: no reminder is needed today. Called by the pack page and by native.js.
export async function notePlayed(date) {
  const reminder = saved();
  if (!reminder || reminder.played === date) return;
  try { await tell("/played", {endpoint: reminder.endpoint}); const now = saved(); if (now) keep({...now, played: date}); } catch {}
}
