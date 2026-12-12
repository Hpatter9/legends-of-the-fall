# Hiding the Calamity

The owner: "They aren't what I want them to be... for now they're pretty bad." The mode is hidden until it is reworked as part
of Assault mode (phase 5). Nothing is deleted: the code, the saves and the mode's own sim tests all stay.

## The switch
`src/sim/hiddenModes.ts` (pure): `modesHidden()` (default `true`), `modeShown('calamity')`, `questShown(q)`,
`achievementShown(id, earned)`. To bring the mode back, change the default of `hidden` to `false`. A test file that tests the mode's own
rules calls `setModesHidden(false)` (each test file runs in its own process).

## What is hidden
- **Camp overlook:** the Calamity citadel's plate is not built and its slot is removed
  (`home.ts`, `drawBattle`). The painted scene stays; nothing on it can be tapped. The camp's aria-label no longer mentions it.
- **Entry points:** `Home.enterCalamity`, `Main.openMode`, the "Take me there" button for a mode goal (goes to the
  Armies instead) and the end card's "To the Calamity" button all do nothing / fall back while hidden.
- **Quests:** `canOffer` refuses a quest that needs the mode (its `needs`, an objective on it, or a Calamity goal),
  and `refreshOffers` takes down such an offer already on a board. 77 of the 383 quests (now 60: the 17 quests of six hero chains were re-pointed, see below) (the `rift` giver, the Clock, Archivist, Herald,
  Falconer, Gaoler and others). A quest already taken stays in the log and can be dropped; its destination falls back to the Armies.
- **Tips:** the `calamity` tip waits; the crowns tip no longer promises the mode.
- **Scenes:** the Calamity's reveal (`calOpen`) and its story scenes are not due; no cinematic queues when stars would open it.
- **Trophy wall:** a locked herald's text no longer tells the player to go to the Spire or Calamity.
- **Developer menu:** it only grants crowns, shards and stones; it had no mode entries, so nothing changed.

## Saves
Nothing is deleted or rewritten. A run in `legends.tower` or `legends.calamity` stays in its slot, untouched, and is
simply not offered. `Meta.opened`, `calamity` and the rest are untouched. (The existing `migrateOldClimb` at startup is as before.)

## Heroes stay earnable (the director's must-fix)
While the mode is hidden, the hero chains that ran through it are re-pointed (`src/sim/questRetune/hiddenModes.ts`, applied by
`questData.ts` only while `modesHidden()`; `setModesHidden` rebuilds `QUESTS` in place, so the original goals come back with the mode).
Every part of each chain was re-pointed, not only the last, since each part's needs or goal ran through the mode. Story, giver, ids, pay and
the final quest battle are unchanged; the words of a part that named a mode are rewritten.

| Hero (final quest) | Was | Now |
| --- | --- | --- |
| Time Witch (`taleClockHour`) | 2 Calamity guardians (map 4+), the battle | 4 Hard or harder army bosses, the battle; needs 5 armies |
| Dragoon (`taleEyrieNest`) | clear a Calamity twice, 40 ogre foes, the battle | clear an army on Elite or harder twice, 40 ogre foes, the battle; needs 6 armies and an Elite clear |
| Astrax (`mythic-astrax-trial`) | 6 guardians (map 4+), 2 Calamities without a heart, the trial | 8 Legendary or harder army bosses, 2 Legendary or harder clears without a heart, all without a Mythic, the trial; needs 7 armies, a Legendary clear, level 75 |
| Nyxara (`mythic-nyxara-trial`) | 8 guardians (map 5+), 6 Legendary bosses without ultimates, the trial | 4 Mythic-tier army bosses without a Mythic, the unchanged 6 Legendary bosses without ultimates, the trial; needs 9 armies, a Mythic-tier clear, 75% of the bestiary, level 80 |

No new goal kind was added, so the Nemesis War is not used. Anything that follows these quests appears again. `isMythicQuest` now
compares by id, since a patched quest is a new object.

## Rewards now unreachable
- Everything the Calamity paid: its crowns per map, Calamity trophies (the trophy wall's heralds stay
  locked) and the `rift` giver's spoils.
- The pay of the 60 quests still hidden (crowns, stones, chests, ores, tomes, books, keepsakes). No hero is among them: all the
  hero-giving chains above are re-pointed. (Quests that follow a still-hidden quest in a chain never appear.)

No player is stuck: every hidden quest and achievement is removed from the board and list rather than left asking for something
unreachable.

## Tests
- New: `test/hide-modes.test.ts` (flag on; no hidden-mode quest offered even on a save with the mode open; no shown quest has a mode goal;
  the Calamity reveal not due; the camp, `enterCalamity`, `openMode` and the quest
  goto all guard on `modeShown`).
- Changed (each now calls `setModesHidden(false)` at the top, because it tests the mode's own rules, which stay, and asserted that the
  mode's quests, scenes and tales are offered or due): `cinematics`, `lost-techniques`, `mythic-heroes`, `quests-content`, `scene-fixes`,
  `secret-heroes`. No assertion was loosened.
- New in this pass: every hero, tale hero and Mythic has a reachable earning path while hidden (each chain's parts offered, none with a mode
  goal, every quest battle exists); the original goals return with `setModesHidden(false)`; the Mythic chains stay at Legendary tier or above.
- The mode's own sim tests run unchanged.

Screenshots of the camp (a save with the mode open, its plate gone) are in `docs/samples/hide-modes/`
(`tools/camp/hide-modes-shots.mjs`).
