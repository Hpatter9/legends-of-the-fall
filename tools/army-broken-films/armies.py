"""ARMY-BROKEN-FILMS (docs/notes/army-broken-films.md): each army's own look in its film, as data (pure: no Blender). One shared kit
(`kit.py`, `film.py`) shoots all nine; what makes each its own is here: its land, its warlord and how he falls, its banner (cloth, trim,
crest, shape) and how it dies, the land's air (what drifts through it) and its light.

The crest is cut from the army's own war-table piece (`src/art/war-table/army-<id>.webp`, the shield beside its warlord: `crest`, a box
as shares of the picture); the warlord is the army's last boss's painting (`src/art/cine/foe-<boss>.webp`); the land is the cine
painting of one of the army's lands (`src/sim/armies.ts`).

Falls (the warlord's, shot 1):
  topple  he sways under the last blow and goes over backwards (`side`: how far he twists as he goes), dust bursting where he lands;
  melt    he comes apart where he stands, an edge of `edge` light eating him (`way`: 'up' from his feet, 'down' from his crown, 'out'
          from his heart), and what is left of him drifts off as `air`.
Deaths (the banner's, shot 2), all a mask eating the cloth with a lit edge (`stage`/`kit.dissolve_mat`):
  burn     fire from the foot of the cloth up, flames riding the edge (`flame`: hot, mid and cool colours);
  crumble  the cloth turns to `to` (ash or stone), its weave stiffening, then falls apart in pieces from the foot;
  slash    three claw rakes open across it and the halves hang torn;
  rot      it browns and withers inward from its edges;
  snap     the pole breaks and the banner goes down into the snow.
"""

ARMIES = {
    'orcs': {
        'name': 'Orc Warband', 'word': 'Routed', 'boss': 'orcWarlord', 'boss_name': 'The Orc Warlord', 'land': 'land-warcamp',
        'crest': (0.10, 0.04, 0.62, 0.45),
        'cloth': (0.42, 0.05, 0.03), 'trim': (0.12, 0.09, 0.07), 'shape': 'ragged',
        'fall': {'kind': 'topple', 'side': 0.35, 'dust': (0.35, 0.25, 0.18)},
        'death': {'kind': 'burn', 'way': 'up', 'edge': (1.0, 0.45, 0.08), 'flame': ((1.0, 0.55, 0.12), (0.95, 0.2, 0.01), (0.35, 0.02, 0.0))},
        'air': 'embers', 'sky': (0.012, 0.005, 0.003), 'fog': (0.7, 0.35, 0.2), 'key': (1.0, 0.55, 0.3), 'rim': (1.0, 0.35, 0.1),
        'ground': (0.05, 0.035, 0.025), 'tint': (1.0, 0.75, 0.6),
    },
    'undead': {
        'name': 'Undead Legion', 'word': 'Laid to rest', 'boss': 'lichKing', 'boss_name': 'The Lich King', 'land': 'land-graveyard',
        'crest': (0.12, 0.03, 0.53, 0.55),
        'cloth': (0.11, 0.07, 0.16), 'trim': (0.55, 0.52, 0.45), 'shape': 'tattered',
        'fall': {'kind': 'melt', 'way': 'down', 'edge': (0.45, 1.0, 0.6), 'air': (0.55, 0.6, 0.55)},
        'death': {'kind': 'crumble', 'to': (0.32, 0.31, 0.29), 'edge': (0.5, 1.0, 0.6)},
        'air': 'motes', 'sky': (0.002, 0.005, 0.006), 'fog': (0.4, 0.55, 0.5), 'key': (0.55, 0.8, 1.0), 'rim': (0.35, 1.0, 0.55),
        'ground': (0.025, 0.03, 0.028), 'tint': (0.75, 0.9, 0.9),
    },
    'beasts': {
        'name': 'Beast Packs', 'word': 'Dispersed', 'boss': 'boarKing', 'boss_name': 'The Boar King', 'land': 'land-plains',
        'crest': (0.06, 0.02, 0.56, 0.45),
        'cloth': (0.30, 0.17, 0.08), 'trim': (0.62, 0.45, 0.2), 'shape': 'hide',
        'fall': {'kind': 'topple', 'side': -0.6, 'dust': (0.45, 0.38, 0.25)},
        'death': {'kind': 'slash', 'edge': (0.9, 0.85, 0.7)},
        'air': 'grass', 'sky': (0.006, 0.006, 0.012), 'fog': (0.55, 0.5, 0.6), 'key': (1.0, 0.8, 0.55), 'rim': (0.6, 0.65, 1.0),
        'ground': (0.06, 0.06, 0.03), 'tint': (0.95, 0.9, 0.95),
    },
    'wildwood': {
        'name': 'The Wildwood', 'word': 'Trimmed', 'boss': 'forestBoss3', 'boss_name': 'The Grove Spearlord', 'land': 'land-forest',
        'crest': (0.06, 0.02, 0.52, 0.48),
        'cloth': (0.11, 0.22, 0.07), 'trim': (0.55, 0.4, 0.15), 'shape': 'leaf',
        'fall': {'kind': 'topple', 'side': 0.5, 'dust': (0.25, 0.3, 0.12)},
        'death': {'kind': 'rot', 'to': (0.2, 0.12, 0.05), 'edge': (0.9, 0.55, 0.1)},
        'air': 'leaves', 'sky': (0.004, 0.008, 0.004), 'fog': (0.45, 0.6, 0.35), 'key': (1.0, 0.75, 0.4), 'rim': (0.6, 1.0, 0.45),
        'ground': (0.03, 0.04, 0.02), 'tint': (0.9, 1.0, 0.85),
    },
    'labyrinth': {
        'name': 'The Labyrinth', 'word': 'Solved', 'boss': 'minotaurChampion', 'boss_name': 'The Minotaur Champion', 'land': 'land-temple',
        'crest': (0.06, 0.03, 0.51, 0.62),
        'cloth': (0.40, 0.25, 0.08), 'trim': (0.12, 0.08, 0.05), 'shape': 'square',
        'fall': {'kind': 'topple', 'side': -0.25, 'dust': (0.5, 0.45, 0.35), 'stone': True},
        'death': {'kind': 'crumble', 'to': (0.36, 0.34, 0.3), 'edge': (0.4, 1.0, 0.55)},
        'air': 'dust', 'sky': (0.008, 0.006, 0.01), 'fog': (0.6, 0.5, 0.45), 'key': (1.0, 0.7, 0.45), 'rim': (0.4, 1.0, 0.6),
        'ground': (0.07, 0.06, 0.045), 'tint': (1.0, 0.9, 0.85),
    },
    'ogres': {
        'name': 'Ogre Clans', 'word': 'Sent home', 'boss': 'hornedOgre', 'boss_name': 'The Horned Ogre', 'land': 'vista-highlands',
        'crest': (0.04, 0.04, 0.42, 0.58),
        'cloth': (0.10, 0.14, 0.22), 'trim': (0.45, 0.35, 0.25), 'shape': 'ragged',
        'fall': {'kind': 'topple', 'side': 0.15, 'dust': (0.85, 0.9, 1.0)},
        'death': {'kind': 'snap', 'edge': (0.9, 0.95, 1.0)},
        'air': 'snow', 'sky': (0.01, 0.014, 0.025), 'fog': (0.45, 0.55, 0.75), 'key': (0.85, 0.9, 1.0), 'rim': (1.0, 0.7, 0.4),
        'ground': (0.16, 0.18, 0.24), 'tint': (0.9, 0.95, 1.05),
    },
    'infernal': {
        'name': 'Infernal Host', 'word': 'Cast down', 'boss': 'demonLord', 'boss_name': 'The Demon Lord', 'land': 'land-volcano',
        'crest': (0.04, 0.13, 0.43, 0.66),
        'cloth': (0.06, 0.015, 0.015), 'trim': (0.5, 0.08, 0.03), 'shape': 'tattered',
        'fall': {'kind': 'melt', 'way': 'up', 'edge': (1.0, 0.25, 0.05), 'air': (1.0, 0.3, 0.05)},
        'death': {'kind': 'burn', 'way': 'out', 'edge': (1.0, 0.28, 0.05), 'flame': ((1.0, 0.62, 0.22), (0.9, 0.12, 0.02), (0.3, 0.0, 0.04))},
        'air': 'embers', 'sky': (0.015, 0.003, 0.002), 'fog': (0.8, 0.25, 0.1), 'key': (1.0, 0.4, 0.2), 'rim': (1.0, 0.2, 0.05),
        'ground': (0.03, 0.012, 0.01), 'tint': (1.0, 0.7, 0.6),
    },
    'yokai': {
        'name': 'Yokai Night Parade', 'word': 'Concluded', 'boss': 'oniKing', 'boss_name': 'The Oni King', 'land': 'land-shrine',
        'crest': (0.06, 0.03, 0.52, 0.70),
        'cloth': (0.80, 0.74, 0.62), 'trim': (0.55, 0.05, 0.04), 'shape': 'nobori',
        'fall': {'kind': 'melt', 'way': 'up', 'edge': (0.3, 0.6, 1.0), 'air': (0.35, 0.65, 1.0)},
        'death': {'kind': 'burn', 'way': 'up', 'edge': (0.35, 0.7, 1.0), 'flame': ((0.6, 0.85, 1.0), (0.15, 0.4, 1.0), (0.05, 0.05, 0.4))},
        'air': 'petals', 'sky': (0.004, 0.005, 0.014), 'fog': (0.5, 0.55, 0.85), 'key': (1.0, 0.65, 0.4), 'rim': (0.4, 0.6, 1.0),
        'ground': (0.03, 0.03, 0.04), 'tint': (0.9, 0.9, 1.05),
    },
    'golems': {
        'name': 'Golem Forge', 'word': 'Cooling', 'boss': 'forgeTitan', 'boss_name': 'The Forge Titan', 'land': 'land-forge',
        'crest': (0.06, 0.03, 0.58, 0.55),
        'cloth': (0.10, 0.10, 0.11), 'trim': (0.6, 0.42, 0.15), 'shape': 'plate',
        'fall': {'kind': 'topple', 'side': -0.4, 'dust': (0.3, 0.27, 0.25), 'cool': True},
        'death': {'kind': 'crumble', 'to': (0.06, 0.06, 0.065), 'edge': (1.0, 0.5, 0.1), 'hot': True},
        'air': 'sparks', 'sky': (0.006, 0.006, 0.01), 'fog': (0.6, 0.45, 0.35), 'key': (1.0, 0.55, 0.25), 'rim': (0.4, 0.7, 1.0),
        'ground': (0.04, 0.035, 0.03), 'tint': (1.0, 0.85, 0.75),
    },
}

ORDER = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']

# (the three shots' lengths, seconds; the same for every army, so the nine sit together as a set)
FALL, BANNER, TABLE = 2.5, 2.25, 2.75
