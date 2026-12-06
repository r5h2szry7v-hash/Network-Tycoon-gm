// Twinkle Tangle's season themes (public/tangle/themes/<season>.js): every season fills in the same
// fields, its colours give readable text in light and dark mode, and its art only uses colours the
// palette defines.
//
//   node --test tests/tangle-themes.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const R = require("../public/tangle/rules.js");
for (const season of R.SEASONS) require("../public" + season.theme);
require("../public" + R.DAILY.theme);
const THEMES = globalThis.TangleThemes;

// WCAG contrast between two #rrggbb colours (alpha ignored).
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const springKeys = Object.keys(THEMES.spring.palette.light).sort();

for (const season of [...R.SEASONS, R.DAILY]) {
  test(`${season.name} theme: every field, readable colours, art drawn from its palette`, () => {
    const t = THEMES[season.id];
    assert.ok(t, `${season.theme} registers TangleThemes.${season.id}`);
    assert.equal(t.id, season.id);
    assert.equal(t.name, season.name);
    assert.ok(t.welcome && t.welcome.title && t.welcome.text);
    for (const mode of ["light", "dark"]) {
      const p = t.palette[mode];
      assert.deepEqual(Object.keys(p).sort(), springKeys, `${mode} palette has the same colours as Spring's`);
      for (const [k, v] of Object.entries(p)) assert.match(v, HEX, `${mode} ${k}`);
      // Text: ink on the page and on panels, muted text on panels, the accent (titles, links) on panels,
      // button text on the accent, and the white number on the red counter.
      assert.ok(contrast(p["--tt-ink"], p["--tt-page"]) >= 4.5, `${mode}: ink on page`);
      assert.ok(contrast(p["--tt-ink"], p["--tt-panel"]) >= 4.5, `${mode}: ink on panel`);
      assert.ok(contrast(p["--tt-muted"], p["--tt-panel"]) >= 4.5, `${mode}: muted text on panel`);
      assert.ok(contrast(p["--tt-muted"], p["--tt-page"]) >= 4.5, `${mode}: muted text on page`);
      assert.ok(contrast(p["--tt-accent"], p["--tt-panel"]) >= 4.5, `${mode}: accent on panel`);
      assert.ok(contrast(p["--tt-accent-ink"], p["--tt-accent"]) >= 4.5, `${mode}: button text on accent`);
      assert.ok(contrast("#ffffff", p["--tt-hot"]) >= 3, `${mode}: counter number on red`);
      for (const k of ["idle", "gold", "idle2"]) assert.match(t.strand[k][mode], HEX);
      assert.match(t.knot.color[mode], HEX);
    }
    assert.ok(t.strand.lit.length && t.strand.lit2.length);
    assert.ok(t.lantern.body.includes("lantern-body") && t.lantern.fixed.includes("lantern-body"), "lanterns mark their body (the win glow brightens it)");
    assert.ok(t.lantern.fixed.includes("--tt-hook"), "hooks use the hook colour, so they show in both modes");
    assert.ok(t.lantern.colors.length >= 5);
    assert.ok(t.layers.length >= 3 && t.layers[0].depth === 0);
    t.layers.forEach((l, i) => assert.ok(l.depth >= 0 && l.depth <= 1 && (i === 0 || l.depth >= t.layers[i - 1].depth), `layer ${l.id} depth`));
    assert.deepEqual(Object.keys(t.obstacles).sort(), ["fountain", "gazebo", "tree"]);
    assert.ok(["fall", "float"].includes(t.particles.motion));
    assert.ok(t.particles.count > 0 && t.particles.count <= 20, "a handful of particles (phones)");
    const shapes = ["rect", "circle", "petal", "star", "leaf", "snow"];
    t.win.confetti.shapes.forEach(s => assert.ok(shapes.includes(s), `confetti shape ${s}`));
    assert.ok(t.win.confetti.colors.length >= 4);
    for (const pup of ["mack", "pooch"]) assert.ok(t.dogs[pup] === null || /^<g[\s>]/.test(t.dogs[pup]), `${pup}'s outfit is one group`);
    // SVG only reads CSS colours through style="", never fill="var(…)"; and only colours the palette (or
    // the page) defines.
    const art = JSON.stringify([t.lantern, t.layers, t.obstacles, t.particles, t.win, t.knot, t.dogs]);
    assert.ok(!/(fill|stroke|stop-color)=\\?"var\(/.test(art), "a presentation attribute uses var()");
    const known = new Set([...springKeys, "--tt-bow", "--tt-strand", "--tt-strand2", "--tt-strand-gold"]);
    for (const [, name] of art.matchAll(/var\((--tt-[a-z0-9-]+)\)/g)) assert.ok(known.has(name), `unknown colour ${name}`);
  });
}
