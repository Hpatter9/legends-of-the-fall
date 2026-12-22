# BUILDING-LOOKS: a castle dressed in any look it has had

Late players had crowns and nothing to buy (`fix-late-game-proposals.md`, 3A, the owner's yes). A building on the Castle map can now be shown
in any look it has had, one for each of its earlier levels, and the keep in any stage it has stood at. An earlier look is bought once with crowns
and kept for ever; the latest is always free. Looks only: levels, rooms, the castle's rank and the wall never read any of it. No new art.

- **Where.** "Looks" on a building's card and on the keep's, once it has had more than one. It opens a drawer (a standard menu) with a small
  picture of each look, the price on the button of each still to buy. The map glides the building into sight above the drawer, and a chosen
  look shows there at once. The first tap on a price asks by name ("Buy the Level 2 look for 12,000 crowns? Tap again."), the second buys.
- **An upgrade** shows the new look, as it always has. The old choice stays owned and can be chosen again for nothing. The look just left
  becomes an earlier one, to be bought as any other. The same goes for the keep when the castle's rank lifts it a stage.
- **Old saves** own nothing and look as they did. The record (`Meta.looks`) is there only once something is bought, and is mended on load.
- **What has no looks**: the Rookery and the Hall of Heroes have one picture each, and the Eidolon Shrine one level. The keep's miniature on the
  war table, at the Rookery and in the story's films stays at the castle's own stage.

## Prices

| | First look | Each after it | Looks to buy | Crowns |
| --- | --- | --- | --- | --- |
| Barracks, Reliquary, Mage Tower | 8,000 | +4,000 | 6 each | 108,000 each |
| Treasury, Stable, Library | 8,000 | +4,000 | 4 each | 56,000 each |
| Mentors' Lodge | 8,000 | +4,000 | 3 | 36,000 |
| Watchtower, Chapel | 8,000 | +4,000 | 2 each | 20,000 each |
| The keep | 40,000 | +20,000 | 5 | 400,000 |
| **All** | | | **42** | **968,000** |

`node tools/unlockPace.mjs --seeds 4 --days 330` and `--days 365` differ by 782,000 crowns: a daily player a year in earns about **22,000 a
day**. So everything is about 43 days of all they earn; one look is a third of a day to a little over five days. The model plays ten
auto-replays a day, so a player who does less takes longer. A two-month save has earned about 218,000 in all, so its first look is a real choice.

## Code

`src/sim/castleLooks.ts` the rules, `src/castleLooksView.ts` the drawer, `CastleScene.openLooks` and `KeepMapView.glideDress` the map's part;
`test/castle-looks.test.ts`; `node tools/fix-ui/walk-castle.mjs looks --w 360` walks it by touch. Pictures in `docs/samples/building-looks/`.
