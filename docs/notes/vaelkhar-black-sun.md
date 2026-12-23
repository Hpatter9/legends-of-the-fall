# The Black Sun: Vaelkhar's call (BLACK-SUN)

A storyboard of six pictures (`storyboard.jpg`) and a moving cut with rough sound (`moving-cut.mp4`, 9.8 s), both in `docs/samples/vaelkhar-black-sun/`. Nothing is switched on.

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
