# ART-WIRE-6b: the kept relics, the Burning Boons, the relic pieces, the last calm idles and the last rear strip

Five of the owner's art branches merged and wired in: #862 `art/kept-relics`, #873 `art/burning-boons`, #863 `art/relic-fx`, #872
`art/calm-idles` and #871 `art/rear-art-2`. Not taken: #869 (the werewolf, rejected) and #874. (Named 6b because `art-wire-6.md` is
an older batch's note: the Drill Yard and the first Necropolis and Elder Root sheets.)

## What went where

- **The 17 kept relics' icons and their glows** (`art-source/kept-relics/<id>.png`, `<id>-glow.png`). `python3 tools/art-wire-6b/pack.py`
  packs each the run relics' way (`tools/relics/import-relic-icons.py`: trimmed to its visible pixels, fitted inside a 4% margin, 128 px)
  to `src/art/relics/<id>.webp`, and its glow with the very same crop and scale on a canvas 16 px wider a side (160 px), so the halo is
  kept, to `<id>-glow.webp`. `relicLookRules.ts`: `PAINTED` lists the 17, `relicArt` gives each its own painting, `relicGlow` its glow;
  `STAND_IN` is empty (a relic added later borrows a run relic there until painted). `relicIcon` lays the glow (`.krGlow`) behind the
  painting, 11% of the icon beyond it a side, so the two line up exactly; it breathes (`krGlow`: opacity 0.55 to 1 and a 3% swell over
  2.8 s, each relic at its own phase). Reduced motion and the saver hold it still at 0.8. A locked relic shows no glow, only its silhouette.
  The glow lies under RELIC-FX's frame, so it shows round the object inside the window; the frame's own light still plays over it.
- **The two Burning Boons** (`art-source/relics/bellows.png`, `fireBucket.png`), packed the run relics' way over the recoloured stand-ins
  in `src/art/relics/`.
- **The Reliquary** (`art-source/relic-fx/reliquary.png`): the Armoury is the Reliquary now, so its painting stands at the head of its
  building card and wherever the Castle draws its building's picture (`castleArt.ts` `buildingArt`, `RELIQUARY_ART`), trimmed into 400 px
  (`src/art/castle-remake/reliquary.webp`, served as `ui/castle/reliquary.webp`, cached for offline). On the Castle map (KEEP-MAP) the
  Armoury's Blender render still stands on its plot: the prompt asked for this painting as the reference a builder models the map's
  building after in Blender (KEEP-MAP 3's kit), which is a job of its own.
- **The Relic Altar** (`relic-altar.png`): at the head of the Relic Altar's card in the Summoning Sanctum (`.krAltarArt`), in place of the
  violet orb, its gold light breathing (`src/art/fx/relic/relic-altar.webp`, 192 px, bundled).
- **The Unique frame's painted base** (`frame-unique.png`): laid under the Unique's round Blender frame (`relicFrame` adds `.rfBase` for a
  Unique, in the frame's own box: its window, 135 of 216 px, is the frame's 90 of 144), so the obsidian ring is painted and the corona and
  sparks still turn over it (`src/art/fx/relic/frame-unique.webp`, bundled).
- **Ayame's and Edmund's calm idles** (`art-source/calm-idles/hero_res_kunoichi/`, `hero_res_tyrant/`): `check.py` passed both (0
  faults; Ayame slid 6 px to the reference's feet, Edmund 1 px), laid by `tools/art-wire-heroes/lay-idles.py`; `tools/calm-idles/audit.py`
  now flags none of 314 idles, so the calmed list is empty and no hero breathes in code. `idle-boxes.py` changed only their two rows.
  Ayame has her long red scarf; Edmund his red and black armour and stands still.
- **The awakened Demon Swordsman's rear attack in-betweens** (`demon-swordsman-awakened-rear.png`, the third try): the broad red-glowing
  blade and the holed cape now. Its row added to `art-source/hero-attack-inbetweens/sources.json`, packed by
  `tools/attack-redraw/pack-hero-inbetweens.py demon-swordsman-awakened-rear` and registered by `register-inbetweens.py`.

`docs/art-needed.md`: the five rows moved to Done and their prompts taken out (the notes keep them). `CREDITS.md` credits each.

## Tests changed

The art landing changed three owner-approved states, so their coverage moved with it (none loosened):
`kept-relics-ui.test.ts` checks every relic's own painting and glow and an empty `STAND_IN`, and the glow's stillness under reduced
motion and the saver; `relicIcons.test.ts` lets `src/art/relics/` hold the kept relics' paintings and glows beside the Boons' (and
nothing else); `art-wire-heroes.test.ts` asks for the Demon Swordsman's attack strip too; `calm-idles.test.ts` checks Ayame and Edmund
are off the list and tests the code's breath on a sheet put on the list for the test (none is left).

## Checks

- `npm run typecheck`, `npm run web` (the glows and the Reliquary in the service worker's FILES).
- `npm test -- art-wire calm-idles castle keep-map hall-keep kept-relics relic store-credits art-needed attack summon-smooth idle rear
  ui-standard`: 199 tests pass.
- Shots at 393x852, 360x780 and 412x915 in `docs/samples/art-wire-6b/` (the tools write JPEG; the samples kept are WebP, quality 80):
  - the relic collection: `reliquary-<w>`, `reliquary2-<w>`, `reliquary3-<w>` (the Uniques on their painted base), `card-<w>`,
    `picker-<w>`, `council-<w>`, `set-<w>`, `reveal-<w>`, `rankup-<w>`, `stall-<w>`; the Relic Altar `altar-<w>`; the Reliquary's card
    `building-<w>` (`node tools/kept-relics/shots.mjs`, which now marks the Decree and Relics tutorials seen);
  - a fight with a relic acting by the king's disc: `fight-<w>` (the 412 check timed out once and passed on a second run);
  - the Boons: `boons-<w>` (the Bellows and the Bucket beside the Siege Drum) and `boon-<w>` (`node tools/kept-relics-5/shots.mjs`,
    with its `tutorial-<w>`);
  - both heroes idling: `idles-field-<w>`, `idle-ayame-<w>`, `idle-edmund-<w>` (a frame every 300 ms for 3.6 s;
    `node tools/art-wire-6b/idles.mjs`).
