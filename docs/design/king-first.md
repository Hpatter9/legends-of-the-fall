# King First: the king's spells, levels and the new start (design)

> **Status: approved, being built.** The director passed on the owner's answer (2026-12-02): **go with the recommendations on every open
> question.** The owner will review the choices below; each can still be changed. Built in phases on `claude/king-first-1`, `-2`, ... (section
> 13), each with its note in `docs/notes/king-first-N.md`. Written against main 0.642.0.

## Decisions made (the owner to review)

1. **Three kings to choose from at the start**: the Iron Stag (Steel), the Ash Empress (Fire) and the Sun Viper (Sun); the other five are earned.
2. **The Decree stays** the king's Ultimate: outside the ten spells and the three slots, filled by spilt mana.
3. **Two free Basic spells per school** that give 1 mana back.
4. **One king level for the save**, shared by every king; each king has its own tree.
5. **Auto-replay casts no spells** and no Decree; if replays then lose too often, the replayed tier is made easier rather than casting for the player.
6. **Aiming slows the fight to a quarter**; Settings has "Pause while aiming" instead.
7. **King level cap 30** at launch, 40 when the splits come.
8. **Respec**: free below king level 10, then crowns by level, and one free full reset a week.
9. **The three hero groups**: the Samurai (Samurai, Kunoichi, Archer), the Restless Dead (Shambler, Mummy, Plague Doctor), the Beasts
   (Minotaur, Gorgon, Satyr); the Dead and the Beasts start at hero level 2 if the king's spells do not close their gap.
10. **Other kings are earned** by a short quest each, opened by an army clear; the paid two stay in the Shop.
11. **The three starting schools are built to ten first** (16 new spells), the other five with their kings (29).
12. **Slotted spells can be swapped** any time out of a fight, between waves too.
13. **Old saves' king level** is granted from their progress, up to level 20.
14. (The director) **The fight's spell control sits on the thumb-reach spell button** being built on `claude/thumb-hud` (one button low on the
   screen that fans the spells out; tap or drag to cast): section 4's king's bar keeps the king's face, the Decree ring and the mana, and the
   three spells are that button's nodes. **The opening's attack cutscene stays a placeholder.**

## The short version

- **You choose your king first.** A new save opens on a pick of three kings: the **Iron Stag** (Steel: hold the line), the **Ash Empress**
  (Fire: burn them down) and the **Sun Viper** (Sun: keep them standing). The king fixes the school: every spell you can ever take is of
  that school.
- **Then the keep is attacked** (a stand-in cutscene for now), **then you choose one of three hero groups**, each three heroes of one family:
  **the Samurai** (Samurai, Kunoichi, Archer), **the Restless Dead** (Shambler, Mummy, Plague Doctor) and **the Beasts** (Minotaur,
  Gorgon, Satyr).
- **Three spell slots, cast by your hand only.** No SPELL switch, no auto cast anywhere. To keep casting frequent and worth doing, every
  school has two free **Basic** spells that give a little mana back, the fight starts with more mana, and the bar never wastes mana
  (it already pours the overflow into the king's Decree).
- **Ten spells per school.** You start knowing two; the other eight each need a **king level** *and* a **Mage Tower level** (the tower
  grows from four levels to seven).
- **The king levels up** from waves won, spells cast, first clears and the Daily (and the Weekly Trial, until TRIAL-GONE removed it). Each level gives a **skill point**
  spent on a **Diablo 4 style tree**: learn a spell, rank it up, take its Enhancement, and pick passives and one Key Passive. Later, each
  spell gets its **split**: a choice of two upgrades. The save format has room for the splits from day one.
- **A typical player reaches king level 10 in a week and the cap (30) in about four months**, which matches the heroes' own pace.
- **Kings are no longer picked in Settings.** The other five rulers are won by play: each army milestone opens that ruler's short quest.
  The two paid rulers stay in the Shop.
- **Old saves lose nothing**: they keep their ruler, get king levels for the progress they already have, and are refunded their spell ranks
  as skill points.

---

## 1. Today, in brief

| Part | How it works now (0.642.0) | Where |
| --- | --- | --- |
| Spells | 35 king's spells. Mana starts at 2, fills 0.5 a second (+12% a Mage Tower level), holds 10; what will not fit spills to the Decree meter. Each spell has a mana cost (2 to 7) and a cooldown (6 to 20 s) | `src/sim/spells.ts` |
| Schools | Eight schools, one per free ruler: Steel, Fire, Ice, Storm, Thorns, Stars, Sun, Death, with 4 to 6 spells each; eight spells sit in two schools (Shield, Smite, Meteor Shower, Haste, Blink, Hex, Cleanse, Light Lance). A save always knows its school's first two | `src/sim/schools.ts` |
| Loadout | Four slots: three from the ruler's school and one open slot for any spell known | `schools.ts` |
| Slots open | One at the start (Heal), the second at 3 army stars, the third at 10, the fourth at 20 | `src/sim/spellSlots.ts` (`SLOT_STARS`) |
| Learning | The Mage Tower (4 levels, 80 to 450 crowns, 1 min to 1 hour to build) teaches 26 spells by level; six grand spells come from milestones (army clears); gold and Mythic chests hold scrolls (30% and 60%) | `src/sim/spellSources.ts` |
| Ranks | School marks: one per Mage Tower level and one per army cleared (13 at most). A mark raises a spell to rank 2 (+20% strength, -15% cooldown) or rank 3 (+40%, -30%, and a rider) | `src/sim/spellRanks.ts` |
| Decree | Each ruler's once-a-fight Decree, filled by spilt mana (Stand Fast, Red Sky, Long Winter...) | `src/sim/decrees.ts` |
| Auto | The fight's SPELL switch (on for a new save) casts the equipped spells by a rule-based chooser; auto-replay runs (10 tickets a day) cast the same way. The game has been tuned since 0.292 for a player who casts as well as that chooser | `src/sim/autoCast.ts`, `docs/notes/spells-retune.md` |
| Spellbook | The Spells tab, opened by building the Chapel (200 crowns, at 10 army stars): slot tiles, a card per spell, ranks | `docs/notes/spellbook.md` |
| Rulers | Eight free rulers (Iron Stag the default, Sun Viper, Frost Witch, Ash Empress, Rose Duchess, Moon Oracle, Storm Corsair, Gilded Necromancer), changed for free in Settings and on the castle; two paid ones in the Shop (Ember Sovereign shares Fire, Starlit Empress shares Stars). The ruler sets the school, the Decree, the castle's painted realm (Crown Terrace) and the voice in scenes | `src/rulerRules.ts`, `docs/notes/cosmetics.md`, `crown-terrace.md` |
| Start | The opening cinematic (about 64 s; Knight, Samurai, Archer and the ruler), then a pick of two fixed packs: Sword and Shield (Knight, Samurai, Archer) and Blade and Spell (Peasant, Kunoichi, Fire Wizard). Both clear the Orc Warband in about 1.4 runs | `src/sim/starter.ts`, `docs/notes/starter-king.md`, `opening-v2.md` |
| Tutorial | FIRST-STEPS: coach marks; step 6 holds the fight for the first Heal, step 7 explains the SPELL switch | `docs/notes/first-steps.md` |

**What the numbers say about spells today.** Spells matter a great deal early: a new save clears the first army in about 2 tries with Heal
cast and 8.7 tries with no spells (`spell-slots.md`). Later on, the bot's king does 7% to 23% of the damage and a third to a half of the healing
(`king-spells-design.md`). That is why removing auto cast is the riskiest part of this change (section 12).

**What changes, in one line each:** four slots become three; the open slot goes (every spell is of the king's school); the SPELL switch and
auto cast go; slots no longer open by stars (all three open from the start); learning moves from tower, milestones and scrolls to king
level plus tower; marks become skill points; the ruler is chosen once at the start and others are earned; the starter packs become three
family groups chosen after the king.

---

## 2. Kings and schools

**Recommendation: one school per king, no spell shared between schools, eight schools as today, three kings to choose from at the start.**

| King | Role (as now) | School | Plays like | At the start? |
| --- | --- | --- | --- | --- |
| **Iron Stag** | The Veteran | **Steel** | shields, rallies, walls of pikes: makes the line hold | **Yes** |
| **Ash Empress** | The Conqueror | **Fire** | meteors and burning ground: kills crowds | **Yes** |
| **Sun Viper** | The Seductress | **Sun** | heals, beams and venom: keeps heroes up and bleeds bosses | **Yes** |
| Frost Witch | The Scholar | Ice | freezes, walls and shatters: control | unlocked by play |
| Rose Duchess | The Schemer | Thorns | hexes, snares, poison, charm: weakens | unlocked by play |
| Moon Oracle | The Dreamer | Stars | illusions, blinks, time: tricks | unlocked by play |
| Storm Corsair | The Rogue | Storm | chain lightning, haste, gusts: tempo | unlocked by play |
| Gilded Necromancer | The Eccentric | Death | drains, bone walls, the raised dead | unlocked by play |
| Ember Sovereign (Shop) | The Tyrant King | Fire (as the Ash Empress) | | if bought |
| Starlit Empress (Shop) | The Visionary | Stars (as the Moon Oracle) | | if bought |

All eight schools exist now; **no school is new**. What is new is that each grows to ten spells and owns them alone.

**Why three at the start.** One defender, one destroyer and one healer is a clear first choice that a new player can read, it mirrors the
three hero groups, and every one of the three has a healing or shielding spell in its first two (the first army needs one: section 12).
Five kings left to earn give the long game a reason to come back.

**What makes each king feel different beyond the school** (recommended, in order of value):

1. **A Royal Trait**: one small passive of the king's own, always on, not on the tree (numbers to be measured):

   | King | Royal Trait |
   | --- | --- |
   | Iron Stag | **Old Guard**: heroes in the front row take 8% less damage |
   | Ash Empress | **Scorched Earth**: a burning foe takes 10% more from heroes |
   | Sun Viper | **Serpent's Grace**: the king's heals also lift one ailment |
   | Frost Witch | **Annotated**: the king's spells cool 10% sooner |
   | Rose Duchess | **Pocket of Secrets**: a hexed or poisoned foe strikes 10% weaker |
   | Moon Oracle | **Dreamwalk**: +2 starting mana, and spilt mana fills the Decree 20% faster |
   | Storm Corsair | **Lucky Coin**: every fourth spell refunds half its mana |
   | Gilded Necromancer | **Spectral Companion**: the first hero to fall in a fight rises at once with 20% (once) |

2. **The Decree stays the king's own Ultimate** (as D4's Ultimate skill): not in the ten, not in a slot, one per fight, filled by spilt mana.
3. **The king on the field** (looks only, section 7): the king stands on a dais behind the heroes' rows and plays the ruler art's cast frames as
   each spell goes off.

The paid rulers keep sharing their twin's school and Royal Trait, so buying one is a look, not more power (the no-rarity rule:
`docs/notes/no-rarity.md`).

---

## 3. Ten spells per school

### The shape of every school

Every school has the same shape, so the tree, the unlock table and the tutorial are the same for all eight:

| # | Kind | Mana / cooldown | Unlock |
| --- | --- | --- | --- |
| 1 | **Basic** (harm) | **free**, 5 s; **gives 1 mana back** | known at the start |
| 2 | **Ward** (help: heal or shield) | 3, 8 s | known at the start |
| 3 | Core | 3 to 4 | king level 3, Mage Tower 1 |
| 4 | Basic (second) | free, 5 s, 1 mana back | king level 5, Mage Tower 1 |
| 5 | Core | 4 | king level 8, Mage Tower 2 |
| 6 | Tactic (control or movement) | 3 to 4 | king level 11, Mage Tower 3 |
| 7 | Ward (second) | 4 to 5 | king level 14, Mage Tower 4 |
| 8 | Core (heavy) | 5 | king level 18, Mage Tower 5 |
| 9 | Tactic (second) | 4 to 5 | king level 22, Mage Tower 6 |
| 10 | **Grand** | 7 to 8, 20 s or more | king level 26, Mage Tower 7 |

- **Basics** are D4's resource builders translated: free, on a short cooldown, and each cast puts 1 mana back. They make the king a thing you
  tap every few seconds, which is what a no-auto-cast game needs, without asking the player to save up.
- **The Mage Tower grows from 4 levels to 7**: 80, 160, 280, 450 crowns as now, then 1,000, 2,500 and 6,000, built in 3 h, 8 h and 24 h
  (`BUILD_MS`, as the Barracks' late levels). Levels 1 to 4 keep the mana speed (+12% each); levels 5 to 7 add +1 starting mana each instead,
  so the tower's top does not make mana fill nearly twice as fast. Each level teaches no spell by itself any more; it *opens* the row.
- **A spell needs both**: the king's level (a skill point spent to learn it) and the tower. A spell whose level is met but whose tower is not
  shows "Needs the Mage Tower at level 5" with a button to the tower.

### The lists

`(old)` marks a spell the game already has, kept with its numbers (they were measured in KING-SPELLS batch 6); `(new)` marks one to build.
New spells borrow an old spell's look and sound until their art lands, as batch 4 did (`SPELL_LOOK`). Mana and cooldown are starting numbers
for the balance pass.

**Steel (Iron Stag)**: hold the line.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Shield Bash** (new) | the nearest foe to the tapped tile takes a blow and is stunned 0.5 s | free, 5 s, +1 | Basic |
| 2 | Shield (old) | heroes in a 3x3 gain a shield of 40% of their health for 6 s | 3, 8 s | Ward |
| 3 | Rally (old) | every hero attacks 25% harder for 8 s | 4, 14 s | Core |
| 4 | **Spear Throw** (new) | a spear down the tapped column hits the first foe hard | free, 5 s, +1 | Basic |
| 5 | Battle Cry (old, from Fire) | every hero's skill meter jumps by 40 | 4, 14 s | Core |
| 6 | **Pike Wall** (new) | a wall of pikes three tiles across: it bars the way 6 s and hurts the foes that strike it | 4, 12 s | Tactic |
| 7 | Bulwark (old) | every hero gains a shield of 30% for 6 s | 5, 16 s | Ward |
| 8 | Earthquake (old) | every foe on low ground takes damage | 5, 14 s | Core |
| 9 | **Iron Skin** (new) | the most hurt hero takes half damage for 4 s and cannot be shoved | 4, 14 s | Tactic |
| 10 | **Unbroken** (new) | for 4 s no hero can fall below 1 health | 8, 30 s | Grand |

**Fire (Ash Empress)**: burn them down.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Ember** (new) | a firebolt on the sturdiest foe in a 3x3, which burns | free, 5 s, +1 | Basic |
| 2 | **Hearthfire** (new) | heroes in a 3x3 regain 30% of their health and shake off burns | 3, 8 s | Ward |
| 3 | Meteor (old) | a meteor blasts the foes in a 3x3 | 5, 10 s | Core |
| 4 | **Cinders** (new) | sparks on a 3x3 set every foe in it burning | free, 5 s, +1 | Basic |
| 5 | Wall of Fire (old) | a burning wall three tiles across for 6 s | 4, 12 s | Core |
| 6 | **Flame Leap** (new) | a hero of your choice leaps to the tapped tile and the foes round it burn | 3, 12 s | Tactic |
| 7 | **Phoenix Ash** (new) | a fallen hero in a 3x3 rises with 40%, wreathed in fire that burns its attackers | 5, 20 s | Ward |
| 8 | **Inferno** (new) | the tapped 3x3 erupts after 1 s: a heavy blow, three times on burning foes | 5, 12 s | Core |
| 9 | **Heat Haze** (new) | heroes in a 3x3 slip 30% of blows for 4 s | 4, 14 s | Tactic |
| 10 | Meteor Shower (old) | five meteors round the tapped tile, one after another | 7, 18 s | Grand |

**Sun (Sun Viper)**: keep them standing, bleed the boss.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Sunspark** (new) | a mote of light strikes the nearest foe and heals the hero nearest it for half the harm | free, 5 s, +1 | Basic |
| 2 | Heal (old) | heroes in a 3x3 regain 40% of their health | 3, 6 s | Ward |
| 3 | Venom Fang (old) | the sturdiest foe in a 3x3 takes a bite and three stacks of poison | 3, 8 s | Core |
| 4 | **Viper Strike** (new) | a fang of light on one foe: poison that spreads to its neighbours when it falls | free, 5 s, +1 | Basic |
| 5 | Light Lance (old) | a beam down a whole column hits every foe in it | 4, 9 s | Core |
| 6 | Cleanse (old) | heroes in a 3x3 shake off every ailment and regain 15% | 2, 8 s | Tactic |
| 7 | **Radiance** (new) | every hero regains 6% a second for 6 s | 5, 18 s | Ward |
| 8 | Smite (old, from Steel) | a bolt on the sturdiest foe in a 3x3 for great damage | 3, 8 s | Core |
| 9 | Sunbeam (old) | a beam along the tapped row that burns every foe in it | 4, 9 s | Tactic |
| 10 | **Dawn** (new) | every fallen hero rises with 30%, every hero regains 30% | 8, 40 s | Grand |

**Ice (Frost Witch)**: control.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Ice Shard** (new) | a shard on the sturdiest foe in a 3x3: a blow and a chill | free, 5 s, +1 | Basic |
| 2 | **Frost Armour** (new) | heroes in a 3x3 gain a 35% shield that chills whoever strikes it | 3, 8 s | Ward |
| 3 | Frost Nova (old) | foes in a 3x3 freeze 2 s, then move and strike at half speed | 4, 12 s | Core |
| 4 | **Hail** (new) | hail on a 3x3: a light blow on every foe, chilling | free, 5 s, +1 | Basic |
| 5 | Shatter (old) | a heavy blow on a 3x3, twice as heavy on frozen or chilled foes | 4, 10 s | Core |
| 6 | Ice Wall (old) | a wall of ice three tiles across, 6 s | 3, 12 s | Tactic |
| 7 | **Mending Frost** (new) | heroes in a 3x3 regain 30% and cannot be burnt for 6 s | 4, 10 s | Ward |
| 8 | Deep Freeze (old) | the sturdiest foe in a 3x3 is frozen 4 s and takes 30% more | 4, 12 s | Core |
| 9 | **Glacier** (new) | the tapped row turns to ice: foes on it slide and slow | 4, 14 s | Tactic |
| 10 | **Absolute Zero** (new) | every foe is frozen 3 s; every frozen foe takes a heavy blow when it thaws | 8, 30 s | Grand |

**Storm (Storm Corsair)**: tempo.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Spark** (new) | a spark hits the nearest foe and leaps once | free, 5 s, +1 | Basic |
| 2 | **Squall** (new) | rain on a 3x3: heroes in it regain 8% a second for 5 s | 3, 10 s | Ward |
| 3 | Chain Lightning (old) | lightning hits a foe in a 3x3, then three more | 4, 9 s | Core |
| 4 | **Static** (new) | foes in a 3x3 are shocked: their next blow is weaker | free, 5 s, +1 | Basic |
| 5 | Thunderclap (old) | every foe beside a hero takes a blow and is stunned 1 s | 4, 12 s | Core |
| 6 | Gale (old) | foes in a 3x3 are thrown two tiles back | 3, 10 s | Tactic |
| 7 | **Sea Spray** (new) | every hero gains a 20% shield and walks faster for 5 s | 4, 14 s | Ward |
| 8 | **Ball Lightning** (new) | a ball rolls down the tapped column, striking each foe it passes | 5, 12 s | Core |
| 9 | Haste (old, from Stars) | heroes in a 3x3 act 50% faster for 5 s | 3, 8 s | Tactic |
| 10 | **Eye of the Storm** (new) | for 6 s lightning strikes a foe every half second | 8, 30 s | Grand |

**Thorns (Rose Duchess)**: weaken.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Thorn Dart** (new) | a dart on the sturdiest foe in a 3x3: a blow and one stack of poison | free, 5 s, +1 | Basic |
| 2 | **Rosewater** (new) | heroes in a 3x3 regain 35% of their health | 3, 8 s | Ward |
| 3 | Hex (old) | foes in a 3x3 strike 30% weaker for 8 s | 3, 10 s | Core |
| 4 | **Briar Lash** (new) | a lash along the tapped row: a light blow and a slow | free, 5 s, +1 | Basic |
| 5 | Poison Cloud (old) | a cloud on a 3x3 poisons for 6 s | 4, 12 s | Core |
| 6 | Thorn Snare (old) | foes in a 3x3 are held still 2 s | 3, 12 s | Tactic |
| 7 | **Thorn Mantle** (new) | heroes in a 3x3 gain a 30% shield; foes that strike them are poisoned | 4, 12 s | Ward |
| 8 | **Wilt** (new) | foes in a 3x3 lose their buffs and their shields | 4, 12 s | Core |
| 9 | Charm (old) | the sturdiest foe in a 3x3 (never a boss) fights for you 4 s | 4, 14 s | Tactic |
| 10 | **The Garden's Due** (new) | every poisoned or hexed foe takes all its poison at once, doubled | 7, 24 s | Grand |

(Cleanse moves to Sun, where it fits the Sun Viper's healing.)

**Stars (Moon Oracle)**: tricks.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Moonbeam** (new) | a beam on the sturdiest foe in a 3x3; a little more for each spell cast this fight | free, 5 s, +1 | Basic |
| 2 | Renewal (old) | heroes in a 3x3 regain 8% a second for 8 s | 4, 14 s | Ward |
| 3 | Mirage (old, from Sun) | two decoys rise in a 3x3 and draw the blows | 3, 14 s | Core |
| 4 | **Falling Star** (new) | a small star lands on the tapped tile after 1 s | free, 5 s, +1 | Basic |
| 5 | **Gravity Well** (new) | foes within two tiles of the tapped tile are pulled to its middle | 4, 12 s | Core |
| 6 | Blink (old) | the most hurt hero leaps to the tapped tile, untargetable 1.5 s | 3, 12 s | Tactic |
| 7 | Foresight (old) | heroes in a 3x3 slip from sight 2 s | 3, 12 s | Ward |
| 8 | **Comet** (new) | a comet crosses the board along the tapped row | 5, 12 s | Core |
| 9 | **Time Slip** (new) | every cooldown, the heroes' skills and the king's, moves on 3 s | 5, 20 s | Tactic |
| 10 | **Eclipse** (new) | for 5 s the foes cannot see past one tile: their shooters fall silent | 7, 26 s | Grand |

(The old Meteor Shower, formerly in Stars and Fire, stays Fire's.)

**Death (Gilded Necromancer)**: the raised dead.

| # | Spell | What it does | Mana, cd | Role |
| --- | --- | --- | --- | --- |
| 1 | **Grave Bolt** (new) | a bolt on the sturdiest foe in a 3x3; a foe it fells leaves a wisp that heals the nearest hero | free, 5 s, +1 | Basic |
| 2 | Drain Life (old) | the sturdiest foe in a 3x3 is struck and the most hurt hero heals by the harm | 4, 10 s | Ward |
| 3 | Bone Wall (old) | a wall of bone three tiles across for 8 s | 3, 14 s | Core |
| 4 | **Bone Spear** (new) | a spear down the tapped column, through every foe | free, 5 s, +1 | Basic |
| 5 | Call the Wolves (old, as spectral hounds) | two hounds rise in a 3x3 and fight for you | 5, 20 s | Core |
| 6 | **Death Mark** (new) | the sturdiest foe in a 3x3 takes 25% more from every blow for 6 s | 3, 12 s | Tactic |
| 7 | Resurrect (old) | a fallen hero in a 3x3 rises with half its health | 5, 20 s | Ward |
| 8 | **Corpse Burst** (new) | every fallen foe in a 3x3 bursts, hurting the foes round it | 4, 10 s | Core |
| 9 | Raise Dead (old) | up to two fallen foes in a 3x3 rise as wraiths for you | 5, 20 s | Tactic |
| 10 | **Army of the Dead** (new) | five skeletons rise along your front row for 8 s | 8, 30 s | Grand |

### Counts

- 35 old spells, each in exactly one school now: Steel 5, Fire 3, Sun 6, Ice 4, Storm 4, Thorns 4, Stars 4, Death 5 (35, with Cleanse to Sun, Smite
  to Sun, Battle Cry to Steel, Haste to Storm, Mirage to Stars, Hex to Thorns, Wolves to Death).
- **45 new spells** for all eight schools at ten. The three starting schools need **16** of them (Steel 5, Fire 7, Sun 4); the other five need 29.
- **Recommendation: build the three starting schools to ten first; the other five keep their old spells (4 or 5 each) until their kings are
  earned in a later phase** (section 13). A save on one of those rulers plays a shorter tree until then, with all three slots still fillable.

### What the king starts with

Spells 1 and 2 of the school, both in slots, and the third slot empty until level 3 (about the end of the first day). Every starting school
has a Ward in hand on the first fight, which the first army needs (section 12).

---

## 4. Three slots, cast by hand, no auto cast

**Recommendation: three slots, all open from the start; every spell is cast by a tap; the SPELL switch and the auto-cast chooser go; the
heroes' Auto (their ultimates) stays as it is.**

### The fight HUD at 393x852

The row under the top bar becomes **the king's bar** (it replaces today's spell row, which held the mana bar, the orbs and two Auto switches):

```
┌─────────────────────────────────────────────┐
│ ♥10   Orc Warband · wave 3/15     ⚙  x1  ‖ │  top bar (as now)
├─────────────────────────────────────────────┤
│ (👑)  ▓▓▓▓▓▓▓░░░ 7/10   [◆1] [◆2] [◆3]  AUTO│  the king's bar
│  ring = Decree                               │
├─────────────────────────────────────────────┤
│                                             │
│                 the board                   │
│        ......  king's dais at the back      │
├─────────────────────────────────────────────┤
│ hero rows: face, HP, skill chips, ultimate  │  (as now)
└─────────────────────────────────────────────┘
```

- **The king's face** (52 px, the ruler's painted portrait) at the left, the Decree meter as a ring round it; tap it when the ring is full
  to cast the Decree (today the Decree has its own button).
- **The mana bar** between the face and the orbs, with the spill shown as now ("10/10 +4").
- **Three orbs of 56 px** (today 48), each with its cost; a Basic's orb shows "FREE" and a small "+1". Cooldown as a shade, as now.
- **AUTO** at the right is the heroes' ultimates switch only, as now; its tooltip and the tutorial say it never casts spells.
- No hole for an empty slot: an empty third slot shows a faint "+" that opens the spells page out of a fight.

### Casting and aiming

As now: tap an orb then a tile, or drag the orb onto the board; spells with no target cast on the tap. Two additions:

- **Aiming slows the fight**: while an orb is picked, the fight runs at a quarter speed until the cast lands or is cancelled (a tap on the orb
  again or on the empty edge). The page only changes how many 100 ms ticks it runs a frame, so the simulation stays deterministic and the
  cast goes into the fight's log as now (`orders.ts`).
- **Settings, "Pause while aiming"** (off by default; on for reduced motion and for players who want it): the fight stops entirely while
  aiming. This is the accessibility answer for players who cannot aim at speed.

### Pacing: enough mana to matter

The aim is a cast every 4 to 6 seconds in a typical 30 s wave, about half of them free Basics.

| Knob | Now | Proposed | Why |
| --- | --- | --- | --- |
| Starting mana | 2 | **4** (+1 for Mage Tower 5, 6, 7) | the first Core spell is in hand when the foes close |
| Mana a second | 0.5 | 0.5 (Mage Tower +12% a level, levels 1 to 4) | unchanged: Basics add the rest |
| Basics | none | free, 5 s cooldown, **+1 mana** | the king has something to do every few seconds |
| Mana cap | 10, spill to the Decree | as now | nothing wasted for a player who waits |

In a 30 s wave that is 4 + 15 = 19 mana from the bar plus up to 6 from Basics: four to six Core or Ward spells and five or six Basics, if the
player taps them all. A player who taps less gets their Decree sooner, because the spill feeds it.

### Auto-replay and replays

- **Auto-replay runs (the ten tickets a day) cast no spells and no Decree.** The owner's rule is no auto cast; the replays are of tiers the
  player has already cleared, so they stay winnable, and section 12 measures by how much. They still play the heroes' ultimates on Auto, as now.
- King XP from an auto-replayed wave is a third of a hand-played one (section 6), so playing by hand is worth it without making replays useless.
- The fight log already keeps a tap's cast as an order, so any replay of a recorded fight plays the player's casts back exactly.
- If the measure shows replays falling too often, the fallback is cheaper replay tiers, not casting (open question 5).

### Removing auto cast cleanly

- `Meta.spellAuto` and `Battle.autoSpells` stop being read; `autoCast.ts` stays only for the balance tools' bot (section 12), renamed as the bot's.
- First-steps step 7 ("Spells on Auto") is replaced by "Free spells": "Your Basic spell costs nothing and gives mana back. Tap it often."
- The tips that mention Auto spells (`first-steps`, the spellbook's tip, the ultimates' tip) are reworded.

---

## 5. A Diablo 4 style skill tree

### How Diablo 4's tree works (in brief)

- **Points:** a skill point at each character level, and more from Renown (exploring and finishing the world's side content), about 58 in all.
- **Clusters by tier:** Basic, Core, then Defensive, Utility, Mastery, Ultimate and a Key Passive at the far end. A cluster opens once enough
  points are spent in the tree overall (the deeper the cluster, the more points needed).
- **An active skill node** takes one point to learn and more for ranks (up to 5, each a little stronger). Once learnt, **an Enhancement** node
  beside it (one point) adds a rider. After the Enhancement, **a choice of two upgrades** (one point, only one of the two): the build-defining
  "splits".
- **Passives** sit between the skills, each up to 3 ranks. **One Key Passive** is chosen at the end: a big rule-changer.
- **Six skill slots** on the bar; only slotted skills are used, so points beyond those are spent on passives.
- **Respec** any time: refund a node, or the whole tree, for gold, dearer at higher levels.

### Our version

**Points.** One skill point a king level from level 2 (29 at the cap of 30), and **one for each army's first Normal clear** (9: our Renown). 38 at
most, against more than 70 points of nodes, so a player must choose.

**The tree's layout** is ten spells in four bands left to right (the sideways scroll of section 10), with passives between:

| Band | Spells (by #) | Passives | Opens |
| --- | --- | --- | --- |
| **Basic** | 1, 4 | two (3 ranks each) | from the start |
| **Core** | 3, 5, 8 | two (3 ranks each) | the spells by their own king level and tower; the passives at 6 points spent |
| **Tactic and Ward** | 2, 6, 7, 9 | two (3 ranks each) | the passives at 14 points spent |
| **Grand** | 10 | **Key Passive: one of two** | the Key Passive at 24 points spent |

The spells' own gates are king level and Mage Tower (section 3), which do D4's "points spent" job for them; the points-spent gates are kept
only for the passives and the Key Passive, where they make the player commit.

**A spell's nodes (the first version):**

| Node | Cost | What it does |
| --- | --- | --- |
| **Learn** | 1 point (free for spells 1 and 2) | the spell can go in a slot |
| **Ranks 2 to 5** | 1 point each | +12% strength (damage, heals, shields) and -6% cooldown each: rank 5 is +48% and -24% |
| **Enhancement** | 1 point, needs rank 2 | the spell's rider: for the 35 old spells, today's rank-3 rider (`RIDERS`); the new spells get one each |
| *Split* (later) | 1 point, needs the Enhancement | one of two upgrades; the other is shut until a respec |

A fully built spell is 1 + 4 + 1 = 6 points (7 with its split). Three slotted spells fully built cost 18; that leaves about 20 for learning the
rest and the passives. Ranks keep the might rule (`kingMight`): damage still grows with the foes.

**Passives (each school six, plus a Key Passive of two):** examples for Steel; each school gets its own set in the build.

| Passive | Ranks | Each rank |
| --- | --- | --- |
| Drillmaster (Basic) | 3 | Basics cool 0.3 s sooner |
| Quartermaster (Basic) | 3 | Basics give +0.2 mana more |
| Oathbound (Core) | 3 | Rally and Battle Cry last 1 s longer |
| Iron Will (Core) | 3 | shields from the king's spells 5% stronger |
| Shield Wall (Tactic) | 3 | walls the king raises last 1 s longer |
| Field Surgeon (Ward) | 3 | a shield also heals 3% of health |
| **Key: The Old Guard Holds** | 1 | while any hero has a king's shield, every hero deals 10% more |
| **Key: Steel Tempered** | 1 | every third Steel spell costs no mana |

**Respec.**
- **Free while the king is below level 10** (the first week), so a new player can try anything.
- After that: **one node** is refunded for 20 crowns per king level; **the whole tree** for 10 times that. **One free full reset a week**
  (Monday, Mountain time: `src/weekClock.ts`, once the Weekly Trial's clock).
- Changing **which spells are slotted** is always free, out of a fight, including between waves of a run.
- Each king keeps **its own** allocation (the level is shared: section 6), so switching king never costs a respec.

### Room for the splits later

The save keeps the tree as `king.trees[kingId] = { nodes: { [spellId]: { r: 1..5, e?: true, s?: 'a' | 'b' } }, passives: { [id]: 1..3 }, key?: id }`.
`s` exists from the start and is unused, so adding the splits is new data (two upgrade definitions per spell, `SPLITS[id] = [a, b]`) and a
new node on the page, with no save migration. When the splits come, the king's cap rises (to 40 is the suggestion) so the extra ten points
have levels to come from: "keep levelling and unlock more upgrades", as the owner put it.

---

## 6. Levelling the king

### The options

| Source | Pros | Cons |
| --- | --- | --- |
| **Waves won** | steady; every kind of play counts; easy to model | rewards hero power as much as the king's |
| **Spells cast** (that hit or help) | rewards exactly the new skill; makes hand casting pay | spam risk, so it needs a cap a wave |
| **Army first clears and stars** | big, memorable lumps at milestones | lumpy; nothing between milestones |
| **Daily and Weekly Trial** | a reason to come back each day and week | daily-chore feeling if it is the main source |
| **Crowns** (buy XP) | a crown sink | crowns are plentiful late (15 to 20 thousand a day), so it would skip the system; it feels pay-to-win |
| **A king-only quest line** | story; ties to the new kings' unlocks | content to write; a one-off |
| **Hall of Heroes** | already exists | it is the heroes' system; mixing the two muddles both |

### Recommended mix

- **Waves won by hand:** 4 XP a wave, times the tier (Normal 1, Hard 1.5, Elite 2, Legendary 2.5, Mythic 3); a boss's wave 5 times that.
- **Spells cast:** 1 XP for each cast that hit a foe or helped a hero, **at most 4 a wave** (so about 2 a wave on average).
- **Auto-replayed waves:** a third of a hand wave's XP, no cast XP.
- **First clears:** 100 XP for each army's first Normal clear (and its skill point), 150 for a first Hard clear.
- **The Daily:** 25 XP times the tier; **the Weekly Trial:** 120 XP for the week's best (the Trial is gone, TRIAL-GONE).
- **Later:** each new king's quest (section 8) pays a lump on completion; no crowns-for-XP.

**The curve:** the XP from level L to L+1 is `30 x L + 3 x L^2.4` (33 for the first level, about 1,050 at level 10, 4,600 at 20, 10,600 at 29),
100,700 XP to the cap of 30.

### The pace (modelled)

A small model in the style of `npm run unlock-pace` (its milestone days: Normal clears on days 1, 4, 8, 13, 19, 26, 34, 43, 53; Hard from day
12; its typical day of 3 runs by hand and 10 auto-replays, light 2 and 4, heavy 6 and 14; the Daily at a 70% clear rate). King level by day:

| Day | 1 | 2 | 3 | 7 | 14 | 30 | 60 | 90 | 120 | 150 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Light | 4 | 5 | 6 | 8 | 11 | 15 | 19 | 23 | 25 | 27 |
| **Typical** | **4** | **6** | **7** | **10** | **13** | **18** | **23** | **27** | **30** | 30 |
| Heavy | 5 | 7 | 8 | 12 | 15 | 21 | 27 | 30 | 30 | 30 |

So for a typical player: spells 3 and 4 on day 1, spell 5 on day 3, spell 6 by the end of the first week, spell 7 in the second week, spell 8
in the first month, spell 9 in the second, and the Grand spell in the third month (their Mage Tower levels come sooner: tower 7 costs about
a day's crowns by the second month). For comparison the heroes reach level 10 on day 2, 20 on day 7 and 30 on day 23 (`docs/notes/difficulty.md`):
the king runs slower than the heroes on purpose, so it stays a long goal. The first build phase adds `tools/king-pace/` to measure this with
the real `fightXp`-style rules and real runs rather than the sketch.

---

## 7. More focus on the king

Ranked by what each gives for its cost:

1. **The king's bar in the fight** (section 4): the face, the Decree ring and the orbs together. Cheap and seen every fight. **First.**
2. **The King page** (section 10): level, XP bar, points, Royal Trait, the slots and the tree, reached from a new **King** tab (the Spells tab
   renamed) and from the king on the camp. **First**, with the tree.
3. **The king on the field** (looks only): a dais at the back edge of the board behind the deploy rows; the ruler's standing frames, playing
   *cast* when a spell goes off and *command* for the Decree. Every ruler already has these frames (`RULER_ACTIONS`). **Second phase.**
4. **King's level and face on the camp**: the castle already shows the ruler on the throne (Crown Terrace); add the level badge and a glow
   when a point is unspent. **Second phase.**
5. **King's moments**: a short cutscene the first time each new spell is learnt (the ruler and the spell's emblem), a level-up plate in the run's
   recap ("King level 8 · a point to spend"), and the king's own line when the Decree is cast (the Decree voices exist). **Third phase.**
6. **The keep under attack and king-led story beats** (the onboarding cutscene, and each ruler's unlock quest). **With the unlocks.**
7. **Regalia** (king gear: crown, sceptre, mantle, each a small bonus to the school): a whole new gear line, best left until the tree has settled.
   **Later, if at all.**

---

## 8. Unlocking other kings and queens

**Recommendation: each locked ruler is earned through a short quest that opens at an army milestone; the paid two stay in the Shop.**

| Ruler | The quest opens when you... | About (typical) | The quest |
| --- | --- | --- | --- |
| Gilded Necromancer | clear the Undead Legion | day 4 | "The Gilded Debt": three fights in the tavern's quest system (`questBattles`), then the ruler's arrival scene |
| Frost Witch | clear the Wildwood | day 13 | "The Annotated Winter" |
| Rose Duchess | clear the Labyrinth | day 19 | "A Rose by Any Other Name" |
| Storm Corsair | clear the Ogre Clans | day 26 | "The Lucky Coin" |
| Moon Oracle | clear the Yokai Night Parade | day 43 | "Written in the Stars" |
| Ember Sovereign, Starlit Empress | bought in the Shop, as now | | owned by entitlement (`PAID_RULERS`) |

- Why quests rather than a plain milestone: each unlock is a small story moment for the king (section 7), and the quest system, its battles
  and its cards already exist.
- Why these armies: the theme fits (the Necromancer and the Undead, the Witch and the winter wood) and the days spread the five unlocks over
  the first two months.
- A ruler earned is chosen on the King page, among the kings owned; **Settings and the castle no longer offer a ruler picker**.

### Saves that already own or picked a ruler

- **The ruler a save has now stays its king**, whatever it is (paid ones included).
- **Every old save gets the three starting kings** as well.
- **Any ruler whose milestone the save has already passed is granted at once**, with its quest offered as optional story (it pays its XP lump
  but no longer unlocks anything).
- The paid rulers stay owned by their entitlement, as now.

---

## 9. The new start

**Order:** the title, then **choose your king** (three), then **the keep attacked** (a stand-in cutscene), then **choose your heroes** (three
groups), then the first fight with the coach marks.

1. **Choose your king.** A full-page standard ornate menu: three painted rulers side by side as tall cards (sideways swipe at 360 wide); each
   with the school's name, one line ("Steel: shields and rallies, to make the line hold"), the Royal Trait and the two starting spells' emblems.
   "Choose" under each.
2. **The keep attacked** (the placeholder): the opening's existing shots re-cut with the chosen ruler: the Outer Marches title card, the ruler
   and the court goat, the warlord crashing in; it ends on the ruler's line "To me! Who will stand with the crown?" into the group pick. The
   opening's trio shots move after the pick, played with the group chosen (`OPENING_TRIO` becomes the pick). The full scene is for later.
3. **Choose your heroes.** The same page as today's pick (`FIXED_PACKS`), three cards instead of two.

### The three groups

All nine heroes are plain heroes a player can also pull later; none is earned by content (the Werewolf and the Reaper are, so they are left
out), and none is in two groups. Each group is one family, a front, something to hit hard, and something at the back:

| Group | Heroes (role) | The family's bonus at 3 | How it plays |
| --- | --- | --- | --- |
| **The Samurai** ("Steel and discipline") | **Samurai** (blade, the front), **Kunoichi** (trickster striker), **Archer** (marksman, the back) | Samurai 3, *Way of the Duel*: a Samurai that fells a foe alone gains a second of haste | fast and sharp: crits early, quick kills; fragile if the line breaks |
| **The Restless Dead** ("They do not stay down") | **Shambler** (warden, the front), **Mummy** (warden, the front), **Plague Doctor** (arcanist, the back) | Undead 3, *Grave Rot*: a foe slain near the Undead bursts and poisons its neighbours (and *Death's Door* at 2) | slow and stubborn: two walls that cheat death, poison that spreads |
| **The Beasts** ("Horn, fang and hoof") | **Minotaur** (beast, the front), **Gorgon** (beast, shooter), **Satyr** (beast, support) | Beast 3, *Primal Roar*: the first time foes close on a Beast each wave, they flee for 2 s (and *Pack Instinct* at 2) | brawlers that stay close: hit harder together, scatter the first rush |

The Samurai group keeps three of today's starting heroes (the Knight and the Peasant, the two Knightly front-liners, go back to the pool), so
the opening's trio barely changes. "Beast" is a class trait, not an origin: the Minotaur, the Gorgon and the Satyr come from three origins
but are one family to the eye (monsters), and their shared trait works as a family's does.

**Are they balanced?** Each was played on the first army as today's packs were (`node tools/starter-packs/run.mjs`, a fresh save at level 1,
no castle, the Orc Warband's Normal tier as the autoplay plays it, heroes only, no spells). The numbers, and the two current packs for
comparison, are below; the target is today's packs' "about 1.4 runs to a first clear".

Measured 2026-12-02 on main 0.642.0, 60 saves a group (`SAVES=60 node tools/starter-packs/run.mjs ...`):

| Group | Mean waves won, first run (of 15) | Cleared on the first run | Runs to a first clear | Hero level then |
| --- | --- | --- | --- | --- |
| Today: Sword and Shield (Knight, Samurai, Archer) | 13.9 | 33% | 1.7 | 10.0 |
| Today: Blade and Spell (Peasant, Kunoichi, Fire Wizard) | 14.5 | 67% | 1.4 | 9.2 |
| **The Samurai** (Samurai, Kunoichi, Archer) | 14.7 | 67% | **1.3** | 9.0 |
| **The Restless Dead** (Shambler, Mummy, Plague Doctor) | 13.1 | 2% | **2.0** | 10.8 |
| **The Beasts** (Minotaur, Gorgon, Satyr) | 11.8 | 0% | **2.1** | 10.8 |
| (tried) Minotaur, Astral Sphinx, Gorgon | 13.7 | 18% | 2.0 | 10.6 |

All three win the first five waves every time; every save clears within a few runs. **The Samurai are as strong as today's packs; the Dead and
the Beasts are a little weaker** (about two runs to a first clear rather than one and a half, and the first run falls at the warlord almost
always). The Astral Sphinx in place of the Satyr helps the Beasts a little on the first run but not to a clear, and is a less plain hero, so
the Satyr stays. These runs cast no spells; the king's Ward spell in hand (section 3) narrows every group's gap, so the measure is repeated in
build phase 4 with the starting kings. **If the gap remains, the fix is the groups' own, not the Samurai's**: the Dead and the Beasts start at
hero level 2, retuned until each is within 0.3 runs of the others (open question 9).

**Against the starter's rules today** (`docs/notes/starter-king.md`): each group has a front-liner, a striker or second front, and a back-liner;
all are plain, pullable heroes; the back-liners are of different classes (marksman, arcanist, support). One rule changes: the groups are of one
family by design, which today's packs were not. `test/starter.test.ts` will be updated to the owner's new rule (three groups, one family each).

---

## 10. The new spells menu (the King page)

**Upright, no vertical scroll: everything but the tree fits on the screen; the tree scrolls sideways.** Built with the standard ornate
menu (`ornateMenu`, `menuSection`, `menuWell`, `menuFoot`), a full page with "‹ Back".

At 393x852 (heights in px, the page under the top bar):

```
┌──────────────────────────────────────────────┐
│ ‹ Back                 The King               │  44  ornate header
├──────────────────────────────────────────────┤
│ ┌────┐ IRON STAG · Steel           Lv 12      │
│ │face│ ▓▓▓▓▓▓▓▓░░░░ 640 / 1,370 XP            │ 112  the king's plate
│ │    │ Old Guard: front row takes 8% less     │
│ └────┘ ◆ 3 points to spend       [Change king]│
├──────────────────────────────────────────────┤
│   [ Rally ]     [ Shield ]     [  +  ]        │  96  the three slots (72 px emblems)
│   Rank 3        Rank 2 · E     empty          │
├──────────────────────────────────────────────┤
│ BASIC ─────── CORE ─────────── TACTIC & WARD ─│
│  ◆ ── ◆        ◆ ── ◆ ── ◆       ◆ ── ◆ ── ...│ 380  the tree: a painted band that scrolls
│  │    │        │    │    │       │            │      sideways; spell nodes 64 px, passives 44 px,
│  ○    ○        ○    ○            ○            │      a dot rail shows where you are
│ • • ○ • ─────────────────────────────────────│
├──────────────────────────────────────────────┤
│ the picked node: name, words, rank 2 → 3,     │ 150  the detail well (menuWell)
│ cost, needs; [Learn] [Rank up] [Put in slot]  │
├──────────────────────────────────────────────┤
│ Respec · free until king level 10     Close  │  44  menuFoot
└──────────────────────────────────────────────┘
```

That is 826 px of 852 with the top bar; at 360x780 the tree band shrinks to 320 and the plate to 96; at 412x915 the tree band grows.

- **The tree** runs left to right in its four bands; each spell is a round emblem with its Enhancement as a small diamond below it (and later
  its split as two small diamonds below that); passives are smaller round stones between. Lines between nodes light when the path is open.
  A locked spell shows its padlock and two little chips: "Lv 14" and a tower icon "4". Sideways scrolling by finger, with snap to each band, and
  the band names along the top as tabs that jump to it.
- **The detail well** shows whatever was tapped: the spell's words and numbers now and at the next rank, its mana and cooldown, what it needs,
  and the actions. "Put in slot" then a tap on a slot, or drag an emblem onto a slot.
- **"Change king"** opens a standard card of the kings owned (and the locked ones, greyed, with "Clear the Wildwood to begin her quest").
- Reduced motion: the band snaps without the glide; lines light without the pulse.

### Art it needs

- **The 45 new spell emblems** (one sheet per school), as the batch 5 emblems.
- **The 45 new spells' cast and impact sheets** (for later; they borrow old looks until then).
- **The tree's band**: a painted parchment and stone band, tileable sideways, one per school's colour.
- **The node frames**: spell, Enhancement, split, passive, Key Passive; each locked, open, learnt and maxed.
- **The king's plate**: a frame for the king's face, the level badge, the XP bar.
- **The three king cards** for the first pick (the rulers' existing portraits in a tall frame).
- **The group cards' crests**: three family crests (Samurai, Restless Dead, Beasts).

The ChatGPT prompts are in [docs/notes/king-first-art-prompts.md](../notes/king-first-art-prompts.md). Until the art lands the page uses the
existing emblems, the ornate menu's frames and plain stand-ins.

---

## 11. Save migration

A save is moved once, on load, the first time it meets the new version (`readKing` beside `readLoadout`), and nothing is taken away for good.

| Old | New |
| --- | --- |
| The ruler (Settings) | the save's **king**, now in the save itself (`Meta.king.id`), not a page setting; the three starting kings and any ruler whose milestone is passed are owned |
| Known spells (`spellbook.owned`) | spells of the king's school stay learnt, **free** (no point spent); a spell of another school is kept on the list so it comes back if the save later takes that king |
| Ranks (marks spent) | **refunded as skill points**, plus each rank-3 spell gets its Enhancement free; the marks themselves go |
| Slots (1 to 4) and the open slot | the **three** best of what was equipped that are in the school, in cast order; an empty slot is filled from the school's known spells; the open slot is dropped (it named a spell of any school) |
| Mage Tower level 0 to 4 | kept; levels 5 to 7 are new to build |
| Chapel | kept with its Vigil and Last Rites; it **no longer gates the spells**: the King page opens from the start |
| Auto spells (`spellAuto`) | dropped |
| **King level** | **granted from the progress the save already has**: the XP the model gives for its armies cleared (their first clears and a share of the waves) and its days played, capped at level 20, so a veteran starts with real choices to make |
| Scrolls in chests | no longer drop; a scroll already in a stash becomes 50 king XP |

**Why fair:** every spell a save has paid for in marks comes back as points; nobody loses their ruler; the open slot was the one thing a
fourth slot gave, and the third Ward per school covers its usual use (Heal). The one real loss is a spell of another school (for example Heal
under the Iron Stag): it can be had again by taking that school's king.

---

## 12. Balance

### What the change does

- **No auto cast** is the big one. Since 0.292 the game has been tuned for a player who casts as well as the chooser in `autoCast.ts`
  (`spells-retune.md`), and batch 6 tuned the armies to the Iron Stag's school with ranks and the Decree. A player who casts less than that
  will find every army harder; a player who casts nothing meets the old walls (the first army: 8.7 tries without spells, against about 2 with Heal).
- **Three slots instead of four** costs the late game a spell; the open slot's Heal mattered most.
- **Free Basics and more starting mana** push the other way.
- **Auto-replays without spells** lose some clears of tiers the player has beaten.

### How to measure (with the tools there are)

1. **A hand-casting bot.** `tools/autoplay.ts` casts as the chooser does. Add two knobs: `BOT_REACT=ms` (it only casts this long after the spell
   is ready and worth it: a human's delay) and `BOT_CASTS=n` (at most n casts a wave). "A good player" is 1.5 s and 4, "a casual player" 4 s and 2.
2. **The first hour:** `node tools/first-hour/pace.mjs --saves 40` for each starting king and each group (9 pairs), target about 2 to 3 tries on the
   Orc Warband for the casual bot.
3. **The armies:** `node tools/spells-retune/run.mjs cell ...` and `CLIMB_ARMIES=9 npm run balance -- --no-tables --climb --saves 20 --new-save`
   with each bot, against the yardstick in `king-spells-b6.md`. Target: the good bot within a try of today's numbers; the casual bot no more than
   1.5 times today's tries.
4. **The deep tiers:** `npm run balance -- --no-tables --deep --tiers-at 0 --levels 30,60,100 --talents` with each bot and the three starting kings.
5. **Auto-replay:** the same cells with `BOT_SPELLS=0` on the tiers already cleared: the share of replays won. Target 90% or more.
6. **The Daily:** as its note says (the Trial and `npm run trial-rate` are gone, TRIAL-GONE).
7. **The king's pace:** `tools/king-pace/` (new), the real curve and sources, against section 6's table.

**The knobs, if it is too hard:** the armies' `answer` and the tiers' multipliers (as `spells-retune.md` used), the starting mana, the
Basics' mana back, the Ward spells' strength. Retune to the casual bot first, then check the good bot is not walking through.

---

## 13. Build phases

Each phase ships on its own.

| Phase | What | Touches |
| --- | --- | --- |
| **1. Hand casting** | The SPELL switch and auto cast go; the king's bar (face, Decree ring, 56 px orbs); aiming slows the fight; "Pause while aiming"; starting mana 4; the hand-casting bot and the re-measure (section 12) | `autoCast.ts` (bot only), `fightHud.ts` / `fightHud.css`, `main.ts`, `settings.ts`, `spells.ts`, `firstStepsRules.ts`, `tools/autoplay.ts`, tests |
| **2. Ten spells for the three starting schools** | Unique schools (each spell in one), the 16 new spells of Steel, Fire and Sun (borrowed looks), Basics with mana back, three slots, the open slot gone, the Mage Tower to 7 | `spells.ts`, `schools.ts`, `spellSlots.ts` (retired), `castle.ts`, `spellSources.ts`, `decrees.ts`, `kingArt.ts`, tests |
| **3. King level and the tree** | `Meta.king` (id, xp, trees), XP sources, points, the tree's nodes (learn, ranks 2 to 5, Enhancement, passives, Key Passive), respec; the King page (sideways tree); the migration; `tools/king-pace/` | new `src/sim/king.ts`, `kingTree.ts`, `src/kingView.ts`, `meta.ts`, `spellRanks.ts` (retired), `spellbook` page replaced, tests |
| **4. King first** | The king pick, the stand-in cutscene, the three groups, the ruler picker out of Settings and the castle, kings owned; the tutorial's steps | `starter.ts`, `src/starter.ts`, `sceneScripts.ts` (`opening`), `rulerRules.ts`, `settings.ts`, `castle.ts`, `firstSteps*`, tests |
| **5. Earning the other kings** | The five quests and their arrival scenes; the other five schools to ten (29 new spells) | `questData`, `questBattles`, `sceneScripts.ts`, `spells.ts`, `schools.ts` |
| **6. The king's presence** | The king on the field (looks), the camp's badge, learning and level-up moments, the new spells' own art as it lands | `boardView.ts`, `unitView.ts`, castle view, `fx.ts`, `kingArt.ts` |
| **7. The splits** | Two upgrades per spell (`SPLITS`), the cap to 40 | `kingTree.ts`, the King page |

Phases 1 and 2 can ship to the current Spells page before the King page exists; phase 3 is the largest.

---

## 14. Open questions for the owner

1. **How many kings to choose from at the start?** *Recommended: three (Iron Stag, Ash Empress, Sun Viper): a defender, a destroyer and a
   healer; the other five are earned.*
2. **Is the Decree kept as the king's Ultimate, outside the ten spells and the three slots?** *Recommended: yes; it is filled by spilt mana and
   gives the king one big moment a fight.*
3. **Free Basic spells that give mana back** (two of the ten in every school)? *Recommended: yes; without auto cast they keep the king
   busy and the mana flowing.*
4. **Is the king's level shared by all kings (the crown levels), with each king its own tree?** *Recommended: shared, so a newly earned
   king is not back at level 1.*
5. **Auto-replay casts no spells at all?** *Recommended: yes, as the no-auto-cast rule says; if replays then lose too often, make the
   replayed tier easier rather than casting for the player.*
6. **Aiming slows the fight to a quarter**, with a Settings switch to pause instead? *Recommended: yes.*
7. **The king's level cap at launch?** *Recommended: 30 (about four months for a typical player), raised to 40 with the splits.*
8. **Respec:** *Recommended: free below king level 10, then crowns by level, and one free full reset a week.*
9. **The three hero groups**: the Samurai (Samurai, Kunoichi, Archer), the Restless Dead (Shambler, Mummy, Plague Doctor), the Beasts
   (Minotaur, Gorgon, Satyr)? *Recommended: yes. The Samurai match today's packs (1.3 runs to a first clear); the Dead and the Beasts take about 2, so if the king's
   starting spells do not close that gap they start at hero level 2 (section 9).*
10. **How the other kings are earned:** *Recommended: a short quest for each, opened by an army clear (section 8); the paid two stay in the Shop.*
11. **Build the three starting schools to ten first, the other five with their unlocks?** *Recommended: yes (16 new spells first, 29 later).*
12. **Should spells be swappable between waves of a run?** *Recommended: yes, out of a fight at any time.*
13. **Old saves' king level:** *Recommended: granted from their progress, up to level 20.*

---

## The owner's words

"Spells - let's revamp the spell system. I don't want to allow auto cast anymore. This will add a little more strategy. Only 3 spells total.
I like the idea of a spell school but let's do it so you pick your king, that picks your school, and all of your available skills are of that
spell school. You level your king up - let's work through good ways to level them up - and that unlocks more spells, but you need the mage
tower built up for more spells to become available even with the level requirement met. Let's have 10 spells per school for now. Later on I
want to add splits to the spells so you can keep leveling up and unlocking more upgrades for spells. I want this system to work like Diablo 4
skills do. This will be a big change so let's work through it. I also want the spells menu to look different. If we have to scroll, we scroll
sideways. You pick your king as the first thing you do. Then we'll have to have a cut scene with them getting attacked or something (we'll
work on this later) then you get to pick a group of heroes to help you out. Let's have 3 groups of set heroes available. Those are
predetermined like they are now. Change the groups up from what we have to three new ones. I want the three in each group to come from one
family like 3 undead, 3 samurai, 3 monsters. Something like that. With the spells revamp, I want the game to have more focus on the king. We
can work this out as we go. Oh and new kings/queens can't be selected from the menu anymore. We'll have to add other ways to unlock them."
