# FIX-PAID: the hall

What a player pays for, raises or collects in the Mentors' Lodge, the Hall of Heroes, resting, the hero quests and the Mythics' quests,
held to what the game says it gives. Each promise was measured in the simulation: a save built through the sim's own functions, a real
run of each mode, a real fighter made from the boost the page builds (`boostFor` in `main.ts`, rebuilt in the test from the same sim
functions), and the purse before and after a claim. The tests are `test/fix-paid-hall.test.ts`; every loop walks a catalogue, so a new
Lodge level, perk, hero, trait set or quest is checked too.

## Every promise checked

| Thing | Cost | The words | What the code does | Where it reaches | Holds? |
| --- | --- | --- | --- | --- | --- |
| Mentors' Lodge, levels 1 to 4 | 600, 1,200, 2,000, 3,000 crowns | "one mentor seat a level, one for each calling" | `startSite` takes the price once; `seats` is the level; a level-60 hero of a new calling can take each new seat, and no more than that | the castle | yes |
| A mentor's perk (70 heroes, 3 bands: 210 lines) | a level-60 hero leaves the party | "apprentices +2% attack", "+3% health", "start each wave with a 4% shield" (more at 80 and 100) | the fighter's attack is x1.02 / 1.03 / 1.04, its health x1.03 / 1.045 / 1.06, its shield 4 / 6 / 8% of its health, exactly; a hero of another calling is untouched | round one: army runs only. **Round two: every run** (an army's, the Daily, the Long Road, a quest battle; `takeLegacy`) | round one: no, the line named no place, fixed (words). **Round two: yes, fixed (code)**, the words name no place again |
| A mentor's catch-up XP | the same | "apprentices below half this hero's level earn +50% XP" | 100 XP becomes 150 at level 1 and at level 39 under a level-80 mentor; 100 at level 40; 100 for another calling | every mode's fight XP | yes |
| The live stats' "XP from this fight so far" (round two) | - | "About +N XP from this fight so far (paid when it ends)" | round one: `fightXp(b)` bare, "before bonuses". Now the settle's own sum (`paidXp`): the Library's, the tier's, the army's and the march's rates, a mentor's catch-up, a rested hero's half | every mode's fight | **no before; fixed (code)** |
| Hall of Heroes: each hero's row | ranking a hero | "+0.2% HP" at rank 1 | the hero adds 0.15% (0.08% crit) a rank | the Hall's page | **no: rounded to one decimal** ("+0.2%" for 0.15%, "+0.5%" for 0.45%, "+0.1% Crit" for 0.08%). Fixed (words) |
| Hall of Heroes: the bonus | the same | "Your Hall: +9% HP, +8% ATK, +3% Crit, +6% Skill charge"; "counts in every fight but a duel" | measured on a fighter with the Hall on and off: health, attack, crit and skill charge each up by exactly the share its row tells | an army run, the daily, the Long Road, a quest battle (and the Muster, by the same path) | yes |
| Hall of Heroes: the caps | | "of +9%", "of +8%", "of +3%", "of +6%" | with all 70 heroes at rank 6 each stat is its cap, and the fighter has the cap and no more | as above | yes |
| Hall of Heroes: a duel | | "every fight but a duel" | the duellist's fighter is the same, to the point of health, as one made with the Hall switched off | the one place a duel begins (`withoutHall`) | yes |
| Hall of Heroes: before it is built | 50 crowns | the building's card: "every hero owned lends the roster its strength" | no bonus while the Hall of Heroes does not stand; all of it once it does | | yes |
| Trait sets (every set) | owning every hero of a trait | "6 ravens · 600 crowns" and the title | the purse rises by exactly that; the title is in the Hall's head; a second claim, the sweep, and a claim after a save and a load all pay nothing | the purse | yes |
| The Rookery's set flag | | "Completes Undead", "Undead −2" | a hero flagged "Completes" does complete the set, which can then be claimed; the count is the heroes missing | the Rookery | yes |
| Rested | three army runs sat out | "sat out the last 3 army runs: +50% XP this run" | **the run's last fight paid no bonus**, and **a finished run was counted as sat out again each time a raven was sent** | army runs (by design: the mark and the bonus are an army run's alone; a daily, a road or a quest run neither spends nor counts a rest) | **no, twice.** Fixed (code) |
| Every quest's reward (343 quests, 363 claims; the 10 hero quests, the 15 Mythic parts and the 5 kings' among them) | the quest | the paper's reward line and the hand-in card's rows | the purse, the chests, tomes, ores, books, oaths, pleas, heroes and kings after `handIn` are the card's rows, no more and no less; a second hand-in changes nothing | the purse | yes |
| A hero quest's end | | "the stranger answers your call" | the hero joins once, at level 1; a save that has it is paid the other reward, as its card then says | | yes |
| A Mythic's two preparing parts | | "1200 crowns · 2 ravens" | exactly that | | yes |
| A Mythic's trial | | "an ancient legend answers your call" | the Mythic joins once at level 30, and a fighter made of it has its ultimate (a level sooner it would not); a save that has it is paid 3,000 crowns and 10 ravens | every fight | yes |
| A Mythic's trial replayed | a hard trial won, without a Mythic | "gains 2 renewed oaths from the trial (once a day)" | through the game's own settle: nothing for the first win, 2 oaths for a replay won, none again the same day, 2 the next day | the Mythic's rank | yes |

## What I fixed

1. **The Hall told a rank's share as more than it is** (words). `src/sim/hall.ts`, `pct`.
   Before: one decimal place, so a rank-1 Knight's row read "+0.2% HP" and the head "Your Hall: +0.2% HP" for +0.15%; rank 3 read "+0.5%"
   for 0.45%; a rank-1 Assassin "+0.1% Crit" for 0.08%, rank 3 "+0.2%" for 0.24%. Measured: the fighter's attack was x1.0015 where the
   page said +0.2%.
   After: to the hundredth of a percent: "+0.15% HP", "+0.45%", "+0.08% Crit". The caps and whole numbers read as before ("+9%").
2. **A rested hero got no bonus in its run's last fight** (code). `src/sim/hall.ts` (`restedOf`, `restedXp`'s third argument),
   `src/main.ts`.
   Before: the page settled the fight first (`settleRun`, which starts the rest again once the run is over) and paid the XP after, asking
   the save who was rested: nobody, by then. So the fight that ends an army run, the last boss or the loss, paid a rested hero 100 for
   100 while its bench mark said "+50% XP this run".
   After: the page asks who came rested before the settle and pays the XP with that answer: 150 for 100 in every fight of the run, the
   last too; the rest is spent when the run ends, and the next run pays 100.
3. **One finished run made every hero left at home Rested** (code). `src/sim/hall.ts` (`noteRest`), `src/sim/modes.ts`,
   `src/sim/run.ts` (`Run.restNoted`).
   Before: `settleRun` counts "an army run has ended" whenever it is called with a finished army run, and the page calls it again, to check
   the achievements, after every raven sent. Measured: one run ended, then two more checks, and every hero not in it stood at 3 of 3,
   Rested, having sat out one run.
   After: a run's end is counted once (`Run.restNoted`, kept with the run). A run saved before this fix has no mark, so its end can be
   counted once more; after that it holds.
4. **A mentor's perk named no place** (words). `src/sim/legacy.ts`, `perkLine`.
   Before: "Shield-Call: apprentices start each wave with a 4% shield", "apprentices +2% attack": read as every fight's.
   After: "in army runs, apprentices start each wave with a 4% shield", "apprentices +2% attack in army runs". The rule is the design's
   (docs/notes/depth-design.md, 8: "Perks count where talents count (armies), not in the daily"), so the words were brought to it; see the
   first option below.

## Round two: what the director decided, built

5. **A mentor's perk counts in every run** (code; fix 4's words are taken back). `src/sim/legacy.ts` (`takeLegacy`, `perkLine`),
   `src/main.ts` (`startRun`), `tools/long-road/reach.ts`.
   Before: `main.ts` kept the snapshot (`Run.legacy`) only for `run.mode.kind === 'army'`; measured in round one, the Daily, the road and
   a quest run had none. After: the sim's `takeLegacy(meta, run)` is asked for every run the page starts, with no mode in the way (the
   Muster too, when the War returns), for the party and for every hero the run can field (its pool, a quest battle's cast). A run that
   has its snapshot keeps it (a run taken up again, a road walked on, a mentor recalled mid-run), so its fights replay. The line reads
   "apprentices +2% attack" again, naming no place. Measured in the test: every one of the 70 perks at its first band, on a real fighter
   of an army run, the Daily, the Long Road and a quest battle: attack x1.02, health x1.03, a 4% shield, each exact; the other two bands
   in an army run. Rest (the +50% XP) is untouched: it is still the armies' own.
   **The road, measured again** (`node tools/long-road/reach.mjs --levels 40,60 --castles half --saves 14`, and the same with
   `--mentor atk|hp|shield`: a level-100 mentor of that perk seated in all four callings, so all five of the bot's heroes are apprentices
   at the top band; only the perk differs, the same seeds). Median stage reached (least to most):

   | Level | No mentor | Attack +4% | Health +6% | Shield 8% |
   | --- | --- | --- | --- | --- |
   | 40 | 89 (69 to 119) | 89 (69 to 119) | 99 (69 to 109) | 69 (59 to 109) |
   | 60 | 89 (59 to 119) | 136.5 (69 to 139) | 109 (59 to 119) | 114 (59 to 139) |

   (Level 20, an earlier run of six saves: 44 with and without, every perk.) **At level 60 the gain is large**: the median walk is 20 to 47 stages longer,
   two to five stretches. It is not even: at level 40 the attack perk moves nothing and the shield's median is 20 stages *shorter*
   (the fights fall out differently and one lost stretch ends a save's walk, so the measure is steep-sided), but the direction at 60 is
   plain in all three. This is the most a Lodge can give (four seats, four level-100 mentors); one level-60 mentor gives half the number
   to one calling. So the table is an upper bound.
   Decided by the director: the perk stays on the road and the road's curve is left alone, as a player with a full Lodge has earned the walk.
6. **The live stats' XP is the XP paid** (code). New `src/sim/fightPay.ts` (`xpRateOf`, `restedFor`, `paidXp`, `liveXp`);
   `src/main.ts` (the settle and `xpOf`); `src/heroLiveRules.ts` (the note's words).
   Before: the panel showed `fightXp(this.b)[kind]`, "before bonuses": with a Library, on a harder tier, under a mentor
   or rested it was lower than what was paid (an apprentice in a Normal army run with no Library: 18 shown, 24 paid). After: the settle and the panel ask the same function, so they cannot drift; the page multiplies no XP of its
   own (the test reads that `main.ts` has no `fightXp(` left). Measured in the test, in 16 real fights (an army run on each of the five
   tiers, the Daily, the Long Road and a quest battle, with no Library and a full one, a mentor at 100 over apprentices at 20, a rested
   wizard): mid-fight and at the end the number shown is its parts (the bare XP x 1.06 a Library level x the tier's rate x the army's
   share, x1.5 for an apprentice, x1.5 for a rested hero in an army run), the panel's line says that number, and after the settle the
   save's XP has risen by exactly the number last shown. Undone by hand (the old bare `fightXp`), the test fails: "samurai shows 18, its
   parts make 23.9".

No recorded fight moved: the rest and the words touch no fight, and `ailments-identical`, `spells-identity`, `stats` and `skill-levels`
pass as they were.

## For the owner

1. **Should a mentor's perk count outside the armies?** Decided: B, every run. Built in round two (5 above).
2. **A rested hero's bonus is an army run's alone.** In the daily, the road and the quests a rested hero earns no more, and its rest waits.
   The mark is only shown in an army run, so nothing is promised falsely.
   - A: leave it.
   - B: pay it in every mode, and spend the rest at that run's end.
   - Recommendation: A. The rest is counted in army runs sat out, so it is the armies' own nudge to rotate.
3. **The apprentice's line "+50% XP to level 30"** is the mentor's level halved and rounded down. Under a mentor of an odd level (61) the
   bonus is still paid at level 30, until 31. It gives more than it says, by one level in two.
   - A: leave it. B: say "below level 31" (`Math.ceil`). Recommendation: A, it is harmless.
4. **Not mine, but found here: the Informant's runs are counted the same way the rest was.** `settleRun` also calls `endInformant` for
   any finished army run it is handed, and the page hands it the finished run after every raven sent, so each raven takes a run off the
   Informant's count (`src/sim/spare.ts`, `inf.runs--`; only while the Nemesis War is on). I did not touch it: it is the War's.
   - A: guard it by the run, as the rest now is. B: have the page's check after a raven not call `settleRun` at all, only the
     achievements. Recommendation: B, it closes the door for anything else that is counted at a run's end.

## What I ran

- `npm test -- fix-paid-hall`: 15 tests, 15 pass. With the old rounding and the old counting put back by hand, tests 5, 6 and 11 fail
  ('knight at rank 1: "+0.2% HP" for 0.0015'; 'attack x1.0015 for +0.002'; 'not after 1 runs'); the fixes were then restored.
- `npm test -- fix-paid-hall hall legacy mythic modes.test council.test daily.test achievements fix-rules-quests fix-words-talents
  fix-words-ui fix-words-quests stats-rest background-rest ailments-identical spells-identity stats.test skill-levels quests.test
  quest-battles owner-list-b codex.test tutorial`: 305 tests, 305 pass.
- `npm run typecheck` and `npm run web`.
- Round two: `npm test -- fix-paid-hall` (16 of 16); `npm test -- legacy hero-live fix-paid-hall fix-paid-castle hall guest levels
  castle.test long-road fix-words` (256 of 256); `npm test -- ailments-identical spells-identity nemesis-regression` (4 of 4);
  `npm run typecheck`, `npm run web`; the road measure in 5 (about ten minutes, two processes).
- Throwaway measures in the scratchpad (not kept): the Hall's shares on a fighter in each mode, the rest before and after a settle, and
  every quest handed in.

## What I did not do

- The full `npm test`, and any balance sweep.
- The phone screens: the changes are two lines of words and the XP of a fight; no layout moved, and I took no screenshots. Round two
  the same: one line of the hero's sheet is shorter and one of the live panel's notes has a new number; neither was looked at on a phone.
- A duel begun for real (it needs a nemesis standing in a wave): the duellist's boost was measured on a fighter of the run's own fight,
  and the one line of the page that begins a duel is read by the test.
- The Warchief's Muster as a run of its own: it builds its fighters by the same path as the four modes measured.
- Hero levels, ranks, awakenings, tomes, books and talent respecs (another worker's); the ordinary quests' papers and riders (FIX-WORDS,
  FIX-RULES): only what a hand-in pays was measured here, for every quest, since it is one loop.
