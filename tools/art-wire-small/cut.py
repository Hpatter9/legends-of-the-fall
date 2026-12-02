"""ART-WIRE-SMALL (docs/notes/art-wire-small.md): cut the owner's landed art (art-source/) into the game's files.

    python3 tools/art-wire-small/cut.py            cut every piece
    python3 tools/art-wire-small/cut.py hand ship  only the named pieces

Each piece follows its request's prompt file in docs/notes/ (the canvas, the grid and what each cell is). The sources under
art-source/ are never changed.
"""
import json, os, sys
from PIL import Image, ImageEnhance

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = lambda *p: os.path.join(ROOT, 'art-source', *p)
OUT = lambda *p: os.path.join(ROOT, 'src', 'art', *p)


def rgba(path):
    return Image.open(path).convert('RGBA')


def save_webp(im, path, lossless=False, quality=90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', lossless=lossless, quality=quality, method=6, exact=False)


def hand():
    """FS1: the tutorial's pointing hand, 96 x 96, the fingertip at the bottom centre (as painted)."""
    im = rgba(SRC('first-steps', 'coach-hand.png')).resize((96, 96), Image.LANCZOS)
    save_webp(im, OUT('ui', 'coach-hand.webp'), quality=92)


def crown():
    """The Royal crown mark: the same two 64 x 64 frames as the mark it replaces (src/art/fx/marks/crown.png)."""
    im = rgba(SRC('trait-perks', 'crown_mark.png'))
    assert im.size == (128, 64)
    im.save(OUT('fx', 'marks', 'crown.png'), optimize=True)


def ship():
    """The Broadside's ghost ship: frame 1 at rest, frame 2 with every gun port firing, each trimmed to the pair's shared box
    (so the two lie over each other) and brought down to 256 px wide, as the ROUND4-WIRE ship it replaces."""
    im = rgba(SRC('trait-perks', 'ghost_ship.png'))
    frames = [im.crop((0, 0, 512, 512)), im.crop((512, 0, 1024, 512))]
    boxes = [f.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() for f in frames]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for f, name in zip(frames, ['pirate-ghost-ship', 'pirate-ghost-ship-fire']):
        c = f.crop(box)
        w = 256
        c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
        save_webp(c, OUT('ult-show', name + '.webp'), quality=88)


# The sentry turret's cells: the painted 128 x 192 cell cut at its feet (the drawn tripod's feet are on y 169; the soft ground shadow
# under them is left out, the game lays its own), so the feet stand on the frame's bottom edge as every sheet's do.
SENTRY_W, SENTRY_H = 128, 172


def sentry():
    """The Machine's sentry turret (Sentry Network): row 1 of the painting is the unfolding, row 2 a shot. The game's rows:
    deploy (the unfolding), attack (a shot from idle back to idle), idle (the unfolded pose with its steam), hurt (a jolt) and
    dead (folding back into its crate)."""
    im = rgba(SRC('trait-perks', 'sentry_turret.png'))
    cell = lambda r, c: im.crop((c * 128, r * 192, c * 128 + 128, r * 192 + SENTRY_H))

    def flash(f, k):
        lit = ImageEnhance.Brightness(f).enhance(k)
        lit.putalpha(f.getchannel('A'))
        return lit

    def nudge(f, dx):
        out = Image.new('RGBA', f.size, (0, 0, 0, 0))
        out.paste(f, (dx, 0), f)
        return out

    idle = [cell(0, 5), cell(1, 0), cell(1, 5), cell(1, 0)]
    rows = {
        'deploy': [cell(0, c) for c in range(6)],
        'attack': [cell(1, c) for c in range(6)],
        'idle': idle,
        'hurt': [flash(idle[1], 1.8), nudge(idle[1], -3), idle[1]],
        'dead': [cell(0, c) for c in (4, 3, 2, 1, 0)],
    }
    order = ['deploy', 'attack', 'idle', 'hurt', 'dead']
    sheet = Image.new('RGBA', (SENTRY_W * 6, SENTRY_H * len(order)), (0, 0, 0, 0))
    for r, name in enumerate(order):
        for c, f in enumerate(rows[name]):
            sheet.paste(f, (c * SENTRY_W, r * SENTRY_H))
    # (brought down to three quarters: the turret stands about forty pixels tall on a phone, so the full painting only weighs the page)
    sheet = sheet.resize((SENTRY_W * 6 * 3 // 4, SENTRY_H * len(order) * 3 // 4), Image.LANCZOS)
    sheet.save(OUT('units', 'summon_sentry.png'), optimize=True)
    # (its layout in sheets.json: the figure is the unfolded turret, chimneys to feet)
    path = OUT('units', 'sheets.json')
    layout = json.load(open(path))
    layout['summon_sentry'] = {
        'w': SENTRY_W * 3 // 4, 'h': SENTRY_H * 3 // 4, 'perRow': 6, 'rows': order, 'counts': {k: len(rows[k]) for k in order},
        'aliases': {'walk': 'idle'}, 'figure': 98, 'facesRight': True, 'lies': True,
    }
    ends = open(path).read().endswith('\n')
    with open(path, 'w') as f:
        json.dump(layout, f, indent=1, ensure_ascii=False)
        f.write('\n' if ends else '')


def ground_fire():
    """BATTLE-FEEL: the low fire on one tile, eight 128 x 96 frames in a row (the diamond 128 x 64, its bottom point 8 px above the
    frame's bottom). Kept as painted: the game lays it at half size on its 64 x 32 tile."""
    im = rgba(SRC('fx', 'ground-fire-loop.png'))
    assert im.size == (1024, 96)
    save_webp(im, OUT('fx', 'ground-fire.webp'), quality=90)


# Ilyra's guardian: eight 192 x 384 cells, the feet line at y 330. As painted, frames 3 and 4 (wings half and fully open) sit off
# their cell's middle and the cell's edge cut their left wing (a straight edge down it, a scrap of wing left in the next cell); they
# cannot be mended without a second head, so they are left out. Frame 5 is the same pose, whole, so the guardian goes from folded
# wings to spread ones as it brightens. The six kept: a point of light, folded, spread and bright, feathers falling, fading, motes.
ILYRA_CELL = (192, 384)
ILYRA_KEPT = (0, 1, 4, 5, 6, 7)
ILYRA_OUT = 240  # (each frame widened, so the spread wings of frame 5 (190 px) are not cut again)


def ilyra():
    im = rgba(SRC('fx', 'ilyra-guardian.png'))
    cw, ch = ILYRA_CELL
    sheet = Image.new('RGBA', (ILYRA_OUT * len(ILYRA_KEPT), ch), (0, 0, 0, 0))
    for n, k in enumerate(ILYRA_KEPT):
        cell = im.crop((k * cw, 0, k * cw + cw, ch))
        al = cell.getchannel('A').point(lambda v: 255 if v > 40 else 0)
        box = al.getbbox()
        # (centred on the robe's middle, low down where only the robe is drawn; a point of light or the motes as painted)
        shift = 0
        if box and box[3] - box[1] > 60:
            xs = [x for y in range(box[3] - 40, box[3] - 10) for x in range(cw) if al.getpixel((x, y))]
            axis = round((min(xs) + max(xs)) / 2)
            shift = cw // 2 - axis
            # (only the run of drawn columns that holds the figure: a scrap of another frame's wing beside it is left out)
            drawn = [al.crop((x, 0, x + 1, ch)).getbbox() is not None for x in range(cw)]
            lo, hi = axis, axis
            while lo > 0 and drawn[lo - 1]:
                lo -= 1
            while hi < cw - 1 and drawn[hi + 1]:
                hi += 1
            keep = Image.new('RGBA', cell.size, (0, 0, 0, 0))
            keep.paste(cell.crop((lo, 0, hi + 1, ch)), (lo, 0))
            cell = keep
        elif box and k == 0:
            # (the point of light, high up over the middle)
            shift = cw // 2 - (box[0] + box[2]) // 2
        sheet.paste(cell, (n * ILYRA_OUT + (ILYRA_OUT - cw) // 2 + shift, 0), cell)
    # (at half size: the guardian stands about seventy pixels tall over an ally on a phone)
    sheet = sheet.resize((sheet.width // 2, ch // 2), Image.LANCZOS)
    save_webp(sheet, OUT('fx', 'ilyra-guardian.webp'), quality=90)

TEMPERS = ['brute', 'schemer', 'glory', 'coward', 'zealot', 'oathbound', 'trickster', 'veteran']


def tempers():
    """NEMESIS-DEPTH: the eight temperaments, two rows of four 256 x 256 cells in the order of TEMPERS (Old Hand is `veteran`), each
    trimmed to its drawn box, centred on a square and brought to 128 x 128 as the traits' symbols are: src/art/nemesis-temper/."""
    im = rgba(SRC('nemesis-depth', 'temperaments.png'))
    for i, name in enumerate(TEMPERS):
        r, c = divmod(i, 4)
        cell = im.crop((c * 256, r * 256, c * 256 + 256, r * 256 + 256))
        box = cell.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        fig = cell.crop(box)
        side = max(fig.size)
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(fig, ((side - fig.width) // 2, (side - fig.height) // 2))
        os.makedirs(OUT('nemesis-temper'), exist_ok=True)
        sq.resize((128, 128), Image.LANCZOS).save(OUT('nemesis-temper', name + '.png'), optimize=True)


def buttons():
    """HEROES-FILTER: the Sort and Filter medallions, cut as tools/painted-buttons/cut.py cuts its singles (squared about the paint,
    96 x 96, src/art/ui/buttons/<name>.webp); and the War Council's pull tab, plain and lit, trimmed to its paint (the two share one box)
    and kept at twice the 28 x 112 it is shown at: ui/buttons/pack-tab.webp, pack-tab-ready.webp."""
    for name in ('sort', 'filter'):
        im = rgba(SRC('ui', 'buttons', name + '.png'))
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                if px[x, y][3] == 0:
                    px[x, y] = (0, 0, 0, 0)
        x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        side = max(x1 - x0, y1 - y0) + 4
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box = (round(cx - side / 2), round(cy - side / 2), round(cx - side / 2) + side, round(cy - side / 2) + side)
        im.crop(box).resize((96, 96), Image.LANCZOS).save(OUT('ui', 'buttons', name + '.webp'), 'WEBP', quality=86, method=6)
    tabs = {n: rgba(SRC('ui', 'buttons', n + '.png')) for n in ('pack-tab', 'pack-tab-ready')}
    boxes = [t.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() for t in tabs.values()]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for n, t in tabs.items():
        save_webp(t.crop(box).resize((56, 224), Image.LANCZOS), OUT('ui', 'buttons', n + '.webp'), quality=90)


# LAND-IDENTITY sheet 3 (art-source/land-identity/lands.png): 12 x 8 cells of 128 x 128, each piece standing on its cell's bottom edge.
# Rows 1 to 7 are named here in reading order; row 8 (the small creatures' frames) came back as specks along the cells' bottoms, not
# the 32 x 32 frames the prompt asked for, so it is left out (the field's creatures are the life sheet's).
LANDS = [
    'saguaro', 'barrelCactus', 'datePalm', 'datePalmLean', 'ribcage', 'statueHead', 'duneCrest', 'thornTree', 'caravanTent', 'waterJars', 'rockPool', 'vulturePerch',
    'hedgeLR', 'hedgeFB', 'fenceLR', 'fenceFB', 'haystack', 'haystackFork', 'windmill', 'wildflowers', 'cairn', 'windPine', 'mossBoulder', 'sheep',
    'snowDrift', 'frozenTree', 'icicleLedge', 'iceBoulder', 'stalactites', 'toadstoolRing', 'mushroomLog', 'mossLog', 'leafPile', 'maple', 'birch', 'stag',
    'cobwebPillar', 'cobwebCorner', 'skullCandles', 'candelabra', 'sarcophagus', 'headstone', 'celticCross', 'ironFenceLR', 'ironFenceFB', 'crowTree', 'groundMist', 'rat',
    'marbleColumn', 'columnStump', 'columnDrum', 'ivyArch', 'headlessStatue', 'templeBanner', 'altar', 'torii', 'stoneLantern', 'cherryTree', 'lanternString', 'foxStatue',
    'anvil', 'chains', 'furnace', 'steamPipe', 'charredTree', 'lavaVent', 'ashHeap', 'palisadeLR', 'palisadeFB', 'warTentRed', 'warBanner', 'campfire',
    'mangrove', 'mossCypress', 'cattails', 'lilyPads', 'fungusStump', 'greatOak', 'youngOak', 'ferns', 'bramble', 'hollowLog', 'bluebells', 'doe',
]


def lands():
    """Each piece trimmed to its paint and shelf-packed into one atlas (src/art/land-identity/lands.webp), with where it stands: the
    middle of its paint's width at the foot of its paint (the stalactites hang: their foot is their top). Written to
    src/render/landPiecesData.ts for `holdSprites.ts`."""
    im = rgba(SRC('land-identity', 'lands.png'))
    assert im.size == (1536, 1024)
    cells = []
    for i, name in enumerate(LANDS):
        r, c = divmod(i, 12)
        cell = im.crop((c * 128, r * 128, c * 128 + 128, r * 128 + 128))
        box = cell.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        if not box:
            continue
        cells.append((name, cell.crop(box), box))
    width, x, y, shelf, places = 1024, 0, 0, 0, {}
    for name, pic, box in sorted(cells, key=lambda t: -t[1].height):
        if x + pic.width > width:
            x, y, shelf = 0, y + shelf + 1, 0
        places[name] = (x, y)
        x += pic.width + 1
        shelf = max(shelf, pic.height)
    atlas = Image.new('RGBA', (width, y + shelf), (0, 0, 0, 0))
    rows = []
    for name, pic, box in cells:
        px, py = places[name]
        atlas.paste(pic, (px, py))
        foot = (round(pic.width / 2, 1), 0.0 if name == 'stalactites' else float(pic.height - 2))
        rows.append(f"  {name}: {{ r: [{px}, {py}, {pic.width}, {pic.height}], foot: [{foot[0]}, {foot[1]}] }},")
    os.makedirs(OUT('land-identity'), exist_ok=True)
    save_webp(atlas, OUT('land-identity', 'lands.webp'), quality=90)
    ts = os.path.join(ROOT, 'src', 'render', 'landPiecesData.ts')
    with open(ts, 'w') as f:
        f.write('// LAND-IDENTITY sheet 3: the lands\' own set pieces (art-source/land-identity/lands.png), cut by tools/art-wire-small/cut.py lands.\n')
        f.write('// Generated: do not edit by hand. Each piece\'s place in src/art/land-identity/lands.webp and where its foot lies on it.\n')
        f.write('export const LAND_PIECES: Readonly<Record<string, { r: readonly [number, number, number, number]; foot: readonly [number, number] }>> = {\n')
        f.write('\n'.join(rows) + '\n};\n')
    print('lands:', len(rows), 'pieces, atlas', atlas.size)


def golem():
    """LICENCE-REPLACE 1: the stone golem, the same canvas and grid as the sheet it replaces (1056 x 635, 132 x 127 cells)."""
    im = rgba(SRC('licence-replace', 'golem_stone.png'))
    assert im.size == (1056, 635)
    im.save(OUT('units', 'golem_stone.png'), optimize=True)


PIECES = {'hand': hand, 'crown': crown, 'ship': ship, 'sentry': sentry, 'fire': ground_fire, 'ilyra': ilyra, 'tempers': tempers, 'buttons': buttons, 'lands': lands, 'golem': golem}

if __name__ == '__main__':
    names = sys.argv[1:] or list(PIECES)
    for n in names:
        PIECES[n]()
        print('cut', n)
