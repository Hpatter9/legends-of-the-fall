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
- **The figures act.** On the stage they are cut from their own battle sheets, which every hero and foe has, light let through them (the armour's edge,
  a belt, a blade), a person's face black but for the eye's glint, each standing in the most upright of its idle frames: they walk on, turn (edge on, as paper
  does), strike, cast, are hurt, kneel and fall, as the script's acts say, each frame melting into the next. Where the script has them only stand,
  they act of themselves (`gestureAt`, `opening`): those on the stage walk on as the film opens, the one speaking steps up and raises what they
  carry, a shout is a blow at the air, and the others turn to them. An army's opening has its soldiers marching across behind.
- **One alone is cut from their painting** (the sheets' figures are squat, the paintings' tall), pierced where the painting is light, as a stencil is, in three
  framings: whole, from the waist, the face (`Cut`, `cutOf`), moved between and never still. A talk changes its view inside a line, and no two lines
  running begin alike (`seatOf`): the stage, the speaker alone, the pair. Whoever is walking, striking or falling is seen on the stage. A white figure
  (Duchess, a robe) is lit at its edges only (`WHITE`), or its coat would be a hole. A painting cut off straight at its side is torn there. Foes'
  eyes burn (`EYES`), and heads a weapon stands higher than are set by eye (`HEADS`).
- **Light between two**: nobody on the stage stands over another, and a pair keeps a hand's breadth between them (`spread`, `GAP`).
- **What is spoken of is seen** (`toldOf`): an Eidolon rises as a shadow on the glass behind those who speak, moving as it does in its own fight; a letter
  hangs there and is written line by line.
- **A land with nobody in it** still moves: the sun goes down behind it and rooks go over, near and far.
- **The words** in the films' lettering in the dark at the foot, letter by letter, with no box and no face.

## Files

`render/shadowRules.ts` (pure: the windows, the framing, the acting, the light; `test/shadow-scenes.test.ts`), `render/shadowLands.ts` (the paper
lands), `render/shadowGl.ts` (the shaders, a small WebGL 2 canvas of its own), `render/shadowStage.ts` (a film's stage, frame by frame);
`paintedView.ts` holds it (`shadow`) and falls back to its painted panels where the phone has no WebGL 2, its graphics are taken away mid-film,
anything in the drawing faults, or its first window is not ready in four seconds.

**The start.** The film begins on its glass at once (`load`): the panes' colours are a thumbnail of each land kept in the code (`shadowTints.ts`, 13 KB, written by
`tools/shadow-scenes/tints.py`). All else is made as it plays (`rest`), what is wanted first made first, a figure cut a band at a time (`BAND`); one that comes
late rises on to the stage.

## What it costs (measured on the six, 2026-12-22)

- **Size:** about 80 KB of code, 13 KB of it the lands' colours; no picture, sound or film.
- **Memory:** 8 to 20 MB of pictures for the graphics card while a film plays (and its canvas), all let go as it ends: every texture made is
  counted freed, the context dropped, and the page's own memory level from film to film.
- **The page's own work** with the processor slowed four times: 9 to 11 ms a frame, 12 to 18 at the 95th in a hundred, 33 the longest (30 frames a
  second allow 33). The painted panels, on two films: 15 a frame, 46 the longest.
- **30 frames a second is not proved.** This machine has no graphics card and draws by its processor: the shadow play ran at 9 to 13 frames a second on it,
  with its picture already made small, and the painted panels at 10 to 11. One frame drawn and waited for: 115 ms at 720 px wide, 61 at 540 (the
  play uses 640), against 89 for the game's own empty board. So a phone that plays a fight should play this; only a real phone can say.
  One that falls behind (36 ms a frame) is given a smaller picture, a step at a time (`keepUp`).
- **The dark before it starts** is now 0.1 to 0.45 s at this machine's full speed, 1 to 2.5 s slowed four times. While figures are cut, the longest wait between two frames
  is 0.3 to 0.5 s slowed (it was 1.6 before they were cut in bands), against 0.1 to 0.2 at other times; to be watched on a phone.

## Reduced motion, saver, offline

Reduced motion: no walking on, swaying, ring, flash or specks; each beat is a still picture, its words whole. The battery saver: a 450 px picture
and half the specks. Offline: all six play with the server stopped (`tools/shadow-scenes/offline.mjs`).

## Tools

`node tools/shadow-scenes/shots.mjs` (stills of each beat; `sheet.py` lays them out), `clip.mjs` (a film written as an mp4, a frame at a time by the
player's own clock, with its music and cues laid under by `mix.py`), `measure.mjs` (the cost on a slowed phone; `--style=painted` for the old), `offline.mjs`. The six the director
asked for: a quest's opening (`bridgeBlades`), a battle's end (`clear:undead`), two people talking (`bond:knight|peasant:1`), a letter (Vaelkhar's
prologue), a land with nobody in it (the first two written shots of `opening`), a boss (`form:demonLord`); and an awakening and an army's march. Clips in
`docs/samples/shadow-scenes/` on the branch.

## Every scene looked over

`node tools/shadow-scenes/audit.mjs` plays all 357 scripted scenes, stops at three moments of every line, and lists anybody missing, standing over another or off
the edge, a head cut by the top, and words out of their place; `stills.py` lays a still of each on sheets for the eye. The last whole run (357 films, 5,247 views)
found ten faults, all awakened pictures whose close view stood on the weapon and not the face; their heads are now set by eye (`AWAKE_HEADS`), and the 70 awakenings
run again gave none.

**Who has no painting to be cut**, and is always the stage figure: the five Mythics (Vael, Astrax, Ilyra, Orrun, Nyxara: their paintings have their own
ground), five Eidolons (Nivra, Voltara, Gorm, Aurelan, Vaelkhar: a sun is painted behind them; their battle sheets move instead), and two foes, the pack's black wolf
(`packBlack`) and the clan's brute (`clanBrute`).

## Weak, honestly

- Close to, the most crowded paintings (the Barbarian, the Siege Bot, the Juggernaut) are hard to read.
- The clips' sound was mixed by numbers and never heard.
