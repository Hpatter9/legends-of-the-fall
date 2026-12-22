# OWNER-LIST D, the second list: five faults seen while playing

(The first OWNER-LIST D, the War Council's painted faces, is `docs/notes/owner-list-d.md`; its test `test/owner-list-d.test.ts` and its tools `cut.py` and `sheet.py` are untouched.)

Five things from the owner's own list of faults seen while playing. Samples are in `docs/samples/owner-list-d/` (this branch only).
The art requests are in `docs/notes/owner-list-d-art-prompts.md` and `docs/art-needed.md`.

## 1. "Ravens are called stones when gained from a chest"

**The cause.** The draw currency became ravens with RAVENS (`src/ravenWords.ts`), and nearly every label followed. One did not: the
chest stash's **Open all** summary (`showChestSummary` in `src/chestStash.ts`) wrote its total as `'stone' : 'stones'`. The old-words
test (`test/ravens.test.ts`) skips a string with no space in it (ids and keys keep their old names), so a bare word slipped past it.

**What changed.**

- `ravenWord(n)` in `src/ravenWords.ts`: the currency's bare word beside a count ("raven", "ravens"). The Open all tile uses it.
- A sum written in ravens takes the raven's picture, as a sum in crowns takes the crown: `MONEY_ICONS` and the sum's pattern in
  `src/sweepIconRules.ts` know `raven` and `ravens` (the picture's file keeps its old name, `stone.webp`; it is the raven).
- Every other reward label was read and already says ravens: a chest's reveal lines (`stoneItems`), the shop's chests, a quest's reward
  rows (`rewardRows`), the run's end (`spoilsOf`, `gainsSince`), the codex's milestones, the Hall's sets, the waystones (`roadRules.ts`),
  the pay-backs (`trialGone.ts`, `standGone.ts`), the comeback card, the Treasury's packs' names and contents. The sim's own names
  (`Meta.stones`, the `'stones'` kinds) stay, as RAVENS left them.

**Left for art** (since done, ART-22)**.** The store builds' Treasury still shows purple stones on its four raven packs (`src/art/treasury/shop_stones_1..4.webp`).
Four prompts are written (T1 to T4); the old pictures stay until they land.

**Tests** (`test/owner-list-d-2.test.ts`): the one word; every reward label that pays the currency names ravens and never stones; no code
writes a `'stone' : 'stones'` pair or a sum in stones; a sum in ravens draws the raven. `chests-<size>.png` shows the tile at the
three phones (`node tools/owner-list-d/shots.mjs`).

## 2. "Too much screen shake. Maybe remove it completely to see how it feels"

**The switch.** `SCREEN_SHAKE` in `src/render/juiceRules.ts`, **off**. Beside it: `SHAKE_GAIN` (1: a share of the old strength, for
bringing it back gentler), `screenShakes(calm)` (may a picture be shaken?) and `shakeBy(px, calm)` (how far it moves). To bring the
shake back, set `SCREEN_SHAKE` to true.

**Every source goes through it.**

| Where | What shook | How it asks |
| --- | --- | --- |
| `src/render/fx.ts` (the fight's step) | The board: every blow, fall, big kill, ultimate, king's spell, slam, boss entrance and big blow, an Eidolon's rumbles and steps. All of them add to one number, the fight's trauma, read in one place | `shakeBy(shakeOf(trauma), calm)` |
| the same step | The small directed thud of a crit, a backstab, the King's Meteor (`microThud`) | `screenShakes(calm)` |
| `src/eidolonCall.ts` `shakeBoard` | The call's board layer (`.ecBoard.shake`) | `screenShakes(...)` |
| `src/render/sceneView.ts`, `paintedView.ts` | A film's `shake` and `rumble` effects and (painted) its `shake` camera move | `screenShakes(calm())` |
| `src/render/cineShots.ts` `frame` | The pixel films' `shake` camera move | `shakeBy(...)` |

The war table and the cards never shook the screen. Three things named "shake" are an object moving, not the screen, and stay: a chest
rattling before it opens (`.chestPic.shaking`), a refused rune's wobble (`.rfGhost.refused`), and an Eidolon's own figure trembling as
it strains (`Pose.shake` in `eidolonEpicRules.ts`).

**Nothing timed beside it moves.** The trauma is still counted and still fades; only the picture stays where it is. The hit-stop, the
slow moment on a boss's fall, the flashes, the sparks, the numbers and the sound are separate and untouched. Settings' switch
(`Settings.shake`) still turns the flashes and the held beat off, so with the shake gone its row reads "Impact flashes: A white flash
and a held beat on a crit or a big kill" (it goes back to "Screen shake" by itself when the switch is on).

**Measured** (`node tools/owner-list-d/film.mjs --mode fight`, the Orc Warband's boss wave, 14 s): before, the board's picture was
moved in 102 of 264 frames, 11.9 px at most; after, in none. `shake-before-after.webm` is the two side by side.
`settings-<size>.png` shows the row at the three phones.

## 3. "The ice shimmers too fast on the ice dragon attack"

**The ice dragon** is Nivra, the Rime Wyrm (no hero or foe is one). **What shimmered** is the glassy ice her tail's slap lays over
every tile of her ring (`ICEFLOOR`, sheet `epic-icefloor`): frames 4 to 11 are a band of light sweeping across the tile with sparkles
twinkling, a loop, played by `iceFrame` in `src/eidolonEpicRules.ts` on every tile of the ring at once, from the slap until well after the call, while the ice
lies there.

**The rate.** Each frame of the loop was held **110 ms** (9.1 frames a second; a crossing every 0.88 s). It is now held **280 ms**
(`ICE_GLINT_MS`; 3.6 frames a second; a crossing every 2.24 s): **0.39 of the old rate**. `ICE_GLINT_WAS` keeps the old number, and a
tile's start-late `phase` is stretched by the same share, so the band still lies over the field in the same shape and only travels
slower. The freezing on (4 frames of 70 ms) and the melting off (4 of 250 ms) are as they were; reduced motion still holds one frame.

Her other ice is not a shimmer and is unchanged: the wave, the walls, the shatter and the splash play once; the steam loops over
1.7 s. `nivra-ice-before-after.webm` is the call before (top) and after (bottom).

## 4. "Is the stag king black or white?"

*(Settled: the owner chose B, and the new figure is wired in by ART-22, `art-22.md`. What follows is as it was found.)*

**Both.** There is no foe called the Stag King: he is the **Iron Stag**, the first ruler a save can choose (`iron_stag`). The game shows
two different men under that name (`iron-stag-contact-sheet.png`, made by `python3 tools/owner-list-d/stag-sheet.py`):

| The picture | Where the game shows it | Who is in it |
| --- | --- | --- |
| `src/art/cine/ruler-iron_stag.webp` | The painted story films | A Black man, grey beard, blue and gold surcoat, red cloak |
| `src/art/rulers/iron_stag-head.webp` (cut from it) | The king's badge on the top bar, the King's moment | the same |
| `src/art/rulers/iron_stag-bust.webp` (cut from it) | The king's pick, a new save's first choice | the same |
| `src/art/rulers/iron_stag.png` (the atlas) | The throne room, the old pixel films | A white man, long white beard, steel plate, red ermine cloak |
| `src/art/crown-terrace/ruler-iron_stag.webp` | Seated on the Crown Terrace and the keep | the same |
| `src/art/king-field/iron_stag-*.webp` (six strips) | On the battlefield in every fight | the same |

**The cause.** The film figure was painted later (CINE-PAINTED) from a prompt that asked for the sprite's design, and came back a
different man in a different costume; the badge and the pick were then cut from that painting.

**Nothing was repainted.** The owner chooses:

- **Choice B, the white-bearded king in red** (the battlefield, throne and terrace are right): **one** new painting, the film figure;
  the badge and the pick are cut from it again by the two tools that cut them.
- **Choice A, the Black king in blue and gold** (the badge, pick and films are right): **eight** new sheets, the atlas, the seated
  figure and the six battlefield strips.

Both sets of prompts are written. The other nine rulers were not checked for the same split.

## 5. "Raiden drawn art screen: his hands are backwards"

*(Mended: the new painting and cut-out are wired in by ART-22, `art-22.md`.)*

**Raiden** is the War Drummer (`warDrummer`); the picture is his painting, `src/art/heroes/warDrummer.webp`, and its cut-out
`warDrummer-portrait.webp`. **Confirmed** (`raiden-hands.png`):

- **His left hand** (the lower one, at the picture's right, on the stick that rests on the drum) is painted as a right hand: the back of
  the hand faces us, there is no thumb, and the stick passes behind it. A left hand there would show its fingers round the front of the
  stick and the thumb closed over them.
- **His right hand** (raised) sits a quarter-turn wrong on its wrist: the stick runs straight on from the forearm, its butt cap against
  the bracer.

**No clean fix in code.** The game does not mirror the picture (the shipped file matches `art-source/heroes-20/warDrummer.png`); the
fault is in the painting. Two prompts are written (R1 the scene, R2 the cut-out: same pose, costume, size, the cut-out transparent);
the old painting stays until they land. His pixel sprite holds the sticks correctly and is unchanged.

## What ran

`npm run typecheck`, `npm run web`, and `npm test -- owner-list-d-2 ravens art-sweep chest jrpg iap quest-complete juice cine settings
eidolon boss ult-epic` (all passing). The chest summary and Settings were looked at at 393x852, 360x780 and 412x915.
