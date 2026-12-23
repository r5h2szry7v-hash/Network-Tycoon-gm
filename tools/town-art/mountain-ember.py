#!/usr/bin/env python3
"""Kettle Peak chapters 17 and 18, from Gary's painted batch 24: the frozen pond, the ice sculptures, the skaters, and Ember with the quilt.

  python3 tools/town-art/mountain-ember.py <folder with toon-mountain/*.webp> [public/images/mountain]
"""
import os
import sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "public/images/mountain"
def pic(n): return Image.open(os.path.join(SRC, n + ".webp")).convert("RGBA")
def trim(im): return im.crop(im.getchannel("A").point(lambda v: 255 * (v > 12)).getbbox())
def save(im, n, box, q=85):
    im.thumbnail(box, Image.LANCZOS); path = os.path.join(OUT, n + ".webp"); os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, quality=q, method=6)

save(trim(pic("pond-ice")), "pond-ice", (800, 400))
for g in "starlight paws flow match tinker rescue tangle tycoon2".split(): save(trim(pic("ice-" + g)), "ice/" + g, (300, 300))
for n in "ermine red-panda moose yak".split(): save(trim(pic("skate-" + n)), "skate/" + n, (300, 300))
# One frame for all nine, so the quilt grows in place.
for i in range(9): save(pic(f"quilt-{i}" if i else "ember-asleep").crop((92, 390, 956, 966)), f"ember/quilt-{i}", (440, 300))
for i in (1, 2): save(pic(f"ember-fly-{i}").crop((20, 96, 1004, 952)), f"ember/fly-{i}", (300, 300))
for n in ("ember", "ember-sneeze"): save(pic(n), "pals/" + n, (256, 256))
