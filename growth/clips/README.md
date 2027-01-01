# Clip factory

Vertical (1080×1920) gameplay clips made from the games themselves, with no manual capture. Every Sunday at 21:00 UTC
`.github/workflows/clips.yml` films the coming week's clips, uploads them, and commits `growth/clips/<yyyy-ww>/manifest.json`.

## How a clip is made

1. **Demo mode**: each launch game plays itself when opened with `?demo=1` (`&level=N`, and `&theme=<id>` for Match Garden):
   - Great Flow turns the level's own solution into place, then presses Flow!.
   - Match Garden finds each pair from its deck.
   - Pawprint Pursuit runs an autopilot in Puppy mode (no hearts), taking the shortest path to each goal item and then the exit, keeping a step away from awake cats.
   - The Daily Pack clip is that day's Great Flow puzzle (`/flow/?pack=<date>&demo=1`).
   
   Demo mode swaps the browser's storage for an empty in-memory one before any game code runs (`public/color-mode.js`), so it never reads or writes a real save. Analytics and cloud save are off in demo mode, and no page links to it.
2. **`growth/scripts/clips/record.mjs`** films each demo in Chromium (432×768 at 2.5× = 1080×1920, from Chrome's own screencast frames), until the win card has shown for 3 s. A clip that
   doesn't reach the win in 40 s gets a second take, and is then left out with a warning, so one clip can't stop the week; fewer
   than 5 clips fails the run. It also draws the hook banner and the end card in the site's fonts.
3. **`growth/scripts/clips/finish.sh`** (ffmpeg) trims the play to 15–20 s, keeping the win at the end, and puts the hook line over the first 2.5 s. It then adds a 2 s end card (the cookie mark and "Play free at networktycoongames.com") and exports an H.264 MP4 (`-preset veryfast`, CRF 23, silent AAC track) and a 1080×1920 JPG thumbnail.
4. **`growth/scripts/clips/upload.py`** puts each MP4 and JPG in Firebase Storage under `clips/<yyyy-ww>/` with a download token, so each has a public link Buffer can fetch. It then writes the manifest.

## The plan

`plan.json`: each week takes 2 entries per launch game from its pool (rotating, so levels and themes change week to week)
plus one Daily Pack clip of that Monday's puzzle (post it that day, or not at all, so it doesn't spoil another day's puzzle).
Hooks and captions follow `growth/brand.md`. To change what gets filmed, edit the pools; check new entries with
`node growth/scripts/clips/record.mjs --all`.

## The manifest

`<yyyy-ww>/manifest.json` → `clips[]`, each with `video_url`, `thumbnail_url`, `game`, `hook`, `suggested_caption`,
`landing_link` (the UTM-tagged landing page for `tiktok`, `youtube` and `instagram`, as in `growth/channels.md`),
plus `level`, `theme`, `puzzle_date` and `note`.

## Run it by hand

```
npm ci && python3 scripts/build_site.py --skip-source-checks
node growth/scripts/clips/record.mjs --week 2026-52 --out /tmp/clips    # or --only flow,match
bash growth/scripts/clips/finish.sh /tmp/clips
python3 growth/scripts/clips/upload.py /tmp/clips --dry-run             # prints the manifest, uploads nothing
```
Needs ffmpeg. Without the upload secret, the workflow still films the clips and keeps them as a 14-day run artifact.

## Setup (once)

- **Secret `CLIPS_STORAGE_SA_KEY`**: a Google Cloud service account JSON key with the role **Storage Object Admin** on the
  project's Firebase Storage bucket (Firebase project `network-tycoon-gm`).
- **Optional repository variable `CLIPS_BUCKET`**: the bucket name. If it isn't set, the script tries
  `network-tycoon-gm.firebasestorage.app` and then `network-tycoon-gm.appspot.com`.
- Firebase Storage must be turned on for the project. New buckets need the Blaze (pay-as-you-go) plan.
  About 25 MB of clips a week is far inside the free usage.
