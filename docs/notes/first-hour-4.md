# FIRST-HOUR-4: the first hour played four times, and its pop-ups

The owner: "Play through the first hour of the game several times to see how it feels. What needs removed, fixed, cleared up. Especially with
the tutorial and popups." and "Our popups feel like distractions more than useful."

## How it was played

`node tools/first-hour-4/play.mjs <manner>` plays from an empty save, on a real clock, by real touches; `recorder.js` runs in the page and
keeps a line for everything that comes up over the game (when, its words, how much it covers, whether the fight stood still, the taps made
under it) and what each moment was spent on; `report.mjs` adds it up. The build was the one before any change here.

| Player | Manner | Played |
| --- | --- | --- |
| Careful | reads every word at about 240 words a minute, watches the film, casts, merges, follows every call | 44 min |
| Quick | half a second a card, film skipped | 58 min |
| Early loser | does what the tour asks and no more until its first run is lost (wave 8 of 15), then plays on | 31 min |
| Wanderer | skips the tour at its fourth mark, leaves the run by Home at wave 3, looks in every tab, the king, the trophies and Settings | 60 min |

Limits: a program's hands, not a person's; it cannot say a thing was fun. The careful and the losing plays stopped where the tool could not go
on (a drag it aimed wrongly, a button it did not know, so nothing after those points is counted), not where the game broke. The machine draws at 7 to 13 frames a second, so fights ran
about a third longer than they do on a phone. Everything was at 393x852, sound off.

## a) How much comes up, and where the time goes

Everything that came up (marks, cards, bubbles, toasts, speech, notices, banners, result cards, lines in place), and of those how many
stopped the player:

| | Careful | Quick | Early loser | Wanderer |
| --- | --- | --- | --- | --- |
| 0 to 10 min | 47, 21 stopped | 124, 42 stopped | 72, 26 stopped | 73, 12 stopped |
| 10 to 20 min | 75, 16 stopped | 96, 8 stopped | 84, 8 stopped | 79, 15 stopped |
| 20 to 30 min | 56, 29 stopped | 92, 11 stopped | 95, 14 stopped | 123, 4 stopped |

Seconds of each ten minutes. "Reading" is a card or a mark over the game; "between" is the wave's card, films and waits:

| | Careful: fight / reading / between | Quick | Early loser | Wanderer |
| --- | --- | --- | --- | --- |
| 0 to 10 | 178 / 292 / 86 | 284 / 78 / 107 | 233 / 188 / 66 | 244 / 123 / 87 |
| 10 to 20 | 330 / 53 / 101 | 293 / 20 / 117 | 307 / 48 / 103 | 178 / 153 / 62 |
| 20 to 30 | 101 / 232 / 13 | 306 / 29 / 125 | 221 / 85 / 109 | 258 / 17 / 123 |

- The careful player read for five of the first ten minutes and fought for three.
- From the end of the first run to the next fight took the careful player 8 min 21 s, the loser 3 min 40 s, the wanderer 4 min 27 s and
  the quick player 1 min 37 s.

## b) Every one of them, with a verdict

### The tour's marks: 24, to 8

| Mark | Verdict | Why |
| --- | --- | --- |
| Hire a hero; Set them on the field; One more; To battle | KEEP | the four things a first fight needs |
| Spend the spoils | KEEP | that gold carries over is not to be seen |
| Merge a pair | KEEP, never to one who has merged | the heart of the run |
| Your king's magic | KEEP, never to one who has cast | the one mark over a fight: a cast can only be learnt in one |
| Raise the Rookery | KEEP | the camp waits for it |
| Front and back; Into line | CUT | the drag was taught a moment before |
| Ten lives; Traits; Your heroes' skills; A lone copy | MAKE QUIET | to read in Settings, Tutorials |
| Again; The road ahead; Your run waits; The War Room | CUT | the gold button on the screen says it |
| Achievements | CUT | the trophy wears a red mark |
| Your first raven; Your heroes; Your king's spells | MERGE | into the building's own card, which has the button that goes there |
| The Daily | MAKE QUIET | |
| Pause, Decree and Auto marks | gone before | |

### The cards

| Card | Verdict |
| --- | --- |
| A rune | KEEP, once: a rune set on a hero cannot be guessed |
| Ultimates; The War Horn | KEEP, before a fight, never over it (past the first hour) |
| The Shop | KEEP: it speaks of money (the Play build alone) |
| Pause the fight; The daily battle; The Castle opens; Weaknesses; Harder tiers; Trait perks; Your warband; A second skill; Talent points; The Hero Field; The Rookery; Your battle slots; the quest board; Auto merge, Auto place, Rune Auto; relics, the Hall, the Chapel, the Eidolons | MAKE QUIET |
| Your king's Decree | not touched: the Decrees are going |
| The Rookery stands; The Hall of Heroes stands; The Mage Tower stands | KEEP: each opens a tab and leads to it |
| New spell tier unlocked, straight after the first Mage Tower | MERGE into the tower's card |

### The rest

| What | Seen | Verdict |
| --- | --- | --- |
| Counsel bubbles (chests, Recycle, Auto, a ready ultimate) | 4 kinds | CUT: the camp's call, the bench and the ring say each |
| Achievement, quest and clue toasts | 10 to 21 a play | MAKE QUIET: the run's recap lists them, the trophy and the board wear marks |
| "Your phone is working hard" | once a visit | CUT: nothing to do about it |
| Heroes' lines as they are hired or placed | half of all speech, 19 to 65 a play | MAKE QUIET: about a third as often, never on the trait chips |
| Duchess's bleats | 16 in the careful play | KEEP, but not over an open chest |
| King level 2 banner, over the wave's card | each level | for the owner: a line on the wave's card would do |
| Boss's entrance and named blows | each boss | KEEP: they are the fight |
| The first win: film, result card, "Unlocked", recap | 4 in a row | for the owner: MERGE the last three |
| The line under the trait chips; the Hire hint | all the time | KEEP: in place, stops nothing |

## c) What is confusing, broken, slow or dull, worst first

Pictures: `docs/samples/first-hour-4/worst-moments.jpg` on the branch, by its numbers.

1. **Dull: one army for over half an hour.** The quick player beat the Orc Warband's fifteen waves four times before it was sent to a
   second army, at 35 minutes. From the second time each wave pays a share. The gate is level 12, or level 8 with the Mage Tower
   (`firstWin.ts`), and the tower was the last thing it was led to (16). The wanderer came to the second army at 40 minutes and lost
   to it twice.
2. **Six explanations between the first win and the next fight** (1 to 6), one of them how to choose a warband, after it was chosen (6).
3. **A run lost at its last wave starts again from the first.** The quick player lost to the Lich King at wave 15 after twelve minutes.
4. **Broken: a tour's mark that came back after it was tapped.** It took turns with a counsel bubble, twelve times in a minute (7). On a slow
   phone the coach's look at the screen came between the tap and its being counted.
5. **The Hall of Heroes: four cards before the page is seen** (12). The Mage Tower: three (15).
6. **A card between the last boss's entrance and the fight** (11).
7. **Toasts on what they speak of** (8), and three in a row across the second fight (10).
8. **A hero's words on the trait chips at nearly every hire** (9), and the same few words: one line came up five or six times in half an hour.
9. **The camp shown unfinished under its first mark**, its plaques heaped in a corner (13).
10. **Duchess's line over the opened chests**, where she is not (14).
11. A small white "!" from an older pack over a hero at the campfire, unlike anything beside it (16).
12. A file asked for and not found as Duchess joined a fight: a portrait of hers that was never made, for her ultimate's slash.

The first fight, for what it teaches: hire, set down and Fight! are learnt in under a minute by doing. The second and third waves then carried
eight more marks for things that are plain on the screen.

## d) The rule

**A pop-up must be something the player cannot go on without. Each is told once, one between two waves at the most, none over a fight, and
never what the screen or the player's own hands have shown already. Everything else is a mark on the thing itself, or a page to open.**

(One exception to "none over a fight": the first spell, which can only be learnt there.)

## What changed (in the commit after this report)

- **The tour** is eight marks (`firstStepsRules.ts`). After the first deploy, one card or mark a deploy (`roomAtDeploy`, `deployShown` in
  `main.ts`). A merge made or a spell cast before its mark came is not told (`learnt`). Fight! is not lit while a hero that could stand waits.
- **The cards** are quiet unless marked `raised` (`tutorialRules.ts`): four are. The rest are in Settings, Tutorials, "new" until read, their
  count on the Settings row (`unreadTutorials`). No card is raised as a fight begins.
- **The counsel bubbles** are gone, code and all (`tips.ts`, `systemTips.ts`, the `#tip` bubble); four explanations took their words and the
  cut marks'. The Hire hint's words are `hireHint.ts`. A save's old `legends.tips` key is still wiped by Start over.
- **Toasts** for achievements, quests and clues are kept for the recap (`noteAchievements`, `noteLines`). The cool mode is noted in
  Diagnostics.
- **Speech**: a hire speaks 0.25 of the time (0.7), a placing 0.15 (0.5) (`quipRules.ts`); never on the trait chips, a chest or an arrival.
- **The quest board** says how a paper is begun, in the line under its name.
- **The camp's one call** names achievements to claim, after a building to raise and before the chests (`campCallRules.ts`): with the mark and
  the toasts gone the quick player had marched past ten unclaimed ravens.
- **Mended**: 4, 9 and 10 above; the first Mage Tower has one card.

**The director's answers, built after the report:**

- **1:** the second army opens after two wins on the first if it is Matched or better for the party, after three at a Stretch (`docs/notes/second-army.md`).
- **The first win's screens:** an army beaten has one, its result card, after its film. It names the army that has opened, and Continue goes to
  the camp; "Run recap" is a button beside it (`armyDone` in `main.ts`). A loss keeps its recap, with its advice.
- **The king's level** is a line on the wave's card (`waveCard.ts`), with its sound.
- **12:** Duchess's slash shows her painted face (`heroArtUrl`).
- The Decrees went with 0.817.0, and their card with them. Stamina, which came with it, was looked at under the rule: its count is in the top
  bar, one card explains it when tapped, and nothing comes up by itself.
- The rule is in `docs/notes/ui-standard.md`.

- **3:** a run lost on its last wave may fight it once more (LAST-WAVE RETRY, the owner's yes, built on another branch while this was
  written; not in the plays below).

Left: 11.

## Played again on the changed game

Two of the four, 32 minutes each, on the build with everything above and 0.817.0's changes in it. Everything that came up, and of those how
many stopped the player:

| | Careful before | Careful after | Quick before | Quick after |
| --- | --- | --- | --- | --- |
| 0 to 10 min | 47, 21 stopped | 44, 10 stopped | 124, 42 stopped | 75, 14 stopped |
| 10 to 20 min | 75, 16 stopped | 26, 5 stopped | 96, 8 stopped | 65, 2 stopped |
| 20 to 30 min | 56, 29 stopped | 44, none stopped | 92, 11 stopped | 67, 3 stopped |

- The careful player's first ten minutes: 269 s fighting and 144 s reading, where they were 178 and 292. Of the ten that stopped it, three
  are the title, the king and the band, one the film, five the tour's marks and one the rune.
- From the end of the first run to the next fight: careful 5 min 52 s (8 min 21 s before), most of it ravens sent one at a time; quick 1 min 56 s
  (1 min 37 s before: it now claims its achievements and opens its chests on the way, and sends more ravens).
- The quick player met the second army at 21 minutes, called Matched, where it was 35; it lost there at wave 11 of 15, and was at it again when the play ended.
