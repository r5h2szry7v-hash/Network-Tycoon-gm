# Pawprint Pursuit: deep evaluation and recommendations

*Evaluated December 2026 against `public/paws/index.html` on branch `main` (commit 3a68c60).*

## How this was evaluated

1. **Code read-through.** I read the whole game module (`public/paws/index.html`, lines 301–504) and the layered CSS.
2. **Device screenshots.** I captured the home, tutorial and play screens at levels 1 and 13 with Playwright on five viewports: iPhone SE (320×568), iPhone 13 (390×664), iPhone 14 Pro Max (430×740), iPhone 13 landscape (750×342) and desktop (1366×850). I also measured where the maze and controls sit on each screen.
3. **Play simulation.** I ported `buildMaze` and `moveCats` faithfully into a headless simulator, including the 160 ms cat tick, the 145/105 ms player step, the cat behaviours, the prizes, Splash and Squeak. A bot played 150 runs per level at 16 sample levels from 1 to 60, using both the phone and desktop maze sizes. It ran in three modes:
   - **Careful + helpers:** avoids cells next to cats and uses Splash and Squeak when a cat comes within 2 tiles.
   - **No helpers:** careful, but never uses Splash or Squeak.
   - **Careless:** ignores the cats completely and walks the shortest route to each goal.

The bot reacts instantly and never mis-swipes, so it plays better than a human would. The important result is the **careless** mode, because that bot makes no effort to avoid cats at all.

---

## Executive summary

Pawprint Pursuit's presentation is strong: the character art is charming, it has six palettes, reduced-motion support, cloud save and a thoughtful catch and win staging. **Two things hold it back:**

1. **On phones you cannot reach all the controls.** On every phone size tested, the D-pad's *Down* button, the *Squeak* button and the Restart/Home row sit below the fold. The page can't be scrolled to reach them (`body.playing{overflow:hidden}`). In landscape the maze shrinks to a 156 px strip with 5–7 px tiles.
2. **The game has no challenge curve and no economy.** A bot that **ignores the cats entirely** still clears **91–100% of mazes at every level from 1 to 60**, and loses less than one heart per maze on average. Cat speed stops changing after level ~18 because of tick quantisation, and maze size stops growing at level 10. Nothing is earned, spent or unlocked, so there's no reason to play maze 14 rather than maze 4.

Recommended order: **fix the mobile layout (P0)**, then **add stars and Biscuits with a cosmetic shop (P1)**, then **rebuild the difficulty arc around threat rather than size (P1)**, then **add new objectives, maze features and art polish (P2)**.

---

## 1. Layout

### Measured on device (level 1 / level 13)

| Viewport | Maze width | Tile | D-pad *Down* (top–bottom) | *Squeak* button | Restart/Home row |
|---|---|---|---|---|---|
| iPhone SE 320×568 | 320 px | 23 / 20 px | 570–627 / 612–669 **(off-screen)** | **off-screen** | **off-screen** |
| iPhone 13 390×664 | 390 px | 29 / 25 px | 636–705 / 692–761 **(cut off / off-screen)** | **off-screen** | **off-screen** |
| iPhone 14 Pro Max 430×740 | 430 px | 32 / 27 px | 676–745 / 733–802 **(cut off / off-screen)** | **off-screen** | **off-screen** |
| iPhone 13 landscape 750×342 | **156 px** | **7 / 5 px** | visible | visible | hidden |
| Desktop 1366×850 | 601 / 622 px | 33 / 25 px | visible | visible | visible |

On every phone the document's `scrollHeight` equals the viewport height, so there's no way to scroll to the missing controls. The only way to move down is to swipe.

**Root causes**
- In `fitGameLayout()` (line 405), when `portraitMobile` is true, `boardWidth = availableWidth`. The width ignores `availableHeight`, so the square-ish maze fills the full width and pushes the controls out of view. Levels 10 and up use 15×17 on phones, which makes the board taller than it is wide and the problem worse.
- `body.playing{height:100svh;overflow:hidden}` turns any overflow into unreachable UI.
- In landscape, `availableHeight` collapses to its 130 px floor. Item emoji and actor sprites don't scale down with the tiles, so cookies and the door render larger than their cells and overlap the walls (see the landscape screenshot).
- The CSS has been patched in layers. `.tile.wall` is redefined at least six times and `.tile.exit:after` four times, which makes layout bugs like this hard to reason about.

**Recommendations**
- **P0: fit the board to both dimensions everywhere.** Use `boardWidth = min(availableWidth, availableHeight * width/height)` in portrait too. Then make the controls compact before shrinking the board further:
  - Move Splash and Squeak beside the D-pad instead of stacking them.
  - Fold Restart and Home into the Pause sheet, which also stops accidental restarts.
  - Hide the redundant goal sentence once the level intro has shown it, and keep only the `🍪 3/9` counter in the HUD.
- **P0: make swipe the primary input on touch screens.** Show the D-pad only when the user turns it on (a setting) or when no swipe has happened in the first 5 seconds. A maze game on a phone should spend its vertical space on the maze.
- **P0: landscape.** Put the maze on the left, use full height, and stack the controls in a right-hand column. Size emoji with `font-size: calc(var(--tile) * .7)` and give actors `max-width:100%`.
- **P1: choose portrait maze shapes that fit the screen.** A 9:16 phone has roughly 390×430 px left for the board after compact controls. Shapes like 13×15 or 15×17 cells fit that; growing width alone does not. Also consider a fixed tile size of at least 26 px with a camera that scrolls with the dog for large mazes, rather than shrinking tiles to 20 px.
- **P1: consolidate the CSS** into one ruleset per component. Stop appending override blocks.

### Home screen
- The display headline's negative letter-spacing makes the words run together: it reads "Outrunthe / catcrew." Loosen the tracking to about −0.03em.
- The cats are the stars of the premise but don't appear on the home screen; it shows only the dogs. Add the three cats peeking in from the edge.
- The copy says "stay ahead of **three** cats", but levels 1–4 have one cat. Say "the cat crew" instead.
- On a phone the dogs sit below the buttons, so the home screen needs a scroll and the art is the last thing a player sees. Put the art first, at about 40% of the viewport, with buttons beneath.
- Restyle "Game selector" as a plain link. Right now it's underlined text inside a button.

---

## 2. Gameplay

### What works
- Recursive-backtracker mazes with 13% braiding give connected layouts with some loops. The generator checks that goals are reachable and that cats spawn a safe distance away.
- The three cat personalities (direct chaser, interceptor, wanderer) are a good idea.
- The catch staging works well: a frozen board snapshot, a line of cat dialogue and a 3-2-1 countdown.

### Problems

| # | Finding | Evidence |
|---|---|---|
| G1 | **The cats aren't a threat.** The player steps every 145 ms (105 ms on zoomies). The fastest cat steps every 1,280 ms at level 1 and every 640 ms at its fastest, so the player is 4.4–8.8× faster. | Simulation: the careless bot wins 93–100% at every level. |
| G2 | **Three ways to neutralise cats, two of them free every maze.** The Squeak prize 🪇 freezes all cats for **10 s**. The free Squeak toy 🧸 makes the player untouchable for **12 s**. The free Splash 🪣 teleports every cat 7+ tiles away. The careful bot with helpers loses 0.00–0.18 hearts per maze. | Lines 414, 455, 456 |
| G3 | **Two of the three objectives are the same task.** "3 toys" and "3 bells" differ only in the icon, and each takes about 10 s. Two thirds of all mazes are these short fetches. | Line 351; simulation average 9–15 s |
| G4 | **Predictable geometry.** Start is always top-left and the exit is always bottom-right. | Line 350 |
| G5 | **The interceptor barely intercepts.** It aims one tile ahead of the dog, and only while a key is held. | Line 466 |
| G6 | **Dead code.** The 65% catch chance in `moveCats` has no effect: on a failed roll the cat steps onto the player anyway and line 471 registers the catch. | Lines 469–471 |
| G7 | **Pausing doesn't pause the timers.** Freeze, zoomies and the toy are stored as absolute `Date.now()` deadlines, and the toy uses a `setTimeout`, so Pause and backgrounding the tab use up the boost. | Lines 414, 455, 496, 503 |
| G8 | **A catch costs almost nothing.** Collected items are kept and the player respawns at the start. This is good for young players, but nothing rewards playing cleanly. | Line 431 |
| G9 | **Naming collision.** "Squeak" is the 🪇 freeze prize, the 🧸 decoy button *and* the "squeaky toys" objective. The 🪇 maracas also don't read as "squeak". | Lines 280, 367 |

### Recommendations
- **Give the cats real pursuit.** Classic maze-chase design works here: alternate *chase* phases (about 7 s) with *scatter* phases (about 5 s, with cats heading to their home corners), and signal each change with a tail-flick and a sound. Chasing becomes predictable and readable, and the quiet windows become routes the player can plan.
- **Make the interceptor aim 3–4 tiles ahead** along the dog's current corridor. Turn the wanderer into a **"shadow"** that moves randomly until the dog is within 5 tiles, then charges at 1.3× speed.
- **Fix the speed model.** Move cats on their own accumulators (a 50 ms tick or rAF) so per-level speed changes actually show up (see §5). Smooth the movement by tweening the cat between tiles over its step interval.
- **Turn helpers into a resource.** Splash and Toy should become **charges** that the player buys or earns (see §3), not free per-maze resets. Shorten the freeze prize to 5 s and the toy to 7 s, and stop the toy acting as a full invulnerability window: cats that reach the toy bat it toward the nearest corridor.
- **Objectives with distinct verbs:**
  - *Treat trail* (collect N): keep as is.
  - *Bell hunt* (3 bells): ringing a bell **wakes every cat for 3 s at 1.5× speed**, so it becomes a risk/reward fetch.
  - *Squeaky toys* becomes *Fetch*: carry one toy at a time back to the dog bed at the start. A carrying run reverses the route.
  - *New, from level 10:* **Key & gate.** Collect a bone-key to open a coloured gate around the exit.
  - *New, from level 15:* **Sneak.** Reach the exit without being seen. Cats have a 3-tile line-of-sight cone, and being seen triggers a chase.
- **Vary geometry.** Randomise start and exit corners, sometimes put the exit in the centre, and add 1–2 "hide-out" tiles (dog houses) where cats lose track of the dog.
- **Fix G6** by deleting the dead branch, or make "cat lunges" a real, readable near-miss: the cat bounces off with a "hiss" so a near-miss shows on screen.
- **Fix G7** by storing remaining durations and a `pausedAt` offset, then shifting all deadlines on resume.

---

## 3. Economy (currently none)

The only progress signal is "best level". There's no score, currency, stars or unlockables. The Daily mode has a hidden score (`(3-lives)*95 + extra moves*2`, line 476) that players never see.

### Proposed economy for a family-friendly, no-ads, no-IAP game

**Earn**
- **Biscuits 🦴** (the soft currency): each treat collected on the board = 1. Every maze also seeds 3–6 optional bonus biscuits off the main route, as a risk/reward detour.
- **Stars per maze (0–3):**
  - ★ clear the maze
  - ★ lose no hearts
  - ★ finish under a par time, shown as a pawprint timer on the HUD
- Stars pay a biscuit bonus (5/10/20) and are tracked per maze number, which makes replaying worthwhile.

**Spend (Doghouse shop)**
- **Helper charges:** Splash 🪣 (15 🦴) and Squeak toy 🧸 (20 🦴). Hold a maximum of 3 of each. Give the player 2 of each at the start so new players aren't punished.
- **Cosmetics:** collars, bandanas, hats and trail effects (paw prints, sparkles). Price them at 60–300 🦴. The six palettes currently free in settings can stay free.
- **Unlockable pups:** the existing art supports two dogs. New dogs could unlock at star totals (for example 30★ and 75★). This is the biggest motivator, so it's worth commissioning art for it.

**Sinks and faucets.** Roughly 15–25 🦴 per maze by level 10 and a 20 🦴 helper means an average maze pays for one helper with room to save. A cosmetic every 5–8 mazes keeps a steady cadence of rewards.

**Surface it.** Show a biscuit counter in the HUD, a star summary on the win card ("★★☆ — beat 0:24 for the third star"), and the Daily score on the Daily result.

Sync everything through the existing `pawprintPursuit` cloud-save key: add `biscuits`, `stars{}`, `owned[]` and `charges{}` to `prefs`.

---

## 4. Art and feel

**Strengths:** the dog and cat illustrations are high quality and consistent, the palettes are good, the walls look tactile, and the reduced-motion support is thorough.

**Recommendations**
- **Replace the emoji items with illustrated sprites** in the style of the dog and cat art. Platform emoji (🍪 🪇 🧲 🚪 🪣) render differently on each OS, clash with the illustrated characters, and become unreadable at 20 px tiles. The priorities are the treat, the exit (a dog-flap that visibly **opens** when the goal is done) and the three prizes.
- **Distinguish the two black cats.** At game scale the sleek and fluffy black cats are indistinguishable, so the interceptor can't be read. Give each cat a coloured collar matching their role (red for chaser, blue for interceptor, green for shadow) and a matching tile tint on their next step.
- **Readable threat.** Add an "!" pop when a cat locks on, ear-flattening before a chase phase, and a short trail behind fast cats.
- **Make the floor feel like a place.** The floor is plain off-white and every maze looks the same. Theme environments by level band: backyard (grass and fence walls), kitchen (tiles and counters), park (hedges), and night (lamp-lit with a darker floor). Each band can retint the walls with the existing palette tokens and add a 2–3-tile prop set.
- **Exit state.** Today the locked and open exits differ only by a glow. Use a closed flap with a padlock, then an open flap with light spilling out, and add a short arrow that points toward the exit once the goal is complete.
- **Result card copy.** It always says "A treat trail well played" even on bell and toy mazes (line 478). Make it match the goal, and show stars and biscuits.
- **Animation.** Dogs move tile-to-tile with a hop, which is good. Cats teleport between tiles, because `movedUntil` only toggles a class. Tween cats between tiles too.
- **Audio.** The synthesised beeps are fine for a placeholder. Add a soft looping track that switches layers for chase and scatter, plus a bark on pickups and a meow or hiss on catches.

---

## 5. Difficulty arc and progression

### Current curve (simulation)

| Level | Goal | Size (phone / desktop) | Cats | Cat step (formula → **actual**) | Careless bot win % (phone) | Hearts lost / maze (careless) |
|---|---|---|---|---|---|---|
| 1 | treats | 13×13 / 17×13 | 1 | 1212 → **1280 ms** | 99% | 0.23 |
| 5 | toys | 13×15 / 19×15 | 2 | 1060 → **1120 ms** | 96% | 0.29 |
| 8 | toys | 15×15 / 21×15 | 3 | 946 → **960 ms** | 95% | 0.57 |
| 13 | treats | 15×17 / 23×17 | 3 | 756 → **800 ms** | 99% | 0.52 |
| 17 | toys | 15×17 / 23×17 | 3 | 642 → **800 ms** | 94% | 0.71 |
| 20 | toys | 15×17 / 23×17 | 3 | 629 → **640 ms** | 94% | 0.67 |
| 40 | treats | 15×17 / 23×17 | 3 | 546 → **640 ms** | 97% | 0.63 |
| 60 | bells | 15×17 / 23×17 | 3 | 484 → **640 ms** | 96% | 0.65 |

The careful bot with helpers wins 97–100% at every level. Average clear time is 9–28 s.

**Diagnosis**
- **The curve flattens at level ~18.** Cats are checked on a 160 ms `setInterval` (line 404), so a cat's real step time is rounded up to a multiple of 160 ms. Every value between 481 and 640 ms becomes 640 ms. From level ~18 to beyond level 60 the cats don't get faster at all, even though the formula keeps falling.
- **Maze size stops growing at level 10** (`stage` caps at 3), and the cat count stops growing at level 8. **After level 18 every maze is mechanically the same.**
- **Difficulty rises in steps, not a curve.** New cats arrive at levels 5 and 8, which are deliberately short toy mazes, but nothing teaches what a second cat changes.
- **No mastery reward.** Losing every heart only restarts the same level number with a new random maze, so failing and succeeding feel similar.

### Recommended arc: 5 chapters of 8 mazes, then Endless

| Chapter | Mazes | New idea (taught in maze 1 of the chapter) | Cats | Cat step | Systems |
|---|---|---|---|---|---|
| 1. Backyard | 1–8 | Treats, exit, one chaser; prizes introduced one at a time (zoomies in maze 2, freeze in maze 4, magnet in maze 6) | 1 | 900 → 750 ms | Helpers explained, 2 free charges |
| 2. Kitchen | 9–16 | Interceptor cat; Bell hunt (bells wake cats) | 2 | 750 → 620 ms | Shop opens, stars start to matter |
| 3. Park | 17–24 | Shadow cat; Fetch objective; hide-out doghouses | 3 | 650 → 540 ms | First pup unlock (30★) |
| 4. Rooftops | 25–32 | Key & gate; one-way pet doors | 3 | 560 → 470 ms | Chase/scatter phases tighten (8 s / 4 s) |
| 5. Night | 33–40 | Sneak objective with sight cones; a darker floor that shows only a radius around the dog | 3 + 1 kitten that only moves when you move | 480 → 420 ms | Second pup unlock (75★) |
| Endless | 41+ | Random mix of everything; a +3% speed bump every 5 mazes, capped at 360 ms | 3–4 | — | Weekly best-run streak; biscuits ×1.5 |

**Guiding principles**
- **Introduce one new thing per chapter**, teach it in a safe maze, then combine it with earlier ideas.
- **Use a saw-tooth curve within each chapter**: hard, hard, *breather*, harder, with the last maze of each chapter as a "boss" maze (bigger, every cat, a par-time star).
- **Target win rates for a real child or adult player**, measured through the existing `ntTrack` events: about 95% first-try clears in Chapter 1, 75–85% in Chapters 3–4, and 60–70% in Night.
  - Note that the careless bot is far better than a human at steering. Its 95% at level 60 means the cats have no effect, not that humans clear 95%.
  - Add `ntTrack("level_fail", {level, hearts, seconds})` and a per-catch event so the analytics can tune the curve.
- **Give the chapters a map.** Replace "Maze 14" with a chapter-map screen of 8 nodes with star counts. This also gives the home screen a progress visual and "Continue" a destination.
- **Keep it gentle for young players.** Add a "Puppy mode" toggle in settings with half-speed cats, unlimited helpers and no hearts, so the harder default curve doesn't shut out the youngest players.

---

## 6. Technical notes found during review

- `save()` serialises the whole grid to `localStorage` after every player step and every cat move (lines 416 and 473). With cloud-save's `setItem` hook (`cloud-save.js:694`) this is the busiest write path in the portfolio. Throttle it to about once per second, plus on `pagehide`.
- `render()` rewrites every item node's text on every move (line 394). Update only the cells that changed.
- `useBucket` shuffles with `Math.random()` (line 456), so Daily runs aren't fully deterministic. Use `daily.random`.
- The tutorial says "Every few mazes bring a new goal", but the goal changes every maze.
- `design/pawprint-pursuit-roadmap.md` says one cat on levels 1–3 and two on 4–6. The code uses one cat on 1–4, two on 5–7 and three from 8.

---

## Prioritised backlog

| Priority | Item | Effort |
|---|---|---|
| **P0** | Fit the board to height on phones; make all controls reachable; repair landscape | S |
| **P0** | Make Pause actually pause boosts and the toy timer | S |
| **P1** | Cat movement on a fine-grained clock, with cats tweened between tiles | S |
| **P1** | Stars, par timer, biscuits and the result-card summary | M |
| **P1** | Helpers become purchasable charges; shorter freeze and toy | S |
| **P1** | Chase/scatter phases; better interceptor; shadow cat | M |
| **P1** | Chapter structure and chapter map; difficulty table as data, not formulas | M |
| **P2** | Distinct objectives (Bell wakes cats, Fetch, Key & gate, Sneak) | M–L |
| **P2** | Illustrated item sprites, collars for the cats, an opening dog-flap exit | M (art) |
| **P2** | Environment themes per chapter; music | M–L |
| **P2** | Doghouse shop, cosmetics, unlockable pups | L (art) |
| **P2** | Puppy mode accessibility toggle | S |
| **P3** | Throttled saves, diff rendering, deterministic Daily, CSS consolidation | S–M |
