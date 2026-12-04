# Pawprint Pursuit

## Game concept

A colorful, mobile-friendly maze chase starring the two portfolio dogs and three mischievous cats: a sleek black cat, a fluffy black cat, and a gray cat. Each level generates a new connected maze with a few alternate routes. The player completes one of three rotating goals, gathers temporary boosts, and reaches the glowing exit while avoiding the cats.

The first playable slice uses three goal types:

- Collect the treat trail, then reach the exit.
- Find three squeaky toys, then reach the exit.
- Ring three bells, then reach the exit.

Map prizes have distinct effects: zoomies briefly increase movement speed, a squeaker distracts and stuns the cat crew, and a treat magnet collects nearby treats. Lives, an optional pause, restart, and keyboard, swipe, and direction-pad controls are included in the first slice.

## Characters and animation direction

- Use the existing tan and dark dog assets as selectable heroes.
- Use the three matching cat illustrations as the pursuing characters.
- Keep a gentle idle bob on the home page and an energetic hop on maze movement. Cats get distinct direct-pounce, intercept-scamper, and wandering animations; stun pickups pause them with orbiting sparkles.
- Celebrate pickups, cat encounters, and completed mazes with visual reactions. Both dogs join the level-end scene, and the caught scene gives the cats a playful reveal. Respect the portfolio reduced-motion preference throughout.
- Later polish can add blink and tail-swish details without changing the established character art.

## Home page and tutorial

The game home page has Start/Continue, How to Play, Pup & Colors, and a direct link back to the game selector. The compact illustrated tutorial explains movement, objectives, cat encounters, and the exit with four visual cues. It is available from the game home page at any time and can be closed or skipped.

## Progression and difficulty

Early levels use compact 17×13 mazes. The map expands gradually to 19×15, 21×15, and 23×17. Later stages tighten cat movement intervals and add more prizes. Goals cycle in a predictable pattern so players know what kind of task to expect while maze routes remain randomized.

The maze is carved from a connected randomized path network, then some walls are opened to create loops. The exit and objectives are placed on walkable cells. Future progression can add one-way doors, switches, and challenge variants after play pacing is established.

## Portfolio integration

The game uses `pawprintPursuit` as its cloud-save game ID, the shared portfolio settings shell, and the shared home link. A local game record keeps the current level, best cleared level, and selected dog. The shared portfolio preference stores palette, dark mode, motion, and text scale. The service worker precaches the entry page and character art for offline launches.

## Locked roadmap (December 2026)

Agreed after the deep evaluation in `design/pawprint-pursuit-evaluation.md`. Work runs top to bottom; each phase ships on its own.

### Phase 7: Playable everywhere (P0)
- Fit the maze to the available width **and** height on every viewport; every control (D-pad, Splash, Squeak, Pause, Restart, Home) must be on screen without scrolling on a 320×568 phone.
- Landscape phones: maze left at full height, controls in a right-hand column; item and actor art scales with the tile.
- Pause and backgrounding freeze every timer (zoomies, freeze, toy decoy, cat steps).

### Phase 8: Cats with intent (P1)
- Cats run on their own fine-grained clock so every speed step in the difficulty table is real (no 160 ms rounding).
- Chase/scatter rhythm: cats alternate a chase phase with a short scatter phase toward their home corners, signalled visually.
- Roles: **Chaser** (direct), **Interceptor** (aims 3–4 tiles ahead along the dog's corridor), **Shadow** (wanders until the dog is within 5 tiles, then charges).
- Helpers rebalanced: freeze prize 5 s, squeaky-toy decoy 7 s; dead catch-chance code removed.

### Phase 9: Stars and Biscuits (P1)
- Up to 3 stars per maze: clear it, lose no hearts, beat the par time.
- Biscuits 🦴 earned from treats and star bonuses; spent on Splash and Squeak **charges** (max 3 each, new players start with 2 of each). Helpers no longer refill for free every maze.
- Win card shows stars earned, biscuits earned, and what the next star needs. Saved in the existing `pawprintPursuit` record (cloud-synced).

### Phase 10: Chapters (P1)
- Difficulty is a data table, not formulas: five chapters of eight mazes (Backyard, Kitchen, Park, Rooftops, Night), then Endless.
- Each chapter sets maze size, cat roster, cat speed range, prizes, and chase/scatter timing; each introduces one new idea; maze 8 of each chapter is a boss maze.
- Start and exit corners vary from Chapter 2.
- Chapter name and maze-in-chapter shown on the HUD, level intro and home screen.

### Phase 11: Distinct goals and maze features (P2)
Each chapter adds one idea and keeps the earlier ones:
- **Kitchen: bells wake the cats.** Ringing a bell sends every cat on a 3 s rush at 1.5× speed.
- **Park: doghouses.** 1–2 hideouts in dead ends. Cats can't get in, and a hidden dog is out of sight, so the cats lose the scent and poke around.
- **Rooftops: Fetch, and the key and gate.**
  - Fetch replaces "3 toys": carry one toy at a time back to the 🧺 basket at the start. A catch drops the toy back where it was.
  - A fence guards every approach to the exit until the dog picks up the 🗝️ key, which sits well away from the exit. Cats hop the fence.
- **Night: stealth.** There's no chase rhythm. Cats patrol between the goals left, the exit and their home corners; no two cats head for the same spot, so the exit is guarded but never camped. Each cat sees 5 tiles straight ahead (shown as a yellow sight line) plus any tile next to it. Being seen sets that cat chasing for 6 s with a "!".

### Phase 12: Art and sound (P2)
- Illustrated item sprites replace emoji; cats get role-coloured collars; the exit is a dog-flap that opens.
- Per-chapter floor and wall themes; music that layers up during chase.
- Home screen shows the cats and a chapter map; headline tracking loosened.

### Phase 13: Doghouse shop and Puppy mode (P2)
- Cosmetics (collars, bandanas, trails) and unlockable pups at star thresholds.
- Puppy mode: half-speed cats, unlimited helpers, no hearts.

### Ongoing hygiene (P3)
- Throttle saves to about once a second plus `pagehide`; render only changed cells; deterministic Daily randomness; consolidate the layered CSS.
- Re-run `tools/paws-sim/difficulty-sim.mjs` after any balance change.

## Status

- **Phases 7–10: implemented** on `claude/confident-clarke-2qnkkg`, not yet released.
  - Rules live in `public/paws/engine.mjs` (chapter table, maze generation, cat decisions, par, stars, biscuits). The game and `tools/paws-sim` both import it.
  - `node tools/paws-sim/check-mazes.mjs`: 7,680 mazes across levels 1–64, phone and desktop. Every goal and exit is reachable and cats spawn at least 6 steps away.
  - `node tools/paws-sim/difficulty-sim.mjs`: a bot that ignores cats now wins 55–68% in Backyard and 15–37% from Park on. Before, it won 95–100% at every level. Careful and human-like bots win 88–100%, earn 2.4–2.9 stars and 22–40 biscuits per maze.
  - Checked in Playwright on iPhone SE, iPhone 13, iPhone 14 Pro Max, iPhone 13 landscape and a 1366×850 desktop: every control is on screen, pause freezes all timers, and the win/loss/shop flow saves correctly.
  - Next: tune the chapter table from `level_complete`/`level_fail` analytics after release.
- **Phase 11: implemented** on the same branch.
  - Rules are in `engine.mjs`. `check-mazes.mjs` also verifies that every item and doghouse can be reached with the gate shut, that every gate has exactly one key, and that every Fetch maze has a basket.
  - Simulator, careful bot: Backyard 96–100% win, Kitchen 100%, Park 90–100%, Rooftops 72–98% (Fetch with a gate is the hardest maze type), Night 82–98%, Endless about 82%. Bells and toys mazes stay short breathers.
  - Played to a win in the browser on level 26 (Rooftops Fetch with a gate) and level 34 (Night Fetch with sight lines): the toys, key, gate and spotted cues all fire, and the result card and save advance to the next maze.
- **Ongoing hygiene: done** on the same branch.
  - Saves are batched to at most one a second during play. Wins, losses, purchases, hiding the page and leaving it still save at once.
  - Render writes a maze cell or HUD line only when its content changes.
  - In the Daily Pack, cat choices, Splash and the toy toss come from the day's seed. Two runs with the same inputs now see the same cats.
  - CSS: 42 declarations that a later rule always overrode, and 16 rules left empty, were removed. 72 before/after screenshots (4 devices, light and dark, home, tutorial, settings, play and pause) show no visible change.
  - Returning players get Resume game as the first, highlighted home button; New adventure steps back.
- **Phase 12, step 1 (art): implemented** on the same branch.
  - `public/paws/sprites.mjs` holds vector sprites drawn to match the painted pictures (warm brown outlines, flat fills, one highlight): treat bone, teddy, bell, key, zoom bolt, rubber duck, magnet, basket, doghouse and padlock. They replace the emoji on the board, the goal line and chip, pickup bursts, the toy decoy, the carrying badge, the gate lock and the tutorial.
  - The exit is a wooden door with a paw-print dog flap. The flap swings up over a warm light when the goal is done.
  - Each cat stands on a ring in its own collar colour: Kitty teal (chaser), Kit’n pink (interceptor), Westley gold (shadow). A tutorial step explains them.
  - Each chapter has its own floor and walls (hedges, kitchen tiles and cabinets, flowering bushes on a sand path, terracotta shingles, starry night stone), mixed into whichever palette the player picked, in light and dark mode.
  - Toasts and button labels keep their emoji; they are text.
- **Phase 12, step 2 (sound and home): implemented** on the same branch. Phase 12 is complete.
  - `public/paws/music.mjs` plays a four-bar loop synthesised in the browser, in its own key and tempo for each chapter. Soft chords and a plucked arpeggio play whenever a maze is running. Bass and drums fade in while cats chase (the chase phase, a bell rush, or a Night cat that has spotted the dog) and fade out when they scatter. Night is a hushed minor loop with a ticking clock.
  - The music stops when the game is paused, hidden, finished or at home. It has its own Music switch in Settings and stays silent when sound effects are off.
  - Measured from a rendered recording: the music averages 0.002–0.003 calm and about 0.006 in a chase, below a treat pickup's 0.0085. Each note's volume starts at zero, so notes don't click as they start.
  - Home screen: looser headline letter spacing; the three cats peek over the pups; a chapter map shows each chapter's look, stars out of 24, locks on chapters not reached yet, and a pulsing ring on the current chapter.
- **Phase 13, step 1 (Puppy mode): implemented** on the same branch.
  - A Settings switch. Cats move at half speed (`levelConfig(level, { puppy: true })` doubles the step time). Splash and Squeak are free and come back once their effect ends. A catch costs no heart: the cat bounces to the far side of the maze, stunned for 1.5 s.
  - The puppy Mack and Pooch art (`public/images/companions/`, from main #118) appears only while Puppy mode is on: home, maze, tutorial, pup picker, outcome and result card. Regular play keeps the regular pictures.
  - Puppy wins advance the adventure and earn half the goal items in biscuits, but no stars. A maze played with Puppy mode on at any point earns no stars, even if it is switched off before the exit, and this survives a resume.
  - The Daily Pack is always the regular chase.
  - Checked: a full Puppy mode win on level 26 at normal cat speed; regular play, saves, pause, music and Daily determinism unchanged.
- **Phase 13, step 2 (Doghouse shop): implemented** on the same branch.
  - A Doghouse button on the home screen (in place of "Pup & colors"; settings stay under the header gear) opens the shop: a preview of your pup as dressed, your biscuits and stars, and sections for Pups, Bandanas, Collars and Trails.
  - Pups: Pooch and Mack from the start; Waffles (beagle) at 15★, Dottie (dalmatian) at 35★, Nugget (corgi) at 60★, Snowball (husky) at 90★ and Marshmallow (Pomeranian, recoloured to white, cream and light beige) at 120★, a perfect campaign or a run into Endless. Locked pups show progress (★ 42/60).
  - The four Doghouse pups are vector mascots supplied for the game (`public/paws/images/pups/`, margins trimmed and coordinates rounded to whole units, about 62–73 KB each). They are drawn puppy-style, so the same picture shows in regular play and Puppy mode. They replaced the first-draft recolours of Pooch and Mack (Biscuit, Cocoa, Smokey, Blue); a save that had one of those chosen falls back to Pooch or Mack.
  - Items for biscuits: four bandanas (40–120), three collars (30–75), four trails (40–110). Buying takes two taps; tapping something you own wears it or takes it off. A bandana and a collar can be worn together.
  - The chosen pup wears its outfit everywhere it appears (home, maze, outcome and result cards, shop preview), in regular and Puppy mode. The outfit is drawn as vector art over the picture at each picture's neck (`public/paws/doghouse.mjs`).
  - Trails leave a fading mark on each tile the pup leaves (paw prints alternate sides and turn with the pup).
  - The result card says when a win unlocks a pup, and the Doghouse button shows "New pup!" until you visit. The Daily Pack always uses plain Pooch and Mack.
- **Phase 13: complete.** Merged to main in #119.
  - Under reduced motion, Puppy mode shows the still Pooch and Mack art, and switches as soon as the setting changes.
  - Offline: every pup picture is written out in full in `doghouse.mjs`, so `scripts/build-precache.py` caches them with the game (Pawprint Pursuit's group is 12 files, about 650 KB; the whole precache is 4.3 MB of the 8 MB limit).
  - The Daily Pack test (`tools/daily-puzzle-pack/puzzles.test.mjs`) read the old maze code out of the game page, which moved to `engine.mjs` in Phase 7. It now builds Daily mazes from `engine.mjs` the same way the page does, and passes again (52 weeks of unique, reachable mazes on phone and desktop).
  - The deploy workflow's other checks pass: Great Flow levels, Mack and Pooch art build, Network Tycoon build, and `check-mazes.mjs` (7,680 mazes, 0 problems).

- **Helper tuning (after Phase 13):** `engine.mjs` holds the durations.
  - Splash scatters the cats at least 4 steps away, then they stay soaked and still for 5 s (`SPLASH_MS`; it was about 1 s, then briefly 10 s).
  - The squeaky toy distracts the cats for 10 s (`TOY_MS`; it was 7 s).
  - The rubber-duck Squeak pickup freezes the cats for 10 s (`FREEZE_MS`; it was 5 s).
  - In Puppy mode each helper comes back as soon as its effect ends, so the timings follow these values. The difficulty simulator uses the same values.
- **Doghouse additions:** a Helpers section sells Splash buckets and squeaky toys (the same prices and 3-charge limit as the result card), and a Puppy mode switch sits beside the pup preview (the same setting as in Settings).

## Release history (phases 1–6, shipped)

1. **Playable foundation:** game home page, four-step tutorial, selectable dogs, six color palettes, generated maze, movement controls, three rotating goals, three cat characters, and three prizes. Keep cloud save and shared settings connected from the start.
2. **Character animation pass:** add distinct idle and movement cycles, pickup bursts, cat stun motion, startled dog reactions, and animated win/caught scenes. Preserve reduced-motion behavior. First pass implemented; tune during play review.
3. **Maze and opponent tuning:** review maze reachability, spawn fairness, objective pacing, cat pursuit speed, and level sizing across the early progression. First balance pass completed: 3,000 generated mazes across levels 1–30 had reachable goals and exits; cats began at least seven path steps from the player and three tiles from the exit. Cat movement now ramps from about 1.21 seconds per step at level 1 to 0.64 seconds by level 17; each cat keeps its own slower pace/behavior.
4. **Presentation polish:** implemented a brief level-and-goal reveal, optional synthesized sound cues saved with the game record, a colorful win celebration, and roomier small-screen controls/status layout. Reduced-motion preferences suppress the transition and confetti animation.
5. **Release review:** code review confirmed the game and character assets are in the offline cache and the cloud save key is registered. The shared portfolio shell now starts in local mode if Firebase modules are unreachable, then reconnects and syncs when online. Palette contrast was strengthened for Sunshine and Mint. A compact-width preview exposed a sticky-header overlap after starting from a scrolled home page; start and return-home now reset scroll to keep the game HUD clear, and the shared settings bar scrolls normally in short landscape viewports so it cannot cover controls. Compact home, tutorial, settings, dark mode, and maze HUD layouts have been visually reviewed. Desktop preview remains blocked by the local browser accessibility bridge.
6. **Movement and result polish:** movement now keeps sprite nodes mounted between steps and animates their positions with transform transitions. Pointer capture supports continuous swipe-and-drag steering, turn changes, and a clean stop at walls. The portfolio header now has one Settings entry; dark mode, reduced motion, and sound use iPhone-style switches. The home screen separates copy from dog artwork in its responsive layout. Result cards give both dogs and all three cats staggered spring entrances and gentle bounce loops. Pursuit now starts with one cat for levels 1–3, two for levels 4–6, then three from level 7; maze dimensions and cat pace continue to ramp. Mobile direction controls sit directly below the maze, with an objective and prize-cue banner below them. Short landscape screens scale the maze and arrange the larger directional buttons in one row so the playfield and controls appear together on level entry. First-level mobile layout reviewed in the live preview.
