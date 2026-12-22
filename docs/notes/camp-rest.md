# CAMP-REST: what is let go at the camp

The effect atlases (nine of the ten painted spell sheets, the four core Blender ones and the two glows) were held decoded from the first
minute for good, about 150 MB of pixels, and again on the graphics card after a fight, though the camp draws none of them. An app put away
holding that much is one of the first a phone short of memory closes.

## The rule

`src/render/campRestRules.ts` (pure), carried out by `restArt.ts`, `texReady.ts` (`restFighters`) and `main.ts` (`restSoon`, `restAtCamp`).

- After ten seconds at the camp with no fight behind it, **each atlas is held once at the most**. One the graphics card has gives back its
  copy in memory; the board goes on drawing it from the card, so Continue finds it there.
- One the card has not rests altogether, unless a run saved in any slot would use it in its next fight (KEEP-LEAN's record).
- An older fight's fighters leave the card, and with no run under way the fight-loaded Blender atlases are given up.
- The packed files are kept (6 MB for them all), so waking needs no connection.
- As the home screen is left, what the fight ahead needs and the card has not is decoded again at once, off the page's own thread. The
  spare copies come back from six seconds later, one at a time.
- One still at rest is "not loaded yet" to the effects, which keep their older look, as on a first visit. It is never drawn blank. A lost
  graphics context, or the card's own tidying, is told by the card holding another object than the one it had.
- The ultimates' kit (4 MB) never rests: its picture is drawn on the page's own canvases.

`test/camp-rest.test.ts` holds the budget (`CAMP_BUDGET_MB`): 4 MB before any fight with no run under way, 150 MB at the most, in memory and
on the card together.

## Measured (`tools/fix-speed/camprest.mjs`, 393x852, CPU x4)

| Decoded pictures in memory | Before | After |
|---|---|---|
| The camp, before any run | 178 MB | 27 MB |
| The camp, a run under way | 182 MB | 30 MB |
| The camp, the run over | 182 MB | 27 MB |
| The camp after each of ten runs in a row | 182 MB | 27 MB |
| The most held at any time | 182 MB | the same, near enough (176 MB) |

- The page's own process at a camp with a run under way: 1,225 MB before, 1,074 MB after. On the graphics card: the same, 198 to 235 MB.
- Both builds side by side, the middle of seven (`--again 7`), time beyond 50 ms in the frames once the board is up: Continue 867 ms before
  and after, a new run's board 850 and 733 ms, its fight 2,117 and 2,183 ms.
- `tools/march-stutter/measure.mjs`: past budget 2,814 ms before, 2,854 after. `tools/wave-delay/delays.mjs --real`: no stop of 250 ms or
  more, 176 and 175 frames over 100 ms in five waves.
- `tools/fix-speed/camplost.mjs` reads every atlas back off the card, whole, after Continue, after the context is lost at the camp and as
  Continue is pressed, and after a new run with the server stopped.
- **A fight holds as much as it did.** Nothing here lowers the most the game holds while one is on. No real phone was measured.

## Tried and not kept

- **The atlases taken off the graphics card too, with no run under way.** With the last fighters off as well the card went
  from 205 to 75 MB; with only the atlases off, the next board still lost 0.4 s more to long frames (434 to 834 ms), putting them back as
  it opened.
- **Every atlas woken at once as the home screen is left.** Continue's frames were worse by 0.2 s though it needed none of them.
- **The last fight's own fighters taken off as well.** 28 MB, for about 0.2 s more of handing over on the next board.
