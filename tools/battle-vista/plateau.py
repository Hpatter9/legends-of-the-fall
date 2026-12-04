#!/usr/bin/env python3
"""BATTLE-VISTA: find the plateau in each painting (art-source/battle-vista/<land>.png): the flat, plain ground about the middle, by
its low texture and its colour, grown from a seed at (512, 0.42 down). Prints each plateau's four corners (left, top, right, bottom) as JSON
for PLATEAUS in src/render/vistaRules.ts, and draws them on a contact sheet. A corner that leaks into a busy background is set by eye.

    python3 tools/battle-vista/plateau.py [--sheet out.png]   (needs numpy and scipy)
"""
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage
L=['highlands','forest','snow','desert','volcano','dungeon','plains','autumn','swamp','graveyard','ruins','temple','crystal','forge','shrine','warcamp','oasis']
out = {}
sheet = []
for l in L:
    im = Image.open(f'art-source/battle-vista/{l}.png').convert('RGB')
    a = np.asarray(im.convert('L'), dtype=np.float32)
    # local texture: standard deviation over a 9px window, smoothed
    m = ndimage.uniform_filter(a, 9); m2 = ndimage.uniform_filter(a*a, 9)
    sd = np.sqrt(np.maximum(0, m2 - m*m))
    sd = ndimage.uniform_filter(sd, 15)
    col = np.asarray(im, dtype=np.float32)
    # seed: the plateau's middle, about (512, 0.42*1536); its colour
    sy, sx = int(0.42*1536), 512
    ref = col[sy-20:sy+20, sx-40:sx+40].reshape(-1,3).mean(0)
    dc = np.linalg.norm(col - ref, axis=2)
    dc = ndimage.uniform_filter(dc, 11)
    thr_sd = np.percentile(sd[sy-60:sy+60, sx-150:sx+150], 90) * 1.6
    mask = (sd < thr_sd) & (dc < 38)
    mask = ndimage.binary_opening(mask, iterations=3)
    lab, n = ndimage.label(mask)
    k = lab[sy, sx]
    if k == 0:
        print(l, 'no seed'); continue
    reg = ndimage.binary_fill_holes(lab == k)
    ys, xs = np.nonzero(reg)
    left = (xs.min(), int(np.median(ys[xs <= xs.min()+4])))
    right = (xs.max(), int(np.median(ys[xs >= xs.max()-4])))
    top = (int(np.median(xs[ys <= ys.min()+4])), ys.min())
    bot = (int(np.median(xs[ys >= ys.max()-4])), ys.max())
    out[l] = {'left': [int(v) for v in left], 'top': [int(v) for v in top], 'right': [int(v) for v in right], 'bottom': [int(v) for v in bot], 'area': int(reg.sum())}
    d = ImageDraw.Draw(im)
    d.polygon([left, top, right, bot], outline=(255,0,255), width=6)
    sheet.append(im.resize((170,255)))
print(json.dumps(out))
s = Image.new('RGB', (9*174, 2*259), 'white')
for i, im in enumerate(sheet): s.paste(im, ((i%9)*174, (i//9)*259))
s.save((sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else 'plateaus.png'))
