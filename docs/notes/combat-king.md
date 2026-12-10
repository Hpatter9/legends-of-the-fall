# COMBAT-KING: the fight's corners, and the king on the field

> **COMBAT-KING-ART, KING-DISC**: the owner's painted sheets are wired in and the dais became each ruler's magic disc. See
> [combat-king-art.md](combat-king-art.md).

Branch `claude/combat-king`, from main 0.661.0. The version and `src/updates.ts` are unchanged.

## 1. The fight's corners (the HUD; released on its own)

The owner's asks: the spell button, used most and by right-handed players most, to the bottom right; the War Horn to the bottom left with
Advance directly above it; the mana bar at the top gone; the Auto button for ultimates to the top left. Looks and input only.

| Part | Was | Now |
| --- | --- | --- |
| Spell button (`#spellFan`, THUMB-HUD) | bottom left, on the hero rows' panel edge | **bottom right**, on the same edge (`src/combatKing.css`); its fan bursts **up and to the left** (`fanLayout`'s `right` side, chosen from where the button stands); its hint line opens to its left. Tap, tap a node then a tile, and press-and-drag-out all work as before |
| War Horn (`.ehFight`) | bottom right | **bottom left**, on the panel's edge |
| Advance (the tactic button, `#tacticDock`) | top right, hanging under the spell row | **bottom left, directly above the Horn**, centred over it, 8 px between (`placeTopHud` sets `--dock-bottom`/`--dock-left` from the panel's top; with no Eidolon bound the horn does not show and Advance takes its place on the panel's edge). Its word after a tap opens to its right |
| Mana bar (`#mana`) | top row | **gone**. The mana shows on the spell button (its blue ring and number) and on every node (its cost, and bronze and grey when it cannot be paid). Nothing else read the element: `refreshSpells` wrote it and `bindDecree` hung the Decree on it (the Last Stand has its own, `.stMana`, untouched) |
| The Decree | cast by tapping the mana box once its meter was full | **the fan's last node**: a crown that fills as the meter does (a wedge over it, as a spell's cooldown), glows and swells when full, casts on a tap, and is gone once spent; the spell button wears a small crown while it is ready. None in a duel. Its name is the ruler's school's before the fight arms it (`SpellFanHost.decree`, `castDecree`) |
| Auto ultimates (`.fhAutoUlt`) | top row, centred | **top left**, alone in the row (since ULT-MOVE, the bottom left above Advance: `docs/notes/ult-move.md`) |
| Skill banners (`.fhCutStack`) | from x 76 (beside the spell button) | from x 70 (beside the horn) |
| The boss's bar | stopped short of the plaque at the top right | the top's width again |

Checked against what shares the screen: the hero rows (nothing over them: the nodes stay over the board), the bench and the merge drag
(neither the button nor the horn shows while placing; THUMB-HUD's lifted hero and snap are untouched), the coach marks (the guided first
run's spell step points at `#spellBtn` wherever it stands), the camera's room (Advance is a corner cover there as it was: it now trims the
room's foot, not its top) and a toast's lane (Advance is no longer one of the top parts).

`node tools/combat-king/hud.mjs` (after `npm run web`; `TAG=before ROOT=<main's build>` for main) at 393x852, 360x780 and 412x915: each
corner where it should be, each part over nothing else, no mana bar, nothing of the fight's corners while placing, the fan's nodes on
the screen and over the board, bursting up and to the left, none over the horn, Advance or the rows, the Decree's crown the last node, a
node and a tap on a foe casting; no sideways scroll, no page errors. Photographs `docs/samples/combat-king/{before,after}-*.png` and the sheet `hud-sheet.png`.
`test/thumb-hud.test.ts` covers five nodes (four spells and the Decree) on both sides, and the right-hand fan clear of the horn's column.
`tools/thumb-hud/shots.mjs` checks the button on the right now.

## 2. The king on the field (`src/kingRigRules.ts`, `src/render/kingField.ts`)

KING-FIRST 8 put the king on a dais behind the heroes' rows, at ease, and casting as a spell goes off. COMBAT-KING makes it a rig. Looks
only: nothing here changes a fight, and the sim's own clock is only read.

- **The ground (ask 5).** The dais is laid in the battlefield's own ground: its top the land's plain ground from that land's floor sheet,
  graded to the land's colour as the board's own tiles are (`kingGround`: `FLOORS[area]`, the `ground` slot and tint; `gradedGround`), its
  two near faces that colour shaded; the red carpet and gold rim are gone. Until the land's sheet has loaded it is the land's colour, flat.
  (The painted dais asked for in `king-first-8-art-prompts.md` is no longer wanted; its row in `docs/art-needed.md` says so.)
- **Facing (ask 6).** The king faces the middle of the foes standing, on the screen, in one of the four diagonal facings (`kingFacing`,
  `facingTo`), held within `MARGIN` px so a foe passing its middle does not turn it to and fro; a cast turns it to its target. The board's
  turn (a section of an army's road) is the board's own frame, so "towards the foes" is true however it is turned.
- **Idle (ask 6).** A breath (the height rising and falling a little over about three seconds). The painted idles (one per facing, eight
  frames, a breath and the cloak or banner stirring) take its place when they land.
- **Cast (ask 7).** On a spell (by hand from the fan) or the Decree, the king raises and releases towards the spell's tile over `CAST_MS`
  (900 ms): light gathers in the raised hand in the king's colour (the ruler's own colour, `RULERS[].colour`), and at `RELEASE_AT` a streak
  of it runs from the hand to the target as the spell's own effect plays there; a spell over the whole field (and the Decree) goes out the
  way the king faces.
- **Defeat (ask 8).** A lost wave keeps the king on the field (`kingShown` now holds through `lost`; `test/king-first-8.test.ts` changed to
  match the owner's ask) on its knees, held; the camera comes down to frame it in the room the loss card leaves above the bench
  (`Game.kneelShot`).
- **The revive (ask 9).** A fallen hero a life will raise (TEN-LIVES: it rises `REVIVE_MS` after it fell, the one longest down first, as
  many as there are lives) has the king raise an open hand `REVIVE_LEAD` (1.4 s) before it rises: a thread of light in the king's colour
  runs out from the hand along a low arc and reaches the hero as the sim raises it (`reviveBeats`: the thread's run is the time left on
  the sim's own clock, never a timer of its own), a short pillar of that light on its tile as it stands, and the lives at the top fade a
  heart at that same tick (the sim's `life` event). The hand stays up `REVIVE_HOLD` after. When the whole party falls and rises at once
  (`partyFell`), both arms go up for `RISE_MS` and a thread runs to every hero rising. The poses' order: kneel, the party's rise, a revive,
  a cast, at ease (`kingPose`).
- **The sheets drop in by file name.** `src/art/king-field/<ruler>-<sheet>.webp` (or .png; or `art-source/king-field/` until copied in):
  `idle-ne`, `idle-nw`, `idle-se`, `idle-sw`, `cast`, `kneel`, `revive`, `rise`, each a strip of 224 px frames (`KING_SHEETS`,
  `SHEET_FRAMES`, `SHEET_MS`). `build.mjs` serves what it finds as `ui/king-field/` (cached offline) and tells the page (`__KING_ART__`);
  the king plays a painted sheet where there is one and the stand-in where not, sheet by sheet. **Stand-ins today:** the ruler's one-way
  sheet (painted facing east), mirrored to face west; its idle frames breathing; its cast row (the raise, the release); the cast row's
  raised hand for a revive and a rise; its hurt row's crouch for the kneel. Reduced motion holds one frame of each and draws no streak.
- **The prompts:** `docs/notes/combat-king-art-prompts.md` (written by `tools/combat-king/prompts.py`: one fenced prompt per sheet, eight
  for each of the ten rulers, the canvas, transparency, feet point and style the rig needs), and its row in `docs/art-needed.md`.

Checked: `npm test -- combat-king king-first-8` (facing towards the foes and held at the middle; the revive's beats on the sim's clock,
reaching the hero as it rises, only as many as lives, the longest down first; the poses' order; the king kept through a loss; every sheet
named, idles looping and moments holding; the stand-in mirrored, breathing, crouched, still for reduced motion; every land's ground).
`node tools/combat-king/king.mjs` at the three sizes, the camera brought to the king: the dais in two lands' own ground; the king facing
the foes as they are moved from one side of the board to the other (read from the foes' own place on the screen); a cast; a hero knocked
down with lives left, a beat before it rises (hand up, thread running out) and then risen by the sim; the whole party down (both arms, a
thread to each); the party lost (kneeling under the card). Photographs `docs/samples/combat-king/king-*.png` and `king-sheet.png`.
