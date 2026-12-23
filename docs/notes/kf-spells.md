# KF-SPELLS: the owner's paintings of the 45 newer royal spells

The 35 royal spells of the first spellbook were painted by PAINTED-MAGIC; the 45 KING-FIRST added kept plainer rendered clips. The owner painted
them (`art-source/battle-effects/kf-<king>.png`, eight sheets, four stages a spell, a row a spell; the prompts are in
`painted-magic-art-prompts.md`), and each now shows its painting in place of the plainer clip. Looks only: no rule of the fight changed.

## The art

`node tools/painted-battle/pack-royal.mjs` makes a sheet a school (`src/art/fx/royal/<school>.webp`, 192 px to a cell): 1.7 MB for the eight. Every
row was checked by eye against its spell: all are in the prompts' order (`ROYAL_ROWS`), and no painting touches its cell's edge.

The 45's old clips had two Blender atlases to themselves (`px-91`, `px-92`: 0.5 MB, 26 MB decoded at the game's start); they are gone, with their
entries in `blenderFxData.ts` and `bodyCover.ts`. The tiles a spell touches are still lit under it, by each land's own ground loop (`alivePatch`).

## How each is laid (`render/royalPaintRules.ts`, pure; drawn by `render/royalPaint.ts` and `fx.ts` `royalSpell`)

| Laid | Spells |
|---|---|
| on each it strikes, standing at its feet (a bolt flies in head first) | Shield Bash, Ember, Sunspark, Viper Strike, Ice Shard, Absolute Zero, Spark, Eye of the Storm, Thorn Dart, The Garden's Due, Moonbeam, Grave Bolt, Death Mark |
| round each hero it helps | Iron Skin, Unbroken, Hearthfire, Phoenix Ash, Heat Haze, Radiance, Frost Armour, Mending Frost, Sea Spray, Rosewater, Thorn Mantle, Time Slip |
| on the ground it is cast on, as wide as its reach (Hail and Inferno in five places over their 5x5; Cinders turned to go up the board) | Cinders, Flame Leap, Inferno, Hail, Squall, Wilt, Falling Star, Gravity Well |
| laid flat along the board's two ways | Static |
| once over the middle of all it reaches | Dawn, Eclipse |
| on every tile of its line, one after another | Glacier, Briar Lash, Bone Spear |
| rolling or thrown along its line, bursting on each it strikes | Ball Lightning, Comet, Spear Throw |
| on each fallen foe that bursts; where each wraith rises; on each tile of the wall, for as long as it stands | Corpse Burst; Army of the Dead; Pike Wall |

A passive's echo of a spell laid on the ground shows its burst on the fighter alone.

## When each stage shows

The sim strikes in the tick a spell is cast. The stages before the strike take 60 ms, or 120 for one that flies (`LEAD`: never longer than an effect may
lie over a fighter); **the damage number, and a fall it causes, wait for the painted strike** (`Fx.royalAt`), at most a quarter of a second at the
far end of a row or column. Healing numbers show as the spell is cast. Inferno and Falling Star fall for 0.8 s by the fight's own clock (`b.spells.falls`), their first
stages the whole of it. In the captures the strike and its number come within one 100 ms tick of each other.

KING-CASTS' travelling piece (a wisp, a shard from the king's hand) landed 0.5 s and more after the number. For these 45 it no longer travels or
lands; the king's gesture, his sigil and the light in his hand stay (`KingCast` `bare`). The first 35 are as they were.

Over a fighter a painting lies whole for a flash (150 ms), then thinly, with the whole picture behind the body (ON-FIGHTER); one painted round an empty
middle stays half as strong in front. On the ground it goes on its row, so whoever stands nearer is drawn over it, and those it covers are drawn
through it.

## Kept ready

A fight keeps only the sheets of its king's spells (`royal-<school>` in `LEAN_SHEETS` and `keptNeedsData.ts`, 2.3 to 4.1 MB each), handed to the
graphics card in the deploy; at the camp they rest (CAMP-REST). They are in the service worker's list. The battery saver draws the first three
touches of a crowd and every other empty tile of a line; reduced motion holds each strike still.

## Two faults found on the way

- The countdown lit under a fall was always a 3x3, whatever its reach; Inferno's are now its 5x5 and Falling Star's its cross.
- `castSpell` tells of a cast on the next tick, so a fall drawn for its full time landed late; it is now timed from the fight's clock.

## Tools

`node tools/kf-spells/casts.mjs [--only comet] [--w 393] [--whole] [--every 16] [--calm] [--saver]` casts each in a real fight and says when its numbers came
up; `sheet.py` lays the pictures out. `docs/samples/kf-spells/` (on the branch) has the contact sheet and a clip of eight.
`test/kf-spells.test.ts` holds the rows, the cells, the timing, each one's place against its spell's reach, and the sheets kept.
