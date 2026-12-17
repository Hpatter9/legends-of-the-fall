# RAVENS: the art prompts (stage 4)

The paintings RAVENS still needs (`docs/design/ravens.md`, stage 4), one fenced prompt per image or sheet, for ChatGPT. Each names the
repository, the branch (`art/ravens`, one branch and one pull request for the lot), the file under `art-source/ravens/`, the canvas, a
transparent background where it lies over the game, and the game's style. The same prompts are copied in full into `docs/art-needed.md`
(priority 1: the Rookery and the Heroes screen show them every visit).

`tools/ravens/cut.py` cuts each painting into the files the game loads (`src/art/ravens/`, served as `ravens/<name>`), at the names
stages 2 and 3 load with a stand-in on a miss, so the art drops in with no code change:

| Painting (`art-source/ravens/`) | Canvas | Cut into (`src/art/ravens/`) | Loaded by |
| --- | --- | --- | --- |
| `raven-fly.png` | 2048 x 256 (8 frames of 256) | `raven-fly.webp`, 1024 x 128 (8 of 128) | stage 2, the ravens over the map |
| `raven-perch.png` | 1024 x 256 (4 of 256) | `raven-perch.webp`, 512 x 128 | stages 2 and 3 (the raven by a far fire) |
| `raven-letter.png` | 2048 x 256 (8 of 256) | `raven-letter.webp`, 1024 x 128 | stage 2, a raven coming home with a reply |
| `seal-press.png` | 2304 x 384 (6 of 384) | `seal-press.webp`, 1152 x 192 (6 of 192), and its last frame as `seal-king.webp`, 256 x 256 | stage 2, the send |
| `letters.png` | 1024 x 768 (2 of 512 x 768) | `letter-sealed.webp`, `letter-open.webp`, 256 x 384 each | stages 2 and 3 |
| `tokens.png` | 1024 x 1024 (4 x 4 of 256, 13 used) | `tokens/<kind>.webp`, 128 x 128, every hero of a class its class's token (70 files) | stage 2, the token a raven brings home (`tokenFile`) |
| `horizon.png` | 2048 x 640 | `horizon.webp`, 1536 x 480 | stage 3, behind the Heroes field |
| `campfire-far.png` | 768 x 128 (6 of 128) | `campfire-far.webp`, the same | stage 3, each far fire |
| `silhouettes.png` | 1792 x 768 (7 x 2 of 256 x 384, 13 used) | `silhouettes/<class>.webp`, 128 x 192 | stage 3, a hero still to answer, by its class |
| `rookery.png` | 1024 x 1536 | `rookery.webp`, the same | stage 2, the Rookery screen's backdrop (in place of `src/art/hall/sanctum.png`) |

Three names are new to the design note's list: `seal-press.webp` (the press as frames; `seal-king.webp` is its last), `silhouettes/<class>.webp`
and `rookery.webp`. The tokens are painted one a class (thirteen) and cut to every hero of the class, so `tokenFile(kind)` finds one for
all 70.

The classes, in the order the token and silhouette sheets paint them (left to right, top to bottom): guardian, blade, trickster, marksman,
caster, beast, warden, gunner, assassin, support, bulwark, vanguard, arcanist.

The game's look to match: `src/art/ui/sweep/stone.webp` (the ravens' currency icon, rendered in Blender for stage 4), `src/art/keep-map/sanctum.webp`
(the Rookery tower), `src/art/war-table/` (the parchment map the ravens fly over), `src/art/hero-field/` (the Heroes field) and
`src/art/ui/page.png`.

## 1. The ravens in flight

```
Paint a sprite sheet of a raven in flight for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 8 frames
in one row, each frame a 256 x 256 cell, one full wingbeat read left to right (wings high, sweeping down, low, rising back), the bird
flying to the RIGHT in side view, the same size and place in every cell, centred, with a 10% clear margin. A large glossy black raven, its
heavy beak, ragged wedge tail and fingered wing tips clear, a faint blue-violet sheen on the feathers, one small bright eye. Hand-painted
dark gothic fantasy, bold clean silhouette readable at 32 px, crisp edges, no motion blur, no shadow, no ground. Look at
src/art/ui/sweep/stone.webp and src/art/keep-map/sanctum.webp for the game's raven. Output art-source/ravens/raven-fly.png, 2048 x 256,
transparent background, no text.
```

## 2. The raven perched

```
Paint a sprite sheet of a raven perched for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 4 frames in
one row, each a 256 x 256 cell, an idle loop: sitting still, turning its head, ruffling its wings, cawing with its beak open. The same
glossy black raven as the flight sheet (heavy beak, wedge tail, blue-violet sheen), side view facing RIGHT, standing on nothing (its feet
on the cell's ground line at 85% of its height), the same size and place in every cell. Hand-painted dark gothic fantasy, bold silhouette
readable at 32 px, crisp edges, no shadow, no perch drawn. Look at src/art/ui/sweep/stone.webp. Output art-source/ravens/raven-perch.png,
1024 x 256, transparent background, no text.
```

## 3. The raven carrying a letter

```
Paint a sprite sheet of a raven flying home with a sealed letter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ravens): EXACTLY 8 frames in one row, each a 256 x 256 cell, one full wingbeat as in a flight cycle, the bird flying to the RIGHT in
side view, a folded letter of old cream parchment held in its beak with a round red wax seal on it, the letter swinging a little with the
beat. The same glossy black raven as the flight sheet. Same size and place in every cell, centred, 10% clear margin. Hand-painted dark
gothic fantasy, bold silhouette readable at 32 px, crisp edges, no blur, no shadow. Look at src/art/ui/sweep/stone.webp (the raven with
its letter). Output art-source/ravens/raven-letter.png, 2048 x 256, transparent background, no text.
```

## 4. The king's seal pressed into wax

```
Paint a sprite sheet of the king's seal being pressed into wax for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ravens): EXACTLY 6 frames in one row, each a 384 x 384 cell, seen from straight above: (1) a pool of molten deep-red wax, glossy; (2)
a gold signet seal descending, its shadow on the wax; (3) the seal pressed in, wax squeezing out round its rim; (4) the seal lifting away;
(5) the pressed seal with a crowned raven crest in relief, still glistening; (6) the finished seal, set and matte with a soft sheen, its
rim puddled and uneven, the crowned raven crest crisp. The wax centred and the same size in every frame. Hand-painted dark gothic fantasy,
rich crimson and gold, crisp edges, readable at 96 px. Look at src/art/ui/sweep/stone.webp for the raven and src/art/relics/stormRing.webp
for the gold. Output art-source/ravens/seal-press.png, 2304 x 384, transparent background, no text, no letters in the crest.
```

## 5. The letters, sealed and opened

```
Paint two letters for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), side by side, each in a 512 x 768 cell:
LEFT, a sealed letter: a folded sheet of old cream parchment, its edges worn, tied with a thin dark-red ribbon, closed with a round red
wax seal pressed with a crowned raven crest, seen from the front, upright. RIGHT, the same letter opened: the parchment unfolded flat,
upright, its fold creases showing, the broken seal's halves on its top edge, its middle covered in lines of faint brown handwriting that is
NOT readable (scribble strokes only, no real letters or words), a small ink flourish at the foot. Hand-painted dark gothic fantasy, warm
parchment and crimson, crisp edges, readable at 128 px. Look at src/art/ui/page.png for the parchment. Output
art-source/ravens/letters.png, 1024 x 768, transparent background, no legible text.
```

## 6. The heroes' tokens, one a class

```
Paint thirteen small tokens for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): the keepsake each kind of hero
ties to the raven that brings its answer home. A sheet of 4 columns by 4 rows of 256 x 256 cells, the first 13 used left to right, top to
bottom, the last 3 empty, each token centred with a 12% clear margin, seen from the front, slightly tilted: (1) guardian, a small iron
shield charm on a red ribbon; (2) blade, a broken sword's hilt wrapped in leather; (3) trickster, a jester's silver bell on a purple cord;
(4) marksman, a fletched arrow tied with green thread; (5) caster, a glowing blue rune stone on a chain; (6) beast, a fang on a braided
leather thong; (7) warden, a sprig of oak leaves bound with gold wire; (8) gunner, a brass cartridge and a powder-horn stopper; (9)
assassin, a black feather and a small dagger pin; (10) support, a war drum's tassel with a bell; (11) bulwark, a heavy iron ring with a
rivet; (12) vanguard, a lance pennant's torn red corner; (13) arcanist, a gold coin stamped with a star. Each its own clear silhouette and
colour, readable at 48 px. Hand-painted dark gothic fantasy, gilded brass, rich colour, crisp edges. Look at src/art/ui/sweep/ (the game's
small painted icons) for the look. Output art-source/ravens/tokens.png, 1024 x 1024, transparent background, no text.
```

## 7. The horizon of far campfires

```
Paint a wide horizon for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), the far edge of the Heroes screen's
field: rolling dark hills and moors at dusk under a deep blue-violet sky, layered in two or three ranges fading into the distance, a road
of pale earth winding in from the far hills to the bottom middle of the picture, and twelve to sixteen tiny campfires scattered over the
far slopes, each a warm orange point with a faint glow and a thread of smoke, a few small lone trees and standing stones in silhouette.
The top 30% is the sky, painted to TRANSPARENT at the very top edge so it blends into the field above; the bottom edge is the near hill's
dark ground, opaque. Wide and calm, no figures, no buildings but a far ruined tower on one hill. Hand-painted dark gothic fantasy, soft
painterly, rich colour. Look at src/art/hero-field/ and src/art/war-table/ for the game's painting. Output art-source/ravens/horizon.png,
2048 x 640, transparent top edge, no text.
```

## 8. A far campfire

```
Paint a sprite sheet of a small far-off campfire for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 6
frames in one row, each a 128 x 128 cell, a flicker loop: a little fire of a few logs with orange and gold flames, a warm round glow on the
ground round it and a thin curl of smoke rising, the flames changing shape frame to frame, centred, its base on the cell's ground line at
80% of its height. Seen from a little above, as from far away. Hand-painted, warm, crisp at 48 px. Look at src/art/fx/ (the game's
campfire, rendered) for its colour. Output art-source/ravens/campfire-far.png, 768 x 128, transparent background, no text.
```

## 9. The heroes' silhouettes, one a class

```
Paint thirteen hero silhouettes for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): a hero still to answer the
keep's call, seen far off at dusk by its campfire. A sheet of 7 columns by 2 rows of 256 x 384 cells, the first 13 used left to right, top
to bottom, the last empty, each a single standing or seated figure in near-black silhouette with only a thin warm rim of firelight down
one side, its feet on the cell's ground line at 90% of its height, facing three-quarters to the viewer: (1) guardian, a knight with a
tall shield; (2) blade, a swordsman with a long blade on the shoulder; (3) trickster, a hooded figure with a curled hat; (4) marksman,
an archer with a bow; (5) caster, a robed mage with a staff; (6) beast, a horned, hulking shape; (7) warden, a druid with an antlered hood
and a crook; (8) gunner, a figure with a long musket; (9) assassin, a cloaked figure crouched with daggers; (10) support, a bard with a
drum; (11) bulwark, a giant in heavy plate; (12) vanguard, a rider's lance planted upright beside a figure; (13) arcanist, a figure holding
a glowing orb, the orb the only bright point. Each readable by its outline alone at 64 px. Hand-painted dark gothic fantasy. Look at
src/art/hero-field/ for the field they stand on. Output art-source/ravens/silhouettes.png, 1792 x 768, transparent background, no text.
```

## 10. The Rookery inside

```
Paint the inside of the Rookery for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), the backdrop of the screen
where the king sends ravens to call heroes: the top loft of a tall dark stone raven tower at dusk, seen from inside, portrait. Tall gothic
arched openings to a deep blue-violet sky with far hills; timber beams and perches crossing the loft with a dozen black ravens perched,
preening and one taking wing through an opening; rows of nesting holes in the stone walls with straw; a heavy oak table in the lower
middle with a map of parchment, a quill and inkwell, a few sealed letters and a stick of red sealing wax beside a lit candle; iron
lanterns hung on chains casting warm gold light; black banners with a gilt raven. The lower 40% kept calm and darker, with no bright
detail, as the screen's buttons and cards sit over it. Hand-painted dark gothic fantasy, rich colour, painterly, the same hand as the
game's other paintings. Look at src/art/hall/sanctum.png (the painting it replaces) and src/art/keep-map/sanctum.webp (the Rookery from
outside). Output art-source/ravens/rookery.png, 1024 x 1536, opaque, no text.
```
