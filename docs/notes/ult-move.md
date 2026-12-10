# ULT-MOVE: the Auto ultimates switch at the bottom left, above the tactic button

The owner: "The auto ultimate button should be on the bottom left above tactics".

## Which control is "tactics"

The bottom-left column of the fight held the War Horn and, right above it, the **tactic button** (`#tacticBtn` in `#tacticDock`,
`tacticsView.ts`). It is the party's tactic: a tap cycles it mid-fight, and its label is the tactic's short word ("ADVANCE" by default;
`docs/notes/tactics.md`, `combat-king.md`). There is no other Tactics control in a fight; the deploy screen's Formation button sets the
formation, not the tactic. So "above tactics" is above that button.

## What changed

The Auto ultimates switch (`.fhAutoUlt`, `FightHud.autosEl`) used to stand alone at the left of the top row (`#hudSpells`). Now it is in a
box of its own, `#ultDock` (made in `Game.wire`), at the top of the bottom-left column:

    ULT        <- the Auto ultimates switch
    ADVANCE    <- the tactic button
    War Horn   <- on the hero rows' edge

- **Where:** `placeTopHud` (`main.ts`), which already stands Advance over the horn, sets `--ult-bottom` and `--ult-left`. The switch is
  centred over Advance, the same 48 px orb (the Auto buttons' and the tactic button's one rule in `paintedButtons.css`), with the same
  8 px gap as between Advance and the horn (`COLUMN_GAP`). If the tactic button does not show, the switch takes its place; if the horn
  does not show either (no Eidolon bound), the column starts on the panel's edge, as Advance already did. The page lays it out again when
  the tactic button or the dock changes size (`watchTopHud`).
- **When:** only in a fight, as Advance (`body[data-phase='fight']:not([data-stand])`, `combatKing.css`). It never showed on the deploy
  screen and still does not. The Last Stand's own switch, in its orb row, is unchanged.
- **Behaviour:** unchanged. The same element moves, so its tap, its lit and unlit pictures (`auto-ult.webp`, `auto-ult-lit.webp`), its
  "ULT" label and its hiding until a hero has an ultimate (FIRST-HOUR 2) all stay as they were.
- **The lists that knew it by the top row** now name `#ultDock` too: the parts a toast keeps clear of (`FIGHT_HUD`, `hudClear.ts`), the
  covers the camera keeps the fight clear of (`CAM_COVERS`), the HUD that steps aside for a taunt's cut-in (`tauntCut.ts`) and the parts
  dimmed while a hero is lifted (`HUD_DIMMED` and `heroLift.css`).
- **The coach card:** the Ultimates tutorial said "let Auto, top left, fire them for you". It now says "let Auto, bottom left above the
  tactic, fire them for you" (`tutorialRules.ts`). No coach mark pointed at the switch by its selector.

The top row (`#hudSpells`) is now empty in a fight. It keeps its height, so the boss's bar and the synergies stay where they were.

## Checks run

- `npx tsc --noEmit`: clean.
- `npm run web`: builds.
- `npm test -- combat-king thumb-hud ult-bar ui-standard safe-rect hero-lift tactic tutorial hud`: 106 of 106 pass. Plus the other tests
  that name the switch, the tutorial or the lists (`king-first-6 decree-explain pause-tips kept-relics-5 owner-list-b first-hour
  army-weakness tutorial-refresh`): 70 of 70 pass.
- `node tools/ult-move/shots.mjs` (new), at 393x852, 360x780 and 412x915:
  - the switch does not show while placing;
  - it shows unlit in the fight, right above Advance and centred on it;
  - it is the same size as Advance, with the same gap as between Advance and the horn;
  - it lies over nothing else (the spell button, the horn, the top bar, the hero rows, the panel, the boss's and combo bars);
  - a tap lights it and turns Auto ultimates on, without moving it;
  - no spell node of the opened fan lies over it;
  - there is no sideways scroll and no page error.

  All pass. On a build of main, the same tool fails on the place and the gap (the switch at the top left), as it should.
- `node tools/combat-king/hud.mjs`: its check of the switch now looks for it above Advance (it looked for the top left). Its fight checks
  pass at the three sizes. Its fan step stops on a tutorial card over the page, the same as it does on main.

The boxes, in CSS px (left, top, right, bottom):

| | ULT | Advance | War Horn |
| --- | --- | --- | --- |
| 393x852 | 12, 421, 60, 469 | 12, 477, 60, 525 | 8, 533, 64, 589 |
| 360x780 | 12, 349, 60, 397 | 12, 405, 60, 453 | 8, 461, 64, 517 |
| 412x915 | 12, 484, 60, 532 | 12, 540, 60, 588 | 8, 596, 64, 652 |

## Shots

`docs/samples/ult-move/after-<deploy|off|on|fan>-<393|360|412>.webp`: the deploy screen, the fight with the switch off, the switch on,
and the spell fan open.
