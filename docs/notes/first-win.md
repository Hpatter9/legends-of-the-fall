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

The Daily depends on its boss (`node tools/first-win/daily.mjs 112`, 336 runs): Orc Warlord 59 of 63, Grove Spearlord 48 of 57, Minotaur
Champion 43 of 54, Lich King 40 of 51 (together **190 of 225, 84%**); Boar King 29 of 51, Horned Ogre 31 of 60.

The Undead Legion by the party's average level, from the same saves growing on the Orc Warband: 6 to 7, 7%; 8 to 9, 39%; 10 to 11, 58%;
**12 to 13, 77%**; 14 to 15, 87%.

These are a bot's hands: it deploys and merges greedily and casts the Decree by its own rule. A person may do better or worse.

(A trap in measuring: `autoCast` does nothing at all, the Decree included, when the bot has no spells. The first figures were made that way
and were too low; `BOT_SPELLS=decree` now gives it a loadout it may cast nothing from.)

## What the game says now (`src/sim/firstWin.ts`)

A *newcomer* is a save with the first army beaten on Normal and nothing else beaten, its party under level 12 on average (`GROWN`).

- **Which fight:** the Daily, on a day with one of the four bosses above and not played yet; else the Orc Warband on Normal again.
- **The camp** says it over the button in place of the army's banner: "Next: the Orc Warband again: you can win it, and your heroes grow.
  The Undead Legion waits until about level 12." With a raven in hand the last line is "First, send your ravens."; with a
  building to raise, the camp's own call stands under it. On a Daily's day its plaque glows.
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
