# FOES-TIRE: the foes' healing fades in a long fight

The owner's yes to the first of `fix-late-game-proposals.md`. A late party's healer foes (the Wildwood, the Yokai, the Golems) could mend as
fast as the heroes struck, and a fight stood still for up to ten minutes.

- **The rule.** A foe heals whole for a fight's first 60 seconds, then less and less, and not at all from 150 seconds. The heroes' healing is never
  touched. A foe that rises again, and a boss's one mending as it changes form, are not healing and stay whole. A duel is sixty seconds at most, so it
  never meets the rule.
- **What the player sees.** Once, the first time a foe heals after the fading began: "The foes tire: their healing fades." In a fight whose foes never
  heal nothing is said. And a run whose last fight ran out of time says so on its last card: "Time ran out. The Orc Warband holds at wave 3 of 15."
- **The code.** `src/sim/foesTire.ts` behind `FOES_TIRE`; `mendUnit` reads `Unit.tired`; `lostToTime` in `lives.ts`. `test/foes-tire.test.ts`;
  `node tools/foes-tire/shots.mjs --root <build>` walks both lines in the built page at the three phones.

## Measured on every army and tier each save can fight

8 runs of each, the same runs with the rule and without (`node tools/fix-late-game/timeouts.mjs --who day120 --ways base,fade --runs 8 --by-cell`):

| Save | Runs cleared, before and after | Longest fight, before and after |
| --- | --- | --- |
| New | 8 and 8 of 8 | 50 s, the same |
| A month | 104 and 104 of 104 | 54 s, the same |
| Four months | 271 and 278 of 288 | 480 s to 171 s |
| Year-in | 291 and 292 of 312 | 480 s to 197 s |

The seven more at four months are the Wildwood Mythic (0 to 3 of 8), the Golems Hard (6 to 8) and Elite (4 to 6), and none anywhere else.

## Recorded fights it moves (not recorded again here)

With the switch off every recorded fight plays as recorded. With it on, these move, each a fight over a minute long with a foe that heals:
- `test/spells-identity.test.ts`: `field1`, `field1Others`, `armyFoes`;
- `test/ailments-identical.test.ts`: `field1`, `armyFoes`;
- `test/nemesis-regression.test.ts`: the last case (`['ogres', 55, 8, 0, 9]`), whose first wave used to run out the clock (lost at 120 s with one foe standing) and is now won at 119.2 s; the seven others do not move.

Until they are settled those three files fail (four tests; the whole suite was run to find them). Either record them again, or switch the rule off at the top of the files, as they
already do for the rules that came after them (`FIELD_HAZARDS`, `ARMY_WEAKNESS`, `TRAIT_PERKS`...); the rule has its own test.
