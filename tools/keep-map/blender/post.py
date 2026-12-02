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

def paint(rgb):
    # (a mode filter merges neighbouring pixels into strokes; a light unsharp mask keeps the edges)
    soft = rgb.filter(ImageFilter.ModeFilter(3))
    soft = Image.blend(rgb, soft, 0.6)
    return soft.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))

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
