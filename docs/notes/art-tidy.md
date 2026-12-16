# ART-TIDY: the art the build never shipped, removed

The director's call after CREDITS-NOW (`credits-now.md`): delete what `node tools/credits-now/audit.mjs --unused` found under
`src/art` (files the build neither bundles nor copies) unless a tool, test or pack script reads them; stop shipping the Drill Yard's
pictures; and mend the two shot tools that would not run.

## What went

274 files, 16.4 MB (17,219,394 bytes) out of the repository:

| Folder | Files | MB | What |
| --- | ---: | ---: | --- |
| `tavern/guests/` | 217 | 13.07 | the living tavern's resting heroes, Gwen and the room (HERO-FIELD took the tavern's place) |
| `ui/` | 1 | 2.49 | `tavern-hearth.png`, the tavern's painted room |
| `fx/` | 37 | 0.23 | the old magic and vfx strips, the arrows, the hit sparks, the Pixel Effects atlas picture |
| `hall/`, `library/` | 10 | 0.08 | the old PixelLab summoning hall and library pieces, and the braziers' flames |
| `loading/` | 3 | 0.38 | the old loading screen's attack rows and the moonlit keep (the Shattered Crown poster shows now) |
| `items/` | 2 | 0.00 | `rift_shard.png`, `star_chart.png` |
| `throne/` | 1 | 0.05 | `throne_room.png`, of unrecorded origin, never shipped |
| `crown-terrace/` | 3 | 0.13 | `drillYard-1..3.webp`, the Drill Yard's pictures, left behind by the Assault (RELEASE-TRIM) |

With them went code that only they served:

- `src/render/crownTerracePaint.ts` (the old Crown Terrace painter: nothing imported it; it held the hay picture);
- the tavern's and the old throne room's life in `src/render/ambientScenes.ts` (`SCENE_LIFE`, `SCENE_ART`): nothing drew either scene.

`credits-map.json` lost nine rules that now cover nothing, and `CREDITS.md` the lines for the files gone (the tavern paintings, the
arrows, the hit sparks, the Pixel Effects atlas, the old loading screens, the braziers' flames and the throne room). The Credits page lost the **Super Pixel Effects Gigapack** (unTied Games), which nothing kept draws now. The
summoning's light pillar (`hall/fx_light-pillar.png`), the one hall picture that ships, is credited to its maker, blueberry's **5000
Pixel Effects** (a six-frame 32px strip like the fight effects' strips, whose list names a light pillar). `test/credits-now.test.ts`'s
floor of files read is 3,500 now (3,937 are read).

## What stayed, though the build does not ship it

131 files that tests, pack scripts and the build-time tables read:

- `camp/standard.png`: `tools/summon-art/cut.py` cuts the war standard from it;
- `units/hero_res_<id>.png` and `_back.png` (22) and `units/hero_soldier.png`, `_back.png`: the hero sheets the Resonance art stands in
  for (`src/render/resonanceArt.ts`); `tools/summon-smooth/idle-boxes.py` reads them for the idle-box table (`render/idleBoxData.ts`,
  whose test checks each file's size) and `tools/resonance/apply.cjs` names them.

- `equip/` (60): the talent trees name their nodes' icons there, and `test/talents.test.ts` checks each is a file;
- `castle/` (36): the old castle scene's table of pictures (`render/castleSpots.ts` `SPRITE_SIZE`), which `test/castleScene.test.ts`
  holds to the folder, file by file;
- `camp/` (10): the old war camp's pictures, whose sizes `test/camp.test.ts` checks against `render/campSpots.ts`'s plan.

The full suite found these three: the first pass deleted them and the next commit put them back. Whether those tables and their tests
should go too (and the pictures with them) is a question for later: the castle scene and the old camp are not drawn now.

`src/art/fx/pack/atlas.json` stays as the effects' name catalogue (`fxSheets.ts`); `tools/fx-atlas.py` would write its picture again.

## The two tools

- `tools/store-ready/shots.mjs` (the Play listing's pictures) stopped at the loading card. It was not the fixed clock: the collector's
  save had no king chosen (`king.owned: []`), so the page waited for the king's pick behind the loading card. Found by halving the save
  until it loaded. `tools/lib/settledSave.mjs`'s `settled()` now gives a save with no king the Iron Stag, and the store tool lays it over
  its save (the gates settled, every tutorial read) and clears every first-time card (by its Close, else its main button) until none
  comes for a second and a half. `phone-6-camp.png` is retaken from the collector's save.
- `tools/store-ready/credits-shots.mjs` (the Credits page's pictures) was blocked by the castle gates' one-time note (`#gateSettled`) and
  the tutorial card after it, over Settings on a fresh save: both are closed first now. Its pictures in `docs/samples/store-credits/`
  are retaken.

## Sizes

- Repository: 274 files and 16.4 MB fewer under `src/art`.
- `out/web`: 392,717,989 bytes before, 392,577,129 after (140,860 less: only the Drill Yard's three pictures had shipped).

## Checked

`node tools/credits-now/audit.mjs` (every asset file credited, no stale rule); `npm run typecheck`; `npm run web`; the full
`npm test`; `node tools/store-ready/shots.mjs camp`; `node tools/store-ready/credits-shots.mjs`.
