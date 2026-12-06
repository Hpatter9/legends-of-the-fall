#!/usr/bin/env python3
"""IPHONE-MEMORY (docs/notes/iphone-memory.md): the painted spell atlases at half size, for a phone short of memory (`lowMemory` in
src/memoryRules.ts: an iPhone or iPad, or a device reporting 4 GB or less). Each `src/art/fx/spells/<session>.webp` is written again at
half its width and height to `src/art/fx/spells/half/<session>.webp`, resized in premultiplied alpha (so a glow's edge does not darken),
and the game loads it at a resolution of 0.5, so every part's frames keep the places the full atlas gives them (`spellArt.ts`). A quarter
of the memory, on the graphics card and as a decoded picture. Run again whenever an atlas is painted again (build.mjs copies the half
atlases and lists them for the service worker beside the full ones).

    python3 tools/iphone-memory/half.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'src/art/fx/spells'
OUT = SRC / 'half'


def main():
    OUT.mkdir(exist_ok=True)
    for f in sorted(SRC.glob('*.webp')):
        im = Image.open(f).convert('RGBA')
        w, h = im.size
        assert w % 2 == 0 and h % 2 == 0, f'{f.name} is {w}x{h}: the half atlas would not keep its cells'
        half = im.convert('RGBa').resize((w // 2, h // 2), Image.Resampling.LANCZOS).convert('RGBA')
        half.save(OUT / f.name, 'WEBP', quality=82, method=6)
        print(f'{f.name}: {w}x{h} -> {w // 2}x{h // 2}, {(OUT / f.name).stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
