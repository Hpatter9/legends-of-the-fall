# WARLORD-FILMS-2: the art prompts

The warlords' arrival films for the Wildwood, the Labyrinth and the Ogre Clans ([warlord-films-2.md](warlord-films-2.md)) are shot in
Blender on the game's own paintings, each a card at its depth in a 3D set, with the roots, walls, maze, rocks, snow and fires modelled.
Where a shot needed a painting the game does not have, a stand-in from the game's own art was used:
- **The mire:** the swamp land's one painting (`src/art/cine/land-swamp.webp`). One flat picture gives no parallax of its own.
- **The highlands at night:** the highlands have no land painting; the snow land (`src/art/cine/land-snow.webp`) stands in.
- **The petrified hero:** a minotaur of the maze (`src/art/cine/foe-mazeMino1.webp`) turned grey.
- **The three warlords:** their standing portraits (`src/art/cine/foe-forestBoss3.webp`, `foe-minotaurChampion.webp`,
  `foe-hornedOgre.webp`). They read well, but each film's last shot is the warlord's reveal, and a pose made for that moment would lift it.

`tools/warlord-films-2/kit.py` takes a delivered painting in place of its stand-in by name (`src/art/warlord-films/<name>.png`), so once one
is cut and copied there the films use it with no code change. The mire's three layers need one line each in `films.py`.

| File (under `art-source/warlord-films/`) | Canvas | Replaces (its name in `kit.py`) | Used in |
| --- | --- | --- | --- |
| `mire-back.png`, `mire-mid.png`, `mire-front.png` | 1024 x 1820 each | the swamp land (`swamp`) | the Wildwood's first shot |
| `highlands.png` | 1024 x 1536 | the snow land (`highlands`) | all three of the Ogre Clans' shots |
| `statue.png` | 1024 x 1536 | the greyed minotaur (`statue`) | the Labyrinth's corridor |
| `spearlord.png` | 1024 x 1536 | the Grove Spearlord's portrait (`spearlord`) | the Wildwood's reveal |
| `champion.png` | 1024 x 1536 | the Minotaur Champion's portrait (`champion`) | the Labyrinth's reveal |
| `horned.png` | 1024 x 1536 | the Horned Ogre's portrait (`horned`) | the Ogre Clans' reveal |

## 1. The mire at dusk, in three layers

```
Paint a haunted forest mire at dusk for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-films), as THREE
separate upright images of 1024 x 1820 each, the same scene split by depth so a camera can glide between them. Output
art-source/warlord-films/mire-back.png, mire-mid.png and mire-front.png.
BACK (opaque, no transparency): the far mire: still black water to the horizon, drowned ruins of a green-and-gold shrine half sunk in it,
huge old trees with hanging moss, shafts of gold light falling through a green-gold haze, a few green will-o'-the-wisps; the water's edge
two thirds of the way down, the black water running to the bottom edge.
MID (transparent background): only the middle depth: gnarled roots arching out of the water and back into it, two or three moss-hung trunks,
the green-gold haze lying low between them; transparent wherever the back should show.
FRONT (transparent background): only what is nearest the viewer: the dark edges of two great trunks at the left and right borders, ropes of
hanging moss from the top edge, a root breaking the water across the bottom; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, rich greens and old gold against near-black, gilded details on the ruins, clean edges on
every cut-out part, no figures, no text, no logos, no watermark, original work. Look at src/art/cine/land-swamp.webp and
src/art/cine/land-forest.webp for the look and palette.
```

## 2. The highlands at night

```
Paint the highlands of the Ogre Clans on a winter night for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-films),
on a 1024 x 1536 upright canvas, opaque. Output art-source/warlord-films/highlands.png.
A wide valley between snowy crags under a deep blue night sky with a low band of dying orange at the horizon and snow falling; down the
valley floor the ogre clans' great bonfires burn one after another into the distance, each with a ring of crude hide tents and totem poles of
skulls and horns, smoke leaning in the wind; a broken stone tower on a ridge at the left. The near foreground (the bottom third) is open,
trampled snow with a few boulders, empty, so figures can be stood on it. Cold blues and silvers, the fires the only warm light.
Style: the game's dark gothic fantasy, hand-painted, gilded and brass accents where there is metal, no figures, no text, no logos, no
watermark, original work. Look at src/art/cine/land-snow.webp and src/art/vista/highlands.webp for the land and palette.
```

## 3. A hero turned to stone

```
Paint a hero of the Last Keep turned to stone by a gorgon's gaze, standing full figure, for Legends of the Last Keep
(hpatter9/legends-of-the-fall, branch art/warlord-films), on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output
art-source/warlord-films/statue.png.
An armoured knight caught mid-stride with a raised shield and his sword half drawn, his face turned aside in fear, all of him grey weathered
stone: cracks across the armour, moss in the joints, a chipped shield rim, dust on the shoulders. Three-quarter view facing right, feet at the
bottom with a little margin, lit from the right by warm torchlight. Hand-painted dark gothic fantasy, crisp clean silhouette, no ground, no
shadow on the ground, no text. Look at src/art/heroes/knight.webp for the armour and src/art/cine/foe-gorgonQueen.webp for the style.
```

## 4. The Grove Spearlord, stepping out of the roots

```
Paint the Grove Spearlord, warlord of the Wildwood, full figure, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/warlord-films), on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/warlord-films/spearlord.png.
The same warrior as src/art/cine/foe-forestBoss3.webp (antlered helm of bark, leaf-mail cloak, ash spear with a glowing gold head), seen a
little from below, stepping forward out of a tangle of roots that still cling to his legs and cloak, the spear raised high in his right hand
with its head blazing gold, fireflies streaming to it, his eyes glowing green-gold under the helm. Lit from above by a shaft of gold light
and from behind by a green rim light. Feet at the bottom with a little margin. Hand-painted dark gothic fantasy, crisp clean silhouette, no
ground, no text.
```

## 5. The Minotaur Champion, stamping

```
Paint the Minotaur Champion, warlord of the Labyrinth, full figure, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/warlord-films), on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/warlord-films/champion.png.
The same champion as src/art/cine/foe-minotaurChampion.webp (bronze plate, red and gold sash, great double-bladed axe), seen from low in
front, one hoof stamping down so dust bursts from under it, head lowered with the horns forward, breath steaming from the nostrils, the axe
held across his body in both hands. Lit by a ring of torches behind him (warm rim light on the horns and shoulders) and warm light from
the front left. Feet at the bottom with a little margin. Hand-painted dark gothic fantasy, crisp clean silhouette, no ground, no text.
```

## 6. The Horned Ogre, striding out of the blizzard

```
Paint the Horned Ogre, warlord of the Ogre Clans, full figure, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/warlord-films), on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/warlord-films/horned.png.
The same ogre as src/art/cine/foe-hornedOgre.webp (great curled horns, furs and iron plates, a spiked club, skulls on the belt), huge and
seen from low, mid-stride towards the viewer with snow caked on his furs and shoulders, the club dragging, his breath steaming; lit hard
from behind by a bonfire (an orange rim round the whole silhouette) and from the front by a dimmer warm glow, so he reads first as a
silhouette. Feet at the bottom with a little margin. Hand-painted dark gothic fantasy, crisp clean silhouette, no ground, no text.
```
