# Custom domain: networktycoongames.com

This branch points link previews (`og:url`, `og:image`), new canonical tags and cloud-save sign-in
at **networktycoongames.com**. Merge it only after the steps below are done and
https://networktycoongames.com loads the site with a padlock; until then shared links would show
no picture.

## 1. Buy the domain

Any registrar works (Cloudflare Registrar, Porkbun, Squarespace Domains). Buy the `.com` only;
turn on WHOIS privacy and auto-renew.

## 2. Connect it to Firebase Hosting

1. Firebase console → project **network-tycoon-gm** → **Hosting** → **Add custom domain**.
2. Enter `networktycoongames.com`. Leave “Redirect to an existing website” off.
3. Firebase shows a TXT record (ownership) and A records. Add them at the registrar’s DNS page
   exactly as shown; delete any parking A/AAAA records the registrar added.
4. Add a second custom domain `www.networktycoongames.com` and choose **Redirect to
   networktycoongames.com**. Add its records too.
5. Wait for status **Connected** (minutes to a few hours; the free SSL certificate can take up to 24 h).

## 3. Let sign-in work on the new domain

1. Firebase console → **Authentication → Settings → Authorized domains** → add
   `networktycoongames.com` and `www.networktycoongames.com`.
2. Google Cloud console → project network-tycoon-gm → **APIs & Services → Credentials** →
   OAuth 2.0 Client ID **Web client (auto created by Google Service)**:
   - Authorized JavaScript origins: add `https://networktycoongames.com`
   - Authorized redirect URIs: add `https://networktycoongames.com/__/auth/handler`
   - Save.
3. Authentication → Templates → **Email address sign-in** is unchanged; the link already uses the
   page’s own address.

## 4. After merging

- GA4 → Admin → Data streams → web stream: change the stream URL to `https://networktycoongames.com`.
- Test on a phone: open the site, sign in with Google and with an email link, and confirm the save syncs.
- Paste https://networktycoongames.com/flow/ into iMessage or the
  [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) to confirm the preview image.

## Notes

- `network-tycoon-gm.web.app` keeps working. Browsers keep saved games per address, so a player who
  switches addresses starts fresh unless they signed in to cloud save.
- Preview channels keep using `network-tycoon-gm.web.app` for sign-in, as before.
- If the domain changes, search the repo for `networktycoongames.com` and update `public/cloud-save.js`
  and the page `<head>` tags.
