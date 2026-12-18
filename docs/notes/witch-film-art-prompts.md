# WITCH-FILM: the art prompts

The Frost Witch's two films ([witch-film.md](witch-film.md)) are shot in Blender on the game's own paintings. Three things in them have no
painting of their own, so something near stands in:
- **The Wildwood in winter:** the forest land's painting (`src/art/cine/land-forest.webp`, an autumn dusk) is taken to a winter night in
  code (`tools/witch-film/art.py` `_winter`) and given its depths by hand. A winter painting in three depth layers would give the glides real
  parallax and real snow on the boughs.
- **The Last Reader rising:** his foe painting (`src/art/cine/foe-forestBoss3.webp`, the Wildwood's great spirit, standing) is lifted out
  of the mist on a card. A painting of him rising, his book in his hands, would make the reveal.
- **The Reader's closed book in the snow:** a modelled book (two green boards, a block of pages, brass corners) with the frost's writing
  laid on it. A painting of it would match the game's look.

| File (under `art-source/witch-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `witch-wood-back.png`, `witch-wood-mid.png`, `witch-wood-front.png` | 1024 x 1820 each | the forest land cooled in code | every shot in the wood |
| `reader-rising.png` | 1024 x 1536 | his standing foe painting | `witch-winter`, the third shot |
| `reader-book.png` | 1024 x 1024 | the modelled book | `witch-joins`, the first shot |

`tools/eidolon-film/prep.py` takes a delivered painting in place of its stand-in by name (`src/art/eidolon-film/<name>.png`); the new names
need a line each in `tools/witch-film/art.py` and `film.py`.

## 1. The Wildwood in winter, in three depth layers

```
Paint the heart of the Wildwood in winter, at night, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/witch-film),
as THREE separate images that stack into one scene, each 1024 x 1820 upright. Output art-source/witch-film/witch-wood-back.png,
art-source/witch-film/witch-wood-mid.png and art-source/witch-film/witch-wood-front.png.
The scene: an ancient forest path running away from us between huge, mossy oaks, the same place as src/art/cine/land-forest.webp, but deep
in winter at night: snow on every bough and root, a thin hoar-frost on the bark, a pale moon through the canopy, one warm lantern on a
mossy stone at the path's side. On the trunks, the frost has formed lines of neat, slanted handwriting, as if someone had corrected the wood
in the margins (pale glowing ice-blue strokes; make them look like script, but no real or readable words).
- back (opaque): the night sky, the moon, the far hills and the path's far end through the gap in the trees.
- mid (TRANSPARENT background): the path and the middle trunks, the lantern, the snow on the ground.
- front (TRANSPARENT background): the great overhanging oak at the right and the nearest trunks and roots at the left and the foot, framing
  the view; leave the middle clear.
Style: the game's dark gothic fantasy, hand-painted, rich colour (cold blues and silver, one warm lantern), clean edges between the layers,
no text, no logos, no watermark, original work. Look at src/art/cine/land-forest.webp (the place) and src/art/crown-terrace/frost_witch.webp
(the Frost Witch's palette).
```

## 2. The Last Reader rising

```
Paint the Last Reader, the oldest spirit of the Wildwood, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/witch-film),
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/witch-film/reader-rising.png.
The same great forest spirit as src/art/cine/foe-forestBoss3.webp (antlered crown of branches, a body of bark and moss and leaves, a cloak of
oak leaves, brass armour, a twisted staff with a glowing amber lamp), full figure, rising to his full height out of a low winter mist, seen a
little from below: in both hands he holds a huge old book bound in green bark, half shut, as if about to close it for good; frost-white
writing glows faintly on its open pages; his eyes glow green; leaves and snow whirl round him. Green light from below, cold moonlight from
the upper left.
Style: the game's dark gothic fantasy, hand-painted, rich colour, clean silhouette and clean cut-out edges, no ground shadow painted in, no
text, no logos, no watermark, original work. Match src/art/cine/foe-forestBoss3.webp (the same spirit).
```

## 3. The Last Reader's book, closed in the snow

```
Paint the Last Reader's book lying closed in fresh snow for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/witch-film),
on a 1024 x 1024 canvas with a TRANSPARENT background. Output art-source/witch-film/reader-book.png.
A great old book bound in green bark and moss, with brass corners and a brass clasp shut, seen from above at a slant, lying on a small patch
of snow; across its cover, frost has written a few neat, slanted lines of handwriting in glowing ice-blue (script-like strokes, no real or
readable words); a few oak leaves and flakes of snow on it; pale dawn light from the upper right.
Style: the game's dark gothic fantasy, hand-painted, rich colour, clean cut-out edges, no text, no logos, no watermark, original work.
Look at src/art/cine/foe-forestBoss3.webp (the book at his belt) for its binding.
```
