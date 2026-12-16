"""PAINTED-MAGIC merge (docs/notes/painted-magic-merge.md): from `crops.mjs`'s frames, each spell's brightest painted frame (the one most
changed from the crop before its cast), and a sheet of all of them with when each was.

    python3 tools/painted-magic/pick.py [SRC=out/pm-crops] [DEST=docs/samples/painted-magic-merge]
"""
import os
import sys
from PIL import Image, ImageChops, ImageDraw

SRC = sys.argv[1] if len(sys.argv) > 1 else 'out/pm-crops'
DEST = sys.argv[2] if len(sys.argv) > 2 else 'docs/samples/painted-magic-merge'
os.makedirs(DEST, exist_ok=True)


def change(a, b):
    """How much of the crop a painted effect lights: the pixels at least 70 levels brighter than before the cast (the fight's own
    movement darkens as often as it lightens, and seldom by so much)."""
    la, lb = a.convert('L'), b.convert('L')
    gain = ImageChops.subtract(la, lb)
    return sum(1 for v in gain.get_flattened_data() if v >= 70) if hasattr(gain, 'get_flattened_data') else sum(1 for v in gain.getdata() if v >= 70) / (la.width * la.height) * 100


# (a spell whose painting shows in a narrower window: Mirage's mirrored copies stand before the party's own skills crowd the crop)
WINDOW = {'mirage': (240, 560)}

tiles = []
for name in sorted(d for d in os.listdir(SRC) if os.path.isdir(f'{SRC}/{d}')):
    # (a royal spell's painted strike lands in its first 760 ms; later the fight's own skills and lights crowd the crop. The wizard's crop
    #  runs round its blow, all of it)
    lo, hi = WINDOW.get(name, (0, 760))
    files = sorted(f for f in os.listdir(f'{SRC}/{name}') if f.endswith('.png') and (name == 'wizard' or lo <= int(f[:-4]) <= hi))
    if not files:
        continue
    base_path = f'{SRC}/{name}-before.png'
    base = Image.open(base_path if os.path.exists(base_path) else f'{SRC}/{name}/{files[0]}').convert('RGB')
    scores = []
    for f in files:
        im = Image.open(f'{SRC}/{name}/{f}').convert('RGB')
        if im.size != base.size:
            im = im.resize(base.size)
        scores.append((change(im, base), f))
    best = max(scores)
    im = Image.open(f'{SRC}/{name}/{best[1]}').convert('RGB')
    im.save(f'{DEST}/crop-{name}.png')
    print(f'{name}: {best[1][:-4]} ms after the start, change {best[0]:.1f}', file=sys.stderr)
    t = im.copy()
    d = ImageDraw.Draw(t)
    d.rectangle([0, 0, t.width, 22], fill=(0, 0, 0))
    d.text((6, 5), f'{name}  +{int(best[1][:-4])} ms', fill=(255, 230, 160))
    tiles.append(t)

spells = [t for t in tiles if t.width <= 500]
if spells:
    cols = 4
    w, h = spells[0].size
    sheet = Image.new('RGB', (cols * w, ((len(spells) + cols - 1) // cols) * h), (12, 12, 12))
    for i, t in enumerate(spells):
        sheet.paste(t.resize((w, h)), ((i % cols) * w, (i // cols) * h))
    sheet.save(f'{DEST}/crops-spells.jpg', quality=88)
    print(f'{DEST}/crops-spells.jpg', sheet.size)
