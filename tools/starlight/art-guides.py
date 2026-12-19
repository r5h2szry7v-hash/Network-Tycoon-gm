#!/usr/bin/env python3
"""Draws the layout guides for the Starlight paintings (design/art/toon-repaint-batch12-starlight.md): one 1080 px PNG per
hand-made picture and finale, with its stars and lines where the game puts them, so a painting can line up with them.
  python3 tools/starlight/art-guides.py      (writes design/art/starlight-guides/<id>.png)
"""
import json, subprocess, pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "design/art/starlight-guides"
data = json.loads(subprocess.check_output(["node", "-e", "const L=require('./public/starlight/levels.js');process.stdout.write(JSON.stringify(L.puzzles.filter(p=>p.art)))"], cwd=ROOT))
OUT.mkdir(parents=True, exist_ok=True)
S = 1080 / 360
for p in data:
    im = Image.new("RGB", (1080, 1080), (16, 22, 58)); d = ImageDraw.Draw(im)
    for g in range(0, 1081, 90): d.line([(g, 0), (g, 1080)], fill=(30, 40, 86)); d.line([(0, g), (1080, g)], fill=(30, 40, 86))
    for e in p["edges"]:
        a, b = p["nodes"][e[0]], p["nodes"][e[1]]
        col = (255, 210, 122) if len(e) > 2 and e[2] == "b" else (95, 227, 208) if len(e) > 2 and e[2] == "c" else (191, 227, 255)
        d.line([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], fill=col, width=10)
    for w in p.get("warps", []):
        for i in w: x, y = p["nodes"][i]; d.ellipse([x * S - 60, y * S - 60, x * S + 60, y * S + 60], outline=(180, 140, 255), width=8)
    for x, y in p["nodes"]: d.ellipse([x * S - 22, y * S - 22, x * S + 22, y * S + 22], fill=(255, 255, 255))
    im.save(OUT / f"{p['id']}.png", optimize=True)
    print(p["id"])
