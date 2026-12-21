# QUEST-DAILY: the quest board restocks once a day

(QUEST-WAIT changed the wait after a claim: a claimed place now refills 4 hours after its claim, or at the day's turn, whichever comes
first, and says how long is left: `docs/notes/speed-lock-quest-wait.md`. The day's restock below is unchanged.)

The owner: "the queasts should restock once a day only". Before this, a paper's claim left its place empty only until the board was next
opened, when `openBoard` pinned the next paper from the waiting pool. So a player could claim, reopen and get fresh quests all day.

## The rule

- **Once a day.** `restockBoard` (`src/sim/questBoard.ts`) fills every empty place, in order, from the pool's head, up to the six places,
  in the pool's fixed order as before. It does this only on the first opening of a new day, and stamps the day on the save
  (`QuestState.stocked`, optional). `openBoard` is now that restock.
- **Claims wait.** A paper claimed leaves its place empty for the rest of the day, however often the board is opened. The next day's
  restock fills it.
- **The day is the Daily's own:** `todayKey()` in `src/modes.ts`, a date key at the device's local midnight. The page passes it in, so the
  Daily and the board turn over together, and the sim reads no clock.
- **An old save** has no stamp: it restocks on its first opening and is stamped then. `readQuests` keeps the stamp through a save and a
  load.
- **A brand-new save's** first opening stocks the board, as before.
- **A chain's next part** still joins the pool's foot, and waits for a restock like any other quest.

## Where a quest goes up outside the restock: what I found, and each call

| Path | What it does | The call |
|---|---|---|
| `openBoard` / `takeQuest` | The only code that pins a quest on the board (`takeQuest` is called nowhere else). | Now the once-a-day restock. |
| The first hour's guided quests | There are none: no tutorial step or coach card waits on a quest. The first-steps line only points at the board. | Nothing to keep. A new save's first opening stocks the board in full. |
| The Eidolon chains | Not on the board: their parts are counted in their own state (`QuestState.chains`) and shown on the Ledger's Eidolons tab. | Unaffected. |
| The tales, the hero quests (SECRET-HEROES), spoils' offers (`offerTales`, `offerAfterFight`) | They join the pool, not the board. | They wait for a restock, like any quest. |
| **The kings' quests** (KING-FIRST 7, `KING_QUESTS`: an army's first clear opens its king's quest, three parts, the last wins the king) | The story by which a king is won. Their quest data says each part "goes up on the board at once". | **Kept as the exception** (`pinsAtOnce`). A king's part goes up as soon as a place is free, any day, so winning a king isn't held back a day per part. It still needs a free place: on a full board it waits for a claim. |
| The save's own reading (`readQuests`) | Lays an old save's quests out on the board. | Unchanged. |

## The page

- **The home screen restocks as the day turns.** The first time it is drawn on a new day it calls `restockBoard` (beside the pool's
  `refreshOffers`), so the papers are up, unread, before anything glows for them.
- **The war table's bundle and the "!" glow only for papers that are there.** The bundle of notes (`bundleGlow`) and the Battle tab's
  gold "!" (`questsWaiting`) now light only for a paper up unread, or one stamped Complete to claim. Before, they also lit for an empty
  place the pool would fill. They never light for quests that are not on the board.
- **Each empty place's line.** It shows "New quests tomorrow" (`EMPTY_LINE`, `questBoardRules.ts`): dark italic ink burnt into the board's
  painted planks (`.qbTomorrow`), with no card. The board's sub line ends with "new quests tomorrow" while a place is empty.
- **No countdown.** The Daily shows none either: its cards say "Tomorrow's boss waits". So the line says "tomorrow" in the same way.
- **The old animation is gone.** Papers no longer pin up with their animation on the first opening of the day, because the home screen
  has already restocked them. They wait, sealed and marked "! New", as papers do.

## The pace

`npm run unlock-pace` gives the same output before and after (run on main with these changes stashed, then on this branch; the two outputs
are identical):

| | Before | After |
|---|---|---|
| Stones a year from quests | 787 (25% of 3114) | 787 (25% of 3114) |
| Heroes 10 / 20 / 30 / 40 (median day) | 12 / 70 / 149 / 256 | the same |

The model does not play the board. It spreads the stones of every one-off quest the player can be offered (312 quests, 455 stones) over
the first 240 days, about 1.3 quests a day, and adds the four weekly contracts (2 stones each) after the first month. A cap of six papers a
day is never reached at 1.3 a day, so the modelled daily player loses nothing.

What the cap does change is the fastest a player can go:

- **Before:** the only limit was how fast the fights could be won. Claim, reopen and the next paper was up, so a long session could clear
  ten or twenty quests in a day.
- **After:** a day pays at most six new papers, plus a king's quest's parts, plus any of the six already up that get finished. Clearing
  all 312 one-off quests now takes at least 52 days (312 / 6) of play, against the model's 240, and longer with chains waiting their turn.

Nothing else in the tools models quest rewards: `quest-rate`, `quest-stars` and `quest-bands` measure the quest battles' difficulty, and
`level-pace` reads the tomes.

## Tests

- **`test/quest-daily.test.ts`:**
  - a new save's first opening stocks the board and stamps the day;
  - the board restocks once a day, and a claim leaves its place empty that day and fills it the next;
  - the restock fills every place it can and stops when the pool runs dry;
  - an old save with no stamp restocks once;
  - a chain's next part waits at the pool's foot;
  - the king's-quest exception;
  - nothing glows for papers that are not there (the "!" and `bundleGlow`);
  - the page's wiring: the home screen's restock, the line, no clock in the sim;
  - the stamp kept through a save and a load.
- **`test/quest-board.test.ts`:** brought in line with the owner's change. A claimed place now fills the next day, not on a reopening; a
  chain's place likewise; the "!" never lights for an empty place.

What ran: `npm run typecheck`, `npm run web`, the related tests (quest, war-table, tavern, king, first-hour, first-steps, tutorial: 377
pass), and `npm run unlock-pace` before and after.

## Shots

`node tools/quest-daily/shots.mjs` (after `npm run web`) writes to `docs/samples/quest-daily/`, at 393x852, 360x780 and 412x915. It uses
the tools' mid-game save, and fails on a page error or a wrong count:

- **`full-<w>`:** the day's first opening: six papers up.
- **`claimed-<w>`:** the same day, after claims. The stamped paper is claimed by taps, beside two places emptied earlier that day, and the
  board is opened again. Two papers are up, and four empty places each read "New quests tomorrow".
- **`next-day-<w>`:** the page's clock a day on: the board restocked to six.
