# FIX-PAID 3: a talent that says 40% gives 40%

> **On since 0.806.0** (the owner's choice): every card true, today's figures kept. What it moves is measured below: the Daily at level 80 and
> the Yokai on Elite at level 100 by eight to ten points, little else.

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

## The armies, with talents learnt

`tools/fix-paid/sweep.mjs --arms tal,pow,trim --scale 0.7`: the balance tool's own party (Knight, Paladin, Archer, Warlock, Cleric) with a full castle, at
levels where talents are held and the bot wins some and loses some; the same 300 runs in each setting. The clear rate and the waves won now, then
what each setting moves them by (points; waves); ± is two standard errors.

| Army | Tier | Level | Runs | Now | True share | True share, trimmed to 70% |
| --- | --- | --- | --- | --- | --- | --- |
| The Labyrinth | Hard | 22 | 300 | 0.0%, 5.47 waves | +0.0 ± 0.0; +0.00 ± 0.17 | +0.0 ± 0.0; -0.11 ± 0.17 |
| Ogre Clans | Hard | 30 | 300 | 25.3%, 11.12 waves | +3.0 ± 5.4; +0.07 ± 0.35 | -1.0 ± 6.2; -0.17 ± 0.34 |
| Ogre Clans | Hard | 45 | 300 | 63.7%, 12.72 waves | -0.3 ± 5.0; -0.09 ± 0.24 | -1.3 ± 5.3; -0.23 ± 0.23 |
| Infernal Host | Hard | 60 | 300 | 39.7%, 12.55 waves | +3.7 ± 5.8; -0.05 ± 0.34 | -5.0 ± 6.1; -0.42 ± 0.38 |
| Yokai Night Parade | Hard | 80 | 300 | 7.0%, 9.39 waves | +0.3 ± 3.6; +0.07 ± 0.38 | +0.3 ± 3.1; -0.46 ± 0.42 |
| Golem Forge | Hard | 80 | 300 | 3.7%, 10.48 waves | +4.3 ± 3.4; +0.16 ± 0.42 | +3.0 ± 3.3; -0.23 ± 0.40 |
| The Labyrinth | Elite | 65 | 300 | 80.7%, 13.94 waves | -0.7 ± 3.8; -0.16 ± 0.20 | -4.0 ± 4.3; -0.36 ± 0.23 |
| Ogre Clans | Elite | 65 | 300 | 75.3%, 13.13 waves | +4.0 ± 4.1; +0.18 ± 0.30 | -1.7 ± 4.6; -0.23 ± 0.32 |
| Infernal Host | Elite | 65 | 300 | 24.7%, 10.36 waves | +4.3 ± 5.4; +0.25 ± 0.40 | -1.0 ± 5.2; -0.20 ± 0.38 |
| Yokai Night Parade | Elite | 100 | 300 | 23.3%, 10.19 waves | +9.0 ± 5.4; +0.69 ± 0.50 | +1.7 ± 4.9; -0.22 ± 0.43 |
| Golem Forge | Elite | 85 | 300 | 2.3%, 8.45 waves | +2.3 ± 2.4; +0.19 ± 0.39 | +0.3 ± 2.0; -0.67 ± 0.44 |

All together (3,300 runs a setting): the true share **+2.7 ± 1.3** points and +0.12 ± 0.11 waves; trimmed to 70%, **-0.8 ± 1.3** points and -0.30 ± 0.11 waves.
It is one party of five: a party of heavy strikers would gain more from the switch, one of light skills less. Only Hard and Elite were played.

## Teams get stronger, and the knob for it

In the hero sweep, whole teams win more with the switch on: 47.9% to 53.4% at level 45, 42.2% to 49.6% at 60, 49.9% to 56.9% at 100. The reason: added, "40%" is
worth the same to every skill; multiplied, it is worth most to the skills that are already strong.

**The knob is the talents' own figures**, all of them down by one share. Trimmed to 70%, the random teams win what they win today (47.7%, 42.4%, 48.1%), and the
armies' party a little less than today. So the right trim is between 70% and 80%: **three quarters**, 40% becoming 30%. That figure is read off the two
measured either side of it and has not been measured itself.

Making the foes stronger would even it out too, but it would fall on players who hold no talent yet.

**A new save** is not touched, by the switch or by the trim: no hero can learn a talent of this kind before level 12 (47 heroes can at 12, seven at 60, three
at 100, thirteen never).

## The gaps filled: the other tiers, the Daily, the Long Road

The same tool and party, with "Foes tire" and the late Daily's stronger foes in (0.806.0). The Daily is started as the page starts it: the day's own five,
every hero at the level with its talents learnt, the foes risen to answer the save. 300 runs a cell:

| Army | Tier | Level | Runs | Now | With the switch on |
| --- | --- | --- | --- | --- | --- |
| Beast Packs | Normal | 15 | 300 | 33.3%, 8.97 waves | +0.0 ± 0.0; +0.00 ± 0.00 |
| The Wildwood | Normal | 22 | 300 | 65.3%, 11.43 waves | +2.7 ± 2.7; +0.26 ± 0.28 |
| The Labyrinth | Normal | 35 | 300 | 61.7%, 10.97 waves | -4.7 ± 3.6; -0.34 ± 0.36 |
| Ogre Clans | Normal | 45 | 300 | 47.3%, 7.83 waves | +0.7 ± 2.8; +0.09 ± 0.27 |
| Infernal Host | Normal | 80 | 300 | 23.7%, 5.81 waves | -1.0 ± 4.6; +0.09 ± 0.47 |
| Yokai Night Parade | Normal | 87 | 300 | 0.3%, 2.30 waves | +0.0 ± 0.0; -0.03 ± 0.20 |
| Golem Forge | Normal | 96 | 300 | 0.7%, 2.99 waves | +3.0 ± 2.4; +0.15 ± 0.44 |
| The Daily | | 20 | 300 | 22.3%, 9.14 waves | +0.0 ± 4.0; +0.01 ± 0.04 |
| The Daily | | 45 | 300 | 87.7%, 9.86 waves | +2.0 ± 4.1; +0.01 ± 0.04 |
| The Daily | | 80 | 300 | 35.3%, 8.47 waves | +8.3 ± 6.2; +0.32 ± 0.22 |
| The Daily | | 100 | 300 | 15.7%, 6.98 waves | +5.3 ± 4.4; +0.47 ± 0.25 |
| Orc Warband | Legendary | 40 | 300 | 72.7%, 14.49 waves | -3.3 ± 5.2; -0.06 ± 0.07 |
| Undead Legion | Legendary | 40 | 300 | 30.7%, 13.43 waves | -2.0 ± 6.3; -0.26 ± 0.25 |
| Beast Packs | Legendary | 45 | 300 | 33.0%, 10.94 waves | -0.3 ± 4.6; -0.12 ± 0.22 |
| The Wildwood | Legendary | 50 | 300 | 34.0%, 9.14 waves | -4.0 ± 4.0; -0.35 ± 0.30 |
| The Labyrinth | Legendary | 85 | 300 | 50.0%, 11.76 waves | +1.7 ± 5.2; +0.07 ± 0.31 |
| Ogre Clans | Legendary | 85 | 300 | 69.7%, 12.48 waves | +3.0 ± 4.5; +0.11 ± 0.27 |
| Infernal Host | Legendary | 100 | 300 | 87.3%, 14.15 waves | +0.7 ± 3.4; +0.04 ± 0.14 |
| Yokai Night Parade | Legendary | 100 | 300 | 17.0%, 9.81 waves | +9.7 ± 5.6; +0.36 ± 0.44 |
| Golem Forge | Legendary | 100 | 300 | 26.7%, 11.94 waves | -3.0 ± 6.2; +0.19 ± 0.32 |
| Orc Warband | Mythic | 50 | 300 | 14.7%, 12.25 waves | +2.7 ± 4.6; -0.15 ± 0.24 |
| Undead Legion | Mythic | 60 | 300 | 9.7%, 12.24 waves | +4.0 ± 4.7; -0.14 ± 0.24 |
| Beast Packs | Mythic | 60 | 300 | 15.0%, 10.15 waves | +4.0 ± 5.0; +0.22 ± 0.34 |
| The Wildwood | Mythic | 80 | 300 | 40.7%, 9.32 waves | +1.7 ± 4.9; +0.23 ± 0.33 |
| The Labyrinth | Mythic | 100 | 300 | 5.0%, 5.99 waves | +1.7 ± 3.5; +0.31 ± 0.38 |
| Ogre Clans | Mythic | 100 | 300 | 34.3%, 9.81 waves | +6.7 ± 5.5; +0.73 ± 0.36 |

By kind: Normal +0.1 ± 1.1 points, Legendary +0.3 ± 1.7, Mythic +3.4 ± 1.9, the Daily +3.9 ± 2.4.

The highest cells again, with the Yokai on Elite from the table above, 1,000 runs each way on fights the first look never saw:

| Army | Tier | Level | Runs | Now | With the switch on |
| --- | --- | --- | --- | --- | --- |
| The Daily | | 80 | 1000 | 33.6%, 8.40 waves | +9.6 ± 3.3; +0.37 ± 0.12 |
| Yokai Night Parade | Elite | 100 | 1000 | 30.3%, 10.97 waves | +8.4 ± 3.2; +0.49 ± 0.24 |
| Yokai Night Parade | Legendary | 100 | 1000 | 15.5%, 8.93 waves | +5.6 ± 2.6; +0.58 ± 0.23 |
| Ogre Clans | Mythic | 100 | 1000 | 34.2%, 9.91 waves | +4.5 ± 3.3; +0.39 ± 0.21 |

**Two are over eight points and real: the Daily at level 80 (+9.6 ± 3.3, 34% to 43%) and the Yokai on Elite at level 100 (+8.4 ± 3.2, 30% to 39%).** Everything else is under. The gain is
for deep saves: at levels 60 to 100 a hero holds more of these talents. The Daily's answer to a strong save counts each kind of talent as a flat 3% (`powerOf`), whatever
its strength, so its foes do not rise to meet the change.

**The Long Road** (`reach.mjs --talents --pow-picks`, half a castle, 14 saves; before "Foes tire"): the median stage reached is 134 off and 139 on at level 30,
139 and 139 at 45, 149 and 149 at 60 (ranges 59 to 134 and 89 to 139; 109 to 159 and 69 to 159; 134 to 179 and 89 to 159).

**The recorded fights**: the switch moves none.

## For the owner

- A: leave it off. The words are true as they are, if odd ("800% harder").
- B: on, with the figures as they are. Players with talents get stronger by a little, about 3 points on the armies, and by more at the deep end: the Daily at level 80 by
  about 10 points and the Yokai on Elite by about 8.
- C: on, with every such figure at three quarters, rounded to 5%. Teams stay as strong as today and the words are plain.
- Recommended: **C**, with the trimmed figures measured once more before the switch goes on. One thing players will see: cards that read "800% harder" would
  read "30% harder". The heroes with those cards do not fall behind their fellows for it, by the table above, but the line will look like a cut.

## What ran

The hero sweep (9,000 fights a setting at three levels), the two trims (4,000 a level), the army table above, and `npm test -- fix-paid-pow` with the talents'
and the recorded-fight tests. The full suite with the switch on (4,485 tests, before the last merge of 0.806.0's
branch): eight failures, none the switch's fault: four tests of the older rule, since made to hold their own side of it, and four of that branch's words.
`hero-balance` and `hero-balance-ultimates` pass with it on. Not run: the trim at three quarters, and the trim on these tiers, the Daily or the road.
