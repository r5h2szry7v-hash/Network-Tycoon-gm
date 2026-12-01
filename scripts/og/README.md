# Link-preview images

`public/og/*.jpg` are the 1200×630 images shown when a game link is shared.
To regenerate after a game's home screen changes:

1. Build the site and serve `public/` on http://127.0.0.1:8768 (`python3 -m http.server 8768`).
2. `python3 scripts/og/capture-screens.py` takes a phone-size screenshot of each game.
3. `python3 scripts/og/compose-previews.py` lays each one out with the title and saves `scripts/og/out/<game>.jpg`.
4. Copy the results into `public/og/`.

Both scripts need Playwright with Chromium (`pip install playwright && playwright install chromium`).
