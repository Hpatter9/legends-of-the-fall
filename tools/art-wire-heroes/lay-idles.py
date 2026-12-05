#!/usr/bin/env python3
"""ART-WIRE heroes (docs/notes/art-wire-heroes.md): lays CALM-IDLES' painted idles (PR #837, art-source/calm-idles/<sheet>/idle-1..4.png)
into each sheet's idle row, the four frames in its first four places (a longer row keeps its frames past the fourth), every tone twin of
the sheet (a byte copy of it) written again as the same copy. Copied as drawn, never repainted or scaled: `check.py` has already held each
to its prompt's size, baseline and height. Then run `python3 tools/calm-idles/audit.py` (the sheet comes off the calmed list once its
painted idle is steady) and `python3 tools/summon-smooth/idle-boxes.py`.

    python3 tools/art-wire-heroes/lay-idles.py <sheet> ...
"""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AWAKENED = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']
SOURCE = ROOT / 'art-source/calm-idles'


def path_of(sheet):
    return ART / ('units' if sheet in UNITS else 'awakened') / f'{sheet}.png'


def twins(sheet):
    """The sheets that are byte copies of this one (its tone twins)."""
    p = path_of(sheet)
    digest = hashlib.md5(p.read_bytes()).hexdigest()
    return [q for q in sorted(p.parent.glob(f'{sheet}_*.png')) if hashlib.md5(q.read_bytes()).hexdigest() == digest]


def lay(sheet):
    lay = UNITS.get(sheet) or AWAKENED.get(sheet)
    w, h, per = lay['w'], lay['h'], lay['perRow']
    top = lay['rows'].index('idle')
    copies = twins(sheet)
    im = Image.open(path_of(sheet)).convert('RGBA')
    for i in range(min(4, lay['counts']['idle'])):
        cel = Image.open(SOURCE / sheet / f'idle-{i + 1}.png').convert('RGBA')
        x, y = i % per * w, (top + i // per) * h
        im.paste(Image.new('RGBA', (w, h)), (x, y))
        im.paste(cel, (x, y))
    im.save(path_of(sheet), optimize=True)
    for q in copies:
        q.write_bytes(path_of(sheet).read_bytes())
    print(f'{sheet}: 4 frames laid' + (f', twins {", ".join(q.stem for q in copies)}' if copies else ''))


if __name__ == '__main__':
    for s in sys.argv[1:]:
        lay(s)
