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
- **Settings** calls the speech bubbles "Hero voices" (they were "Hero quips"; the saved switch is the same).
- **Gone, as the game never showed them:** the "cursed mirror" quips and the list of what Duchess had eaten.
- **Tests:** `test/voice.test.ts` fails on the old jokes' words in the finished files, on a line two heroes share and on brackets in a
  hero's line. Changed with the owner's ask: Duchess's lines (no "Nom", no brackets), Hobb no longer groans in every one of his 24 lines, and
  Hester's and the trophies' pinned words. `test/new-lines.test.ts` still holds the code to `docs/lines/new-lines.json`.

## Facts these lines add to the heroes' stories

For `docs/design/voice-facts.md`; nothing in the stories speaks against them.

- Kwame: the keep has a gate bell. Hideo: his hundred are "the rest of the hundred" to him; he writes to the families himself.
- Natsu: thirty arrows at a time, and she walks out for them after. Maeve: the last of her eleven names is still alive.
- Minh: he calls all twelve names after a fight; three answer. Lancer Bataar: he told a rider's mother himself how her son died.
- Karim gives his wounds no name but "yours". Selam: linen, water and a prayer for each.
- Zenon: what he pointed the curse at speaks to him, and laughs. Aram: the sword offers, and he refuses.
- Kohaku's shrine stood empty for sixty years before soldiers came. Kavi: a hundred and eight strokes for the dead.
- Tiziri drops a stone on a field for her father. Klara met one who knew her father's name. Nakoa's people chant their dead back to the
  first canoe. Siku's grandfather threw as he does.
