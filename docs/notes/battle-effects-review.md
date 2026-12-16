# Battle effects | visual proposal

Review of 0.627.0 at `bd3f414f` on `design/battle-effects-review`. The owner asked to see a hand-painted direction first. No production assets, game code, combat rules or timing changed.

**Start with Meteor Swarm and the critical slash.** The first tests whether one memorable shape survives an entire ultimate. The second tests whether that style still works in a crowd, dozens of times per fight.

[Four proposed effects](../samples/battle-effects-review/concept.png) · [Current Meteor Swarm strike](../samples/battle-effects-review/wizard-393-3-strike.png) · [Current falling meteors](../samples/battle-effects-review/wizard-393-5-aftermath.png)

The proposal is an illustrated close-up based on the game. It reimagines the terrain, sprites and framing for clarity. Keep the actual game board, fighters, camera and HUD. The two current frames are browser captures from one staged fight at 393 × 852.

## What stands out

- **The same cast changes appearance.** Meteor Swarm shows richly textured tails and then round orange projectiles with short, straight tails. A soft orange mound marks the landing. The showcase, live area events and the king’s Meteor can each draw from a different source. Review [the effect renderer](../../src/render/fx.ts), [area artwork](../../src/render/movePaints.ts) and [the clip catalogue](../../src/render/blenderFxData.ts) together. Replacing only the showcase sheet would leave the biggest discontinuity.
- **The recipes vary more than the pictures suggest.** All 70 ultimate strikes have different ordered scene lists. Yet 29 of the 70 aftermaths include a ring or sigil. The 165 showcase parts include 16 patterns each offered in ten colours or elements, plus five special cases. Crossed cuts, round shots and stacked rings are easy to recognise as a group but hard to tell apart within it.
- **The export flattens materials.** The [pixel pass](../../tools/blender-fx/pixelate.py) reduces the core renders to 14 colours per clip and hardens transparency. Fine steam, fire and ghost trails suffer most. Paint a strong opaque shape with a small white-hot centre and allow translucent edges on separate wisps. Keep Blender available for blocking out perspective or placement.
- **There is strong art to reuse.** The ailment icons, painted ability illustrations, ice walls, leaves and healer strips have distinctive contours. Use these as references or supporting details. Some source cells are single drawings. A changing flame, wingbeat or ricochet needs its own sequence of poses.

### A crowded wave

[Heal](../samples/battle-effects-review/heal-393x852.png) · [Meteor](../samples/battle-effects-review/meteor-393x852.png) · [Chain Lightning](../samples/battle-effects-review/chain-393x852.png) · [Frost Nova](../samples/battle-effects-review/frost-393x852.png)

These four consecutive casts in a second 393 × 852 browser fight show why fading the centre matters. The orange cloud from Meteor still fills much of the melee as lightning and frost arrive. Give Meteor one bright contact, then pull the light down into the ground and break the smoke into drifting edges. That leaves the next spell room to read. Heal could also use a more distinct rising leaf shape against the grey floor. The spell capture completed without page errors after dismissing the tutorial cards in the test session.

## Four trial effects

| Effect | Motion and light | What to check in the fight |
| --- | --- | --- |
| Meteor Swarm | A fractured charcoal rock sheds a long torn flame. The hot edge flattens on contact, throwing chunks forward. Cooling fissures remain on the tile. | Carry the same rock from the showcase into all three staggered falls. Keep the king’s single Meteor distinct through scale and timing. Never imply extra damaging tiles. |
| Critical slash | One asymmetric ivory and vermilion sweep narrows to a point. A tiny white contact spark breaks into three gold splinters along the stroke. | Start at the existing attack anchor. Distinguish normal hits, blocks, backstabs and criticals by direction and weight. Avoid a screen flash per swing. |
| Call Lightning | A low indigo shelf gathers over the caster. Each strike searches, forks at its target, then recoils into violet filaments. | Keep the storm readable across six seconds with the existing one-second strikes. Keep each impact centred on the actual target. |
| Spirit Guardians | Separate ivory wings, gold heads and trailing mint brushstrokes pass behind the Cleric and skim the foreground low. | Keep all four spirits in normal play, even though the illustration shows three. Retain the existing ten-second orbit and readable reach. Test the fallback as well as the primary loop. |

## Catalogue and treatment by family

Counts describe source entries, including shared parts and fallbacks. A single cast can combine several entries.

| Current sources | Count | Recommendation |
| --- | ---: | --- |
| Ultimate wind-ups, strikes and aftermaths | 210 | Let each hero’s defining subject carry through all three stages. Keep distinctive moments such as the Ghost Fleet’s ships recognisable in silhouette. |
| Showcase and trait accents | 165 | Let common effects point towards the hero’s action. Reserve high contrast for the contact frame. |
| King’s spells | 59 parts across 35 spells | Frost grows thin branching fractures then breaks into facets. Poison pools low and vents. Healing unfurls leaves up the sides. Carry each material into walls, landing and expiry. |
| Hits, swings, shots, arcs and deaths | 21 + 5 + 12 + 3 + 6 | Vary travel and impact by material. Splinters bounce, sparks streak, smoke curls and spectral remains rise. Keep ordinary deaths brief and boss falls heavier. |
| Ground, burning zone and active auras | 10 + 1 + 12 | Keep precise warning edges. Stagger the tile interiors and cool them quickly. Restrict standing effects to the feet and outer contour. |
| Separate class aura atlas | 112 strips across 14 styles including plain | Replace repeated oval shells with restrained class details, such as feather tips or drifting leaves. Check shared menu use too. |
| Separate Eidolon stages | 48 parts across six calls | Keep the paintings. Let Askel char, Nivra frost over, Gorm buckle the ground, Voltara fork, Aurelan open rays and Vaelkhar draw fragments inward. Carry the same texture into the settling debris. |
| Painted skills, moves and spell parts | 318 | Keep legible motifs. Redraw especially thin trails and weak contact poses. Match the active and fallback paths. |
| Ailments | 35 parts for 11 conditions | Preserve recognisable icons and cap the number of overlapping motes. Keep the strongest cue at onset or shatter. |
| Ability art and shared materials | 203 + 35 | Reuse the 203 source cells, 32 shared shapes and three motion strips selectively. Avoid enlarging static emblems to fill an impact. |

Boss signatures, hazards, traps, combos, perks, summons in battle and revivals also draw on shared sources. Keep tactical marks, names, damage numbers and health bars legible above the action. Preserve warning duration and tile coverage, including on steps. Keep weather, movement dust, promotion effects and camera accents quieter than active threats. The separate hero draw screen is outside this battle review.

## Evidence and next decision

The accompanying offline gallery presents the 1,255 entries in the table, including 504 core clips with 5,214 frames. Reviewed key poses in contact sheets and checked 9,218 frame rectangles for bounds and visible content per entry. The gallery fits each part to a preview cell. It omits separate glow passes, gameplay positioning, compositing and camera movement. It uses listed durations when available and 10 frames per second otherwise. This is a source-art review plus sampled fights. The capture tool did not trigger the Cleric’s ultimate, so the guardian review also uses the [existing comparison](../samples/blender-fx/spirit-guardians-393.jpg). No exhaustive live replay or device performance test was performed.

If approved, compare the two initial effects in the same crowded wave with full and short shows. Review at 360 × 780, 393 × 852 and 412 × 915, including reduced motion, battery saver, offline reload and a cold atlas load. Keep the [existing visibility rule](../../src/render/onFighterRules.ts) of at most 15% body coverage after the opening 150 ms for on-fighter effects. Respect the [existing memory budgets](../../src/render/blenderFxBudget.ts) for on-demand atlases. Measure actual memory and frame times before expanding the set. Extend to the other two examples, then shared combat effects, remaining spells and hero shows, and finally the six Eidolons.

[Art prompts for the director](battle-effects-review-art-prompts.md). Direction awaits owner review. No build, typecheck or game tests were run for this documentation-only change.
