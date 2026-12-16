# Putting the games on itch.io

No deadline and no review queue: an itch.io page goes live the moment you set it to Public. Do Pawprint Pursuit
first, check it, then Match Garden and Great Flow Expedition the same way.

itch.io is free, never puts ads on your pages, and lets the games stay on networktycoongames.com and CrazyGames too.
Each itch build has one small "More games at networktycoongames.com" link in the corner, tagged for GA4
(`utm_source=itch&utm_medium=portal&utm_campaign=<game>`). It is the only link out of the game.

## What you'll be agreeing to

Read these before you create the account or the first page:

- itch.io Terms of Service: https://itch.io/docs/legal/terms
  - Publishers must be 18 or older. Players must be 13 or older.
  - You keep ownership. You give itch.io a non-exclusive licence to host, show and promote the games, and players
    keep access to what they already played, even after you remove a page.
- itch.io Privacy Policy: https://itch.io/docs/legal/privacy-policy
- Cookie Policy: https://itch.io/docs/legal/cookie-policy
- Quality guidelines (what gets a page hidden from search): https://itch.io/docs/creators/quality-guidelines
  - **Tag AI use honestly.** The painted scenes and character art were made with an image model, so answer the AI
    disclosure **Yes** (Graphics). itch.io may delist pages that don't. The games themselves are hand-made, so they are
    not "mass-produced" content.
  - One page per game; don't make extra pages for small variations.
- Community rules: https://itch.io/docs/general/community-rules

## Before you start

Everything is in the zip I sent, or on the `growth/portals` branch.

| Game | Build | Text and settings | Cover | Screenshots |
|---|---|---|---|---|
| Pawprint Pursuit | `paws-itch.zip` | `paws/itch.md` | `paws/covers/itch-cover.png` | `paws/screenshots/itch-1.jpg` to `itch-4.jpg` |
| Match Garden | `match-itch.zip` | `match/itch.md` | `match/covers/itch-cover.png` | `match/screenshots/itch-1.jpg` to `itch-4.jpg` |
| Great Flow Expedition | `flow-itch.zip` | `flow/itch.md` | `flow/covers/itch-cover.png` | `flow/screenshots/itch-1.jpg` to `itch-4.jpg` |

Use the **itch** zips, not the CrazyGames ones: they save under their own prefix and carry the "More games" link.
Each is about 2 to 2.6 MB with under 100 files (itch.io allows 1,000 files and 500 MB).

## One-time setup

1. Go to https://itch.io/register and create an account (or log in at https://itch.io/login).
   - Pick a username you're happy to show: pages live at `https://<username>.itch.io/<game>`. `networktycoongames` is
     a good fit if it's free.
2. Confirm the email itch.io sends.
3. Skip payments: the games are free, so you don't need Seller settings, PayPal or Stripe.

## Step by step (repeat for each game)

The project form is behind your login, so I couldn't see it. The steps follow itch.io's docs; a field may be worded a
little differently on the page. If a field isn't listed here, tell me what it asks.

1. Open https://itch.io/game/new (or Dashboard → **Create new project**).
2. Fill in the top of the form from the game's `itch.md` ("Create new project page" table):
   - **Title**, **Project URL**, **Short description or tagline**.
   - **Classification:** Games. **Kind of project:** HTML.
   - **Release status:** Released. **Pricing:** No payments.
3. **Uploads:** click **Upload files** and choose the game's `<game>-itch.zip`. Don't unzip it.
   - When it finishes, tick **This file will be played in the browser**.
4. **Embed options** (appear under the upload), from `itch.md`:
   - **Embed in page**, viewport **960 x 720**.
   - **Mobile friendly:** on. **Orientation:** Portrait, if the option shows.
   - **Automatically start on page load:** off. **Fullscreen button:** on. **Enable scrollbars:** off.
5. **Details:** paste the **Description**, **How to play**, **More games** and **Made with** sections from `itch.md`
   into the description box.
   - Make each heading (How to play, More games, Made with) a **Header 2** with the ¶ menu.
6. **Genre** and **Tags:** from `itch.md` (up to 10 tags; type each and pick it from the list).
7. **AI generation disclosure:** Yes, and tick **Graphics**.
8. **Community:** Comments.
9. **Cover image:** upload `covers/itch-cover.png` (630x500).
10. **Screenshots:** upload `screenshots/itch-1.jpg` to `itch-4.jpg`, in that order.
    - Leave **Trailer** empty: itch.io only takes a YouTube, Vimeo or SketchFab link, and our trailers are files.
11. **Visibility & access:** leave it on **Draft**. Click **Save & view page**.
12. **Check the draft page** (itch.io takes a moment to unpack the zip the first time):
    - Click **Run game**. The game should open in the frame with no "All games" button.
    - Play one level. Check the bottom-right "More games at networktycoongames.com" link opens our site in a new tab.
    - On your phone, open the draft page link: it should offer to open the game full screen.
    - If anything looks wrong, tell me before going on.
13. Click **Edit game** → **Metadata** tab and fill it in from `itch.md` (Inputs, Average session, Languages, Links).
    Save.
14. Optional: **Edit theme** (top of the page) to set the page colors to match the game. Not needed to publish.
15. When you're happy: **Edit game** → **Visibility & access** → **Public** → **Save**. The page is live.

## After it's live

- **Updating:** upload the new `<game>-itch.zip` on the game's edit page, tick **played in the browser**, then delete
  the old upload. Saves carry over (they're stored in the player's browser).
- **Analytics:** itch.io's dashboard shows views and plays. Clicks on "More games" show in GA4 as source `itch`,
  medium `portal`, campaign `flow` / `match` / `paws`. The page's own homepage link is tagged `utm_content=page`.
- Post the launch once in itch.io's **Release Announcements** board (https://itch.io/board/10022/release-announcements),
  not in other boards (quality guidelines).
