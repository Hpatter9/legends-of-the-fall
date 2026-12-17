# RAVENS 4 (docs/notes/ravens-art-prompts.md): the owner's RAVENS paintings cut into the files the game loads. Each painting under
# art-source/ravens/ is cut into src/art/ravens/ (served as ravens/<name> by the stage that loads it) at the names stages 2 and 3 load
# with a stand-in on a miss. A painting not there yet is skipped, so it can be run as each lands.
#   python3 tools/ravens/cut.py [--src art-source/ravens] [--out src/art/ravens]
import os, sys
from PIL import Image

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

def load(name, size):
    p = os.path.join(SRC, name)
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

def strip(name, out, n, cell, to):
    im = load(name, (n * cell, cell))
    if im:
        save(im.resize((n * to, to), Image.LANCZOS), out)

def main():
    written = 0
    for name, out, n, cell, to in [('raven-fly.png', 'raven-fly.webp', 8, 256, 128), ('raven-perch.png', 'raven-perch.webp', 4, 256, 128),
                                   ('raven-letter.png', 'raven-letter.webp', 8, 256, 128), ('campfire-far.png', 'campfire-far.webp', 6, 128, 128)]:
        strip(name, out, n, cell, to)
    im = load('seal-press.png', (2304, 384))
    if im:
        save(im.resize((1152, 192), Image.LANCZOS), 'seal-press.webp')
        save(cells(im, 384, 384, 6, 6)[5].resize((256, 256), Image.LANCZOS), 'seal-king.webp')
    im = load('letters.png', (1024, 768))
    if im:
        sealed, opened = cells(im, 512, 768, 2, 2)
        save(sealed.resize((256, 384), Image.LANCZOS), 'letter-sealed.webp')
        save(opened.resize((256, 384), Image.LANCZOS), 'letter-open.webp')
    im = load('tokens.png', (1024, 1024))
    if im:
        for (cls, kinds), tok in zip(CLASSES.items(), cells(im, 256, 256, 13, 4)):
            small = tok.resize((128, 128), Image.LANCZOS)
            for kind in kinds.split():
                save(small, f'tokens/{kind}.webp')
                written += 1
    im = load('silhouettes.png', (1792, 768))
    if im:
        for cls, sil in zip(CLASSES, cells(im, 256, 384, 13, 7)):
            save(sil.resize((128, 192), Image.LANCZOS), f'silhouettes/{cls}.webp')
    im = load('horizon.png', (2048, 640))
    if im:
        save(im.resize((1536, 480), Image.LANCZOS), 'horizon.webp')
    im = load('rookery.png', (1024, 1536))
    if im:
        save(im, 'rookery.webp', opaque=True)
    print('done', f'({written} tokens)' if written else '')

if __name__ == '__main__':
    main()
