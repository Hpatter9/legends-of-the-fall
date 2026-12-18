# ENDING-ROAD-FILMS: the ending and the Long Road, as films

Two films in EIDOLON-FILM's style ([eidolon-film.md](eidolon-film.md)), the owner's paintings as lit cards in a Blender set, shot by
moving cameras with depth of field, with fire, smoke, mist, dust and light, graded, captioned in the game's fonts and scored with the
game's own music and cues:
- **the-ending** (36 s), for the moment the last of the nine armies is beaten;
- **the-long-road** (16 s), for the player's first walk of the Long Road.

Nothing is wired into the game yet. EIDOLON-FILM-WIRE is building the film player (`src/eidolonFilm.ts`: a full-screen video with Skip,
then the card, the file from `src/films/`, cached offline); the hooks each of these films would hang on are below.

Upright 720 x 1280, 24 frames a second, MP4 only (H.264 and AAC, `faststart`), in `src/films/` where the game's films go, with a contact
sheet of six stills each in `docs/samples/ending-road-films/` (`<film>-sheet.jpg`).

| Film | Length | MP4 | Frames | Render | Contact sheet |
| --- | --- | --- | --- | --- | --- |
| [the-ending](../../src/films/the-ending.mp4) (the Iron Stag's) | 36 s | 5.58 MB | 864 | about 90 min (6 s a frame); finish 6.5 min | [sheet](../samples/ending-road-films/the-ending-sheet.jpg) |
| `src/films/ending/the-ending-<ruler>.mp4`, the nine other rulers' | 36 s | about 3.5 MB each | 144 each (the king's shot) | about 15 min each | |
| [the-long-road](../../src/films/the-long-road.mp4) | 16 s | 2.22 MB | 384 | about 45 min (7 s a frame); finish 2.5 min | [sheet](../samples/ending-road-films/the-long-road-sheet.jpg) |

## The ending (`the-ending`, 36 s)

Triumphant and earned: night to dawn, the war's leavings to the keep standing. Under it, the game's main theme twice
(`tools/epic-music/theme.mjs`): the `triumph` bed through the first four shots, handing over to the `victory` fanfare (the theme's hook on
trumpets and horns) as the last shot begins; wind and the camp fires' crackle, banners' cloth, a great horn and the crowd's cheer under
the walls, four bells for the king.

1. **The siege lifted** (6.5 s): before dawn on the field below the keep. The besiegers' camp fires burn down across the field among broken
   stakes, smoke rolling up; the keep on its hill (the key art) turns from night blue to gold as the sun comes up; the camera pushes in and
   rises. *The siege is lifted.*
2. **The banners laid down** (7 s): the keep's courtyard at sunrise, the nine armies' war banners where they were thrown down on the
   flagstones, side by side, each on its fallen pole with its cross-bar, the low sun raking their folds. The camera glides over them from the
   Orc Warband's to the Golem Forge's, one emblem after another. *Nine armies. Nine banners, thrown down.*
3. **The heroes on the walls** (7.5 s): the keep's wall from below, the heroes standing in the crenels along the wall-walk, the dawn on
   them and the land beyond, the king's banners stirring down the stones; the camera trucks along the wall's foot, looking up. The wall is
   built in its parts: the curtain, a string course and a row of corbels carrying the parapet out over the face (their shadows thrown down
   the stones by the low sun), the breastwork, merlons each with a coping stone and an arrow slit, a sill stone in each crenel, every edge
   worn round, the stone streaked by rain. *They answered
   the ravens, and they held.*
4. **The king** (6 s): the top of the keep's tower, the player's ruler at its edge against the sunrise, a hand raised over the field, the
   royal flag streaming behind; the camera cranes up the tower's stones to him or her. *"Ring every bell in the keep."*, in the ruler's
   name.
5. **Dawn over the keep** (9 s): full dawn on the Last Keep, gold on its towers, mist burning off the valley, the sun's shafts through it;
   the camera draws back from the road to the whole keep. **THE LAST KEEP STANDS**, *Legends of the Last Keep*.

### Each ruler's cut

The film shows the player's own ruler: ten cuts, `the-ending-<ruler>.mp4` by the ruler's id (`src/rulerRules.ts` `RULERS`: `iron_stag`,
`sun_viper`, `frost_witch`, `ash_empress`, `rose_duchess`, `moon_oracle`, `storm_corsair`, `gilded_necromancer`, `ember_sovereign`,
`starlit_empress`), each that ruler's standing painting (`src/art/cine/ruler-<id>.webp`, all in the same pose, a hand raised) on the tower
and the line in that ruler's name. `the-ending.mp4` is the Iron Stag's. The king's shot is frames 504 to 647; `rulers.sh` links the
ending's frames and graded frames into each cut and renders and grades only those again (about 15 minutes of render and 1.5 of finish a
ruler). A king's shot spliced in at play time was not done: the cuts dip through black and the music runs across them, so a splice would
show. The cuts are whole files; the nine others are encoded smaller (CRF 28, a ceiling of 850 kbit/s: about 3.5 MB), since only the
king's shot differs and they are fetched, not cached.

## The Long Road (`the-long-road`, 16 s)

A journey and the unknown. Under it the `deploy` march, falling away to wind and a low hum as the road goes on into the dark; steps, and a
rune's chime as each waystone catches.

1. **Setting out** (5 s): evening, the warband (five heroes) walking down the road from the keep towards the camera, the keep on its hill
   behind them; the first waystone beside the road lights as they pass; the camera walks backwards ahead of them. *Past the last army, the
   road goes on.*
2. **Every army's land** (6.5 s): the camera flies low along the winding road as the nine armies' lands go by beyond it in the war table's
   order (the war camp, the graveyard, the plains, the forest, the temple, the highlands, the volcano, the shrine, the forge), one
   dissolving into the next behind a low mist, while the waystones ahead light one after another, racing away into the distance. *Every
   tenth stage, a waystone.*
3. **The unknown** (4.5 s): the camera stops and rises; the road winds away into dusk and fog, the waystones lit along it one after another
   until the last are only sparks, flickering, in the dark. **THE LONG ROAD**, *No one has seen its end*.

## Where they play (for EIDOLON-FILM-WIRE)

### The ending: the last army's first clear

There is no ending moment in the game today: beating the Golem Forge (the ninth army, `ARMIES[8]`) is an ordinary army clear. The game
knows all nine are beaten when `clearedCount(meta) === ARMIES.length` (`src/sim/armies.ts`: `clearedCount`, `armyCleared` = a Normal clear,
`recordOf(m, id).clears > 0`). Only a Normal clear counts, and each army's Normal first clear happens once, so this turns true exactly
once, on the Normal first clear that makes nine (the Golem Forge's, as the armies open in order; an old save opened out of order
(`Meta.opened`) gets it on whichever is its ninth).

- **Hook:** `src/main.ts`, where a won wave is settled (about line 6009, beside
  `if (army && this.pay?.firstClear) void this.queueScene({ kind: 'armyClear', army: army.id });`). `settleWave` has already counted the
  clear, so add, before the `armyClear` scene:
  ```ts
  if (army && this.pay?.firstClear && tierOfRun(run) === 0 && clearedCount(this.meta) === ARMIES.length) playEnding();
  ```
  (`clearedCount` from `./sim/armies`; `playEnding` plays the save's ruler's cut, falling back to the Iron Stag's (below), through
  `playFilm`, once: a flag such as
  `Meta.films: ['the-ending']` set as it starts, so a reload mid-film does not play it twice.)
- **What follows:** the Golem Forge's `armyClear` scene if the Cinematics switch is on (it is off by default since CINE-OFF), the hero
  the first clear brought in (`this.earned`), then the wave's result card with "First clear!" (`showResult`). The film is the most fitting
  first; the result card is what the player is used to seeing after it.
- **Which file, and offline (the director's plan):** only the Iron Stag's ending, `src/films/the-ending.mp4`, is cached offline and
  bundled in the Play build (`build.mjs` already copies and lists every `.mp4` at the top of `src/films/`, and only those). The player's own
  ruler's cut, `src/films/ending/the-ending-<ruler>.mp4`, is fetched when it is due, and the Iron Stag's plays in its place if that fetch
  fails or the device is offline. The nine stay out of the service worker's `FILES` and out of the store build: the wiring pass copies
  `src/films/ending/` to `out/web/films/ending/` for the web build alone, unlisted.
- **A save that has already beaten all nine** when the film ships: owe it once on load as a QUIET-NOTICE (`this.notices.owe`, as the
  road's opening is), a card "The Last Keep stands" with Watch.
- **Replay:** the codex's Scenes list, beside the War's end.
- `Film` in `src/eidolonFilmRules.ts` is a chain's (chain, part, url); these two want a plain `{ name, url }` or `chain` made optional.
  `build.mjs` already copies whatever `.mp4` is in `src/films/` and lists it for offline play (`__FILMS__`).

### The Long Road: its first walk

- **Hook:** `src/main.ts`, `setOutOnRoad(s)` (about line 4363), when the player sets out (`s.id !== 'continue'`) and has never walked
  the road (`roadOf(this.meta).best === 0`): play the film, then go on to `this.party.open('start', ...)` as now. A save's `best` is set
  only when a stage is reached (`noteRoadStage`), so a player who sets out and quits at the party pick would see it again; a flag in the
  road's save (`RoadMeta.filmed`, read by `readRoad` in `src/sim/roadSave.ts`) set as it starts makes it once.
- **What follows:** the War Council's party pick for the road (`this.party.open('start')`), then the road's first fight.
- An alternative moment is the road's opening notice (`showRoadOpen`, `src/roadView.ts`, owed once by `roadNoticeDue` at 15 army stars),
  but that is the road being offered, not walked; the brief asked for the first walk.
- **Replay:** the road page (`openRoadPage`), a small "Watch" by its signpost, or the codex's Scenes list.

## How they are made

All in `tools/ending-road-films/` (`sh tools/ending-road-films/make.sh` makes both from nothing; `RESUME=1` carries on a render cut short;
`RENDER=0` only finishes; then `sh tools/ending-road-films/rulers.sh` makes the rulers' cuts). EIDOLON-FILM's kit is used as it is and not edited: `stage.py` (the scene, cards, fire, smoke, embers, lights,
camera), `props.py` (wood, worn metal, the lathe) and `sheet.py`.

- **`films.py`**, the eight shots (five and three), each building its own scene and moving everything by its time: any frame renders alone
  and the same every time.
- **`kit.py`**, what these films add to the stage:
  - masonry in courses (`masonry_mat`: blocks each their own shade, weathered in broad stains, the mortar sunk) for the wall and the tower;
  - flagstones (`flag_mat`) for the courtyard;
  - a dirt road winding through grass (`road_mat`, by the world's own x and y so it follows `road_x`), with cart ruts;
  - **cloth** (`Cloth`): a grid whose shape is a function of (u, v, t), set each frame: a banner thrown down (`lying`), a flag streaming
    (`flying`), a banner hung down a wall (`hanging`);
  - a **waystone** (`waystone`, `waystone_mat`): an eight-sided standing stone, tapering, its corners pushed in or out by fixed amounts,
    a broken point, lichen, and runes cut round its middle that light (the object's own `lit`, read by the shader, so forty stones share
    one material and each lights on its own), with its lamp;
  - a card's tint and glow changed through a shot (`set_tint`: the keep from night blue to gold), and the world's fog and colour moved
    with the dawn (`world_fog`, `world_colour`).
- **`art.py`**, the paintings made ready: the heroes' full-length paintings (`src/art/crown-terrace/hero-*.webp`) and the king's
  (`src/art/cine/ruler-iron_stag.webp`) trimmed; the dawn sky cut from the plains vista; the **nine war banners painted here** from the
  game's own art: each army's emblem cut from the shield on its war-table piece (`emblems.py`, from `src/art/war-table/army-*.webp`) on a
  woven cloth of its colour with a gold hem, a swallow tail, soot; the king's flag and banners with the knightly crest
  (`src/art/king/crest-knightly.webp`). A painting delivered later under its name in `src/art/ending-road-films/` is used in its place.
- **`script.py`**, each film's words and sound, by time.
- **`post.py`**, the finish: a copy of EIDOLON-FILM's (it runs as it is imported, so it cannot be wrapped) with the same grade, dips at
  the cuts, fades and captions, and two changes: the music is a list of beds with their own start, level and fades (the ending's triumph
  bed handing over to the fanfare), and the only encoding is MP4.

### What should go back into the kit

- `Cloth` and its three shapes, `masonry_mat`, `flag_mat`, `set_tint`, `world_fog` (`kit.py`): general, and the other Eidolon sets have
  banners, walls and dawns too.
- The music as a list of beds, and MP4 only, in `post.py` (with `post.py` made importable: its work in a `main()` called under
  `if __name__ == '__main__'`).
- **A trap for the kit's notes:** in EEVEE (Blender 5), a world fog (the world's volume) left the stone lit by a low sun black when the
  camera was below the stone's top, whatever `use_volumetric_shadows` was set to (the shadow of a whole valley of fog). The wall and tower
  shots have no world fog; the others keep a thin one. `films.py`'s `reset` also turns the volume shadows off.
- The CHUNK and RESUME loop in `make.sh` is the kit's.

## Stand-ins, and the paintings asked for

[ending-road-films-art-prompts.md](ending-road-films-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for:
- **The Last Keep at dawn**, in three depth layers: today the dusk key art, tinted from night blue to gold.
- **The dawn sky from the walls:** today the top of the plains vista.
- **The highlands**, the Ogre Clans' land: today the ruins stand in (the highlands have no land painting of the film kind).
- **The road beyond** into the dark: today the plains land, darkened in fog.

## Limits

- **The road's first shot:** as the camera draws back, the thin haze over the keep shows a faint mottle (the fog's volume at four samples
  a pixel). The heroes read clearly through it; more volume samples (`VSAMPLES=64`) would smooth it at about twice the render time.

- **The heroes are fixed:** nine heroes (the knight, archer, paladin, wizard, ranger, cleric, lancer, banneret and samurai) on the walls,
  five in the warband. The player's own heroes would need those shots drawn live or rendered per party. The ruler is the player's own
  (above).
- **Captions burned in**, as EIDOLON-FILM's: not translatable.
- **Render:** EEVEE on the CPU through lavapipe at 4 samples, about 6 s a frame at 720 x 1280, in chunks of 60 frames a process.

## Checks

The films were looked at frame by frame from small renders while they were made (several shots redone: the courtyard reframed from a low
track to a glide over the banners so the emblems read; the wall and tower rid of the fog that blacked them; the stone blocks made smaller;
the road shader moved to the world's coordinates), then from their contact sheets. No game code changed, so no typecheck, build or test
was run for this.
