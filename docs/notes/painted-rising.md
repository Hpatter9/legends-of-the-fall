# Resurrect and Raise Dead

Local continuation on `art/painted-magic` of the [wall pass](painted-walls.md). The [art brief](painted-rising-art-prompts.md) covers the master in `art-source/battle-effects/rising.png`. The game uses the last eight of 36 cells in `src/art/fx/painted-fields.webp`. The 512 × 1152 sheet occupies 306,406 bytes, up 76,238 bytes from the wall build. Decoded RGBA pixels occupy 2.25 MiB before driver overhead.

## What plays

- [Resurrect](../samples/painted-rising/resurrect.webp) uses the hero's existing get-up animation. A ring opens on the fallen hero's tile and wings spread behind the returning fighter. The wings hold through the 720 ms rise and shed gilded feathers. The green health number stays visible. A matching royal heal event no longer adds a separate leafy burst.
- [Raise Dead](../samples/painted-rising/raisedead.webp) opens a portal per wraith. The circle stays on the tile. The ghostfire curls behind the new body. The second and [third](../samples/painted-rising/raisedead-three.webp) spirit pairs trail the first by 75 and 150 ms. These delays apply only to the artwork.
- The game delivers the spell touches before it creates the summoned fighters' sprites. A weak map holds each pending wraith until its own arrival, so it skips the usual fire burst. Other summons and healer revives keep their own effects. No simulation or targeting changes.
- Reduced motion holds the open pose and fades without lift, stagger or drifting particles. Battery saver keeps two floating accents on each recipient.

## Reproduction

The comparison runs the actual spell function on a staged board, drains spell events into the renderer, then synchronises the new sprites in the same order as the game. The battle simulation is paused and the camera is fixed. The 24 fps recording advances the hero's get-up clock with each frame. Each cast plays at normal speed and then at half speed. The capture omits the HUD and does not test a full battle or physical device performance.

Keep the preceding wall build in `out/before-rising`. Use Playwright's Chromium or set `CHROME` to a local Chromium. FFmpeg and DejaVu fonts are needed for the movie.

```sh
node tools/painted-battle/pack-fields.mjs
npm run web
RISING=1 ROOT=out/before-rising OUT=out/rise-before node tools/painted-battle/capture.mjs
RISING=1 PHONES=1 ROOT=out/web OUT=out/rise-after node tools/painted-battle/capture.mjs
RISING=1 bash tools/painted-battle/clip.sh out/rise-before out/rise-after out/Resurrect-and-Raise-Dead.mp4
npm run typecheck
npm test -- painted-fields painted-magic fx-place fx-alive fx-clear on-fighter blender-fx spell-fx king-spells store-credits revive summon-art
npm test -- ten-lives summon-fx
```

## Checks

Typecheck, the web build and 19 selected test files passed. They cover the actual recipients of both spells, the number of wraiths, timing, reduced motion, cleanup and transparent margins on all 36 cells. The WebP in the web build matches the source byte for byte and appears in the service worker's offline list.

The [portrait samples](../samples/painted-rising/portraits.webp) show centre crops from 360 × 780, 393 × 852, 412 × 915 and reduced motion at 393 × 852. Each shot starts on a fresh recording clock so an earlier partial get-up cannot carry over. Checked both full fades and the wing tips, halos, ghostfire, numbers and health bars. The exported 1280 × 812 video decoded in full at 24 fps, 396 frames.
