# Ice Wall and Bone Wall

Local continuation of [the painted field spells](painted-fields.md), on `art/painted-magic`. The [art brief](painted-walls-art-prompts.md) covers the source in `art-source/battle-effects/walls.png`. The packed WebP now contains 28 sprites in 512 × 896 pixels, 230,168 bytes on disk, an increase of 55,844 bytes. Decoded RGBA storage grows by 0.5 MiB to 1.75 MiB before driver overhead.

## What plays

[Ice rises from a luminous split](../samples/painted-walls/icewall-formation.png), alternates two crystal shapes and breaks into flying splinters. The central piece of Bone Wall has a horned skull. The ribs on either side fall into fragments with a lower arc. Both solid silhouettes rise through a set of shared texture windows, with the crest visible first. Each piece is anchored at the height of its own tile and mirrored when the board turns sideways.

Only the king's ice and stone terrain events get these pieces. The middle of the tiles that actually formed gets the keystone, even if the intended row has gaps. Each piece watches its own wall record. A collision can break a single ice tile early. Full expiry, a replacement on the same tile and clearing the scene also end the old effect. No changes to simulation, targeting, ranks or duration. Reduced motion uses a short fade with a stationary silhouette. Battery saver omits the glint and keeps two fragments per tile.

## Comparison

The two web builds use the same staged battle with the simulation paused. Each clip shows formation and release. The three-tile scenes play at normal speed, and the five-tile scenes at half speed. Four seconds of Ice Wall's six seconds and six of Bone Wall's eight seconds are skipped in the middle. The footage is framed around the spells without the HUD. It does not measure performance on a phone or show a live late-wave fight.

| Spell | Three tiles | Five tiles | Breaking apart |
| --- | --- | --- | --- |
| Ice Wall | [Normal](../samples/painted-walls/icewall.webp) | [Wide](../samples/painted-walls/icewall-wide.webp) | [Ice splinters](../samples/painted-walls/icewall-break.webp) |
| Bone Wall | [Normal](../samples/painted-walls/bonewall.webp) | [Wide](../samples/painted-walls/bonewall-wide.webp) | [Bone fragments](../samples/painted-walls/bonewall-break.webp) |

## Reproduction

Keep the previous web build in `out/before-walls`. Use system Chromium via `CHROME` or the Playwright default. Capture needs Playwright, FFmpeg and DejaVu fonts.

```sh
node tools/painted-battle/pack-fields.mjs
npm run web
WALLS=1 ROOT=out/before-walls OUT=out/wall-old node tools/painted-battle/capture.mjs
WALLS=1 PHONES=1 ROOT=out/web OUT=out/wall-new node tools/painted-battle/capture.mjs
WALLS=1 bash tools/painted-battle/clip.sh out/wall-old out/wall-new out/Ice-and-Bone.mp4
npm run typecheck
npm test -- painted-fields painted-magic fx-place fx-alive fx-clear on-fighter blender-fx spell-fx king-spells toolkit store-credits
```

## Checks

Typecheck, the web build and 17 selected test files passed. The packed WebP matches the hashed file byte for byte and appears in the offline cache list. Tests check all 28 sprite borders, both ranks, an occupied centre, other nearby walls, onset and release timing and reduced motion.

Reviewed the [portrait samples](../samples/painted-walls/portraits.webp) at 360 × 780, 393 × 852, 412 × 915 and reduced motion at 393 × 852, shown as centre crops from left to right. Both widths fit the shots. A [scripted early break](../samples/painted-walls/broken-centre.webp) cleared the central ice tile and left the other four pieces visible. The side-by-side MP4 decoded in full at 1280 × 812, 24 fps, 432 frames.
