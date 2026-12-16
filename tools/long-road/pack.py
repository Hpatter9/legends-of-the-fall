"""LONG-ROAD 2 (docs/notes/long-road-2.md): cut the owner's paintings for the road's map into the pictures the map draws.

Reads art-source/long-road/ (the prompts are docs/notes/long-road-art-prompts.md) and writes src/art/long-road/<name>.webp for each
painting found; a painting not there yet is skipped, and the map keeps its stand-in (roadMapRules.ts `artUrl`). The build serves and
caches whatever is in src/art/long-road/ (build.mjs, `__ROAD_ART__`).

  scroll.png    1024 x 2048, opaque          -> 'scroll'
  waystone.png  384 x 256, two 192 x 256     -> 'waystone-unlit' (left), 'waystone-lit' (right)
  pins.png      288 x 96, three 96 x 96      -> 'pin-stage', 'pin-boss', 'pin-you'
  achievement-medal.png  256 x 256, clear   -> 'achievement-medal' (LONG-ROAD 3), cut to its edges, 128 px tall as ART-WIRE-7's
  medals.png    1024 x 256, four 256 x 256   -> 'medal-wayfarer', 'medal-roadwarden', 'medal-farstrider', 'medal-walker' (LONG-ROAD 3)
  signpost.png  192 x 288, clear              -> 'signpost' (LONG-ROAD-ART), cut to its edges, 148 px tall (the Overlook draws it 74 px)
  waystone-reached.png  1024 x 576, opaque   -> 'waystone-arrival' (LONG-ROAD-ART), 768 x 432, over the waystone's card
  boon-frame-eidolon.png, boon-frame-storied.png  256 x 384, clear -> kept whole (LONG-ROAD 5), the Boon cards' frames by rarity
  king-seal.png  256 x 256, clear              -> 'king-seal' (LONG-ROAD 5), 160 px tall, the seal a chosen Boon is swept into
  boon-backdrop.png  1024 x 1792, opaque       -> 'boon-backdrop' (LONG-ROAD 5), 1280 px tall, behind the Boon pick

Run: python3 tools/long-road/pack.py
"""
import os
import sys

from PIL import Image

SRC = 'art-source/long-road'
OUT = 'src/art/long-road'

# (each sheet: its file, its cells across, and the name each cell is written as)
SHEETS = [
    ('scroll.png', ['scroll']),
    ('waystone.png', ['waystone-unlit', 'waystone-lit']),
    ('pins.png', ['pin-stage', 'pin-boss', 'pin-you']),
    # (LONG-ROAD 3: the road's achievement medal, in ART-WIRE-7c's frame; the Achievements page wears it on the road's five)
    ('achievement-medal.png', ['achievement-medal']),
    # (LONG-ROAD 3: the waystones' four marks, in the table's order; the road page shows those won)
    ('medals.png', ['medal-wayfarer', 'medal-roadwarden', 'medal-farstrider', 'medal-walker']),
    # (LONG-ROAD-ART: the Overlook's signpost, and the moment a waystone is reached)
    ('signpost.png', ['signpost']),
    ('waystone-reached.png', ['waystone-arrival']),
    # (LONG-ROAD 5: the Boon pick's frames, the king's seal and the screen's backdrop)
    ('boon-frame-eidolon.png', ['boon-frame-eidolon']),
    ('boon-frame-storied.png', ['boon-frame-storied']),
    ('king-seal.png', ['king-seal']),
    ('boon-backdrop.png', ['boon-backdrop']),
]
# (the opaque paintings: kept whole, no margins to trim)
OPAQUE = {'scroll', 'waystone-arrival', 'boon-backdrop'}
# (kept their full size, margins and all: a frame is laid by its edges, `border-image`)
WHOLE = {'boon-frame-eidolon', 'boon-frame-storied'}
# (each cut's height in pixels, where it is not the painting's own)
HEIGHT = {'achievement-medal': 128, 'signpost': 148, 'waystone-arrival': 432, 'king-seal': 160, 'boon-backdrop': 1280}


def trim(im):
    """A cell cut to what is painted in it (its transparent margins away), so the map's sizes are the piece's own."""
    if im.mode != 'RGBA':
        return im
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    return im.crop(box) if box else im


def main():
    os.makedirs(OUT, exist_ok=True)
    wrote = []
    for name, cells in SHEETS:
        path = os.path.join(SRC, name)
        if not os.path.exists(path):
            continue
        im = Image.open(path)
        im = im.convert('RGB') if cells[0] in OPAQUE else im.convert('RGBA')
        w = im.width // len(cells)
        for i, cell in enumerate(cells):
            part = im.crop((i * w, 0, (i + 1) * w, im.height))
            if cell not in OPAQUE and cell not in WHOLE:
                part = trim(part)
            tall = HEIGHT.get(cell, 128 if cell.startswith('medal-') else None)
            if tall:
                part = part.resize((round(part.width * tall / part.height), tall), Image.LANCZOS)
            out = os.path.join(OUT, f'{cell}.webp')
            part.save(out, 'WEBP', quality=84, method=6)
            wrote.append(out)
    print('\n'.join(wrote) if wrote else f'no paintings in {SRC} yet: the map keeps its stand-ins')


if __name__ == '__main__':
    sys.exit(main())
