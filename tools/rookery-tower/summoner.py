# ROOKERY-SUMMONER (docs/notes/rookery-summoner.md): the Summoner as a dark figure at the raven tower's window, made from the pose at rest
# of the old three-pose sheet (art-source/rookery-tower/summoner.png): its pixel steps smoothed away, its colours sunk to the room's
# night, the moon's light along its edges and a little of the wall candle's low on its right side.
#   python3 tools/rookery-tower/summoner.py     (writes src/art/rookery-tower/summoner.webp)
import os
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TO = os.path.join(ROOT, 'src/art/rookery-tower/summoner.webp')
# (the figure alone in the first pose's cell, down to where the desk hides it)
BOX = (20, 30, 490, 830)

cell = np.array(Image.open(os.path.join(ROOT, 'art-source/rookery-tower/summoner.png')).convert('RGBA').crop((0, 0, 512, 1024)))
solid = Image.fromarray(np.where(cell[..., 3] > 200, 255, 0).astype('uint8'))
cut = Image.fromarray(cell[..., :3])
flat = Image.new('RGB', cut.size, (10, 14, 12))
flat.paste(cut, mask=solid)
flat = ImageEnhance.Color(flat.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.2))).enhance(0.62)
edge = solid.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.6))

a = np.asarray(edge, dtype=float) / 255
y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
def rim(dx, dy, n):
    """The edge of the figure that faces away from (dx, dy), `n` px deep."""
    return np.clip(a - np.roll(a, (dy * n, dx * n), (0, 1)), 0, 1)
high = np.clip(1.15 - y / 750, 0, 1)
low = np.clip((y - 430) / 260, 0, 1)
moon = np.clip(rim(1, 0, 6) + rim(-1, 0, 4) * 0.7 + rim(0, 1, 6), 0, 1) * high
candle = rim(-1, 0, 9) * low
night = np.asarray(flat, dtype=float) / 255 * np.array([0.11, 0.12, 0.18])
lit = night + moon[..., None] * np.array([0.36, 0.45, 0.76]) + candle[..., None] * np.array([0.62, 0.34, 0.12])
out = Image.fromarray((np.clip(lit, 0, 1) * 255).astype('uint8')).convert('RGBA')
out.putalpha(edge)
out = out.crop(BOX)
out.save(TO, quality=88, method=6)
print(f'summoner.webp {out.width}x{out.height}, {os.path.getsize(TO) // 1024} KB')
