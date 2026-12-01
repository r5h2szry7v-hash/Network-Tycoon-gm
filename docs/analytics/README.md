# GA4 through Google Tag Manager

The games push five events to `window.dataLayer` from `public/analytics.js`. Tag Manager
container **GTM-TS2V39LR** (already on every page) forwards them to GA4 property
**G-7KFBVB9P6D**.

| Event | When it fires | Parameters |
|---|---|---|
| `game_start` | Once per page visit, when play starts (Flow, Match, Paws: real level start; other games: first tap or key) | `game`, `level` |
| `level_complete` | A level is won (Flow, Match, Paws) | `game`, `level`, `moves`, `seconds` |
| `session_end` | The page is hidden or closed after at least 5 s of visible play | `game`, `session_seconds` |
| `return_visit` | A player opens a game on a later calendar day than their last visit to it | `game`, `days_since_first`, `days_since_last` |
| `share` | A successful `navigator.share()` (the Phase 3 share card) | `game`, `method` |

`game` is the URL slug: `flow`, `match`, `paws`, `rescue`, `starlight`, `tinker`, `tycoon`, `rebuild`.

Players can turn analytics off on `/privacy/`; a Global Privacy Control signal does the same.
Both set `window['ga-disable-G-7KFBVB9P6D']` before Tag Manager loads.

## 1. Import the tags into Tag Manager (once)

1. tagmanager.google.com → container GTM-TS2V39LR → **Admin → Import Container**.
2. Choose `docs/analytics/gtm-ga4-network-tycoon.json`.
3. Workspace: **Existing → Default Workspace**. Import option: **Merge → Rename conflicting tags, triggers, and variables**. Confirm.
4. Check **Tags**. If a Google tag or GA4 Configuration tag for G-7KFBVB9P6D already existed, keep only one (otherwise page views count twice).

The import adds:
- **Google tag - GA4 G-7KFBVB9P6D** (All Pages) with `allow_google_signals` and `allow_ad_personalization_signals` set to `false`.
- **GA4 event - Network Tycoon game events**: event name `{{Event}}`, fired by the custom-event trigger `^(game_start|level_complete|session_end|return_visit|share)$`.
- Eight data layer variables `DLV - nt_*` that fill the event parameters.

## 2. Test before publishing

1. In Tag Manager click **Preview** and enter the branch preview URL (or the live site).
2. Start a level in Great Flow, win one, switch tabs. The Tag Assistant panel should show `game_start`, `level_complete` and `session_end` with the GA4 event tag fired.
3. GA4 → **Reports → Realtime** shows the same events within a minute.
4. Back in Tag Manager: **Submit → Publish**.

## 3. GA4 property settings (once)

- **Admin → Data collection and modification → Data collection**: Google signals **off**; ads personalization **off** for all regions.
- **Admin → Data collection and modification → Data retention**: event data **14 months** (the privacy policy says this).
- **Admin → Data display → Custom definitions**:
  - Custom dimensions (event scope): `game`, `level`, `method`, `days_since_first`, `days_since_last`
  - Custom metrics (event scope): `session_seconds` (unit: seconds), `seconds` (seconds), `moves` (standard)

Custom definitions only apply to data collected after they are created, so add them before the soft launch.

## Reading the gate metrics

- **Weekly active players per game**: Explore → Free form, dimension `game`, metric *Total users*, filter *Event name = game_start*, last 7 days.
- **Day-1 / day-7 return**: count of `return_visit` with `days_since_first` = 1 or 7, divided by new players of that game on the matching earlier day. GA4's built-in **Retention** report gives the portfolio-wide figure.
- **Average session**: average of `session_seconds` for `session_end`, by `game`.
