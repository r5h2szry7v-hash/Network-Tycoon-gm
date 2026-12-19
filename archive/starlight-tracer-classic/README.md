# Starlight Tracer (classic tracing game): archived

The tracing version of Starlight Tracer (Dec 2026: the tracing journey, picture packs, twists, sparks and grades, Sky
Atlas, seasonal surprises, star letters, keepsakes and the first Star Puzzles screen), as it was on `main` at `090df04`.
It was replaced on Dec 19 2026 by the one-line star puzzle game in `public/starlight/`. **This folder is not served or
built**: Firebase serves `public/` only, and lint skips `archive/`.

| What | Where |
| --- | --- |
| The game (page, rules, packs, Sky Atlas, Star Puzzles) | `starlight/` (was `public/starlight/`) |
| Its tests | `tests/` (`starlight-rules`, `starlight-atlas`, `starlight-puzzles`, and the old steps from `tests/play.test.mjs` in `play-starlight-steps.mjs`) |

## Saves

Both versions use `localStorage["starlightTracer"]`. The puzzle game never deletes the tracing fields (`level`,
`highestLevel`, `stars`, `theme`, `starStyle`, `keepsakes`, `puzzles`, `atlasClaims` and the rest); it only adds `sky`.
So this page could read a save again.

## Bringing it back (for example as `/starlight-classic/`)

1. Copy `starlight/` to `public/starlight-classic/` and fix its absolute paths (`/starlight/` in `index.html`).
2. Copy its tests back to `tests/`, add them to `npm run test:unit`, and fix their `require` paths.
3. Add the page to `scripts/build-precache.py`, `scripts/size-budgets.json` and `scripts/sync-page-includes.py`.
4. `level_complete` from this page reports tracing shapes as `level` 1-4999 and Star Puzzles as 5000 + n, which now
   overlaps the new game's numbers: give one of them a new `kind` before reporting both.
