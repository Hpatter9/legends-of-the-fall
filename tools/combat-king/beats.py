"""COMBAT-KING-ART: a frame strip of each beat for the rulers named, as the field draws them (docs/notes/combat-king-art.md): every frame
of the cut sheet (src/art/king-field/) standing on the ruler's disc (src/art/fx/king-disc/, its first frame), feet on its top face, over the
board's brown, a row a beat (the four idles, the cast, the kneel, the revive and the party's rise), so their line-up is seen at a glance.

Run: python3 tools/combat-king/beats.py [iron_stag frost_witch]        writes docs/samples/combat-king-art/beats-<ruler>.png
"""
import json, sys
from PIL import Image, ImageDraw

RULERS = sys.argv[1:] or ['iron_stag', 'frost_witch']
SHEETS = ['idle-ne', 'idle-nw', 'idle-se', 'idle-sw', 'cast', 'kneel', 'revive', 'rise']
meta = json.load(open('src/art/fx/king-disc/discs.json'))
K = 2           # px a world px
H = 92 * K      # the king's height on the field (KING_FIELD_H)
DW = 74 * K     # the disc's width (DISC_W)
HOVER = 16 * K
for r in RULERS:
    disc = Image.open(f'src/art/fx/king-disc/{r}.webp').convert('RGBA')
    c = meta['cell']
    disc = disc.crop((0, 0, c, c))
    ds = DW / (2 * meta['unitPx'])
    disc = disc.resize((round(c * ds), round(c * ds)), Image.LANCZOS)
    W = 120 * K
    out = Image.new('RGBA', (W * 8 + 110, (H + 60) * len(SHEETS)), (58, 46, 32, 255))
    d = ImageDraw.Draw(out)
    for j, s in enumerate(SHEETS):
        im = Image.open(f'src/art/king-field/{r}-{s}.webp').convert('RGBA')
        cell = im.height
        d.text((6, j * (H + 60) + 8), s, fill=(240, 230, 210, 255))
        for i in range(im.width // cell):
            f = im.crop((i * cell, 0, (i + 1) * cell, cell)).resize((H, H), Image.LANCZOS)
            gx = 110 + i * W + W // 2
            gy = j * (H + 60) + H + 50
            top = gy - HOVER
            out.alpha_composite(disc, (round(gx - disc.width / 2), round(top - disc.height * meta['discY'])))
            out.alpha_composite(f, (round(gx - H / 2), round(top + 12 / 224 * H - H)))
    out.convert('RGB').quantize(256).save(f'docs/samples/combat-king-art/beats-{r}.png', optimize=True)
    print('wrote', r)
