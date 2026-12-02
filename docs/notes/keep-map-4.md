# KEEP-MAP 4: the map is the whole Castle page, with a "+" to build

The owner: remove the Castle and Buildings tabs from the Castle menu, so the map is the whole page; add a "+" on the map, low and
thumb-reachable, opening a see-through list of the buildings that can be built; a tap on one opens its card with a Build button. The
director's calls: the plot is picked for the player (the nearest open plot, near before far) and the map glides to it; everything the
Buildings tab did stays reachable by tapping the building on the map; the plot "+" markers go; nothing scrolls, the list pages.
Phases 1 to 3: `keep-map-1.md`, `keep-map-2.md`, `keep-map-3.md`.

## What changed

- **No tabs** (`src/castle.ts`): the header (the Keep, its rank, Codex, Trophies) and the map under it, to the tab bar. The Buildings
  view, its ledger rows and its builders card are gone, with their styles (`castleRemake.css`). The keep's card has a **Build** row in
  place of **Buildings**.
- **The "+"** (`.kmBuild`, 62 px, low on the right of the map, under the right thumb; the recentre button moved up over it) opens
  **the build list** (`openBuildList` in `src/home.ts`, `#castleBuild`): a standard ornate drawer over the map (`kind: 'drawer'`, its
  veil clear at the top and the card a little see-through, `.kmBuildVeil`), the castle in sight above it. One row a building not yet
  raised: its picture, name, price and time and what its first level gives. A row is greyed, with its reason, when the Chapel waits for
  its stars, the builders are busy elsewhere, or no plot is open; a row short of crowns stays tappable (its card shows the price) and says
  how many it lacks. The rows that can be tapped come first. Every building raised: the list says so and points at the map.
- **It pages, never scrolls:** two across, six rows a page on a tall phone and four on a short one (`listPerPage`); if a page would still
  scroll it takes two off and pages again. "Page 1 of 2 ›" on the primary button turns the page (round to the first).
- **The card** (the building's own card, as before) says where it will stand ("It will stand on the north side, near the keep";
  `plotWords`). The plot is the nearest open one (`buildPlot`, the same place `homeFor` gives any building the game places: its own plot
  when that is open and free, else the near ring round the keep before the far one). With no plot open the card says so and Build is off
  (it cannot happen with ten plots for ten buildings, but the card is ready for it).
- **Build** closes the card and the map **glides** to the plot (`KeepMapView.glideTo`, `glideAt`, 750 ms eased, at 60 frames a second
  while it moves; at once with motion reduced; a finger on the map stops it), where the works start: the wall moves out, the scaffolding
  rises and the clock runs.
- **Upgrades, levels and information** come from tapping the building on the map: its card, with its level, what it gives now and next,
  its rooms and Upgrade (Build). An upgrade started there closes the card and glides to it the same way.
- **The plot markers are gone:** an empty plot draws only its ground, and a tap on it does nothing (`MapHooks.plot` and the plot's
  card, `openPlotCard`, are gone).
- The Castle's help line and the Castle's unlock tutorial say "tap + to build"; the map's spoken label names the Build button.
- The rules are pure, in `src/keepBuildRules.ts` (`buildRows`, `greyed`, `buildPlot`, `plotWords`, `listPerPage`, `pagesOf`,
  `pageRows`, `GLIDE_MS`, `glideAt`), tested in `test/keep-map.test.ts`.
- `CastleScene.pick(id)` opens a building's card as a tap on it on the map would: the tools that clicked the ledger's rows use it
  (`tools/sweep-1110/camp.mjs`, `toasts.mjs`, `tools/codex-topbar/check.mjs`, `tools/phone-back/check.mjs`). `tools/crown-terrace/checks.mjs`
  still names the old tabs: it checks the throne hall that KEEP-MAP 1 replaced and has not run since.

## Checks

- `npm run typecheck`, `npm run web`, `npm test -- keep-map castle cool-run frames-ready duchess ui-standard`, the full `npm test`.
- `node tools/keep-map/check.mjs --out docs/samples/keep-map-4` at 393x852, 360x780 and 412x915 (reduced motion), a new castle and an old
  one: no tabs, the "+" low on the right and thumb-sized, the list a see-through drawer with the map in sight above it, no page of it
  scrolling, every row priced and greyed only with a reason, every page turned; a building raised from it lands on the plot its card
  named, the map glides there and the wall moves out; once built, a tap on it on the map opens its card and Upgrade starts its next level.
  The map's cost is unchanged (30 frames a second at rest, a frame drawn in 0.2 to 0.5 ms). Shots in `docs/samples/keep-map-4/`:
  `fresh-*` and `old-*` (the map without tabs), `build-list-*` and `build-list-page2-*`, `build-card-*`, `build-landed-*`,
  `upgrade-card-*`, `upgrade-landed-*`.
