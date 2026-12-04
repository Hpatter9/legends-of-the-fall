"""EIDOLON-EPIC: the owner's painted motion strips (art-source/eidolon-epic/<id>-<beat>.png, from docs/notes/eidolon-epic-art-prompts.md)
packed for the game: each frame brought down to three quarters of its size (192 px; Vaelkhar's 288; Nivra's tall leap and dive
192 x 384), a single row, lossy WebP with its alpha (src/art/eidolons/fx/motion-<id>-<beat>.webp, which build.mjs copies and the
service worker keeps). `src/eidolonEpicRules.ts` `MOTIONS` names each strip's frame size and count, and a test checks them.

Run: python3 tools/eidolon-epic/pack_strips.py [--quality 80] [names...]      (names: only those strips, e.g. nivra-coil-spring)
"""
import glob, os, sys
from PIL import Image

Q = int(sys.argv[sys.argv.index('--quality') + 1]) if '--quality' in sys.argv else 80
SRC, OUT = 'art-source/eidolon-epic', 'src/art/eidolons/fx'
total = 0
ONLY = [a for a in sys.argv[1:] if not a.startswith('--') and not a.isdigit()]
for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
    name = os.path.basename(f)[:-4]
    if ONLY and name not in ONLY:
        continue
    im = Image.open(f).convert('RGBA')
    tall = name in ('nivra-dive', 'nivra-leap-up', 'nivra-coil-spring')
    cw = 256 if tall else im.height
    ch = im.height
    n = im.width // cw
    k = 0.75
    fw, fh = round(cw * k), round(ch * k)
    sheet = Image.new('RGBA', (fw * n, fh), (0, 0, 0, 0))
    for i in range(n):
        sheet.paste(im.crop((i * cw, 0, (i + 1) * cw, ch)).resize((fw, fh), Image.LANCZOS), (i * fw, 0))
    path = os.path.join(OUT, f'motion-{name}.webp')
    sheet.save(path, quality=Q, alpha_quality=85, method=6)
    size = os.path.getsize(path)
    total += size
    print(f'{name}: {n} frames of {fw} x {fh}, {size} bytes')
print('total', total, 'bytes')
