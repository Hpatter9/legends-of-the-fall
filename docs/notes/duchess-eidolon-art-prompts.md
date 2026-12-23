# DUCHESS-EIDOLON: art prompts (Duchess, the seventh Eidolon)

Duchess is to be one goat everywhere, and the seventh Eidolon (the design: `docs/design/duchess-eidolon.md`). **17 images in all**, on the
branch `art/duchess-eidolon`, under `art-source/duchess-eidolon/`. The same prompts are in `docs/art-needed.md`, to be pasted from there. Both
are written by `python3 tools/duchess-eidolon/prompts.py` (change the words there, never here), so that she is described word for word the
same in each.

**The turnaround comes first, alone.** Every later image is matched to it, so it wants the owner's yes before the next is painted.

## The images, in order of need

| # | File | Canvas | What it is for |
| --- | --- | --- | --- |
| 1 | `turnaround.png` | 1536 x 1024 | The master sheet: the grown goat from four sides, and her four ages |
| 2 to 5 | `look-1.png` to `look-4.png` | 1536 x 1024 each | Her four looks (0, 2, 4 and 6 bound): walk, stand, lie down, stand vigil. The camp, the castle map, the tavern, the scenes, and the board when she walks to a hero |
| 6 | `face.png` | 1024 x 1024 | Her face on quests, letters and stories (`src/art/quests/duchess-face.png`, 128 px) |
| 7 | `figure.png` | 1536 x 1536 | The Eidolon's painting, as `<id>-figure.webp` of the other six (900 px tall): the call, the binding, the silhouette before |
| 8 | `card.png` | 1024 x 1024 | Her card, as `<id>-card.webp` (256 px): the horn's fan, the picker, the gallery, the call's close shot |
| 9 | `motion-gather.png` | 24 frames of 384 | The call: she takes it all on her horns, and bleats |
| 10 | `motion-lower.png` | 18 frames of 384 | The call: she lowers her head |
| 11 | `motion-charge.png` | 24 frames of 384 | The call: she runs through the board |
| 12 | `place-bare.png` | 1536 x 768 | The seventh place on the Eidolons page, bare, with hoof prints before it |
| 13 | `place-filled.png` | 1536 x 768 | The same place once she has come |
| 14 | `pieces.png` | 1536 x 1024 | The five pieces of her chain, in one sheet of cels: a ring, a child's shoe, a broken sword, a letter, a crown |
| 15 | `fight-beast.png` | 1920 x 1600 | The great beast on the board (the 1 in 1,000 visit) |
| 16 | `fight-goat.png` | 1536 x 1024 | The goat on the board (her trial, where she must reach the top), and her bleat |
| 17 | `keepsakes.png` | 768 x 256 | The garland, the mourning ribbon and the iron bell, in place of the three earned hats |

## Why these and no more

- **The grids.** Her sheet on the board today is 128 px cels (`src/art/units/duchess_goat.png`) and her walking strip 48 px frames
  (`src/art/duchess/goat.png`). The new cels are 256 px: twice the board's, as FOE-HIRES's sheets are, and the camp's and castle's small
  strips are cut down from the same sheet. So one sheet a look does for every place she is seen.
- **Facing.** Every sprite and strip faces right; the game mirrors it for the other way, as it does for the other fighters.
- **Three strips, not five or six.** She walks on in the call as `look-4.png`, because it should be the very goat the player knows. The game
  grows her into the great beast through mist, and stills her afterwards by playing the lowering backwards. Her effects (mist, streams of
  light, dust) are made in Blender, as the other six's are.
- **The fight sheet of the goat** leaves out her walk and stand: `look-4.png` has them at the same size.
- **The Crown Terrace's eight poses** of the soft white kid (`src/art/crown-terrace/duchess-0.webp` to `-7.webp`) are drawn nowhere now
  that the castle is a map, so nothing replaces them.
- **The Shop's three costumes** (18 to 20, open): they were painted on the goat she used to be, so once the switch is on she goes without them and the Shop does not sell them. A cape and a helm
  must bend with her, so each is a whole sheet, over her third look: she is shown grown whenever she wears one.

**Landed:** 1 to 17, all of them, cut and wired in by `tools/duchess-eidolon/pack.py` (`docs/notes/duchess-eidolon.md`, "Her art"). Nothing is shown to players while the switch `SEVENTH` is off.

## The prompts

### 1. The turnaround (`turnaround.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/turnaround.png, exactly 1536 x 1024
px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: src/art/quests/duchess-face.png and src/art/units/duchess_goat.png (the old Duchess: only that she is a white goat
with curved horns; not her face, her bow or her smile).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
A character turnaround: the master sheet that every later picture of her is matched to. 2 rows of 4 cels, each cel 384 x 512 px, touching, no
gutter, one whole goat in each cel, nothing touching a cel's edge, every hoof on a line 40 px above the cel's bottom.
Row 1, the grown goat turned, standing still, the same size in all four (about 330 px from hooves to horn tips): 1 side view facing right; 2
three-quarters from the front, facing right; 3 straight from the front; 4 three-quarters from behind, facing right.
Row 2, the same goat at four ages, all side views facing right, drawn to one scale so that they can be compared: 1 a KID (about 200 px tall):
short soft coat, horns only two small nubs, no beard, long legs; the collar a little loose. 2 YOUNG (about 260 px): horns as long as her ears, a
rough short coat, the beginning of a beard. 3 GROWN (about 330 px): the same goat as row 1. 4 OLD AND NEARLY HERSELF (about 400 px): horns long,
thick and beginning to twist at the tips like roots, the coat reaching almost to the ground, a dozen small pale silver-green lights, no bigger
than seeds, resting in the coat and along the horns.
Her markings, eyes, collar and bell are the same in all eight.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 2. Look 1, the kid (no Eidolons bound) (`look-1.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/look-1.png, exactly 1536 x 1024 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/turnaround.png (its lower row, cel 1: this very goat), src/art/units/duchess_goat.png
(her old sheet: only how a goat this size reads on the board).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
THAT IS HER FULLY GROWN. In this image she is younger, as told next; everything else about her holds.
A sprite sheet of Duchess as a KID: small and long-legged, a short soft white coat, horns only two small nubs, no beard, the collar a little
loose. Sturdy and watchful, not sweet: a young animal with old eyes.
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing
RIGHT, centred, the same size and the same goat; her hooves stand on pixel row 239 of the cel (the top row is 0) and she is about 120 px from
hooves to horn tips when she stands. Nothing touches a cel's edge.
Row 1, WALK: one slow, sure, whole stride in 6 even steps, drawn walking in place, a seamless loop.
Row 2, STAND: 6 cels, a seamless loop: she stands square, breathing; one ear turns; the jaw moves a little as she chews.
Row 3, LIE DOWN: cels 1 to 4 she folds her forelegs, then her hind legs, and settles on the ground; cels 5 and 6 she lies with her legs under
her and her head up, breathing in and out.
Row 4, VIGIL: cels 1 to 3 she lowers her head until her muzzle is just above the ground before her, as if beside someone lying there; cels 4 to
6 she holds it, still, only breathing, her eyes half closed.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 3. Look 2, the young goat (two Eidolons bound) (`look-2.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/look-2.png, exactly 1536 x 1024 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/turnaround.png (its lower row, cel 2: this very goat), src/art/units/duchess_goat.png
(her old sheet: only how a goat this size reads on the board).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
THAT IS HER FULLY GROWN. In this image she is younger, as told next; everything else about her holds.
A sprite sheet of Duchess YOUNG: half grown, horns as long as her ears, a rough short white coat, the beginning of a beard.
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing
RIGHT, centred, the same size and the same goat; her hooves stand on pixel row 239 of the cel (the top row is 0) and she is about 150 px from
hooves to horn tips when she stands. Nothing touches a cel's edge.
Row 1, WALK: one slow, sure, whole stride in 6 even steps, drawn walking in place, a seamless loop.
Row 2, STAND: 6 cels, a seamless loop: she stands square, breathing; one ear turns; the jaw moves a little as she chews.
Row 3, LIE DOWN: cels 1 to 4 she folds her forelegs, then her hind legs, and settles on the ground; cels 5 and 6 she lies with her legs under
her and her head up, breathing in and out.
Row 4, VIGIL: cels 1 to 3 she lowers her head until her muzzle is just above the ground before her, as if beside someone lying there; cels 4 to
6 she holds it, still, only breathing, her eyes half closed.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 4. Look 3, the grown goat (four Eidolons bound) (`look-3.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/look-3.png, exactly 1536 x 1024 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/turnaround.png (its lower row, cel 3: this very goat), src/art/units/duchess_goat.png
(her old sheet: only how a goat this size reads on the board).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
A sprite sheet of Duchess GROWN: exactly as described above, the horns sweeping back over her neck, the long locks reaching her knees.
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing
RIGHT, centred, the same size and the same goat; her hooves stand on pixel row 239 of the cel (the top row is 0) and she is about 180 px from
hooves to horn tips when she stands. Nothing touches a cel's edge.
Row 1, WALK: one slow, sure, whole stride in 6 even steps, drawn walking in place, a seamless loop.
Row 2, STAND: 6 cels, a seamless loop: she stands square, breathing; one ear turns; the jaw moves a little as she chews.
Row 3, LIE DOWN: cels 1 to 4 she folds her forelegs, then her hind legs, and settles on the ground; cels 5 and 6 she lies with her legs under
her and her head up, breathing in and out.
Row 4, VIGIL: cels 1 to 3 she lowers her head until her muzzle is just above the ground before her, as if beside someone lying there; cels 4 to
6 she holds it, still, only breathing, her eyes half closed.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 5. Look 4, nearly herself (all six Eidolons bound) (`look-4.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/look-4.png, exactly 1536 x 1024 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/turnaround.png (its lower row, cel 4: this very goat), src/art/units/duchess_goat.png
(her old sheet: only how a goat this size reads on the board).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
A sprite sheet of Duchess OLD AND NEARLY HERSELF: the goat described above with longer, thicker horns beginning to twist at the tips like
roots, a coat reaching almost to the ground, and a dozen small pale silver-green lights, no bigger than seeds, resting in the coat and along
the horns (small solid pixels, no glow round them; the same places in every cel).
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing
RIGHT, centred, the same size and the same goat; her hooves stand on pixel row 239 of the cel (the top row is 0) and she is about 210 px from
hooves to horn tips when she stands. Nothing touches a cel's edge.
Row 1, WALK: one slow, sure, whole stride in 6 even steps, drawn walking in place, a seamless loop.
Row 2, STAND: 6 cels, a seamless loop: she stands square, breathing; one ear turns; the jaw moves a little as she chews.
Row 3, LIE DOWN: cels 1 to 4 she folds her forelegs, then her hind legs, and settles on the ground; cels 5 and 6 she lies with her legs under
her and her head up, breathing in and out.
Row 4, VIGIL: cels 1 to 3 she lowers her head until her muzzle is just above the ground before her, as if beside someone lying there; cels 4 to
6 she holds it, still, only breathing, her eyes half closed.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 6. Her face, for quests and stories (`face.png`, 1024 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/face.png, exactly 1024 x 1024 px. A
fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/turnaround.png (this very goat), src/art/quests/shepherd-face.png (a quest face's
framing and finish), src/art/quests/duchess-face.png (the face it replaces: the place in the frame only).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
Her portrait: head, neck and the top of her shoulders, three-quarters from the front, facing right, looking a little past us. The head fills most
of the canvas, horn tips and both ears whole inside it, the collar and its bell seen at the bottom; the shoulders end cleanly at the bottom edge.
It is shown as small as 40 px across, so the eye, the level pupil and the horns must read at that size. Mouth closed.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 7. The Eidolon: her figure (`figure.png`, 1536 x 1536)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/figure.png, exactly 1536 x 1536 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/turnaround.png (the same face, eyes, collar and coat),
src/art/eidolons/gorm-figure.webp and src/art/eidolons/aurelan-figure.webp (the size, weight and finish of the Eidolons she stands beside).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings.
The painting of the seventh Eidolon, shown almost as tall as a phone. The whole beast from horns to hooves, standing, three-quarters from the
front, facing right, seen from a little below, so that she towers over us; her head turned to look down at us, calm. She fills the canvas's height
with a small clear margin; the horns are the widest part. Mist lies round her legs and hides parts of them, fading softly to nothing: it must be
part of the cut-out, with no edge where the canvas ends.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 8. The Eidolon: her card (`card.png`, 1024 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/card.png, exactly 1024 x 1024 px. An
opaque picture that fills the whole canvas.
References to open first: art-source/duchess-eidolon/figure.png (this very creature), src/art/eidolons/gorm-card.webp and
src/art/eidolons/vaelkhar-card.webp (the framing and the plain dark ground).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings.
Her card: head and shoulders, close, three-quarters from the front, facing right, both eyes seen and looking at us, the roots of the horns with
their small lights rising out of the top of the picture, the tiny iron bell at the bottom. An opaque plain near-black ground, a little lighter
behind her head, dark at all four edges. It is shown as small as 56 px across: the face must read at that size.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 9. The great beast: gather (`motion-gather.png`, 9216 x 384)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/motion-gather.png, exactly 9216 x
384 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/figure.png (the great beast: this very creature),
art-source/duchess-eidolon/turnaround.png, art-source/eidolon-epic/aurelan-walk.png (how another Eidolon's strip is laid out and finished).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings.
A horizontal strip of 24 animation frames, each 384 x 384 px, touching, read left to right.
She is seen from the side, facing RIGHT, about 300 px from hooves to horn tips when she stands, her hooves on a line 44 px above the bottom of
each frame, centred left to right on her body, the same size in every frame. Draw the creature only: the game adds the mist, the streams of light
and the dust.
GATHERING: she stands with her head level. Frames 1 to 14: she lifts her head slowly, the horns rising, the coat stirring as if in a wind from
the ground, and the lights on her horns kindle a few at a time, from three to all of them. Frames 15 to 24: her jaws open in one long low bleat,
the throat trembling, the bell swinging once, and close again on the last frame.
Each frame is a small even step from the last; no frame is repeated.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 10. The great beast: lower (`motion-lower.png`, 6912 x 384)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/motion-lower.png, exactly 6912 x 384
px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/figure.png (the great beast: this very creature),
art-source/duchess-eidolon/turnaround.png, art-source/eidolon-epic/aurelan-walk.png (how another Eidolon's strip is laid out and finished).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings.
A horizontal strip of 18 animation frames, each 384 x 384 px, touching, read left to right.
She is seen from the side, facing RIGHT, about 300 px from hooves to horn tips when she stands, her hooves on a line 44 px above the bottom of
each frame, centred left to right on her body, the same size in every frame. Draw the creature only: the game adds the mist, the streams of light
and the dust.
LOWERING: from the last pose of the gathering strip (head level, mouth closed, all her lights lit) she lowers her head until the great horns
point forward and the beard almost brushes the ground (frames 1 to 9), draws back on her haunches and scrapes the ground once with a forehoof
(frames 10 to 14), and gathers herself, every leg bent, on the point of running (frames 15 to 18).
Each frame is a small even step from the last; no frame is repeated.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 11. The great beast: charge (`motion-charge.png`, 9216 x 384)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/motion-charge.png, exactly 9216 x
384 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/figure.png (the great beast: this very creature),
art-source/duchess-eidolon/turnaround.png, art-source/eidolon-epic/aurelan-walk.png (how another Eidolon's strip is laid out and finished).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings.
A horizontal strip of 24 animation frames, each 384 x 384 px, touching, read left to right.
She is seen from the side, facing RIGHT, about 300 px from hooves to horn tips when she stands, her hooves on a line 44 px above the bottom of
each frame, centred left to right on her body, the same size in every frame. Draw the creature only: the game adds the mist, the streams of light
and the dust.
THE CHARGE: a full gallop with the head held low and the horns pointing forward: two whole strides (12 frames each), heavy and sure, the long
coat and the things on her horns streaming back, mist torn off the ends of the coat. Drawn running in place: the game moves her across the field.
A seamless loop: the last frame runs back into the first.
Each frame is a small even step from the last; no frame is repeated.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 12. The seventh place, bare (`place-bare.png`, 1536 x 768)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/place-bare.png, exactly 1536 x 768
px. An opaque picture that fills the whole canvas.
References to open first: src/art/eidolons/gorm-card.webp (the darkness and finish of the pictures beside it).
A stone arch in the keep's Eidolon shrine, seen straight on, wide and low: old grey masonry, a deep dark recess, a stone floor
before it with a little hay swept against one side and a small round hearth of field stones at the left. Dark all round the edges. The arch's
middle, where she will lie, is at the middle of the picture and takes up about half its width.
IT IS BARE: no one is there. The hearth is cold, grey ash and two burnt sticks. A line of small cloven hoof prints, a goat's, crosses the ash and
dust of the floor from the front of the picture and stops before the arch. A little cold grey light from the upper left, nothing else lit. No
animal, no person.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 13. The seventh place, filled (`place-filled.png`, 1536 x 768)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/place-filled.png, exactly 1536 x 768
px. An opaque picture that fills the whole canvas.
References to open first: art-source/duchess-eidolon/place-bare.png (paint over this very picture: the same arch, stones, hay and view),
art-source/duchess-eidolon/turnaround.png (its lower row, cel 4: this very goat).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
A stone arch in the keep's Eidolon shrine, seen straight on, wide and low: old grey masonry, a deep dark recess, a stone floor
before it with a little hay swept against one side and a small round hearth of field stones at the left. Dark all round the edges. The arch's
middle, where she will lie, is at the middle of the picture and takes up about half its width.
SHE HAS COME: the same picture as place-bare.png, stone for stone, but a small fire burns in the hearth and warms the arch's left side, and Duchess
lies in the arch with her legs folded under her and her head up, three-quarters from the front, facing the fire, about 330 px tall to the horn tips.
She is at her last age: horns long, thick and beginning to twist at the tips like roots, the coat spread on the floor round her, a dozen small pale
silver-green lights resting in it.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 14. The five things she carries (`pieces.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/pieces.png, exactly 1536 x 1024 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: src/art/gear/gear-128.webp (the game's painted icons: the angle, the light, the dark outline).
Five keepsakes as painted icons, for a quest: things that people once gave away with their grief. 2 rows of 3 cels, each cel 512 x 512 px,
touching, no gutter; one object in each cel, whole, centred, filling about 400 px, seen three-quarters from above; the sixth cel is left empty.
Each is shown as small as 40 px across, so one bold, simple shape each. All are old, worn and handled, none shines like treasure.
1 A RING: a plain thin wedding ring of dull gold, hung on a knotted grey thread.
2 A CHILD'S SHOE: one small shoe of brown leather, its lace undone, the toe scuffed.
3 A BROKEN SWORD: the hilt and a hand's length of a plain soldier's sword, the break jagged, a strip of cloth tied round the grip.
4 A LETTER: a folded, yellowed letter, its dark red wax seal never broken, one corner stained by rain. No writing on it.
5 A CROWN: a plain narrow iron crown with five low points, one bent, no jewels, a sprig of dry thyme caught in it.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work.
```

### 15. Fight sheet: the great beast (`fight-beast.png`, 1920 x 1600)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/fight-beast.png, exactly 1920 x 1600
px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/figure.png (this very creature), art-source/duchess-eidolon/turnaround.png,
src/art/units/hires/golem_stone.png (how a very large fighter is drawn for the board).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings.
A sprite sheet for the battlefield, where she is seen small, among fighters. 5 rows of 6 cels, each cel 320 x 320 px, touching, no gutter, all 30
cels filled. In every cel she is seen from the side, facing RIGHT, centred, the same size; her hooves stand on pixel row 303 of the cel (the top
row is 0), about 270 px from hooves to horn tips when she stands, and no cel's edge cuts her. Keep the horns, their lights and the hanging things
bold and few, so they read when she is 100 px tall. The mist at the ends of her coat is a few pale solid locks, not haze.
Row 1, WALK: one slow heavy stride in 6 even steps, in place, a seamless loop.
Row 2, ATTACK: 1 head level, 2 and 3 the head drawn down and back, 4 the lunge, horns driven forward (the blow), 5 the horns thrown up, 6 back to
standing.
Row 3, STAND: 6 cels breathing, a seamless loop.
Row 4, HURT: cels 1 and 2 flinching, the head turned aside; 3 to 6 recovering step by step to standing.
Row 5, FALL: cels 1 to 5 her forelegs give, then her hind legs, and she sinks to the ground; 6 she lies on her folded legs, her head down, her
eyes closed, her lights out. No blood.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 16. Fight sheet: the goat (`fight-goat.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/fight-goat.png, exactly 1536 x 1024
px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-4.png (this very goat, the same size, place in the cel and pixel finish),
art-source/duchess-eidolon/turnaround.png.
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes.
A sprite sheet of the goat in a fight, to go with her sheet look-4.png: OLD AND NEARLY HERSELF, the goat described above with longer, thicker horns
beginning to twist at the tips like roots, a coat reaching almost to the ground, and a dozen small pale silver-green lights, no bigger than seeds,
resting in the coat and along the horns.
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing RIGHT,
centred, the same size; her hooves stand on pixel row 239 of the cel (the top row is 0), about 210 px from hooves to horn tips when she stands.
Nothing touches a cel's edge.
Row 1, ATTACK: 1 head level, 2 and 3 the head drawn down and back, 4 the lunge, horns driven forward (the blow), 5 the head thrown up, 6 back to
standing.
Row 2, HURT: cels 1 and 2 flinching, the head turned aside; 3 to 6 recovering step by step to standing.
Row 3, FALL: cels 1 to 5 her forelegs give, then her hind legs, and she sinks to the ground; 6 she lies on her folded legs, her head down, her
eyes closed. No blood.
Row 4, BLEAT: cels 1 to 3 she lifts her head and her mouth opens; 4 a long bleat held; 5 and 6 the mouth closes and the head comes level.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 17. Three things hung on her (`keepsakes.png`, 768 x 256)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-eidolon. Save as art-source/duchess-eidolon/keepsakes.png, exactly 768 x 256 px.
A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (row 2, cel 1: the goat they are hung on; match its size, angle and pixel
finish, but do not draw her).
Three things that people have hung round a goat's neck, drawn alone, without the goat, to be laid over her sprite. One row of 3 cels, each cel
256 x 256 px, touching, no gutter. The goat they fit is look-3.png, row 2, cel 1 (seen from the side, facing RIGHT, hooves on pixel row 239): draw
each thing at the exact place and size it would have on her in that cel, and leave out what her neck would hide.
1 A GARLAND: a loose ring of wild thyme and small white and dull-purple hill flowers round the neck and chest, tied by a child's hand.
2 A MOURNING RIBBON: a long, plain black ribbon tied once round the neck, its two ends hanging, a little frayed.
3 AN IRON BELL: a heavy old gate bell of dark iron on a plaited rope, hanging low on her chest, about three times the size of the small bell she
always wears.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 18. Her costume: the Royal Regalia (`costume-regalia.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-costumes-2. Save as art-source/duchess-eidolon/costume-regalia.png, exactly 1536
x 1024 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (this very sheet: paint over it, cel for cel),
src/art/duchess/duchess_regalia.png (the costume as it is sold today: what it is, not how the goat under it looks).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, and nothing on her but what is told next.
The sheet look-3.png again, the same goat in the same 24 poses, WEARING a deep red velvet cape with an ermine edge, fastened at the neck and
lying over her back, and a small old gold crown between her horns.
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 19. Her costume: the Little Knight (`costume-knight.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-costumes-2. Save as art-source/duchess-eidolon/costume-knight.png, exactly 1536
x 1024 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (this very sheet: paint over it, cel for cel),
src/art/duchess/duchess_knight.png (the costume as it is sold today: what it is, not how the goat under it looks).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, and nothing on her but what is told next.
The sheet look-3.png again, the same goat in the same 24 poses, WEARING a plain steel helm, polished, open at the face, her horns and ears
coming out through it, with a short dark red plume.
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```

### 20. Her costume: the Lantern (`costume-lantern.png`, 1536 x 1024)

```text
Repository hpatter9/legends-of-the-fall, branch art/duchess-costumes-2. Save as art-source/duchess-eidolon/costume-lantern.png, exactly 1536
x 1024 px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: art-source/duchess-eidolon/look-3.png (this very sheet: paint over it, cel for cel),
src/art/duchess/duchess_lantern.png (the costume as it is sold today: what it is, not how the goat under it looks).
DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, and nothing on her but what is told next.
The sheet look-3.png again, the same goat in the same 24 poses, WEARING a little brass lantern hung on a cord from her near horn, its candle
lit, throwing a small warm light on her cheek and neck.
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.
STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work.
```
