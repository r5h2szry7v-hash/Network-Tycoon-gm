# Submitting to CrazyGames (Basic Launch)

**Deadline: submit all three by Sat Dec 20.** New developers can't submit from Dec 21 to Jan 10; anything already
submitted keeps moving through review.

Submit in this order: **Pawprint Pursuit**, then **Match Garden**, then **Great Flow Expedition**. Paws fits CrazyGames'
frame with no changes and has the strongest cover, so if time runs short it's the one to have in.

Basic Launch needs no CrazyGames SDK. Ads stay off. Each game is shown to a small group of players for 7 to 21 days
(until it has been live 7 days *and* played 500 times), then CrazyGames decides on Full Launch.

## What you'll be agreeing to

Read these before you tick any box:

- CrazyGames Developer Terms (the version the docs link to; check that the portal shows the same date when you
  accept): https://files.crazygames.com/documents/developer_terms_20250818.pdf
- CrazyGames website Terms and Conditions: https://www.crazygames.com/terms-and-conditions
- CrazyGames Privacy Policy: https://www.crazygames.com/privacy-policy
- The rules each game is checked against (no box to tick, but QA uses them):
  - https://docs.crazygames.com/requirements/intro/
  - https://docs.crazygames.com/requirements/technical/
  - https://docs.crazygames.com/requirements/gameplay/
  - https://docs.crazygames.com/requirements/game-covers/

You keep full ownership of the games, and they can stay on networktycoongames.com and other sites (CrazyGames FAQ).

## Before you start

Have these ready on your Mac. Everything is in the zip I sent, or on the `growth/portals` branch.

| Game | Build | Folder with covers, videos and text |
|---|---|---|
| Pawprint Pursuit | `paws-crazygames.zip` | `growth/portals/paws/` |
| Match Garden | `match-crazygames.zip` | `growth/portals/match/` |
| Great Flow Expedition | `flow-crazygames.zip` | `growth/portals/flow/` |

Each game's `crazygames.md` holds the exact text for every field.

## Step by step (repeat for each game)

The upload form is behind your login, so I couldn't see it. The field names below come from CrazyGames' docs and may
be worded a little differently on the page. If a field isn't listed here, tell me what it asks and I'll give you the
answer.

1. Go to https://developer.crazygames.com/ and sign in, or create a developer account.
   - The first time, it asks you to accept the Developer Terms (above).
2. Click **Submit a game**.
3. **Game type / engine:** choose **HTML5**.
4. **Upload files:** upload the game's zip as it is; don't unzip it.
   - `index.html` is at the top level of the zip.
   - Each zip is about 2 to 2.6 MB, which keeps the game eligible for the mobile homepage (20 MB limit).
5. **Preview:** open the preview the portal offers and play one level.
   - You should see the game right away, with no "All games" button and no links to our site.
   - If the preview shows a checklist, every item should pass. Tell me if anything doesn't.
6. **Game name:** from `crazygames.md`.
7. **Description** and **Controls:** paste them from `crazygames.md`.
8. **Category** and **tags:** use the ones in `crazygames.md`, or the closest ones the list offers.
9. **Devices / mobile:** say the game works on mobile.
   - **Orientation on mobile: portrait.** CrazyGames asks phone players to turn their device to match, so the game
     doesn't need to lock it.
   - On desktop the game plays in CrazyGames' landscape frame.
10. **Multiplayer:** No.
11. **Audience:** if it asks whether the game is made for children, answer **No**. It's a family-friendly game for all
    ages, not a kids' game. CrazyGames is 13+, sends kids' games to a separate site, and lists "content aimed at kids" as
    a reason to turn a game down.
12. **In-game purchases / ads / SDK:** none.
13. **Covers:** upload all three from the game's `covers/` folder.

    | Slot | File | Size |
    |---|---|---|
    | Landscape | `crazygames-landscape.jpg` | 1920x1080 |
    | Portrait | `crazygames-portrait.jpg` | 800x1200 |
    | Square | `crazygames-square.jpg` | 800x800 |

14. **Preview videos:** upload both from the game's folder.

    | Slot | File | Size |
    |---|---|---|
    | Landscape | `trailer-landscape.mp4` | 1920x1080 |
    | Portrait | `trailer-portrait.mp4` | 1080x1620 |

    Both are 15 to 20 seconds, silent and well under 50 MB. Each starts on the cover, as CrazyGames asks.
15. Click **Submit**. CrazyGames emails you when the game passes its first check.

## After you submit

- Updates to a Basic Launch game go live right away. If I fix something, you upload the new zip on the game's page.
- You can **restart Basic Launch once per game**, within its first 7 days (for example after a fix). Only use it for
  a real improvement.
- CrazyGames judges a Basic Launch on four things: average play time, day-1 return rate, how many visitors play for
  over a minute, and how often people click the cover. The dashboard updates daily.
- If CrazyGames invites a game to **Full Launch**, tell me. That build (with CrazyGames' ads and SDK) is ready to make
  with `--full`; see `growth/portals/README.md`.
