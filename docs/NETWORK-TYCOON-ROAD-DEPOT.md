# Network Tycoon: Road + Depot (handoff)

Status as of 2026-12-02: **merged to main and live at `/tycoon/`**, replacing the legacy Network Tycoon. The legacy game is archived in
`archive/network-tycoon-legacy/` (not deployed) and on branch `archive/network-tycoon-legacy`; see its README to bring it back.
Further work goes on new branches with a preview link; merge only when Gary says "merge".

## Direction (Gary's decisions)

- The game should feel casual but meaningful: watch decisions play out instead of answering a stream of pop-ups.
- **The road is the home screen.** Each month is a drive through town; each week is a stretch of road. **Time only moves while driving.**
- **The Depot is a paused planning stop**: town map, story card, "Needs you", four rooms, and "This month's plan".
- **Every old mechanic stays playable**, grouped into four rooms: Build, Money, People, Company.
- **The old game screen is removed** (done). The legacy Network Tycoon is **retired and replaced by this version** (archived, see above). The legacy ledger fix is parked on `fix/tycoon-ledger-legacy` (low priority, not in the preview list).
- **Story mode guide** was rebuilt for the road and the Depot. **Mack is the black dog** (`/images/companions/mack.svg`), **Pooch is the beige dog** (`/images/companions/pooch.svg`).
- **Art is a later phase.** Structure first.
- Standing rules still apply: work on branches, give a preview link, test headless with phone-size (390×844) screenshots, short summaries, existing saves must keep working, simple playful wording with no industry jargon, keep ntTrack analytics calls and register new events (allow-lists, GTM import, README).

## What exists now

**Road** (canvas, portrait)
- Drawn in 2.5D by `tycoon-src/modules/drive.js` (branch `feat/tycoon-drive-25d`): a chase-cam road with curves, hills, haze, day and night, seasons, and Mack and Pooch riding at the back of the truck. Art rules: `docs/NETWORK-TYCOON-ART-DIRECTION.md`.
- The truck drives past neighborhoods. They show lit windows for customers, crews and cones while building, outages, a "grumpy" badge, speed moods, and parked rival vans.
- Weekly "+N 🏠" pop-ups and month gates; seasons tint the ground.
- **Tray**: waiting choices never stop the truck. Mack applies a safe default at month's end for skipped ones (repairs get a temporary fix, otherwise defer; rival and partnership offers are held; world events are passed or delayed; hiring and upgrade offers are declined; Speed Waves are waited out). Big incidents (crisis) still open.
- **Yearly fork**: Year in Review becomes a fork in the road with three road signs (plans), plus "keep driving with no plan".
- **Sparkles**: tap for a wrench, a marketing boost, a repair kit, or $1,000 (journaled as prize money).
- **Action cards**: tap a neighborhood, badge, rival van, pop-up or banner to act on the road (Decide now, Fix it, Tune-Up, Use a wrench, See the rival, Plan a build, Add room, More options at the depot).
- Banners queue up; the welcome card shows once (skipped in Story mode, where the guide covers it).

**Depot**
- **Needs you**: up to three items (waiting choices, repairs, low cash, hiring, unhappy speed, last-chance offers, nearly full neighborhoods, an affordable build when no crews are busy, Town Hall).
- **Map**: the town map, with a slim bar for map views (Network, Demand, Capacity) and regions (arrows, dots, swipe on the bar).
- **Neighborhood sheet**: native stats, network choice, Plan build, Add room, Switch to Fast Fiber, Tune-Up, wrench, repair, local finds.
- **Rooms**:
  - Build: grouped neighborhoods, region bid, territory opportunities, Speed wishes card
  - Money: Last month cash card with a 6-month bar chart, prices, full cash flow, borrowing
  - People: Team card (+/− engineers and specialists), Offers & challenges, Rivals card, Regions card (price, manager, service crew), plus the full desks
  - Company: Career and big goals card, tool chest, shops, road finds, achievements, reputation, HQ and legacy, challenges, CEO insights, settings, new company
- **Regions (Journey Phase 5)**: every 12 neighborhoods are a region. Past the first, each new region is a pack with its own names, look, three neighbors and one rule: 🌊 Seaside (sea storms, warned a month ahead: send 2 crews or sandbag) and ⛰️ Mountain (rock makes coax and fiber cost half again; rockslides cut a place off until a detour cable goes in). Bids stop at a region's edge; the next region opens from the Build tab's "Open …" tile or its "Over the hill" stop (Seaside $90k, Mountain $240k; Casual ×1.25). Free build: 12 online for the first, then about 24 months apart; Story: whenever a region chapter needs it.
- **This month's plan**: changes since arriving at the Depot. Announced on the road as "📋 Plan locked in" when leaving.

**Pre-merge pass (done 2026-12-02)**
- **Analytics**: six new events, all through `sendProgress` (so each also carries month, scenario, mode, stage): `depot_visit` (seconds, changes), `depot_room` (kind), `road_choice` (kind, how = player or mack), `road_action` (kind), `road_find` (kind), `story_tip` (kind). Registered in `public/analytics.js`, the GTM import (trigger regex, three new variables `nt_kind`, `nt_how`, `nt_changes`) and `docs/analytics/README.md`. **Re-import the GTM file (Merge → Overwrite) and add the custom definitions `kind`, `how` (dimensions) and `changes` (metric) in GA4.**
- **Dark mode**: the Depot background now goes dark (a specificity bug kept it cream), Money card rows, the region pager, the plan label, tray text and offer links are readable. The road scene itself stays a daytime scene until the art pass.
- **Reduce Motion**: the truck no longer bobs, sparkles don't pulse, and "+N 🏠" pop-ups don't float; the road steps once per week. No CSS animations run. Settings → "Ignore device reduced-motion setting" still brings full motion back (tested with the device asking for less motion, including after a reload).
- **Accessibility**:
  - The road canvas has a list of what's on screen ("North Oaks: Online, 180 customers", "Rival van near …", "Pick up the sparkle near …"). Hidden until it gets keyboard focus; screen readers reach it directly. Focus there holds the truck so the list stays put.
  - Action cards take focus, close with Escape and hand focus back; the fork is a dialog that takes focus; room and neighborhood sheets focus their heading and return focus to the room button.
  - Tap targets: all road and Depot controls are at least 44 px. Map badges grew from 18 to 29 px (the whole neighborhood tile is also tappable).
  - Contrast: primary green darkened to `#13805e` (white text 4.9:1, was 3.4:1); two legacy desk labels darkened.
- **Older saves**: real saves made by playing five older pages from git history (Nov 14 → today's main), free build and Story, all open on the road, drive a month and open every room with no errors.
- **Pacing**: before the first neighborhood comes online (crews building, nothing waiting), weeks cruise at 40% of the normal time with "⏩ cruising to opening day" under the date. First neighbors online in Story mode with Classic Coax: 77 s → 31 s of driving at 1×. After that, 12.9 s a month at 1× and about 6 s at 2× (unchanged).

**Late-game pressure (step 5, branch `feat/tycoon-road-pressure`)**
- **Speed Waves as weather** (presentation only): grey clouds gather along the top of the road while a wave is on its way; during a wave a grey front hangs over town, a cloud sits over each neighborhood that wants more speed, and unhappy ones get a dark cloud with rain. A Tune-Up clears it. Reduce Motion keeps clouds and rain still.
- **The Rival Returns** (new engine rule, `rivalReturnRules` in `game/engine.js`): rumor at month 52 (three months ahead), first campaign at month 55, then every 36 months (between Speed Waves). The rival opens with billboards in its two weakest neighborhoods and spreads to a neighboring one each month, up to 5 billboards (4 in Casual) over 8 months. Each standing billboard adds competitive pressure (more neighbors leave). Neighborhoods at 80+ happiness with no speed complaints keep billboards out. A **neighbor deal** takes one down ($4,000, or $15 a customer if higher; $2,500 / $10 in Casual): less pressure, +3 happiness. Answer every billboard and the rival gives up early. Rivals take turns.
- On the road: billboards (“SWITCH & SAVE!” / “GO FIBER!”) with a rival van, tap to answer; a tray item; ribbons for the rumor, start, spread and end. At the Depot: Needs you, a campaign line on the Rivals card, and an answer button in the neighborhood sheet. The screen-reader road list includes billboards.
- Saves: new optional `rivalReturn`. Saves that predate it get their first rumor at least 3 months after load.
- Analytics: `rival_campaign` (`kind` = herald, start, spread, answer, end).
- Balance check (engine simulation, 10-neighborhood town, 64 months): ignoring a campaign cost about 19% of customers; answering all five cost $20,000 and kept every customer.
- Also in this branch: a clear highlight for the picked network (Wireless, Coax, Fiber), and contrast fixes across every Depot card and legacy desk (dark 120 → 0, light 86 → 0 failures; `qa/contrast_sweep.py`).

**Late-game tuning and release (phase 5, branch `tune/tycoon-late-game`)**
- Plan status: phase 0 (weekly clock, Year in Review), Speed Waves and The Rival Returns (as billboard campaigns on the road) are built. This round is the tuning and release step. Still parked for after real play: months moving faster in quiet stretches, and a guided first year (the road's "cruising to opening day" already covers the very start).
- Measured with `qa/late_game_op.mjs` (the QA harness's scripted player, now also answering or ignoring billboards) and `qa/late_game_summary.mjs`: 5 scenarios × 20 seeds × 120 months per line, careful player unless noted.
- **Ceiling on rival pressure** (`rivalReturnRules.pullCap`: 0.2 Balanced, 0.16 Casual). Billboards and 😟 speed wishes both add rival pressure; it used to stack with no ceiling, so a player who ignored both lost the company. Ignoring both now still costs about 60% of customers by month 120 in Balanced, but bankruptcies dropped from 19 to 2 in 100 runs.
- **Year plans each have a job now** (Balanced, 60 seeds per scenario):

| Plan | Before: cash / customers at month 120 | After |
| --- | --- | --- |
| 🌱 Grow the town | $204k / 1,716 | $226k / **1,860** (most customers) |
| 🐷 Save money | **$220k** / 1,684 | **$229k** / 1,714 (most cash) |
| 😊 Happy neighbors | $199k / 1,635 | $197k / 1,763, plus protection below |

  Grow: sign-ups +15% (was +12%), flyers 0.7% of revenue (was 1%). Save: costs −5% (was −3%), sign-ups −10% (was −6%). Happy neighbors: churn −22% (was −15%), costs 0.5% of revenue (was 0.8%), and **while it runs, billboards pull half as hard and speed wishes grow a third slower**. Sign text: "Fewer customers leave. Rivals and speed wishes bite less."
- **Targets** (Balanced, careful, answering): a decision at least every 5–6 months after year 4 (counting tray choices, waves, billboards, letters and the yearly fork); 0 bankruptcies; ignoring the rival costs about 11% of customers, ignoring waves about 30%, ignoring both about 60%. Casual stays gentle: ignoring both costs about 7% of customers and nobody goes bankrupt.
- **Not met: Casual end cash.** A careful Casual player still ends around $2.2–2.5M at month 120 (the target was "noticeably below $2–3M"). The waves and the rival cost Casual players only tens of thousands, so getting there needs a bigger late-game money sink. Gary to decide (see the branch summary).
- **Analytics:** new event `speed_wave` (`kind` = `herald` or the wave), and `rival_campaign` `end` now carries `how` = `beaten` or `left`. Registered in `public/analytics.js`, the GTM import and `docs/analytics/README.md`. **Re-import the GTM file (Merge → Overwrite).**
- **Story guide:** two new tips, `road-wave` (Mack, first Speed Wave clouds) and `road-rival` (Pooch, first rival billboards).
- Test: `qa/late_game_test.py` (wave and rumor analytics by driving, "rival beaten", both Story tips).

**Townsfolk (step 6, branch `feat/tycoon-townsfolk`)** — `tycoon-src/modules/townsfolk.js`
- Six named neighbors live in the first twelve neighborhoods (every town has them): Rosa Delgado (North Oaks, video calls with her grandkids), Dev Patel (Cedar Flats, streams games), the Okafor family (East Meadow, homework), Mei Chen (Market Square, bakery), Hank Miller (West Farms, storm radar) and Lena & Theo Novak (Lakeshore, newcomers). Town Hall's cast (Maya Ellis and others) is separate.
- Life stages follow the network: waiting → connected → thriving (8 good months online at 70+ happiness) → a fiber moment.
- At most one letter a month lands in the tray: a thank-you when they come online, a request to build, worried letters about outages, slow speed or a rival billboard (each with a one-tap fix: Plan a build, Fix it, Tune-Up, Answer the billboard), and life milestones. Ignoring letters costs nothing; unread ones are filed after three months (at most three waiting).
- Road: a name tag with a mood face (or ✉️) on each neighbor's home, a "lives here" line on the action card and a "Read their letter" button. Depot: Needs you (only when there is room) and a Neighbors card in People. Story guide: one tip for the first letter.
- Saves: optional `townsfolk`. A town already under way starts quietly; letters begin three months after load.
- Analytics: no new events. Opening a letter is `road_choice` (`kind` = letter), a fix button is `road_action` (`kind` = letter), the tip is `story_tip` (`road-letter`).

**While you were away (step 7, branch `feat/tycoon-recap`)** — `tycoon-src/modules/recap.js`
- Time only moves while you drive, so nothing happens in town while you're gone. Coming back after 4+ hours to a town at month 3 or later starts a replay drive: the truck drives quickly back over the last three months (about 2.3 s each) while each month's highlights appear: neighbors gained and cash, neighborhoods that came online or switched to fiber, rival moves, Speed Waves, billboards, service restored, goals and letters from neighbors. Then "Here's where you left off": customers, neighborhoods, cash, what's waiting in the tray and the best next step, and "Let's roll".
- Skip (or Escape) jumps to the summary. Reduce Motion shows the summary without the drive. The Home menu has "Recap the last months". The HUD date shows the month being replayed. The replay only moves the camera.
- The last visit time is kept in `localStorage['network-tycoon-route-view-v1'].lastSeen` (updated every week driven, on leaving the page and after a recap). A device that has never recorded a visit gets no recap the first time.
- Analytics: `road_action` with `kind` = `recap`, `recap_open`, `recap_skip`, `recap_done`.

**Outages and Rush the repair (fix on `feat/tycoon-recap`)**
- A big incident (storm, equipment, backbone and so on) can leave a neighborhood in an outage that counts down on its own with no repair bill (`outageMonths` with no `deferredRepair`). Before, the road pill said Outage but the card offered no way to recover.
- Now the road card, the Depot sheet and its note all say "⚡ outage, N months to fix", and both offer "⚡ Rush the repair": it ends the outage now for 3% of the neighborhood's build cost per month left (at least $2,000; repair upgrades lower it). Engine: `outageRushCost`, `rushOutageRepair`. Outages with a repair bill keep "Fix it" and read "⚡ outage, needs a repair".
- Analytics: `road_action` with `kind` = `rush` from the road card. Test: `outage_test.py` (save `outage` from `outage_saves.mjs`).

**Art pass (step 8, branch `feat/tycoon-art`)** — `tycoon-src/modules/art.js`
- Gary's direction: match the depot map's tilted 3D look, but more detailed and hand-drawn. Everything is drawn in code with warm brown outlines (the same ink as the Mack and Pooch art), slightly wobbly lines, hatched shady sides and a pastel palette.
- Road neighborhoods: gabled houses with chimneys, doors, flower boxes and picket fences; apartment towers with rooftop tanks; shops with striped awnings and signs; a red barn, silo and crop field for farms; a crane on new developments. Each neighborhood shows its depot-map landmark (Oak Commons, Playground, Fountain, Pier and so on) on the far side, with flowers and bunting as it grows. Unserved or broken neighborhoods are drawn grey. Seasons change lawns, roofs (snow), trees (blossom, leaves, bare branches) and the ground. Tropical and Mountain shop themes swap in palms or pines.
- Scenery: round trees, pines, bushes, rocks and ponds with outlines; a textured road with curbs and moving lane dashes; wooden poles with street lamps and sagging cable.
- Lots are painted once into an offscreen canvas and reused (`artLotSprite`, up to 48 kept), so driving stays smooth (about 48 frames a second in the headless test).
- **Day and night: each month is a day.** Week 1 starts at dawn, midday through week 3, golden hour and dusk late in week 3, night through week 4. At night the town darkens and connected homes' windows, street lamps, landmark lights and the truck's headlights glow; unserved neighborhoods stay dark, so you can see your network light up. Labels stay bright. `window.__routeViewDay` (0 to 1) pins the time for screenshots.
- **Garage** (Depot → Company → Garage): the Bucket Truck is the starter. Five more to buy with progressive prices and customer milestones: Old Faithful pickup $25,000, Fiber Van $60,000 (1,000 customers), Cable Rig $120,000 (2,500), Spark EV $200,000 (5,000, glows at night), Mobile HQ bus $350,000 (8,000). Just for looks. Paid with cash or a loan like the Tycoon Shop. Engine: `vehicleCatalog`, `buyVehicle`, `driveVehicle`, `totalCustomers`. Saves: `shop.vehicles` and `shop.vehicle`; older saves get the Bucket Truck when loaded.
- Mack and Pooch ride in every vehicle (in the truck bed or at the back window), using the same dog pictures as the Story guide.
- **Neighbor portraits**: drawn faces for Rosa, Dev, the Okafors, Mei, Hank and the Novaks replace the emoji in letters, the Neighbors card, the road card and the road name tags (`artFaces`, `tfFace`).
- Analytics: new event `garage` (`kind` = vehicle, `how` = `buy` or `drive`). Re-import the GTM file.
- Test: `art_test.py` (day and night brightness, portraits, Garage buy, drive, locks and old saves, analytics, frame rate).

**Home page (branch `feat/tycoon-home`)**
- The old "boardroom" menu is replaced by a road scene: a day scene in light mode and a night scene in dark mode (stars, moon, lit windows, tail lights), drawn in inline SVG in `page.html` (`#home.nh`, styles in `<style id="nt-home">`). Soft world with no outlines; the truck, Mack and Pooch keep outlines (art direction rule). The clouds drift, the truck bobs and the dogs breathe; Reduce Motion holds everything still.
- **Returning player:** a "keep driving" card shows the company, town, season, year and month, customers, neighborhoods online, cash and the last drive ("Last drive: 2 hours ago", from `network-tycoon-route-view-v1.lastSeen`). **Keep driving** opens the road; **Start a new town** is the secondary button (it still warns before replacing the save).
- **New player:** one big **Start your town** button and a three-step strip: Drive (time moves only while you drive), Depot (build, hire, plan), Grow (homes light up).
- Settings, **How to play** (rewritten for the road and the Depot: Depot first, driving makes time pass, tap to act, letters / the yearly fork / Speed Waves / billboards) and Hall of Fame sit in one row. The old guided tour (which described the old screens) is no longer offered from the home page.
- The deploy still injects "All games" through `<div class="setup-card home-card">`, so that wrapper stays; the links sit over the sky and are 44 px tall. Element ids used by code and tests are unchanged (`home-new`, `resume-game`, `home-settings`, `home-tutorial-toggle`, `home-hall`, `home-tutorial`).
- 77 CSS rules from the old home and tutorial were removed (`tycoon-src/tools/css_prune.py`).
- Test: `qa/home_test.py` (new and returning player, buttons, How to play, contrast in both modes, tap sizes, overflow, Reduce Motion, back home from the road's Home menu).

**Story guide**: one Mack or Pooch tip at a time, pointing at its target.
- The tips run: road welcome → Depot map → network choice → Back on the road → tap to act → tray → first neighbors online → Needs you → rooms.
- Chapter-complete tips come back every chapter (on the road, then at the story card).
- Tips are stored in `storyCampaign.roadTips`. The drive pauses while a tip is up.
- Tested:
  - Chapter 1 → 2 by real play
  - The end-of-Story-One choice → chapter 4
  - A chapter-9 save
  - The finished campaign → free build

## Architecture

Network Tycoon is built in two forms from the same sources:
- **Single file** (`index.html` at the repo root, committed): HTML, CSS, and its ES modules (`app.js`, `game/*.js`) as JSON text in `<script type="application/json" id="tycoon-modules">`, loaded through blob URLs. It runs anywhere, even opened as a file. (Until 2026-12-02 the modules were base64.)
- **Served at `/tycoon/`** (since 2026-12-05, built by `scripts/build_site.py`): the same page with the modules as real files under `/tycoon/js/` (`app.js`, `game/*.js`), preloaded from the end of the page, and code and CSS minified with esbuild (names kept). A return visit is ready about twice as fast, since the browser keeps compiled code for real files. QA hooks that used to patch the embedded JSON now append to `/tycoon/js/app.js` (see `qa/popup_sweep.py`).

**Source: `tycoon-src/`** (since 2026-12-02; before that the page was built by patching the legacy game).
- `page.html`: the page (markup and CSS) with a `__TYCOON_MODULES__` marker where the modules go.
- `modules/app.js`, `modules/route-view.js`: one module scope; the page's `app.js` is these two files joined.
- `modules/game/*.js`: the engine and mini-games.
- `modules.json`: embed order.
- `build.py`: joins and embeds (escaping `</`, `<!--` and `<script` inside the JSON so the page parser can't end the element early). `python3 tycoon-src/build.py` writes `index.html`; `--check` fails if `index.html` is stale (the build runs it). `build_split()` writes the served form.
- `tools/css_prune.py`: one-off tool that drops CSS rules naming classes or ids that appear nowhere.
- `tools/deadcode.mjs`: one-off dead-code tool (acorn): unreachable statements, statements on removed elements, and functions or imports nothing references. Needs `npm i acorn acorn-walk magic-string`.

Things to know in `app.js`:
- The month-end hook calls `rvAfterMonth` instead of the old pop-up chain; `mobileLayout()` is true under the shell; `toggleMobileDistrict` opens the Depot neighborhood sheet; ledger fixes live in `advanceMonthJournaled`.
- `render()` runs `renderCharacters()` (town mood logic) then `ntLeanRender()` (palette, theme, story card, map, mood notices).
- **Stand-ins**: the page no longer has the old game screen or time controls. `$()` returns a detached stand-in element for those ids (`$removedIds`). Since Journey Phase 4 no code clicks a stand-in: Add room is `addRoom(id)` and a new company is `askNewCompany()`.

Key pieces in `route-view.js`:
- `rv*` = road. `rvLoop`, `rvWeekStep` (calls `showWeek`/`stepMonth`), `rvApplyDefaults`, `rvAfterMonth`, the fork, the lots, the action cards.
- `dp*` = Depot. `dpRender`, `dpOpenDistrict`, the cards, `dpRenderNeeds` (the Next stop card, from `jdNeeds`), plan snapshots. Since Journey Phase 4 the Depot is the Next stop card and three tabs, Build, Crew and Money (`journal.js`: `dpjFrame`, `dpjRender`, `dpjShowTab`; `dpOpenRoom(id)` opens a tab, and `company` opens the Journal). The four rooms and their desk tiles are gone.
- `nt*` = shell and guide. `ntOpen`/`ntShow`/`ntClose` follow `#game` visibility via a MutationObserver. `ntCoachCheck` is the Story guide.
- Test hooks: `window.__routeView.{card,lots,glints,journey,stops}` (`stops()` is a copy of `game.journey`; `journey()` is always true since Phase 6).
- **The Journey:** `director.js` turns every pending choice into one "Next stop" at a time (see `docs/NETWORK-TYCOON-JOURNEY-PLAN.md`, Phase 1). Tests: `journey-switch`, `journey-director`, `journey-director-2`, `journey-stop`, and `interruptions.sh` (today's road against the Journey, with spacing and "stuck stop" checks). Phase 2 (`stops.js`): the next stop is a roadside sign; the truck pulls over and a stop scene (a dialog sheet over the road) shows the neighbor, 2–3 choices with costs and "Drive on". Choices run the old dialog's own buttons out of sight (`jdHarvest`), so game rules are unchanged. Callbacks pass the neighborhood 2–3 months later. Tests: `journey-director` 1–5 (now answer every other scene), `journey-stop` (pull over in light, dark and night) and `journey-a11y` (focus, Escape, contrast, Reduce Motion). Phase 3 (`acts.js`, with the acts and chapter words in `director.js`: `JD_ACTS`, `JD_CH`): in Story mode each chapter starts with a neighbor's stop (`intro`) and ends with their thanks (`story`), and the chapter moves on from the road (`jdAdvanceChapter`, the same steps as the story card's Continue). An act end brings a month of night drive, a Journal postcard, the act's vehicle and, near year's end, the year plan (`planAhead`). Act 2 sets the first rival's return about 3 months out (`jdActStart`). The rivals show as Penny Pinch and Baron Von Fiber (faces in `art.js`); Town Hall is told by the nearest neighbor; Mack's road tips become one-time tips inside stops; short "done" pop-ups after a choice become a ribbon (`jdResult`). Story saves: `acts_saves.mjs`. Tests: `journey-acts` (old Story saves at chapters 1, 3, 4, 9, 18 and a finished one; the act end) and `journey-act1` (a new Story game plays chapter 1 with stops only). The scripted player takes story stops too (`actMonth` in its results).

Phase 4 (`journal.js`): the Depot's three tabs and the **Journal** (📔 on the road's bottom bar and the Depot's yard),
which shows the act, postcards, neighbors, the latest road notes, wrenches and finds, the garage, milestones (the old
Achievement Cabinet's categories), Settings and New company. Road sparkles are wrenches only; a wrench also pays half of
a repair (`wrenchRepair`) or a Tune-Up (`tuneUp(s,id,true)`). A territory bid is an optional stop (`bid`); the cash stop
offers a loan or the Money tab. In Story mode the garage's vehicles are act gifts; free build buys them. Mack and Pooch
show no companion cards on the Journey (`<html data-nt-journey>`). **The Journey is the only road** since Phase 6. Gone:
the rooms, CEO insights, the cash-flow and reputation desks, Challenges (the arcade) and the Achievement Cabinet. Tests:
`rooms`/`rooms-classic` (`dp_test.py`), `people`/`people-classic` (`dp2_test.py`), `desks` (every tab button and Journal
dialog).

Phase 5 (regions): see the Regions bullet above. Phase 6 (tune and release): the Classic road setting, `?journey=0`,
the old tray list (`rvTrayItems` now returns the one Next stop chip from `jdTrayItems`), Needs you (`dpComputeNeeds`),
the "Story One complete" screen and the classic-only pop-up chain at month end are gone; a saved `journey:false` is
ignored. The recap ends with the stops you and Mack handled and "Coming up" (`game.journey.history` now keeps each
stop's `title` and `icon`). New events: `act_complete`, `region_open`, `journal_open`, `stop_puzzle`. Story goals after
chapter 6 are easier (see the plan's Phase 6 log). The `QA_CLASSIC=1` switch in `common.py` is gone; the tests that
used it run on the Journey (`cards`, `drive`, `tray`, `pressure`, `townsfolk` and `late-game` now drive on past stops or
answer them; `journey-switch` checks the Classic road can't come back). `story2` (the Story One screen),
`rooms-classic` and `people-classic` are retired. Loading a save no longer pops up waiting offers, waves or notices:
they come as stops.

Save compatibility: new optional fields `routeFinds` and `storyCampaign.roadTips`. Road preferences live in `localStorage['network-tycoon-route-view-v1']`. Old saves load; a gap in a stuck month is booked once as prize money.

## Rebuild and test

```
pip install -r tools/tycoon-road-depot/qa/requirements.txt   # once: Python Playwright, Pillow, tinycss2
python3 tycoon-src/build.py                       # after editing tycoon-src/
python3 scripts/build_site.py                     # the site in dist/, as deploys build it
bash tools/tycoon-road-depot/qa/run_all.sh        # every road + Depot test, about 20 minutes; exits 1 on a failure
QA_ONLY=rooms,dark bash tools/tycoon-road-depot/qa/run_all.sh   # just those tests
OLD=1 bash tools/tycoon-road-depot/qa/run_all.sh  # adds the older-save test (about 8 more minutes)
bash tools/tycoon-road-depot/qa/interruptions.sh  # Journey plan: pop-ups, tray items, ribbons and Needs you per 12 months (scripted player, about a minute)
```

Edit `tycoon-src/` directly, rebuild, run the tests, and commit `index.html` with the sources. Each test's full output goes to `.qa-work/logs/` and screenshots to `.qa-work/shots/`. The "Network Tycoon QA" workflow runs the same suite on pull requests that change Network Tycoon or its tests, every night, and on demand, and keeps the logs and screenshots as the run's `tycoon-qa` artifact.

## Roadmap (next, in suggested order)

1. **Pre-merge pass**: done, except **a swipe test on a real phone** (Gary) and the GTM re-import and GA4 custom definitions (Gary).
2. **Replace the old game in the portfolio**: done. The one portfolio card already pointed at `/tycoon/`; its text now describes the road and the Depot.
3. **Graduate the source**: done (branch `refactor/tycoon-source`). `tycoon-src/` is the source; the page dropped from 1,447 KB to 1,364 KB (old time controls, the unreachable half of `render()`, 77 statements on removed elements, 19 dead functions, 272 unused CSS rules). Most remaining legacy code is still called by live paths or is rare gameplay (crises, acquisitions, map arcade, bankruptcy, the finale) and was kept on purpose. Next cleanup candidates: move the stand-in click logic into functions, then the old district panel renderers.
4. **Shrink the page**: done (branch `perf/tycoon-shrink`). Modules embedded as JSON text instead of base64: page 1,364 KB → 1,104 KB, download 421 KB → 297 KB compressed, game ready on a throttled phone 3.6 s → 2.6 s. Measured and skipped: CSS minification (about 1 KB compressed) and JavaScript minification (about 29 KB compressed, but it garbles error stack traces and the Story Mode CI check reads the page's code; revisit with source maps and a CI check that reads `tycoon-src/` instead).
5. **Late-game pressure on the road**: built and tuned (see above). Open: Casual end cash, and timing after real play (campaign timing, billboard cap, the neighbor-deal price).
6. **Recurring townsfolk**: built (see above). Ideas for later: more neighbors in expansion regions, replies that change a neighbor's path, portraits in the art pass.
7. **"While you were away"**: built (see above).
8. **Art pass**: built (see above). Ideas for later: the depot map and Depot rooms in the same hand-drawn style, weather on the road (rain, snow falling), small perks for vehicles, more neighbors with portraits.

## Known limitations

- Road and Depot art is simple canvas and CSS (by design for now).
- Full legacy desks still open as the original pop-ups (styled, working) one tap from each room.
- Map-bar swipe has only been tap-tested headless.
- Legacy desks (one tap from each room) were only contrast-checked for the Cash flow desk; the rest get checked when they are rebuilt in step 3.
- Dark mode keeps the town map art and the road scene in daylight colors.
- Later Story chapters were tested by save variants, not a full play-through.
- The companion layer (`tycoon-companions.js`) still reacts to some events with its own cards.
