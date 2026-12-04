# FOE-HIRES (docs/notes/foe-hires.md): painted faces for the foes, cut from the cine paintings (src/art/cine/foe-<id>.webp, 1024 x 1536
# cutouts) for the small places that showed a crop of the pixel sprite (the taunt cut-in, the duel card, the nemesis board, the daily's
# boss, the unit card...). Each face is a square round the head: found as the top of the figure once thin things (staffs, spears) are
# opened away, or set by eye where that misses (a raised weapon, a mushroom cap, a mane). Writes src/art/foe-faces/<id>.webp (192 px)
# and, with --sheet <png>, a contact sheet to check them by.
#   python3 tools/foe-hires/faces.py [--sheet out.png]
import glob, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SIZE = 192
# (centre x, centre y, side) in the painting's pixels, where the automatic head misses.
BY_EYE = {
    'clanOgre': (530, 220, 280), 'demonLord': (540, 165, 260), 'forestBoss1': (620, 230, 300), 'hornedOgre': (550, 200, 300),
    'minotaurChampion': (540, 190, 300), 'nineTails': (520, 250, 240), 'oniKing': (620, 220, 260), 'sapphireColossus': (440, 230, 300),
    'shamanKing': (560, 240, 300), 'stoneGolem': (566, 170, 280), 'wolfWhite': (280, 240, 300),
}

def auto(a):
    o = ndimage.binary_opening(a, structure=np.ones((41, 41)))
    lab, n = ndimage.label(o)
    o = lab == (1 + int(np.argmax(ndimage.sum(o, lab, range(1, n + 1)))))
    y0 = int(np.where(o.any(1))[0][0])
    cx = int(np.median(np.where(o[y0:y0 + 120])[1]))
    return cx, y0 + 130, 300

def main():
    out = 'src/art/foe-faces'
    os.makedirs(out, exist_ok=True)
    files = sorted(glob.glob('src/art/cine/foe-*.webp'))
    sheet = Image.new('RGB', (7 * 160, ((len(files) + 6) // 7) * 160), (40, 40, 60)) if '--sheet' in sys.argv else None
    for i, f in enumerate(files):
        id = os.path.basename(f)[4:-5]
        im = Image.open(f).convert('RGBA')
        cx, cy, s = BY_EYE.get(id) or auto(np.array(im)[:, :, 3] > 128)
        face = im.crop((cx - s // 2, cy - s // 2, cx + s // 2, cy + s // 2)).resize((SIZE, SIZE), Image.LANCZOS)
        face.save(f'{out}/{id}.webp', quality=86, method=6)
        if sheet:
            x, y = (i % 7) * 160, (i // 7) * 160
            t = face.resize((160, 160), Image.LANCZOS)
            sheet.paste(t, (x, y), t)
            ImageDraw.Draw(sheet).text((x + 2, y + 2), id, fill=(255, 255, 0))
    if sheet:
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])
    print(len(files), 'faces written to', out)

main()
