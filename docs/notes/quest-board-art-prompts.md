# Quest board art (QUEST-BOARD)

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

## The board

```text
Repo Hpatter9/legends-of-the-fall, branch art/quest-board. Save to art-source/quest-board/board.png, 1080 × 1560 px, PNG with a transparent background around the board. A medieval village notice board seen straight on and upright, as it would really stand in a village square. Two rough-hewn wooden posts, one on each side, running from the bottom of the canvas up to a small pitched roof of weathered wooden shingles, with a carved header beam under the roof. Between the posts, a panel of rough, weathered vertical planks with visible grain, knots, splits and uneven seams. Two dark iron straps run across the planks, held with square iron nails. Old nail holes and a few torn scraps of earlier notices are still nailed to the wood. There is weather staining, and a little green moss at the foot of the planks and the posts. The middle of the panel is clear of anything large: the game nails its own papers there. Soft warm light from the upper left. Dark gothic fantasy, hand-painted, rich colour, matching the war table's painted pieces (src/art/war-table/quest-note.webp). No text, no papers with writing, no logos. Original work.
```

## The papers open (read and taken up)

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

## The papers sealed (not yet read)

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

## The seal, the nail and its flag, the stamp and the scraps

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
