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
| **Roster** (All heroes, its Sort and Filter) | **No way in** now. The Recruit tab's "View heroes →" opens the summoning collection, not the roster |
| **Hall of Heroes** | **No way in** now: its only other door was in the Roster |
| **Upgrade** (the quick list: "Upgrade all" and "Auto all talents") | **No way in** now. One hero at a time is still upgraded from its chevron or its sheet |

The top bar's trophy medallion opens the achievements, not the trophy wall. `Home.openRoster` stays (a hero's sheet opened from the
roster goes back to it), only unreached.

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
