# Great Flow Expedition: Future Difficulty Note

## Creative and layout principles

- Minimize copy; maximize playful visuals and animations.
- Keep the intro immediately legible and usable on compact portrait screens, with the art, primary actions, save access, and shop visible together.
- Preserve the established gameplay board and control layout while improving the intro.

## Puzzle release gate

Every puzzle update must pass `node scripts/validate-flow-levels.js` before preview or live deployment. The validator checks all authored levels for legal adjacent routes, compatible valve/splitter/bridge mechanics, correct source and goal ports, and successful end-to-end flow using the game’s directed-flow rules. Add or update levels and their route data together; do not ship a level whose authored solution fails this check. Review any intentional mechanic changes against the validator before changing the gate.

## Advanced tier concept: tangled boards

Later difficulty levels may begin in a deliberately unsolvable arrangement. A dedicated **Mix-Up** hint would reshuffle or reconfigure the pipe board into a solvable layout. Keep this in a clearly marked advanced tier so players understand that the first arrangement is part of the challenge.

The Mix-Up hint should be a separate stock from the lightbulb and extra-life hints. When used, it should visibly rearrange the board, preserve the level’s source and goal, and leave the player with a verified solution. Reduced-motion settings should replace the shuffle animation with a clear state change.

## Feasibility

This fits the current level model. Each level has an authored route, `makeTiles` derives pipe types and rotations from that route, and the lightbulb hint reads the saved solution. A Mix-Up could install a pre-authored alternate board for the same level, or a generated board built from the route.

The low-risk first version is a pre-authored alternate layout per advanced puzzle. It avoids generating malformed boards and makes the post-hint solution easy to validate. A later generator could be added once a solver can certify that each rearranged board reaches the goal and that each advertised unsolvable starting layout has no valid route under its allowed rotations.

## Fairness and implementation requirements

- Signal the advanced rule before the round begins and show the Mix-Up hint’s remaining stock.
- Make the initial board demonstrably unsolvable, rather than merely difficult. A locked obstruction or missing route-critical piece can make that condition straightforward to validate.
- Never make paid hint stock a progression gate. Grant a free Mix-Up on any level that requires it, or guarantee a level-use charge even when the optional shop stock is empty.
- Keep Flow checks safe, as in the existing game. The player should not lose a life for discovering that the initial arrangement is blocked.
- Make Mix-Up restore a solvable board every time, retain the current source, goal, timer, lives, and level progress, and never consume a hint on failure.
- Save the new hint stock with existing progress, add a clear refill/cap rule if it is sold in the shop, and verify old saves receive a sensible default.
- Validate every starting and post-Mix-Up board before adding it to the campaign; preserve the locked gameplay layout and existing tile sizing.

**Feasibility assessment:** High for authored alternate layouts; moderate for procedural generation. The main work is a third hint inventory/action, persistence and shop integration, board replacement feedback, and a solver or validator that proves the starting condition is blocked and the Mix-Up result is solvable.


## Campaign expansion: levels 149–200

Continue the curated campaign through four illustrated regions, keeping the one-minute round and alternating demanding boards with simpler breather rounds:

- **149–161, Moonstone Reaches:** refresh colored-source matching and separated bridge crossings.
- **162–174, Rustglass Tidelocks:** deepen sluice-gate direction puzzles, with lighter single-gate rounds between heavier layouts.
- **175–187, Cloudbreak Springs:** build leak-sealing and pressure routes, including easier channels between multi-branch puzzles.
- **188–200, Evercurrent Crown:** combine matching colors, crossings, sluices, splitters, and sealable leaks in a paced finale.

Validate all 200 authored routes with the release gate before preview or live deployment. Keep Mack and Pooch’s cues tied to the active rule and retain the established gameplay layout.
