# FIX-PAID, the king

What a player pays for on the King page (skill points and crowns), held to what its words say, measured in fights the sim itself
runs. The earlier hunts (`fix-words.md`, `fix-rules.md`) read the spells' lines, their Enhancements' words and the 255 spell
passives; this one is the paid side: levels, ranks, Enhancements, the tree's passives, the Key Passives, the Decrees, the rulers
and the refunds.

How it was measured: a save built through the page's own functions (`learn`, `rankUp`, `enhance`, `passiveUp`, `takeKey`,
`respec`, `refund`), its tree put on a fight by `kingFxOf` and `armKing`, the spell cast with `castSpell` and the fight stepped
with `stepBattle`. Three arenas: a still one (nobody acts, so the cast is all that happens: harm to the foes, health and shield to
the heroes, the cooldown, the mana), a busy one (wounded, burning, chilled, poisoned, fallen: for the Enhancements to show in), and
the first wave of a real army run, daily, Long Road run and quest battle.

## Every promise checked

| Thing | Cost | The words | What the code does (measured) | Where it reaches | Holds? |
|---|---|---|---|---|---|
| A king level, 2 to 30 | XP: 33 for level 2, 855 for 10, 10,572 for 30 (100,723 in all); the page's bar | "King level N · a skill point earned" | One point a level, exactly at the bar's XP and not one XP early; nothing past 30 | The crown's points, every king's tree | Yes |
| An army's first clear | the clear | (the tree's point count) | One more point each, all nine | as above | Yes |
| Every node's gate | - | "Needs king level N", "Needs the Mage Tower at level N", "Opens at N points spent" | Refused one short, allowed at the number; every gate's number exists in the game (level 30, tower 7, 37 points) | all eight trees | Yes |
| Learn a spell | 1 point (the first two free) | "Learn · 1 point" | One point; refused with none; the first two cost nothing and cannot be given back | 64 paid spells | Yes |
| Rank up, ranks 2 to 5 | 1 point each | The card: "Blow 50 → 56", "Cooldown 8s → 7.5s", or the cooldown alone | At rank 1 and rank 5 the cooldown and mana are the card's to the millisecond for all 85 spells; the 56 whose card shows a blow, heal or shield do more at rank 5 (heals and shields by the card's share: Heal 360 to 534 health, x1.483; the card says x1.48); the 29 whose card shows only a cooldown change in nothing else | 85 spells; army, daily, road, quest | Yes |
| An Enhancement | 1 point, from rank 2 | "Enhancement: ..." on the card | Refused at rank 1 ("Needs rank 2"); carried into the fight; for all 85 the cast plays differently with it than without, the same every time | 85 spells; army, daily, road, quest | Yes |
| Basic passives (Drillmaster and its seven fellows) | 1 point a rank, 3 ranks | "Basics cool 0.3s sooner a rank" | The Basic's cooldown falls 300, 600, 900 ms; no other spell's moves; still falls at the top with the whole tree bought (not capped by the one-second floor) | all eight schools | Yes |
| Mana-back passives (Quartermaster...) | as above | "Basics give 0.2 more mana back a rank" | +0.2, +0.4, +0.6 mana on a Basic's cast over its 1 | all eight | Yes |
| Cooldown passives (Oathbound...) | as above | "every cooldown 3% shorter a rank" | Every spell of the school 3%, 6%, 9% sooner (to the millisecond's rounding) | all eight | Yes |
| Start passives (Muster...) | as above | "half a mana more at a fight's start a rank" | +0.5, +1, +1.5 mana as the fight begins, in an army run, the daily, the road and a quest battle; fits the bar with the Mage Tower's 3 | all eight | Yes |
| Harm passives (Steel Edge...) | as above | "harm spells 5% stronger a rank" | Every harm spell whose card shows a blow does more, by the rank; the spells with no blow (a freeze, a hex, a wall, a summons) are untouched, as their cards say | see the table below | Yes (see the notes on small blows) |
| Ward passives (Iron Will...) | as above | was "heals, shields and buffs 5% stronger a rank" | Heals and shields x1.05, x1.10, x1.15; **no buff grows** (haste, rally, guard, battle cry, mirage...) | see the table below | **No: words fixed.** One, Gilded Bones, reached nothing: built in round two, below |
| Key Passive, the free third (8 of them) | 1 point, at 24 spent | "Every third spell you pay for costs no mana" | Casts 1 and 2 take their mana, the third 0, the fourth its mana; a Basic is not counted. Round two: the third is cast from an empty bar | all eight | Yes (round two, below) |
| Key Passive, 20% (8 of them) | as above | "Your fire strikes 20% harder", "Your heals and wards are 20% stronger", was "Your shields and rallies are 20% stronger" | Blows more; heals and shields x1.20; **a rally is not stronger** | its school | **No for the Old Guard's rallies: words fixed** |
| The eight Decrees | none: once a fight, the meter full | each Decree's line | To the number: Stand Fast 40% shield, 6 s, fear lifted; Red Sky 110 raw on each (the Meteor spell's own card says 91) and burning; Long Winter 3 s frozen then half speed; The Tempest a strike and shock on each; The Rose's Price 3 poisons, 30% weaker for 8 s and the strength back after; Stop the Clock 3 s frozen, heroes hasted 5 s; High Noon 30% health, a strike on each foe; The Gilded Toll the fallen rise with 40% and every hero (the risen too) regains 15% | army, daily, road, quest; refused in a duel | Yes |
| The Decree's meter | - | "from the mana that will not fit in the bar, from the mana your spells spend, and slowly by itself" | All of the overflow, 0.75 of the mana spent, 0.1 a second | as above | Yes |
| A ruler | free (three to choose, five won); two bought in the Shop | The Shop: "A new ruler: ..." (a look) | Every ruler leads a school of ten spells, six passives, two Key Passives and a Decree. No ruler has a stat gift of its own: what differs is the school. A bought ruler is the free ruler's very tree (the same object), the same fight, the same Decree, the same points | all ten rulers | Yes |
| A respec | free below king level 10; one free a week; then (round two) the lesser of 200 crowns a king level and 20 a king level for each point spent | "Respec · free" / "Respec · N crowns" | Every point back, to the last, in all eight trees with either Key; the crowns on the button and no more; too poor changes nothing; the casts counted, the XP and the stones untouched; the same tree can be bought again for the same points; below level 10 the free week is not used up | all eight trees | Yes (one small loss fixed, below) |
| A point back | free below level 10; then 20 crowns a king level (200 at 10, 600 at 30) | "Point back · N crowns" | One press, one point, N crowns, down to the bare tree; a refused press takes nothing; the first two spells cannot be given back | spells, passives, Key | Yes, but **the passives' and Key's buttons did not say the crowns: fixed** |
| The week of the free respec | - | (free once a week) | Turns at Monday 00:00 Mountain time, winter and summer, and at no other moment of the week | `weekClock.ts`, `traders.ts weekOf` | Yes |

What each school's harm and ward passive (and its 20% Key) reaches, by the cards and the measurement:

| School | Ward passive reaches | of its ward spells | Harm passive reaches | does not (no blow) |
|---|---|---|---|---|
| Steel | Shield, Bulwark | 6 (not Rally, Battle Cry, Iron Skin, Unbroken) | 4 of 4 | - |
| Fire | Hearthfire, Phoenix Ash's shield | 3 (not Heat Haze) | 5 of 7 | Cinders, Wall of Fire |
| Sun | Heal, Cleanse, Radiance, Dawn | 4 | 6 of 6 | - |
| Ice | Frost Armour, Mending Frost | 2 | 3 of 8 | Frost Nova, Ice Wall, Deep Freeze, Glacier, Absolute Zero |
| Storm | Squall, Sea Spray | 3 (not Haste) | 5 of 7 | Static Shock, Gale |
| Thorns | Rosewater, Thorn Mantle | 2 | 5 of 8 | Hex, Snare, Charm |
| Stars | Renewal | 5 (not Mirage, Blink, Foresight, Time Slip) | 3 of 5 | Gravity Well, Eclipse |
| Death | no heal or shield; round two: Gilded Bones grows the wraiths and wolves raised (Call the Wolves, Raise Dead, Army of the Dead) | 2 (Resurrect, Army of the Dead) | 5 of 8 | Bone Wall, Call the Wolves, Raise Dead |

## What was fixed

1. **The ward passives promised buffs.** `src/sim/kingTree.ts` `passiveWords`: "heals, shields and buffs 5% stronger a rank" is
   now "heals and shields 5% stronger a rank". No buff grows with the share or with a rank (a haste is +50%, a rally +25%, on
   every card, at every rank), so a player who raised Iron Will for stronger rallies got nothing for them. The rule is as the
   cards say; the words were wrong. (Words.)
2. **The Old Guard Holds promised stronger rallies.** `kingTree.ts` `KEYS.iron_stag`: "Your shields and rallies are 20% stronger"
   is now "Your shields are 20% stronger". Measured: Shield and Bulwark x1.20, Rally unchanged. (Words.)
3. **A point back on a passive or the Key Passive took crowns its button did not name.** `src/kingView.ts`: the two buttons said
   "Point back" and took 20 crowns a king level (600 at level 30); a spell's button said "Point back · 600 crowns". All three now
   read from one line (`backWord`). (Words on the page.)
4. **A respec dropped the passives chosen for the first two spells.** `kingTree.ts` `respec`: the first two spells stay learnt
   through a reset, but their chosen spell passive (free to choose, opened by casts) was wiped with the rest, and the next fight
   was cast without it until the player noticed and chose it again. They now stay chosen. (Code; nothing is paid for a spell
   passive, so no balance moves.)
5. **`armKing`** (`kingTree.ts`, new; `src/main.ts` `begin` calls it): the two lines that put the tree on a fight and add the
   start passives' mana were in the page, where no test could reach them. They are one function of the sim now, and the tests
   put the tree on a fight through it. The fight is the same.

No recorded fight moves: a recorded fight carries no king's tree (`spells-identity` passes unchanged), and none of the fixes
changes what a cast does.

## Round two: the owner's decisions, built

Each is held at the foot of `test/fix-paid-king.test.ts` (the tests named "FIX-PAID 2").

1. **An old save's spells are free** (`src/sim/kingTree.ts` `convertOld`, `healOld`, `pointsSpent`, `respec`, `refund`; `src/sim/king.ts`
   `readKing`). Before: the spells an old save already knew, and the Enhancement a rank-3 spell kept, were put in the tree and
   counted as points spent, while only the marks came back as points; a save with more known spells than marks was in debt, the
   debt was hidden (the page showed 0 to spend) and its next level-ups gave nothing. After: what the save brings is marked free
   (`SpellNode.f` the spell, `fe` its Enhancement) and no point is owed for it. A free spell stays through a respec and cannot be
   given back for a point (as the king's first two); a rank bought on it can.
   - A save already turned under the old rule is put right on its next load, once (`KingRecord.freed`). Which spells came free was
     never written down, so it is read from what the save holds: a learnt spell the old book knows (`spellbook.owned`) that never
     had its learning's moment (`KingRecord.shown`, noted each time a spell is learnt on the King page) came with the save; an
     Enhancement on a spell the old book had at rank 3 came with it. If a tree still owes more than the crown holds after that, the
     debt is forgiven (`bonus` raised by it). Nothing is taken: no spell, rank, Enhancement, passive, Key or slot changes.
   - Measured on three old saves (the test's `OLD_SAVES`): a save from before the tree at king level 12 with eight known spells and
     two rank-3 spells: 0 points owed where the old rule counted 10 (eight spells past the first two, two of them taught by the
     Mage Tower, and two Enhancements), all 16 points its to spend; a save turned under the old rule at level 5, 9 points counted against 7 held (levels 6 and 7 would have given
     nothing): 0 owed, 7 to spend; a save turned at level 14 with six points bought since, 11 counted against 15 held: 6 owed, 9 to
     spend where it had 4. For each: every spell, rank, Enhancement, passive and slot the same, the points held never fewer, the
     next level's point spent on a rank, and a second and a third load change nothing.
   - What it cannot tell: a spell learnt with a point on the King page before the learning's moment was recorded (`shown` came
     with KING-FIRST 8, the tree with KING-FIRST 3) looks like one the save brought, and is marked free: such a player gets a point
     back. It errs towards the player, never against.
   - A side effect: "Opens at N points spent" counts points spent, and free spells are no longer points spent. A save whose count
     was made up by free spells sees a passive's row or the Key shut again for new ranks until it has spent that many; what it
     already holds there stays.
   - `test/king-first-3.test.ts` pinned the old count ("Rally and Bulwark learnt (2), Rally enhanced (1)": 3); it now holds 0.
2. **Gilded Bones raises stronger dead** (`src/sim/spells.ts` `risen`; `kingTree.ts` `passiveWords`, `RISEN_PASSIVE`). Before: three
   points, nothing in any fight. After: the dead the king raises and the wolves he calls come with 5% more health and attack a
   rank. Which: the wraiths of Raise Dead and Army of the Dead and of their passives (the grave warrior, the risen champion, the
   legion, the haunting wraiths), Grave Echo's wraith, and the wolves and dire wolf of Call the Wolves (the school's earliest
   summons, at king level 8, so the passive has something to grow when it opens at 14 points). Not Resurrect: a hero rises with the
   half of its health its card says. Its line is its own: "the dead you raise and the wolves you call 5% stronger a rank".
   Measured: a wolf 156 health, x1.10 attack with none; 164, 172, 179 health and x1.155, x1.21, x1.265 at ranks 1 to 3; a wraith
   130, then 137, 143, 150. The known-exception list in the passives' test is empty, so a passive that reaches nothing now fails.
   Grave Echo's wraith was read, not measured (nothing dies in the still arena).
3. **The free third cast asks for no mana** (`spells.ts` `freeNext`, `costOf`, `castSpell`; `autoCast.ts`). Before: with 2 mana and
   a 3-mana spell due free, refused; with 3, cast and the 3 kept. After: `costOf` answers 0 for the cast that is the free one, so
   `canAfford`, the cast and the spell button's cost all agree: cast from an empty bar, nothing taken; the casts before and after
   need their mana to the hundredth. The casting bot weighs a free cast as free too (it kept its own "mana less the cost" check).
   - The gain, measured with the bot over 30 army runs a cell (three kings' worth of arms: no Key, the Key under the old rule, the
     Key under the new), a harm loadout (Meteor, Inferno, Meteor Shower) and a ward loadout (Shield, Rally, Unbroken):

     | Bot | Loadout | Cell | No Key | Key, old rule | Key, new rule |
     |---|---|---|---|---|---|
     | hand (1.5 s, 4 casts) | harm | orcs 28 Elite | 7% cleared, 1.77 casts a fight | 3%, 1.82 | 10%, 1.86 |
     | hand | harm | undead 20 Hard | 33%, 1.68 | 37%, 1.71 | 30%, 1.74 |
     | hand | harm | beasts 18 | 23%, 1.40 | 20%, 1.46 | 20%, 1.46 |
     | hand | ward | orcs 28 Elite | 17%, 1.31 | 17%, 1.32 | 17%, 1.32 |
     | hand | ward | undead 20 Hard | 43%, 1.16 | 43%, 1.16 | 43%, 1.16 |
     | hand | ward | beasts 18 | 57%, 1.30 | 53%, 1.30 | 53%, 1.30 |
     | instant, no cap | harm | orcs 28 Elite | 7%, 2.13 | 10%, 2.32 | 10%, 2.58 |
     | instant, no cap | harm | undead 20 Hard | 40%, 2.02 | 37%, 2.18 | 33%, 2.43 |
     | instant, no cap | harm | beasts 18 | 23%, 1.68 | 20%, 1.79 | 23%, 1.93 |
     | instant, no cap | ward | orcs 28 Elite | 50%, 1.90 | 57%, 1.98 | 53%, 2.00 |
     | instant, no cap | ward | undead 20 Hard | 77%, 1.77 | 80%, 1.84 | 80%, 1.92 |
     | instant, no cap | ward | beasts 18 | 67%, 1.61 | 70%, 1.65 | 70%, 1.68 |

     The free cast comes sooner, so a few more are cast: for the player the bot stands for, 0.00 to 0.04 more casts a fight; for
     a bot that casts the instant it can, 0.25 more of a harm loadout (2.32 to 2.58, the mana's worth cast free a fight 1.5 to
     2.7) and 0.02 to 0.08 of a ward loadout. The share of runs cleared does not move beyond the noise of 30 runs (a run either
     way is 3%). A small gain, not a large one. The bot casts under two spells a fight at these stages, so a third paid cast is
     not common; a long boss fight cast by a quick hand gains the most.
4. **A respec costs the lesser price** (`kingTree.ts` `respecCost`, `respec`; `src/kingView.ts`). Before: ten points' price whatever
   was spent (king level 12, three points spent: 2,400 crowns, against 720 for three Point backs). After: the lesser of the whole
   reset's price and a Point back for each point spent: 720 in that case, 2,400 from ten points up. The button and the charge read
   the one function (`respecCost(m, week, school)`, the school now asked for, so no caller can read the old price), and the test
   takes the same points back one press at a time on a copy of the save to hold the reset to never being the dearer, at king
   levels 10, 12, 20 and 30 and from 1 to 25 points spent. `test/king-first-3.test.ts` pinned 2,400 for one point spent; it now
   holds 240, and 2,400 at eleven.
5. **A shield of the king's never takes the place of a larger one** (`spells.ts` `layShield`; the six shield casts in `spells.ts`,
   the seven in `spellPassiveFx.ts` that laid one outright, and Stand Fast in `decrees.ts`). Before: `x.shield = ...`, so a hero
   under 240 of Shield cast at its top rank was left with Stand Fast's 120. After: a hero under a live shield with more left on it
   keeps that shield, whole and with its own time; a smaller or a spent one gives way as before. Held for every spell, plain and by
   each of its three passives, with and without its Enhancement (every cast that lays a shield is found by casting it, not
   listed), and for Stand Fast. The heroes' own skills lay their shields as they did (their code is not shared and was not
   touched). The recorded fights replay the same, and the bot's runs with no Key, Shield in the loadout, are the same to the last
   figure before and after. One round-one test cast Stand Fast over the Shield spell's larger shield and read the Decree's 40%;
   it now takes the larger shield off first. A thing to know: a larger shield with a second left still keeps out a smaller one
   with six.

No recorded fight moves (`ailments-identical`, `spells-identity`, `nemesis-regression` pass unchanged): a recorded fight carries
no king's tree, so nothing is free, nothing is raised stronger, and no cast of theirs laid a shield over a larger one.

## Open, for the owner

(The numbers are round one's; 1 to 3 are built, above.)

4. **A rank of a harm passive can move nothing on a small blow.** A share is taken of the blow and rounded: Hail's 9 is still 9
   with one rank of Hoarfrost (10 with two, 10 with three), the Poison Cloud's bite goes 8, 9, 9, 10, Briar Lash 15, 16, 17, 17.
   The card shows the true number each time, so nothing is said that is not so; but the point bought nothing for that spell.
   - Option A: leave it (the passive still moves the school's other spells at every rank).
   - Option B: keep the blow's fraction (no rounding until the armour comes off).
   - Recommendation: A.
5. **The ward and harm passives reach few spells in some schools** (the table above: Moonlight reaches Renewal alone of the Stars'
   five ward spells; Hoarfrost three of Ice's eight harm spells). The words are true now; whether a buff or a freeze should
   grow with them (a longer haste, a longer freeze) is a design choice. No recommendation beyond telling it.

## Seen on the way, not mine to change

- **The king's XP has no line a player reads** saying what pays it; the page pays it for every mode's wave (`main.ts`, with the
  wave's casts counted to four whether or not they hit, and auto-replay's casts counted towards the spell passives' "casts").
  Read, not measured; nothing promised, so nothing broken.
- **Red Sky's "a meteor's blow"** is 110 raw on every foe; the Meteor spell itself, since its crater became a diamond, shows 91
  on its card. The Decree gives more than its words, not less.

## What ran, and what did not (round two)

- `npm test -- fix-paid-king king-first king-spells spells spell- auto-cast auto-replay decree fix-words-spells fix-rules-spells
  king-casts ui-standard rulers ailments-identical nemesis-regression trait-perks`: 289 tests, 289 pass (the recorded fights among
  them; `spells-identity` is matched by `spells`).
- `npm run typecheck`: clean. `npm run web`: built.
- The bot measure: a throwaway script (not kept) on `tools/autoplay.ts` `playArmy`, 30 seeds a cell, the Key Passive put on each
  fight's tree; the old rule's arm run from the branch as it stood before this work.
- Not run: the whole suite; any balance sweep beyond the table above; the King page in a browser at the three phone sizes (the
  one page change is the number in "Respec · N crowns").
- Not built, as decided: the small blows' rounding (4) and the ward and harm passives' reach (5).

## What ran, and what did not (round one)


- `npm test -- fix-paid-king`: 20 tests, 20 pass.
- `npm test -- fix-paid-king king-first fix-words-spells fix-rules-spells decree-explain king-spells spells-identity ui-standard
  rulers king-casts`: 173 tests, 173 pass.
- `npm run typecheck`: clean.
- `npm run web`: built `out/web` (0.794.0).
- Throwaway measures (not kept): each spell with and without its Enhancement, at ranks 1 and 5, with and without a 20% share
  (the numbers in the tables above); the free third cast with too little mana; the respec's and point back's prices by level.
- Not run: the whole suite; any balance sweep; the King page in a browser at the three phone sizes (the one page change is a
  button's words, "Point back" to "Point back · N crowns", in a row that wraps, the same words the spell's card already shows).
- Not checked: the Mage Tower's own line (the castle's branch); the 255 spell passives and the spells' own lines (FIX-WORDS,
  FIX-RULES); saves and migrations as such.
