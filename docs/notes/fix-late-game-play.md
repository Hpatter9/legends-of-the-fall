# FIX-LATE-GAME, part 4: the late game played

A level-100 party with everything done, and a save about a year in (level 60), played in the simulation (`node
tools/fix-late-game/play-sim.mjs`) and in the built page (`play-page.mjs`). The logs are in `docs/samples/fix-late-game/`.

## Bugs, as a player would meet them (fixed)

1. **A fight that stood still for ten minutes, and was lost.** A Fox Spirit's Mirror Image leaves decoys that stand on the heroes' side
   and have no timer. A late party's healer keeps them standing, and they can ring the last foe so no sword can reach it. When the
   clock runs out and lives buy more time, every decoy still standing now fades (`fadeMirages`, `src/sim/lives.ts`; the switch
   `DECOYS_FADE`). A fight that ends inside its clock is as it was.
2. **A waystone that named pleas and gave them to nobody.** With every hero owned, a waystone's shards had nowhere to go: the card said
   "pleas" and the save got nothing. They now go to an owned hero as renewed oaths, or crowns past its cap, and the card says which.
3. **Far waystones paid numbers a save cannot keep.** Crowns grow by a quarter each waystone: waystone 5,000 paid Infinity, and a save
   holding it reads as broken. Capped at 1,000,000,000 from waystone 67 on; a finished save stops in the thirties, so nothing reached
   changes.
4. **"The run ends at stage 10"** for a road run stopped at stage 210: the card gave the wave of the stretch. It gives the road's stage.
5. **One Boon left, pushed to the left edge.** The pick was three fixed columns; an offer of two or one now stands in the middle.
6. **"Ogre Clans's last boss"** is "Ogre Clans' last boss".
7. **Titles without end on the road page.** Every tenth waystone gives a numbered title and the page listed them all, pushing "Start from
   the beginning" off a small phone. It names the newest one.

## The decoys, measured (the director asked)

`node tools/fix-late-game/decoys.mjs --runs 150 [--who year]`: the same Yokai Night Parade Mythic runs, played three ways.

| | Decoys as they were | Fading (the fix) | A 3 s timer (measured only) |
| --- | --- | --- | --- |
| Finished save, runs cleared | 149 of 150 | 149 of 150 | 149 of 150 |
| Year-in save, runs cleared | 35 of 150 | 37 of 150 | 35 of 150 |
| Year-in, fights where lives bought time | 66 | 65 | 39 |
| Year-in, longest fight | 600 s | 360 s | 600 s |
| Finished save, runs that differ from the old | | 5 of 150 | 90 of 150 |
| Year-in save, runs that differ from the old | | 52 of 150 | 150 of 150 |

Two or three clears in 150 either way is chance, not a change in difficulty. None of the 24 recorded scenarios
(`test/fixtures/spells-identity.json`, `ailment-logs.json`) changes. Most of the year-in save's long fights are not the decoys': a
party with one or two heroes left cannot out-damage a Yokai Monk's healing before the clock runs out.

**The card and the fight.** The Fox Spirit's page in the Codex says "Slips away, leaving two decoys that draw the heroes nearby for 3s".
The *draw* does last 3 seconds. The *decoys* have no timer: they stand until struck down. They also stand on the heroes' side, though a
foe called them up (38 of 38 seen). A player can fairly read the card as "decoys for 3 seconds".

## Played and found sound

- Every army's Mythic tier with the finished save, 6 runs each (810 fights): every run cleared, no fight without an end, every number real.
- The Long Road by the finished save: stage 329 and 359 (its fourth lap), every one of the 23 Boons taken, the longest fight 73 s. The
  curve becomes infinite only at stage 50,611.
- The daily on 24 dates over two years, for both saves; a save with 1,001 days on record settles a day in 3 ms.
- Auto-replay x10: its whole count, in the rules and in the page. It pays each run and leaves no run behind.
- XP past level 100 is kept and counts for nothing; shards for a hero with nothing left to learn are paid in crowns.

## For the owner (unchanged)

- **The daily is easy late.** Both saves cleared 24 of 24, while its scaling was set to be cleared about 70 to 75% of the time.
  Options: (a) leave it, a sure daily chest for a loyal player; (b) raise the foes' answer to a hero's power past level 60 and
  measure again. Recommendation: (a) until players say it is dull. (Measured
  since, with a third way: `fix-late-game-proposals.md`.)
- **The Fox Spirit's card.** Options: (a) say what happens: "leaving two decoys; the heroes nearby are drawn to them for 3s"; (b) give
  its decoys the 3 s timer, which changes every fight with one. Recommendation: (a).
- **The Demon nobody can reach.** In the Infernal Host a knock-back can throw a Demon on to lava, rocks or trees, where no hero can reach it: the
  fight runs its full ten minutes and is lost. Measured with the fix, 12 runs of every open tier: a two-month save's runs cleared go from
  236 to 238 of 240, a four-month save's 406 to 409 of 432, a save played for a year by the pace model 521 to 539 of 540. The fix is not in the game: it
  changes 14 recorded fights, which waits for the owner's yes (`docs/samples/fix-late-game/demon-fix.patch`, on the branch only).
- **Time-outs, the late daily, crowns with nothing to buy:** `fix-late-game-proposals.md`.
