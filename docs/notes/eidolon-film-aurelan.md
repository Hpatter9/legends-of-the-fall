# EIDOLON-FILM, Aurelan: the Lion of Dawn's chain as three short films

The owner, after Askel's three films ([eidolon-film.md](eidolon-film.md)): "These are so much better. Write these for each of the eidolons.
Make them each feel unique and different though, with their own feel." These are Aurelan's, made at the same time as Nivra's, Voltara's
and Gorm's on their own branches. They are shot the same way as Askel's (Blender, the owner's paintings as lit cards in a 3D set, moving
cameras with depth of field, haze and particles, few words, the game's music), but they look, move and sound like Aurelan, not like a re-skin
of Askel's. Nothing is wired into the game yet.

## Aurelan's feel, against Askel's

| | Askel, the Cinderhound | Aurelan, the Lion of Dawn |
| --- | --- | --- |
| Light | fire in the dark: braziers, cracks of fire, a pillar of flame | the light itself is the effect: shafts of dawn through high windows, a sun lifting, a ring of gold and rose, a halo of turning rays |
| Palette | near-black, ember red and orange, green altar light | warm gold, cream and rose; the darks held at a warm brown, never black |
| Camera | glides in, arcs round, pushes in, shakes at the rise | rises: a crane up the aisle, a lift from a lantern to a face, a tilt up into the light, a climb up a hill, a top-down rise over the ring |
| Particles | embers rising, smoke | dust motes hanging in the beams, petals and feathers drifting down |
| Cuts | a dip through black | a bloom of warm light; the films open out of a warm dark and close into cream |
| Titles | Cinzel Decorative capitals, spaced, a rule beneath | IM Fell English in gold leaf with a glint sweeping across it, a small sun above; the name in Cinzel over a faint halo of rays |
| Music | `solemn`, `villain`, `spire`; fire, wind, howl and bell cues | `warend` (D major), `deploy` (E minor), `triumph` (C major); a synthesised choir swelling with the light; chimes, shimmer, wind |

## The films

Upright 720 x 1280, 24 frames a second, H.264 and AAC in MP4 (one format, as asked), each with a contact sheet of six stills, in
`docs/samples/eidolon-film/`:

| Film | Length | MP4 | Contact sheet |
| --- | --- | --- | --- |
| [aurelan-prologue](../samples/eidolon-film/aurelan-prologue.mp4) | 16 s | 2.68 MB | [sheet](../samples/eidolon-film/aurelan-prologue-sheet.jpg) |
| [aurelan-trial](../samples/eidolon-film/aurelan-trial.mp4) | 15 s | 2.32 MB | [sheet](../samples/eidolon-film/aurelan-trial-sheet.jpg) |
| [aurelan-binding](../samples/eidolon-film/aurelan-binding.mp4) | 16 s | 2.68 MB | [sheet](../samples/eidolon-film/aurelan-binding-sheet.jpg) |

Aurelan's chain has a trial (against the Lion himself on the Dawn Hill, `eidolonTrials.ts`), so the middle film is the trial.

### The prologue, "The Late Dawn" (16 s): Gwen Tallow's

1. **The hall** (5.5 s): the Rookery before sunrise. The camera rises from the floor of the aisle between marble pillars and tilts up
   towards the high windows. Thin, late shafts of light slant down through the haze, with dust hanging in them. Title: *The Late Dawn*
   (Aurelan's chain).
2. **Gwen** (5 s): Gwen Tallow behind the altar, her tavern lantern on it guttering low. The camera rises from the little flame to her
   face. *"The lamps go out at dusk. And the dawn comes late."*
3. **The dawn** (5.5 s): the rose window flares, shafts of gold pour down, and petals and feathers drift through them. High in the light the
   Lion appears, haloed, coming down; the camera tilts up to him as the choir swells. **Aurelan**, *the Lion of Dawn*.

### The trial, "The Dawn Hill" (15 s)

1. **The hill** (5 s): the hill above the Rookery an hour before sunrise, the painting in three depth layers. The camera climbs the slope
   through the low mist (the layers part as it moves) and tilts up to the warmth gathering on the eastern horizon. Title: *The Dawn Hill*
   (Aurelan's trial).
2. **Kwame** (5 s): the knight on the hillside, sword low, looking up the slope at what waits on the crest. The camera rises from his belt
   to his face, the dawn's gold growing on him and the grey sky behind. *"You have the pieces. Do you have the light?"*
3. **The sunrise** (5 s): the sun comes up behind the Lion on the crest, its rays wheeling, and the grey hill turns to gold (the painting
   re-lit twice and cross-faded). The camera is low below him, rising and tilting up, and the choir turns from E minor to E major.
   *"The dawn is here. Stand in my light, if you can."*

### The binding (16 s)

1. **The pieces** (5 s): on the altar in a shaft of early light, in depth: the Dawn-Thread (a coil of glowing gold wire), the Sun-Crown (a
   band of beaten gold set with rubies and an amber sunstone, its blades of gold like rays) and Gwen's lantern, lit. The camera rises to
   look down on them. *The thread, the crown, the lamp.*
2. **The ring** (4.5 s): from high above, looking straight down as the camera rises and turns. The lantern flares, and a ring of gold and
   rose runs out across the floor; the candle-lanterns round the hall catch as it passes. *Gold and rose run out across the floor.*
3. **The Lion** (6.5 s): behind the altar the light gathers into a blaze of rays, and the Lion walks out of it, coming forward and
   growing, with petals and feathers pouring past. The camera tilts up from the altar to him. **Aurelan**, *the Lion of Dawn*; then
   **Bound**, *The Lion of Dawn comes home*.

## In the game

The three are in `src/films/` under the wiring's names (EIDOLON-FILM-WIRE, `src/eidolonFilmRules.ts`):
- `aurelan-prologue.mp4`;
- `aurelan-trial.mp4`, before the chain's trial: Aurelan's middle film is the trial, so the part battle (The Sunless Shrine) has no film yet;
- `aurelan-binding.mp4`.

`build.mjs` copies them to `out/web/films/` and lists them in the service worker, so they play offline.

## How they are made

In `tools/eidolon-film/aurelan/` (`sh tools/eidolon-film/aurelan/make.sh` makes all three from nothing). The shared kit
(`tools/eidolon-film/stage.py` and `prep.py`) is imported read-only; nothing shared was changed.

- **`film.py`**: the nine shots (three a film). It has the shared `film.py`'s frame loop (`FRAMES=`, `STEP=`, `RESUME=1`, `CHUNK=`), which
  could not be imported, because the shared `film.py` runs on import.
- **`kit.py`**: Aurelan's pieces on top of the shared stage:
  - **Light shafts** (`Shaft`): a soft beam card that turns about its own axis to face the camera, never showing its edge, with a spotlight
    along it lighting the haze, the floor and what it falls on.
  - **A sun's halo** (`halo`): a disc of light and turning rays, made by a shader.
  - **The ring of dawn** (`ring_floor_mat`): a polished flagstone floor with a ring of gold and rose running out across it.
  - **Drifting particles:** painted petals and feathers (`Drift`), turning over as they fall, and dust motes (the shared embers, slowed
    and turned gold).
  - **Paintings cut into depth layers** (`layered`): each layer scaled so that from the first camera position they line up into the
    whole painting, then part as the camera moves.
  - **Made objects:** warm marble with veins, beaten gold (hammer-dimpled metal), a carved altar with gilt bands and a velvet runner,
    fluted pillars, the Sun-Crown, Gwen's tavern lantern (iron, brass, glass and a flame), and the Dawn-Thread (a curve of glowing gold).
    There is no plain primitive shape among the story's objects.
- **`aprep.py`**: the paintings made ready:
  - the hall re-lit from green to dawn gold and rose;
  - the plains turned into the Dawn Hill twice: before sunrise, and with the sun up;
  - the cut-outs of Aurelan, Gwen and Kwame;
  - the painted petal and feather cards.

  A delivered painting in `src/art/eidolon-film/aurelan/` is used in place of its stand-in by name.
- **`script.py`**: each film's words, music, cues and choir, by time.
- **`post.py`**: Aurelan's finish:
  - **The grade:** warm and lifted, with a soft diffusion, a gold halation, highlights rolling off to cream, a warm vignette and a fine
    grain.
  - **Cuts and ends:** light-bloom cuts, opening out of a warm dark and closing into cream.
  - **The captions:** gold leaf with a glint.
  - **The choir:** synthesised voices on the film's chord, six to a note, each a sum of harmonics shaped by the vowel "ah", with a slow
    vibrato and a long warm reverb, swelling with the light.
  - **The encoding:** the MP4.
- **`sheet.py`**: the contact sheets.

One finding for the shared kit: **a haze in the world** (`stage.reset(fog=...)`) turns the world's own light and its background black in
this renderer (EEVEE on lavapipe). Askel's dark films never showed it; Aurelan's would have been black round every painting. Aurelan's haze
is a volume box round the set instead (`kit.haze_box`).

## What should go back into the shared kit

- `haze_box`, and a note on `reset(fog=)`: a world haze blacks out the world's light here.
- The frame loop of `film.py` as a function (`run(films, seconds)`), so each Eidolon's `film.py` can import it rather than copy it.
- `pic_mat` / `card` with an `opacity` and a `crop`: fading a painting in, cross-fading two, and cutting one into depth layers (`layered`).
- `Shaft` and `halo`: light as an effect is likely to be wanted by other Eidolons (Voltara's lightning, Vaelkhar's shadow-light).
- A `post.py` whose grade, cut style, caption faces and encodings are settings, so each Eidolon's finish is a table rather than a copy.

## Stand-ins, and the paintings asked for

[eidolon-film-aurelan-art-prompts.md](eidolon-film-aurelan-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for six
paintings. Until they come, the films use the stand-ins below:
- **The Rookery's hall at dawn:** today the night painting, re-lit.
- **The Dawn Hill, before and after sunrise:** today the plains, re-lit.
- **Gwen holding her lantern:** today her bust with a tankard, the lantern modelled beside her.
- **Aurelan striding out of the light:** today his leaping figure, for all three of his shots.
- **Kwame on the hillside:** today his portrait.

## Looked at and redone

Each contact sheet was looked at and the shots that read poorly were redone:
- **The prologue's dawn:** the hall painting's top edge showed as the camera tilted up, and the pillars ended in mid-air. It now has a
  slightly longer lens, and the pillars rise out of the frame.
- **The trial's sunrise:** the sun rose from under the Lion's body, which read wrongly against the hill. It now gathers behind him and
  climbs to blaze behind his head.
- **The ring:** a faint pink haze, with the candle-lanterns hardly showing. It now has a darker floor, a brighter, wider band of gold and
  rose, and a pool of light opening round each lantern as the ring reaches it. The lanterns' ten point lights were taken out, which also
  made the shot several times quicker to render.
- **Every spoken line** got a deeper warm glow behind it after the sunrise's line was lost against the gold.

After the director's review:
- **The trial's speaker:** "You have the pieces. Do you have the light?" was credited to Aurelan over Kwame's portrait, so Kwame read as
  the Lion. Kwame's shot now carries his own answer from the trial, *"We have been standing in the dark a long time. Show us the
  dawn."*, credited to him, and the Lion speaks only once he is on the screen. That was a change of captions only (`script.py`).
- **The Sun-Crown** read as a toy. It is now engraved gold (scrolls cut into it, darker in the cuts, `engraved_gold_mat`) on a band with
  beaded rims. Its blades are in two layers, each bevelled with a ridge and a gold bead at its tip. It has cut rubies in gold bezels and an
  oval amber sunstone with a clear-coat sheen.
- **The lanterns from above** read as black dice. Their roofs are now brass, with a cap of lit glass and slots of light that catch as the
  ring reaches them. The ring shot's camera is tilted a little off straight down, so their glass and flames show.
- **The altar** read as a plain slab. Its top now carries a gilt border inlaid twice round its edge, gilt rosettes at the corners and a
  sun of gold inlaid in the middle.

Only the binding's first two shots were rendered again (40 min); the Lion's shot is as it was. The prologue was rendered before these
changes, so rendering Gwen's shot again would show the new lantern.

Earlier, from test frames:
- the world haze that blacked the scenes out (see above);
- painting edges showing as the camera rose;
- the hall's greens left half-turned to olive;
- the moon on the Dawn Hill;
- the altar cloth reading as a block;
- the crown's rays (cones, now blades of gold);
- the pieces laid side by side, out of an upright frame (now in depth);
- the floor ring drawn as two stripes (its distance measured in the wrong two axes of the turned floor).

## The cost

- **Files:** the three MP4s are 7.7 MB together (2.68, 2.32 and 2.68 MB), each under 3 MB.
- **Rendering** with EEVEE on this machine's CPU (lavapipe), 720 x 1280, 4 samples:
  - about 5 to 8 s a frame, so a film is half an hour to three quarters;
  - the prologue's 384 frames took 43 min and the trial's 360 took 29 min;
  - the binding took about an hour: its ring shot ran at some 40 s a frame before its lanterns' lights were taken out;
  - the three redone shots took about 50 min.
- **The finish** (grade, captions, choir, encoding) takes about 4 min a film.
