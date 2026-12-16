# Painted magic

The second pass on `art/painted-magic` extends the [Meteor Swarm and critical strike trial](painted-battle-trial.md). [Five original sheets](painted-magic-art-prompts.md) provide 36 frames. They share one 308,770-byte WebP (2.25 MiB of decoded RGBA pixels, before graphics driver overhead). The board, combat rules, damage and cast times are unchanged.

## What plays

| Cue | Treatment |
| --- | --- |
| Chain Lightning and Thunderclap | One storm cloud opens a chain, then a smaller spark follows each jump at 80 ms intervals. Thunderclap sparks on each recipient. |
| Lightning Mage | Painted arcs and impacts on Chain Lightning and Call Lightning. Keep the storm cloud. Remove the extra shower of random strikes. |
| Frost Nova | A low cluster expands into spires from the centre to the sides and corners, following the tile heights and board edges. |
| Deep Freeze and Shatter | A lingering crystal on the chosen victim or a quicker break on each affected fighter. |
| Heal, Renewal and substantial direct heals | Leaves rise at the sides, leaving the middle open. Keep the healer’s thread and the game’s grouping of little healing ticks. |
| Hex, Smite and Venom Fang | A violet eye, a beam from a winged star, and a bubbling plume at the actual recipients. |
| Magical projectiles | Elemental hits, with a smaller burst for splash. The Fire Wizard keeps the original flight. Physical shots and nature leaves keep their former sparks. |

The first two poses share at most 150 ms in front of a fighter. The remainder use the existing body layers. Reduced motion holds one pose, removes the stagger between contacts and skips the travelling ice wave. Battery saver omits corner spires and uses the existing limit on spell touches. Other effects retain their existing artwork.

## Finishing pass

[Compare Smite before and after](../samples/painted-magic/smite.png). The upper edge in the first Smite came from a flat end painted into the original sheet. It was visible even with room above the spell on screen. The [new art](painted-magic-art-prompts.md) starts the beam inside a winged star and lets the column split into falling sparks. Its impact sits 86% down each frame. Smite and holy projectiles use this same anchor. The new fire and poison frames keep the curling tips inside the cell, and the second Heal frame includes the whole left leaf.

The capture tool keeps unused fighters away from the target. A hidden fighter near the action could host the full-strength layer of a spell, hiding the aftermath from the recording. This change is limited to the staged captures.

### Priorities from the finishing pass

| Spells | What to improve |
| --- | --- |
| Sunbeam and Light Lance | These still assemble a line from separate pieces. Give the first tile a source, let a single bright edge travel across the intervening tiles and let the last tile shed sparks. Preserve the row and column distinction. |
| Poison Cloud and Wall of Fire | Show the hazard arriving, hold the affected tiles with a low moving interior, then let the last bubbles pop or flames die down at expiry. |
| Shield and Bulwark | Replace the repeated rings and blocks with distinct protective shapes. Let Shield close like a glass dome and Bulwark lock stone plates into place at the feet. |

The remaining-effects reel isolates the main animation frames of these six spells at half speed. It omits tile repetition, separate glows, the board and fighters. The top-edge survey covered 5,214 source frames in 504 Blender clips. Rings, connecting segments and solid objects can touch a frame edge naturally, so edge contact alone does not establish a visual defect. The [next pass](painted-fields.md) covers these six spells.

## Comparison capture

These are matched close-ups rendered by the original and revised web builds from scripted game events. Camera, positions, recipients and timing match. The silent clip plays seven scenes at 24 fps, each followed by a half-speed replay. It isolates spell effects from the full HUD and ongoing AI decisions.

With the preceding trial’s web build in `out/original`, Playwright and Chromium installed and FFmpeg with DejaVu fonts available, run the following. Set `CHROME` to use a system Chromium binary.

```sh
node tools/painted-battle/pack-magic.mjs
npm run web
MAGIC=1 ROOT=out/original OUT=out/oldmagic node tools/painted-battle/capture.mjs
MAGIC=1 PHONES=1 ROOT=out/web OUT=out/newmagic node tools/painted-battle/capture.mjs
MAGIC=1 bash tools/painted-battle/clip.sh out/oldmagic out/newmagic out/Painted-Magic.mp4
```

The initial seven-scene comparison uses a single opening bolt from the cloud and progressively smaller sparks on later targets. Compare [Chain Lightning](../samples/painted-magic/chain.png), [Frost Nova](../samples/painted-magic/frost.png) and [Heal](../samples/painted-magic/heal.png).

The follow-up clip compares the previous painted version to the revisions. The left side restores the previous WebP and original vertical placement in a copy of the build. The right side uses the current build. Each capture follows the same staged cues. With the two versions in `out/previous` and `out/web`, run these commands.

```sh
MAGIC=1 SCENE=smite,venom,fire ROOT=out/previous OUT=out/previous-frames node tools/painted-battle/capture.mjs
MAGIC=1 SCENE=smite,venom,fire,heal PHONES=1 ROOT=out/web OUT=out/revised-frames node tools/painted-battle/capture.mjs
MAGIC=1 SCENE=smite,venom,fire BEFORE=PREVIOUS AFTER=REVISED bash tools/painted-battle/clip.sh out/previous-frames out/revised-frames out/Smite-and-Impacts.mp4
```

## Checks

Checked portrait browser captures at 360 × 780, 393 × 852 and 412 × 915, including reduced motion at 393 × 852.

The finishing pass passed typecheck, the web build and nine focused test files. The edge test reads all 60 painted frames, checks for clear space above the star and checks the point of contact in all four Smite poses. The output WebP matches the packed file byte for byte and appears in the offline manifest.

```sh
npm test -- painted-magic fx-place fx-clear on-fighter spell-fx shots hit-sparks store-credits
```

The initial pass included 20 focused test files. The generated service worker lists the hashed magic sheet. Tests cover atlas bounds, the frost footprint in normal and battery-saver modes, flash duration, projectile selection and the chain’s order and timing.

```sh
npm test -- painted-magic fx-place fx-alive fx-clear fx-animate battle-feel-fx area-auras mages shots hit-sparks on-fighter individual-ability-fx spell-fx combat-fx blender-fx signatures emit-points toolkit-looks
```

The comparison shows staged in-game cues. Physical device performance and a full late-wave fight remain unmeasured.
