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
| 1 | **The quest board** (QUEST-BOARD) | 18: the village notice board, six papers open and six sealed, the seal (whole, cracked, broken), the nail, its flag, the stamp, the scraps | [quest-board](notes/quest-board-art-prompts.md) | `art/quest-board` | The quest menu is a medieval village notice board (weathered planks between two posts under a little roof, iron nails and straps) with aged, torn parchment papers nailed to it (parchment, a torn notice, a letter, a wanted poster, a scroll, a slip), each sealed until read and open once taken up: a Complete stamp on a paper done, a nail and a scrap left when one is torn down. Until it lands the board and papers are drawn in CSS |
| 1 | **Foe sheets sharpened: army foes** (FOE-HIRES) | 13 sheets: Orc Grunt, Orc Archer, Orc Brute, Skeleton, Bone Archer, Skeleton Spearman, the three Werewolves, the three Grove Satyrs, the Imp | [foe-hires, "Army foes"](notes/foe-hires-art-prompts.md#army-foes-artfoe-hires-army) | `art/foe-hires-army` | The common foes of the first armies, in nearly every wave, repainted at twice the pixel density on the same grid: in a fight each sheet pixel is two to three device pixels, so they read blocky on a phone. Until each lands, the foe keeps its sheet |
| 1 | **Foe sheets sharpened: bosses** (FOE-HIRES) | 9 sheets: Alpha Werewolf, Gorgon Queen, Nine-Tails, Minotaur Champion, Bone Captain, Orc Chieftain, Orc Warlord, Devil Leader, Boar King | [foe-hires, "Bosses"](notes/foe-hires-art-prompts.md#bosses-artfoe-hires-bosses) | `art/foe-hires-bosses` | The armies' bosses, drawn half as large again as a foe, repainted at twice the pixel density: the smallest stand at three to four device pixels a sheet pixel. Until each lands, the boss keeps its sheet |
| 2 | **Foe sheets sharpened: golems and Vaelkhar** (FOE-HIRES) | 4 sheets: Stone, Magma and Iron Golems, Vaelkhar | [foe-hires, "Golems and Vaelkhar"](notes/foe-hires-art-prompts.md#golems-and-vaelkhar-artfoe-hires-golems) | `art/foe-hires-golems` | Sheets drawn soft, with little detail for their size, repainted at twice the pixel density. Until each lands, the foe keeps its sheet |

Every earlier request has landed (PRs #782 to #799) and is being wired in; the rows above are the open requests. The kings' floating discs are made in Blender (the owner's call), not painted.

## The prompts (copy these)

Every open request's prompts, in full, in the list's order. Each fenced block is one image: paste it to ChatGPT as it is, with the reference
files it names attached. (The builders' notes keep the same prompts with their reasoning.)

### The quest board (`art/quest-board`)

The quest menu is a village notice board with papers nailed to it (`docs/notes/quest-board.md`). The owner wants it "rustic, made of wood, like a quest board would really look in medieval times. The papers should look like parchment, with some damage to the edges, worn like old paper." Until this art lands, everything here is drawn in CSS (`src/questBoard.css`). Each image below replaces one stand-in.

Every image goes on the branch `art/quest-board`, under `art-source/quest-board/`. Each is a single PNG with a transparent background, in the game's style: dark gothic fantasy, hand-painted, warm candlelit colour, original work. Paint no text, letters or numbers on any of them: the game writes the quest's words over each paper in its own hand-lettered type.

Each paper comes in two states, because the owner wants to see at a glance whether a paper has been looked at:

- **Sealed:** not yet read. It is closed its kind's way:
  - a letter's wax seal unbroken;
  - a scroll tied with a ribbon and sealed;
  - a slip folded;
  - the rest with a corner folded over.
- **Open:** read and taken up, the paper flat. The game draws the broken seal and the nail's small flag over it.

The two versions of a paper have the same canvas, edges, colour and light, so they swap in place. The papers are seen straight on and untilted (the game tilts and nails them). Each keeps a clear, plain middle where the words go.

For the mood, see `src/art/war-table/quest-note.webp` and `src/art/war-table/quest-bundle.webp`.

#### The board

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/board.png, 1080 × 1560 px, PNG with a transparent background around the board. A medieval village notice board seen straight on and upright, as it would really stand in a village square. Two rough-hewn wooden posts, one on each side, running from the bottom of the canvas up to a small pitched roof of weathered wooden shingles, with a carved header beam under the roof. Between the posts, a panel of rough, weathered vertical planks with visible grain, knots, splits and uneven seams. Two dark iron straps run across the planks, held with square iron nails. Old nail holes and a few torn scraps of earlier notices are still nailed to the wood. There is weather staining, and a little green moss at the foot of the planks and the posts. The middle of the panel is clear of anything large: the game nails its own papers there. Soft warm light from the upper left. Dark gothic fantasy, hand-painted, rich colour, matching the war table's painted pieces (src/art/war-table/quest-note.webp). No text, no papers with writing, no logos. Original work.
```

#### The papers open (read and taken up)

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-parchment.png, 600 × 780 px, PNG with a transparent background. One sheet of aged parchment seen flat and straight on: yellowed and stained, foxed with small brown spots, darker towards its edges. Its edges are torn, nicked and uneven, one corner dog-eared and curled a little, with soft creases where it was once folded. A small hole at its top middle where a nail goes. Its middle is plain and even so the game can write a quest over it: no text, no seal. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-notice.png, 600 × 740 px, PNG with a transparent background. A torn public notice of thin, aged parchment seen flat and straight on: its bottom edge ragged where it was torn from a larger sheet, its sides nicked, a crease down its middle, water stains, foxing spots and a faint grubby thumbprint. A small hole at its top middle where a nail goes. Its middle is plain and even so the game can write over it: no text, no ruled lines. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-letter.png, 640 × 560 px, PNG with a transparent background. An opened letter of heavy aged parchment seen flat and straight on: two fold creases across it, worn and slightly torn edges, foxing spots and a tea-coloured stain at one corner. At its bottom middle, the mark where its red wax seal sat (the game draws the broken seal over it). A small hole at its top middle where a nail goes. Leave its upper two thirds plain and even so the game can write the letter: no text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-wanted.png, 560 × 800 px, PNG with a transparent background. A wanted poster on coarse, fibrous, yellow-brown paper seen flat and straight on: a dark printed double border, nail-torn and nicked corners, a little scorch at one edge, foxing and grime. A small hole at its top middle where a nail goes. Leave a space for a heading at the top and all the inside plain, so the game writes the WANTED heading and the quest itself: no letters, no portrait. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-scroll.png, 760 × 600 px, PNG with a transparent background. An aged parchment scroll unrolled and seen flat and straight on. Its top and bottom are rolled round dark, worn wooden rods. The parchment between them is yellowed, slightly wavy and foxed, its side edges worn and nicked. At its middle, the mark where its ribbon and seal were (the game draws the broken seal over it). The unrolled middle is plain and even so the game can write over it: no text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-card.png, 520 × 420 px, PNG with a transparent background. A small torn slip of aged parchment seen flat and straight on, as a passer-by might leave: torn roughly on every side, a crease across its middle where it was folded, a few foxing spots and a grubby edge. A small hole at its top middle where a nail goes. Its middle is plain so the game can write over it: no text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

#### The papers sealed (not yet read)

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-parchment-sealed.png, 600 × 780 px, PNG with a transparent background. The same aged parchment as art-source/quest-board/paper-parchment.png (the same torn, stained edges, foxing and light), but not yet read: its top right corner folded down towards the viewer, showing the paper's paler, rougher back. Keep the middle plain so the game can write the title over it. No text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-notice-sealed.png, 600 × 740 px, PNG with a transparent background. The same torn parchment notice as art-source/quest-board/paper-notice.png, but not yet read: its top right corner folded down towards the viewer, showing the rougher back of the paper. Keep the middle plain so the game can write over it. No text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-letter-sealed.png, 640 × 560 px, PNG with a transparent background. The same aged parchment letter as art-source/quest-board/paper-letter.png, but folded shut and not yet read: seen straight on as a folded letter, its top flap folded down over the front, closed with an unbroken red wax seal pressed with a small crest at its middle. Worn, slightly torn edges and foxing as on the open letter. Leave the plain front above the seal so the game can write the title on it. No text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-wanted-sealed.png, 560 × 800 px, PNG with a transparent background. The same coarse wanted poster as art-source/quest-board/paper-wanted.png, with its dark printed double border, nicked corners and grime, but not yet read: its top right corner folded down towards the viewer. Keep the inside plain so the game writes the heading and the quest. No letters, no portrait. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-scroll-sealed.png, 760 × 600 px, PNG with a transparent background. The same aged parchment scroll and worn wooden rods as art-source/quest-board/paper-scroll.png, but tied shut and not yet read: a faded red ribbon tied round its middle, with an unbroken red wax seal on the knot. Leave a plain band of parchment above the ribbon so the game can write the title. No text. Dark gothic fantasy, hand-painted, rich colour, soft warm light from the upper left. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/paper-card-sealed.png, 520 × 420 px, PNG with a transparent background. The same small torn parchment slip as art-source/quest-board/paper-card.png, but folded shut and not yet read: its top half folded down over its front along the crease, the fold's edge lifting a little and casting a soft shadow. Leave its front plain so the game can write the title. No text. Dark gothic fantasy, hand-painted, soft warm light from the upper left. Original work.
```

#### The seal, the nail and its flag, the stamp and the scraps

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/seal.png, 384 × 128 px, PNG with a transparent background. Three red wax seals in a row, each about 110 px across, with clear gaps between them. On the left, a whole seal, unbroken, pressed with a small crest of a keep's tower. In the middle, the same seal cracked across with a jagged break but still in one piece. On the right, the same seal broken into two halves, pulled a little apart and tilted, with a few crumbs of wax between them. Deep red, slightly dusty old wax with a soft highlight at the upper left and a soft shadow. Dark gothic fantasy, hand-painted. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/nail.png, 96 × 96 px, PNG with a transparent background. One hand-forged iron nail seen from above and a little to the front, driven in: its square-ish, hammered head dark grey with a little rust at its rim and a dull highlight at the upper left, and a small soft shadow falling down and to the right. Centred, filling about half the canvas. Dark gothic fantasy, hand-painted. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/nail-flag.png, 96 × 96 px, PNG with a transparent background. A small, frayed triangular scrap of green cloth, about 40 × 28 px, tied to a short thread, as if hung from a nail to mark a quest taken up. Its tip points right, with a little ripple in the cloth. Placed so its tied end is at the left middle of the canvas. Dark gothic fantasy, hand-painted, soft warm light from the upper left. No text. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/stamp.png, 640 × 240 px, PNG with a transparent background. A rubber-stamp impression in deep red ink, seen flat and straight on (the game tilts it): a rectangular double-ruled border with worn, uneven, slightly blotted ink, thinner at one corner as an old stamp prints on rough parchment. The inside of the border is left empty so the game writes the word "Complete" in it. No letters. Original work.
```

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/scraps.png, 960 × 240 px, PNG with a transparent background. A row of four small torn scraps of aged parchment, each about 200 × 140 px with clear gaps between them. Each is the jagged top corner left under a nail when a paper is ripped off a notice board: one of yellowed parchment, one of thin notice parchment, one of coarse wanted-poster paper, one of heavy letter parchment. Each has a nail hole near its top middle, ragged torn edges below, foxing and stains. Dark gothic fantasy, hand-painted, soft warm light from the upper left. No text. Original work.
```

### Foe sheets sharpened: army foes (`art/foe-hires-army`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): the common foes of the first armies, in nearly every wave: they stand at two to three device pixels a sheet pixel in a fight, so they read blocky. Each sheet is painted again at twice the pixel density on the same grid; until it lands, the foe keeps its sheet.

#### Orc Grunt (the orcs)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Grunt (the orcs) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_grunt.png: one RGBA PNG, exactly 720 x 680 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 144 x 136 px (twice the 72 x 68 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 135 of the cel (the top row is 0) and the body is about 128 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_grunt.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-orcGrunt.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Orc Archer (the orcs)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Archer (the orcs) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_archer.png: one RGBA PNG, exactly 740 x 690 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 148 x 138 px (twice the 74 x 69 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 137 of the cel (the top row is 0) and the body is about 134 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_archer.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Orc Brute and Clan Brute (the orcs, the ogres)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Orc Brute and Clan Brute (the orcs, the ogres) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_brute.png: one RGBA PNG, exactly 980 x 950 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 196 x 190 px (twice the 98 x 95 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 187 of the cel (the top row is 0) and the body is about 182 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_brute.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Skeleton (the undead)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Skeleton (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_warrior.png: one RGBA PNG, exactly 1512 x 780 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 7 cels, each cel 216 x 156 px (twice the 108 x 78 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 153 of the cel (the top row is 0) and the body is about 116 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_warrior.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-skeleton.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Bone Archer and Bone Volley (the undead)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Bone Archer and Bone Volley (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_archer.png: one RGBA PNG, exactly 2700 x 750 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 15 cels, each cel 180 x 150 px (twice the 90 x 75 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 147 of the cel (the top row is 0) and the body is about 128 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_archer.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Skeleton Spearman (the undead)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Skeleton Spearman (the undead) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/skeleton_spearman.png: one RGBA PNG, exactly 1764 x 940 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 7 cels, each cel 252 x 188 px (twice the 126 x 94 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 185 of the cel (the top row is 0) and the body is about 164 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/skeleton_spearman.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Black Werewolf (the beasts)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Black Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_black.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_black.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Red Werewolf (the beasts)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Red Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_red.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_red.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### White Werewolf (the beasts)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the White Werewolf (the beasts) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/werewolf_white.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 114 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/werewolf_white.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-wolfWhite.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Grove Satyr (the wildwood)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_1.png: one RGBA PNG, exactly 1152 x 680 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 144 x 136 px (twice the 72 x 68 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 133 of the cel (the top row is 0) and the body is about 130 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_1.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-groveSatyr1.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Grove Satyr, the second (the wildwood)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr, the second (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_2.png: one RGBA PNG, exactly 1280 x 710 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 160 x 142 px (twice the 80 x 71 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 139 of the cel (the top row is 0) and the body is about 132 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_2.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Grove Satyr, the third (the wildwood)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Grove Satyr, the third (the wildwood) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/satyr_3.png: one RGBA PNG, exactly 1408 x 670 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 176 x 134 px (twice the 88 x 67 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 133 of the cel (the top row is 0) and the body is about 132 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/satyr_3.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Imp (the infernal army)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-army. Repaint the foe sprite sheet of the Imp (the infernal army) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_imp.png: one RGBA PNG, exactly 740 x 650 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 148 x 130 px (twice the 74 x 65 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 127 of the cel (the top row is 0) and the body is about 122 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_imp.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-hellImp.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Foe sheets sharpened: bosses (`art/foe-hires-bosses`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): the armies' bosses, drawn half as large again as a foe: the smallest sheets stand at three to four device pixels a sheet pixel. Each sheet is painted again at twice the pixel density on the same grid; until it lands, the foe keeps its sheet.

#### Alpha Werewolf (the beasts' boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Alpha Werewolf (the beasts' boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/alpha_werewolf.png: one RGBA PNG, exactly 2508 x 900 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 11 cels, each cel 228 x 180 px (twice the 114 x 90 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 177 of the cel (the top row is 0) and the body is about 120 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/alpha_werewolf.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-alphaWolf.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Gorgon Queen (a boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Gorgon Queen (a boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/gorgon_queen.png: one RGBA PNG, exactly 4544 x 940 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 16 cels, each cel 284 x 188 px (twice the 142 x 94 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 171 of the cel (the top row is 0) and the body is about 156 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/gorgon_queen.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-gorgonQueen.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Nine-Tails (the yokai's boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Nine-Tails (the yokai's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/nine_tails.png: one RGBA PNG, exactly 2920 x 830 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 10 cels, each cel 292 x 166 px (twice the 146 x 83 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 163 of the cel (the top row is 0) and the body is about 164 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/nine_tails.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-nineTails.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Minotaur Champion (the labyrinth's boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Minotaur Champion (the labyrinth's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/minotaur_champion.png: one RGBA PNG, exactly 3456 x 950 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 12 cels, each cel 288 x 190 px (twice the 144 x 95 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 173 of the cel (the top row is 0) and the body is about 152 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/minotaur_champion.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-minotaurChampion.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Bone Captain (the undead's boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Bone Captain (the undead's boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/bone_captain.png: one RGBA PNG, exactly 1512 x 780 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 7 cels, each cel 216 x 156 px (twice the 108 x 78 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 143 of the cel (the top row is 0) and the body is about 122 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/bone_captain.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-boneCaptain.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Orc Chieftain (the orcs' first boss)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Orc Chieftain (the orcs' first boss) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/orc_chieftain.png: one RGBA PNG, exactly 980 x 950 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 196 x 190 px (twice the 98 x 95 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 173 of the cel (the top row is 0) and the body is about 154 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/orc_chieftain.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-orcChieftain.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Orc Warlord (the orcs' last boss; a Calamity herald)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Orc Warlord (the orcs' last boss; a Calamity herald) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/hk_orc_warlord.png: one RGBA PNG, exactly 1460 x 1180 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 5 cels, each cel 292 x 236 px (twice the 146 x 118 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 dead, row 5 hurt; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 235 of the cel (the top row is 0) and the body is about 202 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/hk_orc_warlord.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-orcWarlord.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Devil Leader (the infernal army's boss; a Calamity herald)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Devil Leader (the infernal army's boss; a Calamity herald) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/devil_leader.png: one RGBA PNG, exactly 2208 x 1180 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 276 x 236 px (twice the 138 x 118 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 235 of the cel (the top row is 0) and the body is about 222 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/devil_leader.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-devilLeader.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Boar King (a boss; a Calamity herald)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-bosses. Repaint the foe sprite sheet of the Boar King (a boss; a Calamity herald) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/boar_king.png: one RGBA PNG, exactly 2144 x 1240 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 268 x 248 px (twice the 134 x 124 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 247 of the cel (the top row is 0) and the body is about 236 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/boar_king.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-boarKing.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

### Foe sheets sharpened: golems and vaelkhar (`art/foe-hires-golems`)

FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): sheets drawn soft (little detail for their size): the golems army and Vaelkhar's trial. Each sheet is painted again at twice the pixel density on the same grid; until it lands, the foe keeps its sheet.

#### Stone Golem (the golems)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Stone Golem (the golems) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/golem_stone.png: one RGBA PNG, exactly 2112 x 1270 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 264 x 254 px (twice the 132 x 127 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 253 of the cel (the top row is 0) and the body is about 218 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/golem_stone.png (every cel's pose, the build and the colours) and its painting, src/art/cine/foe-stoneGolem.webp (the face, the colours, the armour and the weapon in full detail: keep to it). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Magma Golem (the golems)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Magma Golem (the golems) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/golem_magma.png: one RGBA PNG, exactly 2208 x 1290 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 276 x 258 px (twice the 138 x 129 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 257 of the cel (the top row is 0) and the body is about 224 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/golem_magma.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Iron Golem (the golems; the Calamity's Warden)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Iron Golem (the golems; the Calamity's Warden) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/golem_iron.png: one RGBA PNG, exactly 2112 x 1290 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 8 cels, each cel 264 x 258 px (twice the 132 x 129 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 257 of the cel (the top row is 0) and the body is about 238 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/golem_iron.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

#### Vaelkhar, the Shadow King (his trial)

```text
Repo hpatter9/legends-of-the-fall, branch art/foe-hires-golems. Repaint the foe sprite sheet of the Vaelkhar, the Shadow King (his trial) at twice its pixel density, so it reads sharp on a phone. Save it as art-source/foe-hires/eidolon_vaelkhar.png: one RGBA PNG, exactly 1512 x 1130 px, a fully transparent background. THE GRID, cel for cel as the sheet now: 5 rows of 6 cels, each cel 252 x 226 px (twice the 126 x 113 now), touching, with no gutter: row 1 walk, row 2 attack, row 3 idle, row 4 hurt, row 5 dead; a cel that is empty now stays empty. Each cel is the same cel of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row 225 of the cel (the top row is 0) and the body is about 222 px from its top to its feet, twice the sheet's; keep the ground line in every row. REFERENCES: the sheet now, src/art/units/eidolon_vaelkhar.png (every cel's pose, the build and the colours). Do not invent a new face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, logos or watermark. Original work.
```

## Done (kept for reference, nothing to paint)

**Rear views drawn again and the side-on rears (REAR-AUDIT), painted (PR #803) and wired in (REAR-ART, `docs/notes/rear-art.md`):** the 925
cels in `art-source/rear-views/` laid into 37 rear sheets by `tools/rear-audit/pack.py` (the base Strigoi's with #771's by
`tools/attack-redraw/pack-vampire-wings.py`), each set scaled as one to its sheet's body height about its feet, as most came back drawn
smaller than asked; the Inquisitor's walk 7 and 8; and Orrun's rear alternate in-betweens (`art-source/hero-attack-inbetweens/orrun-rear-alternate.png`,
packed by `tools/attack-redraw/pack-hero-inbetweens.py`). The rear attack in-betweens drawn for the old rear attacks were taken out. The
prompts stay in `docs/notes/rear-views-art-prompts.md` and `docs/notes/rear-audit-art-prompts.md`.

**Blinded, the new ailment (EIDOLON-RIDERS), painted (PR #815) and wired in:** the glare and the eye icon from `art-source/eidolon-riders/blind.png`, cut by `tools/status-fx/import-status-art.py` and laid in the status atlas's blind row in place of the gold stand-ins (`docs/notes/eidolon-riders.md`). The prompt stays in `docs/notes/eidolon-riders-art-prompts.md`.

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
