"""The four beats of each view, beside its line of intent: ready, wind-up, contact or release, recovery.
  python3 tools/pixel-motion/beats.py out.png group1 [group2 ...]"""
import importlib, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
from clip import load, new, start, called, W, H
from intent import INTENT
if __name__ == '__main__':
    sheets = [s for g in sys.argv[2:] for s in importlib.import_module(g).GROUP]; bases = list(dict.fromkeys(s.removesuffix('_back') for s in sheets)); font = ImageFont.load_default(15); big = ImageFont.load_default(19)
    CW, CH = W - 10, H - 12; o = Image.new('RGBA', (240 + CW * 8, 30 + CH * len(bases)), (104, 118, 100, 255)); d = ImageDraw.Draw(o)
    for j, t in enumerate(('Ready', 'Wind-up', 'Contact / release', 'Recovery') * 2): d.text((240 + j * CW + 8, 5), t, fill='white', font=big)
    for r, b in enumerate(bases):
        y = 30 + r * CH; d.line((0, y, o.width, y), fill=(70, 80, 68)); d.text((8, y + 6), called(b), fill='white', font=big)
        for k, line in enumerate(textwrap.wrap(INTENT[b], 32)): d.text((8, y + 32 + k * 17), line, fill=(232, 236, 226), font=font)
        for v, s in enumerate((b, b + '_back')):
            if s not in sheets: continue
            u = load(s); f = start(u); blow = (u['ms'] - 250) / u['ms']
            for j, im in enumerate((u['idle'], new(u, f * .62), new(u, blow), new(u, 0.8 if u['a'] else 1))): o.alpha_composite(im.crop((5, 12, 5 + CW, H)), (240 + (v * 4 + j) * CW, y))
        d.line((240 + 4 * CW, y, 240 + 4 * CW, y + CH), fill=(70, 80, 68))
    o.convert('RGB').save(sys.argv[1]); print(o.size)
