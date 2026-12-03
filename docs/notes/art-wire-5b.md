# ART-WIRE-5 (December): the owner's newly landed art, wired in

Four sets of the owner's paintings, all landed on 3 December, and all now in the game. The branch is `claude/art-wire-5b`, and this note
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

## The Strigoi's rear cels and Orrun's rear alternate (PRs #783, #784)

ART-WIRE-FINAL held both back (`docs/notes/attack-animation-review.md`, "Final alternates and rear wings"). The Strigoi's seven cels
drawn facing away (idle 1 to 4, walk 1 to 3, in `art-source/vampire-rear-wings/nightstalker-away/`) were the last his rear sheet waited
for: `tools/attack-redraw/pack-vampire-wings.py` lays it whole, so his rear idle, walk, attack and alternate are all the cape-wing build.
Orrun's rear alternate drawn again (`orrun-rear-alternate.png`, a two-cel strip, 1536 x 512) has its own entry in `sources.json`
(`["mythic_orrun_back"]`) and is packed by `pack-hero-inbetweens.py` as `mythic_orrun_back_attack2.png`, so the row no longer keeps the
shared lean. `register-inbetweens.py` and the idle boxes (`tools/summon-smooth/idle-boxes.py`) remade. Frame strips:
`docs/samples/art-wire-5/vampires-rear.png`, `orrun-alternate.png`.

## Frame cost

COST

## Checks

`npm run typecheck`; `npm run web`; `npm test -- war-table combat-king king-disc king-casts store-credits`. Shots in
`docs/samples/art-wire-5/`: the nine fallen pieces and the table (`fallen-*`), the rank-up moments (`ranks/`), the kings (`king/`, three
rulers at the three phones), the casts (`casts/`), the rear strips. `docs/art-needed.md` has the four in Done; `CREDITS.md` credits them.
