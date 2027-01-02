# GA4 through Google Tag Manager

The games push the events below to `window.dataLayer` from `public/analytics.js`. Tag Manager
container **GTM-TS2V39LR** (already on every page) forwards them to GA4 property
**G-7KFBVB9P6D**.

| Event | When it fires | Parameters |
|---|---|---|
| `game_start` | Once per page visit, when play starts (Flow, Match, Paws, Twinkle Tangle: real level start; other games: first tap or key). Also carries `utm_source`, `utm_medium`, `utm_campaign` from the last tagged link that opened the site on this device (kept 30 days) | `game`, `level`, `utm_source`, `utm_medium`, `utm_campaign` |
| `level_start` | Twinkle Tangle: the first lantern touched on a level (so a level only counts once it is played); `par` is the move count for 3 paws. Starlight (one-line star puzzles since Dec 19 2026): a puzzle is shown, with `level` 5000 + puzzle number and `kind` its twist (`plain`, `bright`, `comet`, `wormhole` or `mixed`) Network Tycoon 2 (since Dec 23 2026): `mode` is `town` or `daily`; a daily town's `level` is 1000 + days since Dec 21 2026 | `game`, `level`, `mode`, `par`, `kind` (Starlight) |
| `level_complete` | A level is won (Flow, Match, Paws, Tinker, Starlight, Rescue). Rescue (since Dec 22 2026, 12 numbered trails a world): `level` is 100 × world number + trail (Moonlight Meadow 3 is 103), except that the first two trails of the first four worlds keep their old numbers 1 to 8; `how` is `clean` or `hint` (a hint or scan was used). Its own daily trail sends `level` 1 with `kind` `replay`, and so do free trails, with `how` `free`. Every win also pays Treats in `public/treats.js`, even with analytics off. Starlight (since Dec 19 2026): `level` is 5000 + puzzle number, `moves` is undos (Start over counts one), `how` is `clean` or `hint` (any hint used), `kind` is the twist. Before Dec 19 Starlight sent tracing shapes as `level` 1-4999 with `how` `stars1`-`stars3`, and Star Puzzles as 5000 + n with `mode` `puzzle` (the puzzle order changed with the rebuild). Tinker: `moves` is how many times Run was pressed on that level, `seconds` is time since the board was shown this visit, `kind` is `first` (first clear) or `replay`. Twinkle Tangle: `moves` is lantern drags, `seconds` is from the first lantern touched, `paws` is 1-3, `par` is the move count for 3 paws, `kind` is `first` or `replay`, `how` is `solo` or `hint` (since Dec 22 2026). Tinker also sends `how` (`solo` or `hint`) and `attempts`, the tries it took (since Dec 22 2026) Network Tycoon 2: `mode` as in `level_start`, and `goal` `wish-<kind>` when the level's wish was granted | `game`, `level`, `moves`, `seconds`, `kind` (Tinker, Twinkle Tangle), `paws`, `par` (Twinkle Tangle) |
| `level_fail` | Paws: a maze is lost (the last heart goes). `seconds` is the time played on that maze. Starlight: a puzzle left with lines drawn but unsolved (another puzzle opened, or the page closed), with `how` `left`, `moves` (undos) and `kind`; before Dec 19 2026, `how` `slips` was a missed tracing shape | `game`, `level`, `seconds`, `how` (Starlight) |
| `hint_used` | Twinkle Tangle: Mack's hint button shows a step. `kind` is `lantern` (drag one lantern to a spot) or `bow` (tap a bow); `how` is `level` or `daily` (the Midnight Knot, `level` 0) | `game`, `level`, `kind`, `how` |
| `daily_played` | Twinkle Tangle's Midnight Knot (one puzzle a day): `kind` is `start` (first lantern touched), `complete` (solved for the first time that day) or `replay` (solved again the same day). `streak` is nights in a row: before this one on `start`, including it on `complete` | `game`, `kind`, `streak`; on `complete` and `replay` also `moves`, `seconds`, `paws`, `par` |
| `daily_pack` | Daily Puzzle Pack. `kind` is `open` (the pack page, once per browser tab a day), `start` (a pack game opened that isn't solved yet; `how` is `home` when the home screen's Today card opened it), `solve` or `miss` (a pack game won or lost; a game already solved that day sends nothing), or `complete` (the solve that finished the whole pack, sent right after its `solve`). `share` is today's result shared from the pack page (`how` is `native` for the share sheet or `copy` for the clipboard; also carries `streak`). `reminder` is the daily reminder's switch (`how` is `on`, `off`, `blocked` when the player refused notifications, or `install` when an iPhone player opened the Home Screen steps). `level` is the pack's difficulty, 1 (Monday, Easy) to 7 (Sunday, Maximum). `game` is `daily` on `open` and otherwise the pack game (`match`, `tinker`, `paws`, `flow`, `rescue`, `tangle`). `attempts` counts tries at that game today, this one included; `how` is the medal on a solve (`gold`, `silver`, `bronze`), and on `open` the home button that opened the pack (`home` for the Today card that leads home on return visits, `hud` for the Daily button in the corner, `reminder` for a tap on the daily reminder's notification; left out otherwise); `streak` is days in a row with a pack puzzle solved (until 2026-12-25, with the whole pack solved; on `open`: through today if one is solved, else through yesterday). A Midnight Knot solved in Twinkle Tangle itself on the same day also counts as the pack's `tangle` solve | `game`, `kind`, `level`; on `solve` and `miss` also `attempts`, on `solve` `how`, on `open` and `complete` `streak`, on `open` `how` when opened from home |
| `outfit_bought` | Twinkle Tangle wardrobe: an outfit bought with treats. `kind` is the outfit (`bandana`, `bowtie`, `bell`, `scarf`, `specs`, `glasses`, `party`, `lantern`, `crown`), `how` is the pup it went on (`mack` or `pooch`) | `game`, `kind`, `how` |
| `session_end` | The page is hidden or closed after at least 5 s of visible play | `game`, `session_seconds` |
| `return_visit` | A player opens a game on a later calendar day than their last visit to it | `game`, `days_since_first`, `days_since_last` |
| `share` | A share from any game: the top bar's Share (the page link) or the Share button on a win strip (a line like "I just cleared level 3 in Match Garden!"). `method` is `native` (share sheet) or `copy` (link copied); `kind` is `win` for a win-strip share | `game`, `method`, `kind` on a win share |
| `share_click` | Any Share button is tapped, before the player picks where to send it (so it also counts shares the player backs out of). `kind` is `win` (the win strip), `page` (a game's own Share link) or `daily` (the Daily Pack result card). Shared links carry `utm_source=share`, `utm_medium=player`, `utm_campaign=<game>` | `game`, `kind` |
| `first_win` | The first level a player wins in a game on this device (sent right after that `level_complete`, once per game). Players who had already visited that game before 2026-12-17 are marked without sending, so old saves don't count. `seconds` is the time since `game_start`. Also carries the `utm_*` values below | `game`, `level`, `seconds`, `utm_source`, `utm_medium`, `utm_campaign` |
| `month_reached` | Network Tycoon reaches month 1, 2, 3, 6, 12, 18, 24, 36, 48, 60, 84, 120, then every 60 | `game`, `month`, `scenario`, `mode`, `stage` |
| `career_stage` | Network Tycoon company promoted (stage 1 Local ISP … 4 Network Empire) | `game`, `stage`, `month`, `scenario`, `mode` |
| `goal_reached` | Network Tycoon goal met: `chapter_N` (Story Chapters), `victory_<track>`, `ceo_<challenge>`. Starlight since Dec 19 2026: a chapter's finale solved for the first time, `goal` `chapter-1` to `chapter-6` (pays a 30-biscuit chapter reward once). Critter Rescue since Dec 22 2026: all 12 trails of a world cleared, `goal` `world-1` to `world-8` (pays 30 biscuits once). The Daily Pack page (`game` `daily`) since Dec 25 2026: a month's stamp page filled, `goal` `stamps-1` to `stamps-12` (gives a closet piece). The home map sends `road-<chapter>` and `road-<chapter>-<game>` for the story, and `favor` for a daily favor paid (`streak` = favors done in all). Starlight before Dec 19 2026: a Sky Atlas region finished, `goal` `atlas-1` to `atlas-6` | `game`, `goal`, `month`, `scenario`, `mode`, `stage` |
| `bankruptcy` | Network Tycoon company goes bankrupt | `game`, `month`, `scenario`, `mode`, `stage` |
| `year_plan` | Network Tycoon Year in Review closed at a year end: `plan` is `growth`, `savings`, `neighbors`, or `none` (closed without picking); `year` is the year just finished | `game`, `year`, `plan`, `month`, `scenario`, `mode`, `stage` |
| `depot_visit` | Network Tycoon player leaves the Depot for the road. `seconds` is time spent at the Depot; `changes` is how many lines "This month's plan" showed | `game`, `seconds`, `changes`, `month`, `scenario`, `mode`, `stage` |
| `depot_room` | A Depot room is opened: `kind` is `build`, `money`, `people` or `company`; since the Journey's Phase 4 the Depot has three tabs and this fires when one is picked: `build`, `crew` or `money` | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `road_choice` | A tray choice is handled. `how` is `player` (opened from the tray or Needs you) or `mack` (Mack's safe default at month's end); `kind` is the choice type (`storm`, `failure`, `competitor`, `opportunity`, `housing`, `contract`, `grant`, `labor`, `downturn`, `offer`, `recruit`, `infra`, `speed`, `recovery`, `acq`, `facility`, `billboard`, `letter` (a neighbor's letter was opened)); on the Journey also `bid` (a territory bid stop, Phase 4) | `game`, `kind`, `how`, `month`, `scenario`, `mode`, `stage` |
| `road_action` | A button on a road action card is used: `kind` is `decide`, `fix`, `tuneup`, `rush` (rush an outage repair), `wrench`, `rival`, `build`, `room`, `depot`, `billboard`, `letter` (a fix button on a neighbor's letter), or the recap: `recap` (shown on return), `recap_open` (from the Home menu), `recap_skip`, `recap_done` (Let's roll), or the Journey switch in Settings: `journey_on`, `journey_off`, or the Journey's story (Phase 3): `act_1_done` to `act_4_done` (an act ends on the road), `story_done` (the last act ends), `story_free` (the player leaves the story for free build at the end of Act 1), or `journal` (the Journal is opened, Phase 4) | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `road_find` | A roadside sparkle is collected: `kind` is `wrench`, `marketing`, `repair` or `cash` (on the Journey, since Phase 4, only `wrench`) | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `story_tip` | A Story guide tip from Mack or Pooch is dismissed (once per tip per save): `kind` is the tip (`road-welcome`, `depot-map`, `sheet-tech`, `after-build`, `road-tap`, `road-tray`, `road-online`, `road-letter`, `road-wave` (first Speed Wave), `road-rival` (first rival billboards), `depot-needs`, `depot-rooms`, `chapter-road`, `chapter-depot`) | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `rival_campaign` | Network Tycoon's The Rival Returns campaign: `kind` is `herald` (rumor, 3 months ahead), `start`, `spread`, `answer` (the player answered a billboard) or `end`; on `end`, `how` is `beaten` (every billboard answered, the rival gave up) or `left` (the campaign ran out with billboards still up) | `game`, `kind`, `how`, `month`, `scenario`, `mode`, `stage` |
| `speed_wave` | Network Tycoon Speed Wave: `kind` is `herald` (announced 3 months ahead) or the wave that arrived (`game-night`, `movie-marathon`, `smart-home`) | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `garage` | Network Tycoon Garage: `kind` is the vehicle (`bucket`, `pickup`, `van`, `rig`, `ev`, `bus`), `how` is `buy` or `drive` (picked one already owned) | `game`, `kind`, `how`, `month`, `scenario`, `mode`, `stage` |
| `stop_shown` | Network Tycoon, Journey switch on: a new "Next stop" is put on the road. `kind` is `decision` (storm or outage repair), `crisis`, `offer` (a board offer), `cash`, `story` (a chapter is done), `intro` (a chapter starts with a neighbor's request, Phase 3), `rival` (a billboard), `letter`, `speed`, `recruit`, `infra`, `townhall`, `acq`, `bid` (a territory bid, Phase 4), `region` (a new region can open), `sea` (a sea storm is coming), `slide` (a mountain rockslide) or `packnews` (old saves: new places wait past the hills; Phase 5); `lane` is `urgent`, `story` or `optional` | `game`, `kind`, `lane`, `month`, `scenario`, `mode`, `stage` |
| `stop_choice` | Network Tycoon, Journey switch on: a stop is done. `how` is `player` (opened and answered) or `mack` (left waiting, so Mack took the safe choice); `choice` is, for the player, the pick made in the stop scene (Phase 2: `fix`, `temporary`, `ignore`, `marketing`, `hold`, `outreach`, `modest`, `premium`, `pass`, `support`, `listen`, `answer`, `tuneup`, `help`, `thanks` and so on; Phase 3 story stops: `go` or `depot` at a chapter's start, `next`, `plan_growth`, `plan_savings`, `plan_neighbors`, `free` or `finish` at its end; Phase 4: `borrow` or `money` at a cash stop, `bid` at a territory bid stop; Phase 5: `open` (open a region), `crews` or `sandbags` (sea storm), `route` (the player laid a detour) or `long` (Mack's long way) at a rockslide, `thanks` at the news stop; `answered` when the stop was answered elsewhere) or `drive_on` (the player drove on and left it for later; the stop is not done yet), or Mack's pick (`temporary`, `hold`, `leave`, `decline`, `wait`, `file`, `pass`, `sandbags`, `long`); `kind` as for `stop_shown`. The old `road_choice` events keep firing alongside | `game`, `kind`, `how`, `choice`, `month`, `scenario`, `mode`, `stage` |
| `act_complete` | Network Tycoon Story (Phase 6): the last chapter of an act is done. `kind` is `act_1`, `act_2`, `act_3` or `act_4` (the end of the story) | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `region_open` | Network Tycoon (Phase 6): the player opens a new region over the hill. `kind` is the region: `seaside` or `mountain` | `game`, `kind`, `month`, `scenario`, `mode`, `stage` |
| `journal_open` | Network Tycoon, Journey: the player opens the Journal (Phase 6) | `game`, `month`, `scenario`, `mode`, `stage` |
| `stop_puzzle` | Network Tycoon, Journey (Phase 6): a stop puzzle ends. `kind` is `storm` (Storm Shelf) or `detour` (The Detour); `how` is `solved` (the player finished it), `cancel` (the player backed out; the stop stays) or `mack` (the stop was left waiting and Mack took the safe way) | `game`, `kind`, `how`, `month`, `scenario`, `mode`, `stage` |

| `js_error` | Any page: an uncaught error or unhandled promise rejection from the site's own scripts (not other sites' or browser extensions'). At most 5 different ones per page visit. `kind` is `error` or `rejection`; `message` is cut to 100 characters with quoted text and web addresses replaced by `…` (a message can repeat what a player typed); `error_source` (pushed to the data layer as `nt_source`) is the file without its content hash and the line (`/tycoon/js/app.js:812`), or the page path | `game`, `kind`, `message`, `error_source` |
| `web_vital` | Any page, once per visit, when it is first hidden: `kind` is `LCP` (Largest Contentful Paint, ms), `CLS` (Cumulative Layout Shift, in thousandths: 100 = 0.1) or `INP` (Interaction to Next Paint, ms; only after an interaction). `how` is Google's rating: `good`, `needs-improvement` or `poor` | `game`, `kind`, `metric_value`, `how` |

`game` is the URL slug: `flow`, `match`, `paws`, `rescue`, `starlight`, `tangle`, `tinker2`, `tycoon2` (in older data also `tinker` and `tycoon`, the retired originals, and `rebuild`, the retired Explore the City page), and `daily` for the Daily Puzzle Pack page (which sends only `daily_pack`, `goal_reached`, `return_visit` and the site-health events).

Players can turn analytics off on `/privacy/`; a Global Privacy Control signal does the same.
Both set `window['ga-disable-G-7KFBVB9P6D']` before Tag Manager loads.

**Android app traffic.** The Android app sends the same events through the same container. Its pages are served from
`https://app.networktycoongames.com` (Capacitor's `server.hostname` in `capacitor.config.json`; nothing is hosted
there), so in GA4 the **Hostname** dimension is `app.networktycoongames.com` for app play and `networktycoongames.com`
for the website. No new events, parameters or custom definitions: compare or filter by Hostname (a comparison on any
report, or an Exploration with Hostname as a dimension). Tag Manager triggers must not filter on Page Hostname, or app
events are dropped. The app's own privacy page (bundled in the app) has the same analytics switch.

## 1. Import the tags into Tag Manager (once)

1. tagmanager.google.com → container GTM-TS2V39LR → **Admin → Import Container**.
2. Choose `docs/analytics/gtm-ga4-network-tycoon.json`.
3. Workspace: **Existing → Default Workspace**. Import option: **Merge → Rename conflicting tags, triggers, and variables**. Confirm.
   If you imported an earlier copy of this file, choose **Merge → Overwrite conflicting tags, triggers, and variables** instead, so the trigger and tag are updated rather than duplicated.
The container already has a Google tag for G-7KFBVB9P6D (it sends page views and enhanced
measurement), so the import adds only the game events:
- **GA4 event - Network Tycoon game events**: event name `{{Event}}`, sent to G-7KFBVB9P6D, fired by the
  custom-event trigger `^(game_start|level_start|level_complete|level_fail|session_end|return_visit|share|month_reached|career_stage|goal_reached|bankruptcy|year_plan|depot_visit|depot_room|road_choice|road_action|road_find|story_tip|rival_campaign|garage|speed_wave|hint_used|daily_played|outfit_bought|js_error|web_vital|daily_pack|stop_shown|stop_choice|act_complete|region_open|journal_open|stop_puzzle)$`.
- Data layer variables `DLV - nt_*` that fill the event parameters, and the built-in `Event` variable.

Since 2026-12-05 the file also sends `js_error` and `web_vital` with three new parameters (`metric_value`,
`message`, `source`): re-import it with **Merge → Overwrite**, publish, and add the custom definitions below.

Since 2026-12-06 it also sends Twinkle Tangle's `level_start` event and two new parameters (`paws`, `par`):
re-import with **Merge → Overwrite**, publish, and add `paws` and `par` as custom metrics.

Later on 2026-12-06 it also gained Twinkle Tangle's `hint_used`, `daily_played` and `outfit_bought` events and a new
parameter (`streak`): re-import with **Merge → Overwrite**, publish, and add `streak` as a custom metric.

Since 2026-12-07 it also sends the Daily Puzzle Pack's `daily_pack` event and a new parameter (`attempts`), and the
Daily Pack page loads Tag Manager (before, it sent nothing, not even page views): re-import with **Merge → Overwrite**,
publish, and add `attempts` as a custom metric.

Later on 2026-12-07 it also sends Paws' `level_fail` event (it was sent before but dropped by the allow-list). It uses
only existing parameters (`level`, `seconds`): re-import with **Merge → Overwrite** and publish; no new custom definitions.

Since the Network Tycoon Journey (Phase 1, 2026-12-07) it also sends `stop_shown` and `stop_choice` (only while a
player has the Journey switch on) with two new parameters (`lane`, `choice`): re-import with **Merge → Overwrite**,
publish, and add `lane` and `choice` as custom dimensions (event scope).

Since 2026-12-17 (growth plumbing) it also sends `share_click` and `first_win`, and `game_start`/`first_win` carry three
new parameters (`utm_source`, `utm_medium`, `utm_campaign`): re-import with **Merge → Overwrite**, publish, and add the
three as custom dimensions (event scope). The weekly export (`growth/scripts/ga4_export.py`) reads `first_win` and
`return_visit` by `game`, so `game` must stay registered.

Since 2026-12-22 the tag sends `js_error`'s file and line as `error_source` instead of `source`. GA4 reads an event
parameter named `source` as where the visit came from, so error locations such as `/tangle/` and `/town.js:409` showed
up as session sources in `growth/data/ga4_sources.csv`. The data layer key is still `nt_source`, and no other parameter
in the tag uses a GA4 traffic-source name (`source`, `medium`, `campaign`, `campaign_id`, `term`, `content`, `gclid`,
`dclid`, `srsltid`); don't add one. Re-import with **Merge → Overwrite**, publish, and add `error_source` as a custom
dimension (event scope) in place of `source`. Sessions recorded before the publish keep their wrong source.

## 2. Test before publishing

1. In Tag Manager click **Preview** and enter the branch preview URL (or the live site).
2. Start a level in Great Flow, win one, switch tabs. The Tag Assistant panel should show `game_start`, `level_complete` and `session_end` with the GA4 event tag fired.
3. GA4 → **Reports → Realtime** shows the same events within a minute.
4. Back in Tag Manager: **Submit → Publish**.

## 3. GA4 property settings (once)

- **Admin → Data collection and modification → Data collection**: Google signals **off**; ads personalization **off** for all regions.
- **Admin → Data collection and modification → Data retention**: event data **14 months** (the privacy policy says this).
- **Admin → Data display → Custom definitions**:
  - Custom dimensions (event scope): `game`, `level`, `method`, `days_since_first`, `days_since_last`, `goal`, `scenario`, `mode`, `stage`, `month`, `year`, `plan`, `kind`, `how`, `message`, `error_source`, `lane`, `choice`, `utm_source`, `utm_medium`, `utm_campaign`
  - Custom metrics (event scope): `session_seconds` (unit: seconds), `seconds` (seconds), `moves` (standard), `changes` (standard), `metric_value` (standard), `paws` (standard), `par` (standard), `streak` (standard), `attempts` (standard)

Custom definitions only apply to data collected after they are created, so add them before the soft launch.

## Reading the gate metrics

- **Weekly active players per game**: Explore → Free form, dimension `game`, metric *Total users*, filter *Event name = game_start*, last 7 days.
- **Day-1 / day-7 return**: count of `return_visit` with `days_since_first` = 1 or 7, divided by new players of that game on the matching earlier day. GA4's built-in **Retention** report gives the portfolio-wide figure.
- **Average session**: average of `session_seconds` for `session_end`, by `game`.

## Reading the Network Tycoon road + Depot events

- **Does the road feel calm?** `road_choice` by `how`: a high `mack` share means players let the drive run and skip small choices (expected); a high `player` share in the first months means the tray is pulling them in.
- **Is the Depot used?** `depot_visit` count per player and average `seconds`; `changes` = 0 means they looked but changed nothing.
- **Which rooms matter?** `depot_room` by `kind`.
- **Do players fight back?** `rival_campaign` with `kind` = `answer` per `start`; `end` with `how` = `beaten` per `start`.
- **Do Speed Waves reach players?** `speed_wave` by `kind`, against `road_action` `tuneup`.
- **Where does Story onboarding stop?** `story_tip` by `kind`, in the order listed above. A big drop between two tips marks the confusing step.

## Reading site health (js_error, web_vital)

- **What breaks for players?** Explore → Free form: event `js_error`, dimensions `error_source` and `message`, metric *Event count*, broken down by `game`. A new `error_source` right after a release points at the change.
- **How fast does each game feel?** Event `web_vital`, dimensions `game` and `kind`, metric average `metric_value`; or count by `how` for the share rated `good`. Google's thresholds: LCP good up to 2500 ms, poor over 4000; CLS good up to 100 (0.1), poor over 250; INP good up to 200 ms, poor over 500. Averages hide the slow tail, so also look at the `poor` share.

## Reading Twinkle Tangle

- **Where do players stop?** `level_start` by `level` against `level_complete` by `level` (`kind` = `first`): a big gap marks a level that is too hard.
- **Which Paws mazes beat players?** `level_fail` by `level` against `level_complete` by `level` for `game` = `paws`.
- **Is par fair?** Average `moves` minus `par` by `level` on `level_complete`, and the share of `paws` = 3. Par is an estimate from the level generator; this is the play data to tune it with.
- **Which levels need help?** `hint_used` by `level` against `level_start`: a level where most players ask for a hint is a candidate to ease.
- **Does the Midnight Knot bring players back?** `daily_played` with `kind` = `complete` per day, and its `streak`: the share of streaks of 3 or more, and `return_visit` among players with a `daily_played`.
- **Are treats worth earning?** `outfit_bought` by `kind`: which outfits sell, and how many players buy any.
