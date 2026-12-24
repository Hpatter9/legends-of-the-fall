# The Heroes tab: five more looks (pictures only)

The owner asked for more choices after A to D (Great Hall, Portrait Gallery, Muster, Plain Alone). Nothing in the game has changed.
The pictures are in `docs/samples/heroes-options-2/`, all at 393x852: for each look the list (14 heroes owned), a hero tapped, and the
page with all 70. `all-nine.jpg` shows A to I side by side. Every new page has the same row at its top: All, the number ready to rank
up, and the number still to win, which opens the Rookery.

- **E. Campfire.** Best: your strongest five are the heart of the picture, and the page feels like a story.
  Cost: medium. Needs one long camp painting; the heroes stand, so sitting poses would be 70 more paintings. Fifteen to a page after the first.
- **F. Windows.** Best: the boldest look, close to the Eidolons' films; a dark window says plainly that a hero is still to come.
  Cost: medium. The glass is cut from the portraits by `mock/glass.py`, so no new hero paintings, but 70 small and 70 large pictures to check by eye and carry offline.
- **G. War-table figures.** Best: the quickest to read; each hero is whole, and the plinth's metal is its rank (iron, copper, silver, gold).
  Cost: low to medium. The figures and the table are in the game already; needs one bare plinth painted in the four metals (the one here is mended from the "?" piece).
- **H. Deck of cards.** Best: the finest single picture, and it is made for a thumb: flick, or tap a card in the hand.
  Cost: medium, most of it the flick. Needs no new hero art; a card frame and a card back made for it would help. It is a near cousin of B.
- **I. Castle rooms.** Best: the heroes live somewhere, and the rooms teach the classes.
  Cost: the highest. Needs eight painted rooms, each cut open from the side; four here borrow the outside of a building. Rooms hold two to four figures, so the rest need a page for each room.

First pick: G. Second pick: F.

The pictures are made from the game's art by `mock/`: `data.mjs`, `faces.py`, `prep.py`, `plinths.py`, `frame.py` and `glass.py` cut the
pieces into a work folder, then `WORK=<folder> node shoot.mjs EFGHI list,tap,70` takes them (it reads the fonts from a built page).
