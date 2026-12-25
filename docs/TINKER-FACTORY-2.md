# Tinker Factory, rebuilt (prototype)

Status: step 1 of 4, an unlisted page at `/tinker2/` for Gary to try on his phone (Dec 18 2026). It is not linked
from the site, not in the sitemap (`noindex`) and not cached for offline play. The live Tinker Factory at `/tinker/` is
unchanged. Plan doc: "Tinker Factory rebuilt from scratch" (Claude Doc, Dec 18).

## The idea

A side-view chain-reaction machine. Most of each machine is built; a few glowing spots wait for the parts in the
player's hand. Drag a part onto a spot (or tap the part, then the spot), tap a placed part to turn it around, press
**Go** and the machine runs for real. A ball that lands in Pooch's bowl wins. The verb is "build, then watch", which no
other game in the portfolio has (Flow turns pipes, Tycoon 2 places lines).

- **A broken run explains itself:** the run stops where it broke, a red ring pulses there and Mack says why (fell off,
  ran out of push, never settled). The parts stay put, so Try again is one tap. The last run's path stays faint.
- **Stars:** one for the win, one for the golden bolt, one for solving it in 3 tries (presses of Go) or fewer (Gary,
  Dec 18: par was always met, because most levels have one answer). From level 6 the bolt sits off the easy path, so
  some winning machines miss it. The status bar counts tries.
- **Hints:** the first per level is free (a see-through part on its spot); more cost 8 biscuits.
- **Workshop 1, Mack's Garage:** 8 levels teaching the ramp, turning it around, the curve, the bumper, a button that
  drops a second ball, a lid over the bowl, and a big machine with two balls.
- **Workshop 2, The Toy Shelf:** 8 levels with dominoes (a falling row presses a button or pushes a ball at its end),
  seesaws (a ball landing on the high end flings the ball on the low end; tap to tip it the other way) and sleepy
  balls (they rest until something hits them). A level's `room` picks its backdrop and its place in the Levels list.
- **Workshop 3, The Backyard:** 8 levels with the spring, the trampoline (an angled spring that bounces the ball off to
  one side) and the fan (pushes balls along in front of it; a level's own fan can stay off until a button `powers` it).
- **Workshop 4, The Attic:** 8 levels with balloons (a ball tied under a balloon floats up, sliding along sloped
  shelves; a fan nudges it), the pin (its point pops a balloon and drops the ball) and bucket lifts (a ball in the
  bucket lowers it, raising a platform that then tips). `start.balloon` ties the starting ball to a balloon.
- **Workshop 5, Mack's Workshop:** 8 levels with gears (a turn spreads from a motor through every gear whose rim
  touches; a level's output gear then pushes a lid open, drops a ball or runs a belt), conveyor belts (carry a ball along;
  tap to reverse) and switches (buttons drawn as a wall switch, `kind: "switch"`, that power a motor or belt).
- **Gears do visible work (Dec 21 2026, Gary):** a lid is a toothed bar over the bowl (`gates`: `a`, `b`, `dir`) and the
  gear that `opens` it sits with its teeth in the bar's teeth (gear centre 52 above the bar's top line, 95 or more to the
  side it slides to). The bar moves exactly as far as the gear's rim turns (`GS` pixels in `GK` ticks) and stays solid,
  parked beside the bowl. Keep other gears off the bar. A gear that `powers` a belt turns it with a drive band. The
  button lid (1-7) starts a motor gear (`drive`, `id`, `opens` on one gear).
- **Art:** Gary's painted batch 10 lives in `public/tinker2/art/` (parts, rooms with night versions, Pooch's catch).
  `game.js` draws each picture once it has loaded and keeps the code-drawn piece as the fallback. On screens wider than
  the machine, a blurred copy of the room fills the sides.

## Files

- `public/tinker2/rules.js`: the machine, pure (`window.TinkerRules`, or `require()` in Node). A small home-made
  physics step at 240 steps a second: gravity, bounce, rolling friction, balls against wooden lines and round bumpers,
  plus buttons, gates, droppers, dominoes, seesaws and sleepy balls. No `Math.sin`/`Math.cos` inside the step and arcs come from a rational formula, so
  a placement plays the same on every device. `solve()` tries every way to place the hand.
- `tools/tinker2/levels.src.mjs`: the hand-designed levels (600 x 900 world, y down).
- `tools/tinker2/build-levels.mjs`: solves each level and writes `public/tinker2/levels.js` (par and answer). Run it
  after any change to the levels or the physics; `--check` only reports.
- `public/tinker2/game.js`, `index.html`: the page (canvas drawing, drag and snap, run, effects, win card).
- Tests: `tests/tinker2-rules.test.mjs` (every answer wins and gets the bolt, no parts never wins, par is the true
  fewest, at most half the placements win, some bolts are off the easy path, runs repeat exactly) and play tests in `tests/play.test.mjs`.
- `public/tinker2/build.mjs`: Build your own, loaded only for `/tinker2/?build`. The rules are in `rules.js`: `MAKE` (up to 5
  parts of 7 kinds and 8 shelves), `packMachine()`/`readMachine()` (the code in a `?m=` link: positions and part kinds only,
  never words; anything out of range is refused), `madeProblem()` (what a machine still needs before it can be shared).
  The wall is kept in `localStorage["nt-tinker2-mine"]`. A friend's machine pays no biscuits, saves nothing and sends no events.

## Analytics

Existing events only (`game_start`, `level_start`, `level_complete` with `moves` = parts placed, `level_fail`), sent
from the `/tinker2/` path, so they report as game `tinker2`. No GTM change.

## Next steps

1. Gary plays it and says whether the feel is right (go or no-go).
2. Art batch 10 is wired in (`design/art/toon-repaint-batch10-tinker.md`).
3. All five workshops are built (40 levels). Workshop 6, The Clock Tower (Dec 18), adds 8 finale levels that mix parts from every room: mirrored machines from earlier workshops with new parts in new jobs, plus 6-1 and the geared-lid 6-8. Its painted backdrop (bg-tower) is art batch 11; Gary painted it (art branch b5c3470).
4. Swapped in (Dec 18 2026): home, town, road and links open `/tinker2/`; the old page stays only for the Daily Pack (`/tinker/?pack=`, or `?classic`); old players get 50 biscuits once. Dec 18: the Daily Pack plays a daily machine here (`rules.js` `daily()`: Monday easy to Sunday hard from `DAILY_POOLS`, plus one spare part the level doesn't need), and the old page is off the site (firebase.json ignore + redirect).
5. Juice pass (Dec 18): slow-motion zoom on the catch, Pooch's double hop with a landing squash, paper confetti, squash and stretch on placed parts, a streak behind a fast ball, and a WebAudio voice per part (`part()` in game.js: boing, ding, clunk, clack, tick, whirr, puff, creak, rattle).
6. Level workbench (`/tinker2/editor.html`, unlinked): draw planks, spots, the ball, bowl, bolt and bumpers; pick the parts in the box; Check it runs the real solver; Play it opens the game on that level (`/tinker2/?try`, no biscuits, no save); Copy level gives the line for `tools/tinker2/levels.src.mjs`.
7. More real choices (Dec 25 2026): 20 levels from workshop 3 on got one more spot and one or two more parts (17 of them a golden bolt that asks for another route), found by a solver search that kept each level's old answer winning and its par the same. Placements went from 11 to 27 a level to 55 to 199; the levels that teach a part are as they were.
