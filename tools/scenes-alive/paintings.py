"""SCENES-ALIVE: the paintings the painted films show, where each one's source is, what its loop is called and what moves in it
(docs/notes/scenes-alive.md). Shared by gen.py and pack.py; the page finds the loops by the same names (`paintedArt.ts` `loopName`)."""
import os, re

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'src', 'art')


def is_land(key: str) -> bool:
    return key.startswith('land:')


def name_of(key: str) -> str:
    """The loop's file name (no extension), as `paintedArt.ts` `loopName` makes it: `land-forest`, `giver-kWitch`, `king-frost_witch`."""
    return key.replace(':', '-')


def _import_of(ts: str, var: str) -> str:
    m = re.search(r"import\s+" + re.escape(var) + r"\s+from\s+'([^']+)'", ts)
    if not m:
        raise SystemExit(f'no import of {var}')
    return m.group(1)


def source_of(key: str) -> str:
    """The painting a key is drawn from, as `paintedArt.ts` `figArt` / `landArt` find it."""
    kind, _, id_ = key.partition(':')
    if kind == 'land':
        places = {'place:sanctum': ('hall', 'sanctum.png'), 'place:throneHall': ('castle-remake', 'throne-hall.webp'),
                  'place:lastKeep': ('cine', 'key-last-keep.webp'), 'highlands': ('camp', 'overlook.png')}
        return os.path.join(ART, *places[id_]) if id_ in places else os.path.join(ART, 'cine', f'land-{id_}.webp')
    if kind == 'foe':
        return os.path.join(ART, 'cine', f'foe-{id_}.webp')
    if kind == 'king':
        return os.path.join(ART, 'cine', f'ruler-{id_}.webp')
    if kind == 'hero':
        return os.path.join(ART, 'heroes', f'{id_}-portrait.webp')
    if kind == 'awake':
        return os.path.join(ART, 'heroes', f'awakened-{id_}.webp')
    if kind in ('giver', 'duchess'):
        ts = open(os.path.join(ROOT, 'src', 'questArt.ts')).read()
        gid = id_ or 'duchess'
        m = re.search(r'\n\s*' + re.escape(gid) + r':\s*(\w+)', ts)
        if not m:
            raise SystemExit(f'no face for {gid} in questArt.ts')
        return os.path.normpath(os.path.join(ROOT, 'src', _import_of(ts, m.group(1))))
    if kind == 'eidolon':
        found = [f for f in os.listdir(os.path.join(ART, 'eidolons')) if f.startswith(f'{id_}-figure')]
        if not found:
            raise SystemExit(f'no figure for eidolon {id_}')
        return os.path.join(ART, 'eidolons', found[0])
    raise SystemExit(f'unknown key {key}')


# (the flat grounds a figure can stand on; the one whose colour is rarest in the painting is used)
KEYS = {'green': (0, 255, 0), 'magenta': (255, 0, 255), 'blue': (0, 64, 255)}


def keyed_source(img: Image.Image):
    """The figure on the flat key colour furthest from its own hues, and that colour."""
    a = np.asarray(img).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    seen = rgb[al > 128]
    best, score = None, -1.0
    for c in KEYS.values():
        d = np.sqrt(((seen - np.array(c, np.float32)) ** 2).sum(-1))
        s = float(np.percentile(d, 1))
        if s > score:
            best, score = c, s
    ground = Image.new('RGBA', img.size, best + (255,))
    ground.alpha_composite(img)
    return ground.convert('RGB'), best


STILL = 'the camera is locked off and perfectly still, no zoom, no pan; one continuous shot; the painting, its colours and its style unchanged'

# What moves in each land's painting: ambient motion only.
LAND_MOTION = {
    'forest': 'shafts of golden light shimmer through the old oaks, a few leaves drift down, the candle flames and the lantern flicker, '
              'the green banners stir in a gentle breeze, thin mist drifts along the path, the sunset clouds drift slowly',
    'swamp': 'mist drifts slowly over the dark water, gentle ripples spread and the reflections shimmer, the candle flames and lanterns '
             'flicker, green will-o-wisps bob and glow, the hanging moss and the banner sway in a light breeze, the sunset clouds drift',
}
LAND_MOTION.update({
    'highlands': 'low clouds and mist drift slowly through the valley and along the cliffs, the sunset light glows and shimmers on the river, '
                 'the far waterfall falls, the banners on the ledge flap in the wind, the lantern and candle flames flicker, the pines sway '
                 'gently, the purple light round the far floating castle pulses softly',
    'place:lastKeep': 'storm clouds roll slowly across the sky, the keep\'s windows and torches flicker warmly, the banners flap in the wind, '
                      'the brazier flame dances and throws sparks, mist drifts in the valley and round the waterfalls, smoke rises from the '
                      'far burning fields, the lanterns along the road flicker',
})
LAND_DEFAULT = 'mist drifts slowly, flames and lights flicker, leaves and grass sway in a light breeze, the clouds drift slowly'

# What moves in each figure's painting: an idle, never a step or a gesture.
FIG_MOTION = {
    'giver:kWitch': 'the silver-haired frost witch breathes slowly and blinks once, wisps of her curly silver hair stir, frost sparkles and '
                    'glitters on her collar and crown, her snowflake earrings sway and glint, the papers in her book flutter slightly',
    'king:frost_witch': 'the frost witch breathes slowly and blinks once, her silver hair and robes stir in a cold wind, frost sparkles and '
                        'glitters on her, her crown glints',
    'foe:forestBoss3': 'the antlered forest spirit stands still and breathes slowly, his cloak of leaves and moss rustles in the wind, a few '
                       'leaves flutter, the ember on his staff glows and flickers, his eyes glow faintly',
}
FIG_MOTION.update({
    'king:iron_stag': 'the armoured king breathes slowly and steadily, his red fur-trimmed cloak and royal tabard stir in the wind, his grey '
                      'beard and hair stir, his raised hand opens slightly, the gold of his crown and armour glints, he blinks once',
    'duchess': 'the little white goat breathes, flicks her ears, blinks, and her fluffy coat and beard stir in a breeze, the gold bow '
               'at her collar glints',
})
FIG_DEFAULT = 'the figure stands still and breathes slowly, its hair and clothes stir gently in a light breeze, its glows flicker softly'


def prompt_of(key: str, key_colour: str | None = None) -> str:
    kind, _, id_ = key.partition(':')
    if kind == 'land':
        return f'a painted fantasy landscape comes gently alive: {LAND_MOTION.get(id_, LAND_DEFAULT)}; no people, no animals; {STILL}'
    ground = {'#00ff00': 'green', '#ff00ff': 'magenta', '#0040ff': 'blue'}.get(key_colour or '', 'flat')
    return (f'{FIG_MOTION.get(key, FIG_DEFAULT)}; a looping idle, the figure stays in place, it does not walk, turn or gesture; '
            f'the plain flat {ground} background stays perfectly flat and unchanged; {STILL}')
