// Portal builds (growth/scripts/portals/): the Paws CrazyGames and itch.io builds still package cleanly and play
// inside a cross-origin iframe with no outside requests, no links out (itch's one "More games" link aside), saves
// under the portal's prefix and a demo run to the win. Paws stands in for the three games to keep CI quick.
import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {ROOT} from "./helpers/site.mjs";

test("Portal builds: Paws packages and plays inside an iframe on CrazyGames and itch.io", {timeout: 600000}, () => {
  const build = spawnSync("node", ["growth/scripts/portals/build.mjs", "--game", "paws"], {cwd: ROOT, encoding: "utf8"});
  assert.equal(build.status, 0, build.stderr);
  for (const target of ["crazygames", "itch"]) {
    const check = spawnSync("node", ["growth/scripts/portals/check.mjs", "--game", "paws", "--target", target], {cwd: ROOT, encoding: "utf8"});
    assert.equal(check.status, 0, check.stdout + check.stderr);
  }
});
