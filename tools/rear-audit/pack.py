#!/usr/bin/env python3
"""REAR-ART: the owner's rear views drawn again (PR #803, art-source/rear-views/<set>/<action>-<n>.png; the prompts in
docs/notes/rear-views-art-prompts.md and rear-audit-art-prompts.md) laid into each hero's rear sheet (`*_back`), each cel in its place in the
sheet's own grid (idle 4, walk 8 over two rows, an empty row, attack, hurt, dead, attack2), the cels a set does not hold kept as they were.
Copied as drawn, never repainted, but for two things the sheet needs:

- **Scale.** Most sets came back drawn smaller than their prompt asked: the body (the audit's measure, `tools/rear-audit/audit.py`: boots
  to where a tenth of the painted area is left above) 13 to 24 per cent short of the sheet's own and of the front's. A hero would shrink
  as he turned to walk away. So each set is scaled as one (every cel by the same factor, nearest neighbour, as `fix.py` scaled the
  Brute's idle 4) to the mean body height of the idle and walk cels it replaces, about the middle of its feet on its baseline. `--as-drawn`
  lays them unscaled.
- **The baseline.** Each cel stands where it was drawn; the scale keeps the feet's row, so the hero stays planted when he turns.

The base Strigoi is not laid here: its new idle and walk 1 to 4 join #771's cape-wing walk 5 to 8 and attacks in
`tools/attack-redraw/pack-vampire-wings.py`, scaled to match those. Afterwards run `python3 tools/summon-smooth/idle-boxes.py` so each
sheet's idle box is measured again, and `python3 tools/attack-redraw/register-inbetweens.py` once any stale in-between strip is gone.

It reads each sheet's body from the sheet as it is, so it is run once, on the sheets as they were before the sets (a second run would
measure its own work): `git checkout src/art` first to run it again.

    python3 tools/rear-audit/pack.py [--as-drawn] [set ...]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
SOURCE = ROOT / 'art-source/rear-views'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AWAKENED = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']

# (each set's folder and the rear sheet it is drawn for)
SETS = {
    'strigoi-awakened': 'awakened_nightstalker_back',
    'corsair-surgeon': 'hero_res_corsair_surgeon_back',
    'corsair-surgeon-awakened': 'awakened_corsairSurgeon_back',
    'astrax': 'mythic_astrax_back',
    'inquisitor': 'hero_res_inquisitor_back',
    'inquisitor-awakened': 'awakened_inquisitor_back',
    'barbarian-base': 'hero_res_barbarian_back',
    'barbarian-awakened': 'awakened_barbarian_back',
    'buccaneer-awakened': 'awakened_buccaneer_back',
    'dhampir-base': 'hero_res_dhampir_back',
    'dhampir-awakened': 'awakened_dhampir_back',
    'kunoichi-base': 'hero_res_kunoichi_back',
    'kunoichi-awakened': 'awakened_kunoichi_back',
    'arc-blade-base': 'hero_res_arc_blade_back',
    'arc-blade-awakened': 'awakened_arcBlade_back',
    'astral-sphinx-base': 'hero_res_astral_sphinx_back',
    'astral-sphinx-awakened': 'awakened_astralSphinx_back',
    'knight-base': 'hero_soldier_back',
    'knight-awakened': 'awakened_knight_back',
    'mercenary-awakened': 'awakened_mercenary_back',
    'lancer-awakened': 'awakened_lancer_back',
    'plague-doctor-awakened': 'awakened_plagueDoctor_back',
    'rifle-bot': 'hero_res_rifle_bot_back',
    'werewolf-base': 'hero_res_werewolf_back',
    'werewolf-awakened': 'awakened_werewolf_back',
    'werewolf-the-red-look': 'hero_res_werewolf_awakened_back',
    'reaper': 'hero_res_reaper_back',
    'demon-swordsman-base': 'hero_res_demon_swordsman_back',
    'demon-swordsman-awakened': 'awakened_demonSwordsman_back',
    'vampire-lord-base': 'hero_res_vampire_lord_back',
    'vampire-lord-awakened': 'awakened_vampireLord_back',
    'dread-pirate-base': 'hero_res_dread_pirate_back',
    'dread-pirate-awakened': 'awakened_dreadPirate_back',
    'time-witch-awakened': 'awakened_timeWitch_back',
    'banneret-awakened': 'awakened_banneret_back',
    'archer': 'hero_samurai_archer_back',
}
# (the tone twins a sheet may have beside it, kept as exact copies of the plain sheet)
TONES = ('deep', 'brown', 'tan', 'olive')
# (a set within this share of its old body height is laid as drawn)
SCALE_SLACK = 0.04


def sheet_path(sheet):
    for folder in ('units', 'awakened'):
        p = ART / folder / f'{sheet}.png'
        if p.exists():
            return p
    raise FileNotFoundError(sheet)


def layout(sheet):
    return UNITS.get(sheet) or AWAKENED[sheet]


def measure(cel):
    """The audit's measure: the feet's row, the body's height (a weapon's or a wing's tip not counted) and the feet's middle."""
    a = np.asarray(cel)[..., 3] >= 128
    if not a.any():
        return None
    ys, xs = np.nonzero(a)
    bottom = int(ys.max())
    rows = a.sum(axis=1)
    total = rows.sum()
    acc, top = 0, 0
    for y in range(bottom, -1, -1):
        acc += rows[y]
        if acc >= total - total / 10:
            top = y
            break
    foot = xs[ys >= bottom - 4]
    return {'base': bottom, 'height': bottom - top, 'foot': (foot.min() + foot.max()) / 2}


def place(lay, action, n):
    w, h, per = lay['w'], lay['h'], lay['perRow']
    row = lay['rows'].index(action) + (n - 1) // per
    return (n - 1) % per * w, row * h


def scaled(cel, k):
    """The cel scaled by k about the middle of its feet on its baseline, in a cel of the same size, and how many opaque pixels fall
    outside it. A cel the scale would push past a side (a long lunge, a body lying down) slides back in where it fits; its baseline stays."""
    if abs(k - 1) < 1e-6:
        return cel, 0
    m = measure(cel)
    if not m:
        return cel, 0
    w, h = cel.size
    # (a pose too wide or tall for the cel once scaled (a long lunge, a body lying down) is scaled only as far as it fits)
    full = cel.getchannel('A').point(lambda v: 255 if v >= 128 else 0).getbbox()
    k = min(k, (w - 1) / (full[2] - full[0]), m['base'] / (m['base'] + 1 - full[1]))
    big = cel.resize((round(w * k), round(h * k)), Image.NEAREST)
    x = round(m['foot'] - m['foot'] * k)
    box = big.getchannel('A').point(lambda v: 255 if v >= 128 else 0).getbbox()
    # (the scaled feet's lowest row on the baseline exactly: a nearest-neighbour scale would otherwise set them a row low)
    y = m['base'] - (box[3] - 1) if box else round(m['base'] - m['base'] * k)
    if box:
        left, right = x + box[0], x + box[2]
        if right - left <= w:
            x += -left if left < 0 else (w - right if right > w else 0)
    out = Image.new('RGBA', (w, h))
    out.paste(big, (x, y), big)
    a = np.asarray(big)[..., 3] >= 128
    ys, xs = np.nonzero(a)
    lost = int(((xs + x < 0) | (xs + x >= w) | (ys + y < 0) | (ys + y >= h)).sum())
    return out, lost


def factor(set_name, sheet, old):
    """The set's one scale: the sheet's mean body over the drawn idle and walk cels' (1 when within the slack). The sheet's body is
    read from its idle and walk cels the set leaves as they are, where there are any (the Inquisitor's walk 1 to 6: his old walk 7 and 8
    were another figure), else from the cels it replaces."""
    lay = layout(sheet)
    drawn = {p.stem: p for p in sorted((SOURCE / set_name).glob('*.png'))}
    standing = [(a, n) for a in ('idle', 'walk') for n in range(1, lay['counts'][a] + 1)]
    kept = [c for c in standing if f'{c[0]}-{c[1]}' not in drawn]
    ref = kept if kept else [c for c in standing if f'{c[0]}-{c[1]}' in drawn]
    was = []
    for action, n in ref:
        x, y = place(lay, action, n)
        m = measure(old.crop((x, y, x + lay['w'], y + lay['h'])))
        if m:
            was.append(m['height'])
    now = [m['height'] for a, n in standing if f'{a}-{n}' in drawn for m in [measure(Image.open(drawn[f'{a}-{n}']).convert('RGBA'))] if m]
    if not now or not was:
        return 1.0
    k = (sum(was) / len(was)) / (sum(now) / len(now))
    return 1.0 if abs(k - 1) <= SCALE_SLACK else k


def lay_set(set_name, sheet, as_drawn=False):
    lay = layout(sheet)
    path = sheet_path(sheet)
    image = Image.open(path).convert('RGBA')
    k = 1.0 if as_drawn else factor(set_name, sheet, image)
    laid = []
    for p in sorted((SOURCE / set_name).glob('*.png')):
        action, n = p.stem.rsplit('-', 1)
        cel = Image.open(p).convert('RGBA')
        if cel.size != (lay['w'], lay['h']):
            raise ValueError(f'{set_name}/{p.name} is {cel.size}, not {(lay["w"], lay["h"])}')
        if action not in lay['rows'] or int(n) > lay['counts'][action]:
            raise ValueError(f'{set_name}/{p.name}: no such cel in {sheet}')
        x, y = place(lay, action, int(n))
        image.paste(Image.new('RGBA', cel.size), (x, y))
        out, lost = scaled(cel, k)
        image.paste(out, (x, y))
        laid.append(p.stem)
        if lost:
            print(f'  {set_name}/{p.stem}: {lost} px past the cel at ×{k:.3f}')
    # (a sheet's tone twins, `<sheet>_deep.png` and the like, that are byte-for-byte copies of it (the Knight's, test/knight-sprite) are
    #  written again with it; a twin that is truly recoloured is left alone)
    before = path.read_bytes()
    twins = [t for tone in TONES for t in [path.with_name(f'{sheet}_{tone}.png')] if t.exists() and t.read_bytes() == before]
    image.save(path, optimize=True)
    for twin in twins:
        twin.write_bytes(path.read_bytes())
        print(f'  {twin.name}: copied from {path.name}')
    return k, len(laid)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    as_drawn = '--as-drawn' in sys.argv
    for set_name, sheet in SETS.items():
        if args and set_name not in args:
            continue
        k, n = lay_set(set_name, sheet, as_drawn)
        print(f'{sheet}: {n} cels from {set_name}, scaled ×{k:.3f}')


if __name__ == '__main__':
    main()
