// ESLint for the portfolio: `npm run lint`. Covers standalone scripts and the scripts inside every
// HTML page (eslint-plugin-html). Rules are ESLint's recommended set, which catches real mistakes
// (undefined names, unreachable code, duplicate keys); there is no formatting rule, so each game
// keeps its own compact style.
import js from "@eslint/js";
import globals from "globals";
import html from "eslint-plugin-html";

// Globals the shared scripts define for pages: public/color-mode.js, public/daily/native.js, Starlight.
const portfolioGlobals = {NTColorMode: "readonly", NTDaily: "readonly", NTCoach: "readonly"};

export default [
  {ignores: ["dist/**", "dist-portals/**", "www/**", "android/**", "node_modules/**", ".qa-work/**", "archive/**", "public/**/*.min.js"]},
  js.configs.recommended,
  {
    rules: {
      // Unused names are common in game code mid-refactor; report them without failing.
      "no-unused-vars": ["warn", {args: "none", caughtErrors: "none"}],
      "no-empty": ["error", {allowEmptyCatch: true}],
      // Wide spaces inside strings and templates are deliberate spacing between emoji.
      "no-irregular-whitespace": ["error", {skipStrings: true, skipTemplates: true}],
    },
  },
  // Scripts inside the pages. The plugin joins a page's scripts, so names one script defines are known
  // to the next; unused names are not reported, since another page script may use them.
  {
    files: ["public/**/*.html", "tycoon-src/page.html"],
    plugins: {html},
    languageOptions: {sourceType: "module", globals: {...globals.browser, ...portfolioGlobals}},
    rules: {"no-unused-vars": "off"},
  },
  // Browser scripts loaded with a plain <script> tag (the CrazyGames Full Launch SDK wiring is one too).
  {
    files: ["public/**/*.js", "growth/scripts/portals/crazygames-full.js"],
    languageOptions: {sourceType: "script", globals: {...globals.browser, ...portfolioGlobals}},
  },
  // Browser ES modules: pages import these, and Network Tycoon embeds tycoon-src/modules.
  {
    files: ["public/**/*.mjs", "public/cloud-save.js", "public/portfolio-shell.js", "public/treats.js", "public/treats-ui.js", "public/town.js", "public/welcome-back.js", "public/road.js", "public/closet.js", "public/closet-ui.js", "public/game-entry.js", "public/coach.js", "public/stop-cleared.js", "public/story.js", "public/story-lines.js", "public/favors.js", "public/story-save.js", "public/harbor.js", "public/mountain.js", "public/golden-line.js", "public/story-three.js", "public/train.js", "public/music.js", "public/game-music.js", "tycoon-src/modules/**/*.js"],
    languageOptions: {sourceType: "module", globals: {...globals.browser, ...portfolioGlobals}},
  },
  // The reminder sender (a Cloudflare Worker).
  {
    files: ["workers/**/*.mjs"],
    languageOptions: {sourceType: "module", globals: {...globals.serviceworker}},
  },
  // The service worker.
  {
    files: ["public/service-worker.js"],
    languageOptions: {sourceType: "script", globals: {...globals.serviceworker}},
  },
  // Network Tycoon's modules share one scope in the page (route-view.js is joined onto app.js, and
  // modules call each other's functions), so names defined or used elsewhere are not errors here.
  {
    files: ["tycoon-src/modules/**/*.js"],
    rules: {"no-undef": "off", "no-unused-vars": "off", "no-empty": "off"},
  },
  // Node tooling and tests.
  {
    files: ["scripts/**/*.{js,mjs}", "tools/**/*.{js,mjs}", "tests/**/*.mjs", "tycoon-src/tools/**/*.mjs", "*.mjs"],
    languageOptions: {sourceType: "module", globals: {...globals.node}},
  },
  // Browser tests and the load-time script: code passed to page.evaluate runs in the page.
  {
    files: ["tests/**/*.mjs", "tools/**/*.test.mjs", "scripts/measure-load.mjs", "growth/scripts/**/*.mjs"],
    languageOptions: {globals: {...globals.node, ...globals.browser, axe: "readonly"}},
  },
  {
    files: ["scripts/**/*.js", "tools/**/*.js"],
    languageOptions: {sourceType: "commonjs", globals: {...globals.node}},
  },
  // The Android app's page scripts (app/web/, copied into www/ by tools/app/build-app.mjs, which fills in __GAMES__).
  {
    files: ["app/web/app-mode.js", "app/web/storage-bridge.js", "app/web/app-feel.js"],
    languageOptions: {sourceType: "script", globals: {...globals.browser, __GAMES__: "readonly"}},
  },
  {
    files: ["app/web/cloud-save.js"],
    languageOptions: {sourceType: "module", globals: {...globals.browser}},
  },
  // Firebase stand-ins the road + Depot tests serve in place of the real SDK modules.
  {
    files: ["tools/tycoon-road-depot/qa/mockfb/*.js"],
    languageOptions: {sourceType: "module", globals: {...globals.browser}},
  },
];
