"""Vaelkhar's black fire made black (EIDOLON-EPIC 2, docs/notes/eidolon-epic.md): the breath's torrent and the foes' bursts recoloured so
the flame is near-black, violet only at its edges and in its hot core ("dark dragon", the owner's word).

epic_finish.py calls `darken` on the black fire's frames itself, so a fresh render comes out dark. The sheets already in the game were
recoloured once with:

    python3 tools/blender-fx/eidolons/darkfire.py <sheet in> <sheet out> <frame width>

reading the old, violet sheet (git show <old>:src/art/eidolons/fx/epic-blackfire.webp); run on a sheet already dark it darkens it no further
than the dark fire's own colours, but it is meant for the violet one.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

LUM = np.array([0.3, 0.59, 0.11], dtype=np.float32)
BLACK = np.array([0.045, 0.03, 0.06], dtype=np.float32)
SMOKE = np.array([0.16, 0.1, 0.22], dtype=np.float32)
EDGE = np.array([0.5, 0.16, 0.82], dtype=np.float32)
CORE = np.array([0.82, 0.55, 1.0], dtype=np.float32)


def darken(rgb, a):
    """One frame (rgb 0..1, alpha 0..1) recoloured: black flame, a violet rim two pixels deep, violet at its brightest tenth."""
    solid = a > 0.05
    if not solid.any():
        return rgb
    m = Image.fromarray((solid * 255).astype(np.uint8), 'L')
    inner1 = np.asarray(m.filter(ImageFilter.MinFilter(3))) > 0
    inner2 = np.asarray(m.filter(ImageFilter.MinFilter(5))) > 0
    lum = rgb @ LUM
    lv = lum[solid]
    lo, hi = np.percentile(lv, 5), np.percentile(lv, 99)
    n = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1)
    core_at = np.percentile(lv, 90)
    # (the body: near-black, the painted light kept only as a faint smoky swirl in it)
    out = BLACK + (SMOKE - BLACK) * (n[..., None] ** 1.6)
    # (the hot core: the brightest tenth glowing violet to pale lilac)
    c = np.clip((lum - core_at) / max(hi - core_at, 1e-3), 0, 1)[..., None]
    core = EDGE + (CORE - EDGE) * c
    out = np.where((lum >= core_at)[..., None], core, out)
    # (the rim: violet two pixels deep, brightest outermost)
    rim1 = solid & ~inner1
    rim2 = inner1 & ~inner2
    out = np.where(rim2[..., None], out * 0.4 + EDGE * 0.6, out)
    out = np.where(rim1[..., None], EDGE * 0.85 + CORE * 0.15, out)
    return np.where(solid[..., None], out, rgb).astype(np.float32)


if __name__ == '__main__':
    src, dst, fw = sys.argv[1], sys.argv[2], int(sys.argv[3])
    im = np.asarray(Image.open(src).convert('RGBA'), dtype=np.float32) / 255
    out = im.copy()
    for x in range(0, im.shape[1], fw):
        f = im[:, x:x + fw]
        out[:, x:x + fw, :3] = darken(f[..., :3], f[..., 3])
    Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8), 'RGBA').save(dst, lossless=True, method=6)
    print(dst, Image.open(dst).size)
