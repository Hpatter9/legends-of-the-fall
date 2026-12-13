# CASTLE-TAP: a tap on the middle of a build row

The report, from an earlier play-through: on the Castle tab, in KEEP-MAP 4's build drawer (an open plot's "+"), at 412 x 915 in a phone
emulator, a touch on the middle of a row fired no click, while its edges and its button worked.

## What was found: not reproduced. No fault on a phone's touch, and nothing changed in the game

On main at 0.760.0, with the mobile emulation (`isMobile`, a touch screen, a ratio of 2.625) at 412 x 915, 393 x 852 and 360 x 780,
and real touch events (Playwright's `touchscreen.tap`, and a raw start and end of the browser's own touches, CDP
`Input.dispatchTouchEvent`):

- **The middle of every row** opens the building's card. The event trace of a tap on the middle is `pointerdown`, `touchstart`,
  `pointerup`, `touchend`, `click`, all on the row's own text (`small.omLine`), none of them stopped or turned aside (`defaultPrevented`
  false throughout). What lies under the middle (`elementFromPoint`) is the row itself at every size.
- **A grid of taps over each row**, 15 points from 10% to 90% across and 20% to 80% down: 60 taps a size, none missed.
- **A finger that slides as it taps:** 4, 9 or 12 px is still a tap; 16 px is not, and that is the browser's own limit for any
  button: the drawer's plain Close button behaves the same way. A press held for half a second is still a tap.
- **A tap during the drawer's slide.** The drawer slides up in 0.26 s (`omDrawerUp`). A tap aimed at where a row will come to rest
  can miss in that time, because the row is not there yet. From 200 ms on, every tap opens the card. A finger cannot aim at a row
  before the row has arrived.
- **Nothing lies over the drawer.** The map's pan and pinch listen on its own canvas only (`KeepMapView`, `touch-action: none` on the
  map, not the drawer). The drawer pages by its button, not by a swipe. The popup guard (`popupGuard.ts`) leaves the drawer alone:
  the player opened it (`data-asked`).
- **The row is one button**, its whole box. There has never been a Build button inside a row: not in the first keep map (0.647)
  and not since KEEP-MAP 4 (0.670). "Its button" in the report was most likely the building card's Build.

So the report is an emulator artefact, or the old page. In a desktop browser's device mode, a mouse that moves a little while pressed
is a touch that moves, and a click begun before the drawer settled lands on nothing. Neither is the row's middle, and neither
happens to a finger tapping a row it can see.

## The other lists, by the same script

The only list that turns its pages by a swipe is the War Council's grid of heroes (PARTY-LINE 2). It turns on a sideways move of more
than 8 px, so a tap is not a swipe. The quest board, the Reliquary and the build drawer page by buttons, and the road page's map pans
on its own canvas. A tap on the middle of every target of each:

| Screen | Targets | Taps a size | Missed |
| --- | --- | --- | --- |
| Castle build drawer (rows; the card opening checked) | 4 | 8 | 0 |
| War Council's grid (every tile of every page, the page turned by its arrow) | 18 | 36 | 0 |
| Quest board (papers) | 6 | 12 | 0 |
| Road page (its choices) | 1 | 2 | 0 |
| Reliquary (sockets and relics) | 8 | 16 | 0 |

At 412 x 915, 393 x 852 and 360 x 780: none missed. (The council's pages beyond the first sit beside it, off the screen; the tool
turns to each before it taps.)

## The tool

`node tools/castle-tap/taps.mjs [--sizes 412,393,360] [--screens castle,council,quests,road,reliquary] [--prove]` (after
`npm run web`). For each target, it reads what lies under its middle, taps there both ways and checks the tap's click reached the
target. For the castle's rows it also checks the card opened. Elsewhere the click is caught at the target and stopped, so the screen
holds for the next tap. It fails on a missed tap or a page error.

`--prove` checks the tool itself: it lays a clear layer over the middle of each target, as an overlay that swallowed taps would be.
Every tap is then reported missed (castle 8 of 8, quests 12 of 12 at 412 x 915) and the run fails.

## Checks run

- `node tools/castle-tap/taps.mjs`: every tap on a middle landed, at the three sizes.
- `node tools/castle-tap/taps.mjs --sizes 412 --screens castle,quests --prove`: fails as it should, 20 of 20 taps missed.
- The probes above: the event trace, the 15-point grid, the sliding finger, the held press and the taps during the slide.
- `npm test` (the full suite): 3,686 of 3,686 pass. `npx tsc --noEmit`: clean.

No rule was added to the game, so there is no new test in `test/`. Nothing in `src/` changed.
