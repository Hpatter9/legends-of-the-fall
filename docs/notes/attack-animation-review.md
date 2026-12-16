# Attack animation review

The review followed the ordinary battle renderer's attack and alternate attack rows for hero, enemy, summon, transformed and awakened sheets referenced by the unit definitions and summon looks. It included separately drawn rear views and checked the bundled heritage variants for valid frame crops. Pixi selects the rear sheet before choosing the attack row, and mirrors the result for the other rear diagonal.

| Priority | Sheet and frames | Finding |
| --- | --- | --- |
| 1 | Kwame, plain and awakened rear attack, frames 1–4 | The sword starts on the shield side, is hidden on frame 3, then reappears on the shield side on frame 4. The attack reads as a backward swing. |
| 2 | Paladin, plain and awakened rear attack, frame 4 | The recovery shows his face, chest armour and the front of his shield. The previous three frames show his back. |
| 2 | Awakened Buccaneer, rear attack, frame 4 | The recovery repeats the front-facing silhouette, showing her face and chest immediately before returning to rear idle. |

The redraw replaces Kwame's full four-frame rear swing with a sword-side draw, overhead wind-up, extended strike and recovery. The Paladin and awakened Buccaneer receive a new rear-facing recovery pose in frame 4. The base Knight and Paladin use their existing plain-equipment recolouring tools on the new poses. The packed PNGs keep the same dimensions, frames and foot baseline; all other rows and frames compare pixel for pixel with the prior sheets.

The [art prompts](attack-redraw-art-prompts.md) and source images are retained. Run `python3 tools/attack-redraw/pack.py` to reapply the replacements after regenerating the underlying awakened sheets.

The original audit covered 2,574 attack frames. The frame crops are non-empty and inside their sheets. Typecheck, the web build and all six focused Knight, Paladin, resonance-facing and motion test files passed. The production unit renderer played all four attack frames on both rear diagonals at 360×780, 393×852 and 412×915 in a controlled browser fixture. Live fight timing, effects, and scripted skill and ultimate sequences were outside this pass.

## Smoother attack playback

The battle renderer adds one short transition pose to two-pose attack rows and two to longer rows. It places them immediately before the first and last pose changes, using the final 40% of the preceding pose's hold. Original poses still begin at their existing times. Basic swings, attack-based skill rows and staged attacks played from a battle sheet share this playback. The transitional textures lean the outgoing sprite toward the incoming pose with its feet anchored, retaining one silhouette. They are created from each facing's artwork and cached, so the sheets and offline asset list keep their existing format. Reduced motion uses the original authored poses. Dedicated cinematic sheets and menu reveals use their own playback.

Typecheck, web build and six focused test files passed. The browser fixture checked the authored poses, both transition slots, both rear directions and the reduced-motion bypass at the three supported portrait sizes.

## Kwame's drawn in-betweens

Kwame's basic attack now uses a separately drawn wind-up and follow-through in each facing. The two awakened strips are packed from the generated source art with `python3 tools/attack-redraw/pack-inbetweens.py`, which also derives the plain gear strips using the Knight's established palette conversion. The existing timing slots and original four cels still determine the sequence. The runtime chooses these drawn cels for Kwame's basic attack and uses the shared pose transitions on other battle rows.

Typecheck, web build and all six focused test files passed. The renderer selected the two drawn cels at both transition times for all four directions and both gear sets at the three portrait sizes. The built service worker includes all four strips.

## Drawn poses across the roster

The first roster batch adds 48 original cels for the Archer, Fire Wizard, Samurai, Kunoichi, Paladin and Buccaneer. Each has two new poses for the basic attack in the front and rear sheets, in plain and awakened gear. Together with Kwame, that covers 28 of the 234 basic attack sheets across 70 playable heroes, accounting for grade and equipment variants. Alternate attack rows are still pending. The other battle rows continue to use the shared transition playback.

The source strips and their sheet mapping are in `art-source/hero-attack-inbetweens/`. The [art prompts](hero-attack-inbetweens-art-prompts.md) record the generation brief for each strip. Run `python3 tools/attack-redraw/pack-hero-inbetweens.py` to regenerate the two-cell strips from those sources. `src/render/attackInbetweenArt.ts` registers the strips for the renderer and normal offline build.

Typecheck, web build and all six focused test files passed. The browser verified both drawn transition slots on all 28 registered strips at the three portrait sizes, including reduced-motion playback. The built service worker includes all 28 strips.

## Full-roster continuation

Drawn in-betweens cover all 248 playable basic attack rows now. The count includes the 234 ordinary, rear, grade and awakened sheets and 14 separately drawn Druid and Werewolf transformation sheets. Drawn cels also cover 223 of 247 alternate attack rows. An alternate can use the basic strip when both pairs of neighboring poses are pixel-identical. The asset registry preserves these exact matches and gives distinct alternate attacks their own sheets. Renderer timing and reduced-motion playback keep the original keys.

Image generation reached its usage limit before the last 24 alternate rows. The remaining front and rear alternate attacks belong to Plague Doctor, Astrologer, Inquisitor, Seraph, Corsair Surgeon, Harpooner, Sea Reaver, Vael, Astrax, Ilyra, Orrun and Nyxara. Their references are ready in the rollout workspace.

The Strigoi and Blood Gargoyle rear-wing review found the disputed wing construction in the original key poses as well as the new in-betweens. The correction needs a consistent rear sprite pass before repacking. [Rear-wing redraw prompts](vampire-rear-wings-art-prompts.md).

Rebuild the packed strips with `python3 tools/attack-redraw/pack-hero-inbetweens.py` and rebuild the offline asset imports with `python3 tools/attack-redraw/register-inbetweens.py`.

Final validation passed typecheck, the web build and six focused test files. All 451 packed strips have two non-empty cels with the expected dimensions and alpha. The build caches 449 strips by URL and inlines two. Chromium selected drawn textures at both transition slots across the registry at all three portrait sizes and verified the original keys are used under reduced motion.

## Review handoff

- [Six-pose animation samples](../samples/attack-animation-review/roster-drawn-inbetweens.gif)
- [Strigoi and Blood Gargoyle wing comparison](../samples/attack-animation-review/vampire-wing-review.png)
- [Alternate attack generation prompts](hero-attack-inbetweens-art-prompts.md#pending-alternate-attacks)
- [Rear-wing redraw prompts](vampire-rear-wings-art-prompts.md)

Both sets have since landed (below).

## Final alternates and rear wings (ART-WIRE-FINAL)

The owner's last two art pull requests are wired in: the remaining alternate attack in-betweens (#770, `art-source/hero-attack-inbetweens/`) and the Strigoi's and Blood Gargoyle's rear wings (#771, `art-source/vampire-rear-wings/`).

**Alternates.** `sources.json` maps the twelve new `-alternate` sources to their front and rear sheets, and `pack-hero-inbetweens.py` packs 23 new `_attack2` strips. The Plague Doctor and Seraph alternates cut at a higher alpha threshold (220), as the Illusionist's already did, to clear soft edges. Drawn cels now cover 246 of the 247 alternate rows. Every cel was checked against its two neighbouring keys for facing, model and line-up. Each sits on the same baseline and at the same height as its keys.

One strip is left out. Orrun's rear alternate turns the stag's head side-on in its first cel and sits off its keys' framing, so `mythic_orrun_back` keeps the shared lean on that row (`sources.json` gives it `null`). It is asked for again as a one-strip redraw ("Orrun's rear alternate, drawn again" in the in-between prompts). Plague Doctor's and Seraph's cels carry a faint light fringe drawn into the art itself. The higher threshold softens it, but it does not remove it. They face correctly and are on model, so they are kept.

**Rear wings.** `tools/attack-redraw/pack-vampire-wings.py` lays the new rear cels into a rear sheet (idle, walk, attack and alternate attack; hurt and dead untouched) and cuts the drawn in-betweens from the same sources into its strips. The Blood Gargoyle takes every cel. The Strigoi takes none yet. His new idle 1 to 4 and walk 1 to 3 face the viewer, with chest straps showing and wings behind the body, and the idle drops his gold greaves. A rear walk that mixes his old bat wings with the new cape-wings reads worse than either (the director's call), so his whole rear sheet stays as it was. Those seven cels are asked for again, facing away (`docs/notes/vampire-rear-wings-art-prompts.md`, "Strigoi: the seven cels facing away"; `docs/art-needed.md`, priority 2, with Orrun's rear alternate). The packer reads them from `art-source/vampire-rear-wings/nightstalker-away/` (`REDRAWN`) and lays his sheet only once all seven are there.

All strips are found by URL through `attackInbetweenArt.ts` (`python3 tools/attack-redraw/register-inbetweens.py` regenerates it), so the build's service worker caches them with no list to edit. It caches 472 by URL and inlines two. The rear sheets' idle boxes are remade (`python3 tools/summon-smooth/idle-boxes.py`), as the Gargoyle's new wings widen his.

Frame strips at the game's scale, with each row in the order it plays (key, drawn, key, key, drawn, key; drawn cels framed in gold), at the fight's layout scale and zoom at 393x852 on a two-pixel screen:

- [Alternates, front](../samples/art-wire-final/alternates-front.png)
- [Alternates, rear](../samples/art-wire-final/alternates-rear.png)
- [Blood Gargoyle (new) and Strigoi (unchanged), rear idle, walk, attack and alternate](../samples/art-wire-final/vampires-rear.png)

## ART-WIRE-5: the last two, held back again

Both redraws landed (PR #783, the Strigoi's seven cels facing away; PR #784, Orrun's rear alternate), and both came back off-model, so
neither is wired (the director's call, 3 December). The Strigoi's are smaller and stockier than his rear walk 5 to 8 and attacks, with a
bigger head, no harness straps, one draped cape-wing in place of the two shoulder lobes, and the feet higher in the cel;
`pack-vampire-wings.py` holds his sheet back (`HELD`) though every cel is now there. Orrun's stands upright and nearly side-on at the
alternates' larger scale, while his rear keys are a low crouched charge at a smaller size, so `sources.json` leaves it out. Every hero's
rear view is being audited (REAR-AUDIT) and redrawn where it is off (`docs/notes/rear-views-art-prompts.md`).
