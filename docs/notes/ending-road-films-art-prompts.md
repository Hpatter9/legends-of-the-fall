# ENDING-ROAD-FILMS: the art prompts

The ending's and the Long Road's films ([ending-road-films.md](ending-road-films.md)) are shot in Blender on the owner's paintings. Where a
shot needed a painting the game does not have, a stand-in from the game's own art was used:
- **The keep at dawn:** the key art of the Last Keep (`src/art/cine/key-last-keep.webp`), a dusk painting, tinted from night blue to gold
  in the shot. One flat picture gives no parallax of its own, and a tint is not a sunrise.
- **The dawn sky behind the heroes and the king:** the top of the plains vista (`src/art/vista/plains.webp`), cut above its battlefield.
- **The Ogre Clans' highlands:** the ruins land (`src/art/cine/land-ruins.webp`): the highlands have no land painting of the cinematic kind.
- **The road into the unknown:** the plains land, darkened behind the fog.

| File (under `art-source/ending-road-films/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `keep-dawn-back.png`, `keep-dawn-mid.png`, `keep-dawn-front.png` | 1024 x 1820 each | the dusk key art, tinted | the ending: the siege lifted, and dawn over the keep |
| `dawn-sky.png` | 1820 x 1024 | the plains vista's sky | the ending: the heroes on the walls, the king |
| `land-highlands.png` | 1024 x 1536 | the ruins land | the Long Road: the Ogre Clans' land |
| `road-beyond.png` | 1024 x 1820 | the plains land, darkened | the Long Road: its last shot, the road into the dark |

`tools/ending-road-films/art.py` takes a delivered painting in place of its stand-in by name (`src/art/ending-road-films/<name>.png`:
`keep`, `sky`, `land-highlands`; the layers and `road-beyond` need a line each in `films.py`), so once one is cut and copied there the films
use it.

## 1. The Last Keep at dawn, in three layers

```
Paint the Last Keep at sunrise for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ending-road-films), as THREE separate
upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them. Output
art-source/ending-road-films/keep-dawn-back.png, keep-dawn-mid.png and keep-dawn-front.png.
BACK (opaque, no transparency): the sky at the moment of sunrise, gold low down and rose and pale blue higher, torn clouds lit from beneath,
far blue mountains, and the great gothic keep on its crag in the upper half, its spires and banners catching the first gold light on the
side facing the sun, its windows still glowing warm from the night.
MID (transparent background): only the hill below the keep: the winding road climbing it past lanterns and waystones, pines and rocks, a
thin mist in the hollows lit gold; nothing in front of it, transparent where the back shows.
FRONT (transparent background): only the battlefield nearest the viewer across the bottom quarter: trampled mud, the last embers of camp
fires smoking, broken stakes and a fallen siege ladder, a torn black banner in the mud; everything else transparent.
Style: the game's dark gothic fantasy turning to hope, hand-painted, gilded brass and gold trim, rich colour, clean edges on every cut-out
part, no text, no logos, no watermark, original work. Look at src/art/cine/key-last-keep.webp (the keep, the road and the hill: keep their
shapes) and src/art/war-table/keep-5.webp (the keep at its greatest).
```

## 2. The dawn sky from the walls

```
Paint the sky and land seen from the battlements of a great castle at sunrise, for Legends of the Last Keep (hpatter9/legends-of-the-fall,
branch art/ending-road-films). Output art-source/ending-road-films/dawn-sky.png, 1820 x 1024, opaque. No castle and no figures in it:
only what lies beyond the walls: a wide valley of fields, woods and a river under thinning mist, low hills folding away to blue mountains,
and a huge sky of sunrise, the sun just risen at the left third, gold and rose clouds, a few birds far off. The lowest fifth plain and soft
(it sits behind the battlements). Style: hand-painted dark gothic fantasy in its morning, rich warm colour, painterly, the same hand as the
game's other paintings, no text, no logos, no watermark, original work. Look at src/art/vista/plains.webp (the stand-in) and
src/art/cine/land-plains.webp for the palette and brushwork.
```

## 3. The highlands, the Ogre Clans' land

```
Paint the highlands, the Ogre Clans' land, as a land painting for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ending-road-films). Output art-source/ending-road-films/land-highlands.png, 1024 x 1536, upright, opaque. A rough road climbing
between moorland and grey crags, standing stones and cairns hung with bone charms and furs, a clan's crude palisade with horned skulls and
smoking fires on a ridge, a waterfall down black rock, heather and gorse, a stormy dusk sky with a rim of red sun. The road runs from the
bottom middle up into the distance, as every land painting's does. Style: the game's dark gothic fantasy, hand-painted, rich colour, warm
lantern light against cold rock, no text, no logos, no watermark, original work. Look at src/art/cine/land-warcamp.webp and
src/art/cine/land-ruins.webp (two of the set it joins: match their framing and their road) and src/art/vista/highlands.webp (the land
from above).
```

## 4. The road beyond

```
Paint the Long Road going on into the unknown, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ending-road-films).
Output art-source/ending-road-films/road-beyond.png, 1024 x 1820, upright, opaque. Seen from a rise at dusk: a road winding away across
dark country towards a horizon lost in fog, standing waystones along it with runes glowing gold, the nearer ones bright, the far ones only
sparks, then none; strange shapes half seen in the far mist (a broken tower, a great tree, a far mountain with a light at its top); a
deep blue sky with the first stars and a thin moon. The road runs from the bottom middle up into the distance. Style: the game's dark
gothic fantasy, hand-painted, a sense of a long journey and of the unknown, rich colour, no text, no logos, no watermark, original work.
Look at src/art/long-road/waystone-arrival.webp and src/art/long-road/waystone-lit.webp (the waystones), src/art/long-road/scroll.webp (the
road's map).
```
