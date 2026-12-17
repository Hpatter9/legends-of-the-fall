# RAVENS stage 3: the Heroes screen

Stage 3 of [RAVENS](../design/ravens.md): summoning is a plea for aid. The keep sends ravens to heroes, and the heroes write back. On the
Hero Field the statues are gone (the owner's call); the heroes still to answer stand on the horizon by far campfires. This stage keeps to
the files the design gives it, and its arrival uses the design's hand-off: the Rookery (stage 2) shows a hero answering at once and never
writes the list, and the Heroes screen walks that hero in the next time it opens.

## The horizon

`src/heroHorizonRules.ts` (pure, in place of `src/heroStatueRules.ts`) holds the rules; `src/heroField.ts` draws them. The places are
the statues' (`clumpField`'s crowd: behind the back row's heads, rows climbing the plain, the nearer bigger), so the owned heroes' rows,
the field's width, the camera and the zoom are exactly as before; the layout keeps its names (`StatueSpot`, `statueBox`, `tapStatue`, the
card's id `hfStatue`, `statuesDrawn` for the tools).

- **A hero still to answer** is a distant silhouette: its first idle frame in shadow, a warm rim on the side its fire is on, turned to
  face the fire. Beside it is its **far campfire**, a warm glow on the plain round it. A **raven** sits perched on a small stone on the
  other side. Under its feet, **"Pleas 7/14"**, with a thin gold bar of the pleas received. Too far back for words to read at the field's
  whole height, it carries its bar alone; the words come as it is pinched nearer.
- **A secret hero** (SECRET-HEROES) is a fire with no figure, a **raven circling** over it (`circling`) and **"???"** under it: never its
  name, outline, class, count or letters.
- **The order** (`horizonOrder`, as the statues had it): those some pleas have reached, the most first, then those none has reached, then
  the secrets. The nearest to answering stand nearest, in the middle.
- **The fires flicker**, each out of step (`flicker`, a hash of the hero's kind; no randomness). The flames move on the nearer half of the
  horizon (`FLAMES_FAR`); the farther half burn still, small and hazy that far back.

## A tap: the hero's card and its Letters

A tap on a far hero opens its card, a standard ornate card, as the statue's did:

- its name, class, how it answers and "Pleas received 9/14" with a bar;
- **Letters**: one reply for each plea milestone it has reached, in order, the newest lit. A hero no plea has reached has the first
  ("the raven came back with nothing"); under half has two; half or more has three. The letters are `lettersOpen` and `letterOf` from the
  shared names (`lettersOf` here), each under its heading (`LETTER_HEADS`: The first raven, Read, Weighing it, Answered).
- **To the Rookery**.

A secret's card has its figure, "???", its hint, no letters and Close alone.

**Each hero card gets Letters:**

- an owned hero's sheet (`src/menuHeroes.ts`) shows all four at the foot of its Overview;
- a hero not owned shows those reached under its head;
- a secret's sheet is unchanged (its secret).

`src/heroLettersView.ts` draws the block for both cards (folded notes of pale paper, `heroField.css`).

## The walk-in, once

In place of the statue's crack. The heroes shown on the horizon are kept under `ARRIVALS_KEY` (`'legends.heroStatues'`, the statues' own
key, so an old save's reveals are not played again). When the field next opens, each hero there who has answered since walks in, one after
another (`revealsDue`, as the statues had it):

1. **Glide** (0.7 s): the camera glides to its far fire and leans in.
2. **Rise** (1.1 s): the hero rises in its colours out of its silhouette, its raven taking wing, and a faint path of trodden light is laid
   from the fire to its place.
3. **Walk:** it walks in along the road (`roadBend`, `roadAt`: one bend, away from the field's middle) holding its letter, the sealed
   letter in its hand. It grows from its size on the horizon to its own, and the camera follows and eases back out. It walks at 150 world
   px a second, at most 3.6 s; its fire dies behind it.
4. **Close** (0.6 s): the horizon closes up.

What is shown is written as an arrival begins, so leaving half way never plays it twice. A finger on the field skips to the end. On a first
look (nothing stored) it notes what it shows and plays nothing. With motion reduced it is one fade (0.9 s).

A fix on the way: the walk drew its frame at `frame * w` along the row's own line. A row's frames past the sheet's width go on along the
line under it (`sheets.ts`), so a hero whose walk wrapped drew an empty cell and was invisible as it walked. `celOf` finds the frame as
`sheets.ts` cuts it.

## Stage 4's art, by file name

Loaded by name before they exist, each with its stand-in on a miss, so the paintings drop in with no code change. Every one is a bitmap
once loaded. Served under `ravens/`:

| file | what | until it lands |
|---|---|---|
| `campfire-far.webp` | a far fire, a strip of square frames (6 of 128), its base at 80% of a cell's height, drawn whole a frame at a time | OVERLOOK-FIRE's Blender campfire (`src/art/camp/campfire-base.webp` and its sixteen flame frames) |
| `raven-perch.webp` | a perched raven, a strip of square frames (4 of 128), facing right, its feet at 85% of a cell's height | a raven drawn in code (`ravenStandIn('perch')`) |
| `raven-fly.webp` | a flying raven, a strip of square frames (8 of 128), facing right, centred | two wing beats drawn in code |
| `letter-sealed.webp` | the letter the arriving hero holds (256 x 384, upright), drawn at its own shape | a folded letter with a red seal drawn in code |

Stage 4 adds them to the service worker's `FILES` as it delivers them (the design: "with the stage that first loads it"; nothing
missing is listed, so the worker never fails on a file not there yet). Until then the stand-ins are bundled or drawn, and play offline.
`horizon.webp` and the tokens are not read here: the field keeps the owner's painted plain.

## Gone

- `src/heroStatueRules.ts`, `src/heroStatueArtData.ts`, the statue paintings (`src/art/hero-field/statue-plinth.webp`,
  `statue-stone.webp`, `statue-veiled.webp`; `build.mjs` lists the folder, so they left the service worker with them) and
  `tools/hero-row/` (its packing; its shots are now `tools/ravens/horizon.mjs`).
- `art-source/hero-row/` (the owner's paintings) is left as it is.
- In the field: the stone, the plinth, the crack, the burst, the fragments and the veiled statue.

## Tests

- **`test/hero-horizon.test.ts`** (moved from `hero-statues.test.ts`, its rules kept):
  - the order: nearest to answering first, the secrets last;
  - the words and the card;
  - the letters, one a milestone, all four once answered, every hero's four there;
  - a secret's secret;
  - the walk-in due once, and none on a first look;
  - the key is the statues', the same as the shared `ARRIVALS_KEY`;
  - the beats and the reduced fade;
  - the road (from the fire to the place, bending out, never back up the plain);
  - the flicker and the circling, the same every time;
  - the statues' files gone, and stage 4's names wired in.
- **`test/ravens.test.ts`:** the shared key is checked against `heroHorizonRules`' in place of the deleted statue rules'. That one line
  is the only change to stage 1's test.
- **`test/hero-field.test.ts`:** the card's words, since the owner's call removed the statue card.
- **`test/secret-heroes.test.ts`** read nothing of the statues and is unchanged.

## Checked

- tsc is clean.
- The full `npm test` passes: 3760 of 3760, after main (0.773.0) was merged in.
- `npm run web` builds.
- **`node tools/ravens/horizon.mjs`** at 393x852, 360x780 and 412x915: every check passed, and no page errors.
  - It checks the horizon's order and words, a far hero's card (pleas, letters, the Rookery) fitting the screen, a secret's card, an owned
    hero's four letters, the walk-in playing as the field opens (rising, walking, done, the hero in the rows), and not again on reopening.
  - With motion reduced it checks the fade.
  - Shots are in `docs/samples/ravens-3/`, each at 393, 360 and 412: `horizon`, `secret` (its raven circling), `secret-card`, `rise`,
    `walk` (along the road with the letter), `card` (pleas and Letters), `letters` (an owned hero's sheet). `walk-in-393.mp4` films the
    walk-in.
- **`tools/hero-field/shots.mjs`:** two checks fail now and then, on the build before the change as well:
  - "pans to the far end" with 60 owned, at a different size each run;
  - "every owned hero opens its own sheet", when a word-of-advice card comes up over the field.

**HERO-FIELD's performance** (`tools/hero-field/perf.mjs --owned 6`, 393x852 at 2 device pixels, CPU x4, 64 far heroes on the screen).
Each build was run twice, alternately:

| | before (statues) | after (horizon) |
|---|---|---|
| at rest, frame mean / p95 | 19.1, 18.8 / 33.4 ms | 17.1, 24.9 / 16.8, 33.4 ms |
| dragging, frame mean / p95 | 28.7, 22.7 / 33.4 ms | 21.7, 32.2 / 33.4, 50 ms |
| the field's draw, mean | 3.1, 3.0 ms | 2.8, 2.9 ms |
| the field's canvases | 9.7 MB | 9.2 MB |
| heap | 36.2 MB | 36.1 MB |

The runs of either build differ by up to 8 ms between themselves, so the two are the same within that spread. The draw itself is a
little cheaper. HERO-FIELD's rules are kept:

- only what is on the screen is drawn;
- each far hero is made once, a few a frame;
- the plain is moved by the compositor;
- 30 frames a second at rest.

A first version drew each far hero in seven pieces (shadow, an additive glow, the fire's base and flame, the silhouette, the raven, the
words) and measured 35 ms frames. Now each far hero's still parts are one picture made once (`farStill`). A frame draws that picture, the
moving flame on the nearer half, a secret's circling raven, and the words. The glow is a plain wash, not an additive one.
