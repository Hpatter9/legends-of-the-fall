"""KING-FIRST art: the 45 new king's spells' own paintings and icons, from their own Blender renders (out/blender-fx/raw, made by
bfx_render.py): each spell's ability cell (src/art/fx/abilities/atlas-14 to 16, 192 px cells, 4 x 4) is its cast's fullest frame with its hit's
fullest frame laid over its lower corner; its icon (src/art/ui/combat-icon-kf-<id>.png, 64 px) is that cell on a dark disc. The catalogue rows
(src/art/fx/abilities/catalogue.json) carry each one's motif in words. Re-runnable.

    python3 tools/king-first/bfx_render.py && python3 tools/king-first/ability_art.py
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from kf_ids import KF_SPELLS  # noqa: E402

RAW = os.path.join(ROOT, 'out', 'blender-fx', 'raw')
ABIL = os.path.join(ROOT, 'src', 'art', 'fx', 'abilities')
UI = os.path.join(ROOT, 'src', 'art', 'ui')
FIRST_ATLAS = 14
CELL = 192

MOTIFS = {
    'shieldBash': 'a round iron shield driven forward in a burst of earthen shock', 'spearThrow': 'a long bronze spear flying on a dust trail',
    'pikeWall': 'a row of sharpened pikes rising from the ground in a palisade', 'ironSkin': 'an iron halo hardening round a guarded body',
    'unbroken': 'a six-pointed earthen sigil holding a cross of steadfast light', 'ember': 'a single ember streaking on a trail of flame',
    'hearthfire': 'warm motes of hearth fire rising round a ring of firelight', 'cinders': 'a scatter of glowing cinders raining down',
    'flameLeap': 'a portal of fire torn open with a ring of flame bursting out', 'phoenix': 'fiery souls rising from ash as a pillar of flame',
    'inferno': 'cracked ground splitting into a geyser of fire', 'heatHaze': 'a shimmering veil of heat spiralling upward',
    'sunspark': 'bright sparks of sunlight scattering in golden motes', 'viperStrike': 'a venomous green trail ending in a fanged bite of light',
    'radiance': 'a golden nova of radiance with tongues of holy light', 'dawn': 'a broad shaft of dawn light lifting pale souls',
    'iceShard': 'a frozen shard thrown on a frost trail, shattering', 'frostArmour': 'a dome of frost armour with ice crystals growing on it',
    'hail': 'hailstones falling in a cold sheet and bouncing', 'mendingFrost': 'pale blue motes mending under a halo of frost',
    'glacier': 'a slab of glacier ice laid flat with frozen rings', 'absoluteZero': 'a freezing vortex leaving still clouds of frost',
    'spark': 'a crackling arc of lightning crossing in a bright x', 'squall': 'a squall of rain spiralling round a body',
    'staticShock': 'a ring of static discharge binding foes in electric chains', 'seaSpray': 'a geyser of sea spray falling into a water dome',
    'ballLightning': 'a rolling ball of lightning bursting where it strikes', 'eyeOfStorm': 'a storm eye opening above a bolt striking down',
    'thornDart': 'a thorn dart flying on a leafy trail and sprouting poison vines', 'rosewater': 'a fountain of rosewater with drifting hearts',
    'briarLash': 'a whipping trail of briars raking like claws', 'thornMantle': 'violet thorn vines weaving a green mantle dome',
    'wilt': 'withering poison collapsing inward into choking smoke', 'gardensDue': 'a seven-pointed poison sigil erupting in a green geyser',
    'moonbeam': 'a thin violet moonbeam with a silver ring where it lands', 'fallingStar': 'a small violet star falling with a ring below',
    'gravityWell': 'a violet vortex drawing everything to its centre', 'comet': 'an arcane comet crashing into a burst of holy light',
    'timeSlip': 'a portal of slipping time with a rising spiral', 'eclipse': 'a shadowed eye of eclipse with a dark veil falling',
    'graveBolt': 'a bolt of grave shadow releasing wailing souls', 'boneSpear': 'a spear of bone running through a ribbed cage',
    'deathMark': 'a five-pointed shadow mark binding in blood chains', 'corpseBurst': 'a burst of bone shrapnel spattering blood shards',
    'armyOfDead': 'cracked grave ground with bone pillars rising',
}
NAMES = {}


def fullest(key):
    d = os.path.join(RAW, key)
    best = None
    for f in sorted(x for x in os.listdir(d) if x.endswith('.png')):
        im = Image.open(os.path.join(d, f)).convert('RGBA')
        n = int((np.asarray(im)[..., 3] > 16).sum())
        if not best or n > best[0]:
            best = (n, im)
    return best[1]


def fit(im, size):
    box = im.getbbox()
    if box:
        im = im.crop(box)
    w, h = im.size
    k = size / max(w, h)
    return im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


def cell_of(id):
    main = 'cast' if os.path.isdir(os.path.join(RAW, f'spell-{id}-cast')) else 'land'
    a = fit(fullest(f'spell-{id}-{main}'), CELL - 16)
    out = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    out.alpha_composite(a, ((CELL - a.width) // 2, (CELL - a.height) // 2))
    hit = f'spell-{id}-hit' if os.path.isdir(os.path.join(RAW, f'spell-{id}-hit')) else f'spell-{id}-fly'
    if os.path.isdir(os.path.join(RAW, hit)):
        b = fit(fullest(hit), CELL // 2)
        out.alpha_composite(b, (CELL - b.width - 6, CELL - b.height - 6))
    return out


def icon_of(cell):
    ic = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    disc = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse((2, 2, 61, 61), fill=(18, 22, 28, 235), outline=(176, 142, 76, 255), width=2)
    ic.alpha_composite(disc)
    art = fit(cell, 54)
    glow = art.filter(ImageFilter.GaussianBlur(2))
    ic.alpha_composite(glow, ((64 - art.width) // 2, (64 - art.height) // 2))
    ic.alpha_composite(art, ((64 - art.width) // 2, (64 - art.height) // 2))
    return ic


def main():
    names = json.loads(open(os.path.join(HERE, 'kf_names.json')).read())
    cat_path = os.path.join(ABIL, 'catalogue.json')
    cat = [r for r in json.load(open(cat_path)) if not (r['id'].startswith('spell:') and r['id'][6:] in KF_SPELLS)]
    atlases = {}
    for i, id in enumerate(KF_SPELLS):
        a, c = FIRST_ATLAS + i // 16, i % 16
        page = atlases.setdefault(a, Image.new('RGBA', (768, 768), (0, 0, 0, 0)))
        cell = cell_of(id)
        page.alpha_composite(cell, ((c % 4) * CELL, (c // 4) * CELL))
        icon_of(cell).save(os.path.join(UI, f'combat-icon-kf-{id}.png'), optimize=True)
        cat.append({'id': f'spell:{id}', 'name': names[id], 'motif': MOTIFS[id], 'atlas': a, 'cell': c})
    for a, page in atlases.items():
        page.save(os.path.join(ABIL, f'atlas-{a}.png'), optimize=True)
    with open(cat_path, 'w') as f:
        json.dump(cat, f, indent=2, ensure_ascii=False)
        f.write('\n')
    print(len(KF_SPELLS), 'cells in atlases', sorted(atlases))


if __name__ == '__main__':
    main()
