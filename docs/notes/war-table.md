# WAR-TABLE: the Armies page as a campaign map on a war-room table

The owner: the Armies page (the War Room) is a big paper map lying on a war-room table, panned and pinched with the finger to see it all,
the keep at its centre and the camps of every army round it; each army a plaque standing on the map as a table miniature; a tap opens
the army's full page; an army not yet met is a mystery, a question-mark piece with its name and details hidden. It ships with stand-ins
(the director's call) and takes the paintings by file name as they land.

## What is built

- **The rules** (`src/warTableRules.ts`, pure, tested in `test/war-table.test.ts`): the world (a table of 1500 x 2300 world px, the map of
  1160 x 1960 on it with oak showing all round); the keep at the map's heart; each army's camp by its order on the march, spiralling out
  from the keep, clear of the keep, the edges and each other (`CAMP_SPOTS`, `campAt`); a camp's state (`campStates`: beaten, the next to
  fight (the first open and not cleared), met, or not yet met); the ink road from the keep to a camp (`roadOf`); the camera (`zoomLimits`:
  out to the whole table, in to about four screens of map across; `homeZoom`: the map two and a half screens across, so two to three
  screens to pan each way; `clampCam`; `homeCam`: on the next army, pulled towards the keep); the taps (`tapAt`: a piece's reach 100 world
  px and never under 22 px on the screen, so 44 px across at any zoom; the keep's too); the candles' flicker and the next army's glow, both
  still with motion reduced. 30 frames a second at rest and 60 while a finger moves it (`mapFps`, `mapRes`, as the keep map).
- **The view** (`src/warTableView.ts`): one canvas. The table and the map are stand-ins drawn in code, once a state: oak planks, the
  parchment with blotches and a dark edge, the sea down each side, a compass, each army's lands round its camp (a wash of the land's
  colour and a mapmaker's marks: tents, peaks, crosses, pines, reeds, columns...), the ink roads to the camps met, and fog over the lands
  not met. The pieces are the Blender stand-ins (`tools/war-table/blender/build.py` writes `src/art/war-table/` and
  `src/warTableArtData.ts`, served as `ui/war-table/<name>.webp` and listed for offline play by `build.mjs`): an oak plinth with a brass
  band and a plaque leaning back, the army's boss keepsake painted on its face by the game; a brass "?" for an army not met; a dagger by
  each army beaten; the keep's round plinth with the KEEP-MAP keep at the castle's stage on it; brass weights on the map's corners and a
  dagger pinning one; candles at the edge with a flickering flame and pool of light. The next army stands in a warm, pulsing glow. Names
  and stars on small plates under the plinths once zoomed in to read. The camps were raised 1.3 times after the look round (the
  director's note: they read small beside the keep zoomed out); the keep's plinth stayed.
- **Taps:** a camp opens its army's page; the keep opens the Castle tab.
- **The army's page** (`openArmyPage` in `src/armiesView.ts`): a standard ornate sheet with "‹ Back", on two pages that never scroll (the
  owner's rule), switched by two tabs at its head: **Overview** (the keepsake, the party's strength and the estimate, Weak to and Resists,
  the army's lines, the tier in hand, the suggested challenge, Prepare Battle and Auto with its runs, Continue and Restart when a run is
  going) and **Tiers & rewards** (the rewards, the five tiers, the star track and its chests, the conditions, the rift ores, the tier's
  numbers). Both tabs stand the same height, so the sheet never moves when the tab changes; the star track shares the card's width (its
  eleven columns and chests drawn smaller); the keepsake is shown zoomed to its shield in a framed square, 84 px (72 on a short phone,
  where the estimate's line and the tier in hand's line go: the strength row and Prepare Battle say them). A mystery's page: a "?"
  medallion, "An unknown army", and what opens it.
- **ARMIES-SWIPE retired** (the director's call): its rules (`armySwipeRules.ts`), their test, its shots tool, the War Room's check
  (`tools/war-room/checks.mjs`, replaced by `tools/war-table/shots.mjs`) and the card's, arrows' and dots' styles are gone. The tools that
  turned the old card now open an army's page straight (`.wtRoot.open(id)`: `tools/armies/shots-stars.mjs`, `tools/ui/autoplay-shots.mjs`,
  `tools/ui/stone-shots.mjs`, `tools/ux-fixes/flicker-probe.mjs`).
- **The art:** 17 paintings (the map, the table, nine army miniatures, the mystery piece, the keep's plinth, a dagger, a crossed-out seal,
  a candle and a map weight): `docs/notes/war-table-art-prompts.md`, a row in `docs/art-needed.md`. A painted army miniature will replace
  its plinth whole (its crest on its own plaque).

## The cost

- Download: six stand-in pictures, about 60 KB (WebP), listed for offline play; the map and table are drawn in code.
- On the phone: the table and map are one canvas of 1500 x 2300 (13.8 MB), painted once a state; measured by `tools/war-table/shots.mjs`:
  30 frames a second at rest, a frame drawn in under 0.2 ms (median), the canvas at two device pixels a CSS pixel at most.

## Checks

- `npm run typecheck`, `npm run web`, `npm test -- war-table armies painted-buttons ui-standard art-sweep`, the full `npm test`.
- `node tools/war-table/shots.mjs` at 393x852, 360x780 and 412x915 (a save with three armies beaten, one next, five not met): no sideways
  scroll; the map as it opens, the whole table, the pieces close, a mystery piece; a mystery's page; the next army's Overview and Tiers &
  rewards, a beaten army's two pages, the Overview with Auto on and with a run going, every one with nothing scrolling (the page, or any
  box in it), nothing cut off below and nothing running past the card's sides; both tabs at the same top; the keepsake 72 px at least; the map's cost; the keep's tap opening the Castle. Shots in `docs/samples/war-table/`.

## WAR-TABLE-FIX (0.673.0): the army's page left up over the War Council

The owner: "When selecting an army to fight and clicking continue, the menu stays up and the other one comes up in the background." The
army's page is a standard ornate page laid over the whole document, not the home screen, so when Prepare Battle (or Continue) hid the
home screen for the War Council the page stayed on top of it. Now every way out of the page that leaves for another screen closes it
first (`openArmyPage` hands `infoOf` hooks that close the page, then go on: Prepare Battle, Continue, Auto-fight, Restart from wave 1),
and the war table rests while the home screen is hidden under another screen (its loop draws nothing until it shows again). Back from the
War Council went home on the Battle tab, as it did before WAR-TABLE (until WAR-TABLE-BACK, below); the page's own Back and the phone's Back close the page onto the table.

`node tools/war-table/flow.mjs` checks each way out at 393x852, 360x780 and 412x915 (Prepare Battle on each open tier, the War Council's
Back, a locked tier, the phone's Back, Continue with a run going, Restart, Auto-fight), by the hit-test at the screen's middle and by
whether an army page is left anywhere; run against the build before the fix it fails on the first step, as the owner saw it (the army
page on top, the War Council behind). Shots `docs/samples/war-table/flow-*`.

## WAR-TABLE-BACK: the War Council's Back returns to the war table

The owner: Back from the War Council should reopen the war table, centred where it was, not go to the home screen's Battle tab. The War
Council takes a Back of its own for one visit (`Party.open`'s `back`); the army's start (`onArmy` in `main.ts`) gives it one that opens
the home screen and the war table on the camp just looked at (`openArmies(undefined, { centre: id })`: the table's camera opens on that
camp, `TableHooks.centre`, and its page is not opened). The phone's Back on the War Council taps its Back (`backRules.ts`), so it goes the
same way. A War Council reached any other way (the camp's own, to change the party; the Muster; a quest) has no Back of its own and keeps
the screen's: home. `node tools/war-table/flow.mjs` checks both at the three phones (shots `flow-back-table-*`, `flow-phone-back-table-*`).
