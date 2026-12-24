# DECREES-GONE: the rulers' Decrees are gone

The owner: "Remove the decree spell."

## What went

- The rules (`src/sim/decrees.ts`), the meter and what fed it, the fight log's and events' entry, and the bot's and the auto-replay's casting of it.
- On the page: the crown in the spell fan, its card and first-time tutorial, the lines on the King page, in Settings and on the king's choice, its horn and the king's look for it.
- A king whose Mage Tower does not stand yet has no spell button at all (the Decree's crown stood there alone); the book arrives with its flourish when the first spells do.
- The Daily's pointer after a loss speaks of the king's spells, and only to a king who has some.
- `ui/ic-crown.png` stays in the repository and is not shipped (`tools/unshipped.mjs`).

## Mana

What will not fit in the bar waits behind it and pours back as a cast makes room, up to ten more. That was already the rule for a fight with no Decree; it is now every fight's.

## The two relics that spoke of it

| Relic | Was | Is |
| --- | --- | --- |
| Herald's Horn (Rare) | the Decree fills 20% to 45% faster | the king's mana fills 10% to 25% faster |
| Crown of the First King (Unique) | the Decree twice a fight, the first full at the start | the first two spells that cost mana each fight cost none, and are ready again at once |

Both keep their names, pictures, ranks and shards. The Crown uses the free-cast rule the Key Passives have (`freeNext`), so the spell's node shows 0; a Basic costs nothing in any case and
is never one of the two. The picker's combo mark counts both among the king's spells' relics.

## Old saves

No save ever held a Decree but as a tutorial read (kept, unread by anything). `node tools/decrees-gone/shots.mjs --old <an older out/web>` has the build before write its save in the middle of a
fight, a Decree armed and full, and this build read it: the crowns, relics and run are whole and the run goes on. The save format is not raised: a keep holds nothing new.

## Recorded fights

Only the Nemesis regression's bot had armed one: the first Undead wave and the third Labyrinth wave are pinned again. The build before with its Decree switched off plays those same fights to
the hash, so nothing else moved.

## What it costs the player

The build before (its bot casting the Decree by the auto-replay's rule) against no Decree; the tools' good hand-casting player.

| Fight | With | Without |
| --- | --- | --- |
| New save (no Mage Tower), the first army, Normal (180 saves) | 100% | 100% |
| New save, the Daily, with lives (180) | 83% | 76% |
| New save, Orc Warband on Hard, a fight marked Overmatched (180) | 6% | 4% |
| Daily, a fresh save, no lives (60 dates) | 58% | 50% |
| Iron Stag: Orc Warband at 10 and 14, Undead Legion at 18 and 22, Normal and Hard (60 a cell) | all cleared at the first try | the same |
| The tools' default player (Iron Stag, his later spells learnt): Infernal Host at 55, Normal | 10.4 tries | 10.3 |

**Each king alike** (`BOT_KING`: his first two spells only, no tree), the Infernal Host at 55, Normal, 60 saves, at most 25 tries. A first version of this note set the default
player's 10.4 beside these; it is not the same measure.

| King | With his Decree | Without | Now |
| --- | --- | --- | --- |
| Gilded Necromancer | 8.8 (98% cleared) | 18.9 (50%) | **11.3 (92%)** |
| Moon Oracle | 12.2 (82%) | 18.8 (53%) | **12.3 (85%)** |
| Rose Duchess | 10.4 (93%) | 13.4 (78%) | 13.4 |
| Sun Viper | 11.0 (90%) | 12.8 (77%) | 12.8 |
| Iron Stag | 15.8 (63%) | 17.6 (55%) | 17.6 |
| Ash Empress | 14.8 (65%) | 16.3 (63%) | 16.3 |
| Storm Corsair | 19.1 (60%) | 19.5 (42%) | 19.5 |
| Frost Witch | 15.2 (73%) | 14.9 (75%) | 14.9 |

The Golem Forge at 65 told nothing: the bot clears it neither way.

## NECRO-RISE: what the Gilded Necromancer has instead

The director's call. His Decree raised every fallen hero; now his **Drain Life** raises one: "Once a fight it also raises a fallen hero", the one longest down, at 40% of its health and for no
life (`DRAIN_RISE`, `raiseFree`). It works whichever passive the spell has, is not spent while every hero stands, and its card shows "Raises with 40%". No new button. The Orcs (levels 2, 5, 10)
and the Undead (10, 14, 20), Normal and Hard, 100 saves a cell with no lives: he, the Iron Stag and the Ash Empress are within a tenth of a try of each other in every cell.
`test/necro-rise.test.ts`, `node tools/decrees-gone/drain.mjs`.

## ORACLE-STILL: what the Moon Oracle has instead

He leaned on his Decree nearly as hard (Stop the Clock: every foe frozen, every hero hasted). Now the first **Renewal** of a fight also freezes every foe for 3 s, wherever it is cast and
whichever passive it has (`RENEWAL_FREEZE_MS`); a boss is held as long as the freeze's own rule allows. While it is still to come, aiming a Renewal marks the foes too. **12.3 tries (85%)** at the Infernal Host at 55, where he was.
At the Orcs and the Undead (the cells above) he is within two tenths of a try of the Iron Stag at every level. The recorded `spells` scenario, which casts every spell, is
recorded again; with the freeze off it keeps its hash, and nothing else moved.
Tried first: 3 s of haste on the heroes it mends (17.1 tries), and a freeze of 2 s (16.1). `test/oracle-still.test.ts`.

The relics, on the Infernal Host at 55 (60 runs, one try each): the Crown gave +1.7 points before and gives +1.7 now; the Herald's Horn +1.7 before and 0 now. One run in sixty is 1.7,
so both are small and alike within the noise.

Nothing was rebalanced.
