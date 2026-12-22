# FIX-LATE-GAME

What breaks after the first week, and what breaks when the calendar turns. Four parts: the calendar (below, done first: the New Year
was ten days off), late saves, a walk of every page on them, and real late runs.

## Part 1: the calendar

### How it was checked

- **The rules, a day at a time** (`test/fix-late-game-calendar.test.ts`): every day from 1 December 2026 to 5 March 2028 is handed to
  everything that takes a date: the daily (its theme, five heroes, ten waves, boss, seed), the day counts the quests use, both of the
  game's weeks, the stall's shelves, the caravan, the Warband chests; and the week's clock (`src/weekClock.ts`) is asked the time at the
  New Year, on both sides of both clock changes in the Mountains, and on the leap day.
- **The clock set wrong** (`test/fix-late-game-clock.test.ts`): builders, a recalled mentor's seat, a repeatable quest's rest, a quest's
  days and a streak, each written "while the clock was a year ahead" and read again with it put right; a day lived twice; the day's
  counts (auto runs, the daily's counted play) on an earlier and a later date.
- **The built page with the phone's clock in our hands** (`node build.mjs --out out/late-cal && node tools/fix-late-game/calendar.mjs`,
  on the listing's late save, 393x852): the New Year with the game open and untouched; the Daily's card read over midnight; the game
  put down on the 31st with a daily begun and picked up on the 1st; 28 February 2027 into 1 March; 28 February 2028 into the 29th and
  the 29th into 1 March; spring forward and fall back in the Mountains and in London; Chile, where midnight itself is skipped one night
  and the hour before it is lived twice another; a phone flown from Auckland to Honolulu (a day lived twice) and back (a day never
  lived); the clock set back a day; the clock set forward a year, the game played there, and put right. Each step writes what the save
  and the page say to `out/fix-late-game/calendar/calendar.txt` and fails on a page fault or a "NaN", "undefined" or "Invalid Date"
  on the page. A copy of the last run is `docs/samples/fix-late-game/calendar.txt`.

### Bugs, as a player would meet them (all fixed)

1. **Builders busy for a year.** Set the phone's clock forward (by hand, or a phone that wakes with a wrong date), start a building
   level, put the clock right: the builders showed months left, and since they do one job at a time nothing else in the castle could
   be built until then. Now a wait that is longer than its own length can only mean the clock went back, and it is brought back to its
   full length from now: a three-hour level has three hours left (`src/sim/clockBack.ts`, called as the home page draws and each
   second the builders tick). The same rule covers a recalled mentor's seat (seven days) and a sparring pair. The quest board already
   did this for its four-hour waits.
2. **A repeatable quest gone for a year.** The same clock, a repeatable quest handed in: its day's rest was counted from a day a year
   off, so it did not come back to the board for a year. A day later than today now counts as long ago (`daysSince` in
   `src/sim/quests.ts`); the same for an old save's failed quest and the Ledger's "back on the board in N days".
3. **"372 days left" on a quest with days to do it in.** Taken while the clock was ahead, a three-day quest showed a year and more.
   Its days now run from today, never more than the quest gives (`tickQuests`, `daysLeft`).
4. **A streak broken by flying west.** "Three days running": play on the 1st and the 2nd, cross the date line westwards so the phone
   says the 1st again, play: the streak fell back to one. A day lived twice now neither counts again nor breaks the streak. (A clock
   that was further ahead than a day still starts the streak again, on the day it is put right, and it builds from there.)
5. **The Daily's card read over midnight started the wrong day.** Open the card at 23:59 on the 31st (the Boar King, Crown and Lance),
   tap Fight! at 00:00: the run that started was 1 January's (a different boss, land and five heroes than the card had just shown).
   The day the card showed is now the day that starts and is counted (`src/main.ts`, `onDaily`).
6. **The camp did not see the day turn.** With the game open over midnight the camp kept yesterday's Daily mark (a cleared daily still
   ticked green, the red dot of a new one missing) and the board kept yesterday's papers until something else redrew the page. The camp
   now redraws within a second of the day's turn, when no card is open (`Home.tickWorks`, `dayShown`).
7. **A clock set centuries ahead stopped the page.** The daily's themes are laid out in blocks of eighteen days, each worked out from
   the one before by a call inside a call; a date in the year 3026 asked for a block twenty thousand deep and the page stopped with
   "Maximum call stack size exceeded". They are worked out in a loop now, with the same orders (the first 400 blocks hash the same
   before and after). No phone lets the clock go that far by its own settings; it is fixed because it was cheap to.

### Checked and found sound

- **Nothing dated runs out.** The daily's themes are not a list of dates: from 26 October 2026 on, every block of eighteen days is
  every theme once in an order worked out from the block's number, for ever. Checked for every day to March 2028 (a theme every day,
  never yesterday's host army or land, none back within fourteen days, every theme still coming round) and for 3,000 blocks (148
  years) that an order is always found. The boss of the day, the land and the seed come from the date alone. No banner, list or table
  in `src/` is keyed by a year; "2026" appears only in the Updates page's dates and in comments.
- **The New Year, open and closed.** The date key (yyyymmdd) is the phone's own calendar day; 31 December 2026 and 1 January 2027 are
  two ordinary days. A daily begun on the 31st and left stays the 31st's run; the 1st has its own, not tried, counted on its first play.
- **A week that spans the year.** The King's free respec turns on Monday 00:00 Mountain time: Monday 28 December 2026 to Sunday
  3 January 2027 is one week, the 4th starts the next; the week's number runs on over the New Year (it counts weeks since 1970, not
  weeks of a year).
- **28 February 2027 and 29 February 2028.** Day counts go on by one a day through both; a streak holds over the leap day; the page
  names "Monday 1 March" and "Tuesday 29 February".
- **Both clock changes.** The week's clock reads the Mountain day through `Intl`, so the 23-hour and 25-hour Sundays are still one day
  each and the week turns at Monday's midnight (06:00 UTC in summer, 07:00 in winter). The quest board's "until midnight" is the
  phone's own next midnight, also right where midnight is skipped (Chile).
- **Time zones.** Timers (builders, the board's four hours) are kept in the world's clock, so a flight does not move them. The day's
  things follow the phone's own day: flown west over the date line the player meets the earlier day again with its own daily, a
  restocked board and a day's auto runs; flown east the day never lived is simply missed.
- **A clock set back a day, or forward a year and back.** The day's counts (auto runs, chest shop and stall stock, the Council's
  turns, the daily's counted play) are all "is it the same day as written", never "is it later", so nothing is stranded: the day
  gone back to is a day like any other. This is also how a player who sets the clock can take a second day's stock; that is
  true of every game that trusts the phone's clock, and is left alone.
- **Quests and the board's refill, Starfall and the pity counters, "new version" notices.** The board restocks on any day that is not
  the day it was last stocked. Starfall and the pity counters are counts of draws; no date is in them. The Updates dot and the
  new-version check compare version numbers, never dates. No test and no tool the tests run reads the real clock, so none will start
  failing on 1 January.

### One week, turning on Monday (agreed with the director)

The King's free respec and Rustam's caravan turned on Mondays, but "the week's first daily clear" (the Warband chests) and the "one plea
a week" turned on **Thursdays** (their weeks were counted in sevens from 1 January 1970). From Monday 4 January 2027 they turn on Monday
too, by the phone's own day as the caravan does (`weekOf`, `MONDAY_WEEKS_FROM` in `src/sim/council.ts`). The respec keeps Mountain time.
The changeover cuts no week short and pays nobody twice: the week that began on Thursday 31 December runs on to Sunday 10 January,
eleven days, once. Claimed from 31 December on, the next comes on Monday the 11th; not claimed, it is still there on the 4th. Weeks
before 31 December are as they were. Tested with a save that has claimed and one that has not, for the plea and for the chests. The chests were also walked in the
page on 4, 5 and 11 January at 393x852, 360x780 and 412x915 (`calendar.mjs changeover`; `docs/samples/fix-late-game/changeover.txt`).
The plea cannot be met by a player today: the Nemesis War, which sells it, is switched off (`NEMESIS`).

### The starter pack's 72 hours

8. **The offer stood for a year.** Clear the second army while the phone's clock is a year ahead, put the clock right, and the Shop
   offered the starter pack with "8832 h left". A start later than now is now brought back to now: 72 hours, no more (`noteStarter`,
   `starterState`, `starterLeft` in `src/iapRules.ts`).

Found sound: a clock set forward and put right loses nothing (the offer reads gone while it is ahead and is back with the time it truly
has left; its start is never rewritten), and a day's turn or a flight does not move it. Setting the clock back can stretch it to 72
hours from that moment; a player who keeps setting the clock back can keep it open, as with anything that trusts the phone's clock.

### For the owner (unchanged in the game)

- **A day never lived breaks a streak.** Flying east over the date line skips a calendar day, and a "days running" quest starts again.
  Options: (a) leave it (rare, and the quest only starts again); (b) forgive one missed day when the day before was counted.
  Recommendation: (a).

## Parts 2 to 4

The late saves and the walk of every page on them: `fix-late-game-saves.md`. The late game played: `fix-late-game-play.md`.
