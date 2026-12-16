# FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): wires the foe sheets painted again at twice the pixel density (art-source/foe-hires/,
# checked by tools/foe-hires/check.py) in place of their foes' sheets on the board:
#   python3 tools/foe-hires/pack.py
# For each sheet ACCEPTED below: the painting copied to src/art/units/hires/<sheet>.png (the build writes it as lossless WebP beside
# game.js and lists it for offline play, as every imported picture), and its frames' places written to src/render/foeHiresData.ts. A
# sheet wider than MAX_W (a phone's graphics card may take no wider picture) is laid out again with fewer cels a line, each row on as
# many lines as it needs, cel for cel and pixel for pixel. The board draws it at a resolution of 2 (sheets.ts), so every frame, size
# and box stays in the old sheet's units: the foe stands exactly as large as before, sharper. Pages drawn on a canvas (the codex, the
# party line, the camp, the cards) keep the old sheet, in its own units.
import json, os
from PIL import Image

L = json.load(open('src/art/units/sheets.json'))
SRC = 'art-source/foe-hires'
OUT = 'src/art/units/hires'
MAX_W = 4096
DENSITY = 2
# (the sheets that passed the check and the eye: docs/notes/foe-hires-wire.md; a sheet sent back keeps its old one)
ACCEPTED = [
    'alpha_werewolf', 'boar_king', 'bone_captain', 'devil_leader', 'eidolon_vaelkhar', 'golem_iron', 'golem_magma', 'golem_stone',
    'gorgon_queen', 'hk_imp', 'hk_orc_brute', 'hk_orc_grunt', 'hk_orc_warlord', 'minotaur_champion', 'orc_chieftain', 'satyr_2',
    'satyr_3', 'skeleton_spearman', 'skeleton_warrior', 'werewolf_black', 'werewolf_red',
    # (the second tries that passed: docs/notes/foe-hires-wire.md, "The second tries")
    'hk_orc_archer', 'nine_tails', 'satyr_1', 'skeleton_archer',
    # (ART-WIRE-7: the White Werewolf's third try, on a clean background: docs/notes/art-wire-7b.md)
    'werewolf_white',
]
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.png') and f[:-4] not in ACCEPTED:
        os.remove(f'{OUT}/{f}')
data = {}
for s in ACCEPTED:
    l = L[s]
    im = Image.open(f'{SRC}/{s}.png').convert('RGBA')
    w, h = l['w'] * DENSITY, l['h'] * DENSITY
    assert im.width >= l['perRow'] * w and im.height % h == 0, s
    per = l['perRow']
    while per * w > MAX_W:
        per = (per + 1) // 2
    # (each row's first line, and the lines it takes: the old sheet's row r spans counts/perRow lines from its own place)
    lines, line = {}, 0
    out_rows = []
    for r, row in enumerate(l['rows']):
        n = l['counts'][row]
        lines[row] = line
        out_rows.append((r, row, n, line))
        line += max(1, -(-n // per))
    if per == l['perRow']:
        out = im
    else:
        out = Image.new('RGBA', (per * w, line * h), (0, 0, 0, 0))
        for r, row, n, start in out_rows:
            for i in range(n):
                # (where the cel lies in the painting: its row's line and column, as the old sheet lays them)
                sx, sy = (i % l['perRow']) * w, (r + i // l['perRow']) * h
                dx, dy = (i % per) * w, (start + i // per) * h
                out.paste(im.crop((sx, sy, sx + w, sy + h)), (dx, dy))
    out.save(f'{OUT}/{s}.png', optimize=True)
    data[s] = {'perRow': per, 'lines': lines, 'w': out.width, 'h': out.height}
    print(f'{s:20s} {out.width} x {out.height}{"  (laid out again: " + str(l["perRow"]) + " to " + str(per) + " a line)" if per != l["perRow"] else ""}')

with open('src/render/foeHiresData.ts', 'w') as f:
    f.write("// FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): written by tools/foe-hires/pack.py. The foe sheets painted again at twice the pixel\n")
    f.write("// density that the board draws in place of the old ones (`sheets.ts`), at a resolution of `FOE_HIRES_DENSITY`: each one's cels a line\n")
    f.write("// and the line each row starts on, in its own picture (`src/art/units/hires/<sheet>.png`), and the picture's size. Pure: the tests read it.\n")
    f.write("// Do not edit by hand.\n\n")
    f.write(f"export const FOE_HIRES_DENSITY = {DENSITY};\n")
    f.write(f"export const FOE_HIRES_MAX_W = {MAX_W};\n")
    f.write("export const FOE_HIRES: Readonly<Record<string, { perRow: number; lines: Readonly<Record<string, number>>; w: number; h: number }>> = ")
    f.write(json.dumps(data, indent=1))
    f.write(";\n\n")
    f.write("/** The column and line of cel `i` of `row` in a sheet painted again (in cels): a row may take more than one line, laid from its own. */\n")
    f.write("export function hiresCel(h: { perRow: number; lines: Readonly<Record<string, number>> }, row: string, i: number): [number, number] {\n")
    f.write("  return [i % h.perRow, (h.lines[row] ?? 0) + Math.floor(i / h.perRow)];\n")
    f.write("}\n")
with open('src/render/foeHiresArt.ts', 'w') as f:
    f.write("// FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): written by tools/foe-hires/pack.py. The pictures of the foe sheets painted again at twice\n")
    f.write("// the pixel density (the build writes each as lossless WebP beside game.js and lists it for offline play). Do not edit by hand.\n")
    for s in ACCEPTED:
        f.write(f"import {s} from '../art/units/hires/{s}.png';\n")
    f.write("\nexport const FOE_HIRES_URLS: Readonly<Record<string, string>> = {\n")
    for s in ACCEPTED:
        f.write(f"  {s},\n")
    f.write("};\n")
total = sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))
print(f'{len(ACCEPTED)} sheets, {round(total / 1048576, 1)} MB as PNG')
