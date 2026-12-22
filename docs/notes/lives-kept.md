## LIVES-KEPT: no free retries, and Last Rites saves a life

Branch `claude/fix-runs`. The owner's two decisions about a run's ten lives (`ten-lives.md`).

### 1. Closing the page gives no life back

*Before:* a run is saved as each wave begins and not again until it ends (FIX-SAVES), so closing the page mid-fight and pressing Continue
fought the wave again with every life the fight had spent given back.

*Now:* each life is written into the saved run the moment it is spent (`src/sim/livesKept.ts` `keepLives`, called from `onLives`), so it
holds when the phone ends the app with no warning. **Only** the count of lives is written, with the party's falls and Last Rites once used:
the wave still begins again from its deploy with the gold, heroes, runes and places it had.

- **Never twice for one fall.** The wave fought again starts with what was left and counts only what it loses itself. A party's
  fall is kept too, so the star for "Clear without the whole party falling" cannot be saved by closing the page. Its Hire gold is not (the wave
  has the gold it began with): the fall is marked unpaid (`Run.fallsUnpaid`), and one in the wave fought again pays in its place.
- **Every mode with lives:** armies, the daily, the Long Road, the Muster and quest battles, each in its own slot. The saved copy is
  changed only if it is the same run on the same wave and not over.
- **Old saves** need nothing: a run saved by an older version loads as it did.

**With no lives left.** Two cases:

- *Closed before the last hero is down:* the wave is offered again and can be won: every hero can be placed, at full health, but nobody
  who falls rises.
- *Closed once the last hero is down* (the two seconds before the result shows): the run is lost. The saved run is marked at that moment
  (`keepFall`, `Run.fell`), and as the game next starts it is ended as its result would have ended it (`settleFallen`: the army's best
  wave, the daily's day, the trophies home), Continue is not offered, and a card at the camp says "Your run is over". What is not paid is the
  small XP a lost wave gives its heroes: the fight it is worked out from is gone. A duel lost is not a wave lost and is not marked; nor is
  a quest battle, whose next try is free anyway.

**What closing still gives** (for the owner to know, not changed): a hero who is down but has not risen yet has cost nothing, so closing
inside its five seconds saves that one life; with no lives left, closing before the last hero falls still gives the wave another go; and a
wave's own star for "No one fell" is judged on the wave as it was last fought.

**The way back in says the lives:** the camp's "Continue · wave 7/15 · 4 lives left", the road's "Your warband waits · 4 lives left", the
Muster's "Resume the Muster · ..." and a quest battle's "Continue · ..." (`src/livesKeptRules.ts`).

### 2. Last Rites (the Chapel's third level, 1,000 crowns)

*Before:* the first hero to fall rose at 15% of health after ten seconds. A life already raises a hero at half after five, so the 1,000
crowns bought next to nothing.

*Now:* "Once in each army run, the first hero a life would raise costs no life." (`FightLives.rite`, `raise` in `src/sim/lives.ts`.) The
hero rises as it always did, no heart fades, and "Last Rites · no life spent" shows under the hearts. If the whole party is down at once,
one of them costs none. With no lives left no life would raise anyone, so it does nothing. It is marked used in the saved run at once
(`ritesUsed`), so closing the page does not bring it back.

**What it does to the armies** (`node tools/ten-lives/run.mjs rites new|mid|full`: the same saves and seeds without and with it; 20 runs a
line, 140 where the first 20 did not all end the same way; "±" is one standard error of the change):

RITES_TABLE

### Checks

- `test/lives-kept.test.ts`, `test/chapel-rooms.test.ts` (Last Rites), `test/fix-words-quests.test.ts` (its card's words).
- `node tools/fix-runs/lives.mjs [--sizes ...] [--modes army,daily,road]` in the built page: spends lives, closes the page with no
  warning, opens what its storage held, and checks the lives, the gold, the wave, the words on Continue, Last Rites and a lost run's end.
