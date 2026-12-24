"""BATTLE-FX: two builds' films of one same fight laid side by side, and a sheet of stills (docs/notes/battle-fx.md).

  python3 tools/battle-fx/compare.py <old.mp4> <new.mp4> <out folder> <plan.json>

The plan: {"from": ms the films begin at, "slow": [[a, b], ...] played again at a quarter speed, "stills": [[label, ms, x, y], ...],
"more": [[old.mp4, new.mp4, from, [[label, ms, x, y], ...]], ...]}. Writes compare.mp4 and sheet.jpg.
"""
import json, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
old, new, out, plan = sys.argv[1:5]; plan = json.load(open(plan))
SIDES = ('NOW', 'AFTER'); DARK = (22, 14, 16)
def read(p):
    v, f = cv2.VideoCapture(p), []
    while True:
        ok, m = v.read()
        if not ok: return f
        f.append(m)
font = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
def text(im, words, xy, size=28): p = Image.fromarray(im[..., ::-1]); ImageDraw.Draw(p).text(xy, words, font=font(size), fill=(238, 220, 176), anchor='lm'); return np.array(p)[..., ::-1]
films = [read(old), read(new)]; n = min(map(len, films)); at = lambda ms, frm, k=n: min(k - 1, max(0, round((ms - frm) * .03)))
Y, H, W = 170, 1060, films[0][0].shape[1]
def frame(i, note=''):
    head = np.full((60, W * 2 + 8, 3), DARK, np.uint8)
    for j, s in enumerate(SIDES): head = text(head, s + ('   ' + note if note else ''), (j * (W + 8) + 18, 31))
    return np.vstack([head, np.hstack([films[0][i][Y:Y + H], np.full((H, 8, 3), DARK, np.uint8), films[1][i][Y:Y + H]])])
f0 = frame(0); ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{f0.shape[1]}x{f0.shape[0]}', '-r', '30', '-i', '-', '-vf', 'scale=1180:-2', '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{out}/compare.mp4'], stdin=subprocess.PIPE)
for i in range(n): ff.stdin.write(frame(i).tobytes())
for a, b in plan['slow']:
    for i in range(at(a, plan['from']), at(b, plan['from'])): ff.stdin.write(frame(i, 'quarter speed').tobytes() * 4)
ff.stdin.close(); ff.wait()
rows = [(l, films, ms, x, y, plan['from']) for l, ms, x, y in plan['stills']]
for a, b, frm, st in plan.get('more', []): fs = [read(a), read(b)]; rows += [(l, fs, ms, x, y, frm) for l, ms, x, y in st]
C, L, PER = 330, 170, 2; tall = -(-len(rows) // PER); one = L + C * 2 + 12
im = Image.new('RGB', (one * PER + 10, 50 + (C + 6) * tall), DARK); d = ImageDraw.Draw(im)
for r, (label, fs, ms, x, y, frm) in enumerate(rows):
    X, YY = (r // tall) * one + 10, 50 + (r % tall) * (C + 6); d.text((X, YY + C / 2), label.replace(', ', ',\n').replace(' / ', '\n'), font=font(18), fill=(238, 220, 176), anchor='lm')
    for j in (0, 1):
        d.text((X + L + j * (C + 4) + C / 2, 25), SIDES[j], font=font(20), fill=(238, 220, 176), anchor='mm')
        im.paste(Image.fromarray(fs[j][at(ms, frm, len(fs[j]))][y:y + C, x:x + C, ::-1]), (X + L + j * (C + 4), YY))
im.save(f'{out}/sheet.jpg', quality=90)
