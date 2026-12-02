"""ART-WIRE-SMALL (docs/notes/art-wire-small.md): the before and after contact sheet, from the shots in docs/samples/art-wire-small/raw/.

    python3 -I tools/art-wire-small/sheet.py

Each row is one piece: its name, then the crop before (main) and after (this branch) at 393 x 852, side by side, with small 360 and 412
crops of the after beside them where the shot was taken at those sizes. A crop is the shot's own `-crop.png` where the shots tool cut
one, else the box given here (in the screen's points; the shots are at two device pixels). Writes the pairs as JPEGs and contact.jpg.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'docs', 'samples', 'art-wire-small', 'raw')
OUT = os.path.join(ROOT, 'docs', 'samples', 'art-wire-small')

# (title, before file, after file, crop box in points or None for the file as it is, scale of the shot, the after at 360 and 412)
ROWS = [
    ('1. The tutorial\'s pointing hand', 'before-hand-393-crop.png', 'after-hand-393-crop.png', None, ['after-hand-360-crop.png', 'after-hand-412-crop.png']),
    ('2a. The sentry turret (Machine)', 'before-sentry-393-crop.png', 'after-sentry-393-crop.png', None, ['after-sentry-360-crop.png', 'after-sentry-412-crop.png']),
    ('2b. The ghost ship (Broadside)', 'before-ship-393-crop.png', 'after-ship-393-crop.png', None, ['after-ship-360-crop.png', 'after-ship-412-crop.png']),
    ('2c. The Royal crown mark', 'before-crown-393-crop.png', 'after-crown-393-crop.png', None, ['after-crown-360-crop.png', 'after-crown-412-crop.png']),
    ('3. Burning ground (a fire wall)', 'before-fire-393-crop.png', 'after-fire-393-crop.png', None, ['after-fire-360-crop.png', 'after-fire-412-crop.png']),
    ('4. Ilyra\'s guardian (Death Denied)', 'before-ilyra-393.png', 'after-ilyra-393.png', None, ['after-ilyra-360.png', 'after-ilyra-412.png', 'after-ilyra-alone.png']),
    ('5. The nemesis temperaments', 'nemBefore/council-393.png', 'nemAfter/council-393.png', None, ['nemAfter/council-360.png', 'nemAfter/council-412.png']),
    ('6a. Sort and Filter', 'before-roster-393-crop.png', 'after-roster-393-crop.png', None, ['after-roster-360-crop.png', 'after-roster-412-crop.png']),
    ('6b. The War Council\'s pull tab (below the page\'s foot: see the note)', 'before-party-393-crop.png', 'after-party-393-crop.png', None, ['after-party-360-crop.png', 'after-party-412-crop.png']),
    ('7a. The dunes', 'lfBefore-desert', 'lfAfter-desert', None, ['lfAfter-desert-classic-360.png', 'lfAfter-desert-classic-412.png']),
    ('7b. The meadows', 'lfBefore-plains', 'lfAfter-plains', None, ['lfAfter-plains-classic-360.png', 'lfAfter-plains-classic-412.png']),
    ('7c. The shrine', 'lfBefore-shrine', 'lfAfter-shrine', None, ['lfAfter-shrine-classic-360.png', 'lfAfter-shrine-classic-412.png']),
    ('7d. The oasis', 'lfBefore-oasis', 'lfAfter-oasis', None, []),
    ('7e. The autumn wood', 'lfBefore-autumn', 'lfAfter-autumn', None, []),
    ('7f. The graveyard', 'lfBefore-graveyard', 'lfAfter-graveyard', None, []),
    ('7g. The war camp', 'lfBefore-warcamp', 'lfAfter-warcamp', None, []),
    ('7h. The mire', 'lfBefore-swamp', 'lfAfter-swamp', None, []),
    ('8. The stone golem', 'before-golem-393.png', 'after-golem-393.png', None, ['after-golem-360.png', 'after-golem-412.png']),
]
# (crops for whole-screen shots, in points: set by looking at the shots)
LAND = (0, 70, 393, 270)
CROPS = {('4. Ilyra\'s guardian (Death Denied)', 'all'): (40, 200, 393, 560), ('8. The stone golem', 'all'): (250, 225, 393, 320), ('5. The nemesis temperaments', 'all'): (25, 435, 370, 745), **{(t, 'all'): LAND for t in ('7a. The dunes', '7b. The meadows', '7c. The shrine', '7d. The oasis', '7e. The autumn wood', '7f. The graveyard', '7g. The war camp', '7h. The mire')}}
H = 360  # each picture's height on the sheet


def find(name):
    """A file under raw/, or the first `<name>-...png` there (the living-fields tool names its shots by layout)."""
    p = os.path.join(RAW, name)
    if os.path.isfile(p):
        return p
    d, base = os.path.split(p)
    if not os.path.isdir(d):
        return None
    hits = sorted(f for f in os.listdir(d) if f.startswith(base + '-') and f.endswith('.png') and 'x' not in f.split('-')[-1])
    hits = [f for f in hits if not any(s in f for s in ('-360', '-412'))] or hits
    return os.path.join(d, hits[0]) if hits else None


def load(name, title):
    p = find(name)
    if not p:
        return None
    im = Image.open(p).convert('RGB')
    box = None if 'alone' in name else CROPS.get((title, 'all'))
    if box:
        # (a shot is at one or two device pixels; its width in points is 393, 360 or 412, and the box's x is scaled to it)
        dsf = 2 if im.width in (786, 720, 824) else 1
        sx = im.width / dsf / 393
        im = im.crop((round(box[0] * sx * dsf), round(box[1] * dsf), round(box[2] * sx * dsf), round(box[3] * dsf)))
    return im


def fit(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)


def main():
    font = ImageFont.load_default()
    rows = []
    for title, b, a, _, extra in ROWS:
        before, after = load(b, title), load(a, title)
        if not before or not after:
            print('missing', title, b if not before else a)
            continue
        pics = [('before (main)', fit(before, H)), ('after', fit(after, H))]
        for e in extra:
            im = load(e, title)
            if im:
                pics.append(('after ' + ('360' if '360' in e else '412' if '412' in e else '(the guardian on its own, mid-fight)'), fit(im, H * 2 // 3)))
        w = sum(p.width for _, p in pics) + 16 * (len(pics) + 1)
        row = Image.new('RGB', (max(w, 600), H + 44), (24, 26, 24))
        d = ImageDraw.Draw(row)
        d.text((16, 6), title, fill=(242, 220, 159), font=font)
        x = 16
        for name, p in pics:
            row.paste(p, (x, 30))
            d.text((x, 30 + p.height + 1), name, fill=(200, 200, 190), font=font)
            x += p.width + 16
        stem = title.split('.')[0].strip().replace(' ', '')
        row.save(os.path.join(OUT, f'pair-{stem}.jpg'), quality=86)
        rows.append(row)
    width = max(r.width for r in rows)
    sheet = Image.new('RGB', (width, sum(r.height for r in rows)), (24, 26, 24))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height
    # (kept under a few MB: the sheet is for looking over)
    if sheet.width > 2400:
        sheet = sheet.resize((2400, round(sheet.height * 2400 / sheet.width)), Image.LANCZOS)
    sheet.save(os.path.join(OUT, 'contact.jpg'), quality=82)
    print('contact.jpg', sheet.size, len(rows), 'rows')


if __name__ == '__main__':
    main()
