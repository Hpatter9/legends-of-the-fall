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
| A hurt passive's share | | "Below 35% hp ..." | `LOW_SHARE` 0.35; the executioner's "below 30%" is `EXECUTE_UNDER` 0.3 | | Yes (see "below a third") |
| A skill's level (1 to 5), every hero's every skill | use (casts, waves fought) | "Level 2: 8% stronger", "Level 3: 15% stronger, costs 10% less" ... | strength, cost and cooldown in the fight's own kit are the line's, for levels 1 to 4 | all four modes | Yes |
| Level 5 for the Knight, the Shambler, the Beastmaster and the Archer | | "Level 5: 30% stronger" | their own measure (`LV5_TUNE`) is on top: x1.17, x1.105, x0.845 and x1.52 of Level 1 (a little more for the skill of each whose step is strength) | | **No: words fixed; open 2** |
| "Lasts 15% longer" (Level 4), "25%" (Level 5) | | said of every skill | 63 skills have nothing that lasts (their probed Level 5 step is `pow`) | | **No: words fixed** |
| The cap (Level 5, 3,500 points) | | "Level 5 · Mastered" | points stop at 3,500; nothing more is earned | | Yes |
| Where use is earned | | the sheet's progress line | army runs and the Long Road (half under auto-replay); the daily and quest battles count nothing: the owner's rule | | Yes |
| A lost technique's level (the four Legendary books) | use | the sheet shows "Level 1 · 0 of 200 to Level 2" and the five levels' lines | its use was thrown away: it could never leave Level 1 | | **No: fixed (code)** |
| A book at the stall | 500 Common, 1,300 Uncommon at the first army (a quarter more each army on) | the shelf's price | that many crowns, one copy in the bag | | Yes |
| A found book | a chest | a Rare book | always Rare (`chestBook`); a chest marked sure always holds one (its comment: an army's first clear on Hard or above; the caller was not traced); a bronze chest never | | Yes |
| Study | 5 / 8 / 12 / 20 waves fought | "Study: N fights. A hero studies one fight for each wave it fights in" | exactly N waves the hero fought in; a wave sat out teaches nothing; the copy leaves the bag at the start; put down, it comes back with the fights kept | any mode's waves | Yes |
| The Library's study cut | a Library level | "study 8% shorter" a level | whole fights, rounded up: a Common book is no shorter until level 3 | | Partly (open 3) |
| A learnt book | the copy | "nothing is ever forgotten" | the copy is used up; the skill is known for good | | Yes |
| A book's skill in a slot (all 23 books, each slot) | none | the slot shows the skill | the fight's kit has it in that slot at the source's strength (times the book's `tune`), no skill in two slots, and the hero casts it in a played fight | army run played; the same boost in the others | Yes |
| Taken off | none | | the hero's own skills are back exactly; the book's is still known; the book does not come back | | Yes |
| The Scriptorium (Library 5): a book of another calling | the room | "at three quarters of its strength" | x0.75; one such book a hero. But a reload forgot it: the skill, its slot, and a book half read with its copy | | **No: fixed (code)** |
| A respec, all 70 trees | 50 crowns and 25 a point spent | "Respec (1000 crowns)" | exactly that is charged (a whole tree: 50 + 25 x 38 = 1,000); every point comes back (free = earned); bought points and their oaths stay; the same picks can be learnt again and give the same hero; a crown short, or nothing learned: nothing changes | the fight has no talent after it | Yes |
| What a hero has learned | points | the nodes' lines (earlier hunts) | in the fight in all four modes | | Yes |
| The daily against a levelled, ranked save | | "foes as strong as its heroes" (the daily's own rule) | the foes answer three quarters of the five's power: four ranks on each of the five (x1.36 health and attack) meet foes x1.31 | the daily | By design (open 5) |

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

## For the owner: two options each

1. **Levels 16 and 20 can cost a point of health or attack.** The scores' trim (`statPower.ts` `trimOf`) takes back the roster's mean
   score step at each level; at 16 and 20 a hero whose own score did not move loses a sliver: 47 of the 140 hero numbers at each of
   the two levels, never more than 0.15% (a Knight's health 1,124 → 1,123 at 16, a Druid's 841 → 839 at 20). Nowhere else.
   A: leave it; the level-up now lists only what rose, so nothing false is said. B: never let a level's trim lower a number below the
   level before (a floor in `statMults`); it moves every fight at those levels by under 0.2% and the recorded fights would need
   recording again. Recommended: A.
2. **Level 5 of a skill is weaker than Level 4 for three heroes.** The Knight (x1.17 against Level 4's x1.22, for two of his three), the Shambler (x1.105,
   x1.17 for Devour) and the Beastmaster (x0.845: below Level 1) have a Level 5 measure under 1 (`LV5_TUNE`, SKILLS-10's balance). Each also gains
   the Level 5 step (a tile of reach, a dire wolf), and the words now say the real figure, but "Mastered" lowering a skill reads
   badly, most of all the Beastmaster's Mend the Pack (x0.897, with no wolf to show for it). A: keep it, with the true words.
   B: hold each hero's Level 5 at Level 4's strength at least, and take the difference out of what compounds (the dire wolf's own
   numbers), re-measured with `node tools/kits/tune.mjs`. Recommended: B, when the hero table is next retuned.
3. **The Library's "study 8% shorter" a level is the most, not the rule.** Study is whole fights, rounded up. Common (5 fights): 5, 5,
   5, 4, 4, 3 at Library 0 to 5; Uncommon (8): 8, 8, 7, 7, 6, 5; Rare (12): 12, 12, 11, 10, 9, 8; Legendary (20): 20, 19, 17, 16, 14, 12.
   So Library 1 shortens only a Legendary book, and a Common one is no shorter until level 3. A: say it as it is on the Library's
   pill ("study up to 8% shorter a level, in whole fights"; `render/castleSpots.ts`, the castle worker's file, so not touched here).
   B: round to the nearest fight instead (Uncommon 7 and Rare 11 at level 1, Common 4 at level 2); a little faster study, no fight
   changes. Recommended: B and the words of A.
4. **An oath point can be bought when nothing is left to buy with it.** At level 100 a whole tree takes 38 of the 40 points the levels
   give, so the three oath points are spare by then, and "Oaths: 3 for a point" still takes the oaths. The oaths have no other use
   that the purchase blocks (the test shows awakening is never held up), so nothing is lost but the look of it. A: leave it. B: shut
   the button when no node could ever use the point. Recommended: B, a line in `canBuyPoint`, when the talents page is next open.
5. **The daily answers most of a paid step.** `dailyScale` raises the daily's foes by the day's five heroes' power to the three
   quarters: four ranks on each (x1.36 health and attack) meet foes at x1.31 of both at level 1 (x5.72 to x7.44 at level 30). It is the
   daily's written rule (`docs/notes/daily-goal.md`), so nothing was changed; it is here because "a rank is worth +8% everywhere"
   is not true of the daily. A: leave it. B: say so on the daily's card ("the day's foes rise with your heroes"). Recommended: B.

Not checked, and why: whether each of the `extra` and `reach` skills also has something that lasts for "lasts 15% longer" to act on
(the probe that writes `kits/lv5.ts` records only the first step a skill reads; the 63 `pow` skills, which read none, are fixed); the
layout of the changed lines on the three phones (a longer Level 5 line for four heroes; text only); the chests' tome and book odds
as shown in the chest shop (another area).

## What was run

- `npm test -- fix-paid-heroes`: 20 tests, pass.
- `npm test -- fix-paid-heroes ailments-identical awaken-mats awaken.test awakened-forms books castle-shop fix-words-heroes hero-figures
  jrpg-recap levels.test lost-techniques rankUp rankup-scores skill-levels spells-identity stall talents.test talent-auto hero-rise tomes
  chest-extras depth-build`: 215 tests, pass (the recorded fights among them).
- `npm run typecheck`: clean. `npm run web`: built.
- Throwaway measures in the scratchpad (not kept): the level table for every hero, the recap's gap to the fight, each skill's
  strength at each level, a lost technique's use, a book's cycle and a reload, the respec, the daily's scale, the study lengths.
- Not run: the full `npm test`, the balance sweeps, the page in a browser.
