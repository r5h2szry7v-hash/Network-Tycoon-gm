# Refinement campaign (from Dec 24 2026)

The portfolio has strong art, plenty of levels and good tests. This campaign adds what is missing: consistency, depth in a few games, and one clear reason to come back tomorrow, without adding bloat. Gary's brief is the source. Every campaign PR updates the progress log at the end.

## Rules
- One PR per area. Merge once its checks pass, then carry on (Gary, Dec 24: "Merge and continue when appropriate: don't wait for my cue").
- Phone screenshots at 390x844 and 393x659, light and dark, before and after. Add 1280x800 when a layout changes.
- Existing saves keep working. Nothing earned is ever taken away.
- Reuse analytics events and params. A new one needs the full checklist in `CLAUDE.md`.
- Smooth motion, the game's own Reduce motion setting, and the page size limits.
- Glossy, chunky toon look; no flat vector or emoji as main art. Gary paints the pictures from numbered briefs (the next batch is 29), with a decent code-drawn stand-in until they land.
- Short, warm words for all ages. Remove rather than add: no new currency, shop, daily mode or story text.
- Leave alone: Paws' edge-to-edge maze on phones, Network Tycoon 2's rules and level order, the finished home story, the retired games.
- Never fake players, scores or activity.

## Findings, re-checked on main at 4cbf5a0
| Finding | Result |
|---|---|
| `/tycoon/` over its size limit (479.3 of 479 KB) | Not reproduced: 477.9 KB here, so it passes with about 1 KB spare. If it ever fails, raise its limit by 2 KB: the page is retired and not uploaded. |
| Build, unit tests, lint | All pass (335 unit tests, 0 lint warnings). |
| Match Garden and Critter Rescue scroll at 393x659 | Confirmed: pages 888 px and 1304 px tall. |
| Two styles of top bar; Paws has no name on phones | Confirmed. |
| Win cards differ; Great Flow has no grade; Match can say "+0 XP" | Confirmed. |
| Tinker's "New" tag on every level | Confirmed. |
| Great Flow's shop button shows a cookie | On the board it already shows a biscuit. The cookie was still on the game's home page button. |
| Past days turn green in the Daily strip unplayed | Confirmed. |
| The pack streak needs all 7 puzzles; the leaderboard's rivals are invented; a chapter needs all 8 stops | Confirmed in code; Phase 2. |
| Six games have no music; repeated Match boards; Flow's last new idea at 201; Tinker's small choice of arrangements | As described in the review; re-check at the start of Phases 3 and 4. |

## Phase 1: every game feels like one product
1. **Play area first.** Critter Rescue and Match Garden: the whole board and its helpers fit 393x659 with no page scroll at every board size. One slim row of counters; journal, titles, progress and score move to the menu or the win card.
2. **One top bar.** Same height and order everywhere: home, game name with level, biscuits, menu. Each game keeps its colours.
3. **One win card and one try-again card**, from the kit in `public/juice.css`. Great Flow gets 1 to 3 stars for few turns; old clears keep their credit and can be replayed for stars.
4. **Small fixes**: the clipped unlock message, "New", "+0 XP", the leftover cookie, emoji on main buttons.
5. **Honest daily strip**: past days show solved, partly solved or missed.

Done when `tests/one-product.test.mjs` proves the boards fit, all tests pass, and the top bars and win cards are shown side by side.

## Phase 2: one reason to come back
1. **A "Today" card on home**: one suggested puzzle, what else is fresh today, and the streak. Only things the player has unlocked, each opened directly.
2. **A kinder streak.** Any one Daily Pack puzzle keeps it; all 7 is a bonus "full pack" stamp. Keep the free rest day. No current streak may get shorter.
3. **A monthly stamp page** from the days already saved, with one closet piece for a well-filled month (reuse the holiday pieces).
4. **Replace the invented leaderboard** with the player's own best day, last week and medals.
5. **Home story choice.** Propose letting a chapter finish at 6 of 8 stops, the last two a bonus. Show how it affects existing saves before building it.
6. **End with a next step**: the win card names one near goal ("2 more for your next stop").

Done when a returning player reaches a fresh puzzle in one tap, and tests cover streaks across missed days, rest days and old saves.

## Phase 3: give the thin games their own idea
Each is first a small unlisted test (5 to 8 levels) for Gary to try on his phone, and rolls out only if he says it's fun. One game at a time, with difficulty numbers before and after.
1. **Match Garden: a garden that remembers.** Each pair plants flowers in a garden around the board that stays between visits. At most three twists, one at a time: pairs that belong together (sun and moon), a breeze that visibly swaps two cards after a miss, vines that free a card once its neighbour is matched. Alternate harder boards with calm, untimed ones.
2. **Tinker Factory: real choices, then your own machines.** 40 or more arrangements from workshop 3 on, except when a level teaches a new part. Then a simple "Build your own" from `public/tinker2/editor.html`: a machine is shared by link once its maker has solved it; links carry parts and positions only, no free text.
3. **Pawprint Pursuit: two pups, one maze.** Tap to swap between Mack and Pooch; the one left behind can hold a gate or draw a cat away. Chapter finales become set pieces. Puppy mode stays easy.
4. **Great Flow: two new ideas after level 250**, such as a wheel that turns four pipes and pots watered in order. Rework levels in place, keep their numbers, every fifth a breather, all passing `scripts/validate-flow-levels.js`.

## Phase 4: art and sound
1. **Paws**: a painted surround for each chapter to the screen edges, with toy-like controls.
2. **Great Flow**: pipes and tiles for each of the 10 regions and a proper night version. A bought skin still wins.
3. **Starlight**: the sky fills the screen; briefs for the plain stretches of chapters 2 to 6; rename puzzles whose shape doesn't look like the name.
4. **Network Tycoon 2**: a dusk town for dark mode and a stronger difference between lit and unlit homes.
5. **Music**: one short, soft WebAudio loop for each silent game (like `public/music.js`), after the first tap, with its own Music switch, paused in the background.
6. **Desktop**: scenery around Match Garden and Great Flow instead of blank panels.

## Phase 5: check it as a player
Play each game from a clean start, a mid-game save, and after a week away. Score 1 to 5 on clarity, look, depth, reward and reason to return, each with a screenshot. Whatever is under 4 is the next round.

## Progress log
- **Dec 24 2026, Phases 0 and 1.** Baseline above. One PR:
  - `portfolio-shell.js` draws the one top bar for all games (`sub`, `map`, `menu`, `replace`; see `docs/PORTFOLIO-GAME-SHELL.md`). A tap on the level opens a game's level map.
  - Match Garden and Critter Rescue fit 393x659 at every board size. Rescue's 10x10 tiles are 34 px there, no smaller than before.
  - The try-again card is `.nt-wc.oops`. Win cards read Play again, then Next, in every game.
  - Great Flow: stars by turns (3 within 2 of the fewest, 2 within half again plus 4), saved as `stars` in its save, and a level list for replays.
  - The Daily strip tells solved, partly solved and missed days apart (`dayState` in `public/daily/progress.mjs`).
- **Dec 25 2026, Phase 2 (items 1 to 4 and 6).** One PR:
  - Home's Today card: one suggested puzzle a tap away (`today.mjs` `suggest`), the streak, and the Town of the Day (`/tycoon2/?today`) and Wild Sky (`/starlight/?wild`) once unlocked.
  - Any one Daily Pack puzzle keeps the streak; the rest day stays. A test replays 400 made-up old saves under both rules: none got shorter.
  - The Daily Pack page: a monthly stamp page (`stamps.mjs`, 20 stamps give one missed holiday piece) and the player's own scores (`scores.mjs`) in place of the invented leaderboard.
  - Win cards name one near goal (`road.js` `nearGoal`; in the pack, how many are left for the full pack).
  - The Daily page's size limit went from 115 to 119 KB for the stamp page.
- **Dec 25 2026, Phase 2 item 5: a chapter finishes at 6 of its 8 stops (Gary: "Yes, 6 of 8, last two a bonus").** `CHAPTER_STOPS` in `road.js`.
  - The last two stops stay open and pay as usual whenever they are cleared; one win counts for every open chapter's stop at once.
  - Saves at 6 or 7 stops finish that chapter on the next visit home; chapters 1 to 3 count all wins, so up to three can finish together. Nothing earned is lost. The whole story takes about 390 wins, not 585.
  - Gary's painted stamps (batch 27) are in. The stop card is centered on the Daily Pack page, where it ran off the right edge. Home's unused styles from the old intro and header are gone (2 KB).
- **Dec 25 2026, Phase 3 item 1: Match Garden's garden test, unlisted at `/match/garden.html`.** Eight boards, calm and careful in turn, waiting for Gary to say if it's fun.
  - Every pair plants its flower around the board. The garden is saved, fills up over all eight boards (77 flowers) and grows for two days (`?grow=2` shows it grown).
  - Twists, one at a time: pairs that belong together (boards 2 and 3), a breeze that swaps two cards in plain sight after a miss (4 and 5), vines (6 and 7).
  - Calm boards can't be lost. Careful ones have petals instead of a clock: a petal falls only on a miss with a card already seen, so new cards are free to look at.
  - Win chance with made-up players (`node tools/match/measure-garden.mjs`), forgetful / average / sharp. Today's levels 1 to 7: 100 / 100 / 100%, and level 12: 92 / 100 / 100%. Careful boards: 3 is 82 / 99 / 100%, 5 is 56 / 97 / 100%, 7 is 66 / 97 / 100%.
  - If it rolls out: painted flowers with stems, a garden backdrop and vines are the next art batch (28); the stand-ins are the Sunny Garden cards, a Network Tycoon 2 lawn and code-drawn vines.
- **Dec 25 2026: Gary said "Go ahead and proceed through the remaining phases, merging as you go."** All the art for Phases 3 and 4 is one brief, `design/art/toon-repaint-batch28-campaign.md` (35 pictures); each part is built with stand-ins first.
- **Dec 25 2026, Phase 3 item 1: the garden is in the real Match Garden.** The test page is gone (`/match/garden.html` leads to the game).
  - Rules in `rules.js` (`levelPlan`, `gardenDeck`, `turn`, `plantFlower`), drawing in `garden.mjs`. Twists and calm or careful levels go in turns of eight; a level that brings a new deck has no twist. Level numbers, sizes, decks, card backs, XP and the Daily board (still timed) are as they were.
  - A lawn holds 77 plants; a full one stays to visit and a new one opens. Players from before get a grown flower for every pair in the levels they had cleared, up to three lawns.
  - Stars now count misses with a card already seen, not seconds. The +15 seconds helper sells two petals on careful levels, for the same price.
  - Win chance (`node tools/match/measure-garden.mjs`), forgetful / average / sharp. Before: 100% for everyone on levels 1 to 7, level 12: 93 / 100 / 100%. Now, level 3: 93 / 100 / 100%, 5: 54 / 99 / 100%, 9: 78 / 100 / 100%, 15: 69 / 99 / 100%, 17: 48 / 98 / 100%, 21: 34 / 97 / 100%. Calm levels cannot be lost.
  - `/match/` size limit 158 to 164 KB for the garden, after taking out 3 KB of unused styles.
- **Dec 25 2026, Phase 3 item 2: Tinker Factory has more to choose from, and Build your own.**
  - 20 levels in workshops 3 to 6 got an extra spot, an extra part or two and (17 of them) a golden bolt on another route. Old answers still win, pars are the same, stars already earned stay.
  - Ways to fill the spots, before and after: 3-4 17 to 88, 3-5 17 to 199, 3-6 27 to 169, 3-8 27 to 103, 4-2 17 to 139, 4-3 17 to 73, 4-5 17 to 88, 4-6 17 to 139, 4-7 17 to 73, 5-3 to 5-5 11 to 88, 88 and 101, 5-6 21 to 81, 5-7 11 to 55, 6-1 19 to 112, 6-2 17 to 139, 6-3 17 to 88, 6-4 17 to 73, 6-5 17 to 139, 6-7 27 to 103. Between 2 and 13 in 100 win.
  - Build your own is in the Workshops list: drag pieces onto a wall, press Go, and once it works with the parts needed, share a link. The link holds parts and positions only.
- **Dec 25 2026, Phase 3 item 3: two pups, one maze in Pawprint Pursuit.**
  - Each chapter's finale (maze 8) and, from the Kitchen on, maze 4. One pup runs and the other waits; Swap (the button, E, or a tap on the waiting pup) changes places. A pup waiting on a teal or orange paw pad holds the matching fence open, and treats wait behind it. In the Park, Rooftops and Night finales the second pad is inside the first yard, so the pups take turns.
  - The waiting pup is never caught. One cat at a time stops to look at it for 6 seconds, then ignores it for 12. In Puppy mode a pad pressed once stays open. The Daily Pack's mazes are unchanged.
  - Simulated phone players (win chance of the "human" bot, before and after): Backyard 8 100 to 95%, Kitchen 4 100 to 97, Kitchen 8 100 to 90, Park 4 100 to 87, Park 8 100 to 93, Rooftops 4 100 to 78, Rooftops 8 97 to 93, Night 4 98 to 82, Night 8 93 to 83. A player who ignores the cats wins 13 to 37% (before, 15 to 70%). Mazes last about 10 to 35 seconds longer, and par grows with them.
  - Taken out: the old flat drawings of items that already have paintings. The page is 1 KB smaller than before.
- **Dec 25 2026, Phase 4 item 1: Pawprint Pursuit's painted world.** In the same pull request, with Gary's batch 28 art.
  - Each chapter has a tall and a wide painted scene behind the maze, out to the screen's edges (`images/around/`, 52 to 103 KB, loaded only for the chapter being played and not part of the offline download; without it the page keeps its plain colour). The maze's size and place are unchanged.
  - Round toy arrows, painted paw pads and gates (each gate has a dot in its pad's colour), and a picture for each finale on the opening card.
  - Dark mode dims the scene; the buttons and counters there have light letters now.
- **Dec 25 2026, Phase 3 item 4: Great Flow has two new ideas after level 250.** `tools/flow/gen-ideas.mjs` reworked 149 of the 250 levels in place; numbers, names and stars already earned stay.
  - Levels ending in 2 and 7: turning wheels. A red wheel turns the four pipes around it in one move; from the third one on, wheels share a pipe. One wheel at first, four by the end.
  - Levels ending in 4 and 9: numbered pots, on a board nearly full of pipes. The water must reach pot 1 before pot 2. A Flow! that skips one says which pot is dry.
  - Levels ending in 0 and 5 (not 500): breathers, with no valves, gates or leaks and only three spare pipes.
  - Ways the water could run to its star, before and after (`--measure`): 1 on every kind of level before. Pots boards now have 8 (levels 251 to 375) and 13 (376 to 500), of which about one waters the pots in order. Spare pipes on breathers went from 10 to 3.
  - 15 more seconds with wheels, 30 with pots, because there is more to think about. Hints, the pressure test and the star goal count wheel taps. A run saved on an old layout starts fresh.
- **Dec 25 2026, Phase 4 items 2 and 6 for Great Flow: painted pipes, nights and desktop scenery** (batch 28).
  - Each region of 50 levels has its own pipes, from ivory and rope to ice and gold (`tools/flow/pipe-art.py` cuts them). Water runs in a glass channel down the middle. The old drawn pipes show until the pictures load, and offline. A bought board skin still wins.
  - Dark mode: seven regions have a painted night, tiles are slate blue and empty squares are dimmed. The other three regions were dark already.
  - Wide screens show the foot of the same painting edge to edge, in place of a blurred copy.
- **Dec 25 2026, Phase 4 item 3: Starlight's sky fills the screen, with twelve new pictures.**
  - The chapter's painted sky covers the whole page, a different stretch of it for each puzzle, and the board has no box around it.
  - Puzzles 18, 23, 27 (chapter 2), 33, 38, 42 (3), 48, 54 (4), 63, 69 (5), 78 and 84 (6) are now pictures from batch 28: teapot, fox, lantern, whale, feather, acorn, otter, bell, owl, swan, mitten and harp. Their stars sit on the painting (`pictures.mjs` `SHAPES`), and the builder looks for inner lines and twists as hard as the sky they replace (within 0.1 of its trap rate). They keep their old ids, so grades already earned stay.
  - Generated skies were called things like "The Silver Heron" with no heron to see. They now have names for a kind of path, such as "The Silver Crossing", and names repeat after 256 instead of 16. The page limit went from 159 to 161 KB for the new puzzles.
- **Dec 25 2026, Phase 4 item 4: Network Tycoon 2 at dusk.**
  - In dark mode each town is played in the evening, under its own evening painting (batch 28), with the board darkened to match. A win still runs on into the night. Light mode keeps the day.
  - Homes and landmarks with their lights off are now greyer, darker and bluer in both modes, so a lit one stands out. Safari ignored the old way of dimming them (a canvas filter), so iPhones showed almost no difference before.
  - Rules and level order are untouched.
- **Dec 25 2026, Phase 4 item 5: soft music for the silent games.** Great Flow, Match Garden, Critter Rescue, Twinkle Tangle, Network Tycoon 2 and Tinker Factory each have a short song of their own (`public/game-music.js`), played live like the home tune, so nothing is downloaded but 3 KB of code after the first tap.
  - Menu, Music turns it off for all six games and leaves the sound effects on. The Sound switch quiets both. It stops when the phone is locked or the player leaves the game.
  - Rendered and measured: about two thirds as loud as the home tune. Every third time round the tune steps back and only the chords play.
  - Page limits went up by 2 to 4 KB on the pages with the shared menu, because the build counts the song file on all of them.
- **Dec 25 2026, Phase 4 item 6 for Match Garden: its own painted garden** (batch 28, cut by `tools/match/cut-garden.py` into `public/match/art/grown/`).
  - Every plant now has a stem and leaves and stands in painted soil, in place of card pictures stuck on the lawn. Lavender is new. Gardens already planted keep every plant and its place.
  - A greenhouse, fruit trees and a picket fence stand behind the lawn: a tall painting for phones, a wide one edge to edge on desktop, by day and, in dark mode, by moonlight.
  - Vines are painted frames around the card, in two kinds, and the breeze is a painted gust.
- **Dec 25 2026, Phase 5: every game played from a clean start, a mid-game save and after a week away.** Scores are Claude's own judgement from screenshots and automated play, 1 to 5, not player data.

  | Game | Clear | Look | Depth | Reward | Reason to return |
  |---|---|---|---|---|---|
  | Starlight Tracer | 5 | 5 | 4 | 5 | 4 |
  | Pawprint Pursuit | 4 | 5 | 4 | 4 | 4 |
  | Great Flow | 4 | 5 | 4 | 4 | **3** |
  | Match Garden | 5 | 5 | 4 | 5 | 5 |
  | Tinker Factory | 5 | 5 | 5 | 4 | 4 |
  | Critter Rescue | **3** | 4 | 4 | **3** | 4 |
  | Twinkle Tangle | 4 | **3** | 4 | 4 | **3** |
  | Network Tycoon 2 | 5 | 5 | 5 | 5 | 4 |
  | Daily Pack | 4 | 4 | 4 | 4 | 5 |

  - Fixed on the way: the bar cut off the level number after a long place name ("Lanternwick Heights · Level ..."). It now drops the least useful words and keeps the number.
  - Next round, everything under 4 and what turned up besides:
    1. Phones held sideways: Tinker and Network Tycoon 2 shrink the board to a stamp, Great Flow's Flow! button is cut off, and Match Garden shows one row of huge cards.
    2. Critter Rescue: teach on the board like the other games, in place of four pop-up pages, and give a win its stars.
    3. Twinkle Tangle: the season's painting should fill the page, as in the other games; now it is a framed picture on a plain page.
    4. Great Flow and Twinkle Tangle: nothing changes between visits. Something that lasts, as Match Garden's garden does.
    5. After a week away the home page looks the same as after a day.

## After Phase 5: player feedback

- **Match Garden's wind levels (Gary, Dec 25 2026: "nearly impossible to solve").** The measuring tool said an average player won 98% of them. It was wrong: its players always knew which cards had been turned, and could hold a whole board in mind. With players who hold 4, 6 or 10 cards, the old level 21 was won by about 1% of forgetful and 48% of average players.
  - The rule itself was unfair too: the wind blew on every miss, to any spot, and a card it had moved still counted as seen, so a first look at a spot could cost a petal.
  - Now the wind blows on every third miss, only between neighbors, and both cards are free to look at again.
  - Every careful level has more petals (8, 12, 18, 26 by board size), because the plain ones measured nearly as hard. Level 21 is now about 48% and 99%.
  - When the last petal falls, Pooch brings half as many again and the same board goes on: free once a level, then 6 biscuits. The petal helper sells the same amount, up from two.
  - Stars still ask for a sharp memory, so there is something left to play for. `/match/` budget 167 to 169 KB for the card.

## Next round (Gary picked Critter Rescue and Twinkle Tangle first, Dec 25 2026)

- **A correction to the Phase 5 table.** Critter Rescue lost points for "four pop-up pages". Real players have had the on-board guide since the first-play guide shipped; the pages only opened for automated browsers, which is how the scoring was done. The pages are gone now, so what a test sees is what a player sees.
- **Critter Rescue**
  - The on-board guide used to describe the rules. It now has the player do one real deduction: a number that touches just one covered tile, so that tile hides a danger; they mark it, then go on. The first board is dealt so that such a number always shows. Settings can run it again.
  - Every win shows stars: three without help (the gold paw), two with one or two hints or scans, one with more. Never the clock. The map shows each trail's stars and the world's total out of 36.
  - Old saves: a gold paw counts as three stars, any other cleared trail as two. The save and the analytics keep `gold` and `how` as they were, so the home story's gold paw goals still count.
- **Twinkle Tangle**
  - The season's painting fills the page. It used to sit in a frame behind the board, with plain color around it. On a phone the plain middle of the painting stretches and its sky and flowers keep their shape (`fillPage`, a border-image; `PLAIN` holds where each middle is). A wide page has its own wide painting for each season (art batch 29, delivered Dec 25).
  - The board and its rules are untouched. `/tangle/` budget 215 to 217 KB.
  - Still open from its scores: something that lasts between visits.

**The gold paw (Gary, Dec 25: "I don't see a visual indicator to celebrate a gold paw was earned").** He was right: a win with no help only said so in the small result line. Now a gold paw medal (`tools/rescue/gold-paw.py` renders it) spins in and stamps onto a gold plaque on the win card, with a thump, a ring and a burst, and gold stones on the trail map wear it. The burst had been drawn behind the win card: anything opened with `showModal()` sits above the whole page, so `juice.js` now lifts its canvas over an open dialog.

## Lasting progress (Gary picked it Dec 26 2026)
- **Great Flow: the expedition map** (`public/flow/map.mjs`). The numbered level list is now a map: each of the ten lands is its own painting, dry and faded, with one painted pipe winding down it and a thirsty flower at every level. A cleared level carries the water to its flower, which blooms for good, and the color returns as far as the water has reached. The win card shows this level's row and opens its flower. It is drawn from the levels already saved, so nothing new is stored and old wins count. No new art: the region paintings, pipes, bud, bloom and spring were all here.
- **Twinkle Tangle: the festival map** (`public/tangle/map.js`). The flat map of numbered lanterns is now each season's painting, dark until levels are solved. A solved level's lantern lights the ground around it, every tenth opens a painted attraction that stays (art batch 30), the first of those brings the sky back too, and a finished season shines from edge to edge. The win card shows the lantern coming on, or the attraction opening. Drawn from the levels already saved, so old wins count.

## Welcome back (Gary picked it Dec 26 2026)
- Phase 5 found that home looks the same after a week away as after a day. Now, after three or more days away, home opens with a welcome card (`public/welcome-back.js`): a painted scene of what the player built in the game they last played (their flowers, lanterns, lit houses, critters), Mack and Pooch waving in it, up to three counts from other games, and one green button to carry on. "Look around" closes it. It never mentions a missed day or a lost streak, comes once per return, and only reads the saves. No new art, currency or event.

## Phones held sideways (the last item on the list, Dec 27 2026)
- Turned sideways, most games kept their tall layout, so the board shrank to a strip and buttons fell off the screen. Now the board takes the whole height under a slimmer bar and everything else stands beside it, in all eight games. Paws already did this.
- One rule everywhere: `@media(orientation:landscape) and (max-height:499px)`, so tall phones, tablets and computers are untouched. The bar is in `portfolio-shell.js`, the win and try-again cards in `juice.css` (picture and stars left, words and buttons right), and each game's own block carries the same comment, "A phone held sideways".
- Match Garden deals a tall board on its side when a level starts sideways, before the cards go down, so the wind and vine rules still hold. Starlight's win card comes in from the right and the picture slides left to stay in view. Great Flow's map puts its buttons beside the painting.
- `tests/one-product.test.mjs` checks every game at 844x390 and at 667x320 (a small phone with the browser's bars showing): no scroll, a tall board, and every button on screen with nothing over it.
- The offline list was full, so the home story's train picture now loads when it is needed, like the places it travels to.
