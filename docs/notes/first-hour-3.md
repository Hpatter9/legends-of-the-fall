# FIRST-HOUR-3: the camp tour under the Castle's gates

FIRST-HOUR-2's camp tour (`firstStepsRules.ts`, the `camp` steps) pointed at the Recruit, Heroes and Castle tabs as soon as the guided run
ended. Under CASTLE-GATES (`docs/notes/castle-gates.md`) those tabs stay locked until their building stands, so the tour now follows the
gates: first the Castle's free Summoning Sanctum, then Recruit and the first summon, and each later tab as its building goes up. No step
points at a locked tab.

## The tour, in order

Each step is loose: it shows the first time it is due, one at a time, on a clear screen (`currentStep`). A step that teaches a feature names
it (`needs`) and waits while that feature is shut (`CoachScreen.shut`, from `shutFeatures`, which reads `featureOpen`).

| Step | When | Points at | Words |
|---|---|---|---|
| `campContinue` | a run waits | Continue | (as before) |
| `campCastle` | the camp's call says "Raise the Summoning Sanctum" (`CoachScreen.gateCall`, from `campGate`) | the call (`gateCall`), a tap gliding the Castle's map to the Sanctum's spot | **Raise the Sanctum**: "The Castle is open, and its first building is free: the Summoning Sanctum, where stones call new heroes. Tap here to raise it." |
| `campTrophy` | achievements to claim | the trophy | (as before; they pay the stones the first summon spends) |
| `campRecruit` | stones held, the Sanctum standing | the Recruit tab | **Your first summon**: "The Sanctum stands. Tap Recruit and spend a stone: each gives a shard of a hero, and enough shards bring a new one." |
| `campHeroes` | the Hall of Heroes standing | the Heroes tab | **Your heroes**: "The Hall of Heroes stands. Heroes keep their levels after a run: in the Heroes tab, tap one for its skills and rank." |
| `campSpells` (new) | the Mage Tower standing | the Spells tab | **Your king's spells**: "The Mage Tower stands. In the Spells tab, learn your king's spells and set them in the slots; cast them from the spell button in battle." |
| `campBattle`, `campDaily` | the Battle tab | the war table, the Daily | (as before) |

The old `campCastle` (the Castle tab, "raise your first building") is now the Sanctum's step, on the camp's call; nothing points at the
Castle tab. The Relics and the Eidolons have no tab: their building's own card says what each opens the first time it stands
(`home.gateBuilt`, CASTLE-GATES'). The spell's own mark in a fight (`spell`, FIRST-HOUR-2 C) waits for the first fight with the spells
open, so under the gates it comes after the Mage Tower, not in the guided run's first fight.

A test (`first-steps`) walks the tour through the gates and checks that every step pointing at Recruit, Heroes or Spells needs that tab's
feature, and that none points at the Castle tab.

## The 412x915 build-list tap

CASTLE-GATES noted that at 412x915 an emulated touch on a row of a plot's build list did not open its card. Reproduced and narrowed
(`/tmp` probe, not kept): at 412x915 a touch at the row's middle (here y = 663 on the Mage Tower's row) gives pointerdown, touchstart,
pointerup and touchend on the row's own line, but no click, every time and whatever the touch's radius; a touch 12 px lower or 25 px higher
on the same row clicks and opens the card. At 393x852 the middle clicks. `document.elementsFromPoint` puts the row on top there, nothing
moves, no animation runs and the viewport is not scaled, so the page gives no reason to drop the click: it looks like the emulator's
gesture detection over the map's canvas (`touch-action: none`) under the drawer. It should still be tried on a real phone at that size;
the play tool taps a row near its top.

## The play-through

`tools/new-player/play.mjs` now follows the camp's "Raise the …" call to the Castle, taps the building's spot (or an open plot's "+" and
the row) and Build, as a player would. The walk, its numbered shots and its diary: `docs/samples/first-hour-3/` and below.
