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
| Ward passives (Iron Will...) | as above | was "heals, shields and buffs 5% stronger a rank" | Heals and shields x1.05, x1.10, x1.15; **no buff grows** (haste, rally, guard, battle cry, mirage...) | see the table below | **No: words fixed.** One, Gilded Bones, reaches nothing: open |
| Key Passive, the free third (8 of them) | 1 point, at 24 spent | "Every third spell you pay for costs no mana" | Casts 1 and 2 take their mana, the third 0, the fourth its mana; a Basic is not counted | all eight | Yes, but see open 2 |
| Key Passive, 20% (8 of them) | as above | "Your fire strikes 20% harder", "Your heals and wards are 20% stronger", was "Your shields and rallies are 20% stronger" | Blows more; heals and shields x1.20; **a rally is not stronger** | its school | **No for the Old Guard's rallies: words fixed** |
| The eight Decrees | none: once a fight, the meter full | each Decree's line | To the number: Stand Fast 40% shield, 6 s, fear lifted; Red Sky 110 raw on each (the Meteor spell's own card says 91) and burning; Long Winter 3 s frozen then half speed; The Tempest a strike and shock on each; The Rose's Price 3 poisons, 30% weaker for 8 s and the strength back after; Stop the Clock 3 s frozen, heroes hasted 5 s; High Noon 30% health, a strike on each foe; The Gilded Toll the fallen rise with 40% and every hero (the risen too) regains 15% | army, daily, road, quest; refused in a duel | Yes |
| The Decree's meter | - | "from the mana that will not fit in the bar, from the mana your spells spend, and slowly by itself" | All of the overflow, 0.75 of the mana spent, 0.1 a second | as above | Yes |
| A ruler | free (three to choose, five won); two bought in the Shop | The Shop: "A new ruler: ..." (a look) | Every ruler leads a school of ten spells, six passives, two Key Passives and a Decree. No ruler has a stat gift of its own: what differs is the school. A bought ruler is the free ruler's very tree (the same object), the same fight, the same Decree, the same points | all ten rulers | Yes |
| A respec | free below king level 10; one free a week; then 200 crowns a king level (2,000 at 10, 6,000 at 30) | "Respec · free" / "Respec · N crowns" | Every point back, to the last, in all eight trees with either Key; the crowns on the button and no more; too poor changes nothing; the casts counted, the XP and the stones untouched; the same tree can be bought again for the same points; below level 10 the free week is not used up | all eight trees | Yes (one small loss fixed, below) |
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
| Death | **nothing** | 2 (Resurrect, Army of the Dead) | 5 of 8 | Bone Wall, Call the Wolves, Raise Dead |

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

## Open, for the owner

1. **Gilded Bones (the Gilded Necromancer's ward passive) takes three points and does nothing.** Its line is "heals and shields
   5% stronger a rank"; the Death school has no heal and no shield whose strength a share can grow. Its two ward spells are
   Resurrect (a fixed half of the hero's health) and Army of the Dead (a count of wraiths); Drain Life's heal follows the harm
   done, so it grows with Grave Chill, not with this. Measured at ranks 1, 2 and 3: every spell of the school plays the same.
   - Option A: give it the school's own thing, the dead the king raises: the wraiths and wolves of Raise Dead, Army of the Dead
     and Call the Wolves come with 5% more health and attack a rank (its name says as much), with a line of its own.
   - Option B: let its share reach Resurrect's health (50% to 57.5% at rank 3) and Drain Life's heal, and keep the line.
   - Recommendation: A. It suits the school, and B leaves the card's "rises with half its health" inexact. Either moves the
     balance a little, so nothing was changed. `test/fix-paid-king.test.ts` names this one passive as known; when it is settled
     the list there goes empty, and any new passive that reaches nothing fails the test.
2. **The free third spell still needs its mana in hand.** With "Every third spell you pay for costs no mana" taken, the third
   cast takes 0 mana, but `canAfford` still asks for the spell's full cost before it will cast: with 2 mana and a 3-mana Shield
   due free, the cast is refused (measured); with 3 it is cast and the 3 are kept.
   - Option A: a free cast asks for no mana (`costOf` answers 0 when the next paid cast is the free one, so the button lights too).
   - Option B: keep the rule and say it: "Every third spell you pay for gives its mana back".
   - Recommendation: A, with a look at the balance first: a king could then cast two cheap spells and an 8-mana grand spell
     without ever banking the 8, which is a real gain in mana.
3. **A whole respec can cost more than giving the points back one by one.** After the week's free one, a reset is ten points'
   price whatever is spent: at king level 12 with three points spent, "Respec" is 2,400 crowns and three presses of "Point back"
   are 720.
   - Option A: a reset costs the lesser of the two (the points spent, at most ten, times a point back).
   - Option B: leave it; the buttons both say their price.
   - Recommendation: A; it only ever lowers a price.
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

- **An old save's "free" spells are counted as points spent** (`convertOld`, a migration, pinned by `test/king-first-3.test.ts`):
  the spells of its school it already knew, and a rank-3 spell's Enhancement, are put in the tree and `pointsSpent` counts each
  as a point, while only the marks come back as points. A save with more known spells than marks starts with a debt that
  swallows its next level-ups' points. For the saves and migrations branch.
- **Stand Fast puts its shield in place of the one a hero wears**, as every shield spell does (`x.shield = ...`): a hero under a
  larger shield is left with the smaller. Read, not measured.
- **The king's XP has no line a player reads** saying what pays it; the page pays it for every mode's wave (`main.ts`, with the
  wave's casts counted to four whether or not they hit, and auto-replay's casts counted towards the spell passives' "casts").
  Read, not measured; nothing promised, so nothing broken.
- **Red Sky's "a meteor's blow"** is 110 raw on every foe; the Meteor spell itself, since its crater became a diamond, shows 91
  on its card. The Decree gives more than its words, not less.

## What ran, and what did not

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
