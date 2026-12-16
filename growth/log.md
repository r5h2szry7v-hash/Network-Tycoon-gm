# Run log

Newest first. Every agent adds one entry per run, at the top, in this shape:

```
## YYYY-MM-DD · <agent> (Analyst / Planner / Content / Builder)
- Read: what you looked at
- Did: what you changed or drafted (with links)
- Next: what should happen next, and who does it
```

## 2026-12-16 · Builder (clips)
- Read: the clip factory request; each launch game's level data and solver.
- Did: demo mode (`?demo=1`) in Great Flow, Match Garden and Pawprint Pursuit (in-memory save, no analytics, no cloud save);
  `scripts/clips/record.mjs`, `finish.sh`, `upload.py`; `clips/plan.json` (2 clips per launch game a week plus the Daily Pack);
  the Sunday 21:00 UTC workflow `clips.yml`.
- Next: Gary adds the secret `CLIPS_STORAGE_SA_KEY`; the Content agent reviews the first manifest before anything is posted.

## 2026-12-16 · Builder
- Read: the request for growth plumbing; `public/analytics.js`, `public/share.js`, the Daily Pack share card.
- Did: set up this folder, the weekly GA4 export, UTM attribution on `game_start` and `first_win`, `share_click`,
  share links tagged `utm_source=share&utm_medium=player&utm_campaign=<game>`, landing pages at `/play/<slug>/`, sitemap entries.
- Next: Gary fills account URLs in `channels.md`, adds the GA4 secrets, re-imports the GTM file and adds three custom
  dimensions (see `docs/analytics/README.md`). The first export runs the Sunday after merge.
