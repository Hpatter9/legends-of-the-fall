# WATCHTOWER-GONE: the Watchtower is retired

The owner's decision, from the choice put in `fix-rules.md`. Since the War Council lost its march orders (PARTY-LINE 2) the first two levels
bought nothing, and the third put every march on its army's first land. It went the way the Smithy did.

## What a player sees

- A save that built it is paid back every crown it cost, once, as it loads: 120, 470 or 1,270 by its level. A level still going up is paid
  back too, and the builders are free. One card says so.
- Its plot is free. If it stood on a near plot with a building behind it, that building moves in, as with the Smithy.
- The castle's rank does not drop. The most it can be is 44 now, where it was 47, and the levels the tower had are still counted
  (`Meta.rankKept`), up to that most. No castle's share, and no keep's look, is less than it was: a test tries mixes of levels.
- A keep that comes to a later look as the save loads (the top is lower, so a share is a little more) shows its film when the next build
  finishes, as for any save.
- A finished castle reads 44 of 44, with its keep at the last stage. There is one plot more than there are buildings now, so with everything
  raised the wall stands out all the way round and the spare plot has four cottages on it. Before that was done the wall dented in round an
  empty dashed square, which looked like something left to build.
- The third level's "every march on the first land" is gone: a march's land is drawn as it is for anyone.
- A run under way when the game updates keeps the road and the orders it set out with, to its end.

## What asks for it

No quest, achievement, tutorial, tip or claimed reward asked for the Watchtower, so there was nothing to settle.

## One thing to know

A castle that had the tower but still lacks a level or two elsewhere can read 44 of 44 a little before its last upgrade, because the tower's
levels are still counted. Counting them is what keeps any rank from dropping. The upgrades themselves are still there to buy.

## The code

- `src/sim/watchtowerGone.ts`: the pay-back (`settleWatchtowerGone`, marked by `Meta.towerPaid`), what the card says. `src/watchtowerGoneCard.ts`:
  the card. `loadMeta` settles it straight after the gear's; if both are owed the gear's card comes first.
- `RETIRED_IDS` in `castle.ts`: read from a save, never offered or drawn. `march.ts`: the scouted and night marches are marked `gone`.
- Gone with it: the rooms (Lookout, Night Watch, Far Sight) and their icons, its pictures on the map, the terrace and the cards.
  `src/art/castle/watchtower.png` stays: it is the corner of the old painted yard's wall, not the building. The painting it was cut from
  stays in `art-source/`.
- `test/watchtower-gone.test.ts`; `node tools/watchtower-gone/shots.mjs --root <build>` loads two such saves in the built page at the three phones.
  Before and after: `docs/samples/watchtower-gone/` (on the branch only).
