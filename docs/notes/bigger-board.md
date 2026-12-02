# BIGGER-BOARD: the fight framed bigger

The owner asked for the heroes "even sharper, more detailed". HERO-HIRES-2 tried 2x battle sheets on the Knight. The director chose a
bigger framing instead: no new art and no download. The trial pinched in by 1.25x as its starting point. The fight's camera now frames
the fighters about a quarter bigger, and the board fills the room rather than the sky.

## What changed

- **The follow camera comes closer** (`FOLLOW_IN` in `src/main.ts`: 2.1, it was 1.7). Mid-fight the follow had stood at its cap (zoom
  1.69 of 1.7 at 393x852). It now stands about a quarter closer.
- **Across, the fighters' padding is spent first** (`FILL` and `followView` in `src/render/followCamRules.ts`). The follow frames up to
  `FILL.ACROSS` (1.25) times closer than the fighters' padded box would allow, while every fighter's feet keep `FILL.SIDE` (14) world
  px of room at the screen's sides. Up and down the padding is kept whole, so the health bars and names stay clear of the spell row's
  medallions (the camera's room, the safe rect of CAM-SAFE, already ends under them).
- **The view is set down on the board** (`seatView`). When there is room to spare up and down, the view slides until its top meets the
  far tiles' tops (`tileBox`, the tiles alone, not the scenery round them). The room then shows board, not the sky beyond the far edge.
  The fighters' padded box always stays wholly inside. When the fight is at the far edge, that box is what stops the slide, and a little
  sky stays above.
- **The deploy fills the room across** (`DEPLOY_COMFORT` in `src/render/deployCam.ts`: 1, it was 0.92). The deploy view frames the
  placement rows, and they fill the room's width, so keeping every placement tile on the screen allows only this much: the view no
  longer stands back from an exact fit. The room's margin and the box's padding still keep the tiles off the screen's edges.
- Pinch, drag, the camera given back after a touch, and the ultimate's and the Eidolon's frames work as before. The pinch's limits
  (`zoomLimits`) are unchanged. The ultimate's frame comes closer with the follow, because its room's `hi` is the follow's own.
- `placementTops` (`src/main.ts`) is the deploy frame's list of placement tiles, split out unchanged so the tool can check them.

## Measured

`node tools/bigger-board/shots.mjs` (needs the build before the change in `out/web-before`) plays the same seeded army wave in both
builds. It measures, at a device pixel ratio of 3 and stage resolution 3:

- the Knight's device pixels per sheet pixel (a fighter's size on the screen),
- the clearance between the highest fighter's body and the medallions' bottom,
- at a deploy, whether every placement tile's diamond is inside the safe rect.

| Moment | 393x852 | 360x780 | 412x915 |
| --- | --- | --- | --- |
| Deploy: device px a sheet px | 1.24 → **1.34** | 1.13 → **1.23** | 1.30 → **1.41** |
| Deploy: placement tiles outside the safe rect | 0 | 0 | 0 |
| Mid-fight: device px a sheet px | 1.54 → **1.88** | 1.41 → **1.73** | 1.62 → **1.98** |
| Mid-fight: highest body below the medallions | 155 → 107 px | 129 → 101 px | 190 → 111 px |
| Ultimate's strike: device px a sheet px | 2.02 → **2.50** | 1.81 → **2.24** | 2.13 → **2.63** |
| Ultimate's strike: highest body below the medallions | 142 → 122 px | 118 → 100 px | 170 → 150 px |

Mid-fight and in an ultimate the fighters are 1.22 to 1.24 times bigger; at a deploy 1.08 to 1.09 times. Mid-fight one fighter's body is cut
by the screen's side, in both builds. In an ultimate's strike two are cut in both builds, and one more is now wholly off the side,
outside the strike's own frame.

**Not shot:**

- **The Calamity:** it is hidden from players for now (`modesHidden`, so the page's `openMode('calamity')` refuses it). The ordinary
  boards measured here are 14 x 18 tiles, larger than the Calamity's 10 x 13, so the widest case is the one shot.
- **The duel ring:** its challenge is not reached from the duel tools' save on this build (`tools/duel-show/shots.mjs` itself waits for
  `#duelCard` in vain, before this change as after). The duel's framing goes through the same `followView` (the crowd round the ring as
  spots of almost no weight), which the new tests cover. Both scenes can still be run by name (`calamity`, `duel`) once they can be
  reached.

## Pictures

`docs/samples/bigger-board/`: `<moment>-<w>.webp` is the whole screen, before and after side by side. `<moment>-<w>-zoom.webp` is a 3x
close-up of the middle of the action in each. Moments are `deploy`, `fight` and `ult`; widths are 393, 360 and 412.

## Tests

`test/follow-cam.test.ts` covers:
- framing closer across, never past a fighter's own room at the sides, with the padding up and down kept whole;
- the view set down on the board, the fighters always inside.

`test/deployCam.test.ts`: the deploy view is now the exact fit, never closer, with every placement tile inside.

Run: `npm test -- follow-cam deployCam fight-cam safe-rect ult-camera camera-intros`.
