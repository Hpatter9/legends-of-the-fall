# King First, phase 4: the king first, and three hero groups (KING-FIRST)

The fourth build phase of the owner-approved King First design ([../design/king-first.md](../design/king-first.md), sections 2, 8 and 9).
A new save chooses its king before anything else, then (after the opening film, the stand-in for the keep's attack) one of three hero groups of
one family; kings are owned and won, and no menu gives one that is not.

## The order of a new save (`main.ts`)

1. **Choose your king** (`src/kingPick.ts`, the standard ornate sheet over the gatehouse): the Iron Stag (Steel), the Ash Empress (Fire), the
   Sun Viper (Sun), each with their court's painting, a line on how their magic plays and their first two spells. The pick owns that king
   (`chooseKing`) and sets the page's ruler. A test page with a seed takes the Iron Stag.
2. **The opening film**, now after the king is chosen and played with that king: the placeholder for the keep's attack (the owner will make
   the real scene later). Unchanged otherwise.
3. **Who answers your call?** (`src/starter.ts`): the three groups, side by side heroes so the sheet fits at 393x852, 360x780 and 412x915
   with no scroll:

   | Group | Heroes | Family |
   | --- | --- | --- |
   | The Samurai | Samurai, Kunoichi, Archer | Samurai |
   | The Restless Dead | Shambler, Mummy, Plague Doctor | Undead |
   | The Beasts | Minotaur, Gorgon, Satyr | Beast |

   (`FIXED_PACKS`; all pullable, none earned by content.) On the first army with heroes alone (the design's measure) the Samurai take about
   1.3 runs to a first clear, the Dead and the Beasts about 2. The design's fix if the king's spells do not close that gap (the two start at
   hero level 2) waits for the hand-cast re-measure.

## Kings owned (`src/sim/kingsOwned.ts`)

- `KingRecord.owned`: a new save owns none until it chooses (`needsKing`), then its one.
- **Won by play**, each at an army's first clear (`KING_MILESTONES`, `settleKings` after each fight, told as a toast: "The Frost Witch answers
  your call · rule as her from Settings, Ruler"): the Gilded Necromancer (the Undead Legion), the Frost Witch (the Wildwood), the Rose Duchess
  (the Labyrinth), the Storm Corsair (the Ogre Clans), the Moon Oracle (the Yokai Night Parade), and **the two starting kings a save did not
  choose, at the Beast Packs** (the third army, about day 8). The last is my choice, not the design's: without it a new save could never win
  the other two starting kings; the owner may prefer another way. Phase 5 puts a short quest between each clear and its king.
- **An old save** (no record) owns the three starting kings, the one it rules as and every king whose army it has cleared, quietly.
- **The pickers** (Settings, Ruler; the castle's Ruler) list every ruler but lock those not owned (`rulerHeld`, `setKingsHere`), each saying how
  it is won ("Clear the Wildwood to win her service"); the bought ones stay "In the Shop" until bought.

## Also

- **The King page is open from the start** (the Spells tab no longer waits for the Chapel; the Chapel keeps its rooms).
- **The first fight's spell coach mark** names no spell ("Drag your king's spell onto the field..."): the king chosen may carry no Heal.

## Checks

- New: `test/king-first-4.test.ts` (the first choice; winning kings by clears and once; an old save's kings, saved and loaded, a damaged list;
  the three groups: one family each, pullable, none twice, a back-liner each). Changed to the owner's new requirement: `test/starter.test.ts`
  (three fixed groups in place of two simple packs).
- Ran: `npm run typecheck`; `npm test -- first-steps cinematics ui-standard settings rulers camp spell king-first release-trim store tips meta
  chapel library starter hero-shards new-heroes` (324 pass, 0 fail); `npm run web`; `node tools/king-first/shots4.mjs` at 393x852, 360x780 and
  412x915 (a fresh save: the king pick, the groups with no scroll, the first wave's deploy with the group and the king, the ruler picker with
  only the owned king open and how each other is won), all ok. Shots in `docs/samples/king-first-4/`.
