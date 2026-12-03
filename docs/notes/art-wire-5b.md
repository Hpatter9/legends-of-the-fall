# ART-WIRE-5 (December): the owner's newly landed art, wired in

Four sets of the owner's paintings, all landed on 3 December: the first two now in the game, the last two held back (below). The branch is `claude/art-wire-5b`, and this note
`art-wire-5b.md`: an earlier art round of the same name (0.428, the Orc repaints) has `claude/art-wire-5` and `art-wire-5.md`, both left
as they were.

## The war table's toppled pieces (PR #787)

Nine paintings, one per army, of its miniature knocked over and cracked on its gold base (`art-source/war-table-ranks/<army>-fallen.png`,
640 x 640). `tools/war-table/pack.py` trims each and finds its foot and base width from its own plinth (as it does the upright pieces, not
the (320, 500) the prompts asked for, so each lies at the size its upright piece stood), as `fallen-<army>.webp`, 36 to 45 KB each,
cached for offline play with the rest of `ui/war-table/`. A defeated army's piece is now the painting, with the dagger planted by it.

The topple (WAR-TABLE-RANKS) keeps its crack-and-fall and ends on the painting: the flame gutters out, the piece goes ashen and cracks and
leans as it falls, and as the dust rises (1.3 to 2.1 s) it crossfades into the painting (`drawFallen`'s `paint`); at once with motion
reduced. `node tools/war-table/ranks.mjs --fallen` (new: every army defeated) shows the nine close and the whole table at the three
phones; the moment's frames are from `ranks.mjs` as before.

## The kings' fuller sheets (PR #782)

Sixty of the eighty sheets in `art-source/king-field/` were painted again, six a ruler: the idles facing north-east and south-east at 16
frames, the cast and the revive at 12, the kneel and the rise at 10, in 224 px cells. `tools/combat-king/cut-art.py` cuts and lines them
up as before (it reads each strip's frames from its width).

- **The west idles are mirrored, not carried.** With a fuller east idle the game draws the west view from it, mirrored (`sheetFrame`, the
  LIVELY rule), so the old 8-frame north-west and south-west idles were never drawn. `cut-art.py` no longer cuts a west idle whose twin
  is fuller (and takes an old cut of it away), and the field treats a view with no sheet as its twin's mirror at once, before the twin has
  loaded (`frames(sheet) === 0`). The sheets come to **7.68 MB as WebP, against 6.2 MB before** (the fuller strips; 9.34 MB if the
  unused west idles had been kept). Sixty files, all in the service worker's list.
- **The idle breathes.** One breath was 2.3 s whatever the frames, so sixteen frames changed every 144 ms, twice as fast as before. A
  fuller idle now takes one breath of 3.4 s (`IDLE_FULL_MS`, `idleMs`): about 210 ms a frame, every frame shown, none shorter than 120 ms
  (the test holds it), still lingering at the top and foot of the breath.
- **The cast's release is the painted thrust.** In every ruler's twelve-frame cast the hand thrusts out with the light leaving it at frame
  5 (measured as where the painted reach first jumps; the starlit empress's grows a little further at 6), and `frameAt` shows frame 5
  from the cast's release (`RELEASE_AT`), the moment KING-CASTS sends the spell. So the spell now leaves as the painted hand thrusts.
- **The spell leaves the painted hand.** KING-CASTS drew the hand's light at one place by the king's side for every ruler, ahead of most
  painted hands by 15 to 20 px. `cut-art.py` now measures each ruler's hand at the release (the tip of the painted reach in the release
  frame, above the waist) into `src/kingHandData.ts` (`CAST_HAND`), and the field puts the light there at the release, the ruler's
  gesture leading up to it through the wind-up (`drawGlow`).
- **The discs** are unchanged and the kings stand on them as before (the sheets are lined up at the feet as before):
  `node tools/combat-king/king.mjs` passes every check at the three phones for three rulers (hover, facing both ways, cast, revive, rise,
  kneel). `node tools/king-casts/shots.mjs` passes at the three phones.

A montage film of all ten rulers on their discs, idling, casting twice, raising a fallen hero, the party's rise, kneeling and idling again
(`node tools/combat-king/montage.mjs <out.mp4>`, new: each frame picked by the game's own `sheetFrame` and `discFrame`, laid out by
`montage.py` beside it; 1280 x 640, 15 s), is on `claude/king-fuller-clips` only.

## The Strigoi's rear cels and Orrun's rear alternate (PRs #783, #784): held back

Wired at first, then taken back out: both came back off-model against the cels they sit with (the owner's and the director's call), so
neither is in the game, and the rear views are audited instead (REAR-AUDIT, `docs/notes/attack-animation-review.md`,
`docs/notes/rear-views-art-prompts.md`). `pack-vampire-wings.py` holds the Strigoi's sheet back (`HELD`) though every cel is there.

## Frame cost

`node tools/combat-king/cost.mjs --cpu 1` (393x852; this container draws WebGL in software, so only the comparison means anything; at 4x
CPU every run sits at about 4 frames a second), main's build (937362322) against this one, twice each, the mean frame (ms):

| | deploy | fight | march |
| --- | --- | --- | --- |
| Main, first run / second | 108.8 / 112.7 | 120.1 / 123.8 | 34.8 / 41.8 |
| This branch, first run / second | 125.2 / 109.1 | 150.1 / 126.5 | 41.1 / 37.4 |

The second pair matches within a few ms; the first run of this branch was slow throughout, with the king switched off too (125 ms at
the deploy), so it was the machine. The fuller sheets cost no more to draw: the same one sprite a frame, a frame taken from a longer
strip.

## Checks

`npm run typecheck`; `npm run web`; `npm test -- war-table combat-king king-disc king-casts store-credits`. Shots in
`docs/samples/art-wire-5/`: the nine fallen pieces and the table (`fallen-*`), the rank-up moments (`ranks/`), the kings (`king/`, three
rulers at the three phones), the casts (`casts/`). `docs/art-needed.md` has the first two in Done and the last two as held back; `CREDITS.md` credits the first two.
