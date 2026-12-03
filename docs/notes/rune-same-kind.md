## Runes merge only with their own colour (RUNE-SAME-KIND)

The owner: "runes can only merge with a rune of the same color." Each of the six kinds has one colour (`RUNE_FLAME`), so two runes now merge only when they are of one kind and one level below V.

- `canMerge` (`src/sim/runes.ts`) checks the kind as well. FEWER-RUNES had let any two of a level merge by a drag, and kept twins (one kind) for taps, Merge all, Auto and a full bag. Twins and merges are now the same thing, so `areTwins` is `canMerge`.
- `dropRune`'s `anyKind` (the float row's drag) no longer widens the merge. A drag onto another colour is refused with "do not merge: only two runes of one colour and level do" (`dropOf` in `src/runeFloatRules.ts`), or, onto a worn rune, sets the rune on that hero as a tap does.
- `runeTargets.merge` lights only the twins.
- Merge all, Auto and a full bag already merged twins only, so they are unchanged. Nothing in the save changes, and runes already merged keep their kind and level.

Tests: `test/runes.test.ts`, `test/runes-page.test.ts` and `test/rune-float.test.ts` now hold the new rule.
