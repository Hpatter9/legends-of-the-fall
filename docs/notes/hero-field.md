# HERO-FIELD: the Hero Field, and the quests on the war table

**The field is gone: the Heroes tab is a chapel of stained-glass windows now (`hero-windows.md`). Kept for its history; the war table's quest bundle still stands as told here.**

The owner's two asks, with the design agreed by the director:

1. **The Hero Field** replaces the Tavern page (the Heroes tab). The owner: "an ethereal field with all the heroes lined up ... shadowed
   figures representing the heroes we don't have yet ... pan left or right and be zoomed ... 2 screens wide ... idle pose ... ethereal
   background animated ... clicking them would bring up the card."
2. **Quests on the war table**: each quest is a small parchment note pinned on the campaign map where it happens, and the quest board
   is one pinned bundle of notes beside the keep.

## The Hero Field (`src/heroField.ts`, `src/heroFieldRules.ts`, `src/heroField.css`)

- **The field.** A canvas page two screens wide and one tall (`fieldSize`). One finger pans it; two fingers pinch it (a wheel zooms it
  on a desktop, a sideways wheel pans it). The zoom runs from 1 (the field's whole height on the screen) to 2.4, and the camera is
  clamped so no edge ever shows (`clampCam`). It opens centred at its widest (`homeCam`).
- **Every hero in the game** (all 70, `ALL_HEROES`) stands on it in wrapping rows (`layField`). The row count is the one that lets the
  figures stand tallest within the two screens' width, between the sky and the buttons. Each other row is set half a slot over, and the
  rows shrink a little towards the back. The owned heroes stand first, the strongest first (`fieldOrder`), so the opening view has
  them in the front rows' middle. The rest follow in the game's own order.
- **An owned hero** plays the idle row of its battle sheet, its look at its rank (`lookSheet`, the same sheets the fight draws:
  `render/sheets.ts`), each hero out of step with the others (`idleFrame`). It faces the middle of the field. A small plate under its
  feet gives its name, its level and its rank stars; the plate is drawn at the screen's size, so the words stay crisp at any zoom
  (`plateWidth`). A hero with a step ready wears the gold chevron, and a tap on the chevron opens that step (a Rank up, or its
  talents), as the Tavern's row button did (`chevronAt`, `tapChevron`).
- **A hero not owned** is a dark silhouette of its own first idle frame: near black with a faint cold rim, and no name. A tap on it opens
  a small standard ornate card (`hfLocked`) saying how it joins, read from `lockInfo` (`sim/contentHeroes.ts`). A hero to collect
  shows its shards and a bar when begun, with "To the Recruit tab". A hero earned by a tale stays a secret ("A hero not yet met"),
  with its vague hint.
- **A tap** finds the hero under it, or the nearest within a finger's size at any zoom, the hero in front first (`tapHero`). An owned
  hero opens its sheet (the hero card, `Home.openSheet`).
- **The background** is the owner's painted spirit plain (`art-source/hero-field/field.png`, packed to `ui/hero-field/field.webp`). It
  is laid as wide as the field, with its horizon at the field's own (`paintingFit`). It has ALIVE life over it: its painted shafts of
  light breathe; the twelve stars of its rune ring glow in turn, a slow wave of light passing round the ring (the big star at its foot
  brighter); its far stones glint; two banks of mist drift; and motes rise and twinkle. The places are read from the painting
  (`FIELD_ART` in `src/heroFieldArtData.ts`, written by `tools/hero-field/pack.py`). Until the painting has loaded, the stand-in drawn
  in code (`paintPlain`) shows, with its own shafts and runes.
- **Reduced motion.** The heroes stand on their first frame and the plain holds still. The field is drawn once each time something
  changes, and the loop rests (`tools/hero-field/shots.mjs` checks that no frame is drawn at rest).

### Everything the Tavern held, and where it is now

The Tavern's page had these ways in, and each was checked from its new place (`tools/hero-field/shots.mjs` clicks each one and fails if
nothing opens):

| In the Tavern | Now |
| --- | --- |
| The five strongest guests in the painting, and the "Your strongest heroes" rows (a tap opens the hero's sheet) | Every hero on the field; a tap on an owned one opens its sheet |
| A row's gold "Upgrade" button | The gold chevron over the hero on the field (the same `onRise`) |
| "All heroes" (the roster) | The **Roster** button |
| The Hall of Heroes door (with what it lends now) | The **Hall** button (what it lends is in its title; the Hall's own page shows it in full) |
| "Upgrades · n" (Upgrade all, Auto all talents) | The **Upgrade** button, its count a red badge |
| "Talk to Gwen", and Gwen behind the bar | The **Gwen** button (her card, as before) |
| "Hester's shop" (new stock, a trader visiting) | The **Shop** button ("New!" or "Trader", lit) |
| "Trophies" | The **Trophies** button |
| "Quests" (the log's Active tab) | The quest notes on the war table; the tracked quest's chip on the Battle page (unchanged) |
| "Quest board" (the log's Board tab) | The bundle of notes by the keep on the war table |

The buttons stand over the foot of the field in one row, the standard menu's gilded choice rows made small (`.hfBtn.omChoice`) with
each service's painted medallion. The Castle's tavern building still opens the Heroes tab. The quests' gold "!" moved from the Heroes tab
to the **Battle** tab, the way to the war table (`home.ts`; the Heroes tab keeps its upgrade count and Hester's coin). The first-look
tutorial for the page (`tutorialRules.ts`, id `tavern`, kept so a save that has seen it is not shown it again) now speaks of the field.

`src/paintedTavern.ts` and `paintedTavern.css` are gone, and so is everything only they used (the director's call, as every shipped byte
is cached offline):
- **Out of the build and the service worker** (about 16.5 MB): the tavern's guests and their tables, dice and Gwen
  (`src/art/tavern/guests/`, 217 pictures, 14 MB, which were served as `ui/tavern/`) and its room (`src/art/ui/tavern-hearth.png`,
  2.5 MB). The paintings stay in the repository.
- **Deleted:** `src/render/tavernCompany.ts` (which five guests sat where) and its test `test/tavern-company.test.ts`; the tools that
  measured or packed the painted tavern: `tools/tavern-fit/` (`check.mjs`, `sheet.py`), `tools/heroes-still/scroll.mjs`, and in
  `tools/tavern/`, `painted-checks.mjs`, `pack.py`, `review.py`, `living-pack.py` and `living-review.py`.
- **Kept:** the old side-view tavern's art and tools (`src/tavern.ts`, still read by the camp for its emotes); `tools/mythics/` and
  `tools/heroes-20/tavern-guests.py`, which also write guest pictures. `tools/tavern-rankup/shots.mjs` and
  `tools/codex-topbar/check.mjs` still open the old tavern page for their own shots and would need the field's buttons to run again.

The HEROES-STILL rule that held the tavern's room still is gone too: the Hero Field moves by the owner's later ask ("ethereal background
animated"), as the director confirmed. The roster's and hero pages' stillness stays (`alive.css`, `test/heroes-still.test.ts`).

### Cheap on a phone

- **Only what is on the screen.** Only the heroes on the screen are drawn and animate (`onScreen`); the rest are not drawn at all. A
  silhouette and a plate are made once, at most four a frame, as each first comes into view. Each is then turned into a bitmap
  (`createImageBitmap`), which is drawn far faster than a small canvas.
- **The plain is its own canvas** under the heroes', at the field's size. The compositor moves and scales it with a CSS transform, so a
  pan never copies it. Its slow life is laid on it one stripe of eight a frame, and never while a finger moves the field. It is drawn at
  1.25 pixels a CSS pixel at most (soft light and mist lose nothing), a quarter of the memory it would take at a phone's two.
- **Frame caps** follow `coolRules.ts` through `mapFps` (`fieldFps`): 30 frames a second at rest, 60 only while a finger moves the
  field, and 30 throughout on the saver. Nothing is drawn while the page is hidden, under another screen, or on another tab.
- **The sheets.** The battle sheets are the ones the game already loads at start (`loadSheets`); the field adds none. A look not loaded
  yet (an awakened hero's) is asked for as the hero comes into view (`loadSomeSheets`, `loadAwakenedSheets`), with the hero's own sheet
  standing in meanwhile.

**Measured** (`node tools/hero-field/perf.mjs`; the Tavern from `main` with `ROOT=`), at 393x852 and two device pixels a CSS pixel, with
the CPU slowed four times, in headless Chromium on a software graphics card (so the numbers compare the two pages; they are not a
phone's). Six seconds at rest, then six seconds of a finger dragging side to side:

| | Tavern (main) | Hero Field |
| --- | --- | --- |
| Frames at rest: mean, p95 | 16.7 ms, 16.7 ms | 16.7 ms, 16.7 ms |
| Frames under a drag: mean, p95 | 17.2 ms, 16.7 ms | 21.2 ms, 33.4 ms |
| The page's own drawing a frame: mean, p95 (rest / drag) | none (it stands still) | 1.8, 2.4 ms / 2.9, 2.1 ms |
| Long tasks (rest / drag) | 0 / 1 | 0 / 10 |
| JavaScript heap | 35.9 MB | 36.2 MB |
| Pictures the page holds decoded | 34.1 MB (the tavern's paintings) | 6.5 MB |
| The field's own canvases (the plain, the heroes' canvas, the silhouettes and plates) | none | 14.8 MB |

The Tavern stood still (HEROES-STILL), so it drew nothing. The field moves, and still keeps every frame on the beat at rest. Under a drag,
the software graphics card's upload of the heroes' canvas is most of the cost; the page's own drawing stays at about 3 ms. A first
build drew the plain into the heroes' canvas each frame and spent 35 to 50 ms a frame. The separate plain canvas and the bitmaps
brought it to this. All told, the field holds about 21 MB against the Tavern's 34 MB.

## Quests on the war table (`src/warTableQuestRules.ts`, `src/warTableView.ts`, `src/armiesView.ts`)

> **Changed by WAR-TABLE-NOTES** ([war-table-notes.md](war-table-notes.md)): at the owner's call the notes pinned for each quest are gone. Only the quest board's bundle by the keep stays (`layBundle`, `onBundle`, `bundleGlow`). What follows describes the notes as they were.

- **The notes.** Every quest the player has is a small parchment note pinned flat on the map: the quests taken (the log's Active tab;
  the ready ones first) and the quests offered (the board's) (`questNotes`). Its look:
  - **new** (offered): a "!" on its red wax seal;
  - **ready** to hand in: a gold tick on its seal;
  - **under way**: the seal's plain pressed mark.

  The seals of the new and ready notes glow, a warm halo and a gold ring pulsing (`sealGlow`; steady with motion reduced). The halo is
  never smaller than about 26 px on the screen, so it reads with the map zoomed out.
- **Where.** By the camp of the army its first goal names (its army, its boss or its foes: `armyNamed`, exported from
  `sim/questGoto.ts`), else by the camp whose lands its quest battle is fought in, else by the keep (`placeOf`).
- **The board** is a bundle of notes tied with twine beside the keep, its seal glowing while there are offers. A tap opens the quest
  log on its Board tab (the full list).
- **A tap on a note** opens its giver's card on that note's own quest (`openGiverCard`'s `id`: the card shows it handed in, offered or
  under way, as it stands; a giver with two quests on the map shows each from its own note). A tap on Gwen's button still shows her
  most pressing one, as before. Taking or handing in a quest there lays the notes again
  (`questsChanged` updates the table).
- **The collision pass** (`layNotes`) lays each note at the first free spot nearest its place. It tries rings round the place, starting
  below and to the right, and takes the first spot that covers no army's piece (each piece's box, its miniature and its name's plate:
  `pieceBox`), not the keep, and no note laid before it, and that stays on the map. The bundle is laid first, then the ready notes,
  then the rest, so the most pressing find the nearest places. The notes lie flat, under every standing piece.
- **Taps** are a finger's size at any zoom (`noteAt`, with the war table's `TAP_MIN_PX`), and a note is found before the pieces (they
  never overlap). The canvas's spoken label counts the notes, the ready and the new.
- The notes are drawn in the pieces' layer (`layerKey` names them), so a still table costs nothing more. Only the glows are drawn each
  frame.

## Art

The owner painted all four pieces from the prompts ([hero-field-art-prompts.md](hero-field-art-prompts.md); PR #799), and they are
wired in. `python3 tools/hero-field/pack.py` packs them:
- the plain to `src/art/hero-field/field.webp` (1440 x 1560, 167 KB; `build.mjs` copies it to `ui/hero-field/` and lists it for the
  service worker, so it plays offline);
- the note, its seal and the bundle, trimmed, to `src/art/war-table/quest-note.webp`, `quest-seal.webp` and `quest-bundle.webp`
  (45 KB in all; copied with the war table's pieces; `tools/war-table/pack.py` now leaves them be);
- the places the game reads (the plain's horizon, rune stars, stones and shafts; the note's pin; the bundle's seal) to
  `src/heroFieldArtData.ts`.

On the table, the painted note lies at its tilt, the painted seal on it, and the gold "!" or tick of a new or ready quest is pressed on the
seal. The bundle's own painted seal wears the "!" and the glow while the board has offers. The pieces drawn in code (`drawNote`,
`drawSeal`, `drawBundle`) show only until the paintings have loaded. Both rows moved to Done in `docs/art-needed.md`.

## Checks

- `test/hero-field.test.ts`: the field's size; every hero inside the two screens' width, between the sky and the buttons, at the three
  phones, none sharing a place; the front row's middle first; the owned first, strongest first; the clamp at any zoom and place (no
  edge ever shows); the opening view; a tap's reach at any zoom, the hero in front first; the chevron's tap; only the heroes on the
  screen drawn, and each seen at one end or the other; the idle out of step, still with motion reduced; the plates' widths; the Tavern's
  services on the field and the quests gone from it. For the quests: the place of a quest by army, by land and by the keep; the notes
  and their looks; the collision pass on a crowded table (none covers a piece, the keep or another note, all on the map, each near its
  place, the same each time); the taps at any zoom; the seals' glow.
- `test/heroes-still.test.ts` changed with the owner's ask: the tavern's still room is gone, and the field holds still with motion
  reduced.
- `node tools/hero-field/shots.mjs` (62 checks at 393x852, 360x780 and 412x915, all passing; among them that the front row's plates
  clear the buttons by 8 px or more and no head is under the title): the shots into
  `docs/samples/hero-field/`, `<shot>-<width>.jpg`:
  - the field: `field-open`, `field-left`, `field-right`, `field-zoom-in`, `field-zoom-mid`, `field-zoom-out`, `field-reduced`;
  - the cards: `hero-card`, `silhouette-shards`, `silhouette-secret`;
  - each moved button: `button-roster`, `button-hall`, `button-upgrades`, `button-trophies`, `button-gwen`, `button-shop`;
  - the war table: `table-quests`, `table-quests-near` (the bundle, a new, a ready and an under-way note), `table-ready-note`,
    `table-note-card` (a note's giver card), `quest-list` (the bundle's full list).
- `node tools/hero-field/clip.mjs`: a clip of a finger panning across the field and two fingers pinching in and out (touch events, as
  a phone sends them); kept on the `claude/hero-field-clips` branch.
- `node tools/hero-field/perf.mjs`: the measure above.

## The quest list no longer clips

The board's "Your log is full" line sat at the foot of the list, which scrolls, and was cut off at its edge at 393 (pre-existing). It now
stands above the board's quests, where it is always in sight, and the list keeps a little room at its foot (`questLog.ts`, `quests.css`).
