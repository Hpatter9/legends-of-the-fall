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

Before the change, every spell cast on a tile reached the 3x3 round it, or picked its foe from that 3x3, apart from a few: the columns
(Light Lance, Spear Throw, Ball Lightning, Bone Spear), the rows (Sunbeam, Briar Lash, Comet, Glacier), the walls (three tiles wide), the
Meteor Shower's cross of five 3x3s, the Gravity Well's 5x5 pull and the spells that go everywhere. And the aim's preview drew a 3x3 for
every spell, the columns and rows included, which is most of why "they all seem to be 3x3".

### The table

`src/sim/spellShapes.ts` holds each spell's reach (`REACH`), its share and why. A spell not in it keeps the 3x3. Up the board is towards
the foes (the heroes stand on its near rows).

**The fairness rule:** a spell reaching more tiles than a 3x3 strikes, heals or holds each softer, one reaching fewer harder, by the square
root of nine over its tiles (`fairScale`: a 5x5 at 0.6, a diamond of thirteen at 0.83, a cross of five at 1.34, a lance of four at 1.5),
so a cast is worth about what it was. Where a measure showed the rule off for a spell, its share was set by the measure (marked).

| Spell (school) | Was | Now | Tiles | Share | Why |
| --- | --- | --- | --- | --- | --- |
| Meteor (Fire) | 3x3 | a diamond five tiles across | 13 | 0.83 of its blast | a rock from the sky blasts a round crater, wider than a square, softer at its edge |
| Poison Cloud (Thorns) | 3x3 | a 5x5 | 25 | 0.6 of each bite | a cloud drifts wide and thin: more foes breathe it, each bite lighter |
| Frost Nova (Ice) | 3x3 | the ring of eight round the tapped tile | 8 | 1 | a nova bursts outward from where it is cast: tap a hero, and the foes round it freeze |
| Hex (Thorns) | 3x3 | a cone of nine opening up the board | 9 | 1 | a curse spoken up the board spreads as it goes |
| Shatter (Ice) | 3x3 | a cross of five | 5 | 1.34 of its blow | a heavy blow at one point, cracking out along the four ways |
| Gale (Storm) | 3x3 | a cone of nine opening up the board | 9 | 1 (thrown two tiles, as before) | a gust blown up the board from the tapped tile, spreading as it goes (first a bar of five across the board, measured 4 points under, and 6 under throwing three: a bar shoves too few) |
| Thorn Snare (Thorns) | 3x3 | a lance four tiles up the board | 4 | 1.5 of its hold (2s to 3s) | thorns run along the ground up one column |
| Inferno (Fire) | 3x3 | a 5x5 | 25 | 0.85 of its blow (set by the measure; the rule says 0.6) | the whole ground round the tile erupts; its worth is in the burning foes, bunched at its heart, so the wider ground adds few |
| Cinders (Fire, Basic) | 3x3 | a cone of nine opening up the board | 9 | 1 | sparks blown up the board, spreading as they fly |
| Hail (Ice, Basic) | 3x3 | a 5x5 | 25 | 0.6 of its blow | a hailstorm falls wide: light stones on many foes |
| Static (Storm, Basic) | 3x3 | a cross five tiles each way | 9 | 1 | static runs along the lines of the ground |
| Wilt (Thorns) | 3x3 | a diamond five tiles across | 13 | 0.83 of its blow | a blight spreads round the tile, thinning as it goes |
| Falling Star (Stars, Basic) | 3x3 | a cross of five | 5 | 1.34 of its blow | a small star lands hard on a point and splashes to the four tiles beside it |
| Squall (Storm) | 3x3 | a 5x5 | 25 | 0.6 of its heal a second (8% to 4.8%) | rain falls wide: more heroes under it, each mended more gently |
| Smite (Sun) | the sturdiest foe in a 3x3 | the one tile | 1 | 1.15 of its bolt | a bolt from above strikes the tile it is aimed at, no longer choosing |
| Light Lance, Spear Throw, Ball Lightning, Bone Spear | the column | the column | | 1 | (their shape named, so the preview and the card show it) |
| Sunbeam, Briar Lash, Comet, Glacier | the row | the row | | 1 | (the same) |

The rest keep the 3x3, by design: the blessings on heroes (Heal, Haste, Shield, Renewal, Cleanse and the other schools' heals and shields:
a 3x3 is the clump a party stands in), and the strikes that pick the sturdiest foe in a 3x3 (Deep Freeze, Charm, Venom Fang, Drain Life,
Ember, Viper Strike, Ice Shard, Thorn Dart, Moonbeam, Grave Bolt, Death Mark, Chain Lightning's first foe), where the 3x3 is where they
look, not what they strike.

### What reads the shape

- **The cast** (`spells.ts`): `foesIn(b, u, v, id)` for each reshaped spell; a meteor's, Inferno's and a Falling Star's fall and the poison
  cloud carry their `reach` to where they land and bite (`settleFalls`); each share is applied where the spell's number is.
- **The passives** (`spellPassiveFx.ts`): a passive working on "the spell's area" works on its reach (`passiveReach`); one with an area of
  its own keeps it (Meteor's split meteors and crater, Inferno's spreading rings, Cinders' drift). Smite's passives keep the 3x3 they choose
  or sweep in, and say so ("Smite the Many: every foe in the 3x3 round the tile"). The passive lines that named "the 3x3" now name the
  shape (Frozen Ground's ring, Tailwind's and Whirlwind's cone, Hidden Trap's lance, Pillar of Fire's and Drifting Hail's 5x5, Smoke's
  cone, Static's cross, Homing Star's and Stardust's cross).
- **The aim** (`spellAim.ts`): the soft snap counts what the shape would catch. The balance bot (`autoCast.ts`) aims each shape the same
  way, looking up to three tiles from each foe for a shape reaching further than a 3x3; for a 3x3 spell it is as it was.
- **The preview** (`main.ts` `markTiles`): the tiles `spellTiles` gives at the spell's rank, its true shape: the 3x3, the diamond, the
  cone, the lance, the column, the row (before, a 3x3 for every spell). Red for a spell that harms foes (`harmsFoes`: before, only five
  spells showed red), gold for a blessing.
- **The effects** (`render/fxPlace.ts`): the lit tiles of a cast and a meteor's warning (`area` events carry the shape) are the shape.
- **The card** (`spellStats.ts`): a Reach line first ("Reach · A diamond five tiles across"; `reachLine`), and the numbers by the share
  (Meteor's blow 91, Poison's bite 8, Snare's hold 3s, Shatter's blow by 1.34...), so the card says what the cast does
  (`test/king-first-10.test.ts` casts each against it).
- **The words** (`SPELLS[id].text`): each reshaped spell's line names its shape.

SPELLS-MEASURE
