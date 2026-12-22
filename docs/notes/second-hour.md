# SECOND-HOUR: from the second win to the third army

A new save carried on from its second win, played by touch at 360x780 (`tools/new-player/play.mjs` with `SAVE=`), beside the bot's figures
over 48 saves (`node tools/first-win/secondHour.mjs 48`).

## Fixed on the way

- **The fight held for a cast that could not be made.** The Mage Tower finishing in the middle of a fight could put up "Your king's magic,
  Cast to go on" before the spell button had its spells: the mark holds the fight, the button is only filled while the fight runs, and the
  one way out was "Skip tutorial". The mark comes on a timer of its own and the button by the picture's loop, so a slow phone meets it
  oftener. The mark now waits until the button holds a spell. Checked by forcing that order on the build before and after.
- **"Next army · Lv 1 · 3/11".** With two armies beaten the camp pointed to the Orc Warband's Hard, a fair fight, in the words of an army
  never met. A beaten army's banner names the tier now ("Next: the Orc Warband on Hard"; `armyBanner` in `src/armyShown.ts`).

## Where the player goes, and what it takes

By touch at 360x780, spending as the camp asks (Hall, Mage Tower, Reliquary, Shrine as each is called for), six heroes, following the
glowing camp except once. Times are of fighting alone, at speed ×1; the deploys come on top.

| Run after the second win | Result | Lives spent | Fighting | What the game had said |
|---|---|---|---|---|
| Orc Warband, Normal | won | 3 | 4:03 | the first army again |
| Undead Legion, Normal | won, first try | 8 | 5:38 | Matched |
| Undead Legion, Hard | **lost at wave 15** | 10 | 5:26 | not pointed to: the walk tapped the wrong camp (Stretch) |
| Orc Warband, Hard | won | 2 | 4:51 | Matched |
| Undead Legion, Hard | won | 6 | 5:26 | Matched |
| Beast Packs, Normal | won, first try | 8 | 4:39 | Matched |

Six runs and 30 minutes of fighting from the second win to the third army beaten; heroes at level 20, 14 stars, the Wildwood next (Stretch).

The bot over 48 saves: the second army beaten on run 4 (nine in ten by run 6), the third on run 7 (nine in ten by run 9), after about
35 minutes of fighting; losses in a row hardly ever more than one. So nobody is stuck. What drags is sameness: the third army is open
once the Legion falls, but the camp points to two Hards first, so the first seven or eight runs are fought against two armies.

## What a newcomer would not understand

Seen on the screens of the two Dailies and the second hour; none of it changed, but for what is said above.

1. **The Daily's heroes.** Its card says "the day's five, and its hires", not that they are lent, nor that those not yet owned start at
   level 1. The recap then shows strangers rising to level 8, and does not say those levels are kept for the day they join.
2. **"Counts one more".** "Wild counts one more... three of them and a stampede": how many to field, two or three, is not plain.
3. **Runes.** Two Dailies were played with a full bag and none set. (The card that tells of them had come once, in the first run.)
4. **News that comes late.** "The Mage Tower stands" and "New spell tier unlocked" came two runs after the tower had finished, for each
   win opened the next army's page at once: the spells had been cast for two runs, and a new one waited unlearnt.
5. **Two opinions of one fight.** The War Room called the Legion's Hard a Stretch; after the loss the advice said it is meant for level 25,
   and the party averages 14. The same rule says 25 of the Orc Warband's Hard, which the camp points to and the walk won with 8 lives left.
6. **Ravens at the Relic Altar.** Seven went for relic shards a tap at a time while six heroes were owned; the card does not say that the
   same ravens bring heroes.
7. **Crowns with no pull on them.** 1,871 lay unspent after the Shrine was paid for, 2,394 a run later and 3,362 at the end: once a gate's building stands, the camp calls for nothing
   until the next star gate, though the Barracks, Stable and Treasury cost 50 to 60.
8. **Chests.** Six stood unopened by "Open all" through the whole hour (the walk opens none); only a loss mentions them.

## Put right after (the director's word)

- **A new army before an old one's Hard** (`nextFight` in `src/nextFightRules.ts`): an army never beaten that is a fair fight (Matched or
  Comfortable) comes before any harder tier of a beaten one; while it is a Stretch and a Hard is fair, the Hard. The camp, the war table,
  the page after a win and the loss's advice all ask the one rule (`pointedFight`). The bot's same 32 saves, before and after: the third
  army beaten on run 8 (nine in ten by 9, 35 minutes of fighting) and now on **run 6** (by 7, 25 minutes); runs lost, 20 and now 14.
- **One opinion of one fight.** The loss's advice takes the War Room's own word and sum (`armyChallenge`), where it went by a design level
  (25 for every army's Hard). How honest that word is on a Hard is the next section.
- **News while it is news.** A building finished in a run is said in one line as the next fight begins (a toast; no card in a run is the
  owner's rule). Its card comes at the camp before the next army's page, and is let go once a spell has been cast or learnt (`stillNews`).
- **The Daily's card**: "Lent for the day. One not yet yours starts at level 1 and keeps its XP." (`src/dailyLent.ts`), while
  any of the five is not the player's own.
- **How many to field.** Every theme that turns on a count says it: "Field three Wild heroes, and a stampede tramples the foes every 20 s."
  "Counts one more" is "perks need one fewer"; the day's trait chip wore "x2", from when the bonus was doubled, and wears "+1"; "2
  Marksmans" is "2 Marksmen". A test holds each number to the tier it wakes.
- **The camp's one call** (`src/campCallRules.ts`): the next feature's building; else "2 chests wait. Open them"; else "Raise the Treasury ·
  50 crowns", the cheapest building not yet raised that the crowns pay for, while the builders are free (never a higher level: a line
  that is always there stops being read). Never two at once.
- **The Relic Altar**: "Sent from the Rookery instead, a raven may bring a hero", while one can.
- **Runes: nothing added.** Point 3 above was wrong: a card, "A rune", tells how to set one the first time one is held at a deploy, once
  ever (`runeFirst` in `src/tutorialRules.ts`). The walk was shown it in its first run and tapped it away.

## How honest is "Matched" on a Hard?

`node tools/first-win/hards.mjs 9 7 11`: a young party of five, all at one level, each of the first three armies' Hards once a save.

| Called | Levels 7 to 11, the buildings the camp calls for | Levels 7 to 17, the same | Levels 9 to 14, many buildings (`CASTLE=rich`) |
|---|---|---|---|
| Comfortable | none met | 18 of 20 (90%) | 5 of 5 |
| Matched | **14 of 36 (39%)** | 52 of 120 (43%) | 63 of 75 (84%) |
| Stretch | 7 of 48 (15%) | 26 of 105 (25%) | 41 of 60 (68%) |

By army at levels 7 to 11, called Matched: the Orc Warband 14 of 33, the Undead Legion 0 of 3; the Beast Packs' Hard is never called so.

The word is too kind by a long way for a player who has raised only what the camp calls for. It is about right for one who has spent every
crown on the castle, which the estimate does not count. (An earlier line here said such parties won 47 Hards of 47: those were the bot's
saves with every crown in the castle.)

**The change, of words only** (the director's word; `MATCHED_FROM` in `src/sim/armyChallenge.ts`): on Hard and above, "Matched" from a
strength of 1.1 times the target, not 0.9. A Hard called
Matched is won 32 times in 44 (73%) by a party with few buildings (6 of 10 at levels 7 to 11, few to judge by) and 31 of 32 by one with
many. Its price: with many buildings, fights of 0.9 to 1.1 won 32 times in 43 are called a Stretch. Normal is as it is (called Matched
and won 70 to 100 times in 100 along the path). Counting the castle in the strength as well would mend that price, but moves every
number the War Room shows. The camp would then point to the first Hards some levels later, since it goes by the same word.

The bot's 32 saves again under it: the third army beaten on run 6 (nine in ten by 7), 14 runs lost, both as before it. A test walks parties
of level 1 to 60 with one to five armies beaten: each is pointed at the best fight not yet won, a Stretch if that is all there is; where
every open fight is Overmatched the camp says so and what to do first, and now names the tier when that army is already beaten
("Golem Forge on Hard: Overmatched, you are likely to lose. First play the Orc Warband on Normal.").
