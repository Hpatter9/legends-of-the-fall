# FIX-PAID 3: a talent that says 40% gives 40%

**Off. The owner decides.** The switch is `POW_SHARE` in `src/sim/abilities.ts`.

For the player: "A talent that says it makes a skill 40% stronger now makes it 40% stronger, at every skill level."

A talent's strength is **added** to the skill's own today, so "40%" is 800% on a light skill and about 10% on a heavy one
(`fix-paid-pow-table.md`). The words are true, since FIX-RULES builds them from the code, but only for one skill at skill level 1. With the switch
on it is multiplied: the same share of every skill, for every hero, at every level. The talents' words follow the switch. `test/fix-paid-pow.test.ts` holds
every such talent to it, both ways.

## The heroes, with their talents learnt

`node tools/fix-paid/pow-sweep.mjs`: random teams of five, every hero's whole tree for its level learnt, taking the strength talent wherever a pair offers
one; the same 9,000 fights off and on at each level. Each figure is points above or below the average hero; an average of three levels is good to about
±2. Measured with the speed rules on, the Wizard raised and the Tyrant trimmed (0.803.0). The Mythics are not in this table, as in `hero-balance`.

- **The balance between heroes hardly changes, a little for the better**: 31 heroes stand outside the ±6 band with the switch off and 29 with it on. That band has only ever been
  held with **no** talents learnt; with them, it is broken today.
- All 65 heroes in the sweep, furthest fallen first:

| Hero | Off: average (45, 60, 100) | On: average (45, 60, 100) | Moves |
| --- | --- | --- | --- |
| Beastmaster | +1.7 (+3.5, +1.1, +0.4) | -3.8 (-1.4, -4.9, -5.2) | -5.5 |
| Druid | +6.0 (+7.1, +5.5, +5.5) | +1.4 (+1.6, +2.2, +0.5) | -4.6 (back in the band) |
| Falconer | +11.9 (+10.8, +8.5, +16.4) | +7.8 (+6.3, +7.0, +10.2) | -4.1 |
| Paladin | +13.5 (+10.9, +16.8, +12.8) | +9.8 (+8.3, +10.4, +10.6) | -3.7 |
| Siege Bot | +10.2 (+12.0, +8.9, +9.6) | +6.8 (+7.6, +5.9, +6.9) | -3.4 |
| Knight | +16.1 (+16.5, +17.0, +14.8) | +12.9 (+12.4, +14.2, +12.0) | -3.2 |
| Werewolf | -3.9 (-5.1, -6.3, -0.2) | -6.5 (-8.2, -7.6, -3.6) | -2.6 (out of the band) |
| Bombardier | -0.7 (-4.0, -3.6, +5.5) | -3.0 (-2.9, -5.7, -0.3) | -2.3 |
| High Priestess | +6.8 (+7.9, +7.1, +5.4) | +4.8 (+6.3, +5.1, +2.9) | -2.0 (back in the band) |
| Kitsune | +8.4 (+9.3, +9.0, +6.9) | +6.4 (+6.8, +7.0, +5.3) | -2.0 |
| Shambler | -0.9 (-2.7, +0.5, -0.6) | -2.8 (-3.6, -3.6, -1.3) | -1.9 |
| Mirage Dancer | +4.8 (+4.8, +7.4, +2.1) | +2.9 (+4.4, +4.4, -0.1) | -1.9 |
| Corsair Surgeon | -3.6 (-2.7, -3.1, -5.0) | -5.4 (-4.0, -3.9, -8.3) | -1.8 |
| Harpooner | -4.7 (-3.4, -4.3, -6.5) | -6.4 (-5.3, -4.8, -9.1) | -1.7 (out of the band) |
| Tyrant | +15.4 (+13.6, +15.8, +16.7) | +13.7 (+13.1, +15.0, +13.0) | -1.7 |
| Rifle Bot | -1.9 (-4.7, +0.5, -1.6) | -3.6 (-5.0, -3.6, -2.1) | -1.6 |
| Time Witch | +16.7 (+12.8, +18.7, +18.7) | +15.2 (+11.9, +16.7, +17.0) | -1.5 |
| Bell Warden | -5.1 (-6.6, -5.5, -3.2) | -6.4 (-7.4, -6.6, -5.3) | -1.3 (out of the band) |
| Archer | +8.6 (+9.6, +6.4, +9.9) | +7.3 (+5.1, +6.1, +10.7) | -1.3 |
| Samurai Commander | -1.4 (+1.6, -2.0, -3.7) | -2.6 (-1.1, -3.1, -3.6) | -1.2 |
| Wolf Bard | +10.9 (+11.9, +9.6, +11.2) | +9.7 (+9.4, +10.2, +9.5) | -1.2 |
| Mummy | +8.8 (+9.3, +8.9, +8.2) | +7.7 (+7.8, +9.3, +5.9) | -1.1 |
| Sea Reaver | -7.1 (-10.1, -6.4, -4.7) | -8.0 (-11.7, -7.2, -5.2) | -1.0 |
| Hemomancer | -3.1 (-1.6, -2.7, -5.0) | -4.0 (-1.3, -4.9, -5.8) | -0.9 |
| Satyr | +1.9 (+1.7, +1.9, +2.0) | +1.0 (+2.8, -1.5, +1.7) | -0.9 |
| Ranger | +3.7 (+6.0, +2.8, +2.2) | +2.9 (+5.2, +3.1, +0.3) | -0.8 |
| Blood Gargoyle | -7.1 (-8.6, -7.5, -5.1) | -7.8 (-9.2, -8.7, -5.6) | -0.8 |
| Kunoichi | -0.6 (-2.6, +1.5, -0.7) | -1.4 (-0.2, -0.9, -3.0) | -0.8 |
| Inquisitor | -6.2 (-5.6, -5.7, -7.2) | -6.7 (-8.2, -5.0, -7.0) | -0.6 |
| Gorgon | +14.5 (+12.5, +15.9, +15.2) | +14.0 (+9.4, +16.0, +16.6) | -0.5 |
| Peasant | +2.1 (-0.1, +1.9, +4.6) | +1.6 (+0.2, +0.9, +3.8) | -0.5 |
| Banneret | -8.3 (-7.4, -8.6, -9.0) | -8.8 (-9.2, -9.3, -7.9) | -0.5 |
| Illusionist | +9.6 (+10.1, +10.4, +8.4) | +9.5 (+9.3, +11.3, +7.9) | -0.1 |
| War Drummer | -4.8 (-1.6, -4.1, -8.7) | -4.9 (-1.5, -5.5, -7.6) | -0.1 |
| Kraken Mate | -0.5 (-0.8, -1.2, +0.4) | -0.5 (-1.4, -0.1, -0.1) | +0.0 |
| Fire Wizard | +1.7 (+0.6, +2.0, +2.4) | +1.7 (-2.2, +2.2, +5.0) | +0.0 |
| Juggernaut | +1.8 (+3.1, +1.2, +1.0) | +1.8 (+2.7, +0.0, +2.6) | +0.0 |
| Vampire Lord | -11.1 (-9.3, -10.3, -13.7) | -11.1 (-9.9, -10.3, -13.0) | +0.0 |
| Lancer | -10.7 (-6.6, -12.3, -13.1) | -10.6 (-8.0, -11.8, -11.9) | +0.1 |
| Warlock | -4.0 (-3.6, -3.2, -5.1) | -3.9 (-5.4, -3.3, -2.9) | +0.1 |
| Reaper | +4.0 (+6.2, +3.9, +1.8) | +4.1 (+5.2, +5.4, +1.7) | +0.1 |
| Gunslinger | -2.5 (-3.4, -3.1, -0.9) | -2.3 (-1.7, -2.3, -2.9) | +0.2 |
| Minotaur | -5.0 (-5.2, -6.2, -3.7) | -4.8 (-5.2, -4.8, -4.4) | +0.2 |
| Great Sage | -6.4 (-5.1, -8.0, -6.0) | -6.0 (-4.3, -6.0, -7.7) | +0.4 (back in the band) |
| Ninja Monk | -2.6 (-5.6, -4.3, +2.2) | -2.1 (-4.1, -2.3, +0.0) | +0.4 |
| Cleric | -5.0 (-2.3, -4.3, -8.5) | -4.3 (-3.4, -3.5, -6.1) | +0.7 |
| Lightning Mage | -4.8 (-3.9, -3.0, -7.5) | -4.0 (-4.4, -3.3, -4.2) | +0.8 |
| Queen Dragoon | -8.9 (-10.4, -10.3, -6.1) | -7.9 (-9.3, -8.6, -5.7) | +1.1 |
| Dhampir | -3.6 (-3.4, -2.7, -4.8) | -2.1 (-3.1, -1.9, -1.4) | +1.5 |
| Mercenary | -5.3 (-2.9, -5.0, -8.0) | -3.7 (+1.0, -5.9, -6.1) | +1.6 |
| Plague Doctor | -7.6 (-7.9, -6.1, -8.8) | -5.9 (-6.8, -5.3, -5.5) | +1.7 (back in the band) |
| Astral Sphinx | -8.2 (-7.7, -8.7, -8.3) | -6.5 (-5.0, -8.3, -6.1) | +1.8 |
| Barbarian | -2.0 (-7.2, -1.9, +3.2) | -0.0 (-4.9, -0.4, +5.2) | +1.9 |
| Wanderer | +9.9 (+13.7, +8.5, +7.4) | +11.8 (+15.0, +10.9, +9.6) | +2.0 |
| Demon Swordsman | -11.4 (-9.8, -10.3, -14.2) | -8.7 (-5.4, -10.1, -10.7) | +2.7 |
| Dread Pirate | +6.9 (-3.4, +3.3, +20.7) | +9.6 (+0.3, +8.0, +20.4) | +2.7 |
| Samurai | -11.2 (-11.4, -8.8, -13.5) | -8.4 (-5.1, -8.9, -11.2) | +2.8 |
| Astrologer | +6.2 (+5.9, +8.6, +4.2) | +9.5 (+9.7, +11.5, +7.4) | +3.3 |
| Geomancer | -4.1 (-2.9, -5.5, -3.9) | -0.5 (-0.4, -1.0, -0.1) | +3.6 |
| Seraph | -4.3 (-2.3, -2.4, -8.1) | -0.5 (+1.5, +0.2, -3.2) | +3.8 |
| Strigoi | -9.6 (-10.4, -8.3, -10.0) | -5.0 (-6.4, -4.8, -3.8) | +4.6 (back in the band) |
| Yamabushi Tengu | -4.8 (-5.0, -7.1, -2.4) | -0.2 (-0.6, -2.6, +2.7) | +4.7 |
| Buccaneer | -5.3 (-4.7, -4.6, -6.6) | -0.1 (+2.6, -0.8, -2.0) | +5.2 |
| Arc Blade | -6.9 (-5.8, -8.9, -6.0) | -1.5 (+0.9, -2.6, -2.8) | +5.4 (back in the band) |
| Karasu Tengu | +3.1 (+5.9, +2.8, +0.7) | +8.9 (+10.4, +12.7, +3.7) | +5.8 (out of the band) |

### Heroes whose figures change with the switch

| Hero | Talent | Now | With the switch on |
| --- | --- | --- | --- |
| Sage | 2b, 5a, 7b | 40%, 25%, 35% | 70%, 50%, 60% |
| Warlock | 5a, 7b | 25%, 35% | 45%, 50% |

They were the two whose place fell below the band because they lived on an added talent. The Corsair Surgeon was tried too (his talents trebled, then his
skill's base trebled): neither moved him, so both were taken out again. He fell because others rose, and in this later table he is inside the band.
