"""Step 3b: tidy the dark red rim that the art has along Mack's tail and back.

The slicing tool (agent-sprite-forge) already made the magenta see-through and wrote frames/.
What is left is a thin red line that is painted into the sheet itself. This finds red pixels that
sit within a few pixels of the outline and gives them the color of the nearest normal fur.
Nothing is drawn: every new color is copied from a neighboring pixel, and the shape doesn't change.
Run: python3 clean_edges.py   (reads and rewrites frames/mack-walk-1..6.png; running it twice is harmless)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
RIM = 6           # how deep from the outline to look, in pixels
MOUTH_LEFT = 360  # the tongue really is pink, so the face (right of this, above MOUTH_BOTTOM) is left alone
MOUTH_BOTTOM = 230


def clean(img):
    px = np.asarray(img.convert("RGBA")).astype(int)
    r, g, b, a = (px[..., i] for i in range(4))
    clear = Image.fromarray(((a == 0) * 255).astype("uint8"))
    near_edge = np.asarray(clear.filter(ImageFilter.MaxFilter(2 * RIM + 1))) > 0
    ys, xs = np.indices(a.shape)
    face = (xs > MOUTH_LEFT) & (ys < MOUTH_BOTTOM)
    # Fur is tan or brown, so it always has more green than blue. Red with no extra green is the rim.
    red = (a > 0) & near_edge & ~face & (r - g > 38) & (b >= g - 12)
    out, todo = px.copy(), red.copy()
    good = (a > 0) & ~red
    while todo.any():
        total, count = np.zeros(px.shape[:2] + (3,)), np.zeros(px.shape[:2])
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            ok = np.roll(good, (dy, dx), (0, 1))
            total += np.roll(out[..., :3], (dy, dx), (0, 1)) * ok[..., None]
            count += ok
        fill = todo & (count > 0)
        if not fill.any():
            break
        out[fill, :3] = (total[fill] / count[fill][:, None]).round()
        good |= fill
        todo &= ~fill
    return Image.fromarray(out.astype("uint8"), "RGBA"), int(red.sum())


if __name__ == "__main__":
    for n in range(1, 7):
        path = HERE / "frames" / f"mack-walk-{n}.png"
        done, count = clean(Image.open(path))
        done.save(path, optimize=True)
        print(path.name, "red rim pixels recolored:", count)
