# Spell passives (KING-FIRST 9), for review

The owner's ask: "The passives should be more like a node that opens when the skill is clicked, and the three options are there to choose.
Each passive has a level requirement, so just unlocking the spell doesn't unlock the passives; they take more levels and use. Create 3
passives per spell and make sure the passives are unique, interesting and change the spell drastically."

This is the full table for review before anything is built: the rules, then the 240 passives (80 spells, 8 schools, 3 each).

## The rules

- **The node.** Tapping a spell on the King page opens its node: its rank and Enhancement as now, then its three passives side by side. One
  of the three (or none) is chosen for that spell; the choice is free and may be changed at any time outside a fight. The three are
  alternatives: each is a different way to play the spell, never a plain step up.
- **Earned, not bought.** A spell's passives cost no points. Each unlocks by the king's level **and** by casting that spell:

  | Passive | King level | Casts of a basic (free, 5 s) | Casts of a core spell | Casts of a grand spell (the tenth, 24 to 40 s) |
  | --- | --- | --- | --- | --- |
  | I | the spell's learn level + 3 | 40 | 25 | 8 |
  | II | the spell's learn level + 6 | 120 | 75 | 24 |
  | III | the spell's learn level + 10 | 240 | 150 | 48 |

  The learn levels are the tree's rows (1, 1, 3, 5, 8, 11, 14, 18, 22, 26) and the level is capped at the king's cap (30), so the late
  spells' third passive asks for the cap and is earned by casts. The pace: a casual hand-caster casts about two spells a wave, three runs a
  day by hand (auto-replays cast none), so a slotted core spell sees about 30 casts a day: its first passive in a day, its second in about
  three, its third in about a week; a basic about the same, a grand spell a little slower. A locked passive shows its progress: "King
  level 14 · 38/75 casts".
- **What counts as a cast:** every cast by hand in any fight that pays king XP (army waves, the Daily, the Trial, quest battles); a free cast from "every third spell" counts; the Decree does not. Kept per spell on the king's record.
- **Old saves:** casts count from the update. To be fair to a long-time player, a save that already knows a spell is credited with its
  first passive's casts for it (its level still applies); the second and third are earned by use.
- **School passives and Key Passives stay as they are.** None duplicates a spell passive: the school nodes are plain cost and strength
  steps (a basic's cooldown and mana, every cooldown, wards, harm, the starting mana) and the Key Passives "every third spell free" and
  "+20%". The skill points still buy ranks, Enhancements and the school nodes. The splits planned as phase 7 (`SPLITS`) are folded into
  this: the passives are the spells' splits.
- **Fair.** Each passive trades something for what it gives (reach for strength, now for later, one target for many, mana for health...),
  measured: with each passive active in turn, the good and the casual bots, no passive above its siblings by more than a try.
- **The build** (each phase with its tests, a balance check, shots of the node at the three phones): the three starting schools first (Steel,
  Fire, Sun: 90 passives), then Ice, Storm and Thorns, then Stars and Death. Every passive has its effect in the fight (deterministic, from
  the fight's own stream), its look (the Blender effects reused and recombined; truly new art to `docs/art-needed.md`) and its words in the
  node.

## Steel (the Iron Stag)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Shield Bash | **Shield Charge**: no stun; the foe is knocked two tiles back, and the foes beside where it lands are stunned 1 s | **Bash and Hold**: no stun; a heavier blow, and the foe is taunted to your nearest hero for 3 s | **Ricochet Shield**: the shield bounces to two more foes nearby, each blow half as heavy, no stun |
| Shield | **Shatter Guard**: when a shield breaks it bursts, striking the foes beside the hero for 60% of what it was worth | **Shared Shield**: one pool of shield for the 3x3's heroes, worth 40% of each; any of them draws on it | **Standing Guard**: the shields are worth 20% but last until broken |
| Rally | **Rally to Me**: only the hero with the most heroes round it and those within two tiles of it, but 45% harder | **Last Stand Rally**: 10% harder, and 20% more for every hero who has fallen this wave | **Rolling Rally**: 40% harder for 4 s on your hardest-hitting hero, passing to whoever lands a killing blow and renewing each time |
| Spear Throw | **Piercing Spear**: passes through every foe in the column, half as heavy on each | **Pinning Spear**: the foe struck is pinned to its tile for 2 s (it may still strike) | **Spear Volley**: three spears, down the tapped column and the two beside it, each a third as heavy |
| Battle Cry | **Focused Cry**: only the hero whose meter is emptiest, but it is filled | **Fearsome Cry**: half the meter; every foe beside a hero falls back a tile and strikes 35% weaker for 5 s | **Echoing Cry**: 15 now and 15 again every 2 s, four times in all |
| Pike Wall | **Advancing Pikes**: the wall marches a tile towards the foes each second, striking whatever it reaches | **Pike Ring**: the pikes ring the tapped tile (its eight neighbours) for 4 s | **Spiked Hedge**: the wall bars no one; each foe that crosses it is struck and bleeds |
| Bulwark | **Iron Formation**: each hero's shield is 10% of its health for each hero right beside it (four at most) | **Bulwark Reflex**: no shield; for 6 s each hero blocks the first blow it takes outright and strikes back | **Rearguard**: only your two most wounded heroes, at 75% of their health |
| Earthquake | **Fissure**: only the column with the most foes in it, heavier, and the ground stays cracked for 6 s, slowing the foes on it | **Aftershocks**: a weaker quake now and twice more, 2 s apart | **Upheaval**: strikes the foes on high ground instead, throwing each down to the lowest tile beside it, stunned 1 s |
| Iron Skin | **Iron Statue**: the hero takes no harm for 3 s but cannot move or act, and the foes within two tiles are drawn to it | **Thorned Iron**: half harm, and half of what it takes is dealt back to the striker | **Flowing Iron**: half harm for 6 s on whichever hero is most wounded, moving to another each second |
| Unbroken | **Shared Burden**: for 4 s every blow on a hero is spread evenly over every hero standing | **Second Wind**: for 3 s no hero can fall; then each heals by half the harm it took in that time | **Defiance**: for 4 s no hero can fall, and a hero held at 1 strikes twice as hard until it ends |

## Fire (the Ash Empress)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Ember | **Spreading Ember**: the burn leaps to the nearest other foe after 3 s or when its foe falls | **Searing Ember**: no burn; a heavier blow, twice as heavy on a foe already burning | **Kindled Weakness**: a weaker burn, but the burning foe takes 30% more from your heroes while it burns |
| Hearthfire | **Hearth Ring**: no heal at once; a ring of fire round the 3x3 for 5 s burns foes crossing it, heroes inside regain 5% a second | **Cauterise**: 20%, and the healed heroes' blows set their foes burning for 6 s | **Fire Gift**: only the most wounded hero in the 3x3, for 70% |
| Meteor | **Split Meteor**: three smaller meteors on tiles within two of the tapped one, each blasting a 3x3 at about half strength | **Molten Crater**: a lighter blast, and the 3x3 burns for 6 s | **Boulder**: the meteor stays where it fell, a boulder barring the 3x3's middle tile for 8 s |
| Cinders | **Drifting Cinders**: the sparks drift a tile towards the foes each second for 3 s, setting alight what they touch | **Smoke**: no burn; foes in the 3x3 are choked by smoke: their shots miss half the time for 3 s | **Scattered Seeds**: a spark on each of three foes anywhere on the field |
| Wall of Fire | **Following Flame**: the fire rings your hero nearest the tile and goes with it for 6 s | **Firebreak**: the wall runs down the tapped column, five tiles long | **Backdraft**: when the wall dies it bursts, striking each foe once more for every time it crossed |
| Flame Leap | **Comet Leap**: the hero leaps beside the sturdiest foe on the field and strikes it twice | **Burning Trail**: every tile between where the hero was and where it lands burns for 5 s | **Leap Away**: the hero leaps two tiles back from the tapped tile; the foes it left burn and are slowed |
| Phoenix Ash | **Phoenix Bond**: cast on a living hero: if it falls within 10 s, it rises at once with half its health | **Phoenix Burst**: rises with 20%, bursting in flame that strikes and burns the foes round it | **Ash Cloud**: every fallen hero on the field rises with 15% |
| Inferno | **Pillar of Fire**: at once, on the sturdiest foe in the 5x5 alone, about six times as heavy | **Spreading Inferno**: the tile, then its eight neighbours, then the ring beyond, a moment apart, lighter each time | **Fuel**: strikes nothing itself; every burning foe on the field erupts |
| Heat Haze | **Mirage Haze**: no less harm; for 5 s the foes' blows on these heroes miss half the time | **Haze Trail**: the haze goes with the hero nearest the tile for 6 s, at a quarter less harm | **Scorching Haze**: no less harm; for 5 s each foe that strikes these heroes burns |
| Meteor Shower | **Focused Fall**: all five land on the tapped 3x3, one after another | **Wandering Stars**: the five fall on the five sturdiest foes, wherever they stand | **Long Rain**: ten meteors, each half as heavy, round the tapped tile over 6 s |

## Sun (the Sun Viper)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Sunspark | **Prism**: splits to three foes in the 3x3, each healing a different hero | **Kindled Spark**: no heal; the blow is twice as heavy | **Spark of Life**: heals the hero nearest the tile instead, and adds 15 to its meter |
| Heal | **Overflow**: healing past full becomes a shield, up to 30% | **Slow Mend**: 60% over 6 s instead of 40% at once | **Lifeline**: 20%, and the 3x3's heroes are linked for 5 s: the harm any of them takes is shared by all |
| Venom Fang | **Spreading Venom**: when the foe falls, its poison leaps to the two nearest foes | **Paralytic**: poisoned once, and it moves and strikes at half speed for 5 s | **Venom Burst**: all its poison at once, as one heavy blow |
| Viper Strike | **Viper Chain**: bites, then two more foes nearby, poisoning each once | **Open Wound**: no poison; the foe takes 25% more from your heroes for 4 s | **Shed Skin**: bites the weakest foe in the 3x3; if it falls, two mana back instead of one |
| Light Lance | **Bending Lance**: turns at the first foe and runs along its row too | **Focused Lance**: only the first foe in the column, three times as heavy | **Reflected Lance**: rebounds from the board's far edge and runs back down the next column |
| Cleanse | **Purge**: the ailments taken from your heroes are thrown on the nearest foe | **Pure Ward**: no heal; the 3x3's heroes can take no ailment for 6 s | **Sweeping Cleanse**: every hero on the field, but no heal |
| Radiance | **Radiant Nova**: the light gathers, then bursts at its end: each hero heals 30% at once and the foes beside it take a blow | **Sun Aura**: on the hero with the most heroes round it, going with it: heroes within two tiles regain 10% a second for 6 s | **Blinding Radiance**: half the healing, and every foe is dazzled: its blows miss a third of the time for 6 s |
| Smite | **Judgement**: strikes the sturdiest foe in the 3x3: lighter on an unhurt foe, far heavier the more health it has lost | **Smite the Many**: every foe in the 3x3, a third as heavy | **Martyr's Light**: the sturdiest foe in the 3x3 is struck and marked; when it falls, every hero heals 15% |
| Sunbeam | **Sweeping Sun**: sweeps from the tapped row back towards the foes, a row a second for 3 s | **Shelter**: foes in the row take half, and heroes in it regain 20% | **Long Noon**: the row stays lit for 5 s, burning foes in it each second |
| Dawn | **First Light**: only the fallen rise, with 60% | **Morning Star**: no one rises; every hero heals 40% and can take no ailment for 6 s | **Slow Dawn**: over 10 s a fallen hero rises every 2 s, with 40% |

## Ice (the Frost Witch)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Ice Shard | **Splinter**: shatters over the 3x3: every foe in it takes a light blow and is chilled | **Frostbite**: no chill; a foe already chilled is frozen for 1 s | **Cold Snap**: no chill; the foe's next blow is frozen mid-swing and never lands |
| Frost Armour | **Biting Frost**: 20%, and the foes that strike it are chilled | **Ice Shell**: one hero, 60%, and it cannot move while the shell holds | **Rime Burst**: when it breaks, the foes beside the hero freeze for 1.5 s |
| Frost Nova | **Long Cold**: no freeze; the slow lasts 10 s, and the foes take 20% more meanwhile | **Frost Pulse**: frozen 1 s, three times over 4 s | **Frozen Ground**: the 3x3 stays frozen for 6 s: a foe stepping in is frozen for 1 s |
| Hail | **Drifting Hail**: the hail follows the sturdiest foe in the 3x3 for 3 s | **Hailstone**: one stone on the sturdiest foe, heavy, knocking it a tile back | **Hail Shield**: falls on your heroes instead: no harm, a shield of ice worth 10% each |
| Shatter | **Splinters**: on a frozen foe it bursts, striking the foes round it too | **Brittle**: no blow; each foe's next blow taken is three times as heavy | **Shatter Field**: every chilled or frozen foe on the field, wherever it stands: a lighter blow, never doubled |
| Ice Wall | **Sliding Wall**: rises two rows nearer the foes, pushing them back | **Mirror Ice**: a wall of mirrored air: shots that hit it fly back at their shooter | **Melt**: lasts 3 s, then melts to icy water that slows foes on it for 6 s |
| Mending Frost | **Cryo Sleep**: 60%, but the heroes are frozen for 2 s (and can't be hurt) | **Cold Comfort**: 15%, and the heroes' blows chill for 6 s | **Ice Bloom**: waits under the 3x3 for 8 s and heals the first hero there to drop below half, by 30% |
| Deep Freeze | **Ice Tomb**: frozen 4 s and cannot be hurt, then the ice cracks: a heavy blow, half on the foes beside it | **Cold Core**: frozen 2 s; when it thaws it bursts, striking and chilling the foes round it | **Deep Chill**: no freeze; half speed for 8 s and 15% more harm taken |
| Glacier | **Ice Slide**: foes on the row slide two tiles back towards their side | **Crevasse**: the tapped tile and the one either side of it crack: foes on them are held 2 s | **Frozen River**: the row stays icy for 8 s, chilling the foes on it |
| Absolute Zero | **Zero Point**: only the foe with the most foes round it and those within two tiles of it, frozen 6 s | **Hard Freeze**: frozen 1.5 s, and the frozen take 50% more for 6 s | **Winter's Toll**: frozen 2 s; each foe as it thaws takes a blow worth a tenth of its health |

## Storm (the Storm Corsair)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Spark | **Arc**: leaps to a second foe | **Overcharge**: no shock; a foe already shocked is stunned 1 s | **Static Charge**: shocks your hero nearest the tile: its next three blows shock what they strike |
| Squall | **Moving Squall**: the rain goes with the hero nearest the tile | **Drench**: falls on foes: a shocked foe in it is stunned for a moment each second | **Downpour**: 25% at once, putting out burns |
| Chain Lightning | **Long Chain**: leaps to six more, fading more gently, its first strike lighter | **Forked**: strikes two foes at once, each leaping to one more | **Grounded**: no leap; the first foe takes it all and is stunned 1 s |
| Static | **Static Field**: the 3x3 stays charged for 4 s, shocking foes that enter | **Discharge**: no shock; foes in the 3x3 already shocked take a blow each | **Static Ward**: charges your heroes in the cross for 6 s: foes that strike them are shocked |
| Thunderclap | **Thunder Step**: only the foes beside the hero with the most foes beside it, stunned 2.5 s | **Rolling Thunder**: no stun; a blow that grows with every foe beside your heroes | **Delayed Thunder**: 3 s later, stunning 1.5 s whatever stands beside a hero then |
| Gale | **Tailwind**: carries your heroes in the 3x3 two tiles towards the foes, hasted | **Whirlwind**: the foes in the 3x3 spin in place, unable to act for 1.5 s | **Breaker**: strikes each foe and throws it three tiles; one thrown into a wall, an edge or another is stunned 2 s |
| Sea Spray | **Riptide**: no shield; hasted 6 s | **Salt Spray**: 30%, no haste, and foes beside the heroes are slowed | **Spray Line**: only the heroes on the row that holds the most of them, but 40% and hasted 5 s |
| Ball Lightning | **Bouncing Ball**: rebounds from the far edge up the busier column beside it | **Slow Ball**: rolls a tile a second towards the foes, striking everything beside it each second | **Ball Burst**: stops at the first foe and bursts, shocking the 3x3 |
| Haste | **Overdrive**: twice as fast for 4 s, then slowed 1.5 s | **Wind at Their Backs**: hasted heroes' blows throw their foes a tile back | **Quick March**: hasted as ever, and their feet two and a half times as fast for 6 s |
| Eye of the Storm | **Eye Centred**: only the foe with the most foes round it and those within two tiles of it, each struck twice | **Storm Cage**: no harm; the six are shocked and held in place 2 s | **The Eye Follows**: a storm cloud follows the sturdiest foe for 6 s, striking it each second |

## Thorns (the Rose Duchess)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Thorn Dart | **Barbed Dart**: no poison; the foe bleeds and is slowed 3 s | **Scatter Darts**: three darts at the three nearest foes in the 3x3, each a light poison | **Silencing Dart**: no poison; the foe cannot use its skills for 4 s |
| Rosewater | **Thorned Rose**: 20%, and the healed heroes' blows poison for 6 s | **Rose Bloom**: a rose grows on the tile for 8 s: heroes beside it regain 5% a second | **Petal Drift**: the three most wounded heroes on the field, wherever they stand, 25% |
| Hex | **Folly**: a hexed foe's blow strikes its nearest fellow a third of the time | **Lingering Hex**: when a hexed foe falls, the hex passes to the foe nearest it | **Frailty**: foes take 30% more instead of striking weaker |
| Briar Lash | **Binding Lash**: strikes only the foe in the row nearest the tapped tile, and holds it 1.5 s | **Thorn Pull**: pulls the foes in the row a tile towards your heroes | **Bleeding Lash**: no chill; the foes struck bleed 4 s |
| Poison Cloud | **Drifting Cloud**: a 3x3 cloud that drifts a tile towards the foes' side each second | **Choking Cloud**: a smaller cloud, a 3x3, and foes in it cannot use their skills | **Concentrate**: one tile, about eight times the poison |
| Thorn Snare | **Root**: only the sturdiest foe, held 5 s | **Hidden Trap**: lies hidden on the 3x3 for 15 s; the first foe to step in springs it, holding every foe on it 3 s | **Constrict**: held 3 s and squeezed: a blow each second |
| Thorn Mantle | **Venom Mantle**: no shield; for 6 s foes that strike these heroes are poisoned | **Rose Mantle**: whatever is left of the shield when it ends heals the hero | **Rooted Mantle**: 15%, and the heroes can take no ailment while it lasts |
| Wilt | **Withering**: also halves the foes' healing for 8 s | **Stolen Bloom**: the shields stripped go to your nearest heroes | **Wilt the Proud**: only the sturdiest foe, the blow as heavy as its shield was (at least the usual) |
| Charm | **Lasting Charm**: 10 s, but the charmed foe wilts a little each second | **Charm the Crowd**: every foe in the 3x3, charmed 1.5 s | **Heartbreak**: when the charm ends, the foe takes a blow worth a quarter of its health |
| The Garden's Due | **Harvest**: every poison and hex ends, and every hero heals 4% for each one ended (up to 40%) | **Seeded Due**: no blow; every poisoned foe spreads its poison to the foes beside it | **Reckoning**: only the sturdiest poisoned foe, struck once for each poisoned or hexed foe on the field |

## Stars (the Moon Oracle)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Moonbeam | **Crescent**: the two sturdiest foes in the 3x3, each at 85% | **Pale Light**: no harm; the foe is blinded: its blows miss for 1.5 s | **Tidal Beam**: its tide holds the foe fast as it strikes: held 2 s |
| Renewal | **Phases**: three pulses instead, two seconds apart: 5%, 15% and 30% | **Wide Renewal**: every hero, wherever it stands, 3% a second for 10 s | **Moon Tithe**: half the healing, and a mana for the king every 2 s it lasts |
| Mirage | **Mirror Image**: one image of the hero nearest the tile, half its health, striking a quarter as hard, for 8 s | **Bursting Decoys**: a decoy that falls bursts, holding the foes beside it 1 s | **Misdirection**: the decoys rise beside your most wounded hero, and the foes near it turn to them for 5 s |
| Falling Star | **Star Trail**: lands on the tile and two more in a line towards the foes | **Homing Star**: lands on the sturdiest foe in the cross wherever it moves, half again as heavy | **Stardust**: lands on your heroes: no harm, and 15 to the meter of each in the 3x3 |
| Gravity Well | **Repulse**: strikes the foes and pushes them away from the tile instead | **Event Horizon**: pulls a tile each second for 4 s, striking the foes at its middle | **Collapse**: pulls, then strikes every foe pulled, harder the more it caught |
| Blink | **Swap**: your most wounded hero and the hero nearest the tile trade places | **Blink Strike**: the hero nearest the tile blinks beside the sturdiest foe in the 3x3 and strikes it twice as hard | **Fade**: your most wounded hero stays and cannot be targeted for 4 s, but cannot act |
| Foresight | **Premonition**: no hiding; the next blow each of these heroes would take within 8 s misses | **Clear Sight**: no hiding; these heroes strike critical blows for 3 s | **Shared Sight**: every hero on the field slips from sight, for 0.8 s |
| Comet | **Stardust Tail**: the row it crossed slows the foes on it for 6 s | **Twin Comets**: the row and the one beyond it, 60% each | **Comet Fall**: down the column instead, throwing each foe struck a tile back, stunned 1 s |
| Time Slip | **Rewind**: no meter; 3 s on, every hero regains all the health it lost in those 3 s | **Fast Forward**: no meter; every other spell's cooldown ends now | **Borrowed Time**: 60 to every meter, but the king's other spells wait 3 s longer |
| Eclipse | **Total Eclipse**: darkness round the sturdiest foe for 6 s: no foe in it can strike from range | **Blood Moon**: 30% weaker, no slow, and your heroes heal a tenth of the harm they deal for 5 s | **Shadow**: only the sturdiest foe, for 10 s: it strikes 50% weaker and moves at half speed |

## Death (the Gilded Necromancer)

| Spell | I | II | III |
| --- | --- | --- | --- |
| Grave Bolt | **Grave Echo**: no curse; if the foe falls within 3 s it rises as your wraith for 4 s | **Rot**: the curse spreads to the foes beside it | **Rattle Bones**: no curse; the foes in the 3x3 cannot step for 1 s |
| Drain Life | **Siphon**: a little from every foe in the 3x3, the heal shared over your heroes | **Leech Link**: links the foe to your most wounded hero for 5 s: a third of any harm it takes heals the hero | **Blood Price**: costs your sturdiest hero 15% of its health instead of mana, the blow twice as heavy |
| Bone Wall | **Bone Cage**: the bones ring the sturdiest foe in the 3x3, caging it 4 s | **Ossuary**: when the wall falls its bones rise as two skeletons for you for 6 s | **Grasping Bones**: bars no one; a foe that crosses it is held 1 s |
| Bone Spear | **Splinter Spear**: runs down the column as ever, and shatters at the first foe, striking the foes round it | **Marrow**: a fifth of a mana back for each foe it strikes | **Return**: runs down the column and back, striking each foe twice at 60% |
| Call the Wolves | **Alpha**: one great wolf, twice as strong, that stays until it falls | **Pack Hunt**: two wolves for 10 s that always go for the weakest foe | **Ghost Wolves**: four spectral wolves run down the columns round the tile, striking each foe they pass |
| Death Mark | **Marked for Death**: no blow; the foe takes twice the harm from every hero for 4 s | **Passing Mark**: when the marked foe falls, the mark passes to the next sturdiest | **Doom**: the blow lands 6 s later, three times as heavy |
| Resurrect | **Undying**: rises with 25% and cannot fall for 3 s | **Last Rites**: rises as a spirit at full strength for 8 s, then falls again | **Soul Trade**: a living hero in the 3x3 gives half its health to raise the fallen one with it |
| Corpse Burst | **Chain of Corpses**: each burst sets off the next fallen foe within two tiles, anywhere | **Shrapnel**: the bursts reach two tiles and make the foes bleed | **Corpse Feast**: no burst; the 3x3's heroes heal 10% for each fallen foe in it |
| Raise Dead | **Champion**: the strongest fallen foe rises in its own shape, at three-quarters of its strength, to fight for you 6 s | **Haunting**: the wraiths last 4 s; each that falls curses the foes round it | **Bone Pillars**: the dead rise as pillars of bone that bar the way for 4 s, striking the foes beside them and holding them 1.5 s |
| Army of the Dead | **Legion**: six wraiths, each half as strong, for 5 s | **Death Knight**: one mighty knight that lasts 12 s | **March of the Dead**: the wraiths rise at the far edge behind the foes and march on them |

## For the director

- Three things to settle: the cast counts (40/25/8, 120/75/24, 240/150/48), the old saves' credit of the first passive's casts, and
  whether "no passive" is allowed (the table assumes it is: a spell plays as before until a passive is chosen).
- Where a passive overlaps an Enhancement rider (`RIDERS`), the rider stays and stacks; any that read oddly together I will flag in the
  phase.
- The splits (phase 7, `SPLITS`) become these passives; the cap to 40 is left to its own phase.
