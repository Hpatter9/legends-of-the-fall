# KEEP-MAP: the Castle tab as a walled town seen from above (design)

Status: design and art plan only. No game code changes with this document.

The owner: "Keep - the art for here isn't needed, it's too similar to the tavern. Maybe we change that to a castle layout from
above and you click on a location to expand the keep with one of the buildings. Expanding will push the wall out and add a new
room or building there. This will be a bird's eye view with a slight angle. Zoomed out a ways. All of our heroes that are unlocked
will be roaming the alleyways, streets, gardens, and pathways."

The short version: the Castle tab becomes one map that pans and pinches. The keep stands in the middle inside a tight wall. Ten
plots sit round it on five sides, five near and five far. A tap on an open plot offers every building not yet raised. Building
one pushes that side's wall out to the next ring, and the streets, gardens and alleys inside the new run of wall come into view.
Every unlocked hero takes a turn walking the streets. **The rules, costs, times and effects of the buildings do not change.** Only
where a building stands is new, and that is one small field in the save.

The mock-up: `docs/samples/keep-map/mockup.png` (an upright phone at 393x852, drawn at 2x, with numbered notes). The plan guide
every painting is fitted to: `docs/samples/keep-map/guide.png` (the 1024x1536 world frame). Both are drawn by
`python3 tools/keep-map/mockup.py`. The art prompts are in `docs/notes/keep-map-art-prompts.md`.

---

## 1. Today

The Castle tab (`src/castle.ts`, `src/castleTab.ts`, `docs/notes/castle-tab-renewal.md`) has a Keep header, which shows the castle
rank (the sum of every site's level, out of 46), Codex and Trophies. Under it are two views:

- **Throne Hall:** a painted hall (`src/art/castle-remake/throne-hall.webp`, the crown terrace) with the live ruler, four guard
  heroes and Duchess, plus a build-progress card and a six-bonus summary. This is the art the owner calls "too similar to the
  tavern".
- **Buildings:** a ledger with a row per site (ten since the Drill Yard went with the Assault), each with its painting
  (`src/art/castle-remake/*.webp`), level, benefit, next cost and state. A tap opens the standard ornate card.

The rules (`src/sim/castle.ts`, pure) are below. There is one builder: one job at a time (`Meta.works`). A level takes 1 min,
5 min, 20 min, 1 h, 3 h, 8 h, then 1 day (`BUILD_MS`). A run takes a snapshot of the castle when it starts.

| Site | Levels | Costs (crowns) | Each level gives | Rooms (`rooms.ts`) |
|---|---|---|---|---|
| Treasury | 5 | 50, 100, 180, 300, 500 | +10 starting gold | none |
| Barracks | 7 | 60 … 1400 | +6% hero HP | Sparring Yard (3) |
| Armoury | 7 | 60 … 1400 | +5% hero ATK; repairs 4% cheaper | none |
| Stable | 5 | 60 … 520 | +4% move speed | none |
| Library | 5 | 60 … 520 | +6% fight XP; study | Reading Room (2), Archive (4), Scriptorium (5) |
| Mage Tower | 4 | 80, 160, 280, 450 | mana +12%; three spells taught | Spell Lectern (3) |
| Chapel | 3 | 200, 450, 1000 | opens the spellbook | Vigil (2), Last Rites (3) |
| Smithy | 3 | 150, 400, 900 | none of its own | Field Anvil, Patchwork, Master's Mark |
| Watchtower | 3 | 120, 350, 800 | none of its own | Lookout, Night Watch, Far Sight |
| Hall of Legends | 4 | 600 … 3000 | none of its own | one mentor seat a level |

So there are ten sites (`CASTLE_SITES`) and 46 levels in all. KEEP-MAP keeps all of this as it is.

## 2. The map

**Recommendation: one map in place of the Throne Hall view. The world is a hexagonal walled town on a 1024x1536 frame. The
keep is at its centre and the gate faces the bottom of the screen. There are three wall rings and ten plots on five sides,
one plot for each site.**

- **The view.** The camera looks down at about 55 degrees: mostly top-down, with the fronts of buildings and walls showing.
  North is up and the light comes from the upper left. "Zoomed out a ways": at the default zoom the whole outer ring fits
  the width of the phone (about 0.4 CSS px a world px at 393 wide). A building is then about 50 CSS px across and a hero
  about 18 px tall. Pinch takes it from 0.3 (the countryside round it) to 0.9 (a street's worth, heroes about 40 px).
- **The keep** stands at the centre (512, 800) of the frame and never moves. Ring 0, its first wall, sits tight round it.
- **Six sides.** The town is a hexagon cut into six sectors of 60 degrees: N, NE, SE, S, SW and NW. The **south side is the
  gate side**. It holds the gatehouse and the road up from the bottom of the screen, and it has no plots. The other **five
  sides each have two plots**: an inner plot between rings 0 and 1, and an outer plot between rings 1 and 2. That makes ten
  plots for the ten sites, with none spare and none short (`guide.png`: N1, N2, NE1 … SW2).
- **Opening a plot.** On a new save the five inner plots are open. A side's outer plot opens once its inner plot has a
  building on it, built or being built. Locked plots show faintly, with a line on tap ("Build on the near plot of this side
  first").
- **Tapping an open plot** opens a standard ornate card (`ornateMenu`, `menuPick`). It lists every site not yet placed, each
  with its painting, cost, time and level-1 effect, using today's `sitePresentation`. A pick calls today's `startSite` and
  records the plot. Every button is greyed while the builders are busy and the card says where they are ("Builders at the
  Barracks · 4:05"). The Chapel is listed first while it stands unbuilt, because it opens the spellbook.
  **Any site can go on any open plot.** The plots differ only in looks: the north plots catch the light, and the east side
  runs by the river.
- **Pushing the wall.** Each building side's wall stands at the ring of its farthest placed plot: 0 with none, 1 for the inner
  plot, 2 for the outer. The gate side stands at the lower ring of its two neighbours (SE and SW), so the gatehouse moves out
  only when both flanks have. The wall is a straight run per side plus a radial spur wherever two neighbouring sides stand at
  different rings, with a round tower at every corner. It is a pure function of the plots (`wallOf(plots)`), not something
  saved.
- **When the wall moves.** It moves as the building starts, not when the building finishes: the new run goes up in timber and
  scaffolding while the works run, then turns to stone when the level stands. This makes the tap feel like it does something.
  Until the works finish, the plot shows the construction picture and the clock.
- **Existing buildings and their levels.** A site's level is today's `castle[id]`. The plot only records where it stands.
  Further levels are raised from the building's own card (tap the building), exactly as the ledger does today.
- **Does a building grow with its level? Yes, in three looks** (as the old courtyard did, `stageOf`). Look 1 covers
  levels 1 to a third of the top, look 2 the middle, and look 3 the top level or the two below it. For example, the Barracks'
  seven levels map to 1-2, 3-5 and 6-7, and the Chapel's three levels to one look each. There is also a small level banner
  ("4/7") on the roof. The banner is shown at zooms of 0.5 and over and in the ledger, and its pip turns gold when the next
  level is affordable.
- **The keep grows too,** in three looks by castle rank: 0-15, 16-31 and 32-46.

## 3. How it looks as it grows

1. **The first day.** The keep, a squat tower with a hall, inside ring 0: a small courtyard, a well and the gate. Round it are
   meadow, the river on the east, a dirt road up from the south, and five staked plots with a "+" on them.
2. **The first ring.** Each inner plot built pushes its side out to ring 1. Inside the new run the **town ground** for ring 1
   comes into view: cobbled streets from the keep to each plot, a ring road behind the wall, kitchen gardens, a fountain,
   washing lines and alleys between the plots. When all five inner plots stand, the gate side comes out too, and a market
   square appears inside the new gate.
3. **The second ring.** The outer plots push their sides to ring 2. The outer town ground has orchards, a tiltyard, stone
   stairs, a pond with a bench, a herb garden and narrow alleys. When everything is built, the whole wall is a large hexagon
   with thirteen towers and the gatehouse, and the countryside shows fields, a mill and the river crossing.

**How the wall expands:** when a side is raised a ring, the old run fades and sinks (dust puffs at its towers, about 1.2 s).
The new run rises behind scaffolding, and the spurs to its neighbours appear. The new strip of town ground fades in under
it. Reduced motion uses a plain crossfade. The ring-0 and ring-1 runs inside a raised side are gone. The town ground under
them shows a street where the wall stood (painted that way: see the town-ground prompts).

**Streets, alleys, gardens and paths** are painted into three **town-ground layers**, one per ring band (the keep's courtyard,
the inner band and the outer band). The page clips each layer to the wall's current polygon (`ctx.clip()` with a path), so a
side's streets appear exactly when its wall moves out. The plot footprints are painted as bare yards in those layers, so a
building or an empty plot sits cleanly on them.

## 4. The art approach

Three ways were considered.

**(a) One painted base for each growth stage, with painted buildings laid on the plots.** Each of the five sides can stand
at ring 0, 1 or 2, so the town has 3^5 = 243 shapes. One painting per shape is impossible. Global stages (the whole ring
at once) would break the owner's "push the wall out *there*". *Cost: 3 to 6 paintings. Quality: high. Fit: fails the brief.*

**(b) A tile kit from the asset packs.** The candidates in `hpatter9/chronos-assets` are all flat top-down pixel art:
- Craftpix **Free Village Pixel Tileset for Top-Down Defense** (`1 Tiles/FieldsTile_01..40`, `2 Objects/1..17`,
  `PlaceForTower1/2`): field tiles, houses and towers.
- **Free Path and Road Top-Down Pixel Tileset** (`Road1..5`, `_grass` and `_ground` variants).
- **Free Bridges Top-Down Pixel Art** (`Bridges.png`, `Water_animation*`).
- **Free Forest Objects Top-Down** (trees, gazebos, idols).
- **Free Tree Pixel Art Asset Pack** (birch, fir, middle-lane trees).
- **Free 2D Top-Down Pixel Dungeon** (walls and floor).
- **Free Glassblower's Workshop Top-Down**.

None of them has a castle curtain wall or castle buildings. They are straight top-down, not the slight angle asked for.
Chronos's isometric kits (the Knights, Dwarves and other pieces already in `src/art/castle/`) have walls and buildings, but in
2:1 isometric, which does not tile on a hexagon seen from above. *Cost: low. Quality: mixed styles, no proper walls, and
nothing like the painted look the rest of the game now has.*

**(c) Hybrid: painted layers and painted pieces, put together by the code. Recommended.**
- One painted **countryside** under everything (opaque).
- Three painted **town-ground layers** (transparent outside their ring band), clipped to the wall polygon at run time.
- Three painted **wall rings** with no towers, all on the same frame. A build tool cuts them into the six sides' runs.
- One painted **spoke** layer, cut into the twelve spurs.
- One **tower**, one **gatehouse** and a **wall scaffold**, laid over every corner and seam. The towers hide where cut runs
  meet, which makes the cuts forgiving.
- The **keep** and the **ten buildings**, each one sheet with its three looks side by side. Generating one building's three
  looks in one image keeps them consistent with each other.
- An **empty plot**, a **plot under construction** and the **level banner** frame.

Everything is drawn to `guide.png`'s frame: 1024x1536, the same rings and plot boxes, the same camera and the same light.
The guide image is attached to every ChatGPT prompt as the layout reference. A small fitting tool
(`tools/keep-map/fit.py`, phase 2) snaps each picture's ring lines and plot centres to the guide by an affine fit, then cuts
it. Until the paintings land, phase 1 ships on stand-ins: the courtyard's half-size kit pieces already in `src/art/castle/`
for the buildings and keep, a code-drawn wall polygon, and a flat ground colour. CLAUDE.md allows a plain stand-in until the
art lands.

*Cost of (c): 21 images to generate, 73 pieces in the game after cutting, one fitting and cutting tool. Quality: matches the
painted menus. Risk: ChatGPT holding the same frame across separate images. The guide reference and the fitting tool are the
answer. If the rings still will not line up, the fallback is to paint each side's run as its own image along a guide line
(18 small images).*

### Every image needed (with counts)

| # | Image | Canvas | Background | Pieces after cutting | Phase |
|---|---|---|---|---|---|
| 1 | Countryside (meadow, river east, road south, woods, fields) | 1024x1536 | opaque | 1 | 2 |
| 2-4 | Town ground: courtyard (ring 0), inner band (0-1), outer band (1-2) | 1024x1536 each | transparent outside its band | 3 | 2 (courtyard and inner), 3 (outer) |
| 5-7 | Wall rings 0, 1 and 2, without towers | 1024x1536 each | transparent | 18 runs (6 sides x 3 rings) | 2 |
| 8 | Wall spokes (the six radial spurs from ring 0 to ring 2) | 1024x1536 | transparent | 12 spurs | 2 |
| 9 | Kit: round tower, gatehouse, wall scaffold | 1536x512 (three 512 cells) | transparent | 3 | 2 |
| 10 | The keep, three looks | 1536x512 | transparent | 3 | 2 (made whole; look 1 used), 3 (looks 2-3 shown) |
| 11-20 | Treasury, Barracks, Armoury, Stable, Library, Mage Tower, Chapel, Smithy, Watchtower, Hall of Legends: three looks each | 1536x512 each | transparent | 30 | 2 (made whole; look 1 used), 3 (looks 2-3 shown) |
| 21 | Kit: empty staked plot, plot under construction, level banner frame | 1536x512 | transparent | 3 | 2 |

That is **21 images to generate** and **73 pieces in the game**: 1 countryside, 3 town grounds, 18 wall runs, 12 spurs,
3 kit pieces, 3 keep looks, 30 building looks and 3 plot pieces. The 18 runs and 12 spurs are cut by the tool, so the art
to paint is 21 images.

Sizes in the game: the painted layers are kept at 1024x1536 WebP (about 250-450 KB each). Building looks are trimmed to
their content, about 300x300 out of each 512 cell, and drawn at about 120 world px (a downscale, so they stay sharp at
every zoom up to 0.9). Every file the page loads by URL goes into `build.mjs`'s `FILES` for offline play, as the
castle-remake art does today.

## 5. The roaming heroes

**Recommendation: every unlocked hero walks the town in turn. At most 16 are out at once (8 with the battery saver). They
walk a path graph made from the built plots, drawn from small frames cut once from their battle sheets.**

- **Sprites and views.** Each hero uses its battle sheet's walk and idle frames, in the front view and the view from behind
  (`*_back.png`), mirrored for left and right, as the camp's overlook does. The four quarters are picked from the step's
  direction: down or sideways uses the front, up uses the back. The frames are cut once per hero, at a uniform 40 world px
  figure, into a small cache (about 90 KB a hero) the first time that hero steps out. The full sheets are never drawn in a
  frame. Mythic and form-changed heroes use their current look (`lookKey`, as the camp does).
- **How many.** The roster is about 70 heroes. Drawing 70 would be cheap, but decoding 70 battle sheets is not (tens of MB),
  and 70 figures on a phone screen is a crowd. Up to 16 are out at a time. Every 20 to 40 seconds one goes in through a door
  (the keep, the Library and so on) and another comes out, so over a visit every unlocked hero is seen. Heroes with a
  matching building favour it: a mage drifts to the Mage Tower, a healer to the Chapel. That is flavour, from the class.
  Duchess wanders the gardens and nibbles at heroes, as on the terrace.
- **Paths as a graph** (`keepPaths(plots)`, pure, in `src/keepMapRules.ts`). The nodes are the gate, the keep's door, each
  built plot's door, the street corners of each ring band, and garden spots (bench, fountain, pond, orchard). The edges are
  the painted streets. The graph grows with the wall: a side's band nodes join only when its wall has moved out. A hero picks
  a node, walks the shortest path, and idles 2 to 6 seconds (it may talk, look about or swing its weapon, as on the cliff).
  A small side-step of ±6 px keeps walkers off a single line. Walkers sort by foot y with the buildings, so a hero walks
  behind a house. A test walks every edge and checks it stays inside the wall polygon and off the building footprints.
- **Tapping a hero** opens that hero's card (the sheet the overlook opens), picked as the nearest figure to the finger this
  frame, as CLIFF-ROAM does. A tap on Duchess makes her hop.
- **Reduced motion.** The heroes stand at garden spots and doors and do not walk. The wall change is a crossfade.
- **The cost on a phone (COOL-RUN).** The map is one Canvas 2D, like the camp, the tavern and today's castle terrace, and not
  a second Pixi app. The main board's loop is stopped under the home screen. A frame draws, with culling to the view:
  - the countryside (1 drawImage);
  - up to 3 clipped town-ground layers;
  - about 30 wall, tower and spur pieces;
  - 11 buildings and the plots;
  - 16 walkers.

  That is under 70 draws, all from decoded pictures. The loop runs behind `FrameGate`: 30 frames a second while heroes walk
  (plenty for a stroll), up to 60 only while a finger pans or pinches, and 30 on the battery saver, with `saverOn()` asked,
  never `settings().saver`. It draws nothing while the tab is off screen or the page is hidden. The canvas is drawn at
  `stageRes` (two device px at most, 1.5 on the saver). The painted layers (about 6 MB decoded in all) are kept while the tab
  is open and released when it closes. `tools/cool-run/measure.mjs` gets a `castle` screen so the map is measured like the
  others.

## 6. Interaction

- **Pan with one finger, pinch to zoom, double tap to zoom in a step.** The canvas has `touch-action: none` and fills the
  page between the Keep header and the bottom tab bar (`#hmTabs`). The page itself never scrolls. A pan is clamped so the
  town's middle stays on screen and slows at the edge, and the camera is kept between visits. The home tabs change by tap
  only (there is no swipe between tabs), so the map's drags clash with nothing.
- **Tap a building:** the site's standard ornate card, the one the ledger opens today, with its upgrade button, effect,
  rooms and the build clock. **Tap an open plot:** the build card (section 2). **Tap the keep:** the Keep card, with the
  ruler (picked as on the terrace), the castle rank, Codex, Trophies and the six bonuses. **Tap a hero:** its hero card. A
  tap only counts if the finger moved less than 8 px. Every tap target is at least 44 CSS px at the smallest zoom, and the
  plots grow a tap ring when zoomed out.
- **On the map (floating, standard plate buttons):**
  - the **builders chip**, top left: "⚒ Barracks Lv 1 · 4:05"; a tap pans to the building and opens its card;
  - **Recentre**, bottom right;
  - **Buildings**, bottom right: the ledger kept from today, as a full page with "‹ Back", for quick upgrades and for screen
    readers.

  The Keep header stays as it is today: rank, Codex and Trophies.
- **Accessibility.** The canvas has an `aria-label` that sums up the town. The ledger is the readable view, every plot and
  building is also reachable by keyboard from it, and the arrow keys pan the map.

## 7. Save migration

- **New field:** `Meta.keep?: { plots: Partial<Record<PlotId, SiteId>> }` where `PlotId` is `'N1' | 'N2' | 'NE1' | … | 'SW2'`
  (ten ids). It is read by `readKeep(raw, castle, works)`. A plot naming an unknown site, a site named twice, or a site with
  level 0 and no works is dropped.
- **An old save** (no `keep`) is laid out once on load by `layOut(castle, works, chapelFlag)`, which is pure and deterministic.
  Every site with a level of 1 or more (or the Chapel's old flag), and the site under works, is given a plot by a fixed
  preference list:
  - Chapel N1, Library NW1, Treasury NE1, Armoury SW1, Barracks SE1;
  - then Mage Tower N2, Watchtower NE2, Stable SE2, Smithy SW2, Hall NW2.

  The inner plots are filled first. If a site's preferred plot is taken or still locked, it gets the next free open plot in
  the order N, NE, SE, SW, NW (inner, then outer). Ten sites and ten plots, so everyone fits. Nothing else changes: no
  crowns, levels or works are touched. A test lays out every combination of built sites and checks that each built site is
  placed once, no outer plot is used before its inner one, and the castle reads the same before and after.
- **Unbuilt sites** stay off the map until the player picks a plot for them.
- **Moving a building:** not in phase 1. See the open questions.

## 8. Build phases (each shippable)

1. **The map on stand-ins.** These pure rules, each tested:
   - `src/keepMapRules.ts`: plots, opening, `wallOf`, `keepPaths`, `layOut`, `readKeep`, the zoom and pan clamps;
   - `test/keep-map.test.ts`.

   The map is a Canvas 2D view in place of the Throne Hall view. It uses kit pieces from `src/art/castle/` for the buildings
   and keep, code-drawn walls, towers and streets, and a ground colour. It has pan, pinch and taps, the build card on plots,
   the existing building cards, the Keep card, the builders chip and the Buildings ledger. Up to 16 roaming heroes and
   Duchess on the path graph. Save migration. Checked at 393x852, 360x780 and 412x915, with reduced motion and offline.
2. **The paintings, first set.** The countryside, the courtyard and inner town grounds, the three wall rings, the spokes,
   the wall kit, the keep's sheet, the ten building sheets and the plot kit (20 images). Only look 1 of the keep and of each
   building is shown at first. Also `tools/keep-map/fit.py` (fit to
   the guide, cut and pack) and the `FILES` entries. The wall-raising animation.
3. **Growth.** The outer town ground (the last image), and looks 2 and 3 of the keep and the buildings, which come from the
   sheets made in phase 2. The level banners.
4. **Life (optional).** ALIVE masks for the painted layers: the river's ripple, chimney smoke, the fountain, flags on the
   towers, birds. There are night and day looks only if the owner wants them.

Retired with phase 1: the Throne Hall view's scene (`throne-hall.webp` and the terrace drawing in `castle.ts`). The Last Stand's
throne room art is separate and stays. The ruler moves to the Keep card and to a figure standing at the keep's door on the
map.

## Open questions for the owner (each with a recommended answer)

1. **Should the Throne Hall view go entirely?** *Recommended: yes.* The map replaces it. The ruler, the court picker and
   Trophies move to the Keep card, and the ruler stands at the keep's door on the map.
2. **Any building on any plot, or set plots per building?** *Recommended: any building on any open plot.* That is the
   choice the owner described. The plots differ only in looks.
3. **Can a placed building be moved?** *Recommended: not at first.* Later, a free "Move" on the building's card could swap it
   with another plot or move it to an empty one, while the builders are idle.
4. **Does the wall move when the building starts or when it finishes?** *Recommended: when it starts.* The new run goes up in
   timber with scaffolding and turns to stone when the level stands, so the tap pays off at once.
5. **How many heroes walk at once?** *Recommended: 16, turning over every 20 to 40 s so all of them appear (8 on the battery
   saver).* Showing all of them at once would cost memory and crowd the streets.
6. **Should a building's looks grow with its level?** *Recommended: yes, three looks a building, plus a small level banner
   when zoomed in.*
7. **Is there room to grow beyond ten?** *Recommended: leave a fourth ring out for now.* The frame has room for one more
   ring later, if new buildings come with an expansion.
8. **Painted (option c) or pixel kit (b)?** *Recommended: painted, so it matches the menus. Ship phase 1 on stand-ins while
   the 21 images are made.*
