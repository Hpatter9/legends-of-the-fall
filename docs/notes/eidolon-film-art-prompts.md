# EIDOLON-FILM: the art prompts

The prototype films of Askel's chain ([eidolon-film.md](eidolon-film.md)) are shot in Blender on the owner's paintings, each a card at its
depth in a 3D scene. Where a shot needed a painting the game does not have, a stand-in from the game's own art was used:
- **The Sanctum:** the Rookery hall's single painting (`src/art/hall/sanctum.png`). One flat picture gives no parallax of its own.
- **The Summoner:** the pixel-art Summoner sheet (`src/art/hall/summoner-active.png`).
- **The kennels:** the autumn land (`src/art/cine/land-autumn.webp`), with fires and black timbers made in Blender.
- **The three pieces:** simple 3D shapes.

These prompts ask for the paintings that would replace them. The scene paintings are in **layers** (back, middle, front, the nearer ones
see-through), so the camera moving past them gives the depth a film needs.

| File (under `art-source/eidolon-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `sanctum-back.png`, `sanctum-mid.png`, `sanctum-front.png` | 1024 x 1820 each | the Rookery hall painting | the prologue and the binding |
| `summoner.png` | 1024 x 1536 | the pixel Summoner | the prologue |
| `kennels-back.png`, `kennels-mid.png`, `kennels-front.png` | 1024 x 1820 each | the autumn land | the trial (The Kennel Fires) |
| `askel-pieces.png` | 1536 x 512 (3 cells of 512) | the 3D stand-ins | the binding, and the trial's last shot |
| `askel-rising.png` | 1024 x 1536 | Askel's leaping figure | the prologue's rise and the binding |
| `ravi.png` | 1024 x 1536 | (no hero is shown yet) | the trial: the hero facing the Ash-Mane |

`tools/eidolon-film/prep.py` takes a delivered painting in place of its stand-in by name (`src/art/eidolon-film/<name>.png`), so once one is
cut and copied there the films use it with no code change. The layer splits need one line each in `film.py`.

## 1. The Sanctum at night, in three layers

```
Paint the inside of a gothic sanctum at night for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film), as THREE
separate upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them. Output
art-source/eidolon-film/sanctum-back.png, sanctum-mid.png and sanctum-front.png.
BACK (opaque, no transparency): the far end of the hall: a raised stone altar on steps, a great rose window of green glass above it lit
faintly from outside, hanging rings of gilded brass, green glints, deep shadows, the vault lost in darkness; the floor of the far aisle
running to the bottom edge.
MID (transparent background): only the hall's middle depth: two rows of tall dark stone pillars receding along the aisle, iron braziers on
stems between them with low fires, their warm light on the pillars' near faces; nothing behind them (transparent where the back shows).
FRONT (transparent background): only what is nearest the viewer: the edges of two huge pillars at the left and right borders and the worn
flagstones of the floor across the bottom fifth, a few cracks in them with a faint orange glow deep inside; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, green and gold against near-black, clean edges on every
cut-out part, no text, no logos, no watermark, original work. Look at src/art/hall/sanctum.png and src/art/cine/land-temple.webp for the
hall's look and palette.
```

## 2. The Summoner, painted

```
Paint the Summoner, keeper of the old pacts, standing full figure for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/summoner.png.
A tall robed priestess in deep green and cream robes with gold embroidery and emerald clasps, her face shadowed under a deep hood, one hand
raised palm out as if feeling heat from below, the other holding a tall gilded staff topped by a crescent and a green crystal. Three-quarter
view facing left, feet at the bottom of the canvas with a little margin, the whole figure inside the canvas, lit from below by warm orange
firelight and from behind by a cool green rim light. Hand-painted dark gothic fantasy (not pixel art), crisp clean silhouette, no ground,
no shadow on the ground, no text. Look at src/art/hall/summoner-active.png for her costume and src/art/heroes/cleric.webp for the
painting style.
```

## 3. The burning kennels at dusk, in three layers

```
Paint the old kennels of the first kings burning on a hill at dusk for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), as THREE separate upright images of 1024 x 1820 each, the same scene split by depth. Output
art-source/eidolon-film/kennels-back.png, kennels-mid.png and kennels-front.png.
BACK (opaque): a blood-red autumn sky at dusk over rolling hills and distant mountains, dark woods, columns of smoke rising and leaning in
the wind, the far ridge lit from below by fire.
MID (transparent background): only the ridge of the hill across the middle: the black, charred timber frames of long kennel sheds and
broken palisade posts, burning with tall orange fires that have burned for three hundred years, sparks rising; nothing above the smoke
line (transparent).
FRONT (transparent background): only the nearest ground across the bottom quarter: scorched earth, fallen red leaves, a snapped iron
chain and a few glowing embers; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, rich reds and orange against black, clean edges on every cut-out part, no figures,
no text, no logos, no watermark, original work. Look at src/art/cine/land-autumn.webp and src/art/cine/land-volcano.webp for the palette.
```

## 4. Askel's three pieces

```
Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/askel-pieces.png.
LEFT, the Ember of his Heart: a fist-sized coal, black and cracked, glowing orange-gold from inside, a few sparks.
MIDDLE, the Kennel Collar: a heavy old iron collar for a huge hound, scorched black, studded, its brass buckle stamped with a crowned
crest, warm as a hearth-stone (a faint red glow at its edges).
RIGHT, the Kennel Bell: a small bronze hand bell, worn and dented, on a loop of old leather.
Each seen from the front, slightly from above, the same size in its cell. Hand-painted dark gothic fantasy, crisp edges, readable at 96 px,
no ground, no shadow, no text. Look at src/art/eidolons/askel-card.webp for the colours.
```

## 5. Askel rising

```
Paint Askel, the Cinderhound, rising for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film) on a 1024 x 1536
upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/askel-rising.png.
A colossal wolf-hound of black cracked stone and living fire, rearing upright on its hind legs out of a pit of flame, chest towards the
viewer, head thrown back in a howl, eyes burning gold, its mane a mass of orange flame streaming upwards, embers torn from its fur; the
flames of the pit at the bottom edge fading to transparent. Lit from below by its own fire. Hand-painted dark gothic fantasy, the same
creature as src/art/eidolons/askel-figure.webp and src/art/eidolons/askel-card.webp, crisp silhouette, no ground, no text.
```

## 6. Ravi, facing the Ash-Mane

```
Paint Ravi, the young fire wizard, standing full figure for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film) on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/ravi.png.
Seen from behind and to one side (three-quarter back view) so the viewer looks past him, facing into the distance on the right, staff
raised and burning, red coat and wide hat whipping in a hot wind, rim-lit orange by fires ahead of him. Feet at the bottom of the canvas,
the whole figure inside. Hand-painted dark gothic fantasy, crisp silhouette, no ground, no text. Look at src/art/heroes/wizard.webp for his
look.
```
