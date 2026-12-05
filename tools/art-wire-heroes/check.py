#!/usr/bin/env python3
"""ART-WIRE heroes (docs/notes/art-wire-heroes.md): checks the art of PR #836 (REAR-ART 2) and #837 (CALM-IDLES) against its prompts before
any of it is packed, and makes the contact sheets to look at.

- **Calm idles** (`art-source/calm-idles/<sheet>/idle-1..4.png`, the prompts in docs/notes/calm-idles-art-prompts.md): each cel the sheet's
  size; the feet on the prompt's row and the body the prompt's height (the audit's measure, `tools/rear-audit/pack.py`); the first frame
  the reference's pose (its silhouette within `POSE` of the sheet's first idle frame); and the four calm, by the calm-idles audit's own
  tests run on them (`tools/calm-idles/audit.py`: no frame moving more than its `MOTION`, no feet moving, no weapon emptying or swapping
  sides).
- **Rear sets** (`art-source/rear-views/<set>/`): each cel the sheet's size, its feet within `FEET` rows of the cel it replaces, and its
  body's height against the old (`pack.py` scales a set to the old height, so this is reported, not failed).
- **In-between strips** (`art-source/hero-attack-inbetweens/<set>-rear[-alternate].png`): two cels of the sheet's size side by side.

Whether a rear truly faces away, and whether an idle's colours and build match the front, are judged by eye on the contact sheets it writes
to out/art-wire-heroes/ (the drawn cels beside the sheet's own).

    python3 tools/art-wire-heroes/check.py [--json out.json]
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/rear-audit'))
sys.path.insert(0, str(ROOT / 'tools/calm-idles'))
from pack import SETS, layout, measure, place, sheet_path  # noqa: E402
import audit as calm  # noqa: E402

OUT = ROOT / 'out/art-wire-heroes'
IDLES = ROOT / 'art-source/calm-idles'
REARS = ROOT / 'art-source/rear-views'
STRIPS = ROOT / 'art-source/hero-attack-inbetweens'
FEET = 2
HEIGHT = 0.06
POSE = 0.35


def prompt_numbers():
    """Each calm-idle prompt's sheet, cel size, feet row and body height."""
    text = (ROOT / 'docs/notes/calm-idles-art-prompts.md').read_text()
    out = {}
    for m in re.finditer(r'Save art-source/calm-idles/(\w+)/idle-1\.png.*?each (\d+) × (\d+).*?pixel row (\d+) .*?body is (\d+) px tall', text, re.S):
        out[m.group(1)] = {'w': int(m.group(2)), 'h': int(m.group(3)), 'base': int(m.group(4)), 'body': int(m.group(5))}
    return out


def cels_of(sheet, action, count):
    lay = layout(sheet)
    im = Image.open(sheet_path(sheet)).convert('RGBA')
    out = []
    for n in range(1, count + 1):
        x, y = place(lay, action, n)
        out.append(im.crop((x, y, x + lay['w'], y + lay['h'])))
    return out


def shift(cel, dx):
    """The cel slid `dx` px across (the feet's row kept): a whole set drawn to one side of where the sheet stands its hero."""
    if not dx:
        return cel
    out = Image.new('RGBA', cel.size)
    out.paste(cel, (dx, 0), cel)
    return out


def silhouette_diff(a, b):
    ma, mb = np.asarray(a)[..., 3] >= 128, np.asarray(b)[..., 3] >= 128
    return float((ma ^ mb).sum() / max(1, ma.sum(), mb.sum()))


def check_idles():
    want = prompt_numbers()
    res = {}
    for d in sorted(p for p in IDLES.iterdir() if p.is_dir()):
        sheet = d.name
        faults = []
        lay = layout(sheet)
        drawn = [Image.open(d / f'idle-{i}.png').convert('RGBA') for i in range(1, 5) if (d / f'idle-{i}.png').exists()]
        if len(drawn) != 4:
            faults.append(f'{len(drawn)} cels, not 4')
        p = want.get(sheet)
        if not p:
            faults.append('no prompt for this sheet')
        for i, c in enumerate(drawn, 1):
            if c.size != (lay['w'], lay['h']):
                faults.append(f'idle-{i} is {c.size[0]}×{c.size[1]}, not {lay["w"]}×{lay["h"]}')
                continue
            m = measure(c)
            if not m:
                faults.append(f'idle-{i} empty')
                continue
            if p and abs(m['base'] - p['base']) > FEET:
                faults.append(f'idle-{i} feet on row {m["base"]}, not {p["base"]}')
            if p and abs(m['height'] - p['body']) > max(3, p['body'] * HEIGHT):
                faults.append(f'idle-{i} body {m["height"]} px, not {p["body"]}')
        ref = cels_of(sheet, 'idle', 1)[0]
        dx = 0
        if drawn and drawn[0].size == ref.size and measure(drawn[0]) and measure(ref):
            # (the feet's middle against the reference's: a set drawn to one side is slid back as one when it is laid, `shift`)
            dx = round(measure(ref)['foot'] - measure(drawn[0])['foot'])
            feet = [measure(c)['foot'] for c in drawn if measure(c)]
            if max(feet) - min(feet) > FEET + 1:
                faults.append(f'the feet slide {max(feet) - min(feet):.0f} px across the four frames')
            pose = silhouette_diff(shift(drawn[0], dx), ref)
            if pose > POSE:
                faults.append(f'frame 1 is not the reference pose (silhouette {pose:.2f} apart, feet aligned)')
        audit = None
        if len(drawn) == 4 and all(c.size == (lay['w'], lay['h']) for c in drawn):
            keep = calm.frames
            calm.frames = lambda _s, fs=drawn: fs
            try:
                audit = calm.audit(sheet)
            finally:
                calm.frames = keep
            if audit and (audit['weapon'] or audit['motion']):
                faults.append('not calm: ' + '; '.join(audit['issues']))
        res[sheet] = {'faults': faults, 'dx': dx, 'audit': audit and {k: audit[k] for k in ('diff', 'weapon', 'motion', 'keep')}}
    return res


def check_rears():
    res = {}
    for set_name, sheet in SETS.items():
        d = REARS / set_name
        changed = sorted(d.glob('*.png')) if d.exists() else []
        if not changed:
            continue
        lay = layout(sheet)
        old = Image.open(sheet_path(sheet)).convert('RGBA')
        faults, heights = [], []
        for p in changed:
            action, n = p.stem.rsplit('-', 1)
            c = Image.open(p).convert('RGBA')
            if c.size != (lay['w'], lay['h']):
                faults.append(f'{p.stem} is {c.size[0]}×{c.size[1]}, not {lay["w"]}×{lay["h"]}')
                continue
            x, y = place(lay, action, int(n))
            was = measure(old.crop((x, y, x + lay['w'], y + lay['h'])))
            now = measure(c)
            if not now:
                faults.append(f'{p.stem} empty')
                continue
            if was and action in ('idle', 'walk') and abs(now['base'] - was['base']) > FEET:
                faults.append(f'{p.stem} feet on row {now["base"]}, the sheet\'s {was["base"]}')
            if was and action in ('idle', 'walk'):
                heights.append(now['height'] / max(1, was['height']))
        res[set_name] = {'sheet': sheet, 'cels': len(changed), 'faults': faults, 'height': round(float(np.mean(heights)), 3) if heights else None}
    return res


def strip_sheet(name):
    base = re.sub(r'-rear(-alternate)?$', '', name)
    return SETS.get(base), ('attack2' if name.endswith('-alternate') else 'attack')


def check_strips(names):
    res = {}
    for name in names:
        sheet, action = strip_sheet(name)
        faults = []
        if not sheet:
            faults.append('no rear sheet for this name')
        else:
            lay = layout(sheet)
            im = Image.open(STRIPS / f'{name}.png')
            if im.size != (2 * lay['w'], lay['h']):
                faults.append(f'{im.size[0]}×{im.size[1]}, not {2 * lay["w"]}×{lay["h"]}')
            if action not in lay['rows']:
                faults.append(f'{sheet} has no {action} row')
        res[name] = {'sheet': sheet, 'action': action, 'faults': faults}
    return res


def contact(rows, path, scale=2):
    """Rows of (label, [cels]) side by side on a dark ground, each cel scaled up."""
    w = max(sum(c.width for c in cs) for _, cs in rows) * scale + 8 * 10
    h = sum(max(c.height for c in cs) * scale + 22 for _, cs in rows)
    sheet = Image.new('RGB', (w, h), (28, 30, 36))
    d = ImageDraw.Draw(sheet)
    y = 0
    for label, cs in rows:
        d.text((6, y + 4), label, fill=(230, 225, 200))
        x = 6
        for c in cs:
            big = c.resize((c.width * scale, c.height * scale), Image.NEAREST)
            sheet.paste(big, (x, y + 20), big)
            x += big.width + 6
        y += max(c.height for c in cs) * scale + 22
    sheet.save(path, quality=88)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    idles = check_idles()
    rears = check_rears()
    names = sorted(p.stem for p in STRIPS.glob('*-rear*.png'))
    strips = check_strips(names)
    report = {'idles': idles, 'rears': rears, 'strips': strips}
    # (the contact sheets: each calm idle beside the sheet's own idle row; each rear set's idle, walk and attacks beside the old)
    for sheet in idles:
        d = IDLES / sheet
        old = cels_of(sheet, 'idle', 4)
        new = [Image.open(d / f'idle-{i}.png').convert('RGBA') for i in range(1, 5) if (d / f'idle-{i}.png').exists()]
        contact([(f'{sheet}: the idle row now', old), ('drawn (CALM-IDLES)', new)], OUT / f'idle-{sheet}.jpg')
    for set_name, r in rears.items():
        sheet = r['sheet']
        rows = []
        for action, k in (('idle', 4), ('walk', 8), ('attack', 4), ('attack2', 4)):
            if action not in layout(sheet)['rows']:
                continue
            old = cels_of(sheet, action, k)
            new = [Image.open(REARS / set_name / f'{action}-{n}.png').convert('RGBA') for n in range(1, k + 1) if (REARS / set_name / f'{action}-{n}.png').exists()]
            rows.append((f'{sheet} {action}: now', old))
            if new:
                rows.append((f'{set_name} {action}: drawn', new))
        contact(rows, OUT / f'rear-{set_name}.jpg', scale=1)
    for name, r in strips.items():
        if not r['sheet'] or r['faults']:
            continue
        lay = layout(r['sheet'])
        keys = cels_of(r['sheet'], r['action'], lay['counts'][r['action']])
        im = Image.open(STRIPS / f'{name}.png').convert('RGBA')
        contact([(f'{r["sheet"]} {r["action"]}: the keys', keys), (f'{name}: the strip as drawn', [im])], OUT / f'strip-{name}.jpg', scale=1)
    out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else OUT / 'report.json'
    Path(out).write_text(json.dumps(report, indent=1))
    bad = lambda d: {k: v['faults'] for k, v in d.items() if v['faults']}
    print(f'idles: {len(idles)}, faults in {len(bad(idles))}')
    for k, v in bad(idles).items():
        print(f'  {k}: ' + '; '.join(v))
    print('  slid to the reference\'s feet: ' + ', '.join(f'{k} {v["dx"]:+d}' for k, v in idles.items() if v['dx']))
    print(f'rear sets: {len(rears)}, faults in {len(bad(rears))}; body height drawn/old: ' + ', '.join(f'{k} {v["height"]}' for k, v in rears.items()))
    for k, v in bad(rears).items():
        print(f'  {k}: ' + '; '.join(v))
    print(f'strips: {len(strips)}, faults in {len(bad(strips))}')
    for k, v in bad(strips).items():
        print(f'  {k}: ' + '; '.join(v))


if __name__ == '__main__':
    main()
