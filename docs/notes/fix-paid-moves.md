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

`MOVE_EVEN` in `src/sim/battle.ts` (**on** since the owner's yes, see the end). On, a hero's step that anything quickens (the whole product, the Stable's share with it,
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

## Why it was left off at first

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

## The joint sweep: both switches, one table

`MOVE_EVEN` (every quickened step) and `BLOW_EVEN` (a rune's and a Boon's faster blows, `fix-paid-relics.md`), swept together with
`tools/fix-paid/sweep.mjs`: the balance tool's own bot and army runs (`playArmy`), the recruits' party with no talents, the same seeds in all four
settings. The castle: none for the first three armies on Normal, half for the rest, full on Hard and Elite. Many cells at `difficulty.md`'s own
levels are 0% or 100% for this bot, where nothing could show, so a short pilot chose for each the level where it wins some and loses some.
Each cell: the change in clear rate, in points, then in waves won; ± is two standard errors of the difference, run against run.

| Army | Tier | Level | Runs | Both off | move | blow | both |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Orc Warband | Normal | 1 | 300 | 68.7%, 14.69 waves | -0.7 ± 6.0; -0.01 ± 0.06 | +1.3 ± 5.2; +0.01 ± 0.05 | +1.7 ± 5.8; +0.02 ± 0.06 |
| Undead Legion | Normal | 13 | 300 | 47.3%, 12.49 waves | +2.3 ± 5.4; +0.07 ± 0.23 | +6.3 ± 4.6; +0.19 ± 0.19 | +0.7 ± 5.2; +0.05 ± 0.24 |
| Beast Packs | Normal | 15 | 300 | 34.3%, 8.47 waves | +2.0 ± 4.0; +0.04 ± 0.33 | +0.3 ± 3.1; +0.02 ± 0.22 | +0.7 ± 4.1; -0.03 ± 0.33 |
| The Wildwood | Normal | 22 | 300 | 54.3%, 9.20 waves | -0.3 ± 2.9; +0.04 ± 0.27 | +0.7 ± 1.9; +0.08 ± 0.18 | +0.0 ± 3.0; +0.02 ± 0.29 |
| The Labyrinth | Normal | 57 | 300 | 57.7%, 9.61 waves | -1.0 ± 3.2; +0.06 ± 0.27 | -1.0 ± 2.9; +0.00 ± 0.18 | +0.0 ± 3.3; +0.03 ± 0.25 |
| Ogre Clans | Normal | 67 | 300 | 28.0%, 5.36 waves | +1.7 ± 2.7; +0.03 ± 0.21 | +0.3 ± 2.6; -0.03 ± 0.18 | +1.0 ± 3.1; -0.03 ± 0.22 |
| Infernal Host | Normal | 80 | 300 | 0.0%, 0.25 waves | +0.0 ± 0.0; -0.04 ± 0.08 | +0.0 ± 0.0; -0.05 ± 0.07 | +0.0 ± 0.0; -0.05 ± 0.07 |
| Yokai Night Parade | Normal | 87 | 300 | 0.0%, 0.22 waves | +0.0 ± 0.0; -0.01 ± 0.03 | +0.0 ± 0.0; +0.00 ± 0.02 | +0.0 ± 0.0; -0.01 ± 0.04 |
| Golem Forge | Normal | 96 | 300 | 0.0%, 0.00 waves | +0.0 ± 0.0; +0.00 ± 0.00 | +0.0 ± 0.0; +0.00 ± 0.00 | +0.0 ± 0.0; +0.00 ± 0.00 |
| Orc Warband | Hard | 12 | 300 | 97.7%, 14.98 waves | -0.3 ± 2.0; -0.00 ± 0.02 | +0.3 ± 1.5; +0.00 ± 0.01 | +0.7 ± 1.6; +0.01 ± 0.02 |
| Undead Legion | Hard | 15 | 300 | 82.3%, 14.80 waves | -1.0 ± 4.6; -0.01 ± 0.05 | +1.0 ± 3.8; +0.01 ± 0.04 | +1.3 ± 4.8; +0.04 ± 0.07 |
| Beast Packs | Hard | 20 | 300 | 100.0%, 15.00 waves | +0.0 ± 0.0; +0.00 ± 0.00 | +0.0 ± 0.0; +0.00 ± 0.00 | +0.0 ± 0.0; +0.00 ± 0.00 |
| The Wildwood | Hard | 22 | 300 | 98.7%, 14.95 waves | +0.0 ± 0.9; +0.00 ± 0.01 | +0.0 ± 1.3; +0.03 ± 0.07 | -0.3 ± 0.7; -0.04 ± 0.07 |
| The Labyrinth | Hard | 30 | 300 | 78.0%, 14.55 waves | -4.7 ± 5.3; -0.09 ± 0.12 | -0.3 ± 4.0; -0.02 ± 0.05 | -0.3 ± 5.4; -0.04 ± 0.12 |
| Ogre Clans | Hard | 60 | 300 | 45.0%, 10.93 waves | +3.3 ± 5.7; +0.07 ± 0.34 | -1.0 ± 5.0; -0.11 ± 0.27 | +2.3 ± 5.5; +0.03 ± 0.34 |
| Infernal Host | Hard | 80 | 300 | 14.3%, 9.17 waves | -1.7 ± 4.5; -0.19 ± 0.37 | -2.3 ± 3.8; -0.37 ± 0.34 | -3.3 ± 4.4; -0.10 ± 0.40 |
| Yokai Night Parade | Hard | 80 | 300 | 0.0%, 4.95 waves | +0.0 ± 0.0; -0.03 ± 0.14 | +0.0 ± 0.0; +0.01 ± 0.10 | +0.0 ± 0.0; +0.02 ± 0.14 |
| Golem Forge | Hard | 80 | 300 | 0.0%, 3.63 waves | +0.0 ± 0.0; -0.10 ± 0.18 | +0.0 ± 0.0; -0.06 ± 0.17 | +0.0 ± 0.0; +0.03 ± 0.23 |
| Orc Warband | Elite | 25 | 300 | 89.0%, 14.89 waves | -0.3 ± 4.0; -0.00 ± 0.04 | -2.7 ± 3.4; -0.03 ± 0.03 | +0.7 ± 4.1; +0.01 ± 0.04 |
| Undead Legion | Elite | 28 | 300 | 54.3%, 14.54 waves | +0.7 ± 5.6; -0.04 ± 0.09 | -2.3 ± 4.8; -0.05 ± 0.07 | +0.7 ± 5.5; -0.02 ± 0.08 |
| Beast Packs | Elite | 33 | 300 | 100.0%, 15.00 waves | +0.0 ± 0.0; +0.00 ± 0.00 | +0.0 ± 0.0; +0.00 ± 0.00 | +0.0 ± 0.0; +0.00 ± 0.00 |
| The Wildwood | Elite | 42 | 300 | 98.0%, 14.73 waves | +0.0 ± 0.0; -0.00 ± 0.01 | -0.3 ± 0.7; -0.04 ± 0.09 | +0.0 ± 0.0; -0.00 ± 0.01 |
| The Labyrinth | Elite | 85 | 300 | 44.3%, 11.75 waves | +2.7 ± 5.5; +0.08 ± 0.22 | +0.7 ± 4.5; +0.04 ± 0.17 | +2.3 ± 5.7; +0.17 ± 0.30 |
| Ogre Clans | Elite | 85 | 300 | 37.0%, 9.79 waves | +2.3 ± 5.5; +0.26 ± 0.37 | -1.3 ± 3.9; +0.01 ± 0.25 | +7.3 ± 5.2; +0.37 ± 0.38 |
| Infernal Host | Elite | 100 | 300 | 19.3%, 8.07 waves | -4.7 ± 4.6; -0.01 ± 0.38 | -2.3 ± 4.5; -0.18 ± 0.36 | -4.0 ± 5.1; +0.11 ± 0.42 |
| Yokai Night Parade | Elite | 100 | 300 | 0.0%, 4.21 waves | +0.0 ± 0.0; -0.01 ± 0.17 | +0.0 ± 0.0; -0.12 ± 0.13 | +0.0 ± 0.0; -0.02 ± 0.18 |
| Golem Forge | Elite | 100 | 300 | 0.0%, 3.24 waves | +0.0 ± 0.0; +0.17 ± 0.21 | +0.3 ± 0.7; +0.15 ± 0.19 | +0.0 ± 0.0; +0.08 ± 0.19 |

All cells together (8,100 runs a setting): step alone +0.0 ± 0.7 points, blow alone -0.1 ± 0.6, **both +0.4 ± 0.7**.

Six cells moved more than 3 points in some setting; of 81 comparisons a few do by luck. Each was played again, 1,200 runs on seeds the first look
never saw, and is judged on those alone:

| Army | Tier | Setting | First look | Fresh fights |
| --- | --- | --- | --- | --- |
| Ogre Clans | Elite | both | +7.3 ± 5.2 | +0.1 ± 2.6 |
| Infernal Host | Elite | both | -4.0 ± 5.1 | +0.2 ± 2.4 |
| Infernal Host | Hard | both | -3.3 ± 4.4 | -1.0 ± 2.1 |
| Undead Legion | Normal | blow | +6.3 ± 4.6 | +1.8 ± 2.2 |
| The Labyrinth | Hard | step | -4.7 ± 5.3 | -2.6 ± 2.7 |
| Ogre Clans | Hard | step | +3.3 ± 5.7 | +0.5 ± 2.6 |
| Infernal Host | Elite | step | -4.7 ± 4.6 | -0.7 ± 2.1 |

So no army and tier moves by more than 3 points. What this cannot show: nine cells are won always or never (the Beast Packs on Hard and Elite;
the Yokai and the Golem Forge on every tier, the Infernal Host on Normal). For the never-won, the waves won did not move beyond noise.

**The heroes.** With both on, `hero-balance` passes and `hero-balance-ultimates` fails on one hero: the Wizard, -6.4 (the band is 6). He is at -5.7 in the
same fights with both off. Over three sets of 12,000 fights he is **-4.4 off and -4.4 on**: one sample's luck, on a hero near the edge. The
average hero moves 0.3 points and none more than 1.0. (The Tyrant is over the band both ways on the larger count: +6.9 off, +6.6 on.) Those heroes wear
no rune and carry no Boon, so the blow switch leaves that table exactly as it is; it is the step switch alone that moves it.

**The Gale III lift.** A Gale III on the Knight and the Archer against the Beast Packs at 5.5 times their strength, 1,200 fights a setting: 55.1% won with
no rune, 65.9% with the runes as the game ships them, **68.7%** with their blows counted whole. The runes are worth 10.8 points now and 13.6
then; the 2.8 between is within this many fights' noise (± 3.8), so it is a small lift at most.

## Decision

**Both are on**: the owner's yes, on the director's recommendation, with a small raise for the Wizard and a small trim for the Tyrant (below). For the
player: "Speed bonuses now give their full amount."

| Hero | Number (`units.ts`) | Before | After | Level 30 table, 36,000 fights, both switches on |
| --- | --- | --- | --- | --- |
| Fire Wizard | base attack | 33 | 35 | -4.4 to -2.0 |
| Tyrant | base health | 262 | 248 | +6.6 to +2.9 |

(More health was tried on the Wizard first, 149 to 160: it did nothing, -4.9.)

The recorded fights switch both rules off, as they switch off every rule newer than themselves, and the switches move none of them. The two heroes'
numbers do: in `ailment-logs.json` and `spells-identity.json`, `field1`, `field30`, `heroes1`, `heroes10`, `heroes30` (each with its `Others`) and
`spells` move with either hero; `armyFoes`, `daily` and `lands` with the Wizard alone. `nemesis-regression` does not move.

## What ran

- `node tools/fix-paid/moves.mjs` and `--even` (the two tables).
- `npm test -- fix-paid-moves` (6 of 6); `npm test -- ailments-identical spells-identity nemesis-regression` with the default off (4 of
  4), with it on before the three files' line (1 of 4), and with it on after (4 of 4).
- The road measure above.

- The joint sweep above, `npm test -- hero-balance` both ways, `tools/fix-paid/heroes-even.mjs` on three sets of fights.

Not run: the full suite with either switch on.
