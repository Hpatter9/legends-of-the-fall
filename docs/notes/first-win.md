# FIRST-WIN: the fight after a new player's first win

The owner's decision: after the first win the game must point a new player to a fight they can win. It pointed at the Undead Legion, and
the walk by hand lost there twice, at wave 8.

## What a new save has after its first army

The band of three it chose, at about level 7, 430 crowns, no raven till the Sanctum stands, no king's spell (the Mage Tower is not built),
the king's Decree and ten lives.

## What it can win

`node tools/first-win/measure.mjs 35` with `GROW=8` plays 105 new saves (35 a band) through the first army, then tries each fight once
from that very save, with ten lives and the Decree and no other spell:

| Fight | The Holy | The Frontier | The Knightly | All |
|---|---|---|---|---|
| Orc Warband, Normal, again | 100% | 100% | 100% | **105 of 105** |
| The Daily, any day | 80% | 80% | 86% | 82% of 105 |
| Orc Warband, Hard | 9% | 6% | 0% | 5% of 105 |
| Undead Legion, Normal | 3% | 0% | 3% | 2% of 105 (falls at about wave 9) |

With six heroes after the first ravens the Orc Warband on Normal stays at 105 of 105 and the Daily at 82%; the Legion falls to 0 of 105,
since the new heroes start at level 1.

The Daily is fought by the day's own five, at level 1 for a new player, and depends on its theme, which brings its own boss
(`node tools/first-win/daily.mjs 336`, 1,008 runs over a year of days): Frontier Guns 100%, The Swarm 94%, Arcane Tide 93%, Way of the
Blade 89%, Glass Cannons 88%, High Ground 87%, The Wild Hunt 84% (**together 376 of 408, 92%**); then Smoke and Mirrors 75%, Spellstorm
73%, Night of Spirits 71%, Holy Vigil 70%, Iron and Steam 69%, Crown and Lance 67%, Beasts' Night 59%, The Wardens' Wall 52%, Shields Up
52%, Grave Pact 37%, Sea Dogs 33%. The first rule took any day whose boss was won 7 times in 10. A walk by hand on such a day (Night of
Spirits) lost at wave 9 of 10 with its ten lives spent, on a day the bot wins every time: it never set one of its six runes. So the
pointer keeps to the seven kindest themes, about two days in five.

The Undead Legion by the party's average level, from the same saves growing on the Orc Warband: 6 to 7, 7%; 8 to 9, 39%; 10 to 11, 58%;
**12 to 13, 77%**; 14 to 15, 87%.

These are a bot's hands: it deploys and merges greedily and casts the Decree by its own rule. A person may do better or worse.

(A trap in measuring: `autoCast` does nothing at all, the Decree included, when the bot has no spells. The first figures were made that way
and were too low; `BOT_SPELLS=decree` now gives it a loadout it may cast nothing from.)

## What the game says now (`src/sim/firstWin.ts`)

A *newcomer* is a save with the first army beaten on Normal and nothing else beaten, its party's average level under `grownAt`: **8 with the
Mage Tower standing, 12 without it**. (It was 12 alone at first, measured with no building and no spell. Following that pointer to its end
showed a player who builds as the camp asks sent back to the Orc Warband 4 to 11 times. `node tools/first-win/secondHour.mjs`: with the
tower and the first crowns spent the Undead Legion is won 88% of the time from level 8. Now the second army comes on run 4 (nine saves in
ten by run 6) in place of run 6 to 8 (nine in ten by 9 to 13), and the first tries at it, 64 over 48 saves, are won 75% of the time.)

- **Which fight:** the Daily, on a day with one of the seven kindest themes and not played yet; else the Orc Warband on Normal again.
- **The camp** says it over the button in place of the army's banner: "Next: the Orc Warband again: you can win it, and your heroes grow.
  The Undead Legion waits for the Mage Tower and about level 8." ("until about level 8" once the tower stands.) With a raven in hand the last line is "First, send your ravens."; with a
  building to raise, the camp's own call stands under it. On a Daily's day its plaque glows and the line is "Next: the Daily, against the
  Grove Spearlord: you can win it with the day's five. Your own heroes grow on the Orc Warband." (The Daily is fought with the day's own
  five heroes, who take its XP: it pays the player crowns and a chest, and does not grow their band.)
- **The war table** glows on the Orc Warband's camp, and its page opens on Normal (it opened on Hard once the three stars were won).
- **Every other fight** reads Overmatched to a newcomer, and the Undead Legion's page names the Daily only on a fair day.
- **After the win** the player stays at the camp; the Undead Legion's card no longer opens by itself.
- **The coach** marks the Daily before the war table on a Daily's day.
- **Quests:** the first papers (looked at on 60 new boards) ask for the Orc Warband, the Daily or wins in any mode, never for the Undead
  Legion, whose quests wait until it is beaten; nothing changed.

No fight was made easier or harder, and any other save is pointed as before (`test/first-win.test.ts`).

## The walk

A new save played by touch at 360x780 from Begin (`tools/new-player/play.mjs`): the Orc Warband beaten on the first try, three stars; the
Rookery raised and four ravens sent; the camp's line, the glowing camp and the page's Normal followed; the Orc Warband beaten again on the
first try, four of ten lives spent, the two strongest heroes at level 10. That day's boss was the Boar King, so the Daily was not pointed
to; the Daily's day was looked at with the page's clock a day on (the Grove Spearlord), its line, glow and mark, but not walked to a win.
The camp was looked at at 360, 393 and 412 px wide. Samples: `docs/samples/first-win/`.

## After a lost Daily

"How to come back stronger" used to speak of the player's own heroes, their talents, ravens and party, none of which fights a Daily. A
lost Daily has pointers of its own now (`dailyTips` in `src/sim/comeback.ts`): the runes left lying in the bag, if any (else the king's
Decree); hiring, merging and placing the day's heroes; that another try today is practice with no reward, and which day soon is a kinder
one (`kinderDay`); and that the player's own heroes grow in the army the camp points to, with a button there. The line over them says the
boss of the day "still stands" when it was reached (it said "was not reached" even then).

## A Daily won by touch

The same new save on 25 December (The Wild Hunt, the least kind of the seven), at 360x780: won, the boss down on wave 10 with all ten
lives spent. Won, but by little: a newcomer's hands set no rune and merged late.

Found on the way: a hero's sheet on the deploy screen cut a trait's words off at its right edge. The row wore the class `trait`, which is
the deploy row's chip (one line, a frame); it has a name of its own now (`fhlTrait`).
