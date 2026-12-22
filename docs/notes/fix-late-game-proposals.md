# FIX-LATE-GAME: three proposals for the owner

The owner said yes to all three. The first is built (`foes-tire.md`), the second too (`daily-late.md`); the third, the building looks, is being built apart.
What follows is the choice as it was put.

## 1. Fights that run out of time

**What happens now.** A fight has 120 seconds. When they are up and both sides still stand, lives buy more time, up to ten minutes in all.
The page says "Out of time", the lives spent and the lives left. If the run then ends, the last card says only that the army "holds at wave
12"; it never says that time was why.

**Where it happens.** Almost never in the first month: no fight in 1,788 for a two-week save, 1 in 2,340 at a month. It comes with foes who
heal: the Wildwood, the Yokai, the Golems. The table is the armies and tiers where it is commonest, so its clear rates are the hard end
of the game and not the average. 24 runs of each; the finished save clears nearly everything whatever is done.

| | Four-month save (5 battles, 120 runs) | Year-in save (11 battles, 264 runs) |
| --- | --- | --- |
| **As it is**: runs cleared | 76 | 213 |
| Longest fight | 600 s | 480 s |
| A lost one, watched after its last gain (typical) | 256 s | 130 s |
| **A. Foes' healing tires**: runs cleared | 88 | 216 |
| Longest fight | 181 s | 251 s |
| Watched after the last gain | 18 s | 7 s |
| **B. Every blow lands harder**: runs cleared | 84 | 213 |
| Longest fight | 221 s | 269 s |
| Watched after the last gain | 13 s | 2 s |
| **C. All healing tires, heroes' too**: runs cleared | 76 | 204 |
| Longest fight | 169 s | 306 s |
| Watched after the last gain | 4 s | 4 s |

- **A.** The foes' healing is whole for the first minute, then fades to nothing by 150 seconds.
- **B.** From 90 seconds, both sides' blows land a tenth harder every ten seconds.
- **C.** A, for the heroes as well.
- **An offer to yield** (shown after 30 seconds with no headway, from the first minute). As the game is, it would have come up in 33 fights of
  1,595 for the four-month save, and 16 of those were still won; and in 13 of 3,539 for the year-in save, 5 still won. It would often tell a
  player to give up a fight they were about to win.

**Recommendation: A, and say so on screen.** It ends the ten-minute stalemates and takes nothing from the player. It makes a few hard battles
easier: most of the gain is Wildwood Legendary (19 to 23 of 24) and Golems Elite (13 to 16). A cell of 24 runs moves two or three by chance,
so read the totals. It is a rule of the fight, so fights longer than a minute with a healing foe would play out differently, and any recorded
fight like that would need recording again with a yes. Not the offer to yield.

Whatever is chosen, the last card should say when time was the reason ("Time ran out at wave 12"). That is one line of words.

No Infernal battle is among these, so the Demon fix that is waiting for a yes makes no odds to them.

Again: `node tools/fix-late-game/timeouts.mjs --who day120 --cells wildwood:3,wildwood:4,golems:0,golems:1,golems:2 --ways base,tire,tireFoes,weary --runs 24 --by-cell`.

## 2. The daily is a sure thing late on

The daily was set to be cleared about 70 to 75% of the time. It is, for a new save. After that it only gets easier.

| Save | Cleared now |
| --- | --- |
| New | 65% |
| Two weeks | 83% |
| A month | 88% |
| Two months | 95% |
| Four months, a year | 100% |
| Finished (every hero level 100, awakened) | 100% |

How much stronger the foes must be, for the finished save: x2.5 leaves 92%, x2.8 83%, x2.9 79%, x3.1 66%, x3.4 60%.

- **A. Leave it.** A loyal player's sure daily chest.
- **B. Ask more of heroes past level 60 only.** The day's foes grow from nothing extra at level 60 to twice as strong at level 100, and up to half
  as much again for a party fully awakened: about x3.0 for a finished save, so about 72%. The five heroes are the day's, so the measure is
  their own levels. New, four-month and year-in saves are at or below level 60 and meet exactly the daily they meet now. In between, the
  same strengths measured: a save at level 80 clears 98% at x1.5 and 88% at x2.05; one at level 100 not awakened clears 90% at x2 and 38%
  at x3.1.

**Recommendation: B, if the daily should stay a contest; the chest's worth then wants a look,** since a finished save would miss it about one
day in four. The formula itself has not been played as a rule, only the strengths it gives, so it needs one more measure when built.
40 to 90 dailies a strength; the figures are good to about 5 to 8 points.

Again: `node tools/fix-late-game/daily-late.mjs --who new,year,y80,y100,maxed --x 1,2,3`.

## 3. Crowns with nothing to buy

The economy earns about 5.7 million crowns a year (`docs/design/long-road.md`), so prices here should be in tens of thousands. Each idea uses
what the game already has, sells no strength that lasts, and takes nothing from the paid shop.

- **A. Dress the castle.** Forty-four building looks are painted, one for each level, and a player sees each only until the next upgrade.
  Let a finished building be shown in any look it has had, bought once for crowns, and the keep in any of its six stages. Looks only: its level
  and what it gives stay. It is the smallest of the three to build, as the pictures are all in the game, by day and at dusk.
- **B. Play a past daily.** A day's battle is worked out from its date, so any past day can be laid again exactly. For a fee, the
  Daily's card opens the calendar and plays one as practice: no chest, no streak, only the furthest wave marked against that date. It gives a
  finished save two years of battles, and crowns a use every day in place of once.
- **C. A Boon for the Long Road.** Before setting out from a waystone, pay for a choice of one Boon from three, for that walk only, the
  price rising each time it is bought in a week. It leans on the Boons and the card that raises them. It does lift how far a walk gets,
  so it must be measured, and it would show in the player's best stage.

**Recommendation: A first.** It is the safest, it is seen every day, and it cannot unbalance anything. B is the better answer if the wish is
more to do; C only if the Long Road wants help.
