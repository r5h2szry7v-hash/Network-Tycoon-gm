# Network Tycoon: The Journey (phased plan)

Status as of 2026-12-07: **Phases 0 and 1 done (baseline, switch, director); Phase 2 next.** This plan builds on the live Road + Depot game
(`docs/NETWORK-TYCOON-ROAD-DEPOT.md`) and its art rules (`docs/NETWORK-TYCOON-ART-DIRECTION.md`). Read both first.

## Why

The road fixed time. The game still has too many ways to talk to the player, and each system uses its own:

| System | How it reaches the player today |
| --- | --- |
| Decisions (storm, failure, competitor, opportunity, housing, contract, grant, labor, downturn) | tray item, ribbon, alert lot, "Decide now" on the action card, `showDecision()` modal |
| Crises | modal that stops the drive |
| Hiring / upgrade offers | tray item, legacy pop-up |
| Speed Waves | weather clouds, tray item, pop-up |
| The Rival Returns | ribbons, billboards, tray item, Needs you, Rivals card |
| Townsfolk letters | name tags, tray item, Needs you, Neighbors card |
| Town Hall (`communityStories`) | Needs you only |
| Board alerts, acquisitions, facilities, recovery notices | tray items, Needs you, legacy desks |
| Story chapters (18 number goals) | story card at the Depot, tray item, Mack and Pooch tips |
| Companion layer (`public/tycoon-companions.js`) | its own cards |

So the player keeps checking the tray, Needs you, four rooms and the story card to find what matters. The story is
a list of number goals ("Connect 4 neighborhoods"), not something that happens to people.

## The idea in one line

**One road, one next stop.** A single *director* decides what happens next and puts it on the road ahead as a
place you can see coming. You pull over, meet the person, make one choice, drive on, and see the result later.
Everything else is scenery.

## Rules that hold for every phase

- **Story first, calm pace.** No more than one stop at a time. Quiet stretches are allowed and wanted.
- **Mack keeps the safe defaults.** Driving past a stop is always allowed; Mack takes the safe choice at month's end
  (today's `rvApplyDefaults` outcomes, unchanged).
- **Existing saves keep working.** New content starts a few months after load with an announcement, never applied
  backward. New save fields are optional.
- **Plain, playful words.** No industry jargon on screen.
- **Analytics:** keep every `ntTrack`/`sendProgress` call. Register new events in `public/analytics.js`, the GTM import
  and `docs/analytics/README.md`.
- **Reduce Motion, dark mode, accessibility** stay at the level the Road + Depot pre-merge pass set (44 px targets,
  dialogs take and return focus, the road's screen-reader list stays current, contrast sweeps at 0 failures).
- **Workflow:** one branch per phase, Firebase preview link, headless phone screenshots (390×844) in light and dark,
  short plain-language summary with before/after numbers, merge only when Gary says "merge". Edit `tycoon-src/`,
  run `python3 tycoon-src/build.py`, run `bash tools/tycoon-road-depot/qa/run_all.sh`, commit `index.html` with the sources.
- **Behind a switch until Phase 4.** Phases 1–3 ship to main behind a Journey switch (Settings toggle plus
  `?journey=1`, kept in `localStorage['network-tycoon-route-view-v1'].journey`). The current flow stays the default
  until Gary flips it. That keeps the live game stable and gives a before/after on the same build.

## What we keep, change and remove

**Keep and build on:** road as the clock (time only moves while driving), the slow drive, 2.5D art, one month = one
day, night windows lighting up, Speed Waves as weather, rival billboards, Mack and Pooch, Mack's safe defaults,
Townsfolk and portraits, "While you were away", the yearly fork, the Garage, Wireless / Coax / Fiber as the core build choice.

**Change:** Story chapters become acts told through neighbors. The yearly fork becomes the act-end fork in Story mode.
The Garage becomes act rewards (buying stays for free build). Sparkles become wrenches only.

**Remove or fold in:** the tray list, Needs you, the four Depot rooms and legacy desks, the separate Town Hall cast,
region bids / territory offers / acquisitions as stand-alone systems (they become stops), the borrowing screen (a loan
is offered as a stop when cash runs low), fine price tweaking (three levels), the companion layer's own cards, the
chapter checklist UI, separate achievements / challenges / CEO insights / HQ legacy screens (folded into the Journal).

---

## Phase 0: Baseline and switch (small)

Branch: `feat/tycoon-journey-0-baseline`

1. Add the Journey switch (Settings → "Try the Journey (new)" and `?journey=1`). It does nothing yet.
2. Add an interruption counter to the scripted player (`qa/late_game_op.mjs`), recorded per 12 months:
   - pop-ups that stop the drive
   - tray items created
   - ribbons
   - Needs you items
   - decisions made by the player and by Mack
   - months with zero player decisions
3. Record the baseline for 5 scenarios × 20 seeds × 120 months, careful and lazy players, in this doc under
   "Baseline". Also time the stretch from new game to the first real choice (target later: under 60 s).

**Done when:** baseline table is in this doc, and the switch persists across reload with no behavior change.

## Phase 1: The director (engine of pacing)

Branch: `feat/tycoon-journey-1-director`. New module `tycoon-src/modules/director.js` (add to `modules.json`,
joined into the app scope like `townsfolk.js`). Prefix `jd*`.

### What a stop is

```js
// A stop is derived from game state each week; the director only orders, spaces and remembers.
{ key,          // stable id, e.g. 'decision-storm-north-12', 'letter-rosa-trouble-3', 'rival-start-2'
  kind,         // decision | crisis | offer | speed | rival | letter | townhall | story | cash | region | build
  lane,         // 'story' | 'urgent' | 'optional' | 'ambient'
  districtId,   // where the truck pulls over (null = Depot or town square)
  who,          // townsfolk id, rival id, 'mack', 'pooch' or null
  title, line,  // short, plain words
  choices,      // [{id, label, cost, run}] 2-3, one marked mackPick
  mackPick,     // choice id Mack takes if you drive past (today's default)
  expires,      // month index; at expiry Mack applies mackPick
  createdMonth }
```

### Sources (adapters over what exists today; engine rules unchanged)

| Source in code | Becomes | Lane |
| --- | --- | --- |
| `game.pendingDecision` type `crisis` | crisis stop (truck pulls over now) | urgent |
| `game.pendingDecision` other types | decision stop at its district | urgent if storm/failure, else optional |
| `pendingRecruitmentOffer`, `pendingInfrastructureUpgradeOffer` | offer stop at the Depot | optional |
| `pendingSpeedWave` | speed stop (weather stays as is) | optional |
| `rivalReturn` herald / start / spread / end (`rrNotice`, `rrBoards`) | rival stops; billboards stay on the road | story for start and end, optional for spread |
| `tfUnread()` letters | letter stop at the neighbor's home | story for online/thriving/fiber, optional for others |
| `communityStories` pending (Town Hall) | townhall stop, voiced by a townsfolk neighbor | optional |
| `boardAlerts`, `pendingAcquisitionReveal`, territory/region offers | offer stops | optional |
| story chapter ready (`#story-campaign-card [data-story-next]`) | story stop | story |
| `game.cash < 15000` | cash stop with a loan choice | urgent |
| `pendingRecoveryNotices`, `facilityNotices`, district online | ribbon plus Journal entry, no stop | ambient |

Today `rvTrayItems()`, `rvApplyDefaults()`, `rvAfterMonth()` and `dpComputeNeeds()` in `route-view.js` each read these
sources separately. In Journey mode they all read `jdStops()` instead.

### Pacing rules

- One active stop at a time. The next one is shown only after the active one is resolved or expires.
- Order: urgent > story > optional. Same lane: oldest first.
- Spacing: at least 1 month between optional stops (`jdRules.optionalGap = 1`), story stops at least 2 weeks after
  any stop, urgent can skip spacing but never stacks.
- Expiry: optional stops wait up to 2 months, then Mack applies `mackPick` and a ribbon says so (same words as today).
  Nothing is lost: every source either reaches a stop or gets Mack's choice.
- Quiet months are allowed. Target after year 2: one stop every 1–2 months on average, never two pop-ups in one week.

### Save

Optional `game.journey = { seen: {key: month}, lastStopMonth, history: [] }`. Old saves start with an empty object.
No retro changes.

### Analytics

`stop_shown` (`kind`, `lane`), `stop_choice` (`kind`, `how` = player or mack, `choice`). Keep the existing `road_choice`
calls firing in parallel until Phase 6, so dashboards don't break.

### Tests

`qa/journey_director_test.py` plus a `journey` mode in `late_game_op.mjs`:
- never more than one active stop
- no source is dropped (every pending state resolves by player or Mack)
- spacing holds
- old saves from `saves.mjs`, `pressure_saves.mjs`, `townsfolk_saves.mjs` and `outage_saves.mjs` load and drive 12 months
- interruption counts are compared with the Phase 0 baseline

**Done when:** with the switch on, the tray shows a single "Next stop" chip and Needs you shows the same single item.
The harness reports at least 50% fewer interruptions than the baseline at the same customers and cash (within ±5%),
and zero bankruptcies in Balanced careful play.

## Phase 2: Stops on the road

Branch: `feat/tycoon-journey-2-stops`

1. **Signpost on the horizon** (`drive.js`): a roadside sign shows the next stop's icon and short title ("Maple Park:
   Rosa's calls keep cutting out"). It grows as the truck approaches. Its lot is placed using the existing `rvSpot`
   queue so the right neighborhood appears.
2. **Pull over:** the truck eases to a stop at the lot (about 1 s; Reduce Motion means an instant stop). Time stays
   paused while the stop is open, the same as action cards today.
3. **Stop scene** (replaces the `showDecision()` modal and legacy offer pop-ups in Journey mode): a bottom sheet with
   the person's portrait (townsfolk `artFaces`, rival face, or Mack/Pooch), 1–2 lines of story, and 2–3 choices with
   the cost shown. Mack's pick is labeled "🐾 Mack's pick". There is also "Drive on (decide later)". It calls the same
   resolve functions as today: `resolveDecision`, `resolveStrategicDecision`, `resolveWorldEvent`,
   `resolveRecruitmentOffer`, `resolveInfrastructureUpgradeOffer`, `rrAnswer`, `rushOutageRepair`, the Tune-Up, and so on.
4. **Callbacks:** each player choice adds `{key, month, districtId, choice}` to `journey.history` and schedules an
   ambient callback 2–3 months later. The truck passes that neighborhood with a visible result (a new house lit,
   a billboard gone, a party banner, or the outage cones still there) and a ribbon such as "Remember Rosa's calls?
   She's reading to twelve kids now." Use the townsfolk lines first; add generic lines per decision type.
5. **Crises** become a stop that pulls over right away instead of a modal over a moving road.
6. **Accessibility:** the stop sheet is a dialog that takes focus and returns it. The road's screen-reader list leads
   with "Next stop: …".

**Done when:**
- With the switch on, no legacy pop-up opens during driving except from Settings or the Depot.
- Every decision type has a stop scene with portrait, choices and cost.
- Callbacks show on the road.
- Screenshots in light and dark, day and night.
- The a11y, dark mode and Reduce Motion tests pass with new journey cases.

## Phase 3: Story as acts, told by neighbors

Carried over from Phase 2: reword the short message shown after a choice in plain words for kids.

Gary decided (2026-12-07): two named rivals, Penny Pinch (Budget Broadband, Act 2) and Baron Von Fiber (the fiber
company, Act 4), friendly-smug and never mean; the act titles and cast as drafted below; the yearly fork merges into
an act end when they fall within 2 months; keep the names "Next stop" and "Journal".

Branch: `feat/tycoon-journey-3-acts`

Replace the 18 number goals (`storyChapters` in `app.js`) with four acts. Each chapter is a short chain of story stops
around one neighbor. **The number goals stay underneath as the "done" check**, so balance and the save mapping
carry over. Draft, wording for Gary to approve:

The old chapters stay in their current order, so old saves map straight across:

| Act | Old chapters kept underneath | Cast | Ends with |
| --- | --- | --- | --- |
| 1. First Connections | 1–4 (first connection, 250 customers, four and six neighborhoods) | Rosa (first customer), Lena and Theo (newcomers), Mei (bakery) | first night drive with the town lit; act-end fork; Old Faithful pickup |
| 2. The Rival | 5–9 (trust 75, second region, one Fast Fiber, ten neighborhoods, 1,500 customers) | the rival gets a name and a face (from `rivalReturnRival`), Hank (storm radar), the Okafors | the rival's first campaign, beaten or survived; Fiber Van |
| 3. Faster, Farther | 10–14 (third region, six good months, thirteen neighborhoods, 3,000 customers, sixteen neighborhoods) | Dev (streamer), a Speed Wave told through him; first new-region cast | a "fiber moment" party on the road; Cable Rig |
| 4. The Long Haul | 15–18 (four Fast Fiber, nine good months, twenty neighborhoods, $3M) | second new-region cast | the finale night drive; Spark EV and Mobile HQ |

- In Story mode the act starts the rival: when Act 2 begins, set `rivalReturn.nextMonth` to about 3 months ahead
  (herald first) instead of waiting for month 55. Free build keeps today's timing.
- Old chapters 6, 10 and 14 open a new region. Until Phase 5 ships they use today's regions; after Phase 5 they
  open region packs (Seaside first).

- **Old saves:** map the old chapter index to its act and chapter (the table above). Finished campaigns go to free build
  with Act 4 marked done. Show a one-time "Your story has a new look" ribbon.
- **Rival with a face:** a name, a portrait and a few lines. They appear on billboards and in rival stops. They leave for
  good when beaten, as today.
- **Town Hall voices:** `communityStories` invitations are told by the nearest townsfolk neighbor (or a new neighbor
  added in Phase 5). Retire Maya Ellis's separate cast.
- **Mack and Pooch tips:** fold the road tips (`ntCoachCheck`) into first-time lines inside stop scenes. Keep at most one
  floating tip: the very first drive.
- **End-of-session teaser:** when the player leaves (Home, page hide) and the next story stop is known, the HUD and the
  home page's "keep driving" card show "Coming up: …". This uses the recap's `lastSeen` hook.
- **Act end:** night drive (pin `__routeViewDay` toward night for the last week), a postcard added to the Journal, the
  act-end fork (in Story mode the yearly fork merges with it when both fall within 2 months), and a vehicle reward.
- **Free build:** the director runs the same way without story stops. Speed Waves, the rival, letters and offers carry it.

**Done when:**
- A full Act 1 run by the scripted player, plus a by-hand check, works with stops only and no checklist.
- Old Story saves at chapters 1, 3, 4, 9 and 18, plus a finished campaign, map correctly.
- Story timing is recorded per act (reusing the playtime recorder) for later tuning.

## Phase 4: Shrink the Depot, flip the switch

Branch: `feat/tycoon-journey-4-depot`

- **Depot = three tabs:** **Build** (town map, neighborhood sheet, network choice, Add room, Fast Fiber), **Crew**
  (engineers, regional managers and service crews as simple +/− rows), **Money** (last month, 6-month chart, three
  price levels, active loans). Top of the Depot: the Next stop card and "This month's plan" (keep).
- **Gone from the Depot:** Needs you, the four rooms, the full legacy desks, Offers & challenges, territory and region
  bid cards (now stops), the borrowing screen (now a cash stop), and CEO insights.
- **New: Journal** (from the HUD and the Depot header): postcards from acts, neighbors and their stages, road finds,
  vehicles and the Garage, milestones (replaces achievements, challenges, reputation and the HQ/legacy screens),
  Settings and New company.
- **Sparkles → wrenches only.** Existing marketing boosts and repair kits in saves keep working until spent, then stop
  dropping. The $1,000 prize stops dropping too. Wrench uses: speed up a build, or cut a repair or Tune-Up bill by half.
- **Companion layer:** in Journey mode `tycoon-companions.js` keeps its look and reactions but shows no cards of its own.
- **Code cleanup:** move stand-in click logic (`$('upgrade-btn')`, `$('new-game')`, `$('crew-control')`) into functions,
  then remove the old desk renderers that are no longer reachable (`tools/deadcode.mjs`, `tools/css_prune.py`).
- **Flip the switch:** Journey is the default. Settings keeps "Classic road (old)" for one release, then it is removed
  in Phase 6.

**Done when:**
- Every action is reachable in at most two taps from the road or the Depot.
- `desks_test.py`, `dp_test.py`, `dp2_test.py` and `rooms` are rewritten for three tabs.
- The contrast sweep is at 0 in both modes, and the page size is not above today's.
- Older saves open on the road and every tab works.

## Phase 5: Regions as seasons (the late game)

Branch: `feat/tycoon-journey-5-regions`

The late game goes rote because the world stops changing. Each new region is a new season: the road climbs over a hill
into a new landscape with 3 new neighbors and **one twist rule**, taught by one stop and then reused.

| Region | Look | Twist (one rule) | Stop interaction (from the rebuild prototype, `public/rebuild/`, `NETWORK-TYCOON-REBUILD-ROADMAP.md`) |
| --- | --- | --- | --- |
| Seaside | dunes, pier, gulls | storms roll in from the sea; a warning comes two weeks ahead | **Storm Shelf:** place 2 crews on the map before the front arrives |
| Mountain | pines, switchbacks, snow | no digging on rock; wireless and poles only, or pay for tunnels | **The Detour:** trace a cable route around a closed stretch |
| Farm country | fields, silos, long roads | homes are far apart; distance raises build cost | route length shown live while you plan |
| Lake town | cabins, docks | summer visitors double demand for 3 months a year | **Too Many Neighbors:** share limited room across lake lots |

- Each stop interaction is a 30–90 s map puzzle inside the stop sheet, with a tap-only option, undo and cancel. One
  puzzle per stop. Mack's pick always exists (a slower or costlier safe answer).
- Regions are data: `regionPacks = [{id, biome, cast:[…], twist, stops:[…]}]`, so more can be added without new code.
- **Opening:** in Story mode, region packs open at old chapters 6, 10 and 14 (Acts 2 and 3). Free build opens one
  at 12+ neighborhoods, then every ~24 months. Saves already past those chapters get their first pack announced
  a few months after load.
- **Money sink:** a new region costs real money to open (road, depot, first build). This answers the open "Casual end
  cash" item in the Road + Depot doc (target: a careful Casual player ends noticeably below $2–3M at month 120).
- **Art:** biome palettes and props follow the art direction doc: soft world, outlines only on things you can tap.

**Done when:**
- Seaside and Mountain are built and tuned. Farm and Lake can follow in a later round.
- The harness shows a decision at least every 5–6 months after year 4 with no rote stretch longer than 8 months.
- 0 bankruptcies in Balanced careful play.
- Casual end cash meets the target.

## Phase 6: Tune, retain, release

Branch: `tune/tycoon-journey-release`

- **Recap:** "While you were away" lists stops you resolved and stops Mack took, and ends on the "Coming up" sign.
- **First minute:** a new player gets the first real choice (network type at the first stop) within 60 s.
- **Analytics:** `act_complete` (`kind` = act), `region_open` (`kind` = biome), `journal_open`, `stop_puzzle` (`kind`,
  `how` = solved / mack / cancel). Remove the parallel old `road_choice` calls only after Gary confirms the GA4 reports
  are switched over.
- **Targets (harness and real play):** one stop every 1–2 months on average after year 2; never two stops in one week;
  zero pop-ups outside stops while driving; Story Act 1 in 15–25 minutes, all four acts in 3–4 hours of play (the old
  Story target, now measured per act).
- **Remove:** the "Classic road (old)" setting, the tray list, Needs you, `dpComputeNeeds`, old desk code that nothing
  reaches. The pre-Journey road stays in git history. The legacy (pre-road) game stays archived as today.
- Update this doc and `NETWORK-TYCOON-ROAD-DEPOT.md` (architecture section) to describe the Journey as the game.

**Done when:** the targets are met or Gary signs off on the gaps, `run_all.sh` and `OLD=1` pass, and Gary says "merge".

---

## Decisions for Gary (ask at the start of the phase that needs them)

1. **Name on screen:** "Next stop" for the sign and chip? "Journal" for the scrapbook?
2. **The rival:** name, look and personality (friendly-smug? flashy?). One rival, or one per act?
3. **Act titles and the draft cast** in Phase 3, and the line edits for new stop scenes.
4. **Yearly fork in Story mode:** merge it into act ends (recommended), or keep both?
5. **Garage:** rewards only in Story and buy in free build (recommended), or keep buying everywhere?
6. **Regions at launch:** Seaside + Mountain first (recommended), or all four?
7. **Free build pace:** same as Story or a little busier?
8. **Classic road setting:** keep for one release (recommended), or remove at the flip?

## Baseline

Recorded 2026-12-07 on `feat/tycoon-journey-0-baseline` (the live road, switch off). Re-run with
`bash tools/tycoon-road-depot/qa/interruptions.sh` (about a minute, no browser).

**How it's counted.** The scripted player (`qa/late_game_op.mjs`) plays the real engine: 5 scenarios × 20 seeds ×
120 months for each line. `qa/road_model.mjs` mirrors what the road would put in front of the player each month,
reading the same game state as `route-view.js` (townsfolk letters run the real `townsfolk.js`):
- **Pop-ups that stop the drive:** a big incident left unanswered at month's end, the yearly fork, the town mood
  pop-up, and in Story Chapters the "Chapter goal reached!" tip.
- **Tray items:** each new chip (`rvTrayItems`), each new letter counted once.
- **Ribbons:** the month-end ribbons (`rvAfterMonth`, at most 2) and Mack's month-end note.
- **Needs you:** items shown at one Depot visit a month (0–3).
- **Careful** player: answers everything sensibly (the existing "competent" player, which now also answers board
  offers in their last month, when Needs you lists them). **Lazy** player: builds, hires,
  adds room and pays for repairs, but drives past every choice. Mack takes the safe default, and nobody reads letters,
  answers billboards, does Tune-Ups or picks a year plan. Big incidents still pop up and get the cheapest answer.

Per 12 months, averaged over every month played. **Interruptions** = pop-ups + tray items + ribbons + Needs you items
(the four counters above; Phase 1's "50% fewer" target is measured on this total):

| Mode, player | **Interruptions** | Pop-ups | Tray items | Ribbons | Needs you | Player decisions | Mack decisions | Months with no player decision | Bankrupt (of 100) | Customers / cash at month 120 (median) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Balanced, careful | **41.3** | 1.5 | 5.6 | 17.1 | 17.1 | 11.2 | 0 | 6.0 | 0 | 2,541 / $266k |
| Balanced, lazy | **62.2** | 2.1 | 9.1 | 20.5 | 30.5 | 2.6 | 1.5 | 9.6 | 7 | 581 / $61k |
| Casual, careful | **46.3** | 1.6 | 7.4 | 18.7 | 18.6 | 11.8 | 0 | 5.7 | 0 | 4,792 / $1.93M |
| Casual, lazy | **68.0** | 2.5 | 10.9 | 22.2 | 32.4 | 2.7 | 1.5 | 9.5 | 0 | 3,981 / $1.42M |

_Lazy rows corrected in Phase 1._ The first count (Balanced lazy 61.6, 1 bankrupt, 731 / $81k; Casual lazy 64.9,
4,274 / $2.29M) never cleared the "service is back" notice for the lazy player. In the game, closing any dialog shows it
next and clears it. While it waits, the engine starts no new big incident, so the lazy player was shielded from them.
The model now clears it the way the game does (`OLD_MILESTONE=1` reproduces the rows above).

Years 3–10 only (the plan's "after year 2"), Balanced careful: pop-ups 1.4, tray 5.8, ribbons 17.8, Needs you 18.1
(interruptions 43.1), player decisions 12.5, months with no player decision 5.5. At most 3 pop-ups in one month.

What stands out:
- **A ribbon that never goes away.** "🏆 Company metric milestone reached" is about 11 of the ~17 ribbons a year. On the
  road nothing marks the milestone as seen (only the old pop-up's close button did), so the same ribbon comes back
  every month after the first milestone. Checked in the browser: it repeats month after month. Without it the
  Balanced careful total would be about **30.6**. Phase 1 fixes it; its comparison shows both numbers.
- **Board offers are worth a lot and are easy to miss.** Rival moves, partnerships, housing bids, contracts, crew
  shortages, slow economy and grants wait on a board for 6 months. Today the road only mentions them in Needs you in
  their last month. Answering them there takes a careful Balanced player from 1,579 to 2,541 customers at month 120
  (cash $185k → $266k). Phase 1 brings them to the road as stops.
- **Letters are the biggest tray source** (3 a year careful, about 7 lazy, since unread letters pile up), then repairs.
- **Needs you is nearly always full** for a lazy player (3 items most visits): "service restored" notices, Town Hall,
  unhappy speed, board offers.
- **A hands-off player stays small and sometimes goes broke.** The lazy player (Mack's safe choices only) goes
  bankrupt in 7 of 100 Balanced games (corrected count, see above) and ends with 581 customers against the careful
  player's 2,541. Waiting out Speed Waves and leaving billboards standing are the big costs.

**First real choice** (`qa/first_choice_test.py`, a new player who follows the guide at once, default speed):

| | Network choice on screen | First build, back on the road | First question while driving |
| --- | --- | --- | --- |
| Story (Casual) | 4.3 s, 5 tips dismissed on the way | 10.0 s | 26 s (15 s of driving): a letter from Rosa |
| Free build (Balanced) | 4.1 s | 9.8 s | 25 s (15 s of driving): a letter from Rosa |

So the first real choice already comes well inside 60 s for a quick tapper. The Story guide puts five tips in front of it.
A first-time reader will take longer; the target to watch is that the tips don't grow.

## Progress log

_(Each phase adds a short entry: branch, what changed, before/after numbers, open items.)_

**Phase 0, baseline and switch** (`feat/tycoon-journey-0-baseline`, 2026-12-07)
- Journey switch: Settings → Game flow → "Try the Journey (new)", or `?journey=1` (`?journey=0` turns it off). Kept in
  `localStorage['network-tycoon-route-view-v1'].journey`. Nothing reads it yet. Turning it on or off sends
  `road_action` with `kind` = `journey_on` / `journey_off` (no new event).
- Interruption counter: `qa/road_model.mjs` (what the road shows each month), a "lazy" player style and board-offer
  answers for the careful player in `qa/late_game_op.mjs`, `qa/interruptions_summary.mjs`, and `qa/interruptions.sh`
  to run it all. Numbers in "Baseline" above.
- New tests in `run_all.sh`: `journey-switch` (switch on, kept after reload, off from Settings and `?journey=0`, same
  road either way, Settings row contrast and size in light and dark), `first-choice` (seconds to the first real choice),
  and `interruptions`.
- Also fixed: the small grey hint text under every Settings toggle was 3.8:1 in light mode; now 5.7:1.
- Found, for Phase 1: the repeating milestone ribbon, and board offers that are only mentioned in their last month.

**Phase 1, the director** (`feat/tycoon-journey-1-director`, 2026-12-07)
- New `tycoon-src/modules/director.js` (`jd*`). With the switch on, every source in the table above becomes a stop.
  The tray shows one chip, "Next stop: …". Depot Needs you shows the same one item. Pop-ups from the old modal-close
  chain (recruit, infra, mood, recovery, facility, acquisition) no longer jump in; they wait their turn as stops.
- Rules as planned: urgent > story > optional; at least a month between optional stops; story 2 weeks after any stop;
  optional stops wait 2 months, then Mack picks (same words as today). Board offers wait until their last month,
  as today. A story stop that waits 2 months steps aside for others.
- A neighbor's worried letter about trouble already on the road (an outage, a billboard, a Speed Wave in their
  neighborhood) rides along with that stop instead of making its own.
- Month's end, switch on: "service is back", town mood and Depot news become ribbons and go in the Journal. Milestones
  go to the Journal only, and show as a ribbon only in a quiet December. At most 2 ribbons.
- Save: optional `game.journey = {seen, done, history, notes, active, opened, lastStopWeek}`, kept short (40 entries).
  Old saves start empty; nothing applied backward.
- Analytics: `stop_shown` (`kind`, `lane`), `stop_choice` (`kind`, `how`, `choice`). `road_choice` still fires.
  New GA4 custom dimensions `lane` and `choice`; GTM re-import needed.
- Fixed in both modes: the milestone ribbon that came back every month (now marked as seen); milestone words for
  kids ("Milestone: 250 customers!"); the tray chip is 44 px tall (was 42).
- Tests: `journey-director` and `journey-director-2` (14 test saves, old ones included, drive 12 months with the
  switch on: one tray item and one Needs you at most, no other pop-ups, no console errors) and `journey-stop`
  (tap the Next stop, answer it, nothing else opens; light and dark screenshots, contrast, tap size). The scripted
  player checks spacing and that no stop is left past its time (0 and 0).
- Numbers, per 12 months (Phase 0 baseline → today's road with the milestone fix → Journey):

  | Mode, player | Interruptions | Customers / cash at 120 | Bankrupt |
  | --- | --- | --- | --- |
  | Balanced, careful | 41.3 → 33.6 → **18.5 (−55%)** | 2,541 / $266k → **2,709 / $300k** | 0 → 0 |
  | Casual, careful | 46.3 → 39.7 → **20.1 (−57%)** | 4,792 / $1.93M → **4,926 / $2.11M** | 0 → 0 |
  | Balanced, lazy | 62.2 → 54.4 → **18.4 (−70%)** | 581 / $61k → **565 / $61k** | 7 → 7 |
  | Casual, lazy | 68.0 → 62.3 → **21.4 (−69%)** | 3,981 / $1.42M → **3,958 / $1.42M** | 0 → 0 |

  Careful players make the same number of choices (10.7 vs 11.2 a year) and end a little ahead, because board offers
  now reach them as stops. Most pop-ups in one month: 2 → 1.
- Open: hands-off play still goes broke in 7 of 100 Balanced games, on both roads. That is a balance question for a
  later phase (Mack's safe choices), not something the director changes.

**Phase 2, stops on the road** (`feat/tycoon-journey-2-stops`, 2026-12-07)
- The next stop is a wooden sign by the road in its neighborhood. The truck slows and pulls over (Reduce Motion: no
  easing). Crises pull over right away.
- Stop scene (`stops.js`): a dialog sheet over the road with the neighbor's face, plain lines, 2–3 choices with cost,
  "🐾 Mack's pick" and "Drive on (Mack decides at month's end)". Choices press the old dialog's own buttons out of
  sight, so rules and money are unchanged. When cash covers a purchase with $15k to spare, the "how will you pay?"
  screen is skipped.
- Callbacks 2–3 months after a choice: balloons or "💡 Lights back on" at that neighborhood, and a 💭 ribbon at most
  every 4 months, only in a quiet month. None for hires, upgrades, buyouts, story or cash.
- Fixed: an offer stop whose payment was cancelled could stall month's end (also on Phase 1's branch); old dialogs
  that re-click their own button after payment now work from the scene.
- Analytics: `stop_choice` also reports `choice=drive_on`. No new events, no GTM change.
- Tests: `journey-director` 1–5 answer every other scene and drive past the rest (no old pop-ups, focus in the
  scene); `journey-stop` pulls over in light, dark and both at night; new `journey-a11y` (dialog, Tab, Escape, 44 px,
  dark contrast, Reduce Motion). Full `run_all.sh` passes.
- Numbers, per 12 months (Phase 0 baseline → today's road → Journey). Money matches Phase 1: callbacks are only shown.

  | Mode, player | Interruptions | Customers / cash at 120 | Bankrupt |
  | --- | --- | --- | --- |
  | Balanced, careful | 41.3 → 33.6 → **21.2 (−49%)** | 2,541 / $266k → **2,709 / $300k** | 0 → 0 |
  | Casual, careful | 46.3 → 39.7 → **22.7 (−51%)** | 4,792 / $1.93M → **4,926 / $2.11M** | 0 → 0 |
  | Balanced, lazy | 62.2 → 54.4 → **18.4 (−70%)** | 581 / $61k → **565 / $61k** | 7 → 7 |
  | Casual, lazy | 68.0 → 62.3 → **21.4 (−69%)** | 3,981 / $1.42M → **3,958 / $1.42M** | 0 → 0 |

  Careful players are up about 3 a year from Phase 1 (18.5 → 21.2): the callback ribbons. Most pop-ups in one month: 1.
- Gary decided (2026-12-07): keep the callback notes as they are (one every 4 months at most); reword the message
  after a choice ("🛠 Emergency repair completed", "Development bid decision") in Phase 3; the cancelled-payment fix
  also went to Phase 1's branch.

**Phase 3, story as acts** (`feat/tycoon-journey-3-acts`, 2026-12-08)
- Story mode is four acts over the 18 chapters (the number goals stay underneath as the "done" check). Each chapter
  starts with a neighbor's stop (face, words, goal bar) and ends with their thanks; the chapter moves on from the
  road. The Depot's story card shows the act; no chapter-guide pop-ups with the switch on.
- Act end: a month of night drive, a Journal postcard, the act's vehicle, and the year plan when the year-end fork is
  within 2 months (it then doesn't ask again). Act 1 also offers free build.
- Rivals: Penny Pinch (Act 2, about 3 months after it starts in Story mode) and Baron Von Fiber, with faces and lines.
- Town Hall told by the nearest neighbor; Mack's tips inside stops (only the first-drive tip floats); short "done"
  pop-ups after a choice became a ribbon, and bid results got plain titles; "Coming up: …" on the HUD and home card.
- Old saves: chapter N stays chapter N; the old "Story One complete" screen goes straight to chapter 4; a finished
  campaign goes to free build with Act 4 done; one "new look" ribbon. Story time is also kept per act (`actPlayMs`).
- Analytics: new values only (`stop_shown` kind `intro`, `road_action` kinds `act_N_done`, `story_done`,
  `story_free`). No GTM change.
- Tests: `journey-acts` (old Story saves at chapters 1, 3, 4, 9, 18 and finished; the act end) and `journey-act1` (a
  new Story game plays chapter 1 with stops only). Full `run_all.sh` passes.
- Numbers (scripted player, 100 games per line): interruptions per 12 months, Phase 0 → Phase 2 → Phase 3: Balanced
  careful 41.3 → 21.2 → **21.4**; Casual careful 46.3 → 22.7 → **23.2**; Balanced hands-off 62.2 → 18.4 → **18.4**;
  Casual hands-off 68.0 → 21.4 → **21.4**. Customers, cash and bankruptcies as before. Story pace (Story mode, Journey
  on, median month each act ends): Casual 27, 61, 103, 106 (same goals on today's road: 28, 64, 108); Balanced 51 and
  102, Acts 3 and 4 not reached in 120 months (as today). Balanced story pace is a Phase 6 tuning question.

**Phase 4, Gary decided** (2026-12-08): vehicles are act rewards in Story mode and bought in the Garage in free build;
"Classic road (old)" stays in Settings for one release and goes in Phase 6; Phase 4 ships as one PR.

**Phase 4, the Depot and the Journal** (`feat/tycoon-journey-4-depot`, 2026-12-08)
- The Journey is now on by default. Settings has "Classic road (old)" for one release; `?journey=0` still works.
- The Depot is three tabs, Build (map, neighborhoods, speed), Crew (team, regions) and Money (last month, prices,
  loans), under "Next stop". Arrow keys move between tabs. Classic shares the new Depot: the old rooms are gone in
  both modes.
- New 📔 Journal (on the road and in the Depot): the act, postcards, neighbors, notes from the road, wrenches and
  sparkles, the Garage, milestones, Settings and "Start a new company".
- Removed: the room tiles, CEO insights, the cash-flow and reputation desks, the Challenges arcade, the Achievement
  Cabinet, and the Tycoon Shop and Tool chest tiles (about 5 KB of code). Their useful parts live in the tabs, the
  Journal and the stops.
- Wrenches: besides speeding up a build, a wrench pays half of a repair or a Tune-Up. On the road, glints are wrenches
  only. The bid game is now an optional stop ("New neighborhoods up for grabs"); a cash stop offers "Borrow a little"
  and "Look at prices".
- Garage: in Story mode, vehicles are act gifts; in free build they're bought. Mack and Pooch's floating bubble stays
  quiet on the Journey (stops carry their lines).
- Analytics: new values only (`depot_room` kinds `build`/`crew`/`money`, `road_action` kind `journal`, `stop_shown`
  kind `bid`, `stop_choice` choices `borrow`/`money`/`bid`). No GTM change.
- Tests: `dp`, `dp2` and `desks` rewritten for the tabs and the Journal; `rooms-classic` and `people-classic` run on the
  old road; tests written for the old road run with `QA_CLASSIC=1`. Full `run_all.sh` passes. Page size 393.3 → 388.0
  KB compressed (budget 395).
- Numbers (scripted player, 100 games per line): interruptions per 12 months, Phase 0 → Phase 3 → Phase 4: Balanced
  careful 41.3 → 21.4 → **21.8**; Casual careful 46.3 → 23.2 → **23.5**; Balanced hands-off 62.2 → 18.4 → **18.6**;
  Casual hands-off 68.0 → 21.4 → **21.6** (the new bid stop). Customers, cash and bankruptcies as before.

**Phase 5, Gary decided** (2026-12-08): Seaside and Mountain ship first (Farm and Lake later); free build has the same
stop pacing as Story; Phase 5 ships as one PR.

**Phase 5, regions as seasons** (`feat/tycoon-journey-5-regions`, 2026-12-08)
- Every 12 neighborhoods are a region; past the first, each new region is a pack (`regionPacks` in the engine): names,
  look, three neighbors, one rule. Shipped: 🌊 Seaside and ⛰️ Mountain. Bids stop at a region's edge; opening costs
  Seaside $90k, Mountain $240k (Casual ×1.25), from the Build tab or the "Over the hill" stop. Free build: 12 online for
  the first, then about 24 months apart; Story: no wait.
- Seaside: sea storms, warned a month ahead. **Storm Shelf**: 2 crews to the places that need it most, or sandbags
  (Mack). Mountain: rock makes coax and fiber cost ×1.5; rockslides. **The Detour**: tap a cable from ⚡ to 🏠 around
  rocks and closed roads (5–10 pieces; shortest gets a 🏅), or Mack's long way (shortest + 4). Classic road: storms just
  land, slides clear on their own.
- Look and cast: map pages and the road show beach or mountain scenery; a ribbon marks crossing the hill; Journal
  🗺️ Places; neighbors Kai, Grace, Nell, Ms. Reyes, Ben, Ranger Ollie. Old saves past 12 places keep everything and get
  one "News from past the hills" stop.
- Analytics: new values only (see the table below). Size: removed about 6 KB of dead CSS; budget 395 → 400 KB (Gary's
  call); page 395.8 KB.
- Tests: new `regions_test.py` (light and dark); `saves.mjs` big save opens Seaside and Mountain on its way to 30 places;
  harness opens regions, shelters storms, lays the shortest detour. Full `run_all.sh` passes.
- Numbers (scripted player, 100 games per line, Journey on): Casual careful end cash $2.18M → **$1.91M**; Balanced
  careful 0 bankruptcies, longest stretch with no decision after year 4 ≤ 7 months (Casual careful: 2 of 100 games reach
  9); interruptions per 12 months as before (Balanced careful 21.8 → 21.6, Casual careful 23.5 → 23.8). Casual
  hands-off end customers 3,958 → 3,338 (they reach new regions later); Balanced hands-off bankruptcies 7 → 7.
- Gary (2026-12-08): the Casual hands-off drop is acceptable for now; revisit after real play testing.

**Phase 6, Gary decided** (2026-12-08): remove the Classic road, the tray list and Needs you in Phase 6 (no extra
release first); ease the later Story goals so careful Casual finishes all four acts around month 80–90 and careful
Balanced reaches Act 4 by about month 120.

**Phase 6 done** (2026-12-08, branch `tune/tycoon-journey-release`):
- Story goals from chapter 7 on are easier: one Fast Fiber (was 2), 1,500 customers (2,000), 13 neighborhoods (16),
  3,000 customers (5,000), 16 neighborhoods instead of a fourth region (Mountain stays open to explore), four Fast
  Fiber (8), nine good months (12), 20 neighborhoods (24), $3M (5M). Neighbors' words, guide steps and the scripted
  player match. A region's first neighborhood can be built as soon as the region opens (`canBuild`), and the region
  stop is optional, so saving up for it never blocks a story stop.
- Story pace (scripted player, careful, 20 games, median month): Casual Act 4 114 (11 of 20 reach it by month 120)
  → **88 (19 of 20)**; Balanced Act 3 never → **118.5**, Act 4 never → **121.5 (16 of 20 by month 140)**. Act 1 is
  unchanged (Casual month 27, Balanced 51).
- Recap: "Here's where you left off" lists the stops you handled and the ones Mack handled, then "Coming up" (the
  next stop). Stop history keeps each stop's title and icon.
- First minute (new Story game, `first-choice`): the network choice is on screen 4.2 s after "Start your town", and
  the first Next stop 10 s in.
- Analytics: new events `act_complete` (`kind` `act_1`…`act_4`), `region_open` (`kind` `seaside`/`mountain`),
  `journal_open`, `stop_puzzle` (`kind` `storm`/`detour`, `how` `solved`/`cancel`/`mack`). `road_choice` keeps firing
  until Gary confirms the GA4 reports have moved to `stop_choice`.
- Removed: the "Classic road (old)" setting and `?journey=0`, the old tray list, Needs you (`dpComputeNeeds`), the
  Story One screen, the classic pop-up chain at month end and on load (waiting offers and Speed Waves only come as
  stops now), the town-mood pop-up and its insights dialog, the classic bid tile. Page 395.8 → 389.1 KB gzip.
- Targets (interruptions harness, Journey, 100 games per line): never two stops in one week (spacing breaks 0), no
  stuck stops, stops shown about 6–12 a year (one every 1–2 months), pop-ups about 1 a year (the year plan fork).
  Balanced careful interruptions 21.6 → 21.7, Casual careful 23.8 → 23.7. Act 1 in real minutes is not measured by a
  script; at 1× a month takes about 13 s of driving, so Casual's 27 months are about 6 minutes of driving plus stops
  and Depot time.
- Tests: the `QA_CLASSIC=1` tests run on the Journey (`cards`, `drive`, `tray`, `pressure`, `townsfolk`, `late-game`
  now drive on past stops or answer them); `journey-switch` checks the Classic road can't come back; `story2`,
  `rooms-classic` and `people-classic` are retired.

## Tag Manager and GA4 to do (Gary, once, after the last phase)

Gary does all of these together when the Journey is finished. Each phase adds its rows here. The GTM file
`docs/analytics/gtm-ga4-network-tycoon.json` on `main` always holds everything below, so **one** re-import covers
every phase.

| Phase | Tag Manager (one re-import covers all) | GA4 custom dimensions (event scope) |
| --- | --- | --- |
| 0 | none (`road_action` kinds `journey_on` / `journey_off` reuse `kind`) | none |
| 1 | new events `stop_shown`, `stop_choice` in the trigger; new variables `DLV - nt_lane`, `DLV - nt_choice` and tag rows `lane`, `choice` | `lane`, `choice` |
| 2 | none (`stop_choice` gains choice value `drive_on`; same event and param) | none |
| 3 | none (new values only: `stop_shown` kind `intro`, `road_action` kinds `act_1_done` … `act_4_done`, `story_done`, `story_free`, and story `stop_choice` choices) | none |
| 4 | none (new values only: `depot_room` kinds `build`, `crew`, `money`; `road_action` kind `journal`; `stop_shown` kind `bid`; `stop_choice` choices `borrow`, `money`, `bid`) | none |
| 5 | none (new values only: `stop_shown` kinds `region`, `sea`, `slide`, `packnews`; `stop_choice` choices `open`, `crews`, `sandbags`, `route`, `long`, `thanks`) | none |
| 6 | new events `act_complete`, `region_open`, `journal_open`, `stop_puzzle` in the trigger (they reuse `kind` and `how`; no new variables or tag rows) | none |

**Steps when it's time.**
1. In Tag Manager, open container `GTM-TS2V39LR`. In Chrome, also tick "Inherited access" in the account filter, or
   the container won't show.
2. Go to Admin → Import Container and choose the file above from `main`. Pick Default Workspace, then **Merge →
   Overwrite conflicting**. Never use the top-level Overwrite: it wipes the workspace, including the Google tag.
3. Publish with the version name "Journey (stops and analytics)".
4. In GA4 property `G-7KFBVB9P6D`, go to Admin → Custom definitions and add each dimension in the table (event scope,
   parameter name = dimension name).
5. **Check it worked.** Run GTM Preview on `/tycoon/?journey=1` and drive until a "Next stop" shows. The GA4 tag
   should fire on `stop_shown` with `lane`. GA4 Realtime should then list `stop_shown`.
