# Completing the King's spells and the hero trials

Local follow-up to [Earthquake and Gale](painted-elements.md) and the [battle effects review](battle-effects-review.md) on `art/painted-magic`. The [art briefs](painted-completion-art-prompts.md) describe two new transparent masters, `command.png` and `spirits.png`. The 16 cutouts share a 512 × 512 WebP, 156,782 bytes compressed and 1 MiB of decoded RGBA pixels before driver overhead. Existing sheets and the new page each stay below 2048 pixels on either axis.

## What changed

| Spell | Action in battle |
| --- | --- |
| Drain Life | A ruby vortex draws in petals. A curved ribbon follows each actual heal to its recipient. This covers the extra heals at rank three. If nobody heals, the vortex plays alone. |
| Charm | One large pink butterfly opens over the affected foe. Three smaller butterflies circle it and scatter. |
| Thorn Snare | Vines grow from the ground around each fighter. Their open centre keeps the body and control icon visible. |
| Foresight | A blue eye opens above each protected hero, hovers and closes. |
| Haste | Turquoise wings unfold from the shoulders and flick feathers into the air. |
| Rally | A gold and crimson standard rises behind each hero as a ring spreads from their feet. |
| Battle Cry | An ivory horn lifts and sends out three staggered sound waves. |
| Cleanse | A white lotus opens around the recipient as feathers rise from the petals. |
| Call the Wolves | Each wolf arrives with its own spectral howl. The summon event handles both two and three arrivals. |
| Meteor and Meteor Shower | The King's falling rocks use the same painted materials as the Wizard, with one heavy impact or a string of smaller ones. Each follows the real delay and keeps the warning footprint. The flight shortens to fit the available sky. At a tight edge the warning and impact still play. |
| Call Lightning | A lit indigo storm follows the mage. An arc travels from its underside to each real target and a local spark marks contact. |
| Spirit Guardians | Four gold and mint spirits circle the Cleric, crossing behind her on the far side. The reach marking retains its size with a softer gold tint. They follow the aura's actual lifetime. |

There are 35 royal spells. The test checks the combined lists of fields, beam and sky variants, contacts and the new commands against the simulation's spell list. The comparisons also include four existing shared looks, Renewal, Deep Freeze, Shatter and Thunderclap. The nine recipient spells use the cast hook. The other two new royal spells use the same hook and its timed area events. The footage pauses normal attacks and uses a fixed camera with the HUD hidden. The two hero sequences stage aura and arc events, including six strikes at one-second intervals and the ten-second orbit, with no simulated damage between ticks. These isolated scenes let us compare individual effects. Other hero ultimates and shared material in the wider source catalogue remain outside this pass.

Reduced motion keeps stationary silhouettes, skips travel and retains the real impact times. Battery saver reduces sparks, feathers, storm wisps and the number of circling guardians. Budgeted team casts keep a smaller static cue beyond the full animation limit. The renderer clears pending summons and aura keys when a battle resets.

## Reproduction

Use the original web build from `bd3f414f` for the six variants and the build after Earthquake and Gale for the remaining comparisons. The recorder requires Chromium, Playwright, FFmpeg and DejaVu fonts. Set `CHROME` for system Chromium. The review script takes the directory containing the earlier comparison videos and the three videos below. Use the fresh seven-scene magic recording so that Smite uses the winged star and the revised fire, poison and healing art appears in the same chapter group.

```sh
node tools/painted-battle/pack-command.mjs
npm run web
MAGIC=1 ROOT=out/royal-base/out/web OUT=out/final-magic-before node tools/painted-battle/capture.mjs
MAGIC=1 ROOT=out/web OUT=out/final-magic-new node tools/painted-battle/capture.mjs
MAGIC=1 bash tools/painted-battle/clip.sh out/final-magic-before out/final-magic-new ../Painted-Magic-Revised.mp4
FINALE=1 ROOT=out/before-completion OUT=out/finale-before node tools/painted-battle/capture.mjs
FINALE=1 PHONES=1 ROOT=out/web OUT=out/finale-new node tools/painted-battle/capture.mjs
FINALE=1 VARIANTS=1 ROOT=out/royal-base/out/web OUT=out/variants-before node tools/painted-battle/capture.mjs
FINALE=1 VARIANTS=1 PHONES=1 ROOT=out/web OUT=out/variants-new node tools/painted-battle/capture.mjs
FINALE=1 bash tools/painted-battle/clip.sh out/finale-before out/finale-new ../Royal-and-Hero-Effects.mp4
FINALE=1 VARIANTS=1 bash tools/painted-battle/clip.sh out/variants-before out/variants-new ../Royal-Variants.mp4
node tools/painted-battle/review.mjs ..
npm run typecheck
npm test -- painted-command painted-elements painted-illusions painted-fields painted-magic fx-place fx-animate fx-alive fx-clear on-fighter blender-fx combat-fx spell-fx spells-more spells.test king-spells store-credits toolkit area-auras ult-audit mages summon-art status-fx-art
```

## Checks and comparisons

- [Six spell variants](../samples/painted-completion/variants.webp) and [portrait crops](../samples/painted-completion/variants-portraits.webp) cover Meteor through Thunderclap.
- [Nine spells and two hero sequences](../samples/painted-completion/finale.webp) and [portrait crops](../samples/painted-completion/finale-portraits.webp) cover Drain Life through Spirit Guardians. Each pair shows the original on the left. The last comparison uses a wider camera to fit the entire orbit and ground ring.
- The four portrait columns show 360 × 780, 393 × 852, 412 × 915 and 393 × 852 with reduced motion in Chromium. Checked cast endings and all 16 new sprite borders. Resetting during Meteor Shower left a ground mark behind. The renderer now tracks that layer for cleanup. Rechecked all four following spells after reset.
- Typecheck, web build, offline cache listing and byte comparison of the packed sheet passed. All 29 selected test files passed on the final run. The earlier run also covered replay identity. Physical phone frame times and memory usage in crowded fights remain unmeasured.
