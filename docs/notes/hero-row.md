# The locked heroes as stone statues (HERO-ROW)

The owner chose stone statues for the heroes still locked on the Hero Field, in place of HERO-FIELD 2's shaded blobs.

## What happened to the one long row

HERO-ROW began as the owner's "I want the unlocked heroes in one row as long as possible": one row along the field, strongest at its left
end, the figures at 112 px. The owner then ruled it out: "I don't want the heroes to stand in one long row if they're all owned. Go back
to how it was." So the owned heroes stand exactly as HERO-FIELD 2 has them on main: two or three rows, the strongest in the front row's
middle, the same field width, camera, zoom (to 2.4), figure sizes, names and plates. Laid side by side with main's rules for every
roster from 0 to 70 owned at four screen sizes and three seeds (852 layouts), the owned heroes' places, the field's width and its height
are identical. Only the crowd behind them changed.

## The statues

Rules in `src/heroStatueRules.ts` (pure), the crowd's layout in `clumpField` (`statues`), the drawing, card and reveal in
`src/heroField.ts`.

- **Where:** in the distant crowd behind the rows, where the blobs stood: wholly behind the back row's heads, across the field's whole
  width, rows climbing the plain, each row behind smaller and hazier (`StatueSpot.far`). As many to a row as stand shoulder to shoulder
  without hiding one another (`STATUE_GAP`); the next row a little over, so each peeks between the two in front.
- **The order** (`statueOrder`), nearest to joining first: the heroes begun by shards, the most shards first (all need the same count at a
  time, `needOf`), equals in the game's own order; then those not begun; then the secret heroes. They fill the nearest row first, each row
  from its middle outwards, the middle being where the strongest owned stand: so the heroes nearest to joining stand nearest, in the
  middle.
- **The look:** the hero's first idle frame (its base look), cropped to the figure and turned to weathered grey stone (`toStone`: its
  own light and shade kept as the stone's, the colour taken away, a fixed grain), on a plinth of the same stone with a lit cap
  (`PLINTH_H` 0.27 of the statue tall, `PLINTH_W` 0.92 wide); a near statue on its plinth is `CROWD_NEAR` (0.72) of a hero, as the
  nearest blobs were. The plinth, the stone and the veiled statue are the owner's paintings (below; the prompts were
  [hero-row-art-prompts.md](hero-row-art-prompts.md)).
- **Progress on the plinth:** "Shards 23/50" carved on its face over a thin gold bar of the shards held. In the crowd at the field's
  whole height a plinth is too small for its words to read, so it carries its bar alone; its words appear as it is pinched nearer (a plinth
  52 px wide on the screen or more), and its card has them all. A statue about to crack says "Joined!". There is no name plate under a
  statue: the crowd is too close for one; the name is on its card.
- **The secret heroes keep their secret.** The ten met at the end of a tale and the four mythics are the owner's SECRET-HEROES: every
  screen shows them only as one dark figure, "???" and a vague hint, never their name, outline, class or progress. So their statues are
  not their own: each is the same veiled stone figure (a hooded, draped shape with a carved "?", `veiledStone`), named "???" on its
  card, its plinth "A tavern tale" (a tale's hero) or "An old legend" (a mythic), with no bar. Their milestones are their tales, which the
  rule keeps unnamed. They stand farthest back.
- **A tap on a statue** (or its plinth, a finger's size round it; of two, the one in front, `tapStatue`) opens a small standard ornate card
  (`hfStatue`): the hero's name, its class, how it joins and its shards as words and a bar, with **To the Recruit tab**, the button the
  blobs' card already had for that path. A secret's card: the veiled figure, "???", its hint (a tale's hero also "A secret, for now: it is met
  at the end of a tale"), and Close only.
- **The reveal, once:** the field keeps the statues it last showed in the browser's storage (`legends.heroStatues`, as the war table's
  ranks are kept). When it next opens with a hero joined that stood there as a statue (`revealsDue`), that hero's statue is laid at the
  front of the crowd, in the nearest row's middle, and the reveal plays (`revealAt`):
  1. the camera glides to the statue and leans in on it (0.7 s, to a zoom of 1.9);
  2. it shudders and cracks, light leaking through the seams, and bursts (1.3 s): a flash, stone fragments flying out and falling (a
     fixed scatter a hero, `fragmentsOf`), dust rolling out, the hero standing on the plinth in colour;
  3. it steps down off the plinth (0.5 s);
  4. it walks down the plain into its place in the rows, its walk cycle playing, growing from the statue's size to its own as it comes
     nearer, the camera following and easing back out (150 world px a second, at most 3.2 s);
  5. the crowd closes up behind it (0.6 s).

  Several due play one after another. What is shown is written as each reveal begins, so leaving half way never plays it twice; a
  finger on the field skips to the end. On a first look (nothing stored) the field notes what it shows and plays nothing. **Reduced
  motion:** the statue fades out and the hero fades in at its place (0.9 s), the camera on it.

## The paintings (HERO-ROW art)

The owner's ChatGPT painted the three pieces the prompts asked for (PR #842, `art-source/hero-row/`), and they replace the stand-ins drawn
in code (which stay only until each picture has loaded). `python3 tools/hero-row/pack.py` packs them into `src/art/hero-field/`
(`statue-plinth.webp` 384 x 112, `statue-stone.webp` 256 x 256, `statue-veiled.webp` trimmed to its figure; about 41 KB together), served
as `ui/hero-field/statue-*.webp` and cached for offline play by `build.mjs` with the field's other pictures; their sizes and the plinth's
panel are in `src/heroStatueArtData.ts`.

- **The plinth** is the painting, scaled to the plinth's place. Its words are laid in its sunken panel (measured from the painting: x 56
  to 327, y 48 to 87 of 384 x 112), light as if carved and caught by the light; the gold bar lies on the footing under the panel, so it
  never runs through the words. A plinth too small for words carries its bar alone, in the panel.
- **The stone** replaces the grain: each hero's first idle frame keeps its own shading as the light and shade, and the painted stone
  (tiled, from a place fixed for each hero) is laid in under it, its darks deep enough that a face and a weapon still read at the crowd's
  size (`toStone`).
- **The veiled statue** is the painting for every secret hero, made once at 72 px across (a bitmap once ready) rather than shrunk from the
  painting every frame. The secret's card keeps the standard secret figure every screen shows (SECRET-HEROES).
- **At the crowd's size** the stone still reads: each statue distinct at the field's whole height, faces and weapons at the near rows
  (`docs/samples/hero-row-art/crowd-after-*.jpg`).
- **Cost:** with 6 owned (64 statues on the screen), panning measured the same as 0.721's stand-ins, run back to back (18.1 / 33.3 ms
  against main's 18.3 / 33.3 ms, and 21.2 against 21.6 on a second pair; the machine was busier than for the table below); the field's
  canvases 9.8 MB.
- Shots, before (0.721's stand-ins) and after, at 393, 360 and 412, in `docs/samples/hero-row-art/`: `crowd` (6 owned, the field's
  opening view), `pinched` (pinched in on the nearest statues), `card`, `secret` (a secret's card) and `crack` (mid-crack). The reveal at
  393 is re-filmed (`reveal-393.mp4`, on `claude/hero-row-art-clips`). The requests are off `docs/art-needed.md` (moved to its Done).

## Performance

Only the statues on the screen are drawn (`boxOnScreen` of `statueBox`), each stone made once (a few a frame, a bitmap once ready) and each
plinth's face once a size; the field's width follows main's rule (as wide as the rows need). `node tools/hero-field/perf.mjs --owned N`
(now with `--owned`, and `statuesMost`, the most statues one frame drew), 393x852 at two device pixels, the processor slowed four times,
6 s at rest and 6 s panning:

| Owned | Build | Field | Heroes / statues drawn (most) | Frame mean / p95 at rest | Panning | Long tasks panning | Draw mean | Field canvases |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | main (blobs) | 393 px | 6 / – | 16.7 / 16.8 ms | 17.4 / 16.8 ms | 1 | 1.2 ms | 7.7 MB |
| 6 | statues | 393 px | 6 / 64 | 16.7 / 16.8 ms | 18.0 / 16.8 ms | 1 | 1.7 ms | 9.6 MB |
| 32 | main (blobs) | 756 px | 26 / – | 16.8 / 16.7 ms | 17.7 / 16.8 ms | 3 | 1.6 ms | 11.1 MB |
| 32 | statues | 756 px | 26 / 25 | 16.7 / 16.7 ms | 18.6 / 16.8 ms | 3 | 2.3 ms | 12.1 MB |
| 70 | main | 1,522 px | 26 / – | 16.8 / 16.7 ms | 19.6 / 33.4 ms | 7 | 2.3 ms | 17.5 MB |
| 70 | statues | 1,522 px | 26 / 0 | 16.7 / 16.8 ms | 19.1 / 33.3 ms | 4 | 2.1 ms | 17.5 MB |

A crowd of 64 statues on one screen costs about half a millisecond a frame more to draw than 64 blobs, and its stones and plinths about
2 MB; the frames hold.

## Checks

- `test/hero-statues.test.ts` (new): the statues' order (most shards first, then not begun, the secrets last); the plinth and the card's
  words ("Shards 3/14", the class, how it joins; "Joined!"); a secret's "???", a few words of its hint, no class and no count; the reveals
  due and played once (none on a first look, written as a reveal begins); the reveal's beats and its fade; the fixed fragments.
- `test/hero-field.test.ts` (main's, the blobs' tests turned to the statues): one statue for each locked hero, every statue's plinth above
  the back row's heads and over no hero, each smaller than a hero with its head on the field, the crowd across the width, the far rows
  higher and smaller, none of a row hiding another; the nearest to joining in the nearest row's middle; a tap on a statue or its plinth,
  the one in front of two; the statue's card. `npm test -- hero-statues hero-field heroes-still calm-idles ui-standard secret hero-sheet`
  pass. `npm run typecheck`, `npm run web`.
- `node tools/hero-field/shots.mjs`: 56/56 at 393, 360 and 412 (its crowd checks now ask for statues, and a tap on one opens its card).
- `node tools/hero-row/shots.mjs` (`ROOT=<main's build> TAG=before` for the before): a few owned (6), most (52) and all, at the three
  phones: two or three rows, a statue for each locked hero, every statue behind, a tap on a hero opens its page, no page error.
- `node tools/hero-row/statues.mjs` (`CLIP=1` films the reveal at 393): at the three phones, the statues behind the rows in their order,
  nearest to joining in the nearest row, the secrets last as "???", the plinths' shards, a statue's card (name, class, shards, To the
  Recruit tab) and a secret's ("???", Close only); a reveal that plays as the field opens, cracks, steps down, walks in and is done, the hero
  in the rows with the camera on it and its statue gone, written as shown as it begins and not played again when the field is opened
  again; with motion reduced, a fade; no page error.
- Shots in `docs/samples/hero-row/`, each at 393, 360 and 412: `few-before` / `few-after`, `most-before` / `most-after`, `all-before` /
  `all-after` (the opening view); `crowd` (pinched in on the nearest statues, their words showing), `card` (a statue's card), `secret` (a
  secret's card), `crack` (a statue cracking, the camera leaning in), `step` (the hero stepping down) and `joined` (the hero in its place).
  The reveal at 393 (`reveal-393.mp4`, 8 s) is on `claude/hero-row-clips`.
