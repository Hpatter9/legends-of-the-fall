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

