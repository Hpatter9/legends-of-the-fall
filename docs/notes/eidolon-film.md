# EIDOLON-FILM: Askel's chain as short films (a prototype)

The owner on the Eidolon quest cinematics: they "are terrible like the rest have been ... Try and redo one set, and show me clips. I want
it to look so much better." These are the clips: Askel's chain (the Cinderhound, `eid-askel-*`) redone as three short films shot in
Blender. Nothing is wired into the game yet. The current films are being switched off on their own branch (`claude/eidolon-cine-off`),
which this does not touch.

## What they replace

The chain's films today are the game's in-engine stage (`sceneView.ts` / `paintedView.ts`, scripted in `src/sim/eidolonChainData.ts`,
`chainBattleData.ts`, `eidolonBinding.ts`; [cine-eidolon.md](cine-eidolon.md)):
- the prologue, "The Hearth Below", is pixel sprites on one backdrop of the sanctum, with about 45 s of dialogue boxes;
- the part battle, "The Kennel Fires", is a pixel Ash-Mane filling the frame over a dialogue box;
- the binding is a timed sequence of beats and lines.

`docs/samples/cine-eidolon-askel-1.png` and `-2.png` are their frames.

## The films

Upright 720 x 1280, 24 frames a second, in `docs/samples/eidolon-film/`, each as WebM (VP9 and Opus) and MP4 (H.264 and AAC), with a
contact sheet of six stills each (`<film>-sheet.jpg`).

FILMTABLE

Askel's chain has no trial (its middle beat is the part battle, The Kennel Fires), so the "trial" film is that meeting.

### The prologue, "The Hearth Below" (`askel-prologue`, 16 s)

1. **The sanctum** (5 s): the camera glides in down the aisle at night, between dark stone pillars, past two braziers. Their fire
   flickers on the pillars through a low haze, with embers drifting past the lens. The Rookery hall painting stands deep at the end of
   the aisle. Title: *The Hearth Below* (Askel's chain).
2. **The Summoner** (5 s): the camera arcs slowly round her at the altar steps: the braziers' fire on her front, the altar's green
   light behind her. The floor's cracks begin to glow under her. *Under the Rookery floor, something breathes.*
3. **The rise** (6 s): low on the floor, the cracks split open with fire, and flame bursts up. Askel rises out of it, lit from below,
   embers pouring past the lens, the camera shaken and pushing in. **ASKEL**, *The Cinderhound*.

### The Kennel Fires (`askel-trial`, 14 s)

1. **The kennels** (5 s): dusk over the autumn hills, the first kings' kennels still burning: black timbers standing in fires along the
   ridge, smoke rolling up into a red sky, embers glowing in the charred ground. The camera trucks along the ridge. Title: *The Kennel
   Fires*.
2. **The Ash-Mane** (5 s): out of the smoke the Ash-Mane walks into the firelight, the fires behind him rimming him red, and stops. The
   camera is low, pushing in. *"The fire's kennel is mine."*
3. **The collar** (4 s): where he fell, an iron collar lies in the embers, its brass buckle glowing, small flames licking round it, and the
   camera eases in close. *An iron collar, warm as a hearth-stone.*

### The binding (`askel-binding`, 16 s)

1. **The pieces** (5 s): the altar in the dark sanctum, and on it the three pieces: the ember of his heart (pulsing), the collar and the
   kennel bell, with candle-flames at its corners. The camera circles in. *The heart. The collar. The bell.*
2. **The circle** (4.5 s): the bell rung once; a ring of fire races round the altar on the floor from the front and meets behind it, and
   the light flares. The camera pulls back and up to show the whole circle. *The Summoner rings the kennel bell, once.*
3. **The hound** (6.5 s): behind the altar a pillar of fire, and Askel rising in it, towering, the camera tilting up from the altar to him.
   **ASKEL**, *The Cinderhound*; then **Bound**, *The Cinderhound has come home*.

## How they are made

All in `tools/eidolon-film/` (`sh tools/eidolon-film/make.sh` makes all three from nothing):

- **`stage.py`**, the stage: a Blender scene built in Python.
  - The owner's paintings are cards at their depths in a real 3D space, lit by the scene's own lights and glowing a little of their own,
    so they read in the dark and the firelight still plays over them.
  - Made in Blender:
    - stone pillars, floors and the altar (noise-grained, bumped stone);
    - iron and bronze;
    - floors whose cracks fill with fire (a Voronoi's edges, spreading from the middle);
    - fog and smoke as volumes;
    - fire as shader flames on crossed cards (noise flowing up through a teardrop of heat, white-gold to deep red; crisp at any size,
      where a volume in EEVEE is a soft blob);
    - embers as small glowing bodies on fixed paths;
    - flickering firelight;
    - a moving camera with depth of field.
  - Everything moves by functions of the shot's time: no keyframes and no simulation cache. Any frame renders alone and the same every
    time (`FRAMES=`).
- **`film.py`**, the nine shots (three a film).
- **`prep.py`**, the paintings made ready: the Summoner cut out of her sheet, figures trimmed to themselves. A painting delivered later
  under a stand-in's name in `src/art/eidolon-film/` is used in its place.
- **`script.py`**, each film's few words and its sound, by time.
- **`post.py`**, the finish:
  - a grade: a glow round everything bright, a filmic shoulder, a vignette, a fine grain fixed per frame;
  - a three-frame dip through black at each cut;
  - a fade in and out;
  - the captions in the game's own faces (Cinzel Decorative for titles and names, IM Fell English italic for lines, Alegreya Sans for
    small type), drifting up as they show;
  - the sound: the game's own music (`solemn`, `villain`, `spire`) faded in and out, with its fire, wind, rumble, howl and bell cues laid
    at their moments;
  - the two encodings: VP9 two-pass with a rate ceiling, and H.264 with `faststart`.
- **`sheet.py`**, the contact sheets.

Rendered with EEVEE on this machine's CPU through the software Vulkan driver (lavapipe), at 4 samples a pixel (the grain hides the rest).
`pip install bpy numpy pillow fonttools brotli`, ffmpeg, and `libegl1`. No paid service.

RENDERTIMES

## Stand-ins, and the paintings asked for

[eidolon-film-art-prompts.md](eidolon-film-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for the paintings that
would lift the films further:
- **The Sanctum and the burning kennels**, each in three depth layers (back, middle, front, the nearer ones see-through), so the camera's
  moves give real parallax. Today each is one flat painting with 3D pillars, fires and fog in front of it.
- **The Summoner, painted:** today she is the pixel-art sheet, cut out.
- **Askel's three pieces:** today they are simple 3D shapes.
- **Askel rising:** today it is his leaping figure.
- **Ravi**, seen from behind, facing the Ash-Mane: no hero is shown yet.

## Wiring them in (not done; for the owner's yes)

- **Playing:** a `<video>` element over the page (`playsinline`, muted until the first tap for autoplay, then with sound), full screen
  upright, `object-fit: cover`. It is laid in `#revealHost`'s way (its own holder, `body.filmUp`) so the board underneath can stop drawing
  while it plays. A **Skip** button top right (the standard ornate small button), and a tap anywhere shows it. The film's end, or Skip,
  hands back to what `queueScene` would have done next (the binding's reward card, the part battle's fight).
- **Which file:** `<source>` WebM (VP9) first, then MP4 (H.264): Chrome, Android and Firefox take the WebM; Safari on an older iPhone the
  MP4. If both encodings ship for offline play, it doubles the cost below, so the store builds should carry one: WebM for Play (Android),
  MP4 for the App Store.
- **Offline:** each film's file goes in the service worker's `FILES` (`build.mjs`), as the music does (`src/audio` is copied and listed),
  from a new `src/films/` folder copied to `out/web/films/`.
- **The cost for all six chains:** BUNDLECOST
- **Words:** the captions are burned into the picture. That keeps them crisp and styled, but not translatable. If the game is ever
  translated, the captions move to the page over the video (the same `script.py` timings).
- **Reduced motion:** the films are cinematics with a moving camera. With reduced motion on, the game should offer them behind a tap ("Watch")
  rather than play them on their own, and keep the plain card with the lines.
