#!/usr/bin/env python3
# ART-WIRE-FINAL: run from the repository root; writes docs/samples/art-wire-final/.
# Frame strips at the game's scale: each row as it plays, drawn cels marked.
import json, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ART = Path('src/art'); OUT = Path('docs/samples/art-wire-final')
U = json.loads((ART/'units/sheets.json').read_text())
scales = {m[1]: float(m[2]) for m in re.finditer(r"sheet: '([a-z_]+)', scale: ([0-9.]+)", Path('src/sim/units.ts').read_text())}
CAM = 0.5828125 * 1.7138 * 2   # layout scale x fight zoom at 393x852, at the phone's two device pixels
ROW = {'idle': 0, 'walk': 1, 'attack': 3, 'attack2': 6}
BG = (58, 66, 52, 255); DRAWN = (235, 190, 70, 255); KEY = (150, 150, 150, 255)
font = ImageFont.load_default()

def cel(sheet, row, i):
    lay = U[sheet]; r = ROW[row] + i // lay['perRow']; c = i % lay['perRow']
    return Image.open(ART/'units'/f'{sheet}.png').convert('RGBA').crop((c*lay['w'], r*lay['h'], (c+1)*lay['w'], (r+1)*lay['h']))

def played(sheet, row):
    """The cels in the order the renderer plays them, each with whether it is a drawn in-between."""
    lay = U[sheet]
    if row in ('idle', 'walk'):
        return [(cel(sheet, row, i), False) for i in range(lay['counts'][row])]
    k = [cel(sheet, row, i) for i in range(4)]
    p = ART/'attack-inbetweens'/(sheet + ('_attack2' if row == 'attack2' else '') + '.png')
    if not p.exists(): return [(c, False) for c in k] + [None]
    s = Image.open(p).convert('RGBA'); w = lay['w']
    d = [s.crop((0, 0, w, lay['h'])), s.crop((w, 0, 2*w, lay['h']))]
    return [(k[0], False), (d[0], True), (k[1], False), (k[2], False), (d[1], True), (k[3], False)]

def strip(rows, name):
    lines = []
    for label, sheet, row in rows:
        f = scales[sheet.removesuffix('_back')] * CAM
        cels = played(sheet, row); note = ''
        if cels and cels[-1] is None: cels = cels[:-1]; note = '  (no drawn cels: shared transition kept)'
        lines.append((f'{label}  {sheet}  {row}{note}', [(c.resize((max(1, round(c.width*f)), max(1, round(c.height*f))), Image.LANCZOS), d) for c, d in cels]))
    W = max(sum(c.width + 6 for c, _ in cs) + 12 for _, cs in lines + [('', [])]) if lines else 400
    W = max(W, 420); H = sum(14 + max(c.height for c, _ in cs) + 10 for _, cs in lines) + 8
    im = Image.new('RGBA', (W, H), BG); dr = ImageDraw.Draw(im); y = 6
    for text, cs in lines:
        dr.text((8, y), text, fill=(230, 230, 220, 255), font=font); y += 14; x = 8; h = max(c.height for c, _ in cs)
        for c, d in cs:
            im.alpha_composite(c, (x, y)); dr.rectangle((x-1, y-1, x+c.width, y+h), outline=DRAWN if d else KEY); x += c.width + 6
        y += h + 10
    im.save(OUT/name); print(name, im.size)

heroes = [('Plague Doctor','hero_res_plague_doctor'),('Astrologer','hero_res_astrologer'),('Inquisitor','hero_res_inquisitor'),
          ('Seraph','hero_res_seraph'),('Corsair Surgeon','hero_res_corsair_surgeon'),('Harpooner','hero_res_harpooner'),
          ('Sea Reaver','hero_res_sea_reaver'),('Vael','mythic_vael'),('Astrax','mythic_astrax'),('Ilyra','mythic_ilyra'),
          ('Orrun','mythic_orrun'),('Nyxara','mythic_nyxara')]
strip([(n, s, 'attack2') for n, s in heroes], 'alternates-front.png')
strip([(n, s + '_back', 'attack2') for n, s in heroes], 'alternates-rear.png')
strip([(n, s, r) for n, s in [('Strigoi','hero_res_nightstalker_back'),('Blood Gargoyle','hero_res_blood_gargoyle_back')] for r in ('idle','walk','attack','attack2')], 'vampires-rear.png')
