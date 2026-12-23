"""EIDOLON-SHADOW: the heroes who lie in the nave in Aurelan's third attack and are lifted to their feet: the outlines of their own cut-outs (as `prep.py` cuts).
    python3 tools/eidolon-shadow/prep_lion.py     # after prep_dawn.py
"""
import os
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
for k in ['knight', 'wizard', 'archer', 'samurai']:
    a = Image.open(os.path.join(ROOT, 'src/art/heroes', k + '-portrait.webp')).convert('RGBA').getchannel('A')
    a = a.filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: max(0, min(255, round((v - 128) * 5 + 128))))
    a = a.crop(a.getbbox()); out = Image.new('RGBA', a.size, (0, 0, 0, 0)); out.putalpha(a); out.save(os.path.join(HERE, 'work', 'hero-' + k + '.png')); print(k, a.size)
