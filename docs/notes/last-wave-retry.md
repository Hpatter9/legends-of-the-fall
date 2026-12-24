# LAST-WAVE RETRY: the last wave, once more

The owner's yes: an army run lost on its last wave may fight that wave once more, once a run. On since the owner's yes to what it
measures (`LAST_WAVE.on` in `src/sim/lastWave.ts`): it makes two late armies much easier (below), one of which was a wall.

## The rule

- **What comes back:** the run as the last wave's deploy opened: warband, merges, runes, Boons and gold. Hires and merges made in that deploy are undone and their gold returned. The heroes may be placed again.
- **Lives:** those the wave opened with, never fewer than one for each hero (`FLOOR`, 5).
- **Cost:** 1 stamina, taken as the fight begins. A run that costs nothing stays free, and with none left it still begins.
- **Where:** an army's own run alone: not the Daily, the Long Road, a quest battle or the Muster, nor a wave a nemesis has called out as a duel.
- **The same foes on the same ground, but its own luck** (`startStage`), so the same placing does not play out the same loss.
- **An auto-replay** ends at a loss, so it is never asked.

## Nothing pays twice

The first loss is **held**. Until the player chooses, nothing of it is settled: no crowns, XP, record, quest, nemesis or stars. The try taken, that fight never counts, and what the second one earns is the run's.
Declined, the loss goes through the one settling every loss goes through.

- The run is kept inside itself (`Run.lastWave`) and saved as the deploy opens. The lost fight marks the saved run `fell`, as LIVES-KEPT does, but it is not over while `mayFightAgain`.
- The page closed on the choice: the camp's Continue reads "wave 15/15 lost · once more?" and asks again. Another run begun in its place lets it go, and settles it first.
- The phone's Back and Escape put the card away unanswered. They never press "End the run".

Two things of the lost fight do stand: **a party fall** (the star for a clear without one is gone), and **what the king spent**: a War Horn blown is not filled again.

## Measured

`node tools/last-wave/measure.mjs 48`: each army on Normal at the level it is for, ten lives, 48 saves, the same seeds with the try and without, XP carried from try to try.

| army | level | mean tries before | after | change | first run cleared, before and after | tries taken, won |
| --- | --- | --- | --- | --- | --- | --- |
| Orc Warband | 1 | 1.23 | 1.15 | -7% | 77%, 85% | 11, 36% |
| Undead Legion | 8 | 2.15 | 2.02 | -6% | 19%, 25% | 48, 17% |
| Beast Packs | 15 | 1.13 | 1.13 | 0 | 92%, 92% | 0 |
| The Wildwood | 22 | 1.31 | 1.27 | -3% | 77%, 79% | 1 |
| The Labyrinth | 35 | 1.04 | 1.02 | -2% | 98%, 98% | 1 |
| Ogre Clans | 45 | 1.15 | 1.15 | 0 | 88%, 88% | 0 |
| **Infernal Host** | 58 | 2.23 | 1.44 | **-36%** | 35%, 65% | 24, 79% |
| **Yokai Night Parade** | 65 | 11.88 | 5.56 | **-53%** | 4%, 15% | 93, 29% |
| Golem Forge | 74 | 1.52 | 1.29 | -15% | 65%, 81% | 13, 69% |

Run again on MAP-SENSE's ground (48 saves): Orc Warband 1.19 to 1.10 (-7%), Infernal Host 2.02 to 1.40 (-31%), Yokai Night Parade 10.83 to 4.96 (-54%).

**A fresh player** (`RETRY=1 node tools/first-win/secondHour.mjs 60`): the pace does not move. The first three armies still fall on runs 1, 4 and 6 (medians), after 6, 21 and 26 minutes of fighting. The Undead
Legion's runs are won 73% of the time where it was 64%, and nine in ten saves now lose no more than one run in a row, where it was two.

**Fewer lives for the try** (`FLOOR=n`, 32 saves):

| fewest lives | Infernal Host | Yokai Night Parade |
| --- | --- | --- |
| 5 (as asked) | -34% | -56% |
| 3 | -31% | -44% |
| 2 | -31% | -37% |
| as it stood, none added | -30% | -11% |

So the floor is what helps at the Yokai, and at the Infernal Host it is the second go itself: its runs are lost on the last boss with lives still in hand as the wave opens.

The bot is a stand-in: it has no kept relics, Hall, ultimates tapped by hand or Eidolon, so its tries are a guide to the change, not to the armies' true difficulty. The harder tiers were not measured.

## Checked

`test/last-wave.test.ts`; `node tools/last-wave/page.mjs` in the built page at 393, 360 and 412: the card, nothing paid while it stands, the page killed on it, Continue, Back and Escape, the wave as it opened, one
stamina, a second loss settled once, the run ended there, another begun in its place.
Closing the full result card from outside its buttons used to take the report's own elements off the page (nothing reached that road before): mended with it.

## Played by touch

`npm run web && node tools/last-wave/touch.mjs` (360x780; `SIZE=`) plays it with a finger on a set-up save: wave 15 lost, the choice taken, the wave fought again
(won), then lost on a second run, the page closed on the choice and opened again: Continue reads "wave 15/15 lost · once more?", asks, and
opens the wave.

- **Duchess lay on the loss card's buttons** and took their taps. She now stands in the page straight after the fight's panel, with no height
  of her own (`PageGoat` in `src/duchess.ts`), so every card, sheet and shade is over her (`test/duchess-behind-cards.test.ts`).
- **For the owner:** a last wave lost with no life left does not count as the whole party falling (`Run.falls` counts only the falls a party
  rises from), so the wave won on the second try can still earn "Clear without the whole party falling". Left as it is.
