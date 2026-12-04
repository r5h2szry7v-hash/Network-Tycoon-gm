# Pawprint Pursuit

## Game concept

A colorful, mobile-friendly maze chase starring the two portfolio dogs and three mischievous cats: a sleek black cat, a fluffy black cat, and a gray cat. Each level generates a new connected maze with a few alternate routes. The player completes one of three rotating goals, gathers temporary boosts, and reaches the glowing exit while avoiding the cats.

The first playable slice uses three goal types:

- Collect the treat trail, then reach the exit.
- Find three squeaky toys, then reach the exit.
- Ring three bells, then reach the exit.

Map prizes have distinct effects: zoomies briefly increase movement speed, a squeaker distracts and stuns the cat crew, and a treat magnet collects nearby treats. Lives, an optional pause, restart, and keyboard, swipe, and direction-pad controls are included in the first slice.

## Characters and animation direction

- Use the portfolio dogs, Pooch and Mack, as selectable heroes (`/images/companions/`, see `docs/COMPANION-ASSET-PIPELINE.md`).
- Use the three matching cat illustrations as the pursuing characters.
- Keep a gentle idle bob on the home page and an energetic hop on maze movement. Cats get distinct direct-pounce, intercept-scamper, and wandering animations; stun pickups pause them with orbiting sparkles.
- Celebrate pickups, cat encounters, and completed mazes with visual reactions. Both dogs join the level-end scene, and the caught scene gives the cats a playful reveal. Respect the portfolio reduced-motion preference throughout.
- Mack and Pooch blink and pant through the shared companion art (December 2026). Tail swishes wait for layered art.

## Home page and tutorial

The game home page has Start/Continue, How to Play, Pup & Colors, and a direct link back to the game selector. The compact illustrated tutorial explains movement, objectives, cat encounters, and the exit with four visual cues. It is available from the game home page at any time and can be closed or skipped.

## Progression and difficulty

Early levels use compact 17×13 mazes. The map expands gradually to 19×15, 21×15, and 23×17. Later stages tighten cat movement intervals and add more prizes. Goals cycle in a predictable pattern so players know what kind of task to expect while maze routes remain randomized.

The maze is carved from a connected randomized path network, then some walls are opened to create loops. The exit and objectives are placed on walkable cells. Future progression can add one-way doors, switches, and challenge variants after play pacing is established.

## Portfolio integration

The game uses `pawprintPursuit` as its cloud-save game ID, the shared portfolio settings shell, and the shared home link. A local game record keeps the current level, best cleared level, and selected dog. The shared portfolio preference stores palette, dark mode, motion, and text scale. The service worker precaches the entry page and character art for offline launches.

## Roadmap

1. **Playable foundation:** game home page, four-step tutorial, selectable dogs, six color palettes, generated maze, movement controls, three rotating goals, three cat characters, and three prizes. Keep cloud save and shared settings connected from the start.
2. **Character animation pass:** add distinct idle and movement cycles, pickup bursts, cat stun motion, startled dog reactions, and animated win/caught scenes. Preserve reduced-motion behavior. First pass implemented; tune during play review.
3. **Maze and opponent tuning:** review maze reachability, spawn fairness, objective pacing, cat pursuit speed, and level sizing across the early progression. First balance pass completed: 3,000 generated mazes across levels 1–30 had reachable goals and exits; cats began at least seven path steps from the player and three tiles from the exit. Cat movement now ramps from about 1.21 seconds per step at level 1 to 0.64 seconds by level 17; each cat keeps its own slower pace/behavior.
4. **Presentation polish:** implemented a brief level-and-goal reveal, optional synthesized sound cues saved with the game record, a colorful win celebration, and roomier small-screen controls/status layout. Reduced-motion preferences suppress the transition and confetti animation.
5. **Release review:** code review confirmed the game and character assets are in the offline cache and the cloud save key is registered. The shared portfolio shell now starts in local mode if Firebase modules are unreachable, then reconnects and syncs when online. Palette contrast was strengthened for Sunshine and Mint. A compact-width preview exposed a sticky-header overlap after starting from a scrolled home page; start and return-home now reset scroll to keep the game HUD clear, and the shared settings bar scrolls normally in short landscape viewports so it cannot cover controls. Compact home, tutorial, settings, dark mode, and maze HUD layouts have been visually reviewed. Desktop preview remains blocked by the local browser accessibility bridge.
6. **Movement and result polish:** movement now keeps sprite nodes mounted between steps and animates their positions with transform transitions. Pointer capture supports continuous swipe-and-drag steering, turn changes, and a clean stop at walls. The portfolio header now has one Settings entry; dark mode, reduced motion, and sound use iPhone-style switches. The home screen separates copy from dog artwork in its responsive layout. Result cards give both dogs and all three cats staggered spring entrances and gentle bounce loops. Pursuit now starts with one cat for levels 1–3, two for levels 4–6, then three from level 7; maze dimensions and cat pace continue to ramp. Mobile direction controls sit directly below the maze, with an objective and prize-cue banner below them. Short landscape screens scale the maze and arrange the larger directional buttons in one row so the playfield and controls appear together on level entry. First-level mobile layout reviewed in the live preview.

## Since launch

Pawprint Pursuit went live on November 21, 2026 as one of the three "Start here" games. Roadmap stages 1–6 are done.

- **November 21–26, characters and layout:** catch and treat animations, animated win and caught scenes, an exit
  celebration, a 10-second cat freeze (frozen cats spin), named catch reactions for each cat, a 12-second
  squeaky-toy helper, a longer joined direction pad, and a portrait phone layout where the maze fills the width
  with the controls on their own row.
- **December 1, difficulty tuning:** the 2nd cat arrives at level 5 and the 3rd at level 8, both on short toy hunts;
  cats keep speeding up after level 16 (2% every 3 levels) to a 480 ms-per-step floor around level 60; treat counts
  scale with maze size so desktop and phone hunts take about as long.
- **December 4:** puppy-style Mack and Pooch art with blinking and panting.

### Where the difficulty stops changing

| What | Stops changing at |
| --- | --- |
| Maze size (phone 15×17, desktop 23×17) | Level 10 |
| Prizes on the map (4) | Level 10 |
| Number of cats (3) | Level 8 |
| Treats on a phone treat hunt (22) | Level 26 |
| Cat speed (480 ms per step) | About level 60 |

Nothing new appears after level 8, so later levels feel the same apart from faster cats. The Daily Puzzle Pack uses
levels 1, 3, 5, 7, 10, 13 and 16, so it is not affected by anything below until it is given a new tier.

## Next: pet flaps and garden gates (proposed, awaiting approval)

Goal: give the late game new things to think about, starting with the maze ideas this roadmap saved for after
pacing was settled: one-way doors (pet flaps) and switches (paw pads that open garden gates). Both are new tile
types on the existing maze; cats, controls and goals stay as they are.

### The new tiles

- **Pet flap 🚪:** a dog can go through only in the arrow's direction. Cats can't use flaps at all, so a flap is a
  safe shortcut that commits the dog to one side for a while.
- **Paw pad and garden gate:** stepping on a paw pad opens every gate of its colour for good. Closed gates block dogs
  and cats; open gates let everyone through. Cats can't press pads. Gates are placed so they guard part of the
  goal or the exit, never everything.
- **Timed paw pad (later):** opens its gates for about 8 seconds, then closes them, never on top of a dog or cat.

### Rules every generated maze must pass

- Every treat, toy, bell and the exit can be reached from the start.
- No dead ends: from anywhere the dog can get to, it can still finish the level (flaps can never trap it).
- A gate only ever closes on an empty tile.
- Cats still start at least seven steps from the dog, and the rules above hold with cats treated as blocked by
  flaps and closed gates.
- A checker runs these rules over thousands of generated mazes per level band, as it did for the December tuning.

### When they appear

New tiles arrive on short toy hunts, like the new cats did. The first time a player meets a tile, a one-card
"New in the maze" tip explains it, whatever level they are on (players already past the teaching level still get it).

| Levels | What happens |
| --- | --- |
| 1–19 | Unchanged |
| 20 | Pet flaps taught (2 flaps, toy hunt) |
| 21–25 | 2–4 flaps |
| 26 | Paw pad and one gate taught (toy hunt) |
| 27–31 | Flaps or a gate, alternating |
| 32+ | Flaps and gates together; a second gate colour from level 38; timed pads from level 44 |
| Every 6th level from 30 | Breather: no new tiles |

### Phases

1. **Groundwork:** a `level_fail` event (level, goal, seconds, catches) and a catch count on `level_complete`,
   added to the analytics allow-list, the Tag Manager import and its README; save run version 2 with the new tiles
   and a "tiles seen" list (version 1 runs in progress still resume unchanged); the maze generator moved into its
   own module so the checker and a play simulator in `tools/pawprint-pursuit/` use the same code as the game.
2. **Pet flaps:** tile, art, cat pathing, generator placement, checker, teaching tip, phone and desktop layout,
   reduced-motion behaviour.
3. **Paw pads and garden gates:** the same, plus the open animation and sound.
4. **Mixing and tuning:** levels 32+ combinations, breathers, a second gate colour and timed pads; tune with the
   simulator and the new fail data so each band keeps a steady clear rate.

Out of scope for now: new cat types, keys, moving walls, bigger mazes and Daily Pack changes.
