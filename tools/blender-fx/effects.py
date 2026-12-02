"""The catalogue: every effect the game plays, as a recipe (which scene, which element, how big, how long).

`w` and `h` are the canvas in tile widths (a tile is 45 of an effect's pixels across), `oy` how far down the canvas
the tile's middle sits, `ms` how long one pass lasts. `layer` says where the game draws it: 'over' the fighters
(thinned where it would hide one) or on the 'ground' under them. `glow` keeps a soft light under the pixels.
"""
from lib import PALETTES

EFFECTS = {}


def fx(id, scene, element, cw, ch, oy, frames=16, ms=1000, loop=False, glow=None, layer='over', seed=1, hold=None, stages=None, ult=False, take=None, skip=0, colours=0, at=None, **opt):
    spec = dict(id=id, element=element, w=cw, h=ch, oy=oy, frames=frames, ms=ms, loop=loop, layer=layer, seed=seed,
                glow=PALETTES[element]['glow'] if glow is None else glow)
    if stages:
        spec['stages'] = stages
    else:
        spec['scene'] = scene
        spec['opt'] = opt
    if hold is not None:
        spec['hold'] = hold
    if skip:
        # (how many of its first rendered frames are left out: a strike opens on the blow itself, its core already swollen, not on the
        # frames in which it is still forming)
        spec['skip'] = skip
    if at and at != 'one':
        # (where the renderer plays it: on each fighter the ability touches, or round the caster; unset, at the middle of what was struck)
        spec['at'] = at
    if colours:
        # (its own count of colours: a great core of fire, ice or light wants more than the shared count, or it bands flat)
        spec['colours'] = colours
    if take:
        # (how many of its rendered frames are kept, evenly spaced: fewer frames, played slower, for a smaller download)
        spec['take'] = take
    if ult:
        # (an ultimate's sheet is cut hard, with no dither, and given a dark edge, so it reads against the darkened field)
        spec['edge'] = True
    EFFECTS[id] = spec
    return spec


def stage(scene, a, b, **opt):
    """One stage of a staged effect: `scene` playing from `a` to `b` of the effect's time."""
    return dict(scene=scene, opt=opt, at=[a, b])


# ---- the library's own preview: one of each scene, so a change to a scene can be looked at on its own ----
LIB = [
    ('burst', 'fire', 3.4, 3.6, 0.72), ('pillar', 'holy', 2.6, 4.2, 0.82), ('spikes', 'ice', 3.0, 3.0, 0.7), ('arc', 'wind', 3.0, 2.6, 0.62),
    ('bolt', 'lightning', 3.4, 4.6, 0.84), ('vortex', 'shadow', 3.0, 3.6, 0.78), ('beam', 'holy', 2.0, 1.8, 0.62), ('nova', 'ice', 3.6, 2.6, 0.6),
    ('rain', 'water', 3.6, 4.0, 0.78), ('crack', 'earth', 4.4, 3.0, 0.58), ('dome', 'holy', 3.4, 2.6, 0.68), ('projectile', 'fire', 2.2, 1.6, 0.5),
    ('trail', 'wind', 2.6, 1.6, 0.6), ('ring', 'arcane', 3.4, 2.0, 0.55), ('swarm', 'forest', 3.0, 3.0, 0.72), ('chains', 'shadow', 2.8, 2.6, 0.7),
    ('meteor', 'fire', 2.6, 3.2, 0.8), ('cloud', 'poison', 3.6, 2.6, 0.62), ('geyser', 'water', 3.0, 3.6, 0.8), ('sigil', 'arcane', 3.2, 2.4, 0.6),
    ('wall', 'fire', 1.8, 2.2, 0.78), ('crystal', 'ice', 2.2, 2.6, 0.76), ('shatter', 'ice', 3.6, 3.0, 0.66), ('gust', 'wind', 3.6, 2.6, 0.62),
    ('vines', 'forest', 3.0, 2.6, 0.7), ('motes', 'holy', 3.2, 3.2, 0.74), ('shout', 'blood', 3.6, 3.2, 0.7), ('spiral', 'wind', 2.0, 2.8, 0.8),
    ('implode', 'shadow', 3.6, 2.6, 0.62), ('bite', 'poison', 2.2, 2.6, 0.7), ('eye', 'arcane', 2.6, 2.8, 0.74), ('ribs', 'bone', 1.8, 2.0, 0.76),
    ('flames', 'fire', 1.4, 1.6, 0.76), ('ground', 'ice', 1.3, 1.0, 0.58), ('sparks', 'fire', 1.8, 1.8, 0.62), ('cross', 'blood', 2.2, 2.4, 0.66),
    ('smoke', 'earth', 2.0, 2.4, 0.76), ('portal', 'arcane', 2.2, 2.8, 0.72), ('claws', 'earth', 2.4, 2.6, 0.66), ('veil', 'wind', 2.0, 2.6, 0.8),
    ('halo', 'holy', 2.6, 3.8, 0.82), ('shockwave', 'lightning', 3.8, 2.4, 0.58), ('souls', 'shadow', 3.0, 3.4, 0.78), ('hearts', 'arcane', 2.2, 2.8, 0.78),
    ('shaft', 'holy', 3.0, 4.0, 0.84), ('slab', 'earth', 2.2, 2.2, 0.72), ('flare', 'fire', 2.0, 2.8, 0.8),
]
LOOPS = ('projectile', 'meteor', 'cloud', 'wall', 'flames', 'ground')
for name, el, w, h, oy in LIB:
    fx(f'lib-{name}', name, el, w, h, oy, loop=name in LOOPS, frames=12 if name in LOOPS else 16)
fx('lib-strike', 'strike', 'holy', 3.0, 4.4, 0.84)
fx('lib-comet', 'comet', 'holy', 2.4, 2.8, 0.8, loop=True, frames=12)
fx('lib-palisade', 'palisade', 'ice', 1.8, 2.2, 0.78, loop=True, frames=12)
fx('lib-siphon', 'siphon', 'blood', 2.2, 3.0, 0.8)
fx('lib-tile', 'tile', 'fire', 1.6, 1.8, 0.7, loop=True, frames=12)


def box(reach, tall, pad=0.35):
    """A canvas for a scene reaching `reach` on the ground and `tall` high (in tiles' sides): its width and height in
    tile widths, and how far down it the tile's middle sits."""
    w = 1.414 * reach + pad
    up = max(0.354 * reach, 0.612 * tall) + pad / 2
    down = 0.354 * reach + pad / 2
    return dict(cw=round(w, 2), ch=round(up + down, 2), oy=round(up / (up + down), 3))


def spell(id, part, scene, element, reach, tall, pad=0.35, **kw):
    """A king's spell's part: `cast` where it lands, `hit` on each fighter it touches, `fly` and `land` for what
    falls from the sky, `stand` for what stays."""
    return fx(f'spell-{id}-{part}', scene, element, **box(reach, tall, pad), **kw)


# ---- the king's spells (docs/notes/blender-fx.md has the table): each its own scene, element and size ----
ONCE = dict(frames=14, ms=980)
HIT = dict(frames=12, ms=780)
LOOP = dict(frames=10, ms=900, loop=True)

spell('heal', 'cast', 'motes', 'forest', 1.9, 2.3, glow=True, r=1.45, h=2.0, **ONCE)
spell('heal', 'hit', 'pillar', 'forest', 0.9, 2.0, glow=True, r=0.42, h=1.7, sparks=10, **HIT)
spell('meteor', 'fly', 'meteor', 'fire', 2.4, 3.2, **LOOP)
spell('meteor', 'land', 'burst', 'fire', 3.4, 3.6, r=1.55, h=1.5, embers=26, frames=16, ms=1040)
spell('haste', 'cast', 'ring', 'wind', 1.7, 0.4, r=1.5, n=3, thick=0.06, layer='ground', **HIT)
spell('haste', 'hit', 'spiral', 'wind', 1.2, 2.4, r=0.55, h=1.9, **HIT)
spell('shield', 'cast', 'dome', 'holy', 1.75, 1.8, r=1.5, **ONCE)
spell('shield', 'hit', 'dome', 'holy', 0.8, 0.9, r=0.62, bands=3, seed=4, **HIT)
spell('smite', 'cast', 'ring', 'holy', 1.2, 0.3, r=1.0, n=2, layer='ground', **HIT)
spell('smite', 'hit', 'strike', 'holy', 2.0, 6.6, h=3.4, r=1.0, **ONCE)
spell('chain', 'cast', 'sparks', 'lightning', 1.6, 1.6, r=0.9, n=10, **HIT)
spell('chain', 'hit', 'bolt', 'lightning', 1.9, 3.4, h=2.8, r=0.9, forks=3, sparks=12, **HIT)
spell('poison', 'cast', 'smoke', 'poison', 2.2, 2.2, r=1.2, h=1.4, puffs=7, **HIT)
spell('poison', 'stand', 'cloud', 'poison', 1.0, 1.4, pad=0.6, r=0.6, h=0.5, puffs=5, bubbles=5, **LOOP)
spell('frost', 'cast', 'nova', 'ice', 2.0, 1.4, r=1.5, **ONCE)
spell('frost', 'hit', 'spikes', 'ice', 0.8, 1.2, r=0.4, h=1.0, n=4, **HIT)
# (its rings lie on the ground under the whole party: hoops with a faint glow inside, not the Ring's solid middle)
spell('rally', 'cast', 'hoops', 'fire', 2.3, 0.5, r=2.0, n=3, thick=0.08, layer='ground', **HIT)
spell('rally', 'hit', 'flare', 'fire', 1.0, 2.2, r=0.36, h=1.25, tongues=4, **ONCE)
spell('quake', 'cast', 'crack', 'earth', 3.0, 1.2, r=2.6, arms=7, rubble=18, frames=16, ms=1200, layer='ground')
spell('quake', 'hit', 'spikes', 'earth', 0.9, 1.1, r=0.45, h=0.9, n=5, verts=4, frost=False, seed=3, **HIT)
spell('resurrect', 'cast', 'sigil', 'holy', 1.6, 1.4, r=1.4, points=8, skip=3, layer='ground', **ONCE)
spell('resurrect', 'hit', 'halo', 'holy', 1.5, 3.2, r=0.6, h=2.6, frames=16, ms=1200)
spell('cleanse', 'cast', 'rain', 'water', 1.9, 3.6, r=1.4, h=3.2, n=18, **ONCE)
spell('cleanse', 'hit', 'flare', 'water', 1.2, 2.6, r=0.45, h=1.5, tongues=5, seed=13, **HIT)
spell('blink', 'cast', 'portal', 'arcane', 1.5, 2.6, r=0.78, **ONCE)
spell('hex', 'cast', 'implode', 'shadow', 2.2, 2.0, r=1.6, **ONCE)
spell('hex', 'hit', 'chains', 'shadow', 0.9, 1.4, r=0.6, n=3, links=7, h=1.0, **HIT)
spell('lance', 'cast', 'beam', 'holy', 1.0, 1.4, pad=0.5, length=1.0, r=0.18, rings=1, **HIT)
spell('lance', 'hit', 'sparks', 'holy', 1.1, 1.4, r=0.7, **HIT)
spell('renewal', 'cast', None, 'forest', 1.7, 2.2, glow=True, stages=[stage('sigil', 0, 1, r=1.4, points=5, skip=2), stage('swarm', 0.08, 1, r=1.3, h=1.9, n=26)], **ONCE)
spell('renewal', 'hit', 'motes', 'forest', 0.8, 1.6, glow=True, r=0.5, h=1.3, n=10, crosses=3, seed=6, **HIT)
spell('deepfreeze', 'cast', 'ring', 'ice', 1.6, 0.4, r=1.4, n=2, layer='ground', **HIT)
spell('deepfreeze', 'hit', 'crystal', 'ice', 1.5, 2.2, r=0.52, h=1.75, frames=16, ms=1280)
spell('warcry', 'cast', 'shout', 'blood', 2.1, 3.0, r=1.7, h=1.5, **ONCE)
spell('warcry', 'hit', 'ring', 'blood', 0.9, 2.2, r=0.55, n=3, lift=1.5, thick=0.06, **HIT)
spell('bulwark', 'hit', 'slab', 'earth', 1.4, 1.4, r=0.5, h=0.7, **ONCE)
spell('wolves', 'cast', 'claws', 'forest', 1.6, 2.4, r=1.1, z=0.9, **HIT)
spell('wolves', 'hit', 'smoke', 'earth', 1.2, 1.9, r=0.6, h=1.0, seed=2, **HIT)
spell('starfall', 'fly', 'comet', 'holy', 2.0, 2.9, **LOOP)
spell('starfall', 'land', 'burst', 'holy', 2.6, 2.6, r=1.1, h=0.9, balls=4, embers=18, seed=5, **ONCE)
spell('firewall', 'stand', 'wall', 'fire', 1.0, 2.1, pad=0.5, **LOOP)
spell('icewall', 'stand', 'palisade', 'ice', 1.0, 2.2, pad=0.5, **LOOP)
spell('shatter', 'cast', 'shatter', 'ice', 2.1, 2.6, r=1.5, **ONCE)
spell('shatter', 'hit', 'cross', 'ice', 1.2, 1.9, r=0.7, **HIT)
spell('gale', 'cast', 'gust', 'wind', 2.6, 2.6, pad=0.8, r=1.5, turn=1.5708, **ONCE)
spell('thunderclap', 'hit', 'shockwave', 'lightning', 1.5, 0.8, r=1.1, forks=6, **HIT)
spell('snare', 'cast', 'vines', 'forest', 1.7, 2.2, r=1.3, h=1.5, n=7, **ONCE)
spell('snare', 'hit', 'vines', 'forest', 0.7, 1.4, r=0.5, h=0.9, n=4, seed=9, **HIT)
spell('charm', 'cast', 'ring', 'arcane', 1.4, 0.4, r=1.2, n=2, layer='ground', **HIT)
spell('charm', 'hit', 'hearts', 'arcane', 1.2, 3.0, r=0.7, h=1.8, **ONCE)
spell('foresight', 'cast', 'eye', 'water', 1.9, 3.2, glow=True, r=1.0, z=1.7, **ONCE)
spell('sunbeam', 'cast', 'shaft', 'holy', 2.4, 3.6, pad=0.8, r=0.34, h=2.2, slant=0.4, **HIT)
spell('sunbeam', 'hit', 'sparks', 'fire', 1.1, 1.4, r=0.7, seed=8, **HIT)
spell('venom', 'hit', 'bite', 'poison', 1.4, 2.8, r=0.8, z=0.95, **ONCE)
spell('mirage', 'hit', 'veil', 'wind', 1.2, 2.4, r=0.62, h=1.7, **ONCE)
spell('drain', 'hit', 'siphon', 'blood', 1.3, 3.2, r=0.6, h=1.9, **ONCE)
spell('bonewall', 'stand', 'ribs', 'bone', 1.0, 1.9, pad=0.5, **LOOP)
spell('raisedead', 'cast', 'souls', 'shadow', 1.9, 3.4, r=1.2, h=2.2, **ONCE)
spell('raisedead', 'hit', 'pillar', 'shadow', 0.9, 2.2, r=0.42, h=1.8, sparks=8, seed=12, **HIT)

# ---- KING-FIRST (docs/notes/king-first-art.md): the 45 new spells of the eight schools, each a cast and a hit of its own scene, element and
# size (none a colour swap of another spell's: a scene repeated is in another element, with other options) ----
spell('shieldBash', 'cast', 'shockwave', 'earth', 1.4, 0.7, r=1.0, forks=4, **HIT)
spell('shieldBash', 'hit', 'slab', 'bone', 0.9, 1.0, r=0.42, h=0.55, seed=21, **HIT)
spell('spearThrow', 'cast', 'projectile', 'earth', 2.2, 1.2, **HIT)
spell('spearThrow', 'hit', 'spikes', 'bone', 0.8, 1.2, r=0.4, h=1.0, n=3, verts=3, frost=False, seed=22, **HIT)
spell('pikeWall', 'cast', 'palisade', 'earth', 1.0, 2.0, pad=0.5, **ONCE)
spell('pikeWall', 'hit', 'claws', 'bone', 1.1, 1.8, r=0.7, z=0.8, seed=23, **HIT)
spell('ironSkin', 'cast', 'halo', 'earth', 1.4, 2.8, r=0.55, h=2.2, **ONCE)
spell('ironSkin', 'hit', 'dome', 'earth', 0.8, 0.9, r=0.6, bands=4, seed=24, **HIT)
spell('unbroken', 'cast', 'sigil', 'earth', 2.0, 1.4, r=1.8, points=6, skip=1, layer='ground', **ONCE)
spell('unbroken', 'hit', 'cross', 'holy', 1.2, 1.9, r=0.6, seed=25, **HIT)
spell('ember', 'cast', 'trail', 'fire', 2.2, 1.0, length=1.8, w=0.3, **HIT)
spell('ember', 'hit', 'flames', 'fire', 0.9, 1.6, r=0.45, h=1.1, seed=26, **HIT)
spell('hearthfire', 'cast', 'motes', 'fire', 1.9, 2.3, r=1.4, h=1.9, n=18, seed=27, **ONCE)
spell('hearthfire', 'hit', 'halo', 'fire', 1.1, 2.4, r=0.5, h=1.9, seed=28, **HIT)
spell('cinders', 'cast', 'rain', 'fire', 2.3, 4.2, r=1.4, h=3.0, n=14, seed=29, **ONCE)
spell('cinders', 'hit', 'sparks', 'fire', 1.0, 1.3, r=0.6, n=8, seed=30, **HIT)
spell('flameLeap', 'cast', 'portal', 'fire', 1.5, 2.6, r=0.75, seed=31, **ONCE)
spell('flameLeap', 'hit', 'shockwave', 'fire', 1.4, 0.8, r=1.0, forks=5, seed=32, **HIT)
spell('phoenix', 'cast', 'souls', 'fire', 1.9, 3.4, r=1.1, h=2.4, seed=33, **ONCE)
spell('phoenix', 'hit', 'pillar', 'fire', 0.9, 2.4, r=0.44, h=2.0, sparks=10, seed=34, **HIT)
spell('inferno', 'cast', 'crack', 'fire', 2.6, 1.2, r=1.6, arms=6, rubble=10, layer='ground', seed=35, **ONCE)
spell('inferno', 'hit', 'geyser', 'fire', 1.5, 3.4, r=0.5, h=2.0, seed=36, **HIT)
spell('heatHaze', 'cast', 'veil', 'fire', 1.6, 2.4, r=0.9, h=1.8, seed=37, **ONCE)
spell('heatHaze', 'hit', 'spiral', 'fire', 1.1, 2.2, r=0.5, h=1.7, seed=38, **HIT)
spell('sunspark', 'cast', 'sparks', 'holy', 1.4, 1.5, r=0.8, n=9, seed=39, **HIT)
spell('sunspark', 'hit', 'motes', 'holy', 0.8, 1.6, r=0.45, h=1.2, n=8, seed=40, **HIT)
spell('viperStrike', 'cast', 'trail', 'poison', 2.2, 1.0, length=1.8, w=0.22, seed=41, **HIT)
spell('viperStrike', 'hit', 'bite', 'holy', 1.2, 2.4, r=0.7, z=0.9, seed=42, **HIT)
spell('radiance', 'cast', 'nova', 'holy', 2.2, 1.6, r=1.7, seed=43, **ONCE)
spell('radiance', 'hit', 'flare', 'holy', 1.0, 2.2, r=0.4, h=1.3, tongues=6, seed=44, **HIT)
spell('dawn', 'cast', 'shaft', 'holy', 2.2, 3.8, pad=0.8, r=0.7, h=2.6, slant=0.0, seed=45, **ONCE)
spell('dawn', 'hit', 'souls', 'holy', 1.3, 3.0, r=0.6, h=2.2, seed=46, **HIT)
spell('iceShard', 'cast', 'projectile', 'ice', 2.2, 1.2, seed=47, **HIT)
spell('iceShard', 'hit', 'shatter', 'ice', 1.2, 1.6, r=0.6, seed=48, **HIT)
spell('frostArmour', 'cast', 'dome', 'ice', 1.75, 1.8, r=1.5, bands=2, seed=49, **ONCE)
spell('frostArmour', 'hit', 'crystal', 'ice', 1.0, 1.6, r=0.4, h=1.2, seed=50, **HIT)
spell('hail', 'cast', 'rain', 'ice', 2.3, 4.2, r=1.4, h=3.0, n=16, seed=51, **ONCE)
spell('hail', 'hit', 'sparks', 'ice', 1.0, 1.3, r=0.6, n=7, seed=52, **HIT)
spell('mendingFrost', 'cast', 'motes', 'ice', 1.9, 2.3, r=1.4, h=1.9, n=16, seed=53, **ONCE)
spell('mendingFrost', 'hit', 'halo', 'ice', 1.1, 2.4, r=0.5, h=1.9, seed=54, **HIT)
spell('glacier', 'cast', 'slab', 'ice', 2.2, 1.0, r=1.0, h=0.4, seed=55, **ONCE)
spell('glacier', 'hit', 'ring', 'ice', 0.9, 1.6, r=0.5, n=2, lift=1.0, thick=0.05, seed=56, **HIT)
spell('absoluteZero', 'cast', 'vortex', 'ice', 2.4, 2.6, r=1.6, h=2.0, seed=57, **ONCE)
spell('absoluteZero', 'hit', 'cloud', 'ice', 1.0, 1.4, pad=0.5, r=0.6, h=0.5, puffs=4, seed=58, **HIT)
spell('spark', 'cast', 'arc', 'lightning', 2.4, 2.4, r=0.9, z=0.7, sparks=10, seed=59, **HIT)
spell('spark', 'hit', 'cross', 'lightning', 1.0, 1.6, r=0.5, seed=60, **HIT)
spell('squall', 'cast', 'rain', 'water', 1.9, 3.4, r=1.4, h=3.0, n=22, seed=61, **ONCE)
spell('squall', 'hit', 'spiral', 'water', 1.1, 2.2, r=0.5, h=1.7, seed=62, **HIT)
spell('staticShock', 'cast', 'nova', 'lightning', 1.9, 1.3, r=1.3, seed=63, **HIT)
spell('staticShock', 'hit', 'chains', 'lightning', 0.9, 1.4, r=0.55, n=2, links=6, h=1.0, seed=64, **HIT)
spell('seaSpray', 'cast', 'geyser', 'water', 1.9, 3.6, r=0.7, h=2.2, seed=65, **ONCE)
spell('seaSpray', 'hit', 'dome', 'water', 0.8, 0.9, r=0.6, bands=3, seed=66, **HIT)
spell('ballLightning', 'cast', 'comet', 'lightning', 2.0, 2.0, seed=67, **LOOP)
spell('ballLightning', 'hit', 'burst', 'lightning', 1.6, 1.6, r=0.7, h=0.7, embers=10, seed=68, **HIT)
spell('eyeOfStorm', 'cast', 'eye', 'lightning', 1.9, 3.2, r=1.0, z=1.7, seed=69, **ONCE)
spell('eyeOfStorm', 'hit', 'strike', 'lightning', 1.6, 5.6, h=3.0, r=0.8, seed=70, **HIT)
spell('thornDart', 'cast', 'projectile', 'forest', 2.2, 1.2, seed=71, **HIT)
spell('thornDart', 'hit', 'vines', 'poison', 0.7, 1.4, r=0.45, h=0.9, n=3, seed=72, **HIT)
spell('rosewater', 'cast', 'geyser', 'arcane', 1.9, 3.6, r=0.7, h=2.0, seed=73, **ONCE)
spell('rosewater', 'hit', 'hearts', 'forest', 1.0, 2.4, r=0.5, h=1.4, seed=74, **HIT)
spell('briarLash', 'cast', 'trail', 'forest', 2.4, 1.0, length=2.0, w=0.4, seed=75, **HIT)
spell('briarLash', 'hit', 'claws', 'forest', 1.1, 1.8, r=0.7, z=0.8, seed=76, **HIT)
spell('thornMantle', 'cast', 'vines', 'arcane', 1.7, 2.2, r=1.3, h=1.4, n=6, seed=77, **ONCE)
spell('thornMantle', 'hit', 'dome', 'forest', 0.8, 0.9, r=0.6, bands=2, seed=78, **HIT)
spell('wilt', 'cast', 'implode', 'poison', 2.2, 2.0, r=1.6, seed=79, **ONCE)
spell('wilt', 'hit', 'smoke', 'poison', 1.1, 1.8, r=0.55, h=1.0, seed=80, **HIT)
spell('gardensDue', 'cast', 'sigil', 'poison', 2.0, 1.4, r=1.8, points=7, skip=2, layer='ground', seed=81, **ONCE)
spell('gardensDue', 'hit', 'geyser', 'poison', 1.5, 3.4, r=0.5, h=2.0, seed=82, **HIT)
spell('moonbeam', 'cast', 'shaft', 'arcane', 1.6, 3.4, pad=0.6, r=0.3, h=2.2, slant=0.2, seed=83, **HIT)
spell('moonbeam', 'hit', 'ring', 'arcane', 0.9, 1.6, r=0.5, n=2, lift=1.2, thick=0.05, seed=84, **HIT)
spell('fallingStar', 'fly', 'comet', 'arcane', 2.0, 2.9, seed=85, **LOOP)
spell('fallingStar', 'land', 'burst', 'arcane', 2.4, 2.4, r=0.9, h=0.8, balls=3, embers=14, seed=86, **ONCE)
spell('fallingStar', 'cast', 'ring', 'arcane', 1.4, 0.4, r=1.2, n=3, layer='ground', seed=87, **HIT)
spell('gravityWell', 'cast', 'vortex', 'arcane', 2.4, 2.2, r=1.7, h=1.6, seed=88, **ONCE)
spell('gravityWell', 'hit', 'implode', 'arcane', 1.2, 1.4, r=0.6, seed=89, **HIT)
spell('comet', 'cast', 'meteor', 'arcane', 2.4, 3.2, seed=90, **ONCE)
spell('comet', 'hit', 'burst', 'holy', 1.8, 1.8, r=0.8, h=0.8, embers=12, seed=91, **HIT)
spell('timeSlip', 'cast', 'portal', 'arcane', 1.5, 2.6, r=0.9, seed=92, **ONCE)
spell('timeSlip', 'hit', 'spiral', 'arcane', 1.1, 2.2, r=0.5, h=1.7, seed=93, **HIT)
spell('eclipse', 'cast', 'eye', 'shadow', 1.9, 3.2, r=1.1, z=1.7, seed=94, **ONCE)
spell('eclipse', 'hit', 'veil', 'shadow', 1.1, 2.2, r=0.55, h=1.5, seed=95, **HIT)
spell('graveBolt', 'cast', 'projectile', 'shadow', 2.2, 1.2, seed=96, **HIT)
spell('graveBolt', 'hit', 'souls', 'shadow', 1.0, 2.2, r=0.45, h=1.6, seed=97, **HIT)
spell('boneSpear', 'cast', 'beam', 'bone', 1.0, 1.4, pad=0.5, length=1.0, r=0.16, rings=2, seed=98, **HIT)
spell('boneSpear', 'hit', 'ribs', 'bone', 1.0, 1.6, pad=0.4, seed=99, **HIT)
spell('deathMark', 'cast', 'sigil', 'shadow', 1.6, 1.4, r=1.3, points=5, skip=2, layer='ground', seed=100, **HIT)
spell('deathMark', 'hit', 'chains', 'blood', 0.9, 1.4, r=0.6, n=4, links=6, h=1.0, seed=101, **HIT)
spell('corpseBurst', 'cast', 'burst', 'bone', 2.4, 2.4, r=1.0, h=0.9, embers=16, seed=102, **ONCE)
spell('corpseBurst', 'hit', 'shatter', 'blood', 1.2, 1.6, r=0.6, seed=103, **HIT)
spell('armyOfDead', 'cast', 'crack', 'shadow', 2.6, 1.2, r=1.8, arms=8, rubble=14, layer='ground', seed=104, **ONCE)
spell('armyOfDead', 'hit', 'pillar', 'bone', 0.9, 2.2, r=0.42, h=1.8, sparks=8, seed=105, **HIT)

# ---- the ground loops (docs/notes/fx-alive.md): one tile of ground taken by an element, laid on every tile of a
# marked patch (an area's warning, a spell's tiles, an aura), each tile a few frames on from its neighbours. Keyed by
# the game's own element names. ----
GROUND = dict(fire=('fire', 'flames'), ice=('ice', 'crystals'), lightning=('lightning', 'sparks'), light=('holy', 'motes'), dark=('shadow', 'wisps'),
              forest=('forest', 'sprouts'), poison=('poison', 'bubbles'), earth=('earth', 'stones'), wind=('wind', 'swirls'), blood=('blood', 'drops'))
for i, (el, (pal, things)) in enumerate(GROUND.items()):
    fx(f'ground-{el}', 'tile', pal, 1.3, 1.5, 0.74, frames=10, ms=950, loop=True, seed=20 + i, things=things, n=9, lift=1.0, fill=0.78)
# Burning ground (the fire a skill leaves on a 3x3): the same tile with tall flames.
fx('zone-fire', 'tile', 'fire', 1.3, 2.0, 0.8, frames=10, ms=800, loop=True, seed=31, things='flames', n=10, lift=1.4, fill=0.9)

# ---- the ultimates (docs/notes/blender-fx.md, src/ultStageRules.ts): each hero's ultimate plays in three stages. Its
# strike is its own: two scenes staged one into the other, in its element (no two heroes share the pair and the
# element). Its wind-up (on the caster) is by its weight and element, its aftermath (where it struck) by its element. ----

# A scene at an ultimate's size: its options, how far it reaches on the ground and how tall it stands.
BIG = dict(
    arc=(dict(r=1.5, z=1.0, sparks=18, wide=0.6), 2.5, 2.8), shockwave=(dict(r=1.9, forks=8), 2.1, 0.6), rain=(dict(r=1.6, h=3.4, n=22), 2.4, 4.0),
    burst=(dict(r=1.5, h=1.4, embers=26), 3.2, 3.4), halo=(dict(r=0.8, h=2.8, rays=9), 1.9, 3.3), dome=(dict(r=1.6), 1.8, 1.9),
    vines=(dict(r=1.5, h=1.7, n=8), 1.8, 2.3), sigil=(dict(r=1.7, points=7, skip=3, motes=14), 1.9, 1.5), spiral=(dict(r=0.9, h=2.4, bands=3), 1.6, 2.8),
    cross=(dict(r=1.9, z=1.5, wide=0.34), 2.6, 3.9), smoke=(dict(r=1.15, h=1.6, puffs=8), 2.2, 2.7), claws=(dict(r=1.9, z=1.5, wide=0.26), 2.6, 4.0),
    sparks=(dict(r=1.8, n=14, z=0.9), 2.8, 3.0), bolt=(dict(h=3.6, r=1.6, forks=3), 2.3, 4.1), dust=(dict(r=1.3, n=12, h=0.3), 1.8, 1.0), trail=(dict(length=3.6, w=0.5), 3.4, 1.2),
    gust=(dict(r=1.7, n=5, turn=1.5708), 3.2, 3.0), crack=(dict(r=2.2, arms=7, rubble=18), 2.6, 1.4), chains=(dict(r=1.4, n=5, links=10, h=1.8), 1.7, 2.3),
    ring=(dict(r=1.8, n=4, thick=0.07), 2.0, 0.5), flare=(dict(r=0.9, h=2.2, tongues=8), 2.0, 3.6), nova=(dict(r=1.7, n=22, h=1.1), 2.2, 1.6),
    strike=(dict(h=3.4, r=1.3, w=0.36), 2.2, 6.6), vortex=(dict(r=1.5, h=3.0, coils=5), 1.9, 3.4), eye=(dict(r=1.2, z=1.8), 2.0, 3.4),
    crystal=(dict(r=0.7, h=2.1, shards=8), 1.8, 2.6), spikes=(dict(r=1.5, h=2.2, n=9), 2.0, 2.6), geyser=(dict(r=0.6, h=2.8, drops=30), 2.2, 3.4),
    siphon=(dict(r=0.9, h=2.2, n=7), 1.7, 3.4), cloud=(dict(r=1.6, h=0.9, puffs=10), 2.0, 1.8), souls=(dict(r=1.4, h=2.4, n=8), 2.0, 3.4),
    veil=(dict(r=1.0, h=2.0, panes=9), 1.6, 2.6), portal=(dict(r=1.0, z=1.2), 1.8, 3.2), pillar=(dict(r=0.9, h=3.2, sparks=30), 1.8, 3.6),
    shout=(dict(r=1.8, h=1.6, n=5), 2.2, 3.2), swarm=(dict(r=1.5, h=2.0, n=30), 1.9, 2.6), motes=(dict(r=1.6, h=2.2, n=34, crosses=7), 2.0, 2.6),
    hearts=(dict(r=1.0, h=2.0, n=9), 1.5, 2.6), wall=(dict(length=3.0, h=1.7, tongues=9), 2.4, 2.2), flames=(dict(r=1.3, h=2.0, tongues=14, slim=0.36), 1.9, 3.0),
    palisade=(dict(length=3.2, h=1.7, n=8), 2.4, 2.2), beast=(dict(size=2.3), 1.9, 2.2), whirlpool=(dict(r=1.7, arms=5), 2.0, 0.8), sandstorm=(dict(r=2.3, h=2.3, bands=11, grit=44, wide=0.36), 2.8, 3.2),
    wings=(dict(r=1.4, h=2.1), 3.4, 4.4), banner=(dict(h=2.4, w=1.3), 1.7, 2.9), eyes=(dict(r=2.5, n=3, size=3.0), 3.1, 2.7),
    flock=(dict(r=1.4, h=2.6, n=6, size=2.3), 4.0, 5.2),
    notes=(dict(r=1.3, h=2.3, n=8, size=1.6), 2.8, 6.0), eclipse=(dict(r=0.9, z=2.4), 2.2, 4.6), broadside=(dict(r=1.4, n=7, size=1.0), 3.8, 3.2), bite=(dict(r=1.0, n=6, z=1.0), 1.8, 2.9), toll=(dict(r=0.8, z=2.6), 3.4, 3.6), meteors=(dict(r=1.5, n=3, size=1.0), 5.2, 6.6), implode=(dict(r=1.9, n=16, z=0.8), 2.5, 2.3), slab=(dict(r=0.9, n=6, h=1.3, dark=True), 1.7, 1.9), shaft=(dict(r=0.6, h=3.2, slant=0.4), 2.6, 3.8),
)

# Each ultimate: its palette, its strike's two scenes, and its showcase's style (which sets its weight, as `ultStageRules.ts` does).
ULTS = dict(
    vael=('shadow', 'arc', 'shockwave', 'burst'), astrax=('holy', 'rain', 'sparks', 'sky'), ilyra=('holy', 'wings', 'halo', 'bless'),
    orrun=('forest', 'vines', 'dome', 'bless'), nyxara=('lightning', 'sigil', 'spiral', 'bless'), kunoichi=('shadow', 'arc', 'cross', 'blinks'),
    wizard=('fire', 'meteors', 'crack', 'sky'), beastmaster=('forest', 'beast', 'trail', 'pack'), mercenary=('blood', 'cross', 'sparks', 'blinks'),
    arcBlade=('lightning', 'bolt', 'cross', 'blinks'), samurai=('holy', 'arc', 'sparks', 'line'), lancer=('wind', 'trail', 'gust', 'line'),
    minotaur=('earth', 'crack', 'smoke', 'line'), barbarian=('blood', 'crack', 'shockwave', 'leap'), ninjaMonk=('wind', 'claws', 'gust', 'blows'),
    buccaneer=('shadow', 'chains', 'cross', 'hooks'), archer=('wind', 'rain', 'ring', 'sky'), dreadPirate=('shadow', 'broadside', 'crack', 'sky'),
    siegeBot=('fire', 'shaft', 'crack', 'sky'), lightningMage=('lightning', 'cloud', 'bolt', 'shots'), gunslinger=('fire', 'sparks', 'smoke', 'shots'),
    rifleBot=('lightning', 'sparks', 'ring', 'shots'), dragoon=('fire', 'flames', 'flare', 'shots'), ranger=('forest', 'vines', 'ring', 'burst'),
    knight=('holy', 'shout', 'dome', 'burst'), paladin=('holy', 'nova', 'strike', 'burst'), yamabushi=('wind', 'vortex', 'gust', 'burst'),
    gorgon=('poison', 'crystal', 'smoke', 'burst'), juggernaut=('earth', 'crack', 'spikes', 'burst'), kraken=('water', 'whirlpool', 'geyser', 'burst'),
    mummy=('earth', 'sandstorm', 'chains', 'burst'), warlock=('shadow', 'sigil', 'siphon', 'burst'), tyrant=('blood', 'shout', 'spikes', 'burst'),
    shambler=('poison', 'crack', 'cloud', 'burrow'), reaper=('shadow', 'arc', 'souls', 'burst'), druid=('forest', 'palisade', 'vines', 'pack'),
    illusionist=('arcane', 'veil', 'portal', 'pack'), priestess=('holy', 'wings', 'pillar', 'bless'), werewolf=('blood', 'claws', 'shout', 'change'),
    demonSwordsman=('fire', 'chains', 'flare', 'change'), kitsune=('fire', 'spiral', 'smoke', 'burst'), karasu=('wind', 'rain', 'swarm', 'sky'),
    timeWitch=('holy', 'sigil', 'crystal', 'burst'), wanderer=('holy', 'hearts', 'motes', 'bless'), satyr=('forest', 'notes', 'spiral', 'bless'),
    samuraiCommander=('fire', 'flare', 'sparks', 'bless'), sage=('lightning', 'dome', 'sigil', 'bless'), cleric=('holy', 'souls', 'motes', 'bless'),
    peasant=('earth', 'banner', 'shout', 'bless'), wolfBard=('wind', 'notes', 'shout', 'bless'), vampireLord=('blood', 'bite', 'siphon', 'burst'),
    hemomancer=('blood', 'siphon', 'rain', 'burst'), nightstalker=('shadow', 'claws', 'swarm', 'blinks'), bloodGargoyle=('earth', 'shockwave', 'slab', 'burst'),
    dhampir=('holy', 'rain', 'cross', 'shots'), warDrummer=('lightning', 'shout', 'bolt', 'burst'), geomancer=('earth', 'slab', 'crack', 'bless'),
    bellWarden=('shadow', 'toll', 'crack', 'burst'), falconer=('wind', 'flock', 'claws', 'sky'), banneret=('fire', 'banner', 'ring', 'bless'),
    astralSphinx=('arcane', 'eye', 'sigil', 'burst'), mirageDancer=('wind', 'gust', 'cross', 'blinks'), plagueDoctor=('poison', 'cloud', 'smoke', 'burst'),
    bombardier=('fire', 'strike', 'flames', 'sky'), astrologer=('holy', 'implode', 'nova', 'sky'), inquisitor=('holy', 'strike', 'ring', 'shots'),
    seraph=('holy', 'pillar', 'wings', 'sky'), corsairSurgeon=('forest', 'geyser', 'motes', 'bless'), harpooner=('ice', 'strike', 'spikes', 'hooks'),
    seaReaver=('water', 'trail', 'gust', 'line'),
)
# ULT-AUDIT (docs/notes/ult-audit.md): a strike must show what the ability does. There is no great blow under any of them now (the
# owner's words: "unique and extremely varied"): eight heroes had one white-hot core that tore open under their own scenes, and for
# the middle half second those eight were one picture, a great ball in a colour that hid the field. Each of the eight has a strike
# of its own shape instead: the Samurai's cut along his line, the Barbarian's landing as cracks and a shock ring, the Blood
# Gargoyle's as a ring and thrown slabs, the Siege Bot's shell coming down and its crater, the Wizard's three meteors, the
# Astrologer's planets drawn in and a nova of light, the Seraph's column and wings, the Bombardier's shells on each foe.
# Where a strike plays. Most are one great thing at the middle of what was struck. `each`: a small one on every fighter the ability
# touches (a mark sits on each foe marked, a flurry's cut on each foe cut, what is summoned arrives where each stands). `friends`: on
# each friend the ability helps, and the caster (a heal, a blessing, a ward on them), with a line of light run out to each from the
# caster's hands. `tiles`: on each tile the ability takes (a wall stands along the tiles it blocks). `self`: round the caster (an aura, a ward, a transformation, a pull towards him).
PLACE = dict(
    wanderer='friends', satyr='friends', corsairSurgeon='friends', sage='friends', ilyra='friends', orrun='friends', nyxara='friends', samuraiCommander='friends',
    peasant='friends', priestess='friends', geomancer='tiles', kunoichi='each', mercenary='each', arcBlade='each', ninjaMonk='each', buccaneer='each', harpooner='each', mirageDancer='each',
    gorgon='each', kitsune='each', timeWitch='each', ranger='each', astralSphinx='each', vampireLord='each', gunslinger='each', dhampir='each',
    inquisitor='each', beastmaster='each', illusionist='each',
    # (breath down a line burns on each tile of the line; the ghost fleet's broadside is one picture, the ship and its shot, in the
    # midst of what it struck)
    dragoon='line',
    # (the Samurai's one cut lies along the line he dashes; the Bombardier's salvo is a shell on each foe it falls on)
    samurai='line', bombardier='each',
    # (the Sea Reaver's tide surges along the tiles of his line, through the foes)
    seaReaver='line',
    cleric='self', knight='self', wolfBard='self', banneret='self', warlock='self', tyrant='self', bellWarden='self', plagueDoctor='self', kraken='self',
    reaper='self', mummy='self', werewolf='self', demonSwordsman='self', rifleBot='self', paladin='self', yamabushi='self',
)
# A third scene some strikes have, where two do not say what the ability does (the ring the spirits circle in, the flames a
# constellation leaves, the halo a nova's healing lands as).
THIRD = dict(bellWarden='gust', cleric='ring', timeWitch='ring', astrax='sigil', banneret='flames',              seaReaver='ring', minotaur='trail', shambler='geyser', rifleBot='spiral', demonSwordsman='spiral', werewolf='flare', corsairSurgeon='ring',
             wolfBard='ring', warDrummer='shockwave', lancer='sparks',
             vael='eclipse', barbarian='gust', bloodGargoyle='crack', siegeBot='smoke', wizard='smoke', astrologer='sigil', seraph='ring')
# ULT-AUDIT: every hero's wind-up is the ability itself beginning, in place of a circle and a pillar by its weight: the Cleric's wisps
# rise inside the ring the spirits will keep, the Lightning Mage's cloud gathers, the Knight plants a slab and a dome closes, the Kraken's
# whirlpool turns. No two heroes have the same scenes in the same order, whatever their colours.
WIND_OWN = dict(
    vael=[('eclipse', 0, 1.5), ('implode', 0.2, 1.3)], astrax=[('sigil', 0, 1.3), ('motes', 0.2, 1.4)], ilyra=[('halo', 0, 1.5), ('ring', 0, 1.2)],
    orrun=[('vines', 0, 1.5), ('ring', 0.1, 1.3)], nyxara=[('sigil', 0, 1.4), ('spiral', 0.3, 1.5)], kunoichi=[('smoke', 0, 1.3), ('veil', 0.2, 1.3)],
    wizard=[('cloud', 0, 1.3), ('flames', 0.3, 1.5)], beastmaster=[('eyes', 0, 1.4), ('swarm', 0.3, 1.4)], mercenary=[('implode', 0, 1.2), ('sparks', 0.5, 1.5)],
    arcBlade=[('spiral', 0, 1.3), ('bolt', 0.2, 1.4)], samurai=[('ring', 0, 1.2), ('flare', 0.4, 1.8)], lancer=[('trail', 0, 1.4), ('dust', 0.2, 1.5)],
    minotaur=[('smoke', 0, 1.3), ('crack', 0.3, 1.4)], barbarian=[('flare', 0, 1.5), ('shout', 0.3, 1.4)], ninjaMonk=[('spiral', 0, 1.4), ('sparks', 0.4, 1.5)],
    buccaneer=[('chains', 0, 1.5), ('ring', 0, 1.0)], archer=[('shaft', 0, 1.4), ('gust', 0.2, 1.3)], dreadPirate=[('cloud', 0, 1.4), ('souls', 0.3, 1.5)],
    siegeBot=[('ring', 0, 1.4), ('strike', 0.5, 1.8)], lightningMage=[('cloud', 0, 1.5), ('sparks', 0.4, 1.5)], gunslinger=[('sparks', 0, 1.2), ('smoke', 0.3, 1.5)],
    rifleBot=[('sparks', 0, 1.3), ('bolt', 0.5, 1.6)], dragoon=[('flames', 0, 1.4), ('ring', 0.3, 1.6)], ranger=[('vines', 0, 1.4), ('swarm', 0.3, 1.4)],
    knight=[('slab', 0, 1.3), ('dome', 0.4, 1.6)], paladin=[('nova', 0, 1.2), ('pillar', 0.3, 1.7)], yamabushi=[('vortex', 0, 1.5), ('gust', 0.3, 1.5)],
    gorgon=[('vines', 0, 1.4), ('eye', 0.2, 1.5)], juggernaut=[('crack', 0, 1.3), ('slab', 0.3, 1.5)], kraken=[('whirlpool', 0, 1.4), ('geyser', 0.4, 1.6)],
    mummy=[('sandstorm', 0, 1.4), ('chains', 0.3, 1.5)], warlock=[('sigil', 0, 1.4), ('siphon', 0.3, 1.5)], tyrant=[('shout', 0, 1.4), ('flare', 0.4, 1.6)],
    shambler=[('crack', 0, 1.2), ('cloud', 0.2, 1.4)], reaper=[('souls', 0, 1.4), ('arc', 0.5, 1.7)], druid=[('vines', 0, 1.4), ('motes', 0.2, 1.4)],
    illusionist=[('veil', 0, 1.5), ('sparks', 0.4, 1.4)], priestess=[('halo', 0, 1.4), ('pillar', 0.4, 1.7)], werewolf=[('ring', 0, 1.0), ('shout', 0.3, 1.5), ('claws', 0.5, 1.6)],
    demonSwordsman=[('chains', 0, 1.3), ('flames', 0.3, 1.6)], kitsune=[('spiral', 0, 1.4), ('flames', 0.3, 1.4)], karasu=[('swarm', 0, 1.5), ('gust', 0.3, 1.4)],
    timeWitch=[('sigil', 0, 1.5), ('ring', 0.2, 1.2), ('motes', 0.3, 1.4)], wanderer=[('hearts', 0, 1.4), ('motes', 0.3, 1.5)], satyr=[('notes', 0, 1.5), ('hearts', 0.4, 1.5)],
    samuraiCommander=[('banner', 0, 1.5), ('flare', 0.4, 1.6)], sage=[('spiral', 0, 1.4), ('dome', 0.4, 1.6)], cleric=[('ring', 0, 1.4), ('souls', 0.1, 1.5)],
    peasant=[('banner', 0, 1.5), ('shout', 0.3, 1.4)], wolfBard=[('notes', 0, 1.5), ('shout', 0.4, 1.5)], vampireLord=[('swarm', 0, 1.4), ('bite', 0.3, 1.5)],
    hemomancer=[('siphon', 0, 1.4), ('ring', 0, 1.2), ('rain', 0.4, 1.5)], nightstalker=[('swarm', 0, 1.4), ('smoke', 0.2, 1.3)], bloodGargoyle=[('gust', 0, 1.2), ('shaft', 0.4, 1.7)],
    dhampir=[('halo', 0, 1.2), ('cross', 0.5, 1.6)], warDrummer=[('shout', 0, 1.5), ('sparks', 0.3, 1.5)], geomancer=[('slab', 0, 1.5), ('motes', 0.2, 1.3)],
    bellWarden=[('toll', 0, 1.5), ('shout', 0.3, 1.3)], falconer=[('flock', 0, 1.6), ('gust', 0.2, 1.3)], banneret=[('banner', 0, 1.5), ('ring', 0.1, 1.3)],
    astralSphinx=[('eye', 0, 1.5), ('sigil', 0, 1.3)], mirageDancer=[('gust', 0, 1.4), ('swarm', 0.2, 1.4)], plagueDoctor=[('cloud', 0, 1.5), ('siphon', 0.3, 1.4)],
    bombardier=[('flames', 0, 1.2), ('geyser', 0.3, 1.6)], astrologer=[('implode', 0, 1.4), ('motes', 0.2, 1.4)], inquisitor=[('halo', 0, 1.3), ('strike', 0.4, 1.7)],
    seraph=[('halo', 0, 1.4), ('shaft', 0.4, 1.7)], corsairSurgeon=[('geyser', 0, 1.4), ('ring', 0.1, 1.2)], harpooner=[('spikes', 0, 1.4), ('geyser', 0.3, 1.5)],
    seaReaver=[('whirlpool', 0, 1.4), ('gust', 0.2, 1.4)],
)
# A wind-up that holds colours outside its element's (grey fur, amber eyes) has more of them, so the palette step keeps them.
WIND_COLOURS = dict(beastmaster=22, falconer=22)
# A wind-up scene's own options for one hero: the Falconer's hawks wheel overhead before they stoop.
WIND_OPT = dict(falconer=dict(flock=dict(mode='circle', n=4, size=2.2, r=1.3)),
                # (ON-FIGHTER: the Dragoon's fire is a pool at her feet, low tongues licking round her and a ring running out along
                # the ground: a body-high wall of flame stood over her and behind her, and she was lost in it)
                dragoon=dict(flames=dict(r=1.05, h=0.5, tongues=16, slim=0.3)),
                # (the Lancer's wind is a streak along the ground and dust kicked up round his feet, none of it over his knees: a
                # tall gust swept across his legs through the whole wind-up)
                lancer=dict(dust=dict(r=1.2, n=12, h=0.3)),
                # (the Lightning Mage's cloud is a dark storm cloud: she is pale, and the element's pale cloud lost her)
                lightningMage=dict(cloud=dict(r=1.15, h=0.65, puffs=10, storm=True)),
                # (the Wolf Bard's notes are large, and rise well over the hoops of his chord)
                wolfBard=dict(notes=dict(size=2.8, n=6, h=2.6, r=1.1)))
# ULT-AUDIT: every hero's aftermath is what its ability leaves, low where it struck and something lifting off it: no two heroes have
# the same two scenes, whatever their colours (about forty did, in different colours). (Lists, not pairs in brackets: a test reads the
# ground loops' pairs out of this file by their shape.)
AFTER_OWN = dict(
    vael=['sigil', 'souls'], astrax=['crack', 'motes'], ilyra=['ring', 'halo'], orrun=['vines', 'swarm'],
    nyxara=['sigil', 'spiral'], kunoichi=['sigil', 'cross'], wizard=['crack', 'flames'], beastmaster=['gust', 'motes'],
    mercenary=['crack', 'sparks'], arcBlade=['crack', 'bolt'], samurai=['trail', 'veil'], lancer=['trail', 'gust'],
    minotaur=['crack', 'smoke'], barbarian=['crack', 'flare'], ninjaMonk=['ring', 'gust'], buccaneer=['cloud', 'chains'],
    archer=['ring', 'shaft'], dreadPirate=['crack', 'souls'], siegeBot=['crack', 'cloud'], lightningMage=['cloud', 'bolt'],
    gunslinger=['smoke', 'sparks'], rifleBot=['ring', 'sparks'], dragoon=['flames', 'smoke'], ranger=['vines', 'motes'],
    knight=['ring', 'pillar'], paladin=['sigil', 'pillar'], yamabushi=['cloud', 'spiral'], gorgon=['spikes', 'smoke'],
    juggernaut=['crack', 'spikes'], kraken=['ring', 'geyser'], mummy=['cloud', 'gust'], warlock=['sigil', 'siphon'],
    tyrant=['spikes', 'flare'], shambler=['cloud', 'geyser'], reaper=['ring', 'souls'], druid=['vines', 'veil'],
    illusionist=['sigil', 'veil'], priestess=['sigil', 'halo'], werewolf=['ring', 'claws'], demonSwordsman=['flames', 'chains'],
    kitsune=['ring', 'swarm'], karasu=['cloud', 'veil'], timeWitch=['sigil', 'crystal'], wanderer=['ring', 'hearts'],
    satyr=['vines', 'hearts'], samuraiCommander=['ring', 'flare'], sage=['sigil', 'dome'], cleric=['ring', 'motes'],
    peasant=['slab', 'smoke'], wolfBard=['ring', 'spiral'], vampireLord=['cloud', 'siphon'], hemomancer=['ring', 'rain'],
    nightstalker=['cloud', 'claws'], bloodGargoyle=['crack', 'slab'], dhampir=['ring', 'cross'], warDrummer=['ring', 'shout'],
    geomancer=['spikes', 'motes'], bellWarden=['ring', 'veil'], falconer=['trail', 'swarm'], banneret=['flames', 'veil'],
    astralSphinx=['sigil', 'eye'], mirageDancer=['sigil', 'gust'], plagueDoctor=['cloud', 'motes'], bombardier=['flames', 'cloud'],
    astrologer=['sigil', 'motes'], inquisitor=['flames', 'halo'], seraph=['nova', 'wings'], corsairSurgeon=['cloud', 'hearts'],
    harpooner=['spikes', 'geyser'], seaReaver=['trail', 'motes'],
)
# How large a strike is drawn when it plays on each fighter, or round the caster.
PLACE_SIZE = dict(each=0.8, friends=1.1, tiles=0.85, line=0.7, self=1.25)
# (a few are drawn larger where they land: a beast is a beast's size, stone creeps over the whole of a foe)
EACH_SIZE = dict(wanderer=1.7, kunoichi=0.75, gunslinger=0.6, samurai=1.3, bombardier=1.0, peasant=1.6, beastmaster=1.0, gorgon=1.0, geomancer=1.15)
# How much larger than a scene's own size a strike is drawn, by the show's weight.
STRIKE_SIZE = dict(blow=1.6, flurry=1.6, wave=1.9, storm=2.3, summon=2.3)
STYLE_WEIGHT = dict(line='blow', leap='blow', blinks='flurry', blows='flurry', hooks='flurry', burrow='flurry', burst='wave', bless='wave', change='wave',
                    sky='storm', shots='storm', pack='summon')
OWN_WEIGHT = dict(minotaur='flurry', rifleBot='flurry', priestess='summon')
# What gathers on the caster, by weight: a blow winds a spiral up the body, a flurry drags power in, a wave draws a circle,
# a storm turns a funnel, a summoning calls wisps up out of the ground.
# (a stage that runs past the end of the clip, to 1.3 or so, is still near its height on the last frame: the wind-up swells right up
# to the blow instead of dying away before it, and stands twice the hero's height by then)
WIND = dict(blow=[('ring', 0, 0.5), ('spiral', 0.1, 1.3), ('flare', 0.5, 1.9)], flurry=[('implode', 0, 1.22), ('spiral', 0.45, 1.5)],
            wave=[('sigil', 0, 1.3), ('motes', 0.15, 1.25), ('pillar', 0.45, 1.7)], storm=[('vortex', 0, 1.3), ('pillar', 0.5, 1.8)],
            summon=[('sigil', 0, 1.3), ('souls', 0.2, 1.2), ('pillar', 0.5, 1.8)])
WIND_SIZE = dict(ring=dict(r=1.1, n=3), spiral=dict(r=0.7, h=2.6, bands=3), implode=dict(r=1.5, n=16, z=0.9), sigil=dict(r=1.35, points=6, skip=2),
                 motes=dict(r=1.1, h=2.2, n=24, crosses=5), vortex=dict(r=1.15, h=2.8, coils=5, motes=20), souls=dict(r=1.0, h=2.5, n=7),
                 flare=dict(r=0.6, h=2.5, tongues=7), pillar=dict(r=0.6, h=2.9, sparks=22))


def canvas(scenes):
    """One canvas that holds every scene of a staged effect at an ultimate's size."""
    return box(max(BIG[s][1] for s in scenes), max(BIG[s][2] for s in scenes), 0.5)


def ult_weight(kind):
    return OWN_WEIGHT.get(kind) or STYLE_WEIGHT[ULTS[kind][3]]


# How many heroes (in the table's order) have had their own wind-up and aftermath made, and their strike made larger and
# longer: the ultimates are done about fifteen at a time. The rest keep a wind-up shared by weight and element and an
# aftermath shared by element until their turn.
ULT_OWN = 70
# Frames a stage keeps of those rendered: the strike every one after its opening; the wind-up and the aftermath a few fewer, played
# slower. (The director first set a limit of about 3 MB for the ultimates, then lifted it: bytes are spent where they buy force.)
WIND_FRAMES, STRIKE_FRAMES, AFTER_FRAMES = 12, 13, 9
# (a strike's own colours: its core is the biggest single thing drawn, and at the shared count it bands into flat rings)
STRIKE_COLOURS = 20
# A stage's length by weight (ms: `WEIGHTS` in ultStageRules.ts), which sets how many frames it is given.
STAGE_MS = dict(blow=(1600, 1500), flurry=(1700, 1600), wave=(1900, 1700), storm=(2000, 1800), summon=(2200, 2100))
# What else may gather with a weight's own wind-up, and what an aftermath may be made of: a hero takes the first pair no
# other hero of its element has, so no two wind-ups and no two aftermaths are alike.
# Each hero's own: what joins its weight's gathering in its wind-up, and its aftermath's two parts (something low where it struck,
# something lifting off it). Picked by hand to fit the ultimate; no two heroes of an element have the same.
OWN = dict(
    vael=('implode', 'sigil', 'souls'),        # the black sun draws the light in; a dark circle and what it took rise after
    astrax=('motes', 'ring', 'motes'),         # starlight gathers; rings of it spread and stardust lifts
    ilyra=('halo', 'sigil', 'veil'),           # her halo comes down; a circle of light and a curtain of it stay
    orrun=('vines', 'vines', 'swarm'),         # roots climb; they stand a while and leaves wheel off them
    nyxara=('spiral', 'ring', 'spiral'),       # the clock winds; its rings run out and unwind
    kunoichi=('veil', 'cloud', 'swarm'),       # she fades behind a curtain; a low haze and petals after
    wizard=('flare', 'crack', 'smoke'),        # fire climbs his staff; the ground is split and smoking
    beastmaster=('swarm', 'ring', 'motes'),    # leaves wheel to the horn; the call's rings and motes
    mercenary=('sparks', 'cloud', 'motes'),    # steel sparks; a red haze and drops lifting
    arcBlade=('sparks', 'crack', 'motes'),     # he crackles; scorched lines on the ground, sparks rising
    samurai=('sigil', 'ring', 'veil'),         # the still circle of the draw; a ring and a curtain of light after the cut
    lancer=('swarm', 'cloud', 'swarm'),        # dust and wind whirl up; dust rolls and scatters
    minotaur=('smoke', 'crack', 'smoke'),      # he paws up dust; cracked ground and dust
    barbarian=('shout', 'crack', 'motes'),     # his roar; the cracked ground and blood-red motes
    ninjaMonk=('veil', 'ring', 'swarm'),       # a blur round him; rings of wind and leaves
    # (the other fifty-five)
    buccaneer=('chains', 'cloud', 'souls'),    # his hooks' chains rattle out; a dark haze and the taken
    dreadPirate=('souls', 'crack', 'souls'),   # the ghost fleet's dead gather; broken ground and ghosts
    warlock=('souls', 'ring', 'souls'),        # what he will drink comes to him; the circle of death and its souls
    reaper=('swarm', 'cloud', 'motes'),        # the dark wheels round the scythe; a haze where it reaped
    nightstalker=('swarm', 'ring', 'swarm'),   # the bats lift; they scatter after
    bellWarden=('shout', 'ring', 'veil'),      # the bell's toll rings out; its rings and a stillness
    archer=('swarm', 'ring', 'motes'),         # arrows nocked in a whirl of wind; the marks' rings and dust
    yamabushi=('spiral', 'cloud', 'spiral'),   # the gale winds into his hands; dust and eddies
    karasu=('veil', 'cloud', 'veil'),          # feathers curtain him; a cloud of them hangs
    wolfBard=('shout', 'ring', 'spiral'),      # the opening chord; the hymn's rings carry
    falconer=('sparks', 'ring', 'veil'),       # the flock goes up in a flash of wings; rings where they stooped
    mirageDancer=('swarm', 'sigil', 'veil'),   # sand spins up; her mirages' shimmer stays
    siegeBot=('sparks', 'crack', 'motes'),     # the lock-on crackles; a crater and embers
    gunslinger=('ring', 'ring', 'smoke'),      # high noon's stillness; gunsmoke
    dragoon=('swarm', 'cloud', 'smoke'),       # embers draw to her breath; the ground alight and smoking
    demonSwordsman=('chains', 'crack', 'souls'),  # the hellfire chains; split ground and what the demon took
    kitsune=('swarm', 'ring', 'swarm'),        # fox fires wheel; they scatter
    samuraiCommander=('shout', 'ring', 'motes'),  # the banner raised and the cry; embers on the air
    banneret=('veil', 'sigil', 'veil'),        # the Oriflamme unfurls; its light stays over them
    bombardier=('smoke', 'cloud', 'motes'),    # rocket smoke; smoke and embers over the field
    lightningMage=('cloud', 'crack', 'spiral'),  # the storm cloud gathers; scorched lines, the air still turning
    rifleBot=('ring', 'ring', 'motes'),        # it overclocks; rings of heat and sparks
    sage=('veil', 'sigil', 'motes'),           # arcane threads; the circle and its motes
    warDrummer=('shout', 'ring', 'veil'),      # ten thousand drums; the rolling of them after
    ranger=('swarm', 'vines', 'motes'),        # leaves whirl to her net; the vines hold
    druid=('vines', 'vines', 'veil'),          # the hedge begins to grow; it stands, green light in it
    satyr=('spiral', 'ring', 'swarm'),         # the notes wind up; they dance off
    corsairSurgeon=('flare', 'cloud', 'motes'),  # the rum cask's spray; a healing mist
    knight=('shout', 'ring', 'pillar'),        # his roar; the shield's light closing
    paladin=('spiral', 'sigil', 'pillar'),     # light winds up him as he kneels; the nova's circle and its pillar
    priestess=('halo', 'sigil', 'motes'),      # light comes down to her; the circle and its motes where the fallen rose
    timeWitch=('ring', 'sigil', 'spiral'),     # the clock's rings; its face and its hands still turning
    wanderer=('swarm', 'cloud', 'motes'),      # the dawn wind; its light lingering
    cleric=('souls', 'ring', 'souls'),         # the spirits come; they circle and go
    dhampir=('sparks', 'crack', 'motes'),      # silver glints; the stakes' marks
    astrologer=('implode', 'ring', 'spiral'),  # the planets draw in; their orbits after
    inquisitor=('ring', 'sigil', 'souls'),     # the sun discs; the Tribunal's circle and the judged
    seraph=('swarm', 'cloud', 'veil'),         # feathers of light; a curtain of them falling
    gorgon=('eye', 'spikes', 'smoke'),         # her eyes open; stone and its dust
    shambler=('cloud', 'crack', 'smoke'),      # grave-earth fumes; the heaved ground
    plagueDoctor=('cloud', 'cloud', 'motes'),  # the censer's smoke; the plague hangs
    juggernaut=('smoke', 'spikes', 'smoke'),   # dust off his stamp; the spires and their dust
    mummy=('swarm', 'cloud', 'swarm'),         # the sand-wind; sand settling
    peasant=('shout', 'ring', 'smoke'),        # his call; the dust of the charge
    bloodGargoyle=('spiral', 'crack', 'motes'),  # he winds down from the spire; cracked ground, stone dust
    geomancer=('ring', 'spikes', 'motes'),     # the ground's rings; the crags stand
    kraken=('spiral', 'ring', 'motes'),        # the whirlpool begins; its rings and spray
    seaReaver=('swarm', 'cloud', 'motes'),     # spray off the wave; surf and mist
    tyrant=('shout', 'crack', 'smoke'),        # his roar from the throne; the ground it broke
    werewolf=('swarm', 'ring', 'souls'),       # the moon's pull; the howl's rings
    vampireLord=('souls', 'sigil', 'souls'),   # the eclipse draws blood; the goblet's circle
    hemomancer=('spiral', 'ring', 'motes'),    # drops wind up to the bowl; the offering poured
    illusionist=('veil', 'sigil', 'veil'),     # mirrors shimmer; the copies' shimmer
    astralSphinx=('eye', 'sigil', 'motes'),    # the riddle's eye; glyphs of starlight
    harpooner=('sparks', 'spikes', 'motes'),   # ice glints on the harpoons; ice and frost
)
SIZED = ('r', 'h', 'z', 'length', 'w', 'wide', 'tall', 'size')


def grow(opt, k):
    """A scene's options with its sizes (not its counts) made `k` times larger."""
    return {key: (v * k if key in SIZED else v) for key, v in opt.items()}


# A scene's own options for one hero's strike, where the ability wants what the scene's usual look is not (ULT-AUDIT): what the Gorgon's
# gaze leaves on a foe is grey stone, lit plainly, not a crystal in her poison's green.
# The stars of Astrax's Heavenfall are thick bright streaks, many of them (the usual rain is thin: arrows, needles).
OWN_OPT = dict(gorgon=dict(crystal=dict(stone=True)), astrax=dict(rain=dict(n=26, w=0.34, slant=0.5, long=2.6)),
               # (Karasu's Cloud of Daggers: many short blades coming down steeply)
               karasu=dict(rain=dict(n=30, w=0.2, slant=0.15, long=1.5)),
               wolfBard=dict(notes=dict(size=3.0, n=7, h=3.2, r=1.5)),
               # (the Seraph's column is the thing itself: solid; her wings are large)
               seraph=dict(pillar=dict(dense=2.6), wings=dict(r=4.8, h=5.2, feathers=9)),
               # (Ilyra's wings are the picture: large, and her halo a few rays only, so they are not lost among them)
               ilyra=dict(wings=dict(r=2.9, h=3.0, feathers=8), halo=dict(rays=4, r=0.6)))


def sized(scene, k, kind=None):
    return {**grow(BIG[scene][0], k), **OWN_OPT.get(kind, {}).get(scene, {})}


def canvas_of(scenes, k, pad=0.5):
    return box(max(BIG[sc][1] for sc in scenes) * k, max(BIG[sc][2] for sc in scenes) * k, pad)


_wound, _after, _own_wind, _own_after = set(), set(), set(), set()
# An aftermath smaller than the usual (four fifths of an ultimate's size): the Kunoichi's death marks are small and sharp.
AFTER_SIZE = dict(kunoichi=0.5)
# A strike in colours that are not its hero's element's: Vael's sweep is gold, as his words say (his wind-up and aftermath stay dark).
STRIKE_PAL = dict(vael='holy')
for i, (kind, (pal, first, second, style)) in enumerate(ULTS.items()):
    weight = ult_weight(kind)
    own = i < ULT_OWN
    # (the strike is the biggest thing in the game: three tiles and more for one in the midst of what it struck. It is the hero's own
    # two or three scenes and nothing under them: the first opens it, the second lands as the first is at its height.)
    place = PLACE.get(kind, 'one')
    k = STRIKE_SIZE[weight] if place == 'one' else EACH_SIZE.get(kind, PLACE_SIZE[place])
    scenes = [first, second] + ([THIRD[kind]] if kind in THIRD else [])
    stages = [stage(first, 0, 0.7, **sized(first, k, kind)), stage(second, 0.25, 1, **sized(second, k, kind))] + ([stage(THIRD[kind], 0.1, 0.9, **sized(THIRD[kind], k))] if kind in THIRD else [])
    reach, tall = max(BIG[sc][1] for sc in scenes) * k, max(BIG[sc][2] for sc in scenes) * k
    fx(f'ult-{kind}-strike', None, STRIKE_PAL.get(kind, pal), **box(reach, tall, 0.6), frames=16, take=STRIKE_FRAMES, skip=1, colours=STRIKE_COLOURS, ms=1300, seed=40 + 2 * i + 59, ult=True,
       at=place, stages=stages)
    if own:
        wind_ms, after_ms = STAGE_MS[weight]
        base = [sc for sc, _, _ in WIND[weight]]
        extra, low, high = OWN[kind]
        low, high = AFTER_OWN.get(kind, (low, high))
        assert (low, high) not in _own_after, kind
        # (the wind-up builds: the weight's own gathering, then the hero's own part joins it and swells to the blow)
        fx(f'ult-{kind}-windup', None, pal, **box(max(BIG[sc][1] for sc in ([w[0] for w in WIND_OWN[kind]] if kind in WIND_OWN else base + [extra])) * 0.72, max(3.4, max(BIG[w[0]][2] for w in WIND_OWN.get(kind, [('ring',)])) * 0.72), 0.5), frames=round(wind_ms / 105), take=WIND_FRAMES, colours=WIND_COLOURS.get(kind, 0), ms=wind_ms, seed=7 + i, ult=True,
           stages=[stage(sc, a, b, **{**sized(sc, 0.72), **WIND_OPT.get(kind, {}).get(sc, {})}) for sc, a, b in WIND_OWN[kind]] if kind in WIND_OWN else
           [stage(sc, a, b, **WIND_SIZE[sc]) for sc, a, b in WIND[weight]] + [stage(extra, 0.3, 1.3, **sized(extra, 0.72))])
        _own_after.add((low, high))
        # (the aftermath lingers: something low where it struck, something lifting off it, both thinning to nothing)
        ak = AFTER_SIZE.get(kind, 0.8)
        fx(f'ult-{kind}-aftermath', None, pal, **canvas_of((low, high), ak), frames=round(after_ms / 120), take=AFTER_FRAMES, ms=after_ms, seed=9 + i, ult=True,
           stages=[stage(low, 0, 0.85, **sized(low, ak)), stage(high, 0.1, 1, **sized(high, ak))])
        continue
    if (weight, pal) not in _wound:
        _wound.add((weight, pal))
        fx(f'ultwind-{weight}-{pal}', None, pal, **box(1.9, 3.4, 0.5), frames=16, take=WIND_FRAMES, ms=1800, seed=7, ult=True,
           stages=[stage(sc, a, b, **WIND_SIZE[sc]) for sc, a, b in WIND[weight]])
    if pal not in _after:
        _after.add(pal)
        # (the aftermath: the element's fumes rolling low where it struck and its motes lifting off, thinning to nothing)
        fx(f'ultafter-{pal}', None, pal, **box(1.9, 2.4, 0.5), frames=12, take=AFTER_FRAMES, ms=1700, seed=9, ult=True,
           stages=[stage('cloud', 0, 1, r=0.95, h=0.36, puffs=5, bubbles=0), stage('motes', 0, 1, r=1.3, h=1.9, n=22, crosses=0)])

# ---- the showcase's beats (docs/notes/blender-fx.md, `Fx.showBeat`): a hand-fired ultimate plays a showcase, a string of small beats
# (she vanishes, appears, cuts; a circle marks a crowd; one called up lands). Each beat is a short clip in the showcase's element, keyed
# `beat-<clip>-<the game's element>`; a few are one element's only (a bolt, a tongue of flame, a spire of rock, heaved ground). A line
# (a dash, a hook's reach, a blessing running to an ally) is a row of small clips along it, so no clip is ever turned. ----
BEATS = dict(
    # (a puff of smoke where she stood)
    puff=('smoke', dict(r=0.85, h=1.4, puffs=9), box(1.5, 2.0), 10, 560, {}),
    # (she is there: a flare leaping up)
    appear=('flare', dict(r=0.5, h=1.5, tongues=6), box(1.3, 2.4), 9, 450, {}),
    # (the cut across a foe: two crossed strokes, hard and bright)
    cut=('cross', dict(r=1.05, z=0.7, wide=0.3), box(1.7, 1.9), 8, 400, {}),
    # (one blow of a flurry, a bullet's spark)
    blow=('sparks', dict(r=0.55, n=10, z=0.55), box(1.0, 1.2), 7, 400, {}),
    # (the dust a run kicks up, laid along it)
    dust=('gust', dict(r=0.6, n=3, h=0.6), box(1.0, 1.0), 8, 400, {}),
    # (one link of a line thrown out: a hook's reach, a blessing's ribbon. Sparks of light rising, not a tongue of flame: a row of
    # those read as a row of lumps)
    link=('motes', dict(r=0.32, h=0.9, n=10, crosses=2), box(0.8, 1.3), 7, 400, {}),
    # (a landing that cracks the ground)
    crash=(None, [stage('impact', 0, 1, r=1.5, rubble=14, sparks=16), stage('crack', 0.1, 1, r=1.5, arms=6, rubble=8)], box(2.6, 2.4, 0.5), 12, 900, dict(colours=20)),
    # (a storm cloud gathering over the caster)
    cloud=('cloud', dict(r=1.3, h=0.6, puffs=9, bubbles=0), box(2.0, 1.2), 10, 1200, dict(loop=True)),
    # (it snaps tight round a foe)
    snare=('vines', dict(r=0.6, n=5, h=1.2), box(1.1, 1.6), 10, 600, {}),
    # (the element strikes a foe: a pillar of it)
    smite=('pillar', dict(r=0.45, h=2.4, sparks=14), box(1.0, 2.8), 10, 560, {}),
    # (it bursts out of the caster: the change, the last cut)
    nova=('nova', dict(r=1.3, n=16, h=0.8), box(2.0, 1.5), 10, 600, {}),
    # (the call goes out along the ground)
    call=('shockwave', dict(r=2.2, forks=7), box(3.2, 1.0), 10, 800, dict(layer='ground')),
    # (a ring on the one it lands on, grips or blesses)
    ring=('ring', dict(r=0.6, n=2), box(1.0, 0.5), 8, 560, dict(layer='ground')),
    # (power gathering at the caster's feet)
    gather=(None, [stage('sigil', 0, 1, r=1.0, points=5, skip=2, motes=8), stage('implode', 0.15, 1, r=1.1, n=12, z=0.7)], box(1.7, 1.6), 12, 1800, {}),
    # (a crowd marked until the blow falls)
    mark=(None, [stage('sigil', 0, 1, r=1.8, points=7, skip=3, motes=12), stage('pillar', 0.05, 0.5, r=0.4, h=2.4, sparks=10)], box(2.8, 2.8), 13, 2400, {}),
    # (what falls, seen high over a mark)
    sky=('comet', dict(r=0.42, tail=2.0), box(2.0, 2.9), 6, 420, dict(loop=True)),
)
# (the beats that are one element's whatever the showcase's: a bolt out of the cloud, the breath's flame, the rock that rises, the ground heaving)
BEAT_ONLY = dict(
    bolt=('lightning', 'bolt', dict(h=3.4, r=1.0, forks=2, sparks=14), box(1.6, 3.8), 9, 450),
    flame=('fire', 'flames', dict(r=0.42, h=0.95, tongues=4), box(0.8, 1.3), 8, 460),
    rise=('earth', 'spikes', dict(r=0.6, h=1.8, n=5, frost=False), box(1.1, 2.2), 10, 700),
    tunnel=('earth', 'crack', dict(r=0.8, arms=4, rubble=8), box(1.9, 1.2), 9, 520),
    # (one link of the Gorgon's gaze: a small eye that opens and shuts at a head's height, no ring under it; a row of them runs from
    # her to each foe she petrifies)
    gaze=('poison', 'eye', dict(r=0.62, z=0.95, ground=0), box(1.9, 2.3), 9, 950),
)
for j, (clip, (scene, opt, canvas, n, ms, more)) in enumerate(BEATS.items()):
    for i, (el, (pal, _)) in enumerate(GROUND.items()):
        if scene:
            fx(f'beat-{clip}-{el}', scene, pal, **canvas, frames=n, ms=ms, seed=300 + 11 * j + i, ult=True, **more, **opt)
        else:
            fx(f'beat-{clip}-{el}', None, pal, **canvas, frames=n, ms=ms, seed=300 + 11 * j + i, ult=True, stages=opt, **more)
for j, (clip, (pal, scene, opt, canvas, n, ms)) in enumerate(BEAT_ONLY.items()):
    fx(f'beat-{clip}', scene, pal, **canvas, frames=n, ms=ms, seed=500 + j, ult=True, **opt)

# HIT-SPARKS (docs/notes/hit-sparks.md): what plays where a blow lands, in every element: `hit-blow-<el>`, a small sharp star of
# sparks (a plain blow, a block, a shot's burst), and `hit-cut-<el>`, two crossed strokes (a crit, a backstab). Small and quick: a
# blow is over in under 300 ms. They lie with the atlases every fight holds, so a fight loads nothing more for them.
HITS = dict(
    blow=('sparks', dict(r=0.55, n=12, z=0.5), box(1.05, 1.25), 6, 220),
    cut=('cross', dict(r=1.0, z=0.65, wide=0.44), box(1.7, 1.9), 7, 280),
)
# (a spark is at its fullest as it lands: the scene's first frames, in which it gathers, are left out, so the clip opens on its peak.
# What plays in a spark's first moment is all that is over the struck fighter at full strength)
HIT_SKIP = 3
for j, (clip, (scene, opt, canvas, n, ms)) in enumerate(HITS.items()):
    for i, (el, (pal, _)) in enumerate(GROUND.items()):
        fx(f'hit-{clip}-{el}', scene, pal, **canvas, frames=n + HIT_SKIP, skip=HIT_SKIP, ms=ms, seed=700 + 11 * j + i, glow=False, **opt)
# (a block has a shape of its own, so it reads without its word: a short bright arc in pale blue-steel, the edge a guard is held along)
fx('hit-block', 'guard', 'ice', **box(1.05, 1.25), frames=6 + HIT_SKIP - 1, skip=HIT_SKIP - 1, ms=220, seed=740, glow=False)

# SWINGS (docs/notes/swings.md): the stroke of a melee blow by its weapon, travelling to the screen's right (the renderer turns it to
# the blow): a sword's bright crescent, a club's heavy arc, a spear's straight thrust, three raking claws. Small and quick, as a hit's
# spark is, and in the atlases every fight holds.
fx('swing-blade', 'swipe', 'wind', **box(1.3, 1.3), frames=7, skip=1, ms=240, seed=760, glow=False, r=0.62, wide=0.2, bend=0.5)
fx('swing-heavy', 'swipe', 'earth', **box(1.5, 1.5), frames=8, skip=1, ms=290, seed=761, glow=False, r=0.75, wide=0.24, bend=0.6)
fx('swing-thrust', 'swipe', 'wind', **box(1.5, 1.0), frames=8, skip=2, ms=200, seed=762, glow=False, r=0.75, wide=0.1, bend=0.0)
fx('swing-claw', 'claws', 'shadow', **box(1.3, 1.5), frames=7, skip=1, ms=260, seed=763, glow=False, r=0.55, z=0.55, wide=0.1)
# A blink that strikes: the streak the blade leaves from where the fighter was to the foe (four tiles' sides long; the renderer turns
# it and fits it to the hop), in the dark of the blink's own swirl. The crossed cut on the foe is the hit's (`hit-cut-dark`).
fx('swing-dash', 'swipe', 'shadow', **box(2.5, 1.0), frames=8, skip=2, ms=220, seed=764, glow=False, r=2.0, wide=0.11, bend=0.03)
# What a fighter leaves as it falls, by its kind (`deathKind`): a burning away, a heave of dust, stone breaking, a spray of blood, motes
# of light, and the dust a skeleton's bones fall in (the bones themselves stay painted sprites).
fx('death-burn', 'burst', 'fire', **box(1.3, 1.7), frames=10, ms=700, seed=770, glow=False, r=0.55, h=0.9, balls=4, embers=10)
fx('death-thud', 'dust', 'earth', **box(1.9, 1.0), frames=9, ms=620, seed=771, glow=False, r=1.0)
fx('death-stone', 'shatter', 'bone', **box(1.6, 1.6), frames=9, ms=600, seed=772, glow=False, r=0.7, n=12, h=0.7)
fx('death-blood', 'sparks', 'blood', **box(1.3, 1.4), frames=7, ms=420, seed=773, glow=False, r=0.6, n=10, z=0.45)
fx('death-light', 'motes', 'holy', **box(1.2, 1.9), frames=10, ms=900, seed=774, glow=False, r=0.5, h=1.3, n=12, crosses=3)
fx('death-bones', 'smoke', 'bone', **box(1.3, 1.2), frames=8, ms=560, seed=775, glow=False, r=0.55, h=0.7, puffs=5)
# A gun's shot: its flash at the muzzle and the bullet with its streak (both to the screen's right, turned to the shot).
fx('shot-muzzle', 'muzzle', 'fire', **box(1.0, 0.9), frames=6, ms=200, seed=780, glow=False)
fx('shot-tracer', 'projectile', 'holy', **box(1.5, 0.6, 0.4), frames=6, ms=420, loop=True, seed=781, glow=False, r=0.07, tail=1.1)

# ---- ULT-AUDIT: what an ability IS, as a loop that stays for as long as the ability lasts (docs/notes/ult-audit.md). Spirit Guardians:
# four ghostly figures a fighter tall circling the Cleric, round and round (`paintAura` draws it on her while the aura lives). ----
# SHOTS (docs/notes/shots.md): a shot's orb in each element, its tail behind it (a loop; it flies along the screen's right and the
# renderer turns it to its heading), and the strands that run between two fighters: chain lightning's bolt, a charm's thread and
# a hex's. They lie with the atlases every fight holds.
STRAND_TILES = 2.0
for i, (el, (pal, _)) in enumerate(GROUND.items()):
    fx(f'shot-orb-{el}', 'projectile', pal, **box(1.5, 0.8, 0.5), frames=6, ms=420, loop=True, seed=800 + i, glow=False, r=0.2, tail=0.9)
fx('arc-bolt', 'strand', 'lightning', **box(STRAND_TILES / 2 + 0.2, 0.9, 0.5), frames=6, ms=420, loop=True, seed=820, glow=False, length=STRAND_TILES, kind='bolt', amp=0.2)
fx('arc-charm', 'strand', 'arcane', **box(STRAND_TILES / 2 + 0.2, 0.9, 0.5), frames=8, ms=640, loop=True, seed=821, glow=False, length=STRAND_TILES, kind='wave', amp=0.1, w=0.027)
fx('arc-hex', 'strand', 'shadow', **box(STRAND_TILES / 2 + 0.2, 0.9, 0.5), frames=8, ms=640, loop=True, seed=822, glow=False, length=STRAND_TILES, kind='wave', amp=0.09, w=0.03)

# ON-FIGHTER (docs/notes/on-fighter.md): what goes round a fighter while a status holds on it, in place of a loop drawn over its
# body: a wisp of smoke (the renderer sends a few of them circling, behind the body for the back half of the turn) and a pool of
# light at the feet. In the elements the statuses have.
for i, (el, pal) in enumerate(dict(light='holy', wind='wind', fire='fire', blood='blood', forest='forest').items()):
    fx(f'aura-wisp-{el}', 'wisp', pal, **box(1.25, 0.9, 0.4), frames=10, ms=800, loop=True, seed=80 + i, glow=False)
    fx(f'aura-pool-{el}', 'pool', pal, **box(1.5, 0.5, 0.4), frames=8, ms=1600, loop=True, seed=90 + i, glow=False, layer='ground')
# Vael's totality: the black sun that hangs over him for its eight seconds (`ULT_LASTS` in the renderer's rules).
fx('aura-eclipse', 'eclipse', 'shadow', **box(2.6, 4.4, 0.4), frames=10, ms=1200, loop=True, seed=72, glow=False, r=0.8, z=2.9)
fx('aura-spirits', 'spirits', 'wind', **box(3.3, 4.2, 0.4), frames=12, ms=1300, loop=True, seed=71, glow=False, r=1.5, n=4, tall=2.3, mode='circle', hoop=False)

# What the game ships: everything but the library's own previews.
SHIPPED = [k for k in EFFECTS if not k.startswith('lib-')]
