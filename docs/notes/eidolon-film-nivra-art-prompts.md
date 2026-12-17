# EIDOLON-FILM-Nivra: the art prompts

Nivra's three films ([eidolon-film-nivra.md](eidolon-film-nivra.md)) are shot in Blender on the owner's paintings, as Askel's are
([eidolon-film.md](eidolon-film.md)). Where a shot needed a painting the game does not have, the closest painting it does have stands in,
or a modelled object does:
- **The frost-bitten hunter:** his quest face (`src/art/quests/hunter-face.png`, 128 px), shown only as a small portrait in a ring of
  frost beside his words. A painted figure would let him stand on the road in the prologue's first shot.
- **The Glass Mere:** the snow land's painting (`src/art/cine/land-snow.webp`) cut to its peaks for the far shore, with the ice, the
  water, the mist and the shards made in Blender. One flat picture gives no depth of its own.
- **The three pieces** (the Rime Scale, the Mere-Pearl, the Held Breath): modelled, shaded and lit in Blender (a ridged scale of clear
  blue ice, a black pearl with a slow blue swirl inside, a glass phial with frost-mist in it and a cork). They read, but a painting
  would match the game's icons.
- **Nivra rising, and Nivra over the altar:** her one cut-out figure (`src/art/eidolons/nivra-figure.webp`), lifted on a card. It is
  the same pose in both films.
- **Ayame:** her hero portrait's face (`src/art/heroes/kunoichi-portrait.webp`) in the quote's ring. No hero is seen facing the wyrm.

| File (under `art-source/eidolon-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `nivra-hunter.png` | 1024 x 1536 | the 128 px quest face | the prologue (the road, his words) |
| `nivra-mere-back.png`, `nivra-mere-mid.png`, `nivra-mere-front.png` | 1024 x 1820 each | the snow land's peaks | the prologue's mere and the trial |
| `nivra-pieces.png` | 1536 x 512 (3 cells of 512) | the modelled scale, pearl and phial | the binding |
| `nivra-rising.png` | 1024 x 1536 | her one figure | the trial's rise and the binding's waking |
| `nivra-ayame.png` | 1024 x 1536 | (no hero is shown yet) | the trial: the answer |

`tools/eidolon-film/prep.py` takes a delivered painting in place of its stand-in by name (`src/art/eidolon-film/<name>.png`), so once one is
cut and copied there the films can use it; the new names need one line each in `tools/eidolon-film/nivra/art.py` and `film.py`.

## 1. The frost-bitten hunter

```
Paint the frost-bitten hunter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1024 x 1536
upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/nivra-hunter.png.
A northern hunter, full figure, standing three-quarters to the viewer in knee-deep snow, a heavy fur cloak white with rime, a longbow
unstrung over his shoulder and a quiver of grey-fletched arrows; a weathered, bearded face, frost in the beard and on the brows, his breath
a faint white cloud; a wolf-pelt hood thrown back; leather and iron, worn and patched. He looks off to the left, uneasy, as a man who has
seen a pack flee something. Cold blue moonlight from the upper left, a warm torch-glow touching his right side.
Style: the game's dark gothic fantasy, hand-painted, rich colour, clean silhouette and clean cut-out edges, no ground shadow painted in, no
text, no logos, no watermark, original work. The face must match src/art/quests/hunter-face.png (the same man). Look at
src/art/eidolons/nivra-figure.webp and src/art/cine/land-snow.webp for the palette.
```

## 2. The Glass Mere at the blue hour, in three layers

```
Paint the Glass Mere for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra), as THREE separate upright
images of 1024 x 1820 each, the same scene split by depth so a camera can glide between them. Output art-source/eidolon-film/
nivra-mere-back.png, nivra-mere-mid.png and nivra-mere-front.png.
BACK (opaque, no transparency): a great frozen lake at the blue hour under jagged snowy peaks, the sky deep blue going to a thin band of
pale green-white at the horizon, a few stars; the far ice black and glassy, a long pale sheen of sky across it; a ruined watchtower on the
far shore; mist lying low on the ice; the ice running to the bottom edge.
MID (transparent background): only the middle depth: a ring of tall broken ice shards standing up out of the lake, clear blue and white,
frost on their edges, round a dark hole broken open in the ice where black water moves; everything behind them transparent.
FRONT (transparent background): only what is nearest the viewer: a near shelf of cracked ice across the bottom fifth, snow drifted on it,
long white cracks running away from the viewer, two small shards at the left and right edges; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, cold blue-white palette with deep midnight shadows, clean edges on every cut-out part,
no text, no logos, no watermark, original work. Look at src/art/cine/land-snow.webp and src/art/eidolons/nivra-figure.webp for the land
and the palette.
```

## 3. Nivra's three pieces

```
Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/nivra-pieces.png.
LEFT, the Rime Scale: one great scale shed by an ice wyrm, a curved teardrop of clear blue ice as wide as a shield, ridged, white frost
along its edge, a faint light inside it. MIDDLE, the Mere-Pearl: a black pearl the size of a fist, glossy, a slow swirl of blue light
deep inside it, a small sheen of cold white on its top. RIGHT, the Held Breath: a slim glass phial stoppered with an old cork and wax, full
of white frost-mist that seems to move, rime crawling up the outside of the glass.
Lit from the upper left by cold white light, a little blue glow from each. Style: the game's dark gothic fantasy, hand-painted, clean
cut-out edges, no shadows painted under them, no text, no logos, no watermark, original work. Look at src/art/eidolons/nivra-figure.webp
for the ice's look and src/art/items/ for the game's item painting style.
```

## 4. Nivra rising

```
Paint Nivra, the Rime Wyrm, rising for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1024 x
1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/nivra-rising.png.
The same ice wyrm as src/art/eidolons/nivra-figure.webp, seen from low and in front, her long body rising straight up out of black water
(cut off at the bottom edge, where the water would be), her head high and turned down towards the viewer, jaws a little open, white breath
pouring from them; water sheeting and dripping off her crystal scales and freezing as it falls; frost-light in her eyes.
Style: the game's dark gothic fantasy, hand-painted, cold blue-white palette, clean cut-out edges, no text, no logos, no watermark,
original work. She must be recognisably the same creature as src/art/eidolons/nivra-figure.webp and nivra-card.webp.
```

## 5. Ayame facing the wyrm

```
Paint Ayame, the kunoichi, from behind for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-nivra) on a 1024
x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/nivra-ayame.png.
The same heroine as src/art/heroes/kunoichi-portrait.webp, seen from behind and a little to one side, standing her ground on ice, her red
scarf and dark hair blown back towards the viewer by a freezing wind, a kunai in each lowered hand, frost forming on her shoulders; her
face just visible in profile, set and unafraid, looking up at something huge above and ahead of her.
Cold blue light from in front of her (from the wyrm), rimming her edges white. Style: the game's dark gothic fantasy, hand-painted, rich
colour, clean cut-out edges, no ground shadow, no text, no logos, no watermark, original work.
```
