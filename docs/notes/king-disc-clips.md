# The kings on their discs, filmed (KING-DISC clips)

The owner wanted to see the kings on their discs, animated. These are short films of the real game, one for each of the ten rulers, and
a montage of all ten, in [docs/samples/king-disc/clips/](../samples/king-disc/clips/).

## What each clip shows

Each clip is about 6.5 s. The camera is held close on the king (1.7× zoom, the game's own camera).

1. The ruler idling on its disc behind the heroes' line: the aura breathing, and what the disc sheds (snow, cinders, petals...) falling or
   rising.
2. One spell cast towards the foes: the king's cast beat, with its streak of light.
3. The wave won and the march to the next: the disc gliding after the party, leaving its trail.

The film cuts from just after the win to the march's first steps. The falls, the victory beat and the settling are stepped through but
not filmed, so the march fits in the clip. The ruler's name is written small at the foot.

`montage.mp4` takes 2.8 s of each ruler, from just before the cast into the march, so 28 s in all. It is cut from the same pictures,
not from the clips, so it is encoded only once; it is 590x1278 to stay under 4 MB (`--montage-only` makes it again).

## How they are made

`node tools/combat-king/clips.mjs [--rulers frost_witch,ash_empress] [--secs 6.5]`, after `npm run web`.

- 393x852 at device pixel ratio 2, not throttled.
- This container draws WebGL in software, too slowly to record live. So the page's own loop is stopped and the game stepped by hand a
  thirtieth of a second at a time (`Game.frame`, as the phone's loop does). A picture is taken after each step. The clips therefore play at
  the game's normal speed.
- The foes are held sturdy until the win, so the fight does not end before the cast.
- H.264 (high profile, yuv420p, faststart) at 30 frames a second, 786x1704, each under 4 MB.
