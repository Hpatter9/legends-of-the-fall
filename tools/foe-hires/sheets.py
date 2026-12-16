#!/usr/bin/env python3
"""FOE-HIRES (docs/notes/foe-hires.md): each foe sheet's own make-up, read from its pixels.

- blow-up: whether the sheet is an exact nearest blow-up (2x, 3x or 4x) of a smaller drawing (the 45 awakened pictures were 4x), and so how
  many real pixels its figure has.
- bleed: frames packed edge to edge with a neighbour's opaque pixels right on the shared edge. Sampled a hair off (linear sampling, or a
  frame drawn at a part pixel), the neighbour's edge shows as a stray line beside the figure.

    python3 tools/foe-hires/sheets.py <sizes.json>     (the JSON from tools/foe-hires/sizes.ts --json)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LAYOUT = json.loads((ROOT / 'src/art/units/sheets.json').read_text())


def blowup(a: np.ndarray) -> int:
    """The largest k in 4, 3, 2 for which the picture is k x k blocks of one colour (alpha and colour), else 1."""
    h, w = a.shape[:2]
    for k in (4, 3, 2):
        for oy in range(k):
            for ox in range(k):
                b = a[oy:oy + (h - oy) // k * k, ox:ox + (w - ox) // k * k]
                if b.size == 0:
                    continue
                blk = b.reshape(b.shape[0] // k, k, b.shape[1] // k, k, 4)
                ref = blk[:, :1, :, :1]
                if np.abs(blk.astype(int) - ref.astype(int)).max() <= 2:
                    return k
    return 1


def detail(a: np.ndarray) -> float:
    """How much of the figure's detail is finer than two pixels: the mean change (0 to 255) over its opaque pixels when the sheet is halved
    and brought back (Lanczos). A drawing made at its size loses a good deal (10 and up); one smoothly upscaled from half its size loses
    almost nothing (a soft sheet: more pixels than detail)."""
    im = Image.fromarray(a)
    h, w = a.shape[:2]
    back = np.asarray(im.resize((w // 2, h // 2), Image.LANCZOS).resize((w, h), Image.LANCZOS)).astype(float)
    m = a[..., 3] > 200
    return float(np.abs(back[..., :3] - a[..., :3].astype(float))[m].mean()) if m.any() else 0.0


def bleed(a: np.ndarray, l: dict) -> int:
    """How many frame edges have an opaque pixel of the frame beside them right on the shared edge."""
    fw, fh = l['w'], l['h']
    H, W = a.shape[:2]
    n = 0
    alpha = a[..., 3] > 24
    for x in range(fw, W, fw):
        n += int(alpha[:, x - 1].any() and alpha[:, x].any())
    for y in range(fh, H, fh):
        n += int(alpha[y - 1, :].any() and alpha[y, :].any())
    return n


def main() -> None:
    rows = json.load(open(sys.argv[1]))
    seen = {}
    for r in rows:
        s = r['sheet']
        if s in seen or s not in LAYOUT:
            continue
        p = ROOT / 'src/art/units' / f'{s}.png'
        if not p.exists():
            seen[s] = None
            continue
        a = np.asarray(Image.open(p).convert('RGBA'))
        seen[s] = {'blow': blowup(a), 'bleed': bleed(a, LAYOUT[s]), 'detail': round(detail(a), 1), 'size': f'{a.shape[1]}x{a.shape[0]}'}
    out = []
    for s, v in seen.items():
        if v is None:
            continue
        who = sorted({r['id'] for r in rows if r['sheet'] == s})
        d = next(r['d393'] for r in rows if r['sheet'] == s)
        out.append({'sheet': s, **v, 'd393': d, 'real_d393': round(d * v['blow'], 2), 'who': who})
    for o in sorted(out, key=lambda o: -o['real_d393']):
        print(f"{o['sheet']:24} {o['size']:>9}  blow-up x{o['blow']}  detail {o['detail']:5.1f}  bleed edges {o['bleed']:3}  d393 {o['d393']:.2f}  per real px {o['real_d393']:.2f}  {', '.join(o['who'])}")
    json.dump(out, open(sys.argv[1].replace('.json', '-sheets.json'), 'w'))


if __name__ == '__main__':
    main()
