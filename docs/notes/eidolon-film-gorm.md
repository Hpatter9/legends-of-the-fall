# EIDOLON-FILM-Gorm: Gorm's chain as three short films

The owner on Askel's three films ([eidolon-film.md](eidolon-film.md)): "These are so much better. Write these for each of the eidolons.
Make them each feel unique and different though, with their own feel." These are Gorm's (the Quarry Titan, `eid-gorm-*`): the prologue,
the chain's trial and the binding, shot in Blender like Askel's but with a feel of their own. Nothing is wired into the game yet.

## The films

Upright 720 x 1280, 24 frames a second, MP4 only (H.264 and AAC: one format will ship), in `docs/samples/eidolon-film/`, each with a
contact sheet of six stills (`<film>-sheet.jpg`).

| Film | Length | MP4 (H.264 + AAC) | Contact sheet |
| --- | --- | --- | --- |
| [gorm-prologue](../samples/eidolon-film/gorm-prologue.mp4) | 17.5 s | 2.55 MB | [sheet](../samples/eidolon-film/gorm-prologue-sheet.jpg) |
| [gorm-trial](../samples/eidolon-film/gorm-trial.mp4) | 16 s | 2.50 MB | [sheet](../samples/eidolon-film/gorm-trial-sheet.jpg) |
| [gorm-binding](../samples/eidolon-film/gorm-binding.mp4) | 17 s | 2.43 MB | [sheet](../samples/eidolon-film/gorm-binding-sheet.jpg) |

The three together are 7.49 MB.

Gorm's chain has a trial (`GORM_TRIAL` in `src/sim/eidolonTrials.ts`, the Old Quarry), so the middle film is the trial.

### The prologue, "A Goat of Consequence" (`gorm-prologue`)

From `eid-gorm-prologue` in `src/sim/eidolonChainData.ts`: Duchess has butted one stone at the foot of the keep each dawn for a month, and
it knocks back.

1. **The knock** (6.5 s): dawn at the foot of the keep's wall, the camera low on the moss. Duchess trots in, lowers her head and butts the
   stone. A beat. The stone knocks back: a jolt, a puff of grit, the frame shaken, and Duchess hops back a step and stares at it. Title:
   *A Goat of Consequence* (Gorm's chain), stamped in carved stone. Her one comic beat, deadpan: *"Mehh."*
2. **The roots** (5 s): under the keep, a cavern of the mountain's roots: boulder walls, a roof of great blocks, tree roots coiling down
   through it, torches on poles. The camera sinks slowly down through it, grit falling past the lens. *The hill under your walls is him.*
   (the Summoner's line).
3. **He wakes** (6 s): deep in the dark, the rock is a face, framed in boulders. The ground shakes twice; his eyes kindle ember, then the
   seams of his face, and the camera creeps in from below. **GORM**, *The Quarry Titan*.

### The trial, "The Old Quarry" (`gorm-trial`)

From `GORM_TRIAL`: "grey walls cut in great steps, moss on every ledge. A part of the hillside stands up and turns round."

1. **The quarry** (5.5 s): the camera low in the cut, the walls stepping up on both sides as the quarrymen left them (raw cut faces of
   the hill's stone, its beds in bands, cracks and drill grooves, moss on every ledge), angular rubble along the floor and heaped at the
   walls' feet, haze and dust in the light from above, travelling slowly in. Title: *The Old Quarry* (Gorm's trial).
2. **The hillside** (5.5 s): beyond the ridge, part of the hill stands up: Gorm rises behind it, boulders tumbling from his shoulders, the
   frame shaking with each. *"Somebody has been knocking on my foundations."*
3. **Rising Pillars** (5 s): his signature: four pillars of the quarry's stone tear up out of its floor one after another, rough-hewn, their
   beds standing out in steps, fire running in their cracks as they heave up and cooling to a glow, grit and chips pouring off them, each
   with a quake and a burst of dust, the camera low between them. *"…Do you have the weight?"*

### The binding (`gorm-binding`)

From `GORM_BINDING`.

1. **The pieces** (5.5 s): the three pieces on the carved altar by torchlight: the Ember-Crack (a flake of his stone with fire in its
   cracks), the Mason's Mark (a rough-cut block of quarry stone, a great **G** cut deep in its face and *built this* under it, both lit
   from inside like his seams) and the Knocking-Stone. The camera drifts along them, each whole in the frame.
   *The flake. The mark. The stone.*
2. **The floor lifts** (5 s): the rough-dressed flagstones rise in a slow hill, ember seams opening between them, the carved altar (its
   motto, *What stands, stands*, lit in its sunk panel) carried up on it; four iron braziers round it are nudged
   half a pace to the left, all together. *The floor lifts, the way a hill does.* / *Every brazier is nudged half a pace to the left.*
3. **He gets up** (6.5 s): out of the lifted floor Gorm gets up off the hill, turf and grit pouring off him, his seams lit, the camera
   tilting up from below. **GORM**, *The Quarry Titan*; then **Bound**, *He gets up off the hill*.

## Gorm's own feel (and how it differs from Askel's)

| | Askel (fire) | Gorm (stone) |
| --- | --- | --- |
| Places | the sanctum's aisle, a burning ridge | the keep's foot at dawn, the mountain's roots, a stepped quarry, a stone floor |
| Camera | glides, arcs and pushes in at eye height | low, below the eye, looking up; slow, heavy moves; shaken by quakes |
| Movement | fire bursting, embers pouring | slow, massive: a hillside standing, pillars heaving, a floor lifting |
| Effects | flames, embers, smoke | falling grit and chips, dust bursts, dust motes in torchlight, ember seams in rock |
| Palette and grade | red and gold, a soft glow, a filmic shoulder, fine grain | stone grey, moss and ember: umber shadows and amber lights, greens and blues dulled, a heavier vignette above and below, coarse grain and film dust |
| Cuts | a three-frame dip through black | a hard drop to black, two frames |
| Titles | Cinzel Decorative drifting up | carved stone letters stamped in with a jolt and a puff of dust; the epithet glowing ember |
| Lines | over the picture | on a rough slab of shadow |
| Sound | `solemn`, `villain`, `spire`, fire and howl cues | `comic` under Duchess, then `boss` and `triumph` low-passed (heard through the rock) under a bed of slow deep drums built from the game's own drum and ram cues, quake rumbles on each shake |
| Humour | none | Duchess's deadpan "Mehh." as the stone knocks back |

## How they are made

All in `tools/eidolon-film/gorm/`; the shared kit (`film.py`, `stage.py`, `post.py`, `make.sh`) is not changed, only imported.
`sh tools/eidolon-film/gorm/make.sh` makes all three (`RESUME=1` carries on a render cut short, `POST=0` renders only).

- **`gprep.py`**, the paintings made ready (into `out/eidolon-film/art/gorm-*.png`): Gorm's figure trimmed, his card's face, Duchess's
  stand, butt, walk and lie poses cut from the Crown Terrace sheet, the land paintings behind (the forge cavern, the dungeon, the ruins,
  the sanctum) and the stone golem; a glow mask of each Gorm painting found by its ember colour, so his seams can be kindled. A painting
  delivered later under a stand-in's name in `src/art/eidolon-film/` is used in its place.
- **`gstage.py`**, Gorm's stage pieces, on top of `stage.py`:
  - `quake`: decaying jolts of the camera (up, down and a roll) at given moments;
  - `rock_mat`, `boulder` (a displaced, faceted rock, its shape fixed when made), `block` (a bevelled cut stone), `wall` (coursed
    masonry), `flagstones` (a floor of stones that can each lift), `ember_seam_mat` / `seam_glow` (fire between stones);
  - `quarry_mat`: raw quarry stone (the hill's beds in bands, cracks, the quarrymen's drill grooves, moss; with `ember`, fire in the
    cracks, `kindle_cracks`); `hewn` (a rough-hewn stone: a box broken into facets, its beds stepped), `rubble`, `quarry_face` (a step of
    the quarry's wall in long raw-cut stretches with its ledge);
  - `carved_text` and `text_mesh`: real letters in a game font; `carve` cuts one shape out of another (the Mason's Mark's **G** and
    *built this*, the altar's motto); `carved_altar` (plinth, body with pilasters and a sunk panel cut with a motto, top slab);
  - `molten_card` / `kindle`: a painting whose ember parts light up from cold to glowing;
  - `Grit` (falling chips) and `Motes` (dust hanging in the light); `torch`, a torch's fire on `stage.Fire`; a dust burst's volume.
- **`gfilm.py`**, the nine shots (three a film).
- **`gscript.py`**, each film's words and sound, by time; `drums` lays the slow drum bed.
- **`gpost.py`**, the finish: the grade, the hard cuts, the carved titles and names, the slabbed lines, the sound (music segments with a
  low-pass each, the cues, the drums) and the MP4 encode (H.264 `crf 27`, a 1250k ceiling, AAC 96k, `faststart`).
- The contact sheets are the shared `sheet.py`, unchanged.

The fog is worked in tiles of two pixels (`VTILE=2`, set in `make.sh`): at the shared default of eight it showed blocky squares where
a bright light met it (behind Gorm's face, the hall's wall).

Render times on this machine (CPU only, the software Vulkan driver, 4 samples a pixel), before `VTILE=2`: about 5 s a frame at 720 x 1280 with eight cores and
9 to 18 s with four (the trial's pillars, with their four dust volumes, are the slowest); a film is 25 min to an hour, all three one and
a half to three hours. The finish takes about 4 min a film. Each 60-frame chunk is a fresh Blender that reads `gfilm.py` again, so a
fix to a shot applies to every frame rendered after it, and `RESUME=1` carries on after the machine is restarted.
With `VTILE=2` and the raw quarry stone, on four cores: the prologue's last shot about 9 s a frame, the trial about 23 s (2 h 27 min),
the binding about 18 s (2 h).

## Shots redone after looking

- **He wakes:** lit all the way, his face washed out to a flat orange and the painting's top edge showed above it; now his seams kindle
  only part way, the eye and under lights are lower, and a rock wall and a heaped brow hide every edge of the card.
- **The knock:** Duchess hopped out of the frame on her recoil and the stone's knock back was too small to see; now she stays in, and the
  stone jolts, rocks and throws more grit.
- **Rising Pillars:** the columns were shorter than their rise, so the last hung in the air on a black foot; now they are rooted.
- **The floor lifts / He gets up:** the flagstones ended over nothing, and the altar's front was a black slab across the frame's foot;
  the hall's floor now runs on (under the seams' glow) and a low torchlight lights the altar.

### The director's second look

The owner's bar is no plain blocks. Redone, all at `VTILE=2`:
- **The quarry and the hillside:** the walls were tidy brick tiles and the stones grey blobs; now raw cut faces (`quarry_face`) with
  strata, cracks and tool marks, angular rubble, and the ridge of rough-hewn stone.
- **Rising Pillars:** smooth grey slabs; now rough-hewn quarry stone, the beds stepped, cracked, ember in the cracks, grit falling off.
- **The pieces:** the Mason's Mark was a clean cube; now rough-cut with the **G** cut deep and lit, *built this* larger and lit, and the
  camera wider, so the flake and the Knocking-Stone are whole in the frame.
- **The altar and the floor:** a plain box and plain tiles; now the carved altar and rough-dressed flagstones with ember seams, in all
  three of the binding's shots.
- **He wakes:** re-rendered at `VTILE=2` only.

## What should go back into the shared kit

Useful to the other Eidolons' films, and not Gorm's alone:
- `carved_text` (text as real geometry in the game's fonts), for any inscription;
- `quake`, the camera's jolts;
- `boulder`, `hewn`, `rubble`, `quarry_mat` and `carve` / `carved_altar`, for any stone set that should not be plain shapes;
- `VTILE=2` as the default wherever bright lights meet fog;
- `Grit` and `Motes`;
- `molten_card` / `kindle` and the glow mask by colour, for any painting whose parts should light up (Voltara's sparks, Nivra's frost);
- music in segments, each with its own low-pass, in the mix (`gpost.mix`);
- the MP4-only encode with a rate ceiling (`gpost.encode`), since one format ships;
- the two-line title split with a shadow band, for long titles.

## Stand-ins, and the paintings asked for

[eidolon-film-gorm-art-prompts.md](eidolon-film-gorm-art-prompts.md), with a row in [art-needed.md](../art-needed.md), asks for five
pictures (ten images):
- **The Old Quarry** in three depth layers: today it is modelled raw-cut terraces;
- **The roots under the keep** in three layers: today modelled boulders, blocks and roots;
- **The keep's corner at dawn** in two layers: today modelled masonry;
- **Gorm rising** out of the hillside: today his standing figure, raised behind a ridge;
- **Gorm's three pieces** painted: today they are modelled (a cracked flake, a carved block, a rock) and textured.

No story object is a plain primitive: each is a displaced, faceted, textured rock or a rough-cut, carved block, lit by the torches.

## Wiring them in

The three are in `src/films/` as `gorm-prologue.mp4`, `gorm-trial.mp4` (before the Old Quarry's trial battle) and `gorm-binding.mp4`,
which EIDOLON-FILM-WIRE (`src/eidolonFilmRules.ts`, `build.mjs`) plays and caches for offline play. Gorm has no part film yet (his battle
part, the Buried Foundation, shows its card alone).


As for Askel's (see [eidolon-film.md](eidolon-film.md), "Wiring them in"), with one format (MP4) to ship.
