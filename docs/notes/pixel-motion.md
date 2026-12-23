# PIXEL-MOTION: fuller attacks from the game's own key poses

The board plays an attack with 8 to 15 cells where it had four (`src/render/swingArt.ts`, `src/art/swings/`). First group: the
Barbarian, Paladin, Inquisitor, Cleric, Beastmaster, Mercenary, Ranger, Knight, Minotaur and Banneret, each from the front and from behind. Only
the `attack` row; `attack2`, the awakened forms, walks and deaths are as they were. 667 KB of PNG, 12.0 MB on the graphics card if all were
drawn (about 0.6 MB a view). A strip is loaded with its sheet, before the fight, and handed to the graphics card with it (`boardSources`), so a first
swing never waits.

Made but not in the game: the grey and black wolf and the ghost (`UNUSED` in `group1.py`). The board never draws those sheets: a summon has its own
(`summonArt.ts`: `summon_wolf`, `summon_wolf_white`, `summon_direwolf`, `summon_wraith`) and a Blood Thrall wears the slain foe's. A test now holds every
strip to a sheet the board draws.

**The rule** (`swingCell` in `motionRules.ts`): the strike key is the sheet's own cel, up at the very moment it always was
(`strike / count` of the swing); the made cells share the time before it and after it. A cell shows for 33 ms of the fight or more, so a
quick swing skips some and none is longer. The sim, `sheets.json`, sizes and feet are untouched (each cell is trimmed on to the sheet's own cel).
Reduced motion, a strip that will not load and every other sheet draw as before.

## The next group

1. Write `tools/pixel-motion/group2.py` like `group1.py`: per sheet a guard, a wind-up and the strike key, and a line of words for each segment.
   Look at the sheet first: take a crisp guard (a soft idle: a walk cel, or the attack's last key if it is a rest), and one shaped like the attack.
2. `python3 tools/pixel-motion/make.py group2 --cap <generations>` (2 or 3 a segment, 4 to 7 a view; `spent.json` keeps the count over all groups,
   and the cap is on that count). `--again sheet/b` makes one once more.
3. `python3 tools/pixel-motion/pack.py group1 group2 --look look.png`, look, and leave out bad cells in the group's `before` / `after` (`'b:1-2'`). Small mends (a speck, a
   shadow, a lost colour) go in its `MEND`.
4. `python3 tools/pixel-motion/clip.py out.mp4 group2` lays old and new side by side.

What was learnt: asking for "no trails" brings white trails, so say nothing of them; "swing" and "chop" bring them too ("lifts", "lowers" do not).
A figure turned away loses which side the weapon is on: say "on his right side". `PEEL` takes swipes off a sheet drawn with a dark outline.
The first group cost 139 generations, 17 of them second tries.
