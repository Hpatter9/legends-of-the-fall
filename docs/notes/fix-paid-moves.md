# FIX-PAID 2: the steps

Round one found that the castle's Stable was mostly lost: a fighter acts on the 100 ms tick, so a step made a few ms shorter still ended
on the same tick. The Stable was evened out (`STABLE_EVEN`, `Unit.stepOwed`, `stepTo` in `src/sim/battle.ts`). This note is the same
count for everything else that quickens a hero's step, and the rule built for it, which is **behind a switch and off**.

## The count

`node tools/fix-paid/moves.mjs` (as the game ships; `--even` with the switch on). Each of the 70 heroes walks 300 steps back and forth
between two plain, level tiles of an army run's own first fight (the usual board, so its walk share of 0.75 is in), by `stepTo`, acting
on the tick. "Promised" is the source's own number; "nothing" is how many of the 70 heroes walk no faster with it at all; "mean real" is
the mean of what the 70 really gain.

| Source | Promised | Heroes of 70 gaining nothing | Mean real gain | Least | Most |
| --- | --- | --- | --- | --- | --- |
| A kit stat of +2% (a Boon or kit piece) | 2% | 67 | 0.8% | 0 | 25% |
| A kit stat of +3% | 3% | 66 | 1.1% | 0 | 25% |
| Glyph, Swiftfoot | 4% | 65 | 1.3% | 0 | 25% |
| A kit stat of +5% | 5% | 33 | 11.6% | 0 | 33% |
| A talent's small node (Footwork and its like, in 26 heroes' trees) | 6% | 33 | 11.6% | 0 | 33% |
| A kit stat of +8% | 8% | 31 | 12.1% | 0 | 33% |
| Rune, Gale I | 10% | 30 | 12.6% | 0 | 33% |
| Talent, Fleet Hooves | 12% | 30 | 12.6% | 0 | 33% |
| A +6% talent with a Gale I rune | 16% | 22 | 14.9% | 0 | 33% |
| A kit stat of +20% | 20% | 10 | 19.8% | 0 | 33% |
| A trait's speed x1.03 (the old tiers) | 3% | 66 | 1.1% | 0 | 25% |
| Perk, Trailblazers x1.04; Frenzy, one stack x1.04 | 4% | 65 | 1.3% | 0 | 25% |
| A trait's speed x1.05 (the old tiers) | 5% | 33 | 11.6% | 0 | 33% |
| A trait's speed x1.08 (the old tiers) | 8% | 31 | 12.1% | 0 | 33% |
| Perk, Spearhead x1.15; the Haste twist x1.15 | 15% | 22 | 14.9% | 0 | 33% |
| Tactic, Charge x1.2 | 20% | 10 | 19.8% | 0 | 33% |
| Kit, the hunter's shape x1.25; the Huntmaster's Harness x1.25 | 25% | 5 | 22.0% | 0 | 40% |
| Formation, Spearhead x1.3 | 30% | 2 | 24.4% | 0 | 50% |
| Perk, Apex x1.4 | 40% | 2 | 38.5% | 0 | 67% |
| Haste x1.5 | 50% | 0 | 44.9% | 25% | 67% |
| Haste overdriven x2 | 100% | 0 | 89.0% | 50% | 100% |
| Spell passive, the march x2.5 | 150% | 0 | 111.8% | 50% | 167% |

Read plainly: **it is as bad as the Stable was.** Under +5%, nine heroes in ten gain nothing. From +5% to +12% about three heroes in
seven gain nothing, and the others gain a whole tick of their step, as much as 33%, several times what was promised: the mean looks
generous only because it is all or nothing. Only the large ones (haste and up) reach everybody, and still short of their number.

All of these are factors of one product in `stepTo` (`speedOf`, the kit's quickness, `eq.moveSpeed`, the formation, the tactic, the
passive's march), so the tool lays the kit stats, the haste, a trait's speed and a twist's pace through the fields the fight holds them
in, and the rest (a formation, a tactic, a perk's moment, the march, the hunter's shape) as that number on the same product, which is
all `stepTo` reads of them. Attack speed was not in scope and was not counted.

## What was built

`MOVE_EVEN` in `src/sim/battle.ts`, **off**. On, a hero's step that anything quickens (the whole product, the Stable's share with it,
above 1) is what it takes on the tick with nothing quickening it, less the whole share, in whole ms; what the tick still makes the hero
wait is owed to its next step (`Unit.stepOwed`), exactly as the Stable's rule does. With the switch on (`moves.mjs --even`): every
source above, every one of the 70 heroes, within a tenth of a point of its promise (2.0%, 3.0%, 4.0% ... 50.0%, 100.0%, 150.0%); nobody
gains nothing and nobody gains a windfall.

What stays as it was, switch on or off (`test/fix-paid-moves.test.ts` holds each):
- A step nothing quickens: the same ms.
- A slowed hero, and a hero slowed and hasted at once while the two together do not quicken it: the same ms. The evening only ever
  counts a quickening; it never makes a slow bite harder.
- The Stable alone: the new rule is the Stable's own, to the ms, at every level. (With the switch off, anything else that quickens a
  hero is still lost under a Stable: a full Stable and a +6% talent walk as a full Stable alone for some heroes. On, both count whole.)
- **The foes.** They walk as they did. A foe's pace (a tier's speed, a nemesis's Elusive, a haste of its own) is not something the
  player paid for or collected, and evening it would only change the fights; nothing needs it to be symmetric, because the heroes'
  evening gives them exactly what the words already said and no more. A hero's summons are of the heroes' side and are evened too.

## Why it is off

1. **The recorded fights move.** With the switch on by default, `npm test -- ailments-identical spells-identity nemesis-regression`
   fails three of its four tests (`ailments-identical`'s one, both of `spells-identity`'s; `nemesis-regression`'s held): their heroes are
   hasted, wear the old trait speeds or have a talent's move speed. The three files now set `MOVE_EVEN.on = false` beside the other
   switches they turn off (FIELD_HAZARDS, TRAIT_PERKS, ...), and with that line they pass whichever way the default stands: I flipped the
   default to on, ran the three (4 of 4), and flipped it back. Other files with recorded numbers (`hero-balance` and the like) were not
   run with it on.
2. **It moves the balance both ways, everywhere.** Haste (x1.5) is in most fights; on, every hasted hero walks 50% faster where the mean
   is 44.9% now. But the small sources go *down* on average for the heroes who had a windfall: a +6% talent is worth 6% to everybody in
   place of nothing to 33 heroes and a whole tick of the step (up to 33%) to the other 37. That needs the balance sweep, which is beyond the few minutes this round allows.
   The one small measure taken: `node tools/long-road/reach.mjs --levels 20,40,60 --castles half --saves 6`, off against `--move-even`:
   median stage reached 44, 89, 104 off and 44, 89, 104 on (ranges 44 to 44, 69 to 89, 69 to 119 off; 44 to 44, 59 to 119, 89 to 139 on).
   No shift in the median, on six saves a cell; not a sweep.

## For the owner

- A: leave it off. The words stay a little generous to some heroes and empty for others.
- B: turn it on (`MOVE_EVEN.on` to true, one line) after a balance sweep, as the Stable's was. Every recorded test that then moves takes
  the three files' line.
- Recommendation: B, after `npm run balance` on a quiet machine; the rule is the Stable's, the count says the need is the same, and the
  switch and its tests are ready.

## What ran

- `node tools/fix-paid/moves.mjs` and `--even` (the two tables).
- `npm test -- fix-paid-moves` (6 of 6); `npm test -- ailments-identical spells-identity nemesis-regression` with the default off (4 of
  4), with it on before the three files' line (1 of 4), and with it on after (4 of 4).
- The road measure above.

Not run: the full suite with the switch on, `npm run balance`, `hero-balance`.
