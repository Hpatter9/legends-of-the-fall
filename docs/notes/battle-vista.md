# BATTLE-VISTA: the view below the battlefield

The backdrop behind the board was the old side-on pixel parallax packs (`src/art/areas/<land>/bgN.png`, the highlands' m1 set). They were a skyline seen from the side while the camera looks down at the board, so the board looked like a tile floating in front of wallpaper. In the forest, flat white sky and blocky trees showed under the board's edge.

The plan, agreed with the owner: the board stands on a clifftop, and below and around it lies the land's own painted view, seen from the board's height and angle.

## What is in now

### The depth (`src/render/backdrop.ts`, `src/render/vistaRules.ts`, `src/vista.css`)

Each land (`AREAS`, all 17) has its depth in `VISTA`:

- a gradient of three colours in the land's own palette (the old `TINT`, its hold sheets', its story panel's);
- its mist;
- its motes: embers, sparks, snow, spores, wisps, motes, dust, ash, leaves or petals, and whether they rise or fall.

Until a land's painting lands, that is its stand-in:

- the gradient;
- two banks of mist drifting across;
- two layers of motes carried along.

It is all CSS moved by transforms only, so the compositor does it. Each layer is contained (`contain`), and there are no filters. It is still for reduced motion.

The rift worlds keep their own picture (`worldPicture`). The old packs are no longer laid behind a fight; the story films still draw from them (`backdropFiles`).

### Its place (`vistaPlace`)

The camera's numbers, read from a live page at the three phones:

| Measure | Value |
| --- | --- |
| Layout scale | 0.53 to 0.61 |
| Zoom, widest out to closest in | 0.48 to 6.5–7.5 |
| Zoom, deploy view | about 1.5 |
| Zoom, fight's follow | about 2.1 |
| The board's box | 1024 x 800 world px |
| Reach | the road behind the board widens it to about 2.5 boards |

A painting fixed to the world cannot cover all of that: at the widest zoom the screen is 2.2 times the board's width. So the depth lies far below the board, and does three things:

- it covers the screen with room to spare (`MARGIN`);
- it swells with the zoom only a part as much as the board does (`ZOOM_FOLLOW`, the zoom over the widest);
- it slides with the pan only a part as far (`PAN_FOLLOW`).

It is clamped so no edge ever shows, at any zoom, pan or march along the road. At rest its plateau (`PLATEAU`, where the prompts leave the plain clifftop) lies under the board's middle. The page tells it where that is on the screen (`setVistaRest`, from the room the bars and the bench leave).

### The cliff (`boardView.ts`, `cliffOf`, `cliffTiles`)

The board stands on rock. The camera sees only the two near sides of the board. Under each drawn tile whose neighbour towards the camera is not drawn, its column's face runs on down from its own foot. That foot is where the column stops: at its full height, at an army road's short skirt (`ROAD_SKIRT`), or on a boss arena's plinth.

- **Which tiles:** the neighbour is read in the world (+U, +V, through the section's turn). So the cliff is right on a turned road section, on an edge left ragged by trimmed tiles, and on the near side of a chasm.
- **Its look:** the land's own painted face (its hold sheet's tall face), sheared to the tile's side as the columns' faces are, in the land's earth. It darkens and fades into the depth over `CLIFF_DROP` (300 world px).
- **Cost:** two pictures a land, made once; one sprite a face, behind everything.
- **Also on:** the finished sections of the road baked behind the fight, and the Last Stand's field.
- **Not on:** the mire, whose open water rings its near sides (the rim's near rings) and runs out into the mist instead.
- **The far edges** stay the rim's (`landRimRules.ts`, cavern walls and outcrops), which already thins into the haze. The cliff works under the rim, not over it.

## The paintings

- **Prompts:** `docs/notes/battle-vista-art-prompts.md`, 17 of them (the six classic lands first), on `art/battle-vista` as `art-source/battle-vista/<land>.png`.
  - Canvas: 1024 x 1536, portrait, opaque.
  - The board's plateau is left plain at 512 x 600, about 460 x 300 px.
  - Seen at the board's angle, lit from the top left.
  - The art list has one row (priority 1).
- **As each painting lands:** `python3 tools/battle-vista/pack.py` brings it to 1024 x 1536 (cropped from its middle, never stretched), makes it opaque, and saves `src/art/vista/<land>.webp` at quality 84. It also writes `src/vistaArtData.ts` (`VISTA_PAINTED`), so the page lays the painting in place of the stand-in. `build.mjs` copies the folder and lists every file in the service worker's `FILES`.
- **Its life** (ALIVE-style, `VISTA_LIFE`): spots laid on the painting in its own shares, so they move with it:
  - water's shimmer;
  - a light's slow glow (lava, a forge, crystal veins, torches, lanterns, watch fires);
  - birds crossing (three, flapping);
  - mist lying in a hollow.

  The stand-in's mist and motes play over it too. The spots are placed where the prompts' layout puts such things. They will be set again by eye as each painting lands. All of it is still for reduced motion.
- **Tested end to end** with two paintings of my own (a grid with a red border): packed, built, listed in `sw.js`, laid, and checked at both zooms. No edge showed. The test paintings were then removed.

## Checks

- **`node tools/battle-vista/shots.mjs`** plays each of the 17 lands in a real fight at 393x852, 360x780 and 412x915. Each land is shot at deploy, mid-fight, pinched all the way out and all the way in. It then drags the camera to the four corners of its reach. Every time, it checks that the depth (or the painting) covers the whole screen and that the page threw nothing. The contact sheets are in `docs/samples/battle-vista/`.
- **`node tools/battle-vista/clip.mjs`:** a pinch out, a pan across and back in, over two lands (393x852 at two device pixels).
- **`test/battle-vista.test.ts`:**
  - the place covers the screen at every zoom, pan and rest at the three phones, never stretched;
  - the plateau rests under the board, and the depth follows the camera only in part;
  - the cliff's faces on a plain, a turned, a ragged and a chasmed board, and none on the mire;
  - every land has its depth and life;
  - the build serves and keeps the paintings;
  - reduced motion.

### Frame cost

`tools/cool-run/measure.mjs --only deploy,fight --runs 3`, against main's build, at 4x CPU, 412x915 @3, the median of three runs each:

| Window | Main | This branch |
| --- | --- | --- |
| With the draws: deploy, mean / worst | 303 / 342 ms | 298 / 379 ms |
| With the draws: fight, mean / worst | 321 / 490 ms | 308 / 487 ms |
| Main thread only (`--nodraw`), two interleaved pairs: deploy, mean | 59.6 and 58.5 ms | 59.3 and 59.4 ms |
| Main thread only: fight, mean | 111.9 and 105.3 ms | 98.7 and 105.2 ms |

Style and layout are a little higher at deploy, about 42 against 30 ms a second, but the frames are not. The first stand-in had a blur and drop-shadows on its full-screen mote layers, which cost the compositor a fifth more a frame. They are gone, and the layers are contained.
