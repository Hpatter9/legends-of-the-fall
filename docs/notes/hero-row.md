# The Hero Field in one row, and the locked heroes as statues (HERO-ROW)

The owner: "I want the unlocked heroes in one row as long as possible."

HERO-FIELD 2 stood the owned heroes in two or three rows (`ROWS_MIN`, `ROWS_MAX`), the strongest in the front row's middle, figures 62 px
at most. Now (`clumpField` in `src/heroFieldRules.ts`):

- **One row** along the front of the plain, however many are owned, in the field's order (`fieldOrder`, strongest first): **the strongest
  at the left end** and the rest to the right, so the row reads left to right and the page opens on the strongest (the camera's home is
  the first hero, clamped to the field's left edge). A row shorter than the screen stands in its middle. Each hero keeps its small seeded
  nudge out of line.
- **The field is as long as the row needs:** a slot a hero, plus a tenth of a screen at each end. All 70 owned make a field of about 6,400
  px (16 screens); the painting repeats along it as before (`paintingTiles`).
- **Size:** each figure is as tall as the height allows, from 62 (`FIG_MIN`, the old largest) to 112 px
  (`FIG_MAX`); at all three phones that is 112, nearly twice the old 62. A slot is 0.8 of a figure (90 px), so about four heroes stand on a
  393 screen. Their names and levels are a size larger too (12.5 and 10.5 px, from 10 and 8.5; the plate 26 px tall and up to 96 wide).
- **The pinch:** kept, as it still shows a hero up close, but its top is now 2 (from 2.4): with the larger figures, 2.4 made a hero 270 px
  tall and cut its neighbours off; at 2 a hero is about 220 px, still whole with its name. The pan is unchanged.
- **The locked heroes** are stone statues past the row's end (part 2, below). In part 1 the shaded crowd stayed as it was, wholly behind
  the row; part 2 took it away.
- **Taps:** a hero's tap still opens its page; inside two heroes' reach at once, the one standing lower is taken (there are no rows to
  rank by).

## Part 2: the locked heroes as stone statues

The owner's pick for the locked heroes (in place of the shaded crowd): stone statues. Rules in `src/heroStatueRules.ts` (pure), the
layout in `clumpField` (`statues`), the drawing, card and reveal in `src/heroField.ts`.

- **Where:** one statue a locked hero, past the end of the owned row in the same line, a slot each, standing square (no nudge). The field
  is as long as the whole line: the row and the statues, every hero in the game (so its length no longer changes as heroes join; about
  6,400 px at the three phones).
- **The order** (`statueOrder`), nearest to joining first: the heroes begun by shards, the most shards first (all need the same count at a
  time, `needOf`), equals in the game's own order; then those not begun; then the secret heroes, in the game's order.
- **The look:** the hero's first idle frame (its base look), cropped to the figure and turned to weathered grey stone (`toStone`: its
  own light and shade kept as the stone's, the colour taken away, a fixed grain), a little smaller than a hero (`STATUE_SCALE` 0.78) on a
  plinth (`PLINTH_H` 0.27 of it tall, 0.92 wide), so the statue on its plinth stands about a hero's height. The plinth is a block of the same
  stone with a lit cap. All three are stand-ins drawn in code; [hero-row-art-prompts.md](hero-row-art-prompts.md) asks for a painted plinth,
  a stone texture and the veiled statue (rows in `docs/art-needed.md`, `art/hero-row`).
- **The plinth's words:** "Shards 23/50" and a thin gold bar of the shards held, carved on its face; the hero's name under it, as the owned
  heroes' names (in stone's grey). **I showed the name** (your lean): it reads better, and the statue is the hero's own outline in any case,
  so "???" would hide nothing for a hero joined by shards. A statue about to crack says "Joined!".
- **The secret heroes keep their secret.** The ten met at the end of a tale and the four mythics are the owner's SECRET-HEROES: every
  screen shows them only as one dark figure, "???" and a vague hint, never their name, outline, class or progress. So their statues are not
  their own: each is the same veiled stone figure (a hooded, draped shape with a carved "?", `veiledStone`), named "???", its plinth "A
  tavern tale" (a tale's hero) or "An old legend" (a mythic), with no bar. Their milestones are their tales, which the rule keeps unnamed,
  so "Clear the Orc Warband"-style words are not possible for them; no hero joins by any other milestone now.
- **A tap on a statue** (or its plinth, a finger's size round it, `tapStatue`) opens a small standard ornate card (`hfStatue`): the hero's
  name, its class, how it joins ("Its shards come from summoning stones at the Recruit tab...") and its shards as words and a bar, with
  **To the Recruit tab**, the button the shaded crowd's card already had for that path; a secret's card: the veiled figure, "???", its
  hint, "A secret, for now: it is met at the end of a tale", and Close only.
- **The reveal, once:** the field keeps the statues it last showed in the browser's storage (`legends.heroStatues`, as the war table's
  ranks are kept). When it next opens with a hero joined that stood there as a statue (`revealsDue`), that hero's statue is laid at the
  front of the statues and the reveal plays (`revealAt`): the camera glides to it (0.7 s); it shudders and cracks, light leaking through the
  seams, and bursts (1.3 s): a flash, stone fragments flying out and falling (a fixed scatter a hero, `fragmentsOf`), dust rolling out, the
  hero standing on the plinth in colour; it steps down off the plinth (0.5 s) and walks into its gap in the row, its walk cycle playing and
  the camera following (150 world px a second, at most 3.2 s); then the statues close up behind it (0.6 s). Several due play one after
  another. What is shown is written as each reveal begins, so leaving half way never plays it twice; a finger on the field skips to the
  end. On a first look (nothing stored) it notes what it shows and plays nothing. **Reduced motion:** the statue fades out and the hero
  fades in at its place (0.9 s), the camera at it.
- **Performance:** only the statues on the screen are drawn (`boxOnScreen` of `statueBox`), each stone made once (a few a frame, a bitmap
  once ready) and each plinth's face once a size. `perf.mjs --owned N` (393 at two device pixels, the processor slowed four times):

  | Owned | Heroes drawn (most) | Statues drawn (most, in that walk) | Frame mean / p95 at rest | Frame mean / p95 panning | Draw mean | Field canvases |
  | --- | --- | --- | --- | --- | --- | --- |
  | 6 (before: crowd) | 6 | – | 16.7 / 16.8 ms | 17.3 / 16.7 ms | 1.1 ms | 7.7 MB |
  | 6 | 6 | 2 | 16.7 / 16.7 ms | 17.7 / 16.8 ms | 0.7 ms | 24.4 MB |
  | 32 | 6 | 0 | 16.7 / 16.8 ms | 18.3 / 16.8 ms | 0.8 ms | 24.3 MB |
  | 70 | 6 | 0 | 16.7 / 16.7 ms | 17.5 / 16.8 ms | 0.6 ms | 24.3 MB |

  (The perf tool pans back and forth near the opening, so few statues are in its walk; a screen holds at most five.) The canvases are the
  long field's plain, the same size at any roster now the line is every hero.

## Performance (part 1)

Only the heroes on the screen are drawn (`onScreen`, each from its own strip, `stripOf`), and that holds with the longer row: at most 5 a
frame at rest and 6 while panning, against 25 or 26 with the rows. `node tools/hero-field/perf.mjs --owned N` (new: it owns N heroes, 999
all, and reports `drawnMost`, the most heroes one frame drew), 393x852 at two device pixels, the processor slowed four times, 6 s each:

| | Owned | Field | Heroes drawn (most) | Frame mean / p95 at rest | Frame mean / p95 panning | Long tasks panning | Draw mean | Field canvases |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Before (rows) | 32 | 756 px | 26 | 16.7 / 16.7 ms | 18.7 / 33.3 ms | 3 | 1.7 ms | 11.1 MB |
| After (one row) | 32 | 2,959 px | 6 | 16.8 / 16.8 ms | 18.2 / 33.3 ms | 1 | 0.8 ms | 24.4 MB |
| Before (rows) | 70 | 1,522 px | 26 | 16.8 / 16.8 ms | 21.8 / 33.4 ms | 7 | 2.6 ms | 17.5 MB |
| After (one row) | 70 | 6,379 px | 6 | 16.7 / 16.8 ms | 17.9 / 16.8 ms | 1 | 0.7 ms | 24.3 MB |

The drawing costs half what it did. The field's canvases hold more (24 MB, from 11 to 17): the plain's picture is as long as the field,
held to its pixel cap (`PLAIN_PX`), so it no longer grows past the 32-owned size.

## Checks

- `test/hero-statues.test.ts` (new, part 2): the statues' order (most shards first, then not begun, the secrets last); the plinth and the
  card's words ("Shards 3/14", the class, how it joins; "Joined!"); a secret's "???", a few words of its hint, no class and no count; the
  reveals due and played once (none on a first look, written as a reveal begins); the reveal's beats and its fade; the fixed fragments.
- `test/hero-field.test.ts`: the statues past the row's end in its line, a slot apart, about a hero's height on their plinths, over no
  hero; a tap on a statue or its plinth; one row in order, the strongest at the left end and on the opening view, figures between 62 and 112 and
  larger than before, a short line in the middle, the row longer (not taller) with more owned, names clear of every hero and name, every
  hero tappable, the wider plates. `npm test -- hero-statues hero-field heroes-still calm-idles ui-standard secret hero-sheet`: 54 pass.
  `npm run typecheck`, `npm run web`.
- `node tools/hero-field/shots.mjs`: 56/56 at 393, 360 and 412 (its checks now ask for one row, the statues past its end, a statue's card,
  60 owned for many screens, and the zoom to 2).
- `node tools/hero-row/statues.mjs` (new, part 2; `CLIP=1` films the reveal at 393): at the three phones, the statues past the row's end
  in their order, the secrets last as "???", the plinths' shards, a statue's card (name, class, shards, To the Recruit tab) and a secret's
  ("???", Close only); a reveal that plays as the field opens, cracks, steps down, walks in and is done, the hero in the row with the camera on
  it and its statue gone, written as shown as it begins and not played again when the field is opened again; with motion reduced, a fade; no
  page error. All pass.
- `node tools/hero-row/shots.mjs` (new; `ROOT=<main's build> TAG=before` for the before, `CLIP=1` for the clip): 6 owned and all 70, at
  the three phones: one row, the strongest at its left end and on the opening view, the statues past its end, figures no smaller than 62, a
  tap on a hero opens its page, no page error.
- Shots in `docs/samples/hero-row/`, each at 393, 360 and 412: `small-before` / `small-after` (6 owned), `all-before` / `all-after` (all
  70, the opening view) and `all-far-before` / `all-far-after` (panned to the far end; the "after" shots with part 2's statues); part 2's
  `row-end` (the row's end and the first statues), `card` (a statue's card), `secret` (a secret's card), `crack` (a statue cracking, mid
  way), `step` (the hero stepping down) and `joined` (the hero in its place). On `claude/hero-row-clips`: the pan clips at 393
  (`pan-before-393.mp4`, `pan-after-393.mp4`, 9 s each) and the reveal at 393 (`reveal-393.mp4`, 8 s).
