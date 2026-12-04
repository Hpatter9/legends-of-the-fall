# HERO-FIELD 2: the button row gone, the locked heroes as blobs, everyone clumped

The owner liked the Hero Field ([hero-field.md](hero-field.md)) and asked for four changes, given by the director:

1. **The button row is gone** (Roster, Hall, Upgrade, Trophies, Gwen, Shop). The owner: "they're not needed now". No new button took
   its place.
2. **The locked heroes are shaded blobs**, not silhouettes: "random sized shaded blobs to show there are characters still to unlock".
   There is one blob for each locked hero.
3. **Everyone stands closer together**: the owned in a loose clump, the blobs in a clump behind them, and the field pans less.
4. **Names have no plate behind them**: just the name and level, outlined so they read on the plain.

## What changed

- **The layout** (`clumpField` in `src/heroFieldRules.ts`, in place of `layField` and `fieldSize`):
  - **The owned** stand in rows, the front row first, each row from its middle outwards and every other row half a slot over. Each
    hero is nudged a little out of line by a seeded random, so the rows read as a clump rather than a parade.
  - **The row gap.** A row stands a figure, a name's height and five pixels behind the row in front, so no name ever lies over a
    hero, however the nudges fall.
  - **The slot** is never narrower than a name.
  - **Columns.** The clump takes as many columns as fit one screen while its rows still fit the room, so the opening view shows the
    whole party. It goes wider only when it must (all 70 owned), and the figures shrink only if it would be wider than two screens.
  - **The back rows** stand a tenth smaller.
- **The blobs**:
  - **Where.** One for each locked hero, in a clump behind the owned: their nearest row a little behind the back row's heads, the
    rest further back up the plain.
  - **Looks.** Each blob has a random size (0.45 to 1 of a hero's height), one of six soft shapes and a random side to face. The
    randoms come from a seeded generator (`seeded`, mulberry32) on the save's seed, so they are the same each visit and never come
    from `Math.random`.
  - **Drawing.** A shape is a round-shouldered mound with a head's bump, blurred soft, shaded blue-black with a faint cold rim. Each
    breathes slowly, and holds still with reduced motion.
- **The field's width** is only what the clump needs: one screen at least, two at most. With 18 owned it is about a screen and a fifth
  at 393, so the pan is short.
- **A tap.**
  - **An owned hero** opens its sheet; its gold chevron opens its next step, as before.
  - **A blob** opens a standard ornate card: "N heroes still to unlock", one line on how heroes are unlocked (`lockedLine`: summoning at
    the Recruit tab, and a few at the end of a tale on the war table's quest notes) and "To the Recruit tab".
  - **Precedence.** The owned are found first, as they stand in front (`tapHero`, then `tapBlob`).
- **Names** have no plate behind them: the name in bold and the level (with any rank stars) under it, each with a dark outline and a
  soft shadow (`plateOf`). A name is nine tenths of its slot across at most (`plateWidth`).
- **The tutorial** for the page (`tutorialRules.ts`, id `tavern`) now speaks of the shadows and the chevrons, not the buttons.

## How each page the buttons opened is reached now

I checked every way in before removing anything; I added no button. Asked to list, not fix, any page left without a way in:

| The button opened | Still reached by |
| --- | --- |
| **Trophies** (the trophy wall) | The Castle: a tap on the keep opens its card, and its "Trophies" (`castle.ts` `openKeepCard`) |
| **Shop** (Hester's Stall) | The Recruit tab's "Shop" (its Chests tab first; the other tabs are a tap away) |
| **Upgrade**'s badge (the count of heroes with an upgrade ready) | The Heroes tab's own badge shows the same count (`heroesTabMark`); each hero's gold chevron on the field is still there |
| **Gwen** (her card) | Her quests: each of her quests' notes on the war table opens her card on that quest. Her card with nothing to offer (her gossip) has **no way in** now |
| **Roster** (All heroes, its Sort and Filter) | **Removed from the game** (the owner's call, below) |
| **Hall of Heroes** | **A building in the castle** now, standing beside the keep: a tap on it opens its page (below) |
| **Upgrade** (the quick list: "Upgrade all" and "Auto all talents") | **Removed from the game** (below). One hero at a time is still upgraded from its chevron or its sheet |

The top bar's trophy medallion opens the achievements, not the trophy wall.

## The owner's call on what lost its way in

Given by the director after the first part was seen. Gwen's card with nothing to offer stays without a way in, as the owner said.

### The Roster is removed

- **Gone:** its page (`drawRoster` in `src/menuHeroes.ts`), its Sort and Filter sheets (`src/heroFilterView.ts`), `Home.openRoster` and
  the "last viewed" hero it kept, its tool (`tools/heroes-filter/`), its tests, and its styles (every `.heroRoster`, `.ros*` and
  `.hallDoor` rule in the stylesheets and in `src/index.html`). A hero's sheet no longer has a roster to go back to
  (`openSheet(kind, tab)`).
- **Kept:** `src/heroFilterRules.ts`, trimmed to what the War Council's hero list uses (`rosterRows`, `viewRows`, its role chips and
  search). The roster's own sorts' words and filter counts are gone.
- **An old save** may hold the roster's saved sort and filter (`settings.roster`). It is dropped when the settings are read: never kept,
  never read, and anything in it (even nonsense) is harmless (`test/heroes-filter.test.ts`).

### "Upgrade all" and "Auto all talents" are removed

- **Gone:** the quick Upgrades list (`src/rankUpList.ts` keeps only the chevron mark, `upMark`), and the rules behind its two buttons:
  `upgradeAll`, `planUpgradeAll`, `takeUpgrade`, `upgradeList`, `talentList` (`src/sim/upgradesReady.ts`) and `autoPlanAll`,
  `autoSpendAll` (`src/sim/talentAuto.ts`), with their tests and the `.ul*` styles.
- **Kept:** a hero is ranked up, awakened and its talents learned one hero at a time from its chevron or its sheet. Its sheet's Auto
  for its own talents (`autoSpend`) is still there.

### The Hall of Heroes is a building in the castle

- **Always standing.** Every castle has the Hall from the first day: it is never built, never upgraded and costs nothing, as its bonuses
  are passive and must never be lost. Nothing for it is kept in the save, so an old save sees it standing at once
  (`test/hall-keep.test.ts`).
- **A fixed piece, on no plot.** The Hall stands beside the keep, east of it (`HALL_AT`, `HALL_BOX` in `src/keepMapRules.ts`).
  - It is between the first east plots (NE1 above, SE1 below), clear of the first ring's corner tower, the streets and every
    building's footprint at its grandest.
  - There are ten buildings to raise and ten plots, so a Hall on a plot would have left one building with nowhere to stand. The ten
    plots stay the player's.
  - The keep's other sides had no room: the gate and the courtyard are south of the keep, and a plot lies against each of the others.
  - No cottage of the outskirts stands on its ground (`outskirtsShown`).
  - It is drawn among the castle's pieces by the front of its forecourt, so the keep's walls, towers and buildings overlap it as they
    should.
  - Its name is always on a plate at the front of its forecourt, at every zoom, so it is found.
- **Its look.** It is built in the castle's Blender kit, in the gothic style of the others (`g_heroes` in
  `tools/keep-map/blender/build.py`, the piece `heroes-hall`, by day and at dusk):
  - a hall of pale stone under slate, with a marble porch, a gilt door and a rose window under a gilt crest;
  - two corner towers with spires and pennants;
  - tracery between a red and a blue banner, and braziers either side of the door;
  - four bronze heroes on plinths along a flagged forecourt.

  Until its picture loads, a plain stand-in is drawn in its place.
- **Packing.** `pack.py --only heroes-hall` packs just that piece and merges it into `src/keepMapArtData.ts`, keeping the rest of the
  manifest as it was. Every other raw render did not need to be to hand.
- **A tap on it opens the Hall's page**, a standard sheet whose "‹ Back" returns to the map:
  - the map's hit test is checked before the plots (`hitAt` gives `{ kind: 'hall' }`);
  - the map's `hall` hook, the Castle's `onHall` and `Home.openHall` open it (`openHall` in `src/hallView.ts`).
- **The tutorial** for the Hall (id `hall`) is now told on the Castle tab (a new tutorial page, `castle`), and says where the Hall stands.
  It waits for the castle to be open as well as for the Hall to lend something.
- **For the director: the Hall is reached only once the Castle is open (six army stars).** Before that the Castle tab shows its shut
  page, so the Hall's page cannot be seen, though its bonuses count from the first hero ranked. Its door used to be in the roster, which
  was open from the start. Should the shut Castle page have a way to the Hall?

### What still mentions the removed pages

- **Notes.** The notes of earlier work (`heroes-filter.md`, `tavern-rankup.md`, `talent-auto.md`, `roster-power.md`,
  `secret-heroes.md`, `tavern-fit.md`, `hero-rise.md`) describe the roster and the quick list as they were. They are history, left
  as written.
- **One-off tools.** These earlier features' shot tools still have a step that opens the roster, the quick list or the Hall's old door;
  they would fail at that step if run again:
  - `anime-heroes/checks`, `art-sweep/shots` and `wire-shots`, `art-wire-small/shots`;
  - `awaken/aura-places`, `mats-mock`, `mats-shots` and `painted-checks`;
  - `character-card-checks`, `heritage/shots`, `hero-detail-checks`, `hero-rise/shots`, `heroes-20/art-check`;
  - `heroes-join/shots`, `heroes-join-2/shots`, `heroes-still/shots` and `probe`;
  - `keep-kingdom-checks`, `keep-kingdom-release-checks`, `menu-glitch/scan`, `rankup-layout/check`, `release-audit/profile`;
  - `secret-heroes/shots`, `tavern-rankup/shots`, `ui-consistency/shots`, `ui/level100-shots`, `ux-fixes/flicker-probe`.

  `tools/hall/shots.mjs` and `tools/store-ready/shots.mjs` now open the Hall from the castle.

## Cheap on a phone

With the whole party on the screen at once, the first build of this drew each hero from its whole battle sheet. That cost about 14 ms a
frame on a throttled phone, against 1.5 ms before: the graphics card swapped a dozen sheets of megabytes in and out every frame. Two
changes fixed it:

- **A strip per hero.** Each hero's idle frames are cut once into a strip of their own, cropped to the figure's box (`stripOf`,
  `idleBox` from `render/sheets.ts`, at most four a frame as each comes into view), and drawn from that as a bitmap.
- **No save and restore.** Each figure is placed by setting the transform alone; a save and restore a figure cost more than the
  drawing.

Measured by `node tools/hero-field/perf.mjs` (393x852, two device pixels, the CPU slowed four times, headless with a software graphics
card, so for comparison only):

| | Frames: mean / p95 | The field's own drawing: mean / p95 | Long tasks |
| --- | --- | --- | --- |
| At rest | 16.7 / 16.8 ms | 1.7 / 2.2 ms | 0 |
| Under a drag | 19.4 / 33.4 ms | 1.4 / 2.5 ms | 1 |

Memory: JS heap 36.2 MB, the page's pictures 6.0 MB, the field's canvases 8.6 MB (the plain and its copy are smaller on a narrower field).

## Checks

### Part 1

- `npm run typecheck`, `npm run web`.
- `npm test -- hero-field heroes-still ui-standard war-table pause-tips quest store-credits`: 172 pass. In `test/hero-field.test.ts`,
  at the three phones and with 1, 6, 18, 40 and all 70 owned:
  - every hero is on the field, with one blob for each locked hero;
  - the field is one to two screens wide;
  - no name lies over another hero or another name;
  - every owned hero is found by a tap at its middle;
  - the clump is close (18 fit one screen across) with the blobs behind;
  - the blobs' sizes are random, the same for a save and different for another, with no `Math.random`;
  - a tap finds the blobs;
  - the painting still covers the field with its horizon at the field's, now also on a narrow field (`paintingFit` lifts the painting
    and crops its sides);
  - no row of buttons, and names with no plate behind them.
- `node tools/hero-field/shots.mjs` (50 checks at 393, 360 and 412, all passing). It checks, on the page, that no name lies over a hero
  or a name, and that the front row clears the tab bar. It taps every owned hero on the screen and checks its own sheet opens, then taps
  a blob and checks the card's count. There is no button row.
- Shots in `docs/samples/hero-field-2/`: `field-rest`, `field-panned` (panned to the right end) and `blob-card`, at 393, 360 and 412.
- Clip: `docs/samples/hero-field-2/pan-zoom.webm` on the `claude/hero-field-2-clips` branch (393x852: a pan each way, a pinch in,
  a pan, a pinch out).

### The owner's call (the Roster, "Upgrade all", the Hall)

- `npm run typecheck` and `npm run web` pass.
- **The full `npm test`:** 3715 tests, 3715 pass. Its one failure on the first run was `test/art-wire-small.test.ts` reading the
  deleted `heroFilterView.ts`; the roster's part of that test is gone, and the coach's hand is still checked.
- **`test/hall-keep.test.ts` (new).**
  - An old save (a castle from before the keep map, no word of the Hall) is laid onto the map; nothing in it is for the Hall, and
    the ten plots stay ten.
  - The Hall's day and dusk pictures are packed and shipped.
  - A tap on its middle, its door or its roof opens the Hall, through the map's hook, the Castle's and the home screen's.
  - Its ground is off the keep and every plot, and every plot and the keep still answer their taps.
  - It is clear of the first ring's tower, and no street, door, garden or outskirt lies on it, whatever is built.
- **`node tools/hero-field/hall.mjs` (new).** At 393, 360 and 412, all 12 checks pass:
  - an old save opens the Castle;
  - the Hall is on the opening view;
  - a real tap where it stands opens its page;
  - there are no page errors.
- `node tools/hero-field/shots.mjs` (50 checks; it reads the hero a tap opened as the sheet opens, not the roster's "last viewed"),
  `node tools/keep-map/check.mjs` and `node tools/keep-map/shots.mjs` all pass.
- **Shots in `docs/samples/hero-field-2/`:**
  - `castle-hall-<w>` (the Castle as an old save first sees it) and `hall-page-<w>` (the Hall's page, opened by a tap on it), at 393,
    360 and 412;
  - `castle-<fresh|mid|max>-<day|dusk>`: a new castle, a middle one and a full one at 393, by day and at dusk.
