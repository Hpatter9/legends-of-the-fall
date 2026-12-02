# KEEP-MAP: the Castle tab as a walled town seen from above (design)

Status: design approved (2026-12-02); being built in phases on `claude/keep-map-1`, `-2`, ... (notes `docs/notes/keep-map-N.md`).

## Decisions made (the owner approved every recommendation, 2026-12-02)

1. The Throne Hall view goes. The map replaces it; the ruler, court and Trophies move to the Keep card, and the ruler stands at the keep's door.
2. Any building goes on any open plot.
3. A placed building is not moved (a free "Move" may come later).
4. The wall moves out when a building is started (timber and scaffolding), and turns to stone when it stands.
5. Up to 16 heroes walk at once, turning over every 20 to 40 s (8 on the battery saver).
6. A building grows with its level in three looks, with a small level banner when zoomed in.
7. No fourth ring for now.
8. The art is the Blender living castle (section 4), after a look-development render; the ChatGPT paintings (4b) are the fallback.
9. Free CC0 3D kits may be used for detail if their hosts can be reached from here, each credited.
10. Day and night follow the device's clock (dusk 18:00-21:00, night 21:00-06:00), with a setting to keep it day.
11. About 4 to 6 MB more download for the map's art is accepted (checked against the store's budget when it lands).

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
`python3 tools/keep-map/mockup.py`. The art is a detailed living castle rendered in Blender (section 4; a first test render is
`docs/samples/keep-map/test-keep-day.png` and `test-keep-dusk.png`). The fallback, ChatGPT paintings, has its prompts in
`docs/notes/keep-map-art-prompts.md`.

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

## 4. The art approach: a living castle rendered in Blender (recommended)

The owner, after the first draft: "Can we do a Blender-created detailed render with a living castle? Add a ton of detail and
effects and animate it." **This is now the main approach.** The ChatGPT paintings are the fallback (section 4b).

The repository already renders art in Blender from scripts: the battle effects, the Eidolons, the auras and the summoning show
(`tools/blender-fx/`). The castle is built the same way. A script builds the whole town in Blender (`tools/keep-map/blender/`). It
renders the town from the map's one fixed camera as still layers, separate pieces and short looping strips. The page lays them
together and walks the heroes over them.

### Why Blender suits this map

- **Exact fit for free.** Every piece is rendered from the same orthographic camera and the same sun, so the pieces line up
  to the pixel. There is no fitting tool and no hoping ChatGPT holds a frame.
- **Any building on any plot.** An orthographic camera with a directional sun looks the same anywhere on the ground. A building
  rendered once at the origin can be laid on any of the ten plots, shadow included. Only the wall runs, which differ by side
  and ring, are rendered in place.
- **Growth is just more renders.** A building's three looks, the keep's three, the wall's 18 runs and 12 spurs and the three
  town-ground bands all come from one scene description. A change of stone colour is one edit and one re-render, not 21 new
  prompts.
- **Day, dusk and night come cheaply.** The same scene renders an emission pass (windows, torches, braziers, lanterns) as a
  separate layer.

### The camera and the plan

- An orthographic camera looks north and down at 55 degrees. The sun is a warm sun from the north-west and the sky is a soft
  blue.
- The guide's world frame (1024x1536) is now *rendered* from the camera rather than drawn: `guide.png` is replaced by a guide
  pass of the scene.
- At 55 degrees the ground's depth is drawn at 0.82 of its length. So the town's plan is a hexagon drawn longer north to south
  (about 1.35 times its width), which comes out the tall shape an upright phone wants. The test render below uses a regular
  hexagon, so it reads wider than the final will.
- One Blender metre is 8 world px. A plot is 14 m across. A hero (40 world px) stands for a 5 m figure: the heroes are drawn
  about twice life size against the buildings, as builder maps usually are, so they read on a phone.

### What is built (the detail)

The scene is made of a kit of parts, each a Python function, as `tools/blender-fx/scenes.py` is: modelled in code, with
procedural materials (stone and brick from Voronoi and noise, roof tiles and slates from brick textures, timber grain, moss in
the crevices, wear on the edges by bevel and ambient occlusion). Scattered props use a fixed seed, so a re-render is the same.
The parts:

- **Walls:** runs with crenellations, arrow slits, a wall-walk with stairs up from the streets, buttresses, moss along the foot
  and ivy patches.
- **Towers and gatehouses:** round towers with conical slate roofs and pennants, and a gatehouse with a portcullis, a
  drawbridge over a ditch, torches either side and guard braziers.
- **The keep (three looks):** a donjon with turrets, a great hall, banners, a bell, a rooftop garden in the last look.
- **The ten buildings (three looks each):** as listed for the prompts in section 4b, modelled.
- **The town ground:** cobbled and flagged streets with gutters, alleys, kitchen gardens in rows, flower beds, hedges, a
  fountain, wells, a market square with striped stalls, barrels, crates, carts, a tiltyard, an orchard, a pond, benches,
  lanterns on posts, washing lines.
- **The countryside:** fields in strips, a windmill, the river with a stone bridge and a mill race, woods, rocks, a road with
  wheel ruts.

### What moves (the life)

Every moving thing is rendered as a short loop at the same camera, cropped tight, and packed into one atlas:

| Loop | Frames | Cell (px) | Used |
|---|---|---|---|
| Pennant on a tower (wind) | 12 | 24x24 | on every tower (up to 19) |
| Keep's great banner | 12 | 32x48 | keep |
| Chimney smoke | 16 | 32x64 | each chimney the scene lists (about 20) |
| Torch or brazier fire | 8 | 16x24 | gate, walls, keep door |
| Fountain spray | 8 | 32x32 | the square |
| Windmill sails | 16 | 64x64 | countryside |
| Water wheel | 12 | 48x48 | mill race |
| Guard walking a wall-walk (four views) | 8 x 4 | 16x24 | 4 to 6 guards on paths along the walls |
| Cart and horse (four views) | 8 x 4 | 40x32 | one cart on the road and the ring roads |
| Banners on the market stalls | 8 | 24x24 | market |

The atlas is about 1024x1024: 4 MB decoded, about 300 KB as lossless WebP.

Not rendered as loops, because the game already does them cheaply:

- the river's and the pond's ripple (ALIVE's masks: `docs/notes/alive.md`, `src/render/ambient.ts`);
- the birds (ALIVE);
- dust and motes;
- the lights' flicker at dusk (a brightness wobble on the lights layer).

### Day, dusk and night (cheap: yes)

Each static piece is rendered twice from the same scene: its colour (day) and its lights pass (emission only: windows,
lanterns, torches, the Mage Tower's glow). The lights pass is mostly black, so it is cropped to its lit spots and costs little.

On the phone:
- **Day** is the colour layer.
- **Dusk and night** are the colour layer with a blue multiply over it (one `fillRect` with `globalCompositeOperation:
  'multiply'`), then the lights drawn on top with `'lighter'`.

The hour follows the device's clock: dusk 18:00-21:00, night 21:00-06:00. That is two more draws a frame and no second set of
renders. A full night render, with lit lights casting their light on the streets, is a possible later polish: one more
render of the static layers.

### The pieces, the pictures and the cost on a phone

Static pictures, rendered at 1.5 px a world px (so they stay sharp at the map's top zoom on a two-pixel screen):

| Layer | Pictures | Size each |
|---|---|---|
| Countryside | 1 | 1536x2304 |
| Town ground bands (courtyard, inner, outer) | 3 | 1536x2304 (mostly transparent) |
| Wall runs (6 sides x 3 rings) | 18 | cropped, about 400x200 |
| Wall spurs | 12 | cropped |
| Towers at each corner spot | 18 | cropped |
| Gatehouse, one at each ring | 3 | cropped |
| Keep, three looks | 3 | about 360x420 |
| Buildings, 10 x 3 looks | 30 | about 260x300 |
| Plot, works, scaffold | 3 | cropped |
| Lights passes for all of the above | about 80 | small crops |
| Loops atlas | 1 | 1024x1024 |

Each of the static pieces with a shadow is rendered over a shadow catcher, so it carries its own shadow onto whatever
ground is under it.

**How the page draws it (inside COOL-RUN):**
- *Once per wall change:* the countryside and the town bands are clipped to the wall's polygon and put together into one
  **base canvas** (1536x2304, about 14 MB). The four source pictures are then released. The base is rebuilt only when a side's
  wall moves.
- *Each frame:*
  - the base (one draw);
  - the visible wall pieces, buildings, plots, walkers, guards and the cart, sorted by their foot (about 60 to 90 draws, culled
    to the view);
  - the loops' current frames (about 40 small draws);
  - at dusk, the tint and the lights (a few more).

  That is under 150 draws of decoded pictures, from Canvas 2D, at **30 frames a second** (60 only while a finger pans or
  pinches; 30 on the saver, `saverOn()`). Nothing is drawn while the tab or the page is hidden. The canvas is at `stageRes`:
  at most two device pixels, 1.5 on the saver.
- **Memory:** the base 14 MB, the buildings and wall pieces about 10 MB, the loops atlas 4 MB and the heroes' frames about
  2 MB. That is roughly 30 MB while the tab is open, all released when it closes.
- **Reduced motion:** the loops hold on their first frame, the heroes stand, and the wall change is a crossfade.
- **The battery saver:** the loops step at 15 a second (every other frame), there are 8 walkers, and the guards and cart stay
  home.
- **Download:** the stills as lossy WebP at quality 85 (renders compress well) and the loops lossless. That is about 4 to
  6 MB in all, cached for offline play through `build.mjs`'s `FILES`. The store build's size budget
  (`docs/notes/store-readiness.md`) should be checked when it lands.

### What can be done in this cloud container (measured)

- **Blender runs here.** `pip install bpy` installs Blender 5.3 as a Python module in about 12 seconds, as the effects pipeline
  already does (`tools/blender-fx/README.md`). The container has 4 CPU cores, 15 GB of memory and no graphics card, so it
  renders with **Cycles on the CPU** (EEVEE needs a graphics card).
- **The test render.** `python3 tools/keep-map/blender/test_keep.py` builds a simple keep inside ring 0: towers, crenellated
  runs, the gatehouse with torches, houses with lit windows, smoke, trees, a road. This is a blockout of plain shapes, with no
  textures or modelled detail yet. It renders two stills at the map's camera: `docs/samples/keep-map/test-keep-day.png` and
  `test-keep-dusk.png`.
  - At **512x768 with 48 samples and the denoiser: about 12 to 13 seconds each.**
  - At **1024x1536 (the world frame at 1x) with 128 samples: about 91 to 93 seconds each** (12 minutes of CPU over the 4 cores). A detailed scene will be slower, perhaps two to three times.
- **The whole set** is about 90 static renders, mostly cropped to their box with a border render, plus about 15 loops of 8
  to 16 small frames. Estimated at **1.5 to 3 hours of rendering here**, depending on detail and samples. A render is cached
  by its recipe, as `tools/blender-fx/build.py` does, so a change re-renders only what it touched. Background runs here are
  limited to 2 hours each, so the build renders in batches (`--only walls`, `--only buildings`, ...).
- **What the owner would need:** nothing to install and no credentials; it all runs here. The owner's part is taste:
  1. a look-development round to approve (the keep, one ring of wall, two buildings and the ground at full detail, day and
     dusk) before the full set is rendered;
  2. an answer to whether free CC0 3D kits may be used. Optional: kits such as Kenney's or Quaternius's medieval sets would
     add detail quickly, but fetching them depends on the environment's network allowing their hosts, and each needs a
     CREDITS entry. Without them, every part is modelled in code, which is slower to make but fully ours.
  
  Hand-modelling in Blender's own window would need the owner's (or an artist's) machine. It is not needed.

### Images and counts (Blender)

The art comes from scripts, not prompts:
- the scene's kit;
- 1 countryside, 3 town bands;
- 18 wall runs, 12 spurs, 18 towers, 3 gatehouses;
- 3 keep looks, 30 building looks, 3 plot pieces;
- about 80 lights crops;
- one loops atlas holding about 12 loops (about 150 frames).

That is about 90 colour pictures, about 80 lights crops and 1 atlas, all made by `tools/keep-map/blender/build.py` (to be
written in phase 2) into `src/art/keep-map/` with a manifest (`src/render/keepMapData.ts`: each piece's picture, box and anchor
in world px).

## 4b. The fallback: ChatGPT paintings

If the Blender look is not approved, or rendering in detail proves too slow, the map can be painted instead. The options
below were the first draft's art approach. Option (c) is the fallback, and its prompts stay in
`docs/notes/keep-map-art-prompts.md`.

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

**(c) Hybrid: painted layers and painted pieces, put together by the code. The fallback (it was the first draft's recommendation).**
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

### Every image needed for the fallback (with counts)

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
2. **The look, approved.** The Blender kit and a look-development render: the keep, ring 0 and ring 1 on one side, two
   buildings and the ground, at full detail, day and dusk. Shown to the owner before the full set is rendered.
3. **The rendered castle.** `tools/keep-map/blender/build.py`: every static piece (the countryside, the three town bands, the
   wall runs, spurs, towers and gatehouses, the keep's and the buildings' first looks, the plot pieces) and their lights
   passes. Also the manifest, the base canvas built on each wall change, the `FILES` entries, the wall-raising animation, and
   day, dusk and night by the device clock.
4. **The living castle.** The loops atlas (flags, smoke, fires, fountain, windmill, water wheel, guards on the walls, the cart,
   stall banners), ALIVE's ripple and birds over the rendered water and sky, and the guards' and the cart's paths. Then
   `tools/cool-run/measure.mjs` on the Castle tab.
5. **Growth.** Looks 2 and 3 of the keep and the buildings (the same kit with more parts), and the level banners.

If the Blender look is not approved at step 2, steps 3 to 5 use the ChatGPT fallback instead (section 4b): its first set of
20 images, then the outer town ground, with ALIVE masks for the life.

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
8. **Blender render, or ChatGPT paintings?** *Recommended: the Blender living castle (the owner's latest ask).* Approve a
   look-development render first; the paintings stay as the fallback.
9. **May free CC0 3D kits (such as Kenney's or Quaternius's medieval sets) be used for detail?** *Recommended: yes, if their
   hosts can be reached from here; each credited.* Without them, every part is modelled in code: slower, and all our own.
10. **Should day and night follow the device's clock?** *Recommended: yes, with dusk 18:00-21:00 and night 21:00-06:00.* There
    should also be a setting to keep it day, for players who find the night map too dark.
11. **Is about 4 to 6 MB more download acceptable for the map's art?** *Recommended: yes.* It is cached once for offline play;
    check it against the store's size budget when it lands.
