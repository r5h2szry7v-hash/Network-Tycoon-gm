#!/usr/bin/env python3
"""Renders Critter Rescue's gold paw medal (public/images/rescue/gold-paw.webp): a thick gold coin with a puffy raised
paw, lit from the upper right with a warm rim light on the left and a soft dark outline, like the painted art. Needs numpy and Pillow.
   python3 tools/rescue/gold-paw.py"""
import os
import numpy as np
from PIL import Image

N, OUT = 1024, 288  # drawn big, saved small
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = (x + .5) / N * 2.3 - 1.15, (y + .5) / N * 2.3 - 1.15
r = np.hypot(x, y)


def blur(a, s):
    """A soft blur, s in picture widths."""
    f = np.fft.rfft2(a); u, v = np.fft.rfftfreq(N), np.fft.fftfreq(N)[:, None]
    return np.fft.irfft2(f * np.exp(-2 * (np.pi * s * N) ** 2 * (u * u + v * v)), (N, N)).astype(np.float32)


def step(a, b, t):
    k = np.clip((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)


def oval(cx, cy, w, h, turn=0):
    c, s = np.cos(turn), np.sin(turn); u, v = (x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c
    return np.hypot(u / w, v / h)


x, y = (x / 1.24, y / 1.24 + .01)  # the paw fills the dish
# The paw: four toes and a three-lobed heel, each a rounded dome.
domes = [oval(-.41, -.05, .125, .175, -.42), oval(-.155, -.32, .135, .195, -.12), oval(.155, -.32, .135, .195, .12), oval(.41, -.05, .125, .175, .42)]
heel = np.maximum.reduce([oval(0, .16, .235, .21) < 1, oval(-.17, .32, .175, .155, .3) < 1, oval(.17, .32, .175, .155, -.3) < 1]).astype(np.float32)
heel = step(.42, .58, blur(heel, .016))
toes = np.maximum.reduce([step(1.02, .98, d) for d in domes])
paw = np.maximum(heel, toes)
puff = np.maximum(np.sqrt(np.clip(blur(heel, .035) * heel, 0, 1)) * heel, np.maximum.reduce([np.sqrt(np.clip(1 - d * d, 0, 1)) for d in domes]) * .85)

# The coin's height: a rounded rim, a sunk dish, and the paw standing on it.
rim = np.sqrt(np.clip(1 - ((r - .84) / .15) ** 2, 0, 1))
high = blur(rim * .15 + (r < .72) * .03 + puff * .17, .003)
gy, gx = np.gradient(high, 2.3 / N)
nz = 1 / np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx * nz, -gy * nz


def light(lx, ly, lz):
    k = np.sqrt(lx * lx + ly * ly + lz * lz); return (nx * lx + ny * ly + nz * lz) / k


key, back = np.clip(light(.55, -.75, .75), 0, 1), np.clip(light(-.9, .25, .35), 0, 1)
sky = .5 - .5 * ny  # gold mirrors a bright sky above and a warm floor below
tone = np.clip(.16 + .62 * key + .26 * sky - .1 * (1 - paw) * (r < .72), 0, 1)
stops, golds = [0, .3, .55, .78, 1], np.array([[122, 52, 4], [214, 122, 8], [250, 176, 22], [255, 214, 70], [255, 244, 168]], np.float32)
rgb = np.stack([np.interp(tone, stops, golds[:, i]) for i in range(3)], -1)
near = np.clip(blur(paw, .02) - paw * 2, 0, 1) * (r < .74)
rgb *= (1 - .55 * near)[..., None]  # soft shade where the paw meets the dish
rgb *= (1 - .26 * (1 - paw) * step(.75, .71, r))[..., None]  # a deeper gold dish, so the paw reads when small
rgb += (back ** 3)[..., None] * np.array([110, 58, 20])
shine = np.clip(light(.38, -.6, 1), 0, 1) ** 60 + .55 * np.clip(light(-.25, -.75, 1), 0, 1) ** 90
rgb += (np.clip(shine, 0, 1) * (.35 + .65 * np.maximum(paw, r > .7)))[..., None] * 190
line = step(.965, .985, r)  # the outline
rgb = np.clip(rgb, 0, 255) * (1 - line)[..., None] + np.array([92, 40, 6]) * line[..., None]
alpha = step(1.055, 1.035, r) * 255
im = Image.fromarray(np.dstack([rgb, alpha]).round().astype(np.uint8), "RGBA").resize((OUT, OUT), Image.LANCZOS)
to = os.path.join(os.path.dirname(__file__), "../../public/images/rescue/gold-paw.webp")
im.save(to, quality=88, method=6); print(os.path.getsize(to), "bytes")
