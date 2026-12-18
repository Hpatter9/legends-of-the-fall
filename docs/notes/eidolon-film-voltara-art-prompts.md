# EIDOLON-FILM, Voltara: the art prompts

Voltara's three films ([eidolon-film-voltara.md](eidolon-film-voltara.md)) are shot in Blender on the owner's paintings, like Askel's
([eidolon-film-art-prompts.md](eidolon-film-art-prompts.md)). Where a shot needed a painting the game does not have, the closest painting it
does have stands in, or the thing is modelled:
- **The Lightning Heights:** the crystal land (`src/art/cine/land-crystal.webp`), a cavern, with a storm sky of cloud cards laid over its
  roof and crystals modelled on wet rock in front of it. The trial is meant to be under the open sky.
- **Voltara's three pieces:** modelled and textured in Blender (a copper coil, a white enamel clock-face with Roman hours painted for it, a
  blown-glass flask with a storm inside). They read well; a painting would match the game's hand better.
- **Voltara stepping down:** her one painting (`src/art/eidolons/voltara-figure.webp`, arms raised), lowered down a bolt.
- **Kwame in the storm:** his painting (`src/art/heroes/knight-portrait.webp`), dry and sunlit, graded into the rain.

The Summoner and the Sanctum are already asked for in Askel's prompts (`summoner.png`, `sanctum-*.png`) and serve these films too.

| File (under `art-source/eidolon-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `heights-back.png`, `heights-mid.png`, `heights-front.png` | 1024 x 1820 each | the crystal cavern | the trial (all five shots) |
| `voltara-pieces.png` | 1536 x 512 (3 cells of 512) | the modelled coil, clock-face and glass | the binding's first shots |
| `voltara-descending.png` | 1024 x 1536 | her arms-raised figure | the binding's descent, the trial's last shot |
| `kwame-storm.png` | 1024 x 1536 | the knight's sunlit portrait | the trial: Kwame answering her, the strike |

`tools/eidolon-film/voltara/vprep.py` reads paintings through the shared `prep.py`, which takes a delivered painting in place of its
stand-in by name (`src/art/eidolon-film/<name>.png`): `kwame-storm` and `voltara-descending` need only their key changed in `film.py`;
the layers and the pieces a few lines each.

## 1. The Lightning Heights in a storm, in three layers

```
Paint the Lightning Heights in a thunderstorm at night for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), as THREE separate upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them.
Output art-source/eidolon-film/heights-back.png, heights-mid.png and heights-front.png.
BACK (opaque, no transparency): a high mountain shelf above a far, tiny gothic keep on its hill; a huge storm sky the colour of a bruise
(violet, indigo, slate blue), clouds piled and churning, lit from inside in places, one far fork of white lightning; the far ridges
spiked with tall violet crystals catching the light.
MID (transparent background): only the middle depth: crags of black wet rock with clusters of tall violet and electric-blue crystals
growing out of them, faintly glowing from inside, rain-slick, their edges caught by a cold white rim light; nothing behind them.
FRONT (transparent background): only what is nearest: a lip of black wet rock across the bottom fifth with puddles reflecting violet light,
two or three big crystal shards at the left and right borders; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, rich violet-blue palette with white-hot highlights, clean edges on every cut-out part,
no rain drawn in (the film adds it), no text, no logos, no watermark, original work. Look at src/art/cine/land-crystal.webp (its crystals)
and src/art/cine/key-last-keep.webp (the keep and the painting style).
```

## 2. Voltara's three pieces

```
Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/voltara-pieces.png.
LEFT, the Copper Coil: a coil of bright copper wire wound round and round like a wedding band, its two loose ends curling away, a faint
blue spark crawling on it. MIDDLE, the Stopped Clock-Face: a round face of old white enamel, crazed with fine cracks, black Roman hours,
in a copper bezel, ONE copper hand stopped a little past the half hour, no other hand. RIGHT, the Storm-Glass: a round-bellied flask of
blown glass with a long neck, corked and sealed in red wax, a small dark-blue storm swirling inside it with tiny white bolts.
Seen from a little above, three-quarter view, each lit by cool blue light from above and warm copper light from the front, a soft glow
where they shine. Hand-painted dark gothic fantasy, crisp clean silhouettes, no ground, no shadows on the ground, no text. Look at
src/art/eidolons/voltara-figure.webp (her copper) and src/art/relics/copperTorc.webp and src/art/relics/wyrmVial.webp for the relic style.
```

## 3. Voltara stepping down

```
Paint Voltara, the Copper Goddess, stepping down out of the storm for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film) on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/voltara-descending.png.
The same goddess as src/art/eidolons/voltara-figure.webp (copper and brass armour of coils and clockwork, a blue-and-gold mask over her
eyes, copper hair, a halo of copper rings, blue lightning in glass tubes at her heart), now coming down as if down an invisible stair: one
foot reaching down, arms lowered and open at her sides, palms down, the storm running off her fingers in small blue arcs; her robes and
wires streaming upwards with the wind of her descent. Full figure, the whole of her inside the canvas, front view, lit from above by white
lightning and from below by warm copper light. Hand-painted dark gothic fantasy, crisp clean silhouette, no ground, no text.
```

## 4. Kwame in the storm

```
Paint Kwame, the knight, standing in a thunderstorm for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film)
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/kwame-storm.png.
The same knight as src/art/heroes/knight-portrait.webp (dark skin, short twisted hair, silver plate with gold trim, white surcoat with a
blue cross, red cloak, blue shield with a gold cross, a long sword) soaked by rain, his cloak heavy and dripping, looking up and to the
right at something huge in the sky, his shield raised above his head against it, sword held low. Full figure, feet at the bottom with a
little margin, lit cold violet-white from above as by a lightning flash, a thin rim of blue light on his armour. Hand-painted dark gothic
fantasy, crisp clean silhouette, no rain drawn in, no ground, no text.
```
