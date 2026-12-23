# The Black Sun: Vaelkhar's call (BLACK-SUN)

A storyboard of six pictures (`storyboard.jpg`) and a moving cut with rough sound (`moving-cut.mp4`, 9.8 s), both in `docs/samples/vaelkhar-black-sun/`. It is his call in the game since the owner chose it ("i like the black sun version").

- `tools/eidolon-shadow/blacksun.js`: the film (`blacksun-call`) and its own glass. The window is panes laid in rings round the sun, its
  centre pane; `uDay` puts them out one by one, `uDisc` lays the black disc, `uCrown` the violet fire round it, `uEye` opens it, `uTorn` takes panes out of the lead.
- `tools/eidolon-shadow/prep_sun.py` (needs `opencv-python-headless` and `scipy`): cuts him from his two paintings at their full 2048 px (`sunbeast`, `sunhead`), and his
  claw at three times the size in five pieces, so that the fingers close (`claw`, `clawf1` to `clawf4`). Each has its paper, its light and its edge.
- The host is `prep_call.py`'s. A fist built in distances was tried and dropped: it looked like a toy beside his painting.

    python3 tools/eidolon-shadow/prep_sun.py && python3 tools/eidolon-shadow/prep_range.py && python3 tools/eidolon-shadow/prep_call.py
    python3 tools/eidolon-shadow/blacksun.py [--sound]

The film: 0 to 2.25 the day and the disc (his name as it closes); 2.25 the eye; 3.15 he stands up under the mountains, seen from far off; 5.45 the chains (one, three,
six), his head coming down and his jaws opening (`headRig`); 6.92 all of it drawn into the disc (`POSTS` in `gl.js`: the finished picture itself is pulled to a point);
7.66 to 8.14 one point of light and true silence (`hush` in `make.py`); 8.16 his claw shuts on it; 9.42 the blow; it opens, and the light fills the last frame.

The mountains are a real range (`prep_range.py`), broken into thirty pieces (`PIECES`). The claw is drawn at the size it is seen at, its edges as lines (`work/claw.json`).

`uKeep` (the compositor, 0 for every other film) keeps a figure black before a strong light behind it. The storyboard was drawn by an earlier state of `blacksun.js`
(commit 30cae910).

## In the game

- **The films**: `src/callFilms/vaelkhar.mp4` (9.8 s) and `vaelkhar-short.mp4` (1.58 s, for Auto: the sun goes black, the eye, the claw), drawn by
  `sh tools/eidolon-shadow/call.sh blacksun-call 9.8 1650 vaelkhar` and `... blacksun-short 1.5834 2700 vaelkhar-short`.
- **The music**: `python3 tools/eidolon-shadow/score.py vaelkhar`, from his own theme (`villain`) over the slow piano his quest films begin on, nothing in it from 7.62 to 8.14 s.
- **The sounds** are the rough cut's own, at their own speeds and the implosion's backwards (`rate` in `SHADOW_FILMS`). None that begins before the quiet lasts into it: where one would have, its speed was raised.
- **The landing** (`src/render/blowEclipse.ts`): the film's last picture burns away from the light in it; the board dark under his sun, the struck black on a little lit ground, their shadows towards us;
  chains under the one nearest the middle, the next three, then all; they pull tight as the strike's second hit is dealt, so that who falls is known; a held breath; his sun and the light go into one
  point, and under each of the fallen a tear opens, full of light, and hauls it down in three pulls, its hands last, and closes; the numbers; the day from the middle outwards. The living are pressed
  to their knees and let go; a boss (`isBoss`) has five chains and strains. On the battery saver a foe has one chain, a boss three.
- **Its times** are his own (`EclipseTimes`): the whole call's landing is 3.1 s (the owner's side asked for 0.8 s more, so that each catch can be counted and the hauling is seen), by `BlowSpec.whole` and
  `blowOf(id, full)`; the short call's is as long as every other's. The other Eidolons' are untouched.
- **Reduced motion** keeps the older call. No shake.

## Checked

- Real fights with the game's own sound: 393x852 against a boss wave, another where every foe falls, and the short call against the undead (samples in `docs/samples/vaelkhar-black-sun/`); photographs of the landing at 360x780 and 412x915 on the
  autumn hills, in a wood and on snow, a boss wave among them. No page errors.
- `clip.mjs --pick vaelkhar --check`: whole, skipped, a wave ended by the strike, reduced motion, no tip or card over it: no faults. The build's offline list holds both films and both music files.
- One flash at most in the worst second of the whole call; -18 LUFS; the quiet is silent.
- Smoothness on this throttled machine, one sitting, two runs each, the film and its landing: a frame 89 and 87 ms on average, 85 and 100 for Voltara's; the worst 517 and 417 against 383 and 417. No real phone was measured.

## Weak

- The sound has been measured and never heard by ear, and the picture judged from frames.
- There are no kneeling pictures of the foes: they are pressed down and tilted.
- His head in the film turns only as a painted profile can.
