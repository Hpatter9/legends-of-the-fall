# FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): checks each foe sheet painted again at twice the pixel density (art-source/foe-hires/,
# from the prompts in docs/notes/foe-hires-art-prompts.md) against what its prompt asks, cel for cel against the sheet it replaces:
#   python3 tools/foe-hires/check.py [--out docs/samples/foe-hires-wire] [sheet ...]
# For every sheet: its size (exactly twice the old one's), and for every cel of every row the old sheet uses:
#   - filled where the old cel is filled, empty where it is empty;
#   - the idle cels' feet on the prompt's row (twice the old baseline) and the body as tall as twice the old one's;
#   - the silhouette true to the old cel (the new one halved against the old one: the share of the two masks they have in common), and
#     facing the same way (the same, against the old cel mirrored);
#   - the colours true to the old sheet (the mean of the figure's colour, old against new);
#   - nothing cut off at a cel's edge (a figure running into an edge the old cel's figure kept clear of);
#   - a clean background (no pixel neither clear nor solid away from the figure's edge: a halo; no specks far from the figure).
# Prints a line per sheet with each fault found, writes <out>/check.json, and a contact sheet per sheet (<out>/check-<sheet>.png: each
# row's cels, the old one blown up to the same size over the new one, on a dark ground) for the eye.
import json, os, sys
import numpy as np
from PIL import Image

args = sys.argv[1:]
OUT = args[args.index('--out') + 1] if '--out' in args else 'docs/samples/foe-hires-wire'
only = [a for a in args if not a.startswith('--') and a != OUT]
os.makedirs(OUT, exist_ok=True)
L = json.load(open('src/art/units/sheets.json'))
SRC = 'art-source/foe-hires'
sheets = only or sorted(f[:-4] for f in os.listdir(SRC) if f.endswith('.png'))

def cels(a, l, scale):
    """Each used cel's pixels, by row name: a list of (row, i, array)."""
    w, h = l['w'] * scale, l['h'] * scale
    out = []
    for r, row in enumerate(l['rows']):
        for i in range(l['counts'][row]):
            x = (i % l['perRow']) * w
            y = (r + i // l['perRow']) * h
            out.append((row, i, a[y:y + h, x:x + w]))
    return out

def box(mask):
    ys, xs = np.where(mask)
    if not len(ys):
        return None
    return xs.min(), ys.min(), xs.max(), ys.max()

def halve(mask):
    """A 2x mask brought to 1x: a pixel is filled where any of its four is."""
    h, w = mask.shape
    m = mask[: h // 2 * 2, : w // 2 * 2]
    return m.reshape(h // 2, 2, w // 2, 2).any(axis=(1, 3))

def iou(a, b):
    u = np.logical_or(a, b).sum()
    return float(np.logical_and(a, b).sum() / u) if u else 1.0

report = {}
for s in sheets:
    l = L[s]
    old = np.asarray(Image.open(f'src/art/units/{s}.png').convert('RGBA'))
    new = np.asarray(Image.open(f'{SRC}/{s}.png').convert('RGBA'))
    faults = []
    if new.shape[0] != old.shape[0] * 2 or new.shape[1] != old.shape[1] * 2:
        faults.append(f'size {new.shape[1]}x{new.shape[0]}, wanted {old.shape[1] * 2}x{old.shape[0] * 2}')
        report[s] = {'faults': faults}
        print(s, faults)
        continue
    oc = cels(old, l, 1)
    nc = cels(new, l, 2)
    ious, mirrored, filled_wrong, cut, named = [], [], [], [], []
    for (row, i, o), (_, _, n) in zip(oc, nc):
        om = o[..., 3] > 0
        nm = n[..., 3] > 0
        if om.any() != nm.any():
            filled_wrong.append(f'{row} {i + 1}: {"empty" if not nm.any() else "filled"} where the old is {"filled" if om.any() else "empty"}')
            continue
        if not om.any():
            continue
        hm = halve(nm)
        ious.append(iou(om, hm))
        named.append((ious[-1], f'{row} {i + 1}'))
        mirrored.append(iou(om[:, ::-1], hm))
        # (cut off: the new figure touching a cel edge (2 px) that the old one keeps a pixel clear of; the foot edge is not counted)
        H, W = nm.shape
        for name, e_new, e_old in (('left', nm[:, :2].any(), om[:, :1].any()), ('right', nm[:, -2:].any(), om[:, -1:].any()), ('top', nm[:2].any(), om[:1].any())):
            if e_new and not e_old:
                cut.append(f'{row} {i + 1} at the {name}')
    # (the idle cels: the feet's row, the body's height)
    idle = [(o, n) for (row, i, o), (_, _, n) in zip(oc, nc) if row == 'idle']
    base_old = [box(o[..., 3] > 0)[3] for o, n in idle if box(o[..., 3] > 0)]
    base_new = [box(n[..., 3] > 0)[3] for o, n in idle if box(n[..., 3] > 0)]
    body_old = [box(o[..., 3] > 0)[3] - box(o[..., 3] > 0)[1] + 1 for o, n in idle if box(o[..., 3] > 0)]
    body_new = [box(n[..., 3] > 0)[3] - box(n[..., 3] > 0)[1] + 1 for o, n in idle if box(n[..., 3] > 0)]
    want_base = 2 * max(base_old) + 1
    got_base = max(base_new) if base_new else -1
    want_body = 2 * float(np.median(body_old))
    got_body = float(np.median(body_new)) if body_new else 0
    if abs(got_base - want_base) > 3:
        faults.append(f'the idle feet on row {got_base} of the cel, wanted {want_base} (the old sheet\'s {max(base_old)}, doubled)')
    if want_body and abs(got_body - want_body) / want_body > 0.12:
        faults.append(f'the idle body {got_body:.0f} px tall, wanted about {want_body:.0f} (twice the old one\'s): {100 * (got_body / want_body - 1):+.0f}%')
    mi = float(np.mean(ious)) if ious else 0
    lo = float(np.min(ious)) if ious else 0
    mm = float(np.mean(mirrored)) if mirrored else 0
    if mm > mi + 0.05:
        faults.append(f'facing: the silhouette matches the old one mirrored ({mm:.2f}) better than as it is ({mi:.2f})')
    if mi < 0.55:
        faults.append(f'the silhouette strays from the old sheet\'s: {mi:.2f} of the two shapes in common on average (worst cel {lo:.2f})')
    if filled_wrong:
        faults.append(f'cels filled or empty against the old sheet: {"; ".join(filled_wrong[:6])}{" ..." if len(filled_wrong) > 6 else ""}')
    if cut:
        faults.append(f'cut off at a cel\'s edge: {"; ".join(cut[:6])}{" ..." if len(cut) > 6 else ""} ({len(cut)} cels)')
    # (colour: the mean colour of the figure, old against new, 0 to 255 a channel)
    ofig = old[old[..., 3] > 128][:, :3].astype(float)
    nfig = new[new[..., 3] > 128][:, :3].astype(float)
    dcol = float(np.linalg.norm(ofig.mean(0) - nfig.mean(0))) if len(ofig) and len(nfig) else 0
    if dcol > 28:
        faults.append(f'colours: the figure\'s mean colour moved {dcol:.0f} (old {ofig.mean(0).round().astype(int).tolist()}, new {nfig.mean(0).round().astype(int).tolist()})')
    # (the background: pixels neither clear nor solid; specks of colour far from any figure)
    a = new[..., 3]
    soft = ((a > 0) & (a < 250)).sum()
    solid = (a >= 250).sum()
    soft_share = soft / max(1, soft + solid)
    if soft_share > 0.06:
        faults.append(f'a halo: {100 * soft_share:.1f}% of the figure\'s pixels are half see-through (crisp pixel art wants almost none)')
    # (a speck: a coloured pixel with 3 or fewer coloured pixels in the 7 x 7 round it, itself counted)
    m = (a > 0).astype(np.int32)
    c = np.pad(m, 3).cumsum(0).cumsum(1)
    c = np.pad(c, ((1, 0), (1, 0)))
    near = c[7:, 7:] - c[:-7, 7:] - c[7:, :-7] + c[:-7, :-7]
    specks = int(((m == 1) & (near <= 3)).sum())
    if specks > 40:
        faults.append(f'{specks} specks of colour (3 px or fewer) loose on the background')
    rec = {'worst': [f'{n} {v:.2f}' for v, n in sorted(named)[:4]], 'iou': round(mi, 3), 'iouWorst': round(lo, 3), 'mirrored': round(mm, 3), 'base': [int(got_base), int(want_base)], 'body': [round(got_body), round(want_body)], 'colour': round(dcol, 1), 'soft': round(100 * soft_share, 2), 'specks': specks, 'faults': faults}
    report[s] = rec
    print(f'{s:20s} {"PASS" if not faults else "FAULTS"}  shape {mi:.2f} (worst {lo:.2f}, mirrored {mm:.2f})  feet {got_base}/{want_base}  body {got_body:.0f}/{want_body:.0f}  colour {dcol:.0f}  soft {100 * soft_share:.1f}%  specks {specks}')
    print(f'    the cels least like the old: {", ".join(rec["worst"])}')
    for f in faults:
        print(f'    - {f}')
    # (the contact sheet: per row, its cels old (blown up, nearest) over new, on a dark ground)
    w2, h2 = l['w'] * 2, l['h'] * 2
    ncols = max(l['counts'].values())
    sheet = Image.new('RGBA', (ncols * w2, len(l['rows']) * 2 * h2), (34, 36, 42, 255))
    k = 0
    for r, row in enumerate(l['rows']):
        for i in range(l['counts'][row]):
            _, _, o = oc[k]
            _, _, n = nc[k]
            k += 1
            oi = Image.fromarray(o).resize((w2, h2), Image.NEAREST)
            sheet.alpha_composite(oi, (i * w2, (2 * r) * h2))
            sheet.alpha_composite(Image.fromarray(n), (i * w2, (2 * r + 1) * h2))
    sheet.convert('RGB').save(f'{OUT}/check-{s}.png')
json.dump(report, open(f'{OUT}/check.json', 'w'), indent=1)
bad = [s for s, r in report.items() if r['faults']]
print(f'\n{len(report) - len(bad)} of {len(report)} pass; with faults: {", ".join(bad) or "none"}')
