# QUEST-BOARD: the quest menu as a board with papers pinned on it

(QUEST-DAILY, then QUEST-WAIT, changed when an empty place refills: 4 hours after its claim, or at the day's turn:
`docs/notes/speed-lock-quest-wait.md`.)

The owner's ask: "Change the quest menu to be a quest board, with papers pinned on it. You click a paper and look at the quest it gives,
looking like you're reading the actual quest paper. There should be a nice variety of papers. Any and all of them on the board can be done
at the same time. Only 6 can be up on the board at any time. They can be completed only after they've been looked at… When it's completed
you go to the board, it'll have a stamp on it that it's complete, you click it and get the reward and it gets ripped down. That space stays
blank till you leave the quest board and come back. The second part of a quest won't automatically be there… The quests can't be changed out."

## The rules (`src/sim/questBoard.ts`, `src/sim/quests.ts`)

- **Six places** (`BOARD_SLOTS`), each a paper up and under way at once. `QuestState.board` keeps each place's quest, or null when it is empty.
  The quests up are still `QuestState.active`.
- **The waiting pool** is `QuestState.offers`, in the order its papers go up. `refreshOffers` adds every quest that has come open at the
  pool's foot: its needs met, the part before it handed in, heroes to do it owned, a repeatable's cooldown run. Within each giver's slot the
  uniques come before the repeatables, and the slots take turns, one quest each (`poolOrder`), so the papers that go up are of every kind.
  Nothing is drawn by chance and nothing expires. The day's draws, their caps and their days are gone. Spoils still
  come only after a fight (`offerAfterFight`), and also join at the pool's foot.
- **Opening the board** (`openBoard`) pins the pool's head into each empty place, in order. Nothing else pins: a paper torn down leaves
  its place empty while the board stays open, and it fills when the board is left and opened again.
- **A paper counts nothing until it is read** (`QuestActive.unread`, set as it is pinned; `readQuest` clears it as the paper is opened).
  `noteQuests` and the day's tick skip an unread paper, and a quest with days to do it in runs them from the reading. A quest under way from
  before the board has no flag, so it counts as read.
- **Done:** the paper is stamped Complete. Its claim (`claimPaper`, which is `handIn`) needs it read and done. The claim pays the reward
  and tears the paper down, leaving its place null.
- **Chains:** a chain's next part comes open only when the part before it is handed in, and it joins at the pool's foot. It does not skip
  the queue, so it may wait until places open.
- **No reroll, swap or drop.** `dropQuest` is gone, along with its Drop button and confirm. Nothing takes a paper down but its claim. A
  quest past its days (`within`) no longer fails and leaves: it starts again on its paper, its days running again from that day.
- **Old saves** (`readQuests`): a save with no `board` keeps its quests under way, up to six, and they count as read, so no progress is
  lost. Any more go back to the head of the pool, ahead of its old offers, which become the pool.
- **The "!"** (`questsWaiting`) shows when a paper is unread, one is stamped, or an empty place would be filled by the pool. It lights the
  Battle tab, the tavern's board bubble and the war table's bundle.

## The page (`src/questBoard.ts`, `src/questBoardRules.ts`, `src/questBoard.css`)

- **The frame** is the standard ornate sheet: "The war table" (the Tavern is gone), "Quest board", a line saying how many papers are up,
  unread and complete, and "‹ Back". Its primary button is "Ledger", the old log cut down to its Done and Eidolons tabs (`questLog.ts`).
  The body is the board, and it never scrolls (the shots tool checks this at each size).
- **The board** (the owner: "rustic, made of wood, like a quest board would really look in medieval times") is a village notice board:
  - weathered planks with seams, grain and knots, between two posts;
  - a small shingled pitched roof on a carved header beam;
  - two iron straps nailed across, old nail holes, and scraps of earlier notices still nailed on;
  - weather staining and a little moss at the foot.
- **The papers** are all aged parchment: yellowed, foxed with brown spots, stained, darker at the edges, creased, their edges torn and
  nicked (a clip path per kind), and nailed up with iron nails.
- **The papers** hang two across and three down (`layBoard`), each a little off the grid and tilted, the same way each visit, with an iron
  nail through its top. The kind of paper comes from the quest's type and its id (`paperKind`). A hunt is often a wanted poster: a boss two times
  in three, foes one time in three. Otherwise the giver's slot picks it:
  - Gwen: parchment.
  - Notices: a torn notice.
  - Passersby and Duchess: a small torn slip (`card`).
  - Patrons and the Royal charges: a sealed letter.
  - Tales, campaigns and spoils: a scroll.
  
  Each slot uses its usual kind three times in four and another kind the rest. All six kinds are in use across the quests (a test checks
  this).
- **Read or not, at a glance** (the owner's addition: "there should be a way to tell if you've looked at it to activate it"):
  - **Unread** papers are closed their kind's way:
    - a letter with an unbroken red wax seal;
    - a scroll tied with a red ribbon and sealed;
    - a slip folded over;
    - the parchment, the notice and the wanted poster with a corner folded over.
    
    They sit a little dimmer with a soft, slow golden glow, carry a red "! New" tag, and show no progress.
  - **Taken up** (read) papers are flat and at full colour. A letter's or a scroll's seal is broken in two, a small green flag flies from
    the nail, and the progress is written on the paper in ink ("2 of 10" with a thin bar).
  - **Complete** papers look taken up, with the stamp over them.
- **Taking up:** the first time a paper is opened, it unfolds from its crease, its seal cracks open (with a crack's sound), and the
  paper says "✓ Quest taken up: it counts from now". That moment tells the player the quest is now counting.
- **Reading:** a tap lifts the paper off the board to full size. It shows the title in hand-lettered IM Fell English, who it is from, the
  giver's words, the task, any steps, the rules asked, the days left, the reward and the progress. The words shrink to fit, so the paper
  never scrolls. The foot reads "‹ Board", with "Fight" or "Continue" for a quest battle, else "Take me there". A paper under way can be
  followed on the Battle tab's chip.
- **The stamp** "Complete" in red covers the lower part of a paper cleanly: the title moves up, and the giver's name is left to the paper
  read at full size. The first time the board shows a paper stamped, the stamp thumps down with a thud and the board gives a
  little. The stamps seen are kept on the device in `legends.boardStamps`, which affects only the look.
- **The claim:** "Claim reward" pays. The paper hangs a moment, then rips in two and its halves fall away, leaving its pin in the cork with
  a scrap of paper. The Quest complete card follows with its recap and rewards, and a hero a hero quest brings has its reveal as the card
  closes.
- **Reduced motion:** no pinning-up, lifting, unfolding, cracking seal, stamp landing, tear or glow. A torn paper is simply gone, leaving its pin
  and scrap, and a paper taken up shows the line and the broken seal at once.

## The Tavern's words

The Tavern is the Hero Field now, so the quests' words no longer send the player there:
- a fight's toast and the run's recap say "claim it on the quest board";
- a king's summons is "answered on the quest board";
- a hero patron is "at the war table";
- a tale is told "by the fire".

## Where the board is opened

- The war table's bundle by the keep opens the board.
- A note on the war table opens the board on its own paper. The notes are only the papers up on the board, never the pool, and a note is
  "new" while its paper is unread (`questNotes`).
- The Battle tab's quest chip opens the board on the followed paper. The chip reads "Complete: claim it" when that paper is done.
- A giver's card (Gwen's from the Hero Field) speaks of the giver's paper that is up and sends the player to it ("Read the paper", "To its
  paper"). Nothing is taken or handed in on the card any more.
- A quest battle won stamps its paper. The board then opens on it, where it is claimed; it is no longer handed in at once. A quest battle
  lost leads back to the board on its paper.

## Art

The owner's 18 paintings (PR #816, `art-source/quest-board/`, from the prompts in [quest-board-art-prompts.md](quest-board-art-prompts.md))
replaced the CSS stand-ins (QUEST-BOARD-ART). `python3 tools/quest-board/pack.py` packs them to `src/art/quest-board/*.webp`
(served as `ui/quest-board/`, copied and listed for offline play by `build.mjs`), each sized to the largest it is drawn at three device
pixels, never above its painted size, and writes `src/questBoardArtData.ts` (`QB_ART`): each picture's file and size and the places read
from the paintings as shares of them.

- **The board** is the painting stretched to the page's body; the papers hang in its plank panel (`QB_ART.board.panel`).
- **Each paper** is its kind's painting, sealed while unread and open once taken up (`artState`); the two share a canvas, so they swap in
  place. Its shape is the painting's (`PAPER_SHAPE`), its words sit in the painting's plain room (`wordsBox`), its nail in its painted hole
  (found in the paint by the pack script), on the scroll's rod, or not at all on the parchment, whose brass pin is painted (`paintedPin`).
- **Reading a paper the first time:** the sealed painting gives way to the open one as the sheet unfolds, and the seal strip's cells step
  whole, cracked, broken where the letter's and scroll's seal is painted; an open letter and scroll keep the broken seal on their mark.
- **The nail and its flag** (a paper taken up flies the flag), **the stamp** (the painted empty frame, the word "Complete" written over it
  in the game's display letters, in the stamp's red) and **the scraps** (the strip's cell for the paper's kind, left under the nail of a
  place torn down: `scrapCell`).
- Kept from before: the words, the progress ink, the "! New" tag and glow, the stamp's thump, the tear, and reduced motion (no crack, fade,
  glow or fall: the open painting and broken seal at once).

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- quest ui-standard store-credits tutorial first-steps home heroes-still secret mythic lost king-first hide-modes hero-field
  war-table eidolon-chain auto offline jrpg popup` (433 pass). This includes the new `test/quest-board.test.ts`: six places filled in order, unread
  counting nothing, the claim and the empty place, a chain's next part at the pool's foot, no drop, an old save, the "!", the papers'
  kinds and places, a paper's words, and the page.
- The old quest tests were brought to the board's rules where the owner's change changed them:
  - three quests and a campaign became six papers;
  - the day's draws became the fixed pool;
  - dropping was removed;
  - a time limit now starts the quest again;
  - the notes are the papers;
  - the claim is the board's.
  
  Tests that take a quest to count it now read it too (`test/questHelp.ts`, `takeRead`).
- Shots: `node tools/quest-board/shots.mjs` saves `docs/samples/quest-board/{board,taking-up,reading,stamped,torn}-{393,360,412}.jpg`
  (the board shows sealed papers beside papers taken up), and with
  `--reduced` the same at 393. With `--clip` it records `read-claim-tear-393.webm`: reading a paper, claiming the stamped one, the tear,
  the Quest complete card, and the board opened again with the place filled.
- The hand-lettered type is IM Fell English (Igino Marini, SIL Open Font Licence), from `@fontsource/im-fell-english`. `build.mjs`
  copies it and the service worker lists it, so it works offline. It is credited in CREDITS.md and on the Credits page.
