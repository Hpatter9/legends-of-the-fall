# COMBAT-KING: the fight's corners, and the king on the field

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
| Auto ultimates (`.fhAutoUlt`) | top row, centred | **top left**, alone in the row |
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
