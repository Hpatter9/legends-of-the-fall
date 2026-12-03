## Earned heroes

The owner: "I want the heroes to be earned from there on, not given." FIRST-HOUR 3's gift (the first clear of the first army gave a new
save a fourth hero outright, the second army's a fifth) is withdrawn: after the starter pack's three, every hero is earned, by shards
(summoning stones) or at a tale's end. `CLEAR_HEROES` in `src/sim/clearHero.ts` is now empty, so the army card no longer says "a new hero
joins" and a first clear gives none; the rest of the module stays, a no-op. A save already given its fourth or fifth keeps them
(`Meta.clearHeroes` is left as it is). Changes FIRST-HOUR's item 2 (`docs/notes/first-hour.md`). Test: `test/first-hour.test.ts`.
