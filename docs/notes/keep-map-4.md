# KEEP-MAP 4: the map is the whole Castle page; build on the plot you tap

The owner: remove the Castle and Buildings tabs from the Castle menu, so the map is the whole page. A first take put one round "+" Build
button low on the map, with the plot picked for the player; after seeing it the owner changed the flow (through the director): no Build
button; the open plots stand out on the map with a "+" each; tap one and the see-through list opens to choose what goes on THAT plot; a
building's card with Build raises it there; a far plot stays shut until its near one is built, shown dimmer and saying why on tap.
Upgrades come from tapping the building. Phases 1 to 3: `keep-map-1.md`, `keep-map-2.md`, `keep-map-3.md`.

## What changed

- **No tabs** (`src/castle.ts`): the header (the Keep, its rank, Codex, Trophies) and the map under it, to the tab bar. The Buildings
  view, its ledger rows and its builders card are gone, with their styles (`castleRemake.css`); the keep's card lost its Buildings row.
  The recentre button stays in its corner.
- **The plots** (`KeepMapView.marks`, `plusMark`, `lockMark`; `plotLook` in `src/keepBuildRules.ts`): each open plot shows a "+", a
  gold ring on deep green with a warm glow round it, breathing gently (`markPulse`; still with motion reduced), drawn at the screen's size
  so it is 48 px across at every zoom (`PLOT_MARK_R`, never under 44 px at the low of its pulse), and bright enough to read at dusk. A far
  plot whose near plot is empty is shut: a smaller, dim stone disc with a padlock; a tap on it says why in a bubble ("Raise a building on
  the near plot of the north side first (N1), and this one opens.", `shutWords`) and opens nothing. With nothing left to raise no plot
  shows a "+".
- **A tap on an open plot** opens its list (`openBuildList(plot)` in `src/home.ts`, `#castleBuild`, "An open plot · Build on the
  north-west side, near the keep"): a standard ornate drawer over the map (`kind: 'drawer'`; its veil clear at the top and the card a
  little see-through, `.kmBuildVeil`). The map glides the tapped plot into the middle of the strip left above the drawer (`glidePlotTo`,
  `camFor`). One row a building not yet raised: its picture, name, price and time, and what its first level gives. A row is greyed with
  its reason when the Chapel waits for its stars or the builders are busy elsewhere; a row short of crowns stays tappable (its card shows
  the price) and says how many it lacks. The tappable rows come first.
- **It pages, never scrolls:** two across, six rows a page on a tall phone and four on a short one (`listPerPage`); a page that would
  still scroll holds two fewer. "Page 1 of 2 ›" on the primary button turns the page.
- **The card** (the building's own card) says "It will stand on the north-west side, near the keep" (`plotWords`). **Build** raises it
  on the tapped plot (any building on any open plot, as `placeSite` always allowed), closes the card, and the map glides to the plot
  (`glideTo`, `glideAt`, 750 ms eased, at 60 frames a second while it moves; at once with motion reduced; a finger stops it), where the
  works start and the wall moves out. The first take's automatic plot (`buildPlot`) is gone.
- **Upgrades, levels and information** come from tapping a building on the map: its card, with its level, what it gives now and next,
  its rooms and Build for the next level; an upgrade started there closes the card and glides to it the same way.
- The Castle's help line and its unlock tutorial say "tap + to build"; the map's spoken label says to tap a plot's plus.
- `CastleScene.pick(id)` opens a building's card as a tap on it on the map would: the tools that clicked the ledger's rows use it
  (`tools/sweep-1110/camp.mjs`, `toasts.mjs`, `tools/codex-topbar/check.mjs`, `tools/phone-back/check.mjs`). `tools/crown-terrace/checks.mjs`
  (the throne hall's check, dead since KEEP-MAP 1) is removed, with the two old entry points that only forwarded to it
  (`tools/castle-tab-renewal/checks.mjs`, `tools/castle/royal-hall-checks.mjs`).
- The rules are pure, in `src/keepBuildRules.ts` (`plotLook`, `shutWords`, `PLOT_MARK_R`, `markPulse`, `buildRows`, `greyed`,
  `plotWords`, `listPerPage`, `pagesOf`, `pageRows`, `camFor`, `GLIDE_MS`, `glideAt`), tested in `test/keep-map.test.ts`.

## Checks

- `npm run typecheck`, `npm run web`, `npm test -- keep-map castle ui-standard`, the full `npm test`.
- `node tools/keep-map/check.mjs --out docs/samples/keep-map-4` at 393x852, 360x780 and 412x915 (reduced motion), a new castle and an old
  one: no tabs and no Build button, the recentre button in its corner; a shut far plot says why and opens nothing; an open plot's tap
  opens its list, the plot glided into the strip above it, the list see-through, no page of it scrolling, every row priced and greyed
  only with a reason, every page turned; a building raised from it lands on the tapped plot (chosen so it is not the building's own: the
  Chapel on NW1, the Smithy on NW2), the map glides there and the wall moves out; once built, a tap on it opens its card and Build starts
  its next level. The map's cost is unchanged (30 frames a second at rest, a frame drawn in 0.2 to 0.4 ms median).
- Shots in `docs/samples/keep-map-4/`: `fresh-*`, `old-*` and `plots-*` (the map with its plots by day), `fresh-night-*` and
  `old-night-*` (at dusk), `plot-shut-*` (a shut plot's message), `plot-list-*` and `plot-list-page2-*` (a plot tapped, its list),
  `build-card-*`, `build-landed-*`, `upgrade-card-*`, `upgrade-landed-*`.
