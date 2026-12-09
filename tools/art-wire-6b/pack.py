"""ART-WIRE-6b (docs/notes/art-wire-6b.md): the kept relics' paintings and their glows, and the two Burning Boons, into the game.

art-source/kept-relics/<id>.png and <id>-glow.png (256 x 256, clear) -> src/art/relics/<id>.webp (128 x 128) and <id>-glow.webp (160 x 160).
The painting is fitted the way the run relics are (`tools/relics/import-relic-icons.py`: trimmed to its visible pixels, inside a 4% margin);
its glow takes the very same crop and scale, laid on a canvas 16 px wider each side so the halo beyond the object is kept. The page lays the
glow behind the painting at that offset (`.krGlow` in keptRelics.css), so the two line up exactly.
art-source/relics/bellows.png and fireBucket.png -> src/art/relics/<id>.webp (128 x 128), the run relics' way.

    python3 tools/art-wire-6b/pack.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/art/relics'
SIZE, MARGIN, PAD = 128, 0.04, 16
KEPT = ['astroLens', 'barracksQuilt', 'bloodWhetstone', 'graveBell', 'heraldHorn', 'karnokHourglass', 'kinshipCord', 'lastLantern',
        'lichPhylactery', 'marrowChalice', 'mourningBell', 'runeLoupe', 'scoutLedger', 'scribeInkwell', 'spellCrown', 'squireSignet', 'weakCodex']
BOONS = ['bellows', 'fireBucket']


def fit(im):
    """The crop box, scale and offset that fit a painting into the square (the run relics' rule)."""
    box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    w, h = box[2] - box[0], box[3] - box[1]
    k = round(SIZE * (1 - 2 * MARGIN)) / max(w, h)
    sw, sh = max(1, round(w * k)), max(1, round(h * k))
    return box, k, (sw, sh), ((SIZE - sw) // 2, (SIZE - sh) // 2)


def place(im, box, k, size, at, canvas, pad):
    """Crop `im` by `box` grown by `pad` source pixels a side, scale by `k`, and lay it so the box lands at `at` on the canvas."""
    g = round(pad / k)
    big = Image.new('RGBA', (im.width + 2 * g, im.height + 2 * g), (0, 0, 0, 0))
    big.alpha_composite(im, (g, g))
    crop = big.crop((box[0], box[1], box[2] + 2 * g, box[3] + 2 * g))
    sw, sh = size[0] + 2 * round(g * k), size[1] + 2 * round(g * k)
    crop = crop.resize((sw, sh), Image.LANCZOS)
    cell = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    cell.alpha_composite(crop, (at[0] + pad - round(g * k), at[1] + pad - round(g * k)))
    return cell


total = 0
for rid in KEPT:
    icon = Image.open(ROOT / f'art-source/kept-relics/{rid}.png').convert('RGBA')
    glow = Image.open(ROOT / f'art-source/kept-relics/{rid}-glow.png').convert('RGBA')
    box, k, size, at = fit(icon)
    place(icon, box, k, size, at, SIZE, 0).save(OUT / f'{rid}.webp', 'WEBP', quality=85, method=6)
    place(glow, box, k, size, at, SIZE + 2 * PAD, PAD).save(OUT / f'{rid}-glow.webp', 'WEBP', quality=80, method=6)
    total += (OUT / f'{rid}.webp').stat().st_size + (OUT / f'{rid}-glow.webp').stat().st_size
for rid in BOONS:
    im = Image.open(ROOT / f'art-source/relics/{rid}.png').convert('RGBA')
    box, k, size, at = fit(im)
    place(im, box, k, size, at, SIZE, 0).save(OUT / f'{rid}.webp', 'WEBP', quality=85, method=6)
    total += (OUT / f'{rid}.webp').stat().st_size
print(len(KEPT), 'kept relics with glows,', len(BOONS), 'boons,', total // 1024, 'KB')

# The relic-fx pieces (docs/notes/relic-fx-art-prompts.md):
# - reliquary.png: the Reliquary's painting, at the head of its building card and on the courtyard, where the Armoury's painting stood
#   (`castleArt.ts` `buildingArt`), trimmed and fitted inside 400 px: src/art/castle-remake/reliquary.webp (served as ui/castle/reliquary.webp);
# - relic-altar.png: the Relic Altar at the head of its card in the Summoning Sanctum (`.krAltarArt`), trimmed, 192 px: src/art/fx/relic/relic-altar.webp;
# - frame-unique.png: the Unique frame's painted base, laid under its Blender frame (`relicFrame`), 216 px (its window 135 of 216, the
#   Blender frame's 90 of 144): src/art/fx/relic/frame-unique.webp.
def trimmed(path, most):
    im = Image.open(ROOT / path).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    k = most / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


trimmed('art-source/relic-fx/reliquary.png', 400).save(ROOT / 'src/art/castle-remake/reliquary.webp', 'WEBP', quality=86, method=6)
alt = trimmed('art-source/relic-fx/relic-altar.png', 192)
cell = Image.new('RGBA', (192, 192), (0, 0, 0, 0))
cell.alpha_composite(alt, ((192 - alt.width) // 2, 192 - alt.height))
cell.save(ROOT / 'src/art/fx/relic/relic-altar.webp', 'WEBP', quality=86, method=6)
Image.open(ROOT / 'art-source/relic-fx/frame-unique.png').convert('RGBA').resize((216, 216), Image.LANCZOS).save(
    ROOT / 'src/art/fx/relic/frame-unique.webp', 'WEBP', quality=88, method=6)
print('reliquary, relic altar and the Unique frame\'s base')
