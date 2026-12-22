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
| 1 | DUCHESS-EIDOLON: Duchess herself (**the turnaround first, alone: every other image is matched to it**) | 6 (1 to 6) | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) | `art/duchess-eidolon` | One goat everywhere in place of today's three: the turnaround, her four looks as the Eidolons are bound (the camp, the castle, the board), and her face on quests |
| 1 | DUCHESS-EIDOLON: the seventh Eidolon | 5 (7 to 11) | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) | `art/duchess-eidolon` | Her figure, her card and three motion strips, as the other six Eidolons have (stand-ins until then; not shown to players while the switch is off) |
| 2 | DUCHESS-EIDOLON: her place, her chain and her fights | 6 (12 to 17) | [duchess-eidolon-art-prompts.md](notes/duchess-eidolon-art-prompts.md) | `art/duchess-eidolon` | The seventh place on the Eidolons page, bare and filled; the five things of her quest chain on one sheet; the great beast and the goat on the board; the garland, ribbon and bell in place of her three hats |
| 1 | OWNER-LIST D: the Iron Stag, one look (**the owner chose B: the white-bearded king in red**) | 1 | [owner-list-d-art-prompts.md](notes/owner-list-d-art-prompts.md#the-iron-stag-one-look-item-4-is-the-stag-king-black-or-white) | `art/iron-stag` | The first ruler is two different men: a Black king in blue and gold on the badge, the king's pick and the films; a white-bearded king in red on the battlefield, the throne and the Crown Terrace (`docs/samples/owner-list-d/iron-stag-contact-sheet.png`). Choice B repaints the one film figure; choice A the atlas, the seated figure and six battlefield strips. Nothing is changed until then |
| 2 | OWNER-LIST D: Raiden's hands | 2 | [owner-list-d-art-prompts.md](notes/owner-list-d-art-prompts.md#raidens-hands-item-5-raiden-drawn-art-screen-his-hands-are-backwards) | `art/owner-list-d` | Raiden's painting and its cut-out with the hands put right: his left hand is painted as a right hand (the back of the hand to us, no thumb, the stick behind it) and his raised right fist sits a quarter-turn wrong on its wrist. The old painting stays until then |
| 1 | ROOKERY-TOWER: the raven tower's room in three layers, and a raven lifting off | 4 | [rookery-tower-art-prompts.md](notes/rookery-tower-art-prompts.md) | `art/rookery-tower` | The Rookery as a real raven tower (the owner's call): the loft's night sky and lands, its wall with the window cut out and the perches, the letter desk and a hanging cage, painted to one plan so the ravens fly out through the window; and the raven's take-off and landing. The Rookery's tab and every draw show it (stand-ins composed from other paintings until then; packed by `tools/rookery-tower/pack.py`) |
| 1 | RAVENS: the ravens, the seal, the letters, the tokens, the horizon | 9 | [ravens-art-prompts.md](notes/ravens-art-prompts.md) | `art/ravens` | Summoning as ravens sent to heroes (RAVENS stage 4): the ravens in flight, perched and carrying a letter, the king's seal pressed, a letter sealed and opened, a token a class, the Heroes screen's horizon of far campfires and its fire, the heroes' silhouettes a class (the Rookery's inside is ROOKERY-TOWER's request now; stand-ins until then; cut by `tools/ravens/cut.py`) |
| 1 | The Boon pick (LONG-ROAD 5) | 4 | [long-road-5-art-prompts.md](notes/long-road-5-art-prompts.md) | `art/long-road-5` | The Long Road's mid-boss Boon pick as a full-screen moment: two card frames (an Eidolon's hoard, a Storied Boon), the king's seal the chosen card is swept into, and the screen's backdrop (drawn in the stylesheet until then) |
| 2 | KING-FIRST's 45 royal spells, painted | 8 sheets | [painted-magic-art-prompts.md](notes/painted-magic-art-prompts.md#king-firsts-45-royal-spells-painted-magic-merge-docsnotespainted-magic-mergemd) | `art/painted-magic-kf` | The king's newer spells in the painted battle style of the first 35 (PR #904): one sheet a school, cut by `tools/painted-battle/pack-magic.mjs` |
| 3 | OWNER-LIST D: the Treasury's raven packs | 4 | [owner-list-d-art-prompts.md](notes/owner-list-d-art-prompts.md#the-treasurys-raven-packs-item-1-ravens-are-called-stones-when-gained-from-a-chest) | `art/owner-list-d` | The store builds' four raven packs still show the old purple summoning stones (`src/art/treasury/shop_stones_1..4.webp`); ravens with sealed letters in their place (the old pictures stay until then) |

Every other request has landed and is wired in (the last, PR #900, the Long Road's eight, by LONG-ROAD-ART). New rows go above. The kings' floating discs are made in Blender (the owner's call), not painted.

**Not wanted any more:** the paintings for the intro film and the Eidolon films. The films are remade as shadow plays, which need no paintings.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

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

### OWNER-LIST D: the Iron Stag, one look (`art/iron-stag`; the owner chose B, the white-bearded king in red: one painting; the reasoning in `docs/notes/owner-list-d-art-prompts.md`)

**The Iron Stag's film figure (`art-source/cine/ruler-iron_stag.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/iron-stag, file art-source/cine/ruler-iron_stag.png (replacing the old figure).
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Iron Stag as he is drawn in src/art/rulers/iron_stag.png and art-source/king-field/iron_stag-idle-se.png: an older white man with pale weathered skin, white hair and a long full white beard, a gold crown, heavy dark steel plate armour with gold trim, a great red cloak trimmed in ermine with a gold stag on it, and a longsword held point-down before him. The Veteran: old scars, a treasured keepsake and a steady hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, one hand raised in command and the other on the pommel of his sword, filling most of the canvas height (the same place and size as the old figure, reference), warm rim light, on a fully transparent background (a clean cut-out). The face clear and well lit: it is cut out as his portrait.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work.
```

References: src/art/rulers/iron_stag.png and art-source/king-field/iron_stag-idle-se.png (the man and the costume to paint); src/art/cine/ruler-iron_stag.webp (the old figure: the pose, the place, the size and the finish to keep, NOT the man or the blue surcoat); src/art/crown-terrace/ruler-iron_stag.webp (the same king seated)

### OWNER-LIST D: Raiden's hands (`art/owner-list-d`, files under `art-source/heroes-20/`)

**R1. Raiden's painting, the hands put right (`art-source/heroes-20/warDrummer.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/heroes-20/warDrummer.png (replacing the old painting).
Repaint this upright 1024 x 1536 hero painting for a mobile game, keeping EVERYTHING as it is in the reference (src/art/heroes/warDrummer.webp) except the two hands: Raiden, Thunder of the Keep, a broad-shouldered Japanese taiko drummer with a topknot and a white headband, an open dark-blue happi coat with gold wave patterns over lacquered red samurai shoulder guards and tassets, dark hakama, black and gold greaves; a great oxhide taiko drum on a wooden frame on his back; on a grassy ridge in a thunderstorm, rings of golden sound rolling out over hills, banners and a far castle. The same pose, the same costume, the same framing, colours, light and background, the figure in the same place and at the same size.
Fix the hands, which are drawn wrong in the reference:
- His LEFT hand (the lower one, at the right of the picture, holding the drumstick that rests on the drum's skin) is painted as a right hand: we see the back of the hand, with no thumb, and the stick passes behind it. Paint a correct LEFT hand closed round the stick in a firm hammer grip: the stick lies across the palm, the four fingers wrap round the FRONT of the stick with their fingertips towards us, and the thumb closes over them on the side nearest the drum (the stick's striking end), the little finger nearest the gold butt cap.
- His RIGHT hand (the raised one, at the top left) sits a quarter-turn wrong on its wrist: the stick runs straight on from the forearm as if it grew out of the bracer. Paint a correct RIGHT fist gripping the stick near its butt end, the wrist cocked back for a downward strike so the stick makes a clear angle with the forearm, the knuckles in a row across the top of the fist, the thumb wrapped round on the side of the striking end, and a short length of the butt showing below the little finger.
Both hands: five fingers each, natural proportions, the same skin tone and the same black and gold bracers as the reference.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work. A full painted scene: no transparency.
```

References: src/art/heroes/warDrummer.webp (the painting to keep: change only the hands); docs/samples/owner-list-d/raiden-hands.png (the two hands as they are now, enlarged); src/art/awakened/awakened_warDrummer.png (his sprite: how he holds the sticks)

**R2. Raiden's cut-out, the same figure (`art-source/heroes-20/warDrummer-cutout.png`)**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/heroes-20/warDrummer-cutout.png (replacing the old cut-out).
The same figure as the corrected art-source/heroes-20/warDrummer.png, alone: Raiden with his drum, its frame and his two drumsticks, the whole figure from head to boots, cut out cleanly on a FULLY TRANSPARENT background, 1024 x 1536, the figure in the same place and at the same size as in the old cut-out (reference). Both hands as corrected in that painting: the left hand (at the right of the picture) a true left hand with its fingers round the front of the stick and its thumb closed over them; the raised right hand a true right fist with the stick at an angle to the forearm. No ground, no storm, no sound rings, no shadow.
In the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry). No text, no lettering, no logos, no frame, no UI, no watermark; original work.
```

References: src/art/heroes/warDrummer-portrait.webp (the old cut-out: the same figure, place and size); the corrected art-source/heroes-20/warDrummer.png from R1

### OWNER-LIST D: the Treasury's raven packs (`art/owner-list-d`, files under `art-source/owner-list-d/`)

**T1. A brace of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_1.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A brace of ravens": two ravens perched side by side on a small gilded perch, each with a sealed letter (red wax) in its beak. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 1 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_1.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

**T2. A flight of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_2.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A flight of ravens": five ravens taking wing together from a gilded perch, sealed letters in their beaks. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 2 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_2.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

**T3. An unkindness of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_3.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "An unkindness of ravens": a gilded rookery cage-stand crowded with a dozen ravens, several taking off, sealed letters among them. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 3 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_3.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

**T4. A conspiracy of ravens**

```text
Repository hpatter9/legends-of-the-fall, branch art/owner-list-d, file art-source/owner-list-d/shop_ravens_4.png.
Paint a shop pack picture for a mobile game, 768 x 768 px on a fully transparent background, shown at 192 x 192: "A conspiracy of ravens": a great gilded rookery tower-top with a dark cloud of ravens wheeling up out of it, sealed letters carried among them, a soft gold glow behind: the richest of the four. The raven is the game's own: a large glossy black raven with a heavy beak, a wedge tail and a blue-violet sheen (look at src/art/ui/sweep/stone.webp). Pack 4 of 4: each richer and fuller than the one before, the same angle and light in all four, the picture centred with a 6% clear margin, a bold silhouette readable at 96 px.
In the game's painted gothic dark-fantasy style: hand-painted, gilded brass and gold trim, rich colour, crisp edges. No text, no numbers, no logos, no frame, no watermark; original work.
```

References: src/art/ui/sweep/stone.webp (the game's raven with its letter); src/art/treasury/shop_stones_4.webp (the old pack picture: the size, the angle and the richness to match, NOT the stones); src/art/treasury/shop_crowns_1.webp (a sister pack's finish)

### ROOKERY-TOWER (`art/rookery-tower`, files under `art-source/rookery-tower/`; reasoning and the file table in `docs/notes/rookery-tower-art-prompts.md`)

The stand-ins named below (`src/art/rookery-tower/...`) are on the branch `claude/rookery-tower`, not on `main`: open them there. Paint image 4
after the RAVENS request's raven in flight and perched, so the bird is the same.

The three room paintings are one scene split by depth: paint them to the same plan, in one sitting.

**1. The sky and the lands beyond**

```
Paint the night sky and the lands beyond, as seen through the window of a raven tower, for Legends of the Last Keep
(hpatter9/legends-of-the-fall, branch art/rookery-tower). Canvas 1024 x 1024, opaque, no frame, no window drawn: only the view. This
picture lies BEHIND a separate wall painting whose tall pointed-arch window is cut out, so only its middle shows; keep everything that
matters inside the middle 74% of the width and between 12% and 88% of the height.
The upper 62%: a deep blue-violet night sky, a bright moon in the upper LEFT, thin silver clouds, many small stars. A band from 62% to
76% of the height: the far horizon of the realm seen from high up, west to east, as small dark silhouettes with a few tiny warm lights:
pine forest and a volcano's faint glow at the left, hills, a war camp's fires and a ruined aqueduct in the middle, a temple and snowy
peaks at the right. Below 76%: nearer dark hills, a river catching the moonlight, mist. No birds, no figures. The horizon band must stay
calm and dark enough that a small bright gold glint laid over it by the game reads clearly anywhere along it.
Dark gothic fantasy, hand-painted, rich colour, painterly, clean silhouettes, no text, no logos, no watermark, original work. Match the
look of the references: src/art/camp/overlook.png (the same realm by day), src/art/cine/key-last-keep.webp, src/art/war-table/map.webp
(where each land lies, west to east).
Output art-source/rookery-tower/sky.png, 1024 x 1024, opaque.
```

**2. The wall and its window**

```
Paint the back wall of the top loft of a raven tower, seen from inside, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/rookery-tower): the room where the king's ravens are kept and sent. Canvas 1024 x 1536, upright, with the WINDOW CUT OUT AS
TRANSPARENT: this picture lies over a separate sky painting and under a separate foreground painting, and the game's ravens are drawn
on top of it, so paint NO ravens and NO desk here.
Where things must stand (shares of the canvas, exact, as the game places ravens by them):
- The top 13%: dark timber rafters and beams across the loft, calm and dim (the screen's title lies over them).
- One tall pointed gothic arch window, its opening fully TRANSPARENT, from x 27% to 73% and from y 14% (the point of the arch) to y 47%
  (a stone sill). The arch springs at about y 30%. A dressed pale-stone frame round it and a stone sill ledge under it a little wider
  than the opening. No glass, no bars, no mullion: the ravens fly through it.
- Six wooden perches fixed to the wall, each a short horizontal peg or bar about 12% of the width long on an iron bracket, its TOP edge
  where a bird's feet stand: three up the left side centred at x 18.5%, at y 27%, 38% and 49%; three up the right side centred at
  x 81.5%, at the same heights.
- One long wooden beam on two iron brackets under the window, its top edge at y 56%, from x 20% to x 80% (four ravens sit along it).
- Below the beam, from y 60% down: plain dark stone wall falling into shadow, a few nesting holes with straw at the far left and right,
  nothing bright (a desk painting covers this part from y 68% down).
The wall: old blue-grey stone blocks, moonlight spilling cold round the window, warm candle glow rising from below, an iron wall sconce
with a lit candle low on each side at about y 62%. Keep everything that matters inside the middle 76% of the width (the sides may be cut
off on a narrow phone). The stone must be mid-dark, not black: black ravens are drawn against it and must show.
Dark gothic fantasy, hand-painted, gilded brass and gold trim on the ironwork, rich colour, painterly, clean silhouettes, no text, no
logos, no watermark, original work. Match the look of the references: src/art/keep-map/sanctum.webp (this tower from outside),
src/art/cine/key-last-keep.webp, src/art/war-table/table.webp, and src/art/rookery-tower/wall.webp (the stand-in this replaces: the same
plan, to be painted properly).
Output art-source/rookery-tower/wall.png, 1024 x 1536, transparent window opening, the rest opaque.
```

**3. The desk and the cage (the foreground)**

```
Paint the foreground of the raven tower's loft for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/rookery-tower): the
king's letter desk and what hangs nearest to us. Canvas 1024 x 1536, upright, TRANSPARENT background: only the things below are
painted, everything else left fully transparent. This picture lies over the wall painting; the game draws the ravens, a letter and a
wax seal on top of it.
Where things must stand (shares of the canvas, exact):
- The desk: a heavy dark oak writing desk seen from above and in front, filling the canvas from y 68% to the bottom edge, its far edge
  a straight line at y 68% running the full width, its top receding towards it. The MIDDLE of the desk top, from x 30% to 70% and y 72%
  to 88%, kept clear, plain wood: the game lays the letter and the falling seal there (centred at x 50%, y 79%).
- On the desk at its left end: a lit candle in a brass holder, its flame's tip at exactly x 14.2%, y 68.6%; an inkwell and a black
  raven-feather quill beside it. At its right end: a second lit candle, its flame's tip at exactly x 85.8%, y 71.3%; a stick of red
  sealing wax, a rolled map.
  (Paint the candles WITHOUT flames, wick only: the game draws the flames so they can flicker.)
- Low on the desk's left, around x 28%, y 91%: a small stack of two or three sealed letters with red wax seals.
- The lowest 12% of the canvas darker and calm (the screen's buttons lie over it).
- Hanging nearest to us from the top edge at the upper RIGHT, between x 78% and 97% and from the top down to y 20%: an empty wrought-iron
  raven cage on a chain, dark with gilt highlights. Nothing else above y 66%; the window (x 27% to 73%, y 14% to 47%) and the perches
  either side of it must stay clear.
Warm candlelight on the desk, deep shadows. Dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, painterly, clean
silhouettes, no text, no logos, no watermark, original work. Match the look of the references: src/art/war-table/table.webp and
src/art/war-table/candle.webp (the wood and the candle), src/art/quest-board/paper-letter-sealed.webp (the letters), and
src/art/rookery-tower/fore.webp (the stand-in this replaces: the same plan, to be painted properly).
Output art-source/rookery-tower/fore.png, 1024 x 1536, transparent background.
```

**4. The raven lifting off and landing**

```
Paint a sprite sheet of a raven lifting off for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/rookery-tower): EXACTLY
6 frames in one row, each a 256 x 256 cell, read left to right: (1) perched, crouching to spring; (2) springing, wings half open;
(3) wings thrown fully up, feet leaving the perch; (4) first downbeat, body rising; (5) wings low, legs tucking; (6) in level flight,
wings rising, matching the first frame of the flight sheet. The game plays it forwards for a take-off and backwards for a landing.
The same large glossy black raven as art-source/ravens/raven-fly.png and raven-perch.png (heavy beak, ragged wedge tail, fingered wing
tips, a faint blue-violet sheen, one small bright eye), side view facing RIGHT. In frame 1 its feet are on the cell's ground line at 85%
of the cell's height and the bird is centred; it stays the same size throughout and rises no more than 15% of the cell by frame 6. A 10%
clear margin in every cell. Hand-painted dark gothic fantasy, bold clean silhouette readable at 32 px, crisp edges, no motion blur, no
shadow, no perch drawn. Look at src/art/ui/sweep/stone.webp for the game's raven.
Output art-source/rookery-tower/raven-lift.png, 1536 x 256, transparent background, no text.
```

### RAVENS (`art/ravens`, files under `art-source/ravens/`; reasoning and the file table in `docs/notes/ravens-art-prompts.md`)

**1. The ravens in flight**

```
Paint a sprite sheet of a raven in flight for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 8 frames
in one row, each frame a 256 x 256 cell, one full wingbeat read left to right (wings high, sweeping down, low, rising back), the bird
flying to the RIGHT in side view, the same size and place in every cell, centred, with a 10% clear margin. A large glossy black raven, its
heavy beak, ragged wedge tail and fingered wing tips clear, a faint blue-violet sheen on the feathers, one small bright eye. Hand-painted
dark gothic fantasy, bold clean silhouette readable at 32 px, crisp edges, no motion blur, no shadow, no ground. Look at
src/art/ui/sweep/stone.webp and src/art/keep-map/sanctum.webp for the game's raven. Output art-source/ravens/raven-fly.png, 2048 x 256,
transparent background, no text.
```

**2. The raven perched**

```
Paint a sprite sheet of a raven perched for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 4 frames in
one row, each a 256 x 256 cell, an idle loop: sitting still, turning its head, ruffling its wings, cawing with its beak open. The same
glossy black raven as the flight sheet (heavy beak, wedge tail, blue-violet sheen), side view facing RIGHT, standing on nothing (its feet
on the cell's ground line at 85% of its height), the same size and place in every cell. Hand-painted dark gothic fantasy, bold silhouette
readable at 32 px, crisp edges, no shadow, no perch drawn. Look at src/art/ui/sweep/stone.webp. Output art-source/ravens/raven-perch.png,
1024 x 256, transparent background, no text.
```

**3. The raven carrying a letter**

```
Paint a sprite sheet of a raven flying home with a sealed letter for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ravens): EXACTLY 8 frames in one row, each a 256 x 256 cell, one full wingbeat as in a flight cycle, the bird flying to the RIGHT in
side view, a folded letter of old cream parchment held in its beak with a round red wax seal on it, the letter swinging a little with the
beat. The same glossy black raven as the flight sheet. Same size and place in every cell, centred, 10% clear margin. Hand-painted dark
gothic fantasy, bold silhouette readable at 32 px, crisp edges, no blur, no shadow. Look at src/art/ui/sweep/stone.webp (the raven with
its letter). Output art-source/ravens/raven-letter.png, 2048 x 256, transparent background, no text.
```

**4. The king's seal pressed into wax**

```
Paint a sprite sheet of the king's seal being pressed into wax for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/ravens): EXACTLY 6 frames in one row, each a 384 x 384 cell, seen from straight above: (1) a pool of molten deep-red wax, glossy; (2)
a gold signet seal descending, its shadow on the wax; (3) the seal pressed in, wax squeezing out round its rim; (4) the seal lifting away;
(5) the pressed seal with a crowned raven crest in relief, still glistening; (6) the finished seal, set and matte with a soft sheen, its
rim puddled and uneven, the crowned raven crest crisp. The wax centred and the same size in every frame. Hand-painted dark gothic fantasy,
rich crimson and gold, crisp edges, readable at 96 px. Look at src/art/ui/sweep/stone.webp for the raven and src/art/relics/stormRing.webp
for the gold. Output art-source/ravens/seal-press.png, 2304 x 384, transparent background, no text, no letters in the crest.
```

**5. The letters, sealed and opened**

```
Paint two letters for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens), side by side, each in a 512 x 768 cell:
LEFT, a sealed letter: a folded sheet of old cream parchment, its edges worn, tied with a thin dark-red ribbon, closed with a round red
wax seal pressed with a crowned raven crest, seen from the front, upright. RIGHT, the same letter opened: the parchment unfolded flat,
upright, its fold creases showing, the broken seal's halves on its top edge, its middle covered in lines of faint brown handwriting that is
NOT readable (scribble strokes only, no real letters or words), a small ink flourish at the foot. Hand-painted dark gothic fantasy, warm
parchment and crimson, crisp edges, readable at 128 px. Look at src/art/ui/page.png for the parchment. Output
art-source/ravens/letters.png, 1024 x 768, transparent background, no legible text.
```

**6. The heroes' tokens, one a class**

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

**7. The horizon of far campfires**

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

**8. A far campfire**

```
Paint a sprite sheet of a small far-off campfire for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/ravens): EXACTLY 6
frames in one row, each a 128 x 128 cell, a flicker loop: a little fire of a few logs with orange and gold flames, a warm round glow on the
ground round it and a thin curl of smoke rising, the flames changing shape frame to frame, centred, its base on the cell's ground line at
80% of its height. Seen from a little above, as from far away. Hand-painted, warm, crisp at 48 px. Look at src/art/fx/ (the game's
campfire, rendered) for its colour. Output art-source/ravens/campfire-far.png, 768 x 128, transparent background, no text.
```

**9. The heroes' silhouettes, one a class**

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

### The Boon pick (`art/long-road-5`, files under `art-source/long-road/`; reasoning in `docs/notes/long-road-5-art-prompts.md`)

**1. A Boon card's frame, an Eidolon's hoard**

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Boon from an
Eidolon's hoard: a tall playing-card frame of dark aged bronze with fine engraved filigree, a narrow inner bevel, small rivets at the
four corners and a faint violet-silver sheen along the edges (the card is tinted to each Eidolon's colour in the game, so keep the metal
fairly neutral). The middle is fully transparent: only the frame is painted, about 28 px thick on every side, with the corners ornate and
the long edges plain enough to stretch. Look at src/art/ui/page.png and docs/samples/road-boons/pick-393.jpg for the game's look. Output
art-source/long-road/boon-frame-eidolon.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

**2. A Boon card's frame, a Storied Boon**

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Storied Boon, the
rarest kind: the same shape and thickness as a hoard's frame (a tall playing card, about 28 px of frame on every side, the middle fully
transparent), but in bright polished gold with raised laurel and crown ornament at the corners, small set gems (one ruby at the top, one
sapphire at the foot) and a warm glow at its edges, so it stands out beside the bronze ones at a glance. The long edges plain enough to
stretch. Look at src/art/relics/stormRing.webp and src/art/relics/voidLens.webp for the gold and gems. Output
art-source/long-road/boon-frame-storied.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

**3. The king's seal**

```
Paint the king's seal for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5): a round wax seal of deep
crimson red, its edge pooled and uneven as poured wax is, pressed with the keep's crest (a crowned shield with crossed swords, as in
src/art/ui/battle-crest.png) in relief, a little gold leaf caught in the wax, lit warmly from the top left with a soft shadow under it. Seen
straight on. The chosen Boon is swept into it, so it reads as the king's own mark. Output art-source/long-road/king-seal.png, 256 x 256,
transparent background outside the seal. Hand-painted, crisp edges, no text.
```

**4. The Boon pick's backdrop**

```
Paint a tall backdrop for the Boon pick in Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), a full
phone screen held upright: a dark war tent at night after a battle, seen from inside, a heavy table in the lower half lit by a single
lantern, spoils and a velvet cloth laid on it, banners and shadow above, the middle third left dim and empty so three cards and their words
read clearly over it. Deep browns, crimson and gold, low contrast in the middle. Output art-source/long-road/boon-backdrop.png, 1024 x
1792, opaque. Hand-painted, no text.
```

**KING-FIRST's 45 royal spells, painted** (eight sheets, one a school; references: `src/art/fx/painted-magic.webp`, `src/art/fx/painted-fields.webp`, `art-source/battle-effects/storm.png`).

#### Steel (the Iron Stag): Shield Bash, Spear Throw, Pike Wall, Iron Skin, Unbroken

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-iron-stag.png at 1536 × 1920 (5 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Steel (the Iron Stag) school of the king's royal spells. EXACTLY 20 separate illustrations, 4 equal columns by 5 equal rows, seamless TRANSPARENT background. 5 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: cold steel grey, polished silver highlights, deep blue-black shadow, brass rivets and sparks of white. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SHIELD BASH. Four stages: a heavy round steel shield-shaped shockwave strikes from the left: a small bright clang spark, then a full crescent of white-steel impact with a star-shaped flash and flying rivets, then the crescent cracking into silver shards, then a few spinning brass flecks low by the ground. Row 2: SPEAR THROW. Four stages: a single long steel spear flying left to right with a pale wind streak behind it: first the spear blurred as it is thrown, then the spear sharp and level with its streak, then the spear point striking with a white star, then broken wooden haft pieces and a puff of grey dust. Row 3: PIKE WALL. Four stages: a short wall of iron-tipped pikes rising out of the ground, seen side-on and three pikes wide: points just breaking the earth with dust, pikes half up, the full bristling wall with a gleam on every point, then pikes sinking back with clods of earth. Row 4: IRON SKIN. Four stages: a protective sheen of interlocking steel scales, an EMPTY CENTRE for a character: a ring of silver scales forming at the feet, the scale-shell rising to full height with a bright edge, the shell holding with cold blue glints, then the scales flaking away as grey motes. Row 5: UNBROKEN. Four stages: a defiant upright banner of light with an anvil-shaped steel crest, an EMPTY CENTRE for a character: a small spark of white at the feet, a tall column of silver-blue light with an anvil crest and riveted edge, the column pulsing with a brass halo, then thin silver threads fading upward.
```

#### Fire (the Ash Empress): Ember, Hearthfire, Cinders, Flame Leap, Phoenix Ash, Inferno, Heat Haze

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-ash-empress.png at 1536 × 2688 (7 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Fire (the Ash Empress) school of the king's royal spells. EXACTLY 28 separate illustrations, 4 equal columns by 7 equal rows, seamless TRANSPARENT background. 7 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep crimson, molten orange, white-gold cores, charcoal-black edges and grey ash. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: EMBER. Four stages: a compact firebolt: a small spark igniting, a tight comet of white-gold flame with a short crimson tail, the bolt bursting into a cup of flame on the ground, then a few glowing embers and a curl of ash. Row 2: HEARTHFIRE. Four stages: a warm healing hearth-flame, an EMPTY CENTRE for a character: a ring of low golden flames at the feet, the flames rising softly with amber light and floating sparks, a gentle full glow with small heart-shaped embers, then the ring sinking to a soft orange glow. Row 3: CINDERS. Four stages: a cone of blown sparks spreading upward to the right: a tight spray of red sparks at the base, a wide fan of orange cinders with white-hot specks, the fan scattering into drifting glowing ash, then a few last cinders fading. Row 4: FLAME LEAP. Four stages: a ring of fire where a hero lands, seen side-on: a small flare at the centre, a full ring of tall flame erupting outward from the landing with a white-gold core, the ring collapsing into curling flame tongues, then scorched embers on the ground. Row 5: PHOENIX ASH. Four stages: a small phoenix of flame rising from a pile of ash, an EMPTY CENTRE for a character: glowing ash with a single spark, a fiery bird with spread wings of orange and crimson lifting upward, the bird bursting into a shower of golden feathers of flame, then drifting gold feathers and smoke. Row 6: INFERNO. Four stages: a great eruption from cracked ground: glowing cracks splitting the earth, a towering wall of fire with a molten white core and black smoke edges, the eruption breaking into flying lava drops and flame, then smouldering ground with thin smoke. Row 7: HEAT HAZE. Four stages: a shimmering shroud of heat, an EMPTY CENTRE for a character: wavy orange ripples rising at the feet, a tall shimmering column of rippling amber air with pale gold edges, the ripples distorting and spiralling, then a few faint heat wisps.
```

#### Sun (the Sun Viper): Sunspark, Viper Strike, Radiance, Dawn

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-sun-viper.png at 1536 × 1536 (4 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Sun (the Sun Viper) school of the king's royal spells. EXACTLY 16 separate illustrations, 4 equal columns by 4 equal rows, seamless TRANSPARENT background. 4 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: gold and ivory light, amber, warm white cores and emerald-green venom accents. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SUNSPARK. Four stages: a falling mote of sunlight: a tiny four-pointed star high up, the star diving with a short golden trail, a bright starburst on the ground with ivory rays, then scattered gold motes. Row 2: VIPER STRIKE. Four stages: a striking serpent of light: a coiled golden snake shape glowing on the ground, the serpent lunging upward with fangs of white light and green venom drops, the strike splashing into emerald venom and gold sparks, then a few green drops and gold flecks. Row 3: RADIANCE. Four stages: a gentle healing radiance, an EMPTY CENTRE for a character: soft golden rays opening at the feet, a tall halo of ivory light with warm amber rays, the halo shimmering with drifting gold petals of light, then fading sparkles rising. Row 4: DAWN. Four stages: a sunrise of resurrection: a thin line of gold on the horizon at the ground, a great half sun rising with long ivory rays fanning upward, the rays breaking into golden birds of light flying up, then fading warm motes.
```

#### Ice (the Frost Witch): Ice Shard, Frost Armour, Hail, Mending Frost, Glacier, Absolute Zero

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-frost-witch.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Ice (the Frost Witch) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: pale turquoise, icy white, deep navy edges and diamond glints. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: ICE SHARD. Four stages: a single flying shard of ice: a small frost spark, a long sharp crystal shard with a white edge in flight, the shard shattering on the ground into a star of ice splinters, then tiny diamond flecks. Row 2: FROST ARMOUR. Four stages: a shell of ice armour, an EMPTY CENTRE for a character: frost spreading on the ground, tall translucent ice plates forming a shell with white cutting edges, the shell gleaming with a cold blue glint, then plates cracking and falling as ice flakes. Row 3: HAIL. Four stages: a shower of hailstones from above over a wide area: a few hailstones falling, a dense shower of white hailstones with short streaks, the stones bouncing and shattering into ice chips on the ground, then scattered melting chips. Row 4: MENDING FROST. Four stages: a healing frost bloom, an EMPTY CENTRE for a character: a snowflake glyph glowing at the feet, soft turquoise frost flowers rising round the figure, the flowers releasing a gentle drift of glowing snow, then a few snowflakes fading. Row 5: GLACIER. Four stages: a sheet of glacier ice sweeping sideways along the ground from left to right: thin frost lines, a long low ridge of jagged turquoise ice, the ridge at full height with white crests and mist, then the ice crumbling into slush and glints. Row 6: ABSOLUTE ZERO. Four stages: a deep freeze from the sky: a cold white star overhead, a falling column of pale blue frost light with crystals, a great frost-burst on the ground with radiating ice spikes, then a hanging veil of frozen mist and diamonds.
```

#### Storm (the Storm Corsair): Spark, Squall, Static, Sea Spray, Ball Lightning, Eye of the Storm

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-storm-corsair.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Storm (the Storm Corsair) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: electric sapphire, sea-green, white-blue cores, indigo edges and spray. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: SPARK. Four stages: a small jumping spark: a blue-white point, a crackling zigzag spark leaping down to the ground, a bright star of fine filaments at the contact, then tiny blue forks fading. Row 2: SQUALL. Four stages: a healing rain squall over a wide area: a small dark-blue cloud, the cloud raining soft silver-blue drops with a sea-green glow, the rain splashing in gentle rings on the ground, then a few last drops and mist. Row 3: STATIC. Four stages: a cross-shaped crackle of static along the ground: a spark at the centre, four zigzag arms of static running out in a plus shape, the arms branching and flickering, then fading blue threads. Row 4: SEA SPRAY. Four stages: a protective wave of sea spray, an EMPTY CENTRE for a character: a curl of sea-green water at the feet, a tall wave arching round with white foam and a shimmering shield edge, the wave breaking into spray and droplets, then mist and foam flecks. Row 5: BALL LIGHTNING. Four stages: a rolling ball of lightning moving downward: a crackling small orb, a large bright orb of blue-white energy with arcs whipping round it and a trail, the orb bursting into a web of arcs, then scattered sparks. Row 6: EYE OF THE STORM. Four stages: a lightning strike from a small storm eye above: a tiny swirling indigo cloud eye, a jagged white-blue bolt from the eye to the ground with a burst at its foot, the bolt branching and fading into after-images, then wisps of cloud and sparks.
```

#### Thorns (the Rose Duchess): Thorn Dart, Rosewater, Briar Lash, Thorn Mantle, Wilt, The Garden's Due

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-rose-duchess.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Thorns (the Rose Duchess) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep crimson rose, dark thorny green, gold pollen and violet shadow. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: THORN DART. Four stages: a flying thorn dart: a small green sparkle, a long sharp curved thorn flying with a red-tipped point and a short leaf trail, the dart striking with a burst of green poison and red petals, then a few falling petals. Row 2: ROSEWATER. Four stages: a healing spring of rosewater, an EMPTY CENTRE for a character: a ring of pink water at the feet, a fountain of rose-pink water with floating petals rising round the figure, the fountain shimmering with gold pollen, then petals drifting down. Row 3: BRIAR LASH. Four stages: a lash of thorny briars along the ground from left to right: a sprouting tendril, a long whipping briar with sharp thorns and dark leaves cracking across, the briar curling back with flying leaves, then a few thorns and leaves on the ground. Row 4: THORN MANTLE. Four stages: a protective mantle of thorny vines, an EMPTY CENTRE for a character: vines sprouting at the feet, a tall woven shell of thorny vines with crimson roses blooming, the shell glowing with gold pollen, then the vines withering into falling leaves. Row 5: WILT. Four stages: a wave of withering in a diamond shape on the ground: dark violet cracks spreading, a ring of shrivelled black thorns and grey dust rising, petals turning to ash and blowing outward, then faint grey ash. Row 6: THE GARDEN'S DUE. Four stages: a giant rose blooming then snapping shut on its prey: a tight crimson bud rising from the ground, a huge open rose with gleaming thorns and gold light at its heart, the petals snapping closed with a burst of thorns, then scattered petals and thorns.
```

#### Stars (the Moon Oracle): Moonbeam, Falling Star, Gravity Well, Comet, Time Slip, Eclipse

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-moon-oracle.png at 1536 × 2304 (6 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Stars (the Moon Oracle) school of the king's royal spells. EXACTLY 24 separate illustrations, 4 equal columns by 6 equal rows, seamless TRANSPARENT background. 6 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: deep indigo night, silver moonlight, pale violet, starlight white and soft cyan. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: MOONBEAM. Four stages: a slender beam of moonlight from above: a crescent moon spark overhead, a narrow silver beam falling to the ground with a pale violet edge, a moon-shaped impact flare with star flecks, then silver motes. Row 2: FALLING STAR. Four stages: a small falling star landing: a twinkling star high up, the star streaking down with a long silver-cyan trail, a cross-shaped starburst on the ground, then tiny stars scattering. Row 3: GRAVITY WELL. Four stages: a swirling well of gravity on the ground: a small dark point, a spiralling indigo vortex with silver streaks pulled inward and floating debris, the vortex collapsing into a bright point, then a faint ring ripple. Row 4: COMET. Four stages: a comet crossing sideways from left to right: a bright head appearing, a blazing comet with a long silver-violet tail streaking across, the comet passing with sparkling debris, then a fading trail of stardust. Row 5: TIME SLIP. Four stages: a clockwork ripple of time, an EMPTY CENTRE for a character: a small silver clock-face glyph at the feet, a ring of glowing roman-numeral runes turning round the figure, the ring spinning faster with streaks of cyan light, then fading rune sparks. Row 6: ECLIPSE. Four stages: a dark eclipse overhead: a black disc beginning to cover a silver moon, a full eclipse with a blazing violet-white corona and dark rays reaching down, the corona flaring and dimming, then a faint ring of light in the dark.
```

#### Death (the Gilded Necromancer): Grave Bolt, Bone Spear, Death Mark, Corpse Burst, Army of the Dead

```text
Legends of the Last Keep, hpatter9/legends-of-the-fall, art/painted-magic-kf. Deliver art-source/battle-effects/kf-gilded-necromancer.png at 1536 × 1920 (5 rows of 4 square cells, each 384 × 384).
A high-end original hand-painted fantasy game VFX sprite atlas for the Death (the Gilded Necromancer) school of the king's royal spells. EXACTLY 20 separate illustrations, 4 equal columns by 5 equal rows, seamless TRANSPARENT background. 5 different animated effects, one per row, read left to right. No borders or lines, NO labels, NO text, no characters, objects, scenery or UI. Equal spacing. Each sprite is completely inside its square cell with a 7% clear inset, centred horizontally, consistent ground at 87% of cell height (a row that moves sideways or down keeps its own path inside each cell). Bold graphic silhouettes detailed with dry-brush painterly texture, rich dark coloured outer edges framing tiny bright white-hot cores and tapered spark trails, readable at 64px. No hazy outer glow, no soft airbrush, no diffuse fog. Animation keyframes show a progression from ignition, to dramatic maximum, to energetic break-up, to fading remnants. All cells used. The school's colours: bone ivory, sickly green soul-fire, black and gold, deep violet shadow. Match the look of the reference sheets in the repository: src/art/fx/painted-magic.webp, src/art/fx/painted-fields.webp and art-source/battle-effects/storm.png.
Row 1: GRAVE BOLT. Four stages: a bolt of grave magic: a small green soul-spark, a skull-headed bolt of green fire with a black-gold trail, the bolt bursting into green flame with a faint skull face, then wisps of green smoke. Row 2: BONE SPEAR. Four stages: a spear of bone erupting along the ground downward: bone splinters breaking the earth, a long jagged spear of ivory bone thrusting through with gold rings and green fire, the spear cracking apart, then bone chips and dust. Row 3: DEATH MARK. Four stages: a cursed death mark over a foe: a small gold sigil glowing, a large hovering skull sigil of gold and green fire, the sigil slamming down as a burst of black and green flame, then a faint glowing rune on the ground. Row 4: CORPSE BURST. Four stages: a corpse bursting in green soul-fire: a crack of green light on the ground, an explosion of green flame with bone fragments and black smoke, the burst spreading as rings of sickly fire, then smouldering green embers and bones. Row 5: ARMY OF THE DEAD. Four stages: wraiths rising from the ground: a green rune circle opening, a ghostly hooded wraith of green-white smoke rising from the circle with gold eyes, the wraith fully risen with trailing tatters, then the circle closing in green sparks.
```


## Done (kept for reference, nothing to paint)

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
