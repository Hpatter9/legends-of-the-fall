#!/usr/bin/env python3
"""The Strigoi's and the Blood Gargoyle's rear wings redrawn (the owner's PR #771, art-source/vampire-rear-wings/, prompts in
docs/notes/vampire-rear-wings-art-prompts.md): each native cel laid into the plain rear sheet in place of the old one, and each attack's two
drawn in-betweens (the 2nd and 5th of its six cels: key, in-between, key, key, in-between, key) packed as its transition strip.

A cel that faces the wrong way, is off-model or does not line up with its neighbours is left out (KEEP): the old cel stays. The cels
reviewed out are the Strigoi's four idle cels and its first three walk cels: they show his chest, the wings behind him (he faces the
viewer, as the old ones did), and the idle is off-model (no gold greaves, another build). The hurt and dead rows keep their old cels (none
was asked for), and the awakened forms' rear sheets are untouched. Copied as drawn, never repainted.

    python3 tools/attack-redraw/pack-vampire-wings.py
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
SOURCE = ROOT / 'art-source/vampire-rear-wings'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
SHEETS = {'nightstalker': 'hero_res_nightstalker_back', 'blood-gargoyle': 'hero_res_blood_gargoyle_back'}
# (the cels left out, kept as they were: `action-n` by the source's numbering)
KEEP = {'nightstalker': {'idle-1', 'idle-2', 'idle-3', 'idle-4', 'walk-1', 'walk-2', 'walk-3'}}
# (the source's cel for each key pose of a row, in order; the attacks' 2nd and 5th are the in-betweens)
KEYS = {'idle': [1, 2, 3, 4], 'walk': [1, 2, 3, 4, 5, 6, 7, 8], 'attack': [1, 3, 4, 6], 'attack2': [1, 3, 4, 6]}


def cel(src, action, n, size):
    im = Image.open(SOURCE / src / f'{action}-{n}.png').convert('RGBA')
    if im.size != size:
        raise ValueError(f'{src} {action}-{n} is {im.size}, not {size}')
    return im


def main():
    for src, sheet in SHEETS.items():
        layout = UNITS[sheet]
        w, h, per = layout['w'], layout['h'], layout['perRow']
        path = ART / 'units' / f'{sheet}.png'
        image = Image.open(path).convert('RGBA')
        keep = KEEP.get(src, set())
        for action, keys in KEYS.items():
            top = layout['rows'].index(action)
            for index, n in enumerate(keys):
                if f'{action}-{n}' in keep:
                    continue
                x, y = index % per * w, (top + index // per) * h
                image.paste(Image.new('RGBA', (w, h)), (x, y))
                image.paste(cel(src, action, n, (w, h)), (x, y))
        image.save(path, optimize=True)
        for action in ['attack', 'attack2']:
            strip = Image.new('RGBA', (2 * w, h))
            for column, n in enumerate([2, 5]):
                if f'{action}-{n}' in keep:
                    raise ValueError(f'{src} {action}-{n} is kept: its strip needs both drawn cels')
                strip.paste(cel(src, action, n, (w, h)), (column * w, 0))
            suffix = '_attack2' if action == 'attack2' else ''
            strip.save(ART / 'attack-inbetweens' / f'{sheet}{suffix}.png', optimize=True)
        print(sheet, 'done')


if __name__ == '__main__':
    main()
