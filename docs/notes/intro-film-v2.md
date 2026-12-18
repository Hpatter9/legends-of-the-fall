# INTRO-FILM v2: the shot list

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
