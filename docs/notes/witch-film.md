# WITCH-FILM: the Frost Witch's quest ending as two films

The owner: "remake the frost witch cinematic like we did all the other videos". Her last quest battle, "The Annotated Winter"
(`kbWitchWinter` in `src/sim/questBattleData/kings.ts`), told its story before and after the fight as painted motion comics: still
paintings, a glide and dialogue boxes. They are now two films shot in Blender on the game's paintings, as the Eidolon films, the warlords'
entrances and the intro are.

| Film | Plays | Shots | Length |
| --- | --- | --- | --- |
| `witch-winter` | in place of the story before the fight (`quest:kbWitchWinter`), the deploy waiting under it | the heart of the Wildwood under a thin frost, her handwriting writing itself across the trunks; the Witch with her glowing book, lines of her notes rising out of it into the trees; the wood taking offence (a gust tearing the notes off the bark, leaves) and the Last Reader rising out of the mist, lit green as he stands, with a hit | 18 s |
| `witch-joins` | in place of the story after the first win (`questAfter:kbWitchWinter`) | the Reader's book closed on the snow at dawn, frost writing across its cover; the Witch close, deciding on the keep; her own frozen terrace and its snowflake banner, the camera rising and drawing back | 16 s |

720 x 1280, 24 frames a second, H.264 with faststart, AAC; in `src/films/` and kept offline with the other films.

The words are the story's own, every line kept: the caption "The heart of the Wildwood" (with the title, *The Annotated Winter*), the
Witch's "The oldest spirit in the wood has read everything I ever wrote. It has come to close the book.", the Last Reader's name card
(*Who Closes Every Book*) and his "The end. Turn the page."; then her "Not the end, then. A new chapter. ..." and "I shall need to study it
closely. ...", and "The Frost Witch joins your banner." A spoken line has its speaker's face in a ring of frost beside it (her quest face,
the Reader's head from his painting).

## How they are made

`tools/witch-film/` (`sh tools/witch-film/make.sh` makes both from nothing; `W=360 H=640 SAMPLES=3 PAR=2` is the quick pass):
- `film.py`: the six shots. It builds on the shared stage (`tools/eidolon-film/stage.py`: cards, fog volumes, lights, the camera with depth
  of field), Nivra's snow (`tools/eidolon-film/nivra/ice.py` `Snow`), the intro's paintings given depth (`tools/intro-film/layers.py`
  `relief`, the forest's depths written in `wood_depth`) and its moving cloth (`sway.py` `Figure`: her lace cape and sleeves stir, the
  Reader's leaf cloak blows in the gust). Its own: the frost's handwriting as glowing cards that write themselves on from the left and can
  be torn off on the wind (`Note`), snow lying on the floor fading into the painting's own ground (`snow_ground`), a modelled book
  (`book`), leaves on the wind (`Leaves`). Every move is a function of the shot's time: any frame renders alone.
- `art.py`: the paintings, added to the shared prep: the forest land (`src/art/cine/land-forest.webp`) taken to a winter night with rime
  on what faces up (`_winter`); the Witch's ruler painting (`src/art/cine/ruler-frost_witch.webp`); the Last Reader is the Wildwood's great
  spirit (`src/art/cine/foe-forestBoss3.webp`, his own foe, a book already at his belt); her frozen terrace (`src/art/crown-terrace/frost_witch.webp`);
  the frost's annotations written in the game's book face (IM Fell English italic): "Too green.", "This oak: overstated.", "p. 40, out of
  context", "Rewrite in white."
- `script.py`: each film's captions, cuts, the one hard moment (the Reader lit; her banner), the frost's curve, music and cues. A hit
  (`cineHit`) on every cut.
- `post.py`: Nivra's cold finish, copied (her films and the Witch's share winter): the grade, frost creeping in at the edges, a breath of
  haze at each cut, a white flash at the hard moment, the captions in the game's faces, the music (`spire`, `triumph`) thinned and given a
  cold echo; frames rendered smaller are scaled to 720 x 1280 first. Every caption is laid inside the middle two thirds of the width
  (`SAFE_W`, `SAFE_X`): the player fills the screen, so a 360 x 780 phone loses about a tenth of the picture at each side.
- `alive.py`: the animation pass (below).

Render: on this machine (no graphics card, lavapipe), at 720 x 1280 and 4 samples, both films side by side took about 1 h 40 min
(the shots with the wood and its fog the slowest, about 15 s a frame), and the finish about 4 min a film. The quick pass (`W=360 H=640
SAMPLES=3`) took 40 min. The shots without an even world fog (the Witch's, the Reader's, the close one) lay their mist in local volumes:
the world fog drew a grid of dots across the dark behind the figures.

## In the game

`src/storyFilmRules.ts`: `QUEST_FILMS` names the films by the story's key; `questFilm(key)` is the film when its file is in (else the
painted scene plays, as before); `questFilmRows` the Scenes list's rows; `filmOffer` the reduced-motion card, which keeps every line of
the story. `src/main.ts`: `tellQuestStory` plays `witch-winter` in place of the painted scene (the story still marked told first, so it is
once a save), `questEnd` plays `witch-joins` on the first win (a practice replay has the painted scene), never in Auto, and `playScene`
replays either by its key. `src/codexView.ts`: the Codex's Scenes tab lists each film once its moment has come, with Watch.

Test: `test/witch-film-wire.test.ts` (the films by key, the card keeping every line, the script's captions carrying every line, the Scenes
rows, the page's hooks, the files in and cached); `test/story-film-wire.test.ts` counts the two new names.

## Samples (on this branch only)

`docs/samples/witch-film/`: `witch-winter.mp4`, `witch-joins.mp4` (the still-rendered films), their contact sheets; in `alive/<film>/` the
key frames, the clips, `<film>-alive.mp4`, `<film>-alive-vs-painted.mp4` and `<film>-alive-sheet.jpg`; and `old-vs-new.mp4` (the old painted scenes,
filmed in the game by `tools/scenes-alive/clip.mjs --still` from `claude/scenes-alive`, beside the films).

## Alive: the animation pass

Four of the six shots were made again by the free Wan 2.2 video Space (`tools/witch-film/alive.py`; FILMS-ALIVE's way,
[anime-pilot.md](anime-pilot.md)): each shot's first and last rendered frames as its start and end images, so the camera begins and ends
where it did; the 16 fps clip stretched to the shot's length and blended to 24 by motion; then the film's own finish (`post.py`) over it,
captions and sound as before. `src/films/witch-winter.mp4` and `witch-joins.mp4` are these. The wood and the book keep their render: their
frost writing is the shot, and the model would smear the letters.

| Film, shot | Length | Clip | Seed | Time |
| --- | --- | --- | --- | --- |
| winter 2, the Witch and her book (she breathes, her cape stirs, blue frost-fire rises from the pages) | 6 s | 5 s, slowed | 487036022 | 60 s |
| winter 3, the Last Reader (he rises from the mist and is lit, leaves and snow whirl, his lamp flares) | 6.5 s | 5 s, slowed | 253008520 | 56 s |
| joins 2, the Witch close (she breathes and turns her head, her hair and lace stir) | 5 s | 5 s | 1971975074 | 56 s |
| joins 3, the banner (snow drifts, the camera draws back up the carpet) | 5.5 s | 5 s, slowed | 2138498611 | 56 s |

The banner's clip is used for its first 2 s only: as its camera drew back, the terrace's steps came in at the top and their small
snowflake borders turned to garbled letters ("IE3"). From 2 s its last clean frame is held and eased slowly in on her (`HOLD` in
`alive.py`), with no new run.

All four kept at the first take: faces, crowns and clothes hold, with no morphing. The prompts are in `alive.py` (`SHOTS`) and each clip's
log (`docs/samples/witch-film/alive/<film>/log.json`). Four runs of the day's free quota, at the 2026-12-19 reset. The clips are softer than
the render (the Space makes 480 x 832).

## Still to come

- The art asked for ([witch-film-art-prompts.md](witch-film-art-prompts.md), a row in `docs/art-needed.md`): the Wildwood in winter in
  three depth layers, the Last Reader rising with his book, his book closed in the snow.
