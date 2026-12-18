# RAVENS 2c: the map fills the stage through the flight

A polish on the Rookery's flight (`docs/notes/ravens-2.md`). Through the seal and the flight, the lower half of the screen was an empty
hall floor: the map stood at its place over the reports, and the reports were not in yet. Now:

- **Through the seal and the flight** the map fills the stage's height, with Skip under it. The whole parchment is as large as the stage
  lets it be with every edge in view (`bigScale`). On the three upright phones it meets the stage's sides, and the table shows above and
  below it.
- **As the first reply lands** it eases to its place over the reports, in 0.85 s on one smooth curve. The map box's height and the
  map's scale move together (`shrink`, once), and the reports come in under it.
- **With motion reduced** it is at its place from the start: the replies are in at once, so there is nothing to ease.

## How

- The map's pieces (the painting, the lands' names, the keep, the seal, the ravens) stand in one layer (`.rkLayer`), laid at the map's
  size over the reports exactly as before. Through the flight that layer is scaled up about the keep, so every raven's and land's place
  is the same sum as before (`mapFit`), only drawn larger.
- The shrink is the box's height and the layer's transform, eased by the stylesheet's transitions (`src/summonFlip.css`).
- A land near the parchment's side has its name laid inward from its spot (`.rkLand.west`, `.east`), so no name is cut at the frame.

## Smoothness

`node tools/summon-smooth/measure.mjs --runs 2` (4x throttle, 393), a ten-raven draw watched whole, against RAVENS 2b:

| | 2b | 2c |
|---|---|---|
| The flight: 95th percentile | 17 to 33 ms | 17 ms |
| The flight: frames over 33 ms | 10 to 11 | 3 to 5 |
| The flight: worst (its first frame) | 267 to 367 ms | 217 to 233 ms |
| The arrivals: 95th percentile; frames over 33 ms | 17 ms; 6 to 11 | 17 ms; 3 to 4 |
| A single: 95th percentile | 17 ms | 17 ms |

The scaled layer is a layer of its own for the compositor, so the ravens' moves no longer paint the hall under them, and the ease
itself costs nothing that shows.

## Checks

- `test/rookery.test.ts`:
  - at each phone the parchment is wholly in view and as large as fits, and larger than its place;
  - reduced motion keeps it at its place;
  - it is never smaller than its place;
  - the view eases it once, as the first reply lands.
- `test/summon-flip.test.ts`: the reduced-motion rule now also stops the ease.
- `OUT=docs/samples/ravens-2c node tools/ravens/rookery.mjs` takes these shots at 393x852, 360x780 and 412x915 into `docs/samples/ravens-2c/`:
  - the seal and the ravens out, with the map filling the stage;
  - the ease caught midway (`easing-<w>`);
  - the reports, the token raven, the arrival and the draw ended.

  It fails if the map did not fill the stage before the replies, or if it overlaps Skip.
