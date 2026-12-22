# INTRO-FILM v2: the shot list, and the cut as built

**Status:** the owner chose the shadow play as the intro ([intro-shadow.md](intro-shadow.md)), and it is `src/films/intro.mp4` now. This film's
file, its kit (`tools/intro-film/`) and its art prompts are gone; the note stays as the record of what it gave the Eidolon films' kit.

**The cut:** [`intro-v2.mp4`](../samples/intro-film/intro-v2.mp4) (720x1280, 24 fps, 35.63 s, H.264 and AAC, 6.4 MB) and its contact
sheet [`intro-v2-sheet.jpg`](../samples/intro-film/intro-v2-sheet.jpg). What changed from the plan below is in "As built" at the end. It
plays in the game as `src/films/intro.mp4` (FILM-WIRE-2's hook: a new save's title card's Begin, then the king pick).

The owner watched the first cut (`intro-film.md`, 42 s) and asked for three things: less slideshow, the five heroes shown properly,
and a tighter story that builds. This is the plan for the second cut, for the director to check before it is rendered. The music
keeps its approach (the game's tracks in pieces, crossfaded), retimed to the new cuts.

**Length:** 33.75 s (810 frames at 24 fps), down from 42.25 s. **Format:** as before, 720x1280 H.264 MP4, then the 1080x1920 store
cut from the same frames' scenes once this one is approved.

## The build

| # | Shot | Length | Beat | Caption |
|---|------|--------|------|---------|
| 1 | The keep's last light | 5.0 s | the hook | "The realm has fallen." then "One keep still stands." |
| 2 | The war table | 4.5 s | the threat | "Nine armies close in." |
| 3–5 | Three warlords | 1.25 s each | the threat, hammered | none |
| 6 | The plea | 4.0 s | the turn | "The king sends one last plea…" |
| 7 | The ravens | 4.5 s | the turn | "…to every land." |
| 8 | The heroes | 6.5 s | the rise | "And heroes answer." |
| 9 | The title | 5.5 s | the peak | the logo |

## The shots

**1. The keep's last light (5.0 s).** Black, thunder, and a lightning flash shows the keep under siege for a heartbeat. Then the
camera pushes forward through drifting smoke toward it. The keep painting is cut into four layers, each at its own depth so they
part as the camera moves: the sky, the far hills, the keep, and the near rocks. Nearer still are modelled set pieces: a broken
column and rubble, with burning debris in real volume fire. Burning missiles arc in over the walls, each a glowing head with a
smoke trail. There is ash in the air and the beacon flickers in the highest tower. It ends close on the keep's walls, lit from below
by the fires.

**2. The war table (4.5 s).** Seen from low at the table's edge, between candles that burn as real volumes. The nine army pieces
slide in across the map toward the keep piece in the middle, each with a scrape and a lurch. Ink-black dark spreads out across the
map behind them. The last piece slams down beside the keep, and a puff of dust, a camera shake and a candle guttering out cut to the
warlords.

**3–5. The warlords (1.25 s each: the Lich King, the Demon Lord, the Orc Warlord).** These are hard cuts, each landing on a hit
cue, and the camera snap-zooms from the waist to the face in each. Each lord's painting is a dense card that moves:
- cloak and banner sway, made by bending the painting's cloak pixels with a hand-made mask;
- a slow breath that rises and falls;
- a glint in the eyes and a glint running along the weapon.

Behind each lord is its own land, cut into parallax layers, with fire and smoke in real volumes behind and below him. In front of
him, embers and ash drift past close to the lens, out of focus. The three get quicker and harder (1.4 s, 1.25 s, 1.1 s), and the
last ends on a flash to white.

**6. The plea (4.0 s).** Silence after the flash, then a single candle. The king's sealed letter lies on the map, and the camera
moves in on the wax seal. One of the modelled ravens lands beside it with its wings folding, takes the letter and beats away, its
wings passing right across the lens. The horn swells here, and this is the turn.

**7. The ravens (4.5 s).** From the keep's highest tower, dozens of modelled ravens burst out past the camera. Their wings beat with
motion blur, and some pass within an arm's length, the nearest filling the frame for a few frames. The camera tilts up to follow the
flock out over the lands beyond, through cloud layers at three depths, and the dark land gives way to the first grey of dawn.

**8. The heroes (6.5 s).** Dawn on a ridge, and all five heroes stand side by side with each fully in frame. From left to right
they are the ranger, the samurai, the knight in the middle, the archer and the paladin. Behind them the sun breaks through the
mist in beams. Each is lit by a warm rim from the sun and a cool fill from the sky, and each cape, scarf and ribbon moves in the
wind, bent from masks like the lords' cloaks.
- 0–3.0 s: a slow push in from the wide shot of all five on the ridge.
- 3.0–6.5 s: five quick beats of 0.7 s each, one on each hero's face or weapon, close in with a shallow focus. The knight's sword
  catches the sun, the samurai's blade turns, the archer draws, the paladin's sun-shield flares and the ranger looks up.

**9. The title (5.5 s).** The keep at full dawn, its beacons lit and smoke clearing, with modelled ravens wheeling about its towers.
The camera rises and pulls back as the logo comes up on the victory theme's peak, with a last hit and a chime.

## What changes under the hood

- **Parallax layers** (`tools/intro-film/layers.py`, new): each painting used as a place is cut into three or four layers by hand-drawn
  masks, written as data. The space behind each cut is filled from its surroundings, blurred, so nothing shows through a gap as the
  camera moves. The layers are cached in `out/intro-film/art` like the rest.
- **Moving paintings** (`tools/intro-film/sway.py`, new): a painting as a finely divided card. A mask (by hand for the lords, by hue
  for the heroes' capes) says which part sways, and its vertices are moved by smooth noise in time. Everything is still a function of
  `t`, so frames stay the same from one render to the next.
- **Fire:** the flat flame cards go. Fires are real volumes (the kit's `volume_mat` fire), rendered with `VTILE=2` for crisp flames,
  and their lights are set to `volume=0` so the fog is not lit into a wall. A heat shimmer is added in the finish: post warps the
  pixels above each fire, using the boxes the script gives each shot.
- **Ravens:** the flat black cut-out shapes go. Every raven is the modelled one (`props.Raven`), with wings beating, close to the
  camera and blurred as it moves.
- **Speed:** two workers render side by side, as before. At `VTILE=2` a frame may take about twice as long. I estimate about 12 s a
  frame at 720x1280, which is about 2.7 h of rendering, or about 1.4 h on the clock with two workers.

## Art

No new paintings are needed for this cut. The keep's three layers and the king's hands (`intro-film-art-prompts.md`) would still
improve shots 1 and 6 if they come. Until then, the layers are cut from the keep painting by hand, and the plea is shown with the
letter and the raven, without hands.

## As built

**Timings** (`tools/intro-film/script.py`, 855 frames, 35.63 s): siege 5.0 s, war table 4.5 s, the Lich King 1.5 s, the Demon Lord
1.42 s, the Orc Warlord 1.33 s (each at least 1.3 s, as the director asked), the plea 3.75 s, the ravens 4.0 s, the five heroes 3.0 s
wide then five beats of 1.125 s, the title 5.5 s. The beats are two beats each of the victory theme (108 to the minute), laid so a
beat of it falls on every cut between them (`VICTORY_AT`); the plea and the ravens gave up 0.75 s between them to keep the film under
36 s. The cuts into each lord, into the plea's white and between the beats are hard; the
others dip through black.

**The five heroes** are five classes with five shapes, not the first cut's knight, samurai, archer, paladin and ranger: from left to
right the **ranger** (bow and quiver, green hood), the **barbarian** (red hair, furs, a great axe), the **knight** in the middle (plate
and a cross shield), the **lightning mage** (a tall hat, a staff) and the **cleric** (a white hood, a holy book). Each is a moving card
(`sway.py`): its cloth found by hue, faded in down the figure, swaying in the wind, the figure breathing.

**The close beats** are graded as the lords are: near-black sky behind, the haze pushed far back, a warm dawn key low from one side, a
gold rim from behind and a whisper of cool fill. The heroes in pale cloth (the barbarian's furs, the mage's hair, the cleric's robes)
take less of that light (`BEAT_GAIN`), or the finish's glow blew them out to white in the first full render. The owner found them soft
and milky, so in the third pass:
- **sharp:** f/8 in place of f/2 (the far sky alone softens), and each painting at twice its size, sharpened (`prep.py`, `hero-<k>-hd`,
  given to the figure as `tex`), since the camera is close enough to see the painting's own pixels;
- **no glow:** the finish lays none of its glow over them (the script's `glow` key);
- **a move each**, besides the slow push in: a glint up the ranger's bow, the barbarian's axe settling (the frame lands with a jolt and
  settles), a glint down the knight's blade, lightning crackling round the mage's crystal (`Crackle`: threads of light drawn afresh each
  frame from a hash of it, and a flickering light), a warm light rising up the cleric with motes of gold.

**Under the hood, against the plan:**
- **Parallax:** the paintings are not cut into layers. Each is one finely divided sheet whose every point is pushed back along the
  ray from the camera to a depth set by hand (`layers.py`: bands and soft blobs, the nearest winning), so it parts in depth as the
  camera moves and never opens a gap. A depth model would have set the depths by itself, but its download host is not open to this
  machine's network, so they are by hand.
- **Fire:** the kit's volume fire alone reads as a soft cone, so each blaze (`Blaze`) is a taller volume flame (`flame_volume`) with
  the kit's crisp flame cards inside it, and its light at `volume=0`. The siege's missiles are a volume head, a glowing trail and a
  burst of light where they land.
- **Ravens:** the kit's raven read as paper up close, so the plea's and the flock's are a raven of feathers (`feathers.py`,
  `FeatherRaven`): the kit's body and wingbeat, its wings built of feather cards (a feather drawn once in numpy: vanes, shaft, slanting
  barbs, splits, a ragged edge; its alpha cut hard so the cards sort as solid things): two rows of coverts over ten secondaries on the
  arm, coverts over seven primaries fanned on the hand with their tips apart, a wedge of ten tail feathers, and the body coated in
  small overlapping contour feathers. The long feathers bend with the beat (tips pressed up on the downstroke, the outer ones most and
  latest) and the primaries spread on the upstroke. The black has a blue-violet sheen, shown by a key light linked to the ravens alone
  (`lit_by`, Blender's light linking), so it does not wash the set: candle-warm on the war table, dawn-grey behind the camera over the
  lands, with the rims as before. The title's distant ravens keep the kit's raven.
  Far off, the flock first read as pale grey skeletons, the sheen and the cards' edges catching the light at that size, so each raven
  of the flock has materials of its own and `far(k)` fades it by its distance from the camera (full by 7 m): no coat, no shine, the
  feathers' grey down to black, and its feather cards widened 70% so a wing is one dark shape. The far ones also glide more, bank,
  and climb nose up, so the camera below sees their wings spread and not edge on.
- **The finish:** the kit's `post.py` grew four optional keys in a film's script: `hard` (cuts with no dip), `flashes` (the
  lightning and the hits to white), `shimmer` (heat over the near fires) and `glow` (the glow scaled over a stretch). `FILM_SCRIPT`
  points it at the intro's script. A film that does not use them is finished as before. The sound is now padded with silence to the
  picture's length: the victory theme, laid earlier for the beats, ends before the film, and `-shortest` cut the picture with it.
- `tools/intro-film/props.py` and `post.py` are gone: the kit's own copies (`tools/eidolon-film/`) are used.

**Render time:** at 720x1280, `VTILE=2`, two workers: **1 h 43 min** of rendering for the 823 frames (about 15 s a frame a worker),
then **6 min** for the finish. The five close beats were rendered again after the pale-cloth fix (85 frames). A quarter-size preview
(every second frame) took 11 min, and was checked by the director before the full render. The third pass rendered only the plea,
the ravens and the beats again (321 frames, the other shots' frames renumbered into place; `make.sh` takes `SPLIT_A` and `SPLIT_B`):
about **45 min** on two workers, then the finish.

**In the game:** `src/films/intro.mp4` (6.4 MB) is FILM-WIRE-2's `intro`, kept offline by the build. Checked: `npm run typecheck`;
`npm test -- eidolon-film-wire story-film credits-now store-credits first-hour-2` (65 pass); `npm run web` (the film in `out/web/films/`
and the service worker's list); `ONLY=intro,reduced node tools/film-wire-2/check.mjs` at 393x852 with the real film: no film before
Begin, Begin plays it, then the king pick, marked once in the save, played with Cinematics on too, and reduced motion's card with Watch
(the shot `docs/samples/film-wire-2/intro-393.jpg`).

**A known nit:** the lightning flash at about 0.5 s lights the keep painting's back edge as a curve for a few frames, the ground still
dark below; it has been there since the second cut.

**Still to do:** the 1080x1920 store cut, from these scenes, once the owner has seen this cut.
