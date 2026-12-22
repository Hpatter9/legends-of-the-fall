# FIX-PAID, the Eidolons: what a bound Eidolon gives, measured

The six Eidolons, the War Horn, the hoards on the Long Road and the bound echo, each held to what a real fight does. The fights are
the sim's own (an army's waves, the daily, the Long Road, an Eidolon's trial as the quest battle), set up through `armyRun`,
`dailyRun`, `startRoad`, `startQuestBattle`, `startStage`, `autoDeploy` and `fight`, a level 30 party (knight, paladin, archer,
warlock, cleric), the Eidolon armed and ordered as the page does (`armEidolon`, `orderEidolon`). The tests are
`test/fix-paid-eidolons.test.ts` (30 tests, each looping over `EIDOLONS`, `SET_RELICS`, `SETS`, `CHAINS`, `QUEST_BATTLES` or
`ROAD_PRIZES`; a new Eidolon without its own checks fails the first test).

An Eidolon has no level, rank or upgrade: nothing about one is bought or raised. What a player pays is the chain of tasks that binds
it (or, for Vaelkhar, waystone 20 of the Long Road). So "first and last level" here is "bound or not".

## Every promise checked

| Thing | Cost | The words | What the code does (measured) | Where it reaches | Holds? |
| --- | --- | --- | --- | --- | --- |
| Binding, the first | a chain's parts (Askel's has no trial) | "an Eidolon is bound to you: a great being your War Horn can call into a fight"; the horn is handed over full | `bindChain` binds it, chooses it, pays one chest into the stash; the first binding sets the horn to 1000 | every chain in `CHAINS` (looped) | yes |
| Binding, a later one | a chain and its trial | "Bound · answers the War Horn" | bound, chosen; the horn's fill is left as it was (340 stays 340) | all six | yes |
| Vaelkhar at waystone 20 | reaching it | "Vaelkhar (Eidolon)" | `givePrizes` binds him once; on a save with none bound he is chosen and the horn given full | the Long Road | yes |
| Not bound | nothing | no horn on the page | nothing armed: `canCallEidolon` false, every order refused, no strike; `addHorn` adds nothing | army, daily, road (measured) | yes |
| Any bound one may answer | bound | "your Eidolons float out round it; tap one to call it" | armed with the chosen one, any other bound one may be ordered; once a fight | all six | yes |
| The strike | a full horn | "the Eidolon strikes the whole field" | every foe on the board is struck (none passed over in 4,716 foes measured) | army, daily, road, trial | yes |
| The strike's shares | | none on any card (the notes: ordinary all, elite and mid-boss 65%, last boss 45%, a being in its trial 25%) | exactly those shares times the shape's multiple, see the table below | a mid-boss is struck as an elite and a last boss as a boss in the army, the daily and the road alike; the trial's being 25% | yes |
| Vaelkhar's rider | | "His strike falls the hardest of the six: a fifth harder on elites and bosses" | an elite 80.3%, a last boss 55.6%: 23.6% over the plain share (1.2 times his two hits' 1.03); more than every other Eidolon on the same boss in every fight measured | | yes, a little over (open 2) |
| Vaelkhar's Heart | an old save's | "his strike will fall a tenth harder" | x1.100 on the same boss; nothing for the other five | | yes |
| Askel's rider | | "burns for 6s and is weakened, 45% less attack, for 10s" | on a foe that is not a boss: 6.0 s, 10.0 s, attack x0.55, back to x1 at the end. On a boss or mid-boss, which is nearly every foe left: half (3 s, 5 s). On a foe a hero had already weakened: only 30% less | | **no**: fixed (words, and code) |
| Nivra's rider | | "frozen for 5s (a boss for less, as every hold)" | 5.0 s; a boss 2.5 s | | yes |
| Aurelan's rider | | "blinded for 7s, its attacks missing; every hero is healed half its health, up to full" | 7.0 s, a boss 3.5 s; 0 blows or skills of a blinded foe landed on a hero (886 foe-ticks blind); every heal exactly min(missing, half), 462 heroes | | **no** for a boss's time: fixed (words) |
| Voltara's rider | | "stunned for 2.5s, then slowed for 6s" | 2.5 s then 6.0 s; a boss 1.25 s then 3.0 s | | **no** for a boss: fixed (words) |
| Gorm's rider | | "Your heroes take 30% less damage for 10s, behind a shield of 30% of their health" | shield 30% of max health, 10 s, and it takes a blow whole; with the shield gone the same blow lands for 70% of what it did before the call; whole again after 10 s. Beside the Paladin's aura the guard was lost after about a second | | **no**: fixed (code) |
| The riders' times | | as above | every time is also lengthened by the heroes' best CHA (the herald: x1.19 on average at level 30, x1.05 to x1.35), and a foe's save halves it | | longer than said, never shorter but for a save (open 4) |
| The War Horn's fill | | "Each boss wave won adds 100, each foe slain 1" | 100 + the foes slain in an army's wave 8 and 15, the daily's 5 and 10, the road's 5 and 10, every quest battle's boss wave; half on an auto-replay; nothing lost, practised or with the horn blown. A named elite slain added 0 | all four modes | **no**: fixed (words for the half, code for the elite) |
| The horn full | | "blow it in any fight" | a duel arms no horn (the page, `main.ts`) | | **no**: fixed (words) |
| A hoard Boon (18) | a pick on the road | each Boon's line | taken from an offer it is held and found; in the road's fight every hero's health and attack are what the words give, to within 0.4% ("+14% attack", "+10% hp", "2% less hp" ...), and its other numbers and its rule ride on the fight (`Battle.relics`) | the Long Road (the only place they are found) | yes |
| A hoard's two (6) | two of a hoard | "+3% attack", "+3% hp" ... | measured on the heroes with the two Boons' own numbers | the Long Road | yes |
| A hoard's three, the horn | three of a hoard | "while X answers the War Horn, it fills 25% faster" | x1.25 for X chosen, x1 for any other; 100 goes in as 125 | every mode's settle (one line in `main.ts`) | yes |
| A hoard's three, the rider | | "X's rider lasts half as long again" | x1.5 in a real road fight for Askel, Nivra, Aurelan, Voltara and Gorm; another hoard lengthens nothing. Vaelkhar's rider is his strike and has no time: his three lengthened nothing, and now lengthen his chains' hold (round two, fix 8) | the Long Road | yes for five; **no** for Vaelkhar: fixed (code) |
| A bound Eidolon's hoard on offer | binding | no words in the game; the notes said "twice as often" | twice the weight: the first card 1.7 times as often, among the three 1.5 times as often | the Long Road | notes fixed |

### The strike, by shape (shares of full health, 26 fights x 3 seeds x 2 moments x 6 Eidolons)

`eidolonShapes.ts` was never summed against the shares. It adds up: each foe took its share times the multiple of the shape it stood
in, to the point (the test works the shape out again from where the page draws it: the cone's apex and angle, the column's and the
slap's centre, the cage's box, the fault line).

| Eidolon | In its shape | Outside it | An elite or mid-boss | A last boss | Ordinary foes at full health left standing |
| --- | --- | --- | --- | --- | --- |
| Askel (a 35 degree cone) | x1 | x0.6 | 65% / 39% | 45% / 27% | 4 of 620 |
| Nivra (a ring five tiles out, two hits) | x1.05 (0.45 + 0.6) | x0.3 | 68.2% / 19.5% | 47.3% / 13.5% | 0 |
| Aurelan (a column, fading) | x1.1 at its heart | down to x0.7 | 71.5% to 45.5% | 49.5% to 31.5% | 22 |
| Voltara (a cage, six tiles at most) | x1 | x0.55 | 65% / 35.7% | 45% / 24.8% | 22 |
| Gorm (a fault line, a tile each side) | x1.1 | x0.75 | 71.5% / 48.7% | 49.5% / 33.7% | 109 (one in six) |
| Vaelkhar (every foe, two hits) | x1.03 of x1.2 | none | 80.3% | 55.6% | 0 |

No card promises that ordinary foes fall, only that the whole field is struck, so this holds. The old notes and the comment at the
top of `eidolons.ts` said "every ordinary foe falls"; the comment now says what happens.

### The riders in real fights (the herald on, as a player has it)

Nearly every foe a strike leaves standing is a boss or a mid-boss, and every ailment lasts half as long on one (`AIL.BOSS_SHARE`).
Measured, ms from the call, mean (least to most):

| Rider | The words | On a boss or mid-boss | On an ordinary foe left |
| --- | --- | --- | --- |
| Askel's burn | 6 s | 2.8 s (1.6 to 4.1), n 90 | 5.2 s, n 4 |
| Askel's weakening | 10 s | 4.5 s (2.6 to 6.8), n 96 | 8.6 s, n 4 |
| Nivra's freeze | 5 s | 2.8 s (1.3 to 3.4), n 90 | none left |
| Aurelan's blind | 7 s | 4.2 s (3.7 to 4.7), n 96 | 8.4 s, n 28 |
| Voltara's stun | 2.5 s | 1.4 s (0.7 to 1.7), n 96 | 3.1 s, n 27 |
| Gorm's guard and shield (heroes) | 10 s | | 12.2 s (10.5 to 13.5), n 462 |

Foes that shrug an ailment off (the Forge Titan a burn, the Sapphire Colossus a freeze or a chill) show "Immune", as for any
ailment.

## What was fixed

1. **Gorm's guard was cut short by the Paladin's aura** (code). `src/sim/toolkit/auras.ts`: an aura hands every friend in reach a
   guard that holds one second past its tick, and it replaced any guard no stronger than its own. The Paladin's Aura of Protection is
   30%, the same as Gorm's, so its first tick replaced Gorm's ten seconds with one, and the guard was gone as soon as the aura ended
   or the hero stepped out of it. Measured: a knight guarded by Gorm, the Paladin's aura raised, the knight out of reach after 1.5 s:
   before, the guard was gone at 2.2 s, 7.9 s early; after, it holds to its end. The fix marks Gorm's guard as his own
   (`Unit.auraGuard.own`, set in `eidolons.ts`) and an aura as strong leaves it alone while it lasts. (Making every equal guard keep
   the later end moved a recorded fight, `ailments-identical`, so the fix is kept to the Eidolon's.)
2. **Askel's 45% on a foe already weakened** (code). `src/sim/ailments.ts` `weakFor`: a second weakening only lengthened the first,
   so a foe a hero's skill had weakened by 30% a moment before the call stayed at 30% for Askel's ten seconds. A deeper weakening now
   takes the shallower one's place (and its end undoes the share it carries). Measured before: 1 of 12 weakenings that lifted in real
   fights was a 30% one. Only weakenings laid with their own share are touched: Askel's, and the War Cry's second passive (35%), which
   gets the same benefit. The balance bot casts no passives, so the heroes' tables do not move; no recorded fight has either.
3. **The riders' times on a boss** (words). `src/sim/eidolons.ts`: Askel's, Aurelan's and Voltara's lines now end their times with
   "(a boss for half)", as Nivra's already said "(a boss for less, as every hold)".
   - before: "Every foe left burns for 6s and is weakened, 45% less attack, for 10s"
   - after: "Every foe left burns for 6s and is weakened, 45% less attack, for 10s (a boss for half)"
   - before: "Every foe left is blinded for 7s, its attacks missing; ..." after: "... blinded for 7s (a boss for half), its attacks missing; ..."
   - before: "Every foe left is stunned for 2.5s, then slowed for 6s" after: "... then slowed for 6s (a boss for half)"
4. **A named elite slain added nothing to the horn** (code). `src/sim/warHorn.ts` `foesSlain` left elites out because they had
   their own 25 in the old Calamity; that went with the Calamity and nothing took its place. An elite now counts as a foe: 1.
5. **The horn's line left the auto-replay's half out** (words). `src/eidolonRules.ts` `hornStateLine`: "Each boss wave won adds 100,
   each foe slain 1; an auto-replay adds half." (`test/horn-quiet.test.ts` holds the new line.)
6. **"Blow it in any fight"** (words). `hornLine` and `SUMMONER_HINT` now say "in any fight but a duel": a duel has no War Horn.
7. **Notes and comments**: `eidolons.ts`'s opening comment (ordinary foes may be left standing by a shape), `roadBoons.ts` and
   `docs/notes/road-boons.md` (twice the weight is 1.5 to 1.7 times as often), `docs/notes/eidolon-riders.md` (Vaelkhar's 80.3% and
   55.6%, not 78% and 54%), `docs/notes/eidolons.md` (the elite's 25 is gone).

8. **Vaelkhar's hoard, all three, gave nothing for "Vaelkhar's rider lasts half as long again"** (code, round two; the owner's
   choice B). His rider is his strike, which has no time, so the echo lengthened only the purple wisps his foes trail. It now
   lengthens what his strike does leave: the chains that pin each foe left standing (`SHAPE.HOLD_MS`, 1.5 s, half on a boss as every
   hold). `src/sim/eidolons.ts` `finishStrike`: his holds are laid for `riderLong(b)` times their length. Measured in a real road
   fight (stretch 1's mid-boss, stage 5, seed 3, the level 30 party): the mid-boss held 750 ms without the hoard, 750 ms with it
   before the fix, **1,125 ms** with it after; another Eidolon's hoard still 750 ms. Gorm's launch (his strike's, not his rider's) is
   not lengthened, and the herald does not lengthen a hold, as before. The words are as they were. With no hoard held the multiple is 1.

No recorded fight moves: `ailments-identical`, `spells-identity` and `nemesis-regression` pass.

## For the owner

1. *(Built in round two: fix 8 above. Vaelkhar's hoard, all three, now lengthens his chains.)*
2. **"A fifth harder on elites and bosses" is 23.6% harder** than the plain share (1.2 times the 1.03 his two hits add up to), and it
   is 12% harder than Aurelan's and Gorm's best hit (x1.1) and 18% harder than Nivra's.
   - A: leave it. He is the hardest of the six on every boss measured, and "a fifth" is near enough.
   - B: make his two hits add up to 1 (0.78 and 0.22), so it is a fifth exactly.
   - Recommended: **A**.
3. **Gorm's strike leaves one ordinary foe in six standing** (those off his fault line take three quarters), Aurelan's and Voltara's
   one in thirty, where the first notes said every ordinary foe falls. No card says so now.
   - A: leave it: EIDOLON-EPIC's shapes were tuned so each strike is worth what it was, and Gorm's worth is in his guard.
   - B: say it on the horn's confirm ("strikes the whole field: ordinary foes fall or are left low").
   - Recommended: **A**.
4. **The herald and the saves are not on the cards.** Every rider's time is lengthened by the heroes' best CHA (x1.19 on average
   here) and halved by a foe's save, so "6s" is 3 to 8 s in play. That is how every ailment in the game reads.
   - A: leave it. B: add "about" to the riders' times.
   - Recommended: **A**.
5. **A Nemesis's Horn-deaf trait** ("An Eidolon's strike takes 10 points less of its health") takes the ten points off the share
   before the shape's multiple, so it is 3 to 11 points by where the nemesis stands. Read in the code, not measured, and it belongs to
   the Nemesis War: left alone.

## What ran, and what did not

Round two: `npm test -- fix-paid-eidolons ailments-identical spells-identity nemesis-regression eidolon vaelkhar road-boons` (189
pass; with fix 8 taken out the new test fails: "a boss held 750 ms with it (1125, or half for a save)"). Only a mid-boss was left
standing in the fight measured, so an elite's 1.5 s to 2.25 s is held by the test's rule but was not seen.

Round one:

- Ran: `npm test -- fix-paid-eidolons` (29 pass; with the two code fixes and the words taken out, 7 of them fail: the three riders'
  boss words, the deeper weakening, Gorm's guard "gone at 2200, 7900 ms early", the horn's half, the duel). `npm test -- eidolon horn
  fix-words fix-rules relics-3 ailments area-auras skill3 spell-fx spells-identity spells-more tanks toolkit road-boons vaelkhar
  nemesis-regression king-first-9 passives stats.test fix-paid` (519 pass). `npm run typecheck`, `npm run web`.
- The measures above were throwaway scripts (not kept in the repo): the strike and riders over 26 fights (four armies at waves 3, 5,
  8 and 15, the daily at 5 and 10, the road's stretches 1 and 3 at 3, 5 and 10), 3 seeds, the horn blown as the fight begins and 4 s
  in; the horn's gain in fights won; the offer over 4,000 stretches.
- Did not run: the full `npm test`; the hero balance tests; any balance sweep; the page. **The rider lines are a few words longer on
  the horn's confirm card, the Pact Gallery's panel and the binding's reveal card (12 px text that wraps), and the horn's line in the
  Pact Gallery is one clause longer: none of these was looked at on a phone-sized screen.**
- Not checked: the chains' parts' own pay (the quest hunts' ground); the page's arming (`EidolonCall.arm`, `main.ts`: read, not
  run); the calls' pictures; Settings' "Unlock all Eidolons".
