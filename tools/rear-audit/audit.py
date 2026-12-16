"""REAR-AUDIT: every hero's view from behind against its front (the director's brief, 3 December). For each sheet pair (a hero sheet in
src/art/units/ or src/art/awakened/ and its `_back` twin, as `sheets.json` and the awakened manifest pair them), each cel of the idle, the
walk, the attack and the alternate attack is measured: its baseline (the lowest painted row), its body's height (the boots up through the
body, the tallest tips of a weapon or a wing ignored, as the in-between packer measures it) and its foot's middle. Flagged by numbers:

  scale     the rear's body height against the front's (median of each), off by more than `SCALE_OFF`
  baseline  the rear's baseline against the front's, off by more than `BASE_OFF` px of the cel
  pop       within one row of the rear, a cel's height or baseline off its neighbours' by more than `POP_OFF`
  slide     within one row of the rear, the foot's middle wandering more than `SLIDE_OFF` px between cels (the walk excepted: it strides)
  copy      a rear cel the same picture as its front one (a front drawn again as the back)

and written as a compact strip of each pair (front over rear: idle 1, walk 1 to 4, attack 1 to 4, at the game's draw scale) for the eye,
which judges what the numbers cannot (the facing, the costume, the build, a weapon in the wrong hand).

    python3 tools/rear-audit/audit.py [out dir]        (default docs/samples/rear-audit)
"""
import json, os, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/rear-audit')
OUT.mkdir(parents=True, exist_ok=True)
ART = Path('src/art')
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AW = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']
SCALE_OFF, BASE_OFF, POP_OFF, SLIDE_OFF = 0.12, 4, 0.1, 6
ROWS = ['idle', 'walk', 'attack', 'attack2']


def folder(sheet):
    return 'awakened' if sheet in AW else 'units'


def layout(sheet):
    return (UNITS | AW)[sheet]


def cels(sheet, action):
    lay = layout(sheet)
    if action not in lay['rows'] or not lay['counts'].get(action):
        return []
    im = Image.open(ART / folder(sheet) / f'{sheet}.png').convert('RGBA')
    w, h, per = lay['w'], lay['h'], lay['perRow']
    top = lay['rows'].index(action)
    out = []
    for i in range(lay['counts'][action]):
        r, c = top + i // per, i % per
        out.append(im.crop((c * w, r * h, (c + 1) * w, (r + 1) * h)))
    return out


def measure(cel):
    a = np.asarray(cel)[..., 3] >= 128
    if not a.any():
        return None
    ys, xs = np.nonzero(a)
    bottom = int(ys.max())
    # (the body: from the boots up until a tenth of the painted area is above, so a weapon's or a wing's tip does not count)
    rows = a.sum(axis=1)
    target = rows.sum() / 10
    acc = 0
    top = 0
    for y in range(bottom, -1, -1):
        acc += rows[y]
        if acc >= rows.sum() - target:
            top = y
            break
    foot = xs[ys >= bottom - 4]
    return {'base': bottom, 'height': bottom - top, 'foot': float((foot.min() + foot.max()) / 2)}


def median(v):
    return float(np.median(v)) if v else None


pairs = []
for name, lay in sorted((UNITS | AW).items()):
    # (paired either way: a rear sheet naming its front, or a front naming its rear, as the mythic heroes' do)
    if name.endswith('_back') and lay.get('front'):
        pairs.append((lay['front'], name))
    elif lay.get('rear') and not (UNITS | AW).get(lay['rear'], {}).get('front'):
        pairs.append((name, lay['rear']))
pairs.sort(key=lambda p: p[1])

report = []
for front, back in pairs:
    flags = []
    fm = {r: [measure(c) for c in cels(front, r)] for r in ROWS}
    bm = {r: [measure(c) for c in cels(back, r)] for r in ROWS}
    fh = median([m['height'] for r in ROWS for m in fm[r] if m])
    bh = median([m['height'] for r in ROWS for m in bm[r] if m])
    fb = median([m['base'] for r in ROWS for m in fm[r] if m])
    bb = median([m['base'] for r in ROWS for m in bm[r] if m])
    if fh and bh and abs(bh / fh - 1) > SCALE_OFF:
        flags.append(f'scale: the rear {bh / fh:.2f}x the front')
    if fb is not None and bb is not None and abs(bb - fb) > BASE_OFF:
        flags.append(f'baseline: the rear {bb - fb:+.0f} px')
    for r in ROWS:
        ms = [m for m in bm[r] if m]
        if len(ms) < 2:
            continue
        hs = [m['height'] for m in ms]
        bs = [m['base'] for m in ms]
        hm, bmed = median(hs), median(bs)
        pops = [i + 1 for i, m in enumerate(ms) if abs(m['height'] / hm - 1) > POP_OFF or abs(m['base'] - bmed) > BASE_OFF]
        if pops:
            flags.append(f'pop: {r} cel {",".join(map(str, pops))}')
        if r != 'walk':
            fx = [m['foot'] for m in ms]
            if max(fx) - min(fx) > SLIDE_OFF:
                flags.append(f'slide: {r} {max(fx) - min(fx):.0f} px')
    for r in ROWS:
        fc, bc = cels(front, r), cels(back, r)
        same = [i + 1 for i, (a, b) in enumerate(zip(fc, bc)) if np.array_equal(np.asarray(a), np.asarray(b)) or np.array_equal(np.asarray(a.transpose(Image.FLIP_LEFT_RIGHT)), np.asarray(b))]
        if same:
            flags.append(f'copy: {r} cel {",".join(map(str, same))} is the front')
    report.append({'front': front, 'back': back, 'flags': flags, 'frontH': fh, 'backH': bh})

    # (the strip: front over rear, each cel scaled to the same height a cel, on a dark ground)
    seq = [('idle', 0), ('walk', 0), ('walk', 1), ('walk', 2), ('walk', 3), ('attack', 0), ('attack', 1), ('attack', 2), ('attack', 3)]
    lay = layout(back)
    cw, ch = lay['w'], lay['h']
    strip = Image.new('RGBA', (cw * len(seq), ch * 2), (50, 58, 46, 255))
    for row, sheet in enumerate([front, back]):
        for i, (r, n) in enumerate(seq):
            cs = cels(sheet, r)
            if n < len(cs):
                c = cs[n]
                if c.size != (cw, ch):
                    c = c.resize((cw, ch))
                strip.alpha_composite(c, (i * cw, row * ch))
    strip.save(OUT / f'{back}.png')

(OUT / 'report.json').write_text(json.dumps(report, indent=1))
flagged = [r for r in report if r['flags']]
print(len(report), 'pairs,', len(flagged), 'flagged by numbers')
for r in flagged:
    print(f"{r['back']:36s} {'; '.join(r['flags'])}")
