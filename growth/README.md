# growth/: the AI-run marketing proof of concept

This folder is the working notebook for a small marketing test run by AI agents, with Gary approving.
It lives at the repo root and is **never deployed**: Firebase Hosting serves only `dist/`, which is built from `public/`.

## Files

| File | What it holds | Who writes it |
|---|---|---|
| `README.md` | This page: the folder's purpose and the rules | Gary (or an agent, in a PR) |
| `log.md` | Dated run log, newest first | **Every agent, one entry per run** |
| `scorecard.md` | Weekly numbers and what they mean | Analyst agent, each Monday |
| `experiments.md` | One row per experiment: id, hypothesis, change, start date, metric, result | Planner agent adds rows; Analyst fills `result` |
| `channels.md` | Account links per channel and the exact UTM link to post | Gary fills account URLs; Planner keeps the links |
| `brand.md` | Voice, characters, the cookie network mark, one-line hooks | Gary approves changes; Content agent reads it before every post |
| `data/ga4_weekly.csv` | One row per game per week | `.github/workflows/ga4-export.yml` only (Mondays 09:15 UTC, for the week that ended Sunday) |
| `data/ga4_sources.csv` | Sessions and users by source / medium per game per week | `.github/workflows/ga4-export.yml` only |
| `clips/plan.json` | Which levels, themes and hooks get filmed each week | Planner agent (Content agent may edit hooks) |
| `clips/<yyyy-ww>/manifest.json` | The week's clips: video and thumbnail links, hook, caption, landing links | `.github/workflows/clips.yml` only (Sundays 21:00 UTC) |
| `scripts/clips/` | The clip factory: `record.mjs`, `finish.sh`, `upload.py` (see `clips/README.md`) | Builder agent, in a PR |
| `scripts/ga4_export.py` | The export the workflow runs (with tests in `test_ga4_export.py`) | Builder agent, in a PR |

## The agents

- **Analyst** reads `data/*.csv`, fills `scorecard.md` for the week and the `result` column of finished experiments.
- **Planner** reads the scorecard, picks at most two new experiments a week, adds them to `experiments.md`, and keeps `channels.md` links correct.
- **Content** writes posts and captions in the voice in `brand.md`, always with the channel's link from `channels.md`. It drafts; Gary (or a scheduling tool he approves) posts.
- **Builder** makes site changes (landing pages, share copy) on a branch with a PR and a preview link. It never merges: Gary says "merge".

## Rules for every agent

1. Append one entry to the top of `log.md` per run: date, agent, what you read, what you did, what's next.
2. Use only the links in `channels.md`, so every visit is counted. Never invent a new `utm_source`.
3. Follow `brand.md`. The games are for everyone; never aim ads or posts at children.
4. Don't change numbers in `data/`; the workflow owns them.
5. No player data leaves GA4 reports: no names, emails or IDs in this folder.

## Measuring

- Links carry `utm_source`, `utm_medium` and `utm_campaign`. The site keeps them for 30 days and adds them to the
  `game_start` and `first_win` events (`public/analytics.js`), so a visit today and a win tomorrow still count.
- Player shares carry `utm_source=share&utm_medium=player&utm_campaign=<game>`; taps on Share send `share_click`.
- `first_win_rate` = players with a `first_win` / new players of that game. `returning_rate` = players with a `return_visit` / players.

## Setting up the weekly export (once)

1. Google Cloud console: create a service account (no roles needed) and a JSON key; enable the **Google Analytics Data API**.
2. GA4 Admin → Property access management: add the service account's email as **Viewer**.
3. GitHub → Settings → Secrets and variables → Actions: add `GA4_SA_KEY` (the whole JSON file) and `GA4_PROPERTY_ID` (the numeric property id from GA4 Admin → Property details, not `G-7KFBVB9P6D`).
4. Actions → **GA4 weekly export** → Run workflow, to test it. Without the secrets it finishes green and says what's missing.
