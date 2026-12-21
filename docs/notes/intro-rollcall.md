# INTRO-ROLLCALL: a hero roll call, cut on the beat (a video sample)

**The cut:** [`intro-rollcall.mp4`](../samples/intro-rollcall/intro-rollcall.mp4) (720x1280, 24 fps, 22.63 s, H.264 yuv420p and AAC,
faststart, 7.6 MB), its contact sheet at 8 frames a second [`intro-rollcall-sheet.jpg`](../samples/intro-rollcall/intro-rollcall-sheet.jpg),
the first three heroes frame by frame (`intro-rollcall-cuts.jpg`), and the first look test (`look-test.mp4`). **A sample only:** it is not wired into the game and `src/films/intro.mp4` is untouched.

The owner found the current intro "boring and flat", "too much slideshow", and dislikes a painting drifting under a camera. So this cut
has two rules. **A figure never drifts or zooms:** it holds a pose, snaps to another, smears and hits, and what moves between are cuts,
shapes and type. **And every hero acts, pose to pose:** pose A is the portrait, pose B is a real action pose from the game's own
showcase art (Eirik in mid-leap, Kenji in the draw and then sheathing, Asterion in the charge, Bataar at the gallop, Jiro's flurry,
Itzel with the horn to her lips, Ayame on one knee). There is no screen shake, and impact frames vary (inverted shapes, colour cards,
ink splashes, a bolt, speed lines).

The director's notes on the look test shaped this pass: the action poses as whole figures, cloth and hair moving in every hold,
the pace quickening (four beats a hero, then three, then two), Kwame's shield driven at the viewer as its own piece, Kenji's halves
never showing their own edges, and names kept clear of the weapon.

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
- **The warlords** (`src/art/cine/foe-*.webp`) are cut to ink: black, with only their brightest paint kept, in one colour each.
- **The keep** (`src/art/cine/key-last-keep.webp`) is cut to a six-tone poster. It does not move.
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
| 0.00 | 0 | Black. Three drum strokes, three cards: "NINE ARMIES." / "ONE KEEP." (a gold bar) / "WHO STANDS?" (turned inside out), lines gathering | the band drops |
| 3.00 | 8 | **Kwame, Shield of the Dawn** (blue): face, whole pose, pulls the shield back, drives it at us until it is the whole frame | the frame shatters from the shield's boss |
| 4.50 | 12 | **Kenji, Sword of the Eastern Sea** (crimson): face, whole pose, drops into the draw, gone along one white line, stands beyond it sheathing | the frame parts along the cut |
| 6.00 | 16 | **Natsu, Eye of the High Crags** (yellow): face, whole pose, leans into the draw, looses | the camera goes with the arrow into the next frame |
| 7.50 | 20 | *The Lich King* (black and ice): the arrow stops dead in front of him, freezes, falls in splinters | hard cut |
| 8.25 | 22 | **Malia, Herald of the Storm** (violet, three beats): face, whole pose, staff up and the sky dark, the bolt | the bolt burns the frame away from its own path |
| 9.38 | 25 | **Eirik, Red Axe of the North** (teal): face, whole pose, crouch, the leap with the axe overhead, the fall | a crack runs up the frame and the two slabs fall apart |
| 10.50 | 28 | **Asterion, Horn of the Labyrinth** (green): face, whole pose, drops into the charge and comes on | he fills the frame; in the dark the Demon Lord stands up |
| 11.63 | 31 | *The Demon Lord* (black and red) | hard cut |
| 12.38 | 33 | **Bataar, Thunder of the Steppe** (orange, two beats): the pose, then at the gallop with the lance down | he rides across and the next colour comes in on his heels |
| 13.13 | 35 | **Jiro, Fist of the Quiet Vow** (pink): the stance, then the flurry | three more blows knock the frame off |
| 13.88 | 37 | **Itzel, Caller of the Grey Pack** (sky blue): the pose with her wolf, then the horn at her lips | the call rolls out in rings and the next frame is inside them |
| 14.63 | 39 | **Ayame, Smoke on the Rooftops** (white and red): the pose, three blades, down on one knee | smoke rolls out from her feet until the frame is dark |
| 15.38 | 41 | *The Orc Warlord* (black and green) | hard cut |
| 16.13 | 43 | The roster: twenty more heroes on one ground, 4 frames each down to 2, a count climbing to 70 | |
| 18.38 | 49 | The rush: heroes and warlords on two sides of a slanted split, closing in three steps; then Kwame and the Demon Lord face to face, the gap shutting | the clash: a star |
| 19.13 | 51 | **LEGENDS OF THE LAST KEEP** over the keep, held 3.5 s; on the second stroke (20.63) a glint and a rule | ends on the hold |

A two-beat hero's name rides over the first frames of the cut, so it is up for about half a second. The warlords' cards are two beats:
the band stops, a low wrong chord and a gong answer, and the band comes back on a new downbeat. The build is six beats on the dominant
with a growing snare roll, two beats of drums alone, and the title on the tonic with the theme's hook once as a fanfare and a last
stroke that rings out.

## Sound

`sound.mjs` lays one of the game's own cues (`src/sfx/cues/`) on every slam, swing, blow and cut (69 in all), mixes them with the score,
and levels the film like the others: -19.6 LUFS, peak -5.3 dB (the current intro is -19.2 LUFS). **It was mixed by meter, not by ear:**
please listen.

## How to render it again

```bash
npm install && pip install opencv-python-headless
sh tools/intro-rollcall/make.sh     # out/intro-rollcall/rollcall.mp4 and sheet.jpg, about two minutes
```

- `prep.py`: cuts the art into `out/intro-rollcall/art/` (who is cast, their sizes and close shots are tables at its top).
- `music.mjs`: the score (its `BEATS` are the film's cut points).
- `film.js` / `film.html`: every frame as a function of its number, on a canvas; `render.mjs` steps it in Chromium
  (`--from`, `--to` for a part). `HEROES` holds each hero's colours and words, `ACT` their blows, `CUT` the cuts, `CUTS` the order.
- `sound.mjs`: cues, mix, level, and the join to the frames. `sheet.py`: contact sheets.

Not used, as asked: Raiden, the Iron Stag, the five portraits that are not cut-outs, and the cut-outs with slivers (the prep also drops
any speck under 1.2 % of a figure's size).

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
- **The rush** is the least finished part: figures the right way up, stepping in.
- **The title's hold** is still but for embers.
- **The sound is unheard.** The score has dynamics by the numbers, but the balance of cues against music needs an ear.
