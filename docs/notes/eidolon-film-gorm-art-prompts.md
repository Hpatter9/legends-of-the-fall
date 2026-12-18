# EIDOLON-FILM-Gorm: the art prompts

Gorm's films ([eidolon-film-gorm.md](eidolon-film-gorm.md)) are shot in Blender on the owner's paintings, as Askel's were. Gorm himself is
painted: his figure (`src/art/eidolons/gorm-figure.webp`) and his face (`art-source/eidolons/dreamina-clean/gorm-card.jpg`), with their
molten seams kindled by a mask. Duchess is painted too: the crown terrace's sheet (`art-source/crown-terrace/duchess.png`).

Where a shot needed a place the game has no painting of, the films use the nearest painting there is, with stone modelled in Blender in front
of it:
- **The keep's corner at dawn:** a wall of modelled dressed blocks, with the ruined city's dusk (`src/art/cine/land-ruins.webp`) cooled for
  the sky.
- **The hill's roots under the keep:** a modelled cavern (boulders, the keep's foundation blocks in its roof, roots, torches) in front of the
  forge cave (`src/art/cine/land-forge.webp`).
- **The Old Quarry:** stepped faces of modelled rough-cut stone, with the ruins' dusk as the sky.
- **Gorm rising:** his standing figure, slid up from behind rocks.

Gorm's three pieces are modelled, not painted. The Ember-Crack is a flake of stone with a crack of fire through it. The Mason's Mark is a
dressed block with a great G and "built this" cut in its face, in the game's own faces. The Knocking-Stone is a round mossy boulder. Each is
shaded and lit. They read well, and the paintings below are asked for only to lift them further.

The scene paintings come in **layers** (back, middle, front; the nearer ones see-through), so the camera's moves give real depth.

| File (under `art-source/eidolon-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `gorm-quarry-back.png`, `gorm-quarry-mid.png`, `gorm-quarry-front.png` | 1024 x 1820 each | the ruins' dusk and the modelled steps | the trial |
| `gorm-roots-back.png`, `gorm-roots-mid.png`, `gorm-roots-front.png` | 1024 x 1820 each | the forge cave | the prologue's second shot |
| `gorm-keep-dawn-back.png`, `gorm-keep-dawn-front.png` | 1024 x 1820 each | the ruins' dusk as the dawn sky | the prologue's first shot |
| `gorm-rising.png` | 1024 x 1536 | his standing figure slid up | the trial's second shot and the binding's last |
| `gorm-pieces.png` | 1536 x 512 (3 cells of 512) | the modelled pieces | the binding's first shot |

`tools/eidolon-film/gorm/gprep.py` takes a delivered painting in place of its stand-in by name (`src/art/eidolon-film/<name>.png`), as the
shared kit does.

## 1. The Old Quarry at dusk, in three layers

```
Paint the Old Quarry at dusk for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm), as THREE separate
upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them. Output
art-source/eidolon-film/gorm-quarry-back.png, gorm-quarry-mid.png and gorm-quarry-front.png.
BACK (opaque): the far end of a vast old stone quarry a mile below a castle: grey walls cut back into the hill in great square steps, each
step a sheer face of split stone with moss on its ledge, climbing to a ridge against a dusky amber sky with a few torch-fires on the far
ledges; dust hanging in the low light.
MID (transparent background): only the quarry's two side walls in the middle distance, stepped like giant stairs on each side, rough-cut
blocks, moss and ferns on every ledge, an iron brazier burning on two of the ledges; nothing in the middle (transparent where the back
shows).
FRONT (transparent background): only the nearest ground across the bottom quarter: the quarry floor of broken stone, rubble and a few large
boulders at the left and right edges, grit and chips; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, warm torchlight and amber dusk against cool grey stone and moss green, clean edges on
every cut-out part, no figures, no text, no logos, no watermark, original work. Look at src/art/cine/land-ruins.webp for the painting style
and src/art/eidolons/gorm-figure.webp for the stone's colour.
```

## 2. The hill's roots under the keep, in three layers

```
Paint the cavern under a castle, in the roots of the hill it stands on, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film-gorm), as THREE separate upright images of 1024 x 1820 each, the same scene split by depth. Output
art-source/eidolon-film/gorm-roots-back.png, gorm-roots-mid.png and gorm-roots-front.png.
BACK (opaque): the far end of a low, wide cavern: rough rock walls, a faint orange glow coming up from deep below, like a forge a long way
down, and in the far wall, half lost in shadow, the suggestion of a vast stone face (only a brow and a closed eye, carved by nature, not
obvious).
MID (transparent background): only the cavern's roof and sides in the middle distance: great dressed foundation blocks of the castle set
into the roof, tree roots hanging down between them, old wooden props and two iron torches burning; transparent where the back shows.
FRONT (transparent background): only the nearest rock at the left and right edges and the cavern floor across the bottom fifth, with rubble
and a stream of grit falling from a crack at the top edge; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, deep umber shadows, warm torchlight, dust in the air, clean edges on every cut-out
part, no figures, no text, no logos, no watermark, original work. Look at src/art/cine/land-forge.webp and src/art/cine/land-dungeon.webp for
the palette.
```

## 3. The keep's corner at dawn, in two layers

```
Paint the foot of a castle keep at dawn for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm), as TWO
separate upright images of 1024 x 1820 each, split by depth. Output art-source/eidolon-film/gorm-keep-dawn-back.png and
gorm-keep-dawn-front.png.
BACK (opaque): a cold pink-and-blue dawn sky over green rolling hills and a distant mountain, low mist in the valleys, the first gold light
on the hilltops.
FRONT (transparent background): seen from low down in the grass, the corner of a massive old keep rising out of the frame on the right: huge
weathered dressed blocks with moss in their joints, an iron torch-bracket with a guttering torch, and at the very foot of the corner, half
sunk in the turf, one round grey mossy stone the size of a cartwheel; dewy grass across the bottom edge; transparent everywhere the sky
shows.
Style: the game's dark gothic fantasy, hand-painted, crisp edges on the cut-out part, no figures, no text, no logos, no watermark, original
work. Look at src/art/cine/land-ruins.webp for the painting style and art-source/crown-terrace/duchess.png for the scale of a small goat beside
the stone.
```

## 4. Gorm rising out of the hill

```
Paint Gorm, the Quarry Titan, rising out of the hill for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm)
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/gorm-rising.png.
A colossal titan of grey quarry stone with molten orange seams running between his blocks and glowing eyes, heaving himself up out of the
ground: seen from the waist up, both great fists planted on the earth as he pushes up, turf, moss and small trees sliding off his shoulders,
rubble and dust pouring from him, a rusted chain across his chest; his face grave and patient. The broken ground at the bottom edge fades to
transparent. Lit warm from below by his seams and from behind by dusk. Hand-painted dark gothic fantasy, the same titan as
src/art/eidolons/gorm-figure.webp and art-source/eidolons/dreamina-clean/gorm-card.jpg, crisp silhouette, no text.
```

## 5. Gorm's three pieces

```
Paint three relics side by side for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film-gorm) on a 1536 x 512
canvas with a TRANSPARENT background, each centred in its own 512 x 512 cell. Output art-source/eidolon-film/gorm-pieces.png.
LEFT, the Ember-Crack: a flake of grey quarry stone the size of a palm, with one jagged crack of glowing orange running through it, a little
heat haze.
MIDDLE, the Mason's Mark: a small dressed block of pale stone with a very large letter G cut deep into its face and, under it, smaller, the
words "built this" chiselled by hand (the only lettering allowed in this image).
RIGHT, the Knocking-Stone: a round grey stone like a small boulder, moss on its top, one side worn smooth and slightly dented where a goat has
butted it every morning.
Each seen from the front, slightly from above, the same size in its cell. Hand-painted dark gothic fantasy, crisp edges, readable at 96 px,
no ground, no shadow. Look at src/art/eidolons/gorm-card.webp for the colours.
```
