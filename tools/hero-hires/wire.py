# HERO-HIRES-WIRE (docs/notes/hero-hires.md): the 45 awakened pictures repainted at twice the game's size (art-source/hero-hires/awakened/
# <id>.png, from docs/notes/hero-hires-art-prompts.md) halved to the size of the picture they replace and written over
# src/art/heroes/awakened-<id>.webp. The service worker already lists every file under heroes/ (build.mjs, HERO_ART_FILES), so nothing else
# changes. For each it prints where the figure stands before and after (its alpha box as shares of the picture), so a repaint framed
# differently shows, and the face boxes in src/heroFaceRules.ts can be checked against it.
#   python3 tools/hero-hires/wire.py [--dry] [id ...]
import glob
import json
import os
import sys

from PIL import Image

dry = '--dry' in sys.argv
want = [a for a in sys.argv[1:] if not a.startswith('--')]
out = {}
for src in sorted(glob.glob('art-source/hero-hires/awakened/*.png')):
    kind = os.path.basename(src)[:-4]
    if want and kind not in want:
        continue
    dst = f'src/art/heroes/awakened-{kind}.webp'
    old = Image.open(dst).convert('RGBA')
    new = Image.open(src).convert('RGBA')
    if new.size != (old.width * 2, old.height * 2):
        raise SystemExit(f'{kind}: {new.size} is not twice {old.size}')
    half = new.resize(old.size, Image.LANCZOS)
    share = lambda im: [round(v / d, 3) for v, d in zip(im.getchannel('A').point(lambda a: 255 if a > 32 else 0).getbbox(), (im.width, im.height, im.width, im.height))]
    out[kind] = {'size': old.size, 'before': share(old), 'after': share(half)}
    if not dry:
        half.save(dst, quality=90, method=6, alpha_quality=100)
print(json.dumps(out))
