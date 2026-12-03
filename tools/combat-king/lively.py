"""LIVELY (COMBAT-KING-ART): a before and after strip of a king's idle and cast (docs/notes/combat-king-art.md). Each row samples the beat
at even steps of time: "before", the frames ticked at one pace as they were (160 ms an idle frame, 110 a cast's), the body still; "after",
the frames as `kingRigRules.ts` `frameAt` times them (an idle lingering at the breath's turn, the cast holding its release), the body carried
by the disc's bob and swaying a little (`swayAt`). The sums here follow those in `kingRigRules.ts` and `kingDiscRules.ts`.

Run: python3 tools/combat-king/lively.py [ruler]        writes docs/samples/combat-king-art/lively-<ruler>.webp
"""
import json, math, sys
from PIL import Image, ImageDraw

R = sys.argv[1] if len(sys.argv) > 1 else 'iron_stag'
IDLE_MS, CAST_MS, RELEASE_AT, RELEASE_HOLD, BOB, BOB_MS, SWAY_MS = 2300, 900, 0.35, 0.12, 3, 2600, 3100
K = 2
H = 92 * K
meta = json.load(open('src/art/fx/king-disc/discs.json'))


def frame_after(sheet, n, ms):
    if sheet == 'idle':
        p = (ms % IDLE_MS) / IDLE_MS
        e = p - 0.55 * math.sin(4 * math.pi * p) / (4 * math.pi)
        return min(n - 1, int(max(0, min(1, e)) * n)) % n
    p = max(0, min(1, ms / CAST_MS))
    r = max(1, math.ceil(n * 0.42) - 1)
    if p < RELEASE_AT:
        return min(r - 1, int((p / RELEASE_AT) ** 2 * r))
    if p < RELEASE_AT + RELEASE_HOLD:
        return r
    q = max(0, min(1, (p - RELEASE_AT - RELEASE_HOLD) / (1 - RELEASE_AT - RELEASE_HOLD)))
    return min(n - 1, r + 1 + int((1 - (1 - q) ** 2) * (n - 1 - r)))


def frames(name):
    im = Image.open(f'src/art/king-field/{R}-{name}.webp').convert('RGBA')
    c = im.height
    return [im.crop((i * c, 0, (i + 1) * c, c)).resize((H, H), Image.LANCZOS) for i in range(im.width // c)]


disc = Image.open(f'src/art/fx/king-disc/{R}.webp').convert('RGBA')
c = meta['cell']
disc = disc.crop((0, 0, c, c))
ds = 74 * K / (2 * meta['unitPx'])
disc = disc.resize((round(c * ds), round(c * ds)), Image.LANCZOS)
idle, cast = frames('idle-se'), frames('cast')
STEPS = 14
W = 104 * K
rows = [('idle, before', idle, 'idle', False, IDLE_MS), ('idle, after', idle, 'idle', True, IDLE_MS), ('cast, before', cast, 'cast', False, CAST_MS), ('cast, after', cast, 'cast', True, CAST_MS)]
out = Image.new('RGBA', (120 + W * STEPS, (H + 70) * len(rows)), (58, 46, 32, 255))
d = ImageDraw.Draw(out)
for j, (label, fs, kind, after, span) in enumerate(rows):
    d.text((8, j * (H + 70) + 10), label, fill=(240, 230, 210, 255))
    for i in range(STEPS):
        ms = span * i / STEPS
        n = len(fs)
        f = frame_after(kind, n, ms) if after else (int(ms / 160) % n if kind == 'idle' else min(n - 1, int(ms / 110)))
        bob = -BOB * K * math.sin(ms / BOB_MS * 2 * math.pi) if after else 0
        skew = 0.016 * math.sin(ms / SWAY_MS * 2 * math.pi) if after else 0
        gx = 120 + i * W + W // 2
        gy = j * (H + 70) + H + 56
        top = gy - 16 * K + bob
        out.alpha_composite(disc, (round(gx - disc.width / 2), round(top - disc.height * meta['discY'])))
        im = fs[f]
        if skew:
            # (a lean about the feet: the top moves, the feet stay)
            im = im.transform(im.size, Image.AFFINE, (1, skew, -skew * H, 0, 1, 0), Image.BICUBIC)
        out.alpha_composite(im, (round(gx - H / 2), round(top + 12 / 224 * H - H)))
        d.text((gx - 6, gy + 4), str(f + 1), fill=(255, 220, 140, 255))
out.convert('RGB').save(f'docs/samples/combat-king-art/lively-{R}.webp', 'WEBP', quality=82, method=6)
print('wrote', R)
