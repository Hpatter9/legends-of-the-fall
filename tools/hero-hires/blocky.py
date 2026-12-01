# HERO-HIRES (docs/notes/hero-hires.md): which awakened pictures are 4x nearest blow-ups of a smaller pixel figure, and that figure's size.
#   python3 tools/hero-hires/blocky.py
import glob
import numpy as np
from PIL import Image

for f in sorted(glob.glob('src/art/heroes/awakened-*.webp')):
    im = Image.open(f).convert('RGBA')
    W, H = im.size
    a = np.asarray(im).astype(int)
    back = np.asarray(im.resize((W // 4, H // 4), Image.NEAREST).resize((W, H), Image.NEAREST)).astype(int)
    err = np.abs(back - a)[..., :3].mean()
    print(f'{f.split("awakened-")[1]:24} {W}x{H}  ', f'4x blow-up of {W // 4}x{H // 4}' if err < 2 else 'full size')
