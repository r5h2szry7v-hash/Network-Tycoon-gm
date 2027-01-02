# Daily reminder sender

The Daily Puzzle Pack's optional reminder ("Today's puzzles are ready"). The switch is on `/daily/`
(`public/daily/reminder.mjs`), the notification's words are in `public/service-worker.js` (`push`), and this Cloudflare
Worker sends it.

- **Worker** `network-tycoon-reminders`, at `reminders.networktycoongames.com`, on the free plan.
- **Database** D1 `network-tycoon-reminders`, bound as `DB`, tables in `schema.sql`. It holds the push address, hour and time
  zone for each reminder, and the sender's signing key. **Don't empty the `keys` table**: a new key stops every reminder
  until each player opens the pack page again.
- **Schedule** `*/5 * * * *`. Each run sends at most 40, to players whose chosen hour it is, who haven't solved a
  puzzle today. Choosing the current hour sends within about five minutes, which is the quick way to test.
- **Not deployed by GitHub.** After changing `worker.mjs`, upload it again (Claude with the Cloudflare connector, or the
  Cloudflare dashboard: Workers & Pages → network-tycoon-reminders → Edit code).
- **Tests:** `node --test tests/reminders.test.mjs` (the sender, against SQLite) and "daily reminder" in
  `tools/daily-puzzle-pack/browser.test.mjs` (the switch and the notification).

iPhone and iPad need iOS 16.4 or later and the site opened from the Home Screen; the page explains how. To switch the
whole thing off, remove the Worker's schedule.
