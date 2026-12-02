# King First, phase 3: the king's skill tree and the King page (KING-FIRST)

The third build phase of the owner-approved King First design ([../design/king-first.md](../design/king-first.md), section 5), first half:
the tree's rules, its hooks in the fight and an old save's conversion, with their tests. **It ships dark**: no page reads it yet, so nothing
changes in play. Phase 3b puts it on the King page and the fight.

## The rules (`src/sim/kingTree.ts`)

- **One tree a king** (`KingRecord.trees`, by school), all spent from the crown's points (`pointsHeld`: `kingPoints`, the shared level and the
  armies cleared, plus an old save's refunded marks, `KingRecord.bonus`). `treeOf` makes a king's tree on first asking, with its first two
  spells learnt and slotted, free.
- **A spell's nodes**: Learn (1 point; `KING_ROW` 1, 1, 3, 5, 8, 11, 14, 18, 22, 26 and the Mage Tower's `TOWER_ROW` must both be met:
  `learnBlock`), ranks 2 to 5 (1 each, `rankUp`), the Enhancement (1, from rank 2: the spell's rider, `enhance`). The split (`SpellNode.s`) is
  kept in the save already, unused until the splits come.
- **Passives**: six a school (the three starting schools; the others with their kings), three ranks each, opened in pairs at 0, 6 and 14 points
  spent (`PASSIVE_NEED`); kinds: harm or ward spells +5% a rank, cooldowns -3%, Basics' cooldown -0.3 s, Basics' mana +0.2, starting mana +0.5.
- **The Key Passive**: one of two a school, at 24 points spent (`KEY_NEED`): "every third spell you pay for costs no mana", or the school's own
  +20% (Steel's shields and rallies, Fire's harm, Sun's heals and wards).
- **Three slots** (`slotSpell` swaps a spell already slotted; `unslot`; `kingCastList` is what the fight casts).
- **Respec**: free below king level 10 (`FREE_RESPEC_BELOW`); above, one full reset free a week (the page passes the week's key), then a reset
  costs 10 x 20 crowns a king level; a single point back (`refund`: the split, then the Enhancement, then a rank, then the spell itself, never
  a king's first two) 20 crowns a king level.

## In the fight (`src/sim/spells.ts`)

`SpellState.kingFx` (`kingFxOf`): each spell's rank 1 to 5 (`TREE_POWER` +12% and `TREE_COOL` -6% a rank above the first), the Enhancements
(the rider on), and the passives' sum (`KingMods`: harm, ward by `WARD_SPELLS`, cooldown, the Basics' cooldown and mana, starting mana, every
third paid spell free). `spellGrade` reads it; **a fight without it reads the old ranks exactly as before** (every tool's fight, the recorded
ones: the identity and regression tests pass unmoved).

## An old save (`convertOld`)

The first time the save's king's tree is asked for: every spell of the school it knows is learnt free; the marks it spent on ranks come back as
points for every king (`bonus`); a spell it had at rank 3 keeps its rider as a free Enhancement; the slots take its equipped spells of the
school in cast order, then the school's. Once a save (`converted`). `readKing` keeps saved trees sane (a school's own spells, ranks 1 to 5, the
slots learnt, three at most).

## Checks

- New: `test/king-first-3.test.ts` (a new tree; the learning gates; ranks, Enhancement, points; passives and the Key Passive; the slots; the
  respec and refunds; a fight with and without the tree; the third-free Key; an old save's conversion; saving and a damaged tree).
- Ran: `npm run typecheck`; `npm test -- spells-identity ailments-identical nemesis-regression spell king-spells king-first meta save
  release-trim` (all pass). No page changed, so no build or screens for this half.

## Phase 3b: the King page and the fight (`src/kingView.ts`, `src/kingPage.css`)

- **The Spells tab is the King page** (`library.ts` mounts it in the spellbook's place; the painting and the ledger stand aside so it fits):
  the king's plate (ruler, school, king level and XP bar, the points to spend), the **three battle slots**, the **tree** in four bands
  (Basic; Core; Tactic and Ward; Grand with the two Key Passives), each spell a node with its rank (n/5), a diamond for its Enhancement and,
  while locked, its king level and Mage Tower chips; the passives as round stones under their band; the **well** for the node picked
  (words, numbers, the Enhancement's rider, and Learn, Rank up, Enhance, Put in a slot or Take out, Point back), and the **foot** (points spent,
  Respec with its cost). Only the tree's band scrolls, sideways, snapping band by band; nothing scrolls up and down at 393x852, 360x780 or
  412x915. Built from the ornate menu's section and well; no dialog of its own.
- **The slots**: tap a slot then a learnt spell (or a spell then a slot) to put it there; a spell already slotted swaps.
- **The fight carries the tree**: the orbs are the king's slots (`kingCastList`), and the fight gets `kingFxOf` (ranks to 5, Enhancements,
  passives) and the passives' starting mana: on army runs, the Daily, the Trial and the Last Stand (`main.ts`, `standView.ts`). The
  ruler's Decree is as before.
- **An old save is converted on load** (`convertOld` with the page's ruler), once.
- **The tab's mark** shows while the king has a skill point to spend (it showed an empty slot before). The slot-opening notices are no
  longer told (all three slots are open; the king's level-ups are).
- **Still as before (for later phases)**: the Spells tab stays shut until the Chapel (phase 4 opens it from the start with the new
  onboarding); the SPELL auto-cast switch still casts the slotted spells (the hand-cast phase removes it, on the thumb button); changing
  ruler is still in Settings (phase 4 moves it to the King page among the kings owned); **the Mage Tower's Spell Lectern still swaps the old
  spellbook's loadout, which the fight no longer reads, so its swap has no effect until it is reworked or retired** (open for the director).
  The balance tools' bot plays the old loadout and ranks, unchanged.

## Checks (3b)

- Ran: `npm run typecheck`; `npm test -- ui-standard first-steps spell king-first fight-hud library rulers settings tips camp stand chapel
  store` (301 pass, 0 fail); `npm run web`; `node tools/king-first/shots3.mjs` at 393x852, 360x780 and 412x915: the page fits with no scroll up
  and down and the tree slides sideways; Rally learnt with a point and saved, into the empty slot; the tree's end (Grand, the Key Passives);
  a fight whose orbs are the king's slots and which carries the tree; an old save converted (its marks back as points, rank 3 enhanced, its
  loadout slotted). All ok; shots in `docs/samples/king-first-3/`.
- Art: the page uses the spell emblems and plain stand-ins for the frames; the tree's band, node frames and the king's plate are prompted in
  [king-first-art-prompts.md](king-first-art-prompts.md).
