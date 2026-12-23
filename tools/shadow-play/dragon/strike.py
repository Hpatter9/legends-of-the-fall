"""His head and wings for the landing on the board: drawn by the page (`films/vael-strike`), brought down and laid out four to a row.
  python3 tools/shadow-play/dragon/strike.py"""
import os, subprocess
from PIL import Image
KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(KIT, 'films/vael-strike'); FW, FH, N = 448, 384, 16
subprocess.check_call(['node', os.path.join(KIT, 'render.mjs'), 'films/vael-strike', '--still', ','.join(str(i / 20) for i in range(N))])
sheet = Image.new('RGBA', (FW * 4, FH * 4))
for i in range(N):
    # (brought down with its colour already multiplied by how much of it there is, so no pale fringe comes in round it)
    im = Image.open(os.path.join(D, 'work/stills/t%.2f.png' % (i / 20))).convert('RGBA').convert('RGBa').resize((FW, FH), Image.LANCZOS).convert('RGBA'); sheet.paste(im, (i % 4 * FW, i // 4 * FH))
out = os.path.join(KIT, '../../src/art/eidolons/fx/vaelkhar-rise.webp'); sheet.save(out, quality=88, method=6); print(out, os.path.getsize(out))
