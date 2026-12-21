# INTRO-ROLLCALL: a hero roll call, cut on the beat (a video sample)

**The cut:** [`intro-rollcall.mp4`](../samples/intro-rollcall/intro-rollcall.mp4) (720x1280, 24 fps, 23.75 s, H.264 yuv420p and AAC,
faststart, 7.9 MB), its contact sheet at 8 frames a second [`intro-rollcall-sheet.jpg`](../samples/intro-rollcall/intro-rollcall-sheet.jpg),
and the first look test (`look-test.mp4`). **A sample only:** it is not wired into the game and `src/films/intro.mp4` is untouched.

The owner found the current intro "boring and flat", "too much slideshow", and dislikes a painting drifting under a camera. So this cut
has one rule: **a figure never drifts.** It holds a pose, snaps to another, smears and hits. What moves between the holds are cuts,
shapes and type. There is no screen shake, and no two impact frames in a row are the same (inverted shapes, colour cards, ink splashes,
a bolt, speed lines).

## One style

- **Figures:** the game's painted cut-outs (`src/art/heroes/<id>-portrait.webp`), each scaled once to the size it is shown at, its paint
  flattened to cel tones, and a heavy ink line laid round it at the film's own pixels, so the line is crisp whatever the painting's
  size. Each star is cut twice: whole, and close on the face.
- **Worlds:** flat colour, a slab of a second tone, halftone dots, the hero's first letter huge behind, speed lines that boil every
  third frame. A hard flat shadow behind the figure. No painted backgrounds.
- **The small showcase poses** (`art-source/ult-showcase/`: the iaido crouch, the leap, the gallop, the charge) are only ever shown
  as flat shapes, so they stay sharp. No pixel battle sprites anywhere.
- **The warlords** (`src/art/cine/foe-*.webp`) are cut to ink: black, with only their brightest paint kept, in one colour each.
- **The keep** (`src/art/cine/key-last-keep.webp`) is cut to a six-tone poster. It does not move.
- **Type:** the game's own fonts. Alegreya Sans Black Italic for names (the game ships its 400 and 700; the 900 is in the same
  package), Cinzel Decorative for the warlords and the title. All words sit inside the middle 590 px, which is what the page shows of a
  film on a 393x852 phone (`object-fit: cover`).

## The beat sheet

The score is the game's main theme, set for this film by the game's own generator (`tools/intro-rollcall/music.mjs` on
`tools/epic-music/`): D minor, 160 beats a minute, so at 24 frames a second **a beat is exactly 9 frames and a bar 36**. A hero's bar
is four beats: **the face and the name; the whole pose, the title and a glint; the wind-up; the blow.** The blow makes the cut.

| Time | Beats | What is seen | The cut out of it |
|---|---|---|---|
| 0.00 | 0 to 8 | Black. Three drum strokes, three cards: "NINE ARMIES." / "ONE KEEP." (a gold bar) / "WHO STANDS?" (turned inside out), lines gathering | the band drops |
| 3.00 | 8 | **Kwame, Shield of the Dawn** (blue): pulls the shield back, drives it forward | the frame shatters from the shield |
| 4.50 | 12 | **Kenji, Sword of the Eastern Sea** (crimson): sinks, is gone along one white line | the frame parts along the cut |
| 6.00 | 16 | **Natsu, Eye of the High Crags** (yellow): leans into the draw, looses | the camera goes with the arrow into the next frame |
| 7.50 | 20 | *The Lich King* (black and ice): the arrow stops dead in front of him, freezes, and falls in splinters | hard cut |
| 8.25 | 22 | **Malia, Herald of the Storm** (violet): lifts the staff, the sky goes dark, the bolt comes down | the bolt burns the frame away from its own path |
| 9.75 | 26 | **Eirik, Red Axe of the North** (teal): leaps out of the top of the frame, comes down axe first | a crack runs up the frame and the two slabs fall apart |
| 11.25 | 30 | **Asterion, Horn of the Labyrinth** (green): lowers his horns and charges down the lens | he fills the frame; in the dark the Demon Lord stands up |
| 12.75 | 34 | *The Demon Lord* (black and red) | hard cut |
| 13.50 | 36 | **Bataar, Thunder of the Steppe** (orange): the horse rears, comes down running | he rides across and the next colour comes in on his heels |
| 15.00 | 40 | **Ayame, Smoke on the Rooftops** (white and red): drops low, three blades leave her hand | smoke rolls out from her feet until the frame is dark |
| 16.50 | 44 | *The Orc Warlord* (black and green) | hard cut |
| 17.25 | 46 to 52 | The roster: twenty more heroes on one ground, 4 frames each down to 2, a count climbing to 70 | |
| 19.50 | 52 to 54 | The rush: heroes and warlords on two sides of a slanted split, closing in three steps; then Kwame and the Demon Lord face to face, the gap shutting | the clash: a star |
| 20.25 | 54 | **LEGENDS OF THE LAST KEEP** over the keep, held 3.5 s; on the second stroke (21.75) a glint and a rule | ends on the hold |

The warlords' cards are two beats, not four: the band stops, a low wrong chord and a gong answer, and the band comes back on a new
downbeat. The build is six beats on the dominant with a growing snare roll, two beats of drums alone, and the title on the tonic with
the theme's hook once as a fanfare and a last stroke that rings out.

## Sound

`sound.mjs` lays one of the game's own cues (`src/sfx/cues/`) on every slam, swing, blow and cut (63 in all), mixes them with the score,
and levels the film like the others: -19.6 LUFS, peak -6.3 dB (the current intro is -19.2 LUFS). **It was mixed by meter, not by ear:**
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

- **Nothing inside a figure moves.** Hair, cloaks and weapon arms are not separated, so a hold is a true still but for the lines. With
  time: cut the shield, the sword arm, a cloak and a ponytail from three or four of the stars by hand and give each two or three drawn
  positions. With new art: one real key pose per blow (Kwame mid-slam, Natsu at full draw, Malia with the staff high) would lift it most.
- **The older heroes are enlarged.** Kenji, Eirik and Asterion come from 512-wide paintings, so their close shots are about 2.2x and
  show some crunch in the armour. The newer four hold up. Repainted at 1024 they would match.
- **The blows are shapes, not drawing.** Smears are the figure's shape repeated in flat colour; a hand-drawn smear frame each would
  read more like animation.
- **The roster's burst is too quick to read names**, on purpose; it could run a bar longer if the owner wants faces to register.
- **The rush** is the least finished part: figures the right way up, stepping in. It wants running poses that do not exist.
- **The title's hold** is still but for embers; fine for a title card, but it is 3.5 s of it.
- **The sound is unheard.** The score has dynamics by the numbers, but the balance of cues against music needs an ear.
