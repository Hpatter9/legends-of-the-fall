# FOE-HIRES: the foes sharpened for a phone

The owner's ask: "lets go through and sharpen the opponents sprites like we did with the heroes so they read better on a phone". As with
HERO-HIRES (`hero-hires.md`): measure first, wire the cheap fixes that clearly help, and send the rest to be painted.

What landed:

- **Painted faces** in place of the cropped sprite wherever a foe's painting already exists (28 foes, and every foe drawn from one of their sheets).
- **Prompts** for 26 foe sheets to be painted again at twice the pixel density, the foes seen most first.

The board's sprites are unchanged: no gameplay, size, reach or hit box moves.

## Tools

| Command | What it does |
| --- | --- |
| `npx esbuild tools/foe-hires/sizes.ts --bundle --platform=node --outfile=/tmp/s.cjs && node /tmp/s.cjs [--zoom 2.08] [--json]` | Lists every foe sheet: army foes and bosses, the Calamity's elites, the Eidolons' trial beings, the heroes' summons. Gives each one's frame, figure height, scale, size, and device px per sheet px at 393, 360 and 412 (stage resolution 3). |
| `python3 tools/foe-hires/sheets.py <sizes.json>` | Per sheet: whether it is an exact nearest blow-up, how much detail it holds (a Lanczos halve and regrow), and where a figure runs over its cel's edge. |
| `node tools/foe-hires/shots.mjs [prefix] [scene ...]` (after `npm run web`) | Shoots each scene at 393x852, 360x780 and 412x915 at a device pixel ratio of 3. The scenes are `wave`, `beasts`, `undead`, `boss`, `warroom`, `card` and `codex`. It also takes 3x close-ups of the foes on the board at 393 and prints each foe's live device px per sheet px and its sampling. Output goes to `docs/samples/foe-hires/`. |
| `python3 tools/foe-hires/faces.py [--sheet out.png]` | Cuts the painted faces. |
| `python3 tools/foe-hires/esrgan-trial.py <models> <out>` | The upscale trial. |
| `python3 tools/foe-hires/prompts.py [--block]` | Writes the prompts. |

## The measures

Device px per sheet px = figure scale x size (a boss 1.5, a Calamity elite leader 1.3) x layout scale (393: 0.583, 360: 0.531,
412: 0.613) x camera zoom x stage resolution (3, `RES.full`).

HERO-HIRES measured at zoom 1.36, where the heroes stand at about 1.24. But a fight's follow camera stands at about **2.1** (read live:
2.05 to 2.10, the undead's wave 1.2 to 1.97). There every figure is half as large again.

The live readings match the model. At 393:

| Foe | Live | The model at 2.08 |
| --- | --- | --- |
| Orc Grunt | 2.26 | 2.29 |
| Black Werewolf | 2.95 | 2.95 |
| Orc Warlord | 2.64 | 2.62 (the boss wave's narrower layout) |

The 80 foe sheets, smallest first (`foe-sizes` in the tool's JSON; every sheet named by its first foes):

| Sheets | Device px per sheet px (393 / 360 / 412, zoom 1.36) | In a fight (393, zoom 2.08) | Reads |
| --- | --- | --- | --- |
| Demon, Cindra; magma, iron golems and the Warden | 0.93–0.97 / 0.85–0.89 / 0.97–1.02 | 1.42–1.49 | below 1 only at the deploy's widest; sharp in a fight |
| Ogre, Vexor, Thrum; stone and crystal golems; the summoned wolves and standard | 1.00–1.07 | 1.53–1.64 | fine |
| Tengu, minotaurs, yokai, gorgons, Orc Brute, the Mythic trial beings, Orc Grunt, Imp, Skeleton Spearman | 1.14–1.59 | 1.75–2.44 | fine to a little blocky |
| Orc Archer, the satyrs, the skeletons, the three werewolves, Ysolde | 1.64–1.93 | 2.51–2.95 | **blocky**: small figures (57–67 px tall) |
| Bosses: lich, the forest bosses, demon lord, horned ogre, oni, shaman, boar, devil leader, Orc Warlord | 1.61–1.96 | 2.45–3.00 | blocky |
| Bosses: the Eidolons, sapphire and forge golems, Vaelkhar, Orc Chieftain, Bone Captain | 2.14–2.92 | 3.27–4.47 | **very blocky** |
| Bosses: Minotaur Champion, Nine-Tails, Gorgon Queen, Alpha Werewolf | 3.35–3.75 | 5.13–5.73 | **very blocky**: a foe's small sheet drawn at boss size |

The sampling and the sheets themselves:

- **Sampling:** every foe sheet samples nearest (`scaleMode` read live), as do the heroes' (`TextureSource.defaultOptions`). Nothing samples linear.
- **Blow-ups:** none is an exact nearest blow-up (`sheets.py`): the blocky ones are small drawings, not enlarged ones.
- **Soft sheets** (little detail for their size): the golems (stone 6.8, magma 7.5, iron 8.9, forge 10.3, sapphire 10.8), Vaelkhar (7.5) and Gorm (10.7), the Warden (9.3), the summoned dire wolf (8.3) and wraith (10.5). The others score 14–44.
- **Bleed:** none seen in the close-ups. The sampling is nearest on whole-pixel frames, so no neighbour bleeds in. Fifteen sheets have a figure running over its cel's edge, a part of it cut off or sitting in the next cel. Nine-Tails and Brakka have two such edges; Hollow, the Orc Warlord, the Devil Leader, Ysolde, the Boar King, the Shaman King, the forest bosses 1 and 2, the third satyr, the Orc Grunt and Kuro have one. This is in the drawing, so padding would not mend it; the repaints redraw the cels.

### Faces and portraits

Where the foes are shown small:

| Place | Before | Now |
| --- | --- | --- |
| Boss intro (`main.ts`) | the herald's painting, else the whole sprite figure | unchanged |
| Boss bar | the name and health only, no picture | unchanged |
| War Room army page | the army's painted keepsake (`trophyPicture`); its camps are the war table's own pieces | unchanged |
| Codex, bestiary | a 52 px sprite crop; the Calamity's heralds already showed their painted face | **the painted face** |
| A foe's unit card | a 48 px sprite crop | **the painted face** |
| Nemesis board and its cards | a sprite crop (`face`) | **the painted face** |
| Taunt cut-in | a 96 px sprite crop shown at 46 | **the painted face** |
| Duel bar | 28 px sprite crops | **the painted face** for the foe |
| Daily card's boss | a 96/144 px sprite crop shown at 72/144 | **the painted face** |

## What was wired (cheap fixes)

**Painted faces.** The 28 foes the films show have a painting each (`src/art/cine/foe-<id>.webp`, 1024 x 1536 cutouts).

- **Cutting:** `tools/foe-hires/faces.py` cuts a square round each head. It finds the top of the figure once thin things (staffs, spears) are opened away, or uses a box set by eye where that misses: a raised club, a mushroom cap, a mane, flames.
- **Files:** `src/art/foe-faces/<id>.webp`, 192 px, 620 kB in all. They are served as `foe-faces/<id>.webp` and listed in the service worker, so they play offline.
- **Which foes:** `foeFaceRules.ts` says which foes show a face: a painted foe, or any foe drawn from a painted foe's sheet (the six Calamity heralds, the plain Ogre, the Imp, the packs' White Werewolf). These are the same figure.
- **Drawing:** `foeFace.ts` draws the face into a canvas at three times the size it is shown, smoothed. The sprite's crop stands in until the face loads, and stays if it never does.
- **Styling:** `foeFace.css` keeps the place's own size and turns off `pixelated` for the painting.
- **Callers:** the unit card, the nemesis face, the taunt cut-in, the duel bar, the daily's boss and the codex's bestiary.
- **Not changed:** a hero's portrait is unchanged.

Considered and not wired:

- **A scale per foe landing on whole device pixels.** It cannot hold: the layout scale differs by phone (0.53–0.61), and the camera's zoom moves all the time (the deploy's fit, the fight's follow, every pinch). A scale snapped for one would be off for the rest.
- **Padding or extruded frames.** There is no sampling bleed to stop (above). The cut figures are in the drawing.
- **Linear sampling with mipmaps for the sheets below 1.** They are below 1 only at the deploy's widest zoom and at 1.4–1.5 in a fight. Mipmaps would soften them in exchange for little.
- **Real-ESRGAN** (the anime x4 model, as HERO-HIRES tried; `docs/samples/foe-hires/esrgan-*.png`, each the frame as the phone shows it beside the model's at the same size). It smooths the gear well but redraws the faces: the Orc Archer's face becomes a blank, the skeleton's skull loses its eyes, and the werewolf goes from painted pixels to smooth vector shapes. The brief: if the faces get redrawn, don't wire it.

## The art (`foe-hires-art-prompts.md`)

26 sheets are to be painted again at twice the pixel density, on the same grid at twice the size, cel for cel. The builder then halves
the scale the sheet is drawn at, so the foe stands exactly as large as now. Each prompt gives the sheet's own grid, rows, baseline and
body height (`prompts.py` reads them from the sheet), the sheet as the reference for every pose and, where one exists, the foe's
painting for the face and gear. Every prompt is also in `docs/art-needed.md` in full.

| Priority | Group | Branch | Sheets |
| --- | --- | --- | --- |
| 1 | Army foes, in nearly every wave | `art/foe-hires-army` | 13: Orc Grunt, Orc Archer, Orc Brute, Skeleton, Bone Archer, Skeleton Spearman, the three Werewolves, the three Grove Satyrs, the Imp |
| 1 | Bosses | `art/foe-hires-bosses` | 9: Alpha Werewolf, Gorgon Queen, Nine-Tails, Minotaur Champion, Bone Captain, Orc Chieftain, Orc Warlord, Devil Leader, Boar King |
| 2 | Soft sheets | `art/foe-hires-golems` | 4: Stone, Magma and Iron Golems, Vaelkhar |

Until each lands, its foe keeps its sheet.

## Shots (`docs/samples/foe-hires/`)

Each scene was shot `before-` and `after-` (WebP) at 393, 360 and 412 (DPR 3):

- `wave`: the orcs' wave 6, a full band;
- `beasts`: the werewolves;
- `undead`: the skeletons;
- `boss`: the orcs' wave 15, the Orc Warlord;
- `warroom`: the orcs' War Room page.

The 3x close-ups of foes on the board are `before-zoom-*` (393). The board's sprites are the same before and after: only the art can change them.

The faces' shots are `after-card-*` (the Orc Warlord's unit card) and `after-codex-*` (the bestiary).

## Cost

The change draws nothing on the board. The faces are small canvases drawn once each where a sprite crop was drawn before.

`node tools/cool-run/measure.mjs --nodraw --only deploy,fight --runs 3` (412x915 @3, 4x CPU, 120 Hz, the median of three runs), main's
build (0.703.0, `008b36d88`) against this branch:

| Screen | Main: frames/s, busy ms/s, frame mean / worst | This branch |
| --- | --- | --- |
| Deploy, six runes | 11.4, 987, 86.4 / 117.1 ms | 12.2, 996, 81.7 / 125.5 ms |
| Fight wave | 6.6, 1031, 150.5 / 435.2 ms | 7.6, 1015, 131.2 / 383.7 ms |

Level with main: each difference is within the run-to-run spread seen before (a third on this shared machine).

## Checks

- `test/foe-hires.test.ts`:
  - every painted foe has its face and painting;
  - sheet sharing (the heralds, the Ogre, the Imp);
  - none for a hero or an unpainted foe;
  - the build serves the faces offline and smooths them.
- `npm run typecheck`, `npm run web`, and `npm test -- foe-hires ui-standard nemesis duel daily codex`.

## BOSS-INTRO-FACES: the boss's intro card painted

The boss's intro card (`main.ts` `startIntro`, as a boss's wave is set up) showed the herald's painting for the six Calamity heralds, and
for every other boss the sprite's whole figure blown up to fill the card: four to six screen pixels a sheet pixel, the blockiest sight
in the game. It now shows, where the boss has no herald painting, its cine painting (`bossFigure` in `foeFace.ts`: the painting of its
kind, or of the painted foe drawn from its sheet, through `figArt` in `render/paintedArt.ts`, already bundled for the films, so no new
file). The painting is an upright 2:3 figure: the card's picture is as tall as a herald's bust and two thirds as wide
(`#bossCard .heraldIntro.bossFigure`), with the herald's slide-in and its reduced-motion fade.

Every army boss has a painting but the Wildwood's second (`forestBoss2`), which keeps its sprite (`test/foe-hires.test.ts`). The Alpha
Werewolf's painting is the beast standing in armour where its sprite crouches: the film's look, not the board's.

Shots: `node tools/boss-intro-faces/shots.mjs [prefix]` (`ROOT=` another build for the before) plays the orcs', the undead's and the
beasts' first bosses (the Orc Chieftain, the Bone Captain, the Alpha Werewolf) at the three phones, DPR 3:
`docs/samples/boss-intro-faces/before-*` (main 0.706.0) and `after-*`, and `before-after-393.webp` side by side.
