# KEEP-MAP 2: the castle's renders packed for the game. Each render in out/keep-map/raw/ (with its box on the 1.5x world frame) is trimmed
# to what it shows, written as WebP to src/art/keep-map/ (served as ui/keep-map/<name>.webp by build.mjs, cached for offline play), and
# listed with its place on the world frame in src/keepMapArtData.ts. A piece rendered at the origin (a building, the keep, a tower, the
# gate, a plot) is placed by the game at its anchor; the wall's runs and spurs, the ground and the town stand where they were rendered.
#   python3 tools/keep-map/blender/pack.py [--only name,name]
# With --only, just those renders (and their -dusk) are packed and merged into the manifest as it stands, the rest kept as they are: for a
# piece added later (HERO-FIELD 2: the Hall of Heroes) without every other raw render to hand.
import glob, json, os, re
from PIL import Image
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from post import finish

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
RAW = os.path.join(ROOT, 'out', 'keep-map', 'raw')
ART = os.path.join(ROOT, 'src', 'art', 'keep-map')
os.makedirs(ART, exist_ok=True)

ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else []
DATA = os.path.join(ROOT, 'src', 'keepMapArtData.ts')
entries = {}
fx = {}
total = 0
if ONLY:
    # (the manifest as it stands: its boxes and its life, kept for every piece not packed again)
    old = open(DATA).read()
    for k, a, b, c, d in re.findall(r"^  '([^']+)': \[([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\],$", old, re.M):
        entries[k] = [float(a), float(b), float(c), float(d)]
    fx_block = old.split('export const KEEP_FX')[1].split('};')[0]
    for k, body in re.findall(r"^  '([^']+)': \[(.*)\],$", fx_block, re.M):
        fx[k] = [[a, float(b), float(c)] for a, b, c in re.findall(r"\['(\w+)', ([\d.]+), ([\d.]+)\]", body)]
RESES = set()   # (every render is at one resolution: the game reads it as KEEP_ART_RES)
for path in sorted(glob.glob(os.path.join(RAW, '*.png'))):
    name = os.path.basename(path)[:-4]
    if ONLY and name not in ONLY and name.removesuffix('-dusk') not in ONLY:
        continue
    meta = json.load(open(path[:-4] + '.json'))
    x0, y0, x1, y1 = meta['px']
    res = meta['res']
    RESES.add(res)
    im = Image.open(path).convert('RGBA')
    full = name in ('ground', 'town', 'ground-dusk', 'town-dusk')
    if not full:
        # (faint shadow edges below a few per cent are dropped, then the picture is cut to what is left)
        a = im.getchannel('A').point(lambda v: 0 if v < 6 else v)
        im.putalpha(a)
        box = a.getbbox()
        if not box:
            continue
        im = im.crop(box)
        x0, y0 = x0 + box[0], y0 + box[1]
    if name.startswith('look') or ('--day' in sys.argv and name.endswith('-dusk')):
        continue
    # (the painterly finish: a warm grade, merged strokes, and a dark rim on a cut-out piece)
    im = finish(im, edge=not full)
    out = os.path.join(ART, f'{name}.webp')
    if name.startswith('ground'):
        im.convert('RGB').save(out, quality=80, method=6)
    else:
        im.save(out, quality=86 if not full else 80, method=6)
    total += os.path.getsize(out)
    print(f'{name}: {os.path.getsize(out) / 1e3:.1f} KB')
    entries[name] = [round(x0 / res, 2), round(y0 / res, 2), round(im.width / res, 2), round(im.height / res, 2)]
    if meta.get('fx') and not name.endswith('-dusk'):
        fx[name] = meta['fx']

assert len(RESES) == 1, f"renders at more than one resolution: {RESES}"
lines = [
    '// KEEP-MAP 2: the castle rendered in Blender (tools/keep-map/blender/build.py, packed by pack.py: do not edit by hand). Each picture',
    "// is ui/keep-map/<name>.webp; its box [x, y, w, h] is in world px on the map's frame as it was rendered (a piece rendered at the origin,",
    '// such as a building, the keep, a tower, the gate or a plot, is moved by the game from the keep\'s centre to its own anchor).',
    '',
    f'export const KEEP_ART_RES = {RESES.pop()};',
    'export const KEEP_ART: Readonly<Record<string, readonly [number, number, number, number]>> = {',
]
for k, v in entries.items():
    lines.append(f"  '{k}': [{v[0]}, {v[1]}, {v[2]}, {v[3]}],")
lines.append('};')
lines.append('/** Where the life is on each picture (world px, as rendered): flags in the wind, chimney smoke, fires, the mill\'s wheel. */')
lines.append("export type KeepFx = readonly [kind: 'flag' | 'smoke' | 'fire' | 'wheel' | 'ravens', u: number, v: number];")
lines.append('export const KEEP_FX: Readonly<Record<string, readonly KeepFx[]>> = {')
for k, v in fx.items():
    lines.append(f"  '{k}': [{', '.join(f'[{chr(39)}{a}{chr(39)}, {b}, {c}]' for a, b, c in v)}],")
lines.append('};')
spots = json.load(open(os.path.join(ROOT, 'out', 'keep-map', 'outskirts.json')))
if ONLY:
    # (the outskirts as the manifest has them)
    body = old.split('export const KEEP_OUTSKIRTS')[1]
    spots = [[float(u), float(v), int(k)] for u, v, k in re.findall(r'\[([\d.]+), ([\d.]+), (\d+)\]', body)]
lines.append('/** KEEP-MAP 3: where the outskirts may stand (world px) and which of the twelve (`out-<k>`): the game shows those just outside the wall. */')
lines.append('export const KEEP_OUTSKIRTS: readonly (readonly [number, number, number])[] = [')
for i in range(0, len(spots), 8):
    lines.append('  ' + ' '.join(f'[{u}, {v}, {k}],' for u, v, k in spots[i:i + 8]))
lines.append('];')
open(DATA, 'w').write('\n'.join(lines) + '\n')
print(f'{len(entries)} pictures, {total / 1e6:.2f} MB')
