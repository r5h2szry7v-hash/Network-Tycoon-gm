# Network Tycoon Games

Free browser games for all ages at [networktycoongames.com](https://networktycoongames.com). The site is plain
HTML, CSS and JavaScript in `public/`, hosted on Firebase. `CLAUDE.md` describes the games, the build and the tests.

## Build the Android app

The same games ship as one Android app, **Network Tycoon Games** (app ID `com.networktycoongames.app`), built with
[Capacitor 8](https://capacitorjs.com). The home page is the app's menu, and every game is inside the app, so it plays
with no internet. The website is not changed by any of this.

You need Node 22, Android Studio and a phone with USB debugging on (or an emulator). On a Mac:

```
cd ~/Projects/Network-Tycoon-gm
git checkout main && git pull
npm ci
npm run build:app
npx cap sync android
npx cap open android
```

Then, in Android Studio, pick the phone from the device menu and press Run ▶.

After changing a game, run `npm run build:app` and `npx cap sync android` again, then Run.

### What's where

| File | What it does |
|---|---|
| `app/games.json` | The games in the app. Remove one to leave it out; its links then open the website. `pages` lists other site pages bundled in the app (the privacy page, so its analytics switch works there). |
| `tools/app/build-app.mjs` | `npm run build:app`: copies the home page, shared files and those games from `public/` into `www/` (not in git), and checks nothing is missing. |
| `app/web/app-mode.js` | Runs only inside the app: no offline worker or install prompt, the back button closes an open dialog first, then goes home (and closes the app from home), Share opens Android's share sheet, and feedback and other sites open in the phone's browser. |
| `app/web/storage-bridge.js` | Copies every save into the app's own storage (Capacitor Preferences) and puts saves back if Android clears the WebView's storage. Save formats don't change. |
| `app/web/app-feel.js` | Runs only inside the app: haptics (Vibration switch on the home page), music and sounds pause in the background, no pull-down bounce or text selection, and system bars in each page's colour (`AppBarsPlugin.java`). |
| `app/web/cloud-save.js` | Replaces "Save across devices" in the app: Google and email sign-in don't work inside an app's WebView. |
| `capacitor.config.json` | App name, ID, the status-bar style, and the app's address `app.networktycoongames.com`, which GA4 shows as the Hostname of app visits. |
| `android/` | The Android Studio project (Android 16, API 36; portrait only). `MainActivity.java` serves each game folder's own `index.html`. |
| `resources/` | Icon and splash sources, painted by `python3 tools/app/make-resources.py` from the Network biscuit. |

To repaint the icon and splash: `python3 tools/app/make-resources.py`, then
`npx @capacitor/assets@4.0.0 generate --android`, then `rm -rf android/app/src/main/res/drawable-land-*` (the app is
portrait only), and commit the changed files under `android/app/src/main/res/`.

Check the app's web files in a headless phone browser with the internet cut off: `npm run build:app && npm run test:app`
(add `APP_SHOTS=shots` to save a screenshot of every page).

Never commit a signing keystore, its passwords or `android/local.properties` (all are in `.gitignore`). Release signing
and the Play upload are separate steps; this builds a debug app.
