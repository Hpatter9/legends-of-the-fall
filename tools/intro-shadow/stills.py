"""INTRO-SHADOW: a sheet of stills at the times given, for looking at a frame without rendering the film.

    python3 tools/intro-shadow/stills.py 11.5,12,13.2 [cols] [cell width]     # writes tools/intro-shadow/work/stills/sheet.jpg
"""
import os, subprocess, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
times = [float(x) for x in sys.argv[1].split(',')]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 8
cw = int(sys.argv[3]) if len(sys.argv) > 3 else 270
out = subprocess.run(['node', os.path.join(HERE, 'render.mjs'), '--still', sys.argv[1]], capture_output=True, text=True)
print('\n'.join(l for l in (out.stdout + out.stderr).splitlines() if 'GL Driver' not in l))
ch = cw * 16 // 9
rows = -(-len(times) // cols)
sheet = Image.new('RGB', (cols * cw, rows * ch))
for i, t in enumerate(times):
    im = Image.open(os.path.join(HERE, 'work', 'stills', 't%.2f.png' % t)).convert('RGB').resize((cw, ch), Image.LANCZOS)
    sheet.paste(im, ((i % cols) * cw, (i // cols) * ch))
sheet.save(os.path.join(HERE, 'work', 'stills', 'sheet.jpg'), quality=90)
