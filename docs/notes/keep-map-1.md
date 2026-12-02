# KEEP-MAP 1: the castle from above, on stand-ins

The owner: "Keep - the art for here isn't needed, it's too similar to the tavern. Maybe we change that to a castle layout from above and
you click on a location to expand the keep with one of the buildings. Expanding will push the wall out and add a new room or building
there. [...] All of our heroes that are unlocked will be roaming the alleyways, streets, gardens, and pathways." The design and the owner's
decisions are in `docs/design/keep-map.md`. This is its first phase: the map itself, drawn with stand-ins until the Blender castle lands.

## What changed

- **The Castle tab's first view is the map** (`src/keepMapView.ts`), in place of the throne hall (decision 1). Its two tabs read
  **Castle** and **Buildings**; the Buildings ledger is as it was. The map fills the page from the view tabs to the bottom tab bar, and
  the page never scrolls under it (`.crPage.kmOn`): the map pans with a finger, pinches (or the mouse wheel) to zoom, and a double tap
  zooms in a step. "◎" shows the whole castle again.
- **Ten plots on five sides** (`src/sim/keepMap.ts`, pure): an inner and an outer plot each on the N, NE, SE, SW and NW sides; the south
  side is the gate's. A far plot opens once the near plot of its side has a building. **Any building goes on any open plot** (decision 2).
- **Tap an open plot** ("+"): a standard ornate card (`#castlePlot`) lists every building not yet raised (the Chapel first while
  unbuilt) with what its first level gives, its price and its time. A pick opens that building's own card; **Build** there pays as before
  (`startSite`) and puts the building on the plot (`placeSite`). A building raised from the ledger instead is given its home on the map
  (`settleKeep`). The castle's rules, costs, times and effects are untouched.
- **The wall moves out** (`wallRings`, `wallPolygon`, `wallPieces` in `src/keepMapRules.ts`): each side's run stands at the ring of its
  farthest building, spurs join neighbours at different rings, a tower stands at every corner, and the gate side follows the lower of
  its two neighbours. It moves when the building is **started** (decision 4): the new run is timber, with scaffolding, until the first
  level stands, then stone. The streets, yards and gardens inside appear with it.
- **A building's look grows with its level** (`lookOf`: three looks, decision 6; the stand-in grows in size, the Watchtower changes to
  its grand sprite) and wears a level plate ("4/7"), or the builders' clock while it goes up. Zoomed in, each building's name shows.
  The keep grows with the castle's rank (`keepLookOf`).
- **Taps:** a building opens its card (as the ledger does); the keep opens **the Keep's card** (`#castleCourt`): the ruler (change it),
  the court, the six castle bonuses, Trophies, the Codex and the Buildings list; a hero opens its sheet; Duchess hops and bleats, and off
  her hay (by the courtyard bench) she may find the day's treat, counted and saved as before. The builders' chip (top left) shows the
  works and their clock; a tap shows the building and opens its card.
- **The heroes roam the streets** (decision 5): up to 16 unlocked heroes at once (8 on the battery saver), each walking the shortest way
  between doors, gardens, the well, the market and the gate along the street graph (`keepPaths`, `route`), idling 2 to 6.5 seconds at
  each. The court (four heroes: the strongest, or chosen on the Keep's card) is always out; every 20 to 40 seconds another hero goes in
  at a door and the next comes out, so every unlocked hero takes a turn. Their frames are cut from their battle sheets once, one hero a
  frame at most (`shrinkRig`, 40 px figures). Duchess wanders the same streets and naps on her hay.
- **Reduced motion:** the heroes and Duchess stand still, the pennants and the "+" do not move, and the timber has no scaffold lines.

## Old saves

`Meta.keep` is new and optional. A save from before it is laid onto the map once on load (`settleKeep`, called by `loadMeta`): every
building that stands (or is going up) is given its own plot (Chapel N1, Library NW1, Treasury NE1, Armoury SW1, Barracks SE1; Mage Tower
N2, Watchtower NE2, Stable SE2, Smithy SW2, Hall NW2), the near ring first; nothing else in the save changes. A damaged map is read safely
(`readKeep`). `test/keep-map.test.ts` lays out all 1024 combinations of built buildings and checks each stands once, the near ring fills
first and the castle reads the same; the browser check loads a real old save and checks its plots.

## The stand-ins

The buildings and the trees, fields, flowers, well, bench and stalls are the courtyard kit's pieces already in `src/art/castle/` (credited
under "Castle courtyard" in CREDITS.md); the walls, towers, gatehouse, keep, river, road, streets and gardens are drawn on the map's
canvas. The Blender-rendered castle (design, section 4) replaces them in the next phases.

## The cost (COOL-RUN)

- One Canvas 2D, drawn at 30 frames a second while the heroes stroll and 60 only while a finger moves the map (30 on the saver:
  `mapFps`), at two device pixels a CSS pixel at most (1.5 on the saver: `mapRes`). Nothing is drawn while the tab or the page is hidden,
  or while a card covers the map.
- The ground (the meadow, the river, the road, the town inside the wall and its streets) is painted once per wall shape into one
  1024 x 1536 canvas (6.3 MB) and laid down with one draw a frame; the rest is about 60 to 120 draws, culled to the view.
- Measured by `node tools/keep-map/check.mjs` (headless Chromium, software drawing; `docs/samples/keep-map-1/results.json`): 30 frames
  a second at rest, a frame drawn in 0.2 to 0.6 ms (median; 1.1 ms at the 90th percentile), the canvas 786 x 1176 at 393 wide, and the longest gap between two frames 24 to 47 ms (no stall).

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- keep-map castle frames-ready duchess-taps cool-run ui-standard crown-terrace home-motion achievements meta chapel rooms phone-back release-trim`.
  `frames-ready`'s castle case now checks the map's Duchess (the hall's eight-picture goat went with the hall).
- `node tools/keep-map/check.mjs` at 393x852, 360x780 and 412x915 (reduced motion), a fresh save and an old one: the old castle laid out,
  the map filling the page to the tab bar with no scrolling, the frame rate, motion (and stillness when reduced), the keep's card, an open
  plot's card, a building raised there with the wall moving out, the builders finishing ("Built"), zooming and panning, a hero's sheet, no
  page errors. Screenshots in `docs/samples/keep-map-1/`.
