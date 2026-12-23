#!/usr/bin/env python3
# SHADOW-SCENES: the five Eidolons' paper for the live shadow play, from the cuts their call films are made of (tools/eidolon-shadow/prep*.py: each
# outlined by hand from its own painting, with the light in it apart). One small picture each: the outline its alpha, the openings white on black.
#   for p in prep prep_dawn prep_night prep_storm; do python3 tools/eidolon-shadow/$p.py; done
#   python3 tools/shadow-scenes/eidolons.py          (writes src/art/shadow/eid-<name>.webp)
import os
import numpy as np
from PIL import Image, ImageFilter
W = 'tools/eidolon-shadow/work/'
OUT = 'src/art/shadow/'
os.makedirs(OUT, exist_ok=True)
H = 640
# name: outline, light, how far the openings are widened (px at full size), and the least light that opens
SETS = {
    'nivra': ('nivra-head', ['nivra-head-light'], 3, 100),
    'vaelkhar': ('dragon', ['dragon-light'], 7, 40),
    'gorm': ('gorm-figure', ['gorm-figure-light', 'gorm-figureeyes-light', 'gorm-figuregrey-light'], 7, 60),
    'aurelan': ('lion-roar', ['lion-roar-light'], 4, 110),
    'voltara': ('voltara', ['voltara-light'], 7, 60),
}
for name, (shape, lights, grow, least) in SETS.items():
    a = Image.open(W + shape + '.png').convert('RGBA').getchannel('A')
    lit = np.zeros(a.size[::-1], np.float32)
    for n in lights:
        q = np.asarray(Image.open(W + n + '.png').convert('RGBA'), np.float32)
        lit = np.maximum(lit, q[..., 3] * (0.55 if 'grey' in n else 1) * np.where(q[..., :3].max(-1) > 90, 1, 0.5))
    m = Image.fromarray(((lit > least) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(grow))
    m = m.point(lambda v: 255 if v > 84 else int(v * 1.2))
    # (a crown of light standing off the head is paper too, or it would not be seen)
    a = Image.fromarray(np.maximum(np.asarray(a), (np.asarray(m.filter(ImageFilter.GaussianBlur(9))) > 24).astype(np.uint8) * 255))
    x0, y0, x1, y1 = a.point(lambda v: 255 if v > 90 else 0).getbbox()
    pad = 24
    box = (x0 - (pad if x0 > 4 else 0), y0 - pad, x1 + (pad if x1 < a.size[0] - 4 else 0), y1)
    im = Image.merge('RGBA', (m, m, m, a)).crop(box)
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    im.save(f'{OUT}eid-{name}.webp', quality=60, method=6, alpha_quality=80)
    print(name, im.size, os.path.getsize(f'{OUT}eid-{name}.webp'))
