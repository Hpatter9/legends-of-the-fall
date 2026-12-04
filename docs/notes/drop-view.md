# DROP-VIEW: a won fight's drops kept clear of the HUD and the wave's card

A follow-up to RUNE-FLOOR (`docs/notes/rune-floor.md`). A rune a fallen foe drops hangs over that foe's tile and rides with it (RUNE-FLOAT
2). After a win, the victory's camera draws back over the whole board. A foe that fell at the far end of the field, where the foes come
from, then leaves its tile at the top of the screen. Its drops sat under the top bar and the "Wave won" card, and sometimes off the right
edge.

## What I chose: the drop moves, the camera does not

A drop that would show under a cover glides to the nearest clear spot, and back as the cover goes. I left the victory camera alone:

- its framing is the result card's and the march's, which MARCH-STAYS and ULT-CAMERA already tune;
- a camera framed for the drops would fight the walk to the next section;
- several drops from far apart could not all be framed at once.

How it works:

- **The covers:** the page passes in what covers the board now, each frame (`covers` on RUNE-FLOAT's hooks): the top bar, the boss's bar,
  the wave's card (`#result`) and the panel, each only while it shows.
- **The clear spot:** `clearSpot` in `runeFloatRules.ts` (pure).
  - A drop's glow is a box of `DROP_HALF` (30 px) round its middle.
  - If no cover touches it and it is on the screen, it stays where its tile puts it.
  - Otherwise it steps off each cover it meets (below, above, to either side), keeps on the screen, and takes the nearest spot clear of
    all of them. A few rounds cover a spot off one cover that lands on another, such as the card under the bar.
  - Under the top bar and the card, that is straight down, just below the card. Under the panel, just above it.
  - A cover with no clear spot round it leaves the drop where it was.
- **A fall's drops as a group:** the drops of one fall stand side by side, 52 px apart. They are kept clear as one group (`wide`), so pushed
  to an edge they never land on each other.
- **The glide:** the shown place eases there (`easeTo`, about a tenth of a second), so a cover coming or going never makes it jump. With
  reduced motion it is simply there.
- **Calling them up:** the rise to the row at the next deploy starts from where the drop shows.

## Checks

`node tools/drop-view/shots.mjs` (new) plays a real boss wave on the page at 393x852, 360x780 and 412x915. The Wildwood's mid-boss is felled
at the far end of the field as the fight begins. Every frame for three seconds after the drop, it checks each drop's glow against every
cover:

| Size | Before: frames with a drop under a cover | Now |
|---|---|---|
| 393 | 90 (under the top bar, one off the right edge) | 0 |
| 360 | 106 | 0 |
| 412 | 92 | 0 |

It also checks that every drop is on the screen, that the two drops stand apart (52 px), and that there are no page errors. With
`ROOT=<a build from before> TAG=before- CHECK=0` it only counts. The shots are in `docs/samples/drop-view/`: `before-drop-far-<w>.jpg` and
`drop-far-<w>.jpg`.

`test/drop-view.test.ts` (new) covers `clearSpot`:

- a drop with nothing over it stays;
- one under the bar or the card goes straight down to just below the card;
- one off the screen or under the panel comes back;
- a group pushed to an edge stays side by side and on the screen;
- with no clear spot it is left as it was.

It also covers `easeTo` and the page's wiring.

`npm test -- drop-view rune-float rune-floor`: 50 pass. `npm run typecheck` and `npm run web` are clean.
