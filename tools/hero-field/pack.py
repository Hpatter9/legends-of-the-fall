# HERO-FIELD (docs/notes/hero-field.md): packs the owner's paintings (art-source/hero-field/) for the game.
#   python3 tools/hero-field/pack.py
# The spirit plain to src/art/hero-field/field.webp (served as ui/hero-field/field.webp, cached for offline by build.mjs). The quest note,
# its seal and the board's bundle to src/art/war-table/quest-*.webp (served beside the war table's pieces), each trimmed to its art with a
# little room. Their sizes and the places the game reads (the plain's horizon, its rune ring and stones; the note's body and pin, the
# bundle's seal) are written to src/heroFieldArtData.ts.
import json, os
from PIL import Image

SRC = 'art-source/hero-field'
FIELD_OUT = 'src/art/hero-field'
TABLE_OUT = 'src/art/war-table'
os.makedirs(FIELD_OUT, exist_ok=True)

# The plain: 2160 x 2340 painted, packed at two thirds (the field is drawn at 1.25 px a CSS px at most, about 1030 px across).
field = Image.open(f'{SRC}/field.png').convert('RGB')
fw, fh = 1440, 1560
field.resize((fw, fh), Image.LANCZOS).save(f'{FIELD_OUT}/field.webp', 'WEBP', quality=82, method=6)

def trim(im, pad=4):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad))), (max(0, x0 - pad), max(0, y0 - pad))

pieces = {}
for name in ['note', 'note-seal', 'note-bundle']:
    im = Image.open(f'{SRC}/{name}.png').convert('RGBA')
    t, (ox, oy) = trim(im)
    out = 'quest-' + name.replace('note-', '') if name != 'note' else 'quest-note'
    t.save(f'{TABLE_OUT}/{out}.webp', 'WEBP', quality=88, method=6)
    pieces[out] = {'w': t.width, 'h': t.height, 'ox': ox, 'oy': oy}

# The places read from the paintings (as shares of each one's own size, measured by eye on the painting and checked drawn over it):
# the plain's horizon, the twelve stars of its rune ring and the glints on its far stones; the note's pin and the bundle's seal, px in the
# trimmed picture.
FIELD = {
    'w': fw, 'h': fh, 'horizon': 0.222,
    'runes': [[80, 357], [102, 398], [115, 322], [180, 302], [255, 295], [340, 298], [415, 320], [455, 350], [445, 400], [365, 428], [272, 440], [180, 428]],
    'stones': [[16, 100], [45, 128], [518, 110], [470, 130]],
    'shafts': [[0.02, 0.0], [0.12, 0.0], [0.22, 0.0]],
}
FIELD['runes'] = [[round(x / 540, 4), round(y / 585, 4)] for x, y in FIELD['runes']]
FIELD['stones'] = [[round(x / 540, 4), round(y / 585, 4)] for x, y in FIELD['stones']]
FIELD['bigRune'] = 10
n = pieces['quest-note']
pieces['quest-note']['pin'] = [131 - n['ox'], 44 - n['oy']]
b = pieces['quest-bundle']
pieces['quest-bundle']['seal'] = [211 - b['ox'], 183 - b['oy']]
with open('src/heroFieldArtData.ts', 'w') as f:
    f.write('// HERO-FIELD: written by tools/hero-field/pack.py from the owner\'s paintings (art-source/hero-field/). The spirit plain (served as\n')
    f.write('// ui/hero-field/field.webp): its size, its horizon and the stars of its rune ring and the glints of its far stones, as shares of\n')
    f.write('// its size. The war table\'s quest pieces (ui/war-table/quest-*.webp): each trimmed picture\'s size, the note\'s pin and the bundle\'s seal\n')
    f.write('// in px of it. Do not edit by hand.\n')
    f.write(f'export const FIELD_ART = {json.dumps(FIELD)} as const;\n')
    f.write(f'export const QUEST_ART: Record<string, {{ w: number; h: number; ox: number; oy: number; pin?: number[]; seal?: number[] }}> = {json.dumps(pieces)};\n')
print(json.dumps(pieces))
for p in ['src/art/hero-field/field.webp'] + [f'{TABLE_OUT}/{k}.webp' for k in pieces]:
    print(p, os.path.getsize(p) // 1024, 'KB')
