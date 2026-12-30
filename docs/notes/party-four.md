# Party of four (PARTY-FOUR)

The owner's ask: a party of four instead of five, against the same number of foes, with every hero kept in the game. Heroes are made stronger to even
it out; no foe is weaker. Every tier is measured. Runs already under way finish with five.

## What changed

- **A run carries its own size.** `Run.field` (`src/sim/run.ts`) is set to `SQUAD` (4) as a run begins; `squadLimit(run)` reads it. A run saved before
  the change has no `field`, fields `OLD_SQUAD` (5) to its end, and its heroes fight at the strength they had (`Stage.oldFive`). An older version of the
  game that opens a new run ignores the field and lets a fifth on, which harms nothing, so `SAVE_FORMAT` stays.
- **A saved party of five keeps its first four** (`PARTY_SIZE` in `meta.ts`). The fifth hero stays owned, with its level and gear.
- **Strength.** `FOUR.lift(level)` in `levels.ts` multiplies a lasting level's health and attack alike, so the hero's page, its power, the recap and the
  fight all show the same numbers. It is nothing at level 1 and grows with the level.
- **Levelling pace.** Four share what five did, which would level them faster. `handShare` pays a full party's own work as if one more shared it.
- **The Daily** (`dailyThemes.ts`): each theme's fifth hero moved to the front of the ones Hire can bring. Its four fight `DAILY_FOUR.lift` stronger,
  since most saves bring them at level 1 and the day's foes were set against five.
- **Last Oaths** (`combos.ts`): any four of a set's five heroes swear it, and the bar fills as fast for four as it did for five.
- **Quests**: "a full company" is four; "four heroes or fewer" is now three or fewer (Iron Discipline, the Warlord's map).
- **The first fight** (`theFall.ts`): Paladin, Samurai, Lightning Mage and Seraph. The Lancer is out. It is still lost.
- **Last wave again**: never fewer than one life for each hero, so four (`LAST_WAVE.FLOOR`); five for an old run.
- **Trait bonuses** stay at two, three and four of a trait. Four of a kind is now the whole party.
- **The guest** is still one hero beyond the party.

## What was measured

`node tools/party-four/run.mjs` plays the same seeds with a party of either size: a save owns twelve heroes drawn at random and fields the ones
Auto-pick takes from them for that army, with the talents, skills and castle a player of that level has. A run hires only the kinds in its party, so four
kinds merge sooner than five did, and that alone makes up most of the lost hero.

    node tools/party-four/run.mjs --games 120 --cells orcs:0:1,undead:0:8,beasts:4:85     (army:tier:hero level)
    node tools/party-four/run.mjs --daily --games 168 --levels 1,15,30,60,80,100
    --lift 1.05 and --day 1.1 try another strength; --size 5 needs a build from before the change (its themes and its five)

One rune a hero, 120 runs a cell, without the run's lives (one lost wave ends a run, so the late tiers read low):

| Army, tier, hero level | Cleared, five | Cleared, four | Waves won, five | Waves won, four |
| --- | --- | --- | --- | --- |
| orcs, Normal, level 1 | 33% | 29% | 95.6% | 95.3% |
| orcs, Normal, level 4 | 90% | 75% | 99.3% | 98.3% |
| undead, Normal, level 8 | 11% | 11% | 49.1% | 55.6% |
| undead, Normal, level 11 | 58% | 60% | 88.7% | 93.8% |
| beasts, Normal, level 15 | 54% | 61% | 77.5% | 79.6% |
| wildwood, Normal, level 22 | 58% | 55% | 75.6% | 79.2% |
| labyrinth, Normal, level 33 | 64% | 53% | 87.1% | 85.6% |
| ogres, Normal, level 45 | 30% | 44% | 44.9% | 58.3% |
| infernal, Normal, level 62 | 12% | 10% | 33.5% | 35.7% |
| yokai, Normal, level 72 | 3% | 3% | 37.0% | 37.9% |
| ogres, Hard, level 40 | 8% | 8% | 41.3% | 46.7% |
| infernal, Hard, level 48 | 1% | 0% | 21.6% | 21.9% |
| yokai, Hard, level 60 | 1% | 0% | 38.8% | 41.7% |
| ogres, Elite, level 55 | 4% | 8% | 39.8% | 43.4% |
| infernal, Elite, level 65 | 4% | 4% | 39.1% | 40.3% |
| golems, Elite, level 75 | 4% | 2% | 22.6% | 22.7% |
| orcs, Legendary, level 55 | 43% | 29% | 94.3% | 92.7% |
| ogres, Legendary, level 80 | 23% | 27% | 57.6% | 67.5% |
| labyrinth, Legendary, level 80 | 34% | 27% | 83.7% | 83.4% |
| orcs, Mythic, level 70 | 18% | 16% | 88.2% | 85.0% |
| beasts, Mythic, level 85 | 13% | 10% | 61.1% | 56.0% |
| ogres, Mythic, level 100 | 12% | 18% | 47.5% | 52.9% |
| golems, Mythic, level 100 | 8% | 6% | 32.4% | 34.7% |

Over all of them five clear 25% and win 59% of the waves; four, 24% and 61%. A cell is about 6 points either way by chance.

The Daily, cleared (168 days, the four at `lift` 1.13; it went to 1.14 after, for level 1):

| Hero level | Five | Four |
| --- | --- | --- |
| 1 | 79% | 77% |
| 15 | 47% | 48% |
| 30 | 66% | 70% |
| 60 | 79% | 77% |
| 80 | 9% | 8% |
| 100 | 0% | 1% |

A new save beats its first three armies in as many runs as before (`tools/first-win/secondHour.mjs`, 24 saves), and the quest battles are won 26% of
the time by five and 30% by four (`tools/quest-battles/rate.mjs 12 5`).

The Long Road's median reach (`tools/long-road/reach.mjs --levels 20,40,60 --castles half --saves 6 --tries 2 --talents`) is stage 44, 119 and 149 for
four at levels 20, 40 and 60, where five had 44, 99 and 144. The dark chapel's 27 trios win the first army in 1.12 tries (1.16 before).

## Choices made, for the owner to look over

1. Heroes gain strength with their level (nothing at level 1, 5% by 10, 10% by 80), not a flat lift: a new game is no easier for it.
2. The Daily has its own lift, 14% until the ultimates open and 4% after, as its four mostly start at level 1.
3. Last Oaths need any four of the five who swear them, rather than one hero cut from each set.
4. Each Daily's fifth hero can still be hired on the day, rather than dropped.
5. A saved party of five keeps its first four.
6. The Lancer leaves the losing first fight.
7. "Four heroes or fewer" quests ask for three or fewer, so they still ask something.
8. Trait bonuses are not made cheaper: four of a trait is the whole party.
9. Heroes level at the pace they did, not a quarter faster.

## Checks

- `test/party-four.test.ts`: the new rules. `spells-identity`, `ailments-identical` and `nemesis-regression` play with the size and the lift put
  back, and every fight but the Daily's is as recorded: a run of five plays as it did.
- `node tools/party-four/shots.mjs`: the camp, the War Council, the Daily's card, a run of four and an old run of five, at the three phones.
- The hero balance table (`hero-balance-ultimates`) is measured with the lift out: every hero has it alike, so none moves against another. Teams of
  four were not tuned hero by hero.
