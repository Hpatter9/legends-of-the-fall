# VOICE C: every quest in the voice of the game

The owner's ask: rewrite the game's dialogue so that it makes sense and fits its feel, and take the humour out (`docs/design/voice.md`). This
is the quests' part. It overrules the moods and jokes of `quests.md`, `humour.md` and `quests-design.md`.

- **What changed:** the title (where it was a joke), offer, going and hand-in lines, keepsake and mood of every quest in `src/sim/questData/`;
  every line of their battles (`questBattleData*`, `taleBattleData.ts`, `lostBattleData.ts`); Gwen's idle words and remarks; the givers' lines
  under their names. A few battles and their bosses were renamed with their tales. Ids, goals, pay, givers, stars, needs and chains are as they were.
- **One place for a quest's words:** the retune files (`questRetune/`) no longer carry offers or hand-in lines of their own. The words live with
  the quest in `questData/`, written for the retuned goal; the retune keeps the goal, its rule text and its checklist.
- **Renamed stories:** The Cartographer's Folly is *The Last Map*; the Tax Road, *The Widows' Road*; the Grand Goat Tour, *The Children's
  Collar*; A Sellsword in Chains, *A Captain in Chains*; the five kings' chains but one, *The Book of Winter*, *The Rose in the Labyrinth*,
  *The Captain and the Clans*, *The Unwritten Night* (`SERIES` in `questBoardRules.ts` holds the board's own list).
- **Told, not said** (`toldPlainly`): what was found on a boss, what happened to Duchess, a lost page and a notice stand on the paper without
  speech marks. Duchess only bleats, in the battles' scenes; her papers say what has happened to her.
- **Two lines an offer:** the board shows an offer's first two lines, so no quest has a third (a test holds it).
- **Moods:** 'funny' and 'petty' are gone, 'grim' and 'solemn' are in. Nothing in the game reads a mood, so the pool's order is as it was.
- **Kept true for every ruler:** nobody but the player's ruler is called "a king" or "the king" in a quest, since `rulerWords` turns those to
  the chosen ruler's word; the ruler speaks of "this throne", never of a family of their own.
- **Tests:** `test/voice-quests.test.ts` fails on the old jokes' words, on dashes and comic brackets, and on a third line in an offer. Every
  paper was measured at 360 and 393 wide: `node tools/fix-ui/walk-words.mjs questScan --w 360` (none runs over).
- **Duchess gives, and never speaks** (`ChainDef.giver.told`): Gorm's chain is told, on the Eidolons tab, its opening card and the card of a part done.
- **The pact pieces** stand inside their card at 360 wide (`.ecnPieces`); the fifth ran off its edge.
- **Not touched:** the films, whose words are painted in.

## The files and their state

| File | State |
| --- | --- |
| `src/sim/questData.ts` (givers' titles, moods), `src/sim/questData/*` | done, every quest |
| `src/sim/questRetune/*` | done: words moved to `questData/`; goals and rule texts as they were |
| `src/sim/questBattleData.ts`, `src/sim/questBattleData/*`, `src/sim/taleBattleData.ts` | done, every battle |
| `src/sim/lostBattleData.ts`, `src/sim/chainBattleData.ts` | done by VOICE B |
| `src/sim/eidolonChainData.ts` | done: prologues, bindings, parts and pieces. Gorm's chain is now The Stone That Answered; every other chain keeps its name |
| `src/sim/mythicQuests.ts` | done, a light pass: most of it was in the voice |
| `src/questCard.ts`, `src/questBoard*.ts`, `src/questLog.ts`, `src/questComplete.ts` | done |
