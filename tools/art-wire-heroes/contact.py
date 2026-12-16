#!/usr/bin/env python3
"""ART-WIRE heroes (docs/notes/art-wire-heroes.md): a before-and-after contact sheet per hero under docs/samples/art-wire-heroes/: each
sheet this work changed, its idle row (and for a rear set its walk and attacks) as it was on the branch's base and as it is now, and each
new attack in-between strip shown in its place between the keys (key 1, the drawn step, key 2, key 3, the drawn step, key 4).

    OUT=<dir> python3 tools/art-wire-heroes/contact.py [base]   (base: the git revision to read the old sheets from, origin/main by
    default; OUT under the repository, docs/samples/art-wire-heroes by default)
"""
import io
import os
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AWAKENED = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']
OUT = ROOT / os.environ.get('OUT', 'docs/samples/art-wire-heroes')
BASE = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
# (a hero's sheets go by more than one name)
ALIAS = {'soldier': 'knight', 'samuraiarcher': 'archer', 'treant3': 'druid', 'werewolfawakened': 'werewolf'}


def hero_of(sheet):
    s = re.sub(r'^(hero_res_|hero_|awakened_|mythic_)', '', sheet)
    s = re.sub(r'_(back|deep|brown|tan|olive)$', '', s).replace('_', '').lower()
    return ALIAS.get(s, s)


def rel(sheet):
    return f'src/art/{"units" if sheet in UNITS else "awakened"}/{sheet}.png'


def old_sheet(sheet):
    raw = subprocess.run(['git', 'show', f'{BASE}:{rel(sheet)}'], cwd=ROOT, capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(raw)).convert('RGBA')


def cels(im, sheet, action, count=None):
    lay = UNITS.get(sheet) or AWAKENED[sheet]
    w, h, per = lay['w'], lay['h'], lay['perRow']
    top = lay['rows'].index(action)
    n = count or lay['counts'][action]
    return [im.crop(((i % per) * w, (top + i // per) * h, (i % per + 1) * w, (top + i // per + 1) * h)) for i in range(n)]


def board(rows, path, scale=1):
    w = max(sum(c.width * scale + 6 for c in cs) for _, cs in rows) + 12
    h = sum(max(c.height for c in cs) * scale + 22 for _, cs in rows)
    out = Image.new('RGB', (w, h), (28, 30, 36))
    d = ImageDraw.Draw(out)
    y = 0
    for label, cs in rows:
        d.text((6, y + 4), label, fill=(230, 225, 200))
        x = 6
        for c in cs:
            big = c.resize((c.width * scale, c.height * scale), Image.NEAREST)
            out.paste(big, (x, y + 20), big)
            x += big.width + 6
        y += max(c.height for c in cs) * scale + 22
    out.save(path, quality=86)


def main():
    changed = subprocess.run(['git', 'diff', '--name-only', BASE, '--', 'src/art/units', 'src/art/awakened'], cwd=ROOT, capture_output=True,
                             text=True, check=True).stdout.split()
    sheets = sorted({Path(f).stem for f in changed if f.endswith('.png') and not re.search(r'_(deep|brown|tan|olive)\.png$', f)})
    strips = sorted(Path(f).stem for f in subprocess.run(['git', 'diff', '--name-only', '--diff-filter=A', BASE, '--', 'src/art/attack-inbetweens'],
                                                         cwd=ROOT, capture_output=True, text=True, check=True).stdout.split())
    heroes = {}
    for s in sheets:
        heroes.setdefault(hero_of(s), {'sheets': [], 'strips': []})['sheets'].append(s)
    for s in strips:
        sheet = s.removesuffix('_attack2')
        heroes.setdefault(hero_of(sheet), {'sheets': [], 'strips': []})['strips'].append(s)
    OUT.mkdir(parents=True, exist_ok=True)
    for hero, got in sorted(heroes.items()):
        rows = []
        for s in got['sheets']:
            old, new = old_sheet(s), Image.open(ROOT / rel(s)).convert('RGBA')
            rear_set = old.tobytes() != new.tobytes() and s.endswith('_back') and any(
                cels(old, s, 'walk', 1)[0].tobytes() != cels(new, s, 'walk', 1)[0].tobytes() for _ in [0])
            for action in (('idle', 'walk', 'attack', 'attack2') if rear_set else ('idle',)):
                lay = UNITS.get(s) or AWAKENED[s]
                if action not in lay['rows']:
                    continue
                n = min(lay['counts'][action], 8)
                rows.append((f'{s} {action}: before', cels(old, s, action, n)))
                rows.append((f'{s} {action}: after', cels(new, s, action, n)))
        for st in got['strips']:
            sheet, action = (st.removesuffix('_attack2'), 'attack2') if st.endswith('_attack2') else (st, 'attack')
            new = Image.open(ROOT / rel(sheet)).convert('RGBA')
            k = cels(new, sheet, action)
            strip = Image.open(ART / 'attack-inbetweens' / f'{st}.png').convert('RGBA')
            w = strip.width // 2
            a, b = strip.crop((0, 0, w, strip.height)), strip.crop((w, 0, 2 * w, strip.height))
            rows.append((f'{sheet} {action}: the keys alone (before)', k))
            rows.append((f'{sheet} {action}: with the drawn in-betweens (after): key 1, step, key 2, key 3, step, key 4', [k[0], a, k[1], k[-2], b, k[-1]]))
        board(rows, OUT / f'{hero}.jpg')
        print(hero, len(rows) // 2, 'pairs')


if __name__ == '__main__':
    main()
