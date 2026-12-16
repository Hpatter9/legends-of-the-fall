# Meteor Swarm and critical melee strikes

First implementation from the [battle effects review](battle-effects-review.md). Local branch `design/painted-battle-trial`, starting from `bd3f414f`. The [source briefs](battle-effects-review-art-prompts.md) record which two sheets were produced. The game uses one 640 × 960 WebP, about 2.34 MiB decoded at four bytes per pixel before GPU overhead.

## Captured in the game

![The old Meteor Swarm and the new painted falling rock, fire and debris](../samples/painted-battle-trial/meteor-swarm.png)

The Wizard’s three impacts keep the original stagger. Each burning rock accelerates to its tile. Fragments fly outward and hot cracks cool beneath the fighters. This replaces the repeated fire rain at release. The cinematic also uses the new flight, burst and cooling ground, with overlapping impact positions merged. The king’s meteor is separate.

![The old critical cross and the new curved stroke with a bright point of contact](../samples/painted-battle-trial/critical-strike.png)

The arc follows the existing reach and strike direction for 150 ms. The renderer reads the critical result from the resolved blow. A heavy hit from elevation or a charge alone keeps the old effect. No extra rolls, damage, timing or save changes.

## Reproduce the comparison

The MP4 delivered alongside the workspace is a silent 30 fps comparison at full speed and in slow motion. These are matched, staged cues in two browser builds. Each uses its own renderer and the same board and characters. The simulation is paused, the camera is fixed and the HUD is omitted. The movie covers the regular battle view. The phone samples also exercise the cinematic impact and aftermath.

Build the base separately and keep its web output as `out/original`. From the trial tree with Playwright, Chromium and FFmpeg with DejaVu fonts available, run the following. Set `CHROME` for a system Chromium binary.

```sh
node tools/painted-battle/pack.mjs
npm run web
ROOT=out/original OUT=out/before node tools/painted-battle/capture.mjs
ROOT=out/web OUT=out/after PHONES=1 node tools/painted-battle/capture.mjs
bash tools/painted-battle/clip.sh out/before out/after out/Battle-Effects.mp4
```

## Checks

Inspected staged browser renders at 360 × 780, 393 × 852 and 412 × 915, including reduced motion at 393 × 852. Reduced motion holds a brief contact pose, skips flying rocks and omits ejected sparks. The new sheet is in the generated service worker list. The MP4 decodes fully. Phone GPU performance and crowded late waves still need a device playtest.

`npm run typecheck`, `npm run web` and the following 14 focused test files passed. The hit test distinguishes a rolled critical from another heavy hit. The strike placement test covers both the ordinary and the painted paths.

```sh
npm test -- stats-blow emit-points swings hit-sparks ult-show ult-epic ult-camera ult-moment blender-fx on-fighter combat-fx signatures fx-place
```
