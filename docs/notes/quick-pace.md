# Quick pace: every fight speed half a step faster

The owner: "lets make our x1 speed increase to 1.5 speed", then "x2 should be 2.5x and 3x should be 3.5 amount so they all feel a little fast."

| Button | Before | Now | A fight takes | Time to cast, against before |
| --- | --- | --- | --- | --- |
| ×1 | 1 | 1.5 | a third less | a third less |
| ×2 | 2 | 2.5 | a fifth less | a fifth less |
| ×3 | 3 | 3.5 | a seventh less | a seventh less |

(`PACES` in `src/ultShowRules.ts`. A spell already being aimed slows the fight to a quarter of whatever it runs at, as before.)

## What did not change

- The button and Settings still say ×1, ×2 and ×3; the saved setting is still 1, 2 or 3; ×2 and ×3 open as they did (`speedLock.ts`, `autoReplay.ts`).
- What happens in a fight. The simulation never reads the speed. One fight run at all three ended on the same tick with the same health left.
- An ultimate's full show and an Eidolon's full call: always the fight's own clock (the owner's rule).
- How long a freeze or a slow beat on a big hit lasts: `fx.beatPace` takes the added speed back out of them.
- The lost first battle where it was timed to be read: while a deed is asked, and in the last stand, it keeps its own clock (`fallCalm`). The rest of it
  runs at ×1's new pace.

Spell sounds are timed to the real pace; how much blows are hushed still goes by the button.

## Measured

`node tools/phone-pace/fightcost.mjs --secs 90 --stage 6 --speed 1|2|3`, the game's own work a frame (mean and 95th in a hundred, ms; a frame at 60 a
second has 16.7): ×1 2.1 and 3.4, ×2 2.4 and 4.1, ×3 2.9 and 4.7. 0.827.0 at ×3's old pace: 2.8 and 4.1. No real phone was measured.
`node tools/the-fall/play.mjs guided`: the lost first battle plays through as it should.
