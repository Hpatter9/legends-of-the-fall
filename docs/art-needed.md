# Art needed (the one list for ChatGPT)

This is the single place that lists every piece of art the game is still waiting for. The owner points ChatGPT (or Codex) at this file:
read it top to bottom, open each request's prompt and its references, paint, and open a pull request. Builders add new requests here
(see "Adding a request" at the end) and remove them once the art is wired in.

## How to work through this list (for ChatGPT / Codex)

1. Work in the repository `hpatter9/legends-of-the-fall`, from `main`.
2. Take the requests **in the order of the Priority column** (1 first). Within a request, do every image it lists.
3. For each image: copy its prompt from **The prompts** below (every open prompt is in this file, in full), attach or look at the **references** named there (they are files in this
   repository: open them), and paint exactly the canvas size, transparency and file name the prompt asks for.
4. Save each image under the `art-source/...` path the prompt names. Use **one branch per request** (the branch named in the table) and
   **one pull request per branch** ("Art: <request>"); add images to it in batches if you like. Change no other file.
5. The style is always the game's: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text,
   no logos, no watermark, original work. Match the reference pictures.
6. Never draw over or replace a file in `src/`; a builder wires the art in after the pull request is merged.

## The list

| Priority | Request | Images | Prompts (open these) | Branch | What it is for |
| --- | --- | --- | --- | --- | --- |
| 1 | TWO-RULERS: the Ember Sovereign and the Starlit Empress, one person each | 2 | below, under TWO-RULERS | `art/two-rulers` | Each was painted as two different people. The owner's word: he is the older, bearded man of the Terrace and the battlefield; her hair is silver everywhere |
| 1 | DUCHESS-EIDOLON: Duchess herself (**the turnaround first, alone: every other image is matched to it**) | 6 (1 to 6) | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) | `art/duchess-eidolon` | One goat everywhere in place of today's three: the turnaround, her four looks as the Eidolons are bound (the camp, the castle, the board), and her face on quests |
| 1 | DUCHESS-EIDOLON: the seventh Eidolon | 5 (7 to 11) | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) | `art/duchess-eidolon` | Her figure, her card and three motion strips, as the other six Eidolons have (stand-ins until then; not shown to players while the switch is off) |
| 2 | DUCHESS-EIDOLON: her place, her chain and her fights | 6 (12 to 17) | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) | `art/duchess-eidolon` | The seventh place on the Eidolons page, bare and filled; the five things of her quest chain on one sheet; the great beast and the goat on the board; the garland, ribbon and bell in place of her three hats |

Every other request has landed and is wired in (the last, the 45 newer royal spells, by KF-SPELLS). New rows go above. The kings' floating discs are made in Blender (the owner's call), not painted.

**Not wanted any more:** the paintings for the intro film and the Eidolon films. The films are remade as shadow plays, which need no paintings.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

<!-- two-rulers -->
### TWO-RULERS (`art/two-rulers`, files under `art-source/two-rulers/`)

#### 1. The Ember Sovereign, for the story scenes and his badge (`ruler-ember_sovereign.png`, 1024 x 1536)

```text
Repository hpatter9/legends-of-the-fall, branch art/two-rulers. Save as art-source/two-rulers/ruler-ember_sovereign.png, exactly 1024 x 1536
px. A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.
References to open first: src/art/crown-terrace/ruler-ember_sovereign.webp (THE MAN: match his face, age, beard, hair, crown, armour and
burning cloak exactly) and art-source/cine/ruler-ember_sovereign.png (only the pose, the framing and the finish; not this man's face).
THE EMBER SOVEREIGN: the older king of the first reference, about sixty, broad and stern, with a full grey beard, long swept-back grey hair,
a heavy brow and a weathered face. An iron crown tipped with small flames; dark iron armour with lines of molten gold; a ragged, feathered cloak
whose edges burn like embers; a deep red tabard. Full length, head to boots, standing in the second picture's pose: his right hand resting on the
hilt of his glowing greatsword, its point on the ground, his left arm raised and open towards the right, his face in three-quarter view
looking right. Boots on a line 40 px above the bottom, the whole figure inside the canvas, nothing touching an edge. The face must be sharp and
well lit: a round badge is cut from it.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette. No text, no logo, no
frame, no watermark; original work.
```

#### 2. The Starlit Empress, for the Crown Terrace (`terrace-ruler-starlit.png`, 1080 x 1410)

```text
Repository hpatter9/legends-of-the-fall, branch art/two-rulers. Save as art-source/two-rulers/terrace-ruler-starlit.png, exactly 1080 x 1410
px (three times the size of the picture it replaces). A fully transparent background (real alpha, no checkerboard), no ground, no cast shadow.
References to open first: art-source/cosmetics/terrace-ruler-starlit.png (THE PICTURE TO REPAINT: the same pose, gown, staff, halo of
stars, framing and place on the canvas) and art-source/cine/ruler-starlit_empress.png (her face and the silver of her hair).
THE STARLIT EMPRESS: repaint the first picture with one change: her hair is SILVER, a pale, cool silver-white with soft lilac shadows, from root to
tip, long and flowing as it is now, with small stars caught in it. No dark violet or black hair anywhere. Her face is the calm, grown woman's of
the second reference. Everything else stays: the lavender and deep violet gown sewn with stars, the crescent crown, the ring of small stars
behind her head, the tall staff with its ringed star, her bare arm held out to the right.
STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, a clean silhouette. No text, no logo, no frame, no
watermark; original work.
```

<!-- duchess-eidolon -->
### DUCHESS-EIDOLON (`art/duchess-eidolon`, files under `art-source/duchess-eidolon/`; reasoning and the file table in `docs/notes/duchess-eidolon-art-prompts.md`)

Paint them in this order. **Number 1, the turnaround, first and alone: every other image is matched to it, so wait for the owner's yes to it.** Then the rest; an image that names another of these as a reference comes after it.

#### 1. The turnaround (`turnaround.png`, 1536 x 1024)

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

#### 2. Look 1, the kid (no Eidolons bound) (`look-1.png`, 1536 x 1024)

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

#### 3. Look 2, the young goat (two Eidolons bound) (`look-2.png`, 1536 x 1024)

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

#### 4. Look 3, the grown goat (four Eidolons bound) (`look-3.png`, 1536 x 1024)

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

#### 5. Look 4, nearly herself (all six Eidolons bound) (`look-4.png`, 1536 x 1024)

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

#### 6. Her face, for quests and stories (`face.png`, 1024 x 1024)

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

#### 7. The Eidolon: her figure (`figure.png`, 1536 x 1536)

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

#### 8. The Eidolon: her card (`card.png`, 1024 x 1024)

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

#### 9. The great beast: gather (`motion-gather.png`, 9216 x 384)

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

#### 10. The great beast: lower (`motion-lower.png`, 6912 x 384)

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

#### 11. The great beast: charge (`motion-charge.png`, 9216 x 384)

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

#### 12. The seventh place, bare (`place-bare.png`, 1536 x 768)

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

#### 13. The seventh place, filled (`place-filled.png`, 1536 x 768)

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

#### 14. The five things she carries (`pieces.png`, 1536 x 1024)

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

#### 15. Fight sheet: the great beast (`fight-beast.png`, 1920 x 1600)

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

#### 16. Fight sheet: the goat (`fight-goat.png`, 1536 x 1024)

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

#### 17. Three things hung on her (`keepsakes.png`, 768 x 256)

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
<!-- /duchess-eidolon -->


## Done (kept for reference, nothing to paint)

**The Iron Stag, Raiden's hands, the Treasury's raven packs and the Boon pick's four, wired in (ART-22, `docs/notes/art-22.md`):** the
white-bearded king in red in the story scenes, on the king's badge, the King page and the king's pick, so he is one man everywhere; Raiden's
painting and cut-out with both hands right, and his War Council face cut from it again; the store builds' four packs as ravens with sealed
letters; the Boon pick's two card frames, the king's seal and its backdrop. Nothing of these is left to paint. The prompts stay in
`docs/notes/owner-list-d-art-prompts.md` and `docs/notes/long-road-5-art-prompts.md`.

**The Rookery's tower and the ravens, wired in (ROOKERY-TOWER, `docs/notes/rookery-tower.md`):** the loft's sky, wall, desk and cage; the
ravens perched, lifting off, flying and with a letter; the king's seal pressed; the letters, sealed and open; the thirteen tokens; the
horizon, its far campfire and the thirteen far figures. The prompts stay in `docs/notes/rookery-tower-art-prompts.md` and
`docs/notes/ravens-art-prompts.md`.

**The Long Road's eight (PR #900), wired in (LONG-ROAD-ART, `docs/notes/long-road-art.md`):** the signpost on the Battle Overlook and on
the road's way to start from a waystone; the road map's parchment scroll, its waystones unreached and reached and its three stage pins; the
four waystone medals and the road's achievement medal; the waystone's moment over its card; Gravesong's glow behind its relic. The prompts
stay in `docs/notes/long-road-art-prompts.md`.

**The Gloaming Dealer, the achievement medals, the castle gates' three buildings, the opening backdrop, the summoning's dais and the White
Werewolf's sheet (PR #884, #883, #882, #869), wired in (ART-WIRE-7, `docs/notes/art-wire-7b.md`):** the Dealer at Hester's stall; eight
themed medals, one for each achievement; the Summoning Sanctum, the Hall of Heroes and the Eidolon Shrine on their cards and on the Castle
map; the backdrop behind the title card, the king pick and the starter pick; the dais under the new hero on the summoning's reveal; the
White Werewolf at twice the density on the board (its third try, passed by `tools/foe-hires/check.py`). The prompts stay in the notes.

**The kept relics, the Burning Boons, the relic pieces, the last calm idles and the last rear strip (PR #862, #873, #863, #872, #871), wired in
(ART-WIRE-6b, `docs/notes/art-wire-6b.md`):** the 17 kept relics' icons with their glow layers (no stand-in left; the glow breathes behind
each), the Hall's Bellows and the Fire Warden's Bucket, the Reliquary's painting (its building card), the Relic Altar (its card's head) and
the Unique frame's painted base; Ayame's and Edmund's calm idles (off the calmed list); the awakened Demon Swordsman's rear attack
in-betweens. The prompts stay in the notes.

**The rest of rear art 2 and the calm idles (PR #849, #850), wired in (ART-WIRE heroes 2, `docs/notes/art-wire-heroes.md`):** three
rear in-between strips (the Dhampir's attack, the Vampire Lord's attack2, the Werewolf red look's attack) and 17 calm idles, Bataar's and
Astrax's rears among them on their second try; off the calmed list. The prompts stay in the notes.

**Boss entrance: the title card's banner (BOSS-ENTRANCE, PR #851), wired in:** the torn crimson war banner behind a boss's name as it
arrives, packed to `src/art/ui/boss-banner.webp` and laid 9-sliced behind the card's words (`docs/notes/boss-entrance.md`). The prompt
stays in `docs/notes/boss-entrance-art-prompts.md`.

**Rear art 2 and the calm idles (REAR-ART 2, PR #836; CALM-IDLES, PR #837), wired in (ART-WIRE heroes, `docs/notes/art-wire-heroes.md`):** the
Arc Blade's rears (both forms), the awakened Astral Sphinx's and Astrax's, 28 cels each, laid by `tools/rear-audit/pack.py`; 46 rear attack
in-between strips (`pack-hero-inbetweens.py`, laid as drawn, then `register-inbetweens.py`); and 38 calm standing idles laid into their
sheets' idle rows (`tools/art-wire-heroes/lay-idles.py`), Kian and Itzel among them, off the calmed list. The prompts stay in
`docs/notes/rear-art-prompts.md` and `docs/notes/calm-idles-art-prompts.md`.

**Hero Field statues (HERO-ROW), painted (PR #842) and wired in (`docs/notes/hero-row.md`):** the plinth, the stone and the veiled statue in
`art-source/hero-row/`, packed by `tools/hero-row/pack.py` into `src/art/hero-field/statue-*.webp`.
**Foe sheets sharpened (FOE-HIRES), painted (PRs #839, #840, #841, and the second tries #847, #848) and wired in (FOE-HIRES-WIRE, `docs/notes/foe-hires-wire.md`):** 25 of the 26 sheets in `art-source/foe-hires/` checked by `tools/foe-hires/check.py` and packed by `tools/foe-hires/pack.py` into `src/art/units/hires/`: the Orc Grunt, Orc Archer, Orc Brute, Skeleton, Bone Archer, Skeleton Spearman, Black and Red Werewolves, the three Grove Satyrs, the Imp, the Alpha Werewolf, Boar King, Bone Captain, Devil Leader, Gorgon Queen, Nine-Tails, Orc Warlord, Minotaur Champion and Orc Chieftain, the three Golems and Vaelkhar. The White Werewolf is sent back again (above).

**Rear views drawn again and the side-on rears (REAR-AUDIT), painted (PR #803) and wired in (REAR-ART, `docs/notes/rear-art.md`):** the 925
cels in `art-source/rear-views/` laid into 37 rear sheets by `tools/rear-audit/pack.py` (the base Strigoi's with #771's by
`tools/attack-redraw/pack-vampire-wings.py`), each set scaled as one to its sheet's body height about its feet, as most came back drawn
smaller than asked; the Inquisitor's walk 7 and 8; and Orrun's rear alternate in-betweens (`art-source/hero-attack-inbetweens/orrun-rear-alternate.png`,
packed by `tools/attack-redraw/pack-hero-inbetweens.py`). The rear attack in-betweens drawn for the old rear attacks were taken out. The
prompts stay in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`.

**Blinded, the new ailment (EIDOLON-RIDERS), painted (PR #815) and wired in:** the glare and the eye icon from `art-source/eidolon-riders/blind.png`, cut by `tools/status-fx/import-status-art.py` and laid in the status atlas's blind row in place of the gold stand-ins (`docs/notes/eidolon-riders.md`). The prompt stays in `docs/notes/eidolon-riders-art-prompts.md`.

**Landed and wired in (QUEST-BOARD-ART, `docs/notes/quest-board.md`):** the quest board's 18 paintings (PR #816): the village notice board, the six papers open and sealed (swapped in place as a paper is read), the seal (whole, cracked, broken), the nail and its flag, the stamp's frame (COMPLETE written over it in the game's letters) and the scraps, packed by `tools/quest-board/pack.py` to `src/art/quest-board/`. The prompts stay in `docs/notes/quest-board-art-prompts.md`.

**Painted on 3 December, being wired in:** Nivra's coil and spring (PR #792). Its prompts stay in `docs/notes/eidolon-epic-art-prompts.md`.

**Landed and wired in (BATTLE-VISTA, `docs/notes/battle-vista.md`):** the 17 views below the battlefield (PR #798), packed to `src/art/vista/` by `tools/battle-vista/pack.py` and laid locked to the board, each plateau measured (`tools/battle-vista/plateau.py`) and fitted under the board's tiles. Their prompts stay in `docs/notes/battle-vista-art-prompts.md`.

**The Hero Field's spirit plain and the quest notes (HERO-FIELD), painted (PR #799) and wired in:** the plain packed by
`tools/hero-field/pack.py` to `src/art/hero-field/field.webp`, the Heroes tab's background, with ALIVE life laid over it (its shafts
breathing, its rune ring's stars glowing in turn round the ring, its far stones glinting, mist and motes drifting); the note, its seal and
the board's bundle to `src/art/war-table/quest-*.webp`, pinned on the war table's map (`docs/notes/hero-field.md`). The prompts stay in
`docs/notes/hero-field-art-prompts.md`.

**Landed and wired in (ART-WIRE-5, `docs/notes/art-wire-5b.md`):** the kings' fuller sheets (PR #782, 60 sheets: cut by
`tools/combat-king/cut-art.py`, the 16-frame idles breathing slower and mirrored for the west views, each cast's light leaving the painted
hand), and the nine defeated armies' toppled war-table pieces (PR #787: packed by `tools/war-table/pack.py`, the topple ending on them).
**Landed, not used (REAR-AUDIT):** the Strigoi's seven rear cels facing away (PR #783) and Orrun's rear alternate (PR #784) came back
off-model; both were drawn again in PR #803 (below), and those are wired in. **Landed, being wired in (EIDOLON-EPIC 4):** the four Eidolon redraws with Askel's
in-breath and howl (PR #785).

**The six Eidolons' painted motions (EIDOLON-EPIC), landed (PR #775) and wired in:** the 30 strips, packed by `tools/eidolon-epic/pack_strips.py` to `src/art/eidolons/fx/motion-<id>-<beat>.webp` (6.2 MB) and played by `src/eidolonEpic.ts` from the beats in `src/eidolonEpicRules.ts` `MOTIONS` (`docs/notes/eidolon-epic.md`).

**Landed on 3 December, being wired in now:** the King First quest kings' five faces
and the three groups' crests (PR #767, wired: the faces on the quest cards, the stories and the Quest complete card, the crests on the group pick;
`tools/king-first/faces_crests.py`), and the king on the field's 80 sheets for ten rulers (PR #768, COMBAT-KING; wired by COMBAT-KING-ART: cut and lined up by
`tools/combat-king/cut-art.py`, each ruler on its own magic disc rendered in Blender, `docs/notes/combat-king-art.md`). The keep map
needs no fallback painting: its Blender castle stands.

**Landed and wired in (ART-WIRE-FINAL):** the last 24 alternate attack in-betweens (PR #770, ATTACK-INBETWEENS: 23 strips packed; Orrun's rear alternate left out, as its first cel turns the stag's head side-on, so that row keeps the shared lean) and the Blood Gargoyle's rear wings (PR #771, every cel). The Strigoi's rear sheet keeps its old art until seven cels are redrawn facing away (priority 2 above). See `docs/notes/attack-animation-review.md`, "Final alternates and rear wings".

### Merge flair: fire and dark flame (MERGE-FLAIR): landed and wired in

Every merge plays a short reaction by the hero's kind (`src/mergeFlairRules.ts`, `docs/notes/thumb-hud.md`); its effect strips are
rendered in Blender (`tools/blender-fx/merge/merge.py`, packed into `src/art/fx/merge/atlas.png`). Seventeen of the nineteen read well;
two do not: the dragons' ring of fire and the dark heroes' flame are hard cones in Blender. They were painted (`art-source/merge-flair/`, PR #731) and
are packed into the atlas in place of the renders (`PAINTED` in `tools/blender-fx/merge/pack.py`); the prompts are kept for reference. References: `src/art/fx/merge/atlas.png` (the strips as they are: one row each, `flame` is row 17, `shadow` row 19, 96 px
cells; see `atlas.json`), `docs/samples/thumb-hud/flair-dragon.png` and `flair-dark.png` (how they play on the board), and the aura
atlas `src/art/fx/aura/atlas.png` for the soft, glowing finish the effects share.

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/flame.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
A ring of fire bursting up round a small hero's feet (the hero is not drawn): seen a little from above, the ring lies flat as an ellipse
about 110 px wide at the bottom of each frame (its centre 154 px down), tongues of flame licking up from it, orange-gold at the roots
and white-yellow at the tips, rising to about 90 px high by frame 4 and falling back, thin embers drifting up; frame 1 a small flicker,
frame 10 a faint glowing ring. Soft-edged glowing flame (not cones, not cartoon spikes), as a painted fire effect in a dark gothic
fantasy game: rich colour, clean silhouette, no text, no logo, no watermark, original work. Match the soft glow of the effects in
src/art/fx/aura/atlas.png.
```

```
Repository hpatter9/legends-of-the-fall, branch art/merge-flair. Save as art-source/merge-flair/shadow.png.
A horizontal strip of 10 animation frames, each 192 x 192 px (the whole image 1920 x 192), on a fully transparent background.
Dark flame rising round a small hero standing at the middle (the hero is not drawn; leave a clear upright gap about 50 px wide and
100 px tall above the point 154 px down): wisps of deep violet and black fire curling up on both sides and behind, edged with a thin
magenta-violet glow, from a dark pool of light on the ground; rising to about 120 px by frame 5, thinning to drifting smoke by frame 10.
Soft-edged, smoky and alive (not cones or spikes), as a painted effect in a dark gothic fantasy game: rich colour, clean silhouette,
no text, no logo, no watermark, original work. Match the soft glow of the effects in src/art/fx/aura/atlas.png.
```

Earlier prompt files whose art has all landed: army war room, the assault holds, battle polish, the Bloodtusk structures, the castle tab,
the royal hall, cosmetics, crown terraces, expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's
king's banner (PL1, PR #734), King First's eight emblem sheets, tree band, node frames, king's plate and king card (PR #732; wired in
KING-FIRST 7), and the 45 awakened heroes repainted at twice the size (HERO-HIRES, wired as HERO-HIRES-WIRE:
`docs/notes/hero-hires.md`). The castle remake and
the royal hall, cosmetics, crown terraces, the art sweep's coin, arrows, small icons, chests and tomes (ART-SWEEP A to G, wired in:
`notes/art-sweep.md`), expansion 2, the living screens, Inti and Minh, the pause medallion, quest complete, the release
audit, relics, the rune bench, the shattered crown, the twenty heroes, the Weekly Trial, the store screens and icon, the party line's king's banner (PL1, PR #734), the war table (WAR-TABLE, PR #766: wired in by WAR-TABLE-ART). The castle remake and
the Bloodtusk weathering prompts are retired (the castle tab becomes the Keep map; the Assault was withdrawn).
- **Cutscene paintings** (CINE-PAINTED 1 to 55, [cine-painted](notes/cine-painted-art-prompts.md), the owner's PR #725): the 16 lands,
  the 28 foes, the 10 rulers and the Last Keep's title panel, wired by CINE-WIRE (`src/art/cine/`, `src/render/paintedArt.ts`); every
  story film now plays painted.

Wired by ART-WIRE-SMALL (`notes/art-wire-small.md`): the tutorial's pointing hand (FS1), the trait perks' summons, the battlefield
traps, life and set pieces (LAND-IDENTITY; its sheet 3's last row, the small creatures' frames, came back as specks and is not used),
the nemesis temperaments, the ground fire loop, Ilyra's guardian (frames 3 and 4 are cut by their cell's edge and are left out), the
stone golem and the Sort, Filter and pack-tab buttons.
## Adding a request (for builders)

When a change needs art that the packs and `src/art/` don't have:

1. Write the prompts in `docs/notes/<topic>-art-prompts.md` as CLAUDE.md says (one fenced prompt per image or sheet: the repo, the
   `art/<topic>` branch, the file under `art-source/`, the canvas size, a transparent background, the game's style, and a line naming
   the reference files in the repo to look at), and **copy each prompt in full into The prompts section of this file** too: the
   owner pastes from this one file.
2. Add one row to **The list** above: priority (1 = a player sees it all the time or a stand-in looks bad; 2 = often; 3 = rarely), the
   request's name, the image count, a link to the prompts, the branch, and one line on what it is for.
3. Use a plain stand-in in the game until the art lands, and say so in your note.
4. When the art is merged and wired in, move the row to **Done** and take its prompts out of **The prompts**.
