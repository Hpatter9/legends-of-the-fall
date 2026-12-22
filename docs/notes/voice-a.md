# VOICE A: what is spoken, and what is said in passing

The owner's ask (December 2026): no more jokes; the words of a dark gothic legend (`docs/design/voice.md`). This half is everything a hero
says in passing (`src/quipData.ts`: seventy heroes, eight moments, three lines each, written by hand from each hero's story), what two of
them say to each other after a fight, the foes' threats, the loading tips, the results and recaps, the lines under the achievements,
Duchess, the trophy wall, Hester and Rustam, the ores, the books' histories, the events on the road and the
advice after a loss (the relics' and Boons' lines are VOICE B's). `docs/samples/voice/a-first.md` has ten heroes before and after.

- **Duchess only bleats** ("Mehh."), with no brackets. Her daily find in the hay is something left there by the people of the keep.
- **Renamed:** `AWARD_JOKES` is `AWARD_LINES`, `FOE_GRUMBLES` is `FOE_THREATS` (and their keys in `docs/lines/new-lines.json`), a trophy's
  `humorousLore` is `after`. Four achievements have new names (the ids stay): Her Grace is *A Crown of Tin*, Her Grace's Favour *She Came to
  Us*, Livestock Tactician *The Lucky Bleat*, Haystack Forager *Under the Hay*.
- **The leftovers nobody owned:** the bosses' cries as they arrive (`cineMoments.ts`), what the Eidolons say as they are called
  (`eidolons.ts`), four talents' names, the Gilded Necromancer's title (The Gravekeeper), the recap's headings, the "turn your phone"
  screen and the store listing's opening (`store-readiness.md`, section 5).
- **Settings** calls the speech bubbles "Hero voices" (they were "Hero quips"; the saved switch is the same).
- **Gone, as the game never showed them:** the "cursed mirror" quips and the list of what Duchess had eaten.
- **Tests:** `test/voice.test.ts` fails on the old jokes' words in the finished files, on a line two heroes share and on brackets in a
  hero's line. Changed with the owner's ask: Duchess's lines (no "Nom", no brackets), Hobb no longer groans in every one of his 24 lines, and
  Hester's and the trophies' pinned words. `test/new-lines.test.ts` still holds the code to `docs/lines/new-lines.json`.

## Facts these lines add to the heroes' stories

They are in `docs/design/voice-facts.md`, with everyone else's.

## The bubbles

A bubble stays up as long as its words take to read (`quipHold`, the game's own reading pace, never under 2.6 s), and a reply waits as long
behind the line it answers. It is headed with the hero's own name ("Kwame", not "Knight"), and it stands clear of a wave's card (`#result`
in `quipView.ts`). At 360 wide every hero's line, banter and threat fits in the bubble in two rows at most.

## The whole game read through

Read by one person in the order a player meets it (first hour, camp and castle, the quests by giver, their battles, the armies' scenes, the
bonds, the letters, the stories, the nemeses, the road, the relics and Boons, the pages), against `docs/design/voice-facts.md`. What it mended:

- **Facts that disagreed**: the wyvern is "she" everywhere; the Ninth King ruled before the first kings, so nothing counts him in centuries;
  Vaelkhar is alive, so his hide is shed scales; the Alpha Werewolf is "it" where no tale names one; the Bridge School's book was in its
  master's sleeve.
- **Names**: Gwen's carter is Wilf Marrow (Hobb is a hero). No nemesis shares a name with a hero or a giver, and none has a name out of
  another author's books. A tale is named by the title it has ("A Captain in Chains").
- **Sameness**: fifteen of the letters no longer open "The raven came back"; "three hundred years" is kept for the broken pacts, the keep
  Gorm built and Vladislav.
