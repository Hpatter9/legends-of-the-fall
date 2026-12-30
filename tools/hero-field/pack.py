# HERO-FIELD (docs/notes/hero-field.md): packs the owner's painting of the war table's quest board bundle (art-source/hero-field/).
#   python3 tools/hero-field/pack.py
# To src/art/war-table/quest-bundle.webp (served beside the war table's pieces), trimmed to its art with a little room; its size and its
# seal's place are written to src/heroFieldArtData.ts. (HERO-WINDOWS: the Hero Field is gone, and its plain is no longer packed;
# WAR-TABLE-NOTES: nor are the note and its seal. Their paintings stay in art-source/hero-field/.)
import json, os
from PIL import Image

SRC = 'art-source/hero-field'
TABLE_OUT = 'src/art/war-table'

def trim(im, pad=4):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad))), (max(0, x0 - pad), max(0, y0 - pad))

pieces = {}
for name in ['note-bundle']:
    im = Image.open(f'{SRC}/{name}.png').convert('RGBA')
    t, (ox, oy) = trim(im)
    out = 'quest-' + name.replace('note-', '')
    t.save(f'{TABLE_OUT}/{out}.webp', 'WEBP', quality=88, method=6)
    pieces[out] = {'w': t.width, 'h': t.height, 'ox': ox, 'oy': oy}

# (the bundle's seal, px in the trimmed picture, measured by eye on the painting)
b = pieces['quest-bundle']
pieces['quest-bundle']['seal'] = [211 - b['ox'], 183 - b['oy']]
with open('src/heroFieldArtData.ts', 'w') as f:
    f.write('// HERO-FIELD: written by tools/hero-field/pack.py from the owner\'s paintings (art-source/hero-field/). The war table\'s quest board bundle\n')
    f.write('// (ui/war-table/quest-bundle.webp): its trimmed picture\'s size and its seal in px of it. (HERO-WINDOWS: the Hero Field\'s plain is gone.)\n')
    f.write('// Do not edit by hand.\n')
    f.write(f'export const QUEST_ART: Record<string, {{ w: number; h: number; ox: number; oy: number; seal?: number[] }}> = {json.dumps(pieces)};\n')
print(json.dumps(pieces))
for p in [f'{TABLE_OUT}/{k}.webp' for k in pieces]:
    print(p, os.path.getsize(p) // 1024, 'KB')
