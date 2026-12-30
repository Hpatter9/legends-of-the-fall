# MERGE-CARD: one card tells a merge

A merge used to print three things on top of each other: "Grade 2" and "Knight · more health and attack" floating over the board
(`Fx.promote`), and the HERO-RISE plate with the stars and the numbers. Now one card tells it: the new stars large at the top, the hero's
name, and what it gained ("+777 HP, +40 ATK").

- **The card** is the HERO-RISE plate (`src/risePlates.ts`, `docs/notes/hero-rise.md`) with `merge: true`, which `main.ts` `showRisen` passes for a
  merge by hand and for Auto merge. Styles: `.rsPlate.rsMerge` in `src/fightHud.css`. It stays as long as the plate did, and takes no tap.
- **A crowd keeps the small plate.** Over `BIG_CARDS` (2) heroes risen at once, each has the small one, or the large ones would hide the board.
- **The floating words are gone between fights.** "Grade N" is still written for a promotion inside a fight, which has no card. The burst,
  flash, ring, sound, slow moment and buzz are as they were.
- Test: `test/hero-rise.test.ts`. Pictures and a check at 393, 360 and 412: `node tools/merge-card/shots.mjs` (`ROOT=` another build).
