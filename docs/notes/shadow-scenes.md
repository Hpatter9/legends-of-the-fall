# SHADOW-SCENES: the scripted scenes as a live shadow play (a trial)

The owner loves the shadow-play films (`intro-shadow.md`) and asked for every cinematic to be made that way. 334 scripted scenes are too many, and
too heavy, as video, so this draws the same look live, in the painted scenes' player: the same scripts, director (`sim/cineDirector.ts`), clock
(`render/sceneClock.ts`), music, taps and Skip. **It is off** behind its own setting: Settings, Developer, "Shadow play scenes"
(`Settings.shadowScenes`; `__game.scenes.style = 'shadow'` for tools). Six films were judged; the rest follow only on the owner's yes, though
every scripted scene already plays in it when the setting is on.

## What is drawn

- **The window.** Each land and painted place has its own leading and colours (`LAND_LOOK`: scales, diamonds, hexagons, a web, a maze, blocks,
  shards), each pane coloured from the land's own painting at its middle. It is lit from one place, pane by pane, as the film opens; a burst
  (a flash, a smash cut, an awakening) sends a ring of light out through the panes; `darken` puts some of them out.
- **The land** in black paper on the horizon (`shadowLands.ts`, drawn in code: pines, graves, tents, a torii, a volcano, arches...), hazed, so that
  what stands before it is the blackest thing in the picture.
- **The figures act.** Whole figures are cut from their own battle sheets, which every hero and foe has: they walk on, turn (edge on, as paper
  does), strike, cast, are hurt, kneel and fall, as the script's acts say, each frame melting into the next. Where the script has them only stand,
  they act of themselves (`gestureAt`, `opening`): those on the stage walk on as the film opens, the one speaking steps up and raises what they
  carry, a shout is a blow at the air, and the others turn to them. An army's opening has its soldiers marching across behind.
- **Close-ups** are cut from the paintings, pierced where the painting is light, so the glass shows through as in a stencil; pushed up past their
  mark and back, breathing, leaning into what they say, foes with burning eyes (`EYES`, set by eye for all 28 painted foes). None is held through
  a long line: after 2.5 s (3.3 for a boss) the picture goes back to the stage and the line is acted (`keepsClose`).
- **What is spoken of is seen** (`toldOf`): an Eidolon rises as a shadow on the glass behind those who speak, moving as it does in its own fight; a letter
  hangs there and is written line by line.
- **A land with nobody in it** still moves: the sun goes down behind it and rooks go over, near and far.
- **The words** in the films' lettering in the dark at the foot, letter by letter, with no box and no face.

## Files

`render/shadowRules.ts` (pure: the windows, the framing, the acting, the light; `test/shadow-scenes.test.ts`), `render/shadowLands.ts` (the paper
lands), `render/shadowGl.ts` (the shaders, a small WebGL 2 canvas of its own), `render/shadowStage.ts` (a film's stage, frame by frame);
`paintedView.ts` holds it (`shadow`) and falls back to its painted panels where the phone has no WebGL 2, its graphics are taken away mid-film,
anything in the drawing faults, or it is not ready in nine seconds.

## What it costs (measured on the six, 2026-12-22)

- **Size:** 58 KB of code (24 KB compressed); no picture, sound or film.
- **Memory:** 8 to 20 MB of pictures for the graphics card while a film plays (and its canvas), all let go as it ends: every texture made is
  counted freed, the context dropped, and the page's own memory level from film to film.
- **The page's own work** with the processor slowed four times: 9 to 11 ms a frame, 12 to 18 at the 95th in a hundred, 33 the longest (30 frames a
  second allow 33). The painted panels, on two films: 15 a frame, 46 the longest.
- **30 frames a second is not proved.** This machine has no graphics card and draws by its processor: the shadow play ran at 9 to 13 frames a second on it,
  with its picture already made small, and the painted panels at 10 to 11. One frame drawn and waited for: 115 ms at 720 px wide, 61 at 540 (the
  play uses 640), against 89 for the game's own empty board. So a phone that plays a fight should play this; only a real phone can say.
  One that falls behind (36 ms a frame) is given a smaller picture, a step at a time (`keepUp`).
- **The dark before it starts** is the weak point: 3 to 8 s here, mostly the shaders' and paintings' first use, drawn in software. To be timed on a phone;
  past nine seconds the film plays in the painted panels.

## Reduced motion, saver, offline

Reduced motion: no walking on, swaying, ring, flash or specks; each beat is a still picture, its words whole. The battery saver: a 450 px picture
and half the specks. Offline: all six play with the server stopped (`tools/shadow-scenes/offline.mjs`).

## Tools

`node tools/shadow-scenes/shots.mjs` (stills of each beat; `sheet.py` lays them out), `clip.mjs` (a film written as an mp4, a frame at a time by the
player's own clock, with its music and cues laid under by `mix.py`), `measure.mjs` (the cost on a slowed phone; `--style=painted` for the old), `offline.mjs`. The six the director
asked for: a quest's opening (`bridgeBlades`), a battle's end (`clear:undead`), two people talking (`bond:knight|peasant:1`), a letter (Vaelkhar's
prologue), a land with nobody in it (the first two written shots of `opening`), a boss (`form:demonLord`); and an awakening and an army's march. Clips in
`docs/samples/shadow-scenes/` on the branch.

## Weak, honestly

- Seen from the front, a hero's painting has no face as a shadow; the pierced light shows armour better than features.
- The knight is a lump beside his shield in his standing pose; he reads once he moves.
- Two figures stand close together in a two-shot, and their outlines touch.
- The clips' sound was mixed by numbers and never heard.
