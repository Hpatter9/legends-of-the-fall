#!/usr/bin/env python3
"""The Strigoi's and the Blood Gargoyle's rear wings redrawn (the owner's PR #771, art-source/vampire-rear-wings/, prompts in
docs/notes/vampire-rear-wings-art-prompts.md): each native cel laid into the plain rear sheet in place of the old one, and each attack's two
drawn in-betweens (the 2nd and 5th of its six cels: key, in-between, key, key, in-between, key) packed as its transition strip.

A rear sheet is laid only when every cel it needs is drawn facing away. The Strigoi's idle 1 to 4 and walk 1 to 3 in #771 face the
viewer (his chest and straps showing, the wings behind him) and his idle drops the gold greaves, and a walk that mixes his old bat wings
with the new cape-wings reads worse than either (the director's call). So his whole rear sheet keeps the old art until those seven are
redrawn (`art-source/vampire-rear-wings/nightstalker-away/`, the prompt "Strigoi: the seven cels facing away"); once they are there,
they take the places of #771's seven and the sheet is laid with #771's walk 5 to 8 and attacks. The hurt and dead rows keep their old
cels (none was asked for), and the awakened forms' rear sheets are untouched. Copied as drawn, never repainted.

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
# (cels drawn again: `action-n` by the source's numbering, read from the folder named; until every one is there the sheet is not laid)
# (REAR-ART: the Strigoi's idle 1 to 4 and walk 1 to 4 drawn again from behind in the cape-wing build (PR #803,
#  docs/notes/rear-views-art-prompts.md, "Strigoi: the base rear's idle and walk in the cape-wing build"), on #771's baseline and at its
#  height; they take the places of #771's own, which faced the viewer. #783's seven stay unused: they came back off-model.)
REDRAWN = {'nightstalker': ('../rear-views/strigoi', {'idle-1', 'idle-2', 'idle-3', 'idle-4', 'walk-1', 'walk-2', 'walk-3', 'walk-4'})}
KEEP = {}
# (sheets held back even with every cel drawn; none now: REAR-AUDIT held the Strigoi until PR #803's cels came)
HELD = set()
# (the source's cel for each key pose of a row, in order; the attacks' 2nd and 5th are the in-betweens)
KEYS = {'idle': [1, 2, 3, 4], 'walk': [1, 2, 3, 4, 5, 6, 7, 8], 'attack': [1, 3, 4, 6], 'attack2': [1, 3, 4, 6]}


def cel(src, action, n, size):
    folder, names = REDRAWN.get(src, (src, set()))
    im = Image.open(SOURCE / (folder if f'{action}-{n}' in names else src) / f'{action}-{n}.png').convert('RGBA')
    if im.size != size:
        raise ValueError(f'{src} {action}-{n} is {im.size}, not {size}')
    return im


def main():
    for src, sheet in SHEETS.items():
        folder, names = REDRAWN.get(src, (src, set()))
        if src in HELD:
            print(sheet, 'kept: held back (REAR-AUDIT)')
            continue
        if any(not (SOURCE / folder / f'{name}.png').exists() for name in names):
            print(sheet, 'kept: waiting on its redrawn cels in', folder)
            continue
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
