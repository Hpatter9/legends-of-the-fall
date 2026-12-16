# HERO-ROW (docs/notes/hero-row.md): packs the owner's paintings for the Hero Field's statues (art-source/hero-row/, PR #842) for the game.
#   python3 tools/hero-row/pack.py
# Into src/art/hero-field/ (served as ui/hero-field/<name>.webp; build.mjs copies every picture there and lists it for offline play):
#   statue-plinth.webp  the plinth, whole (384 x 112): the game lays a statue's words and bar in its sunken panel
#   statue-stone.webp   the seamless stone (256 x 256): laid over each hero's first idle frame, its own shading kept under it
#   statue-veiled.webp  the veiled statue every secret hero shares, trimmed to its figure
# The sizes, and the panel's place (as shares of the plinth, measured from the painting: the recess's edges where the light falls off), are
# written to src/heroStatueArtData.ts.
import os
from PIL import Image

SRC = 'art-source/hero-row'
OUT = 'src/art/hero-field'
os.makedirs(OUT, exist_ok=True)

plinth = Image.open(f'{SRC}/plinth.png').convert('RGBA')
plinth.save(f'{OUT}/statue-plinth.webp', 'WEBP', quality=88, method=6)

stone = Image.open(f'{SRC}/stone.png').convert('RGB')
stone.save(f'{OUT}/statue-stone.webp', 'WEBP', quality=86, method=6)

veiled = Image.open(f'{SRC}/veiled.png').convert('RGBA')
box = veiled.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
veiled = veiled.crop(box)
veiled.save(f'{OUT}/statue-veiled.webp', 'WEBP', quality=88, method=6)

# (the panel, px in the painting: x 56 to 327, y 48 to 87 of 384 x 112)
PANEL = [56 / plinth.width, 48 / plinth.height, 327 / plinth.width, 87 / plinth.height]
with open('src/heroStatueArtData.ts', 'w') as f:
    f.write("// HERO-ROW: written by tools/hero-row/pack.py from the owner's paintings (art-source/hero-row/): the statues' plinth (its sunken\n")
    f.write('// panel, where the words and bar are laid, as shares of its size), the stone laid over each statue, and the veiled statue the secret\n')
    f.write('// heroes share (served as ui/hero-field/statue-*.webp).\n')
    f.write('export const STATUE_ART = {\n')
    f.write(f"  plinth: {{ url: 'ui/hero-field/statue-plinth.webp', w: {plinth.width}, h: {plinth.height}, panel: [{', '.join(f'{v:.4f}' for v in PANEL)}] }},\n")
    f.write(f"  stone: {{ url: 'ui/hero-field/statue-stone.webp', w: {stone.width}, h: {stone.height} }},\n")
    f.write(f"  veiled: {{ url: 'ui/hero-field/statue-veiled.webp', w: {veiled.width}, h: {veiled.height} }},\n")
    f.write('} as const;\n')
print('packed', plinth.size, stone.size, veiled.size)
