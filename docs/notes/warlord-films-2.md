# WARLORD-FILMS-2: the warlord's arrival, as films, for the Wildwood, the Labyrinth and the Ogre Clans

The owner, on EIDOLON-FILM's clips (`docs/notes/eidolon-film.md`): "These are so much better", and films in that style across the game,
each with its own feel. These are three of them: the first time a save meets each of three armies' last boss (its warlord), a short film
plays before the boss's entrance. WARLORD-FILMS-1 and 3 make the other six armies'. Nothing is wired into the game here; the wiring builder
(EIDOLON-FILM-WIRE's player) attaches them (below, "The hook").

## The films

Upright 720 x 1280, 24 frames a second, H.264 and AAC in MP4 (`-movflags +faststart`), in `docs/samples/warlord-films-2/`, with a contact
sheet of six stills each (`<film>-sheet.jpg`).

| Film | Warlord | Length | MP4 | Contact sheet | Render (CPU) |
| --- | --- | --- | --- | --- | --- |
| [wildwood-warlord](../samples/warlord-films-2/wildwood-warlord.mp4) | the Grove Spearlord (`forestBoss3`) | 14.5 s | 2.55 MB | [sheet](../samples/warlord-films-2/wildwood-warlord-sheet.jpg) | about 55 min (348 frames) |
| [labyrinth-warlord](../samples/warlord-films-2/labyrinth-warlord.mp4) | the Minotaur Champion (`minotaurChampion`) | 15 s | 2.34 MB | [sheet](../samples/warlord-films-2/labyrinth-warlord-sheet.jpg) | 53 min (360 frames) |
| [ogres-warlord](../samples/warlord-films-2/ogres-warlord.mp4) | the Horned Ogre (`hornedOgre`) | 14 s | 2.44 MB | [sheet](../samples/warlord-films-2/ogres-warlord-sheet.jpg) | 45 min (336 frames) |

The words are the game's own: the boss's name, its title (`src/render/bossTitles.ts`) and its line (`src/bossWords.ts`), with one line of
our own a film. Each film has its own music: the Wildwood `opening` (the music box and drone), the Labyrinth `villain`, the Ogre Clans
`boss` (the drums), with the game's own cues under it (`src/sfx/cues`).

### The Wildwood: "eerie and alive" (green-gold gloom)

1. **The mire** (4.5 s): low over the black water at dusk (the swamp painting far off), the camera glides under a root that arches out of
   the water, between ropes of hanging moss; fireflies blink and are mirrored in the water, spores drift up through a low green-gold mist,
   shafts of gold fall far off. *The Wildwood* (*Its warlord wakes*).
2. **The roots** (4 s): on a forest floor of moss, wet mud and leaf litter the roots wake and crawl forward up the path like feelers,
   dark wet bark knotted along their length, rootlets curling off them, their tips lifting; between the trunks two of the grove's satyrs
   stand watching in the gloom, caught at their edges; spores puff up. *The roots are listening.*
3. **The Spearlord** (6 s): roots curled across the way like a gate, the Spearlord a silhouette behind them; they draw apart, a shaft of gold
   falls on him on his mound of knotted roots, the fireflies stream to his spear's head and it flares; the camera pushes in low.
   **GROVE SPEARLORD**, *Spear of the Old Grove*; then *"The old grove has waited long for this spear."*

### The Labyrinth: "ancient and mythic" (torchlit stone)

1. **The corridor** (5 s): down a torchlit corridor of the maze, dressed stone with a carved gold meander and wet flags mirroring the
   torches; a minotaur turned to stone stands against the wall; at the junction ahead the Gorgon Queen glides across in her own green
   light and is gone. *The Labyrinth* (*Its warlord waits*).
2. **The maze** (4 s): from high above by moonlight, mist lying in the corridors, the maze's rings of wall grinding round against each other,
   dust spilling from their tops, fires burning in the round court at its heart; the camera sinks and turns, shaken. *The walls move.*
3. **The Champion** (6 s): the court in the dark; round its wall the torches catch one by one from the back round to the front, and his
   voice comes first: *"No one leaves the maze. No one."*; the light shows the Minotaur Champion on the steps; he stamps, dust leaps from
   the stones, every flame flares and the camera shakes. **MINOTAUR CHAMPION**, *Champion of the Labyrinth*.

### The Ogre Clans: "huge and crude" (snow and bonfires)

1. **The highlands** (4.5 s): night on a snowy ridge, snow driving in the wind, a haze down the valley; the clans' bonfires burn one after
   another into the distance, ogres and their shaman standing round the nearest; the camera trucks along the ridge.
   *The Ogre Clans* (*Their warlord comes*).
2. **The tremor** (4 s): low by a pool of meltwater among snowy granite, the camp's bonfire (logs, coals, smoke) mirrored in it; a step far off, then nearer and
   nearer: rings run across the water, the stones jump, snow shakes off them, sparks leap, the camera shakes. *The ground knows him first.*
3. **The mountain** (5.5 s): through the blizzard, black against a great bonfire, a hulking horned shape walks forward, the ground
   shaking at each step: *"Mountains do not step aside. Neither do I."*; at the camp's fire its light takes him, the camera low and
   tilting up. **HORNED OGRE**, *The Mountain That Walks*.

The three are kept apart from each other and from the Eidolons' films (fire in a sanctum): the Wildwood is green and gold, water and
roots, with no fire at all; the Labyrinth warm stone and torches, built geometry, a turning maze; the Ogre Clans cold blue snow and orange
bonfires, weight and shaking. Each has its own cast in the grade (`grade` in `script.py`).

## The hook (for the wiring builder)

- **Where:** `src/main.ts`, `Game.startIntro(sceneJustPlayed)`, the boss entrance at a boss wave's deploy. It already knows the run's last
  boss: `finalDef = finalBossOf(waveArmyOf(this.run)?.waves, this.run.stage)` (`src/bossEntranceRules.ts`).
- **When:** `boss.def === finalDef`, the boss is one of the three warlords (`forestBoss3` the Wildwood, `minotaurChampion` the Labyrinth,
  `hornedOgre` the Ogre Clans), not a quest battle's named boss (`named`), not under auto-replay (`this.auto`, which `startIntro` already
  returns on), and the save has not met it: `!hasMet(this.meta.entrances, ek)` with `ek = entranceKey({ def: boss.def })`, read **before**
  `withMet` marks it. Keying it by the boss (as the entrances are) rather than the army means it plays the first time the warlord is met,
  in its army or wherever else it first turns up (a Long Road stretch of that army, a daily).
- **What then:** save the meta (the entrance marked met), play the film (`playFilm` in `src/eidolonFilm.ts`, which today takes a chain's
  `Film`; it wants a film of a warlord too, e.g. `{ url: 'films/wildwood-warlord.mp4' }`), then call `this.startIntro(true)`: with
  `sceneJustPlayed` true `entranceMode` gives the **short entrance**, so what follows the film is the boss's title card on the war banner
  (`BossEntranceView`, `src/bossEntrance.ts`) with its shake and the boss track, and then the deploy with Fight!, as after CINE-1110's
  army film today. The deploy holds under the film as it does under the entrance.
- **Reduced motion:** as EIDOLON-FILM-WIRE (`filmPlan`): no film on its own; the full entrance's own reduced-motion form plays, and the
  film can be offered with "Watch" where a card has room.
- **The files:** `src/films/wildwood-warlord.mp4`, `labyrinth-warlord.mp4`, `ogres-warlord.mp4` (copy from `docs/samples/warlord-films-2/`;
  `build.mjs` lists `src/films/` for offline play).

## How they are made

All in `tools/warlord-films-2/` (`sh tools/warlord-films-2/make.sh` makes all three from nothing; `RESUME=1` carries on a render cut
short). EIDOLON-FILM's kit (`tools/eidolon-film/stage.py`) is used as it is and never edited:

- **`films.py`**, the nine shots, each building its own scene and moving everything by the shot's time (no keyframes, any frame renders
  alone, `FRAMES=`, `STEP=`, `CHUNK=`), and small wrappers on the kit (`reset`, `light`, `mist_box`, `quiet`; below).
- **`kit.py`**, what these sets add: the paintings (`art`, a delivered painting in `src/art/warlord-films/` taking a stand-in's place by
  name); living roots and hanging moss (`Root`: a bevelled curve with bark, its shape a function of time, so it writhes and crawls); bark,
  forest floor, black water with spreading rings (`water_mat`, `tick_water`), dressed stone in courses with a carved meander
  (`block_mat`), snow, granite with snow on whatever faces up, boulders (`rock`: an ico sphere broken by displacement); drifting lights
  (`Drift`: fireflies that wander and blink, spores, snow in the wind, dust, all pulled to a point on cue); a thrown burst (`Burst`: the
  stamp's dust, snow shaken off a stone); the maze's curved walls (`arc_wall`), a torch's iron sconce; and shafts of light as crisp
  see-through cards (`beam`).
- **`script.py`**, each film's words, music, cues and cast; **`post.py`**, the kit's finish copied with the cast and the MP4 alone;
  `make.sh` renders in chunks of sixty frames a process and makes the contact sheet with the kit's `sheet.py`.

Rendered with EEVEE on this machine's CPU through lavapipe at 4 samples a pixel, 720 x 1280: about 7 to 11 s a frame (the ray-traced
reflections on the water and the wet stone cost the most), a film in 45 to 55 minutes, and the finish (grade, captions, sound, the MP4)
2.5 minutes a film. The three are 7.3 MB together. Each was looked at in its frames and contact sheet and reworked where it read poorly:
the Wildwood's roots and gate were relit (they were lost in the dark), and, on the director's review, its roots shot made again:
knotted, tapering roots of dark wet bark with rootlets (`Root`'s `knots`, `wet_bark_mat`), the satyrs lit at their edges, and the floor
broken into moss, loam and wet mud (`floor_mat`) under fallen leaves (`leaf_litter`); the Ogre Clans' pool shot relit (its snow blew out) with deeper
ripples, and the finish gives a boss's name the dark band a line has (it washed out over the snow).

On the director's second review: the Wildwood's first shot lights its near root (it read as a black cut-out) and its roots shot lights
the trunks at the frame's edges and sinks the roots half into the moss; the Ogre Clans' pool has a planar reflection probe (true
reflections of the fire, the stones and the night sky, where the screen-space ones found nothing), its rocks are granite with cracks and
snow only on top, its fire a built bonfire (charred logs leant in a cone, glowing low down, on a bed of coals ringed with stones, with
smoke: `bonfire_wood`, `charred_mat`), and the first shot's painting is raised to close a dark strip above it.

A known soft spot: the Labyrinth's meander is plain bars of gold (the Labyrinth was approved as it is).

### What should go back into the kit

Found making these, and worth having in `stage.py` for every film builder:

- **A world fog swallows a sun.** With the world's volume on, a sun's light is lost crossing the whole depth of it and a moonlit floor
  goes black; with the volume's shadows off it is still lost. Moonlit sets here have no world fog and lay their mist in local boxes
  (`mist_box`), with `use_volumetric_shadows` off (`reset`).
- **A lit volume comes out in a checker on lavapipe** (a strong area or fire light scattering in fog): broad lights here have
  `volume_factor` 0 and fires 0.12 to 0.3 (`quiet`), and shafts of light are glowing cards (`beam`), not lit fog.
- **Ray-traced reflections take some things for solids:** an area light's shape (set its `specular_factor` to 0: `light`), a volume's
  box (give the volume material a see-through surface and turn off `visible_glossy`: `mist_box`) and a see-through glowing card
  (`visible_glossy` off: `beam`).
- `Root`, `Drift`, `Burst`, `arc_wall`, `rock`, `water_mat` and `beam` are general; `post.py`'s per-film `grade` and MP4-only encode too.

## Stand-ins, and the paintings asked for

[warlord-films-2-art-prompts.md](warlord-films-2-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for eight images
in six prompts: the mire in three depth layers (today the swamp's one painting), the highlands at night (they have no land painting: the
snow land stands in), a hero turned to stone (today a greyed minotaur of the maze), and each warlord in a pose made for its reveal (today
their standing portraits, which read well). Everything else on screen is modelled: the roots, moss, trunks, water, walls, maze, torches,
rocks, snow, fires and lights. No plain primitive stands as a story object.
