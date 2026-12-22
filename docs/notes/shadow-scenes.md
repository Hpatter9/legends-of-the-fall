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
- **An Eidolon spoken of** rises as a shadow on the glass behind those who speak (`toldOf`).
- **The words** in the films' lettering in the dark at the foot, letter by letter, with no box and no face.

## Files

`render/shadowRules.ts` (pure: the windows, the framing, the acting, the light; `test/shadow-scenes.test.ts`), `render/shadowLands.ts` (the paper
lands), `render/shadowGl.ts` (the shaders, a small WebGL 2 canvas of its own), `render/shadowStage.ts` (a film's stage, frame by frame);
`paintedView.ts` holds it (`shadow`) and falls back to its painted panels where the phone has no WebGL 2, its graphics are taken away mid-film,
anything in the drawing faults, or it is not ready in nine seconds.

## What it costs

- **Size:** 53 KB of code (23 KB compressed); no picture, sound or film.
- **Memory:** 8 to 23 MB of pictures for the graphics card while a film plays (and its canvas), all let go as it ends (every texture made is
  counted freed, and the context dropped).
- **Speed:** the window and the outlines are worked out once and kept; a frame only lights them. The page's own work is about 13 ms a frame with
  the processor slowed four times (30 frames a second allow 33), the longest 24 ms, against about 15 (longest 46) for the painted panels.
- **What is not proved here:** this machine has no graphics card, so nothing, the painted panels included, reaches 30 frames a second on it. Drawn
  and waited for in software, one frame at 720 px wide takes 115 ms and the game's own (empty) board 89; at the 640 it is drawn at, about the
  board's. So a phone that plays a fight should play this, but that wants a real phone. A phone that falls behind (36 ms a frame) is given
  a smaller picture, a step at a time (`keepUp`).
- **Before it starts:** its shaders and figures are made ready behind the dark, one to a frame: 5 to 8 s here in software, mostly the shaders'
  first use; to be timed on a phone.

## Reduced motion, saver, offline

Reduced motion: no walking on, swaying, ring, flash or specks; each beat is a still picture, its words whole. The battery saver: a 450 px picture
and half the specks. Offline: all six play with the server stopped (`tools/shadow-scenes/offline.mjs`).

## Tools

`node tools/shadow-scenes/shots.mjs` (stills of each beat; `sheet.py` lays them out), `clip.mjs` (a film written as an mp4, a frame at a time by the
player's own clock), `measure.mjs` (the cost on a slowed phone; `--style=painted` for the old), `offline.mjs`. The six: `bond:knight|peasant:1`,
`awaken:knight`, `intro:undead`, the battle on the bridge (`bridgeBlades`), Nivra's prologue, `form:demonLord`. Clips in
`docs/samples/shadow-scenes/` on the branch.
