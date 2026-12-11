"""ART-WIRE-7 (docs/notes/art-wire-7b.md): the accepted art cut and packed for the game.

    python3 tools/art-wire-7/cut.py

- art-source/ui/achievement-medals.png (4 x 2 medals, 256 px cells): each medal cut to its own edges and saved as
  src/art/ui/release/achievement-medal-<theme>.webp, 128 px tall (build.mjs copies ui/release and lists it for offline play).
- art-source/castle-gates/gate-buildings.png (three buildings side by side, 512 px cells): each cut to its own edges and saved as
  src/art/castle-remake/<site>.webp (the Sanctum, the Hall of Heroes, the Eidolon Shrine; served as ui/castle/<site>.webp by build.mjs
  and listed for offline play), 480 px on its longest side.
- art-source/first-hour-2/opening-backdrop.png (1024 x 2048) as src/art/first-hour/opening-backdrop.webp, 720 px wide; and
  summon-dais.png (512 x 192) as src/art/first-hour/summon-dais.webp.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'art-source'


def cut(im: Image.Image, box) -> Image.Image:
    cell = im.crop(box)
    edge = cell.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    return cell.crop(edge) if edge else cell


def fit(im: Image.Image, side: int, tall=False) -> Image.Image:
    k = side / (im.height if tall else max(im.size))
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im


MEDALS = ['battle', 'star', 'wave', 'hero', 'unhurt', 'boss', 'daily', 'goat']
sheet = Image.open(SRC / 'ui/achievement-medals.png').convert('RGBA')
out = ROOT / 'src/art/ui/release'
for i, name in enumerate(MEDALS):
    x, y = (i % 4) * 256, (i // 4) * 256
    m = fit(cut(sheet, (x, y, x + 256, y + 256)), 128, tall=True)
    m.save(out / f'achievement-medal-{name}.webp', 'WEBP', quality=86, method=6)
    print('medal', name, m.size)

GATES = ['sanctum', 'heroHall', 'shrine']
sheet = Image.open(SRC / 'castle-gates/gate-buildings.png').convert('RGBA')
out = ROOT / 'src/art/castle-remake'
for i, name in enumerate(GATES):
    b = fit(cut(sheet, (i * 512, 0, i * 512 + 512, 512)), 480)
    b.save(out / f'{name}.webp', 'WEBP', quality=84, method=6)
    print('gate', name, b.size)

out = ROOT / 'src/art/first-hour'
out.mkdir(parents=True, exist_ok=True)
bd = Image.open(SRC / 'first-hour-2/opening-backdrop.png').convert('RGB')
bd = bd.resize((720, round(bd.height * 720 / bd.width)), Image.LANCZOS)
bd.save(out / 'opening-backdrop.webp', 'WEBP', quality=80, method=6)
print('backdrop', bd.size)
dais = Image.open(SRC / 'first-hour-2/summon-dais.png').convert('RGBA')
dais.save(out / 'summon-dais.webp', 'WEBP', quality=84, method=6)
print('dais', dais.size)
