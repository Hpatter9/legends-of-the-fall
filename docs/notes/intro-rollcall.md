# INTRO-ROLLCALL: a hero roll call, cut on the beat (a video sample)

**Version 2 (the one to watch):** [`intro-rollcall-2.mp4`](../samples/intro-rollcall/intro-rollcall-2.mp4) (720x1280, 24 fps, 22.38 s,
H.264 yuv420p and AAC, faststart, 7.6 MB) and its contact sheet at 8 frames a second
[`intro-rollcall-2-sheet.jpg`](../samples/intro-rollcall/intro-rollcall-2-sheet.jpg). **Version 1**, as the owner first saw it, is beside
it for comparison (`intro-rollcall.mp4`, 23.75 s, and `intro-rollcall-sheet.jpg`), with the first look test (`look-test.mp4`).
**A sample only:** it is not wired into the game and `src/films/intro.mp4` is untouched. The tools render version 2; version 1 is
commit `a679af1b`.

The owner found the current intro "boring and flat", "too much slideshow", and dislikes a painting drifting under a camera. So this cut
has two rules. **A figure never drifts or zooms:** it holds a pose, snaps to another, smears and hits, and what moves between are cuts,
shapes and type. **And every hero acts, pose to pose:** pose A is the portrait, pose B is a real action pose from the game's own
showcase art (Eirik in mid-leap, Kenji in the draw and then sheathing, Asterion in the charge, Bataar at the gallop, Jiro's flurry,
Itzel with the horn to her lips, Ayame on one knee). There is no screen shake, and impact frames vary (inverted shapes, colour cards,
ink splashes, a bolt, speed lines).

Version 2 answers the director's two sets of notes: the action poses as whole figures; cloth and hair moving in every hold; the pace
quickening (four beats a hero, then three, then two) and the layouts varied (names slanted either way or standing up the side of the
frame, Eirik head over heels in his leap); Kwame's shield driven at the viewer as its own piece; the warlords framed close in broad
flat tones, each doing one thing; a giant count behind the burst's figures; a rush of single charging figures; a cold open with
pictures; a title card with life in it; and a sound mix with real range.

## One style

- **Figures:** the game's painted cut-outs (`src/art/heroes/<id>-portrait.webp`), each scaled once to the size it is shown at, its paint
  flattened to cel tones, and a heavy ink line laid round it at the film's own pixels, so the line is crisp whatever the painting's
  size. Each of the first six is cut twice: whole, and close on the face.
- **Action poses:** the 512 px showcase poses (`art-source/ult-showcase/`) are traced: flattened to 22 colours, each colour's edge
  rounded at the film's size, then inked like the rest. They are shown as whole figures in colour, and as flat shapes on impact frames.
- **Flutter:** every star is cut in three steps with its cloak, scarf, plume and hair pushed along a wave (`FLUTTER` in `prep.py` names
  the places), shown on twos all through, so no hold is fully still while the figure itself stays put. Arrivals land (over, back,
  still) instead of zooming.
- **Kwame's shield** is its own piece, cut from his painting as an oval.
- **Worlds:** flat colour, a slab of a second tone, halftone dots, the hero's first letter huge behind, speed lines that boil every
  third frame. A hard flat shadow behind the figure. No painted backgrounds.
- No pixel battle sprites anywhere.
- **The warlords** (`src/art/cine/foe-*.webp`) are cut to ink and three flat tones of one colour each, their paint smoothed first so
  the lit areas are broad shapes that read on a phone, with a rim of their colour. Each is framed close (head and shoulders).
- **The keep** (`src/art/cine/key-last-keep.webp`) is cut to a six-tone poster, in three steps with its banner stirring.
- **Type:** the game's own fonts. Alegreya Sans Black Italic for names (the game ships its 400 and 700; the 900 is in the same
  package), Cinzel Decorative for the warlords and the title. All words sit inside the middle 590 px, which is what the page shows of a
  film on a 393x852 phone (`object-fit: cover`).

## The beat sheet

The score is the game's main theme, set for this film by the game's own generator (`tools/intro-rollcall/music.mjs` on
`tools/epic-music/`): D minor, 160 beats a minute, so at 24 frames a second **a beat is exactly 9 frames**. The roll call quickens:
three heroes of four beats, three of three (the music goes into bars of three), four of two. A hero's last eight frames are always the
cut, the frame before them the blow, the three before that the smear.

| Time | Beat | What is seen | The cut out of it |
|---|---|---|---|
| 0.00 | 0 | Black. Three drum strokes, three cards, each as wide as the frame: "NINE ARMIES." as nine pairs of eyes open in the dark; "ONE KEEP." on a gold bar with the keep printed in it; "WHO STANDS?" turned inside out, lines gathering | the band drops |
| 2.25 | 6 | **Kwame, Shield of the Dawn** (blue): face, whole pose, pulls the shield back, drives it at us until it is the whole frame | the frame shatters from the shield's boss |
| 3.75 | 10 | **Kenji, Sword of the Eastern Sea** (crimson): face, whole pose, drops into the draw, gone along one white line, stands beyond it sheathing | the frame parts along the cut |
| 5.25 | 14 | **Natsu, Eye of the High Crags** (yellow, her name up the side): face, whole pose, leans into the draw, looses | the camera goes with the arrow, down into the next frame |
| 6.75 | 18 | *The Lich King* (black and ice), close: the arrow stops in his open hand, freezes, and falls in splinters | hard cut |
| 7.50 | 20 | **Malia, Herald of the Storm** (violet, three beats): face, whole pose, staff up and the sky dark, the bolt | the bolt burns the frame away from its own path |
| 8.63 | 23 | **Eirik, Red Axe of the North** (teal): face, whole pose, crouch, head over heels in the air, the fall with the axe overhead | a crack runs up the frame and the two slabs fall apart |
| 9.75 | 26 | **Asterion, Horn of the Labyrinth** (green, his name up the side, clear of his face): face, whole pose, drops into the charge and comes on | he fills the frame; in the dark the Demon Lord stands up |
| 10.88 | 29 | *The Demon Lord* (black and red), close, then closer on the horns as his wings spread behind | hard cut |
| 11.63 | 31 | **Bataar, Thunder of the Steppe** (orange, two beats): the pose, then at the gallop with the lance down | he rides across and the next colour comes in on his heels |
| 12.38 | 33 | **Jiro, Fist of the Quiet Vow** (pink): the stance, then the flurry | three more blows knock the frame off |
| 13.13 | 35 | **Itzel, Caller of the Grey Pack** (sky blue): the pose with her wolf, then the horn at her lips | the call rolls out in rings and the next frame is inside them |
| 13.88 | 37 | **Ayame, Smoke on the Rooftops** (white and red): the pose, three blades, down on one knee | smoke rolls out from her feet until the frame is dark |
| 14.63 | 39 | *The Orc Warlord* (black and green), close: his axe comes round at us until it is the frame | that blow starts the burst |
| 15.38 | 41 | The roster: twenty more heroes on one ground, 4 frames each down to 2, a giant count climbing to 70 behind them | |
| 17.63 | 47 | The rush, three frames a shot: Bataar from the left, the Lich King from the right, Eirik from above, the Orc Warlord from the right; then Kwame and the Demon Lord nose to nose, the gap shutting | the clash: a star |
| 18.38 | 49 | **LEGENDS OF THE LAST KEEP** over the keep, held 4 s: its windows light one after another, ravens cross, the banner stirs, embers rise; on the second stroke (19.88) a rule and a glint that travels along the letters | ends on the hold |

The warlords' cards are two beats:
the band stops, a low wrong chord and a gong answer, and the band comes back on a new downbeat. The build is six beats on the dominant
with a growing snare roll, two beats of drums alone, and the title on the tonic with the theme's hook once as a fanfare and a last
stroke that rings out.

## Sound

`sound.mjs` lays one of the game's own cues (`src/sfx/cues/`) on every slam, swing, blow and cut (78 in all) over the score, and levels
the film like the others. So that the hits hit, the score is shaped before the mix: the cold open and the warlords' stops well under the
band, the three groups of heroes each louder than the last, a breath of near silence before every blow, the build climbing, the rush
pulled back, and the title on top. Measured: **-19.5 LUFS, a loudness range of 7.3 LU** (version 1: 2.1), peak -3.2 dB, nothing clipped.
**It was mixed by meter, not by ear:** please listen.

## How to render it again

```bash
npm install && pip install opencv-python-headless
sh tools/intro-rollcall/make.sh     # out/intro-rollcall/rollcall-2.mp4 and sheet.jpg, about three minutes
```

- `prep.py`: cuts the art into `out/intro-rollcall/art/` (who is cast, their sizes and close shots are tables at its top).
- `music.mjs`: the score (its `BEATS` are the film's cut points).
- `film.js` / `film.html`: every frame as a function of its number, on a canvas; `render.mjs` steps it in Chromium
  (`--from`, `--to` for a part). `HEROES` holds each hero's colours and words, `ACT` their blows, `CUT` the cuts, `CUTS` the order.
- `sound.mjs`: cues, mix, level, and the join to the frames. `sheet.py`: contact sheets.

Not used, as asked: Raiden, the Iron Stag, the five portraits that are not cut-outs, and the cut-outs with slivers or straight cut edges
(warlock, wanderer, karasu, yamabushi, and from version 1's burst Vuk, Linnea and Isla; the prep also drops any speck under 1.2 % of a
figure's size). Minjun's dash strip is not used: its frames are about 100 px tall.

## What is still weak, and what I would do next

- **Two poses a hero, not animation.** Each hero now goes from the portrait to a real action pose, but there is nothing drawn between
  them, and Kwame, Natsu and Malia have no second pose at all (the shield, the arrow and the bolt carry them). One new key pose each
  (Kwame mid-slam, Natsu at full draw, Malia with the staff high) would lift those three most.
- **The flutter is a warp, not drawing.** Cloth and hair move a few pixels on a wave. It keeps the holds alive, but hand-cut pieces with
  two or three drawn positions would read as real limited animation.
- **Pose A and pose B are painted at different sizes.** The portraits are cel-toned paint; the action poses are traced from 512 px art
  and are a little flatter. In motion it reads as one style; side by side as stills the difference shows.
- **Enlarged art.** Kenji, Eirik and Asterion's close shots are about 2.2x their paintings, and Kwame's shield at full frame is soft
  for the two frames it is seen.
- **The two-beat heroes are quick.** Bataar, Jiro, Itzel and Ayame get 0.75 s each; their titles are barely readable. That is the
  acceleration asked for, but if the owner wants every title read, the last four should go back to three beats.
- **The Demon Lord's second beat** is a closer crop with red shapes spreading behind him; it reads as menace more than as wings opening.
  His wings would need cutting from his painting as their own pieces.
- **The rush** is quick single shots now, but the warlords have no charging poses, so theirs are close pictures sliding in.
- **The title's life is drawn in code** (windows, ravens as flat shapes, a glint); painted ravens would be better.
- **Version 2's new parts had one review pass**, not the three the first six heroes had.
- **The sound is unheard.** The score has dynamics by the numbers, but the balance of cues against music needs an ear.

## If the owner picks this one: cheap ideas for the next pass

Not rendered; the director asked for the branch to stay as it is.

- **The Demon Lord's second beat** (11.3 s reads as red texture). Do not enlarge the close picture. Hold the close shot and cut his two
  wings out of the full figure as ovals (as Kwame's shield is cut: `oval` in `prep.py`), then swing each out from his shoulders in three
  held steps in flat dark red behind him. Or go the other way: black frame, only his eyes and the horns' rim in red, as two flat shapes.
- **The Orc Warlord's axe** (15.2 s, the same trouble). Stop the axe at about 2.7x, where the blade still reads as a blade, and let the
  last two frames be an impact frame instead: the axe as a flat black shape on his green, then a crack from its edge into the burst.
- **Second poses for Kwame, Natsu and Malia.** The battle sheets at double size (`art-source/hero-hires/awakened/`) hold attack frames
  for all three; traced the way the showcase poses are, one frame each may be big enough for a three-frame smear. Failing that, they
  are the three worth one ChatGPT painting each (Kwame mid-slam, Natsu at full draw, Malia with the staff high), in the showcase
  poses' style at 1024 px.
