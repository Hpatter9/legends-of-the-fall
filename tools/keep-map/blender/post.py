# KEEP-MAP: the painterly finish laid on every render before it is packed (pack.py) and on the look rounds: a warm grade toward the hero
# portraits' palette, a little more contrast and colour, a soft painterly smoothing (small strokes merge, edges kept), and on a cut-out
# piece a thin dark edge so it reads against the ground on a phone.
from PIL import Image, ImageEnhance, ImageFilter, ImageChops

def grade(rgb):
    r, g, b = rgb.split()
    r = r.point(lambda v: min(255, int(v * 1.06 + 4)))
    g = g.point(lambda v: min(255, int(v * 1.01 + 2)))
    b = b.point(lambda v: int(v * 0.90))
    out = Image.merge('RGB', (r, g, b))
    out = ImageEnhance.Contrast(out).enhance(1.12)
    out = ImageEnhance.Color(out).enhance(1.12)
    return out

def kuwahara(rgb, r=2):
    """CASTLE-DETAIL: a Kuwahara filter, the painter's filter: each pixel takes the mean colour of whichever of its four corner windows is
    the calmest, so flat areas settle into dabs of paint while every edge stays sharp."""
    import numpy as np
    a = np.asarray(rgb, dtype=np.float32)
    lum = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    k = r + 1
    def boxsum(x):
        # (sums over every k x k window, its top left at each pixel; padded so the result has the picture's size plus r)
        p = np.pad(x, ((r, r), (r, r)) + ((0, 0),) * (x.ndim - 2), mode='edge')
        c = np.cumsum(np.cumsum(p, 0), 1)
        c = np.pad(c, ((1, 0), (1, 0)) + ((0, 0),) * (x.ndim - 2))
        return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)
    m, ml, ml2 = boxsum(a), boxsum(lum), boxsum(lum * lum)
    h, w = lum.shape
    best = np.full((h, w), np.inf, dtype=np.float32)
    out = np.zeros_like(a)
    for dy in (0, r):
        for dx in (0, r):
            var = ml2[dy:dy + h, dx:dx + w] - ml[dy:dy + h, dx:dx + w] ** 2
            pick = var < best
            best = np.where(pick, var, best)
            out[pick] = m[dy:dy + h, dx:dx + w][pick]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

def paint(rgb):
    # (CASTLE-DETAIL: the Kuwahara filter lays the picture in dabs, edges kept, half over the render so the texture stays; a light unsharp
    # mask keeps the lines)
    soft = Image.blend(rgb, kuwahara(rgb, 2), 0.55)
    # (the lights, lamps and lit windows kept as rendered: the filter squares off a small bright glow)
    bright = rgb.convert('L').point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
    soft = Image.composite(rgb, soft, bright)
    return soft.filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))

def finish(im, edge=True):
    im = im.convert('RGBA')
    a = im.getchannel('A')
    rgb = paint(grade(im.convert('RGB')))
    out = rgb.convert('RGBA')
    out.putalpha(a)
    if edge:
        # (a dark rim one pixel inside the piece's edge: the outline a painter would give it)
        inner = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MinFilter(3))
        rim = ImageChops.subtract(a.point(lambda v: 255 if v > 200 else 0), inner)
        dark = Image.new('RGBA', im.size, (28, 20, 14, 255))
        dark.putalpha(rim.point(lambda v: int(v * 0.55)))
        out = Image.alpha_composite(out, dark)
    return out

if __name__ == '__main__':
    import sys
    src, dst = sys.argv[1], sys.argv[2]
    finish(Image.open(src), edge='--edge' in sys.argv).convert('RGB').save(dst, quality=90)
