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

### The paintings, locked to the board (`lockedMatrix`, `PLATEAUS`)

The owner's 17 paintings (PR #798, from the prompts in `docs/notes/battle-vista-art-prompts.md`) are all in.

- **Packed:** `python3 tools/battle-vista/pack.py` makes `src/art/vista/<land>.webp`, 1024 x 1536 at quality 84, 160–300 kB each and 2.9 MB in all. It also writes `src/vistaArtData.ts`: `VISTA_PAINTED`, and each painting's colour along its top and foot (`VISTA_EDGES`).
- **Served:** `build.mjs` copies the folder and lists every file in the service worker's `FILES`, so they play offline.

**Measured plateaus.** Each painting paints its own plateau, about twice the size the prompt asked for: about 900 px wide, centred a little lower, with its own cliffs falling away below. `python3 tools/battle-vista/plateau.py` finds each one as the flat, plain ground grown out from its middle, and gives its four corners (`PLATEAUS`). The dungeon's and the forge's far corners leaked into their busy backgrounds, so those two were set by eye.

**Locked, not partly following.** A painting that followed the camera only in part would slide its plateau off the board. So a painted land's painting is locked to the board:

- Each frame the page hands over the world's scale and origin (in the page's px) and the corners of the board's top surface (`surfaceCorners`, from its tiles' tops: right for any shape, turned or ragged).
- The plateau's corners are carried onto the board's, a little wider (`PLATEAU_FIT`, 1.04), so a narrow edge of clifftop shows round the board and not a bare field.
- The fit is a scale and a shift along each axis (`fitUpright`, least squares on the four corners). A free affine map would have leant the whole painting to meet a board's lopsided diamond. The two scales are kept within a fifth of each other, so no painting is visibly squashed.
- The board stands on the painting's own clifftop and cliffs, so the code cliff is not laid on a painted land.

**No edge, ever.** Pinched well out, the fit would leave the painting smaller than the screen. There it is grown just enough about the board's middle, and held so none of its edges comes onto the screen (`coverMatrix`). So only at the widest zooms does the plateau show more ground round the board. A feather into a blurred copy of the painting was tried first, but the copy's content did not line up, and a rectangle showed. Raising the widest zoom on painted lands would keep the snug fit there too; that is the director's call.

**Its life** (`VISTA_LIFE`), set by eye on the paintings as they landed: glows on lava, forge fires, crystal veins, torches, lanterns and watch fires; shimmer on water and heat haze; birds; and mist lying in the hollows below the cliffs. All of it is laid on the painting in its own shares, so it moves with it. The stand-in's mist and motes drift over it, following the camera in part. All of it is still for reduced motion.

### The stand-in's place (`vistaPlace`)

A land with no painting (none today, but the code keeps it for one painted later or taken out) uses the partial follow:

- It covers the screen with room to spare (`MARGIN`).
- It swells with the zoom only a part as much as the board (`ZOOM_FOLLOW`), and slides a part as far (`PAN_FOLLOW`).
- It is clamped so no edge ever shows.

The camera it was worked out from, read live at the three phones:

| Measure | Value |
| --- | --- |
| Layout scale | 0.53–0.61 |
| Zoom, widest out to closest in | 0.48 to 6.5–7.5 |
| Zoom, deploy view | about 1.5 |
| Zoom, fight's follow | about 2.1 |
| The board's box | 1024 x 800 world px |

### The cliff, where there is no painting (`boardView.ts`: `cliffOf`, `cliffTiles`)

A land without its painting stands on a cliff drawn from its own art. The camera sees only the board's two near sides. Under each drawn tile whose neighbour towards the camera is not drawn, its column's face runs on down from its own foot. That foot is where the column stops: its full height, an army road's short skirt (`ROAD_SKIRT`), or a boss arena's plinth.

- **Which tiles:** the neighbour is read in the world (+U, +V, through the section's turn). So the cliff is right on a turned road section, a ragged edge and the near side of a chasm.
- **Its look:** the land's own painted face (its hold sheet's tall face), sheared to the tile's side, in the land's earth. It darkens and fades into the depth over `CLIFF_DROP` (300 world px).
- **Cost:** two pictures a land, made once; a sprite a face, behind everything.
- **Also on:** the road's baked sections and the Last Stand's field.
- **Not on:** the mire, whose near water runs into the mist instead.
- **The far edges** stay the rim's (`landRimRules.ts`).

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

`tools/cool-run/measure.mjs --only deploy,fight --runs 3`, against main's build (`8242ebb`), with the 17 paintings in, at 4x CPU, 412x915 @3. Each figure is the median of three runs.

| Window | Main | This branch |
| --- | --- | --- |
| Main thread only (`--nodraw`): deploy, mean / worst (two interleaved pairs) | 59.5 / 81.9 and 58.9 / 81.4 ms | 57.2 / 79.9 and 60.8 / 78.9 ms |
| Main thread only: fight, mean / worst | 105.4 / 337.5 and 102.4 / 333.8 ms | 98.4 / 319.9 and 103.3 / 323.6 ms |
| With the draws (the software graphics card): deploy, mean / worst | 311.6 / 398.6 ms | 318.9 / 375.5 ms |
| With the draws: fight, mean / worst | 306.9 / 475.4 ms | 321.8 / 520.3 ms |

On the main thread the branch is level with main.

- **Style and layout** are higher at deploy (about 62–73 against 30 ms a second), but the busy time and the frames are not.
- **Two causes were found and fixed on the way:**
  - The water's shimmer animated its background's place, which the page restyled and repainted every frame; it now animates its opacity only.
  - The painting's size was written every frame; it is now set once, and only its matrix moves it.
- **With the draws**, the branch is 2–6% slower. That is the compositing of one large painting and its life on this machine's software graphics card, a cost a phone's graphics card carries easily; the gap is within the run-to-run spread seen before.
- **What was tried and dropped:** the stand-in's first version had a blur and drop-shadows on its full-screen mote layers (a fifth more a frame), and the paintings' first version had a blurred copy behind a feathered rim. Both are gone.

## VISTA-FALLS: the falls over the painted cliffs

An army road's river pours off the board where it runs out over an open edge (`scenario.ts` lays `board.falls`; `boardView.ts` and `boardLife.ts` draw them from `fallFrames` in `roadArt.ts`). Water or lava, by the army's theme: the infernal army's rivers and falls are lava. Against the painted cliffs the old strip, 150 px long, stopped in mid-air a third of the way down the rock.

The changes:

- **Length:** the strip is now `FALL_H` 300 px, as long as the stand-in cliff's drop, so it pours on past the column's foot and down the cliff.
- **Fade:** solid at the lip, thinning as it falls, gone at its foot into the depth. Its streaks thin with it.
- **Spray** where it thins: soft puffs of mist that swell and drift off as they rise for water, and a glow with sparks lifting off it for lava. Each puff runs on its own loop of the strip's eight frames.
- **Room:** the strip is `FALL_PAD` (20 px) wider on each side for the spray, and both callers lay it that much further left.

Looks only: the sim's falls are untouched. Shots: `docs/samples/vista-falls/water.jpg` (the highlands, orcs) and `lava.jpg` (the volcano, the infernal army), each mid-fight and pinched out at 393x852, 360x780 and 412x915. Made with `node tools/battle-vista/shots.mjs --lands volcano --army infernal --only fight,out`.
