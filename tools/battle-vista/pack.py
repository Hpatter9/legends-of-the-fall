#!/usr/bin/env python3
"""BATTLE-VISTA (docs/notes/battle-vista.md): pack the owner's paintings of the view below each battlefield for the game.

Each art-source/battle-vista/<land>.png (made from docs/notes/battle-vista-art-prompts.md: 1024 x 1536, portrait, opaque) is brought to
1024 x 1536 (cropped from its middle to 2:3 first if it was painted at another shape, never stretched), made opaque, and saved as
src/art/vista/<land>.webp at quality 84 (about 150 to 300 kB). The build copies the folder and the service worker keeps it for offline
play. Then src/vistaArtData.ts is written with every land that has its painting, so the page lays it in place of the stand-in.

    python3 tools/battle-vista/pack.py [--src art-source/battle-vista] [--only forest,graveyard]
"""
import argparse
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LANDS = ['highlands', 'forest', 'snow', 'desert', 'volcano', 'dungeon', 'plains', 'autumn', 'swamp', 'graveyard', 'ruins', 'temple',
         'crystal', 'forge', 'shrine', 'warcamp', 'oasis']
W, H = 1024, 1536
OUT = ROOT / 'src/art/vista'
DATA = ROOT / 'src/vistaArtData.ts'


def fit(im: Image.Image) -> Image.Image:
    """Crop from the middle to 2:3, then size to 1024 x 1536 (no stretching)."""
    im = im.convert('RGBA')
    w, h = im.size
    if abs(w / h - W / H) > 0.005:
        if w / h > W / H:
            nw = round(h * W / H)
            im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = round(w * H / W)
            im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    # (opaque: anything see-through sits on the land's deepest colour, black at worst)
    back = Image.new('RGBA', im.size, (8, 8, 10, 255))
    back.alpha_composite(im)
    return back.convert('RGB')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=str(ROOT / 'art-source/battle-vista'))
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    src = Path(a.src)
    only = [x for x in a.only.split(',') if x]
    OUT.mkdir(parents=True, exist_ok=True)
    for land in only or LANDS:
        p = src / f'{land}.png'
        if not p.exists():
            continue
        out = OUT / f'{land}.webp'
        fit(Image.open(p)).save(out, 'WEBP', quality=84, method=6)
        print(f'{land}: {out.stat().st_size // 1024} kB')
    have = [land for land in LANDS if (OUT / f'{land}.webp').exists()]
    # (each painting's colour along its top and its foot: the deep round it, where it is smaller than the screen, fades into these)
    edges = {}
    for land in have:
        im = Image.open(OUT / f'{land}.webp').convert('RGB')
        top = im.crop((0, 0, W, 24)).resize((1, 1), Image.BOX).getpixel((0, 0))
        foot = im.crop((0, H - 24, W, H)).resize((1, 1), Image.BOX).getpixel((0, 0))
        edges[land] = ['#%02x%02x%02x' % top, '#%02x%02x%02x' % foot]
    DATA.write_text(
        "// BATTLE-VISTA: the lands whose painting of the view below the battlefield has landed (`src/art/vista/<land>.webp`), and each one's\n"
        "// colour along its top and its foot; written by `tools/battle-vista/pack.py`. A land not listed shows the stand-in (`backdrop.ts`).\n"
        f"export const VISTA_PAINTED: readonly string[] = [{', '.join(repr(x) for x in have)}];\n"
        "export const VISTA_EDGES: Record<string, readonly [string, string]> = {\n"
        + ''.join(f"  {land}: ['{a}', '{b}'],\n" for land, (a, b) in edges.items())
        + "};\n")
    print(f'{len(have)} of {len(LANDS)} lands painted')


if __name__ == '__main__':
    sys.exit(main())
