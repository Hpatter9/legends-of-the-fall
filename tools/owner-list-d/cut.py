"""OWNER-LIST D (docs/notes/owner-list-d.md, the owner: "The party building screen should use the heroes' picture art to show the heroes up
top to be selected"): each hero's face-and-shoulders tile for the War Council's grid, cut from its paintings as the king-faces bust was
(`tools/king-faces/cut.py`): the plain art's half-length portrait (`src/art/heroes/<kind>-portrait.webp`) and the awakened form's
(`src/art/heroes/awakened-<kind>.webp`), at the face HUD-FACES found for each (`HUD_FACES` in `src/heroFaceRules.ts`), framed as its
`bustRect` frames a bust (about twice the face across, the face in the upper part) but as wide as the tile's picture room is (`ASPECT`,
width over height), and kept small: `W` x `H` px, webp.

    python3 tools/owner-list-d/cut.py      writes src/art/party-faces/<kind>.webp and awakened-<kind>.webp, and lists any hero left out
"""
import os
import re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'src/art/heroes')
OUT = os.path.join(ROOT, 'src/art/party-faces')
# (a tile's picture room is about 64 to 85 CSS px across and a little less tall (`.plFace` in partyLine.css, 1.2 to 1.35 wide to tall at
#  the three phones): 136 x 104 keeps it sharp at about two device pixels, a few kilobytes each)
W, H = 136, 104
ASPECT = W / H
QUALITY = 76

rules = open(os.path.join(ROOT, 'src/heroFaceRules.ts')).read()
FACES = {k: ((float(a), float(b), float(c)), (float(d), float(e), float(f))) for k, a, b, c, d, e, f in re.findall(
    r"^\s+(\w+): \{ art: \[([\d.]+), ([\d.]+), ([\d.]+)\], awakened: \[([\d.]+), ([\d.]+), ([\d.]+)\] \}", rules, re.M)}


# Tiles whose face the HUD-FACES box frames badly here (checked on the contact sheet, `sheet.py`): a big creature's or a full scene's box is
# so wide that the bust's crop takes in nearly the whole painting and the face ends up small or at its edge, and a few boxes sit off the
# face. Each is the face's centre (a creature's head) as shares of the painting's width and height, and the crop's width as a share of the
# painting's width, measured on the painting with a grid laid over it. The face stands a little above the crop's middle.
OVERRIDE = {
    'werewolf': (0.80, 0.24, 0.42), 'karasu': (0.79, 0.33, 0.40), 'yamabushi': (0.72, 0.175, 0.38), 'barbarian': (0.57, 0.17, 0.45),
    'juggernaut': (0.50, 0.28, 0.50), 'bellWarden': (0.43, 0.15, 0.38), 'kraken': (0.39, 0.146, 0.45), 'lancer': (0.37, 0.22, 0.38),
    'samuraiCommander': (0.50, 0.19, 0.40), 'rifleBot': (0.44, 0.26, 0.50), 'siegeBot': (0.43, 0.26, 0.45), 'reaper': (0.58, 0.24, 0.45),
    'priestess': (0.47, 0.215, 0.40), 'demonSwordsman': (0.62, 0.17, 0.45),
    # (the mythics' paintings are whole scenes, the figure small in them; Astrax a dragon, Orrun a walking tree: their heads)
    'ilyra': (0.45, 0.17, 0.32), 'awakened-ilyra': (0.50, 0.157, 0.32), 'vael': (0.50, 0.18, 0.32), 'awakened-vael': (0.50, 0.185, 0.32),
    'nyxara': (0.48, 0.155, 0.30), 'awakened-nyxara': (0.51, 0.23, 0.30), 'astrax': (0.66, 0.15, 0.28), 'awakened-astrax': (0.66, 0.19, 0.28),
    'orrun': (0.70, 0.15, 0.32), 'awakened-orrun': (0.68, 0.22, 0.32),
}


def framed(o, w, h):
    """An override's crop: `o` = (face x, face y, crop width) as shares; the face 40% down the crop; kept inside the picture."""
    bw = min(o[2] * w, w, h * ASPECT)
    bh = bw / ASPECT
    x = min(max(0, o[0] * w - bw / 2), w - bw)
    y = min(max(0, o[1] * h - bh * 0.4), h - bh)
    return round(x), round(y), round(x + bw), round(y + bh)


def bust(box, w, h):
    """`bustRect` in `heroFaceRules.ts` at `ASPECT`: a little over twice the face across, its top a little above the face (so the face
    sits in the upper part, the shoulders under it), kept inside the picture."""
    side = box[2] * w
    bw = min(side * 2.2, w, h * ASPECT)
    bh = bw / ASPECT
    x = min(max(0, box[0] * w - bw / 2), w - bw)
    y = min(max(0, box[1] * h - side * 0.75), h - bh)
    return round(x), round(y), round(x + bw), round(y + bh)


os.makedirs(OUT, exist_ok=True)
made, left_out, total = 0, [], 0
for kind, (art, awake) in sorted(FACES.items()):
    for name, src, box in ((kind, f'{kind}-portrait.webp', art), (f'awakened-{kind}', f'awakened-{kind}.webp', awake)):
        path = os.path.join(SRC, src)
        if not os.path.exists(path):
            left_out.append(src)
            continue
        img = Image.open(path).convert('RGBA')
        rect = framed(OVERRIDE[name], img.width, img.height) if name in OVERRIDE else bust(box, img.width, img.height)
        tile = img.crop(rect).resize((W, H), Image.LANCZOS)
        # (on the tiles' own dark green, where a painting is cut out round its figure)
        back = Image.new('RGBA', tile.size, (22, 28, 20, 255))
        back.alpha_composite(tile)
        out = os.path.join(OUT, f'{name}.webp')
        back.convert('RGB').save(out, 'WEBP', quality=QUALITY, method=6)
        made += 1
        total += os.path.getsize(out)
print(f'{made} tiles, {total // 1024} KB in all, {total // max(1, made)} bytes each on average')
print('left out (no painting):', ', '.join(left_out) or 'none')
