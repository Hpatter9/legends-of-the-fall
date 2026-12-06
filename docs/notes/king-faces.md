# KING-FACES: the king pick shows each king's face

The owner: "I want to change the king choice in the beginning. It should show the king's face, not the painted castle art."

## What changed

A new save's first screen is the king pick (`src/kingPick.ts`, KING-FIRST 4). Its three choices, the Iron Stag, the Ash Empress and the
Sun Viper, each showed their court's painted castle terrace (`terraceArtUrl`) in the gilded arched frame. Each now shows the king's own
face there.

- **Where the faces come from.** They are cut from the rulers' own paintings, the full figures of the painted films
  (`src/art/cine/ruler-<id>.webp`, 1024x1536). The cut is made at the faces KING-FIRST 8 found by eye for the camp's king badge
  (`tools/king-first/ruler_heads.py`).
  - **The window** is the shape of the frame's picture: 260 painting pixels across, where the badge's head took 190, so the whole crown
    and the top of the shoulders show.
  - **The face** sits near the middle, under the arch's round top.
  - **The file** is kept at 300x320 (20 to 23 KB each), sharp at three device pixels: `src/art/rulers/<id>-bust.webp`, written by
    `tools/king-faces/cut.py`.
  - **Offline.** They are bundled into game.js, so they play offline.
- **None was missing.** All three starting kings had a painting good enough. The top bar's 160 px heads were too small to show sharp
  in the frame, so the busts are cut again from the paintings, not from the heads.
- **What is kept.** The frame, its size (76 px, 60 on screens under 800 px tall) and its place, the name, title, line, Decree and spells,
  and the tap, the lit choice and "Rule as the ..." are all as they were. Only the picture changed (`KING_BUSTS`; a king without one would
  show its court's painting as before).
- **The castle paintings elsewhere.** They are not shown on the pick any more, and are kept wherever else the game uses them
  (`crownTerrace.ts`).

## Checks

`node tools/king-faces/shots.mjs --tag before|after`:

- **Shots.** `docs/samples/king-faces/`, at 393x852, 360x780 and 412x915, DPR 3: the pick as it opens (`<tag>-pick-<w>`) and each king
  tapped (`<tag>-<king>-<w>`).
- **After, every check passes:** three kings, every picture loaded; each tap lights its choice and readies "Rule as the ..."; the button
  chooses that king; no page errors.
- **Fit.** The pick fits on one screen at 393 and 412. At 360x780 it runs just past the screen, its last note under the button, exactly
  as on main (the layout is unchanged); the tool reports it there rather than failing it.

Typecheck passes. The full `npm test` gave 3893 pass, 0 fail. `npm run web` passes.

## Files

- `src/kingPick.ts`: `KING_BUSTS` and the frame's picture.
- `src/art/rulers/{iron_stag,ash_empress,sun_viper}-bust.webp`.
- `tools/king-faces/cut.py`.
- `tools/king-faces/shots.mjs`.
