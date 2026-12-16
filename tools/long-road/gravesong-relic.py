"""LONG-ROAD 3 (docs/notes/long-road-3.md): Gravesong's kept-relic art, from its existing legend painting.

art-source/gear/legends/gravesong.png (256 x 256, clear: the scythe the old gear's legend wore) -> src/art/relics/gravesong.webp (128 x 128),
fitted as ART-WIRE-6b fits every kept relic (`tools/art-wire-6b/pack.py`: trimmed to its visible pixels, inside a 4% margin), and
src/art/relics/gravesong-glow.webp (160 x 160): until a painted glow lands (docs/notes/long-road-art-prompts.md, "Gravesong's glow"), one
made from the painting's own shape, spread and softened in the scythe's ghost green, on the same crop and scale 16 px wider each side, so
the page lays it behind the painting as it does every relic's (`.krGlow`). A painted glow at art-source/kept-relics/gravesong-glow.png is
used in its place when it is there.

    python3 tools/long-road/gravesong-relic.py
"""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/art/relics'
SIZE, MARGIN, PAD = 128, 0.04, 16
GREEN = (120, 240, 160)

icon = Image.open(ROOT / 'art-source/gear/legends/gravesong.png').convert('RGBA')
box = icon.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
w, h = box[2] - box[0], box[3] - box[1]
k = round(SIZE * (1 - 2 * MARGIN)) / max(w, h)
sw, sh = max(1, round(w * k)), max(1, round(h * k))
at = ((SIZE - sw) // 2, (SIZE - sh) // 2)

cell = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
cell.alpha_composite(icon.crop(box).resize((sw, sh), Image.LANCZOS), at)
cell.save(OUT / 'gravesong.webp', 'WEBP', quality=85, method=6)

painted = ROOT / 'art-source/kept-relics/gravesong-glow.png'
glow = Image.new('RGBA', (SIZE + 2 * PAD, SIZE + 2 * PAD), (0, 0, 0, 0))
if painted.exists():
    g = Image.open(painted).convert('RGBA')
    gpad = round(PAD / k)
    big = Image.new('RGBA', (g.width + 2 * gpad, g.height + 2 * gpad), (0, 0, 0, 0))
    big.alpha_composite(g, (gpad, gpad))
    crop = big.crop((box[0], box[1], box[2] + 2 * gpad, box[3] + 2 * gpad))
    glow.alpha_composite(crop.resize((sw + 2 * round(gpad * k), sh + 2 * round(gpad * k)), Image.LANCZOS), (at[0] + PAD - round(gpad * k), at[1] + PAD - round(gpad * k)))
else:
    # (the painting's shape, grown and blurred into a halo: brightest close to the scythe, fading over the 16 px beyond it)
    a = Image.new('L', glow.size, 0)
    a.paste(cell.getchannel('A'), (PAD, PAD))
    a = a.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(7)).point(lambda v: min(255, int(v * 1.25)))
    glow = Image.merge('RGBA', (*(Image.new('L', glow.size, c) for c in GREEN), a))
glow.save(OUT / 'gravesong-glow.webp', 'WEBP', quality=80, method=6)
print('gravesong.webp and gravesong-glow.webp', 'painted glow' if painted.exists() else 'glow from the painting')
