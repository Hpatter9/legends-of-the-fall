"""ENDING-ROAD-FILMS: the nine armies' emblems, cut from the shields on their war-table pieces (src/art/war-table/army-<id>.webp), for the
banners laid down in the ending. Each is (centre x, centre y, half size) in tenths of a crop that is the piece's left 70% and top 62%."""
from PIL import Image, ImageDraw, ImageFilter

ARMY_ORDER = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']
BOX = {'orcs': (5.5, 4.2, 3.0), 'undead': (4.0, 4.5, 3.0), 'beasts': (3.6, 3.5, 2.8), 'wildwood': (4.2, 4.5, 2.8), 'labyrinth': (3.6, 4.5, 3.2),
       'ogres': (4.6, 3.8, 2.8), 'infernal': (3.6, 5.5, 3.0), 'yokai': (4.6, 4.6, 3.2), 'golems': (4.6, 4.0, 2.8)}


def emblem(root, army, size=512):
    im = Image.open(f'{root}/src/art/war-table/army-{army}.webp').convert('RGBA')
    cw = im.width * 0.7
    u = cw / 10
    cx, cy, r = BOX[army]
    c = im.crop((int((cx - r) * u), int((cy - r) * u), int((cx + r) * u), int((cy + r) * u))).resize((size, size), Image.LANCZOS)
    # (a soft round edge, so the cut is not a hard square on the cloth)
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).ellipse((size * 0.06, size * 0.06, size * 0.94, size * 0.94), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(size * 0.04))
    a = Image.composite(c.getchannel('A'), Image.new('L', c.size, 0), m)
    c.putalpha(a)
    return c
