# DAILY-LATE: the daily stays a contest for heroes past level 60

The owner's yes to the second of `fix-late-game-proposals.md`. The daily is meant to be cleared about 70 to 75% of the time; from about four months in it was
cleared every day.

- **The rule** (`lateAnswer` and `DAILY_LATE` in `src/sim/modes.ts`): each of the day's own five heroes past level 60 adds its fifth, up to foes 2.4 times
  as strong with all five at 100, and up to 27% more again as they awaken: 3.05 times for a finished save.
- **At level 60 or below nothing changes**, awakened or not: the run is the same to the letter (`test/daily-late.test.ts`). Only the day's five are read,
  so one strong hero who is not among them costs nothing.
- A daily already under way keeps the strength it began with.

Played with the rule in (`node tools/fix-late-game/daily-late.mjs --who maxed,y100 --dates 240 --x 1`):

| Save | Cleared | Dates |
| --- | --- | --- |
| Finished: every hero 100 and awakened | 73% | 240 |
| Every hero 100, none awakened | 72% | 240 |
| Every hero 90 | 88% | 60 |
| Every hero 80 | 95% | 60 |
| Every hero 70 | 100% | 60 |
| A year of ordinary play | 97% | 60 |
| Four months of ordinary play | 98% | 60 |
| New, a month, year-in (none past 60) | 73%, 88%, 100%: as they were | 60 |

Good to about 3 points at 240 dates, 5 at 60. A small change in strength moves the finished save a lot (2.95 times gave 82%, 3.1 gave 68%), so anything that
makes a finished party stronger will want this measured again.
