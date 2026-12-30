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

TABLES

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
