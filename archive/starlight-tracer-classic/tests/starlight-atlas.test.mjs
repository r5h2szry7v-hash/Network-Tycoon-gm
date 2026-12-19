// Sky Atlas art data and progress (public/starlight/js/atlas.js), with the region list from rules.js.
//
//   node --test tests/starlight-atlas.test.mjs
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const S = require("../public/starlight/rules.js");
const A = require("../public/starlight/js/atlas.js");

test("every region has colours and a Mack and Pooch constellation whose lines join its own stars", () => {
  for (const region of S.ATLAS) {
    const fig = A.figures[region.id];
    assert.ok(fig && A.colors[region.id], region.id);
    assert.ok(fig.nodes.every(([x, y]) => x >= 0 && x <= 360 && y >= 0 && y <= 360), `${region.id} fits`);
    assert.ok(fig.edges.every(([a, b]) => fig.nodes[a] && fig.nodes[b] && a !== b), `${region.id} lines`);
    assert.ok(fig.art.length, `${region.id} has art`);
  }
});

test("small constellations have five stars on the board and come out the same every time", () => {
  for (let r = 1; r <= 6; r++) for (let g = 0; g < 4; g++) {
    const c = A.group(r, g);
    assert.equal(c.nodes.length, 5);
    assert.ok(c.nodes.every(([x, y]) => x >= 50 && x <= 310 && y >= 50 && y <= 310));
    assert.deepEqual(c, A.group(r, g));
  }
});

test("progress counts found and gold shapes per region and constellation", () => {
  const stars = {1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1};
  const p = A.progress(S, 23, stars);
  assert.equal(p.length, 6);
  assert.equal(p[0].found, 20);
  assert.equal(p[0].done, true);
  assert.equal(p[0].gold, 5);
  assert.equal(p[0].groups[0].gold, true, "shapes 1-5 all have 3 stars");
  assert.equal(p[0].groups[1].gold, false);
  assert.equal(p[1].found, 2, "shapes 21 and 22 are finished");
  assert.equal(p[1].open, true);
  assert.equal(p[2].open, false);
  assert.equal(p[1].groups[0].shapes[2].found, false, "shape 23 is reached, not finished");
});
