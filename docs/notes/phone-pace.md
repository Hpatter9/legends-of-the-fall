# PHONE-PACE: the game on the owner's own phone

The owner, playing 0.829.0 from the store on a Galaxy S24 Ultra (a very sharp screen, 120 Hz): "it feels a little sluggish ... the fight and the choosing the heros
screen". No phone was measured: everything here was read on a computer with no graphics card, at that phone's size and sharpness.

## What it was not

The six battle effects of 0.827.0. The same fights, stepped by hand (`tools/phone-pace/fightcost.mjs`), cost the same a frame in 0.822.0, 0.825.0, 0.826.0,
0.827.0 and 0.829.0, and take as long to the second: the held beats add next to nothing to a fight.

## What it was

| | Before | Now |
|---|---|---|
| The board drawn behind a new game's king's pick and chapel, where nobody sees it | every frame, 1236x2676 | not at all |
| The chapel opening, CPU x4: the middle and the longest wait between frames | 53 and 295 ms | 6 and 130 ms |
| The chapel at rest, the same, and the page's busy share | 49 and 62 ms, all of it | 6 and 14 ms, a third |
| Windows being lit: the middle and the longest wait | 59 and 207 ms | 13 and 100 ms |
| Changes of drawing target a frame, a fight with four merged heroes | 16.8 | 0 |

- **The unseen board** (`StageAsk.behind`, `coolRules.ts`; `stageRate` in `main.ts`). The lost battle's last board went on being drawn under both pages. The loop now rests
  there, and says so to the watch that restarts a dead loop (`loop.frameAt`): without that the watch loaded the page again after ten seconds or so.
- **The board under a scene** (a talk, a cinematic: `#cutscene`) is drawn 12 times a second, as under any screen that covers it, and not 60 beside the scene's own 60.
- **The chapel's glass** (`chapelGlass.ts`) is drawn by the Heroes page's worker (`glass.js`), not on the thread that answers taps. Where there is no worker, or it fails
  or falls silent for six seconds, the page draws the windows itself as before. A window being lit is put together on pictures kept from frame to frame.
- **Merged heroes** (`lookSprite.ts`). The rim and the richer tones of a merged hero were two filters, and a blow's light a third. For each, the graphics card leaves the
  screen, draws the fighter apart, and takes the whole screen up again; a phone's card copies the full picture out and in each time. They are now worked out as the picture
  is drawn, by a batch shader of the game's own (`wear`). Pixi's internals it leans on: `SpritePipe._initGPUSprite` and `DefaultBatcher.packQuadAttributes`; look at both when
  Pixi is updated.

**One thing looks different**: Pixi draws a filter's picture at one pixel a point whatever the screen's sharpness, so every merged hero, and the light on a struck fighter, was
drawn at a third of the sharpness of the rest. They are now as sharp as the first rank's. The colours are the same.

## Measuring again

- `node tools/phone-pace/newgame.mjs [--own] [--cpu 4]`: a new game's parts, one after another (`--own` skips the lost battle). `ROOT=` another build.
- `node tools/phone-pace/fightcost.mjs [--army orcs] [--stage 6] [--draw] [--off freeze,...]`: one fight's cost a frame, and how fast it runs.

Not changed: a new game's fights run at x1 until seven army stars are won (`speedLock.ts`), which may feel slow by itself; that is the owner's to decide.
