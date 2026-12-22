"""PORTRAIT-EDGES: the heroes' portraits that end in a straight upright edge, where a wing, a cape or an arm met the side of its painting,
fade out there instead (`src/art/heroes/<kind>-portrait.webp`). Only the transparency changes: no colour is painted, no figure moved.

    python3 -I tools/portrait-strays/fade.py [--out <folder>]     (without --out the portraits are written over)

For each hero and side below, the cut's own line is found (the column, or row, where the most of the picture goes from clear to solid at
once); every run along it longer than `RUN` px fades over a width that grows with the run's length, softly at the run's two ends. It is safe to
run twice: a faded edge is no longer a hard one, so nothing is found.
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'heroes')
RUN = 24
HEROES = {
    'barbarian': 'R', 'demonSwordsman': 'L', 'druid': 'LR', 'juggernaut': 'LR', 'karasu': 'LRT', 'kraken': 'L', 'kunoichi': 'L', 'minotaur': 'LR',
    'priestess': 'LR', 'rifleBot': 'L', 'samuraiCommander': 'LR', 'siegeBot': 'LR', 'tyrant': 'LR', 'wanderer': 'LR', 'werewolf': 'LR', 'yamabushi': 'LR',
}


def runs(hit):
    out, start = [], None
    for i, h in enumerate(list(hit) + [False]):
        if h and start is None:
            start = i
        elif not h and start is not None:
            out.append((start, i))
            start = None
    return out


def fade(a):
    """`a`: alpha, the cut to the left. The faded alpha, and the runs found."""
    h, w = a.shape
    pad = np.zeros((h, 1))
    before = np.concatenate([pad, a[:, :-1]], 1)
    after = np.concatenate([a[:, 1:], pad], 1)
    hard = (before < 40) & (np.maximum(a, after) > 200)
    reach = 160 if w > 700 else 60
    # (the cut's line: the column with the longest hard run, near the side)
    longest = [max([e - s for s, e in runs(hard[:, x])] or [0]) for x in range(reach)]
    x0 = int(np.argmax(longest))
    if longest[x0] < RUN:
        return a, []
    # (a row is on the line if its first solid pixel is within 3 px of it)
    solid = a > 128
    first = np.where(solid.any(1), solid.argmax(1), w)
    on = np.abs(first - x0) <= 3
    # (gaps of a few rows, a strand of hair, do not break a run)
    for s, e in runs(~on):
        if e - s < 6 and s > 0 and e < h:
            on[s:e] = True
    found = [(s, e) for s, e in runs(on) if e - s >= RUN]
    keep = np.ones_like(a, dtype=float)
    ys, xs = np.arange(h)[:, None], np.arange(w)[None, :]
    for s, e in found:
        wide = min(44, 14 + 0.16 * (e - s))
        ramp = np.clip((xs - x0 + 1) / wide, 0, 1)
        ramp = ramp * ramp * (3 - 2 * ramp)
        soft = min(14, (e - s) / 3)
        weight = np.clip(np.minimum(ys - s + 1, e - ys) / soft, 0, 1)
        keep = np.minimum(keep, 1 - weight * (1 - ramp))
    return a * keep, found


def turn(a, side):
    return {'L': lambda b: b, 'R': lambda b: b[:, ::-1], 'T': lambda b: b.T}[side](a)


def main():
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else ROOT
    for kind, sides in HEROES.items():
        name = f'{kind}-portrait.webp'
        im = Image.open(os.path.join(ROOT, name)).convert('RGBA')
        px = np.array(im)
        a = px[..., 3].astype(float)
        said = []
        for side in sides:
            b, found = fade(turn(a, side))
            a = turn(b, side)
            said += [f'{side} {s}-{e}' for s, e in found]
        print(kind, ', '.join(said) or 'nothing hard')
        if not said:
            continue
        px[..., 3] = np.round(a).astype(np.uint8)
        Image.fromarray(px).save(os.path.join(out, name), quality=94, alpha_quality=100, method=6)


main()
