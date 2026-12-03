"""The finish for EIDOLON-EPIC's effects (epic_parts.py), packed as the sheets the game loads (docs/notes/eidolon-epic.md).

Run: python3 tools/blender-fx/eidolons/epic_finish.py <parts dir> [<sheets dir>]      (default src/art/eidolons/fx)

As parts_finish.py does for the staged shows: each frame shrunk to the heroes' pixels, cut to a palette of 32 colours of its own sheet, its alpha hardened where it is bright, the soft pieces (haze, dust, smoke) keeping a few flat steps of see-through; one row of frames
a sheet, lossless WebP (`epic-<part>.webp`). The fire also gets a glow sheet (`-glow`: the light under its brightest parts, a quarter of the
size, lossy). `src/eidolonEpicRules.ts` holds each sheet's frame size and count, and a test checks them against the files. A contact sheet of
every frame is written beside the parts.
"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from darkfire import darken  # noqa: E402

args = sys.argv[1:]
SRC = args[0]
OUT = args[1] if len(args) > 1 else 'src/art/eidolons/fx'
COLOURS = 32
# (name: frame width, height; whether it is light (hard alpha where bright, and a glow sheet) or soft (steps of see-through only))
PARTS = {
    'flamejet': (448, 176, 'light'),
    'plume': (112, 256, 'light'),
<<<<<<< HEAD
=======
    'indraw': (192, 192, 'light'),
>>>>>>> claude/eidolon-epic-3
    'shimmer': (96, 176, 'haze'),
    'dust': (176, 104, 'soft'),
    'smoulder': (64, 160, 'soft'),
    'column': (176, 512, 'light'),
    'lightwave': (480, 272, 'light'),
    'emblem': (96, 96, 'light'),
    'icewave': (480, 272, 'solid'),
    'icewall': (96, 176, 'solid'),
    'iceshatter': (176, 208, 'solid'),
    'iceburst': (288, 320, 'solid'),
    'icesplash': (384, 352, 'solid'),
    'steam': (72, 160, 'soft'),
    'pylon': (80, 208, 'solid'),
    'arc': (256, 64, 'light'),
    'bolt': (160, 560, 'light'),
    'sparks': (96, 56, 'light'),
    'motes': (160, 224, 'light'),
    'discharge': (224, 224, 'light'),
    'fern': (88, 48, 'soft'),
    'mound': (224, 176, 'solid'),
    'rockring': (352, 272, 'solid'),
    'gpillar': (128, 288, 'solid'),
    'gravel': (128, 128, 'solid'),
    'grit': (128, 192, 'solid'),
    'crumble': (224, 224, 'solid'),
    'spot': (112, 256, 'haze'),
    'chain': (112, 160, 'solid'),
    'hookchain': (320, 48, 'solid'),
    'tear': (112, 64, 'solid'),
    'darkpuff': (128, 96, 'soft'),
    'eyes': (256, 112, 'light'),
    'mistring': (480, 272, 'soft'),
    'voidglow': (128, 128, 'light'),
    'blackfire': (448, 176, 'solid'),
    'blackburst': (160, 192, 'solid'),
    'ash': (128, 192, 'solid'),
    'darkring': (88, 48, 'soft'),
}
# (Vaelkhar's fire: near-black flame, violet only at its edges and core, darkfire.py)
DARK = ('blackfire', 'blackburst')
ONLY = [p for p in os.environ.get('PART', '').split(',') if p]
LUM = np.array([0.3, 0.59, 0.11], dtype=np.float32)


def shrink(path, w, h):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3]
    rgb = np.where(al[..., None] > 0.001, p[..., :3] / np.maximum(al[..., None], 0.001), 0)
    return np.clip(rgb, 0, 1), al


def harden(rgb, a, kind):
    if kind == 'haze':
        # (the haze is nothing but see-through: four faint steps)
        return np.select([a < 0.03, a < 0.08, a < 0.14], [0.0, 0.1, 0.18], 0.26)
    steps = np.select([a < 0.12, a < 0.3, a < 0.55], [0.0, 0.3, 0.55], 0.85)
    steps = np.asarray(Image.fromarray((steps * 255).astype(np.uint8), 'L').filter(ImageFilter.MedianFilter(3)), dtype=np.float32) / 255
    if kind == 'soft':
        return steps
    if kind == 'solid':
        return np.where(a >= 0.4, 1.0, steps)
    bright = rgb @ LUM > 0.22
    return np.where(bright, np.where(a >= 0.4, 1.0, 0.0), steps)


frames = {}
for name, (w, h, _) in PARTS.items():
    files = sorted(glob.glob(os.path.join(SRC, name, '[0-9][0-9][0-9].png')))
    if files:
        frames[name] = [shrink(f, w, h) for f in files]
        if name in DARK:
            frames[name] = [(darken(rgb, a), a) for rgb, a in frames[name]]


def palette_of(fs, kind):
    """A sheet's own 32 colours (fire, ice, light and dust each keep theirs), from every frame's kept pixels."""
    pool = np.concatenate([rgb[harden(rgb, a, kind) > 0] for rgb, a in fs])
    if len(pool) < 256:
        pool = np.concatenate([pool, np.zeros((256 - len(pool), 3), dtype=np.float32)])
    im = Image.fromarray((pool[: (len(pool) // 256) * 256].reshape(-1, 256, 3) * 255).astype(np.uint8), 'RGB')
    return im.quantize(colors=COLOURS, method=Image.MEDIANCUT, kmeans=3)


os.makedirs(OUT, exist_ok=True)
total = 0
contact = []
for name, fs in frames.items():
    if ONLY and name not in ONLY:
        continue
    w, h, kind = PARTS[name]
    palette = palette_of(fs, kind)
    sheet = Image.new('RGBA', (w * len(fs), h), (0, 0, 0, 0))
    for i, (rgb, a) in enumerate(fs):
        aa = harden(rgb, a, kind)
        q = Image.fromarray((rgb * 255).astype(np.uint8), 'RGB').quantize(palette=palette, dither=Image.NONE).convert('RGB')
        px = np.dstack([np.asarray(q), (aa * 255).astype(np.uint8)])
        px[aa == 0] = 0
        sheet.paste(Image.fromarray(px, 'RGBA'), (i * w, 0))
    path = os.path.join(OUT, f'epic-{name}.webp')
    sheet.save(path, lossless=True, method=6)
    total += os.path.getsize(path)
    if kind == 'light':
        gw, gh = w // 4, h // 4
        gsheet = Image.new('RGBA', (gw * len(fs), gh), (0, 0, 0, 0))
        for i, (rgb, a) in enumerate(fs):
            lit = rgb * a[..., None]
            hot = lit * np.clip((lit @ LUM - 0.35) * 2.5, 0, 1)[..., None]
            g = np.asarray(Image.fromarray((np.clip(hot, 0, 1) * 255).astype(np.uint8), 'RGB').filter(ImageFilter.GaussianBlur(9)).resize((gw, gh), Image.BILINEAR), dtype=np.float32) / 255
            ga = g.max(axis=2)
            grgb = np.where(ga[..., None] > 0.004, g / np.maximum(ga[..., None], 0.004), 0)
            gsheet.paste(Image.fromarray((np.dstack([np.clip(grgb, 0, 1), np.clip(ga * 1.25, 0, 1)]) * 255).astype(np.uint8), 'RGBA'), (i * gw, 0))
        gpath = os.path.join(OUT, f'epic-{name}-glow.webp')
        gsheet.save(gpath, quality=78, alpha_quality=80, method=6)
        total += os.path.getsize(gpath)
        print(f'{name}-glow: {gsheet.width} x {gsheet.height}, {os.path.getsize(gpath)} bytes')
    contact.append(sheet)
    print(f'{name}: {len(fs)} frames of {w} x {h}, {os.path.getsize(path)} bytes')
print('total', total, 'bytes')
if contact:
    sheet = Image.new('RGB', (max(c.width for c in contact), sum(c.height + 4 for c in contact)), (58, 92, 52))
    y = 0
    for c in contact:
        sheet.paste(c, (0, y), c)
        y += c.height + 4
    sheet.save(os.path.join(SRC, 'contact.png'))
