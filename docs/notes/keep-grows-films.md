# KEEP-GROWS-FILMS: the keep grows, in five films

The director's brief (`docs/briefs/keep-grows-films.md` on `claude/cine-briefs`): five short films of 6 to 10 s, one for each step up in
the keep's look on the Castle map (KEEP-MAP 3: six stages, `keepLookOf`; [keep-map-3.md](keep-map-3.md)), in the house style of the
EIDOLON-FILM prototype ([eidolon-film.md](eidolon-film.md)): a sweeping camera round the 3D keep as it rises from one stage to the next
(scaffolds, stone rising, banners unfurling, the lights coming on), then settling to the map's own view so the film hands over to the map.
Each stage up should feel bigger than the last. Nothing is wired into the game here: the films, their hooks and the hand-over are below
for the wiring builder (EIDOLON-FILM-WIRE's player).

## The films

Upright 720 x 1280, 24 frames a second, MP4 (H.264 and AAC, `faststart`), in `docs/samples/keep-grows-films/`, each with a contact sheet
of six stills (`<film>-sheet.jpg`).

| Film | The keep | Length | MP4 | Rendered | Finished | Contact sheet |
| --- | --- | --- | --- | --- | --- | --- |
| [keep-grows-1](../samples/keep-grows-films/keep-grows-1.mp4) | I to II, *The Turreted Keep* | 6.5 s | 1.43 MB | 15 min | 1.2 min | [sheet](../samples/keep-grows-films/keep-grows-1-sheet.jpg) |
| [keep-grows-2](../samples/keep-grows-films/keep-grows-2.mp4) | II to III, *The Donjon* | 7 s | 1.48 MB | 18 min | 1.6 min | [sheet](../samples/keep-grows-films/keep-grows-2-sheet.jpg) |
| [keep-grows-3](../samples/keep-grows-films/keep-grows-3.mp4) | III to IV, *The Chapel Wing* | 8 s | 1.73 MB | 25 min | 2 min | [sheet](../samples/keep-grows-films/keep-grows-3-sheet.jpg) |
| [keep-grows-4](../samples/keep-grows-films/keep-grows-4.mp4) | IV to V, *The Spired Keep* | 9 s | 1.95 MB | 30 min | 2.1 min | [sheet](../samples/keep-grows-films/keep-grows-4-sheet.jpg) |
| [keep-grows-5](../samples/keep-grows-films/keep-grows-5.mp4) | V to VI, *The Citadel* | 10 s | 2.14 MB | 33.5 min | 2.4 min | [sheet](../samples/keep-grows-films/keep-grows-5-sheet.jpg) |

The five together are 8.7 MB and 40.5 s.

Each is three shots, longer and grander with each stage (`SPEC` in `film.py`: the length, the cuts, the dust, the ravens, the gold, how far
the camera sweeps and climbs):

1. **The keep as it stands** (about a quarter of the film): the camera sweeps round the keep from the south-west in a low gold sun,
   the far land (its fields, woods and river) fading into haze under a sunset over far mountains behind it. The builders' scaffold climbs its sides, dust stirring at its foot. Title:
   *The Keep Grows*, with *The keep, I to II* (the stage it rises from and to) over it.
2. **The rise** (about a third): the camera climbs and circles from the south-east as the new keep's stone rises out of the ground round
   the old one, past it and up: its walls grown from their feet with a ragged edge, each part only once what it stands on is up (a roof
   waits for its walls, a spire for its tower: `_schedule`), the old keep's parts going as the new stone covers them,
   the scaffold climbing with the edge, dust boiling at the foot and pouring off the rising stone, the stone's blows and a rumble under it.
3. **The crown** (the rest): the scaffold drops away into its dust, the heraldic banners unfurl from their rods, red pennants fly from
   every flagpole, every window of the keep lights, a glint runs up the highest finial (a chime; from the third film a horn, from the
   fourth a cheer, the fifth with a drum and a second chime and gold motes falling from its gilt spire), and the stage's name shows: *The
   Turreted Keep*, *The Donjon*, *The Chapel Wing*, *The Spired Keep*, *The Citadel*. Then the camera backs away and up into the map's own
   view: a dolly zoom (the lens lengthening as the camera backs off along the map's line of sight, so the keep keeps its size while the
   perspective flattens) that ends orthographic, at the map's 55 degrees, with the sun and the air eased to the map's and the windows back
   to their daylight glow, and the film's grade eased into the map's own painterly finish. The last frame is the map's picture of the keep.

From the third film, ravens circle the keep's towers (the Rookery's ravens, the kit's own `raven`).

## The hook: when each plays

- **The moment:** a build finishing that lifts the keep's stage. A build is raised by `settleWorks` (`src/sim/castle.ts`) from the home
  screen's builders' clock (`Home.tickWorks`, `src/home.ts`, once a second while something is going up) or as the home screen is drawn
  (`Home.refresh`: a build that finished while the game was away); both then call `hooks.onBuilt(site)`, which is `onBuilt` in
  `src/main.ts` (about line 828).
- **The test:** the castle's rank rises by one a build, so in `onBuilt`:
  `const top = castleTopRank(), rank = castleRank(this.meta); const was = keepLookOf(rank - 1, top), now = keepLookOf(rank, top);`
  (all from `src/sim/keepMap.ts`). If `now > was`, play `keep-grows-${now}` (`now` is 1 to 5). Should a save ever jump more than one
  stage at once, play only the last. Keep the highest stage shown in the save (a key such as `legends.keepFilms`) so a film plays once ever,
  and an old save already past a stage never sees it.
- **Where it plays:** through the notices, as the built card does (`this.notices.owe(...)` in the same `onBuilt`), so never mid-run and
  only on the main menus: the film first, then the building's own card that is owed there already (`oweBuilt`, or `oweGate` for a
  building's first level).
- **What follows:** the built card, over the **Castle tab's map** (`KeepMapView`, `src/keepMapView.ts`). For the seamless hand-over the
  map should be showing the keep as the film's last frame does: the map's camera at world (512, 770) (`C` is [512, 800]; the film's last
  frame is centred 30 world px above the keep's foot), at the zoom that fits 360 world px across the screen (`s = vw / 360`, about 1.09 on
  a 393 px wide phone, inside the map's zoom limits; `clampCam` keeps it). The film's frame is 9:16 and a phone is taller, so the map
  shows a little more above and below the keep than the film did; the keep itself is the same size and place. The map can then glide on
  (to the building that rose, `glideTo`, as the build's start does) once the card closes.
- **By day:** the film ends in the map's daylight. At dusk and night (from 18:00 by the device's clock, KEEP-MAP 2) the map draws its dusk
  pieces and the last frame will not match; a dusk ending would be a second render of each film's last shot with the kit's `--dusk` set.

## How they are made

All in `tools/keep-grows-films/` (`sh tools/keep-grows-films/make.sh [1 2 3 4 5]` renders and finishes them from nothing; `PY=` names a
Python with `bpy`):

- **`kit.py`**: the Castle map's own Blender kit (`tools/keep-map/blender/build.py`, untouched) run up to its list of jobs, so its parts,
  materials and the keep's six stages (`keep_stage`) are there to call and nothing is rendered; `freeze` joins everything that never moves
  into one mesh (EEVEE syncs every object every frame: the castle's ten thousand parts cost 30 s a frame before it, 5 s after).
- **`castle.py`**: each film's castle, laid as the map lays it: the countryside, the town clipped to the wall as it stands, each side's
  wall at its ring (the game's `wallRings`) with its spurs, towers and gatehouse, the buildings on their plots at their levels, the Hall of
  Heroes and the Rookery, the outskirts in a belt outside the wall; and the keep at the stage the film rises from and the stage it rises to.
  Beyond the castle's own land the map's rendered ground (`src/art/keep-map/ground.webp`) is laid back on the ground it was rendered
  from and mirrored out to the horizon (`far_land`), so the far land has fields, woods and a river under the haze (a plain meadow there
  read as a lake; laying the 3D countryside again round it cost a quarter of an hour a chunk to put together).
  A film's castle is a likely castle at that stage (`SETS`: two buildings for the first film, all ten plots for the last), not the
  player's own; the film ends close on the keep, where the two agree.
- **`look.py`**: the film set over the map's scene: EEVEE in place of Cycles, the map's own colour transform (so the last frame's colours
  are the map's), a haze put into every material by its distance from the camera (a world volume renders black through the software
  driver), the owner's painted horizon on a ring round the set (`horizon`: see the art below), the sun eased from a low gold sun to the
  map's, and the dolly zoom into the map's view (`map_view`).
- **`film.py`**: the three shots and everything that moves: the rise (each new part grown from its foot as the rising edge passes it),
  the scaffold (timber poles, ledgers, boards and braces round the new keep, shown up to a height, then sunk away), the dust (soft cards
  facing the camera), the banners (let down from their rods), the pennants (cloth meshes waving), the windows (the keep's glass on
  materials of its own, so its lights come on alone), the ravens and the gold motes, and the glint's place on the screen for the finish.
  As in the kit, everything is a function of the film's time: any frame renders alone and the same every time (`FRAMES=`, `STEP=`).
- **`script.py`**: each film's words and its sound by time: the game's own music (`camp`, `deploy`, `spire`, `opening`, `triumph`, a grander
  one for each stage) and its cues (wind, the builders' ladder and steps, a rumble, the stone's blows, a wall's break as the scaffold drops,
  the banners' rustle, chimes, the great horn, a cheer, a drum).
- **`post.py`**: the kit's finish (copied, `tools/eidolon-film/post.py`) with three changes: over the settle it eases the film's grade into
  the map's own finish (`tools/keep-map/blender/post.py`'s warm grade and painterly smoothing), there is no fade out at the end (the film
  hands over on its last frame), and it lays the glint. MP4 only, as the brief asks.
- The contact sheets are the kit's `sheet.py`.

Rendered with EEVEE on this machine's CPU through lavapipe, 4 samples a pixel, in chunks of 70 frames a process (`CHUNK=70 RESUME=1`, as
the kit's `make.sh`). A frame takes 5 to 6 s at 720 x 1280; each 70-frame chunk spends 40 s (the first film's
small castle) to 2 min (the full castle) putting its castle together and joining it before its first frame; the finish (grade, captions,
sound, the encoding) takes 1 to 2.5 min a film. All five: about two hours of rendering and ten minutes of finishing.

### What should go back into the kit

- `kit.freeze`: joining what never moves into one mesh is the difference between 30 s and 5 s a frame for a big set; any film shot on a
  built scene wants it.
- `look.hazed` / `haze_at`: distance haze in the materials, for any outdoor film (the world volume renders black here).
- `post.py`'s `settle` (ease the grade into a target finish over a stretch of time) and a film that does not fade out, for every film that
  hands over to a screen; and the glint, as a general sparkle at a point the render writes beside each frame.
- `make.sh` taking `PY=`, so a Python with `bpy` that is not the system's can render.

- A known flaw, for the next films (the director's note, not re-rendered): at about 3.2 s in film 3 the chapel wall's ragged edge sits at
  its foot, so for a moment it looks to be lowering rather than rising (the dust mostly hides it). A part grows from its own foot, but
  the wall's buttress piers, started a little later, end in points as they grow; the rise reads better if a part's newest course is at
  its top and nothing above it shows until it is up.

## The art

[keep-grows-films-art-prompts.md](keep-grows-films-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for one
painting: **a seamless golden-hour horizon** (sky and far land, 4096 x 1024, its ends meeting) to wrap round the set. Until then the
horizon is the top seventh of the owner's highlands vista (`src/art/vista/highlands.webp`: sunset clouds over far mountains), mirrored
four times round the ring. Everything else is the map's own castle, so the keep in the film is the keep on the map, stone for stone.

## Checks

- Each film looked at as a contact sheet and frame by frame while it was made; the shots that read poorly were redone before the full
  renders (a wall tower or the gatehouse filling the frame in the small keeps' rise, a watchtower in front of the keep, the scaffold's
  braces sticking out, the haze washing out the settle, the pennants showing before they flew, the first horizon's foreground hills
  standing over the hazed land, the far meadow reading as a lake, the captions' windows too short to read). After the director's look:
  film 3's chapel roof rose ahead of its walls (now each part waits for its supports), and in film 5's rise the Library hid half the
  keep (that shot is now seen from over the town, `over` in `SPEC`, the horizon dropped to match).
- No game code changed, so no typecheck, build or test was needed; `docs/art-needed.md`'s new row and prompt follow its "Adding a request".
