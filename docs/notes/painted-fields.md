# Beams, hazards and protection

Local work on `art/painted-magic` follows the [painted magic review](painted-magic.md). [Three new masters](painted-fields-art-prompts.md) supply a single 512 × 640 WebP, 174,324 bytes on disk and 1.25 MiB decoded before driver overhead.

## Before and after

[Sunbeam](../samples/painted-fields/sunbeam.png) · [Light Lance](../samples/painted-fields/lance.png) · [Poison Cloud](../samples/painted-fields/poison.png) · [Wall of Fire](../samples/painted-fields/firewall.png) · [Shield](../samples/painted-fields/shield.png) · [Bulwark](../samples/painted-fields/bulwark.png)

## What to look for

- Sunbeam has a golden corona and a long warm tail. Light Lance has a narrower blue-white point. Each starts and ends in a burst. Their paths follow the projected tile centres, with a separate trail for each affected row or continuous stretch. The third rank of Sunbeam can draw three paths. The sparks follow the same visual timing as the moving head. The existing damage events still resolve on cast.
- Poison Cloud and Wall of Fire animate on their own tiles. The mist sits over the tactical fill. Ally and enemy sprites stay in front of it. The cloud reads its expiry from the cast, including the longer third rank. Only walls actually raised by the king get the new flames.
- Shield closes around the wearer in blue glass. Bulwark raises rune stones. Both stay behind the fighter, settle to a softer glow and disperse when their specific shield expires, breaks or is replaced.
- Reduced motion holds the ward and hazard poses, keeps the source and contact stars and omits beam travel. Battery saver drops the extra trail particles and uses a single, slower hazard layer.
- The ambient light shaft now fades in at the top. Pulling the camera back for long rays exposed its straight upper edge.

## Capture

This comparison uses scripted cues with the simulation paused in the previous and updated web builds. The camera fits the whole beam. The sustained scenes skip four seconds in the middle of each six-second effect, with the edit marked on screen. These are real renderer captures without the HUD. The staged scene uses two shield recipients and three beam targets. It does not exercise live AI or measure performance on a phone.

Start with the preceding painted build in `out/previous`. Set `CHROME` if using system Chromium. Playwright, FFmpeg and DejaVu fonts are needed for the capture. Use `SCENE` with comma-separated scene names to repeat a subset of the captures.

```sh
node tools/painted-battle/pack-fields.mjs
npm run web
FIELDS=1 ROOT=out/previous OUT=out/fields-old node tools/painted-battle/capture.mjs
FIELDS=1 PHONES=1 ROOT=out/web OUT=out/fields-new node tools/painted-battle/capture.mjs
FIELDS=1 bash tools/painted-battle/clip.sh out/fields-old out/fields-new out/Six-Spells.mp4
```

## Verification

Typecheck, the web build and all 21 selected test files passed, including the recorded scenarios. The built WebP matches the packed source byte for byte and its hashed filename appears in the offline cache list. The edge test checks all 20 sprites for visible artwork and six pixels of clear margin on each side.

Reviewed all six at 360 × 780, 393 × 852 and 412 × 915 plus reduced motion at 393 × 852. The [centre crops](../samples/painted-fields/portraits.webp) show these four views from left to right in the order of the comparison. The reduced-motion shots are timed to the middle of the regular beam travel, after the instant flashes have faded.

The earlier critical slash used an enumerable flag on hit events. The live renderer can still read the rolled critical cue directly. The flag stays outside serialised combat events, so no saved replay fixtures need updating. A dedicated test checks both the live cue and the serialised hit.

```sh
npm run typecheck
npm test -- painted-fields painted-magic fx-place fx-alive fx-clear on-fighter blender-fx spell-fx spells king-spells store-credits living-fields-life stats-blow emit-points
```

## Follow-up comparison

The [Ice Wall and Bone Wall follow-up](painted-walls.md) compares the older repeating clips to painted segments at both three and five tiles. It adds two rows to the shared sheet. The sizes and counts above describe the earlier six-spell build.
