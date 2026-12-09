# OWNER-LIST C: the shade blocks, and the spells' shapes

Two of the owner's asks:

1. "Sometimes there are weird shade blocks in different areas in the waves."
2. "The spells should have different areas of effect. They all seem to be 3x3."

## 1. The shade blocks

### What it was

The dark of a dark land and the sky's wash of a washed land, laid over a board that lies turned on the long map.

LAND-IDENTITY (`land-identity.md`) lays two layers over the whole battlefield (`render/boardLife.ts`):

- **The dark** of a dark land (the crystal caverns, the dungeon, the forge, the graveyard: `LAND_LIGHT`), with a soft pool cut out
  round every light.
- **The sky's wash** of a washed land (the snows' cold light, the desert's, the oasis's and the shrine's glow, the volcano's red from
  below: `LAND_WASH`).

Each is one picture, a box drawn to cover the board. Each took its box from two named corners of the board (the left corner at
(−1, d + 1), the right one at (w + 1, −1)), as they lie on an unturned board. But an army's long map lays some of its sections a
quarter turn round (`frameOf`), and `at` projects every tile through the section's turn. On a turned section those two corners are no
longer the board's left and right:

- Turned one way, they nearly share an x. The box shrank to a stripe as wide as the board's length less its width (128 px on a 14 x 18
  section), with its board-shaped fill inside it: a hard-edged stripe of shade or glow down part of the board.
- Turned the other ways, the box was a whole board's size, slid off the board. Part of the board had the dark or the glow and part had
  none, with a straight edge between.

Only the dark and washed lands do it, and only on a section lying turned: "sometimes", "in different areas". The dark band in the
crystal caverns, which the golems fight in, is the one the FOE-HIRES shots caught by chance (`after-golems-393.webp`: a pale band
down the left of the board).

### How it was found

Every visible display object over the band was listed. Hiding one family at a time (mists, glows, blends, see-through ones, the
columns) left a big see-through rectangle standing with the band's edge. It was a 32 x 82 canvas sprite at zIndex 4300 stretched
over two columns of tiles: the dark layer, made from a box 128 px wide.

### The fix

`boardOutline` (`render/landRimRules.ts`, pure) takes all four corners, `margin` tiles out, at the layer's top and at the ground,
through the board's own projection. It returns the box round all eight and their convex hull, which is the board's floor and near
sides. The dark lays its fill on that hull. The dark's box and the wash's span (and the clouds' crossing, which used the same two
corners) come from it.

On an unturned board, the box and the outline are what they were (`test/owner-list-c.test.ts` holds the old corners to the new box).

### The check that keeps it from coming back

- **`test/owner-list-c.test.ts`:** at every quarter turn and four board sizes, the box is as wide as the board and every tile, top and
  foot, lies under the outline. The test also holds `boardLife.ts` to `boardOutline`, and to neither of the two-corner reckonings.
- **`tools/owner-list-c/shade.mjs`:** plays real runs, each army from its first wave, with the march between waves, so sections lie
  turned as in play. In every fight it checks that the dark and the wash each cover every tile of the board on the screen, above the
  fight's panel, within 24 px. It fails (exit 1) on any that do not. `--shots` takes each fight's picture.

  ```
  npm run web && node tools/owner-list-c/shade.mjs [--waves 5] [--armies golems,undead,...] [--sizes 393,360,412] [--shots]
  ```

Nine armies, five waves each (45 fights, the lands: autumn, crystal, desert, dungeon, forest, highlands, ruins, snow, swamp):

SHADE-RESULTS

### The other suspects

The director named others: the rim's set pieces, board-life smoke and shadows, BoardView's retired and prewarmed section pictures, a
column's baked shade, and the hires foe sheets' boxes. In the 45 fights × 3 sizes of the sweep, and in the FOE-HIRES fights, none
showed a block. The bisection above lit the dark layer alone. The retired and prewarmed pictures only stand in for a section off the
board in play, never over it.

## 2. The spells' shapes

SPELLS-TABLE

SPELLS-MEASURE
