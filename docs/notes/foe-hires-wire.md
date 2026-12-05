# FOE-HIRES-WIRE: the foe sheets painted at twice the density, wired in

FOE-HIRES (`foe-hires.md`) sent 26 foe sheets to be painted again at twice the pixel density on the same grid
(`foe-hires-art-prompts.md`). Three art pull requests brought all 26 back (#839 the army foes, #840 the bosses, #841 the golems and
Vaelkhar, all in `art-source/foe-hires/`). Each was checked against its prompt, cel for cel against the sheet it replaces. 21 passed
and are wired in; 5 are sent back with their faults, and keep their old sheets.

## How a sheet is wired

The board draws a sheet painted again in place of the old one, at a **resolution of 2** (`sheets.ts`, `loadSheet`: an `ImageSource`
with `resolution: FOE_HIRES_DENSITY`). Pixi then measures every frame in the old sheet's units: each frame's rectangle, the sprite's
size (`def.scale` x the frame), its anchor and feet, and the figure's box (`figureOf`, from `sheets.json`'s layout) are all the same
numbers as before. So the foe stands exactly as large and in the same place on the board, with twice the detail in each direction.

- **What is unchanged:** the sim (no rule reads a picture), `sheets.json`, the hit and target boxes (from the layout's `figure` and the
  def's `scale`, in layout units), the frame timings and row order (from the layout), the facing (`facesRight`), the idle boxes
  (`render/idleBoxData.ts` is measured from the 1x sheets, and nothing that reads it draws the board's sheet), the shadows and the
  tap targets.
- **The pages drawn on a canvas** (the codex, the party line, the camp, the cards and portraits) keep the old 1x sheet: `loadSheet`
  keeps the 1x image for them (`images`), and the board's sheet is used by the board only.
- **The attack's in-betweens** (`attackTexture`) draw at the sheet's own resolution, so a tween made from a painted sheet is as sharp.
  None of the 21 has in-between strips today.
- **A picture too wide for a phone:** a phone's graphics card may take no picture wider than 4096 px (`FOE_HIRES_MAX_W`). The Gorgon
  Queen's painting is 4544 px wide (16 cels a line), so `pack.py` lays it out again 8 cels a line, each row on two lines, cel for
  cel and pixel for pixel (`FOE_HIRES[id].perRow`, `.lines`; `hiresCel`). Every other sheet keeps its painting's layout.
- **Offline:** each picture is imported by `src/render/foeHiresArt.ts`, so the build writes it as lossless WebP beside game.js and
  lists it in the service worker's `ART_FILES`, like every imported picture. If one fails to load, the foe falls back to its old
  sheet.

## Tools

| Command | What it does |
| --- | --- |
| `python3 tools/foe-hires/check.py [--out dir] [sheet ...]` | Checks each painting against its prompt and old sheet: its size (exactly 2x), each cel filled or empty as the old, the idle feet's row (twice the old baseline, within 3 px) and body height (within 12%), the silhouette (the new cel halved against the old: the share of the two shapes in common, and against the old mirrored, for the facing), figures cut off at a cel's edge, the colours (the figure's mean colour, old against new), a halo (half see-through pixels) and loose specks. Writes `check.json` and a contact sheet per sheet (`check-<sheet>.png`: each row's old cels blown up over the new ones; the five sent back are kept in `docs/samples/foe-hires-wire/` as lossless WebP). |
| `python3 tools/foe-hires/pack.py` | Packs the sheets in its `ACCEPTED` list into `src/art/units/hires/` (laying out again any sheet wider than 4096 px) and writes `src/render/foeHiresData.ts` and `foeHiresArt.ts`. To land a sheet sent back once it is painted again: check it, add it to `ACCEPTED`, run this and take it out of the test's sent-back list. |
| `ROOT=<build> [SIZES=393,360,412] [GPU=1] node tools/foe-hires/wire-shots.mjs <prefix> [scene ...]` | With `GPU=1`, takes no shots but reads what each fight holds on the graphics card (every picture the renderer has handed over, 4 bytes a pixel) and the fighters' sheets among it. Otherwise shoots each fight (a wave of each army's foes, every boss, Vaelkhar), the whole screen and 3x close-ups of each wired foe on the board, into `docs/samples/foe-hires-wire/`. For "before", build with the two data modules emptied into another folder. |

## The check

What each prompt demanded, and what came back:

- **Grid, size and order:** all 26 exactly twice the old sheet, on the same grid, each row in the old order, no cel filled or empty
  against the old. So the frame timings and the rows (walk, attack, idle, hurt, dead) carry over unchanged.
- **Feet and size:** every sheet's idle feet on the prompt's row (within 3 px at 2x) and body height within 12%.
- **Facing:** all to the right, as the old sheets (the silhouette against the old one well above the mirrored).
- **Background:** all fully clear, no halo (under 6% half see-through pixels, the soft edge of painted pixel art) and no loose specks
  worth the name.
- **Cut off:** nothing cut off at a cel's edge that the old one kept clear of.
- **Colour and silhouette:** the shapes match the old cels throughout, except where noted below. Where the colours moved, they moved
  towards the foe's painting (`src/art/cine/foe-*.webp`), as the prompts asked: the Bone Captain's tricorn, the armoured Skeleton,
  the Stone Golem's brown stone, and brighter golems, orcs and Imp. These are accepted.

Then each contact sheet was read by eye, cel by cel, for what a number does not catch.

### Landed (21)

The Orc Grunt, Orc Brute, Skeleton, Skeleton Spearman, the Black and Red Werewolves, the second and third Grove Satyrs and the Imp;
the Alpha Werewolf, Boar King, Bone Captain, Devil Leader, Gorgon Queen, Orc Warlord, Minotaur Champion and Orc Chieftain; the Stone,
Magma and Iron Golems and Vaelkhar.

### Sent back (5), each keeping its old sheet

| Sheet | The fault |
| --- | --- |
| Orc Archer (`hk_orc_archer`) | Attack cels 4 and 5 never raise or draw the bow: it stays low, then points backwards. The bow has no string in any cel, where the old sheet is strung. |
| Bone Archer (`skeleton_archer`) | Attack cels 6 to 9 have no bow: the arms reach out empty. Attack cels 10 to 15 draw the bow with no string or arrow, so the shot never reads. The last attack cel is drawn smaller than the rest. |
| White Werewolf (`werewolf_white`) | Walk cels 7 to 11 sink lower and stretch longer cel by cel, so the walk jumps as it loops from cel 11 back to cel 1. |
| Grove Satyr, the first (`satyr_1`) | Dead cel 4 is a large upright close-up of her head and body, not her lying fallen. Her missing ram horns follow her painting and are not a fault. |
| Nine-Tails (`nine_tails`) | Attack cels 7 to 10 draw her about one and a half times her size, so she swells mid-attack. The blue water spray at the right of attack cels 9 and 10 is mostly gone. |

Each prompt in `docs/art-needed.md` (and `foe-hires-art-prompts.md`) now ends with a "SECOND TRY" sentence naming its fix. The
contact sheets of the five are in `docs/samples/foe-hires-wire/check-<sheet>.webp`, and the check's numbers for all 26 in `check.json`.
`test/foe-hires-wire.test.ts` checks that the five are not wired.

## The cost

Twice the density is four times the pixels. A sheet on the graphics card is 4 bytes a pixel, and texReady keeps a fight's fighter
sheets there while its board is up (`texReady.ts`, MARCH-STUTTER).

| | Old sheets | Painted again |
| --- | --- | --- |
| All 21 | 38.1 MB | 147.6 MB |
| The orcs' wave 15 (the Warlord and his orcs) | 3.5 MB | 12.5 MB |
| The beasts' wave 15 (the Boar King, the Alpha and the werewolves) | 9.0 MB | 29.5 MB |
| The labyrinth's wave 15 (the Minotaur Champion) | 3.1 MB | 12.5 MB |
| The golems' wave (all three) | 7.9 MB | 31.5 MB |
| The undead's wave 8 (the Bone Captain and the skeletons) | 5.8 MB | 17.3 MB |

The largest single picture is the Minotaur Champion's, 12.5 MB on the card (3.1 MB before). No fight draws more than a few of the
21: the table sums the sheets each fight uses, and the live reading below counts what is really on the card. The download grows by 18 MB of lossless WebP (24.7 MB as PNG in the repo).

Measured in the game, with every picture the renderer had handed to the graphics card counted in each fight at 393 (`GPU=1`, before
against after, the same fights and seeds):

| Fight | All the card holds | The fighters' sheets |
| --- | --- | --- |
| The orcs, wave 6 | 46.6 → 50.7 MB | 12.5 → 16.6 MB |
| The undead, wave 4 | 52.3 → 60.4 MB | 15.3 → 23.4 MB |
| The beasts, wave 4 | 52.9 → 65.9 MB | 15.0 → 27.9 MB |
| The wildwood, wave 1 | 51.9 → 57.2 MB | 13.2 → 18.5 MB |
| The infernal army, wave 3 | 49.9 → 51.3 MB | 12.6 → 13.9 MB |
| The golems, wave 3 | 57.3 → 81.0 MB | 18.5 → 42.1 MB |
| The Orc Chieftain | 49.7 → 53.8 MB | 12.5 → 16.6 MB |
| The Orc Warlord | 50.7 → 59.7 MB | 14.1 → 23.1 MB |
| The Bone Captain | 48.9 → 60.1 MB | 16.4 → 27.9 MB |
| The Alpha Werewolf | 57.0 → 76.0 MB | 19.3 → 38.6 MB |
| The Boar King | 42.5 → 63.1 MB | 19.6 → 38.4 MB |
| The Gorgon Queen | 64.4 → 69.5 MB | 24.4 → 31.8 MB |
| The Minotaur Champion | 75.0 → 84.3 MB | 30.7 → 40.1 MB |
| The Devil Leader | 52.8 → 61.3 MB | 15.1 → 23.9 MB |
| Vaelkhar among the golems | 59.1 → 87.6 MB | 17.6 → 38.3 MB |

The most any fight holds is under 90 MB (the golems with Vaelkhar), up by at most 29 MB: within reason for a phone. The sheets are
handed over as texReady already does it, on a still frame while the board is up, so no new upload falls mid-fight.

The wave-delay measure (`tools/wave-delay/delays.mjs --work`) was tried on both builds and gave nothing here: its stepped battle
clock never moved on this machine (0 frames drawn in 31 minutes), on the old build as on the new, so it was stopped and the card was
read directly as above. The cool-run measure was not run for the same reason.

The foes stand at exactly the same size: each one's device pixels per sheet pixel, read live, are the same before and after in every
fight (for example the Orc Warlord at 2.049 at 360 and 2.358 at 412, and the Minotaur Champion at 3.837 at 393).

## Shots

`docs/samples/foe-hires-wire/`: `before-<scene>-393.webp` and `after-<scene>-393.webp` for each fight (and `-360`, `-412` for the
Orc Warlord's); the orcs' wave has no close-up of its archer, who stood off the screen, and `before-zoom-<scene>-<sheet>.webp` / `after-zoom-...` for 3x close-ups of each wired foe on the board. The scenes:
`orcs`, `undead`, `beasts`, `wildwood`, `infernal`, `golems` (a wave of each army's foes), `chieftain`, `warlord`, `boneCaptain`,
`alpha`, `boarKing`, `gorgonQueen`, `minotaurChampion`, `devilLeader` (every boss but the Nine-Tails, sent back) and `vaelkhar`.

## Checks run

- `npx tsc --noEmit`: clean.
- `npm test -- foe-hires store-credits ui-standard wave-delay march-stutter`: 34 of 34 pass; `npm test -- updates eidolon-smooth summon sheets`: 76 of 76 pass.
- `npm run web`: builds; the 21 pictures are written as lossless WebP (18 MB) and listed in `sw.js`.
- The shots above, with no page errors.
