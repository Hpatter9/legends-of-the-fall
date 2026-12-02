# King First, phase 2: the king's level (KING-FIRST)

The second build phase of the owner-approved King First design ([../design/king-first.md](../design/king-first.md), section 6). The save's
crown now earns XP and levels; each level from the second, and each army's first Normal clear, gives a skill point. The tree that spends the
points (and the three slots and the old marks' refund) is phase 3; until then the points are kept and the spells work as in phase 1.

## The rules (`src/sim/king.ts`)

- **One level for the save** (`Meta.king`: `xp`, and `told`, the level last told): every king shares it (the owner's yes; each king will have
  its own tree).
- **The curve**: from level n to n + 1 costs `30 n + 3 n^2.4` (33 at the first, 1,054 at the tenth, 10,572 at the 29th), `KING_CAP` 30, about
  100,700 XP in all. `levelOfXp`, `kingProgress`, `KING_AT`.
- **What pays** (`waveXp`, settled with each fought wave in `main.ts`, beside the wave's crowns):

  | Source | XP |
  | --- | --- |
  | A wave won by hand | 4 times the tier (Normal 1, Hard 1.5, Elite 2, Legendary 2.5, Mythic 3); a boss's wave five times that |
  | The king's casts in the wave | 1 each, at most 4 a wave (the fight's log: echoes are not logged) |
  | An auto-replayed wave | a third of the wave, no casts |
  | An army's first clear | 100 on Normal, 150 on a harder tier |
  | The Daily's first clear of a date | 50 |
  | Each Weekly Trial reward tier reached | 40 |

  A lost wave pays nothing. Quest battles and the Calamity's maps settle through the same code, so their waves pay too; the Last Stand has
  its own settle and pays nothing yet (left for the tree's phase).
- **Skill points** (`kingPoints`): level - 1, plus one for each army cleared on Normal (the design's Renown): 38 at most today.
- **Told once** (`tellKing`): "King level 5 · a skill point earned", as the standard toast (so in the run's recap's news too). "Earned", not
  "to spend": the tree comes in phase 3.
- **The pace**: the design's model (three runs by hand and ten auto-replays a day, the unlock-pace milestones) gives level 4 on day 1, 10 in a
  week, 18 in a month and the cap in about four months; `tools/king-pace/` with the real settle comes with the tree.

## Old saves

A save from before has no `king`: on load it is granted its due once (`grantOldKing`, `oldKingXp`): each army cleared pays its first clear and
its fifteen waves by hand, each harder tier cleared its lump and waves, each further clear 60, all capped at level 20 (`OLD_CAP`, the owner's
yes), and told at once (no flood of toasts on the first load). A new save starts at `{ xp: 0, told: 1 }`. `readKing` keeps a saved record
sane.

## On screen

The Spells page's ledger shows "King level 5 · 195 / 293 XP" (at the cap, "King level 30 · the crown's height") where the motto was
(`src/library.ts`). The King page comes with the tree.

## Checks

- New: `test/king-first-2.test.ts` (the curve; a new save; rising and telling once; the points; what a wave pays; a saved record; an old
  save's grant, its cap and that it is never granted twice).
- Ran: `npm run typecheck`; `npm test -- meta save release-trim starter ui-standard library spellbook spell-slots king-first` (all pass);
  `npm run web`; `node tools/king-first/shots2.mjs` at 393x852, 360x780 and 412x915 (the ledger fits; a real wave won by a save one XP short
  of level 3 tells the rise and pays the king), all ok. Shots in `docs/samples/king-first-2/`.
