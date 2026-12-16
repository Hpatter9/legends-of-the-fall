# Earthquake and Gale

This pass follows [Blink and Mirage](painted-illusions.md) on `art/painted-magic`. The [art brief](painted-elements-art-prompts.md) describes the eight new sprites in `art-source/battle-effects/elements.png`. The shared WebP now holds 52 cells at 512 × 1664 pixels and weighs 496,482 bytes, up 83,456 bytes. Decoded RGBA pixels occupy 3.25 MiB before driver overhead.

## What plays

- [Earthquake](../samples/painted-elements/quake.webp) opens a hot seam beneath each affected enemy. Stone splinters rise behind the fighter, loose rocks follow separate arcs, dust spreads and the fissure cools. When the existing hit budget is exhausted, additional targets still get a crack. The simulation selects targets by height, including the extra level at rank three.
- [Gale](../samples/painted-elements/gale.webp) pairs each contact with its slide in the same cast. A crest travels to the actual landing tile in the time the fighter takes to slide. The ribbon catches up as leaves spin down. A target without a slide gets a local eddy. Ordinary shoves keep their previous effects. Impact, save and fall events still play separately.
- Reduced motion uses stationary fades, with the eddy at the destination and no moving fragments, leaves or wind trail. Battery saver skips dust and reduces the number of loose rocks and leaves.

## Reproduction

Keep the preceding web build in `out/before-elements`. The recorder uses Playwright, Chromium, FFmpeg and the DejaVu fonts. Set `CHROME` to the executable when using system Chromium.

```sh
node tools/painted-battle/pack-fields.mjs
npm run web
ELEMENTS=1 ROOT=out/before-elements OUT=out/elements-before node tools/painted-battle/capture.mjs
ELEMENTS=1 PHONES=1 ROOT=out/web OUT=out/elements-after node tools/painted-battle/capture.mjs
ELEMENTS=1 bash tools/painted-battle/clip.sh out/elements-before out/elements-after out/Earthquake-and-Gale.mp4
npm run typecheck
npm test -- painted-elements painted-illusions painted-fields painted-magic fx-place fx-animate fx-alive fx-clear on-fighter blender-fx combat-fx spell-fx spells-more king-spells store-credits toolkit
```

The usual army recording board has no ground low enough for Earthquake. Both builds use the same naturally generated low ground on seed 77, a fixed camera and staged formations. The recording pauses the fight, hides the HUD and casts the real spells at ranks one and three respectively. Three foes receive Earthquake and two receive Gale. The recorder steps the animation clock at 24 fps. The replay runs at half speed.

## Verification

Type checking, the web build and all 22 selected test files passed. The built texture matches the source and appears in the offline cache list. Tests cover the 52 sprite borders, both terrain thresholds, matching slides to contacts, blocked movement, unrelated shoves, stationary poses and fade timing.

On the first recording a ridge obscured a victim. The final comparison uses open terrain. On the first Gale pass the crest covered the fighter, including briefly when the fighter returned to the destination row. The [landing sequence](../samples/painted-elements/landing.webp) shows the corrected draw order through both landings. The painted effects fit within the comparison frame and clear before the cut. The exported video decoded in full at 1280 × 812, 264 frames over 11 seconds.

The [portrait checks](../samples/painted-elements/portraits.webp) show centre crops at 360 × 780, 393 × 852 and 412 × 915, followed by reduced motion at 393 × 852. These are staged browser captures. Physical phone performance and live crowded battles remain unmeasured.
