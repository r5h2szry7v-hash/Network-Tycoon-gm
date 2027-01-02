"""Steps 4 and 5: hold Mack's body steady, put the paws on one ground line, pack one sheet + JSON.

Steady body: the head and the torso are compared with the average of all six frames, and each frame
slides left or right by whole pixels to the best match. Legs and tail are ignored: they should move.
Ground line: each frame is placed so its lowest solid paw pixel sits on GROUND. Head height is never
changed, so the bob that was drawn stays.
Run: python3 align_and_pack.py   (reads frames/, writes mack-walk.png and mack-walk.json)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
COUNT, COLS, SIZE, GROUND, FPS = 6, 3, 512, 480, 8
HEAD, TORSO = (250, 50, 470, 215), (130, 200, 400, 320)  # left, top, right, bottom in a frame


def load(n):
    return Image.open(HERE / "frames" / f"mack-walk-{n}.png").convert("RGBA")


def grey(img):
    flat = Image.new("RGBA", img.size, (128, 128, 128, 255))
    flat.alpha_composite(img)
    return np.asarray(flat.convert("L")).astype(float)


def shift(a, dx, dy):
    return np.roll(a, (dy, dx), (0, 1))


def best_shift(img, target, box, reach=14):
    """The slide (dx, dy) that makes this part of the frame look most like the target."""
    l, t, r, b = box
    score = {(dx, dy): np.abs(shift(img, dx, dy)[t:b:2, l:r:2] - target[t:b:2, l:r:2]).mean()
             for dx in range(-reach, reach + 1) for dy in range(-reach, reach + 1)}
    return min(score, key=score.get)


def steady_shifts(frames):
    """Per frame: how far to slide sideways. Head and torso count equally."""
    greys = [grey(f) for f in frames]
    found = {}
    for name, box in (("head", HEAD), ("torso", TORSO)):
        moves = [(0, 0)] * COUNT
        for _ in range(3):  # the average gets sharper each round
            target = np.mean([shift(g, *m) for g, m in zip(greys, moves)], axis=0)
            moves = [best_shift(g, target, box) for g in greys]
        found[name] = moves
    print("head (dx, dy):", found["head"], "\ntorso (dx, dy):", found["torso"])
    dx = [(h[0] + t[0]) / 2 for h, t in zip(found["head"], found["torso"])]
    middle = np.mean(dx)
    return [int(round(d - middle)) for d in dx]


def main():
    frames = [load(n) for n in range(1, COUNT + 1)]
    slides = steady_shifts(frames)
    sheet = Image.new("RGBA", (COLS * SIZE, COUNT // COLS * SIZE))
    listing = []
    for i, (frame, dx) in enumerate(zip(frames, slides)):
        solid = np.asarray(frame)[..., 3] >= 128
        dy = GROUND - 1 - int(np.where(solid.any(1))[0].max())
        x, y = i % COLS * SIZE, i // COLS * SIZE
        cell = Image.new("RGBA", (SIZE, SIZE))
        cell.paste(frame, (dx, dy))
        before, after = frame.getchannel("A").getbbox(), cell.getchannel("A").getbbox()
        assert (after[2] - after[0], after[3] - after[1]) == (before[2] - before[0], before[3] - before[1]), "cut off"
        sheet.paste(cell, (x, y))
        listing.append({"name": f"mack-walk-{i + 1}", "x": x, "y": y, "w": SIZE, "h": SIZE})
        print(f"frame {i + 1}: moved {dx:+d} sideways, {dy:+d} down, top of head at y={after[1]}")
    sheet.save(HERE / "mack-walk.png", optimize=True)
    data = {"image": "mack-walk.png", "fps": FPS, "groundY": GROUND, "frames": listing}
    (HERE / "mack-walk.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    main()
