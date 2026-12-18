# EIDOLON-FILM-Nivra: Nivra's three films

The owner watched Askel's three films ([eidolon-film.md](eidolon-film.md)) and asked for a set for every Eidolon, each with its own feel.
These are Nivra's: the prologue, her chain's trial and the binding, shot in Blender (EEVEE) on the owner's paintings as Askel's are, but
cold, slow and hushed where his are hot and loud.

| Film | Shots | Length | File | Sheet |
| --- | --- | --- | --- | --- |
| The prologue, "Under the Mere" | the Rookery road in snow; the frozen mere at night; looking down through the ice at the coiled shape, and the ice cracking once | 16.5 s | `docs/samples/eidolon-film/nivra-prologue.mp4` | `nivra-prologue-sheet.jpg` |
| The trial, "The Glass Mere" (`nivraTrial`) | the mere broken open, shards round the hole; Nivra rising out of the black water; her breath rolling over the ice towards us, frost closing on everything, one crack | 15.5 s | `docs/samples/eidolon-film/nivra-trial.mp4` | `nivra-trial-sheet.jpg` |
| The binding | the three pieces on the altar; the phial unstopped, frost running out in a ring and every brazier guttering blue; the floor cracking and Nivra rising behind the altar | 16.0 s | `docs/samples/eidolon-film/nivra-binding.mp4` | `nivra-binding-sheet.jpg` |

720 x 1280, 24 frames a second, H.264 in MP4 only (one format will ship), each under 3 MB. The words are the chain's own
(`src/sim/eidolonChainData.ts`, `src/sim/chainBattleData.ts`), cut short: the hunter's "The pack ran south this winter. Not hunting.
Running."; Nivra's "You have the pieces. Do you have the nerve?" and Ayame's answer "We came all this way. We are not going home cold.";
the binding's "The scale. The pearl. The breath." and "Every brazier in the Rookery gutters blue." The binding does not name her
again: one word, "Bound", once she has risen.

## What makes them Nivra's, not a re-skin of Askel's

| | Askel | Nivra |
| --- | --- | --- |
| Palette | ember orange on black, warm lights | blue-white; the colour drawn a quarter of the way to grey, shadows lifted to deep blue, a blue halation, a vignette that sinks to midnight blue |
| Camera | pushes and shakes | long, even glides (`glide()`), never a push or a shake; the camera sinks, drifts sideways, or holds while the wyrm moves |
| Pace | three beats a film, loud | the same three shots, but slow, and one sharp moment a film: a single crack |
| Effects | fire volumes, embers, flicker | snow in two depths, breath fogging, mist lying on the ice, ice that cracks in a star from the point struck and frosts along its cracks (`ice.py` `ice_mat`), crystal shards, frost running across the floor in a ring, braziers that gutter from orange to blue (`BlueFire`) |
| Cuts | a dip through black | a breath of pale haze, four frames each side |
| The big moment | a boom and a flare | silence: the music drawn down to nothing in the breath before it, then the crack and a white flash that decays in a tenth of a second |
| Frost | none | feathered frost creeping in from the frame's edges (ragged, corners first), thickening at each film's height |
| Titles | heavy display face, gold, a rule drawn from the middle | the thin display face, ice-white, wide-spaced, swept in from the left behind a bright edge of frost; the name frosts in letter by letter |
| Speakers | words alone | the speaker's face in a ring of frost beside the words (the hunter, Nivra, Ayame) |
| Captions | rise as they show | sink a little as they show, as snow falls |
| Music | the game's tracks as they are | the game's own tracks (opening, boss, triumph) thinned to their high strings and given a long, cold echo (`MUSIC_COLD`), kept low |
| Cues | fire, rumble, howl | wind, a far howl, frost shatters with their own cold echo; the crack dry and loud |

## Where the pieces are

- `tools/eidolon-film/nivra/film.py`: the nine shots, three a film (`FILMS`, `SECONDS`); `cold()` is the shared `reset` with EEVEE's ray
  tracing on (so the ice mirrors and the shards bend light) and finer volume tiles (the shared coarse ones draw a grid of dots in a breath);
  its own `light` keeps lamps' highlights off the ice (a lamp's highlight on glossy ice reads as a second moon).
- `tools/eidolon-film/nivra/ice.py`: Nivra's kit over the shared stage: the ice (plates, a star of cracks, frost blooming along them,
  drifts of snow, an optional broken hole), black water, glass shards, snow, breath, guttering braziers, and the three pieces modelled:
  the Rime Scale (a ridged teardrop of clear blue ice), the Mere-Pearl (black, a blue swirl turning inside) and the Held Breath (a lathed
  glass phial, frost-mist inside, a cork that lifts).
- `tools/eidolon-film/nivra/art.py`: the paintings it uses, added to the shared `prep.SOURCES`: Nivra's figure, the snow land and its peaks.
- `tools/eidolon-film/nivra/script.py`: each film's words, the speakers' faces, the crack's time, the frost's curve, music and cues.
- `tools/eidolon-film/nivra/post.py`: Nivra's finish (the grade, the frost, the haze cuts, the flash, the captions, the cold music, the
  MP4).
- `tools/eidolon-film/nivra/make.sh`: renders in chunks of sixty frames and finishes them; `sh tools/eidolon-film/nivra/make.sh [film]`
  (`RESUME=1` carries on; `POST_ONLY=1` only finishes). The shared `sheet.py` makes the contact sheets.

The shared kit (`film.py`, `stage.py`, `post.py`, `make.sh`) is not changed: four builders work on it at once.

## For the shared kit

Things Nivra's films needed that would serve every Eidolon's:
- a `reset` option for EEVEE ray tracing and finer volume tiles (here `cold()`);
- `visible_shadow = False` on a far backdrop card: a low light behind the painting otherwise leaves the whole ground in its shadow;
- a world fog shades a ground lit by a low sun to black on this renderer; the mere and the hole shots use a mist volume on the ice instead;
- materials on `stage.plane` must read the plane's own x and z (it is built in x and z), not x and y;
- `light(spec=)` to keep a lamp's highlight off glossy floors;
- an MP4-only encode, and `-tune grain`;
- a speaker's portrait beside a quote (`medallion` in `post.py`).

## Stand-ins and the art asked for

The game has no painting of the hunter, the Glass Mere, Nivra's pieces, Nivra rising or Ayame facing her. The hunter and Ayame are their
faces in the quote's ring; the mere is the snow land's peaks behind ice, water and shards made in Blender; the pieces are modelled; Nivra is
her one figure. The prompts for the paintings are in [eidolon-film-nivra-art-prompts.md](eidolon-film-nivra-art-prompts.md), with a row in
`docs/art-needed.md`.

## Rendering

On the cloud machine (no graphics card, lavapipe), at 720 x 1280:
- The ice's three Voronoi patterns cost about 85 s a frame on the software driver. They are baked once into two pictures a plane
  (`ice.py` `_bake_fields`, Cycles, cached under `out/eidolon-film/nivra-bake/`) and read from them: a frame of the mere fell to 22 s.
- The cost is then about 8 s a sample; the shots that are ice and mist from edge to edge (`HALF_SAMPLES`: the mere, the hole, the rise,
  the breath, the waking) take 2 samples, the rest 4, and `post.py` smooths the render's noise over neighbouring frames (`hqdn3d`) before
  the grade. The slow glides hide it.
- About 4 hours for the three films (the trial and the binding about 75 minutes each), and 4 to 5 minutes each to finish.
- The driver falls over after a hundred frames or so, so the frames are made sixty to a process, as the shared kit does.

## Looked at, and redone

From the contact sheets and full-size stills: the mere was a flat blue band (now solid, glassy ice that mirrors the shore, with shards
near the camera; a world fog had left it black, and the far painting had shaded it from the moon); a lamp's highlight on the ice read as
a second moon (lamps now leave no highlight); the speakers' faces were cropped wrong (Nivra's showed her body, Ayame's her scarf); the
pieces were framed too close; the frost at the frame's edges first read as a window frame (now ragged, corners first); and the binding
named her before she had risen.

Still weak: the breath rolling over the ice in the trial's last shot reads as a white band more than a wall; the hunter is only a face;
Nivra is the same figure in both her rises. The paintings asked for would mend the last two.

## The director's review, and what was redone

The prologue was approved; its crack is now a few thick white spokes that barely branch (it had read a little like lightning, which is
Voltara's: `ice_mat`'s `spokes_n`, `sharp`, `wander`, `branch`). In the trial, the shards round the hole are faceted crystal clusters,
tapering to chipped points (`altar.py` `crystal`), casting no long shadow; the ice there is old ice, with healed cracks, air caught in it
and frost dusted over it (`old`, `bubbles`, `dust`); and the breath that rolled over the ice as a grey band is gone: a small plume at her
jaws, and the frost at the frame's edges thickening over Ayame's answer. In the binding, the altar is carved like the hall (`carved_altar`:
a two-step plinth, a base moulding, corner pilasters, the wyrm in relief on two framed panels of its face, waves on its ends, a moulded top,
rime along its edges and icicles under its lip); four iron braziers (`Brazier`: foot, stem, bowl, coals) stand by it in shot, warm until
the frost ring reaches them, then dropping and burning blue; the ring spreads over a floor that stays visible (a blue-grey crust, a slower
ring, a high three-quarter camera, no white-out; the only full flash is the crack's, a tenth of a second); and the scale is fluted with
growth steps and given a thickness. The films are in `src/films/` as `nivra-prologue.mp4`, `nivra-trial.mp4` (her middle film is her
chain's trial) and `nivra-binding.mp4`. Only the changed shots were rendered again, at `VTILE=2`.
