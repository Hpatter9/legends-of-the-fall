"""EIDOLON-CALLS: the soldiers of Vaelkhar's three calls (`vaelcall.js`), black paper cut from the armies' own battle sheets, as the warlords' films cut them.
          python3 tools/eidolon-shadow/prep_call.py    # after prep_night.py
"""
import os
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
# (name: sheet, its frame, the row, how many frames, how much larger)
CUT = {'spear': ('skeleton_spearman', 252, 188, 0, 7, 2.6), 'sword': ('skeleton_warrior', 216, 156, 0, 7, 2.6), 'spearfall': ('skeleton_spearman', 252, 188, 4, 4, 2.6), 'swordfall': ('skeleton_warrior', 216, 156, 4, 4, 2.6)}
for name, (sheet, w, h, row, n, k) in CUT.items():
    s = Image.open(os.path.join(ROOT, 'src/art/units/hires', sheet + '.png')).convert('RGBA').getchannel('A'); W, H = round(w * k), round(h * k); out = Image.new('RGBA', (W * n, H), (0, 0, 0, 0))
    for i in range(n):
        a = s.crop((i * w, row * h, (i + 1) * w, (row + 1) * h)).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3.2)).point(lambda v: max(0, min(255, round((v - 112) * 5 + 128)))); p = Image.new('RGBA', (W, H), (0, 0, 0, 0)); p.putalpha(a); out.paste(p, (i * W, 0)); print(name, i, a.getbbox())
    out.save(os.path.join(HERE, 'work', name + '.png'))
