# FIX-PAID, the heroes: what a hero's growth costs and gives

The FIX-PAID pass over a hero's growth: levels, skill levels, ranks, awakenings, XP tomes, skill books and the talents' respec. Each
step was taken through the sim's own functions on a real save, the purse read before and after, and the hero read as a real run's
fight makes it (`startStage` of an army run, the daily, the Long Road and a quest battle, the hero placed with the boost the page's
`boostFor` builds). The earlier hunts' ground (the words of skills, ultimates, talents and passives) was not gone over again.

The tests are `test/fix-paid-heroes.test.ts` (20 tests). They loop over the catalogues (`ALL_HEROES`, `RANK_SHARDS`, `AWAKEN_*`,
`TOME_SIZES`, `BOOKS`, every hero's slots, `TREES`), so a hero, rank, tome, book, skill or tree added later is checked too.

## Every promise checked

"The fight" below is the placed unit's health (`maxHp`) and attack (`atkOf`) in the run's own battle.

| Thing | Cost | The words | What the code does | Where it reaches | Holds? |
| --- | --- | --- | --- | --- | --- |
| A level (2 to 100), all 70 heroes | XP | the level-up's "HP a → b", "ATK a → b" | health and attack rise at every level, first and last, but for a point lost at levels 16 and 20 (below) | army, daily, road, quest: the same hero in each | Yes, but for 16 and 20 (open 1) |
| The level-up's numbers (after a fight, and a tome's) | | "HP 1,076 → 1,092" | they were the level curve's alone, without the scores' shares, the talents' or the Hall's | the results screen, the tome card | **No: fixed (display)** |
| Talent points by level | | "a point every 3 levels, one more at each level milestone from 40" | `levelPoints`: exactly that; 40 at level 100, a whole tree is 38 | the talents page | Yes |
| An XP tome, each size | one tome | "250 / 5,000 / 20,000 XP for one hero" | that XP to that hero, one tome spent; at the cap the rest is lost and the card says how much first; none can be read (or spent) at the cap | the level the hero fights at | Yes |
| A tome at the stall | 150 / 2,000 / 7,000 crowns | the shelf's price | that many crowns, one tome in the bag; a crown short, nothing | | Yes |
| A rank (1 to 4), all heroes, at levels 1, 30 and 100 | nothing (a tap; the oaths are counted, not spent) | "+8% hp and attack a rank"; the Rank up card's before and after | at least x1.08 of each (the scores' steps add more on some ranks: a Knight's second rank is x1.123 health); the purse untouched; no fifth rank | all four modes | Yes |
| The Rank up card's Health and Attack | | "Health 1958 → 2195" | it left out the Hall's and the talents' shares the hero sheet has | the card | **No: fixed (display)** |
| An awakening (I, II), all heroes | 10 / 20 ores of its class; 6 / 10 spare oaths of 16 / 26 in all | "16 renewed oaths in all · uses 6 + 10 Oathgold"; "+8% hp and attack"; its passive, stronger at II | exactly those ores (no other ore), the spare oaths down by 6 / 10, the oaths in all, crowns and stones untouched; at least x1.08 (a Knight's are x1.120 and x1.118 health); the passive at strength 0.6 then 0.85; an ore short takes and gives nothing; no third step | all four modes | Yes |
| Oath points against awakening | 3 oaths a point, 3 points at most | "Spending oaths never lowers a rank" | with any number of points bought, both awakenings can still be paid at their totals; after both, the oaths left buy all three points | | Yes |
| An oath point with the tree paid for | 3 oaths | "Oaths: 3 for a point" | at level 100 the levels give 40 points and the whole tree takes 38: the point was sold and bought nothing. Round two: not sold | | **No: fixed (round two, 4)** |
| A hurt passive's share | | "Below 35% hp ..." | `LOW_SHARE` 0.35; the executioner's "below 30%" is `EXECUTE_UNDER` 0.3 | | Yes (see "below a third") |
| A skill's level (1 to 5), every hero's every skill | use (casts, waves fought) | "Level 2: 8% stronger", "Level 3: 15% stronger, costs 10% less" ... | strength, cost and cooldown in the fight's own kit are the line's, for levels 1 to 4 | all four modes | Yes |
| Level 5 for the Knight, the Shambler, the Beastmaster and the Archer | | "Level 5: 30% stronger" | their own measure (`LV5_TUNE`) is on top: x1.17, x1.105, x0.845 and x1.52 of Level 1 (a little more for the skill of each whose step is strength). Round two: never under Level 4's x1.22, for any hero | | **No: words fixed; then the rule (round two, 2)** |
| "Lasts 15% longer" (Level 4), "25%" (Level 5) | | said of every skill | 63 skills have nothing that lasts (their probed Level 5 step is `pow`) | | **No: words fixed** |
| The cap (Level 5, 3,500 points) | | "Level 5 · Mastered" | points stop at 3,500; nothing more is earned | | Yes |
| Where use is earned | | the sheet's progress line | army runs and the Long Road (half under auto-replay); the daily and quest battles count nothing: the owner's rule | | Yes |
| A lost technique's level (the four Legendary books) | use | the sheet shows "Level 1 · 0 of 200 to Level 2" and the five levels' lines | its use was thrown away: it could never leave Level 1 | | **No: fixed (code)** |
| A book at the stall | 500 Common, 1,300 Uncommon at the first army (a quarter more each army on) | the shelf's price | that many crowns, one copy in the bag | | Yes |
| A found book | a chest | a Rare book | always Rare (`chestBook`); a chest marked sure always holds one (its comment: an army's first clear on Hard or above; the caller was not traced); a bronze chest never | | Yes |
| Study | 5 / 8 / 12 / 20 waves fought | "Study: N fights. A hero studies one fight for each wave it fights in" | exactly N waves the hero fought in; a wave sat out teaches nothing; the copy leaves the bag at the start; put down, it comes back with the fights kept | any mode's waves | Yes |
| The Library's study cut | a Library level | "study 8% shorter" a level | whole fights, rounded up: a Common book is no shorter until level 3. Round two: to the nearest fight, and the card says "about" | | **Partly: rule and words fixed (round two, 3)** |
| A learnt book | the copy | "nothing is ever forgotten" | the copy is used up; the skill is known for good | | Yes |
| A book's skill in a slot (all 23 books, each slot) | none | the slot shows the skill | the fight's kit has it in that slot at the source's strength (times the book's `tune`), no skill in two slots, and the hero casts it in a played fight | army run played; the same boost in the others | Yes |
| Taken off | none | | the hero's own skills are back exactly; the book's is still known; the book does not come back | | Yes |
| The Scriptorium (Library 5): a book of another calling | the room | "at three quarters of its strength" | x0.75; one such book a hero. But a reload forgot it: the skill, its slot, and a book half read with its copy | | **No: fixed (code)** |
| A respec, all 70 trees | 50 crowns and 25 a point spent | "Respec (1000 crowns)" | exactly that is charged (a whole tree: 50 + 25 x 38 = 1,000); every point comes back (free = earned); bought points and their oaths stay; the same picks can be learnt again and give the same hero; a crown short, or nothing learned: nothing changes | the fight has no talent after it | Yes |
| What a hero has learned | points | the nodes' lines (earlier hunts) | in the fight in all four modes | | Yes |
| The daily against a levelled, ranked save | | "foes as strong as its heroes" (the daily's own rule) | the foes answer three quarters of the five's power: four ranks on each of the five (x1.36 health and attack) meet foes x1.31 | the daily | By design; the card says so now (round two, 5) |

## "Below a third"

The brief named a line that says "below a third" where the code uses 35%. FIX-WORDS had already changed them all (its table: the six
awakening passives in `awaken.ts`, the Reaper's ultimate, three deep talents); no player-facing line in `src/` says it now. What was
left was a code comment over the Reaper's `harvest` (`ultimates.ts`) and the Reaper's row in `docs/notes/ultimates.md`: both now
say 35%. The test holds every awakening passive that names a share of health to the fight's own constant (`LOW_SHARE`, and
`EXECUTE_UNDER` for the executioner's "a foe below 30% hp"), and fails on "a third".

## What was fixed

| File | Before | After |
| --- | --- | --- |
| `src/sim/skillLevels.ts` `SKILL_NAMES` | Held the heroes' own skills only. `settleSkillUse` drops any key not in it, so the four lost techniques (the Ninefold Cut, Words of Unmaking, the Hymn of the Long Dawn, the Old Hunger) never earned a point: 5,000 points of use left `skillUse` empty and the skill at Level 1, while the sheet showed its five levels. (`readSkillUse` would have dropped them on load too.) | The lost techniques' keys are in it. 600 points make Level 3, and the fight's slot is x1.15. Their own note says "it levels like any" (`docs/notes/lost-techniques.md`). |
| `src/sim/books.ts` `readBooks` | A learnt or half-read book had to be `suitedTo` the hero, so every load threw away the Scriptorium's book of another calling: the learnt skill and the slot it sat in, and a book being read vanished with its copy (not returned to the bag). | One book of another calling a hero is kept (never a lost technique, and only while the Scriptorium stands), as `crossOk` allows it. A second such book in a save is still dropped. |
| `src/sim/skillLevels.ts` `levelSteps(key, kind)` | "Level 5: 30% stronger" for every hero; "lasts 15% longer" for every skill. | With the hero's own Level 5 measure the line gives the fight's strength: the Knight "17% stronger (this hero's own measure)" (Hold Fast 24%), the Shambler 10% (Devour 17%), the Archer 52% (Double Shot 61%), the Beastmaster "15% weaker than Level 1" (Call of the Wild, Sic 'Em) and "10% weaker than Level 1" (Mend the Pack). A skill with nothing that lasts is not said to last longer. `fightHudRules.ts` passes the hero. |
| `src/sim/jrpgRecap.ts` `statsAt`, `src/sim/power.ts` `recapMult`, `src/jrpgResults.ts` | The after-fight level-up's "HP a → b" was base x level curve x rank. A Knight going 15 to 16 read "HP 1,076 → 1,092" while his health went 1,124 → 1,123. Over the roster the figure was more than 5% off for 93 of 140 numbers at level 30, rank 4; the worst were a Peasant at level 60, rank 6 (3,061 shown, 3,678 in the fight) and a Beastmaster at level 100 (attack 169 shown, 146 in the fight). | The numbers carry the six scores' shares at the hero's rank and the shares its talents and the Hall add: they equal the hero sheet's (`heroFigures`) and the fight's for every hero at the five level and rank pairs the test tries. A number that did not rise is not listed. |
| `src/tomeView.ts` | A tome's level-up said "+5% HP · +4% Atk": the curve's share of the base, also at a level that gave none. | "+16 HP · +1 Atk": the same numbers as the results screen. |
| `src/sim/rankStep.ts` `saveFigures`, `src/rankUpView.ts` | The Rank up card's Health and Attack rows left out the Hall's and the talents' shares: with the Hall at its cap a Knight's rank 4 read "1958 → 2195" beside a sheet that said 2134, and became 2393. | The rows are the sheet's before and after the step (the save is copied, the step taken on the copy), the Hall's own lift from the step in them. |
| `src/sim/ultimates.ts`, `docs/notes/ultimates.md` | "under a third of their health" (a comment and a note). | "under 35%". |
| `src/sim/equipFx.ts` | `EXECUTE_UNDER` private. | Exported, for the test. |

None of these moves a recorded fight: `ailments-identical` and `spells-identity` pass unchanged. The only change to any fight is a lost
technique's level, and only for a save that goes on to use one.

## Round two: the director's calls, built

The five options below were put to the director. Four were decided and are built here; levels 16 and 20 are left as they are.

### 2. A mastered skill is never weaker than at Level 4 (option B)

**The rule** (`src/sim/skillLevels.ts` `powAt`, read by `levelSlot`): at Level 5 a skill's strength is Level 4's at least, for every
hero, whatever its own Level 5 measure (`LV5_TUNE`) says. A measure under 1 can now only take back the last step's gain. The test
holds it for every hero and every skill, level by level: never weaker, never shorter-lasting, never dearer or slower than the level
below.

| Hero, skill | Level 4 | Level 5 before | Level 5 now |
| --- | --- | --- | --- |
| Knight: Shield Wall, Shield Rush | x1.22 | x1.17 | x1.22 |
| Knight: Hold Fast | x1.22 | x1.242 | x1.242 (as it was) |
| Shambler: Rotting Touch, Bile Spit | x1.22 | x1.105 | x1.22 |
| Shambler: Devour | x1.22 | x1.173 | x1.22 |
| Beastmaster: Call of the Wild, Sic 'Em | x1.22 | x0.845 | x1.22 |
| Beastmaster: Mend the Pack | x1.22 | x0.897 | x1.22 |
| Archer (a measure over 1) | x1.22 | x1.52, x1.615 | as it was |

**What compounds, and what was taken out.** `LV5_TUNE` was SKILLS-10's answer to three heroes whose mastered skills carried them
over the roster's band. For the Beastmaster the thing that compounds is named in its own comment: her wolves and the dire wolf that
only Level 5 brings. So her measure is now on that wolf (`LV5_OWN` in `src/sim/kits/lv5Tune.ts`: `beastmaster: { dire: 0.65 }`, her
old 0.65): the dire wolf a Level 5 call brings has 65% of a dire wolf's health and attack (`callWolves` and `callSummon` in
`abilities.ts`; the `dire` cast mod carries the share). A wolf from any other source is as it was. The line says it: "a dire wolf at
65% of its strength answers each call beside the wolf". The tuner takes it as the `w5` knob (`tools/kits/knobs.ts`).

For the Knight and the Shambler nothing was taken out, and this is the part to read. Their kits have no Level 5 summon; what Level 5
adds beyond strength is the rule's own (a tile of reach, 25% longer, cheaper, quicker). The one lever of that kind that could be
turned without breaking "never below Level 4" was the lasting (25% back to Level 4's 15%). It was tried and did not answer: the
Shambler's lift did not move (+4.8 both ways) and the Knight's went up, not down (+2.6 to +4.3). It was not built. So the two are a
little stronger at Level 5 than before, by under a point of wins in both cells measured:

| `node tools/kits/tune.mjs <knobs> 30 <stage> 12000 --skill-level 5`: lift over the roster's average | Knight | Shambler | Beastmaster | Roster |
| --- | --- | --- | --- | --- |
| Stage 90, before (round one's code) | +2.8 | +4.2 | +5.6 | 80.6%, spread 12.3 |
| Stage 90, the floor alone (dire wolf whole) | +2.6 | +4.8 | +5.6 | 80.7%, spread 11.9 |
| Stage 90, the floor, lasting at 15% for the two, dire wolf 65% (tried, not built) | +4.3 | +4.8 | +4.7 | 80.7%, spread 12.2 |
| **Stage 90, as built (the floor, dire wolf 65%)** | **+3.2** | **+5.2** | **+4.8** | 80.6%, spread 12.5 |
| Stage 110, before (the floor switched off for the measure, dire wolf whole) | +7.6 | +2.7 | +7.5 | 45.3%, spread 20.1 |
| **Stage 110, as built** | **+8.5** | **+3.3** | **+6.3** | 45.3%, spread 20.7 |

How far to trust it: each hero is in about 920 of the 12,000 fights, and a hero no knob touched moved by up to half a point from
one row to the next (the Knight and the Shambler between the second and fourth rows, where only the Beastmaster's wolf changed). So
the Knight's +0.4 and +0.9 and the Shambler's +1.0 and +0.6 are at the edge of what the tool can see, and the Beastmaster's -0.8 and
-1.2 a little past it. The floor alone did not move the Beastmaster at all at stage 90, so the 65% takes out more than the floor put
in: she was the highest of the three before and is a point nearer the roster now. If the owner wants her exactly where she was, the
one number is `dire: 1`.

The stage-90 sweep with every skill at Level 5 is itself wider than SKILLS-10 left it (spread 12.3 with the Siege Bot beyond 6,
where that note reads 7.9): the roster has grown by twenty heroes since. That is not this change's doing and was not retuned.

`test/hero-balance.test.ts` and `test/hero-balance-ultimates.test.ts` fight every skill at Level 1 (`tools/heroSweep.ts`: Level 1
unless `--skill-level` or `SKILL_LEVEL` is given), which this change cannot reach (`levelSlot` returns the slot itself at Level 1), so
they were not run. `test/army-pace.test.ts`, whose strong party has a mastered Knight, was run and passes.

### 3. The Library's study, to the nearest fight (option B, with a truthful word)

`src/sim/books.ts` `studyLength`: the fights are rounded to the nearest whole fight, where they were rounded up.

| Fights to study, Library 0 to 5 | Before | Now |
| --- | --- | --- |
| Common (5) | 5, 5, 5, 4, 4, 3 | 5, 5, 4, 4, 3, 3 |
| Uncommon (8) | 8, 8, 7, 7, 6, 5 | 8, 7, 7, 6, 5, 5 |
| Rare (12) | 12, 12, 11, 10, 9, 8 | 12, 11, 10, 9, 8, 7 |
| Legendary (20) | 20, 19, 17, 16, 14, 12 | 20, 18, 17, 15, 14, 12 |

Library 1 now shortens every book but a Common one. The words: the director asked for option A's ("up to 8% shorter"), but with the
nearest fight "up to" is no longer true: an Uncommon book at Library 1 is 7 fights of 8, 12.5% shorter, and a Common one at Library
2 is 20% shorter where the card says 16%. So the card says "study about 8% shorter (whole fights)" (`render/castleSpots.ts`
`effectText`), and the tests hold every book at every level to within half a fight of the share said. **This is a departure from
the letter of the decision; say if "up to" is wanted and the rule should be bent to fit it instead.** A study under way is simply a
fight or so nearer its end (`studyLeft` reads the new length). No fight changes.

### 4. An oath point is sold only while a talent is left for it (option B)

`src/sim/talents.ts` `canBuyPoint`, with the new `treePaid`: once the points a hero has (its level's and those bought) pay for its
whole tree (38), no more are sold. Before, a level-100 hero with a full tree (40 points from levels) could still spend 9 oaths on
three points that nothing could take. Measured for all 70 trees at every level from 1 to 100: a point is sold exactly while the
points in hand are under the whole tree's cost, and at level 100 the button is shut and the oaths untouched. On the talents page the
line under the button says "Every talent is paid for: no more to buy." in the place of "Spending oaths never lowers a rank." (the
same length, so the bar is no taller). Points bought earlier, on the way up, are kept as they were.

### 5. The Daily's card says its foes rise with the heroes (option B)

`src/dailyView.ts` `dailyFacts`: the run's facts on the Daily's start card have a fifth row, "Foes: rise with your heroes"
(`DAILY_FOES`). The rule (`dailyScale`) is untouched. The row is shorter than the "Run" row above it ("10 waves, a mid-boss at 5"),
so it fits the same list; the card is one row of 12 px text taller (about 19 px). The test reads the card's row and holds the rule
behind it: a fresh save's scale is 1, a save with every hero at level 30 and rank 4 meets a first wave with more than half as much
health again. Not looked at in a browser.

## For the owner: what is still open

1. **Levels 16 and 20 can cost a point of health or attack.** The scores' trim (`statPower.ts` `trimOf`) takes back the roster's mean
   score step at each level; at 16 and 20 a hero whose own score did not move loses a sliver: 47 of the 140 hero numbers at each of
   the two levels, never more than 0.15% (a Knight's health 1,124 → 1,123 at 16, a Druid's 841 → 839 at 20). Nowhere else.
   A: leave it; the level-up now lists only what rose, so nothing false is said. B: never let a level's trim lower a number below the
   level before (a floor in `statMults`); it moves every fight at those levels by under 0.2% and the recorded fights would need
   recording again. Recommended: A. **The director's call: left as it is.**
2. **The Knight and the Shambler at Level 5** are under a point of wins stronger than before round two (the table above), with
   nothing taken out. A: leave it; it is at the edge of what the sweep can see. B: find them a lever of their own (the Shambler's
   Devour grows him a tenth three times; the Knight's Shield Wall draws every foe within reach) and measure it over more fights.
   Recommended: A, until the Level 5 sweep is next retuned for the roster as it now is.

Not checked, and why: whether each of the `extra` and `reach` skills also has something that lasts for "lasts 15% longer" to act on
(the probe that writes `kits/lv5.ts` records only the first step a skill reads; the 63 `pow` skills, which read none, are fixed); the
layout of the changed lines on the three phones (a longer Level 5 line for four heroes; text only); the chests' tome and book odds
as shown in the chest shop (another area).

## What was run

Round one:

- `npm test -- fix-paid-heroes`: 20 tests, pass.
- `npm test -- fix-paid-heroes ailments-identical awaken-mats awaken.test awakened-forms books castle-shop fix-words-heroes hero-figures
  jrpg-recap levels.test lost-techniques rankUp rankup-scores skill-levels spells-identity stall talents.test talent-auto hero-rise tomes
  chest-extras depth-build`: 215 tests, pass (the recorded fights among them).
- `npm run typecheck`: clean. `npm run web`: built.
- Throwaway measures in the scratchpad (not kept): the level table for every hero, the recap's gap to the fight, each skill's
  strength at each level, a lost technique's use, a book's cycle and a reload, the respec, the daily's scale, the study lengths.
- Not run: the full `npm test`, the balance sweeps, the page in a browser.

Round two:

- `npm test -- fix-paid-heroes fix-paid-castle skill-levels talents awaken books library-rooms fix-words-heroes loose-ends castle-shop
  fight-hud stall ui-standard`: pass (`test/fix-paid-heroes.test.ts` is 23 tests now).
- `npm test -- books ailments-identical spells-identity nemesis-regression army-pace`: 23 tests, pass. The recorded fights replay the
  same: no recorded fight has a Level 5 skill of the three heroes, a book under study, or an oath point.
- Tests changed because the requirement changed, not to get them through: `test/fix-paid-heroes.test.ts` (the "a Level 5 under Level
  4 says so" pin is now "never under the level before, for every hero"; the study's pin is the nearest fight; the respec test's three
  oath points are given as bought on the way up, since level 100 no longer sells them), `test/fix-paid-castle.test.ts` (the Library's
  words and the table of fights), `test/skill-levels.test.ts` (the Knight's and the Beastmaster's Level 5 strength), `test/books.test.ts`
  (a Rare book at Library 5: 7 fights, was 8).
- `node tools/kits/tune.mjs <knobs> 30 90 12000 --skill-level 5`, four times, and at stage 110 twice (the table above); two parts at a
  time, about three minutes each.
- `npm run typecheck`: clean. `npm run web`: built.
- Not run: the full `npm test`; `hero-balance*` (Level 1 skills only, see above); the page in a browser (the Daily's card, the
  talents page's line and the skill sheet's Level 5 lines are text only and were not screenshotted).
