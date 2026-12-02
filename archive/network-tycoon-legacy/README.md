# Network Tycoon (legacy) — archived

The original Network Tycoon, before the road + Depot version replaced it on 2026-12-02.
It is kept here so it can be brought back later. **This folder is not deployed** (Firebase serves `public/` only).

| What | Where |
| --- | --- |
| The game page (one self-contained file) | `archive/network-tycoon-legacy/index.html` — identical to `index.html` on main at commit `c7f1105` |
| Git branch | `archive/network-tycoon-legacy` (main at `c7f1105`) |
| Parked ledger fix (never shipped) | branch `fix/tycoon-ledger-legacy` |

The road + Depot version was first built by patching this file; since 2026-12-02 it has its own source in `tycoon-src/`, so this copy is only an archive.

## Saves

Both versions use the same save (`localStorage['network-tycoon-prototype-v2']`) and the same settings. The road + Depot
version opens legacy saves (tested with saves from five older pages). It only adds two optional fields (`routeFinds`,
`storyCampaign.roadTips`); opening a road + Depot save in this legacy page has not been tested, so check that before resurfacing it.

## Bringing it back as a second game (for example `/tycoon-classic/`)

1. In both `.github/workflows/firebase-hosting-live.yml` and `firebase-hosting-preview.yml`, next to the step that copies `index.html` to `public/tycoon/index.html`, also copy `archive/network-tycoon-legacy/index.html` to `public/tycoon-classic/index.html` and run the same shell-injection steps on it (home menu, companions, analytics).
2. Add a card for it in `public/index.html`, an entry in `scripts/build-precache.py`, and `tycoon-classic` to the game list in `docs/analytics/README.md`.
3. Optionally merge `fix/tycoon-ledger-legacy` first (fixes a ledger mismatch that could repeat a month).

Because both pages share one save, a player switching between them plays the same company.
