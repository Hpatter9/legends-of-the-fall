# FIX-PAID: the castle

Everything a player pays crowns for in the Castle, held to what a real run gets from it. Each line below was measured: a save with
the building at that level, a run started by the sim's own function (`armyRun`, `startRoad`, `startQuestBattle`, `startDaily`), its
first fight made by `startStage`, and the hero's health, blows, steps, the purse, the king's mana, a chest opened, a book studied read
off it, against the same with the building a level lower. The test is `test/fix-paid-castle.test.ts` (20 tests); it walks the
catalogues, so a new level, building or room is checked too.

Known, and not mine (another branch has them; nothing here touches them): the Watchtower's first two levels (Lookout, Night Watch),
Last Rites (Chapel 3), and the two leftover Chapel readers (`tellSlots` / `slotWaiting`, the `'spellbook'` quest need).

## 1. Every promise checked

"Reaches": A an army run, R the Long Road, Q a quest battle, D the Daily. Costs are crowns, level by level.

| Thing | Cost | The words | What the code does (measured) | Reaches | Holds? |
| --- | --- | --- | --- | --- | --- |
| Treasury 1 to 5 | 50, 100, 180, 300, 500 | "+10 starting gold" a level | Purse at the start: army and road 65, 75 ... 115; a quest battle 471, 481 ... 521 | A R Q, not D (70 at every level) | Yes in A R Q. The cards said "every run": words fixed (the Daily) |
| Barracks 1 to 7 | 60, 120, 200, 320, 520, 850, 1400 | "+6% hp for every hero" a level | A Paladin's health 273, 289, 306 ... 371, 388 (+42% at 7); no cap | A R Q, not D (273) | Yes; same Daily note |
| Reliquary 1 to 7 | the same seven | "+5% attack" a level; "more relic shards at levels 2, 4 and 6" | Blow multiplier 1.05 ... 1.35, and a knight's first real blow is heavier at each level; a stash chest's bundle +1, +2, +3 shards at 2, 4, 6 (`openChest`), Hester's chests too; level 1 opens the relics; **level 5 adds a fifth bundle to Hester's Relic shelf, which no card said** | Attack A R Q, not D; shards in every stash and shop chest | Yes. Words added for the shelf bundle |
| Mage Tower 1 to 7 | 80, 160, 280, 450, 1000, 2500, 6000 | "levels 1 to 4 fill the mana 12% faster, 5 to 7 start each fight with 1 more mana"; "opens more of your king's spells" | Mana in 2 s of a real fight: +12, 24, 36, 48% then 48%; a fight starts with 4, 4, 4, 4, 5, 6, 7; every level opens a row in every school (two spells at level 1, one at each of 2 to 7, `learnBlock`) | Mana A R Q, not D; spells everywhere | Yes; Daily note says the mana is not there and the spells are |
| Stable 1 to 5 | 60, 120, 200, 320, 520 | "+4% move speed" a level | **Before: the step was shortened by a few ms and still ended on the same 100 ms tick. Level 1 moved 5 of 70 heroes on flat ground; 10 heroes gained nothing even at level 5.** After: every hero, every level, within 1% of its share over a walk | A R Q, not D | **No, fixed (code)** |
| Library 1 to 5 | 60, 120, 200, 320, 520 | "6% more XP from every fight; study N% shorter, N students at once" | XP x1.06 ... x1.30 (`fightXp`); students 2, 2, 3, 3, 4 (counted by starting real studies); study in whole fights, rounded up: Common 5, 5, 5, 4, 4, 3; Uncommon 8, 8, 7, 7, 6, 5; Rare 12, 12, 11, 10, 9, 8; Legendary 20, 19, 17, 16, 14, 12 | XP in every fight, the Daily's too (the page pays it) | XP and students yes. **Study: level 1 shortens only a Legendary book**; words fixed, and in round two the rule: to the nearest fight (Common 5, 5, 4, 4, 3, 3; Uncommon 8, 7, 7, 6, 5, 5; Rare 12, 11, 10, 9, 8, 7; Legendary 20, 18, 17, 15, 14, 12), the card "about ... (whole fights)" |
| Reading Room (Library 2) | in the level | "Each student can queue a second book" | `queueStudy` true with it, false without | the save | Yes |
| Archive (Library 4) | in the level | "Every boss weakness clue you find is written in full at once" | A boss with one clue found shows 3 lines with it, 1 without | codex, the fight's boss card | Yes |
| Scriptorium (Library 5) | in the level | "Read a book to a hero of another calling, at three quarters" | `crossOk` true only with it; `CROSS_TUNE` 0.75 on the slot (read, not fought) | the save | Yes |
| Chapel 1 | 200 | "its rooms watch over a hero that a life raises ... Vigil at level 2, Last Rites at level 3" | Nothing in a fight (the card says so) | - | Yes |
| Vigil (Chapel 2) | 450 | "In an army run, a hero a life raises stands up with a shield of 15% of its health" | A hero raised by a life in a real fight has a shield of 0.15 of its health. **An auto replay's runs had no orders at all, so no Vigil** | A (the Daily, road and quests never had it; the line says "army run") | **No in auto replays, fixed (code)** |
| Last Rites (Chapel 3) | 1000 | - | Known, not mine | - | - |
| Watchtower 1, 2 | 120, 350 | - | Known, not mine | - | - |
| Far Sight (Watchtower 3) | 800 | "The card after each wave names the next wave's foes" | Read only: `farSightLine` does it. It also sends every chosen army march by the army's first land (`defaultPicks`), which no card says. The Watchtower is another branch's: noted, not touched | A | Line yes; see "Noticed" |
| Mentors' Lodge 1 to 4 | 600, 1200, 2000, 3000 | "one mentor seat a level, one for each calling" | With heroes of level 60 in all four callings, exactly 0, 1, 2, 3, 4 can retire at levels 0 to 4 | the save | Seats yes. The mentor's perk reaches army runs only: owner's call, below |
| Rookery | free | "Send ravens to call new heroes" | `featureOpen('summoning')` only once it stands | - | Yes |
| Hall of Heroes | 50 | "every hero owned lends the roster its strength" | `featureOpen('heroes')`; `hall.ts` lends nothing before it | - | Yes (the Hall's own numbers are another area) |
| Eidolon Shrine | 400 | "Where the Eidolons are bound" | `featureOpen('eidolons')`; no chain offered before it | - | Yes |
| Build times | - | The time on the list, the card and the countdown | `buildMs` is what `startSite` sets and `worksLeft` counts: 1 min, 5 min, 20 min, 1 h, 3 h, 8 h, 24 h by level; the Chapel 5 min, 20 min, 1 h; Rookery at once, Hall 1 min, Shrine 5 min | - | Yes |
| Paying for a level | its price | The price on the list and the card | Every level of every site: a crown short starts nothing and takes nothing; the price is taken once; a second tap on it or on any other building while the builders are busy takes nothing; a level past the top takes nothing; the purse never goes below 0; all levels cost the sum of the list | - | Yes |
| A reload mid-build | - | "It carries on while the game is closed" | Saved and loaded at every level of every site: the price is neither taken again nor given back, the works come back with the same moment, the level rises once | - | Yes. One hole found and fixed: a clock set back |
| Paying to finish a build early | - | - | **There is no such thing in the game.** Nothing spends crowns or stones to shorten the works: the only code that sets or clears `works.doneAt` is `castle.ts` itself and the load (`meta.ts`, and the two refunds of buildings since removed) | - | Nothing to hold; see options |
| The keep card's pills | - | Gold, Attack, Health, Mana, Speed, XP | Were written by hand (10, 5, 6, 12, 4, 6) beside the rules; they matched. Now read from the rules, and the test holds each to a real army run at every level | - | Yes |

## 2. What I fixed

| File | Before | After |
| --- | --- | --- |
| `src/sim/battle.ts` `stepTo`, `STABLE_EVEN`, `Unit.stepOwed` | The Stable divided the step's ms; a fighter acts on the 100 ms tick, so a knight's 570 ms step at Stable 1 (548 ms) still ended at 600. Old rule on flat ground, heroes that stepped no faster than a level below: 65, 36, 69, 62, 56 of 70 at levels 1 to 5; mean real gain 1.3%, 12.1%, 12.6%, 14.9%, 19.8% against 4, 8, 12, 16, 20 promised; 10 heroes gained nothing at level 5 | With a Stable, the step is what it takes on the tick without it, less the Stable's share, and what the tick still makes the hero wait over that (under a tick, whole ms) is owed to its next step. Over a walk every one of the 70 heroes is within 1% of 4% a level, and each level is faster than the last. A fight with no Stable plays exactly as it did (`stepOwed` is never set); the foes walk as before. Behind its switch, on |
| `test/castle.test.ts` (the Stable's test) | Held the first step's ms to the old ms divided by the rate | Holds it to the step on the tick divided by the rate (the rule changed; the new file counts whole walks) |
| `src/sim/castle.ts` `settleWorks` | A device clock set back (or wrong when the level was paid for) left the builders waiting the difference too: thirty days back, a one-minute level stood in thirty days | The wait is never longer than the level's own time from now |
| `src/sim/march.ts` `standingVigil`, `withVigil`; `src/main.ts` (two places); `src/marchCard.ts` | An auto replay's first run was started with no orders ("marches plain") and its later runs by a bare `armyRun`: no Vigil in any of them | Both keep the castle's Vigil; chosen orders are left as they are. Not the road: `defaultPicks`' Far Sight road is the Watchtower's |
| `src/castleTab.ts` `keepPills`, `siteBenefit`; `src/castle.ts` | Pills and the build list's benefit lines written with their own numbers | Read from `bonusGold`, `heroBoost`, `manaRate`, `towerMana`, `moveRate`, `xpRate` |
| `src/castle.ts` keep card; `src/home.ts` building card; `src/castleTab.ts` `DAILY_BARE`, `dailyNote` | "Castle bonuses · every run"; "Upgrades last for every run you start from now on." | "every run but the Daily", and a line: "The Daily is fought without the castle's bonuses." Each building's card ends with its own note (the Library's: "Its XP counts in the Daily too."; the Mage Tower's: no mana there, the spells are) |
| `src/sim/sceneReveal.ts`, `src/quipData.ts` | Treasury: "Every run you start now begins with ..."; tip "to every run" | "..., the Daily aside, ..."; "to every run but the Daily" |
| `src/render/castleSpots.ts` `effectText` (Library) | "study 8% shorter" at level 1 | "study up to 8% shorter (whole fights)"; round two: "study about 8% shorter (whole fights)", see below |
| `src/sim/books.ts` `studyLength` (round two, the director's call) | whole fights, rounded up: Common 5, 5, 5, 4, 4, 3; Uncommon 8, 8, 7, 7, 6, 5; Rare 12, 12, 11, 10, 9, 8; Legendary 20, 19, 17, 16, 14, 12 at Library 0 to 5 | to the nearest fight: Common 5, 5, 4, 4, 3, 3; Uncommon 8, 7, 7, 6, 5, 5; Rare 12, 11, 10, 9, 8, 7; Legendary 20, 18, 17, 15, 14, 12. "Up to" would no longer be true (an Uncommon book at level 1 is 12.5% shorter), so the card says "about"; the test holds every book at every level to within half a fight of the share, and pins this table (`docs/notes/fix-paid-heroes.md`, round two, 3) |
| `src/render/castleSpots.ts` `effectText`, `src/sim/castle.ts` `perLevel` (Reliquary) | The level-5 shelf bundle untold | "; a second Rare bundle on Hester's Relic shelf" from level 5; the per-level line names it |

Recorded fights (`test/fixtures`): none holds a Stable or a Vigil, and none moved.

## 3. For the owner

**The Daily and the castle.** The Daily is built with no castle on purpose (`dailyRun`: the same fight for every save, its foes
scaled to the heroes' own power, not the castle's). A: keep it, and the cards now say so (done). B: give the Daily the castle;
`dailyScale` would then have to answer the castle too or a full castle (+42% health, +35% attack) makes it trivial, and
`npm run daily-rate` re-run. Recommendation: A.

**The Mentors' Lodge's perk reaches army runs only.** `main.ts` takes the run's snapshot of the perks (`legacySnapshot`) only when
`run.mode.kind === 'army'`; the hero's sheet says "apprentices +2% attack" with no place named, and talents (which the rule was
written to follow) count in every run now. The seats cost 600 to 3,000 crowns. A: take the snapshot for the road, quest battles and
the Muster too (one condition; +2 to +8% for apprentices there, so `node tools/long-road/reach.mjs` re-run). B: leave the rule and
add "in army runs" to `perkLine` and the Lodge's card. Recommendation: A for the road and the Muster, B's words if quest battles are
to stay as tuned.

**The Library's study.** Decided and built in round two (option B, the rule; the table above): study is to the nearest whole fight,
and the card says "about".

**Paying to finish a build early.** It is not in the game: the longest level is a day and there is no way to shorten it. A: leave
it. B: add "Finish now" for stones, priced by the time left (and then this file's tests should hold its price, its one charge and
its reload). Recommendation: A unless the day-long levels are felt as a wall; it is a design and a shop question, not a fix.

## 4. Noticed, not mine

- **Far Sight (Watchtower 3)** makes `defaultPicks` take "the first road", so every army march a player starts is fought on the
  army's first land, where without it the land is drawn by the run's seed from the army's lands. No card says so, and nothing lets
  the player choose. It belongs with the Watchtower's other two levels.
- **The hero's live stats** (`main.ts` `xpOf`) show "this fight's XP" by `fightXp(this.b)` with no rate, so with a Library, or on a
  harder tier, the number shown mid-fight is lower than what is paid at the end.
- **Other things that quicken a step** (a rune's or relic's move speed, haste) divide the same ms and meet the same tick, so small
  ones are lost the way the Stable's were. Only the Stable is paid for in the castle; the rest is the runes' and Boons' area.
- The old spellbook's "school marks" (`spellRanks.ts`: one a Mage Tower level) are read only by a view nothing shows; no card
  promises them now.

## 5. What ran, and what did not

Ran:
- `npm test -- fix-paid-castle castle.test`: 30 of 30.
- `npm test -- castle chapel rooms keep-map keep-lean hall-keep gear-gone march fix-words-quests fix-rules-quests fix-words-ui
  ui-standard scene-fixes daily-builds auto-everywhere`: 226 of 226.
- `npm test -- reveal quip fix-words fix-rules chapel lives ten-lives duel battle.test updates`: 229 of 229.
- `npm run typecheck`: clean. `npm run web`: built `out/web`.
- Throwaway measures (not in the repo): each building at each level in the four kinds of run; five heroes' first steps in a real
  fight at each Stable level, before and after; the old rule's count over the 70 heroes.

Did not run:
- The full `npm test`, any balance sweep, `tools/long-road/reach.mjs`, `tools/ten-lives/run.mjs`.
- The page in a browser: the keep's card (one more line under the pills) and a building's card (one more sentence in its note) were
  not looked at on the three phone sizes. The auto replay's Vigil is two lines in `main.ts`, read and type-checked, not played.
- The Muster and a duel were not measured: the Nemesis War is off. By reading, the Muster starts through `newRun(seed, party,
  m.castle, ...)` and a duel through `startStage(run)`, so both take the castle as an army run does.
- The Library's XP is multiplied in by the page (`main.ts`, `xpRate(this.meta.castle)`), which no test can import; the test holds
  `fightXp` at the rate, and the line that passes it was read.
