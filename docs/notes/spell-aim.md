# SPELL-AIM: where a king's spell will strike, lit on the board

The owner: "the kings spells locations dont show as well so it's hard to tell where they are hitting. it should highlight the ground and the
characters it's hitting".

Before, an aimed spell's tiles were the board's plain marks (a faint fill and a thin edge, red or green), dimmed further by a dark land's
dark, and nothing marked the fighters. Now:

## While aiming

- **The tiles it will strike** are lit in the spell's school's colour (`SCHOOL_COLOUR` in `kingCastRules.ts`, by `CAST_LOOKS[id].school`).
  Each lit tile has a strong fill (0.6, never below about 0.52 at the breath's low point), a wide outer glow of the colour, a dark outline
  outside the edge (so it parts from any floor's colour), a thick bright edge (3.2 px, the colour lifted towards white), a paler heart and a
  thin white inner line, so it reads on every floor: grass, snow, water, stone, a cavern (`drawAimTile` in `render/boardView.ts`). Each is
  its own drawing laid last in its tile's container, so it sits over the tile's decals and props (grass tufts, rocks, crates) rather than
  under them as the plain marks do. The light breathes gently, 0.86 to 1 (steady for reduced motion).
- **The tiles are the sim's own:** `spellTiles` (`render/fxPlace.ts`) at the cast's own top rank (`spellGrade(b, id).top`, as `castSpell`
  reads it), which reads the shape from `sim/spellShapes.ts` (`REACH`). There is no copy of a shape anywhere else. (Before, the preview took
  the tree's rank for the top, so a spell at tree rank 3 or more without its Enhancement showed the Sunbeam's and the walls' wider top
  shape.)
- **A spell over the whole field** (Rally, Earthquake, Absolute Zero...) casts as its node is let go. While a dragging finger lights its
  node, the whole board is lit with a soft wash and every fighter it would touch carries the full ring, outline and chevron (the fan's new
  `preview` callback).
- **Every fighter it would strike is marked**, in red for a foe it harms, green for a hero it heals, gold for one it bolsters (a shield, a
  haste, a rally, a leap), three ways (`UnitSprite.aim`, `drawAim` and `drawAimRim` in `render/unitView.ts`):
  - a ring at its feet as wide as the tile's diamond, thick and bright, with a dark edge, a filled glow and a white inner line;
  - an outline round the sprite itself: eight copies of its own frame, tinted the colour and drawn additively behind it, each nudged
    2.6 px out in one of eight directions (no filter), plus a touch of tint on the body;
  - a small chevron bobbing over its head (still for reduced motion), so a foe half hidden behind another still reads.
  All of it breathes with the tiles (steady for reduced motion).
- **It follows the finger tile by tile:** the plan is made again as the finger moves to a tile (the soft snap's tile, `snapSpell`, as
  before). Every 160 ms while the finger is still (`AIM_REFRESH_MS`), who is struck is reckoned again, since the foes walk in and out at the
  aim's quarter pace. Only the fighters are reckoned then; the tiles are drawn again only when they change.
- **A dark land's dark lifts** to 0.3 of itself while a spell is aimed and while its flash fades (`BoardLife.aimLift`, eased; at once for
  reduced motion). Without that, the dark lay over the lit tiles and the marked fighters (the crystal caverns, the dungeon, the forge, the
  graveyard).

## On the cast

The struck tiles flash bright for 0.7 s (`flashTiles`, its own drawings laid over each tile, fading) and every fighter struck flares for
0.65 s: the ring swells and fades, and the outline, chevron and tint with it (`flashAim`). For reduced motion both are held, then gone. The plan is made the
moment before the spell is cast, from the same state the cast reads, at each of the three ways to cast: a tap on the board, a release
dragged out of the fan, and a spell over the whole field.

## Who is struck: the same rules as the cast

`src/spellAimRules.ts` (pure: no Pixi, no DOM) gives `aimPlan(b, id, u, v)`: the tiles, whether it is over the whole field, the fighters
with how each is touched, and the colour. `aimHits` picks the fighters by the rules `castSpell` picks by, with its own constants:

- the foes in the spell's reach (`inReach(reachOf(id))`);
- the sturdiest in a 3x3, or two at Deep Freeze's top rank (never a big foe for Charm);
- the nearest to the tile (a second for Spark's top rank);
- the chain's first foe and each leap (`CHAIN_JUMPS`, `CHAIN_REACH`);
- the column's foe nearest the heroes (two at Spear Throw's top);
- the row, or three rows for the Sunbeam's top;
- the low ground's foes (`QUAKE_LOW`);
- the six sturdiest (`EYE_COUNT`);
- the poisoned, cursed or hexed foes (The Garden's Due);
- the foes beside a hero (Thunderclap);
- those within two (Gravity Well);
- the Meteor Shower's five 3x3s (seven at its top);
- the heroes in the reach;
- every hero;
- the most wounded hero (Iron Skin, Blink, and the hero Drain Life and Sunspark mend);
- the hero Flame Leap moves and the foes beside where it lands.

A wall, a summoning or a raising of the fallen touches no fighter standing, and marks none.

**One exception:** a chosen passive plays its spell its own way (`passiveCast`), so the fighters marked are the spell's own. The tiles lit
are still the reach, which the passives that work on "the spell's area" use (OWNER-LIST C).

### The test that holds them together

`test/spell-aim.test.ts` casts every one of the king's spells, at rank 1 and at the top rank, in a still arena. The arena has three heroes
(two hurt), nine foes spread up the board (one sturdy, one poisoned, one chilled), a fallen hero and a fallen foe; nobody acts, and time
is run on past a meteor's fall and a cloud's bites (`settleFalls`).

- **The fighters:** the ones the cast touched must be exactly the ones `aimHits` marked. Touched means the fighters the cast names in its
  own events (`spellfx`, `heal`, `haste`); for a fall or a cloud, which name no one, those whose state it changed.
- **The tiles:** every reshaped spell's lit tiles must be exactly the tiles of its `REACH` shape round the tile.

Every spell passes at both ranks.

## Smooth on a phone

All of it is drawn with `Graphics`, a sprite's tint and alpha, and the outline's eight sprites sharing the body's own frame: no filter, no
new picture handed to the graphics card. The aim's own
work, timed at a 4x slowed CPU (`node tools/spell-aim/shots.mjs --perf`, 200 runs each):

| | A 5x5 (Poison Cloud) | The whole field (Rally) |
| --- | --- | --- |
| Who is struck, reckoned again (every 160 ms while still) | 0.01 to 0.03 ms | 0.05 to 0.07 ms |
| A frame's breath of the light | 0.006 ms or less | 0.04 to 0.13 ms |
| The finger moving to another tile (the tiles drawn again) | 1.1 to 1.7 ms | 5.1 to 5.5 ms (once, as the node lights: the whole field does not move with the finger) |

(The bolder tiles are each their own drawing, so a move costs a little more than the first version's 0.9 and 3.4 ms; it happens only as
the finger crosses into a new tile.)

(At 393, light and dark lands.)

## Shots

`node tools/spell-aim/shots.mjs [--sizes 393,360,412] [--perf]` (after `npm run web`), at 393x852, 360x780 and 412x915. It uses a light
land (the orcs' highlands, wave 3) and a dark one (the golems' crystal caverns, wave 1), a fight held still. The spells are aimed at the foe
with the most foes round it:

- `docs/samples/spell-aim/aim-<land>-<spell>-<w>.webp`: Smite (one tile), the Light Lance (a column), Shatter (a cross), Poison Cloud
  (a 5x5) and Rally (the whole field, its node lit).
- `docs/samples/spell-aim/flash-<land>-<w>.webp`: a Poison Cloud cast through the page's own cast (the fan's `castAt`), a beat after.

As it goes, the tool checks that every aim lit tiles, marked fighters, and marked none off its lit tiles.

## Checks run

- `npx tsc --noEmit`: clean.
- `npm run web`: builds.
- `npm test -- spell thumb-hud king owner-list` (the spell tests, the new `spell-aim` among them, spellFan's, spellShapes' through
  owner-list-c, THUMB-HUD's and the king's): 234 of 234 pass.
- `node tools/spell-aim/shots.mjs --perf`: every aim lit its tiles and marked who stands on them, at the three sizes, on both lands; no page
  errors.
