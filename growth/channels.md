# Channels

Gary fills in the account links. Agents post **only** the links in the table below, so GA4 can tell channels apart.
Every link is a landing page (`/play/<slug>/`) with `utm_source` = channel, `utm_medium` as GA4 expects it
(so its default channel groups work), and `utm_campaign` = the game.

## Accounts

| Channel | Account URL | Handle | Notes |
|---|---|---|---|
| TikTok | `https://www.tiktok.com/@networktycoongame` | `@networktycoongame` | No "s" at the end. In Buffer |
| YouTube | `https://www.youtube.com/@networktycoongames` | `@networktycoongames` | Shorts. In Buffer |
| Instagram | `https://www.instagram.com/networktycoongames/` | `@networktycoongames` | Reels. In Buffer |
| Reddit | `https://www.reddit.com/user/FILL_ME/` | `u/FILL_ME` | Follow each subreddit's self-promotion rules |
| itch.io | `https://FILL_ME.itch.io/` | `FILL_ME` | |
| CrazyGames | `https://www.crazygames.com/FILL_ME` | `FILL_ME` | Developer portal listing |

## The link to use

The **main link** is the one for a bio, profile or a post that isn't about one game. Use the per-game link when a post
shows that game.

| Channel | utm_source / utm_medium | Main link |
|---|---|---|
| tiktok | `tiktok` / `social` | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=tiktok&utm_medium=social&utm_campaign=paws |
| youtube | `youtube` / `video` | https://networktycoongames.com/play/great-flow-expedition/?utm_source=youtube&utm_medium=video&utm_campaign=flow |
| instagram | `instagram` / `social` | https://networktycoongames.com/play/match-garden/?utm_source=instagram&utm_medium=social&utm_campaign=match |
| reddit | `reddit` / `social` | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=reddit&utm_medium=social&utm_campaign=daily |
| itch | `itch` / `referral` | https://networktycoongames.com/play/great-flow-expedition/?utm_source=itch&utm_medium=referral&utm_campaign=flow |
| crazygames | `crazygames` / `referral` | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=crazygames&utm_medium=referral&utm_campaign=paws |

### Per-game links

| Channel | Great Flow Expedition | Match Garden | Pawprint Pursuit | Daily Puzzle Pack |
|---|---|---|---|---|
| tiktok | https://networktycoongames.com/play/great-flow-expedition/?utm_source=tiktok&utm_medium=social&utm_campaign=flow | https://networktycoongames.com/play/match-garden/?utm_source=tiktok&utm_medium=social&utm_campaign=match | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=tiktok&utm_medium=social&utm_campaign=paws | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=tiktok&utm_medium=social&utm_campaign=daily |
| youtube | https://networktycoongames.com/play/great-flow-expedition/?utm_source=youtube&utm_medium=video&utm_campaign=flow | https://networktycoongames.com/play/match-garden/?utm_source=youtube&utm_medium=video&utm_campaign=match | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=youtube&utm_medium=video&utm_campaign=paws | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=youtube&utm_medium=video&utm_campaign=daily |
| instagram | https://networktycoongames.com/play/great-flow-expedition/?utm_source=instagram&utm_medium=social&utm_campaign=flow | https://networktycoongames.com/play/match-garden/?utm_source=instagram&utm_medium=social&utm_campaign=match | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=instagram&utm_medium=social&utm_campaign=paws | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=instagram&utm_medium=social&utm_campaign=daily |
| reddit | https://networktycoongames.com/play/great-flow-expedition/?utm_source=reddit&utm_medium=social&utm_campaign=flow | https://networktycoongames.com/play/match-garden/?utm_source=reddit&utm_medium=social&utm_campaign=match | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=reddit&utm_medium=social&utm_campaign=paws | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=reddit&utm_medium=social&utm_campaign=daily |
| itch | https://networktycoongames.com/play/great-flow-expedition/?utm_source=itch&utm_medium=referral&utm_campaign=flow | https://networktycoongames.com/play/match-garden/?utm_source=itch&utm_medium=referral&utm_campaign=match | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=itch&utm_medium=referral&utm_campaign=paws | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=itch&utm_medium=referral&utm_campaign=daily |
| crazygames | https://networktycoongames.com/play/great-flow-expedition/?utm_source=crazygames&utm_medium=referral&utm_campaign=flow | https://networktycoongames.com/play/match-garden/?utm_source=crazygames&utm_medium=referral&utm_campaign=match | https://networktycoongames.com/play/pawprint-pursuit/?utm_source=crazygames&utm_medium=referral&utm_campaign=paws | https://networktycoongames.com/play/daily-puzzle-pack/?utm_source=crazygames&utm_medium=referral&utm_campaign=daily |

### Other links (not for posting)

- Player shares (made by the site): `https://networktycoongames.com/<game>/?utm_source=share&utm_medium=player&utm_campaign=<game>`
- A new campaign inside a channel (say a holiday push): keep `utm_source` and `utm_medium`, set `utm_campaign` to
  `<game>_<short-name>` (lowercase, `a-z 0-9 _ - .`, 40 characters at most) and add it to `experiments.md` first.
