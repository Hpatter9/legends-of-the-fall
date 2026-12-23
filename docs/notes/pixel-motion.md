# PIXEL-MOTION: fuller attacks from the game's own key poses

The board plays an attack with 8 to 15 cells where it had four (`src/render/swingArt.ts`, `src/art/swings/`). The ten heroes of
group 1 (`group1.py`: Barbarian, Paladin, Inquisitor, Cleric, Beastmaster, Mercenary, Ranger, Knight, Minotaur, Banneret), and batch 1 of the rest
(`group2.py`): the summoned grey, white and dire wolves and the wraith, and the Samurai, Kunoichi, Archer, Wizard, Peasant, Ninja Monk, Wanderer,
Lightning Mage, Kitsune, Karasu, Yamabushi, Werewolf (both shapes), Satyr, Gorgon and Samurai Commander; every hero from the front and from behind. Only
the `attack` row; `attack2`, the awakened forms, walks and deaths are as they were. 56 strips: 1.5 MB in the build, 28 MB on the graphics card if all
were drawn (about 0.5 MB a view; a fight holds its own fighters'). A strip is loaded with its sheet, before the fight, and handed to the graphics card
with it (`boardSources`), so a first swing never waits.

**Take the sheet the board draws**: `unitSheet`, never `UNITS`' own (a summon has its own, `summonArt.ts`, and a Blood Thrall wears the slain foe's). A
test holds every strip to one. Three made for the old wolves and ghost are `UNUSED` in `group1.py`.

**The rule** (`swingCell` in `motionRules.ts`): the strike key is the sheet's own cel, up at the very moment it always was
(`strike / count` of the swing); the made cells share the time before it and after it. A cell shows for 33 ms of the fight or more, so a
quick swing skips some and none is longer. The sim, `sheets.json`, sizes and feet are untouched (each cell is trimmed on to the sheet's own cel).
Reduced motion, a strip that will not load and every other sheet draw as before.

## The next group

1. Write `tools/pixel-motion/group2.py` like `group1.py`: per sheet a guard, a wind-up and the strike key, and a line of words for each segment.
   Look at the sheet first: take a crisp guard (a soft idle: a walk cel, or the attack's last key if it is a rest), and one shaped like the attack.
2. `python3 tools/pixel-motion/make.py group2 --cap <generations>` (`--dry` prices it first: one for each 65,536 pixels, frames times canvas,
   so 3 to 6 a view with `PAD = 8`; even frame counts only, 20 jobs at once on the account; `spent.json` keeps the count over all groups,
   and the cap is on that count). `--again sheet/b` makes one once more.
3. `python3 tools/pixel-motion/pack.py group1 group2 --check --look look.png`, look (`--check` names the cells whose colours, size or ground stand apart), and leave out bad cells in the group's `before` / `after` (`'b:1-2'`). Small mends (a speck, a
   shadow, a lost colour) go in its `MEND`; `tone` there brings made cells to the strike key's light and colour.
4. `python3 tools/pixel-motion/clip.py out.mp4 group2` lays old and new side by side.

What was learnt: asking for "no trails" brings white trails, so say nothing of them; "swing" and "chop" bring them too ("lifts", "lowers" do not).
A figure turned away loses which side the weapon is on: say "on his right side". `PEEL` takes swipes off a sheet drawn with a dark outline.
The first group cost 139 generations, 17 of them second tries.
