# FIX-UI: quest titles reworded to stand whole on the board

A paper on the quest board has two lines (letters, scrolls, cards) or three (notices, parchments, wanted papers) of about 11 to 14 letters
at 360. These titles were still cut off with "…" once a chain's part showed only its own name, so they are shorter, in the same voice. A
quest battle of the same name has the new name too, but "A Hundred Lanterns" keeps its own (its quest is "Every Lantern Lit"). The
chains' own names are as they were. No title is among the lines in `docs/lines/new-lines.json`, so that file has nothing to change.
`node tools/fix-ui/walk-words.mjs titleScan --w 360` measures all 343: none is shortened or runs past its paper at 360, 393 or 412.

| Was | Is |
|---|---|
| Apprentice Wanted, Must Enjoy Fire | Apprentice, Must Enjoy Fire |
| Duchess Wants a Friend | A Friend for Duchess |
| FOUND: One Cat (Wrong Cat) | FOUND: The Wrong Cat |
| Guaranteed Orc-Proof Pans | Orc-Proof Pans |
| I · Ringing Under the Water | I · Ringing Underwater |
| II · Roots in the Satyr Ground | II · Roots in Satyr Ground |
| II · The Edge of the Graveyard | II · Edge of the Graves |
| III · A Fruit From a Forest Lord | III · Forest Lord's Fruit |
| III · A Hundred Lanterns | III · Every Lantern Lit |
| A Rose by Any Other Name | Any Other Name |
| The Annotated Winter | Winter, Annotated |
| III · The Captain on the Jetty | III · The Jetty Captain |
| The Den Beneath the Snow | The Den in the Snow |
| The Grove That Moves | The Walking Grove |
| Know the Road, Know the Foe | Know Your Foe |
| Lost: Spectacles, Wave Twelve | Lost: Spectacles, Wave 12 |
| Sharpening, While You Wait | Blades While You Wait |
| Wanted: the Alpha, Alive Enough | Wanted: the Alpha, Alive-ish |
| Wanted: the Devil Leader, Dead or Paid | Wanted: the Devil, Dead or Paid |
| The Clockwork Snuffbox | Clockwork Snuffbox |
| The Glasses Need Washing | Glasses Need Washing |
| The Gorgon's Hand Mirror | The Gorgon's Mirror |
| The Hunter's Last Arrow | The Last Arrow |
| The Last Light in the Window | A Light in the Window |
| The Messenger's Relay | Messenger's Relay |
| The Pale Huntsman's Court | The Pale Court |
| The Second Hat Emergency | Second Hat Emergency |
| The Unnumbered Seal | Unnumbered Seal |
| Three Stars Every Time | Always Three Stars |
| Two's Company, Three's a Siege | Three's a Siege |
| The Maze, Mapped Backwards | The Maze, Backwards |
| V · The Orchard in Bloom | V · Orchard in Bloom |
| Before the Furnace Goes Out | Before It Cools |
| The Thirteenth Door | Door Thirteen |
