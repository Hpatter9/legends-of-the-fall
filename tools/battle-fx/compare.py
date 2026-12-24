"""BATTLE-FX: the trial's films laid side by side, and its sheet of stills (docs/notes/battle-fx-trial.md).

  python3 tools/battle-fx/compare.py <folder with now.mp4, glass.mp4, painted.mp4, filmed --from 4000> <out folder>

`compare.mp4`: the same nine seconds three times over, now, A and B, first at the fight's own speed and then its busiest moments at a
quarter of it. `sheet.jpg`: each of the six and a fall, caught at the same instant in all three.
"""
import subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1:3]
STYLES = (('now', 'NOW'), ('glass', 'A  STAINED GLASS'), ('painted', 'B  PAINTED'))
def read(p):
    v, f = cv2.VideoCapture(p), []
    while True:
        ok, m = v.read()
        if not ok: return f
        f.append(m)
films = {k: read(f'{src}/{k}.mp4') for k, _ in STYLES}
n = min(map(len, films.values())); at = lambda ms: min(n - 1, max(0, round((ms - 4000) * .03)))
font = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
def text(im, words, xy, size=26, fill=(238, 220, 176)): p = Image.fromarray(im[..., ::-1]); ImageDraw.Draw(p).text(xy, words, font=font(size), fill=fill, anchor='lm'); return np.array(p)[..., ::-1]
# (the board alone: under the bar above it, over the heroes' rows)
X, Y, CW, CH = 0, 190, 786, 1000
def frame(i, note=''):
    head = np.full((64, CW * 3 + 16, 3), (22, 14, 16), np.uint8)
    for j, (_, label) in enumerate(STYLES): head = text(head, label + ('   ' + note if note else ''), (j * (CW + 8) + 18, 33))
    bar = np.full((CH, 8, 3), (22, 14, 16), np.uint8)
    return np.vstack([head, np.hstack([films['now'][i][Y:Y + CH, X:X + CW], bar, films['glass'][i][Y:Y + CH, X:X + CW], bar, films['painted'][i][Y:Y + CH, X:X + CW]])])
first = frame(0); ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{first.shape[1]}x{first.shape[0]}', '-r', '30', '-i', '-', '-vf', 'scale=1680:-2', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{out}/compare.mp4'], stdin=subprocess.PIPE)
for i in range(n): ff.stdin.write(frame(i).tobytes())
for a, b in ((4330, 5200), (6230, 6700), (7130, 8000), (8400, 8900), (9700, 9950)):
    for i in range(at(a), at(b)):
        f = frame(i, 'quarter speed').tobytes()
        for _ in range(4): ff.stdin.write(f)
ff.stdin.close(); ff.wait()
STILLS = (('Sword, critical', 7340, 330, 380), ('Arrow', 9833, 120, 470), ('Fire', 8770, 386, 230), ('Frost', 4530, 330, 440), ('Lightning', 6290, 250, 520), ('Heal', 7390, 50, 560), ('A fall', 6530, 310, 460))
C = 400; W = Image.new('RGB', (C * 3 + 230, 60 + (C + 6) * len(STILLS)), (22, 14, 16)); d = ImageDraw.Draw(W)
for j, (_, label) in enumerate(STYLES): d.text((230 + j * C + C / 2, 30), label, font=font(24), fill=(238, 220, 176), anchor='mm')
for r, (label, ms, x, y) in enumerate(STILLS):
    d.text((16, 60 + r * (C + 6) + C / 2), label.replace(', ', ',\n'), font=font(22), fill=(238, 220, 176), anchor='lm')
    for j, (k, _) in enumerate(STYLES): W.paste(Image.fromarray(films[k][at(ms)][y:y + C, x:x + C - 6, ::-1]), (230 + j * C, 60 + r * (C + 6)))
W.save(f'{out}/sheet.jpg', quality=90)
