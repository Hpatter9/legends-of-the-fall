# VAELKHAR-CATHEDRAL: the Cathedral Is Him

One of the ideas for Vaelkhar's call as a film. **A storyboard only**: six stills. The owner chose The Black Sun for
Vaelkhar (2026-12-23), so work on this one stopped here; it may serve a boss or an ending later. Nothing in the game
reads any of it, and nothing is switched on.

The idea: a host creeps by torchlight into a vast dark nave. The pillars are his forelegs, the vault his ribs, the
windows his wings. He opens his eyes, stands up, and the cathedral stands up with him; chains hook the host and he
hauls them down through the floor; then his claw comes down on the hole, at us.

The sheet is `docs/samples/vaelkhar-cathedral/storyboard.jpg`, each still beside it (`still-1.jpg` to `still-6.jpg`).

## How it is made

All in `tools/vaelkhar-cathedral/`; what it makes goes to its `work/` (ignored).

- `glass.py` paints the windows and the storm behind him. `cut.py` cuts him out of his own paintings: the whole body
  without its wings, the ring, and the head from the front and roaring, the eyes turned from violet to gold.
- `nave.py` is the kit, built in Blender: the nave, its glass (which throws its colours on what the sun reaches through
  it), pillars and limbs hung with real plates of scale, talons, chains, slabs, wings of glass, the host and its torches.
- `board.py` stages the six shots. `post.py` is the finish: bloom, grain, the dark at the edges.
- His head, and all of him in still 4, are always his painting. The limbs, claws and pillars are rendered.

```bash
python3 -m venv /opt/bvenv && /opt/bvenv/bin/pip install bpy pillow numpy
cd tools/vaelkhar-cathedral && python3 glass.py && python3 cut.py
sh run.sh 1,2,3,4,5,6 720 110 && python3 sheet.py
```

## Where it stopped

- The sheet is the first pass at full size. Three faults seen on it are mended in the code since, seen only in small
  test stills: grey scraps inside his ring (stills 3 and 6), his neck ending in mid-air (6), the blocky torchbearer (2).
  Run the commands above for a sheet with them mended.
- Still weak: in still 5 the near floor is empty and dark, and the men thrown up are small. The wings in still 4 are
  narrow for his size.
- Nothing moves yet: no moving cut and no sound were made.
