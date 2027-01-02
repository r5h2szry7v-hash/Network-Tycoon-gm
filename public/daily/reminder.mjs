// The optional daily reminder: a switch and an hour on the pack page. The sender is workers/reminders/ (its README has the
// whole picture) and the notification itself is shown by service-worker.js.
import {SENDER, keep, saved, tell} from "./remind-note.mjs";

const FIRST = 7, LAST = 21, USUAL = 18;
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";

const bytes = key => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
// This browser's push address, made now if it has none (or has one made for an older signing key).
async function address() {
  const reply = await fetch(SENDER + "/key");
  if (!reply.ok) throw new Error(`Reminder sender: ${reply.status}`);
  const key = bytes((await reply.json()).key), {pushManager} = await navigator.serviceWorker.ready;
  let push = await pushManager.getSubscription();
  const made = push?.options?.applicationServerKey && new Uint8Array(push.options.applicationServerKey);
  if (made && String(made) !== String(key)) { await push.unsubscribe(); push = null; }
  return (push ?? await pushManager.subscribe({userVisibleOnly: true, applicationServerKey: key})).endpoint;
}

// Draws the card into `card`. `track(how)` reports a change: "on", "off", "blocked" or "install".
export function showReminder(card, track = () => {}) {
  if (window.NTApp) return; // the Android app has no web push
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const able = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!able && !(apple && !installed)) return;
  const hours = Array.from({length: LAST - FIRST + 1}, (_, i) => FIRST + i), said = h => new Intl.DateTimeFormat("en-US", {hour: "numeric", timeZone: "UTC"}).format(Date.UTC(2026, 0, 1, h));
  card.innerHTML = `<img src="/daily/art/pooch.webp" alt="" width="58" height="58"><div class="dp-remind-copy"><h3 id="daily-remind-title">Daily reminder</h3><p id="daily-remind-note" role="status"></p></div>
    <button type="button" class="dp-switch" role="switch" aria-labelledby="daily-remind-title" aria-describedby="daily-remind-note"><span aria-hidden="true"></span></button>
    <label class="dp-remind-time" hidden>Remind me around <select>${hours.map(h => `<option value="${h}">${said(h)}</option>`).join("")}</select></label>
    <ol class="dp-remind-steps" hidden><li>Tap <b>Share</b> in Safari, then <b>Add to Home Screen</b>.</li><li>Open <b>Network Tycoon</b> from your Home Screen.</li><li>Come back to the Daily Puzzle Pack and turn this on.</li><li class="dp-remind-tip">To bring your progress along, sign in to cloud save here and there.</li></ol>`;
  const button = card.querySelector("button"), note = card.querySelector("#daily-remind-note"), time = card.querySelector(".dp-remind-time"), select = time.querySelector("select"), steps = card.querySelector("ol");
  const draw = message => {
    const reminder = saved();
    button.setAttribute("aria-checked", String(!!reminder)); time.hidden = !reminder;
    select.value = String(reminder?.hour ?? USUAL);
    note.textContent = message ?? (reminder ? "On. We’ll skip any day you’ve already solved a puzzle." : "Get a nudge from Pooch when you haven’t played yet.");
  };
  const BLOCKED = "Notifications are blocked. Allow them for this site in your device’s settings, then try again.";
  // One change at a time: the switch and the hour wait while one is being saved.
  const change = async work => { button.disabled = select.disabled = true; let message; try { message = await work(); } catch { message = "That didn’t work. Check your connection and try again."; } button.disabled = select.disabled = false; draw(message); };
  const turnOn = async hour => {
    const endpoint = await address(), tz = zone();
    await tell("/on", {endpoint, hour, tz});
    keep({endpoint, hour, tz, played: saved()?.endpoint === endpoint ? saved().played : undefined});
  };
  button.addEventListener("click", () => {
    if (!able) { steps.hidden = !steps.hidden; if (!steps.hidden) track("install"); draw(steps.hidden ? undefined : "On iPhone and iPad, reminders work from your Home Screen:"); return; }
    change(async () => {
      const reminder = saved();
      if (reminder) {
        keep(null);
        // The address stops working here first, so the sender forgets it even if this message never arrives.
        await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe();
        tell("/off", {endpoint: reminder.endpoint}).catch(() => {});
        track("off"); return "Reminders are off.";
      }
      const answer = await Notification.requestPermission();
      if (answer !== "granted") { if (answer === "denied") track("blocked"); return answer === "denied" ? BLOCKED : undefined; }
      await turnOn(Number(select.value)); track("on");
      card.dispatchEvent(new Event("reminder:on"));
    });
  });
  select.addEventListener("change", () => change(() => turnOn(Number(select.value))));
  draw(); card.hidden = false;
  // Keep a reminder that is on working: notifications since blocked, a new address from the browser, or a new time zone.
  const reminder = saved();
  if (reminder && able) (async () => {
    if (Notification.permission === "denied") { keep(null); draw(BLOCKED); return; }
    const push = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (push?.endpoint !== reminder.endpoint || reminder.tz !== zone()) { await turnOn(reminder.hour); draw(); }
  })().catch(() => {});
}
