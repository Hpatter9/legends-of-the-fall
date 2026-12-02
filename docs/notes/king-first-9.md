# KING-FIRST 9: the spell passives (phase 1: Steel, Fire, Sun)

The owner's ask: "The passives should be more like a node that opens when the skill is clicked, and the three options are there to choose.
Each passive has a level requirement, so just unlocking the spell doesn't unlock the passives; they take more levels and use. Create 3
passives per spell and make sure the passives are unique, interesting and change the spell drastically." The full table of 240 (80 spells)
is `docs/design/spell-passives.md`, reviewed and accepted by the director with its three calls (the cast counts, the old saves' credit,
"no passive" allowed). This phase builds the three starting schools' 90; Ice, Storm and Thorns next, then Stars and Death.

## The rules (`src/sim/spellPassives.ts`)

- **Three a spell, one chosen.** `SPELL_PASSIVES` holds each spell's three (a name and one line). A learnt spell's node keeps the one chosen
  (`SpellNode.p`, 1 to 3, or none); `choosePassive` sets it, free, at any time out of a fight; none plays the spell as before.
- **Earned by level and use.** `passiveNeed`: the spell's learn level (its row, `KING_ROW`) + 3, + 6, + 10 (capped at 30), and its casts:
  a basic 40, 120, 240; a core spell 25, 75, 150; the school's grand spell 8, 24, 48. `passiveBlock` says what is still asked ("King level
  11 · 130/240 casts").
- **The casts** (`KingRecord.casts`) are counted from each wave's log as it settles (`countCasts`, beside the king's XP in `main.ts`): every
  cast by hand (a "third spell free" cast too); the Decree and a perk's echo are not casts. The Last Stand pays no king XP and counts none.
- **Old saves** (`settleCasts`, once, `KingRecord.pcasts`): a save whose king has XP is credited the first passive's casts for every spell
  it knows in any king's tree (its level still applies); a new save starts from none.
- **What a fight carries**: `passivesOf` (the chosen ones still open), as `KingFx.pass` beside the ranks (`main.ts`, `standView.ts`).
- The school passives and Key Passives are unchanged (none duplicates a spell passive); the skill points buy what they bought.

## In the fight (`src/sim/spellPassiveFx.ts`, `src/sim/passiveHooks.ts`)

- A spell cast with a passive is played by `passiveCast` in place of its usual way (the mana back, the perks' echo and the log follow as
  ever); `passiveCan` answers where a passive asks other than the spell does (Phoenix Bond needs a living hero, Ash Cloud a fallen one
  anywhere, Comet Leap no free tile, Pike Ring a free ring...).
- What a passive leaves to come is `Battle.spells.pv` (made by the first cast with one): work at a time (`later`: the echoing cry, the
  advancing pikes, aftershocks, drifting cinders, the inferno's rings, the sweeping sun, the slow dawn...), watched tiles (`zones`: the spiked
  hedge, the backdraft's crossings, cracked and burning ground), shared shields (`pools`) and the rolling rally; `tickPassives` runs them
  each tick from `settleFalls`.
- What it leaves on a fighter is `Unit.pv` (`UnitPv`), read by five hooks in the blow (`hurt`): `taken` (a foe's blow missing under Smoke,
  Blinding Radiance or Mirage Haze; Bulwark Reflex's block; Iron Statue; Defiance's and a frail foe's harder blows; Cauterise's and Scorching
  Haze's burns; Shared Burden and Lifeline spreading the harm), `pool` (Shared Shield), `broke` (Shatter Guard), `landed` (Thorned Iron,
  Second Wind's tally), `spare` (Phoenix Bond) and `fell` (Spreading Ember and Venom, Martyr's Light, Shed Skin, Rolling Rally). Each is
  called only once a passive has been cast (`Battle.spells.pv`), so a fight without one, and every recorded fight, plays as before.
- A rally now keeps its own multiplier (`Unit.rallyMult`), undone as it ends, so Rally to Me, Last Stand Rally and Rolling Rally sit with the
  usual one.
- Deterministic: no stream is drawn; every choice is by place, health and id (a miss is every second or third blow, counted).
- Enhancement riders stack where they read naturally (a longer shield, a second burn); where a passive replaces the spell's shape the rider
  is folded in or dropped. Odd pairs: Kindled Spark and Prism keep Sunspark's full-heal rider only for the heal they still make; Rolling Rally
  drops Rally's 10% heal; Ember's three drop its rider (the burn on the foes beside it).

## The looks

Reused and recombined: each struck fighter its spell's own `spellfx`, meteor landings (`area`) for the falls and the inferno's rings, the
walls' painted loops for the pike ring, fire break and boulder, and for the zones the wall looks pulsed once a second while they last (fire for
burning ground, the hearth ring, the burning trail and the following flame; thorns for the spiked hedge; light for the sweeping sun and the
long noon; stone for the marching pikes and cracked ground); blinks for the leaps, dodges for the misses and blocks. No new art is needed for
this phase.

## The King page

Tapping a spell opens its node in the well: its rank, Enhancement and slot as before, then "Passive · choose one" and the three side by side,
each its name, its line and its state: chosen (gold), "Tap to choose", or what it still asks. A tap chooses; a tap on the chosen one sets it
aside. `tools/king-first/shots9.mjs` at 393 x 852, 360 x 780 and 412 x 915: the node, a choice saved and set aside, and a fight carrying it.
Pictures in `docs/samples/king-first-9/`.

## The balance check

`node tools/king-first/passive-rate.mjs <army> <level> <seeds> [spells]`: each spell alone in the slots, with none of its passives and each in
turn, the good player (1.5 s, four casts a wave) and the casual one (4 s, two), over the same seeds of one army's run at one level (the
Undead Legion at level 18, where a run with no spell clears 3% and with Shield about half): mean waves won and runs cleared, a passive more
than a try ahead of a sibling flagged.

As first measured (20 seeds; good / casual), each cell mean waves won and runs cleared, of the spells the bot casts (the chooser casts
Earthquake, Flame Leap and Unbroken too seldom in these runs to move a result, and Cleanse only under the good player: their passives are held
by the arena tests alone, `test/king-first-9.test.ts`). Four were more than a try behind a sibling and were raised (40 seeds after):

| Spell | Before | Changed | After (good / casual, cleared) |
| --- | --- | --- | --- |
| Shield Bash | Bash and Hold 30% against Shield Charge and Ricochet 45% (good) | a blow half as heavy again with the taunt | Charge 40 / 50%, Hold 33 / 35%, Ricochet 33 / 43% |
| Battle Cry | Fearsome Cry 35% against Focused 60% (good) | half the meter kept, the foes 35% weaker for 5 s (was 20% for 4 s, no meter) | Focused 45 / 45%, Fearsome 55 / 43%, Echoing 63 / 63% |
| Pike Wall | Advancing Pikes 30% against Pike Ring 60% (casual) | each step strikes 1.6 times as hard | Advancing 40 / 33%, Ring 38 / 45%, Hedge 33 / 35% |
| Sunbeam | Long Noon 30% against Sweeping Sun 65% (good) | 30 a second, not 15 | Sweeping 43 / 28%, Shelter 33 / 35%, Long Noon 40 / 28% |

The rest were within a try of their siblings at the first measure (the full logs: Steel, Fire and Sun, 20 seeds, both players).

## Checks

- `test/king-first-9.test.ts`: the 90 named once in the game, one line each; the levels and casts asked; the casts counted from a log (the
  Decree not), a passive opened, chosen and set aside, none for a spell not learnt; an old save credited once, a new one not, all kept through
  a save; each of the 90 cast in an arena, played out without fault, the same every time, differently from the spell without it and from
  its siblings; Shatter Guard, Rolling Rally, Phoenix Bond, Smoke and Second Wind by hand.
