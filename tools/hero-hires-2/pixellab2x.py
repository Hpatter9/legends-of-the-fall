# HERO-HIRES-2 (docs/notes/hero-hires-2.md): the Knight's sheets repainted at 2x by PixelLab, frame by frame, for the trial. Each frame is
# doubled (nearest) and handed to `/edit-images-v2` (edit_with_text; one frame a call at this size, 10 generations each, about 70 s) with
# the frame itself as the picture to keep: the same pose, place, size and colours, only finer detail. The frames are written back on the
# sheet's grid at twice its size, as art-source/hero-hires-2/<sheet>-pixellab.png, which the trial's `?hires=pixellab` switch loads.
# Each frame is also kept as art-source/hero-hires-2/pixellab/<sheet>-<row>-<i>.png, and a run skips a frame it already has, so a run cut
# short (or out of generations) carries on where it stopped. Every request is logged by `pl.py`.
#   python3 tools/hero-hires-2/pixellab2x.py [sheet ...]        (default: hero_soldier hero_soldier_back)
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'pixellab'))
import pl  # noqa: E402
from PIL import Image  # noqa: E402

sheets = sys.argv[1:] or ['hero_soldier', 'hero_soldier_back']
LAYOUT = json.load(open(os.path.join(ROOT, 'src/art/units/sheets.json')))
OUT = os.path.join(ROOT, 'art-source/hero-hires-2')
FRAMES = os.path.join(OUT, 'pixellab')
os.makedirs(FRAMES, exist_ok=True)
SAY = ('the same armoured knight, the same pose, size, place in the frame and colours, redrawn as crisp pixel art with twice the '
       'detail: finer armour plates and trim, a clean shield cross, sharp dark outlines; the same face, hair and skin, no new features, '
       'no new background')

for sheet in sheets:
    l = LAYOUT[sheet]
    w, h, per = l['w'], l['h'], l['perRow']
    src = Image.open(os.path.join(ROOT, 'src/art/units', sheet + '.png')).convert('RGBA')
    big = Image.new('RGBA', (src.width * 2, src.height * 2))
    # (as `loadSheet` cuts it: a row's frames start on the line of its place in `rows`, and run on across lines; `_walk` holds the
    #  second line of an eight-frame walk)
    for r, row in enumerate(l['rows']):
        n = l['counts'].get(row, 0)
        for i in range(n):
            x, y = (i % per) * w, (r + i // per) * h
            done = os.path.join(FRAMES, f'{sheet}-{row}-{i}.png')
            if not os.path.exists(done):
                cell = src.crop((x, y, x + w, y + h))
                if cell.getbbox() is None:
                    cell.resize((w * 2, h * 2), Image.NEAREST).save(done)
                else:
                    body = {'method': 'edit_with_text', 'edit_images': [{'image': pl.b64(cell.resize((w * 2, h * 2), Image.NEAREST)), 'width': w * 2, 'height': h * 2}],
                            'image_size': {'width': w * 2, 'height': h * 2}, 'no_background': True, 'seed': 2100 + i, 'description': SAY}
                    res = pl.call('/edit-images-v2', body, f'hero_hires_2_{sheet}', refs=[f'src/art/units/{sheet}.png {row} {i}'])
                    pl.images_of(res)[0].save(done)
                    print('painted', sheet, row, i, flush=True)
            big.alpha_composite(Image.open(done).convert('RGBA').resize((w * 2, h * 2), Image.NEAREST), (x * 2, y * 2))
    big.save(os.path.join(OUT, f'{sheet}-pixellab.png'), optimize=True)
    print('wrote', sheet)
