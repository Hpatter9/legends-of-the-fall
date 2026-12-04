#!/usr/bin/env python3
"""CALM-IDLES: every hero's idle, base and awakened, front and rear and every other form, measured frame by frame against its usual pose,
and the restless ones flagged (the owner: "some of the characters' idles need to be calmed down and more uniform ... Their weapons
disappear or show up in other hands. They should just be standing there: breathing, blinking, and maybe looking around").

For each idle (the sheet's `idle` row, every frame), against its usual pose (its first frame: the standing pose the portraits show):

- **Weapon trouble.** The parts of the figure that stand out from the body on each side (past the body's half-width from the feet's
  middle, over the feet): a side that empties (its mass falls by more than half), or the two sides swapping their mass; and the bright,
  greyish pixels of steel (low saturation, high value) falling by more than half: a blade gone.
- **Too much motion.** The share of the silhouette that changes (the pixels in one and not the other) over `MOTION`; the feet's row
  moving (a cape's hem moving the feet's middle is not counted).
- **Uneven timing.** A frame count far off the cast's norm (four): one or two frames, or eight and more.

Each flagged idle gets its calm frames: the usual pose and every frame within `KEEP` of it with no weapon trouble, in their order; held
alone when that leaves one. They are written to `src/render/calmIdleData.ts`, which the game plays in place of the idle row
(`src/render/calmIdleRules.ts`), with a gentle breath in code.

    python3 tools/calm-idles/audit.py         (writes the data, tools/calm-idles/record.json, docs/samples/calm-idles/audit.md and the
                                              contact sheets)
"""
import colorsys
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
OUT = ROOT / 'docs/samples/calm-idles'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AWAKENED = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']
PREFIXES = ('hero_', 'awakened_', 'mythic_', 'guest_')
# (the Werewolf's and the Druid's transformation looks are drawn from their hero_res_ sheets (`render/heroFacing.ts`); the werewolf_ and
#  cls_treant sheets are the foes')
# (a frame that changes more than this share of the usual pose's silhouette is restless; a calm breath changes at most about 0.16; a figure that shifts its weight, as the Mercenary between his first two frames, about 0.2)
MOTION = 0.28
KEEP = 0.2
FEET_PX = 3
FIRST = ['hero_res_mercenary', 'hero_res_beastmaster']


def layout(sheet):
    return UNITS.get(sheet) or AWAKENED.get(sheet)


def path_of(sheet):
    return ART / ('units' if sheet in UNITS else 'awakened') / f'{sheet}.png'


def frames(sheet):
    lay = layout(sheet)
    im = Image.open(path_of(sheet)).convert('RGBA')
    w, h, per = lay['w'], lay['h'], lay['perRow']
    top = lay['rows'].index('idle')
    out = []
    for i in range(lay['counts']['idle']):
        x, y = i % per * w, (top + i // per) * h
        out.append(im.crop((x, y, x + w, y + h)))
    return out


def mask(cel):
    return np.asarray(cel)[..., 3] >= 128


def feet(m):
    ys, xs = np.nonzero(m)
    if not len(ys):
        return None
    bottom = int(ys.max())
    fx = xs[ys >= bottom - 4]
    return bottom, (fx.min() + fx.max()) / 2


def sides(m, centre, half):
    """The figure's mass standing out on the left and the right of the body."""
    ys, xs = np.nonzero(m)
    return int((xs < centre - half).sum()), int((xs > centre + half).sum())


def steel(cel):
    a = np.asarray(cel).astype(float) / 255
    on = a[..., 3] >= 0.5
    mx, mn = a[..., :3].max(axis=2), a[..., :3].min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return int((on & (mx > 0.62) & (sat < 0.18)).sum())


def audit(sheet):
    fs = frames(sheet)
    ms = [mask(f) for f in fs]
    n = len(fs)
    area = [max(1, int(m.sum())) for m in ms]
    diff = [[(ms[i] ^ ms[j]).sum() / max(area[i], area[j]) for j in range(n)] for i in range(n)]
    # (the usual pose is the sheet's first idle frame: the hero's standing pose, as the portraits, the bench and the boss card show it)
    usual = 0
    m0 = ms[usual]
    f0 = feet(m0)
    if not f0:
        return None
    base, centre = f0
    ys, xs = np.nonzero(m0)
    # (the body's half-width: the middle half of the figure's rows, the median width of its spans)
    widths = []
    for y in range(int(ys.min() + (base - ys.min()) * 0.25), int(ys.min() + (base - ys.min()) * 0.75)):
        row = np.nonzero(m0[y])[0]
        if len(row):
            widths.append(row.max() - row.min())
    half = (np.median(widths) / 2 if widths else 10) * 0.9
    l0, r0 = sides(m0, centre, half)
    s0 = steel(fs[usual])
    b0 = (xs.min(), ys.min(), xs.max(), ys.max())
    issues, per_frame = [], []
    for i, (f, m) in enumerate(zip(fs, ms)):
        why = []
        d = diff[usual][i]
        if d > MOTION:
            why.append(f'motion {d:.2f}')
        ft = feet(m)
        if ft and abs(ft[0] - base) > FEET_PX:
            why.append(f'feet {ft[0] - base:+d}')
        l, r = sides(m, centre, half)
        if (l0 > 300 and l < l0 * 0.35 and l0 - l > 300) or (r0 > 300 and r < r0 * 0.35 and r0 - r > 300):
            why.append('weapon side empties')
        if l0 + r0 > 400 and (l - r) * (l0 - r0) < 0 and abs(l - r) > 0.4 * (l + r) and abs(l0 - r0) > 0.4 * (l0 + r0):
            why.append('weapon swaps sides')
        st = steel(f)
        if s0 > 150 and st < s0 * 0.35:
            why.append('steel gone')
        per_frame.append(why)
        if i != usual and why:
            issues.append(f'{i + 1}: ' + ', '.join(why))
    timing = 'frames ' + str(n) if n <= 2 or n >= 8 else ''
    weapon = any(('weapon' in w or 'steel' in w) for fw in per_frame for w in fw)
    motion = any(('motion' in w or 'feet' in w) for fw in per_frame for w in fw)
    keep = [i for i in range(n) if i == usual or (diff[usual][i] <= KEEP and not per_frame[i])]
    return {'frames': n, 'usual': usual, 'keep': keep, 'issues': issues, 'issues_at': [bool(w) for w in per_frame], 'weapon': weapon, 'motion': motion, 'timing': timing,
            'diff': [round(float(diff[usual][i]), 2) for i in range(n)]}


TWINS = {}


def sheets():
    seen, out = {}, []
    for sheet in sorted(set(UNITS) | set(AWAKENED)):
        if not sheet.startswith(PREFIXES) or 'idle' not in layout(sheet)['rows']:
            continue
        p = path_of(sheet)
        if not p.exists():
            continue
        # (the tone twins are copies of their plain sheet: measured once)
        digest = hashlib.md5(p.read_bytes()).hexdigest()
        if digest in seen:
            TWINS.setdefault(seen[digest], []).append(sheet)
            continue
        seen[digest] = sheet
        out.append(sheet)
    return out


def contact(rows, path, per_sheet=10):
    """Each flagged idle's frames side by side (the usual pose ringed gold, the kept ones green), twice their size, with its name."""
    pics = []
    for sheet, r in rows:
        fs = frames(sheet)
        w, h = fs[0].size
        label = 260
        pic = Image.new('RGB', (label + len(fs) * w * 2, h * 2), (52, 58, 52))
        d = ImageDraw.Draw(pic)
        d.text((6, 6), f"{sheet}\n{', '.join(filter(None, ['weapon' if r['weapon'] else '', 'motion' if r['motion'] else '', r['timing']]))}\nkeep {[k + 1 for k in r['keep']]}", fill=(235, 225, 200))
        for i, f in enumerate(fs):
            x = label + i * w * 2
            pic.paste(f.resize((w * 2, h * 2), Image.NEAREST), (x, 0), f.resize((w * 2, h * 2), Image.NEAREST))
            colour = (230, 190, 60) if i == r['usual'] else (90, 200, 110) if i in r['keep'] else (200, 70, 60)
            d.rectangle([x + 1, 1, x + w * 2 - 2, h * 2 - 2], outline=colour, width=2)
            d.text((x + 6, h * 2 - 16), str(i + 1), fill=colour)
        pics.append(pic)
    parts = [pics[i:i + per_sheet] for i in range(0, len(pics), per_sheet)]
    names = []
    for k, part in enumerate(parts):
        W = max(p.width for p in part)
        sheet = Image.new('RGB', (W, sum(p.height for p in part)), (30, 30, 34))
        y = 0
        for p in part:
            sheet.paste(p, (0, y))
            y += p.height
        sheet = sheet.resize((sheet.width * 2 // 3, sheet.height * 2 // 3), Image.LANCZOS)
        name = path.with_name(f'{path.stem}-{k + 1}{path.suffix}')
        sheet.save(name, quality=82)
        names.append(name)
    return names


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    results = {s: r for s in sheets() for r in [audit(s)] if r}
    flagged = {s: r for s, r in results.items() if r['weapon'] or r['motion'] or r['timing']}
    order = [s for s in FIRST if s in flagged] + sorted((s for s in flagged if s not in FIRST), key=lambda s: (not flagged[s]['weapon'], s))
    # (the data the game plays: each flagged idle's calm frames, as the sheet's idle frame indices)
    lines = ['// CALM-IDLES: the restless hero idles and the frames of each the game plays (tools/calm-idles/audit.py writes this: do not edit by hand).',
             '// The usual pose first in the audit; here the kept frames in their order, one frame held where only it is steady.',
             '', 'export const CALM_IDLE: Readonly<Record<string, readonly number[]>> = {']
    # (a tone twin, a byte-for-byte copy of its plain sheet that the game may draw in its place, plays as its plain sheet does)
    for s in sorted(flagged):
        for name in [s, *TWINS.get(s, [])]:
            lines.append(f"  {name}: [{', '.join(str(k) for k in flagged[s]['keep'])}],")
    lines += ['};', '']
    (ROOT / 'src/render/calmIdleData.ts').write_text('\n'.join(lines))
    md = ['# CALM-IDLES audit', '', f'{len(results)} idles measured (tone copies once), {len(flagged)} flagged: '
          f"{sum(r['weapon'] for r in flagged.values())} with weapon trouble, {sum(r['motion'] for r in flagged.values())} with too much motion, "
          f"{sum(bool(r['timing']) for r in flagged.values())} with uneven timing. Frames are counted from 1.", '',
          '| Sheet | Frames | Usual | Kept | Weapon | Motion | Timing | What moves |', '| --- | --- | --- | --- | --- | --- | --- | --- |']
    for s in order:
        r = flagged[s]
        md.append(f"| `{s}` | {r['frames']} | {r['usual'] + 1} | {', '.join(str(k + 1) for k in r['keep'])} | {'yes' if r['weapon'] else ''} | "
                  f"{'yes' if r['motion'] else ''} | {r['timing']} | {'; '.join(r['issues'])} |")
    (OUT / 'audit.md').write_text('\n'.join(md) + '\n')
    # (the record the test reads: every idle measured, with its file's hash (so new art asks for the audit again), its flags and the frames
    #  kept; a tone twin under its own name too)
    record = {}
    for sheet, r in results.items():
        for name in [sheet, *TWINS.get(sheet, [])]:
            record[name] = {'md5': hashlib.md5(path_of(name).read_bytes()).hexdigest(), 'frames': r['frames'], 'weapon': r['weapon'],
                            'motion': r['motion'], 'keep': r['keep'], 'clean': [i for i in range(r['frames']) if not r['issues_at'][i]]}
    (ROOT / 'tools/calm-idles/record.json').write_text(json.dumps(record, indent=1, sort_keys=True) + '\n')
    names = contact([(s, flagged[s]) for s in order], OUT / 'flagged.jpg')
    print(f'{len(results)} idles, {len(flagged)} flagged; {len(names)} contact sheets')


if __name__ == '__main__':
    main()
