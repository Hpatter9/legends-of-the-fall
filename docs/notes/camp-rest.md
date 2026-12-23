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
  others the card has not come back from six seconds later, one at a time. A copy of what the card holds is not made again.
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
- No real phone was measured.

## In a run too (CAMP-REST 2)

The same is done on the board: on a still frame between fights (`quiet`, as a hand-over), with nothing left to hand over, one atlas the
card holds gives back its copy, one a frame (`readyStep`). An atlas about to leave the card has its copy made again first, so a fight that
draws one its record did not name finds it as before. A lost graphics context has every copy made again at once (`wakeLost`).

| Decoded pictures in memory | Before | After |
|---|---|---|
| In a fight, and the deploy after it | 176 MB | 77 MB |
| The second deploy of each of ten runs | 182 MB | 39 to 77 MB |
| The page's own process in a fight | 1,181 to 1,205 MB | 1,094 to 1,112 MB |

- What is left in a fight is the large atlases it is not known to draw (kept, never on the card) and the fight-loaded ones.
- The most held at any moment is the same: a visit's first deploy, before the card has them.
- Both builds side by side: `march-stutter` past budget 4,632 and 3,465 ms before, 3,836 and 2,879 after; `wave-delay --real` 175 frames over
  100 ms in five waves in both, no stop of 250 ms or more.
- The context lost mid-fight for a second: twelve copies had been given back, none was missing as it returned (`camplost.mjs`).
  `tools/freeze-fix/context.mjs`: six of six.

## Tried and not kept

- **The atlases taken off the graphics card too, with no run under way.** With the last fighters off as well the card went
  from 205 to 75 MB; with only the atlases off, the next board still lost 0.4 s more to long frames (434 to 834 ms), putting them back as
  it opened.
- **Every atlas woken at once as the home screen is left.** Continue's frames were worse by 0.2 s though it needed none of them.
- **The last fight's own fighters taken off as well.** 28 MB, for about 0.2 s more of handing over on the next board.
