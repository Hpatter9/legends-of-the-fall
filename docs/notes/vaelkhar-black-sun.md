# The Black Sun: Vaelkhar's call (BLACK-SUN)

A storyboard of six pictures, waiting for the owner's word. Nothing is switched on and there is no film yet.

- `tools/eidolon-shadow/blacksun.js`: the pictures (`blacksun-board`, one a second) and the film's own glass. The window is panes laid in rings round the sun, its
  centre pane; `uDay` puts them out one by one, `uDisc` lays the black disc, `uCrown` the violet fire round it, `uEye` opens it, `uTorn` takes panes out of the lead.
- `tools/eidolon-shadow/prep_sun.py` (needs `opencv-python-headless` and `scipy`): cuts him from his two paintings at their full 2048 px (`sunbeast`, `sunhead`), and his
  claw at three times the size in five pieces, so that the fingers close (`claw`, `clawf1` to `clawf4`). Each has its paper, its light and its edge.
- The host is `prep_call.py`'s. A fist built in distances was tried and dropped: it looked like a toy beside his painting.

    python3 tools/eidolon-shadow/prep_sun.py && python3 tools/eidolon-shadow/prep_call.py
    node tools/eidolon-shadow/render.mjs --film blacksun-board --still 0.5,1.5,2.5,3.5,4.5,5.5 --cols 3 --w 720 --sheet docs/samples/vaelkhar-black-sun/storyboard.jpg

The pictures: 1 the day; 2 the disc over the sun; 3 it opens; 4 he rises; 5 the chains; 6 his claw shut on the light, coming down. The silence before 6 (a black
picture with one point of light) is not drawn on the sheet.
