# WARLORD-FILMS-1: the art prompts

The warlords' arrivals ([warlord-films-1.md](warlord-films-1.md)) are shot in Blender on the owner's paintings. Every warlord, every troop
and every land in them is already painted (`src/art/cine/`), but five things in the films are stand-ins from that same art:
- **The stampede's herd:** the Boar King's own painting and the two werewolves', darkened and repeated in the dust. They read as dark shapes,
  not as a herd at a gallop: no painting in the game shows a beast running.
- **The pack on the ridge:** the black and red werewolves are the alpha's and the white wolf's paintings, tinted and turned. The game has
  no painting of the black or red pack wolf.
- **The war drums' drummers:** the drums are modelled in Blender; nobody beats them (the orcs round the fire only rock to the beat).
- **The dead rising:** the skeletons and their captain are their standing paintings lifted up out of the ground.

`tools/warlord-films-1/art.py` takes a delivered painting in place of its stand-in by name (`src/art/warlord-film/<name>.png`). The sheets
need one line each in `film.py` to cut their cells and stand them in the shots.

| File (under `art-source/warlord-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `herd.png` | 3072 x 1024 (6 cells of 512 x 1024) | the Boar King and the wolves repeated in the dust | the Beast Packs' stampede |
| `pack-howl.png` | 2048 x 1536 (2 cells of 1024 x 1536) | the alpha and the white wolf, tinted | the Beast Packs' howl |
| `orc-drummer.png` | 1024 x 1536 | (nobody at the drums) | the Orc Warband's warcamp |
| `skeletons-rising.png` | 2048 x 1024 (2 cells of 1024 x 1024) | the standing skeletons lifted out of the ground | the Undead Legion's rising |

## 1. The herd at a gallop

```
Paint six charging beasts of the Beast Packs for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-film) on a
3072 x 1024 canvas with a TRANSPARENT background, each centred in its own 512 x 1024 cell, feet near the cell's foot with a small margin.
Output art-source/warlord-film/herd.png.
Cells 1-3: three great war boars of the Boar King's herd, each at a full gallop straight towards the viewer (three-quarter front view),
tusked, bristling, armoured in battered bronze plates and red rags, dust kicking up round their hooves (the dust part of the figure, not a
ground). Cell 4: a black werewolf running on all fours towards the viewer. Cell 5: a red-furred werewolf running on all fours. Cell 6: a
white werewolf mid-leap. Lit from behind by a low golden sun (a warm rim on every edge), the fronts in shadow, so they read as silhouettes
in dust. The game's dark gothic fantasy, hand-painted, rich colour, crisp clean silhouettes, no ground, no text, no logos, no watermark,
original work. Look at src/art/cine/foe-boarKing.webp, src/art/cine/foe-alphaWolf.webp and src/art/cine/foe-wolfWhite.webp for their look
and the painting style.
```

## 2. The pack howling on the ridge

```
Paint two werewolves of the Beast Packs howling at the moon for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/warlord-film) on a 2048 x 1536 canvas with a TRANSPARENT background, each in its own 1024 x 1536 cell, standing full figure with its
feet near the cell's foot. Output art-source/warlord-film/pack-howl.png.
Cell 1: a black-furred werewolf in dark leather and iron, seen from the side, head thrown back howling, arms out from its body. Cell 2: a
red-furred werewolf in the same gear, half turned away from the viewer, head raised in a howl. Both lit from behind by a cold full moon (a
silver rim on their fur), their fronts dark. The game's dark gothic fantasy, hand-painted, crisp clean silhouettes, no ground, no text, no
logos, no watermark, original work. Look at src/art/cine/foe-alphaWolf.webp (the howling alpha) and src/art/cine/foe-wolfWhite.webp for
their gear and the painting style.
```

## 3. The orc war-drummer

```
Paint an orc war-drummer of the Red Tusk for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-film) on a
1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/warlord-film/orc-drummer.png.
A huge green-skinned orc in fur and rusted iron, bare-armed, a red hand painted on his chest, both arms raised high over his head with a
heavy bone club in each fist, about to bring them down; seen from the front, a little from below, full figure, his feet at the canvas's
foot. No drum in the picture (the drum stands in front of him in the film). Lit by a bonfire from below and the left (warm orange), a red
dusk rim from behind. The game's dark gothic fantasy, hand-painted, crisp clean silhouette, no ground, no text, no logos, no watermark,
original work. Look at src/art/cine/foe-orcGrunt.webp and src/art/cine/foe-orcChieftain.webp for the orcs' look, and
src/art/war-table/army-orcs.webp for the Red Tusk's hand.
```

## 4. The dead clawing out of their graves

```
Paint two of the Undead Legion's dead clawing up out of their graves for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/warlord-film) on a 2048 x 1024 canvas with a TRANSPARENT background, each in its own 1024 x 1024 cell. Output
art-source/warlord-film/skeletons-rising.png.
Cell 1: a skeleton warrior in rusted mail and a torn blue-and-gold tabard, seen from the front, risen to the waist out of the earth, one
bony hand clawing at the ground before it, the other dragging up a notched sword, clods of earth falling off it. Cell 2: the Bone Captain
risen to his chest, his tricorne and torn cape, pointing ahead. Each figure's lower edge is a ragged line of dark earth across the cell (so
the film can stand it on the ground and lift it); everything else transparent. Lit from below by a sickly green ghost-light, a cold
moonlit rim from behind. The game's dark gothic fantasy, hand-painted, crisp clean edges, no text, no logos, no watermark, original work.
Look at src/art/cine/foe-skeleton.webp and src/art/cine/foe-boneCaptain.webp for their look and the painting style.
```
