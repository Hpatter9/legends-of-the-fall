# Blink and Mirage

Local continuation of the [revivals](painted-rising.md) on `art/painted-magic`. The [art brief](painted-illusions-art-prompts.md) describes the new master in `art-source/battle-effects/illusions.png`. The shared WebP is now 512 × 1408 pixels with 44 cells. It occupies 413,026 bytes, an increase of 106,620 bytes over the revival build. Decoded RGBA pixels occupy 2.75 MiB before driver overhead.

## What plays

- [Blink](../samples/painted-illusions/blink.webp) takes the departing silhouette from the actual fighter. The vortex contracts, a blue and gold ribbon connects the two projected positions, and a star leads the trail to the arrival gate. The gate appears behind the fighter and the spell name rises over the destination. Teleport and protection times stay in the simulation. The sequence of cast, movement and touch events distinguishes this teleport from another hero blinking in the same tick.
- [Mirage](../samples/painted-illusions/mirage.webp) draws a gilt mirror behind each new decoy. Reflections of the decoy split to the sides, the glass breaks and the pieces fall. Ranks one and two call two decoys. [Rank three](../samples/painted-illusions/mirage-three.webp) calls up to three. Only the visual beats are staggered. The pending arrival map shared with Raise Dead keeps the normal entrance on summons from other sources.
- Reduced motion keeps stationary portals or mirrors with short fades. It skips the trail, moving copies and glass fragments. Battery saver uses fewer trail samples, stars and fragments and leaves out the two side reflections.

## Reproduction

Keep the preceding web build in `out/before-illusions`. The recording needs Playwright, Chromium, FFmpeg and the DejaVu fonts. Set `CHROME` if using system Chromium.

```sh
node tools/painted-battle/pack-fields.mjs
npm run web
ILLUSIONS=1 ROOT=out/before-illusions OUT=out/illusion-before node tools/painted-battle/capture.mjs
ILLUSIONS=1 PHONES=1 ROOT=out/web OUT=out/illusion-after node tools/painted-battle/capture.mjs
ILLUSIONS=1 bash tools/painted-battle/clip.sh out/illusion-before out/illusion-after out/Blink-and-Mirage.mp4
npm run typecheck
npm test -- painted-illusions painted-fields painted-magic fx-place fx-animate fx-alive fx-clear on-fighter blender-fx combat-fx spell-fx spells-more king-spells store-credits revive summon-art
```

The fixed camera follows the same board and spell placements in each build. The capture uses the real spell function with the simulation paused and the HUD hidden. It chooses a legal destination on the rolled board and checks the number of touch events before drawing. The video shows each cast at normal speed and then half speed. It does not measure performance on a phone or show a live crowded battle.

## Verification

The web build, typecheck and 21 selected test files passed. The built texture matches the source and is in the offline cache list. Tests cover all 44 sprite borders, actual Blink movement and protection at both ranks, unrelated skill blinks in the same tick, both Mirage counts, the arc endpoints, reduced motion and fully faded poses.

The [six frames of Blink](../samples/painted-illusions/blink-flight.webp) show the silhouette, the advancing star and the trail falling away. The first recording exposed a missing attachment to the scene. The final version attaches both the overlay and the gate and releases the ribbon geometry when the effect is destroyed.

The [portrait checks](../samples/painted-illusions/portraits.webp) show centre crops of 360 × 780, 393 × 852 and 412 × 915 followed by reduced motion at 393 × 852. The recorder waits for the actual motion setting before capturing. All three casts cleared by the final frame. The exported MP4 decoded in full at 1280 × 812 and 24 fps, 396 frames.
