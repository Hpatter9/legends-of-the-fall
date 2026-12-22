# ROOKERY-TOWER: the art prompts

**Landed and wired in** (ROOKERY-TOWER, `docs/notes/rookery-tower.md`, "The paintings, wired in", says what each became; the file tables below
are as they were asked for). The prompts are kept for the record.

The paintings the raven tower's room needs (`docs/notes/rookery-tower.md`), one fenced prompt per image or sheet, for ChatGPT. Each names
the repository, the branch (`art/rookery-tower`, one branch and one pull request for the lot), the file under `art-source/rookery-tower/`,
the canvas, a transparent background where it lies over another layer, and the game's style. The same prompts are copied in full into
`docs/art-needed.md` (priority 1: the Rookery's tab and every draw show the room).

The room is one upright scene split by depth into three paintings, so a raven can be drawn behind the window's frame and in front of the
sky. **The three must be painted to the same plan**, the places given in each prompt as shares of the canvas: the game puts the ravens,
the letter, the seal, the candle flames and the glints on them by those numbers (`src/rookeryTowerRules.ts`), and `test/rookery-tower.test.ts`
checks the packed files against it (the window open, the wall solid round it, the desk under the letter, the foreground clear of the
perches). Painting all three in one sitting, from one sketch, keeps them in one hand.

`tools/rookery-tower/pack.py` packs each painting into the file the game loads, in place of its stand-in, with no code change:

| Painting (`art-source/rookery-tower/`) | Canvas | Packed to | Stand-in until then |
| --- | --- | --- | --- |
| `sky.png` | 1024 x 1024, opaque | `src/art/rookery-tower/sky.webp` | the Battle Overlook's valley turned to night, a drawn moon and stars (`standin.py`) |
| `wall.png` | 1024 x 1536, the window transparent | `src/art/rookery-tower/wall.webp` | the overlook's stone laid in courses, drawn timber |
| `fore.png` | 1024 x 1536, transparent background | `src/art/rookery-tower/fore.webp` | the war table's wood, inkwell, quill and candle, the quest board's letters, a drawn cage |
| `raven-lift.png` | 1536 x 256 (6 frames of 256) | `src/art/ravens/raven-lift.webp`, 768 x 128 | the flying raven |

The ravens flying, perched and carrying a letter, the seal's press and the letters are RAVENS stage 4's requests already
(`docs/notes/ravens-art-prompts.md`: `raven-fly`, `raven-perch`, `raven-letter`, `seal-press`, `letters`); the room loads the three raven
sheets at those names (`src/rookeryTowerView.ts`), a drawn bird standing in for each until it lands. RAVENS' tenth prompt, the flat
`rookery.png` backdrop, is withdrawn: this layered room is the Rookery's inside.

## 1. The sky and the lands beyond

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

## 2. The wall and its window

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

## 3. The desk and the cage (the foreground)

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

## 4. The raven lifting off and landing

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
