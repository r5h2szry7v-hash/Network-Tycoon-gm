# Portfolio engagement roadmap

Started December 10, 2026, from the portfolio review ("Network Tycoon Games: portfolio review and recommendations",
a Claude Doc Gary has). The review found that the games are well made but the site plays like nine separate apps:
each game has its own header, menu, rewards, win screen and tone, the home page doesn't know the player, and little
asks players to come back tomorrow. The audience is now **all ages**, not just kids.

This roadmap covers engagement, look and feel, structure and return visits. Engineering health is in
`portfolio-dev-roadmap.md`; Network Tycoon's own story work is in `docs/NETWORK-TYCOON-JOURNEY-PLAN.md`.

## Rules for every phase

- **Art at the highest level the code can reach. No light vector work.** Gary, Dec 10 2026: "Avoid light vector
  work as we progress into game look and feel: make sure all art choices are at the highest capability within the
  code." In practice:
  - No new flat icons, simple shapes or clip-art SVG as the main art of a screen, card or scene.
  - Hero art is painted or rendered with depth: layered raster illustration (WebP or AVIF at 2x and 3x), lighting,
    shadows, texture and parallax. Good models already in the repo: Great Flow's painted banners, Network Tycoon's
    2.5D road and town, the Mack and Pooch character art and rigs.
  - Where art is drawn in code, use the full toolset: canvas or WebGL with gradients, lighting, particles, soft
    shadows and real animation, not a few flat paths. Respect Reduce Motion and dark mode.
  - Real game scenes rendered by the games themselves (at 2x or 3x) are better card art than icons or menu
    screenshots.
  - Small UI glyphs (a gear, an arrow) can stay vector; they are controls, not art.
  - If a piece of art can't reach this bar in code, say so and ask Gary before shipping a placeholder.
- **Copy for all ages:** warm, playful and short, and it says the next action. No "kid" voice.
- **Existing saves keep working.** New save fields are optional.
- **Analytics:** reuse `daily_pack`, `share`, `kind`, `how` and the other existing names where they fit, so GTM needs
  no re-import. A new event or param follows CLAUDE.md's Analytics checklist.
- **Workflow:** one PR per phase or area, Firebase preview link, phone (390x844) and desktop (1280x800) screenshots
  in light and dark, merge only when Gary says "merge".

## Phase 1: quick wins (this PR)

1. Fix the review's bugs: Critter Rescue's tutorial title and Explore the City's title were invisible in dark mode;
   Explore the City loaded zoomed map tiles from an outside test host (now off); Tinker's greyed-out Workshops
   button on a first visit (now hidden until there is a save, and the developer footnote is gone).
2. **Share today's result** on the Daily Pack: an emoji grid of today's medals (🥇🥈🥉 solved, 🟨 tried, ⬜ not yet),
   the pack's difficulty and the streak, through the share sheet or copied with a link. Counted as `daily_pack`
   with `kind` `share` and `how` `native` or `copy`.
3. **Home knows the player:** a Welcome back card opens the last game played (`nt-last-game`, kept on the device by
   `analytics.js`); the pack banner shows today's progress and streak and says "Keep going" or "See today's result";
   returning players skip the 10-second intro.

## Phase 2: one tap to play, one frame (next)

1. **One shared top bar** in `portfolio-shell.js`: Home, game name and level, one menu (settings, how to play,
   feedback, share). Remove the extra Home, Share and Send feedback buttons from Rescue, Tycoon, Match, Flow and
   Starlight.
2. **One tap to play:** a first visit drops straight into level 1 with a one-line tip from Mack or Pooch (Twinkle
   Tangle is the model); returning players get a big Continue. Tycoon setup becomes one screen (Easy, random town
   name, "change later"). Rescue defaults to a 6x6 trail with the board first.
3. **Game art on home cards:** each card shows a rich scene from its game (rendered at 2x/3x or painted), not the
   small icon. Continue card uses the same art.
4. **All-ages copy pass** across all games, including Match Garden's headline ("Find your flow." clashes with Great
   Flow) and its app-store feature rows.

## Phase 3: one reward, one celebration

1. **Treats** become the one reward every game pays out (today: cookies, biscuits, bolts, medals, treats, stickers,
   paws, keepsakes, score). Old balances convert once.
2. **One Mack and Pooch closet** merges Twinkle Tangle's wardrobe, Pawprint Pursuit's Doghouse and Great Flow's Garden
   shop. Outfits show on the pups in every game.
3. **Shared win card:** stars, Treats earned, a pup reaction (animated rig art), Next and Share.
4. **Shared level map** look for chapters and locked areas.
5. **Forgiving streak:** one free rest day a week. Label the leaderboard's made-up players as practice pups.
6. ~~Starlight Tracer joins the Daily Pack~~ Dropped (Gary, Dec 10): Starlight is a relaxing tracing game, not a skill puzzle, so it stays out of the pack.

## Phase 4: one visual system

1. One display font, button style, card radius and spacing scale; each game keeps its colour world.
2. Rework the weakest-looking screens to the art bar above: Match Garden (cards and a garden that grows), Critter
   Rescue (board and critters), Tinker Factory (title screen and workbench), Starlight's header.
3. Decide Explore the City (`/rebuild/`): retire it or fold its map into Network Tycoon. Gary decides.
4. Opt-in daily reminder ("Today's pack is ready") for players who install the app (web push on iPhone works for
   Home Screen web apps since iOS 16.4). Needs a small push service; Gary decides.

## Phase 5: the hub town (if phases 1 to 4 work)

The home page becomes Mack and Pooch's town in Network Tycoon's 2.5D style, one building per game, lighting up as the
player makes progress. Built as a rendered scene, not a list of icons.

## How we'll know it works

Once the GTM import is confirmed, track: next-day and next-week return rate, level 1 to level 2 in each game, and
how many visits play a second game. Shares of the pack result (`daily_pack` `share`) show whether the grid travels.

## Progress log

- 2026-12-10: Phase 1 built on `claude/project-thread-592i6t`.
- 2026-12-10: Phase 2 merged (#215). Phase 3a: Treats wallet (`public/treats.js`, earn-only for now; each game keeps
  its own coins until the shared closet becomes the place to spend Treats), forgiving pack streak, practice pups.
- 2026-12-10: Phase 3 merged (#216); shared closet on hold (Gary moved on to Phase 4). Phase 4a: shared fonts in
  Match, Tinker and Starlight; Match cards with depth and a garden that grows; Starlight header scene; Gary's
  painted Open Graph images.
- 2026-12-10: Phase 4a merged (#217). Phase 4b: Rescue board on the painted meadow (raised palette tiles, glowing
  stepping-stone ground, larger critters, phone picker fix); Tinker board as a lit wooden workbench (brass-screw
  sockets, raised brass part plates); shared try-again strip with the painted `oops` poses in Flow, Paws, Rescue
  and Match (driven by `level_fail`, now also sent by Flow, Rescue and Match).
- 2026-12-10: Phase 4b merged (#218). Gary retired Explore the City (`/rebuild/` redirects to `/tycoon/`) and put
  push reminders on hold. Phase 5 started: Mack and Pooch's town on the home page (`public/town.js`), a canvas 2.5D
  town with one building per game, each with its painted key art on the sign. Buildings light up from this device's
  visits (`nt-visits-<game>`) and cleared levels (`nt-treats`): porch lamp, glowing windows, then festival lights.
  The game cards stay below for now; once players use the town, the cards can shrink or go.
- 2026-12-10: Phase 5 merged (#219). Gary: the phone scroll was too long, so the big game cards were retired for a
  compact "All games" list under the town (phone page 1,922 px to about 1,460 px; the intro line is hidden on phones).
  Town art pass in code (sun-side lighting, cast shadows, trim, shutters, doors, distant rooftops). Gary will paint
  the town pieces (brief: 2 backdrops, 8 buildings with lights off and on, in `public/images/town/`); `town.js`
  draws them when `PAINTED` is set to true, and the files then need listing in `scripts/build-precache.py`.
- 2026-12-10: Phase 3c, the Treats closet (`public/closet.js`, dialog `public/closet-ui.js`): Treats now have a
  spendable balance (`total` earned, `spent` in the closet). Eight neck pieces (bandanas, bow ties, a scarf, a
  medal, 60 to 250 Treats) that Mack and Pooch wear on every painted pose: win strip, try-again strip, Welcome back
  card, the town and the closet. Opened from the Treats pill on game pages and a "Dress up" button by the town.
  Behind `CLOSET_LIVE` in `public/treats.js` (preview with `?closet=1`) until Gary's painted pieces replace the
  stand-ins (spec: `design/art/closet-art-spec.md`). Still to do at launch: convert Twinkle Tangle's own treats
  once; later, fold the per-game shops (Paws Doghouse, Tangle wardrobe) into the closet.
- 2026-12-10: Closet merged (#221). Phase 3.3 and 3.4 finish-up: the win strip gets a Share button with a line for the
  level just cleared ("I just cleared level 3 in Match Garden!"; counted as `share` with `kind` `win`, no GTM change
  since `kind` is already sent). Level maps: each game already has its own path, locks and stars, so instead of one
  rebuilt map they share a "you are here" marker: Mack's or Pooch's painted face on the current stop (Paws chapter
  map, Twinkle Tangle festival map).
- 2026-12-10: Share and "you are here" merged (#222). Phase 2.2 Tycoon: a new town is one screen. Pick Easy or Harder
  and tap Let's roll; the town and company names are picked at random and shown on the card. "Pick names" still walks
  the old steps (town, company and logo, summary), so `#setup-next` x3 then `#start-game` keeps working for the QA
  scripts.
- 2026-12-11: Tycoon one-screen setup merged (#223). The closet opens to every player with the stand-in pieces (Gary:
  "Merge with the stand-ins"): `CLOSET_LIVE = true`. On the first load after launch, Twinkle Tangle's banked treats
  are added to the shared Treats once (`importOnce`, capped at 2,000; the wallet records `imported.tangle`). Tangle
  keeps its own treats for its wardrobe until that folds into the closet.
- 2026-12-11: Gary's 20 painted town pieces landed (art branch commit 5638631) and match the spec exactly (buildings
  span x 102-921, ground y 1474-1480). `PAINTED = true` in `town.js`; `/images/town/` is on-demand in the precache
  (about 2.6 MB, loaded when the town scrolls near; the code-drawn town shows until then and offline).
- 2026-12-11: Painted town merged (#225). Gary's 8 painted closet pieces (art branch b022677) replace the stand-ins;
  the framing matches `design/art/closet-art-spec.md` exactly (neck line x 58-541 at y 90), so no code change.
  `tools/closet-art/standins.py` stays only as a tool for future stand-ins.
