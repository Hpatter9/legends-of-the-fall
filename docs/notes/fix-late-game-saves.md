# FIX-LATE-GAME, parts 2 and 3: late saves, and every page walked on them

`tools/fix-late-game/saves.ts` builds the save of a daily player at day 3, 7, 14, 30, 60, 120 and 365 from the year model, one with
everything done (`maxed`), the same with an absurd purse (`rich`: 999,999,999 crowns), and one far up the Long Road (`far`). Each is
read back by the game's own load. `walk.mjs` opens every page and card on each, pictures it, and looks for faults, "undefined", "NaN",
"0 of 0", words past their box, and dots that stay lit.

    node build.mjs --out out/late-walk
    node tools/fix-late-game/walk.mjs --save maxed --w 360 [--only king,quests]     then --sum for the findings

## Bugs, as a player would meet them (fixed)

1. **Advice that could not be followed.** With every hero owned and nothing left for them to learn, a raven brings 40 crowns and nothing
   else, yet a lost fight said a raven "might find a hero who does something". It says so only while it is true (`ravensHelp`). A
   level-100 party was also told each loss is XP; it is told what is still its to change.
2. **The Rookery's red dot that never cleared** on the same save. It shows now only while a raven can bring a hero something.
3. **"5 points to spend · 38 of 38 points used"** on a full talent tree, with a gold button. It says "Every row taken".
4. **"Next army · Lv 74 · 11/11"** each time a finished save came home. No such banner once every star is won.
5. **"Prepare Battle · Leger"**: beside the Auto button of a cleared army the tier was cut off at 360. It stands on its own line.
6. **Open all's crowns tile fell short.** Shards of a relic at its highest rank are paid in crowns; the tile left those out.
7. **Hester's purse ran into her name** with a rich save. It is short from 100,000 up, as the camp's; the ravens held have commas.
8. **"1000M" crowns** in the top bar is "1B".
9. **The arrow after "Weak to"** stood outside its box once many heroes of a class were owned.

## Walked

Every page and card on days 7 and 60 at 360x780, days 14 and 120 at 393x852, and the two finished saves at 360x780 (on 0.797.0); days 30
and 365 and the finished saves at 393x852 (on 0.794.0); the pages changed since, again on 0.798.0 or 0.799.0 (the army page at 412x915
too). No page fault, no "undefined", "NaN" or empty list in any. The dots still lit at the end each have something behind them: a reward to
claim, a raven to send, a building to afford, a daily to play. Day 3 was not walked whole, nor any save on every page at 412x915; the
defeat card was not reached on day 7 (the tool ran out of time).

Seen on the way, and not a late save's alone: "Open all" at the camp is a plain gold square among painted buttons (`src/tomes.css`,
`.csAll`); two long quest titles at 360 run a few pixels past their paper.

## When everything is owned

| | What the player gets | Said plainly? |
| --- | --- | --- |
| A raven | 40 crowns | Yes, on the Rookery's page |
| A pull at the Relic Altar | Crowns for each shard (50 to 120 a pull seen) | Yes, on each card |
| A chest | Crowns, ravens, tomes, ores; relic shards as crowns | Yes, on each line |
| The quest board | Six repeatable papers | Yes: it is never bare |
| The next army | None: the last army stays named below the camp | Yes |

## For the owner (unchanged)

- **Crowns buy nothing that lasts once everything is owned.** Hester's books, tomes and remedies are still sold, and a finished save has
  no use for most of them; ravens and the altar pay crowns back. Options: (a) leave it: few will get there soon; (b) one
  endless sink that gives no power, such as banners or statues for the Castle map. Recommendation: (a) for the release, (b) after it.
- **Tomes and ores pile up** with nobody left to use them (the walk's finished saves carry a made-up store of them, so how many a real player has is not measured). Options: (a) leave them; (b) let Hester buy spare
  ones. Recommendation: (a): crowns are no use there either.
