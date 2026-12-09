# Tinker Factory difficulty roadmap

## Goal

Make later puzzles reward planning, routing, and efficient construction while preserving the quick place, rotate, and run loop. Difficulty should rise by combining mechanics players already understand, with clear recovery paths when a build fails.

## Shipped in this release

1. **Tighter part budgets:** Early generated puzzles retain a small belt reserve. Precision builds later in the generated sequence receive only the parts needed for the intended route, plus at most two extra pieces overall. The tray shows the active budget and prevents overbuilding until a piece is removed.
2. **Checkpoint gates:** Precision builds mark two route checkpoints. Every marked location must be crossed before the bell can ring. A later tier raises the requirement to three checkpoints. Breather puzzles temporarily remove checkpoint pressure.
3. **Switch routing:** From the next difficulty tier, generated solutions include a required switch turn. The mission explains that its branch direction matters. Checkpoint routes and switch branches combine in higher tiers.
4. **Efficiency medals:** Precision builds award up to three workshop medals based on total pieces placed relative to the generated route. Players can replay a solved puzzle and improve their best result. Medal records are saved with the existing local game state and included in the existing cloud-synced save key.

## Progression

| Stage | Puzzle feel | Added pressure |
| --- | --- | --- |
| First generated rounds | Explore routes and part behavior | Existing board-size ramp and light part reserves |
| Precision introduction | Build a route through marked checkpoints | Two checkpoint gates, clear total part budget, medal score |
| Switch workshop | Route through a required switch | Switch choice is explained; checkpoints remain visible |
| Advanced workshop | Plan a longer route through three checkpoints | Larger boards and tighter stock combine familiar rules |
| Breather rounds | Experiment and reset mentally | Shorter route, no checkpoints |

## Follow-up expansion

- Add an explicit checkpoint gate tile only after the branch behavior is well learned; keep the bell visible as the final goal.
- Introduce movable blockers or one-use parts in isolated tutorial puzzles before combining them with precision builds.
- Add puzzle-specific optional badges, such as “no extra parts” or “use the spring,” without making those badges mandatory to advance.
- Review generated puzzle completion and medal rates before tightening budgets further. Keep every generated challenge solvable by its saved route and keep reduced-motion, mobile layout, and existing saves compatible.

## Acceptance notes

- Checkpoints are generated from the intended route, never on its entry or bell.
- A run succeeds only when the machine reaches the bell after crossing all checkpoints.
- Budget limits can be recovered from by removing a part; the player is not forced to restart.
- Medal bests are monotonic: replaying with a lower score cannot erase a previous best.
- Breather puzzles keep the difficulty curve from becoming a long uninterrupted sequence of strict constraints.

## Workshops, variety and late-game mechanics (shipped December 2026)

A review of levels 1–200 found the difficulty curve flat after about level 50 and only 38 different solutions in 200 levels (every level from 50 on reused an earlier solution). The approved plan:

1. **Groundwork:** Tinker sends `level_complete` (Runs pressed, seconds, first clear or replay); save schema 9 adds workshop rewards, mechanics seen, Endless sets cleared and the Run count; measurement tools in `tools/tinker-factory/`.
2. **Workshops:** levels grouped in tens (teach, practise, combine, breather, stretch, foreman), a Workshops screen, milestone rewards of 15 bolts, 1 hint and a badge.
3. **Generator rebuild:** pattern recipes with random geometry, spare parts in the tray, purposeful walls, no solution reused within 50 levels; generation version 4.
4. **Repair Shop and Tunnel Yard (61–80):** bolted-down parts, tunnels.
5. **Crossroads and Gatehouse (81–100):** crossing bridge (sold in the Parts Store at 14 bolts), buttons and gates; master workshops 101–200; an Endless workshop past 200; optional badges.

Movable blockers, one-use parts and boards larger than 7×7 are out of scope for now.

6. **Flip Works (101–110):** a bolted flip switch sends the marble one way, then flips to send it the other. It starts pointing off the route, so the player builds a two-ramp loop back through a switch. Master Machine and the Endless rotation include flip levels.
7. **Magnet Works (111–120):** a bolted magnet sits at a corner of the route. Switched off, the marble rolls straight on into a wall or off the board. A fuse from a splitter earlier on the route switches it on (the fuse runs first), and then it pulls the marble round the corner. Master workshops are now 121–220 and the Endless sets start after 220. Master Machine and the Endless rotation include magnet levels.

Status: all seven phases shipped. Generation version 8. Optional badges use three goals that every level can meet (first Run, no hint, no store parts). Tools and test suites: `tools/tinker-factory/`.
