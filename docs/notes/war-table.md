# WAR-TABLE: the Armies page as a campaign map on a war-room table

The owner: the Armies page (the War Room) is a big paper map lying on a war-room table, panned and pinched with the finger to see it all,
the keep at its centre and the camps of every army round it; each army a plaque standing on the map as a table miniature; a tap opens
the army's full page; an army not yet met is a mystery, a question-mark piece with its name and details hidden.

**This is the look round** (stand-ins, wired into the page so it can be tried): the director judges the layout before the art.

## What is built

- **The rules** (`src/warTableRules.ts`, pure, tested in `test/war-table.test.ts`): the world (a table of 1500 x 2300 world px, the map of
  1160 x 1960 on it with oak showing all round); the keep at the map's heart; each army's camp by its order on the march, spiralling out
  from the keep (`CAMP_SPOTS`, `campAt`); a camp's state (`campStates`: beaten, the next to fight (the first open and not cleared), met,
  or a mystery); the ink road from the keep to a camp (`roadOf`); the camera (`zoomLimits`: out to the whole table, in to about four
  screens of map across; `homeZoom`: the map two and a half screens across, so two to three screens to pan each way; `clampCam`;
  `homeCam`: on the next army, pulled towards the keep); the taps (`tapAt`, a piece's reach 78 world px and never under 22 px on the
  screen, so 44 px across at any zoom); the candles' flicker and the next army's glow, both still with motion reduced. 30 frames a second
  at rest and 60 while a finger moves it (`mapFps`, `mapRes` from the keep map).
- **The view** (`src/warTableView.ts`): one canvas. The table and the map are stand-ins drawn in code, once a state: oak planks, the
  parchment with blotches and a dark edge, the sea down each side, a compass, each army's lands round its camp (a wash of the land's
  colour and a mapmaker's marks: tents, peaks, crosses, pines, reeds, columns...), the ink roads to the camps met, and fog over the lands
  not met. The pieces are the Blender stand-ins (`tools/war-table/blender/build.py`, `src/art/war-table/`, `src/warTableArtData.ts`): an
  oak plinth with a brass band and a plaque leaning back, the army's boss keepsake painted on its face by the game; a brass "?" for an
  army not met; a dagger by each army beaten; the keep's round plinth with the KEEP-MAP keep at the castle's stage on it; brass weights on
  the map's corners and a dagger pinning one; candles at the edge with a flickering flame and pool of light. The next army stands in a
  warm, pulsing glow. Names and stars on small plates under the plinths, once zoomed in to read.
- **The army's page** (`openArmyPage` in `src/armiesView.ts`): a standard ornate sheet with "‹ Back": the army's keepsake, its name and
  stars, and everything its information showed (strength, Weak to and Resists, the tiers, the suggested challenge, the star track and
  chests, the conditions, the rewards, Auto and Prepare Battle). A mystery's page: a "?" medallion, "An unknown army", and what opens it.

## Still to do (after the look round)

- The art (17 images: `docs/notes/war-table-art-prompts.md`, a row in `docs/art-needed.md`), wired in by file name as it lands.
- ARMIES-SWIPE retires: the swipe card's rules (`src/armySwipeRules.ts`), its test and its shots tool, the War Room's old styles.
- The full checks: the three phones, the tools that open the old swipe card (`tools/war-room/checks.mjs`, `tools/armies-swipe/shots.mjs`...).

## Checks so far

- `npm run typecheck`, `npm run web`, `npm test -- war-table armies` (the new tests pass; the ARMIES-SWIPE test that the page uses the
  swipe rules fails, as the page no longer does: it retires with them).
- `node tools/war-table/shots.mjs` at 393x852, 360x780 and 412x915: the map as it opens, the whole table, the pieces close, a mystery
  piece, a mystery's page and the next army's page, `docs/samples/war-table/`.
