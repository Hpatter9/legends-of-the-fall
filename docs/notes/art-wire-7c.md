# ART-WIRE-7c: the Castle map's plates and the Achievements' medals

Two follow-ups to ART-WIRE-7 (`art-wire-7b.md`), on 0.746.0.

## "Chapepel": a plate cut at the screen's edge

- **What was wrong.** Nothing is drawn twice. The save has one Chapel, on one plot (N1), and the map draws one plate for it. In the zoomed
  shots the Chapel stood at the screen's edge: `castleNear-393` cut its plate to "Chape" at the right, and `castleEast-393` to "apel 1/3"
  at the left. Read together, the two made "Chapepel".
- **The fix.** Every building's plate, and the Hall of Heroes' and the Summoning Sanctum's, is held whole inside the view: 3 px clear of
  each edge, for as long as any of it would show. It slides off only once all of it would be past the edge (`plateX` in
  `keepBuildRules.ts`, drawn by `keepMapView.ts` `marks`). Close to an edge the plate stands a little to the side of its building, but
  it always reads in full.
- **The test.** `test/loose-ends.test.ts`, "a building's plate is held whole inside the view".

## The medals

- **Size and look.** Each row of the Achievements page wears its theme's painted medal (ART-WIRE-7's eight) at 46 px, so its emblem
  reads. The medal is set as `--medal` (`.achMedal.themed`, `ornateMenus.css`).
- **Earned.** An earned medal, whether claimed or still waiting to be claimed, is in full colour with a warm glow. A soft gleam sweeps
  across it every few seconds: a band of light masked to the medal's own shape. The gleam is off with motion reduced.
- **Not yet earned.** The medal is dim and muted (mostly grey, darker), but its emblem still reads.

## Checks

- `npm run typecheck` and `npm run web`.
- `npm test -- loose-ends art-wire-7 achievement keep-map`.
- Shots by `OUT=docs/samples/art-wire-7c node tools/art-wire-7/shots.mjs --only=...`, at 393x852, 360x780 and 412x915, in
  `docs/samples/art-wire-7c/`:
  - the Achievements page with seven earned, four of them claimed (`achievementsEarned-<w>`), and as the save has them, none earned
    (`achievements-<w>`);
  - the Castle map as it opens (`castle-<w>`), as far out as it goes (`castleFar-<w>`), and in close on its west (`castleNear-<w>`) and
    east (`castleEast-<w>`) sides, where the plates meet the edges.
