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

| Build | 393 | 360 | 412 |
| --- | --- | --- | --- |
| Before (main at 0.732) | **8 of 45 fights short** | (not run) | (not run) |
| After | 45 of 45 cover | 45 of 45 | 45 of 45 |

The eight before: the dark over the crystal caverns (golems waves 3 and 5; on wave 3 a stripe 138 px wide over a board 393 wide) and
the dungeon (undead waves 3 and 5; wave 5 a stripe of 139), and the wash over the desert (infernal wave 4) and the snows (ogres waves
3, 4 and 5; wave 3 a box of 93 x 52). The other 37 lay unturned, or in lands with no layer.

The sweep turned up a second, smaller fault: the wash stopped 150 to 220 px short of the board's top on the screen in four fights, on
the fixed build as on main. Its box was reckoned at height 6, but a far row of hills stands higher, and the trees and set pieces on it
higher still, so the top of the battlefield took no tint above the wash's faded edge. The wash now reaches the tallest tile and two more,
as the dark does, and `WASH_ABOVE` (140 world px) over the far row.

Shots: `docs/samples/owner-list-c/shade-<army>-<wave>-<w>.webp`, every fight of the sweep at the three sizes, and
`before/shade-<army>-<wave>-393.webp` for the four armies that failed on main. (The fights are not the same moment, so the fighters
differ; the dark or the tint lies in one even piece over the after's board, where the before's ends at a straight edge.)

### The other suspects

The director named others: the rim's set pieces, board-life smoke and shadows, BoardView's retired and prewarmed section pictures, a
column's baked shade, and the hires foe sheets' boxes. The bisection lit the dark layer alone: hiding the mists, the glows, the blended and
the see-through sprites left the band, and only the dark's sprite carried its edges. The sweep's tool checks only the dark and the wash;
its 45 fights at 393 were also looked through by eye as a contact sheet, and the FOE-HIRES fights before them, and no other hard-edged
block showed. The retired and prewarmed section pictures stand in for a section off the board, not over it.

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

### The measure

Each reshaped spell cast alone by the good hand-casting bot (`BOT_LOADOUT=<spell> node tools/king-first/rates.mjs orcs 6 192`; the
orcs at hero level 6, where one spell is worth a few points of clears: none at all clears 49%), on main (0.732) and on the branch, the
same 192 seeds. A rate moves about ±3.5 points by chance at 192 tries; with the same seeds, less.

| Spell | Main | Branch |
| --- | --- | --- |
| Meteor | 56% | 56% |
| Poison Cloud | 55% | 56% |
| Frost Nova | 77% | 77% |
| Hex | 72% | 72% |
| Shatter | 57% | 55% |
| Gale | 55% | 56% (as a cone; 51% as a bar of five, 49% as a bar throwing three) |
| Thorn Snare | 61% | 61% |
| Inferno | 59% | 55% (at 0.85; 52% at the rule's 0.6, 53% at 0.7, 56% at full power) |
| Cinders | 46% | 48% |
| Hail | 77% | 79% |
| Static | 47% | 47% |
| Wilt | 47% | 47% |
| Falling Star | 53% | 54% |
| Squall | 72% | 72% |
| Smite | 57% | 59% |
| No spell | 49% | 49% |
| The default bot's own loadout (the Iron Stag's) | 84% | 84% |

Every reshaped spell is within the chance of a run of its old worth but Inferno, four points under at 0.85. Its full power at the 5x5
gains only one more (56%), so what it gives up is the shape's aim (a 5x5 counted wide on bunched foes), not its strength. 0.85 keeps
it softer on each foe than the 3x3 was, as the rule asks. The default bot's loadout and every pinned window (`test/armies.test.ts`)
are unchanged.

**The passives** (`node tools/king-first/passive-rate.mjs undead 21 20 <the fifteen>`, the good and the casual player): on main one was
flagged, Gale's (a passive more than a try ahead of a sibling: Tailwind); on the branch none is. Every passive is within a try of
its siblings.

**`spells-identity` re-recorded only where the shape changes:** the one hash that moved is `spells`, the STATUS-FX scenario that casts
the first 35 of the king's spells in seeded fights (meteor, poison, frost, smite, hex and the rest among them). Every other scenario
(the fields, the bosses, the army foes, the lands, an army run, the daily, the tower, the stand, the Calamity, and every hero at level
1, 10 and 30) plays exactly as recorded: none of them casts a reshaped spell. The same in the ailments' own record (`test/fixtures/ailment-logs.json`, the game with the new ailments off): its `spells` hash alone moved, and was re-recorded.

### Tests

- `test/owner-list-c.test.ts`: the shade fix (above).
- `test/spells.test.ts`: Smite strikes the foe on its tile only, a little harder, and the sturdier foe beside it is spared; Frost Nova's
  ring freezes round its tile and spares the tile; Poison's 5x5 bites a foe two tiles off, each bite by its share.
- `test/king-first-10.test.ts`: Hidden Trap lies on Snare's lance; Frost Nova's card is cast beside the foe (the ring is round its
  tile); every card's numbers are still the fight's.
- `test/king-spells-b1.test.ts`, `test/spells-more.test.ts`: Smite's and a meteor's blows by their shares.
- `test/ailments.test.ts`, `test/combat-fx.test.ts`: Frost Nova cast beside the foe it freezes (its ring).

## Shots

`docs/samples/owner-list-c/`:

- `aim-<w>.webp`: the aim's preview of each reshaped spell (and Heal, the Lance and the Sunbeam beside them), the finger on a tile near
  the board's middle: the true shape, red where it harms, gold where it blesses (`node tools/owner-list-c/aim.mjs`).
- `card-<spell>-<w>.webp`: Meteor's, Inferno's, Frost Nova's and Hail's cards on the King page, the Reach line first, the passives
  naming the shape, nothing scrolling (`node tools/owner-list-c/cards.mjs`, which checks each).
- `shade-*` and `before/shade-*`: the sweep (above).
