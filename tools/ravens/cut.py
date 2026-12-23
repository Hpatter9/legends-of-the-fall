# RAVENS 4 (docs/notes/ravens-art-prompts.md): the owner's RAVENS paintings cut into the files the game loads. Each painting under
# art-source/ravens/ is cut into src/art/ravens/ (served as ravens/<name> by the stage that loads it) at the names stages 2 and 3 load
# with a stand-in on a miss. A painting not there yet is skipped, so it can be run as each lands.
#   python3 tools/ravens/cut.py [--src art-source/ravens] [--out src/art/ravens]
import os, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
SRC = os.path.join(ROOT, arg('--src', 'art-source/ravens'))
OUT = os.path.join(ROOT, arg('--out', 'src/art/ravens'))

# (the classes in the token and silhouette sheets' order, and every hero of each: `classOf` in src/sim/armyWeakness.ts)
CLASSES = {
    'guardian': 'knight peasant yamabushi paladin seraph vael orrun',
    'blade': 'samurai ninjaMonk samuraiCommander barbarian vampireLord',
    'trickster': 'kunoichi kitsune karasu illusionist mirageDancer',
    'marksman': 'archer lightningMage ranger gunslinger falconer',
    'caster': 'wizard wanderer warlock tyrant hemomancer',
    'beast': 'werewolf minotaur satyr gorgon astralSphinx',
    'warden': 'cleric druid shambler mummy banneret',
    'gunner': 'rifleBot siegeBot dhampir bombardier harpooner',
    'assassin': 'mercenary buccaneer reaper arcBlade nightstalker',
    'support': 'wolfBard beastmaster priestess warDrummer corsairSurgeon ilyra',
    'bulwark': 'kraken juggernaut bloodGargoyle geomancer bellWarden',
    'vanguard': 'lancer dreadPirate dragoon demonSwordsman seaReaver',
    'arcanist': 'timeWitch sage plagueDoctor astrologer inquisitor astrax nyxara',
}

def load(name, size, src=None):
    p = os.path.join(src or SRC, name)
    if not os.path.exists(p):
        print(f'{name}: not painted yet, skipped')
        return None
    im = Image.open(p).convert('RGBA')
    if im.size != size:
        print(f'{name}: {im.size[0]}x{im.size[1]}, resized to the asked {size[0]}x{size[1]}')
        im = im.resize(size, Image.LANCZOS)
    return im

def save(im, name, opaque=False):
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    (im.convert('RGB') if opaque else im).save(path, quality=86, method=6)
    return path

def cells(im, w, h, n, cols):
    return [im.crop(((k % cols) * w, (k // cols) * h, (k % cols + 1) * w, (k // cols + 1) * h)) for k in range(n)]

# (ROOKERY-TOWER: one window for every bird in the air, so the take-off, the flight and the flight with a letter are one bird at one
#  size and in one place as the page goes from sheet to sheet: the box, in a 256 px cell, that holds all twenty-two of their frames)
AIR = (32, 30, 224, 222)
# (the open letter's sheet of paper, below its broken seal: from its lower fold to its torn foot, and its two sides)
FOLD_Y, PAPER = 476, (18, 330, 494, 706)

def moonlit(im):
    """A bird with the moon's light thin along its edges, so a black bird reads in the dark room (painted in here, once: laid by the page
    it would be drawn again at every beat of its wings)."""
    a = im.getchannel('A')
    rim = Image.new('RGBA', im.size, (169, 184, 240, 0))
    rim.putalpha(a.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: v * 3 // 4))
    rim.alpha_composite(im)
    return rim

def strip(name, out, n, cell, to, box=None, src=None):
    p = load(name, (n * cell, cell), src)
    if p:
        w = Image.new('RGBA', (n * to, to))
        for k, c in enumerate(cells(p, cell, cell, n, n)):
            c = (c.crop(box) if box else c).resize((to, to), Image.LANCZOS)
            w.paste(moonlit(c) if name.startswith('raven') else c, (k * to, 0))
        save(w, out)

def unwritten(sheet):
    """The open letter with its writing painted out from the paper round it. A stroke is what is darker than the paper about it; it is
    filled with the paper's own colour there (the mean of the unwritten pixels near it, from close to far) and the paper's own grain."""
    a = np.asarray(sheet).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    def blur(x, r):
        im = [Image.fromarray(np.clip(x[..., i], 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r / 1.5)) for i in range(x.shape[-1])]
        return np.stack([np.asarray(i) for i in im], -1).astype(np.float32)
    lum = rgb @ np.array([.3, .59, .11], np.float32)
    paper = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.MedianFilter(25))).astype(np.float32)
    red = rgb[..., 0] > rgb[..., 1] * 1.9
    ink = (paper - lum > 9) & ~red
    inside = np.zeros(ink.shape, bool)
    inside[165:655, 50:468] = True
    ink &= inside
    mask = np.asarray(Image.fromarray((ink * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
    known = (~mask & (al > 200)).astype(np.float32)[..., None]
    fill = np.zeros_like(rgb)
    left = np.ones(known.shape, np.float32)
    for r in (4, 8, 16, 32):
        w = blur(known * 255, r) / 255
        got = np.clip(w * 4, 0, 1) * left
        fill += blur(rgb * known, r) / np.maximum(w, 1e-4) * got
        left -= got
    grain = rgb - blur(rgb, 3)
    fill += np.where(mask[..., None], np.roll(np.where(mask[..., None], 0, grain), (9, 13), (0, 1)), 0)
    soft = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)[..., None] / 255
    soft = np.maximum(soft, mask[..., None])
    out = a.copy()
    out[..., :3] = np.clip(rgb * (1 - soft) + fill * soft, 0, 255)
    return Image.fromarray(out.astype(np.uint8), 'RGBA')

def main():
    TOWER = os.path.join(ROOT, 'art-source/rookery-tower')
    for name, out, n, box, src in [('raven-fly.png', 'raven-fly.webp', 8, AIR, None), ('raven-letter.png', 'raven-letter.webp', 8, AIR, None),
                                   ('raven-lift.png', 'raven-lift.webp', 6, AIR, TOWER), ('raven-perch.png', 'raven-perch.webp', 4, None, None)]:
        strip(name, out, n, 256, 160, box, src)
    strip('campfire-far.png', 'campfire-far.webp', 6, 128, 128)
    im = load('seal-press.png', (2304, 384))
    if im:
        save(im.resize((1152, 192), Image.LANCZOS), 'seal-press.webp')
    im = load('letters.png', (1024, 768))
    if im:
        sealed, opened = cells(im, 512, 768, 2, 2)
        save(sealed.resize((256, 384), Image.LANCZOS), 'letter-sealed.webp')
        clean = unwritten(opened)
        # (the letter folded once, for the desk; and a whole sheet with a torn edge all round, the lower half and its mirror, for the
        #  page's own words to lie on as a nine-part frame)
        fold = clean.crop((PAPER[0], FOLD_Y, PAPER[2], PAPER[3]))
        save(fold.resize((fold.size[0] * 3 // 4, fold.size[1] * 3 // 4), Image.LANCZOS), 'letter-fold.webp')
        w, h = fold.size
        sheet = Image.new('RGBA', (w, h * 2))
        sheet.paste(fold.transpose(Image.FLIP_TOP_BOTTOM), (0, 0))
        sheet.paste(fold, (0, h))
        save(sheet.resize((w * 3 // 4, h * 3 // 2), Image.LANCZOS), 'letter-paper.webp')
        # (the broken seal alone, off the paper)
        s = np.asarray(opened.crop((140, 50, 360, 175))).copy()
        f = s[..., :3].astype(np.float32)
        wax = np.clip((f[..., 0] / np.maximum(f[..., 1], 1) - 1.7) * 3, 0, 1)
        wax = np.asarray(Image.fromarray((wax * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(.7)))
        s[..., 3] = np.minimum(s[..., 3], wax)
        save(Image.fromarray(s, 'RGBA').resize((176, 100), Image.LANCZOS), 'seal-broken.webp')
    # (one a class, in one strip each, in CLASSES' order: `RAVEN_CLASSES` in src/ravenShared.ts)
    im = load('tokens.png', (1024, 1024))
    if im:
        w = Image.new('RGBA', (13 * 128, 128))
        for k, tok in enumerate(cells(im, 256, 256, 13, 4)):
            w.paste(tok.resize((128, 128), Image.LANCZOS), (k * 128, 0))
        save(w, 'tokens.webp')
    im = load('silhouettes.png', (1792, 768))
    if im:
        w = Image.new('RGBA', (13 * 128, 192))
        for k, sil in enumerate(cells(im, 256, 384, 13, 7)):
            w.paste(sil.resize((128, 192), Image.LANCZOS), (k * 128, 0))
        save(w, 'silhouettes.webp')
    im = load('horizon.png', (2048, 640))
    if im:
        save(im.resize((1536, 480), Image.LANCZOS), 'horizon.webp')
    print('done')

if __name__ == '__main__':
    main()
