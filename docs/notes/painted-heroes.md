# Painted hero ultimates

This pass covers the 70 hero ultimates on `art/painted-magic`. It follows [the King's spells](painted-completion.md) and keeps the targeting and staging requirements in [the ultimate audit](ult-audit.md). The previous build already has the Wizard's painted impacts, the Mage's storm aura and the Cleric's orbit in live combat. They keep those effects.

## What changed

Each [hero entry](../../src/render/ultimatePaintRules.ts) associates a motion, a pair of animated spell strips, a trail colour and a size with that hero's existing skill painting. The [renderer](../../src/render/paintedUltimate.ts) plays the charge, moves the individual parts through contact and lets the remnants settle. It reuses the game's credited ability art, Mythic props, spell strips and the four painted battle sheets. No new atlas or downloaded art is needed.

- The full moment uses the original caster, targets, delays, camera movement and hit stop. The camera allows room for the new silhouette and the fallback. Fighters are visible through the moment even while other fight effects are hidden.
- The posed middle section uses the actual plan's weapon cues, marks, shots, landings and blessings. An existing prop supplies the subject when available, so the black sun, ships, clocks and other props have room to read. The Dragoon's stream follows the original mouth point and lights the ground on its original delays.
- Auto uses a smaller charge behind the hero and keeps each skill's combat events. Reduced motion holds a still composition. Battery saver trims secondary particles. A clear removes delayed artwork and lighting.
- The old clips remain as fallbacks and for supporting effects. Ordinary swings, the full catalogue of non-ultimate abilities, grade auras and the six Eidolon calls are outside this pass. The simulation, character sheets and damage rules are unchanged by this pass.

## Comparing builds

The MP4 uses 18 frames per second, one chapter per hero. The left side uses the web build after the royal spells. The right side uses the new effects. It is a staged comparison in Chromium. The camera cuts from a single-recipient wind-up to a wider posed cast and back to an isolated contact and fade. The wider shot uses [plans from a seeded simulation](../../tools/painted-battle/hero-casts.mjs) on the same arena as the showcase tests. Actors are posed on a common game board with the HUD hidden. The close-ups use fixed cues to compare both sides at equal scale. The edited chapter lengths differ from live fights. This review does not measure performance on a physical phone.

Save the previous web build at `out/checked-web`. The recorder needs Playwright, Chromium, FFmpeg with libass and the DejaVu fonts. Use the installed Chromium path for `CHROME`. Use fresh output folders for new recordings, as completed shots can resume.

```sh
npm run web
export CHROME=/usr/bin/chromium HEROES=1
ROOT=out/checked-web OUT=out/heroes-before node tools/painted-battle/capture.mjs
ROOT=out/checked-web OUT=out/action-before ACTION=1 node tools/painted-battle/capture.mjs
ROOT=out/web OUT=out/heroes-new PHONES=1 CHECK_HEROES=1 node tools/painted-battle/capture.mjs
ROOT=out/web OUT=out/action-new ACTION=1 node tools/painted-battle/capture.mjs
node tools/painted-battle/hero-index.mjs
node tools/painted-battle/hero-film.mjs out ../Hero-Ultimates.mp4
```

## Verification

Typecheck and the web build passed. All ten spell sheets and all four painted sheets match their sources in the web build and appear in the offline cache list. The following selection passed 172 tests.

```sh
npm run typecheck
npm test -- painted-ultimate painted-magic painted-command ult-audit ult-camera ult-epic ult-moment ult-show ult-stages blender-fx emit-points on-fighter fx-clear fx-animate fx-alive fx-place individual-ability-fx spell-art spell-fx hit-sparks signatures ability-art toolkit-looks
```

The browser check exercised 420 combinations of hero, stage and motion preference. It checked delayed starts, animated and held poses, fade, cleanup and interruption. Recorded each hero at 360×780, 393×852 and 412×915, plus reduced motion at 393×852. Inspected representative portrait captures and each hero's wind-up and impact.

Compared the outer two pixels of 4,970 close-up frames with each hero's opening pose. No pixel changed by more than 55 summed RGB levels. Three endings flagged for differences in the centre showed idle movement after the paint cleared. These checks cover the staged close-ups. Live camera coverage also has automated bounds tests.

The [visual index](../samples/painted-heroes/index.webp) shows the starting time of each chapter in `/workspace/Hero-Ultimates.mp4`. All 8,399 frames decoded successfully. The 70 chapter titles and timings matched the roster and cast plans. The temporary numbered frames were discarded after verification. The previous build remains available locally in `out/checked-web`. No deployment or physical device profiling.
