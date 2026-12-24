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
| Iron Stag: Infernal Host at 55, Normal | 10.4 tries | 10.3 |
| Ash Empress: Infernal Host at 55, Normal | 14.8 | 16.3 |
| Frost Witch: the same | 15.2 | 14.9 |
| **Gilded Necromancer: the same** | **8.8 (98% cleared within 25)** | **18.9 (50%)** |

A new player's Daily is a little harder and the early armies are not. Late in the game only the Gilded Necromancer pays much: his Decree raised every fallen hero in every fight for no life.
The other four kings were not measured, nor was the Golem Forge (at 65 the bot clears it with neither).

The relics, on the Infernal Host at 55 (60 runs, one try each): the Crown gave +1.7 points before and gives +1.7 now; the Herald's Horn +1.7 before and 0 now. One run in sixty is 1.7,
so both are small and alike within the noise.

Nothing was rebalanced.
