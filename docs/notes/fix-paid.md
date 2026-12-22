# FIX-PAID: does everything a player pays for, raises or collects do what it says?

Every price, level, rank, room, relic, rune, chest and pact was bought or raised through the game's own functions and measured in a fight or
in the purse, in the four places it should reach (an army run, the Daily, the Long Road, a quest battle), at every level. Each area has its
own note with its full table, its before-and-after numbers and what was not checked. This is the sum of them.

Each area's test, `test/fix-paid-<area>.test.ts`, walks the game's own lists, so a new building level, relic, rank, rune or product is held
to its words too.

## Every promise, and whether it holds

"Holds" is after the fixes; "was" is what the hunt found.

| Paid for, raised or collected | Holds? | Was |
| --- | --- | --- |
| **The castle** (`fix-paid-castle.md`): the price of every level, taken once; a build across a reload | yes | yes |
| Treasury, Barracks, Reliquary, Mage Tower, every level | yes, in every run but the Daily, which the cards now say | cards said "every run" |
| Stable, levels 1 to 5 | yes, within 1% for all 70 heroes | level 1 did nothing for 65 of 70 heroes |
| Library: XP, students, study | yes; study is "about" its share, in whole fights | level 1 shortened only a Legendary book |
| Chapel: the Vigil | yes, in auto-replay runs too | did nothing in an auto-replay |
| Build times | yes; a clock set back never holds a build past its own time | a one-minute build could take 30 days |
| Paying to finish a build early | not in the game (the director: leave it so) | |
| Watchtower 1 and 2, Last Rites | **no** (known; with the owner) | nothing |
| **The king** (`fix-paid-king.md`): levels, points, gates, all 85 spells' ranks and Enhancements | yes | yes |
| The tree's passives | yes, all | Gilded Bones took three points and did nothing; the ward passives promised buffs |
| "Every third spell costs no mana" | yes | still needed the mana in hand |
| Decrees, each ruler | yes | yes |
| Respec and Point back | to the last point, at the lesser price, the price named | dearer than point by point; Point back took crowns unsaid |
| An old save's spells | free, no points owed | counted as points spent, so levels gave nothing |
| **Heroes** (`fix-paid-heroes.md`): levels 2 to 100 | yes, but for a sliver at 16 and 20 (left) | the same |
| Skill levels 1 to 5 | yes, never weaker than the level below | Level 5 was below Level 4 for three heroes |
| Lost techniques, the Scriptorium's book | yes | never levelled; forgotten on every reload |
| Ranks, awakenings, tomes, talent respecs | yes: the exact ores, oaths and crowns, the stated gift | yes; the cards' numbers were not the hero's own |
| Oath points | sold only while a talent is left to buy | sold with a full tree |
| **The Hall and the Lodge** (`fix-paid-hall.md`): each rank's share, the caps, the sets, once | yes | shares rounded up |
| The mentor's perk | yes, in every mode | army runs only, unsaid |
| Rested, +50% XP | yes, to the run's last fight | not in the last fight; one run could rest everyone |
| Every quest's reward (343), hero quests, the Mythics' | yes, once | a raven sent mid-run spoilt a flawless clear |
| **Kept relics** (`fix-paid-relics.md`): 21 relics, every rank, four modes | yes | cards rounded the middle ranks; two relics did not say where they work |
| Shards past the last rank | paid as crowns, and said; a full relic is not sold | unsaid; sold at a loss |
| **Runes**, six kinds, levels I to V | yes, but for faster blows (next row) | Hawk and Wellspring IV and V the same; Arcana 5% to 357% for its 15% |
| Faster blows and steps (runes, Boons, haste, talents) | see `fix-paid-moves.md`: two switches, and the sweep that decides them | lost to, or doubled by, the tenth of a second |
| **Eidolons** (`fix-paid-eidolons.md`): binding, strike shares, riders, hoards, the horn | yes | Gorm's guard and Askel's weakening cut short; Vaelkhar's hoard half empty; elites gave the horn nothing |
| **Chests, the Rookery, the shop** (`fix-paid-shop.md`): every price and content | yes | yes |
| Every stated chance, a million draws each | yes, and all are shown | a chest's relic shards had no odds anywhere |
| The pity | fires when it says, and lives through a reload; it almost never comes (with the owner) | the Rookery's line was false in 56% of readings |
| A raven with every hero owned and full | 40 crowns, and said | unsaid |
| **The store's products** (by reading and test only; no purchase was made) | each gives its card, once; one interrupted is granted at the next start or as the Shop opens | a first purchase could be lost |

## Where the odds are shown

Google Play asks for them wherever a draw can be bought with money or with what money buys. The Rookery's Odds button shows the ravens' and
the shop chests', the Relic Altar shows its own. The one gap, the relic shards in each shop chest, is filled.

## Still for the owner

1. **The pity** (`fix-paid-shop.md`, "The pity, measured for the owner"). A: leave it. B: count for the nearest hero alone, so the page can
   name the hero and mean it; the pace of collecting does not change. Recommended: B, at a growth of 3 (the longest run a player would
   watch the named hero send nothing falls from 334 ravens to 155).
2. **The one-purchase-twice check** (`store-readiness.md`, section 7, item 10): one real test purchase, by the owner, before the Shop opens.
3. **The talents' skill power** (`fix-paid-pow-table.md`). It is added, not multiplied, so six heroes' talents make their named skill nine
   times as hard. The words are true. A: leave it. B: bring the outliers in, a balance pass of its own. Recommended: B, not in this branch.
4. **The Watchtower and Last Rites**: as FIX-RULES left them.

## Left on purpose (the director's calls)

A small blow's rounding, the ward and harm passives' reach, levels 16 and 20, the Phoenix Feather in a "No lives" battle, a full bag with a
worn twin, Vaelkhar's "fifth harder", Gorm's one in six, the riders' times (the heroes' CHA and a foe's save are not on the cards), the
Horn-deaf trait, the store's clock against the phone's, the Daily without the castle.
