# HERO-HIRES-2 (docs/notes/hero-hires-2.md): the cheap 2x baseline for a battle sheet. Scale2x (AdvMAME2x), the classic pixel-art-aware
# doubling: each pixel becomes four, and a corner takes its neighbours' colour where two neighbours agree along an edge, so diagonals and
# curves are rounded off instead of staircased; it adds no colour the sheet does not have. Run over the whole sheet at once (a frame's
# figure never touches its cell's edge, so cells do not bleed into each other).
#   python3 tools/hero-hires-2/scale2x.py <sheet.png> <out.png>
import sys

import numpy as np
from PIL import Image


def scale2x(a: np.ndarray) -> np.ndarray:
    """A picture (h x w x 4, uint8) at twice its size by Scale2x."""
    # (every clear pixel made the same clear colour, so the clear ground counts as one colour)
    a = np.where(a[..., 3:4] == 0, 0, a).astype(np.uint8)
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge')
    E = p[1:-1, 1:-1]
    B = p[:-2, 1:-1]   # above
    H = p[2:, 1:-1]    # below
    D = p[1:-1, :-2]   # left
    F = p[1:-1, 2:]    # right
    eq = lambda x, y: np.all(x == y, axis=2)
    ok = ~eq(B, H) & ~eq(D, F)
    pick = lambda c, x: np.where((ok & c)[..., None], x, E)
    E0 = pick(eq(D, B), D)
    E1 = pick(eq(B, F), F)
    E2 = pick(eq(D, H), D)
    E3 = pick(eq(H, F), F)
    h, w, _ = a.shape
    out = np.empty((h * 2, w * 2, 4), np.uint8)
    out[0::2, 0::2] = E0
    out[0::2, 1::2] = E1
    out[1::2, 0::2] = E2
    out[1::2, 1::2] = E3
    return out


if __name__ == '__main__':
    a = np.asarray(Image.open(sys.argv[1]).convert('RGBA'))
    Image.fromarray(scale2x(a), 'RGBA').save(sys.argv[2], optimize=True)
    print('wrote', sys.argv[2], a.shape[1] * 2, 'x', a.shape[0] * 2)
